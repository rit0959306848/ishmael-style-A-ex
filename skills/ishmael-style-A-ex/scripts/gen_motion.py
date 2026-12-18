"""Turn each still of one clip into a 4-second video with WAN 2.2 (TI2V 5B) in a local ComfyUI on an NVIDIA GPU (the "ex" build).

Usage (source scripts/config.sh first so personal settings are exported):
  . scripts/config.sh && python -I scripts/gen_motion.py "<clip folder>" [--only 3,7] [--force] [--steps 20] [--cfg 5]

Reads  <clip folder>/image/NN.jpg  (made by gen_stills.py, 704x1280) and, optionally,
       <clip folder>/motion_prompts.txt : one English line per image saying what moves (blank lines and # lines are ignored).
       A missing line falls back to a gentle default (slow natural movement, steady camera).
Writes <clip folder>/motion/NN.mp4  : 704x1280, 97 frames at 24 fps (about 4 s), no sound.
Existing files are kept, so an interrupted run continues where it stopped (--only / --force redo).
Then run prep_motion.py to extend the 4 s clips (hold the last frame) to the length of each shot.

Settings were taken from a test on the author's CPU PC (832x480, 20 steps, cfg 5, uni_pc, shift 8): the model loaded and ran,
but that test was stopped before the first video was finished, so the video-saving nodes are UNTESTED. Tell the author what you see.
Keep prompts about small, natural movement; WAN 5B often smears hands and faces when the motion is large.
"""
import argparse, os, shutil, sys, time

import comfy_common as cc

UNET = os.environ.get("ISHMAEL_WAN_UNET", "wan2.2_ti2v_5B_fp16.safetensors")
CLIP = os.environ.get("ISHMAEL_WAN_CLIP", "umt5_xxl_fp8_e4m3fn_scaled.safetensors")
VAE = os.environ.get("ISHMAEL_WAN_VAE", "wan2.2_vae.safetensors")
WIDTH, HEIGHT = int(os.environ.get("ISHMAEL_STILL_W", "704")), int(os.environ.get("ISHMAEL_STILL_H", "1280"))
FRAMES = int(os.environ.get("ISHMAEL_WAN_FRAMES", "97"))          # 4n+1; 97 frames at 24 fps = about 4 s
FPS = 24.0
DEFAULT_MOTION = "Slow gentle natural movement, steady camera, soft light, realistic documentary footage, no sudden changes."
# Same image content rules as the stills (owner order 2026-11-27); WAN uses cfg 5, so the negative prompt works here.
NEGATIVE = (
    "woman, female, nudity, bare skin, short sleeves, rolled up sleeves, distorted hands, extra fingers, deformed face, "
    "flicker, morphing, blurry, text, watermark, logo, fast motion"
)


def workflow(image_name, motion, seed, steps, cfg):
    n = cc.node
    return {
        "unet": n("UNETLoader", unet_name=UNET, weight_dtype="default"),
        "clip": n("CLIPLoader", clip_name=CLIP, type="wan"),
        "vae": n("VAELoader", vae_name=VAE),
        "model": n("ModelSamplingSD3", model=["unet", 0], shift=8.0),
        "pos": n("CLIPTextEncode", text=motion, clip=["clip", 0]),
        "neg": n("CLIPTextEncode", text=NEGATIVE, clip=["clip", 0]),
        "image": n("LoadImage", image=image_name),
        "latent": n("Wan22ImageToVideoLatent", vae=["vae", 0], start_image=["image", 0], width=WIDTH, height=HEIGHT,
                    length=FRAMES, batch_size=1),
        "sample": n("KSampler", model=["model", 0], positive=["pos", 0], negative=["neg", 0], latent_image=["latent", 0],
                    seed=seed, steps=steps, cfg=cfg, sampler_name="uni_pc", scheduler="simple", denoise=1.0),
        "decode": n("VAEDecodeTiled", samples=["sample", 0], vae=["vae", 0], tile_size=256, overlap=64,
                    temporal_size=16, temporal_overlap=4),
        "video": n("CreateVideo", images=["decode", 0], fps=FPS),
        "save": n("SaveVideo", video=["video", 0], filename_prefix="ishmael_ex_motion", format="auto", codec="auto"),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("clip")
    parser.add_argument("--only", help="image numbers to redo, e.g. 3,7")
    parser.add_argument("--force", action="store_true", help="redo every video")
    parser.add_argument("--steps", type=int, default=20)
    parser.add_argument("--cfg", type=float, default=5.0)
    args = parser.parse_args()

    image_dir = os.path.join(args.clip, "image")
    images = sorted(f for f in os.listdir(image_dir) if f.lower().endswith(".jpg")) if os.path.isdir(image_dir) else []
    if not images:
        sys.exit(f"no stills in {image_dir}: run gen_stills.py first")
    motions = []
    motion_file = os.path.join(args.clip, "motion_prompts.txt")
    if os.path.isfile(motion_file):
        with open(motion_file, encoding="utf-8-sig") as handle:
            motions = [line.strip() for line in handle if line.strip() and not line.startswith("#")]
    only = {int(n) for n in args.only.split(",")} if args.only else None
    out_dir = os.path.join(args.clip, "motion")
    os.makedirs(out_dir, exist_ok=True)

    todo = []
    for image in images:
        number = int(os.path.splitext(image)[0].rstrip("b"))     # 07.jpg -> 7
        path = os.path.join(out_dir, os.path.splitext(image)[0] + ".mp4")
        wanted = number in only if only else args.force or not os.path.exists(path)
        if wanted:
            motion = motions[number - 1] if number - 1 < len(motions) else DEFAULT_MOTION
            todo.append((image, motion, path))
    print(f"{len(images)} stills, {len(todo)} to animate (WAN 2.2 5B {WIDTH}x{HEIGHT}, {FRAMES} frames, {args.steps} steps, cfg {args.cfg})", flush=True)
    if not todo:
        return

    input_dir = os.path.join(cc.COMFY, "input")
    os.makedirs(input_dir, exist_ok=True)
    server = cc.start_server()
    try:
        for image, motion, path in todo:
            start = time.time()
            name = "ishmael_ex_" + image
            shutil.copy(os.path.join(image_dir, image), os.path.join(input_dir, name))
            seed = int.from_bytes(os.urandom(4), "little")
            sub, filename, kind = cc.run(workflow(name, motion, seed, args.steps, args.cfg), poll=5)[0]
            with open(path, "wb") as handle:
                handle.write(cc.download(sub, filename, kind))
            print(f"{os.path.basename(path)}  {time.time() - start:.0f}s  seed={seed}", flush=True)
    finally:
        if server:
            server.terminate()


if __name__ == "__main__":
    main()
