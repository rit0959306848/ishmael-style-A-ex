#!/bin/bash
# Key the green-screen speaker video into a VP9 alpha webm (30 fps) and cut the 3 full-screen speaker windows.
# usage: key_speaker.sh "<removed.mp4>" "<normal.mp4>" <hf/assets dir> f1s f1d f2s f2d f3s f3d
# Key colour 0x5CF889 worked for both clip 2 and 3 (check one frame first: ffmpeg -ss 30 -i removed.mp4 -frames:v 1 -vf "chromakey=0x5CF889:0.12:0.06,despill=type=green" t.png)
set -e
R="$1"; N="$2"; A="$3"; shift 3
ffmpeg -y -v error -i "$R" -an -vf "fps=30,chromakey=0x5CF889:0.12:0.06,despill=type=green,format=yuva420p" -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 33 -deadline realtime -cpu-used 5 -row-mt 1 -auto-alt-ref 0 -threads 8 "$A/speaker-keyed.webm"
i=1
while [ $# -ge 2 ]; do ffmpeg -y -v error -ss "$1" -t "$2" -i "$N" -an -r 30 -c:v libx264 -crf 18 -pix_fmt yuv420p "$A/spk-f$i.mp4"; i=$((i+1)); shift 2; done
