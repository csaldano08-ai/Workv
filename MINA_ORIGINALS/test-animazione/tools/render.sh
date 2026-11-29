#!/bin/sh
# Resa completa: fotogrammi PNG a 30 FPS in parallelo, poi MP4 (H.264).
#   sh tools/render.sh <url> <cartella fotogrammi> <uscita.mp4> [processi]
set -e
URL="$1"; DIR="$2"; OUT="$3"; N="${4:-4}"
HERE="$(cd "$(dirname "$0")" && pwd)"
TOTAL=438
rm -rf "$DIR"; mkdir -p "$DIR"
STEP=$(( (TOTAL + N - 1) / N ))
i=0
while [ $i -lt $N ]; do
  A=$(( i * STEP )); B=$(( A + STEP )); [ $B -gt $TOTAL ] && B=$TOTAL
  node "$HERE/frames.cjs" "$URL" "$DIR" range $A $B &
  i=$(( i + 1 ))
done
wait
COUNT=$(ls "$DIR"/f*.png | wc -l)
echo "fotogrammi: $COUNT / $TOTAL"
[ "$COUNT" -eq "$TOTAL" ]
ffmpeg -y -loglevel error -framerate 30 -i "$DIR/f%05d.png" -c:v libx264 -pix_fmt yuv420p -crf 16 -preset slow -movflags +faststart "$OUT"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=nw=1 "$OUT"
