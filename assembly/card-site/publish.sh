#!/bin/bash
# Build the site and push it to the gh-pages branch, which holds nothing else.
set -euo pipefail
cd "$(dirname "$0")"
python3 test_site.py
remote=$(git remote get-url origin)
version=$(git rev-parse --short HEAD)
name=$(git config user.name)
email=$(git config user.email)
work=$(mktemp -d)
git clone --quiet --depth 1 --branch gh-pages "$remote" "$work" 2>/dev/null ||
  git init --quiet --initial-branch gh-pages "$work"
python3 build.py "$work"
touch "$work/.nojekyll"
cd "$work"
git add --all
if git diff --cached --quiet; then
  echo "Nothing to publish"
  exit
fi
git -c user.name="$name" -c user.email="$email" commit --quiet -m "chore(site): publish card website from $version"
# The photos exceed the default upload buffer, which GitHub rejects with HTTP 400.
git -c http.postBuffer=52428800 push "$remote" gh-pages
