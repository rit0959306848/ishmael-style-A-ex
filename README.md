# ishmael-style-A-ex (Claude Code plugin)

The **high-spec edition of style A** (version 2.5.0). It makes **Vox-style vertical (1080x1920) Thai talking-head explainer clips** with HyperFrames: keyed speaker at the bottom, three full-screen speaker windows, red kinetic keywords, word-timed captions that dodge the face, click SFX, voice clean-up, RVM matting and a title card. The difference from plain style A: the 15 illustration stills are made locally with **Z-Image Turbo** (a positive and a negative prompt that follow the author's image rules) and every still is then **animated into its own 4-second video with WAN 2.2** (15 stills = 15 clips). It needs an **NVIDIA GPU** (recommended RTX 5090 with 32 GB). Skill name: `ishmael-style-A-ex`. สกิลทำคลิปแนวตั้งสไตล์ Vox ภาษาไทย รุ่นสเปกสูง (ภาพจาก Z-Image แล้วขยับด้วย WAN) ต้องใช้การ์ดจอ NVIDIA

> **Status: never tested end to end.** The Z-Image and WAN workflows were built from tests on a CPU-only PC (one image worked, the WAN video was stopped before it finished), and nothing has run on an RTX 5090 yet. See "What is not verified" below.

## Quick start (3 steps)
1. Have Claude Code (on Windows it needs Git for Windows) and an NVIDIA GPU with a current driver.
2. In Claude Code run, one after the other:
   `/plugin marketplace add rit0959306848/ishmael-style-A-ex` then `/plugin install ishmael-style-A-ex@ishmael-style-A-ex-marketplace`
3. Tell Claude: **"set up ishmael-style-A-ex"**. Claude asks for your four folders and where to save the settings file, runs the machine check, and, with your OK, runs the installer: missing programs (Python, Node.js, ffmpeg via winget / brew / apt), the Python packages, the Thai ASR model (700 MB), the RVM matting model (15 MB), ComfyUI with **CUDA PyTorch**, and the six Z-Image Turbo / WAN 2.2 model files (**about 36.4 GB**, all hash-checked). Allow about **60 GB** of free disk space for the setup, plus about 25-30 GB of frame cache per clip while it is being edited or rendered. If it had to install programs, close and reopen Claude Code and say "continue the setup". Then say "make a clip from <your video>".

Windows 11 is the only system the author's tests ran on; the installer does not support macOS (no NVIDIA GPU there). **Windows shortcut:** `powershell -ExecutionPolicy Bypass -File setup-windows.ps1` (it asks first; `-DryRun` only shows the plan).

## How a clip is made (what the skill does)
1. Finds the video files in the folder you name.
2. Cleans the voice (denoise, removes noise and breathing).
3. Transcribes with word timing and fixes wrong words.
4. Writes 15 prompts from what is said.
5. **Makes 15 stills locally with Z-Image Turbo** (704x1280) and checks each against the image rules; any that fails is made again.
6. **Turns each still into its own 4-second video with WAN 2.2** (704x1280, 97 frames, 24 fps); `prep_motion.py` plays it once and holds the last frame for the rest of the shot (no looping).
7. Cuts out the background and separates the speaker (RVM).
8. Assembles the clip: moving backgrounds, red keywords, click sounds, captions, title and phone number.
9. Opens it in HyperFrames Studio for hand edits; it renders only when you say so.

## Requirements
| Needs | Recommended | Notes |
|---|---|---|
| NVIDIA GPU + driver | RTX 5090, 32 GB VRAM | the installer uses the CUDA 12.8 PyTorch build (needed by RTX 50-series, fine for older cards). Cards with less memory may need `ISHMAEL_COMFY_ARGS=--lowvram`; untested |
| RAM / disk | 32 GB RAM, 60 GB free + cache | model files alone are 36.4 GB |
| Python 3 + numpy, onnxruntime, pillow | Python 3.12 | `winget install -e --id Python.Python.3.12` |
| Node.js, ffmpeg + ffprobe, HyperFrames | Node 24, ffmpeg 9 | HyperFrames downloads itself on first use |
| Git (Windows only, needed by Claude Code) | Git 2.55 | `winget install -e --id Git.Git` |

`scripts/doctor.sh` prints what is missing and the command to fix it; `scripts/install_deps.sh` runs it for you after asking (`--dry-run` shows the plan only).

## Settings (nothing is hard-coded)
On first use Claude asks for four folders and where to save the settings file (suggested `~/.ishmael-style-A-ex.env`): `ISHMAEL_WORK` (project folders), `ISHMAEL_RAW` (raw videos), `ISHMAEL_PICTURES`, `ISHMAEL_ASR`. To reuse a ComfyUI you already have set `ISHMAEL_COMFY`, `ISHMAEL_COMFY_PY` (it must have CUDA PyTorch) and `ISHMAEL_SD_DIR` (a folder with `diffusion_models/`, `text_encoders/`, `vae/`). Other options are in `skills/ishmael-style-A-ex/ishmael-style-A-ex.env.example`. The plugin uses its own folder `~/.ishmael-style-A-ex`, so it does not clash with plain style A.

## Image rules (the author's house rules for his channel)
No women in any picture; every man fully clothed (long sleeves, closed collar, long trousers); no nudity or bare skin; no depiction of the Prophet. `gen_stills.py` appends these rules to every positive prompt that may show a person and also sends them as the negative prompt. **Z-Image Turbo is a distilled model that runs at cfg 1.0, where the negative prompt has no effect**; to make it count, raise `--cfg` (1.5-2.5, untested, the look may change). WAN runs at cfg 5, where its negative prompt works. Every still and every clip must still be looked at before use. Change the rules for your own use.

## Your consultation number
Before your first clip Claude asks which phone number to show, makes `phone1.png` (516x120, transparent) with `scripts/make_phone.py` and keeps it in your work folder. The shipped `0XX-XXX-XXXX` image is only a placeholder.

## What is not verified (as of 2.5.0)
- No full run on an RTX 5090; time per still and per WAN clip are **not measured**.
- The WAN video-saving nodes (`VAEDecodeTiled`, `CreateVideo`, `SaveVideo`) were never executed to the end; the author's CPU test stopped after about 7 of 20 steps.
- A video background inside a shot (made by `prep_motion.py`, used by `gen.js`) has not been run through `npx hyperframes check` or Studio.
- The CUDA installer path (cu128 PyTorch) was never executed; `install_deps.sh --dry-run` and the download links (`tools/check_links.sh`) were checked.
- Z-Image may roll up sleeves or open collars when told otherwise; WAN 5B can smear hands and faces when the movement is large. Keep movement prompts small.

## What the plugin does NOT contain
HyperFrames, Python, Node.js, ffmpeg, the Thai ASR model, the RVM model, ComfyUI and all image/video models are fetched by `install_deps.sh` on demand (bundling them would make the plugin huge and mix in other licences). Licences: this package is MIT (`LICENSE`); third-party details in `THIRD-PARTY-NOTICES.md` (the RVM model is GPL-3.0 upstream and is downloaded, not bundled; the Z-Image and WAN repositories are tagged Apache-2.0, check the FLUX-family `ae` VAE upstream before commercial use).

## Updates and notes
Updates reach users only when `version` in `.claude-plugin/plugin.json` is raised (maintainer: bump it on every release). `SKILL.md` contains the author's own working rules and an optional persona bullet ("Ishmael"); other users may delete that bullet. Only still frames and files were checked during development; audio and motion were not auditioned.
