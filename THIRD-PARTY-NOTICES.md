# Third-party notices

This package is MIT-licensed (see LICENSE). It uses the following third-party items, which keep their own licences.

| Item | How it is used | Licence |
|---|---|---|
| IBM Plex Sans Thai Bold (`skills/ishmael-style-A-ex/assets/scaffold/fonts/IBMPlexSansThai-Bold.ttf`) | bundled font for title cards | SIL Open Font License 1.1, text in `skills/ishmael-style-A-ex/assets/scaffold/fonts/OFL.txt` |
| Robust Video Matting model `rvm_mobilenetv3_fp32.onnx` (PeterL1n/RobustVideoMatting) | NOT bundled: `install_deps.sh` downloads it from the project's release page into the user's own folder and checks its SHA-256 | GPL-3.0 (upstream repository licence) |
| sherpa-onnx Thai zipformer ASR model `sherpa-onnx-zipformer-thai-2024-06-20` (k2-fsa/sherpa-onnx) | NOT bundled: downloaded by `install_deps.sh` from the official release page | the sherpa-onnx project is Apache-2.0; check the model card for the model file's own terms |
| ComfyUI v0.47.0 (comfyanonymous/ComfyUI) and PyTorch | NOT bundled: installed by `install_deps.sh` | ComfyUI GPL-3.0; PyTorch BSD-style |
| Z-Image Turbo `z_image_turbo_bf16`, Qwen3 4B text encoder `qwen_3_4b_fp8_mixed`, VAE `ae` (ComfyUI repack Comfy-Org/Z-Image-Turbo, original Tongyi-MAI/Z-Image-Turbo) | NOT bundled: downloaded from Hugging Face, hash-checked | the repository is tagged Apache-2.0 on Hugging Face (checked 2026-12-18); the `ae` VAE belongs to the FLUX.1 family, so check its upstream licence before commercial use |
| WAN 2.2 TI2V 5B `wan2.2_ti2v_5B_fp16`, `umt5_xxl_fp8_e4m3fn_scaled` text encoder, `wan2.2_vae` (ComfyUI repack Comfy-Org/Wan_2.2_ComfyUI_Repackaged, original Wan-AI/Wan2.2-TI2V-5B) | NOT bundled: downloaded from Hugging Face, hash-checked | tagged Apache-2.0 on Hugging Face (checked 2026-12-18) |
| HyperFrames, ffmpeg, Node.js, Python, numpy, onnxruntime, pillow | NOT bundled: installed by the user | their own licences |

The author's own assets (`click-source.wav`, `grain.png`, `phone1.png`) are covered by this package's MIT licence.
