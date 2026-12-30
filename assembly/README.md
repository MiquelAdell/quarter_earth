# AlmostHalfEarth · 2027 assembly

This edition replaces the earlier workshop rules. It uses the fork’s native simulation and five political decisions. The rules and facilitator guide live in guide.py, the player text in print.py and cards.json. Start with the facilitator guide (guide-en, guide-ca or guide-es). The facilitator controls one browser and projector. Participants need only paper.

## Run the game

Open https://almosthalf.earth/play/. To use it without a connection, prepare the laptop as described under Browser version. The browser stores confirmed rounds in its profile. If the tab closes, reopen the same address. A new session replaces the previous save. Unconfirmed choices and the timer reset on reload.

Use a 1366 × 768 or larger display. Choose the language and number of regions, then start. The All option rotates English, Catalan and Spanish every 20 seconds, and waits while the mouse or keyboard is in use. CYCLE_MS in app.js sets the interval. The decision history at the bottom of the page is closed until someone opens it. It holds past results, replay and practice, and it opens by itself during a replay or practice. Practice a copy before the first vote. Restore the original to begin. The two randomly ordered rotations cover the presidency and the right to retain projects independently. The app names the presidency and the two agenda regions. When a table votes, it writes yes or no and its top three projects on paper, in order. Each region votes once. Ticked boxes mean yes, unchecked means no.

The cost line turns amber for an invalid combination. Choose cards with the mouse. Match printed cards using # numbers. Green cards form the global proposal. If it fails, enter each region’s top three in order. The app shows what is funded and who pays. Select reserves after that. The list leaves out projects that this round funds. After an approved plan, enter the top three of the two agenda regions only. The app then selects the first choice of each that is still free, and so it does after a rejected plan. A click changes the selection, which from then on stays manual for that round. Ineligible projects include previous reserves and projects that would finish after 2052. The timer is manual. Reset it each round. Confirming a round, replaying and starting a new session ask first. Esc cancels. Replay saves the original and attempts to reuse later decisions until one needs revision.

## Introduction

Eight slides open before the start screen. They present the story, the game, the regions, ministries and roles, a round and the indicators. A ninth covers the regional mandates when they are switched on. Move with the arrow keys, Space, a presenter remote or the buttons. Esc or Skip introduction closes them. They do not open when a session is saved. The Introduction button in the footer reopens them at any time and leaves the current round untouched.

The slides follow the language menu. Three languages do not fit legibly on one slide, so All rotates them on the same timer and each new slide gets a full interval. The slides never advance by themselves. The text lives in intro.js. The mandates come from mandates.json and cards.json. Tests check that the region and ministry texts match the printed cards.

## Card lookup

The Cards button in the header shows a QR code for https://almosthalf.earth/cards/, on every screen. The website picks the phone’s language, so one code serves all three. The table reference in the printed kit carries the same code. Both read qr.svg. The app itself still works offline.

## After a rejected plan

75% of the budget remains, in equal shares that are not rounded. allocate in server.py spends it. First choices count first, then second and third choices join them, and earlier choices stay active. A project is funded once the regions backing it can pay for it together. They split the cost equally, and the others cover a region that runs short. If several projects qualify, the order is most backers, then highest ranked, then cheapest, then lowest card number. Up to 20 PC carries over.

Regions pool across ranks because a share is only 19 to 34 PC and many projects cost more, up to 50. Requiring the same rank left most of the money unspent in simulated votes. RANKED sets the number of choices in server.py and app.js. Rounds saved before this rule list their funded projects under fallback and still load.

## Opening each year

Starting a session and closing the results of a new round open the year screen. The year and its numbers animate for about five seconds. From 2032 each indicator also has a graph of its path since 2027, where the dashed line marks the 2027 value. The dotted line shows the same years without any project, up to the current year. The four main graphs keep the same scale in every round, so a small change looks small. A value beyond the scale extends it. The five supply graphs are all percentages and share one scale.

The first press of the right arrow, Space or a presenter remote shows the final numbers. The next one starts the round. Esc or the button starts it at once. The left arrow returns to the results. The animation plays once per year, and never when the system asks for reduced motion. The 2052 screen shows the complete graphs and leads to the recap below.

The screen does not open on reload, from the Results buttons in the history, when a practice or replay starts, or when a replay reapplies later rounds. The text and scales live in year.js.

## Results after each vote

