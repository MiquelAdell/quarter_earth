// Runs Code.gs with an imitation of the Google services that it uses.
import { readFileSync } from "node:fs";
import vm from "node:vm";

function fakeSheet() {
  const rows = [];
  let size = 1000;
  // Sheets drops a leading apostrophe and keeps the rest as text.
  const enter = (value) => {
    if (typeof value !== "string") return value;
    if (value.startsWith("'")) return value.slice(1);
    return /^[=+]/.test(value) ? "FORMULA" : value;
  };
  return {
    rows,
    getLastRow: () => rows.length,
    setFrozenRows() {},
    getMaxRows: () => size,
    insertRowsAfter: (_, count) => (size += count),
    getRange(row, column, height = 1, width = 1) {
      if (row + height - 1 > size) throw Error("Outside the grid");
      const range = {
        getValues: () =>
          Array.from({ length: height }, (_, y) =>
            Array.from({ length: width }, (_, x) => rows[row - 1 + y]?.[column - 1 + x] ?? ""),
          ),
        setValues(values) {
          values.forEach((line, y) => {
            rows[row - 1 + y] ??= [];
            line.forEach((value, x) => (rows[row - 1 + y][column - 1 + x] = enter(value)));
          });
          return range;
        },
        clearContent: () => range.setValues([[""]]),
        setFontWeight: () => range,
      };
      return range;
    },
  };
}

export function fakeScript() {
  const sheets = {};
  const mails = [];
  const properties = {};
  const book = {
    getSheetByName: (name) => sheets[name] ?? null,
    insertSheet: (name) => (sheets[name] = fakeSheet()),
    getUrl: () => "https://docs.google.com/spreadsheets/d/test",
  };
  const trigger = { timeBased: () => trigger, everyDays: () => trigger, atHour: () => trigger, create() {} };
  const context = vm.createContext({
    Date,
    SpreadsheetApp: { getActive: () => book, flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (content) => ({ setMimeType: () => content }),
    },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => trigger },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => properties[key] ?? null,
        setProperty: (key, value) => (properties[key] = value),
      }),
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => "owner" }) },
    MailApp: { sendEmail: (...mail) => mails.push(mail) },
  });
  vm.runInContext(readFileSync(new URL("Code.gs", import.meta.url), "utf8"), context);
  context.setup();
  return {
    mails,
    /** The rows of a tab, as objects by column name. */
    read(tab) {
      const [headers, ...rows] = sheets[tab].rows;
      return rows.map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
    },
    sheet: (tab) => sheets[tab],
    post: (contents) => JSON.parse(context.doPost({ postData: { contents } })),
    daily: () => context.daily(),
  };
}
