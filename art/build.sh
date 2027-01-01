#!/usr/bin/env bash
# Run from any path. Blender 4.3, ImageMagick 6 with WebP.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p art/source public/art
SAMPLES=96 blender -b --python-exit-code 1 -P art/crew.py
blender -b --python-exit-code 1 -P art/poses.py
montage art/frames/*.png -geometry +0+0 -background none -tile 8x11 -quality 91 public/art/poses.webp
SAMPLES=32 WIDTH=1920 blender -b --python-exit-code 1 -P art/lagon.py
mv public/art/{lagon.png,lagon.glb,equipage.glb} art/source/
convert art/source/lagon.png -quality 91 public/art/lagon.webp
blender -b --python-exit-code 1 -P art/portrait.py
bash scripts/art-prep.sh
for scene in arcade archipelago sports team salon; do
  blender -b --python-exit-code 1 -P "art/$scene.py"
done
