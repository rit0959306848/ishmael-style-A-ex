"""One-pass matte rebuild from the lossless matting output (keyed_raw.mov, ProRes 4444) -> final speaker-keyed webm.
alpha = lighten( harden(alpha_ai), static torso/mic mask, per-frame moving mask (book/hands, lower-left ROI), per-frame body mask (coat still in place) )
colour = c11 normal_sdr.mp4 (tone-mapped SDR). Single final VP9 encode, crf 15. Run from the clip folder (clip 11)."""
import os, subprocess, sys, numpy as np, cv2
from PIL import Image
W, H = 540, 960
RAW = 'clip11-vox/src/work/keyed_best.webm'; SDR = 'c11 normal_sdr.mp4'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'clip11-vox/hf/assets/speaker-keyed-new4.webm'
HARD = "alphaextract,format=gray,lut=y='clip((val-70)*255/100,0,255)'"
med = np.load('clip11-vox/src/work/median.npy'); m16 = med.astype(np.int16)

# ---- pre-pass: sampled hardened alpha -> static mask below the chin (full-res) and union-of-alpha (half-res)
Y0 = 1180
def sample(vf):
    cmd = ['ffmpeg', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', RAW, '-vf', vf, '-fps_mode', 'vfr', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']
    return subprocess.run(cmd, capture_output=True).stdout
