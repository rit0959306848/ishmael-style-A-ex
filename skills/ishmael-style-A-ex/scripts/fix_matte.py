"""Keep the microphone (static) and anything that moves in the lower-left zone (held book, hands) in the keyed speaker video.
alpha_new = lighten(alpha_ai, mic_mask, moving_mask). Colours come from the SDR video."""
import subprocess, numpy as np, cv2, sys
from PIL import Image
W, H = 540, 960
med = np.load('clip11-vox/src/work/median.npy').astype(np.int16)
luma = (0.3 * med[..., 0] + 0.59 * med[..., 1] + 0.11 * med[..., 2])

# ---- mic mask (half-res)
mic = np.zeros((H, W), np.uint8)
box = np.zeros((H, W), bool); box[590:800, 195:345] = True
mic[(luma < 130) & box] = 255
mic = cv2.morphologyEx(mic, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
cnts, _ = cv2.findContours(mic, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
mic[:] = 0
for c in cnts:
    if cv2.contourArea(c) > 150: cv2.drawContours(mic, [c], -1, 255, -1)
cv2.ellipse(mic, (266, 848), (70, 25), 0, 0, 360, 255, -1)          # base
cv2.rectangle(mic, (250, 800), (281, 836), 255, -1)                 # collar
cv2.rectangle(mic, (258, 765), (274, 806), 255, -1)                 # stand
mic = cv2.GaussianBlur(cv2.dilate(mic, np.ones((3, 3), np.uint8)), (3, 3), 0)
Image.fromarray(mic).resize((1080, 1920), Image.BILINEAR).save('clip11-vox/src/work/mic_mask.png')
print('mic mask area px (half-res):', int((mic > 128).sum()), flush=True)

# ---- moving mask stream
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', 'c11 normal_sdr.mp4', '-vf', 'scale=%d:%d' % (W, H), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                      stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', 'clip11-vox/hf/assets/speaker-keyed.webm', '-i', 'c11 normal_sdr.mp4',
                       '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '%dx%d' % (W, H), '-r', '30', '-i', 'pipe:0',
                       '-loop', '1', '-i', 'clip11-vox/src/work/mic_mask.png',
                       '-filter_complex',
                       '[0:v]alphaextract,format=gray[a0];[2:v]scale=1080:1920:flags=bilinear,format=gray[mv];[a0][mv]blend=all_mode=lighten:shortest=1[a1];'
                       '[3:v]format=gray[mm];[a1][mm]blend=all_mode=lighten:shortest=1[a];[1:v][a]alphamerge,format=yuva420p[o]',
                       '-map', '[o]', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '33', '-deadline', 'realtime', '-cpu-used', '5',
                       '-row-mt', '1', '-auto-alt-ref', '0', '-threads', '8', '-r', '30', 'clip11-vox/hf/assets/speaker-keyed4.webm'],
                      stdin=subprocess.PIPE)
roi = np.zeros((H, W), bool); roi[540:, :400] = True
k_open = np.ones((3, 3), np.uint8); k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)); k_dil = np.ones((5, 5), np.uint8)
n = 0; cov = []
fs = W * H * 3
while True:
    b = rd.stdout.read(fs)
    if len(b) < fs: break
    f = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.int16)
    d = np.abs(f - med).max(axis=2)
    m = ((d > 45) & roi).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k_open)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k_close)
    cn, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    m[:] = 0
    for c in cn:
        if cv2.contourArea(c) > 300: cv2.drawContours(m, [c], -1, 255, -1)
    m = cv2.GaussianBlur(cv2.dilate(m, k_dil), (5, 5), 0)
    cov.append(float((m > 128).mean()))
    wr.stdin.write(m.tobytes()); n += 1
wr.stdin.close(); wr.wait(); rd.wait()
print('frames', n, 'moving-mask coverage mean %.3f max %.3f' % (np.mean(cov), np.max(cov)))
