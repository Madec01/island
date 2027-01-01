#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SAMPLES=24 blender -b --python-exit-code 1 -P art/exploration.py
