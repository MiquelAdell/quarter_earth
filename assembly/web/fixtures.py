"""Print cases from server.py as JSON, for rules.test.mjs to compare.

The worlds are random but consistent: a decision never changes earlier rows.
Their values sit on and around every threshold of the rules.
"""

import json
import random
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server  # noqa: E402

SESSIONS = 700
NEAR = (-0.5, -0.05, -0.01, 0, 0, 0, 0.01, 0.05, 0.5)
CENTRES = dict(
    land=(75, 85, 60),
    food=(98, 99.9, 100),
    power=(98, 99.9, 100),
    fuel=(98, 99.9, 100),
    bio=(85, 110, 97.25),
    mood=(5, 10, 20, 30, 30.25),
    temp=(1.995, 2.005, 1.375, 2.125),
    emissions=(45, 45.05, 45.25, 38),
    water=(50, 92),
)


def world(enacted):
    """Six rows. Row k depends only on what was enacted before its year."""
    rows = []
    for year in range(2027, 2053, 5):
        rng = random.Random(repr([e for e in enacted if e[0] < year]) + str(year))
        # Most values move little, so that some effects stay below VISIBLE.
        base = random.Random(year)
        row = {
            key: base.choice(centres) + rng.choice(NEAR)
            if rng.random() < 0.8
            else rng.choice(centres) + rng.choice(NEAR)
            for key, centres in CENTRES.items()
        }
        rows.append(dict(year=year, **row))
    return rows


class Recorder:
    """Records each world a case asks for."""

    def __init__(self):
        self.worlds = {}

    def __call__(self, enacted):
        self.worlds[json.dumps(enacted, separators=(",", ":"))] = rows = world(enacted)
        return rows


def outcome(action, data, *model):
    try:
        return dict(result=action(data, *model))
    except ValueError as e:
        return dict(error=str(e))
    except (KeyError, TypeError, IndexError, AttributeError):
        # Python words these itself. Only the refusal has to match.
        return dict(error=None)


def case(kind, data):
    model = Recorder()
    # A round trip, as the server receives it.
    data = json.loads(json.dumps(data))
    if kind == "preview":
        got = outcome(server.preview, data)
    else:
        got = outcome(getattr(server, kind), data, model)
    return dict(kind=kind, data=data, worlds=model.worlds, **got)


