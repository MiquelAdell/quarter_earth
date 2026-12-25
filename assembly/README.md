# Quarter Earth · 2027 assembly

This edition replaces the earlier workshop rules. It uses the fork’s native simulation and five political decisions. The rules, scripts and player text live in print.py and cards.json. Start with pages 1–2 of the kit. The moderator controls one browser and projector. Participants need only paper.

## Run on this Mac

Open Quarter Earth.command in the packaged folder. Keep its Terminal window open. The browser uses http://127.0.0.1:8727 and stores confirmed rounds in this browser profile. If the tab closes, reopen the same address. Closing Terminal stops the local server. A new session replaces the previous save. Unconfirmed choices and the timer reset on reload.

Use a 1366 × 768 or larger display. Choose the language and number of regions, then start. The All option rotates English, Catalan and Spanish every 20 seconds, and waits while the mouse or keyboard is in use. CYCLE_MS in app.js sets the interval. Practice a copy before the first vote. Restore the original to begin. The two randomly ordered rotations cover the presidency and the right to retain projects independently. Keep the two agenda markers at the named tables. Use paper tokens to track who contributes after a rejection. The software checks the pooled total only. Each region votes once. Ticked boxes mean yes, unchecked means no.

The cost line turns amber for an invalid combination. Keys 1–8 follow screen positions. Match printed cards using # numbers. Green cards form the global proposal. If it fails, choose the actual purchases separately in Contingency. Select reserves after deciding which projects are funded. Ineligible projects include previous reserves and projects that would finish after 2052. The timer is manual. Reset it each round. Replay saves the original and attempts to reuse later decisions until one needs revision.

## Print

Choose one language. Use the plain A4 file for home printing at actual size, or the press variant with 3 mm background extension and dotted trim lines. Check the 50 mm square. Allow time to sort cards by number. Do not mix the five regional identities with geographic model outputs.

| Pages | Materials | Copies |
|---|---|---|
| 1–2 | Moderator guide | One |
| 3–8 | 50 project cards | One set per table plus the central set |
| 9 | Regions | One sheet |
| 10 | Ministries | One sheet per table |
| 11 | Table reference | One per table |
| 12 | Secret objectives | One per table |
| 13 | Markers and ballots | One sheet |
| 14 | Political capital | One shared bank, extra per table if desired |

## Regional mandates

Each region has public 2052 conditions and one or two projects it does not want funded. mandates.json holds the values for the kit, app and tests. Conditions use world indicators. They make no claim about conditions inside a region, and votes, budgets and projects are the same for everyone. A red line records a political cost. It does not block a project. At four tables everyone shares the Emerging Republics’ mandate.

No intervention fulfils none of the mandates. In 24,000 random legal games, run with a fitted temperature emulator, none fulfilled all five. A directed search found games that do. Ten of these were replayed on the native climate model and held, including one at four tables. Another 15 replayed solutions each targeted a single region.

The Coastal Alliance’s warming limit is 2.0 °C so that all five mandates can be met without geoengineering. With both geoengineering projects removed, four of 13 searches succeeded, and the three replayed natively held. At 1.8 °C and 1.9 °C the same searches found none, and every all-five game found at 1.8 °C funds Cloud Brightening. A failed search does not prove that a game is impossible. The higher limit makes this the easiest mandate. Random play meets it in 29% of games, against 3% to 6% for the others. The temp value in mandates.json sets the limit.

Regions disagree most in rounds two and three. This shows that the mandates compete and can be reconciled. It does not show how people will negotiate. The choice of red lines is a political judgement and needs review. The app withholds verdicts until 2052 because early values can look safe and still fail later.

## What the numbers mean

The opening world is a scenario. The native driver advances the 2022 workshop world through 2027 without player intervention and carries the emissions history forward. This preserves the fork’s climate and resource relationships. No independent 2027 observations were inserted. The no-intervention column extends the same scenario to 2052. None of these trajectories is a forecast.

