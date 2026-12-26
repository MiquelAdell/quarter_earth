#!/bin/bash
set -eu
cd "$(dirname "$0")"
dest="${1:?Supply an output directory}"
mkdir -p "$dest/app"
cp ../target/release/examples/assembly_2027 ../LICENSE cards.json mandates.json config.json app.js backend.js intro.js results.js dialog.js year.js recap.js style.css intro.css results.css dialog.css year.css recap.css index.html qr.svg print.css bw.css print.py guide.py guide.css server.py "$dest/app/"
cp -R photos poster.css "$dest/app/"
cp README.md "$dest/"
cat > "$dest/AlmostHalfEarth.command" <<'LAUNCH'
#!/bin/bash
set -eu
cd "$(dirname "$0")/app"
exec /usr/bin/python3 server.py 8727 --open
LAUNCH
chmod +x "$dest/AlmostHalfEarth.command"
python3 print.py
python3 guide.py "$dest"
node export.cjs "$dest"
