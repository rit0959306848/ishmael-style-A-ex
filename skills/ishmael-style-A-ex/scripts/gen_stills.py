"""Generate the 15 illustration stills of one clip with Z-Image Turbo in a local ComfyUI on an NVIDIA GPU (the "ex" build).

Usage (source scripts/config.sh first so personal settings are exported):
  . scripts/config.sh && python -I scripts/gen_stills.py "<clip folder>" [--only 3,7] [--force] [--steps 8] [--cfg 1.0]

Reads  <clip folder>/image_prompts.txt : one English prompt per line (blank lines and # lines are ignored).
Writes <clip folder>/image/01.jpg, 02.jpg, ... in the same order, 704x1280 (9:16-ish, the size the WAN step needs).
Existing files are kept, so an interrupted run continues where it stopped (--only / --force redo).
Needs ComfyUI with the Z-Image Turbo files installed by install_deps.sh (names below, env overridable).

Prompts. Every positive prompt gets the owner's image content rules appended when a person may appear (men only, long
sleeves, closed collar, no bare skin). The negative prompt carries the same rules as words to avoid. NOTE: Z-Image Turbo is a
distilled model that is meant to run at cfg 1.0, and at cfg 1.0 ComfyUI ignores the negative prompt completely. So the
negative text is wired in and takes effect only when you raise --cfg (try 1.5 to 2.5; untested here, the look can change).
Because of that the rules are ALSO written into the positive prompt, and every image must still be looked at before use.
"""
import argparse, io, os, random, re, sys, time

from PIL import Image

import comfy_common as cc

UNET = os.environ.get("ISHMAEL_ZIMG_UNET", "z_image_turbo_bf16.safetensors")
CLIP = os.environ.get("ISHMAEL_ZIMG_CLIP", "qwen_3_4b_fp8_mixed.safetensors")
VAE = os.environ.get("ISHMAEL_ZIMG_VAE", "ae.safetensors")
WIDTH, HEIGHT = int(os.environ.get("ISHMAEL_STILL_W", "704")), int(os.environ.get("ISHMAEL_STILL_H", "1280"))

# Owner's image content rules (2026-11-27), written as things to avoid (negative prompt) ...
NEGATIVE = (
    "woman, women, girl, female, lady, nudity, naked, shirtless, bare chest, bare shoulders, bare arms, short sleeves, "
    "rolled up sleeves, sleeveless, tank top, shorts, cleavage, unbuttoned collar, cartoon, illustration, painting, "
    "plastic skin, waxy skin, deformed hands, extra fingers, bad anatomy, text, letters, logo, watermark, lowres, blurry"
)
# ... and as things to show (positive prompt), added only when a person may be in the picture
RULES_POSITIVE = (
    " Every person in the picture is a man wearing a long-sleeved shirt buttoned at the collar and at the cuffs and long "
    "trousers, the sleeves reaching the wrists."
)
PERSON = re.compile(r"\b(man|men|male|doctor|patient|person|people|boy|father|son|student|worker|nurse|teacher|figure|"
                    r"silhouette|hand|hands|face|portrait|someone|he|his)\b", re.I)


def workflow(prompt, seed, steps, cfg):
    if PERSON.search(prompt):
        prompt = prompt.rstrip() + RULES_POSITIVE
    n = cc.node
    return {
        "unet": n("UNETLoader", unet_name=UNET, weight_dtype="default"),
        "clip": n("CLIPLoader", clip_name=CLIP, type="lumina2"),
        "vae": n("VAELoader", vae_name=VAE),
        "model": n("ModelSamplingAuraFlow", model=["unet", 0], shift=3.0),
        "pos": n("CLIPTextEncode", text=prompt, clip=["clip", 0]),
        "neg": n("CLIPTextEncode", text=NEGATIVE, clip=["clip", 0]),
        "latent": n("EmptySD3LatentImage", width=WIDTH, height=HEIGHT, batch_size=1),
        "sample": n("KSampler", model=["model", 0], positive=["pos", 0], negative=["neg", 0], latent_image=["latent", 0],
                    seed=seed, steps=steps, cfg=cfg, sampler_name="res_multistep", scheduler="simple", denoise=1.0),
        "decode": n("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": n("SaveImage", images=["decode", 0], filename_prefix="ishmael_ex_still"),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("clip")
    parser.add_argument("--only", help="image numbers to redo, e.g. 3,7")
    parser.add_argument("--force", action="store_true", help="redo every image")
    parser.add_argument("--steps", type=int, default=8)
    parser.add_argument("--cfg", type=float, default=float(os.environ.get("ISHMAEL_ZIMG_CFG", "1.0")),
                        help="1.0 = the model's normal setting (negative prompt ignored); above 1.0 the negative prompt works")
    args = parser.parse_args()

    prompt_file = os.path.join(args.clip, "image_prompts.txt")
    if not os.path.isfile(prompt_file):
        sys.exit(f"missing {prompt_file}")
    with open(prompt_file, encoding="utf-8-sig") as handle:
        prompts = [line.strip() for line in handle if line.strip() and not line.startswith("#")]
    only = {int(n) for n in args.only.split(",")} if args.only else None
    out_dir = os.path.join(args.clip, "image")
    os.makedirs(out_dir, exist_ok=True)

    todo = []
    for number, prompt in enumerate(prompts, 1):
        path = os.path.join(out_dir, f"{number:02d}.jpg")
        wanted = number in only if only else args.force or not os.path.exists(path)
        if wanted:
            todo.append((number, prompt, path))
    print(f"{len(prompts)} prompts, {len(todo)} to generate (Z-Image Turbo {WIDTH}x{HEIGHT}, {args.steps} steps, cfg {args.cfg})", flush=True)
    if not todo:
        return

    server = cc.start_server()
    try:
        for number, prompt, path in todo:
            start = time.time()
            seed = random.randint(1, 2**31)
            sub, name, kind = cc.run(workflow(prompt, seed, args.steps, args.cfg))[0]
            Image.open(io.BytesIO(cc.download(sub, name, kind))).convert("RGB").save(path, quality=95)
            print(f"{number:02d}.jpg  {time.time() - start:.0f}s  seed={seed}", flush=True)
    finally:
        if server:
            server.terminate()


if __name__ == "__main__":
    main()
