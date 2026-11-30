#!/bin/sh
# Resa dell'episodio: fotogrammi PNG a 30 FPS in parallelo (con le misure dei contatti), poi video H.264 + audio AAC.
#   sh tools/render.sh <url> <cartella fotogrammi> <mix.wav> <uscita.mp4> [processi]
set -e
URL="$1"; DIR="$2"; AUDIO="$3"; OUT="$4"; N="${5:-4}"
HERE="$(cd "$(dirname "$0")" && pwd)"
TOTAL=$(cd "$HERE/.." && node -e "import('./src/timeline.js').then(m=>console.log(Math.round(m.DUR*m.FPS)))")
mkdir -p "$DIR"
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
ffmpeg -y -loglevel error -framerate 30 -i "$DIR/f%05d.png" -i "$AUDIO" -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,nb_frames,duration -of compact "$OUT"
