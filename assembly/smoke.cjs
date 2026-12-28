const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("dialog", (d) => {
      errors.push("Native dialog: " + d.message());
      d.dismiss();
    });
    const visible = (id) => p.locator(id).isVisible();
    const confirmRound = async () => {
      await p.click("#advance");
      await p.click("#askConfirm");
    };
    // Waits for the result of the vote, checks it and skips it.
    const seeVerdict = async (result, title) => {
      await p.waitForSelector("#verdict", { state: "visible", timeout: 20000 });
      assert.equal(await p.locator("#verdict").getAttribute("data-result"), result);
      assert.equal(await p.locator("#verdictTitle").textContent(), title);
      await p.waitForTimeout(600);
      await p.keyboard.press("Escape");
      assert.equal(await visible("#verdict"), false);
      assert.equal(await visible("#results"), true);
    };
    // The 2052 screen leads to the recap. It fits without scrolling.
    const seeRecap = async () => {
      const recapOpen = () => visible("#recap");
      const current = () => p.locator("#recapSteps [aria-current]").innerText();
      const fits = () =>
        p.evaluate(() => {
          const stage = document.querySelector("#recapStage");
          const { bottom, right } = stage.getBoundingClientRect();
          document.getAnimations().forEach((a) => a.effect.getTiming().iterations === 1 && a.finish());
          return [...stage.querySelectorAll("*")]
            .filter((el) => {
              const box = el.getBoundingClientRect();
              return box.bottom > bottom + 1 || box.right > right + 1;
            })
            .map((el) => el.outerHTML.slice(0, 80));
        });
      assert.equal(await recapOpen(), true);
      assert.equal(await current(), "Warming");
      await p.waitForSelector("[data-project]", { timeout: 60000 });
      // Our world, no intervention and our world without the strongest project.
      assert.equal(await p.locator(".recap-legend li").count(), 3);
      assert.equal(await p.locator(".recap-graph .without").count(), 1);
      assert.equal(await p.locator("[data-project][aria-pressed=true]").count(), 1);
      await p.keyboard.press("PageDown");
      assert.equal(await current(), "Emissions");
      await p.locator("#recapSteps button").nth(3).click();
      const chosen = () => p.locator("[data-project][aria-pressed=true]").innerText();
      const first = await chosen();
      await p.keyboard.press("ArrowDown");
      assert.notEqual(await chosen(), first);
      await p.keyboard.press("ArrowUp");
      assert.equal(await chosen(), first);
      const last = p.locator("[data-project]").last();
      await last.click();
      assert.equal(await last.getAttribute("aria-pressed"), "true");
      for (const lang of ["1", "2", "0"]) {
        await p.selectOption("#lang", lang);
        for (let n = 0; n < 6; n++) {
          await p.locator("#recapSteps button").nth(n).click();
          assert.deepEqual(await fits(), [], `Recap step ${n} in language ${lang}`);
        }
      }
      assert.equal(await p.locator(".recap-table tbody tr").count(), 9);
      // The comparison with the original game comes last, and back returns here.
      await p.keyboard.press("ArrowRight");
      assert.equal(await recapOpen(), false);
      assert.equal(await visible("#epilogue"), true);
      await p.keyboard.press("ArrowLeft");
      assert.equal(await visible("#epilogue"), false);
      assert.equal(await current(), "In short");
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("Escape");
      assert.equal(await visible("#epilogue"), false);
      assert.equal(await recapOpen(), false);
      // The page reopens it, and going back reaches the 2052 screen.
      await p.click("#ending button");
      assert.equal(await current(), "Warming");
      await p.keyboard.press("ArrowLeft");
      assert.equal(await yearOpen(), true);
      await p.keyboard.press("Escape");
      assert.equal(await recapOpen(), true);
      await p.keyboard.press("Escape");
      assert.equal(await recapOpen(), false);
    };
    await p.goto(process.argv[2] || "http://127.0.0.1:8727");
    const { regionalMandates } = await p.evaluate(() =>
      fetch("config.json").then((r) => r.json()),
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
      const code = ["en", "ca", "es"][value];
      assert.equal(await p.locator("#guide").getAttribute("href"), `guide-${code}.html`);
      assert.equal(await p.locator("#credits").getAttribute("href"), `photos/credits.html?lang=${code}`);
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
    const yearOpen = () => p.locator("#year").isVisible();
    const animating = () => p.locator("#yearStage[data-enter]").count();
    const yearTitle = () => p.locator(".year-head").innerText();
    // Projected without scrolling, so nothing may exceed the stage.
    const yearFits = () =>
      p.evaluate(() => {
        const stage = document.querySelector("#yearStage");
        return (
          stage.scrollHeight <= stage.clientHeight &&
          // A wrapped heading or a squeezed panel cuts off the years.
          [...stage.querySelectorAll(".year-headlines > li")].every(
            (el) => el.scrollHeight <= el.clientHeight + 1,
          ) &&
          [...stage.querySelectorAll("li, p, h4")].every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          )
        );
      });
    await p.click("#start");
    await p.waitForSelector("#year", { state: "visible", timeout: 10000 });
    assert.equal(await p.locator("#deck").isVisible(), false);
    // The first press ends the animation and the second closes the screen.
    assert.equal(await animating(), 1);
    await p.keyboard.press("PageDown");
    assert.equal(await animating(), 0);
    assert.equal(await yearOpen(), true);
    assert.equal(await p.locator("#yearBack").isVisible(), false);
    assert.equal(await p.locator(".year-headlines svg").count(), 0);
    assert.match(await p.locator(".year-headlines").innerText(), /1\.48 °C/);
    for (const [lang, title] of [
      ["1", /2027\s+El món d’avui/],
      ["2", /2027\s+El mundo de hoy/],
      ["0", /2027\s+The world today/],
    ]) {
      await p.selectOption("#lang", lang);
      assert.match(await yearTitle(), title);
      assert.equal(await animating(), 0);
      assert.equal(await yearFits(), true);
    }
    await p.keyboard.press("PageDown");
    assert.equal(await yearOpen(), false);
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
    // The QR code opens over the page.
    const lookupOpen = () => p.evaluate(() => document.querySelector("#lookup").open);
    await p.click("#lookupOpen");
    assert.equal(await lookupOpen(), true);
    assert.ok(await p.evaluate(() => document.querySelector("#lookup img").naturalWidth) > 0);
    await p.keyboard.press("Escape");
    assert.equal(await lookupOpen(), false);
    await p.click("#lookupOpen");
    await p.click("#lookupClose");
    assert.equal(await lookupOpen(), false);
    for (const [lang, unit] of [["1", "CP"], ["2", "CP"], ["0", "PC"]]) {
      await p.selectOption("#lang", lang);
      for (const place of ["#summary h2", ".card small", "#proposal", ".sectionhead span"])
        assert.match(
          await p.locator(place).first().innerText(),
          new RegExp(`\\d ${unit}\\b`),
        );
      console.log(lang, await p.locator("#deck").boundingBox());
    }
    const htmlLang = () => p.evaluate(() => document.documentElement.lang);
    await p.clock.install();
    await p.reload();
    // A saved session never shows the start form while it is recalculated.
    assert.equal(await visible("#setup"), false);
    await p.waitForSelector(".card");
    assert.equal(await introOpen(), false);
    assert.equal(await yearOpen(), false);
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
    await p.keyboard.press("Escape");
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
    // Cards are chosen with the mouse only.
    const pick = (position) => p.locator(".card button").nth(position).click();
    await p.keyboard.press("1");
    assert.equal(await p.locator(".card.chosen").count(), 0);
    // The history stays closed until the facilitator opens it.
    assert.equal(await visible("#history"), false);
    assert.equal(await visible(".replay-controls"), false);
    const openHistory = async () => {
      if (!(await visible("#history")) && !(await visible(".replay-controls")))
        await p.click("#historyWrap summary");
    };
    // Choosing a reserved project takes it off the list, and undoing that
    // brings the reserve back.
    const reserves = () => p.locator("#keep button").allInnerTexts();
    const offered = await reserves();
    await p.locator("#keep button").first().click();
    await pick(0);
    assert.deepEqual(await reserves(), offered.slice(1));
    assert.equal(await p.locator("#keep .selected").count(), 0);
    assert.equal(await p.locator("#proposal.warn").count(), 0);
    await pick(0);
    assert.deepEqual(await reserves(), offered);
    assert.equal(await p.locator("#keep .selected").count(), 1);
    await pick(0);
    await p.locator("#votes input").first().check();
    await p.locator("#votes input").nth(1).check();
    await p.locator("#votes input").nth(2).check();
    for (let i = 0; i < 5; i++) {
      for (let v = 0; v < 3; v++)
        await p.locator("#votes input").nth(v).check();
      // An approved plan asks only the agenda regions, and nobody in the last round.
      assert.equal(await p.locator("#rankings div").count(), i < 4 ? 2 : 0);
      assert.equal(await visible("#rankings"), i < 4);
      if (i === 0) {
        // Cancelling leaves the round open.
        const cancels = [
          () => p.click("#askCancel"),
          () => p.keyboard.press("Escape"),
        ];
        for (const cancel of cancels) {
          await p.click("#advance");
          assert.match(await p.locator("#askText").innerText(), /3\/4.*2032/);
          await cancel();
          assert.equal(await visible("#ask"), false);
          assert.match(await p.locator("#summary h2").innerText(), /^2027/);
          assert.equal(await p.locator("#history p").count(), 0);
          assert.equal(await p.locator(".card.chosen").count(), 1);
        }
        // The question follows the language, which can rotate while it is open.
        await p.click("#advance");
        await p.evaluate(() => {
          language = 1;
          localise();
        });
        assert.equal(await p.locator("#askTitle").innerText(), "Confirmeu aquesta ronda?");
        await p.evaluate(() => {
          language = 0;
          localise();
        });
        await p.keyboard.press("Escape");
        // A held Enter does not answer. A double click confirms one round.
        await p.locator("#advance").focus();
        await p.keyboard.down("Enter");
        await p.keyboard.down("Enter");
        await p.keyboard.down("Enter");
        assert.equal(await visible("#ask"), true);
        await p.keyboard.up("Enter");
        await p.dblclick("#askConfirm");
      } else {
        // A second project that raises wellbeing, for the recap to compare.
        if (i === 4) await pick(2);
        await confirmRound();
      }
      await p.waitForFunction(
        (year) =>
          document.querySelector("#summary h2").textContent.startsWith(year),
        String(2032 + i * 5),
        { timeout: 10000 },
      );
      assert.equal(
        await p.evaluate(() => session.history.length),
        i + 1,
      );
      if (i === 0) {
        // The result stays until the facilitator moves on.
        await p.waitForSelector("#verdict", { state: "visible", timeout: 20000 });
        await p.waitForTimeout(6000);
        assert.equal(await visible("#verdict"), true);
      }
      if (i !== 1) await seeVerdict("passed", "Plan passed");
      // The results replace the page until the facilitator moves on.
      assert.equal(await p.locator("#results").isVisible(), true);
      assert.equal(await p.locator("#deck").isVisible(), false);
      if (i === 0) {
        assert.equal(await p.locator(".results-projects article").count(), 1);
        assert.equal(await p.locator(".results-details > div").count(), 5);
        await p.waitForSelector(".outcome .better", { timeout: 20000 });
        assert.match(await p.locator(".outcome").innerText(), /Emissions −8\.1 Gt/);
        assert.match(await p.locator(".later").innerText(), /less warming, more contentedness/);
        await p.selectOption("#lang", "1");
        assert.match(await p.locator(".later").innerText(), /menys escalfament, més satisfacció/);
        await p.selectOption("#lang", "2");
        assert.match(await p.locator(".later").innerText(), /menos calentamiento, más satisfacción/);
        await p.selectOption("#lang", "0");
        assert.equal(await visible("#verdict"), false);
        await p.keyboard.press("Escape");
        // The key that closes the results must not close the new year too.
        assert.equal(await yearOpen(), true);
        assert.equal(await animating(), 1);
        await p.selectOption("#lang", "1");
        assert.equal(await animating(), 0);
        assert.match(await p.locator(".year-change").nth(1).innerText(), /−0,8 Gt des del 2027/);
        await p.selectOption("#lang", "0");
        assert.equal(await p.locator(".year-headlines svg").count(), 4);
        assert.equal(await p.locator(".year-supplies svg").count(), 5);
        // Every graph also shows the world without any project.
        assert.equal(await p.locator("#yearStage svg path.idle").count(), 9);
        assert.match(await p.locator(".year-legend").innerText(), /No intervention/);
        // Going back and forward again does not repeat the animation.
        await p.keyboard.press("ArrowLeft");
        assert.equal(await yearOpen(), false);
        assert.equal(await p.locator("#results").isVisible(), true);
        await p.keyboard.press("Escape");
        assert.equal(await yearOpen(), true);
        assert.equal(await animating(), 0);
        await p.keyboard.press("Escape");
      } else if (i === 1) {
        await p.reload();
        await p.waitForSelector(".card");
      } else {
        await p.click("#resultsClose");
        assert.match(await yearTitle(), new RegExp(String(2032 + i * 5)));
        // Left alone, the animation settles on the final numbers.
        if (i === 2) {
          await p.waitForSelector("#yearStage:not([data-enter])", { timeout: 10000 });
          const shown = await p.locator(".year-value").allInnerTexts();
          const actual = await p.evaluate(() =>
            ["temp", "emissions", "bio", "mood"].map((key) =>
              state.rows.at(-1)[key].toFixed(key === "temp" ? 2 : 1),
            ),
          );
          assert.deepEqual(shown.map((text) => text.split(" ")[0]), actual);
        }
        if (i === 4)
          for (const lang of ["1", "2", "0"]) {
            await p.selectOption("#lang", lang);
            assert.equal(await yearFits(), true);
          }
        await p.click("#yearClose");
        if (i === 4) await seeRecap();
      }
      assert.equal(await p.locator("#results").isVisible(), false);
      assert.equal(await yearOpen(), false);
    }
    await p.waitForSelector("#ending table");
    assert.equal(await p.locator("#ending tbody tr").count(), 7);
    // The comparison with the original game fits the projector in every language.
    await p.click("#epilogueOpen");
    for (const viewport of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
      await p.setViewportSize(viewport);
      for (const lang of ["1", "2", "0"]) {
        await p.selectOption("#lang", lang);
        assert.equal(
          await p.locator("#epilogueStage").evaluate((el) =>
            [el, ...el.querySelectorAll("*")].every(
              (e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === "inline",
            ) && el.scrollHeight <= el.clientHeight + 1),
          true,
        );
        if (process.env.SHOTS)
          await p.screenshot({ path: `${process.env.SHOTS}/epilogue-${viewport.width}-${lang}.png` });
      }
    }
    assert.equal(await p.locator("#epilogueStage tbody tr").count(), 3);
    assert.equal(await p.locator("#epilogueStage td:nth-child(3).met").count(), 3);
    assert.equal(await visible("#ending"), false);
    await p.click("#epilogueClose");
    assert.equal(await visible("#epilogue"), false);
    assert.equal(await mandatesVisible(), regionalMandates);
    if (regionalMandates) {
      assert.equal(await p.locator("#mandates tbody tr").count(), 5);
      assert.match(await p.locator("#mandates").innerText(), /[✓✗]/);
    }
    await openHistory();
    await p.locator("#history p").first().locator("button").nth(1).click();
    assert.match(await p.locator(".results-head").innerText(), /2027 → 2032/);
    assert.equal(await visible("#verdict"), false);
    await p.click("#resultsClose");
    assert.equal(await yearOpen(), false);
    await p.locator("#history button").first().click();
    await p.click("#askCancel");
    assert.equal(await p.locator("#history p").count(), 5);
    assert.equal(await p.locator(".replay-controls p").count(), 0);
    await p.locator("#history button").first().click();
    await p.click("#askConfirm");
    await p.waitForFunction(() =>
      document.querySelector("#summary h2").textContent.startsWith("2027"),
    );
    await pick(0);
    await confirmRound();
    await seeVerdict("passed", "Plan passed");
    await p.keyboard.press("Escape");
    // The replay ran on to 2052, so 2032 is not a new year.
    assert.equal(await yearOpen(), false);
    await p.waitForSelector("#ending table");
    await p.click(".replay-controls button");
    await p.waitForSelector("#ending table");
    await p.click("#new");
    await p.keyboard.press("Enter");
    assert.equal(await visible("#ask"), false);
    assert.equal(await p.locator("#history p").count(), 5);
    await p.click("#new");
    await p.click("#askConfirm");
    await p.click("#introSkip");
    await p.selectOption("#tables", "5");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.click("#start");
    await p.waitForSelector("#year", { state: "visible" });
    assert.equal(await animating(), 0);
    await p.emulateMedia({ reducedMotion: null });
    await p.keyboard.press("Escape");
    await p.waitForSelector(".card");
    await openHistory();
    await p.click(".replay-controls button");
    await p.waitForSelector(".replay-controls p");
    // The first choices of the agenda regions are reserved until someone
    // changes them. A project that the plan funds makes way for the next one.
    for (let v = 0; v < 3; v++) await p.locator("#votes input").nth(v).check();
    const reserved = () =>
      p.locator("#keep .selected").evaluateAll((all) =>
        all.map((b) => Number(b.textContent.match(/#(\d+)/)[1])),
      );
    const deck = await p.evaluate(() => state.deck);
    const choose = (row, position) =>
      p.locator("#rankings div").nth(row).locator("button").nth(position).click();
    assert.deepEqual(await reserved(), []);
    for (const position of [0, 1, 2]) await choose(0, position);
    for (const position of [0, 1, 3]) await choose(1, position);
    assert.deepEqual(await reserved(), [deck[0], deck[1]]);
    await pick(0);
    assert.deepEqual(await reserved(), [deck[1], deck[3]]);
    await p.locator("#keep .selected").first().click();
    assert.deepEqual(await reserved(), [deck[3]]);
    await pick(1);
    await pick(1);
    assert.deepEqual(await reserved(), [deck[3]]);
    await p.evaluate(() => {
      draft = asDraft();
      render();
    });
    assert.equal(await yearOpen(), false);
    // A rejected plan cannot be confirmed until every region has three projects.
    // The second click of a double click must not reach the page behind.
    const choices = () => p.evaluate(() => JSON.stringify(draft));
    for (let v = 0; v < 3; v++) await p.locator("#votes input").nth(v).check();
    const before = await choices();
    await p.click("#advance");
    await p.evaluate(() => {
      // Put a vote exactly behind the button.
      const { left, top } = $("askCancel").getBoundingClientRect();
      $("votes").firstChild.style.cssText =
        `position:fixed;left:${left}px;top:${top}px;width:9rem;height:4rem;z-index:20`;
    });
    await p.dblclick("#askCancel");
    assert.equal(await visible("#ask"), false);
    assert.equal(await choices(), before);
    for (let v = 0; v < 3; v++) await p.locator("#votes input").nth(v).uncheck();
    const rank = (region, position) =>
      p.locator("#rankings div").nth(region).locator("button").nth(position);
    assert.equal(await p.locator("#rankings div").count(), 5);
    for (let r = 0; r < 5; r++)
      for (const position of [0, 2, 3]) {
        assert.equal(await p.locator("#advance").isDisabled(), true);
        await rank(r, position).click();
      }
    assert.equal(await rank(0, 1).isDisabled(), true);
    assert.equal(await rank(0, 2).locator("i").innerText(), "2");
    await p.waitForSelector("#contingency li");
    assert.match(
      await p.locator("#contingency li").first().innerText(),
      /#9 .*50 PC · Industrial Federation \+ .*Emerging Republics/,
    );
    // Reordering one region changes the preview. Funded projects cannot be kept.
    // The incomplete row and the button both say what is missing.
    const blocked = () => p.locator("#blocked").innerText();
    const counts = () => p.locator("#rankings b span").allInnerTexts();
    assert.equal(await blocked(), "");
    assert.deepEqual(await counts(), []);
    await rank(4, 0).click();
    assert.equal(
      await blocked(),
      "Projects still to choose: Emerging Republics (1)",
    );
    assert.deepEqual(await counts(), ["2/3"]);
    await rank(4, 0).click();
    assert.equal(await rank(4, 0).locator("i").innerText(), "3");
    await p.waitForSelector("#contingency li");
    assert.doesNotMatch((await reserves()).join(), /#9 /);
    // Replace the suggested reserves.
    while (await p.locator("#keep .selected").count())
      await p.locator("#keep .selected").first().click();
    await p.locator("#keep button", { hasText: "#10 " }).click();
    assert.equal(await p.locator("#advance").isDisabled(), false);
    if (process.argv[3])
      await p.locator(".panel").screenshot({ path: process.argv[3] + "/ranking.png" });
    await confirmRound();
    await p.waitForFunction(() =>
      document.querySelector("#summary h2").textContent.startsWith("2032"),
    );
    await p.waitForSelector("#verdict", { state: "visible" });
    assert.match(
      await p.locator("#verdictOutcome").textContent(),
      /funding for regional priorities\. Projects funded: [1-9]/,
    );
    // Holding Enter skips the vote but not the results behind it.
    await p.waitForTimeout(600);
    for (let i = 0; i < 3; i++) await p.keyboard.down("Enter");
    await p.keyboard.up("Enter");
    assert.equal(await visible("#verdict"), false);
    assert.equal(await visible("#results"), true);
    assert.match(await p.locator("#resultsStage").innerText(), /Paid by Industrial Federation \+/);
    if (process.argv[3]) {
      await p.waitForSelector(".outcome li", { timeout: 20000 });
      await p.screenshot({ path: process.argv[3] + "/results.png" });
    }
    await p.click("#resultsClose");
    if (process.argv[3]) {
      await p.keyboard.press("ArrowRight");
      await p.screenshot({ path: process.argv[3] + "/year.png" });
    }
    await p.keyboard.press("Escape");
    assert.equal(await yearOpen(), false);
    assert.match(await p.locator("#history").innerText(), /2027: .*\b9\b/);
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
