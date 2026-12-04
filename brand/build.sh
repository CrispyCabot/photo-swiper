#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v rsvg-convert >/dev/null || { echo "Needs rsvg-convert (librsvg2-bin)"; exit 1; }
RES=../app/android/app/src/main/res
mkdir -p build play
node src/icons.mjs
node src/feature.mjs
node src/screens.mjs
node src/android.mjs
cp build/logo.svg logo.svg
cp build/logo.svg ../app/public/favicon.svg
rsvg-convert -w 512 -h 512 build/icon-square.svg -o play/icon-512.png
rsvg-convert -w 120 -h 120 build/icon-square.svg -o play/google-oauth-logo-120.png
rsvg-convert -w 1024 -h 500 build/feature-graphic.svg -o play/feature-graphic-1024x500.png
for f in build/screenshot-*.svg; do rsvg-convert -w 1080 -h 1920 "$f" -o "play/$(basename "${f%.svg}").png"; done
for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  IFS=: read -r n s f <<<"$d"
  rsvg-convert -w "$s" -h "$s" build/logo.svg -o "$RES/mipmap-$n/ic_launcher.png"
  rsvg-convert -w "$s" -h "$s" build/round.svg -o "$RES/mipmap-$n/ic_launcher_round.png"
  rsvg-convert -w "$f" -h "$f" build/fg.svg -o "$RES/mipmap-$n/ic_launcher_foreground.png"
  rsvg-convert -w "$f" -h "$f" build/bgfill.svg -o "$RES/mipmap-$n/ic_launcher_background.png"
done
for f in "$RES"/drawable/splash.png "$RES"/drawable-*/splash.png; do
  read -r w h < <(file "$f" | sed -E 's/.* ([0-9]+) x ([0-9]+).*/\1 \2/')
  node src/splash.mjs "$w" "$h"
  rsvg-convert build/splash.svg -o "$f"
done
