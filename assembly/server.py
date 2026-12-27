"""One local, stateless workshop. Browser saves contain choices, never model state."""

import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from guide import render_guide, render_printing
from print import render

HERE = Path(__file__).resolve().parent
ENGINE = HERE / "assembly_2027"
if not ENGINE.exists():
    ENGINE = HERE.parent / "target/release/examples/assembly_2027"
CARDS = {c["id"]: c for c in json.loads((HERE / "cards.json").read_text())}
# Projects each region ranks on its ballot.
RANKED = 3
# Projects on offer, and from which round there are more.
DECK = 8
WIDE_DECK = 10
WIDE_FROM = 4
MANDATES = json.loads((HERE / "mandates.json").read_text())["regions"]


def check(condition, message):
    if not condition:
        raise ValueError(message)


def schedule(enacted):
    result = {}
    for year, card in enacted:
        c = CARDS[card]
        online = year + c["delay"]
        if not c.get("gradual"):
            result.setdefault(online, []).extend(c["effects"])
            continue
        # One share a year, complete when the card comes online. New plants can only
        # use last year's electricity, so a sudden shift causes a one-year shortage.
        for effect in c["effects"]:
            source, target, shares = effect["TransferMixShare"]
            for step in range(shares):
                part = {"TransferMixShare": [source, target, 1]}
                result.setdefault(online - step, []).append(part)
    return result


