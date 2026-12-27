import html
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
BUNDLED = ("browser.js", "worker.js", "engine.wasm", "hector.wasm")


def build_play(out):
    """The pages of the browser version, with stand-ins for what bundle.sh adds."""
    out.mkdir()
    for name in BUNDLED:
        (out / name).write_text(name)
    play.build(out)


class CardSite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.dir.cleanup)
        cls.site = Path(cls.dir.name)
        cls.out = cls.site / "cards"
        cls.cards = build.build(cls.site, build.APP / "cards.json")
        # The introduction links to the game.
        build_play(cls.site / "play")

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

    def test_credits_name_every_card_in_each_language(self):
        page = (self.out / "photos/credits.html").read_text()
        for card in CARDS:
            names = "".join(
                f'<span lang="{lang}">{html.escape(name, quote=False)}</span>'
                for lang, name in zip(("en", "ca", "es"), card["name"])
            )
            self.assertIn(f"<h2>#{card['id']:02} {names}</h2>", page)

    def test_site_works_under_a_subpath(self):
        for name in ("index.html", "half-earth/index.html", "cards/index.html", "cards/photos/credits.html", "feedback/index.html"):
            path = self.site / name
            for link in re.findall(r'(?:src|href)="([^"#?]+)', path.read_text()):
                if link.startswith(("https://", "data:")):
                    continue
                with self.subTest(page=name, link=link):
                    self.assertFalse(link.startswith("/"))
                    target = path.parent / link
                    self.assertTrue((target / "index.html" if target.is_dir() else target).is_file())
        self.assertNotRegex((self.out / "cards.js").read_text(), r"\w@\w+\.\w")

    def test_introduction_is_complete_in_each_language(self):
        page = (self.site / "index.html").read_text()
        blocks = re.findall(r'<main lang="(\w+)".*?>(.*?)</main>', page, re.S)
        self.assertEqual([lang for lang, _ in blocks], ["en", "ca", "es"])
        shapes = [re.findall(r"<(\w+)", body) for _, body in blocks]
        links = [re.findall(r'href="(https[^"]+)"', body) for _, body in blocks]
        self.assertEqual(shapes[1:], shapes[:1] * 2)
        self.assertEqual(links[1:], links[:1] * 2)
        for lang, body in blocks:
            for target in (f"play/?lang={lang}", f"cards/?lang={lang}", f"play/guide-{lang}.html"):
                self.assertIn(f'href="{target}"', body)
            self.assertNotIn("'", body, "Straight apostrophe")


    def test_feedback_goes_where_the_game_sends(self):
        url = json.loads((build.APP / "config.json").read_text())["feedbackUrl"]
        self.assertRegex(url, r"^(https://script\.google\.com/macros/s/[\w-]+/exec)?$")
        written = (self.site / "feedback/config.js").read_text()
        self.assertEqual(written, f"const FEEDBACK_URL = {json.dumps(url)};\n")
        sent = [(self.site / folder / "send.js").read_bytes() for folder in ("feedback", "play")]
        self.assertEqual(sent[0], sent[1])

    def test_comparison_is_complete_in_each_language(self):
        page = (self.site / "half-earth/index.html").read_text()
        blocks = re.findall(r'<main lang="(\w+)".*?>(.*?)</main>', page, re.S)
        self.assertEqual([lang for lang, _ in blocks], ["en", "ca", "es"])
        shapes = [re.findall(r"<(\w+)", body) for _, body in blocks]
        links = [re.findall(r'href="(https[^"]+)"', body) for _, body in blocks]
        self.assertEqual(shapes[1:], shapes[:1] * 2)
        self.assertEqual(links[1:], links[:1] * 2)
        cells = [
            [re.sub(r"[^\d−]", "", cell) for cell in re.findall(r"<td>(.*?)</td>", body)]
            for _, body in blocks
        ]
        self.assertEqual(cells[1:], cells[:1] * 2)
        for _, body in blocks:
            self.assertNotIn("'", re.sub(r"<[^>]+>", "", body), "Straight apostrophe")

    def test_comparison_and_last_slide_agree(self):
        page = (self.site / "half-earth/index.html").read_text().split("</main>")[0]
        slide = (build.APP / "epilogue.js").read_text()
        year, without = (
            re.search(rf"{key}: ([\d.]+)", slide).group(1) for key in ("year", "without")
        )
        run = [float(v) for v in re.findall(r"run: (-?[\d.]+) }", slide)]
        row = re.search(rf'<th scope="row">{year}</th>(.*?)</tr>', page).group(1)
        shown = [float(v.replace("−", "-")) for v in re.findall(r"<td>(−?[\d.]+)", row)]
        self.assertEqual(shown[:2], run[:2])
        self.assertEqual(shown[2], round(run[2]))
        self.assertIn(f"{without} °C", page)
        self.assertEqual(f"{len(CARDS)} cards" in page, True)


class Play(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.dir.cleanup)
        cls.out = Path(cls.dir.name) / "play"
        build_play(cls.out)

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
