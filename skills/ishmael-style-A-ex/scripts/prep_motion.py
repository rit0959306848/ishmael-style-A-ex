"""Prepare the 4-second WAN clips (motion/NN.mp4) so they can play as the background of a whole shot.

Usage:  python -I scripts/prep_motion.py "<clip folder>" "<hf/assets folder>" [--seconds 20]

For every <clip folder>/motion/NN.mp4 it writes <hf/assets>/plates/NN.mp4: the clip played ONCE (no looping); after its last frame the
frame is held until the file is --seconds long (at least as long as the longest shot that uses it),
scaled and cropped to 1080x1920, 30 fps, no sound, with the same slightly warm, slightly desaturated grade as the still plates.
gen.js uses plates/NN.mp4 instead of plates/NN.jpg when the file exists (and then does not use the cut-out layer for that shot).
Needs ffmpeg on the PATH.
"""
import argparse, os, shutil, subprocess, sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("clip")
    parser.add_argument("assets")
    parser.add_argument("--seconds", type=float, default=20.0)
    args = parser.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg not found on the PATH")
    src = os.path.join(args.clip, "motion")
    if not os.path.isdir(src):
        sys.exit(f"no motion folder {src}: run gen_motion.py first")
    out_dir = os.path.join(args.assets, "plates")
    os.makedirs(out_dir, exist_ok=True)
    grade = "eq=contrast=1.06:saturation=0.92,colorbalance=rs=0.02:bs=-0.02"
    scale = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30"
    for name in sorted(os.listdir(src)):
        if not name.lower().endswith(".mp4"):
            continue
        base = os.path.join(src, name)
        out = os.path.join(out_dir, name)
        # play once, then hold the last frame until --seconds
        hold = f"tpad=stop_mode=clone:stop_duration={args.seconds}"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", base, "-t", str(args.seconds),
                        "-vf", f"{scale},{grade},{hold}", "-an", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", out], check=True)
        print(f"{name} -> {out} ({args.seconds:.0f} s)", flush=True)


if __name__ == "__main__":
    main()
