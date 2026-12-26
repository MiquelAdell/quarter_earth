//! Steps one assembly world from a web worker, which supplies the temperature.
mod assembly;
#[allow(dead_code)]
#[path = "../../../../game/src/consts.rs"]
mod consts;

use wasm_bindgen::prelude::*;

#[wasm_bindgen(js_name = startYear)]
pub fn start_year() -> usize {
    assembly::START_YEAR
}

#[wasm_bindgen(js_name = endYear)]
pub fn end_year() -> usize {
    assembly::END_YEAR
}

#[wasm_bindgen(js_name = cycleYears)]
pub fn cycle_years() -> usize {
    assembly::CYCLE_YEARS
}

#[wasm_bindgen]
pub struct Assembly(assembly::Assembly);

#[wasm_bindgen]
impl Assembly {
    /// `schedule` maps commissioning years to effects, as JSON.
    #[wasm_bindgen(constructor)]
    pub fn new(schedule: &str) -> Result<Assembly, JsError> {
        let schedule = serde_json::from_str(schedule)?;
        Ok(Self(assembly::Assembly::new(schedule)))
    }

    #[wasm_bindgen(getter)]
    pub fn year(&self) -> usize {
        self.0.year()
    }

    /// CO₂, CH₄ and N₂O of the current year, in Hector's units.
    pub fn emissions(&self) -> Vec<f64> {
        self.0.emissions().to_vec()
    }

    pub fn step(&mut self, temperature: f32) {
        self.0.step(temperature);
    }

    /// Ends a five-year cycle and returns its indicators as JSON.
    #[wasm_bindgen(js_name = finishCycle)]
    pub fn finish_cycle(&mut self) -> String {
        self.0.finish_cycle().to_string()
    }
}
