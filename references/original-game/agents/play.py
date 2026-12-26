#!/usr/bin/env python3
"""Lets an agent play the original game one planning session at a time.

play.py GAME look             the state of the world and the choices
play.py GAME card NAME        what one project or process does
play.py GAME try FILE         check a session: refusals and capital left
play.py GAME commit FILE      play the session. It cannot be undone
play.py GAME history          all sessions so far

GAME is a folder. FILE holds JSON: {"why": "...", "steps": [...]}.
ORIGINAL_GAME is the path of the original_game program.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
WORLD = json.loads(Path(os.environ.get('WORLD_FILE', ROOT / 'engine/assets/DEFAULT.world')).read_text())
PROJECTS = {p['name']: p for p in WORLD['projects']}
PROCESSES = {p['name']: p for p in WORLD['processes']}
NAMES = {x['id']: x['name'] for k in ('projects', 'processes', 'industries') for x in WORLD[k]}
HIDDEN = {'AddEvent', 'TriggerEvent', 'NPCRelationship', 'AddRegionFlag', 'ModifyEventProbability'}
FLAGS = {'Electrified': '80% of fuel demand becomes electricity demand',
         'Vegan': '90% of demand for animal calories moves to plant calories',
         'Vegetarian': '75% of demand for animal calories moves to plant calories',
         'Degrowth': 'incomes and consumption fall in wealthy regions',
         'StopDevelopment': 'stops regional development',
         'FastDevelopment': 'poorer regions develop faster',
         'EcosystemModeling': 'restoration projects finish sooner',
         'MoreLabor': 'projects finish sooner', 'MoreAutomation': 'projects finish sooner',
         'MoreLeisure': 'projects take longer', 'LaborResistance': 'projects take longer',
         'HyperResearch': 'research is cheaper', 'ClosedBorders': 'limits migration'}
OUTPUTS = ['Electricity', 'Fuel', 'PlantCalories', 'AnimalCalories']


def run(plan, draft=()):
    request = json.dumps({'plan': plan, 'draft': list(draft), 'menu': True})
    out = subprocess.run([os.environ['ORIGINAL_GAME']], input=request + '\n', capture_output=True, text=True)
    if out.returncode:
        sys.exit(out.stderr[-800:])
    return json.loads(out.stdout)


def effect(e):
    if isinstance(e, str):
        return e
    (kind, v), = e.items()
    pct = lambda x: f'{x * 100:+.3g}%'
    if kind == 'AddFlag':
        return FLAGS.get(v, v)
    if not isinstance(v, list):
        if isinstance(v, float):
            return f'{kind} {v:+g}'
        return {'UnlocksProject': 'unlocks ', 'UnlocksProcess': 'unlocks process ',
                'LocksProject': 'rules out '}.get(kind, kind + ' ') + NAMES.get(v, str(v))
    words = [NAMES.get(x, x) if isinstance(x, str) else x for x in v]
    if kind == 'WorldVariable':
        label = {'Outlook': 'contentedness', 'ExtinctionRate': 'biodiversity pressure', 'Temperature': 'temperature °C',
                 'Emissions': 'emissions'}.get(words[0], words[0])
        return f'{label} {words[1]:+g}'
    if kind in ('DemandAmount', 'Resource', 'Feedstock', 'ProcessLimit', 'ModifyIndustryResourcesAmount', 'PlayerVariable', 'RegionHabitability', 'DemandOutlookChange'):
        return f'{kind} {" ".join(f"{w:+g}" if isinstance(w, (int, float)) else w for w in words)}'
    return f'{kind} {" ".join(pct(w) if isinstance(w, float) else str(w) for w in words)}'


def effects(name):
    p = PROJECTS[name]
    # The likely result is the one that happens in this game.
    text = '; '.join(effect(e) for e in p['effects'] if isinstance(e, str) or next(iter(e)) not in HIDDEN)
    return text or 'result unknown until it is finished'


def price(p):
    return f"{p['cost']} PC once" if p['kind'] == 'Policy' else f"3 PC a point, size {p['cost']}"


def process_line(p):
    x = PROCESSES[p['name']]
    b, r = x['byproducts'], x['resources']
    unit = 'kWh' if p['output'] in OUTPUTS[:2] else 'kcal'
    extra = ''.join(f", needs {r[k]:.3g} kWh {k}" for k in ('electricity', 'fuel') if r[k] >= .01)
    return (f"  {p['name']:24s} {p['shares']:2d} shares (max {p['limit']}) | per {unit}: {b['co2']:.3g} g CO2, {b['ch4']:.3g} g CH4, "
            f"{b['n2o']:.2g} g N2O, biodiversity {b['biodiversity']:+g}, land {r['land']:.2g} m2{extra}")


def row(x):
    return (f"{x['year']} {x['outcome']}: warming {x['temp']:.2f} °C, emissions {x['emissions']:.1f} Gt, biodiversity pressure {x['bio']:.0f}, "
            f"contentedness {x['mood']:.0f}, capital {x['capital']} PC (last cycle {x['earned']:+d}), demand met: electricity {x['power']:.0f}%, "
            f"fuel {x['fuel']:.0f}%, plants {x['plants']:.0f}%, animals {x['animals']:.0f}%")


def card(name, people):
    PEOPLE = {n['id']: n['name'] for n in people}
    if name in PROJECTS:
        p = PROJECTS[name]
        ups = ''.join(f"\n  upgrade {i + 1} ({u['cost']} PC): {'; '.join(map(effect, u['effects']))}" for i, u in enumerate(p['upgrades']))
        sides = '; '.join(f"{k}: {', '.join(PEOPLE.get(i, i) for i in p[k])}" for k in ('supporters', 'opposers') if p[k])
        return f"{name} [{p['kind']}] {sides}\n  {p['flavor']['description']}\n  {effects(name)}{ups}"
    if name in PROCESSES:
        p = PROCESSES[name]
        return f"{name} [{p['output']}]\n  {p['flavor']['description']}\n{process_line({'name': name, 'output': p['output'], 'shares': 0, 'limit': 20})}"
    return f'No card is called "{name}"'


def look(r, seen):
    now, menu = r['rows'][-1], r['menu']
    lines = [row(now)]
    if len(r['rows']) > 1:
        past = r['rows'][-2]['year']
        lines.append('Events since the last session: ' + (', '.join(f'{n} ({y})' for y, n in r['events'] if y >= past) or 'none'))
    if now['outcome'] != 'playing':
        return '\n'.join(lines + ['THE GAME IS OVER.'])
    lines.append('Support from others (5 or more is an ally): ' + ', '.join(f"{n['name']} {n['relationship']:.0f}" for n in menu['people']))
    lines.append('\nPRODUCTION, in shares of 5% (up to 5 moves per output and session, free):')
    for o in OUTPUTS:
        lines.append(f' {o}')
        lines += [process_line(p) for p in menu['processes'] if p['output'] == o]
    groups = {'DONE': [], 'UNDER WAY': [], 'NEW CHOICES': [], 'OTHER CHOICES (use "card NAME" for details)': [], 'NOT ENOUGH SUPPORT': []}
    done, going, new, other, blocked = groups.values()
    for p in menu['projects']:
        n = p['name']
        if p['status'] in ('Active', 'Finished'):
            done.append(n + (f" (upgrade {p['upgrade']} PC)" if p['upgrade'] is not None else ''))
        elif p['status'] == 'Building':
            going.append(f"{n} ({p['points']} points, {p['progress'] * 100:.0f}%)")
        elif not p['allowed']:
            blocked.append(n)
        elif n in seen:
            other.append(f'{n} ({price(p)})')
        else:
            new.append(f"  {n} [{p['kind']}, {price(p)}]: {effects(n)}")
    for title, items in groups.items():
        if items:
            lines.append(f'\n{title}:' + ('\n' + '\n'.join(items) if title == 'NEW CHOICES' else ' ' + ', '.join(items)))
    return '\n'.join(lines)


def main():
    folder, command = Path(sys.argv[1]), sys.argv[2]
    folder.mkdir(parents=True, exist_ok=True)
    log_file = folder / 'log.json'
    log = json.loads(log_file.read_text()) if log_file.exists() else []
    plan = [s['steps'] for s in log]
    if command == 'card':
        print(card(' '.join(sys.argv[3:]), run(plan)['menu']['people']))
    elif command == 'look':
        r = run(plan)
        print(look(r, set(log[-1]['seen']) if log else set()))
    elif command == 'history':
        for x in run(plan)['rows']:
            print(row(x))
    elif command in ('try', 'commit'):
        session = json.loads(Path(sys.argv[3]).read_text())
        steps, before = session['steps'], run(plan)
        if before['rows'][-1]['outcome'] != 'playing':
            sys.exit('The game is over.')
        r = run(plan, steps)
        for _, step, reason in r['refused']:
            print('REFUSED', json.dumps(step, ensure_ascii=False), '-', reason)
        left = r['menu']['capital']
        print(f'Capital left after these steps: {left} PC')
        if command == 'try':
            return
        if len(session.get('why', '')) < 80:
            sys.exit('Not played: "why" must explain the session in a few sentences.')
        if r['refused']:
            sys.exit('Not played: remove the refused steps first.')
        seen = [p['name'] for p in before['menu']['projects']]
        log.append({'year': before['rows'][-1]['year'], 'why': session['why'], 'steps': steps, 'left': left, 'seen': seen})
        after = run([*plan, steps])
        log[-1]['result'] = after['rows'][-1]
        log_file.write_text(json.dumps(log, ensure_ascii=False, indent=1))
        print('\n' + look(after, set(seen)))
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
