"""Make title.png (transparent, IBM Plex Sans Thai Bold, no italics) in the clip-11 style: navy pill / big navy+red headline with white outline / pill with light-blue divider.
Usage: python -X utf8 make_title.py <hf_dir> <work_dir> "<pill1>" "<big plain>" "<big red>" "<pill3 white>" "<pill3 light>"
Needs the font at <hf_dir>/assets/fonts/IBMPlexSansThai-Bold.ttf. Output <hf_dir>/title.png (1949x807 RGBA)."""
import glob, os, subprocess, sys
from PIL import Image
hf, work, p1, big, red, p3a, p3b = sys.argv[1:8]
BIGPX = os.environ.get('BIGPX', '262')   # lower it (e.g. 210) when the headline is longer than ~12 Thai characters
hf = os.path.abspath(hf); work = os.path.abspath(work)
font = (hf + '/assets/fonts/IBMPlexSansThai-Bold.ttf').replace('\\', '/')
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:'IBM Plex Sans Thai';font-weight:700;font-style:normal;src:url('file:///{font}');}}
html,body{{margin:0;background:transparent;}}
#c{{width:1949px;height:807px;position:relative;font-family:'IBM Plex Sans Thai',sans-serif;font-weight:700;font-style:normal;text-align:center;}}
.pill{{position:absolute;left:50%;transform:translateX(-50%);background:#0F2A5C;color:#fff;border-radius:90px;white-space:nowrap;line-height:1.2;}}
#p1{{top:40px;font-size:92px;padding:16px 72px 28px;}}
#big{{position:absolute;left:0;width:1949px;top:236px;font-size:{BIGPX}px;line-height:1.1;white-space:nowrap;color:#0F2A5C;-webkit-text-stroke:11px #fff;letter-spacing:6px;paint-order:stroke fill;}}
#big b{{color:#C1121F;font-weight:700;}}
#p3{{top:630px;font-size:92px;padding:14px 64px 26px;}}
#p3 span.sep{{display:inline-block;width:6px;height:96px;background:#5AA9F0;margin:0 44px;vertical-align:middle;}}
#p3 span.lt{{color:#9FD0FF;}}
.ln{{position:absolute;top:716px;height:10px;background:#4EA3F5;}}
</style></head><body><div id="c">
<div class="pill" id="p1">{p1}</div>
<div id="big">{big}<b>{red}</b></div>
<div class="ln" style="left:96px;width:270px"></div><div class="ln" style="right:96px;width:270px"></div>
<div class="pill" id="p3">{p3a}<span class="sep"></span><span class="lt">{p3b}</span></div>
</div></body></html>"""
os.makedirs(work, exist_ok=True)
hp = work + '/title.html'; open(hp, 'w', encoding='utf-8').write(html)
chrome = sorted(glob.glob(os.path.expanduser('~/.cache/hyperframes/chrome/chrome-headless-shell/*/*/chrome-headless-shell.exe')))[-1]
raw = work + '/title_raw.png'
subprocess.run([chrome, '--default-background-color=00000000', '--hide-scrollbars', '--window-size=1949,807', '--screenshot=' + raw, 'file:///' + hp.replace('\\', '/')], check=True, capture_output=True)
im = Image.open(raw).convert('RGBA'); im.save(hf + '/title.png')
print('title.png', im.size, 'corner alpha', im.getpixel((0, 0))[3])
