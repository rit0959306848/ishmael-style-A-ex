"""Detect the speaker's face every 0.2 s and map it to canvas (1080x1920) coordinates.
Outside the three full-screen speaker windows the speaker is the keyed video 1120(1).mp4 placed by the user in Studio
(box 1109x1973 at x=0,y=97 => scale s, offset oy); inside the windows the full-screen spk-f*.mp4 clips (unscaled) are on top."""
import sys, json
import cv2, numpy as np

HF = sys.argv[1]; OUT = sys.argv[2]
S, OX, OY = float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])      # keyed video -> canvas
PLAN = json.load(open(sys.argv[6], encoding='utf-8')) if len(sys.argv) > 6 else None
FULL = [(f['src'], f['s'], f['s'] + f['d']) for f in PLAN['FULL']]
c1 = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_alt2.xml')
c2 = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_profileface.xml')
SC = 0.5


def faces(path, t0, t1, local0=0.0):
    cap = cv2.VideoCapture(path)
    res = {}
    t = t0
    while t < t1:
        cap.set(cv2.CAP_PROP_POS_MSEC, (t - t0 + local0) * 1000)
        ok, fr = cap.read()
        if not ok:
            break
        g = cv2.cvtColor(cv2.resize(fr, None, fx=SC, fy=SC), cv2.COLOR_BGR2GRAY)
        f = c1.detectMultiScale(g, 1.1, 5, minSize=(90, 90))
        if len(f) == 0:
            f = c2.detectMultiScale(g, 1.1, 4, minSize=(90, 90))
        if len(f):
            x, y, w, h = max(f, key=lambda r: r[2] * r[3])
            res[round(round(t / 0.2) * 0.2, 2)] = (x / SC, y / SC, w / SC, h / SC, fr.shape[1], fr.shape[0])
        t += 0.2
    cap.release()
    return res


dur = PLAN['DUR']
keyed = faces(sys.argv[7], 0.0, dur)
print('keyed detections', len(keyed), 'of', int(dur / 0.2))
out = {}
for t, (x, y, w, h, fw, fh) in keyed.items():
    out[t] = (x * S + OX, y * S + OY, w * S, h * S, 'keyed')
for p, s, e in FULL:
    r = faces(HF + '/' + p, s, e)
    print(p, 'detections', len(r), 'of', int((e - s) / 0.2))
    for t, (x, y, w, h, fw, fh) in r.items():
        out[t] = (x, y, w, h, 'full')                       # fullv is object-fit:cover at 0,0 1080x1920
# fill gaps: nearest detection within 0.8 s
ts = np.arange(0, dur, 0.2).round(2)
have = sorted(out)
rows = []
for t in ts:
    if t in out:
        v = out[t]
    else:
        near = [k for k in have if abs(k - t) <= 0.8]
        if not near:
            continue
        k = min(near, key=lambda q: abs(q - t)); v = out[k]
    rows.append({'t': float(t), 'x': round(v[0]), 'y': round(v[1]), 'w': round(v[2]), 'h': round(v[3]), 'src': v[4]})
json.dump(rows, open(OUT, 'w'))
print('rows', len(rows), 'sample', rows[::60])
