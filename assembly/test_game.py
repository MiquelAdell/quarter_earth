import csv
import re
import unittest
from pathlib import Path
from unittest.mock import patch
from audit import REFERENCE
from guide import CONFIG as GUIDE_CONFIG
from guide import GUIDE, LANGS, PRINTING, render_guide, render_printing
from print import CONFIG as PRINT_CONFIG
from print import COPY, MANDATE, render
from server import CARDS, MANDATES, session, resolve, simulate, allocation, mandates


def vote(ids=(), keep=(), fallback=None, n=5):
    return dict(
        proposal=list(ids),
        keep=list(keep),
        votes=[fallback is None] * n,
        fallback=list(fallback or []),
    )


def play(*history, n=5):
    return session(dict(tables=n, order=list(range(n)), history=history))


class Workshop(unittest.TestCase):
    def test_native_reference(self):
        with REFERENCE.open() as f:
            reference = list(csv.DictReader(f))[5::5]
        for row, ref in zip(simulate(()), reference):
            for key, source in [
                ("temp", "temperature_c"),
                ("bio", "extinction_rate"),
                ("mood", "outlook"),
                ("emissions", "emissions_gtco2eq"),
            ]:
                self.assertAlmostEqual(row[key], float(ref[source]), delta=0.0001)
        self.assertEqual([x["year"] for x in simulate(())], list(range(2027, 2053, 5)))

    def test_rules(self):
        self.assertEqual([allocation(i) for i in [-10, 10, 20, 30]], [80, 90, 100, 110])
        decision = dict(votes=[True, False, True, False], proposal=[9], fallback=[1])
        self.assertEqual(
            [resolve(4, [0, 1, 2, 3], i, decision)[1] for i in range(3)],
            [[1], [9], [1]],
        )
        self.assertEqual(play(vote([9], fallback=[10, 1, 3]))["reserve"], 10)
        self.assertEqual(play(vote([], keep=[1]))["deck"][0], 1)
        with self.assertRaisesRegex(ValueError, "retention"):
            play(vote([], keep=[1]), vote([], keep=[1]))
        with self.assertRaisesRegex(ValueError, "exceeds"):
            play(vote([9, 10, 5]))
        with self.assertRaisesRegex(ValueError, "exceeded"):
            play(vote([1], fallback=[9, 10, 6]))

    def test_deferred(self):
        start = vote([9, 1])
        self.assertIn(48, play(start)["deck"])
        self.assertNotIn(48, play(vote())["deck"])
        self.assertEqual(play(start, vote([48]))["pending"], [48])
        self.assertEqual(play(start, vote([48]), vote())["online"], [48])
        self.assertEqual(len(CARDS), 50)

    def test_mandates(self):
        edge = dict(temp=2.004, emissions=45, bio=85, mood=30, food=98, power=98, fuel=98, land=75)
        self.assertEqual([m["met"] for m in mandates(edge, [])], [True] * 5)
        red = sorted(i for r in MANDATES for i in r["avoid"])
        self.assertEqual(red, [4, 5, 13, 16, 18, 20, 40])
        self.assertEqual(
            [m["crossed"] for m in mandates(edge, red)],
            [[16, 40], [20], [18], [5, 13], [4]],
        )
        failed = mandates({**edge, "temp": 2.006, "mood": 29.9}, [])
        self.assertEqual([m["met"] for m in failed], [True, True, False, True, False])
        # Funded by contingency still crosses the line. Doing nothing satisfies nobody.
        self.assertEqual(play(vote([], fallback=[5]))["mandates"][3]["crossed"], [5])
        idle = play(*[vote()] * 5)["mandates"]
        self.assertEqual([m["met"] for m in idle], [False] * 5)

    def test_all_mandates_can_be_met(self):
        # The first game funds Cloud Brightening. The second funds no geoengineering.
        games = [
            (
                [[1, 6, 3, 9], [11, 19, 12], [17, 36, 23, 48], [25, 31, 38, 24], [8, 45, 50, 34]],
                [[], [48], [], [34, 43], []],
            ),
            (
                [[10, 3, 1, 9], [12, 15], [36, 23, 17], [43, 24, 38, 34], [44, 42, 45, 25]],
                [[], [], [], [25], []],
            ),
        ]
        for plan, holds in games:
            with self.subTest(plan=plan):
                result = play(*(vote(p, k) for p, k in zip(plan, holds)))
                self.assertEqual([m["met"] for m in result["mandates"]], [True] * 5)

    def test_sessions(self):
        examples = [
            (
                5,
                [
                    [9, 10, 6, 1],
                    [48, 15, 19],
                    [4, 17, 26],
                    [43, 47, 38, 31],
                    [46, 50, 44],
                ],
                {},
                {},
            ),
            (
                4,
                [
                    [2, 3, 33, 1, 6],
                    [13, 16, 5],
                    [17, 26, 36],
                    [23, 38, 43, 31],
                    [44, 45, 41, 29],
                ],
                {0: [5], 2: [23]},
                {},
            ),
            (
                5,
                [
                    [6, 3, 1, 9, 2],
                    [9, 10, 11],
                    [15, 13, 35],
                    [20, 35, 43],
                    [34, 32, 49, 8],
                ],
                {0: [9, 10], 1: [15, 13], 2: [35, 17], 3: [34, 32]},
                {0: [6, 3, 1, 33], 2: [15, 13]},
            ),
        ]
        for n, plan, holds, failed in examples:
            with self.subTest(plan=plan):
                result = play(
                    *(
                        vote(ids, holds.get(i, []), failed.get(i), n)
                        for i, ids in enumerate(plan)
                    ),
                    n=n
                )
                self.assertEqual((result["year"], result["deck"]), (2052, []))
                print(
                    [
                        round(result["rows"][-1][k], 2)
                        for k in ("temp", "emissions", "bio", "mood", "food", "power")
                    ]
                )


