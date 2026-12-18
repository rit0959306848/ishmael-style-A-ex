"""Thai ASR with sherpa-onnx on the clip audio, then align the user's script text (1120.txt) onto the ASR timestamps.
Output timing.json: {"dur": seconds, "hyp": asr text, "chars": [[time, char], ...]} (script characters, spaces removed)."""
import sherpa_onnx, wave, json, re, difflib, os, sys, numpy as np

WAV = sys.argv[1]; SCRIPT = sys.argv[2]; OUT = sys.argv[3]
M = os.path.join(os.environ.get('ISHMAEL_ASR') or os.path.expanduser('~/asr/sherpa-onnx-zipformer-thai-2024-06-20'), '')
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=M + 'encoder-epoch-12-avg-5.int8.onnx', decoder=M + 'decoder-epoch-12-avg-5.int8.onnx',
    joiner=M + 'joiner-epoch-12-avg-5.int8.onnx', tokens=M + 'tokens.txt', num_threads=4, decoding_method='greedy_search')

w = wave.open(WAV); sr = w.getframerate()
a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
dur = len(a) / sr

# split at the quietest moment near every ~14 s so no chunk is too long for the model
hop = int(0.05 * sr)
env = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a) - hop, hop)])
cuts = [0.0]
t = 0.0
while dur - t > 18:
    lo, hi = int((t + 9) / 0.05), int((t + 16) / 0.05)
    k = lo + int(np.argmin(env[lo:hi]))
    t = k * 0.05
    cuts.append(t)
cuts.append(dur)
print('chunks', len(cuts) - 1, [round(c, 1) for c in cuts])

hyp = ''; ht = []
for s0, s1 in zip(cuts[:-1], cuts[1:]):
    st = rec.create_stream(); st.accept_waveform(sr, a[int(s0 * sr):int(s1 * sr)]); rec.decode_stream(st)
    tk = list(zip(st.result.tokens, st.result.timestamps))
    for j, (tok, ts) in enumerate(tk):
        tok = tok.replace('ํา', 'ำ').replace('▁', '').replace(' ', '')
        nxt = tk[j + 1][1] if j + 1 < len(tk) else ts + 0.25
        for c, ch in enumerate(tok):
            hyp += ch; ht.append(s0 + ts + (nxt - ts) * c / max(1, len(tok)))
print('hyp chars', len(hyp))
print(hyp[:200])

norm = lambda s: re.sub(r'[\s"\'.,!?]', '', s)
script = norm(open(SCRIPT, encoding='utf-8').read())
xs = []; ys = []
for b in difflib.SequenceMatcher(None, script, hyp, autojunk=False).get_matching_blocks():
    for q in range(b.size):
        xs.append(b.a + q); ys.append(ht[b.b + q])
print('anchored', len(xs), 'of', len(script), f'({100 * len(xs) / len(script):.0f}%)')
T = np.interp(range(len(script)), xs, ys); T = np.maximum.accumulate(T)
json.dump({'dur': dur, 'hyp': hyp, 'chars': [[round(float(T[i]), 3), script[i]] for i in range(len(script))]},
          open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('done')
