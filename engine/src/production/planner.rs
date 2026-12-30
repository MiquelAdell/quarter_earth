use std::{
    collections::BTreeMap,
    ops::{Index, IndexMut},
};

use super::processes::Process;
use crate::{byproducts, feedstocks, kinds::*, resources};

#[derive(Debug)]
pub struct ProductionOrder<'a> {
    pub process: &'a Process,
    pub amount: f32,
}

/// Returns a value in `[0.0, 1.0]` to score the efficiency of resource
/// usage for a process. `1.0` means the most efficient.
///
/// * Pressure is the overall demand for the resource over
///   the total available amount of the resource.
/// * Relative intensity is the relative intensity of this process
///   for that resource compared to the most intensive process.
///
/// The idea here is that higher pressure on a resource means
/// that lower-intensity usages will be valued more.
fn efficiency_score(pressure: f32, relative_intensity: f32) -> f32 {
    let val = (1. / (relative_intensity + 1.)).powf(pressure);
    (val - 0.5) / 0.5
}

fn resource_score(
    required: &ResourceMap,
    demand: &ResourceMap,
    available: &ResourceMap,
    max_intensity: &ResourceMap,
) -> f32 {
    let pressure = *demand / *available;
    let rel_intensity = *required / *max_intensity;
    required
        .items()
        .into_iter()
        .map(|(k, v)| {
            // If this doesn't use this resource that's
            // an +infinite score.
            if v == 0. || max_intensity[k] == 0. {
                f32::INFINITY
            } else {
                efficiency_score(pressure[k], rel_intensity[k])
            }
        })
        // Take the worst score as the overall score.
        .fold(f32::INFINITY, |a, b| a.min(b))
}

fn feedstock_score(required: f32, demand: f32, available: f32, max_intensity: f32) -> f32 {
    if required == 0. {
        f32::INFINITY
    } else {
        efficiency_score(demand / available, required / max_intensity)
    }
}

/// Rank production orders according to efficiency.
/// That is we prioritize by lowest-intensity in terms
/// of feedstock and resource usage.
fn rank_orders(
    orders: &[ProductionOrder],
    indices: &mut [usize],
    demand: (&ResourceMap, &FeedstockMap),
    resources: &ResourceMap,
    feedstocks: &FeedstockMap,
) {
    let mut resource_scores = vec![];
    let mut feedstock_scores = vec![];
    let mut scores: BTreeMap<usize, (f32, f32)> = BTreeMap::default();

    let mut max_intensity = resources!();
    for i in indices.iter() {
        let process = orders[*i].process;
        let resources = process.adj_resources();
        for (k, val) in max_intensity.items_mut() {
            *val = val.max(resources[k]);
        }
    }
    let mut max_intensity_fs = feedstocks!();
    for i in indices.iter() {
        let process = orders[*i].process;
        let feedstock = process.adj_feedstock_amount();
        max_intensity_fs[process.feedstock.0] =
            max_intensity_fs[process.feedstock.0].max(feedstock);
    }

    for i in indices.iter() {
        let process = orders[*i].process;

        let r = process.adj_resources();
        let resource_score = resource_score(&r, resources, demand.0, &max_intensity);
        resource_scores.push(resource_score);

        let f = process.adj_feedstock_amount();
        let fs = process.feedstock.0;
        let feedstock_score =
            feedstock_score(f, demand.1[fs], feedstocks[fs], max_intensity_fs[fs]);
        feedstock_scores.push(feedstock_score);

        scores.insert(*i, (resource_score, feedstock_score));
    }

    let max_resource_score = resource_scores
        .iter()
        .fold(-f32::INFINITY, |a, &b| a.max(b));
    let max_feedstock_score = feedstock_scores
        .iter()
        .fold(-f32::INFINITY, |a, &b| a.max(b));

    // Sort so that the best (lowest) scoring are at the end
    indices.sort_by_cached_key(|i| {
        let (r, f) = scores.get(i).unwrap();
        let resource_score = r / max_resource_score;
        let feedstock_score = f / max_feedstock_score;
        let score = feedstock_score.min(resource_score);

        // Hacky
        (score * 1e6).round() as isize
    });
}

