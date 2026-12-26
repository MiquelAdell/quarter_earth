#!/bin/bash
# Build the card website, with the game in play/, and push both to the gh-pages
# branch, which holds nothing else.
set -euo pipefail
cd "$(dirname "$0")"
python3 test_site.py
node --test ../web/rules.test.mjs >/dev/null
remote=$(git remote get-url origin)
version=$(git rev-parse --short HEAD)
name=$(git config user.name)
email=$(git config user.email)
work=$(mktemp -d)
git clone --quiet --depth 1 --branch gh-pages "$remote" "$work" 2>/dev/null ||
  git init --quiet --initial-branch gh-pages "$work"
python3 build.py "$work"
# Start again, so that files removed from the game do not stay online.
git -C "$work" rm -r --quiet --ignore-unmatch play
../web/build.sh "$work"
touch "$work/.nojekyll"
cd "$work"
git add --all
if git diff --cached --quiet; then
  echo "Nothing to publish"
  exit
fi
git -c user.name="$name" -c user.email="$email" commit --quiet -m "chore(site): publish card website and game from $version"
# The photos exceed the default upload buffer, which GitHub rejects with HTTP 400.
git -c http.postBuffer=52428800 push "$remote" gh-pages
