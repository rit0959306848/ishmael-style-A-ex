"""Robust Video Matting over an SDR clip -> grayscale alpha (FFV1 mkv).
Usage: python -X utf8 run_rvm.py [ratio=0.4] [sdr_video=c11 normal_sdr.mp4] [out=clip11-vox/src/work/rvm_alpha.mkv]  (any clip: pass its own paths)"""
import subprocess, time, sys, numpy as np, onnxruntime as ort
W, H = 1080, 1920
MODEL = __import__('os').path.join(__import__('os').environ.get('ISHMAEL_MODELS') or __import__('os').path.expanduser('~/.ishmael-style-A-ex/models'), 'rvm_mobilenetv3_fp32.onnx')
SDR = sys.argv[2] if len(sys.argv) > 2 else 'c11 normal_sdr.mp4'
OUT = sys.argv[3] if len(sys.argv) > 3 else 'clip11-vox/src/work/rvm_alpha.mkv'; RATIO = float(sys.argv[1]) if len(sys.argv) > 1 else 0.4
so = ort.SessionOptions(); so.intra_op_num_threads = 8
s = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SDR, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '%dx%d' % (W, H), '-r', '30', '-i', 'pipe:0', '-c:v', 'ffv1', OUT], stdin=subprocess.PIPE)
rec = [np.zeros((1, 1, 1, 1), np.float32) for _ in range(4)]; n = 0; t0 = time.time(); fs = W * H * 3
while True:
    d = rd.stdout.read(fs)
    if len(d) < fs: break
    x = (np.frombuffer(d, np.uint8).reshape(H, W, 3).astype(np.float32) / 255).transpose(2, 0, 1)[None]
    out = s.run(None, {'src': x, 'r1i': rec[0], 'r2i': rec[1], 'r3i': rec[2], 'r4i': rec[3], 'downsample_ratio': np.array([RATIO], np.float32)})
    rec = out[2:]
    wr.stdin.write((np.clip(out[1][0, 0], 0, 1) * 255).astype(np.uint8).tobytes()); n += 1
    if n % 300 == 0: print(n, '%.0fs' % (time.time() - t0), flush=True)
wr.stdin.close(); wr.wait(); rd.wait()
print('done', n, 'frames in %.0fs' % (time.time() - t0))
