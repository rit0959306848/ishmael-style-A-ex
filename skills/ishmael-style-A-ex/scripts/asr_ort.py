"""Thai zipformer2 transducer ASR on plain onnxruntime + numpy (no sherpa_onnx DLL; that one is blocked by Application Control).
Model: ~/asr/sherpa-onnx-zipformer-thai-2024-06-20 (int8). Greedy search, one symbol per frame, context size 2.
API: transcribe_chunk(samples_float32_16k) -> list of (token_text, time_seconds)."""
import os, numpy as np, onnxruntime as ort

M = os.path.join(os.environ.get('ISHMAEL_ASR') or os.path.expanduser('~/asr/sherpa-onnx-zipformer-thai-2024-06-20'), '')
SCALE = float(os.environ.get('ASR_SCALE', '1'))
_so = ort.SessionOptions(); _so.intra_op_num_threads = 4
_p = ['CPUExecutionProvider']
ENC = ort.InferenceSession(M + 'encoder-epoch-12-avg-5.int8.onnx', _so, providers=_p)
DEC = ort.InferenceSession(M + 'decoder-epoch-12-avg-5.int8.onnx', _so, providers=_p)
JOI = ort.InferenceSession(M + 'joiner-epoch-12-avg-5.int8.onnx', _so, providers=_p)
TOK = {}
for line in open(M + 'tokens.txt', encoding='utf-8'):
    p = line.rstrip('\n').rsplit(' ', 1)
    TOK[int(p[1])] = p[0]

# ---- kaldi-style fbank, 80 mel, 25 ms / 10 ms, povey window, snip_edges=False
SR = 16000; FL = 400; FS = 160; NFFT = 512; NM = 80
_win = (0.5 - 0.5 * np.cos(2 * np.pi * np.arange(FL) / (FL - 1))) ** 0.85
def _mel(f): return 1127.0 * np.log(1.0 + f / 700.0)
def _bank():
    lo, hi = 20.0, SR / 2 - 400.0
    mlo, mhi = _mel(lo), _mel(hi); d = (mhi - mlo) / (NM + 1)
    nb = NFFT // 2
    b = np.zeros((NM, nb), dtype=np.float64)
    fr = np.arange(nb) * SR / NFFT; m = _mel(fr)
    for i in range(NM):
        l, c, r = mlo + i * d, mlo + (i + 1) * d, mlo + (i + 2) * d
        up = (m - l) / (c - l); dn = (r - m) / (r - c)
        b[i] = np.maximum(0, np.minimum(up, dn))
    return b
_B = _bank()

def fbank(x):
    x = x.astype(np.float64) * SCALE
    n = len(x); nf = (n + FS // 2) // FS
    pad_l = FL // 2 - FS // 2
    xp = np.concatenate([x[pad_l - 1::-1] if pad_l > 0 else x[:0], x, x[::-1][:FL + FS]])
    idx = np.arange(nf)[:, None] * FS + np.arange(FL)[None, :]
    fr = xp[idx]
    fr = fr - fr.mean(axis=1, keepdims=True)
    pre = np.concatenate([fr[:, :1], fr[:, :-1]], axis=1)
    fr = (fr - 0.97 * pre) * _win
    sp = np.abs(np.fft.rfft(fr, NFFT, axis=1))[:, :NFFT // 2] ** 2
    return np.log(np.maximum(sp @ _B.T, 1.1920929e-07)).astype(np.float32)

def transcribe_chunk(x):
    f = fbank(x)[None]
    eo = ENC.run(None, {'x': f, 'x_lens': np.array([f.shape[1]], dtype=np.int64)})[0][0]
    ctx = [0, 0]; out = []
    dec = DEC.run(None, {'y': np.array([ctx], dtype=np.int64)})[0]
    for t in range(eo.shape[0]):
        lg = JOI.run(None, {'encoder_out': eo[t:t + 1], 'decoder_out': dec})[0][0]
        k = int(np.argmax(lg))
        if k != 0:
            out.append((TOK[k], t * 0.04)); ctx = [ctx[1], k]
            dec = DEC.run(None, {'y': np.array([ctx], dtype=np.int64)})[0]
    return out

if __name__ == '__main__':
    import wave, sys
    for n in sys.argv[1:]:
        w = wave.open(n); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        print(n, ''.join(t for t, _ in transcribe_chunk(a)).replace('▁', ' '))
