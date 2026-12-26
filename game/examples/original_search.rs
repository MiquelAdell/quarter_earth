//! Searches for the best results the original game allows, without chance.
//!
//! sample N SEED            games for fitting the temperature estimate
//! search FIT GOAL YEAR SUPPLY SECONDS SEED [NO_GEO]
//!
//! GOAL is win, zero (earliest year without net emissions), emissions, temp,
//! bio or mood. SUPPLY is the least share of
//! demand to meet at every session, in percent. The search uses the estimate
//! and prints the plan. Replay it in original_game with the climate model.
use hes_engine::{Output, ProjectType, State, Status};
use hes_game::headless::{Action, Game, Outcome, Weather};
use serde::Deserialize;
use serde_json::json;
use std::collections::BTreeMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

const SESSIONS: usize = 13;
const OUTPUTS: [Output; 4] = [
    Output::Electricity,
    Output::Fuel,
    Output::PlantCalories,
    Output::AnimalCalories,
];
const GEO: [&str; 3] = [
    "Solar Radiation Management (SRM)",
    "Cloud Brightening",
    "Artificial Moons",
];

/// Linear in the emissions so far: a baseline per year plus decaying sums.
#[derive(Deserialize, Clone)]
struct Fit {
    baseline: Vec<f32>,
    /// Decay time in years and a weight for each gas.
    decays: Vec<(f32, [f32; 3])>,
}
impl Fit {
    fn temp(&self, emissions: &[[f32; 3]]) -> f32 {
        let n = emissions.len();
        let mut t = self.baseline[(n - 1).min(self.baseline.len() - 1)];
        for (tau, weights) in &self.decays {
            for (i, gases) in emissions.iter().enumerate() {
                let left = (-((n - 1 - i) as f32) / tau).exp();
                t += left * gases.iter().zip(weights).map(|(g, w)| g * w).sum::<f32>();
            }
        }
        t
    }
}

/// What a player wants. Each session buys what the capital allows, in order.
#[derive(Clone)]
struct Wish {
    name: String,
    wanted: bool,
    order: f32,
    points: usize,
    from: usize,
    stop: usize,
    upgrade: bool,
}
#[derive(Clone)]
struct Strategy {
    wishes: Vec<Wish>,
    /// Up to three target mixes for each output, with their first session.
    mixes: Vec<[(usize, Vec<f32>); 3]>,
}

struct Setup {
    opening: State,
    projects: Vec<(String, bool)>,
    processes: Vec<Vec<String>>,
    until_zero: bool,
}
impl Setup {
    fn new(no_geo: bool) -> Self {
        let opening = Game::opening(None);
        let projects = opening
            .world
            .projects
            .iter()
            .filter(|p| !no_geo || !GEO.contains(&p.name.as_str()))
            .map(|p| (p.name.clone(), p.kind == ProjectType::Policy))
            .collect();
        let processes = OUTPUTS
            .iter()
            .map(|o| {
                opening
                    .world
                    .processes
                    .iter()
                    .filter(|p| p.output == *o)
                    .map(|p| p.name.clone())
                    .collect()
            })
            .collect();
        Self {
            opening,
            projects,
            processes,
            until_zero: false,
        }
    }

    fn random_mix(&self, output: usize) -> Vec<f32> {
        self.processes[output]
            .iter()
            .map(|_| {
                if fastrand::f32() < 0.3 {
                    fastrand::f32()
                } else {
                    0.
                }
            })
            .collect()
    }

    fn random(&self) -> Strategy {
        let share = fastrand::f32() * 0.5;
        Strategy {
            wishes: self
                .projects
                .iter()
                .map(|(name, _)| Wish {
                    name: name.clone(),
                    wanted: fastrand::f32() < share,
                    order: fastrand::f32(),
                    points: fastrand::usize(1..=10),
                    from: if fastrand::bool() {
                        0
                    } else {
                        fastrand::usize(0..8)
                    },
                    stop: SESSIONS,
                    upgrade: fastrand::bool(),
                })
                .collect(),
            mixes: (0..OUTPUTS.len())
                .map(|o| {
                    [
                        (0, self.random_mix(o)),
                        (fastrand::usize(1..6), self.random_mix(o)),
                        (fastrand::usize(3..SESSIONS), self.random_mix(o)),
                    ]
                })
                .collect(),
        }
    }

