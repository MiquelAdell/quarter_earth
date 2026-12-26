# Card website

A static website where players look up the assembly cards on their phones, by number or by word, in English, Catalan or Spanish. It shows what the projected card shows, with an explanation, arguments on both sides, the gaps between the game and real life, and links to sources.

## Build

```bash
python3 build.py OUTPUT_DIR
```

The output folder is the whole site. Open its `index.html` to try it. All its links are relative, so it can be hosted under any address. Build again after any change to `../cards.json`: names, texts, costs, delays and rounds come from there. `--cards FILE` reads another copy.

`?lang=ca#14` after the address opens card 14 in Catalan. Use such an address for a QR code.

## Publish

```bash
./publish.sh
```

It builds the site and the browser version of the game, and pushes both to the `gh-pages` branch. GitHub Pages serves them at https://almosthalf.earth and https://almosthalf.earth/play/. That branch holds only the built files, so publishing does not push any other branch. The game links to its source on GitHub, so push `main` as well. The website does not link to the game, because players use the website during one. See "Browser version" in `../README.md` for what the build needs. The domain is registered at OVH, where its DNS records point to GitHub. `CNAME` holds the address.

## Text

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

The second needs Playwright and Chrome. It opens every card in every language at three screen sizes.
