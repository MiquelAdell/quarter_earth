// Runs complete worlds, one at a time. The pool sends the two compiled modules
// first and then one schedule per message.
import initHector from "../../game/assets/js/hector/init.js";
import config from "../../game/assets/hector/config.json";
import defaults from "../../game/assets/hector/rcp26.default_emissions.json";
import scenario from "../../game/assets/hector/rcp26.to_2050.json";
import initEngine, {
  Assembly,
  cycleYears,
  endYear,
  startYear,
} from "./engine/pkg/assembly_engine.js";

const OUTPUT = "temperature.Tgav";
const OUTPUTS = { [OUTPUT]: { component: "temperature", variable: "Tgav" } };

let hectorModule;

// A Hector instance continues from its previous state, so each year needs a new
// one. Only the compiled module is shared.
async function temperature(emissions, year) {
  const hector = await new Promise((resolve, reject) => {
    const instantiateWasm = (imports, receive) => {
      WebAssembly.instantiate(hectorModule, imports)
        .then((instance) => receive(instance))
        .catch(reject);
      return {};
    };
    initHector(config, OUTPUTS, { instantiateWasm }).then(resolve, reject);
  });
  // Hector reports its own errors to the console and returns nothing.
  const value = hector
    .run(year, { startYear: scenario.startYear, data: emissions })
    ?.[OUTPUT].at(-1);
  if (!Number.isFinite(value)) throw Error(`No temperature for ${year}`);
  return value;
}

async function simulate(schedule) {
  const world = new Assembly(JSON.stringify(schedule));
  try {
    const known = startYear() - scenario.startYear;
    const emissions = Object.fromEntries(
      Object.keys(defaults).map((source) => [
        source,
        scenario.data[source].slice(0, known),
      ]),
    );
    const rows = [];
    while (world.year < endYear()) {
      for (let i = 0; i < cycleYears(); i++) {
        const [co2, ch4, n2o] = world.emissions();
        const year = {
          ...defaults,
          ffi_emissions: co2,
          CH4_emissions: ch4,
          N2O_emissions: n2o,
        };
        for (const source in emissions) emissions[source].push(year[source]);
        world.step(await temperature(emissions, world.year + 1));
      }
      rows.push(JSON.parse(world.finishCycle()));
    }
    return rows;
  } finally {
    world.free();
  }
}

let ready;
self.onmessage = async ({ data }) => {
  if (data.modules) {
    hectorModule = data.modules.hector;
    ready = initEngine({ module_or_path: data.modules.engine });
    // The next message reports a failure.
    ready.catch(() => {});
    return;
  }
  try {
    await ready;
    self.postMessage({ rows: await simulate(data.schedule) });
  } catch (e) {
    self.postMessage({ error: String(e?.message ?? e) });
  }
};