fn produce_amount(
    order: &ProductionOrder,
    available_resources: &mut ResourceMap,
    available_feedstocks: &mut FeedstockMap,
    produced_byproducts: &mut ByproductMap,
) -> f32 {
    let byproducts = order.process.adj_byproducts();
    let feedstock = order.process.feedstock.0;
    let feedstock_amount = order.process.adj_feedstock_amount();
    let resources = order.process.adj_resources();

    let feedstock_max = match feedstock {
        Feedstock::Other | Feedstock::Soil => order.amount,
        _ => available_feedstocks[feedstock] / feedstock_amount,
    };
    let resource_max = resources
        .items()
        .into_iter()
        .map(|(k, v)| available_resources[k] / v)
        .fold(f32::INFINITY, |a, b| a.min(b));

    let amount_produced = order.amount.min(feedstock_max.min(resource_max)).max(0.);

    for (k, v) in resources.items() {
        available_resources[k] = (available_resources[k] - v * amount_produced).max(0.);
    }
    for (k, v) in byproducts.items() {
        produced_byproducts[k] += v * amount_produced;
    }
    available_feedstocks[feedstock] -= feedstock_amount * amount_produced;

    amount_produced
}

#[derive(Default)]
struct Outputs {
    fuel: Vec<usize>,
    electricity: Vec<usize>,
    plant_calories: Vec<usize>,
    animal_calories: Vec<usize>,
}
impl Outputs {
    pub fn values(&self) -> [&[usize]; 4] {
        [
            &self.fuel,
            &self.electricity,
            &self.plant_calories,
            &self.animal_calories,
        ]
    }

    pub fn items_mut(&mut self) -> [(Output, &mut Vec<usize>); 4] {
        [
            (Output::Fuel, &mut self.fuel),
            (Output::Electricity, &mut self.electricity),
            (Output::PlantCalories, &mut self.plant_calories),
            (Output::AnimalCalories, &mut self.animal_calories),
        ]
    }
}
impl Index<Output> for Outputs {
    type Output = Vec<usize>;
    fn index(&self, index: Output) -> &Self::Output {
        match index {
            Output::Fuel => &self.fuel,
            Output::Electricity => &self.electricity,
            Output::PlantCalories => &self.plant_calories,
            Output::AnimalCalories => &self.animal_calories,
        }
    }
}
impl IndexMut<Output> for Outputs {
    fn index_mut(&mut self, index: Output) -> &mut Self::Output {
        match index {
            Output::Fuel => &mut self.fuel,
            Output::Electricity => &mut self.electricity,
            Output::PlantCalories => &mut self.plant_calories,
            Output::AnimalCalories => &mut self.animal_calories,
        }
    }
}

pub fn calculate_production(
    orders: &[ProductionOrder],
    demand: (&ResourceMap, &FeedstockMap),
    starting_resources: &ResourceMap,
    starting_feedstocks: &FeedstockMap,
) -> (Vec<f32>, ResourceMap, FeedstockMap, ByproductMap) {
    let mut resources = *starting_resources;
    let mut feedstocks = *starting_feedstocks;
    let mut produced_byproducts: ByproductMap = byproducts!();
    let mut produced = vec![0.; orders.len()];

    let mut orders_by_output: Outputs = Outputs::default();
    for (i, order) in orders.iter().enumerate() {
        orders_by_output[order.process.output].push(i);
    }

    let mut continue_production = true;
    while continue_production {
        for (_, order_idxs) in orders_by_output.items_mut() {
            if order_idxs.is_empty() {
                continue;
            }

            rank_orders(orders, order_idxs, demand, &resources, &feedstocks);

            // Ok to unwrap b/c we check if `orders` is empty
            let mut order_idx = order_idxs.pop().unwrap();

            // Orders with nothing to produce (0 mix share, locked or retired
            // processes) must not use up this output's turn. Otherwise, when
            // a resource is scarce, a real process of the same output is
            // served only after other outputs have exhausted the resource.
            // Their `produced` entry stays 0. AlmostHalfEarth change; upstream
            // Half-Earth Socialism lets them consume the turn.
            while orders[order_idx].amount <= 0. {
                match order_idxs.pop() {
                    Some(next) => order_idx = next,
                    None => break,
                }
            }

            let amount = produce_amount(
                &orders[order_idx],
                &mut resources,
                &mut feedstocks,
                &mut produced_byproducts,
            );

            produced[order_idx] = amount;
        }
        continue_production = !orders_by_output.values().iter().all(|idxs| idxs.is_empty());
    }

    let consumed_resources = *starting_resources - resources;
    let consumed_feedstocks = *starting_feedstocks - feedstocks;
    (
        produced,
        consumed_resources,
        consumed_feedstocks,
        produced_byproducts,
    )
}

