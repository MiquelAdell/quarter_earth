// node --test assembly/web/*.test.mjs
// Compares rules.js with server.py on cases that Python writes on each run.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { before, test } from "node:test";
import { createRules, round } from "./rules.js";

const read = (name) =>
  JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const rules = createRules(
  read("../cards.json"),
  read("../mandates.json").regions,
);
const plain = (value) => JSON.parse(JSON.stringify(value));

let rounding;
const cases = [];
before(async () => {
  const script = new URL("fixtures.py", import.meta.url).pathname;
  const python = spawn("python3", [script], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const ended = new Promise((resolve) => python.on("close", resolve));
  for await (const line of createInterface({ input: python.stdout })) {
    const item = JSON.parse(line);
    if (item.rounding) rounding = item.rounding;
    else cases.push(item);
  }
  assert.equal(await ended, 0);
});

async function answer({ kind, data, worlds }) {
  const model = async (enacted) => {
    const rows = worlds[JSON.stringify(enacted)];
    // Python never asked for this world.
    assert.ok(rows, `Unexpected world ${JSON.stringify(enacted)}`);
    return rows;
  };
  try {
    return { result: plain(await rules[kind](plain(data), model)) };
  } catch (e) {
    if (e instanceof assert.AssertionError) throw e;
    return { error: e.message };
  }
}

for (const [kind, least] of [
  ["session", 1000],
  ["effects", 1000],
  ["recap", 200],
  ["preview", 1000],
])
  test(`${kind} gives the same answers and errors as the server`, async () => {
    const seen = { result: 0, errors: new Map() };
    for (const item of cases.filter((c) => c.kind === kind)) {
      const got = await answer(item);
      const input = JSON.stringify(item.data);
      if ("result" in item) {
        assert.deepEqual(got, { result: item.result }, input);
        // The screens list indicators in this order.
        assert.equal(JSON.stringify(got.result), JSON.stringify(sameOrder(got.result, item.result)), input);
        seen.result++;
      } else {
        assert.ok("error" in got, `Accepted: ${input}`);
        if (item.error !== null) assert.equal(got.error, item.error, input);
        const message = item.error ?? "(Python error)";
        seen.errors.set(message, (seen.errors.get(message) ?? 0) + 1);
      }
    }
    console.log(kind, seen);
    assert.ok(seen.result > least);
  });

// `ours` with the keys of `now` and `goals` in Python's order.
function sameOrder(ours, theirs) {
  if (Array.isArray(ours)) return ours.map((v, i) => sameOrder(v, theirs[i]));
  if (ours === null || typeof ours !== "object") return ours;
  const ordered = ["online", "goals", "now"];
  return Object.fromEntries(
    Object.keys(ours).map((key) => [
      key,
      ordered.includes(key) && !Array.isArray(ours[key]) && typeof ours[key] === "object"
        ? Object.fromEntries(Object.keys(theirs[key]).map((k) => [k, ours[key][k]]))
        : sameOrder(ours[key], theirs[key]),
    ]),
  );
}

test("round matches Python", () => {
  for (const [value, digits, expected] of rounding)
    assert.equal(round(value, digits), expected, `${value} to ${digits}`);
});
