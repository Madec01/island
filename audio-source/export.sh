#!/bin/sh
set -e
cd "$(dirname "$0")/.."
for i in 0 1 2 3 4 5; do
  ffmpeg -y -loglevel error -i "audio-source/$i.wav" -af 'loudnorm=I=-17:TP=-2:LRA=8' -ar 44100 -b:a 128k "public/music/$i.mp3"
done
