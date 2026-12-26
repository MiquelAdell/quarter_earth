// node compare.cjs [URL] [GAMES] [SEED]
// Plays random games in Chrome and compares every number with the native model.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const path = require("node:path");
const { promisify } = require("node:util");

// The requests that games.py prints for each game.
const PER_GAME = 2;

(async () => {
  const [url = "http://127.0.0.1:8771/play/", games = "10", seed = "1"] =
    process.argv.slice(2);
  const { stdout } = await promisify(execFile)(
    "python3",
    [path.join(__dirname, "games.py"), games, seed],
    { maxBuffer: 2 ** 28 },
  );
  const cases = stdout.trim().split("\n").map((line) => JSON.parse(line));
  // A new Chrome per game. On some Macs a headless one quits after 30 seconds.
  const ask = async (requests) => {
    const b = await chromium.launch({ channel: "chrome" });
    try {
      const p = await b.newPage();
      await p.goto(url);
      return await p.evaluate(async (list) => {
        const { call } = await import(new URL("browser.js", location.href));
        return Promise.all(list.map(([action, body]) => call(action, body)));
      }, requests);
    } finally {
      await b.close();
    }
  };
  const answers = [];
  for (let i = 0; i < cases.length; i += PER_GAME)
    answers.push(
      ...(await ask(
        cases.slice(i, i + PER_GAME).map(({ action, body }) => [action, body]),
      )),
    );
  let numbers = 0;
  let largest = 0;
  const compare = (got, want, where) => {
    if (typeof want === "number") {
      numbers++;
      assert.equal(typeof got, "number", where);
      if (got !== want) {
        const gap = Math.abs(got - want) / Math.max(1, Math.abs(want));
        largest = Math.max(largest, gap);
        assert.ok(gap <= 1e-5, `${where}: ${got} instead of ${want}`);
      }
    } else if (want && typeof want === "object") {
      assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort(), where);
      for (const key in want) compare(got[key], want[key], `${where}.${key}`);
    } else {
      assert.equal(got, want, where);
    }
  };
  cases.forEach(({ action, answer }, i) => compare(answers[i], answer, `${i}.${action}`));
  console.log(
    `${cases.length} answers, ${numbers} numbers, largest relative difference ${largest}`,
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
