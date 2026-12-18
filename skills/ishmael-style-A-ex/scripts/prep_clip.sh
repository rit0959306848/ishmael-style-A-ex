#!/bin/bash
# Stage 1 of the raw-to-clip queue: from a raw IMG_*.MOV make folders, sound, SDR video, cleaned voice, scaffold and a draft ASR transcript.
# usage: bash prep_clip.sh <N> <IMG_xxxx>      (run anywhere; paths below are the owner's)
set -e
N=$1; IMG=$2
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/config.sh"; PA="$ISHMAEL_WORK"; RAW="$ISHMAEL_RAW/$IMG.MOV"
SK="$ISHMAEL_SK"; D="$PA/clip $N"; V="$D/clip$N-ishmael"; H11="$SK/assets/scaffold"
[ -f "$RAW" ] || { echo "missing raw $RAW"; exit 1; }
[ -e "$V" ] && { echo "clip $N already exists, not overwriting"; exit 1; }
mkdir -p "$D/image" "$V/src/work" "$V/src/image" "$V/src/cut" "$V/hf/assets/fonts" "$V/hf/compositions" "$V/hf/renders"
cd "$D"
ffmpeg -y -v error -i "$RAW" -vn -ac 2 -ar 48000 "c$N sound.wav"
ffmpeg -y -v error -i "$RAW" -vf "fps=30,zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,scale=1080:1920" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 14 -preset medium -an "c$N normal_sdr.mp4"
MEAN=$(ffmpeg -v info -i "c$N sound.wav" -af volumedetect -f null - 2>&1 | grep mean_volume | sed 's/.*mean_volume: //; s/ dB//')
echo "mean volume $MEAN dB"
python -X utf8 "$SK/scripts/clean_voice.py" "$D/c$N sound.wav" "$V/hf/assets/voice.wav" --thr -40 --breath-peak -32 | tail -2
cp "$H11/package.json" "$H11/hyperframes.json" "$H11/AGENTS.md" "$H11/CLAUDE.md" "$V/hf/"; cp "$H11/fonts/IBMPlexSansThai-Bold.ttf" "$V/hf/assets/fonts/"; cp "$H11/grain.png" "$V/hf/assets/"; cp "$H11/phone1.png" "$V/hf/phone1.png"; [ -f "$PA/phone1.png" ] && cp "$PA/phone1.png" "$V/hf/phone1.png"   # your own consultation-number image (516x120 transparent PNG) in the work folder wins over the placeholder
printf '{\n  "id": "clip%s",\n  "name": "clip%s",\n  "createdAt": "2026-11-25T08:00:00.000Z"\n}\n' $N $N > "$V/hf/meta.json"
cd "$V/src/work"
ffmpeg -y -v error -i "$D/c$N sound.wav" -ac 1 -ar 16000 audio16k.wav
python -X utf8 "$SK/scripts/asr_align_ort.py" audio16k.wav - timing.json | tail -1
cp "$SK/scripts/"{mkwords.js,gen_plan.js,prep2.py,face_track.py,ovl_analyze.js,place_caps2.js,build_click_track.py} . ; mv gen_plan.js gen.js
python -X utf8 - <<'EOF'
import json
d=json.load(open('timing.json',encoding='utf-8')); s=''; last=0
for t,ch in d['chars']:
    if t-last>1.5: s+='\n[%.1f] '%t
    s+=ch; last=t
open('draft.txt','w',encoding='utf-8').write('dur %.2f\n'%d['dur']+s); print('dur',d['dur'])
EOF
echo "PREP DONE clip $N from $IMG"
