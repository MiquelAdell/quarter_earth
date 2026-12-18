"""Isolate each effect at its intended date, bypassing selection gates."""

import csv
from concurrent.futures import ThreadPoolExecutor
from server import CARDS, simulate

keys = ("temp", "emissions", "bio", "mood", "land", "water", "food", "power", "fuel")
base = simulate(())


def verify(i):
    c = CARDS[i]
    year = 2022 + c["round"] * 5
    start = year + c["delay"]
    rows = simulate(((year, i),))
    k = (start - 2027) // 5
    assert rows[:k] == base[:k], i
    while k < len(rows) and not any(abs(rows[k][f] - base[k][f]) > 1e-5 for f in keys):
        k += 1
    if k == len(rows):
        raise AssertionError(f"No detectable effect for card {i}")
    return [i, c["source"], start, rows[k]["year"]] + [
        round(rows[k][f] - base[k][f], 5) for f in keys
    ]


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(verify, CARDS))
    with open("commissioning.csv", "w") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["id", "source", "online", "first_observed", *keys])
        writer.writerows(results)
