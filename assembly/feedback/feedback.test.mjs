// node --test feedback.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { fakeScript } from "./fake.mjs";

const FIRST = "00000000-0000-4000-8000-000000000001";
const SECOND = "00000000-0000-4000-8000-000000000002";
const comment = (more) => ({
  kind: "comment",
  submission: FIRST,
  game: "ABC2345",
  type: "bug",
  comments: "The timer stopped",
  contact: "",
  language: "ca",
  ...more,
});
const round = (year) => ({
  year,
  proposal: [1],
  votes: [true, true, true, false],
  keep: [],
  at: `${year}`,
  passed: true,
  funded: [1, 7],
});
const world = { temp: 1.8049, emissions: 20, bio: 60.126, mood: 30 };
const game = (more) => ({
  kind: "game",
  submission: FIRST,
  game: "ABC2345",
  comments: "Great",
  group: "acTe",
  contact: "someone",
  language: "all",
  version: "abc",
  started: "2027",
  tables: 4,
  rounds: [2027, 2032, 2037, 2042, 2047].map(round),
  results: Array(6).fill(world),
  cards: { 1: "Rail", 7: "Wind" },
  ...more,
});
const send = (script, data) => script.post(JSON.stringify(data));

describe("the script", () => {
  it("saves a comment", () => {
    const script = fakeScript();
    assert.deepEqual(send(script, comment()), { ok: true });
    const [{ Received, ...row }] = script.read("Comments");
    assert.equal(Received instanceof Date, true);
    assert.deepEqual(row, {
      Game: "ABC2345",
      Type: "bug",
      Comment: "The timer stopped",
      Contact: "",
      Language: "ca",
      Submission: FIRST,
      Suspect: "",
    });
  });
  it("saves a readable game, with the address in its own column only", () => {
    const script = fakeScript();
    assert.deepEqual(send(script, game()), { ok: true });
    const [row] = script.read("Games");
    assert.equal(row["2047"], "✓ 3/4 · #1 Rail, #7 Wind");
    assert.equal(row["Warming °C"], 1.8);
    assert.equal(row["Biodiversity pressure"], 60.13);
    assert.equal(row.Contact, "someone");
    assert.equal("contact" in JSON.parse(row.Data), false);
    assert.deepEqual(JSON.parse(row.Data).rounds, game().rounds);
  });
  it("replaces a submission that is sent again", () => {
    const script = fakeScript();
    send(script, comment());
    send(script, comment({ submission: SECOND }));
    send(script, comment({ comments: "It stopped twice" }));
    assert.deepEqual(
      script.read("Comments").map((row) => row.Comment),
      ["It stopped twice", "The timer stopped"],
    );
  });
  it("never enters a formula", () => {
    const script = fakeScript();
    const formula = '=IMPORTXML("https://example.org")';
    send(script, comment({ comments: formula, contact: "+1" }));
    const [row] = script.read("Comments");
    assert.deepEqual([row.Comment, row.Contact], [formula, "+1"]);
  });
  for (const [name, data, error] of [
    ["an empty comment", comment({ comments: " " }), "Empty comment"],
    ["a long comment", comment({ comments: "x".repeat(5001) }), "Invalid text"],
    ["a wrong code", comment({ game: "ABC" }), "Invalid game code"],
    ["an unknown type", comment({ type: "spam" }), "Invalid type"],
    ["an unknown kind", comment({ kind: "spam" }), "Invalid kind"],
    ["a wrong submission", comment({ submission: "1" }), "Invalid submission"],
    ["a game without a code", game({ game: "" }), "Invalid game code"],
    ["an unfinished game", game({ rounds: [] }), "Unfinished game"],
    ["a wrong result", game({ results: Array(6).fill({}) }), "Invalid result"],
    ["a huge request", comment({ more: "x".repeat(40000) }), "Too long"],
  ])
    it(`rejects ${name}`, () => {
      const script = fakeScript();
      assert.deepEqual(send(script, data), { ok: false, error });
      assert.deepEqual([...script.read("Games"), ...script.read("Comments")], []);
    });
  it("marks what a robot may have sent, and keeps it", () => {
    const script = fakeScript();
    assert.deepEqual(send(script, comment({ extra: "https://spam" })), { ok: true });
    assert.deepEqual(script.read("Comments").map((row) => row.Suspect), ["yes"]);
  });
  it("still saves when the tab is full", () => {
    const script = fakeScript();
    const { rows } = script.sheet("Comments");
    while (rows.length < 1000) rows.push([new Date(), "", "bug", "x", "", "ca", "", ""]);
    assert.deepEqual(send(script, comment()), { ok: true });
    assert.equal(script.read("Comments").at(-1).Comment, "The timer stopped");
  });
  it("deletes old addresses and reports only what is new", () => {
    const script = fakeScript();
    send(script, comment({ contact: "old" }));
    send(script, comment({ contact: "new", submission: SECOND }));
    script.sheet("Comments").rows[1][0] = new Date(Date.now() - 366 * 86400000);
    script.daily();
    script.daily();
    assert.deepEqual(script.read("Comments").map((row) => row.Contact), ["", "new"]);
    assert.deepEqual(script.mails.map((mail) => mail[1]), ["AlmostHalfEarth: 0 games, 2 comments"]);
  });
});

describe("the QR code", () => {
  const code = readFileSync(new URL("../qr.js", import.meta.url), "utf8");
  const qr = vm.runInNewContext(`${code}; qr`, { TextEncoder });
  // scan.swift read this drawing correctly, as well as hundreds of others.
  it("draws an address that was checked with a scanner", () => {
    const drawn = qr.svg("https://almosthalf.earth/feedback/#ABC2345");
    assert.equal(createHash("sha256").update(drawn).digest("hex"), "f7b8b6c20b0b8a4c2e16946a80a1a03f53a669703227808e3f9a0430066f8a89");
  });
  it("refuses an address that does not fit", () => {
    assert.throws(() => qr.svg("x".repeat(43)), /Too long/);
  });
});
