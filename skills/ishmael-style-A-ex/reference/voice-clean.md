# voice-clean (part of ishmael-style-A-ex; owner-approved 2026-11-23, "version 4")

The owner listened to four candidates on `c2 sound.MP3` and chose this chain as "the best, beyond perfect". Use it on **all raw voice files from now on** unless he says otherwise.

## Run it
```
# run from this skill folder (scripts/ is next to SKILL.md)
python scripts/clean_voice.py "<raw sound file>" "<out>/voice.wav"
```
One command, ~1 min for 194 s. Needs `ffmpeg`, `numpy`, and `F:\audio-tools\deepfilter\deep-filter.exe` (`--df PATH` or env `DEEPFILTER_EXE` overrides). Output: **48 kHz stereo PCM16 WAV**, voice only, same timeline as the source (within ~0.03 s, so existing word timings/ASR stay valid).

## What the chain does (in order)
1. `deep-filter -D --pf` (DeepFilterNet 0.5.6) on a 48 kHz mono copy - removes hiss / steady noise (hiss above 6 kHz fell about 7 dB on c2).
2. Energy speech gate: frames above -27 dB are speech, pauses shorter than 0.20 s are bridged, islands shorter than 0.08 s or quiet short islands (peak < -19 dB, < 0.9 s = breaths) are dropped, 0.06 s pre / 0.16 s post pad, 50 ms fades. Everything else is muted to digital silence (the owner asked for real silence, not room tone).
3. Soften: `deesser=i=0.6:m=0.6:f=0.5`, `lowshelf f=200 g=+2.5`, `highshelf f=5000 g=-4`, `acompressor threshold=-26dB ratio=2.5 attack=20 release=250 makeup=1`.
4. `loudnorm I=-14 TP=-1.5 LRA=11` once, at the very end. Never put loudnorm mid-chain.

Tunables are constants at the top of `clean_voice.py` (THR, CLOSE, MINLEN, BREATH_*, PRE/POST/FADE, SOFT). If a word sounds clipped, widen POST / lower THR first. Softer or sharper tone = the `highshelf` / `lowshelf` gains in SOFT (the lighter version used -2.5 / +1.5 and deesser i=0.4).

## Rules
- **The output is the voice only.** Click SFX, music and any added sound go on **separate tracks** in the edit, never merged into this file or into the raw file (owner order 2026-11-23).
- Never overwrite the raw file; write the cleaned file next to the project (`hf/assets/voice.wav` for Ishmael-style clips).
- Keep WAV between stages; MP3 re-encoding of gated/processed audio crashed this machine's LAME encoder.
- Report to the owner what was muted (gate % kept) and say it was not auditioned unless he listened; offer to adjust.

## Known limits
- Room reverb is NOT removed (DeepFilterNet is not a de-reverb); reverb tails inside speech remain.
- Loud, short fricatives (ซ ส ฟ ช) can be mistaken for non-speech by the gate: on c2 about 4.4 s, 22.5 s, 120.8 s, 127.5 s were flagged earlier; the owner approved the result, but check by ear if a word sounds missing.
- `ffmpeg anlmdn` crashes the ffmpeg build on this machine; do not use it. `arnndn` works but removes less hiss than DeepFilterNet.

## Provenance and safety
- `deep-filter.exe` = official release v0.5.6 of Rikorose/DeepFilterNet (`deep-filter-0.5.6-x86_64-pc-windows-msvc.exe`), SHA-256 `75e11fa16445f560cb6b021521ddb89e89270d13b83089705d98776f58fd7915`, unsigned, not blocked by the machine's application control. The repo's license shows as NOASSERTION on GitHub (usually dual MIT/Apache); check the LICENSE file before any commercial claim.
- Do NOT use the crate/tool `denoize` (single-author, ~1 star, ~90 releases in weeks): vetted and rejected 2026-11-23.
- Audacity's AI effects (Intel OpenVINO plugins: noise suppression with DeepFilterNet, Whisper, Demucs) were considered; the owner tried them on another machine and chose to pull the models directly instead of driving Audacity.

## Use inside an Ishmael-style clip
Replace step "voice" with the cleaned WAV: `voice.wav` = output of this skill (the raw `cN sound.MP3` / `cN_sound_clean.mp3` stays as the ASR source; timings are unchanged). `sfx-click.wav` stays its own `<audio>`.
