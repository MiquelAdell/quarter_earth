"""The photo credits page as published on the web."""
import re
from pathlib import Path

PAGE = Path(__file__).resolve().parent / "photos/credits.html"
NO_ICON = '\n    <link rel="icon" href="data:," />'


def public_credits():
    # Some Commons author names include an email address. Do not republish it.
    page = re.sub(r"\s*&lt;[^&\s]+@[^&\s]+&gt;", "", PAGE.read_text())
    return page.replace("</title>", "</title>" + NO_ICON)
