"""voice-clean: raw speech -> clean voice-only track (never mix SFX/music into this file).

usage: python clean_voice.py SRC OUT.wav [--df PATH_TO_deep-filter.exe]

Chain (owner-approved 2026-11-23, "version 4"):
  1. DeepFilterNet3 (deep-filter -D --pf) on 48 kHz mono   -> removes hiss / steady noise
  2. energy speech gate: everything that is not speech is muted (gaps between phrases, breaths)
  3. soften: de-ess, +2.5 dB warmth @200 Hz, -4 dB treble shelf @5 kHz, gentle compression
  4. loudnorm -14 LUFS / -1.5 dBTP, output 48 kHz stereo PCM16 WAV
"""
import argparse, os, subprocess, sys, tempfile
import numpy as np

DF_DEFAULT = os.environ.get('DEEPFILTER_EXE', r'F:\audio-tools\deepfilter\deep-filter.exe')
SR = 44100
THR, CLOSE, MINLEN = -27.0, 0.20, 0.08          # gate: speech level (dB), close gaps < s, drop islands < s
BREATH_PEAK, BREATH_LEN = -19.0, 0.90           # drop short, quiet islands (breaths)
PRE, POST, FADE = 0.06, 0.16, 0.05              # pad before/after speech, fade (s)
SOFT = ("deesser=i=0.6:m=0.6:f=0.5,lowshelf=f=200:g=2.5,highshelf=f=5000:g=-4,"
        "acompressor=threshold=-26dB:ratio=2.5:attack=20:release=250:makeup=1,"
        "loudnorm=I=-14:TP=-1.5:LRA=11")


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, check=True, **kw)


def pcm(path, args):
    return run(['ffmpeg', '-v', 'error', '-i', path] + args).stdout


def runs(b):
    d = np.diff(np.concatenate(([0], b.astype(int), [0])))
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def gate(path, thr=None, bpeak=None):
    thr = THR if thr is None else thr
    bpeak = BREATH_PEAK if bpeak is None else bpeak
    x = np.frombuffer(pcm(path, ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']), dtype=np.float32).reshape(-1, 2).copy()
    m = np.frombuffer(pcm(path, ['-f', 'f32le', '-ac', '1', '-ar', '16000', '-af', 'highpass=f=100', '-']), dtype=np.float32)
    nf = len(m) // 160
    db = 10 * np.log10((m[:nf * 160].reshape(nf, 160) ** 2).mean(1) + 1e-12)
    on = db > thr
    for a, b in runs(~on):                      # close short gaps inside phrases
        if a > 0 and b < nf and (b - a) * 0.01 < CLOSE:
            on[a:b] = True
    keep = np.zeros(nf, dtype=bool)
    for a, b in runs(on):
        ln = (b - a) * 0.01
        if ln < MINLEN or (db[a:b].max() < bpeak and ln < BREATH_LEN):
            continue
        keep[a:b] = True
    n = x.shape[0]
    mask = np.pad(np.repeat(keep.astype(np.float32), int(SR * 0.01)), (0, n))[:n]
    c = np.cumsum(np.concatenate(([0], mask)))
    idx = np.arange(n)
    mask = ((c[np.clip(idx + int(PRE * SR) + 1, 0, n)] - c[np.clip(idx - int(POST * SR), 0, n)]) > 0).astype(np.float32)
    k = int(FADE * SR)
    w = np.hanning(2 * k + 1).astype(np.float32); w /= w.sum()
    mask = np.clip(np.convolve(mask, w, mode='same'), 0, 1)
    print('gate: speech kept %.1f%% of the time' % (100 * mask.mean()))
    return (x * mask[:, None]).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--df', default=DF_DEFAULT)
    ap.add_argument('--thr', type=float, default=None, help='gate speech level in dB (default %.0f); lower it for quiet recordings' % THR)
    ap.add_argument('--breath-peak', type=float, default=None, help='short islands whose loudest frame is below this dB are dropped as breaths (default %.0f); lower it for quiet recordings' % BREATH_PEAK)
    a = ap.parse_args()
    if not os.path.exists(a.df):
        sys.exit('deep-filter.exe not found: ' + a.df)
    with tempfile.TemporaryDirectory() as t:
        in48 = os.path.join(t, 'in48.wav')
        run(['ffmpeg', '-v', 'error', '-y', '-i', a.src, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', in48])
        run([a.df, '-D', '--pf', '-o', os.path.join(t, 'out'), in48])
        y = gate(os.path.join(t, 'out', 'in48.wav'), a.thr, a.breath_peak)
        p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                            '-af', SOFT, '-ar', '48000', '-c:a', 'pcm_s16le', a.out],
                           input=y.tobytes(), capture_output=True)
        if p.returncode:
            sys.exit(p.stderr.decode())
    print('wrote', a.out)


if __name__ == '__main__':
    main()
