#!/bin/sh
# Crée un salon hors ligne. Node 24, npm et zip doivent être présents.
set -eu
dest="${1:-$PWD/Salon-Exploration.zip}"
case "$dest" in /*) ;; *) dest="$PWD/$dest" ;; esac
if [ -e "$dest" ]; then echo "Archive déjà présente. Spécifier un autre chemin." >&2; exit 1; fi
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
kit="$dir/A-la-derive"
mkdir -p "$kit"
npm run build
cp -R dist games engine.js rules.js session.js server.js launch.js Jouer.cmd Jouer.command LANCER_LE_JEU.bat package*.json LIRE-MOI.txt CREDITS.md README.md ECRAN.md MOBILE.md TELE.md "$kit/"
mkdir -p "$kit/art"
cp art/arcade.js art/arcade-gl.js "$kit/art/"
cd "$kit"
npm ci --omit=dev --no-audit --no-fund
cd "$dir"
zip -qr "$dest" A-la-derive
unzip -tq "$dest"
