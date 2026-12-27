# Feedback

`Code.gs` receives finished games and comments, and saves them in a private Google spreadsheet. It has two tabs, `Games` and `Comments`, joined by the code of the game. Once a day it emails the owner if something arrived, and deletes email addresses older than 12 months.

## Install

1. Create an empty Google spreadsheet in the account that will own the data.
2. In it, open **Extensions → Apps Script**, replace the contents of `Code.gs` with the file here and save.
3. Choose the function `setup` and press **Run**. Google asks for permission to use this spreadsheet, send email as you and run a daily task. It may warn that the app is not verified, because the script is your own. Continue through **Advanced**.
4. Press **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
5. Copy the address, which ends in `/exec`, to `feedbackUrl` in `../config.json`. While that is empty, the game does not offer to share.

To change the script later, paste the new version and use **Deploy → Manage deployments → Edit → New version**. A new deployment would have another address. Run `setup` again if the columns changed.

The address is public, because it is part of the website. The script therefore checks the type and length of what it receives, stores text as text and never as a formula, and never returns saved data. Junk is still possible. Comments that filled in a field hidden from people have "yes" in `Suspect`. Delete junk rows, or archive the deployment to stop receiving.

## Data

`Data` in `Games` holds the complete record: every proposal, vote, ranking, reserve and funded project, with the results of each round. `Version` identifies the cards, rules and model. To find the matching source, look for the commit that was live on the date of the game: each commit of the `gh-pages` branch names it.

## Test

```bash
node --test feedback.test.mjs
node smoke.cjs OUTPUT_DIR
```

The first runs `Code.gs` with an imitation of the Google services, in `fake.mjs`. The second needs Playwright, Chrome and a site built with `../card-site/build.py` and `../web/build.sh`. It shares a complete game, with failures and retries, and comments from a phone.

`scan.swift` reads QR codes from PNG files with the scanner of macOS. Use it after changing `../qr.js`, and then update the checksum in `feedback.test.mjs`.
