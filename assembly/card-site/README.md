# Website

The introduction to the game is at the root (`home.html`, `home.css`, `home.js`). The cards are in `cards/`, where players look up the assembly cards on their phones, by number or by word, in English, Catalan or Spanish. It shows what the projected card shows, with an explanation, arguments on both sides, the gaps between the game and real life, and links to sources.

The form for comments is in `feedback/` (`feedback.html`, `feedback.css`, `feedback.js`). The QR code of a finished game opens it. See `../feedback/README.md`.

## Build

```bash
python3 build.py OUTPUT_DIR
```

The output folder is the whole site. Try it with `python3 ../web/serve.py OUTPUT_DIR`, and open the address without `play/`. All its links are relative, so it can be hosted under any address. Build again after any change to `../cards.json`: names, texts, costs, delays and rounds come from there. `--cards FILE` reads another copy.

`cards/?lang=ca#14` opens card 14 in Catalan. Use such an address for a QR code. The cards used to be at the root, so `home.js` sends addresses like `/?lang=ca#14` to the card. QR codes printed before the move open the introduction, which has a button to the cards at the top.

## Publish

Every push to `main` that can change the site publishes it. The workflow is `.github/workflows/publish-site.yml`, and it runs `publish.sh`, which starts with the tests. If one fails, the site stays as it was. The workflow can also be started by hand on GitHub, under Actions.

To publish from this computer instead, for example when GitHub Actions is down:

```bash
./publish.sh
```

This publishes the files in this folder, including changes that are not committed. It builds the site and the browser version of the game, and pushes both to the `gh-pages` branch. GitHub Pages serves them at https://almosthalf.earth, with https://almosthalf.earth/cards/ and https://almosthalf.earth/play/. That branch holds only the built files, so publishing does not push any other branch. The game links to its source on GitHub, so push `main` as well when publishing from this computer. The introduction links to the game and to the facilitator guide, which is published in `play/`. The cards do not, because players use them during a game. See "Browser version" in `../README.md` for what the build needs. The domain is registered at OVH, where its DNS records point to GitHub. `CNAME` holds the address.

## Text

The introduction is written in `home.html`, once per language. Change the three together. `half-earth.html` compares the game with the original in the same way, at `/half-earth/`. It repeats the figures of `../epilogue.js`, the last slide of a game, and results that depend on the cards. Update both after changing effects or costs. `test_site.py` checks that they agree and that the number of cards is right.

`info.json` holds the additional information for each card, always in the order English, Catalan, Spanish:

- `what`, `for`, `against`: what the project is and one case for each side. They describe the real world, not the model.
- `game` (optional): what the model leaves out, assumes or exaggerates. Check these after changing effects.
- `wikipedia`, `sources`, `daybreak`: links. `daybreak` is a card number on daybreakgame.org. Its texts are © CMYK, so link to them and do not copy them.

The card text says what a project does in the game. The site does not show the raw effects in `cards.json`, because the model can turn them into something else.

## Check

```bash
python3 test_site.py
node smoke.cjs OUTPUT_DIR
```

The second needs Playwright and Chrome. It checks the introduction and opens every card in every language at three screen sizes.
