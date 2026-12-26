// node offline.cjs SITE_DIR
// Checks the offline copy and its updates. SITE_DIR holds the play folder.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
};
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "offline-"));

// A copy of the site with one more line in app.js, signed as a new version.
function release(from, number) {
  const site = path.join(temp, String(number));
  fs.cpSync(from, site, { recursive: true });
  const play = path.join(site, "play");
  fs.appendFileSync(path.join(play, "app.js"), `\nwindow.release = ${number};\n`);
  fs.rmSync(path.join(play, "sw.js"));
  execFileSync("python3", [
    "-B",
    "-c",
    "import sys; from pathlib import Path; from build import service_worker; out = Path(sys.argv[1]); (out / 'sw.js').write_text(service_worker(out)[0])",
    play,
  ], { cwd: __dirname });
  return site;
}

(async () => {
  const first = release(path.resolve(process.argv[2]), 1);
  const second = release(first, 2);
  let site = first;
  let stale = null;
  let caching = "max-age=600";
  const server = http.createServer((request, response) => {
    if (!site) return request.socket.destroy();
    let name = new URL(request.url, "http://x").pathname;
    if (name === "/") return response.end("<title>Cards</title>");
    if (name.endsWith("/")) name += "index.html";
    const file = path.join(name === stale ? first : site, name);
    if (!fs.existsSync(file)) return response.writeHead(404).end();
    // GitHub Pages allows caching for ten minutes.
    response.setHeader("Cache-Control", caching);
    response.setHeader("Content-Type", MIME[path.extname(file)] ?? "text/plain");
    response.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const root = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const context = await b.newContext();
    let p = await context.newPage();
    const errors = [];
    const watch = () => p.on("pageerror", (e) => errors.push(String(e)));
    watch();
    const open = async () => {
      await p.goto(root + "play/");
      await p.waitForFunction(() => cards.length === 50);
    };
    const released = () => p.evaluate(() => window.release);
    const update = () =>
      p.evaluate(async () => {
        const r = await navigator.serviceWorker.getRegistration();
        await r.update().catch(() => {});
        const next = r.installing;
        if (next)
          await new Promise((resolve) =>
            next.addEventListener("statechange", () => next.state !== "installing" && resolve()),
          );
        return !!r.waiting;
      });
    const start = async () => {
      await p.click("#introSkip");
      await p.click("#start");
      await p.waitForSelector("#year", { state: "visible" });
      // The first press can end the animation instead.
      while (await p.locator("#year").isVisible()) await p.keyboard.press("Escape");
    };
    const playRound = async () => {
      await p.locator("#deck .card button").first().click();
      for (let i = 0; i < 3; i++) await p.locator("#votes input").nth(i).check();
      await p.click("#advance");
      await p.click("#askConfirm");
      await p.waitForSelector(".outcome li", { state: "attached", timeout: 20000 });
    };
    const photosShown = () =>
      p.waitForFunction(
        () => [...document.querySelectorAll("#deck img")].every((i) => i.complete && i.naturalWidth),
        null,
        { timeout: 5000 },
      );

    // The connection fails during the first visit, before any reload.
    caching = "no-store";
    await open();
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    site = null;
    await start();
    await playRound();
    await photosShown();
    console.log("Played a round when the first visit lost its connection");
    await p.evaluate(() => localStorage.clear());
    caching = "max-age=600";

    // Without a connection: reload, play a round and look at its effects.
    await open();
    assert.equal(await released(), 1);
    await start();
    await playRound();
    await photosShown();
    console.log("Played a round offline");

    // While a version is being published, a file can still be the old one.
    site = second;
    stale = "/play/app.js";
    assert.equal(await update(), false);
    stale = null;
    // The new version is ready, but the game goes on with the old one.
    assert.equal(await update(), true);
    await open();
    assert.equal(await released(), 1);
    assert.equal(await p.evaluate(() => session.history.length), 1);
    console.log("An update waits during a game");

    // It arrives when no game is saved.
    await p.evaluate(() => localStorage.clear());
    await p.goto(root + "play/");
    await p.waitForFunction(() => window.release === 2);
    assert.equal((await p.evaluate(() => caches.keys())).length, 1);
    console.log("The update arrives before a new game");

    // The card website, at the root, is not affected.
    await p.goto(root);
    assert.equal(await p.evaluate(() => navigator.serviceWorker.controller), null);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
    server.close();
    fs.rmSync(temp, { recursive: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
