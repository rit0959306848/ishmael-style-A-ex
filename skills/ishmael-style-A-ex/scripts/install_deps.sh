#!/bin/bash
# install_deps.sh [--yes|--dry-run]  - installs what ishmael-style-A-ex needs and can fetch: Python packages + the Thai ASR model + the RVM matting model
# + ComfyUI (CUDA PyTorch, NVIDIA GPU) and the six Z-Image Turbo / WAN 2.2 models (about 36.4 GB, all hash-checked).
# Nothing is installed without your OK (--yes skips the question). The ASR model (about 700 MB) comes from its official release page.
# Missing programs (python, node, ffmpeg) are installed with winget (Windows), brew (macOS) or apt (Linux). If it installs any, CLOSE and REOPEN Claude Code and run this script again.
# HyperFrames downloads itself on first `npx hyperframes`. Tested on Windows only.
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/config.sh"
URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-zipformer-thai-2024-06-20.tar.bz2"
PARENT="$(dirname "$ISHMAEL_ASR")"
RVM_URL="https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"
RVM_SHA="88d4531297118f595bf2fd60f6f566aec2e559393802d1f436c380f0cbbd2828"
RVM="$ISHMAEL_MODELS/rvm_mobilenetv3_fp32.onnx"
have() { command -v "$1" >/dev/null 2>&1; }
SYS=()
python -c "import sys" >/dev/null 2>&1 || SYS+=(python)
have node || SYS+=(node)
have ffmpeg || SYS+=(ffmpeg)
have git || SYS+=(git)
if have winget; then PM=winget; elif have brew; then PM=brew; elif have apt-get; then PM=apt; else PM=none; fi
sysid() { case "$PM:$1" in
  winget:python) echo "Python.Python.3.12";; winget:git) echo "Git.Git";; brew:git|apt:git) echo "git";; winget:node) echo "OpenJS.NodeJS.LTS";; winget:ffmpeg) echo "Gyan.FFmpeg";;
  brew:python) echo "python";; brew:node) echo "node";; brew:ffmpeg) echo "ffmpeg";;
  apt:python) echo "python3 python-is-python3 python3-pip python3-venv";; apt:node) echo "nodejs npm";; apt:ffmpeg) echo "ffmpeg";;
esac; }
echo "Plan:"
if [ ${#SYS[@]} -gt 0 ]; then
  if [ $PM = none ]; then echo "  0. MISSING programs: ${SYS[*]} - no package manager found (winget/brew/apt): install them by hand, then run this script again"
  else echo "  0. install the missing programs with $PM: ${SYS[*]}"; fi
else echo "  0. python, node and ffmpeg: already installed (skipped)"; fi
echo "  1. pip install numpy onnxruntime pillow"
if [ -f "$ISHMAEL_ASR/tokens.txt" ]; then echo "  2. Thai ASR model: already present at $ISHMAEL_ASR (skipped)"; NEED_ASR=0
else echo "  2. download the Thai ASR model (~700 MB) from $URL and unpack it into $PARENT"; NEED_ASR=1; fi
if [ -f "$RVM" ]; then echo "  3. RVM matting model: already present at $RVM (skipped)"; NEED_RVM=0
else echo "  3. download the RVM matting model (15 MB, GPL-3.0, official release page) into $ISHMAEL_MODELS and check its SHA-256"; NEED_RVM=1; fi
COMFY_TAG="v0.47.0"
HF="https://huggingface.co"
# folder | file name | sha256 | url
ZIMG="$HF/Comfy-Org/Z-Image-Turbo/resolve/main/split_files"
WAN="$HF/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files"
SD_MODELS=(
 "diffusion_models|z_image_turbo_bf16.safetensors|2407613050b809ffdff18a4ac99af83ea6b95443ecebdf80e064a79c825574a6|$ZIMG/diffusion_models/z_image_turbo_bf16.safetensors"
 "text_encoders|qwen_3_4b_fp8_mixed.safetensors|72450b19758172c5a7273cf7de729d1c17e7f434a104a00167624cba94f68f15|$ZIMG/text_encoders/qwen_3_4b_fp8_mixed.safetensors"
 "vae|ae.safetensors|afc8e28272cd15db3919bacdb6918ce9c1ed22e96cb12c4d5ed0fba823529e38|$ZIMG/vae/ae.safetensors"
 "diffusion_models|wan2.2_ti2v_5B_fp16.safetensors|456f901338bd9eadbded3828b819109a9b68e8a525ca5cf8d0049a69fcfeca1e|$WAN/diffusion_models/wan2.2_ti2v_5B_fp16.safetensors"
 "text_encoders|umt5_xxl_fp8_e4m3fn_scaled.safetensors|c3355d30191f1f066b26d93fba017ae9809dce6c627dda5f6a66eaa651204f68|$WAN/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors"
 "vae|wan2.2_vae.safetensors|e40321bd36b9709991dae2530eb4ac303dd168276980d3e9bc4b6e2b75fed156|$WAN/vae/wan2.2_vae.safetensors"
)
command -v nvidia-smi >/dev/null 2>&1 || echo "WARNING: no NVIDIA GPU / driver found (nvidia-smi). This ex build needs one (recommended RTX 5090, 32 GB); install the driver first."
# the check wants a CUDA build of PyTorch (not the CPU one the normal style-A plugin installs)
NEED_COMFY=0; [ -f "$ISHMAEL_COMFY/main.py" ] && "$ISHMAEL_COMFY_PY" -c "import torch,safetensors;assert torch.version.cuda" >/dev/null 2>&1 || NEED_COMFY=1
if [ $NEED_COMFY = 0 ]; then echo "  4. ComfyUI: already present at $ISHMAEL_COMFY (skipped)"
else echo "  4. install ComfyUI $COMFY_TAG (GPL-3.0) with CUDA PyTorch into $ISHMAEL_COMFY (several GB)"; fi
echo "  5. Z-Image Turbo + WAN 2.2 models into $ISHMAEL_SD_DIR (about 36.4 GB in total, present files are skipped; see THIRD-PARTY-NOTICES.md for their licences)"
[ "$1" = "--dry-run" ] && { echo "(dry run: nothing done)"; exit 0; }
if [ "$1" != "--yes" ]; then read -r -p "Proceed? [y/N] " a; case "$a" in y|Y|yes) ;; *) echo "cancelled"; exit 1;; esac; fi
if [ ${#SYS[@]} -gt 0 ]; then
  [ $PM = none ] && { echo "Install ${SYS[*]} by hand first."; exit 1; }
  for p in "${SYS[@]}"; do
    id="$(sysid $p)"
    case $PM in
      winget) winget install -e --id "$id" --accept-package-agreements --accept-source-agreements || exit 1;;
      brew) brew install $id || exit 1;;
      apt) sudo apt-get install -y $id || exit 1;;
    esac
  done
  echo "Programs installed. CLOSE and REOPEN Claude Code (so the new PATH is seen), then run this script again to finish the rest."
  exit 0
