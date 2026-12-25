"""One local, stateless workshop. Browser saves contain choices, never model state."""

import json
import re
import subprocess
import sys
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
MANDATES = json.loads((HERE / "mandates.json").read_text())["regions"]


def check(condition, message):
    if not condition:
        raise ValueError(message)


def schedule(enacted):
    result = {}
    for year, card in enacted:
        c = CARDS[card]
        result.setdefault(year + c["delay"], []).extend(c["effects"])
    return result


@lru_cache(maxsize=32)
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
    return 110 if mood >= 30 else 100 if mood >= 20 else 90 if mood >= 10 else 80


def available(round_no, active, retained, row):
    if round_no > 5:
        return []

    def priority(c):
        # Give food, land and electricity remedies priority in a shortfall.
        i = c["id"]
        urgent = (
            (row["land"] > 85 or row["food"] < 99.9)
            and i in (3, 13, 30, 37, 32, 28, 34)
            or row["power"] < 99.9
            and i in (4, 43, 49)
            or row["bio"] > 110
            and i in (7, 22, 29, 28, 35)
        )
        return (not urgent, c["rank"])

    eligible = [
        c
        for c in CARDS.values()
        if (
            c["round"] == round_no
            or (c["id"] in (7, 22) and round_no == 3 and row["bio"] >= 110)
        )
        and set(c["requires"]) <= set(active)
        and not (c["id"] == 42 and (6 in active or 40 in active or 40 in retained))
    ]
    deck = retained + [c["id"] for c in sorted(eligible, key=priority)]
    check(len(deck) >= 8, "Insufficient eligible projects")
    return deck[:8]


def keepable(deck, retained, year):
    return [
        i for i in deck if i not in retained and year + 5 + CARDS[i]["delay"] <= 2052
    ]


def resolve(tables, order, index, decision):
    votes = decision["votes"]
    check(len(votes) == tables and all(type(v) is bool for v in votes), "Invalid votes")
    president = order[index - (5 - tables)] if index >= 5 - tables else -1
    passed = sum(votes) * 2 > tables or (
        sum(votes) * 2 == tables and president >= 0 and votes[president]
    )
    return passed, decision["proposal" if passed else "fallback"]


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
        n in (4, 5) and sorted(order) == list(range(n)) and len(history) <= 5,
        "Invalid session",
    )
    agenda_order = data.get("agendaOrder", order)
    check(sorted(agenda_order) == list(range(n)), "Invalid agenda order")
    actions = []
    enacted = []
    for index, d in enumerate(history):
        for key in ("proposal", "fallback", "keep"):
            ids = d[key]
            check(
                isinstance(ids, list)
                and len(ids) <= 8
                and len(set(ids)) == len(ids)
                and all(type(i) is int and i in CARDS for i in ids),
                "Invalid cards",
            )
        passed, selected = resolve(n, order, index, d)
        actions.append((passed, selected))
        enacted.extend((2027 + 5 * index, i) for i in sorted(selected))
    rows = model(tuple(enacted))[: len(history) + 1]
    reserve = spent = 0
    retained = []
    funded = []
    for index, row in enumerate(rows):
        year = row["year"]
        active = [i for y, i in funded if y + CARDS[i]["delay"] <= year]
        pending = [i for y, i in funded if y + CARDS[i]["delay"] > year]
        deck = available(index + 1, active, retained, row)
        budget = allocation(row["mood"]) + reserve
        if index == len(history):
            break
        d = history[index]
        passed, selected = actions[index]
        check(set(d["proposal"] + selected) <= set(deck), "Unavailable project")
        check(price(d["proposal"]) <= budget, "Proposal exceeds budget")
        cap = budget if passed else budget * 3 // (4 * n * 5) * n * 5
        spent = price(selected)
        check(spent <= cap, f"Budget exceeded ({cap} PC)")
        reserve = min(20, (budget if passed else budget * 3 // 4) - spent)
        keep = d["keep"]
        check(
            len(keep) <= (2 if index < 4 else 0)
            and set(keep) <= set(keepable(deck, retained, year)) - set(selected),
            "Invalid retention",
        )
        retained = keep
        funded.extend((year, i) for i in selected)
    return dict(
        keepable=keepable(deck, retained, year),
        online=[i for y, i in funded if y + CARDS[i]["delay"] == year],
        decisions=[dict(passed=p, funded=ids) for p, ids in actions],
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
        baseline=model(())[-1],
        mandates=mandates(row, [i for _, i in funded]),
    )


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
            pdf = HERE.parent / path[1:]
            if pdf.exists():
                return self.send(pdf.read_bytes(), "application/pdf")
            # A source checkout has no PDFs until package.sh runs.
            kit = render(match[1], match[2] == "-press", match[2] == "-bw")
            return self.send(kit.encode(), "text/html")
        types = {
            "/": "text/html",
            "/app.js": "text/javascript",
            "/style.css": "text/css",
            "/intro.js": "text/javascript",
            "/intro.css": "text/css",
            "/cards.json": "application/json",
            "/mandates.json": "application/json",
            "/config.json": "application/json",
        }
        types["/poster.css"]="text/css"
        types.update({f"/photos/{i}.jpg":"image/jpeg" for i in CARDS})
        types["/photos/credits.html"]="text/html"
        if path not in types:
            return self.send_error(404)
        self.send((HERE / (path[1:] or "index.html")).read_bytes(), types[path])

    def do_POST(self):
        if self.path != "/state":
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            check(0 < length < 20000, "Invalid request size")
            result = session(json.loads(self.rfile.read(length)))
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
