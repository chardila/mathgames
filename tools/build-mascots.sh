#!/usr/bin/env bash
# Builds mascots/<id>.webp: one small sheet per character, 5 columns x 2 rows,
# 200 px per cell, transparent. Cell order: neutral, blink, heart, sparkle,
# surprised, special, bashful, sleepy, dizzy, delighted.
#
# Source art: https://github.com/nilbuild/page-mascot (MIT, see mascots/LICENSE).
# The neutral face is the centre cell of each <id>-directions sheet; the nine
# other cells are the nine cells of <id>-reactions, in order. Both source
# sheets are 1080x1080 with 360 px cells numbered 0-8 by rows.
# "special" (cell 5 of reactions) is a wink for some characters and star eyes
# for others; the app uses it only for "magic" moments, where both fit.
#
# Needs ImageMagick (with webp) and curl. Run from the repository root:
#   bash tools/build-mascots.sh
set -euo pipefail

IDS="fox cat bunny panda penguin otter dino frog bear deer hamster hedgehog koala mouse owl pug raccoon redpanda sheep sloth tiger"
BASE="https://raw.githubusercontent.com/nilbuild/page-mascot/main/public/mascots"
OUT="mascots"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

command -v convert >/dev/null || { echo "ImageMagick (convert) is required" >&2; exit 1; }
mkdir -p "$OUT"

# cell <sheet.png> <index 0-8> <out.png>: crop one 360 px cell and shrink it.
cell() {
  local x=$(( ($2 % 3) * 360 )) y=$(( ($2 / 3) * 360 ))
  convert "$1" -crop "360x360+$x+$y" +repage -resize 200x200 "$3"
}

for id in $IDS; do
  for kind in directions reactions; do
    curl -fsSL "$BASE/$id-$kind.webp" -o "$TMP/$id-$kind.webp"
    convert "$TMP/$id-$kind.webp" "$TMP/$id-$kind.png"
  done
  cell "$TMP/$id-directions.png" 4 "$TMP/c0.png"
  for i in 0 1 2 3 4 5 6 7 8; do
    cell "$TMP/$id-reactions.png" "$i" "$TMP/c$((i + 1)).png"
  done
  convert -background none \
    \( "$TMP/c0.png" "$TMP/c1.png" "$TMP/c2.png" "$TMP/c3.png" "$TMP/c4.png" +append \) \
    \( "$TMP/c5.png" "$TMP/c6.png" "$TMP/c7.png" "$TMP/c8.png" "$TMP/c9.png" +append \) \
    -append -define webp:alpha-quality=90 -quality 80 "$OUT/$id.webp"
  echo "built $OUT/$id.webp"
done