fi
python -X utf8 -m pip install numpy onnxruntime pillow || exit 1
if [ $NEED_ASR = 1 ]; then
  mkdir -p "$PARENT" && T="$PARENT/_asr_download.tar.bz2" && curl -L --fail -o "$T" "$URL" && tar -xjf "$T" -C "$PARENT" && rm -f "$T" || { echo "ASR download failed"; exit 1; }
fi
if [ $NEED_RVM = 1 ]; then
  mkdir -p "$ISHMAEL_MODELS" && curl -L --fail -o "$RVM.part" "$RVM_URL" || { echo "RVM download failed"; rm -f "$RVM.part"; exit 1; }
  GOT="$(python -X utf8 -c "import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" "$RVM.part")"
  if [ "$GOT" = "$RVM_SHA" ]; then mv "$RVM.part" "$RVM" && echo "RVM model ok (hash verified)"; else echo "RVM hash mismatch: expected $RVM_SHA got $GOT"; rm -f "$RVM.part"; exit 1; fi
fi
if [ $NEED_COMFY = 1 ]; then
  if [ ! -f "$ISHMAEL_COMFY/main.py" ]; then
    git clone --depth 1 --branch "$COMFY_TAG" https://github.com/comfyanonymous/ComfyUI "$ISHMAEL_COMFY" || { echo "ComfyUI download failed"; exit 1; }
  fi
  if [ ! -x "$ISHMAEL_COMFY_PY" ]; then
    python -X utf8 -m venv "$(dirname "$(dirname "$ISHMAEL_COMFY_PY")")" || { echo "could not create the ComfyUI environment"; exit 1; }
  fi
  # cu128 = CUDA 12.8 build, needed by RTX 50-series cards (Blackwell) and fine for older NVIDIA cards. macOS has no CUDA: not supported by this ex build.
  case "$(uname -s)" in Darwin) echo "macOS has no NVIDIA GPU: this ex build cannot generate images or video here"; exit 1;; *) IDX=(--index-url https://download.pytorch.org/whl/cu128);; esac
  "$ISHMAEL_COMFY_PY" -m pip install torch torchvision torchaudio "${IDX[@]}" || exit 1
  "$ISHMAEL_COMFY_PY" -X utf8 -m pip install -r "$ISHMAEL_COMFY/requirements.txt" || exit 1
fi
for m in "${SD_MODELS[@]}"; do
  IFS='|' read -r dir name sha url <<< "$m"; f="$ISHMAEL_SD_DIR/$dir/$name"
  [ -f "$f" ] && { echo "$name: already present"; continue; }
  mkdir -p "$ISHMAEL_SD_DIR/$dir" && curl -L --fail -C - -o "$f.part" "$url" || { echo "$name download failed (run again to resume)"; exit 1; }
  GOT="$(python -X utf8 -c "import hashlib,sys;print(hashlib.file_digest(open(sys.argv[1],'rb'),'sha256').hexdigest())" "$f.part")"
  if [ "$GOT" = "$sha" ]; then mv "$f.part" "$f" && echo "$name ok (hash verified)"; else echo "$name hash mismatch: expected $sha got $GOT"; rm -f "$f.part"; exit 1; fi
done
echo "Done. Now run: bash $(dirname "${BASH_SOURCE[0]}")/doctor.sh"