    fn mutate(&self, s: &mut Strategy) {
        for _ in 0..=fastrand::usize(0..4) {
            if fastrand::f32() < 0.7 {
                let i = fastrand::usize(0..s.wishes.len());
                let w = &mut s.wishes[i];
                if !w.wanted {
                    w.wanted = true;
                    continue;
                }
                match fastrand::usize(0..8) {
                    0 | 1 => w.wanted = false,
                    2 | 3 => w.order = fastrand::f32(),
                    4 => w.points = fastrand::usize(1..=12),
                    5 => w.from = fastrand::usize(0..8),
                    6 => w.upgrade = !w.upgrade,
                    _ => {
                        w.stop = if fastrand::bool() {
                            SESSIONS
                        } else {
                            fastrand::usize(1..SESSIONS)
                        }
                    }
                }
            } else {
                let o = fastrand::usize(0..OUTPUTS.len());
                let k = fastrand::usize(0..3);
                let (from, mix) = &mut s.mixes[o][k];
                let i = fastrand::usize(0..mix.len());
                match fastrand::usize(0..5) {
                    0 if k > 0 => *from = fastrand::usize(1..SESSIONS),
                    1 => mix[i] = 0.,
                    2 => {
                        let j = fastrand::usize(0..mix.len());
                        mix.swap(i, j);
                    }
                    _ => mix[i] = fastrand::f32(),
                }
            }
        }
    }

    fn cross(&self, a: &Strategy, b: &Strategy) -> Strategy {
        let mut child = a.clone();
        for (w, other) in child.wishes.iter_mut().zip(&b.wishes) {
            if fastrand::f32() < 0.3 {
                *w = other.clone();
            }
        }
        for (m, other) in child.mixes.iter_mut().zip(&b.mixes) {
            if fastrand::f32() < 0.3 {
                *m = other.clone();
            }
        }
        child
    }

    /// The shifts of this session towards the target mix, at most one cycle's.
    fn shifts(&self, game: &Game, s: &Strategy, session: usize) -> Vec<Action> {
        let mut actions = vec![];
        for (o, names) in self.processes.iter().enumerate() {
            let (_, target) = s.mixes[o]
                .iter()
                .filter(|(from, _)| *from <= session)
                .last()
                .unwrap();
            let world = &game.state.world;
            let find = |n: &String| world.processes.iter().find(|p| p.name == *n).unwrap();
            let open: Vec<bool> = names.iter().map(|n| !find(n).locked).collect();
            let total: f32 = target
                .iter()
                .zip(&open)
                .filter(|(_, o)| **o)
                .map(|(t, _)| t)
                .sum();
            if total <= 0. {
                continue;
            }
            let mut gap: Vec<f32> = names
                .iter()
                .enumerate()
                .map(|(i, n)| {
                    let p = find(n);
                    let want = if open[i] {
                        target[i] / total * 20.
                    } else {
                        p.mix_share as f32
                    };
                    let cap = game.state.process_max_share(&p.id) as f32;
                    want.min(cap) - p.mix_share as f32
                })
                .collect();
            let mut moved: BTreeMap<(usize, usize), usize> = BTreeMap::new();
            for _ in 0..5 {
                let to = (0..gap.len())
                    .max_by(|a, b| gap[*a].total_cmp(&gap[*b]))
                    .unwrap();
                let from = (0..gap.len())
                    .min_by(|a, b| gap[*a].total_cmp(&gap[*b]))
                    .unwrap();
                if gap[to] < 0.5 || gap[from] > -0.5 {
                    break;
                }
                gap[to] -= 1.;
                gap[from] += 1.;
                *moved.entry((from, to)).or_default() += 1;
            }
            for ((from, to), n) in moved {
                actions.push(Action::Shift(names[from].clone(), names[to].clone(), n));
            }
        }
        actions
    }

