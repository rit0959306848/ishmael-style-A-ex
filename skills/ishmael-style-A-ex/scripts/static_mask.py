import subprocess, numpy as np
from PIL import Image
Y0 = 1180; H = 1920 - Y0
vf = "alphaextract,select='not(mod(n,6))',crop=1080:%d:0:%d" % (H, Y0)
cmd = ['ffmpeg', '-v', 'error', '-c:v', 'libvpx-vp9', '-i', 'hf/assets/speaker-keyed.webm', '-vf', vf, '-fps_mode', 'vfr', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']
raw = subprocess.run(cmd, capture_output=True).stdout
n = len(raw) // (1080 * H)
a = np.frombuffer(raw[:n * 1080 * H], np.uint8).reshape(n, H, 1080)
print('frames sampled', n)
S = np.median(a, axis=0).astype(np.float32)
m = np.clip((S - 60) * 255 / 100, 0, 255).astype(np.uint8)
full = np.zeros((1920, 1080), np.uint8); full[Y0:] = m
Image.fromarray(full, 'L').save('src/work/static_mask.png')
print('mask coverage below chin: %.1f%%' % (100 * (m > 128).mean()))