/// Share a shortage of land or water equally. Each order keeps the smallest
/// fraction that is available of the scarce resources it uses, so that no
/// output loses everything because its processes come last.
/// Orders stay as they are when there is enough.
pub fn share_shortages<'a>(
    orders: Vec<ProductionOrder<'a>>,
    available: &ResourceMap,
) -> Vec<ProductionOrder<'a>> {
    let (required, _) = calculate_required(&orders);
    let shares: Vec<(Resource, f32)> = [Resource::Land, Resource::Water]
        .into_iter()
        .filter(|k| required[*k] > available[*k])
        .map(|k| (k, available[k].max(0.) / required[k]))
        .collect();
    orders
        .into_iter()
        .map(|order| {
            let used = order.process.adj_resources();
            let share = shares
                .iter()
                .filter(|(k, _)| used[*k] > 0.)
                .fold(1., |least: f32, (_, share)| least.min(*share));
            ProductionOrder {
                amount: order.amount * share,
                ..order
            }
        })
        .collect()
}

/// Calculate the total required resources to completely
/// meet the demand of the provided production orders.
pub fn calculate_required(orders: &[ProductionOrder]) -> (ResourceMap, FeedstockMap) {
    let mut resources = resources!();
    let mut feedstocks = feedstocks!();
    for order in orders {
        // Use the adjusted values, as `produce_amount` does, so that a change
        // in a process's yield changes the land, water and energy it needs.
        // AlmostHalfEarth change; upstream uses the unmodified values.
        let feedstock = order.process.feedstock.0;
        feedstocks[feedstock] += order.process.adj_feedstock_amount() * order.amount;
        resources += order.process.adj_resources() * order.amount;
        // println!("{:?}", order.process.name);
        // println!("  Electricity: {:?}TWh", order.process.resources.electricity * order.amount * 1e-9);
        // println!("  Fuel: {:?}TWh", order.process.resources.fuel * order.amount * 1e-9);
    }
    (resources, feedstocks)
}

#[cfg(test)]
mod test {
    use super::*;
    use crate::{
        Id,
        kinds::{Feedstock, Output},
        outputs,
    };

    fn gen_processes() -> Vec<Process> {
        vec![
            Process {
                id: Id::new_v4(),
                name: "Test Process A".into(),
                mix_share: 10,
                output: Output::Fuel,
                resources: resources!(water: 1.),
                feedstock: (Feedstock::Oil, 1.),
                ..Default::default()
            },
            Process {
                id: Id::new_v4(),
                name: "Test Process B".into(),
                mix_share: 10,
                output: Output::Fuel,
                resources: resources!(water: 1.),
                feedstock: (Feedstock::Oil, 1.),
                ..Default::default()
            },
            Process {
                id: Id::new_v4(),
                name: "Test Process C".into(),
                mix_share: 20,
                output: Output::Electricity,
                resources: resources!(water: 1.),
                feedstock: (Feedstock::Coal, 1.),
                ..Default::default()
            },
        ]
    }

    // #[test]
    // fn test_calculate_production_with_resource_limits() {
    //     let processes = gen_processes();
    //     let demand = outputs!(fuel: 100., electricity: 100.);
    //     let orders: Vec<ProductionOrder> = processes
    //         .iter()
    //         .map(|p| p.production_order(&demand))
    //         .collect();
    //
    //     let resources = resources!(water: 80.);
    //     let feedstocks = feedstocks!(oil: 100., coal: 100.);
    //     let (produced, consumed_r, consumed_f, _byproducts) =
    //         calculate_production(
    //             &orders,
    //             &resources,
    //             &feedstocks,
    //         );
    //
    //     let expected = [0., 50., 30.];
    //
    //     assert!(produced.len() == expected.len());
    //     assert!(produced.iter().zip(expected).all(
    //         |(x1, x2)| approx_eq!(f32, *x1, x2, epsilon = 1e-2)
    //     ));
    //
    //     let expected = resources!(
    //         water: 80.
    //     );
    //     assert_eq!(consumed_r, expected);
    //
    //     let expected = feedstocks!(
    //         oil: 50.,
    //         coal: 30.
    //     );
    //     assert_eq!(consumed_f, expected);
    //
    //     // Should not have created enough to meet total demand
    //     assert!(produced.iter().sum::<f32>() < 200.);
    // }

