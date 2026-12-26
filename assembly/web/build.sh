#!/bin/bash
# Build the browser version as static files in OUTPUT_DIR/play.
# build.sh OUTPUT_DIR
set -euo pipefail
mkdir -p "${1:?Supply an output directory}"
play="$(cd "$1" && pwd)/play"
# Files that no longer exist would stay online.
if [ -e "$play" ]; then
  echo "$play already exists. Remove it or choose another folder." >&2
  exit 1
fi
cd "$(dirname "$0")"
./bundle.sh "$play"
python3 build.py "$play"
du -sh "$play"