def decide(rng, state, n, turn, model):
    deck, budget = state["deck"], state["budget"]
    cards = rng.sample(deck, len(deck))
    style = rng.choice(("pass", "pass", "ranked", "ranked", "older", "tie"))
    chosen = []
    cap = budget if style in ("pass", "tie") else budget * 3 // (20 * n) * n * 5
    for card in cards:
        if server.price(chosen + [card]) <= cap and rng.random() < 0.7:
            chosen.append(card)
    # Few favourites make regions agree more often.
    favourites = cards[: rng.choice((3, 4, 5, 8))]
    decision = dict(proposal=chosen, votes=[True] * n, keep=[])
    if style == "tie":
        yes = set(rng.sample(range(n), n // 2))
        decision["votes"] = [i in yes for i in range(n)]
        decision["fallback"] = []
    elif style != "pass":
        decision["votes"] = [False] * n
        if style == "ranked":
            decision["rankings"] = [rng.sample(favourites, 3) for _ in range(n)]
        else:
            decision.update(proposal=[], fallback=chosen)
    data = dict(state["data"], history=state["data"]["history"] + [decision])
    try:
        funded = server.session(data, model)["decisions"][-1]["funded"]
    except ValueError:
        funded = deck
    free = [i for i in cards if i not in funded and i in state["keepable"]]
    decision["keep"] = free[: rng.randrange(3)] if turn < 4 else []
    return data


def play(rng):
    n = rng.choice((4, 5))
    data = dict(tables=n, order=rng.sample(range(n), n), history=[])
    if rng.random() < 0.8:
        data["agendaOrder"] = rng.sample(range(n), n)
    yield case("session", data)
    for turn in range(rng.choice((2, 3, 5, 5))):
        state = dict(server.session(data, world), data=data)
        data = decide(rng, state, n, turn, world)
        last = case("session", data)
        yield last
        if "error" in last:
            return
    for index in range(len(data["history"])):
        yield case("effects", dict(data, round=index))
    # Also unfinished games, which the rules refuse.
    yield case("recap", data)


WRONG = (
    None, True, "1", 1.5, -1, 0, 3, 6, 55, 99, [], [1], [1, 1], [True, 2, 3], [9, 10], [1, 2, 50],
    [1.5, 2, 3], ["1", 2, 3], [0, 1, 2, 4], [[9, 10, 1]] * 4, [False] * 6, [1, 0, 1, 0, 1], {}, "abc",
)  # fmt: skip


def broken(rng, data):
    """The same session with one value replaced or removed."""
    data = json.loads(json.dumps(data))
    target = rng.choice([data, *data["history"], *data["history"]])
    key = rng.choice(sorted(target))
    if rng.random() < 0.15:
        del target[key]
    elif isinstance(target[key], list) and target[key] and rng.random() < 0.6:
        change = rng.choice(("value", "repeat", "drop", "swap"))
        i = rng.randrange(len(target[key]))
        if change == "value":
            target[key][i] = rng.choice(WRONG)
        elif change == "repeat":
            target[key].append(target[key][i])
        elif change == "drop":
            target[key].pop(i)
        elif isinstance(target[key][i], list) and target[key][i]:
            target[key][i][0] = rng.randint(1, max(server.CARDS))
        elif key != "history":
            target[key][i] = rng.randint(1, max(server.CARDS))
    else:
        target[key] = rng.choice(WRONG)
    return data


def cases():
    rng = random.Random(2027)
    legal = []
    for _ in range(SESSIONS):
        for item in play(rng):
            if item["kind"] == "session" and item["data"]["history"]:
                legal.append(item["data"])
            yield item
    for _ in range(2500):
        yield case("session", broken(rng, rng.choice(legal)))
    for _ in range(300):
        # Spend slightly too much, with a passed plan or an older save.
        data = json.loads(json.dumps(rng.choice(legal)))
        history = data["history"][:-1]
        state = server.session(dict(data, history=history), world)
        chosen = rng.sample(state["deck"], rng.choice((4, 5, 6)))
        n = data["tables"]
        passed = rng.random() < 0.5
        decision = dict(proposal=chosen if passed else [], votes=[passed] * n, keep=[])
        if not passed:
            decision["fallback"] = chosen
        yield case("session", dict(data, history=history + [decision]))
    for index in (*WRONG, 2, 4, 5):
        yield case("effects", dict(rng.choice(legal), round=index))
    for _ in range(1500):
        cards = rng.sample(sorted(server.CARDS), rng.choice((3, 4, 5, 8)))
        rankings = [rng.sample(cards, 3) for _ in range(rng.choice((4, 5)))]
        yield case("preview", dict(budget=rng.randint(0, 180), rankings=rankings))
    good = [[9, 10, 1]] * 4
    for wrong in WRONG:
        yield case("preview", dict(budget=wrong, rankings=good))
        yield case("preview", dict(budget=100, rankings=wrong))
        yield case("preview", dict(budget=100, rankings=[*good, wrong]))
    yield case("preview", dict(budget=131, rankings=good))
    yield case("preview", dict(budget=100))


def roundings():
    """round() on ties and their neighbours, at both precisions."""
    rng = random.Random(1)
    values = [i / 8 for i in range(-80, 1200)] + [i / 200 for i in range(800)]
    values += [rng.uniform(-10, 150) for _ in range(2000)]
    return [[v, digits, round(v, digits)] for v in values for digits in (1, 2)]


if __name__ == "__main__":
    print(json.dumps(dict(rounding=roundings())))
    for item in cases():
        print(json.dumps(item))
