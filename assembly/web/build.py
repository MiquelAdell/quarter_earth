"""Write the pages of the browser version around the scripts from bundle.sh.

build.py PLAY_DIR
"""
import base64
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent
sys.path.insert(0, str(APP))
from credits import NO_ICON, public_credits  # noqa: E402
from guide import LANGS, render_guide, render_printing  # noqa: E402
from print import render  # noqa: E402
from server import STATIC  # noqa: E402

SOURCE = "https://github.com/MiquelAdell/quarter_earth"


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected one {old!r}")
    return text.replace(old, new)


def without_icon(page):
    """Browsers ask the root of the site for an icon unless the page names one."""
    return page.replace("</title>", "</title>" + NO_ICON.strip(), 1)


def rules_version(out):
    """Names the cards, rules and model that a shared game was played with."""
    names = ("cards.json", "mandates.json", "config.json", "browser.js", "engine.wasm", "hector.wasm")
    content = b"".join(hashlib.sha256((out / name).read_bytes()).digest() for name in names)
    return hashlib.sha256(content).hexdigest()[:12]


def index(version):
    page = (APP / "index.html").read_text()
    # backend.js reads the first mark and share.js the second.
    marks = f'<html lang="en" data-backend="browser" data-version="{version}">'
    page = replace_once(page, '<html lang="en">', marks)
    page = replace_once(page, "</title>", "</title>" + NO_ICON)
    # The AGPL asks for a link to the source.
    link = f'\n        · <a href="{SOURCE}">AGPL-3.0</a>'
    credits = "Photo credits</a>"
    return replace_once(page, credits, credits + link)


def kit(lang, suffix):
    """The kit as a page to print. The PDFs would take 165 MB."""
    page = render(lang, suffix == "-press", suffix == "-bw")
    page = re.sub(
        r'(class="photo-(\d+)" alt="" src=")data:[^"]*', r"\1../photos/\2.jpg", page
    )
    return without_icon(page)


def service_worker(out):
    def digest(path):
        return hashlib.sha256(path.read_bytes()).digest()

    files = {
        path.relative_to(out).as_posix(): "sha256-" + base64.b64encode(digest(path)).decode()
        for path in sorted(out.rglob("*"))
        if path.is_file()
    }
    listed = json.dumps(files, indent=1)
    script = (HERE / "sw.js").read_text()
    version = hashlib.sha256((listed + script).encode()).hexdigest()[:12]
    script = replace_once(script, "%VERSION%", version)
    return replace_once(script, "/* %FILES% */ {}", listed), version


def build(out):
    (out / "photos").mkdir(parents=True, exist_ok=True)
    (out / "print").mkdir(exist_ok=True)
    for name in STATIC:
        shutil.copyfile(APP / name, out / name)
    shutil.copyfile(APP.parent / "LICENSE", out / "LICENSE")
    pages = {"index.html": index(rules_version(out)), "photos/credits.html": public_credits()}
    for lang in LANGS:
        pages[f"guide-{lang}.html"] = without_icon(render_guide(lang))
        pages[f"print/printing-{lang}.html"] = without_icon(
            render_printing(lang, "html")
        )
        for suffix in ("", "-bw", "-press"):
            pages[f"print/kit-{lang}{suffix}.html"] = kit(lang, suffix)
    for name, page in pages.items():
        (out / name).write_text(page)
    script, version = service_worker(out)
    (out / "sw.js").write_text(script)
    return version


if __name__ == "__main__":
    print("Version", build(Path(sys.argv[1])))
