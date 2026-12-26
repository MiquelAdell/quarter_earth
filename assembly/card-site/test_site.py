import importlib.util
import json
import re
import tempfile
import unittest
from pathlib import Path

import build

spec = importlib.util.spec_from_file_location("play", build.APP / "web/build.py")
play = importlib.util.module_from_spec(spec)
spec.loader.exec_module(play)

CARDS = json.loads((build.APP / "cards.json").read_text())
INFO = json.loads((build.HERE / "info.json").read_text())
FIELDS = ("what", "for", "against")


class CardSite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.dir.cleanup)
        cls.out = Path(cls.dir.name)
        cls.cards = build.build(cls.out, build.APP / "cards.json")

    def test_every_card_has_information(self):
        self.assertEqual(sorted(map(int, INFO)), [c["id"] for c in CARDS])
        for card, info in INFO.items():
            for field in (*FIELDS, *(["game"] if "game" in info else [])):
                with self.subTest(card=card, field=field):
                    self.assertEqual(len(info[field]), 3)
                    self.assertTrue(all(t.strip() for t in info[field]))
                    self.assertEqual(len(set(info[field])), 3, "Untranslated text")
                    self.assertNotRegex("".join(info[field]), "'", "Straight apostrophe")

    def test_figures_match_across_languages(self):
        def figures(text, lang):
            text = re.sub(r"(?<=\d)[.](?=\d{3})", "", text) if lang else re.sub(r"(?<=\d),(?=\d{3})", "", text)
            return sorted(re.findall(r"\d+(?:\.\d+)?", text.replace(",", ".") if lang else text))

        for card, info in INFO.items():
            for field in FIELDS:
                en, ca, es = (figures(t, i) for i, t in enumerate(info[field]))
                with self.subTest(card=card, field=field):
                    self.assertEqual(ca, es)
                    self.assertEqual(en, ca)

    def test_links_are_https(self):
        for card, info in INFO.items():
            self.assertIn("en", info["wikipedia"], card)
            for link in [*info["wikipedia"].values(), *info["sources"]]:
                self.assertRegex(link["url"], r"^https://\S+$")

    def test_cards_match_the_game(self):
        self.assertEqual(len(self.cards), len(CARDS))
        for card, built in zip(CARDS, self.cards):
            for key in ("id", "round", "cost", "requires", "delay", "name", "text"):
                self.assertEqual(built[key], card[key])
            self.assertTrue(built["credit"])
            self.assertTrue((self.out / f"photos/{card['id']}.jpg").exists())

    def test_site_works_under_a_subpath(self):
        for name in ("index.html", "photos/credits.html"):
            page = (self.out / name).read_text()
            self.assertEqual(re.findall(r'(?:src|href)="/[^"]*"', page), [])
        self.assertNotRegex((self.out / "cards.js").read_text(), r"\w@\w+\.\w")


class Play(unittest.TestCase):
    """The pages of the browser version. bundle.sh adds these scripts."""

    BUNDLED = ("browser.js", "worker.js", "engine.wasm", "hector.wasm")

    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.dir.cleanup)
        cls.out = Path(cls.dir.name) / "play"
        cls.out.mkdir()
        for name in cls.BUNDLED:
            (cls.out / name).write_text(name)
        play.build(cls.out)

    def test_every_link_leads_somewhere(self):
        for path in self.out.rglob("*.html"):
            for link in re.findall(r'(?:src|href)="([^"#]+)"', path.read_text()):
                if link.startswith(("https://", "data:")):
                    continue
                with self.subTest(page=path.name, link=link):
                    self.assertFalse(link.startswith("/"))
                    target = path.parent / link
                    self.assertTrue((target / "index.html" if target.is_dir() else target).is_file())

    def test_no_email_addresses(self):
        for path in self.out.rglob("*.html"):
            self.assertNotRegex(path.read_text(), r"\w@\w+\.\w", path.name)

    def test_offline_copy_lists_every_file(self):
        script = (self.out / "sw.js").read_text()
        files = json.loads(re.search(r"const FILES = (\{.*?\});", script, re.S)[1])
        present = {p.relative_to(self.out).as_posix() for p in self.out.rglob("*") if p.is_file()}
        self.assertEqual(set(files), present - {"sw.js"})

    def test_the_page_calculates_in_the_browser(self):
        self.assertIn('data-backend="browser"', (self.out / "index.html").read_text())


if __name__ == "__main__":
    unittest.main()