    /// An idle electricity process (0 mix share, so a 0-amount order) that
    /// ranks first, a real electricity process, and a land-hungry livestock
    /// process. All use land; `Feedstock::Other` keeps feedstock out of it.
    fn gen_land_competition() -> (Vec<Process>, OutputMap) {
        let process = |name: &str, mix_share, output, land, co2| Process {
            id: Id::new_v4(),
            name: name.into(),
            mix_share,
            output,
            resources: resources!(land: land),
            byproducts: byproducts!(co2: co2),
            feedstock: (Feedstock::Other, 0.),
            ..Default::default()
        };
        let processes = vec![
            // Lowest land intensity, so it ranks first for electricity.
            process("Idle Power", 0, Output::Electricity, 0.001, 0.),
            process("Real Power", 2, Output::Electricity, 1., 2.),
            process("Livestock", 20, Output::AnimalCalories, 1., 3.),
        ];
        let demand = outputs!(electricity: 100., animal_calories: 100.);
        (processes, demand)
    }

    fn run_land_competition(land: f32) -> (Vec<f32>, ResourceMap, ByproductMap) {
        let (processes, demand) = gen_land_competition();
        let orders: Vec<ProductionOrder> = processes
            .iter()
            .map(|p| p.production_order(&demand))
            .collect();
        assert_eq!(
            orders.iter().map(|o| o.amount).collect::<Vec<_>>(),
            vec![0., 10., 100.]
        );
        let (required_r, required_f) = calculate_required(&orders);
        let (produced, consumed_r, _consumed_f, byproducts) = calculate_production(
            &orders,
            (&required_r, &required_f),
            &resources!(land: land),
            &feedstocks!(),
        );
        (produced, consumed_r, byproducts)
    }

    #[test]
    fn test_zero_amount_order_does_not_use_up_a_turn_when_land_is_scarce() {
        // Land (50) is less than required (110). Previously the idle
        // process took electricity's first turn, livestock then took all
        // 50 land, and Real Power produced 0.
        let (produced, consumed_r, byproducts) = run_land_competition(50.);
        assert_eq!(produced, vec![0., 10., 40.]);
        assert_eq!(consumed_r, resources!(land: 50.));
        assert_eq!(byproducts, byproducts!(co2: 140.));
    }

    #[test]
    fn test_zero_amount_order_skip_is_identical_when_land_is_plentiful() {
        // Every order is met in full, before and after the change.
        let (produced, consumed_r, byproducts) = run_land_competition(1000.);
        assert_eq!(produced, vec![0., 10., 100.]);
        assert_eq!(consumed_r, resources!(land: 110.));
        assert_eq!(byproducts, byproducts!(co2: 320.));
    }

    /// Two outputs on land, one of them last in line, and one that uses none.
    fn gen_shared_land() -> (Vec<Process>, OutputMap) {
        let process = |name: &str, output, land, water| Process {
            id: Id::new_v4(),
            name: name.into(),
            mix_share: 20,
            output,
            resources: resources!(land: land, water: water),
            feedstock: (Feedstock::Other, 0.),
            ..Default::default()
        };
        let processes = vec![
            process("Landless Power", Output::Electricity, 0., 1.),
            process("Crops", Output::PlantCalories, 1., 1.),
            process("Livestock", Output::AnimalCalories, 3., 0.),
        ];
        let demand = outputs!(electricity: 100., plant_calories: 100., animal_calories: 100.);
        (processes, demand)
    }

    fn shared_amounts(available: ResourceMap) -> Vec<f32> {
        let (processes, demand) = gen_shared_land();
        let orders = processes
            .iter()
            .map(|p| p.production_order(&demand))
            .collect();
        share_shortages(orders, &available)
            .iter()
            .map(|o| o.amount)
            .collect()
    }

    #[test]
    fn test_shared_shortages_leave_orders_alone_when_there_is_enough() {
        // Needs exactly 400 land and 200 water.
        assert_eq!(
            shared_amounts(resources!(land: 400., water: 200.)),
            vec![100., 100., 100.]
        );
    }

