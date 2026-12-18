# Maintaining ishmael-style-A-ex

## One source of truth
Edit the skill in this repository (`skills/ishmael-style-A-ex`), never in `~/.claude/skills`. Then run `bash tools/sync_to_local.sh` to refresh the copy Claude Code uses on your PC (the old copy is moved to `~/.claude/skills-backup/`). Your personal paths live in `~/.ishmael-style-A-ex.env`.

## Release checklist
1. `bash tools/check_links.sh --hash`: every download link answers and the RVM hash still matches.
2. `bash skills/ishmael-style-A-ex/scripts/doctor.sh` and `bash skills/ishmael-style-A-ex/scripts/install_deps.sh --dry-run` on your PC.
3. Make a short test clip with the new version.
4. Raise `version` in `.claude-plugin/plugin.json` (users only receive an update when it changes).
5. Update `THIRD-PARTY-NOTICES.md` if you added or changed any third-party file.
6. Commit, tag, push (ask first; publishing is outward-facing).

## ex build: what is still unverified (as of 2.5.0)
Never run end to end on an RTX 5090. Check on a real GPU before announcing a release: (1) `install_deps.sh` really installs CUDA PyTorch (cu128) and ComfyUI sees the GPU; (2) `gen_stills.py` makes a 704x1280 still with Z-Image Turbo, and its time per image; (3) `gen_motion.py` finishes a WAN clip (the `VAEDecodeTiled` / `CreateVideo` / `SaveVideo` nodes were never executed to the end); (4) `prep_motion.py` plus the video background inside a shot sub-composition passes `npx hyperframes check` and plays in Studio. Z-Image Turbo ignores the negative prompt at cfg 1.0: if image rules keep failing, test a higher `--cfg`.

## What breaks over time
- Download links (model release pages): run `check_links.sh` before every release and now and then.
- HyperFrames, onnxruntime, numpy, Node, winget package ids, the Claude Code plugin format: re-test after they change.
- The installer was tested on Windows 11 only; macOS/Linux branches are untested.

## Users
Public users report problems in the repository issues. Answer or document them; fixes go through the checklist above.
