#!/bin/sh
# Resa di un episodio in parallelo (ripristinabile), poi video H.264 + audio AAC.
#   sh render.sh <pagina relativa a MINA_ORIGINALS> <cartella fotogrammi> <totale fotogrammi> <mix.wav|""> <uscita.mp4> [processi]
set -e
REL="$1"; DIR="$2"; TOTAL="$3"; AUDIO="$4"; OUT="$5"; N="${6:-4}"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$DIR"
STEP=$(( (TOTAL + N - 1) / N ))
i=0
while [ $i -lt $N ]; do
  A=$(( i * STEP )); B=$(( A + STEP )); [ $B -gt $TOTAL ] && B=$TOTAL
  node "$HERE/render.cjs" "$REL" "$DIR" $A $B &
  i=$(( i + 1 ))
done
wait
COUNT=$(ls "$DIR"/f*.png | wc -l)
echo "fotogrammi: $COUNT / $TOTAL"
[ "$COUNT" -eq "$TOTAL" ]
[ -z "$AUDIO" ] && exit 0
ffmpeg -y -loglevel error -framerate 30 -i "$DIR/f%05d.png" -i "$AUDIO" -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,nb_frames,duration -of compact "$OUT"
