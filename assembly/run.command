#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export CXXFLAGS="-I/opt/homebrew/include ${CXXFLAGS:-}"
cargo build --release -p hes-game --example assembly_2027
exec python3 assembly/server.py 8727 --open
