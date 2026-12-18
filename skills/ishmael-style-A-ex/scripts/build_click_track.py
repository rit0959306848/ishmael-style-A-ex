"""Build the keyword click SFX track: a click at red-keyword start times, but never closer than 5 s to the previous click (owner order 2026-11-25).
usage: python build_click_track.py <click_times.json> <click-source.wav> <out sfx-click.wav> <duration_s>
The source file has ~1.0 s of silence before the click; the click itself sits at 1.015-1.5 s, so cut that segment
(otherwise every click lands 1 s late)."""
import json, subprocess, sys, wave
import numpy as np
times, src, out, dur = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ar', '48000', '-ac', '2', '-f', 's16le', '-'], capture_output=True).stdout
c = np.frombuffer(raw, dtype=np.int16).reshape(-1, 2).astype(np.float32)[int(1.015 * 48000):int(1.5 * 48000)]
y = np.zeros((int((dur + 0.3) * 48000), 2), np.float32)
MIN_GAP = 5.0   # owner order 2026-11-25: no click if the previous kept click was less than 5 s earlier
last = -1e9; kept = 0
for t in sorted(json.load(open(times))):
    if t - last < MIN_GAP: continue
    last = t; kept += 1
    i = int(t * 48000); y[i:i + len(c)] += c[:len(y) - i]
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000)
w.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes()); w.close()
print('clicks kept', kept)