    #[test]
    fn test_shared_shortages_cut_every_user_of_land_equally() {
        assert_eq!(
            shared_amounts(resources!(land: 300., water: 200.)),
            vec![100., 75., 75.]
        );
    }

    #[test]
    fn test_shared_shortages_apply_the_scarcest_resource_of_each_process() {
        assert_eq!(
            shared_amounts(resources!(land: 300., water: 100.)),
            vec![50., 50., 75.]
        );
    }

    #[test]
    fn test_shared_shortages_stop_production_without_land() {
        assert_eq!(
            shared_amounts(resources!(land: 0., water: 200.)),
            vec![100., 0., 0.]
        );
    }

    #[test]
    fn test_calculated_required() {
        let processes = gen_processes();
        let demand = outputs!(fuel: 100., electricity: 100.);
        let orders: Vec<ProductionOrder> = processes
            .iter()
            .map(|p| p.production_order(&demand))
            .collect();

        let (required_r, required_f) = calculate_required(&orders);
        let expected = resources!(
            water: 200.
        );
        assert_eq!(required_r, expected);
        let expected = feedstocks!(
            oil: 100.,
            coal: 100.
        );
        assert_eq!(required_f, expected);
    }

    #[test]
    fn test_required_follows_output_modifiers() {
        // A process that yields 25% more needs less for the same order.
        // One that yields half needs twice as much.
        let process = |output_modifier: f32| Process {
            mix_share: 20,
            output: Output::PlantCalories,
            resources: resources!(land: 1., water: 2.),
            feedstock: (Feedstock::Oil, 1.),
            output_modifier,
            ..Default::default()
        };
        let required = |output_modifier: f32| {
            let process = process(output_modifier);
            let order = process.production_order(&outputs!(plant_calories: 100.));
            calculate_required(&[order])
        };
        assert_eq!(
            required(0.25),
            (resources!(land: 80., water: 160.), feedstocks!(oil: 80.))
        );
        assert_eq!(
            required(-0.5),
            (resources!(land: 200., water: 400.), feedstocks!(oil: 200.))
        );
    }

    #[test]
    fn test_efficiency_score() {
        // Best = No pressure, no intensity
        let score = efficiency_score(0., 0.);
        assert_eq!(score, 1.);

        // Worst = High pressure, high intensity
        let score = efficiency_score(1., 1.);
        assert_eq!(score, 0.);

        // Good = High pressure, no intensity
        let score = efficiency_score(1., 0.);
        assert_eq!(score, 1.);

        // Good = No pressure, high intensity
        let score = efficiency_score(0., 1.);
        assert_eq!(score, 1.);

        // With equal intensity,
        // lower pressure is better.
        let score_a = efficiency_score(0.1, 1.);
        let score_b = efficiency_score(0.2, 1.);
        let score_c = efficiency_score(0.5, 1.);
        assert!(score_a > score_b);
        assert!(score_b > score_c);

        // With equal pressure, lower intensity
        // is better.
        let score_a = efficiency_score(0.1, 0.5);
        let score_b = efficiency_score(0.1, 1.0);
        assert!(score_a > score_b);
    }

    #[test]
    fn test_order_resource_scoring() {
        let overall_demand = resources!(
            water: 1.5,
            land: 2.1
        );
        let required_a = resources!(
            water: 1.,
            land: 1.
        );
        let required_b = resources!(
            water: 0.5,
            land: 1.1
        );
        let available = resources!(
            water: 1.,
            land: 1.
        );
        let max_intensity = resources!(
            water: 1.,
            land: 1.
        );
        let score_a = resource_score(&required_a, &available, &overall_demand, &max_intensity);
        let score_b = resource_score(&required_b, &available, &overall_demand, &max_intensity);

        // Process B should be better as it uses less water,
        // even though it uses a bit more land.
        assert!(score_b > score_a);

        // But if land is relatively scarce,
        // then process a should be better as it uses less land.
        let available = resources!(
            water: 1.,
            land: 0.5
        );
        let score_a = resource_score(&required_a, &overall_demand, &available, &max_intensity);
        let score_b = resource_score(&required_b, &overall_demand, &available, &max_intensity);
        assert!(score_a > score_b);
    }
}
