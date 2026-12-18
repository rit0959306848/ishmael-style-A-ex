"""Pre-flight check of the owner's manual outputs (CapCut + ChatGPT steps) before any build work.
usage: python preflight.py "<clip folder>"      e.g. "<your work folder>/clip 3"
Prints OK / MISSING / WARN per item and the key numbers (duration, fps, size, image sizes). Read-only."""
import os, re, subprocess, sys, glob
from PIL import Image
d = sys.argv[1]; n = re.search(r'clip\s*(\d+)', d, re.I); n = n.group(1) if n else '?'
def probe(p, what):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0' if what == 'v' else 'a:0', '-show_entries', 'stream=width,height,r_frame_rate,duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip()
    return r
def line(ok, name, extra=''): print(('OK     ' if ok else 'MISSING'), name, extra)
for name in (f'c{n} normal.mp4', f'c{n} removed.mp4'):
    p = os.path.join(d, name); line(os.path.exists(p), name, probe(p, 'v') if os.path.exists(p) else '')
snd = [f for f in glob.glob(os.path.join(d, f'c{n}*sound*')) ]
line(bool(snd), 'sound (prefer c%s_sound_clean.mp3)' % n, ', '.join(os.path.basename(s) for s in snd))
if snd and not any('clean' in s.lower() for s in snd): print('WARN    no *_clean sound yet — ask the owner or denoise (highpass+afftdn+loudnorm) and say so')
t = os.path.join(d, f'c{n}.txt'); line(os.path.exists(t), f'c{n}.txt (CapCut auto-captions: expect ASR mistakes, no punctuation)')
imgs = sorted(glob.glob(os.path.join(d, 'image', '[0-9][0-9].jpg')))
line(len(imgs) == 15, 'image/01-15.jpg', f'{len(imgs)} found')
for p in imgs:
    w, h = Image.open(p).size; short = ' <- WARN small: soft when zoomed' if w * 1920 / h < 700 or w <= 900 else ''
    print('        ', os.path.basename(p), f'{w}x{h}', short)
for name, size in (('title.png', None), ('phone1.png', (516, 120))):
    p = os.path.join(d, 'image', name)
    if not os.path.exists(p): line(False, 'image/' + name); continue
    im = Image.open(p); ok = im.mode == 'RGBA' and (size is None or im.size == size)
    line(ok, 'image/' + name, f'{im.size} {im.mode}' + ('' if ok else '  <- needs transparent RGBA' + (f' {size}' if size else '')))
