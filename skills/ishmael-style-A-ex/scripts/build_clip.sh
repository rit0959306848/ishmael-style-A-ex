#!/bin/bash
# Stage 3 of the raw-to-clip queue: stills -> project -> captions -> check -> render. Needs (already in place): plan.json, words.json, face.json, title.png,
# hf/assets/{speaker-keyed.webm,spk-f1..3.mp4,voice.wav}, and the stills $ISHMAEL_PICTURES/cNNsXX_*.png (see config.sh).
# usage: bash build_clip.sh <N> <IMG_xxxx> [norender]     prints BUILD_OK / errors; render result goes to hf/renders/clipN-IMG_xxxx-ishmael-style.mp4
set -e
N=$1; IMG=$2
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/config.sh"; PA="$ISHMAEL_WORK"; V="$PA/clip $N/clip$N-ishmael"; [ -d "$V" ] || V="$PA/clip $N/clip$N-vox"; SK="$ISHMAEL_SK"
cd "$V/src/work"
NIMG=$(python -X utf8 -c "import json;print(len(json.load(open('plan.json',encoding='utf-8'))['S']))")
DUR=$(python -X utf8 -c "import json;print(json.load(open('plan.json',encoding='utf-8'))['DUR'])")
python -X utf8 - "$N" "$NIMG" <<'EOF'
import sys, glob
from PIL import Image, ImageFilter
n, k = sys.argv[1], int(sys.argv[2])
for i in range(1, k + 1):
    f = sorted(glob.glob(__import__('os').environ['ISHMAEL_PICTURES'] + '/c%ss%02d_*.png' % (n, i)))[-1]
    Image.open(f).convert('RGB').resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 3)).save('../image/%02d.jpg' % i, quality=93)
print('stills', k)
EOF
NIMG=$NIMG python -X utf8 prep2.py .. ../../hf/assets | tail -1
node gen.js | tail -1
python -X utf8 "$SK/scripts/build_click_track.py" click_times.json "$SK/assets/click-source.wav" ../../hf/assets/sfx-click.wav "$DUR"
cp ../../hf/compositions/captions.html captions_base.html
node ovl_analyze.js ../../hf > ovl_hosts.json
node place_caps2.js captions_base.html face.json ovl_hosts.json ../../hf/compositions/captions.html --apply | tail -1
cd ../../hf
export HYPERFRAMES_EXTRACT_CACHE_DIR="${HYPERFRAMES_EXTRACT_CACHE_DIR:-$ISHMAEL_WORK/cache}"
npx -y hyperframes check --json > ../src/work/check.json 2>&1 || true
ERR=$(grep -a '"errorCount": [1-9]' ../src/work/check.json | head -1 || true)
[ -n "$ERR" ] && { echo "CHECK ERRORS: $ERR"; exit 2; }
echo "check ok; speaker frames: $(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 assets/speaker-keyed.webm) expected ~$(python -X utf8 -c "print(round($DUR*30))")"
echo BUILD_OK
[ "$3" = "norender" ] && exit 0
OUT="renders/clip$N-$IMG-ishmael-style.mp4"
[ -e "$OUT" ] && OUT="renders/clip$N-$IMG-ishmael-style-$(date +%H%M).mp4"
npx -y hyperframes render . -q looks -o "$OUT" > ../src/work/render.log 2>&1
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 "$OUT"
grep -a "rendered in" ../src/work/render.log | tail -1
echo "RENDER_DONE $OUT"
