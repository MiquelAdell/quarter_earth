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
    await p.click("#start");
    await p.waitForSelector(".card", { timeout: 10000 });
    assert.equal(await p.locator(".card").count(), 8);
    assert.equal(await p.locator("#summary .warn").count(), 0);
    assert.doesNotMatch(await p.locator("#mandates").innerText(), /[✓✗]/);
    for (const lang of ["1", "2", "0"]) {
      await p.selectOption("#lang", lang);
      console.log(lang, await p.locator("#deck").boundingBox());
    }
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
    assert.equal(await p.locator("#mandates tbody tr").count(), 5);
    assert.match(await p.locator("#mandates").innerText(), /[✓✗]/);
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
