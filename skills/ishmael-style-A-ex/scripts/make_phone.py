"""Make phone1.png (516x120, transparent, IBM Plex Sans Thai Bold) with the user's own consultation number.

Usage: python -X utf8 make_phone.py "<number>" "<out png>" [--label "ปรึกษา :"]
Uses the headless Chrome that HyperFrames downloads (same as make_title.py), so Thai vowels are shaped correctly.
"""
import argparse, glob, html, os, pathlib, subprocess, sys, tempfile

from PIL import Image

SKILL = pathlib.Path(__file__).resolve().parent.parent


def find_chrome():
    root = os.path.expanduser("~/.cache/hyperframes/chrome/chrome-headless-shell/*/*/chrome-headless-shell")
    found = sorted(glob.glob(root) + glob.glob(root + ".exe"))
    if not found:
        sys.exit("headless Chrome not found: run  npx hyperframes browser ensure  first")
    return found[-1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("number")
    parser.add_argument("out")
    parser.add_argument("--label", default="ปรึกษา :")
    args = parser.parse_args()

    font = (SKILL / "assets" / "scaffold" / "fonts" / "IBMPlexSansThai-Bold.ttf").as_uri()
    text = html.escape(f"{args.label} {args.number}".strip())
    page = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:'P';src:url('{font}');}}
html,body{{margin:0;background:transparent;}}
#c{{width:516px;height:120px;display:flex;align-items:center;justify-content:center;overflow:hidden;}}
#t{{font-family:'P';font-size:46px;line-height:1.4;white-space:nowrap;color:#000;}}
</style></head><body><div id="c"><div id="t">{text}</div></div>
<script>document.fonts.ready.then(()=>{{const t=document.getElementById('t');let s=46;
while(t.offsetWidth>500&&s>16){{t.style.fontSize=(--s)+'px';}}}});</script></body></html>"""

    out = pathlib.Path(args.out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        source = pathlib.Path(temp) / "phone.html"
        source.write_text(page, encoding="utf-8")
        shot = pathlib.Path(temp) / "phone.png"
        subprocess.run([find_chrome(), "--default-background-color=00000000", "--hide-scrollbars",
                        "--window-size=516,120", "--virtual-time-budget=3000",
                        f"--screenshot={shot}", source.as_uri()], check=True, capture_output=True)
        image = Image.open(shot).convert("RGBA")
        image.save(out)
    print(out, image.size, "corner alpha", image.getpixel((0, 0))[3])


if __name__ == "__main__":
    main()
