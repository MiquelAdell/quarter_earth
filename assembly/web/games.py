"""Play random games on the native model and print each request with its answer.

games.py [GAMES] [SEED]. Used by compare.cjs.
"""
import json
import random
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server  # noqa: E402
from fixtures import decide  # noqa: E402


def play(seed):
    rng = random.Random(seed)
    n = 4 + seed % 2
    data = dict(tables=n, order=rng.sample(range(n), n), agendaOrder=rng.sample(range(n), n), history=[])
    for turn in range(5):
        state = dict(server.session(data), data=data)
        data = decide(rng, state, n, turn, server.simulate)
    # The last state holds every earlier row and decision.
    requests = [("state", data), ("effects", dict(data, round=seed % 5))]
    actions = dict(state=server.session, effects=server.effects)
    return [dict(action=a, body=d, answer=actions[a](d)) for a, d in requests]


if __name__ == "__main__":
    games = int(sys.argv[1]) if len(sys.argv) > 1 else 10
    seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    with ThreadPoolExecutor(4) as pool:
        for answers in pool.map(play, range(seed, seed + games)):
            for answer in answers:
                print(json.dumps(answer), flush=True)
