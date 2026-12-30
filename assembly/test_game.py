import csv
import json
import re
import subprocess
import unittest
from itertools import combinations
from pathlib import Path
from unittest.mock import patch
from audit import REFERENCE
from guide import CONFIG as GUIDE_CONFIG
from guide import GUIDE, LANGS, PRINTING, render_guide, render_printing
from print import CONFIG as PRINT_CONFIG
from print import COPY, MANDATE, REGION_COLOURS, render
from server import CARDS, MANDATES, session, simulate, allocation, mandates, effects, recap
from server import ENGINE, HERE, allocate, available, contingency, passes, preview, schedule


# Matches PROGRESS in web/engine/src/assembly.rs.
PROGRESS = (
    (2024, "Petroleum Power Gen", "Solar PV"),
    (2025, "Natural Gas Power Gen", "Terrestrial Wind Power"),
)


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
        # Undo the progress since 2022, which the reference does not have.
        world = json.loads((HERE.parent / "engine/assets/WORKSHOP.world").read_text())
        ids = {p["name"]: p["id"] for p in world["processes"]}
        back = {
            year: [{"TransferMixShare": [ids[target], ids[source], 1]}]
            for year, source, target in PROGRESS
        }
        output = subprocess.run(
            [ENGINE], input=json.dumps(back) + "\n", capture_output=True, text=True, check=True
        ).stdout
        for row, ref in zip(json.loads(output), reference):
            for key, source in [
                ("temp", "temperature_c"),
                ("bio", "extinction_rate"),
                ("mood", "outlook"),
                ("emissions", "emissions_gtco2eq"),
            ]:
                self.assertAlmostEqual(row[key], float(ref[source]), delta=0.0001)
        self.assertEqual([x["year"] for x in simulate(())], list(range(2027, 2053, 5)))

    def test_rules(self):
        self.assertEqual([allocation(i) for i in [-10, 10, 20, 30]], [130, 140, 150, 160])
        tie = [True, False, True, False]
        self.assertEqual(
            [passes(4, [0, 1, 2, 3], i, tie) for i in range(3)], [False, True, False]
        )
        self.assertEqual(play(vote([9], fallback=[9, 10]))["reserve"], 12)
        self.assertEqual(play(vote([], keep=[1]))["deck"][0], 1)
        with self.assertRaisesRegex(ValueError, "retention"):
            play(vote([], keep=[1]), vote([], keep=[1]))
        with self.assertRaisesRegex(ValueError, "exceeds"):
            play(vote([9, 10, 5, 3]))
        with self.assertRaisesRegex(ValueError, "exceeded"):
            play(vote([1], fallback=[9, 10, 6]))

    def test_allocation(self):
        def funded(pot, *rankings):
            return [(f["id"], f["payers"]) for f in allocate(pot, list(rankings))]

        # A first and a second choice pool: 15 + 15 pays exactly 30.
        self.assertEqual(
            funded(75, [10, 12, 13], [12, 19, 21], [24, 27, 43], [19, 27, 13], [43, 24, 10]),
            [(12, [0, 1]), (24, [2, 4])],
        )
        # Region 0 has 7 PC left after its first choice. The others cover the rest.
        short = [[1, 10, 2], [10, 20, 18], [5, 10, 9], [20, 18, 5]]
        self.assertEqual(funded(88, *short), [(1, [0]), (10, [0, 1, 2])])
        # More backers win, then higher ranks, then lower cost, then lower number.
        self.assertEqual(funded(60, [8, 10, 1], [8, 10, 1], [10, 8, 1], [18, 20, 8])[0][0], 8)
        self.assertEqual(funded(80, [10, 6, 8], [8, 3, 10], [18, 20, 5], [18, 20, 5]), [(3, [1]), (6, [0]), (5, [2, 3])])
        self.assertEqual(
            preview(dict(budget=150, rankings=[[9, 10, 1]] * 5)),
            dict(
                funded=[dict(id=9, payers=[0, 1, 2, 3, 4]), dict(id=10, payers=[0, 1, 2, 3, 4])],
                pot=112,
                left=12,
            ),
        )

    def test_rejected_rounds(self):
        first = reject(*[[9, 10, 1]] * 5, keep=[1])
        result = play(first)
        self.assertEqual(
            result["decisions"],
            [dict(passed=False, funded=[9, 10], payers=[[0, 1, 2, 3, 4]] * 2)],
        )
        self.assertEqual((result["spent"], result["reserve"]), (100, 12))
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
        self.assertIn(15, play(start)["deck"])
        self.assertNotIn(15, play(vote())["deck"])
        # Direct Air Capture needs nothing before it and takes ten years.
        self.assertEqual(play(start, vote([19]))["pending"], [19])
        self.assertEqual(play(start, vote([19]), vote())["online"], [19])
        self.assertEqual(len(CARDS), 55)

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
        # Banning cars leaves little to do for electric vehicles, and the reverse.
        self.assertIn(42, available(2, [6], [], row))
        self.assertIn(40, available(3, [6], [], row))
        for active, retained in (([6, 42], []), ([6], [42])):
            self.assertNotIn(40, available(3, active, retained, row))

    def test_production_shifts(self):
        shifts = {
            i: [e["TransferMixShare"] for e in c["effects"] if "TransferMixShare" in e]
            for i, c in CARDS.items()
        }
        world = HERE.parent / "engine/assets/WORKSHOP.world"
        start = {p["id"]: p["mix_share"] for p in json.loads(world.read_text())["processes"]}
        # The adapter brings the mix of 2022 to 2025.
        names = {p["name"]: p["id"] for p in json.loads(world.read_text())["processes"]}
        for _, source, target in PROGRESS:
            start[names[source]] -= 1
            start[names[target]] += 1
        # A shift does nothing when its source has too few shares left. In these
        # orders every share moves.
        for order in ([9, 10, 51, 52, 12, 53], [9, 11, 52, 12, 53], [11, 9, 52, 12, 53]):
            mix = dict(start)
            for card in order:
                for source, target, shares in shifts[card]:
                    with self.subTest(order=order, card=card):
                        self.assertGreaterEqual(mix[source], shares)
                    mix[source] -= shares
                    mix[target] += shares
        # Nuclear Expansion moves what the earlier pushes have left.
        for before, expected in (([], 3), ([9], 3), ([10], 2), ([9, 10], 1)):
            mix, moved = dict(start), 0
            for card in (*before, 11):
                for source, target, shares in shifts[card]:
                    if mix[source] >= shares:
                        mix[source] -= shares
                        mix[target] += shares
                        moved += shares * (card == 11)
            with self.subTest(before=before):
                self.assertEqual(moved, expected)
        row = dict(land=70, food=100, power=100, bio=100)
        self.assertIn(11, available(3, [9, 10], [], row))
        self.assertNotIn(11, available(3, [9, 10, 51], [], row))

    def test_shifts_that_need_a_clean_grid(self):
        # The card texts say that emissions rise with fossil electricity.
        def change(card, *before):
            base = tuple((2027 + 5 * i, c) for i, ids in enumerate(before) for c in ids)
            year = 2022 + 5 * CARDS[card]["round"]
            without, with_card = simulate(base), simulate((*base, (year, card)))
            return with_card[-1]["emissions"] - without[-1]["emissions"]

        self.assertGreater(change(52), 0)
        self.assertGreater(change(53), 0)
        self.assertLess(change(52, [9, 10], [51]), 0)

    def test_restoration_needs_free_land(self):
        # The card text says that food and energy run short without it.
        crowded = simulate(((2042, 54),))[-1]
        self.assertGreater(crowded["land"], 100)
        self.assertLess(min(crowded["food"], crowded["power"]), 90)
        freed = simulate(((2032, 13), (2042, 54)))[-1]
        self.assertGreaterEqual(min(freed["food"], freed["power"]), 98)

    def test_land_shortages_are_shared(self):
        # Protecting 30% of land leaves production a little short in 2037.
        row = simulate(((2032, 5),))[2]
        self.assertAlmostEqual(row["land"], 103.21, delta=0.01)
        for key in ("food", "power", "fuel"):
            with self.subTest(key=key):
                self.assertAlmostEqual(row[key], 94.80, delta=0.01)

    def test_gradual_shifts_arrive_without_a_shortage(self):
        before = tuple((2027, i) for i in (9, 10)) + ((2032, 51),)
        for enacted, year in (((2032, 52),), 2037), (((2037, 53),), 2042):
            with self.subTest(enacted=enacted):
                row = next(r for r in simulate((*before, *enacted)) if r["year"] == year)
                for key in ("food", "power", "fuel"):
                    self.assertGreaterEqual(row[key], 99.9)
        steps = schedule([(2032, 52)])
        self.assertEqual({y: len(e) for y, e in steps.items()}, dict.fromkeys(range(2033, 2038), 1))

    def test_every_deck_is_full(self):
        # Only these decide which cards of a round are on offer.
        gates = sorted(
            {i for c in CARDS.values() for i in c["requires"] + c.get("overlaps", [])}
        )
        row = dict(land=70, food=100, power=100, bio=100)
        for size in range(len(gates) + 1):
            for active in combinations(gates, size):
                for round_no in range(1, 6):
                    # Skip combinations that no game can reach.
                    if any(
                        CARDS[i]["round"] >= round_no
                        or not set(CARDS[i]["requires"]) <= set(active)
                        for i in active
                    ):
                        continue
                    with self.subTest(round=round_no, active=active):
                        deck = available(round_no, list(active), [], row, active)
                        self.assertEqual(len(set(deck)), 8 if round_no < 4 else 10)

    def test_second_chances(self):
        row = dict(land=70, food=100, power=100, bio=100)
        shown = {i for i, c in CARDS.items() if c["round"] < 4}
        # The two extra places go to earlier cards that the group never saw.
        deck = available(4, [], [], row, shown - {2, 11, 19})
        self.assertEqual(deck[8:], [11, 19])
        # The ten-year ones would finish after 2052, so the round fills their place.
        shown |= {i for i, c in CARDS.items() if c["round"] == 4}
        deck = available(5, [], [], row, shown - {2, 11, 19})
        self.assertEqual((deck[8], CARDS[deck[9]]["round"]), (2, 5))
        # With nothing missed, more cards of the round fill the places.
        full = available(4, [23], [], row, shown)
        self.assertEqual(len(full), 10)
        self.assertEqual({CARDS[i]["round"] for i in full}, {4})
        self.assertEqual(len(available(3, [], [], row)), 8)

    def test_flexitarian_after_mandates(self):
        def deck(*active):
            # A food shortage moves Flexitarian forward while it is on offer.
            row = dict(land=70, food=99, power=100, bio=100)
            return available(4, list(active), [], row, list(CARDS))[:8]

        self.assertEqual(deck()[:3], [34, 32, 28])
        for active in ([13], [13, 14]):
            self.assertEqual(deck(*active), [32, 28, 54, 20, 31, 38, 43, 25])

    def test_round_effects(self):
        def shown(round_no, *history):
            data = dict(tables=5, order=list(range(5)), history=history)
            result = effects({**data, "round": round_no})
            return {p["id"]: p for p in result["projects"]}

        projects = shown(0, vote([9, 5]))
        # Emissions fall at once. Temperature follows in later rounds.
        self.assertAlmostEqual(projects[9]["now"]["emissions"], -8.10, delta=0.01)
        self.assertNotIn("temp", projects[9]["now"])
        # Protected land helps nature at once and causes shortages in the next period.
        self.assertEqual({k: round(v) for k, v in projects[5]["now"].items()}, {"bio": -8, "land": 30})
        self.assertEqual(projects[5]["later"], {"food": -1, "power": -1, "fuel": -1})
        # Saved emissions mean less warming, which people feel as more contentedness.
        saving = shown(0, vote([1, 55, 33]))
        climate = {"temp": -1, "mood": 1}
        self.assertEqual({i: p["later"] for i, p in saving.items()}, {1: climate, 55: {}, 33: climate})
        # A ten-year project appears when funded and again when it is ready.
        rounds = [vote([9]), vote([19]), vote()]
        funded = shown(1, *rounds)
        self.assertEqual(funded, {19: {**funded[19], "online": 2042, "now": {}}})
        self.assertEqual(list(shown(2, *rounds)), [19])
        # The last round has nothing left to come.
        final = shown(4, *rounds, vote(), vote([44]))
        self.assertEqual(final[44]["later"], {})
        with self.assertRaisesRegex(ValueError, "round"):
            shown(1, vote())

    def test_recap(self):
        def finish(*history):
            return recap(dict(tables=5, order=list(range(5)), history=history))["projects"]

        # A ten-year project from the second round counts from 2042.
        projects = finish(vote([9, 5]), vote([19]), vote(), vote(), vote())
        self.assertEqual([(p["year"], p["id"]) for p in projects], [(2027, 5), (2027, 9), (2032, 19)])
        ours = simulate(((2027, 5), (2027, 9), (2032, 19)))
        without = simulate(((2027, 5), (2032, 19)))
        solar = projects[1]
        self.assertEqual([r["year"] for r in solar["rows"]], list(range(2027, 2053, 5)))
        self.assertEqual([r["temp"] for r in solar["rows"]], [r["temp"] for r in without])
        for key in ("temp", "emissions"):
            self.assertEqual(solar["impact"][key], ours[-1][key] - without[-1][key])
            self.assertLess(solar["impact"][key], 0)
        # Differences too small to show are left out.
        self.assertNotIn("land", solar["impact"])
        self.assertEqual(finish(*[vote()] * 5), [])
        with self.assertRaisesRegex(ValueError, "Unfinished"):
            finish(vote())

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
                [[10, 9, 1, 3], [15, 51, 33, 6], [17, 23, 36], [24, 25, 38, 43], [34, 44, 8, 45]],
                [[33, 6], [], [], [34], []],
            ),
            (
                [[1, 10, 9, 3], [15, 6, 42, 33], [17, 23, 36], [24, 31, 25, 38], [34, 45, 44, 50]],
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
                    [51, 15, 42],
                    [17, 26, 36],
                    [43, 25, 38, 31],
                    [46, 50, 44],
                ],
                {},
                {},
            ),
            (
                4,
                [
                    [55, 3, 33, 1, 6],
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
                    [6, 3, 1, 9, 55],
                    [9, 10, 52],
                    [15, 13, 17],
                    [20, 31, 43],
                    [38, 25, 49, 8],
                ],
                {0: [9, 10], 1: [15, 13], 2: [17, 36], 3: [38, 25]},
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
        regions = slides.split("const MINISTRIES")[0]
        self.assertEqual(re.findall(r'art: \["(\w+)"', regions), REGION_COLOURS)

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
                "1–7": 'class="project ',
                "8": 'class="region ',
                "9": 'class="square"',
                "10": 'class="reference"',
                "11": 'class="write"',
                "12": 'class="tag ',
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
