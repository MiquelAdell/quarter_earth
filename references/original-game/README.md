# What the original game allows

Measured on 2026-12-26 to set a fair target for the assembly. Nothing here is part of the published game.

## Rules

- **Win:** at a planning session, emissions are 0 Gt or less, biodiversity pressure is 20 or less and warming is 1.0 °C or less (`State::won`).
- **Lose:** contentedness reaches 0, political capital runs out a second time after one bailout, or 60 years pass.
- **Capital:** 10 PC for each Gt cut since the last session, plus PC for less warming, less biodiversity pressure, contentedness and each finished project. A rise in emissions or warming costs PC.
- **Production:** up to 5 of 20 shares per cycle in each of the four outputs. It costs no capital.

## Tools

- `cargo run --release -p hes-game --example original_game` plays plans from stdin, one JSON object per line. The files in `plans/` work as they are.
- `cargo run --release -p hes-game --example original_search` looks for good plans. See the top of the file.
- `fit.py` fits the quick temperature estimate used in the search. Always replay a result in `original_game`, which uses the climate model.

`game/src/views/headless.rs` calls the same functions as the screens for purchases, production, events, reports and winning. It repeats only the order of the screens. It has not been compared with a game played by hand on screen.

Without a seed, events decided by chance never happen and each project has its likely outcome. Events that are certain stay, including the ones that end the game.

## Results

All plans meet at least 95% of demand at every session, except the earliest win, whose lowest is 94%. No intervention loses in 2040, with emissions at 76 Gt.

| Plan | Result with the climate model |
|---|---|
| Coolest in 2050 without geoengineering | 1.32 °C, −11 Gt, biodiversity 23, contentedness 27. Below zero from 2040 |
| Lowest emissions in 2050 | −33 Gt, 1.44 °C. Relies on bioenergy with carbon capture |
| Earliest win by the search | 2060 (an agent won in 2050) |
| Earliest win without geoengineering | 2080 |

These are the best plans found. The searches were short, about a minute each, and different seeds still gave different answers, so better plans probably exist.

With chance events on, six replays of the coolest plan all ended 2050 at 1.35 to 1.36 °C and −9.5 to −10.7 Gt. The earliest win lost in all six replays. The earliest win without geoengineering won in five of six. Replays repeat the plan and cannot react to events, as a player would.

## Why it works

The coolest plan moves all electricity to wind by 2040 and all fuel to green hydrogen by 2050. It also starts 54 projects in six sessions and spends about 840 PC. Both halves are needed: with only its production changes, emissions stay near 50 Gt until 2045, and with only its projects they are 42 Gt in 2050.

The first three sessions spend everything. From 2035 it has more capital than it uses.

The model has no calm days and no storage, so electricity made only from wind never fails. The assembly has the same limit.

## Agents

Twelve games by agents with four priorities, and what they mean for the assembly's cards: [agents/results.md](agents/results.md).
