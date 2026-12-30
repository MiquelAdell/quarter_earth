//! One assembly world, stepped a year at a time. The caller supplies the
//! temperature, because native and browser builds reach Hector differently.
use crate::consts;
use hes_engine::{Effect, Flag, Output, Resource, State, World, WorldVariable};
use serde_json::{Value, json};
use std::collections::BTreeMap;

pub const START_YEAR: usize = 2022;
pub const END_YEAR: usize = 2052;
pub const CYCLE_YEARS: usize = 5;

/// Effects by the year in which they come into operation.
pub type Schedule = BTreeMap<usize, Vec<Effect>>;

/// Changes in the world's electricity since 2022, in shares of 5%. They bring
/// the mix of 2027 to Ember's figures for 2025: solar 8.7%, wind 8.5%, gas 21.8%.
const PROGRESS: &str = r#"{
    "2024": [{"TransferMixShare": ["31cbb42e-f7a4-4e07-9a02-9f2fe2669a4b", "17845046-c2c9-4862-88dd-abe0964e54e8", 1]}],
    "2025": [{"TransferMixShare": ["a889227c-784e-4b7d-8d13-93cab8ffde4a", "92b188fc-1461-4ea0-9aef-7f38eab7a76d", 1]}]
}"#;

pub struct Assembly {
    state: State,
    schedule: Schedule,
    biodiversity_delta: f32,
}

impl Assembly {
    pub fn new(mut schedule: Schedule) -> Self {
        let progress: Schedule = serde_json::from_str(PROGRESS).expect("progress since 2022");
        for (year, effects) in progress {
            schedule.entry(year).or_default().splice(0..0, effects);
        }
        let mut state = State::new(World::workshop());
        state.flags.push(Flag::ParliamentSuspended);
        state.flags.push(Flag::SharedShortages);
        Self {
            state,
            schedule,
            biodiversity_delta: 0.,
        }
    }

    pub fn year(&self) -> usize {
        self.state.world.year
    }

    /// CO₂, CH₄ and N₂O of the current year, in Hector's units.
    pub fn emissions(&self) -> [f64; 3] {
        let emissions = &self.state.emissions;
        let factor = (consts::MAX_EMISSIONS / emissions.as_gtco2eq().abs()).min(1.0);
        let (co2, ch4, n2o) = emissions.for_hector();
        [co2, ch4, n2o].map(|gas| (gas * factor) as f64)
    }

    /// Advances one year. `temperature` is Hector's value for the next year.
    pub fn step(&mut self, temperature: f32) {
        let state = &mut self.state;
        // Match workshop policy activation before the final production step.
        if let Some(effects) = self.schedule.get(&(state.world.year + 1)) {
            // Region energy demand is ignored by State::update_demand.
            // Apply the same additive percentage to actual production orders.
            for effect in effects {
                match effect {
                    Effect::Demand(output @ (Output::Electricity | Output::Fuel), delta) => {
                        state.output_demand.factor[*output] += *delta
                    }
                    Effect::WorldVariable(WorldVariable::ExtinctionRate, delta) => {
                        self.biodiversity_delta += *delta
                    }
                    _ => effect.apply(state, None),
                }
            }
        }
        state.step_year(temperature);
        // The engine rebuilds this index annually without byproduct modifiers.
        state.world.extinction_rate += self.biodiversity_delta;
    }

    /// Reports the indicators, then closes the five-year cycle.
    pub fn finish_cycle(&mut self) -> Value {
        let row = report(&self.state);
        self.state.finish_cycle();
        let _ = self.state.check_requests();
        row
    }
}

fn report(s: &State) -> Value {
    let p = s.produced.total();
    let d = s.output_demand.total();
    let pct = |n: f32, d: f32| if d > 0. { 100. * n / d } else { 100. };
    let regions: Vec<_> = s
        .world
        .regions
        .iter()
        .map(|r| json!([r.name, r.outlook, r.population]))
        .collect();
    json!({
        "year":s.world.year,"temp":s.world.temperature,"bio":s.world.extinction_rate,
        "emissions":s.emissions.as_gtco2eq(),"mood":s.outlook(),
        "food":pct(p.plant_calories+p.animal_calories,d.plant_calories+d.animal_calories),
        "power":pct(p.electricity,d.electricity),"fuel":pct(p.fuel,d.fuel),
        "land":pct(s.resource_demand.of(Resource::Land),s.world.starting_resources.land)+100.*s.protected_land,
        "water":pct(s.resource_demand.of(Resource::Water),s.resources.available.water),
        "regions":regions,"electricity":p.electricity,"demand":d.electricity,
        "fuelDemand":d.fuel,"animal":d.animal_calories,"plant":d.plant_calories
    })
}
