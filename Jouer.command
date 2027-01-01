#!/bin/sh
set -e
cd "$(dirname "$0")"
if ! command -v node > /dev/null; then echo 'Installer Node.js 24 LTS depuis nodejs.org puis relancer.'; exit 1; fi
if [ ! -d node_modules ]; then npm ci; fi
if [ ! -f dist/index.html ]; then npm run build; fi
node launch.js
