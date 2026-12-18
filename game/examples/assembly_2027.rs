//! Offline batch adapter. Each stdin line maps commissioning years to effects.
#[path = "../src/climate.rs"]
mod climate;
#[allow(dead_code)]
#[path = "../src/consts.rs"]
mod consts;
use climate::{Climate, EmissionsData};
use hes_engine::{Effect, Flag, Output, Resource, State, World, WorldVariable};
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashMap};
use std::io::{self, BufRead};
fn get_emissions(state: &State) -> HashMap<&'static str, f64> {
    let emissions_factor = (consts::MAX_EMISSIONS / state.emissions.as_gtco2eq().abs()).min(1.0);
    let (co2, ch4, n2o) = state.emissions.for_hector();
    let mut emissions = HashMap::default();
    emissions.insert("ffi_emissions", (co2 * emissions_factor) as f64);
    emissions.insert("CH4_emissions", (ch4 * emissions_factor) as f64);
    emissions.insert("N2O_emissions", (n2o * emissions_factor) as f64);
    emissions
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
fn run(schedule: BTreeMap<usize, Vec<Effect>>, screening: &[f32]) -> Vec<Value> {
    let mut state = State::new(World::workshop());
    state.flags.push(Flag::ParliamentSuspended);
    let mut history: EmissionsData = Default::default();
    let mut rows = vec![];
    let mut biodiversity_delta = 0.;
    while state.world.year < 2052 {
        let mut climate = screening.is_empty().then(|| Climate::new(2022));
        if !history.is_empty() {
            climate
                .as_mut()
                .unwrap()
                .set_emissions_data(std::mem::take(&mut history));
        }
        for _ in 0..5 {
            let next = state.world.year + 1;
            let temp = if let Some(c) = climate.as_mut() {
                c.add_emissions(get_emissions(&state));
                c.tgav(next).expect("native climate")
            } else {
                screening[next - 2022]
            };
            // Match workshop policy activation before the final production step.
            if let Some(effects) = schedule.get(&next) {
                // Region energy demand is ignored by State::update_demand.
                // Apply the same additive percentage to actual production orders.
                for effect in effects {
                    match effect {
                        Effect::Demand(output @ (Output::Electricity | Output::Fuel), delta) => {
                            state.output_demand.factor[*output] += *delta
                        }
                        Effect::WorldVariable(WorldVariable::ExtinctionRate, delta) => {
                            biodiversity_delta += *delta
                        }
                        _ => effect.apply(&mut state, None),
                    }
                }
            }
            state.step_year(temp);
            // The engine rebuilds this index annually without byproduct modifiers.
            state.world.extinction_rate += biodiversity_delta;
        }
        if let Some(c) = climate {
            history = c.emissions_data();
        }
        rows.push(report(&state));
        state.finish_cycle();
        let _ = state.check_requests();
    }
    rows
}
fn main() {
    // A fixed trajectory is only for high-volume stress tests, never live games.
    let screening: Vec<f32> = std::env::args()
        .nth(1)
        .map(|p| {
            std::fs::read_to_string(p)
                .unwrap()
                .lines()
                .skip(1)
                .map(|line| line.split(',').nth(1).unwrap().parse().unwrap())
                .collect()
        })
        .unwrap_or_default();
    for line in io::stdin().lock().lines().map_while(Result::ok) {
        let schedule = serde_json::from_str(&line).expect("effect schedule");
        println!("{}", json!(run(schedule, &screening)));
    }
}
