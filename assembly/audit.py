"""Reproducible deck sweep. Fixed Hector path only for exploratory stress tests."""

import math
import random
from server import HERE, ENGINE, CARDS, RANKED, session, schedule, price
from server import allocate, contingency
import subprocess
import json

REFERENCE = HERE.parent / "references/assembly/fixtures/a_no_action.csv"


# Direction and typical size of a benefit, to compare indicators with each other.
BENEFITS = dict(temp=-0.1, mood=3, emissions=-2, bio=-5, land=-10, water=-5)
# Share of its main benefits a card has to keep after an earlier project.
KEPT = 0.4
# Below this supply, shortages decide the results and hide what a card does.
SUPPLIED = 95


def short(row):
    """Whether shortages decide this result. A shortage of land lowers all three
    supplies together, and the emissions it saves are no benefit of the card."""
    supplies = [row[k] for k in ("food", "power", "fuel")]
    return min(supplies) < SUPPLIED or max(supplies) < 99.9


def overlaps(model):
    """Find earlier projects that leave a card little to do, unless cards.json says so."""

    def year(i):
        return 2022 + 5 * CARDS[i]["round"]

    def needs(i):
        return {i}.union(*(needs(r) for r in CARDS[i]["requires"]))

    def gains(cards, i):
        """Yearly benefits of a card on top of others, None during a shortage."""
        before, after = (
            model(tuple(sorted((year(c), c) for c in group)))
            for group in (cards - {i}, cards | {i})
        )
        return {
            b["year"]: {k: (a[k] - b[k]) / size for k, size in BENEFITS.items()}
            if not (short(a) or short(b))
            else None
            for b, a in zip(before, after)
            if b["year"] >= year(i) + CARDS[i]["delay"]
        }

    unclear, missing = {}, []
    for i, card in CARDS.items():
        alone = gains(needs(i), i)
        for p in CARDS:
            if (
                p in needs(i)
                or i in needs(p)
                or year(p) + CARDS[p]["delay"] > year(i)
            ):
                continue
            here = gains(needs(i) | needs(p), i)
            clear = [y for y in alone if alone[y] and here[y]]
            if not clear:
                unclear.setdefault(p, []).append(i)
                continue
            full, left = alone[clear[-1]], here[clear[-1]]
            top = max(full.values())
            if top <= 0:
                continue  # No benefit to lose.
            kept = max(left[k] / v for k, v in full.items() if v >= top / 4)
            declared = p in card.get("overlaps", ())
            if declared or kept < KEPT:
                print(f"#{i} after #{p} keeps {kept:.0%}", "" if declared else "UNDECLARED")
            if kept < KEPT and not declared:
                missing.append((p, i))
    for p, ids in unclear.items():
        print(f"Shortages hide the effects after #{p} of", ids)
    assert not missing, f"Add to overlaps in cards.json: {missing}"


def sweep():
    rng = random.Random(2027)
    process = subprocess.Popen(
        [ENGINE, REFERENCE], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True
    )

    def fixed(cards):
        process.stdin.write(json.dumps(schedule(cards)) + "\n")
        process.stdin.flush()
        return json.loads(process.stdout.readline())

    baseline = fixed(())
    for i in CARDS:
        row = fixed(((2027, i),))[-1]
        assert any(row[k] != baseline[-1][k] for k in row if k != "regions"), i
        print(
            i,
            [k for k in row if row[k] != baseline[-1][k] and k != "regions"],
            flush=True,
        )
    overlaps(fixed)
    seen = set()
    for trial in range(2000):
        n = 4 + trial % 2
        data = dict(tables=n, order=list(range(n)), history=[])
        result = session(data, lambda _: baseline)
        for turn in range(5):
            cards = result["deck"]
            seen.update(cards)
            rng.shuffle(cards)
            cap = result["budget"]
            fail = rng.random() < 0.25
            rankings = [rng.sample(cards, RANKED) for _ in range(n)]
            chosen = []
            for card in cards:
                if price(chosen + [card]) <= cap and rng.random() < 0.7:
                    chosen.append(card)
            if fail:
                funded = allocate(contingency(cap), rankings)
                chosen = [f["id"] for f in funded]
            keep = (
                [i for i in cards if i not in chosen and i in result["keepable"]][
                    : rng.randrange(3)
                ]
                if turn < 4
                else []
            )
            data["history"].append(
                dict(
                    proposal=[] if fail else chosen,
                    votes=[not fail] * n,
                    rankings=rankings if fail else [],
                    keep=keep,
                )
            )
            result = session(data, lambda ids: fixed(ids) if ids else baseline)
            row = result["rows"][-1]
            assert all(math.isfinite(v) for k, v in row.items() if k != "regions")
            assert min(row[k] for k in ("power", "food", "fuel", "water", "land")) >= 0
    process.stdin.close()
    assert process.wait() == 0
    assert seen == set(CARDS)
    print("2000 trajectories. Unseen:", set(CARDS) - seen)


if __name__ == "__main__":
    sweep()