raw = sample(HARD + ",select='not(mod(n,6))',crop=1080:%d:0:%d" % (1920 - Y0, Y0))
n = len(raw) // (1080 * (1920 - Y0)); a = np.frombuffer(raw[:n * 1080 * (1920 - Y0)], np.uint8).reshape(n, 1920 - Y0, 1080)
S = np.median(a, axis=0).astype(np.float32); del a, raw
static = np.zeros((1920, 1080), np.uint8); static[Y0:] = np.clip((S - 60) * 255 / 100, 0, 255).astype(np.uint8)
raw = sample(HARD + ",select='not(mod(n,6))',scale=%d:%d" % (W, H))
k = len(raw) // (W * H); al = np.frombuffer(raw[:k * W * H], np.uint8).reshape(k, H, W)
umax = cv2.dilate((np.percentile(al, 97, axis=0) > 128).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
del al, raw
print('pre-pass done: sampled', n, k, flush=True)

# ---- mic silhouette (half-res) from the median image
luma = 0.3 * m16[..., 0] + 0.59 * m16[..., 1] + 0.11 * m16[..., 2]
mic = np.zeros((H, W), np.uint8); box = np.zeros((H, W), bool); box[590:800, 195:345] = True
mic[(luma < 130) & box] = 255
mic = cv2.morphologyEx(mic, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
cn, _ = cv2.findContours(mic, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); mic[:] = 0
for c in cn:
    if cv2.contourArea(c) > 150: cv2.drawContours(mic, [c], -1, 255, -1)
cv2.ellipse(mic, (266, 848), (70, 25), 0, 0, 360, 255, -1); cv2.rectangle(mic, (250, 800), (281, 836), 255, -1); cv2.rectangle(mic, (258, 765), (274, 806), 255, -1)
mic = cv2.GaussianBlur(cv2.dilate(mic, np.ones((3, 3), np.uint8)), (3, 3), 0)
mic_full = np.array(Image.fromarray(mic).resize((1080, 1920), Image.BILINEAR))
# kill zones (full-res): real shelf books at the left and the chair back behind the shoulder. Inside them the AI/static alpha is dropped;
# only per-frame moving objects and the still coat (from the mask stream below) may show there.
keep_m = np.full((1920, 1080), 255, np.uint8)
for (x0, y0, x1, y1) in []:   # (kill zones dropped: they punched holes in the coat; colour rejection below does the job)
    keep_m[y0:y1, x0:x1] = 0
keep_m = cv2.GaussianBlur(keep_m, (9, 9), 0)
Image.fromarray(keep_m, 'L').save('clip11-vox/src/work/keep_zones.png')
Image.fromarray(np.minimum(np.maximum(static, mic_full), keep_m), 'L').save('clip11-vox/src/work/static_union.png')

# ---- coat torso from the median, restricted to what the AI ever caught
sat = m16.max(axis=2) - m16.min(axis=2)
b = ((sat < 45) & (luma > 140)).astype(np.uint8) * 255; b[:575] = 0; b[806:] = 0
b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
nn, lab, st, _ = cv2.connectedComponentsWithStats(b); keep = np.zeros_like(b)
for i in range(1, nn):
    if st[i, cv2.CC_STAT_AREA] > 3000: keep[lab == i] = 255
body = cv2.morphologyEx(cv2.bitwise_and(keep, umax), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0

# ---- main pass 1: per-frame mask streams -> two raw gray files (moving+body, reject) ; pass 2: one final encode
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SDR, '-vf', 'scale=%d:%d' % (W, H), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
roi = np.zeros((H, W), bool); roi[540:, :400] = True
zA = np.zeros((H, W), bool); zA[590:740, :80] = True                      # shelf (blue books) at the left
zD = np.zeros((H, W), bool)                                                # chair backs (dark mesh): left of / right of the shoulders
for (x0, y0, x1, y1) in [(95, 560, 170, 615), (440, 550, 540, 665), (445, 760, 480, 810)]: zD[y0:y1, x0:x1] = True
k_open = np.ones((3, 3), np.uint8); k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)); k_dil = np.ones((5, 5), np.uint8)
fs = W * H * 3; cnt = 0
fmv = open('clip11-vox/src/work/mv.raw', 'wb'); frj = open('clip11-vox/src/work/rej.raw', 'wb')
while True:
    d = rd.stdout.read(fs)
    if len(d) < fs: break
    f = np.frombuffer(d, np.uint8).reshape(H, W, 3).astype(np.int16)
    diff = np.abs(f - m16).max(axis=2)
    bl = cv2.dilate((((f[..., 2] - f[..., 0]) > 45) & zA).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    rej = (bl & zA) | (((0.3 * f[..., 0] + 0.59 * f[..., 1] + 0.11 * f[..., 2]) < 85) & zD)
    rej = cv2.GaussianBlur(cv2.dilate(rej.astype(np.uint8) * 255, k_dil), (5, 5), 0)
    mv = ((diff > 45) & roi).astype(np.uint8) * 255
    mv = cv2.morphologyEx(cv2.morphologyEx(mv, cv2.MORPH_OPEN, k_open), cv2.MORPH_CLOSE, k_close)
    cn, _ = cv2.findContours(mv, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); mv[:] = 0
    for c in cn:
        if cv2.contourArea(c) > 300: cv2.drawContours(mv, [c], -1, 255, -1)
    mv = cv2.dilate(mv, k_dil)
    mv = np.maximum(mv, ((body & (diff < 38)).astype(np.uint8)) * 255)
    fmv.write(cv2.GaussianBlur(mv, (5, 5), 0).tobytes()); frj.write(rej.tobytes()); cnt += 1
fmv.close(); frj.close(); rd.wait()
RAWG = ['-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '%dx%d' % (W, H), '-r', '30']
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', RAW, '-i', SDR] + RAWG + ['-i', 'clip11-vox/src/work/mv.raw'] + RAWG + ['-i', 'clip11-vox/src/work/rej.raw',
               '-loop', '1', '-i', 'clip11-vox/src/work/static_union.png', '-loop', '1', '-i', 'clip11-vox/src/work/keep_zones.png',
               '-filter_complex',
               '[0:v]' + HARD + '[h];[5:v]format=gray[kz];[h][kz]blend=all_mode=multiply:shortest=1[a0];[2:v]scale=1080:1920:flags=bilinear,format=gray[mv];[4:v]format=gray[su];'
               '[3:v]scale=1080:1920:flags=bilinear,format=gray,negate[nr];'
               '[a0][mv]blend=all_mode=lighten:shortest=1[a1];[a1][su]blend=all_mode=lighten:shortest=1[a2];[a2][nr]blend=all_mode=multiply:shortest=1[a];[1:v][a]alphamerge,format=yuva420p[o]',
               '-map', '[o]', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '15', '-deadline', 'good', '-cpu-used', '1', '-row-mt', '1',
               '-tile-columns', '2', '-auto-alt-ref', '0', '-threads', '8', '-r', '30', OUT], check=True)
os.remove('clip11-vox/src/work/mv.raw'); os.remove('clip11-vox/src/work/rej.raw')
print('frames', cnt, 'written', OUT)
