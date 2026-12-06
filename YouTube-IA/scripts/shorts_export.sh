#!/usr/bin/env bash
# Upload master for YouTube Shorts: 1440x2560 (9:16). Uploads at 1440p+ get YouTube's higher-quality VP9/AV1 processing.
# Usage: scripts/shorts_export.sh IN.mp4 [OUT.mp4]   (default OUT: IN with _shorts1440 suffix)
set -euo pipefail
in=$1; out=${2:-${in%.mp4}_shorts1440.mp4}
ffmpeg -y -loglevel error -i "$in" -vf "scale=1440:2560:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -tune animation -crf 14 -maxrate 40M -bufsize 80M -g 15 -keyint_min 15 -bf 2 -profile:v high -level 5.1 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -r 30 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart "$out"
ffprobe -v error -show_entries stream=width,height,bit_rate -of csv=p=0 "$out" | head -1
echo "$out"
