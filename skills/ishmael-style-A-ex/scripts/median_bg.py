import subprocess, numpy as np
from PIL import Image
W, H = 540, 960
cmd = ['ffmpeg', '-v', 'error', '-i', 'c11 normal_sdr.mp4', '-vf', "select='not(mod(n,15))',scale=%d:%d" % (W, H), '-fps_mode', 'vfr', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
raw = subprocess.run(cmd, capture_output=True).stdout
n = len(raw) // (W * H * 3)
a = np.frombuffer(raw[:n * W * H * 3], np.uint8).reshape(n, H, W, 3)
med = np.median(a, axis=0).astype(np.uint8)
std = a.astype(np.float32).std(axis=0).mean(axis=2)
Image.fromarray(med).save('clip11-vox/src/work/median.png')
np.save('clip11-vox/src/work/median.npy', med)
Image.fromarray(np.clip(std * 6, 0, 255).astype(np.uint8)).save('clip11-vox/src/work/std.png')
print('frames', n, 'median saved')