@lru_cache(maxsize=128)
def simulate(enacted):
    output = subprocess.run(
        [ENGINE],
        input=json.dumps(schedule(enacted)) + "\n",
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    return json.loads(output.stdout)


def price(ids):
    return sum(CARDS[i]["cost"] for i in ids)


def allocation(mood):
    return 160 if mood >= 30 else 150 if mood >= 20 else 140 if mood >= 10 else 130


def available(round_no, active, retained, row, seen=()):
    """The projects on offer. `seen` holds the ones of earlier rounds."""
    if round_no > 5:
        return []

    hungry = row["land"] > 85 or row["food"] < 99.9

    def priority(c):
        # Give food, land and electricity remedies priority in a shortfall.
        i = c["id"]
        urgent = (
            hungry
            and i in (3, 7, 13, 30, 37, 32, 28, 34)
            or row["power"] < 99.9
            and i in (4, 43, 49)
            or row["bio"] > 110
            and i in (21, 22, 29, 28)
        )
        return (not urgent, c["rank"])

    eligible = [
        c
        for c in CARDS.values()
        if set(c["requires"]) <= set(active)
        # Projects that leave this one little or nothing to do. See audit.py.
        and not set(c.get("overlaps", ())) & {*active, *retained}
    ]
    current = [
        c
        for c in eligible
        if c["round"] == round_no
        # Second chances. Fish farms add food but harm biodiversity.
        or (c["id"] == 22 and round_no == 3 and row["bio"] >= 110)
        or (c["id"] == 7 and round_no == 3 and hungry)
    ]
    deck = retained + [c["id"] for c in sorted(current, key=priority)]
    check(len(deck) >= DECK, "Insufficient eligible projects")
    if round_no < WIDE_FROM:
        return deck[:DECK]
    # Later rounds add places for projects the group has never seen, while there
    # is time to complete them. The ones that nearly made it come first.
    missed = [
        c
        for c in eligible
        if c["round"] < round_no
        and c["id"] not in seen
        and 2022 + 5 * round_no + c["delay"] <= 2052
    ]
    missed.sort(key=lambda c: (*priority(c), -c["round"]))
    return (deck[:DECK] + [c["id"] for c in missed] + deck[DECK:])[:WIDE_DECK]


def keepable(deck, retained, year):
    return [
        i for i in deck if i not in retained and year + 5 + CARDS[i]["delay"] <= 2052
    ]


def permutation(order, n):
    # Python counts True as 1, but JSON true is not a region.
    return all(type(i) is int for i in order) and sorted(order) == list(range(n))


def passes(tables, order, index, votes):
    check(len(votes) == tables and all(type(v) is bool for v in votes), "Invalid votes")
    president = order[index - (5 - tables)] if index >= 5 - tables else -1
    return sum(votes) * 2 > tables or (
        sum(votes) * 2 == tables and president >= 0 and votes[president]
    )


def contingency(budget):
    """Political capital that remains after a rejected plan."""
    return budget * 3 // 4


def allocate(pot, rankings):
    """Fund regional priorities after a rejected plan.

    Every region holds an equal share. First choices count first, then second
    and third choices join them. A project is funded once the regions backing it
    can pay for it together. They split the cost equally, and the others cover
    a region that runs short.
    """
    money = [Fraction(pot, len(rankings))] * len(rankings)
    funded = []

    def backers(card, depth):
        return [r for r, ranking in enumerate(rankings) if card in ranking[:depth]]

    def priority(card, depth):
        regions = backers(card, depth)
        places = sum(rankings[r].index(card) for r in regions)
        return (-len(regions), places, CARDS[card]["cost"], card)

    for depth in range(1, RANKED + 1):
        while True:
            done = [f["id"] for f in funded]
            affordable = [
                card
                for card in {i for ranking in rankings for i in ranking[:depth]}
                if card not in done
                and sum(money[r] for r in backers(card, depth)) >= CARDS[card]["cost"]
            ]
            if not affordable:
                break
            card = min(affordable, key=lambda i: priority(i, depth))
            due = CARDS[card]["cost"]
            payers = sorted(backers(card, depth), key=lambda r: money[r])
            paid = []
            for position, region in enumerate(payers):
                part = min(money[region], Fraction(due) / (len(payers) - position))
                money[region] -= part
                due -= part
                if part:
                    paid.append(region)
            funded.append(dict(id=card, payers=sorted(paid)))
    return funded


def check_cards(ids):
    check(
        isinstance(ids, list)
        and len(ids) <= WIDE_DECK
        and len(set(ids)) == len(ids)
        and all(type(i) is int and i in CARDS for i in ids),
        "Invalid cards",
    )


def check_rankings(rankings, tables):
    check(isinstance(rankings, list) and len(rankings) == tables, "Invalid rankings")
    for ranking in rankings:
        check_cards(ranking)
        check(len(ranking) == RANKED, f"Each region ranks {RANKED} projects")


def preview(data):
    """What a rejected plan would fund, before the round is confirmed."""
    budget, rankings = data["budget"], data["rankings"]
    check(type(budget) is int and 0 <= budget <= 180, "Invalid budget")
    check(isinstance(rankings, list) and len(rankings) in (4, 5), "Invalid rankings")
    check_rankings(rankings, len(rankings))
    pot = contingency(budget)
    funded = allocate(pot, rankings)
    return dict(funded=funded, pot=pot, left=pot - price(f["id"] for f in funded))


def mandates(row, funded):
    """Compare world indicators with each regional mandate, at displayed precision."""

    def shown(key):
        return round(row[key], 2 if key == "temp" else 1)

    result = []
    for region in MANDATES:
        goals = {k: shown(k) <= v for k, v in region["max"].items()}
        goals.update({k: shown(k) >= v for k, v in region["min"].items()})
        crossed = [i for i in region["avoid"] if i in funded]
        result.append(
            dict(goals=goals, crossed=crossed, met=all(goals.values()) and not crossed)
        )
    return result


def session(data, model=simulate):
    n, order, history = data["tables"], data["order"], data["history"]
    check(
        n in (4, 5)
        and permutation(order, n)
        and isinstance(history, (list, tuple))
        and len(history) <= 5,
        "Invalid session",
    )
    agenda_order = data.get("agendaOrder", order)
    check(permutation(agenda_order, n), "Invalid agenda order")
    actions = []
    for index, d in enumerate(history):
        passed = passes(n, order, index, d["votes"])
        ranked = not passed and "rankings" in d
        if ranked:
            check_rankings(d["rankings"], n)
        else:
            # Rounds saved before regional rankings list their projects directly.
            check_cards(d["proposal" if passed else "fallback"])
        check_cards(d["proposal"])
        check_cards(d["keep"])
        funded_now = None if ranked else d["proposal" if passed else "fallback"]
        actions.append(dict(passed=passed, funded=funded_now, payers=None))
    rows = []
    known = -1
    reserve = spent = 0
    retained = []
    funded = []
    seen = set()
    for index in range(len(history) + 1):
        if index > known:
            # Rankings need this round's budget, so the world runs up to the next
            # ranked round. Later decisions never change earlier rows.
            known = next(
                (i for i in range(index, len(history)) if actions[i]["funded"] is None),
                len(history),
            )
            enacted = tuple(
                (2027 + 5 * i, card)
                for i, a in enumerate(actions[:known])
                for card in sorted(a["funded"])
            )
            rows = model(enacted)[: len(history) + 1]
        row = rows[index]
        year = row["year"]
        active = [i for y, i in funded if y + CARDS[i]["delay"] <= year]
        pending = [i for y, i in funded if y + CARDS[i]["delay"] > year]
        deck = available(index + 1, active, retained, row, seen)
        seen.update(deck)
        budget = allocation(row["mood"]) + reserve
        if index == len(history):
            break
        d, action = history[index], actions[index]
        passed = action["passed"]
        pot = budget if passed else contingency(budget)
        cap = pot
        if action["funded"] is None:
            check({i for r in d["rankings"] for i in r} <= set(deck), "Unavailable project")
            result = allocate(pot, d["rankings"])
            action["funded"] = [f["id"] for f in result]
            action["payers"] = [f["payers"] for f in result]
        elif not passed:
            cap = budget * 3 // (4 * n * 5) * n * 5
        selected = action["funded"]
        check(set(d["proposal"] + selected) <= set(deck), "Unavailable project")
        check(price(d["proposal"]) <= budget, "Proposal exceeds budget")
        spent = price(selected)
        check(spent <= cap, f"Budget exceeded ({cap} PC)")
        reserve = min(20, pot - spent)
        keep = d["keep"]
        check(
            len(keep) <= (2 if index < 4 else 0)
            and set(keep) <= set(keepable(deck, retained, year)) - set(selected),
            "Invalid retention",
        )
        retained = keep
        funded.extend((year, i) for i in selected)
    reference = model(())
    return dict(
        keepable=keepable(deck, retained, year),
        online=[i for y, i in funded if y + CARDS[i]["delay"] == year],
        decisions=actions,
        rows=rows,
        year=year,
        active=active,
        pending=pending,
        deck=deck,
        budget=budget,
        reserve=reserve,
        spent=spent,
        retained=retained,
        agenda=[agenda_order[(2 * index + j) % n] for j in (0, 1)] if index < 4 else [],
        president=order[index - (5 - n)] if 5 - n <= index < 5 else -1,
        baseline=reference[-1],
        # The same years without any project, for the graphs.
        idle=reference[: len(rows)],
        mandates=mandates(row, [i for _, i in funded]),
    )


# Smallest changes worth showing on the results screen, in priority order.
VISIBLE = dict(
    food=0.5, power=0.5, fuel=0.5, temp=0.01, mood=0.1, emissions=0.1, bio=0.4, land=0.5, water=0.5
)


def leave_out(enacted, entries, model):
    """The enacted world, and the same world without each of the entries."""
    without = [tuple(x for x in enacted if x != e) for e in entries]
    # Each distinct world runs once, in its own engine process.
    worlds = list({enacted, *without})
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows = dict(zip(worlds, pool.map(model, worlds)))
    return rows[enacted], [rows[w] for w in without]


def enact(decisions):
    return tuple(
        (2027 + 5 * i, card)
        for i, d in enumerate(decisions)
        for card in sorted(d["funded"])
    )


def effects(data, model=simulate):
    """Isolate a round's projects by rerunning the world without each of them."""
    index, history = data["round"], data["history"]
    check(type(index) is int and 0 <= index < len(history), "Invalid round")
    decisions = session(data, model)["decisions"][: index + 1]
    year = 2032 + 5 * index
    enacted = enact(decisions)
    fresh = [e for e in enacted if e[0] == year - 5]
    shown = fresh + [
        (y, i) for y, i in enacted if y < year - 5 and y + CARDS[i]["delay"] == year
    ]
    actual, without = leave_out(enacted, shown, model)

    def project(entry, others):
        start, card = entry
        gaps = [
            {k: ours[k] - other[k] for k in VISIBLE}
            for ours, other in zip(actual, others)
        ][index + 1 :]
        now = {k: v for k, v in gaps[0].items() if abs(v) >= VISIBLE[k]}

        def coming(k):
            # Direction of the next change that is not visible yet or that reverses
            # the current one. Zero without such a change.
            return next(
                (
                    1 if gap[k] > 0 else -1
                    for gap in gaps[1:]
                    if abs(gap[k]) >= max(VISIBLE[k], 0.5 if k != "temp" else 0)
                    and (k not in now or gap[k] * now[k] < 0)
                ),
                0,
            )

        later = [(k, coming(k)) for k in VISIBLE if coming(k)]

        return dict(
            id=card,
            online=start + CARDS[card]["delay"],
            now=now,
            later=dict(later[:3]),
        )

    return dict(projects=[project(e, rows) for e, rows in zip(shown, without)])


def recap(data, model=simulate):
    """Rerun a finished game without each of its projects.

    The impact is the difference in 2052. Projects interact, so the impacts do
    not add up to the total.
    """
    check(len(data["history"]) == 5, "Unfinished session")
    enacted = enact(session(data, model)["decisions"])
    actual, without = leave_out(enacted, enacted, model)

    def project(entry, others):
        gaps = {k: actual[-1][k] - others[-1][k] for k in VISIBLE}
        return dict(
            id=entry[1],
            year=entry[0],
            impact={k: v for k, v in gaps.items() if abs(v) >= VISIBLE[k]},
            # The path of the world without this project, for the graphs.
            rows=[{k: row[k] for k in ("year", *VISIBLE)} for row in others],
        )

    return dict(projects=[project(e, rows) for e, rows in zip(enacted, without)])


MIME = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".jpg": "image/jpeg",
}
# Every file of the interface. web/build.py publishes the same ones.
STATIC = [
    "index.html",
    "app.js",
    "backend.js",
    "style.css",
    "intro.js",
    "intro.css",
    "results.js",
    "results.css",
    "dialog.js",
    "dialog.css",
    "year.js",
    "year.css",
    "epilogue.js",
    "epilogue.css",
    "recap.js",
    "recap.css",
    "qr.js",
    "send.js",
    "share.js",
    "share.css",
    "poster.css",
    "qr.svg",
    "cards.json",
    "mandates.json",
    "config.json",
    "photos/credits.html",
    *(f"photos/{i}.jpg" for i in CARDS),
]


