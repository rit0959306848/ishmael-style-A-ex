#!/bin/bash
# Stage 2 helpers of the raw-to-clip queue (run after prep_clip.sh and after plan.json exists).
#   bash stage2.sh matte   <N>                                   RVM matting + speaker-keyed.webm (long: ~25-45 min)
#   bash stage2.sh windows <N> "<pill1>" "<big>" "<red>" "<pill3a>" "<pill3b>" [BIGPX]   full-screen windows + face tracking + title.png
set -e
CMD=$1; N=$2
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/config.sh"; PA="$ISHMAEL_WORK"; D="$PA/clip $N"; V="$D/clip$N-ishmael"; [ -d "$V" ] || V="$D/clip$N-vox"; SK="$ISHMAEL_SK"
if [ "$CMD" = matte ]; then
  cd "$D"
  python -X utf8 "$SK/scripts/run_rvm.py" 0.4 "c$N normal_sdr.mp4" "$V/src/work/rvm_alpha.mkv" > rvm.log 2>&1
  ffmpeg -y -v error -i "c$N normal_sdr.mp4" -i "$V/src/work/rvm_alpha.mkv" -filter_complex "[1:v]format=gray,lut=y='clip((val-60)*255/140,0,255)'[a];[0:v][a]alphamerge,format=yuva420p[o]" -map "[o]" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 15 -deadline good -cpu-used 1 -row-mt 1 -tile-columns 2 -auto-alt-ref 0 -threads 8 -r 30 "$V/hf/assets/speaker-keyed.webm"
  echo "MATTE_DONE clip $N frames $(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$V/hf/assets/speaker-keyed.webm")"
elif [ "$CMD" = windows ]; then
  cd "$D"
  W=($(python -X utf8 -c "import json;p=json.load(open('${V#$D/}/src/work/plan.json',encoding='utf-8'));print(' '.join('%s %s %s'%(f['id'],f['s'],f['d']) for f in p['FULL']))"))
  for i in 0 3 6; do ffmpeg -y -v error -ss ${W[$((i+1))]} -t ${W[$((i+2))]} -i "c$N normal_sdr.mp4" -c:v libx264 -crf 14 -preset medium -pix_fmt yuv420p -an "$V/hf/assets/spk-${W[$i]}.mp4"; done
  cd "$V/src/work"
  python -X utf8 face_track.py ../../hf face.json 1.0269 0 262.5 plan.json "../../../c$N normal_sdr.mp4" | grep -c detections
  BIGPX=${8:-262} python -X utf8 "$SK/scripts/make_title.py" ../../hf . "$3" "$4" "$5" "$6" "$7"
  python -X utf8 -c "
from PIL import Image
a=Image.open('../../hf/title.png').split()[3]; b=a.crop((0,230,1949,520)).getbbox(); print('headline bbox',b); assert b[0]>20 and b[2]<1929, 'TITLE TOO WIDE: pass a smaller BIGPX'"
  echo WINDOWS_DONE
fi
