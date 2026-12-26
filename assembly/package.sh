#!/bin/bash
# Export the guides and the kit PDFs: package.sh OUTPUT_DIR
# Fails if the text of a card does not fit. Needs Node, Playwright and Chrome.
set -eu
cd "$(dirname "$0")"
dest="${1:?Supply an output directory}"
mkdir -p "$dest"
python3 print.py
python3 guide.py "$dest"
node export.cjs "$dest"
