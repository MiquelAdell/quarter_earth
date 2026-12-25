#!/usr/bin/env python3
"""Build the public card website as static files.

python3 build.py OUTPUT_DIR [--cards CARDS_JSON]
"""
import argparse
import json
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent


def credits(html):
    """Photo credit of each card, taken from the app's credits page."""
    return {
        int(card): body.strip()
        for card, body in re.findall(r"<h2>#(\d+) .*?</h2>\s*<p>(.*?)</p>", html, re.S)
    }


def build_cards(cards, info, credit):
    # The card text says what a project does in the game. The raw effects are
    # not shown because the model can turn them into something else.
    shown = ("id", "round", "cost", "requires", "delay", "name", "text", "category", "theme")
    return [
        {**{k: c[k] for k in shown}, "credit": credit[c["id"]], **info[str(c["id"])]}
        for c in cards
    ]


def build(out, cards_path):
    page = (APP / "photos/credits.html").read_text()
    # Some Commons author names include an email address. Do not republish it.
    page = re.sub(r"\s*&lt;[^&\s]+@[^&\s]+&gt;", "", page)
    cards = build_cards(
        json.loads(cards_path.read_text()),
        json.loads((HERE / "info.json").read_text()),
        credits(page),
    )
    (out / "photos").mkdir(parents=True, exist_ok=True)
    for name in ("index.html", "site.css", "site.js", "CNAME"):
        shutil.copy(HERE / name, out)
    shutil.copy(APP.parent / "LICENSE", out)
    for name in ("poster.css", "style.css"):
        shutil.copy(APP / name, out)
    for card in cards:
        shutil.copy(APP / f"photos/{card['id']}.jpg", out / "photos")
    # The app serves the credits from its root. Here the links are relative.
    page = page.replace('"/photos/', '"').replace('href="/"', 'href="../"')
    page = re.sub(r'href="/(\w+\.css)"', r'href="../\1"', page)
    page = page.replace("</title>", '</title>\n    <link rel="icon" href="data:," />')
    (out / "photos/credits.html").write_text(page)
    # A script rather than JSON, so the page also opens straight from a folder.
    data = json.dumps(cards, ensure_ascii=False, separators=(",", ":"))
    (out / "cards.js").write_text(f"const CARDS = {data};\n")
    return cards


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("out", type=Path)
    parser.add_argument("--cards", type=Path, default=APP / "cards.json")
    args = parser.parse_args()
    print(f"{len(build(args.out, args.cards))} cards written to {args.out}")
