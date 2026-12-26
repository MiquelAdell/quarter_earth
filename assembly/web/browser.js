// Answers the requests of the interface without a server.
import cards from "../cards.json";
import mandates from "../mandates.json";
import { createPool, remember } from "./pool.js";
import { createRules } from "./rules.js";

const MAX_WORKERS = 4;
const CACHED_WORLDS = 128;
// A world takes about two seconds on a recent laptop.
const TIMEOUT_MS = 90000;

const load = async (name) => {
  const response = await fetch(new URL(name, import.meta.url));
  if (!response.ok) throw Error(`${name}: ${response.status}`);
  return WebAssembly.compile(await response.arrayBuffer());
};
// Compiled once, so that later rounds need no connection.
let loading;
const modules = () =>
  (loading ??= Promise.all([load("engine.wasm"), load("hector.wasm")])
    .then(([engine, hector]) => ({ engine, hector }))
    .catch((e) => {
      loading = null;
      throw e;
    }));

let compiled;
const pool = createPool({
  // Leave one core for the interface.
  size: Math.max(1, Math.min(MAX_WORKERS, (navigator.hardwareConcurrency || 2) - 1)),
  timeout: TIMEOUT_MS,
  spawn() {
    const worker = new Worker(new URL("worker.js", import.meta.url), {
      type: "module",
    });
    worker.postMessage({ modules: compiled });
    return worker;
  },
});

const rules = createRules(cards, mandates.regions);
const model = remember(async (enacted) => {
  compiled = await modules();
  return pool(rules.schedule(enacted));
}, CACHED_WORLDS);

const ACTIONS = {
  state: (data) => rules.session(data, model),
  effects: (data) => rules.effects(data, model),
  recap: (data) => rules.recap(data, model),
  preview: rules.preview,
};
const copy = (value) => JSON.parse(JSON.stringify(value));

// Copies both ways, as a request over the network would. The interface edits
// its session, and the cached worlds must not change.
export async function call(action, body) {
  return copy(await ACTIONS[action](copy(body)));
}

// Every game needs the world without projects, so have it ready.
model([]).catch(() => {});
