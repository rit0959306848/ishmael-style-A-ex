#!/bin/bash
# check_links.sh [--hash]  - maintainer tool: checks that every download link used by install_deps.sh still answers.
# --hash also downloads the RVM model and compares its SHA-256 with the one pinned in install_deps.sh.
R="$(cd "$(dirname "$0")/.." && pwd)"; S="$R/skills/ishmael-style-A-ex/scripts/install_deps.sh"; bad=0
for u in $(grep -ho 'https://[^" ]*\.\(onnx\|tar\.bz2\|safetensors\)' "$S" | sort -u); do
  code=$(curl -sIL --max-time 40 -o /dev/null -w "%{http_code}" "$u"); [ "$code" = 200 ] && echo "  ok    $code $u" || { echo "  BROKEN $code $u"; bad=1; }
done
if [ "$1" = "--hash" ]; then
  u=$(grep -ho 'https://[^" ]*\.onnx' "$S" | head -1); want=$(grep -o 'RVM_SHA="[0-9a-f]*"' "$S" | cut -d'"' -f2)
  T="$(mktemp)"; curl -sL --fail --max-time 120 -o "$T" "$u" && got=$(python -X utf8 -c "import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" "$T")
  [ "$got" = "$want" ] && echo "  ok    RVM hash matches" || { echo "  BROKEN RVM hash differs (got $got)"; bad=1; }; rm -f "$T"
fi
# model links of the Z-Image / WAN table are written with variables ($HF, $ZIMG, $WAN): expand them, then check each one
eval "$(grep -E '^(HF|ZIMG|WAN)=' "$S")"
for u in $(grep -E '^ "[a-z_]+\|[^|]+\|[0-9a-f]{64}\|' "$S" | sed -E 's/^ "[^|]+\|[^|]+\|[^|]+\|(.*)"$/\1/' | while read -r line; do eval "echo $line"; done); do
  code=$(curl -sIL --max-time 40 -o /dev/null -w "%{http_code}" "$u"); [ "$code" = 200 ] && echo "  ok    $code $u" || { echo "  BROKEN $code $u"; bad=1; }
done
[ $bad = 0 ] && echo "ALL LINKS OK" || { echo "SOME LINKS BROKEN: fix install_deps.sh and raise the version in .claude-plugin/plugin.json"; exit 1; }
