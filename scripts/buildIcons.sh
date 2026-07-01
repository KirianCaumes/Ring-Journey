#!/usr/bin/env bash
# Regenerate the launcher icon: the inscribed One Ring — gold band with a metallic
# gradient, the Ring-verse arced in fiery red, a glint, and a drop shadow.
#
# Produces, at every density:
#   - mipmap-*/ic_launcher.png         legacy square (parchment field)
#   - mipmap-*/ic_launcher_round.png   legacy round  (parchment disc)
#   - mipmap-*/ic_launcher_foreground.png  adaptive foreground (transparent)
# The adaptive-icon XML references @mipmap/ic_launcher_foreground so the icon that
# actually shows on API 26+ is this raster, not the old flat vector. The parchment
# background (drawable/ic_launcher_background.xml) and the monochrome vector layer
# are kept as-is.
#
# Requires ImageMagick (`convert`). Run from the repo root: bash scripts/buildIcons.sh
set -euo pipefail

RES="android/app/src/main/res"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# ---------- master ring on transparent (high-res, ~0.91 of frame) ----------
M=900; C=450; ROUT=410; RIN=300
pOut=$((C-ROUT)); pIn=$((C-RIN)); INSCD=740
ring="$TMP/ring.png"

convert -size ${M}x${M} gradient:'#f0d585-#6e5015' "$TMP/grad.png"
convert -size ${M}x${M} xc:black \
  -fill white -draw "circle $C,$C $C,$pOut" \
  -fill black -draw "circle $C,$C $C,$pIn" "$TMP/mask.png"
convert "$TMP/grad.png" "$TMP/mask.png" -alpha off -compose CopyOpacity -composite "$ring"

# ink edges
convert "$ring" -fill none -stroke '#2a251b' -strokewidth 6 \
  -draw "circle $C,$C $C,$pOut" -draw "circle $C,$C $C,$pIn" "$ring"

# fiery-red inscription arced around the band
convert -background none -fill '#e8452b' -font DejaVu-Serif -pointsize 33 -kerning 3 \
  label:'  ASH NAZG DURBATULUK · ASH NAZG GIMBATUL · ASH NAZG THRAKATULUK ·' \
  -distort Arc 360 -trim +repage -resize ${INSCD}x${INSCD}\! "$TMP/insc.png"
convert "$ring" "$TMP/insc.png" -gravity center -compose over -composite "$ring"

# soft glint on the upper-left edge
convert "$ring" -fill none -stroke '#fbf6ea' -strokewidth 7 \
  -draw "stroke-linecap round stroke-opacity 0.45 arc $((C-395)),$((C-395)) $((C+395)),$((C+395)) 208,236" "$ring"

# ---------- place the ring (with drop shadow) on a target canvas ----------
place() { # size frac bgmode outpath
  local SZ=$1 FRAC=$2 BG=$3 OUT=$4
  local RS SIG OFF HALF
  RS=$(awk "BEGIN{printf \"%d\", $SZ*$FRAC}")
  SIG=$(awk "BEGIN{printf \"%d\", $SZ*0.02+1}")
  OFF=$(awk "BEGIN{printf \"%d\", $SZ*0.018+1}")
  HALF=$((SZ/2))
  convert "$ring" -resize ${RS}x${RS} "$TMP/r.png"
  convert "$TMP/r.png" \( +clone -background black -shadow 55x${SIG}+0+${OFF} \) +swap \
    -background none -layers merge +repage "$TMP/rsh.png"
  case "$BG" in
    square) convert -size ${SZ}x${SZ} radial-gradient:'#f6f4ef-#e7e4db' "$TMP/bg.png" ;;
    round)  convert -size ${SZ}x${SZ} xc:none -fill '#efe7d9' -draw "circle $HALF,$HALF $HALF,0" "$TMP/bg.png" ;;
    none)   convert -size ${SZ}x${SZ} xc:none "$TMP/bg.png" ;;
  esac
  convert "$TMP/bg.png" "$TMP/rsh.png" -gravity center -compose over -composite -depth 8 "$OUT"
}

# density : legacy(48dp)px : foreground(108dp)px
for entry in "mdpi:48:108" "hdpi:72:162" "xhdpi:96:216" "xxhdpi:144:324" "xxxhdpi:192:432"; do
  d="${entry%%:*}"; rest="${entry#*:}"; L="${rest%%:*}"; F="${rest##*:}"
  out="$RES/mipmap-$d"; mkdir -p "$out"
  place "$L" 0.86 square "$out/ic_launcher.png"
  place "$L" 0.86 round  "$out/ic_launcher_round.png"
  place "$F" 0.60 none   "$out/ic_launcher_foreground.png"
  echo "wrote $d: ic_launcher(${L}) round(${L}) foreground(${F})"
done
