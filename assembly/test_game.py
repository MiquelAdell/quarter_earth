import csv
import re
import unittest
from itertools import combinations
from pathlib import Path
from unittest.mock import patch
from audit import REFERENCE
from guide import CONFIG as GUIDE_CONFIG
from guide import GUIDE, LANGS, PRINTING, render_guide, render_printing
from print import CONFIG as PRINT_CONFIG
from print import COPY, MANDATE, render
from server import CARDS, MANDATES, session, simulate, allocation, mandates, effects
from server import allocate, available, contingency, passes, preview


def vote(ids=(), keep=(), fallback=None, n=5):
    return dict(
        proposal=list(ids),
        keep=list(keep),
        votes=[fallback is None] * n,
        fallback=list(fallback or []),
    )


def reject(*rankings, keep=()):
    n = len(rankings)
    ranked = [list(r) for r in rankings]
    return dict(proposal=[], keep=list(keep), votes=[False] * n, rankings=ranked)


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
        tie = [True, False, True, False]
        self.assertEqual(
            [passes(4, [0, 1, 2, 3], i, tie) for i in range(3)], [False, True, False]
        )
        self.assertEqual(play(vote([9], fallback=[10, 1, 3]))["reserve"], 10)
        self.assertEqual(play(vote([], keep=[1]))["deck"][0], 1)
        with self.assertRaisesRegex(ValueError, "retention"):
            play(vote([], keep=[1]), vote([], keep=[1]))
        with self.assertRaisesRegex(ValueError, "exceeds"):
            play(vote([9, 10, 5]))
        with self.assertRaisesRegex(ValueError, "exceeded"):
            play(vote([1], fallback=[9, 10, 6]))

    def test_allocation(self):
        def funded(pot, *rankings):
            return [(f["id"], f["payers"]) for f in allocate(pot, list(rankings))]

        # A first and a second choice pool: 15 + 15 pays exactly 30.
        self.assertEqual(
            funded(75, [10, 12, 13], [12, 19, 21], [24, 27, 42], [19, 27, 13], [42, 24, 10]),
            [(12, [0, 1]), (24, [2, 4])],
        )
        # Region 0 has 5 PC left after its first choice. The others cover the rest.
        short = [[1, 10, 2], [10, 20, 18], [5, 10, 9], [20, 18, 5]]
        self.assertEqual(funded(80, *short), [(1, [0]), (10, [0, 1, 2])])
        # More backers win, then higher ranks, then lower cost, then lower number.
        self.assertEqual(funded(60, [8, 10, 1], [8, 10, 1], [10, 8, 1], [18, 20, 8])[0][0], 8)
        self.assertEqual(funded(80, [10, 6, 8], [8, 3, 10], [18, 20, 5], [18, 20, 5]), [(3, [1]), (6, [0]), (5, [2, 3])])
        self.assertEqual(
            preview(dict(budget=100, rankings=[[9, 10, 1]] * 5)),
            dict(
                funded=[dict(id=9, payers=[0, 1, 2, 3, 4]), dict(id=10, payers=[0, 1, 2, 3, 4])],
                pot=75,
                left=10,
            ),
        )

    def test_rejected_rounds(self):
        first = reject(*[[9, 10, 1]] * 5, keep=[1])
        result = play(first)
        self.assertEqual(
            result["decisions"],
            [dict(passed=False, funded=[9, 10], payers=[[0, 1, 2, 3, 4]] * 2)],
        )
        self.assertEqual((result["spent"], result["reserve"]), (65, 10))
        # The same projects listed directly, as in older saves, give the same world.
        older = play(vote([], keep=[1], fallback=[9, 10]))
        self.assertEqual((result["rows"], result["budget"]), (older["rows"], older["budget"]))
        # A second rejection uses the budget and deck that the first one produced.
        ids = result["deck"][:3]
        second = play(first, reject(*[ids] * 5))
        pot = contingency(result["budget"])
        self.assertEqual(
            second["decisions"][1]["funded"], [f["id"] for f in allocate(pot, [ids] * 5)]
        )
        self.assertEqual(second["reserve"], min(20, pot - second["spent"]))
        for message, bad in [
            ("retention", reject(*[[9, 10, 1]] * 5, keep=[9])),
            ("ranks 3", reject(*[[9, 10]] * 5)),
            ("Unavailable", reject(*[[9, 10, 50]] * 5)),
            ("Invalid rankings", {**reject(*[[9, 10, 1]] * 5), "rankings": [[9, 10, 1]] * 4}),
        ]:
            with self.assertRaisesRegex(ValueError, message):
                play(bad)

    def test_deferred(self):
        start = vote([9, 1])
        self.assertIn(48, play(start)["deck"])
        self.assertNotIn(48, play(vote())["deck"])
        self.assertEqual(play(start, vote([48]))["pending"], [48])
        self.assertEqual(play(start, vote([48]), vote())["online"], [48])
        self.assertEqual(len(CARDS), 50)

    def test_remedies(self):
        def deck(**change):
            row = dict(land=70, food=100, power=100, bio=100)
            return available(3, [], [], {**row, **change})

        # Neither card relieves biodiversity pressure, so it does not bring them in.
        self.assertIn(22, deck(bio=120))
        self.assertNotIn(7, deck(bio=120))
        self.assertNotIn(35, deck(bio=120))
        self.assertEqual(deck(land=90)[0], 7)

    def test_overlaps(self):
        row = dict(land=70, food=100, power=100, bio=100)
        self.assertIn(42, available(5, [15], [], row))
        for active, retained in (([15, 6], []), ([15, 6, 40], []), ([15], [40])):
            self.assertNotIn(42, available(5, active, retained, row))

    def test_every_deck_is_full(self):
        # Only these decide which cards of a round are on offer.
        gates = sorted(
            {i for c in CARDS.values() for i in c["requires"] + c.get("overlaps", [])}
        )
        row = dict(land=70, food=100, power=100, bio=100)
        for size in range(len(gates) + 1):
            for active in combinations(gates, size):
                for round_no in range(1, 6):
                    with self.subTest(round=round_no, active=active):
                        deck = available(round_no, list(active), [], row)
                        self.assertEqual(len(set(deck)), 8)

    def test_flexitarian_after_mandates(self):
        def deck(*active):
            # A food shortage moves Flexitarian forward while it is on offer.
            row = dict(land=70, food=99, power=100, bio=100)
            return available(4, list(active), [], row)

        self.assertEqual(deck()[:3], [34, 32, 28])
        for active in ([13], [13, 14]):
            self.assertEqual(deck(*active), [32, 28, 47, 20, 31, 38, 43, 25])

    def test_round_effects(self):
        def shown(round_no, *history):
            data = dict(tables=5, order=list(range(5)), history=history)
            result = effects({**data, "round": round_no})
            return {p["id"]: p for p in result["projects"]}

        projects = shown(0, vote([9, 5]))
        # Emissions fall at once. Temperature follows in later rounds.
        self.assertAlmostEqual(projects[9]["now"]["emissions"], -6.48, delta=0.01)
        self.assertNotIn("temp", projects[9]["now"])
        # Protected land helps nature at once and causes shortages in the next period.
        self.assertEqual({k: round(v) for k, v in projects[5]["now"].items()}, {"bio": -8, "land": 30})
        self.assertEqual(projects[5]["later"], {"food": -1, "power": -1, "fuel": -1})
        # Saved emissions mean less warming, which people feel as more contentedness.
        saving = shown(0, vote([1, 2, 33]))
        climate = {"temp": -1, "mood": 1}
        self.assertEqual({i: p["later"] for i, p in saving.items()}, {1: climate, 2: {}, 33: climate})
        # A ten-year project appears when funded and again when it is ready.
        rounds = [vote([9]), vote([48]), vote()]
        funded = shown(1, *rounds)
        self.assertEqual(funded, {48: {**funded[48], "online": 2042, "now": {}}})
        self.assertEqual(list(shown(2, *rounds)), [48])
        # The last round has nothing left to come.
        final = shown(4, *rounds, vote(), vote([44]))
        self.assertEqual(final[44]["later"], {})
        with self.assertRaisesRegex(ValueError, "round"):
            shown(1, vote())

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
                [[10, 3, 1, 9], [12, 15], [36, 23, 17], [43, 24, 38, 34], [44, 42, 8, 25]],
                [[], [], [], [25], []],
            ),
            (
                [[1, 10, 9, 3], [15, 6, 48, 33], [17, 23, 36], [24, 47, 25, 38], [34, 45, 44, 50]],
                [[33, 6], [], [], [43, 34], []],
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
                    [15, 13, 26],
                    [20, 31, 43],
                    [38, 25, 49, 8],
                ],
                {0: [9, 10], 1: [15, 13], 2: [26, 17], 3: [38, 25]},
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