class Handler(BaseHTTPRequestHandler):
    def send(self, body, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if match := re.fullmatch(r"/guide-(en|ca|es)\.html", path):
            return self.send(render_guide(match[1]).encode(), "text/html")
        if match := re.fullmatch(r"/print/printing-(en|ca|es)\.html", path):
            return self.send(render_printing(match[1]).encode(), "text/html")
        if match := re.fullmatch(r"/print/kit-(en|ca|es)(-press|-bw)?\.pdf", path):
            # A page to print. Only package.sh makes PDFs.
            kit = render(match[1], match[2] == "-press", match[2] == "-bw")
            return self.send(kit.encode(), "text/html")
        name = path[1:] or "index.html"
        if name not in STATIC:
            return self.send_error(404)
        self.send((HERE / name).read_bytes(), MIME[Path(name).suffix])

    def do_POST(self):
        action = {"/state": session, "/effects": effects, "/recap": recap, "/preview": preview}.get(
            self.path
        )
        if not action:
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            check(0 < length < 20000, "Invalid request size")
            result = action(json.loads(self.rfile.read(length)))
            self.send(json.dumps(result, allow_nan=False).encode())
        except (
            ValueError,
            KeyError,
            TypeError,
            IndexError,
            subprocess.SubprocessError,
        ) as e:
            self.send(json.dumps(dict(error=str(e))).encode(), status=400)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8727
    # The default queue of five drops photos when a page requests many at once.
    ThreadingHTTPServer.request_queue_size = 64
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"http://127.0.0.1:{port}", flush=True)
    if "--open" in sys.argv:
        import webbrowser

        webbrowser.open(f"http://127.0.0.1:{port}")
    httpd.serve_forever()
