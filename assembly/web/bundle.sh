#!/bin/bash
# Compile the model and bundle the scripts of the browser version.
# bundle.sh OUTPUT_DIR
set -euo pipefail
out="$(mkdir -p "${1:?Supply an output directory}" && cd "$1" && pwd)"
cd "$(dirname "$0")"
js=../../game/assets/js
if [ ! -x "$js/node_modules/.bin/esbuild" ]; then
  echo "Install esbuild first: cd game/assets/js && npm install -d" >&2
  exit 1
fi
# The command must match the wasm-bindgen version in Cargo.lock.
version=$(grep -A1 '^name = "wasm-bindgen"$' ../../Cargo.lock | sed -n 's/version = "\(.*\)"/\1/p')
bindgen=""
for candidate in wasm-bindgen "$HOME/Library/Caches/dev.trunkrs.trunk/wasm-bindgen-$version/wasm-bindgen"; do
  if [ "$("$candidate" --version 2>/dev/null)" = "wasm-bindgen $version" ]; then
    bindgen=$candidate
    break
  fi
done
if [ -z "$bindgen" ]; then
  echo "Install the matching command first: cargo install wasm-bindgen-cli --version $version" >&2
  exit 1
fi
target=$(cargo metadata --format-version 1 --no-deps | python3 -c 'import json, sys; print(json.load(sys.stdin)["target_directory"])')
# Error messages in the binary name source files. Leave out the home folder.
export RUSTFLAGS="--remap-path-prefix=$HOME=/build ${RUSTFLAGS:-}"
cargo build --quiet --profile assembly-web --target wasm32-unknown-unknown -p assembly-engine
"$bindgen" --target web --no-typescript --out-dir engine/pkg \
  "$target/wasm32-unknown-unknown/assembly-web/assembly_engine.wasm"
"$js/node_modules/.bin/esbuild" browser.js worker.js --bundle --minify --format=esm \
  --platform=browser --target=es2023 --log-level=warning --outdir="$out"
cp engine/pkg/assembly_engine_bg.wasm "$out/engine.wasm"
cp "$js/hector/hector.wasm" "$out/hector.wasm"