    /// Plays a strategy until the year. Returns the game, the plan with only
    /// the steps the rules allowed, and the least supply at any session.
    fn play(&self, s: &Strategy, until: usize, weather: &Weather) -> (Game, Vec<Vec<Action>>, f32) {
        let mut game = Game::start(&self.opening);
        let mut plan = vec![];
        let mut supply = 100f32;
        let mut wishes: Vec<&Wish> = s.wishes.iter().filter(|w| w.wanted).collect();
        wishes.sort_by(|a, b| a.order.total_cmp(&b.order));
        for session in 0..SESSIONS {
            if game.outcome != Outcome::Playing || game.state.world.year >= until {
                break;
            }
            let mut done = vec![];
            let mut act = |game: &mut Game, action: Action| {
                if game.act(&action).is_ok() {
                    done.push(action);
                }
            };
            for w in &wishes {
                let p = game
                    .state
                    .world
                    .projects
                    .iter()
                    .find(|p| p.name == w.name)
                    .unwrap();
                if p.locked || session < w.from {
                    continue;
                }
                let (online, points, status) = (p.is_online(), p.points, p.status);
                if session >= w.stop {
                    if session == w.stop && online {
                        act(&mut game, Action::Stop(w.name.clone()));
                    }
                } else if online {
                    if w.upgrade && p.next_upgrade().is_some() {
                        act(&mut game, Action::Upgrade(w.name.clone()));
                    }
                } else if p.kind == ProjectType::Policy {
                    if status == Status::Inactive || status == Status::Halted {
                        act(&mut game, Action::Buy(w.name.clone(), 1));
                    }
                } else {
                    // One point at a time, so that the plan holds what was paid.
                    for _ in points..w.points {
                        act(&mut game, Action::Buy(w.name.clone(), 1));
                    }
                }
            }
            for action in self.shifts(&game, s, session) {
                if game.act(&action).is_ok() {
                    done.push(action);
                }
            }
            plan.push(done);
            game.advance(weather);
            let row = game.row();
            for key in ["power", "fuel", "plants", "animals"] {
                supply = supply.min(row[key].as_f64().unwrap() as f32);
            }
            if self.until_zero && game.state.emissions.as_gtco2eq() <= 0. {
                break;
            }
        }
        (game, plan, supply)
    }
}

/// Joins repeated purchases of points.
fn tidy(plan: Vec<Vec<Action>>) -> Vec<Vec<Action>> {
    plan.into_iter()
        .map(|session| {
            session
                .into_iter()
                .fold(vec![], |mut all: Vec<Action>, action| {
                    match (all.last_mut(), &action) {
                        (Some(Action::Buy(a, n)), Action::Buy(b, m)) if a == b => *n += m,
                        _ => all.push(action),
                    }
                    all
                })
        })
        .collect()
}

