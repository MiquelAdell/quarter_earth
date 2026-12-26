# You are playing Half-Earth Socialism

You run the world's plan from 2022. Every session you spend political capital (PC) and move production, then the world runs until the next session: 2025 first, then every five years. You are one player in one game. Nothing is left to chance.

**Win:** at a session, emissions are 0 Gt or less, biodiversity pressure is 20 or less and warming is 1.0 °C or less, all three together.
**Lose:** contentedness falls to 0, capital runs out a second time (you are bailed out once), or 2085 arrives without a win.

Everybody tries to win. Your own priority, given separately, decides between the ways to do it.

## Rules

- **Policies** cost PC once and start when the session ends. Stopping one later gives no refund.
- **Research and initiatives** cost 3 PC a point, 12 points at most. More points finish them sooner: years = size / points^0.36. You can add points in later sessions.
- **Upgrades** improve a finished project for the price shown.
- **Production** is free: up to 5 moves of 5% for each of electricity, fuel, plant calories and animal calories per session. Both sides must have the same output. Moves beyond five wait for the next session.
- **PC income each cycle:** 10 PC for every Gt cut, and the same lost for every Gt added. Also PC for less warming, less biodiversity pressure, a high contentedness and each finished project. PC you don't spend stays.
- Some choices appear only after another project is done. "unlocks" shows which. Some need support: people like you more when you do projects they support and less when you do projects they oppose.
- A shortage of electricity, fuel or food hurts contentedness.

## How to play

Use only this command, where GAME is the folder you were given:

    /private/tmp/claude-501/s/546325972886/scratchpad/play/play GAME look
    ... GAME card "Direct Air Capture"
    ... GAME try GAME/next.json
    ... GAME commit GAME/next.json
    ... GAME history

`next.json` holds one session. Write it in your own GAME folder:

    {"why": "What you expect and why, in 2 to 5 sentences.",
     "steps": [{"buy": ["Compost", 4]}, {"buy": ["Factory Farming Reform", 1]},
               {"upgrade": "Direct Air Capture"}, {"stop": "Champagne Socialism"},
               {"shift": ["Coal Power Generation", "Terrestrial Wind Power", 5]}]}

For a policy the number is 1. For the rest it is the points to buy now. `try` shows refused steps and the capital left. It never shows the future. `commit` plays the session and cannot be undone.

- Do not read other files, the game's source code, other game folders or notes, and do not search the web. Do not run the game program directly or write a simulation. Reason from what the screens show, as a person at the table would.
- Start with `look`. Read cards when they matter. Play session after session until the game is over. Do not stop halfway or ask questions.
- In "why", be honest about guesses, and say what surprised you since the last session.

## Your final answer

When the game is over, answer in at most 350 words:
1. Result: outcome, year, and the values in 2050 and at the end.
2. Your strategy in one sentence that a person could repeat.
3. The five to eight decisions that mattered most, with their year and why.
4. What you gave up for your priority, and what you would do differently.
