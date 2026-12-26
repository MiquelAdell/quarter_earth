//! Offline batch adapter. Each stdin line maps commissioning years to effects.
#[path = "../src/climate.rs"]
mod climate;
#[allow(dead_code)]
#[path = "../src/consts.rs"]
mod consts;
// The browser build steps the same world. See assembly/web.
#[path = "../../assembly/web/engine/src/assembly.rs"]
mod assembly;
use assembly::{Assembly, CYCLE_YEARS, END_YEAR, START_YEAR, Schedule};
use climate::{Climate, EmissionsData};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::io::{self, BufRead};
fn run(schedule: Schedule, screening: &[f32]) -> Vec<Value> {
    let mut world = Assembly::new(schedule);
    let mut history: EmissionsData = Default::default();
    let mut rows = vec![];
    while world.year() < END_YEAR {
        let mut climate = screening.is_empty().then(|| Climate::new(START_YEAR));
        if !history.is_empty() {
            climate
                .as_mut()
                .unwrap()
                .set_emissions_data(std::mem::take(&mut history));
        }
        for _ in 0..CYCLE_YEARS {
            let next = world.year() + 1;
            let temp = if let Some(c) = climate.as_mut() {
                let [co2, ch4, n2o] = world.emissions();
                c.add_emissions(HashMap::from([
                    ("ffi_emissions", co2),
                    ("CH4_emissions", ch4),
                    ("N2O_emissions", n2o),
                ]));
                c.tgav(next).expect("native climate")
            } else {
                screening[next - START_YEAR]
            };
            world.step(temp);
        }
        if let Some(c) = climate {
            history = c.emissions_data();
        }
        rows.push(world.finish_cycle());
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
