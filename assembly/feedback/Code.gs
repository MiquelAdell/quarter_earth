/**
 * Receives finished games and comments, and saves them in the spreadsheet that
 * holds this script. README.md explains how to install and update it.
 *
 * Anyone can call it, so every value counts as untrusted text.
 * @OnlyCurrentDoc
 */
const LIMITS = { body: 40000, comments: 5000, line: 200 };
// The privacy note promises 12 months at most, and the check runs once a day.
const KEEP_CONTACT_DAYS = 360;
const TYPES = ["comment", "bug", "suggestion"];
const SUBMISSION = "Submission";
const HEADERS = {
  Games: [
    "Received", "Game", "Group", "Place", "Players", "Comments", "Contact", "Language", "Version",
    "Tables", "Started", "Finished", "2027", "2032", "2037", "2042", "2047",
    "Warming °C", "Emissions Gt", "Biodiversity pressure", "Contentedness",
    SUBMISSION, "Data",
  ],
  Comments: ["Received", "Game", "Type", "Comment", "Contact", "Language", SUBMISSION, "Suspect"],
};

function need(condition, message) {
  if (!condition) throw new Error(message);
}
function text(value, limit) {
  if (value === undefined || value === null) return "";
  need(typeof value === "string" && value.length <= limit, "Invalid text");
  return value.trim();
}
function code(value, required) {
  const game = text(value, 20).toUpperCase();
  need(game ? /^[A-Z0-9]{7}$/.test(game) : !required, "Invalid game code");
  return game;
}
function submissionOf(data) {
  need(/^[0-9a-f-]{36}$/.test(data.submission), "Invalid submission");
  return data.submission;
}
function figure(value) {
  need(typeof value === "number" && isFinite(value), "Invalid result");
  return Math.round(value * 100) / 100;
}

/** "✓ 3/4 · #1 Rail, #7 Wind": the vote and the funded projects. */
function describeRound(round, cards) {
  need(Array.isArray(round.votes) && round.votes.length <= 5, "Invalid votes");
  need(Array.isArray(round.funded) && round.funded.length <= 10, "Invalid projects");
  const yes = round.votes.filter((vote) => vote === true).length;
  const funded = round.funded.map((id) => {
    need(Number.isInteger(id), "Invalid project");
    return `#${id} ${text(cards[id], LIMITS.line)}`.trim();
  });
  return `${round.passed === true ? "✓" : "✗"} ${yes}/${round.votes.length} · ${funded.join(", ") || "—"}`;
}

function gameRow(data, now) {
  const { tables, rounds, results } = data;
  need(tables === 4 || tables === 5, "Invalid tables");
  need(Array.isArray(rounds) && rounds.length === 5, "Unfinished game");
  need(Array.isArray(results) && results.length === 6, "Invalid results");
  need(data.cards && typeof data.cards === "object", "Invalid cards");
  const last = results[5];
  // The address stays out of this column, so that it can be deleted.
  const { kind, submission, contact, ...record } = data;
  return [
    now,
    code(data.game, true),
    text(data.group, LIMITS.line),
    text(data.place, LIMITS.line),
    text(data.players, LIMITS.line),
    text(data.comments, LIMITS.comments),
    text(contact, LIMITS.line),
    text(data.language, 10),
    text(data.version, 40),
    tables,
    text(data.started, 40),
    text(rounds[4].at, 40),
    ...rounds.map((round) => describeRound(round, data.cards)),
    ...["temp", "emissions", "bio", "mood"].map((key) => figure(last[key])),
    submissionOf(data),
    JSON.stringify(record),
  ];
}

function commentRow(data, now) {
  const comment = text(data.comments, LIMITS.comments);
  need(comment, "Empty comment");
  need(TYPES.includes(data.type), "Invalid type");
  return [
    now,
    code(data.game, false),
    data.type,
    comment,
    text(data.contact, LIMITS.line),
    text(data.language, 10),
    submissionOf(data),
    // Only robots should fill in this field, but a browser might too, so the
    // comment is marked and not dropped.
    data.extra ? "yes" : "",
  ];
}

/** The tab and the row for a request. */
function parse(body, now) {
  need(typeof body === "string" && body.length <= LIMITS.body, "Too long");
  const data = JSON.parse(body);
  need(data && typeof data === "object", "Invalid data");
  if (data.kind === "game") return { tab: "Games", row: gameRow(data, now) };
  if (data.kind === "comment") return { tab: "Comments", row: commentRow(data, now) };
  throw new Error("Invalid kind");
}

/** An apostrophe makes a cell plain text, so that nothing runs as a formula. */
function literal(value) {
  return typeof value === "string" && value !== "" ? `'${value}` : value;
}

/** Saves a row. The same submission replaces its earlier row. */
function save(sheet, tab, row) {
  const column = HEADERS[tab].indexOf(SUBMISSION);
  const count = sheet.getLastRow() - 1;
  const known = count > 0 ? sheet.getRange(2, column + 1, count, 1).getValues() : [];
  const at = known.findIndex((cells) => cells[0] === row[column]);
  const line = at < 0 ? count + 2 : at + 2;
  // A new tab has 1,000 rows, and writing below the last one fails.
  if (line > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
  sheet.getRange(line, 1, 1, row.length).setValues([row.map(literal)]);
}

function reply(answer) {
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const entry = parse(event.postData.contents, new Date());
    lock.waitLock(20000);
    save(SpreadsheetApp.getActive().getSheetByName(entry.tab), entry.tab, entry.row);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (error) {
    return reply({ ok: false, error: String(error.message) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return reply({ ok: true, service: "AlmostHalfEarth feedback" });
}

/** Run this once by hand. It creates the tabs and the daily task. */
function setup() {
  const book = SpreadsheetApp.getActive();
  for (const [name, headers] of Object.entries(HEADERS)) {
    const sheet = book.getSheetByName(name) ?? book.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers.map(literal)]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  ScriptApp.getProjectTriggers().forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger("daily").timeBased().everyDays(1).atHour(8).create();
}

function forgetContacts(sheet, tab, now) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return;
  const limit = now.getTime() - KEEP_CONTACT_DAYS * 86400000;
  const column = HEADERS[tab].indexOf("Contact") + 1;
  sheet
    .getRange(2, 1, count, 1)
    .getValues()
    .forEach(([received], i) => {
      if (received instanceof Date && received.getTime() < limit)
        sheet.getRange(i + 2, column).clearContent();
    });
}

/**
 * Deletes old addresses and sends one email if something arrived since the last
 * one. A single daily message also keeps junk from filling the inbox.
 */
function daily() {
  const now = new Date();
  const book = SpreadsheetApp.getActive();
  const properties = PropertiesService.getScriptProperties();
  const since = Number(properties.getProperty("reported") ?? 0);
  const counts = Object.keys(HEADERS).map((tab) => {
    const sheet = book.getSheetByName(tab);
    forgetContacts(sheet, tab, now);
    const count = sheet.getLastRow() - 1;
    const dates = count > 0 ? sheet.getRange(2, 1, count, 1).getValues() : [];
    return dates.filter(([d]) => d instanceof Date && d.getTime() > since && d <= now).length;
  });
  if (counts.some(Boolean))
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      `AlmostHalfEarth: ${counts[0]} games, ${counts[1]} comments`,
      `New since the last message. Read them here:\n${book.getUrl()}`,
    );
  properties.setProperty("reported", String(now.getTime()));
}
