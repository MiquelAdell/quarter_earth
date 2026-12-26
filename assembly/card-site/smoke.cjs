// node smoke.cjs SITE_DIR — serves the built site under a subpath and checks
// it at phone and desktop sizes. Set SHOTS to a folder to keep screenshots.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.argv[2]);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg" };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split("?")[0]).replace(/^\/site\//, "").replace(/(^|\/)$/, "$1index.html");
  const file = path.join(root, name);
  if (!req.url.startsWith("/site/") || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}/site/cards/`;
  const home = url.replace(/cards\/$/, "");
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [size, viewport] of Object.entries({
      small: { width: 320, height: 568 },
      phone: { width: 375, height: 812 },
      desktop: { width: 1366, height: 768 },
    })) {
      const p = await b.newPage({ viewport, locale: "en-GB" });
      const problems = [];
      p.on("pageerror", (e) => problems.push(String(e)));
      p.on("console", (m) => m.type() === "error" && problems.push(m.text()));
      p.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
      const shot = (name) =>
        process.env.SHOTS && p.screenshot({ path: path.join(process.env.SHOTS, `${size}-${name}.png`), fullPage: name !== "list" });
      const ids = () => p.locator("#cards a").evaluateAll((a) => a.map((x) => Number(x.hash.slice(1))));
      const fits = async (where) =>
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${size} ${where} overflows`);

      // The introduction, with the cards one tap away without scrolling.
      const button = p.locator('main:visible .button[href^="cards/"]');
      await p.goto(home);
      assert.equal(await p.locator("main:visible").getAttribute("lang"), "en");
      for (const lang of ["en", "es", "ca"]) {
        await p.click(`#langs [lang="${lang}"]`);
        assert.equal(await p.locator("main:visible").getAttribute("lang"), lang);
        await p.waitForLoadState("networkidle");
        await fits(`introduction ${lang}`);
        const box = await button.boundingBox();
        assert.equal(box.y + box.height <= viewport.height, true, `${size} ${lang} button is below the fold`);
        const hrefs = await p.locator("a:visible").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        for (const href of [`play/?lang=${lang}`, `play/guide-${lang}.html`, `cards/photos/credits.html?lang=${lang}`])
          assert.equal(hrefs.filter((h) => h === href).length, 1, href);
        await shot(`home-${lang}`);
      }
      // The comparison with the original game.
      await p.click('main:visible a[href^="half-earth/"]');
      await p.waitForSelector("main:not([hidden]) table");
      assert.equal(p.url(), `${home}half-earth/?lang=ca`);
      for (const lang of ["en", "es", "ca"]) {
        await p.click(`#langs [lang="${lang}"]`);
        assert.equal(await p.locator("main:visible").getAttribute("lang"), lang);
        assert.equal(await p.locator("main:visible table").count(), 3);
        await fits(`comparison ${lang}`);
        await shot(`comparison-${lang}`);
      }
      await p.click("header .brand");
      await p.goto(`${home}?lang=ca`);

      await button.click();
      await p.waitForSelector("#cards a");
      assert.equal(p.url(), `${url}?lang=ca`);
      await p.click("header .brand");
      await p.waitForSelector("main:not([hidden]) .button");
      assert.equal(p.url(), `${home}?lang=ca`);
      // Addresses from when the cards were at the root.
      await p.goto(`${home}?lang=es#14`);
      await p.waitForSelector("#card h1");
      assert.equal(p.url(), `${url}?lang=es#14`);

      await p.goto(url);
      await p.waitForSelector("#cards a");
      assert.equal((await ids()).length, 55);
      await fits("list");
      await shot("list");
      for (const query of ["14", "#14", "014"]) {
        await p.fill("#search", query);
        assert.deepEqual(await ids(), [14], query);
      }
      await p.fill("#search", "1");
      assert.deepEqual((await ids()).slice(0, 3), [1, 10, 11]);
      for (const [query, id] of [["DESSALINITZADORES", 46], ["biochar", 31], ["eolica", 10], ["wind", 10]]) {
        await p.fill("#search", query);
        assert.equal((await ids()).includes(id), true, query);
      }
      await p.fill("#search", "zzz <b>");
      assert.deepEqual(await ids(), []);
      assert.equal(await p.locator("#count").innerText(), "No card matches «zzz <b>»");

      await p.fill("#search", "14");
      await p.click("#cards a");
      await p.waitForSelector("#card h1");
      assert.equal(await p.locator("#list").isVisible(), false);
      await p.click('#card a[href="#13"]');
      await p.waitForFunction(() => document.title.startsWith("#13 "));
      await p.goBack();
      await p.waitForFunction(() => document.title.startsWith("#14 "));
      await p.goBack();
      await p.waitForSelector("#cards a");
      assert.equal(await p.inputValue("#search"), "14");

      await p.goto(`${url}?lang=ca#17`);
      await p.reload();
      await p.waitForSelector("#card h1");
      assert.equal(await p.locator("html").getAttribute("lang"), "ca");
      assert.equal(await p.locator(".for h2").innerText(), "A favor");
      await p.click('#langs [lang="es"]');
      assert.match(p.url(), /lang=es#17$/);
      assert.equal(await p.locator(".against h2").innerText(), "En contra");

      // Every card in every language.
      const wide = await p.evaluate(async () => {
        const bad = [];
        for (const button of document.querySelectorAll("#langs button")) {
          button.click();
          for (let id = 1; id <= 55; id++) {
            location.hash = id;
            await new Promise((r) => addEventListener("hashchange", r, { once: true }));
            if (document.documentElement.scrollWidth > innerWidth || /undefined|null|NaN/.test(document.querySelector("#card").innerText))
              bad.push(`${button.lang} ${id}`);
          }
        }
        return bad;
      });
      assert.deepEqual(wide, []);
      await p.goto(`${url}?lang=ca#20`);
      await p.waitForSelector("#card img");
      await p.waitForLoadState("networkidle");
      await shot("card");
      await p.click("#credits");
      await p.waitForLoadState("networkidle");
      await fits("credits");
      assert.equal(await p.locator("h1").innerText(), "Crèdits de les fotos");
      assert.equal(await p.title(), "Crèdits de les fotos · AlmostHalfEarth");
      assert.equal(await p.locator("main > p:visible").count(), 1);
      assert.equal(await p.locator("h2 span:visible").count(), 55);
      await shot("credits");
      await p.click("header a");
      await p.waitForSelector("#cards a");
      assert.equal(p.url(), `${url}?lang=ca`);
      assert.deepEqual(problems, []);
      await p.close();
    }
    const p = await b.newPage();
    await p.goto(`file://${path.join(root, "cards/index.html")}#14`);
    await p.waitForSelector("#card h1");
    console.log("Website OK");
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