Opening checks used published context from different years. The model gives 1.48 °C warming and 57.02 Gt CO₂e per year. [WMO](https://wmo.int/media/press-release/wmo-confirms-2025-was-one-of-warmest-years-record) reports 1.44 ± 0.13 °C for 2025 and [UNEP](https://wedocs.unep.org/server/api/core/bitstreams/4830e1a8-14c0-44a5-a066-cdd2ba5b3e10/content#page=27) reports roughly 57.7 Gt in 2024. The model has 8.45 billion people and 28,889 TWh electricity demand. Compare [UN population estimates](https://www.un.org/sustainabledevelopment/blog/2024/07/press-release-wpp2024/) of 8.2 billion in 2024 and [IEA demand](https://www.iea.org/files/435d1d9e-2814-44a2-b059-e080987e3c79/Electrification.pdf#page=27) above 28,500 TWh in 2025. Different accounting boundaries limit these comparisons. [FAO agricultural area](https://www.fao.org/statistics/highlights-archive/highlights-detail/land-statistics-2001-2023.-global--regional-and-country-trends/en/) cannot directly calibrate a gauge combining production requirements and protected land. Food production and land use retain the original assumptions.

Wellbeing and biodiversity pressure are model indices. Regional outlook is identical across regions throughout the reference run, so the shared display makes no claims about regional inequality. Food compares total calories supplied with demand. Land and water show requirements relative to available resources. Pressure above 90% raises a warning. A falling emissions line can reflect shortages. Look at supply before drawing conclusions.

The project source field names the original Half-Earth project. The deck retains selected direct effects, replaces the original political costs and gates, and excludes stochastic outcomes, NPC logic and automatic events. Effects begin before the final production step of the stated period. Climate feedback may follow later. Two workshop-specific adjustments keep effects measurable. Energy demand percentages apply to production orders because regional energy demand is ignored. Biodiversity modifiers are reapplied after the annual recalculation. Solar and nuclear together transfer exactly seven available coal shares. Road electrification excludes overlapping transport fuel cuts. Earlier game modes are untouched.

## Verification and limits

From the repository root, run assembly/run.command for a source build with Cargo and Homebrew Boost. From assembly/ run the following checks.

- python3 -m unittest -v test_game checks reference values, voting, budgets, prerequisites, retention and three complete native sessions.
- python3 verify_native.py records isolated effects in commissioning.csv. It bypasses offering and prerequisite rules to measure each card against no intervention. Online is the commissioning year. First observed is the first report with a detectable difference. Columns are changes at that report. Isolated effects do not add linearly.
- python3 audit.py screens 2,000 seeded legal trajectories with the reference climate held fixed. This tests selection and numerical edge cases cheaply. The live game always recalculates climate.
- With Node, Playwright and Chrome installed, node smoke.cjs checks the running server. After a release build, ./package.sh /absolute/output/folder copies the Mac executable and runtime and exports the six PDFs.

Three scripted strategies informed by simulated players reached 2052. One strategy was adjusted when the changed biodiversity index changed its menu. Results below use the final model. They illustrate tradeoffs and cannot establish balance.

| Programme | Warming °C | Gt CO₂e/year | Biodiversity pressure | Wellbeing | Electricity met |
|---|---:|---:|---:|---:|---:|
| Technology and infrastructure | 1.92 | 34.87 | 129.53 | 26.57 | 100% |
| Sufficiency and conservation | 2.05 | 42.04 | 62.62 | 27.75 | 100% |
| Two failed votes and solar intervention | 1.16 | 25.39 | 87.08 | 23.93 | 71.98% |

For the first human rehearsal, time each phase including card distribution. Check that the people remaining at each table have real choices, all representatives rotate, and the summit fits. Ask participants to explain one unexpected consequence before revealing their objectives. Record unreadable cards, recurring choices and missed warnings. Review translations, numerical assumptions and physical prints before a public session.
