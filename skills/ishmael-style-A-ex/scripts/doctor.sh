#!/bin/bash
# doctor.sh - checks that this machine has what ishmael-style-A-ex needs and prints how to fix what is missing.
# Usage: bash doctor.sh        (reads the same settings as the other scripts: config.sh / ~/.ishmael-style-A-ex.env)
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/config.sh"
bad=0; ok() { echo "  ok    $1"; }; miss() { echo "  MISSING  $1  -> $2"; bad=1; }
echo "Settings:"; echo "  skill  $ISHMAEL_SK"; echo "  work   $ISHMAEL_WORK"; echo "  models $ISHMAEL_MODELS"; echo "  raw    $ISHMAEL_RAW"; echo "  pictures $ISHMAEL_PICTURES"; echo "  asr    $ISHMAEL_ASR"
echo "Programs:"
hint() { case "$1" in
  python) echo "Windows: winget install -e --id Python.Python.3.12 | macOS: brew install python | Linux: sudo apt install python3 python-is-python3 python3-pip (or run install_deps.sh)";;
  node|npx) echo "Windows: winget install -e --id OpenJS.NodeJS.LTS | macOS: brew install node | Linux: sudo apt install nodejs npm (or run install_deps.sh)";;
  ffmpeg|ffprobe) echo "Windows: winget install -e --id Gyan.FFmpeg | macOS: brew install ffmpeg | Linux: sudo apt install ffmpeg (or run install_deps.sh)";;
esac; }
for c in python node npx ffmpeg ffprobe; do command -v $c >/dev/null 2>&1 && ok "$c" || miss "$c" "$(hint $c)"; done
echo "Python packages:"
for m in numpy onnxruntime PIL; do python -X utf8 -c "import $m" >/dev/null 2>&1 && ok "$m" || miss "python module $m" "pip install $( [ $m = PIL ] && echo pillow || echo $m )"; done
echo "Files:"
[ -f "$ISHMAEL_ASR/tokens.txt" ] && ok "Thai ASR model" || miss "Thai ASR model at $ISHMAEL_ASR" "download sherpa-onnx-zipformer-thai-2024-06-20 (k2-fsa/sherpa-onnx releases) and set ISHMAEL_ASR"
[ -f "$ISHMAEL_MODELS/rvm_mobilenetv3_fp32.onnx" ] && ok "RVM matting model" || miss "RVM matting model in $ISHMAEL_MODELS" "bash install_deps.sh (downloads it and checks its hash)"
[ -f "$ISHMAEL_SK/assets/click-source.wav" ] && ok "click sound" || miss "click sound" "reinstall the plugin"
echo "Image + video generator (Z-Image Turbo and WAN 2.2, NVIDIA GPU):"
if command -v nvidia-smi >/dev/null 2>&1; then echo "  gpu   $(nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>/dev/null | head -1)"; ok "NVIDIA GPU (recommended: RTX 5090, 32 GB)"
else miss "NVIDIA GPU / driver (nvidia-smi not found)" "install an NVIDIA graphics card and its driver; this ex build is not meant for a CPU-only PC"; fi
[ -f "$ISHMAEL_COMFY/main.py" ] && ok "ComfyUI" || miss "ComfyUI at $ISHMAEL_COMFY" "bash install_deps.sh"
"$ISHMAEL_COMFY_PY" -c "import torch;assert torch.version.cuda" >/dev/null 2>&1 && ok "ComfyUI python + CUDA torch" || miss "ComfyUI python with CUDA PyTorch at $ISHMAEL_COMFY_PY" "bash install_deps.sh"
"$ISHMAEL_COMFY_PY" -c "import torch;assert torch.cuda.is_available()" >/dev/null 2>&1 && ok "CUDA works (torch sees the GPU)" || miss "torch cannot use the GPU" "update the NVIDIA driver, then run: bash install_deps.sh"
for f in diffusion_models/z_image_turbo_bf16.safetensors text_encoders/qwen_3_4b_fp8_mixed.safetensors vae/ae.safetensors \
         diffusion_models/wan2.2_ti2v_5B_fp16.safetensors text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors vae/wan2.2_vae.safetensors; do
  [ -f "$ISHMAEL_SD_DIR/$f" ] && ok "$f" || miss "$f in $ISHMAEL_SD_DIR" "bash install_deps.sh"
done
echo "Optional:"
[ -d "$ISHMAEL_PICTURES" ] && ok "pictures folder" || echo "  note  pictures folder not found yet: $ISHMAEL_PICTURES (put or generate the cNNsXX_*.png images there)"
echo "HyperFrames: run  npx hyperframes --help  once; the first run downloads it (needs internet)."
[ $bad = 0 ] && echo "ALL REQUIRED ITEMS FOUND" || { echo "SOME ITEMS MISSING (see above)"; exit 1; }
