const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("dialog", (d) => d.accept());
    await p.goto(process.argv[2] || "http://127.0.0.1:8727");
    const { regionalMandates } = await p.evaluate(() =>
      fetch("/config.json").then((r) => r.json()),
    );
    const slideCount = regionalMandates ? 9 : 8;
    const slide = () => p.locator("#introStage").getAttribute("data-slide");
    const introOpen = () => p.locator("#intro").isVisible();
    await p.waitForSelector("#intro");
    assert.equal(await p.locator("#start").isVisible(), false);
    await p.click("#introNext");
    await p.keyboard.press("Space");
    await p.keyboard.press("PageDown");
    assert.equal(await slide(), "4");
    for (const [value, name] of [
      ["1", "Federació Industrial"],
      ["2", "Federación Industrial"],
      ["0", "Industrial Federation"],
    ]) {
      await p.selectOption("#lang", value);
      assert.equal(await p.locator("#introStage h3").first().innerText(), name);
      assert.equal(await slide(), "4");
    }
    await p.keyboard.press("ArrowLeft");
    assert.equal(await slide(), "3");
    await p.keyboard.press("Escape");
    assert.equal(await introOpen(), false);
    await p.click("#introOpen");
    assert.equal(await p.locator("#introDots button").count(), slideCount);
    for (let i = 0; i < slideCount; i++) await p.click("#introNext");
    assert.equal(await introOpen(), false);
    await p.reload();
    await p.click("#introSkip");
    await p.click("#start");
    await p.waitForSelector(".card", { timeout: 10000 });
    assert.equal(await p.locator(".card").count(), 8);
    assert.equal(await p.locator("#summary .warn").count(), 0);
    const mandatesVisible = () => p.locator("#mandateSection").isVisible();
    assert.equal(await mandatesVisible(), regionalMandates);
    if (regionalMandates)
      assert.doesNotMatch(await p.locator("#mandates").innerText(), /[✓✗]/);
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    assert.ok((await p.evaluate(() => window.scrollY)) > 0);
    assert.equal((await p.locator("header").boundingBox()).y, 0);
    await p.click("#timer");
    await p.click("#timer");
    for (const lang of ["1", "2", "0"]) {
      await p.selectOption("#lang", lang);
      console.log(lang, await p.locator("#deck").boundingBox());
    }
    const htmlLang = () => p.evaluate(() => document.documentElement.lang);
    await p.clock.install();
    await p.reload();
    await p.waitForSelector(".card");
    assert.equal(await introOpen(), false);
    await p.selectOption("#lang", "all");
    // The introduction rotates on the same timer, and a new slide restarts it.
    await p.click("#introOpen");
    await p.clock.runFor(15000);
    await p.keyboard.press("ArrowRight");
    await p.clock.runFor(18000);
    assert.equal(await htmlLang(), "en");
    await p.clock.runFor(2400);
    assert.equal(await htmlLang(), "ca");
    assert.equal(await slide(), "2");
    assert.equal(await p.locator("#introLanguages .on").innerText(), "CA");
    await p.keyboard.press("1");
    await p.keyboard.press("Escape");
    assert.equal(await p.locator(".card.chosen").count(), 0);
    await p.selectOption("#lang", "0");
    await p.selectOption("#lang", "all");
    for (const next of ["ca", "es", "en"]) {
      await p.clock.runFor(18000);
      assert.notEqual(await htmlLang(), next);
      await p.clock.runFor(2400);
      assert.equal(await htmlLang(), next);
      assert.equal(await p.locator("#lang").inputValue(), "all");
      console.log("all", next, await p.locator("#deck").boundingBox());
    }
    await p.selectOption("#lang", "0");
    await p.selectOption("#lang", "all");
    await p.clock.runFor(19000);
    await p.mouse.move(300, 300);
    await p.clock.runFor(2000);
    assert.equal(await htmlLang(), "en");
    await p.clock.runFor(2000);
    assert.equal(await htmlLang(), "ca");
    await p.reload();
    await p.waitForSelector(".card");
    assert.equal(await p.locator("#lang").inputValue(), "all");
    await p.selectOption("#lang", "0");
    await p.clock.runFor(30000);
    assert.equal(await htmlLang(), "en");
    await p.clock.resume();
    await p.locator("#lang").blur();
    await p.keyboard.press("1");
    await p.locator("#votes input").first().check();
    await p.locator("#votes input").nth(1).check();
    await p.locator("#votes input").nth(2).check();
    for (let i = 0; i < 5; i++) {
      await p.click("#advance");
      await p.waitForFunction(
        (year) =>
          document.querySelector("#summary h2").textContent.startsWith(year),
        String(2032 + i * 5),
        { timeout: 10000 },
      );
      if (i === 1) await p.reload();
    }
    await p.waitForSelector("#ending table");
    assert.equal(await p.locator("#ending tbody tr").count(), 7);
    assert.equal(await mandatesVisible(), regionalMandates);
    if (regionalMandates) {
      assert.equal(await p.locator("#mandates tbody tr").count(), 5);
      assert.match(await p.locator("#mandates").innerText(), /[✓✗]/);
    }
    await p.locator("#history button").first().click();
    await p.waitForFunction(() =>
      document.querySelector("#summary h2").textContent.startsWith("2027"),
    );
    await p.keyboard.press("1");
    await p.click("#advance");
    await p.waitForSelector("#ending table");
    await p.click(".replay-controls button");
    await p.waitForSelector("#ending table");
    await p.click("#new");
    await p.click("#introSkip");
    await p.selectOption("#tables", "5");
    await p.click("#start");
    await p.waitForSelector(".card");
    await p.click(".replay-controls button");
    await p.waitForSelector(".replay-controls p");
    await p.locator("#fallback button").first().click();
    await p.locator("#keep button").nth(1).click();
    await p.click("#advance");
    await p.waitForFunction(() =>
      document.querySelector("#summary h2").textContent.startsWith("2032"),
    );
    assert.match(await p.locator("#history").innerText(), /2027: 9/);
    assert.match(await p.locator(".card").first().innerText(), /#10/);
    await p.click(".replay-controls button");
    await p.waitForFunction(() =>
      document.querySelector("#summary h2").textContent.startsWith("2027"),
    );
    assert.deepEqual(errors, []);
    console.log("Complete");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
