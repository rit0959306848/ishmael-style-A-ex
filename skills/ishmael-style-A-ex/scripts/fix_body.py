"""Shoulder/torso dropout fix. body = coat-coloured static torso (from the temporal median) AND inside the union of what the AI matte ever caught.
Per frame, a body pixel is opaque while the frame still matches the median there (coat still in place); if an arm lifts away the pixel differs and is left to the AI matte.
alpha_new = lighten(alpha_in, body_mask_t)."""
import subprocess, numpy as np, cv2
from PIL import Image
W, H = 540, 960
med = np.load('clip11-vox/src/work/median.npy'); m = med.astype(np.int16)
sat = m.max(axis=2) - m.min(axis=2); luma = 0.3 * m[..., 0] + 0.59 * m[..., 1] + 0.11 * m[..., 2]
b = ((sat < 45) & (luma > 140)).astype(np.uint8) * 255
b[:575] = 0; b[806:] = 0
b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
n, lab, st, _ = cv2.connectedComponentsWithStats(b)
keep = np.zeros_like(b)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 3000: keep[lab == i] = 255

# union of the AI alpha over time (sampled), half-res
vf = "alphaextract,select='not(mod(n,6))',scale=%d:%d" % (W, H)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', 'clip11-vox/hf/assets/speaker-keyed.webm', '-vf', vf, '-fps_mode', 'vfr', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
k = len(raw) // (W * H); al = np.frombuffer(raw[:k * W * H], np.uint8).reshape(k, H, W)
umax = (np.percentile(al, 97, axis=0) > 128).astype(np.uint8) * 255      # caught in >= ~3 % of frames
umax = cv2.dilate(umax, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
body = cv2.bitwise_and(keep, umax)
body = cv2.morphologyEx(body, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
Image.fromarray(body).save('clip11-vox/src/work/body_final.png')
ov = med.copy(); ov[body > 0] = (0.5 * ov[body > 0] + 0.5 * np.array([255, 0, 0])).astype(np.uint8)
Image.fromarray(ov).save('clip11-vox/src/work/body_final_overlay.png')
print('body px', int((body > 0).sum()), 'sampled alpha frames', k, flush=True)

rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', 'c11 normal_sdr.mp4', '-vf', 'scale=%d:%d' % (W, H), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', 'clip11-vox/hf/assets/speaker-keyed.webm', '-i', 'c11 normal_sdr.mp4',
                       '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '%dx%d' % (W, H), '-r', '30', '-i', 'pipe:0',
                       '-filter_complex', '[0:v]alphaextract,format=gray[a0];[2:v]scale=1080:1920:flags=bilinear,format=gray[bm];[a0][bm]blend=all_mode=lighten:shortest=1[a];[1:v][a]alphamerge,format=yuva420p[o]',
                       '-map', '[o]', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '33', '-deadline', 'realtime', '-cpu-used', '5', '-row-mt', '1', '-auto-alt-ref', '0', '-threads', '8', '-r', '30',
                       'clip11-vox/hf/assets/speaker-keyed5.webm'], stdin=subprocess.PIPE)
fs = W * H * 3; cnt = 0; frac = []
bodyb = body > 0
while True:
    d = rd.stdout.read(fs)
    if len(d) < fs: break
    f = np.frombuffer(d, np.uint8).reshape(H, W, 3).astype(np.int16)
    same = (np.abs(f - m).max(axis=2) < 38)
    mk = ((bodyb & same).astype(np.uint8)) * 255
    mk = cv2.GaussianBlur(mk, (5, 5), 0)
    frac.append(float((bodyb & same).sum() / max(1, bodyb.sum())))
    wr.stdin.write(mk.tobytes()); cnt += 1
wr.stdin.close(); wr.wait(); rd.wait()
print('frames', cnt, 'body still matching median: mean %.2f min %.2f' % (np.mean(frac), np.min(frac)))
