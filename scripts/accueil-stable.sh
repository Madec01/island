#!/bin/sh
# Construit l’accueil depuis les sources stables, en conservant le solo V1.
set -eu
root=$(pwd)
output=$(mktemp -d)
git archive 6a294d8 | tar -xf - -C "$output"
ln -s "$root/node_modules" "$output/node_modules"
cd "$output"
node --input-type=module <<'JS'
import fs from 'node:fs'
const code=fs.readFileSync('client.js','utf8')
const prior='<a class="link go" href="./amis/">Jouer entre amis sans PC</a>'
if(!code.includes(prior))throw Error('Accueil inattendu')
fs.writeFileSync('client.js',code.replace(prior,'<a class="link go" href="./exploration/">Exploration · téléphone hôte</a><a class="link" href="./amis/">Entre amis · version classique</a>'))
JS
npm run build -- --mode pages
printf '%s\n' "$output"
