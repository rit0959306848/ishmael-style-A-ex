"""Draft plan.json (shots, red keywords, full-screen speaker windows) from words.json + timing.json, for the unattended queue.
Usage (run in clipN-vox/src/work after fixwords.js): python -X utf8 auto_plan.py
Writes plan.json and shots_text.txt (the narration of every shot, to write one still prompt per shot).
Shots ~10 s long, cut at the largest word gap near each target; full windows: f1 0-4.5, f2 ~42% in (4 s), f3 last 8 s.
Red keywords come from a priority list of strong Thai words; none inside a full-screen window."""
import json, re
W = json.load(open('words.json', encoding='utf-8')); T = json.load(open('timing.json', encoding='utf-8'))
DUR = round(T['dur'] - 0.03, 1)
STRONG = ['เคตามีน', 'อันตราย', 'อักเสบ', 'เรื้อรัง', 'ทำลาย', 'กรด', 'รีบ', 'ปรึกษา', 'หมอ', 'เลิก', 'ฟื้นฟู', 'รักษา', 'แสบ', 'ปวด', 'ทรมาน', 'รุนแรง', 'หนัก', 'สวน', 'บอลลูน', 'ตีบ', 'หนาตัว', 'เด็ดขาด', 'ปกติ', 'กลัว', 'อาย', 'เปิดใจ', 'ชีวิต', 'ซ้ำ', 'ฉี่', 'ยา', 'สัญญาณ', 'ผลกระทบ', 'ติด', 'เสพ', 'ล้มละลาย', 'ครอบครัว', 'ทางออก']
import os
DISP = {}
if os.path.exists('kw_extra.txt'):   # optional per-clip priority words, one per line: token or token=text to show
    ex = []
    for ln in open('kw_extra.txt', encoding='utf-8').read().splitlines():
        ln = ln.strip()
        if ln:
            a, _, b = ln.partition('='); ex.append(a); DISP[a] = b or a
    STRONG = ex + STRONG
f2s = min(W, key=lambda w: abs(w['s'] - 0.42 * DUR))['s']; f2s = round(f2s - 0.1, 1)
f3s = round(DUR - 8, 1)
FULL = [dict(id='f1', src='assets/spk-f1.mp4', s=0, d=4.5, vis=[0, 4.2]), dict(id='f2', src='assets/spk-f2.mp4', s=f2s, d=4.0, vis=[round(f2s + 0.2, 1), round(f2s + 3.8, 1)]),
        dict(id='f3', src='assets/spk-f3.mp4', s=f3s, d=8.0, vis=[round(f3s + 0.2, 1), DUR])]
def gap_cut(target, lo, hi):
    best, bg = None, -1
    for a, b in zip(W, W[1:]):
        t = b['s']
        if lo <= t <= hi:
            g = (b['s'] - a['e']) - abs(t - target) * 0.08
            if g > bg: best, bg = t, g
    return round(best if best else target, 1)
segs = [(0.0, f2s), (round(f2s + 4.0, 1), DUR)]
bounds = []
for a, b in segs:
    n = max(1, round((b - a) / 10)); cuts = [a]
    for k in range(1, n): cuts.append(gap_cut(a + (b - a) * k / n, a + (b - a) * (k - 0.35) / n, a + (b - a) * (k + 0.35) / n))
    cuts.append(b)
    bounds += [(cuts[i], cuts[i + 1]) for i in range(n)]
def blocked(t): return any(f['vis'][0] - 0.3 <= t <= f['vis'][1] for f in FULL[:3])
Z = [[0, 1.0, 0, 0, 0], [1, 1.16, 0, 0, 0]]; Z2 = [[0, 1.04, 0, 0, 0], [1, 1.16, 0, 0, 0]]; TR = ['fade', 'whip-l', 'dip', 'whip-r']
S = []; used = {}; lines = []
for i, (t0, t1) in enumerate(bounds):
    ws = [w for w in W if t0 <= w['s'] < t1]
    cand = []
    for w in ws:
        if blocked(w['s']) or w['s'] < 0.5: continue
        rank = next((k for k, s in enumerate(STRONG) if s == w['w'] or (len(s) >= 3 and s in w['w'])), None)
        if rank is None or used.get(w['w'], 0) >= 3: continue
        cand.append((rank, w))
    cand.sort(key=lambda c: c[0]); pick = []
    for rank, w in cand:
        if len(pick) >= 3: break
        if all(abs(w['s'] - p['s']) >= 1.9 for p in pick): pick.append(w)
    pick.sort(key=lambda w: w['s'])
    kws = []
    for j, w in enumerate(pick):
        nxt = pick[j + 1]['s'] if j + 1 < len(pick) else t1
        d = round(max(0.7, min(1.8, nxt - w['s'] - 0.15, t1 - w['s'])), 1)
        used[w['w']] = used.get(w['w'], 0) + 1
        kws.append(dict(at=round(w['s'], 1), a=w['w'], t=DISP.get(w['w'], w['w']), d=d))
    last = i == len(bounds) - 1
    S.append(dict(img='%02d' % (i + 1), id='%02d' % (i + 1), t0=t0, t1=(DUR if last else t1), path=(Z if i % 2 == 0 else Z2) if not last else [[0, 1.0, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr=('zoom' if last else TR[i % 4]), kw=kws))
    lines.append('%02d [%.1f-%.1f] %s' % (i + 1, t0, t1, ''.join(w['w'] for w in ws)))
json.dump(dict(DUR=DUR, TITLE_END=10.2, FRONT=[], S=S, FULL=FULL), open('plan.json', 'w'), ensure_ascii=False, indent=1)
open('shots_text.txt', 'w', encoding='utf-8').write('\n'.join(lines))
print('DUR', DUR, 'shots', len(S), 'windows', [(f['s'], f['d']) for f in FULL], 'kws', sum(len(s['kw']) for s in S))