fn score(goal: &str, until: usize, least: f32, game: &Game, supply: f32) -> f32 {
    let state = &game.state;
    let year = state.world.year as f32;
    let (em, bio, temp, mood) = (
        state.emissions.as_gtco2eq(),
        state.world.extinction_rate,
        state.world.temperature,
        state.outlook(),
    );
    let short = (least - supply).max(0.) * 10.;
    // Distance to the three limits for winning.
    let gap = (em / 50.).max(0.) + ((bio - 20.) / 70.).max(0.) + (temp - 1.).max(0.);
    if game.outcome == Outcome::Lost {
        return -5000. + year - gap * 5. - short;
    }
    let value = match goal {
        "win" => {
            if game.outcome == Outcome::Won {
                5000. - year
            } else {
                -gap * 100.
            }
        }
        "zero" => {
            if em <= 0. {
                5000. - year - em * 0.01
            } else {
                -em
            }
        }
        "emissions" => -em,
        "temp" => -temp * 100. - em * 0.01,
        "bio" => -bio,
        "mood" => mood - gap * 20.,
        _ => panic!("unknown goal"),
    };
    debug_assert!(year <= until as f32 + 5.);
    value - short
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args[0] == "sample" {
        let setup = Setup::new(false);
        fastrand::seed(args[2].parse().unwrap());
        for _ in 0..args[1].parse().unwrap() {
            let s = setup.random();
            let mut game = Game::start(&setup.opening);
            // Keep playing after a loss, to cover all years.
            game.state.core.flags.push(hes_engine::Flag::LifeGoesOn);
            for session in 0..SESSIONS {
                if game.outcome != Outcome::Playing {
                    break;
                }
                game.state.core.political_capital = 150;
                for w in s.wishes.iter().filter(|w| w.wanted && w.from <= session) {
                    let _ = game.act(&Action::Buy(w.name.clone(), w.points));
                }
                for a in setup.shifts(&game, &s, session) {
                    let _ = game.act(&a);
                }
                game.advance(&Weather::Hector);
            }
            println!(
                "{}",
                json!({"emissions": game.emissions, "temps": game.tgav})
            );
        }
        return;
    }
    let fit: Fit = serde_json::from_str(&std::fs::read_to_string(&args[1]).unwrap()).unwrap();
    let goal = args[2].clone();
    let until: usize = args[3].parse().unwrap();
    let least: f32 = args[4].parse().unwrap();
    let seconds = Duration::from_secs(args[5].parse().unwrap());
    let seed: u64 = args[6].parse().unwrap();
    let mut setup = Setup::new(args.len() > 7);
    setup.until_zero = goal == "zero";
    let estimate = |e: &[[f32; 3]]| fit.temp(e);
    let evaluate = |s: &Strategy| {
        let (game, _, supply) = setup.play(s, until, &Weather::Estimate(&estimate));
        score(&goal, until, least, &game, supply)
    };
    fastrand::seed(seed);
    let best: Mutex<Vec<(f32, Strategy)>> = Mutex::new(vec![]);
    let count = Mutex::new(0usize);
    let start = Instant::now();
    const KEEP: usize = 40;
    std::thread::scope(|scope| {
        for thread in 0..4 {
            let (best, count, setup, evaluate) = (&best, &count, &setup, &evaluate);
            scope.spawn(move || {
                fastrand::seed(seed * 100 + thread);
                while start.elapsed() < seconds {
                    let child = {
                        let pool = best.lock().unwrap();
                        if pool.len() < KEEP || fastrand::f32() < 0.01 {
                            setup.random()
                        } else {
                            // Better strategies are picked more often.
                            let pick = || (fastrand::f32().powi(2) * pool.len() as f32) as usize;
                            let mut c = pool[pick()].1.clone();
                            if fastrand::f32() < 0.3 {
                                c = setup.cross(&c, &pool[pick()].1);
                            }
                            setup.mutate(&mut c);
                            c
                        }
                    };
                    let value = evaluate(&child);
                    *count.lock().unwrap() += 1;
                    let mut pool = best.lock().unwrap();
                    if pool.iter().all(|(v, _)| (*v - value).abs() > 1e-4)
                        && (pool.len() < KEEP || value > pool.last().unwrap().0)
                    {
                        let at = pool.partition_point(|(v, _)| *v > value);
                        pool.insert(at, (value, child));
                        pool.truncate(KEEP);
                    }
                }
            });
        }
    });
    let pool = best.into_inner().unwrap();
    let (value, strategy) = &pool[0];
    let (_, plan, supply) = setup.play(strategy, until, &Weather::Estimate(&estimate));
    println!(
        "{}",
        json!({"goal": goal, "until": until, "score": value, "supply": supply, "seed": seed,
               "games": *count.lock().unwrap(), "plan": tidy(plan)})
    );
}