After the facilitator confirms a round, the result of the vote covers the screen until the facilitator moves on. It shows each region’s vote, whether the plan passed and how many projects are funded, also from regional priorities after a rejected plan. A tie names the presidency’s vote. A click, Esc, Enter, Space or a presenter remote closes it. It appears once per confirmed round and stays still when the system asks for reduced motion.

The results screen follows, also after a rejected plan. It shows the funded projects and every world indicator before and after the five years. Next round or Esc closes it and opens the new year. A presenter remote scrolls to the end first when a long list does not fit. The Results buttons in the decision history reopen any round.

Each project’s effect is the difference between the world and the same world without that one project. The native model reruns once per project, which takes a few seconds. Projects interact, so the effects do not add up to the total. Changes below the thresholds in VISIBLE in server.py are left out.

Still to come names up to three indicators that a project has not visibly changed yet, or whose change will reverse by 2052 if nothing else is decided. It gives the direction of the next such change, compared with the same world without the project, but no size, so the groups can discuss it. Shortages come first. Solar Push cuts emissions at once and temperature later. Expand Nature Preserves first takes land, and food, electricity and fuel run short in the next period.

## The world we leave behind

After the 2052 screen, six steps show what the game changed. Each of the four main indicators has a step with its graph and up to eight projects: the five that improved it most and the three that worsened it most. The strongest one starts selected. The graph then shows our world, the world without any project and our world without the selected project. A click or the up and down arrows select another. The fifth step covers food, electricity, fuel, land and water. The last one names the strongest project each way for every indicator and asks the final question.

The right arrow, Space or a presenter remote moves on and the left arrow goes back. Esc returns to the game page, where a button reopens the recap. After a reload or a replay that runs to 2052, start it from there.

The size is the difference in 2052 between our world and the same world without that one project, as in the results. A project whose effect had faded by 2052 is not listed. Projects interact, so the sizes do not add up, and two projects that do the same job can both look small. recap in server.py runs the model once per funded project. That takes 10 to 20 seconds for about 20 projects, so it starts while the results of the last round are open. The text lives in recap.js.

## Comparison at the end

After the last step of the recap, or from a button below the final table, a slide puts our 2052 beside a winning run of the original game. `epilogue.js` holds the figures of that run, one of 12 games played by agents. The website tells the same story at `/half-earth/`, and `card-site/test_site.py` checks that both agree. The slide marks conditions that the group met and never the ones it missed, because hardly any game meets one.

## Colours

Green and red mean better and worse, or yes and no. Categories and indicators use other colours. The category colours live in poster.css, which the printed kit and the card website share. The indicator colours are variables in style.css.

## Print

The printing guide in the print folder covers file choice, scale and copies. It sits beside the kits and is linked from the facilitator guide. Its text lives in guide.py. If the page order in print.py changes, update the page numbers there. Do not mix the five regional identities with geographic model outputs.

## Regional mandates

The mandates are switched off. To show them, set regionalMandates to true in config.json. Publishing then rebuilds the game, guides and kits with them. A local server needs a restart. The setting controls the app section, the introduction slide, the facilitator guide and the printed region cards. The rest of this section describes the game with mandates on.

Each region has public 2052 conditions and one or two projects it does not want funded. mandates.json holds the values for the kit, app and tests. Conditions use world indicators. They make no claim about conditions inside a region, and votes, budgets and projects are the same for everyone. A red line records a political cost. It does not block a project. At four tables everyone shares the Emerging Republics’ mandate.

No intervention fulfils none of the mandates. In 24,000 random legal games, run with a fitted temperature emulator, none fulfilled all five. A directed search found games that do. Ten of these were replayed on the native climate model and held, including one at four tables. Another 15 replayed solutions each targeted a single region. These searches predate the budgets of 130 to 160 PC, the production shifts, the current effects of Nuclear Expansion, Expand Nature Preserves and Meatless Mondays, and the two engine corrections described below. The two example games in test_game.py were replaced after the corrections. Both meet all five mandates on the native climate model, and one funds no geoengineering. Repeat the searches before switching the mandates on.

The Coastal Alliance’s warming limit is 2.0 °C so that all five mandates can be met without geoengineering. With both geoengineering projects removed, four of 13 searches succeeded, and the three replayed natively held. At 1.8 °C and 1.9 °C the same searches found none, and every all-five game found at 1.8 °C funds Cloud Brightening. A failed search does not prove that a game is impossible. The higher limit makes this the easiest mandate. Random play meets it in 29% of games, against 3% to 6% for the others. The temp value in mandates.json sets the limit.

