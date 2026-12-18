"""Crop every still to 9:16 around its subject, inpaint the subject out of the background plate (for 2.5D parallax),
apply one shared warm film grade, and write plates/cuts + shots.json for the HyperFrames generator."""
import json, os, sys
import cv2, numpy as np
from PIL import Image

SRC = sys.argv[1]      # src folder with image/ and cut/
OUT = sys.argv[2]      # hf/assets
CW, CH = 1512, 2688    # working size = 1.4x the 1080x1920 canvas (room to zoom)
os.makedirs(f'{OUT}/plates', exist_ok=True); os.makedirs(f'{OUT}/cuts', exist_ok=True)

# subjects whose cut-out is clean enough for a separate parallax layer
CUT_OK = set(os.environ.get('CUT_OK', '').split(','))-{''}
# manual horizontal focus (fraction of source width) where the alpha bbox is not the right centre
FOCUS_X = {'05': 0.5, '12': 0.66}


def grade(rgb):
    x = rgb.astype(np.float32) / 255.0
    x = 0.5 + (x - 0.5) * 1.06                       # a touch more contrast
    g = x.mean(axis=2, keepdims=True)
    x = g + (x - g) * 0.92                           # slightly less saturated
    x[..., 0] *= 1.025; x[..., 2] *= 0.975           # warm
    x = x * 0.965 + 0.025                            # lifted blacks
    return (np.clip(x, 0, 1) * 255).astype(np.uint8)


shots = []
for n in [f'{i:02d}' for i in range(1, int(os.environ.get('NIMG', '15')) + 1)]:
    im = Image.open(f'{SRC}/image/{n}.jpg').convert('RGB')
    W, H = im.size
    import os as _o
    cp = f'{SRC}/cut/{n}.png'
    cut = Image.open(cp).convert('RGBA') if _o.path.exists(cp) else Image.new('RGBA', im.size, (0, 0, 0, 0))
    if cut.size != im.size:
        cut = cut.resize(im.size, Image.LANCZOS)
    a = np.array(cut)[..., 3]
    ys, xs = np.where(a > 128)
    if len(xs) == 0:
        bx0, bx1, by0, by1 = 0, W, 0, H
    else:
        bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx = FOCUS_X.get(n, None)
    cx = cx * W if cx is not None else (bx0 + bx1) / 2
    ch = H; cw = round(ch * 9 / 16)
    x0 = int(max(0, min(W - cw, cx - cw / 2)))
    box = (x0, 0, x0 + cw, ch)
    plate = np.array(im.crop(box)); cutc = np.array(cut.crop(box))
    mask = (cutc[..., 3] > 20).astype(np.uint8) * 255
    has_cut = n in CUT_OK and mask.sum() > 0
    if has_cut:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
        m = cv2.dilate(mask, k)
        plate_bgr = cv2.cvtColor(plate, cv2.COLOR_RGB2BGR)
        fill = cv2.inpaint(plate_bgr, m, 5, cv2.INPAINT_TELEA)
        plate = cv2.cvtColor(fill, cv2.COLOR_BGR2RGB)
    plate = Image.fromarray(grade(plate)).resize((CW, CH), Image.LANCZOS)
    plate.save(f'{OUT}/plates/{n}.jpg', quality=90)
    lum = float(np.array(plate.convert('L').resize((108, 192)))[30:75].mean())   # brightness where the red words sit (y 300-750)
    info = {'id': n, 'hasCut': bool(has_cut), 'src': [W, H], 'crop': [x0, cw], 'lum': round(lum)}
    if has_cut:
        rgb = grade(cutc[..., :3])
        c2 = Image.fromarray(np.dstack([rgb, cutc[..., 3]]), 'RGBA').resize((CW, CH), Image.LANCZOS)
        c2.save(f'{OUT}/cuts/{n}.png', optimize=False)
        sx0 = max(0, bx0 - x0); sx1 = min(cw, bx1 - x0)
        s = 1920 / ch
        info.update(top=round(by0 * s), bottom=round(by1 * s), left=round(sx0 * s), right=round(sx1 * s))
    shots.append(info)
    print(n, 'cut' if has_cut else 'plate-only', info.get('top'), info.get('left'), info.get('right'), 'crop', x0, cw, 'of', W)
json.dump(shots, open(f'{OUT}/shots.json', 'w'), indent=1)
