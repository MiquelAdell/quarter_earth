"""Reproducible deck sweep. Fixed Hector path only for exploratory stress tests."""

import math
import random
from server import HERE, ENGINE, CARDS, RANKED, session, schedule, price
from server import allocate, contingency
import subprocess
import json

REFERENCE = HERE.parent / "references/assembly/fixtures/a_no_action.csv"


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