Regions disagree most in rounds two and three. This shows that the mandates compete and can be reconciled. It does not show how people will negotiate. The choice of red lines is a political judgement and needs review. The app withholds verdicts until 2052 because early values can look safe and still fail later.

## What the numbers mean

The opening world is a scenario. The native driver advances the 2022 workshop world through 2027 without player intervention and carries the emissions history forward. This preserves the fork’s climate and resource relationships. One thing changes on the way: `PROGRESS` in `web/engine/src/assembly.rs` moves 5% of electricity from oil to solar and 5% from gas to wind. The shares of 2022 (solar 5%, wind 5%, gas 25%) then become close to [Ember’s figures for 2025](https://ember-energy.org/countries-and-regions/world/) (8.7%, 8.5% and 21.8%). No other observations were inserted. The no-intervention column extends the same scenario to 2052. None of these trajectories is a forecast.

Opening checks used published context from different years. The model gives 1.48 °C warming and 58.03 Gt CO₂e per year. [WMO](https://wmo.int/media/press-release/wmo-confirms-2025-was-one-of-warmest-years-record) reports 1.44 ± 0.13 °C for 2025 and [UNEP](https://wedocs.unep.org/server/api/core/bitstreams/4830e1a8-14c0-44a5-a066-cdd2ba5b3e10/content#page=27) reports roughly 57.7 Gt in 2024. The model has 8.45 billion people and 28,889 TWh electricity demand. Compare [UN population estimates](https://www.un.org/sustainabledevelopment/blog/2024/07/press-release-wpp2024/) of 8.2 billion in 2024 and [IEA demand](https://www.iea.org/files/435d1d9e-2814-44a2-b059-e080987e3c79/Electrification.pdf#page=27) above 28,500 TWh in 2025. Different accounting boundaries limit these comparisons. [FAO agricultural area](https://www.fao.org/statistics/highlights-archive/highlights-detail/land-statistics-2001-2023.-global--regional-and-country-trends/en/) cannot directly calibrate a gauge combining production requirements and protected land. Food production and land use retain the original assumptions.

Contentedness and biodiversity pressure are model indices. Regional outlook is identical across regions throughout the reference run, so the shared display makes no claims about regional inequality. Food compares total calories supplied with demand. Land and water show requirements relative to available resources. Pressure above 90% raises a warning. A falling emissions line can reflect shortages. Look at supply before drawing conclusions.

The project source field names the original Half-Earth project. The deck retains selected direct effects, replaces the original political costs and gates, and excludes stochastic outcomes, NPC logic and automatic events. Effects begin before the final production step of the stated period. Climate feedback may follow later. Two workshop-specific adjustments keep effects measurable. Energy demand percentages apply to production orders because regional energy demand is ignored. Biodiversity modifiers are reapplied after the annual recalculation. A production shift only applies when its source still has enough shares, so shifts from a source that other cards also use are written as single shares, and each one applies while there is something left. Solar Push and Wind Push take ten of the eleven fossil shares. Finish the Clean Grid takes the last one. Nuclear Expansion moves three shares after Solar Push, two after Wind Push, which leaves no gas, and one after both, and the deck never offers it once the grid card is funded. These two adjustments leave earlier game modes untouched.

Some cards depart from the original projects:

- Nuclear Expansion takes ten years to come online instead of five.
- Finish the Clean Grid, Green Hydrogen and Cultivated Meat are not projects in the original, where the player shifts production directly and for free. Here each shift is a card of 40 or 50 PC. The grid card adds the 10% gain that the original gives to Battery Storage Network, and also replaces some hydropower, because the model caps it at 16,000 TWh a year and demand outgrows that. The model has no calm days and no storage.
- Green Hydrogen and Cultivated Meat convert one share a year and are complete when they come online (`gradual` in cards.json). The engine lets new plants use only last year’s electricity, so a sudden shift showed a food shortage of 42% for a single year.
- Clean Industry joins four projects of the original: Carbon-Negative Concrete, Electric-Arc Furnaces, 'Green' Container Ships and Wooden Skyscrapers. Restore Ecosystems is Remediate and Protect Ecosystems with all its upgrades. The original charges 55 and 50 PC for them, and lets a group spread the payments over several sessions. Here they cost 40 and 45 PC in one round.
- Restore Ecosystems protects 25% of land. If farming has not freed land first, requirements pass 100% and food, electricity and fuel all run short. The card only asks whether there is enough land, so the group finds out by playing. After the Vegetarian Mandate alone it fits.
- Restore Desert Habitats leaves out the 0.25 °C of warming that the original project causes. This favours the assembly.
- Three changes reflect progress since the original's world of 2022. Electrify Road Vehicles moved from round 5 to round 2 and no longer needs Mass Electrification, because a quarter of new cars sold in 2025 were electric (IEA). It costs 40 PC and not 30, because it now does much more. Solar Push starts converting in its first year (`gradual`), because solar output doubled between 2022 and 2025 (Ember). Moving 5% of electricity a year is still more than twice the growth of 2025. Solar cell research takes five years and not ten, and moved to round 4. Its effect stays small, because the model already has enough solar power and only saves land.
- 30-Hour Working Week is Rien Faire Comme une Bête, and Animal Ethics in Schools is the Animal Liberationist Curriculum. The school card also raises plant calories by 2.5%, at the same rate as Meatless Mondays.
- Expand Nature Preserves lowers biodiversity pressure by 8 points. Coastal Wetlands gives 2 points per 7% of land, and this uses the same rate for 30%.
- Meatless Mondays raises plant calories by 3.5%, about what replaces the animal calories it removes. The exact share runs from 3.1% in 2027 to 3.8% in 2052. After the Vegetarian Mandate the card adds more food than it replaces.

The deck moves remedies forward in a shortfall. Open-Ocean Fish Farms and Factory Farming Reform raise biodiversity pressure, so high pressure no longer brings them in. Fish Farms counts as a food remedy instead.

A card is not offered once a project listed under its overlaps in cards.json is active or reserved, because little would be left for it to do. Flexitarian drops out after the Vegetarian or Vegan Mandate, and Ban Cars after Electrify Road Vehicles. Each round needs eight cards of its own on offer, so a new overlap may need another card in that round. A card that is weak only because of a shortage stays on offer.

Rounds 4 and 5 offer ten projects. The two extra places go to cards of earlier rounds that the group never saw and that can still be completed by 2052, by rank. If there are none, more cards of the round fill them. A group sees about 40 of the 55 cards, up to 44, and one fewer for each card it keeps.

Two engine errors were corrected on 2026-12-25. Cards that change crop, livestock or energy yields now also change the land and water needed. Before, they changed only output. The process CO₂ of concrete and chemicals is now read in the right unit. The source world gives it in kilograms per person and the engine reads grams, so util/workshop_world.py multiplies it by 1,000. This adds about 3.2 Gt a year in 2027 and gives the concrete part of Clean Industry and Biofabrication a visible effect. The unit correction applies only to the workshop world. The yield correction is in the shared engine, so it also affects the other game modes.

A shortage of land or water is shared equally since 2026-12-30: every process that uses the scarce resource gives up the same share. The original serves whole processes in turns until the land runs out. Livestock went early and took most of it, and solar and hydropower went last, so a shortage of 4% cut electricity by half. The flag `SharedShortages` in `web/engine/src/assembly.rs` switches this on for the assembly only. Supplies start to fall slightly before land use shows 100%, because the figure leaves out the land for the energy that production itself uses.

## Sharing a finished game

After round 5, the last slide and the page offer "Share your game". The panel sends the decisions, the results and optional comments, and shows everything it sends. During a replay it still sends the original game. Its QR code opens https://almosthalf.earth/feedback/ with the code of the game, so that players can comment from their phones. If sending fails, the game can be saved as a file and sent later from that page.

GitHub Pages cannot receive anything, so both send to a Google Apps Script, which saves them in a private spreadsheet. `feedbackUrl` in config.json holds its address. **While it is empty, the game hides the panel, the guide does not mention it** and the page says that it is not open yet. `feedback/README.md` explains the installation and the tests.

`qr.js` draws the code without a connection. An address over 42 bytes does not fit. `send.js` holds the privacy note for the panel and the page. The script deletes email addresses after 360 days, because the note promises 12 months at most, so change both together.

## Browser version

The same interface also runs as static files, without Python or a server. `backend.js` chooses: the local server uses `server.py`, and the web version calculates in the browser. The packaged Mac app was retired on 2026-12-26. The Python server and the native model remain for development and for the tests that check the browser version.

- `web/rules.js` is a port of the rules in `server.py`. **Change both together.** `web/rules.test.mjs` compares them.
- `web/engine` compiles the model to WebAssembly. The native adapter uses the same `assembly.rs`.
- `web/worker.js` runs one world with a new Hector instance for every year, because a reused one continues from its previous state. `web/pool.js` runs up to four workers.
- `web/sw.js` keeps one complete version for use without a connection. A new version downloads in the background and replaces the old one when the page opens without a saved game, or after all its tabs were closed. An open game keeps its version.

Build it with `web/build.sh OUTPUT_DIR`, which writes `OUTPUT_DIR/play`. It needs Rust with the `wasm32-unknown-unknown` target, the `wasm-bindgen` command in the version of `Cargo.lock`, and esbuild (`npm install -d` in `game/assets/js`). Try it with `python3 web/serve.py OUTPUT_DIR`, which prints the address. Before an assembly, open the page with a connection, wait a minute and reload it. The laptop then has the latest version and works offline.

The kits are pages to print there, because the nine PDFs take 165 MB. Every push to `main` that changes it publishes it with the card website. See `card-site/README.md`.

The model gives the same numbers in both versions, to the last bit, in every case checked. This depends on functions that round alike on every platform. Avoid `powf` in the engine where a result decides between two outcomes. `update_pop` in `engine/src/regions.rs` shows why.

- `node --test web/rules.test.mjs` compares the rules on thousands of random sessions and invalid requests.
- `node web/compare.cjs URL GAMES SEED` plays random games in Chrome and compares every number with the native model. Six games take about 80 seconds.
- `node smoke.cjs URL` checks the interface, on either version.
- `node web/offline.cjs OUTPUT_DIR` checks the offline copy and its updates.

The last three need Playwright and Chrome. If Playwright is installed elsewhere, set `NODE_PATH` to that `node_modules` folder.

## Verification and limits

From the repository root, run assembly/run.command for a source build with Cargo and Homebrew Boost. From assembly/ run the following checks.

- python3 -m unittest -v test_game checks reference values, voting, budgets, prerequisites, retention and three complete native sessions.
- python3 verify_native.py records isolated effects in commissioning.csv. It bypasses offering and prerequisite rules to measure each card against no intervention. Online is the commissioning year. First observed is the first report with a detectable difference. Columns are changes at that report. Isolated effects do not add linearly.
- python3 audit.py screens 2,000 seeded legal trajectories with the reference climate held fixed. This tests selection and numerical edge cases cheaply. It also tries each card after each earlier one, and fails if a card keeps under 40% of its main benefits without a declared overlap. It leaves out the years in which shortages decide the result, and lists the pairs that this makes impossible to judge. The live game always recalculates climate.
- With Node, Playwright and Chrome installed, node smoke.cjs checks the running server. ./package.sh /absolute/output/folder exports the guides and the nine kit PDFs, and reports text that does not fit on a card.

Three scripted strategies informed by simulated players reached 2052. The third strategy was adjusted three times, when changes to the model or the cards changed its menu. Results below use the final model. They illustrate tradeoffs and cannot establish balance.

| Programme | Warming °C | Gt CO₂e/year | Biodiversity pressure | Contentedness | Electricity met |
|---|---:|---:|---:|---:|---:|
| Technology and infrastructure | 1.80 | 21.14 | 111.81 | 35.57 | 100% |
| Sufficiency and conservation | 2.10 | 46.56 | 50.76 | 26.06 | 100% |
| Two failed votes and solar intervention | 1.24 | 36.24 | 77.17 | 28.07 | 97.83% |

Searches of about 10,000 games each, replayed on the native model, give an idea of the limits. Without geoengineering the best two ended at 1.67 °C, −1 Gt and biodiversity pressure of 31. With it, a search for the three winning conditions of the original (1.0 °C, 0 Gt, 20) ended at 0.96 °C, 3.5 Gt and 19, so it met two of them. It leaves out Restore Desert Habitats, whose card is more generous than the original. No search met all three. Better games may exist.

For the first human rehearsal, time each phase including card distribution. Check that the people remaining at each table have real choices, all representatives rotate, and the summit fits. Ask participants to explain one unexpected consequence before revealing their objectives. Record unreadable cards, recurring choices and missed warnings. Review translations, numerical assumptions and physical prints before a public session.