def shape(value):
    """Structure without the words, to compare translations."""
    if isinstance(value, dict):
        return {k: shape(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [shape(v) for v in value]
    return None


class Guides(unittest.TestCase):
    def test_introduction_matches_kit(self):
        slides = (Path(__file__).parent / "intro.js").read_text()
        missing = [
            text
            for copy in COPY.values()
            for key in ("region_text", "role_names", "role_text")
            for text in copy[key]
            if f'"{text}"' not in slides
        ]
        self.assertEqual(missing, [])

    def test_config_gates_regional_mandates(self):
        for shown in (False, True):
            value = {"regionalMandates": shown}
            with patch.dict(GUIDE_CONFIG, value), patch.dict(PRINT_CONFIG, value):
                for lang in LANGS:
                    with self.subTest(shown=shown, lang=lang):
                        self.assertEqual('id="mandates"' in render_guide(lang), shown)
                        kit = render(lang)
                        for text in MANDATE[lang].values():
                            self.assertEqual(text in kit, shown)

    def test_translations_match(self):
        for source in (GUIDE, PRINTING):
            for lang in LANGS:
                self.assertEqual(shape(source[lang]), shape(source["en"]))

    def test_printing_pages_match_kit(self):
        for lang in LANGS:
            pages = re.findall(r"<section>.*?</section>", render(lang), re.S)
            self.assertEqual(len(pages), 12)
            marks = {
                "1–6": 'class="project ',
                "7": 'class="region"',
                "8": 'class="square"',
                "9": 'class="reference"',
                "10": 'class="write"',
                "11": 'class="marker"',
                "12": 'class="marker"',
            }
            copies = dict((k, blocks) for k, _, blocks in PRINTING[lang]["sections"])
            rows = [row[0] for row in copies["copies"][0][1][1:]]
            self.assertEqual(rows, list(marks))
            for label, mark in marks.items():
                first, _, last = label.partition("–")
                for n in range(int(first), int(last or first) + 1):
                    self.assertIn(mark, pages[n - 1])

    def test_guides_link_to_each_other(self):
        for lang in LANGS:
            self.assertIn(f'href="print/printing-{lang}.html"', render_guide(lang))
            printing = render_printing(lang)
            self.assertIn(f'href="../guide-{lang}.html"', printing)
            for suffix in ("", "-bw", "-press"):
                self.assertIn(f'href="kit-{lang}{suffix}.pdf"', printing)


if __name__ == "__main__":
    unittest.main()
