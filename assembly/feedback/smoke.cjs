// node smoke.cjs SITE_DIR: finishes a game in Chrome, shares it and comments
// from a phone. Code.gs runs here behind another origin that redirects, as
// Google does. Set SHOTS to a folder to keep screenshots.
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(process.argv[2]);
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
};
const listen = (server) =>
  new Promise((done) =>
    server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${server.address().port}`)),
  );

(async () => {
  const { fakeScript } = await import("./fake.mjs");
  const script = fakeScript();
  let mode = "works";
  let preflights = 0;
  const answers = new Map();
  const google = http.createServer(async (request, response) => {
    if (request.method === "OPTIONS") {
      preflights++;
      return response.writeHead(405).end();
    }
    response.setHeader("Access-Control-Allow-Origin", "*");
    if (request.method === "GET") return response.end(answers.get(request.url));
    let body = "";
    for await (const part of request) body += part;
    if (mode === "error page") return response.end("<!doctype html><title>Error</title>");
    const answer = JSON.stringify(script.post(body));
    // Saved, but the answer gets lost.
    if (mode === "lost answer") return request.socket.destroy();
    const place = `/echo/${answers.size}`;
    answers.set(place, answer);
    response.writeHead(302, { Location: place }).end();
  });
  const endpoint = (await listen(google)) + "/exec";
  let configured = true;
  const site = http.createServer((request, response) => {
    const name = new URL(request.url, "http://x").pathname.replace(/\/$/, "/index.html");
    const file = path.join(root, name);
    if (!fs.existsSync(file)) return response.writeHead(404).end();
    response.setHeader("Content-Type", TYPES[path.extname(file)] ?? "text/plain");
    const url = configured ? endpoint : "";
    if (name === "/play/config.json") return response.end(JSON.stringify({ regionalMandates: false, feedbackUrl: url }));
    if (name === "/feedback/config.js") return response.end(`const FEEDBACK_URL = ${JSON.stringify(url)};`);
    response.end(fs.readFileSync(file));
  });
  const address = await listen(site);
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  const shot = (page, name) =>
    process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `${name}.png`) });
  try {
    const context = await b.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block" });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(address + "/play/?lang=en");
    await p.waitForFunction(() => cards.length === 55);
    await p.click("#introSkip");
    // Plays through the interface, without the animations.
    const playGame = async () => {
      await p.click("#start");
      for (let round = 0; round < 5; round++) {
        await p.waitForFunction((n) => state && session.history.length === n && !$("game").inert, round, { timeout: 60000 });
        await p.evaluate(() => document.body.classList.remove("year-open", "results-open"));
        await p.locator("#deck .card button").first().click();
        for (let i = 0; i < 3; i++) await p.locator("#votes input").nth(i).check();
        await p.click("#advance");
        await p.click("#askConfirm");
        await p.waitForSelector("#verdict", { state: "visible", timeout: 60000 });
        await p.waitForTimeout(600);
        await p.keyboard.press("Escape");
      }
      await p.evaluate(() => {
        document.body.classList.remove("year-open", "results-open", "recap-open");
        epilogue.open();
      });
    };
    await playGame();

    // The last slide offers it. The recap must not be calculated again.
    const before = await p.evaluate(() => JSON.stringify(session));
    await p.click("#epilogueShare");
    const code = await p.locator("#shareCode").innerText();
    assert.match(code, /^[A-Z2-9]{7}$/);
    const status = () => p.locator("#shareStatus").getAttribute("data-status");
    const settled = (value) => p.waitForFunction((v) => $("shareStatus").dataset.status === v, value);
    // A held key works while typing, and the slides behind do not move.
    await p.locator("#share-comments").pressSequentially("Good gamexx x");
    await p.keyboard.down("Backspace");
    for (let i = 0; i < 3; i++) await p.keyboard.down("Backspace");
    await p.keyboard.up("Backspace");
    assert.equal(await p.locator("#share-comments").inputValue(), "Good game");
    await p.keyboard.press("Enter");
    assert.equal(await p.locator("#share-comments").inputValue(), "Good game\n");
    // Another language keeps the text, the focus and the layout.
    for (const viewport of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
      await p.setViewportSize(viewport);
      for (const lang of [1, 2, 0]) {
        await p.evaluate((l) => ((language = l), localise()), lang);
        assert.equal(await p.locator("#share-comments").inputValue(), "Good game\n");
        assert.equal(await p.evaluate(() => document.activeElement.id), "share-comments");
        await shot(p, `share-${viewport.width}-${lang}`);
        const hidden = await p.evaluate(() => $("share").scrollHeight - $("share").clientHeight);
        assert.ok(hidden <= 1, `${hidden}px hidden at ${viewport.width} in language ${lang}`);
      }
    }
    await p.fill("#share-group", "=1+1");
    await p.fill("#share-contact", "wrong");
    await p.click("#shareSend");
    assert.equal(await status(), "email");
    await p.fill("#share-contact", "me@example.org");
    await p.click("#shareIncluded summary");
    await p.waitForFunction(() => $("shareData").textContent);
    const shown = JSON.parse(await p.locator("#shareData").innerText());
    assert.equal(shown.comments, "Good game");

    // Failures keep the text, and a retry never leaves two copies.
    mode = "error page";
    await p.click("#shareSend");
    await settled("failed");
    assert.deepEqual(script.read("Games"), []);
    mode = "lost answer";
    await p.click("#shareSend");
    await p.waitForFunction(() => $("shareStatus").dataset.status === "sending").catch(() => {});
    await settled("failed");
    const [download] = await Promise.all([p.waitForEvent("download"), p.click("#shareSave")]);
    const file = path.join(fs.mkdtempSync(path.join(require("node:os").tmpdir(), "share-")), "game.json");
    await download.saveAs(file);
    mode = "works";
    await p.click("#shareSend");
    await settled("sent");
    await shot(p, "share-sent");
    const [row, ...more] = script.read("Games");
    assert.deepEqual(more, []);
    assert.deepEqual([row.Game, row.Group, row.Comments, row.Contact], [code, "=1+1", "Good game", "me@example.org"]);
    const data = JSON.parse(row.Data);
    const played = await p.evaluate(() => ({ history: session.history, funded: state.decisions.map((d) => d.funded), rows: state.rows }));
    assert.deepEqual(data.rounds.map((r) => r.proposal), played.history.map((d) => d.proposal));
    assert.deepEqual(data.rounds.map((r) => r.funded), played.funded);
    assert.deepEqual(data.results, played.rows);
    assert.match(data.version, /^[0-9a-f]{12}$/);
    assert.equal(data.rounds.every((r) => !isNaN(Date.parse(r.at))), true);
    assert.equal(await p.evaluate(() => JSON.stringify(session)), before);
    assert.equal((await p.evaluate(() => localStorage.getItem("qe-share"))).includes("example"), false);
    console.log("Shared a game after two failures, saved once,", row.Data.length, "characters");

    // An alternative does not replace the game of the assembly.
    await p.click("#shareClose");
    // The keys work again on the slide.
    await p.waitForFunction(() => document.activeElement === document.body, null, { timeout: 3000 });
    assert.equal(await p.locator("#epilogue").isVisible(), true);
    await p.keyboard.press("Escape");
    await p.waitForSelector("#epilogue", { state: "hidden" });
    await p.evaluate(() => ($("historyWrap").open = true));
    await p.locator(".replay-controls button").click();
    await p.waitForFunction(() => state.rows.length === 1);
    const again = await p.evaluate(async () => {
      localStorage.removeItem("qe-share");
      await share.open();
      $("shareIncluded").open = true;
      await new Promise((r) => setTimeout(r, 100));
      return JSON.parse($("shareData").textContent);
    });
    assert.deepEqual([again.game, again.rounds, again.results], [data.game, data.rounds, data.results]);
    console.log("A practice copy still shares the original");

    // A phone follows the QR code.
    const phone = await b.newContext({ ...devices["iPhone 13"], locale: "ca-ES" });
    const f = await phone.newPage();
    f.on("pageerror", (e) => errors.push(String(e)));
    await f.goto(`${address}/feedback/#${code}`);
    assert.equal(await f.locator("#code").inputValue(), code);
    assert.equal(await f.locator("h1").innerText(), "Què us ha semblat?");
    for (const lang of ["en", "es", "ca"]) {
      await f.click(`#langs [lang="${lang}"]`);
      assert.equal(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await shot(f, `phone-${lang}`);
    }
    await f.click("#send");
    assert.match(await f.locator("#status").innerText(), /Escriviu/);
    await f.locator('fieldset label', { hasText: "Error" }).click();
    await f.fill("#comments", "El temporitzador s’atura");
    mode = "error page";
    await f.click("#send");
    await f.waitForFunction(() => status === "failed");
    assert.equal(await f.locator("#comments").inputValue(), "El temporitzador s’atura");
    mode = "works";
    await f.click("#send");
    await f.waitForSelector("#done", { state: "visible" });
    await f.click("#again");
    await f.fill("#comments", "Més temps");
    await f.click("#send");
    await f.waitForSelector("#done", { state: "visible" });
    assert.deepEqual(
      script.read("Comments").map((r) => [r.Game, r.Type, r.Comment, r.Language]),
      [[code, "bug", "El temporitzador s’atura", "ca"], [code, "bug", "Més temps", "ca"]],
    );
    // The saved file is the same submission, so it does not add a game.
    await f.click("#saved summary");
    await f.setInputFiles("#file", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
    await f.waitForFunction(() => fileStatus === "wrongFile");
    await f.setInputFiles("#file", file);
    await f.waitForFunction(() => fileStatus === "sent");
    assert.equal(script.read("Games").length, 1);
    console.log("Commented twice from a phone and sent the saved file");

    // Without an address nothing is offered.
    configured = false;
    await f.reload();
    assert.equal(await f.locator("#form").isVisible(), false);
    assert.equal(await f.locator("#closed").isVisible(), true);
    await p.evaluate(() => {
      const { original } = JSON.parse(localStorage.getItem("qe-replay"));
      localStorage.setItem("qe-session", JSON.stringify(original));
      localStorage.removeItem("qe-replay");
    });
    await p.reload();
    await p.waitForSelector("#ending button", { timeout: 60000 });
    assert.equal(await p.locator("#shareOpen").count(), 0);
    assert.equal(preflights, 0);
    assert.deepEqual(errors, []);
    console.log("Hidden without an address");
  } finally {
    await b.close();
    google.close();
    site.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
