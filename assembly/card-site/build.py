#!/usr/bin/env python3
"""Build the public website: the introduction, the cards in cards/, the
comparison with the original game in half-earth/ and the form in feedback/.

python3 build.py OUTPUT_DIR [--cards CARDS_JSON]
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent
sys.path.insert(0, str(APP))
from credits import public_credits  # noqa: E402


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


def build_feedback(out):
    out.mkdir(exist_ok=True)
    shutil.copy(HERE / "feedback.html", out / "index.html")
    for path in (HERE / "feedback.css", HERE / "feedback.js", APP / "send.js"):
        shutil.copy(path, out)
    url = json.loads((APP / "config.json").read_text())["feedbackUrl"]
    (out / "config.js").write_text(f"const FEEDBACK_URL = {json.dumps(url)};\n")


def build(site, cards_path):
    out = site / "cards"
    page = public_credits()
    cards = build_cards(
        json.loads(cards_path.read_text()),
        json.loads((HERE / "info.json").read_text()),
        credits(page),
    )
    (out / "photos").mkdir(parents=True, exist_ok=True)
    shutil.copy(HERE / "home.html", site / "index.html")
    for name in ("home.css", "home.js", "CNAME"):
        shutil.copy(HERE / name, site)
    (site / "half-earth").mkdir(exist_ok=True)
    shutil.copy(HERE / "half-earth.html", site / "half-earth/index.html")
    build_feedback(site / "feedback")
    shutil.copy(APP.parent / "LICENSE", site)
    shutil.copy(HERE / "cards.html", out / "index.html")
    for name in ("site.css", "site.js"):
        shutil.copy(HERE / name, out)
    for name in ("poster.css", "style.css"):
        shutil.copy(APP / name, out)
    for card in cards:
        shutil.copy(APP / f"photos/{card['id']}.jpg", out / "photos")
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
