//! Plays the original game without a window.
//!
//! Purchases, production changes, events, reports and the win check call the
//! same functions as the screens. Only the order of the screens is repeated
//! here: see `GameView::render` and `WorldEvents::next_phase`.

use std::sync::Once;

use hes_engine::*;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use super::{
    report::Report,
    scanner::{ScanResult, Scannable},
    world::{finish_cycle, get_emissions},
};
use crate::{
    climate::Climate,
    consts::MAX_POINTS,
    state::{GameState, Settings, StateExt, UIState, prepare_game},
};

/// A step the player takes in a planning session.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Action {
    /// Pass a policy, or buy this many points for other projects.
    Buy(String, usize),
    /// Withdraw a policy or halt an ongoing project.
    Stop(String),
    Upgrade(String),
    /// Move shares of 5% from one process to another with the same output.
    Shift(String, String, usize),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Outcome {
    Playing,
    Won,
    Lost,
}

/// Where the yearly temperature comes from.
pub enum Weather<'a> {
    /// The climate model of the game.
    Hector,
    /// A faster estimate from the emissions so far, for searches. Receives the
    /// yearly (CO₂ in GtC, CH₄ in Mt, N₂O in Mt) since the start.
    Estimate(&'a dyn Fn(&[[f32; 3]]) -> f32),
}

pub struct Game {
    pub state: GameState,
    pub outcome: Outcome,
    pub emissions: Vec<[f32; 3]>,
    /// Yearly temperature from the climate, before projects change it.
    pub tgav: Vec<f32>,
    /// Political capital earned in the last report.
    pub earned: isize,
    /// Certain events that happened, with the year.
    pub happened: Vec<(usize, String)>,
}

/// Leaves only what is certain. Events decided by chance never occur. A
/// project has its likely outcome, where even odds count as likely.
fn without_chance(world: &mut World) {
    let certain = |l: Likelihood| matches!(l, Likelihood::Guaranteed | Likelihood::Impossible);
    for event in world.events.iter_mut() {
        if event.probabilities.iter().any(|p| !certain(p.likelihood)) {
            event.probabilities.clear();
        }
    }
    for project in world.projects.iter_mut() {
        for outcome in &mut project.outcomes {
            outcome.probability.likelihood = match outcome.probability.likelihood {
                Likelihood::Likely | Likelihood::Guaranteed => Likelihood::Guaranteed,
                _ => Likelihood::Impossible,
            };
        }
    }
}

impl Game {
    /// With a seed the game keeps its chance events.
    pub fn new(seed: Option<u64>) -> Self {
        Self::start(&Self::opening(seed))
    }

    /// The state before the first session, to start many games from.
    pub fn opening(seed: Option<u64>) -> State {
        static PREPARE: Once = Once::new();
        let mut world = World::default();
        match seed {
            Some(seed) => fastrand::seed(seed),
            None => {
                fastrand::seed(0);
                without_chance(&mut world);
            }
        }
        PREPARE.call_once(|| prepare_game(&mut GameState::default(), &Settings::default()));
        let mut state = State::new(world);
        // A returning player, so that the tutorial does not run.
        state.runs = 1;
        state
    }

    pub fn start(opening: &State) -> Self {
        let mut game = Self {
            state: GameState {
                core: opening.clone(),
                ui: UIState::new(opening.world.year),
            },
            outcome: Outcome::Playing,
            emissions: vec![],
            tgav: vec![],
            earned: 0,
            happened: vec![],
        };
        game.interstitial();
        game
    }

    fn roll(&mut self, phase: EventPhase) {
        let year = self.state.world.year;
        let events = self.state.core.roll_events(phase);
        self.happened
            .extend(events.iter().map(|e| (year, e.event.name.clone())));
    }

    fn interstitial(&mut self) {
        let phase = if self.state.won() {
            EventPhase::InterstitialWin
        } else {
            EventPhase::InterstitialStart
        };
        self.roll(phase);
        self.outcome = if self.state.won() {
            Outcome::Won
        } else if self.state.game_over {
            Outcome::Lost
        } else {
            self.roll(EventPhase::PlanningStart);
            self.roll(EventPhase::PlanningPlan);
            let points = self.state.core.collect_research_points();
            self.state.ui.points.research += points;
            Outcome::Playing
        };
    }

    fn project(&self, name: &str) -> Result<Project, String> {
        self.state
            .world
            .projects
            .iter()
            .find(|p| p.name == name)
            .filter(|p| !p.locked)
            .cloned()
            .ok_or_else(|| format!("{name} is not available"))
    }

    fn process(&self, name: &str) -> Result<Process, String> {
        self.state
            .world
            .processes
            .iter()
            .find(|p| p.name == name)
            .filter(|p| !p.locked)
            .cloned()
            .ok_or_else(|| format!("{name} is not available"))
    }

    fn add(&mut self, project: &Project) -> Result<(), String> {
        if !project.is_add_allowed(&self.state) {
            return Err(format!("{} cannot be added", project.name));
        }
        match project.add_scan_done(&mut self.state) {
            ScanResult::Rejected => Err(format!("Not enough capital for {}", project.name)),
            _ => Ok(()),
        }
    }

    /// Takes one step, or explains why the rules forbid it.
    pub fn act(&mut self, action: &Action) -> Result<(), String> {
        if self.outcome != Outcome::Playing {
            return Err("The game is over".into());
        }
        match action {
            Action::Buy(name, points) => {
                let policy = self.project(name)?.kind == ProjectType::Policy;
                for _ in 0..if policy { 1 } else { *points } {
                    let project = self.project(name)?;
                    if project.is_online() {
                        return Err(format!("{name} is already in place"));
                    }
                    if policy && project.is_building() {
                        return Err(format!("{name} is already planned"));
                    }
                    // Points stay when a project stops, so a full one cannot restart.
                    if !policy && project.points >= MAX_POINTS {
                        return Err(format!("{name} already has all its points"));
                    }
                    self.add(&project)?;
                }
                Ok(())
            }
            Action::Upgrade(name) => {
                let project = self.project(name)?;
                let cost = project
                    .next_upgrade()
                    .filter(|_| project.is_online())
                    .ok_or_else(|| format!("{name} has no upgrade"))?
                    .cost as isize;
                // The screen gives an upgrade away when the capital runs short.
                if cost > self.state.political_capital {
                    return Err(format!("Not enough capital to upgrade {name}"));
                }
                self.add(&project)
            }
            Action::Stop(name) => {
                let project = self.project(name)?;
                if !project.is_haltable() || !project.is_rem_allowed(&self.state) {
                    return Err(format!("{name} cannot be stopped"));
                }
                while let ScanResult::SuccessContinue =
                    self.project(name)?.rem_scan_done(&mut self.state)
                {}
                Ok(())
            }
            Action::Shift(from, to, shares) => {
                let (from, to) = (self.process(from)?, self.process(to)?);
                if from.output != to.output || from.id == to.id {
                    return Err(format!("{} cannot replace {}", to.name, from.name));
                }
                for _ in 0..*shares {
                    if !from.is_rem_allowed(&self.state) {
                        return Err(format!("{} has no shares left", from.name));
                    }
                    from.rem_scan_done(&mut self.state);
                    if !to.is_add_allowed(&self.state) {
                        from.add_scan_done(&mut self.state);
                        self.state.ui.process_points = 0;
                        return Err(format!("{} is at its limit", to.name));
                    }
                    to.add_scan_done(&mut self.state);
                }
                Ok(())
            }
        }
    }

    /// Runs the years up to the next planning session.
    pub fn advance(&mut self, weather: &Weather) {
        if self.outcome != Outcome::Playing {
            return;
        }
        self.state.ui.cycle_start_snapshot(&self.state.core);
        self.roll(EventPhase::WorldStart);

        let mut climate = matches!(weather, Weather::Hector).then(|| {
            let mut climate = Climate::new(self.state.ui.start_year);
            if !self.state.ui.emissions.is_empty() {
                climate.set_emissions_data(self.state.ui.emissions.clone());
            }
            climate
        });
        let start = self.state.world.year;
        loop {
            let year = self.state.world.year;
            if year > start && self.state.core.is_planning_year() {
                finish_cycle(&mut self.state);
                break;
            }
            let disasters = self.state.core.roll_events(EventPhase::Icon);
            for event in disasters {
                if let (Some(icon), Some((region, _))) =
                    (ICON_EVENTS.get(&event.event.id), &event.region)
                {
                    StateExt::apply_disaster(&mut self.state.core, icon, &event.event.id, region);
                }
            }
            let (co2, ch4, n2o) = self.state.emissions.for_hector();
            self.emissions.push([co2, ch4, n2o]);
            let tgav = match (&mut climate, weather) {
                (Some(climate), _) => {
                    climate.add_emissions(get_emissions(&self.state.core));
                    self.state.ui.emissions = climate.emissions_data();
                    climate.tgav(year + 1).expect("native climate")
                }
                (None, Weather::Estimate(estimate)) => estimate(&self.emissions),
                (None, Weather::Hector) => unreachable!(),
            };
            self.tgav.push(tgav);
            let updates = self.state.step_year(tgav);
            let completed = updates.iter().filter_map(|update| match update {
                Update::Project { id } | Update::Policy { id } => Some(id),
                _ => None,
            });
            self.state
                .ui
                .cycle_start_state
                .completed_projects
                .extend(completed);
            self.roll(EventPhase::WorldMain);
        }

        let report = Report::new(&mut self.state);
        self.earned = report.pc_change;
        self.state.change_political_capital(self.earned);
        self.state.ui.plan_changes.clear();
        self.state.ui.points.refundable_research.clear();
        self.interstitial();
    }

    /// The indicators at this planning session.
    pub fn row(&self) -> Value {
        let state = &self.state.core;
        let met = |output: Output| {
            let demand = state.output_demand.total()[output];
            if demand > 0. {
                (state.produced.total()[output] / demand * 100.).min(100.)
            } else {
                100.
            }
        };
        json!({
            "year": state.world.year,
            "outcome": self.outcome,
            "temp": state.world.temperature,
            "emissions": state.emissions.as_gtco2eq(),
            "bio": state.world.extinction_rate,
            "mood": state.outlook(),
            "capital": state.political_capital,
            "earned": self.earned,
            "power": met(Output::Electricity),
            "fuel": met(Output::Fuel),
            "plants": met(Output::PlantCalories),
            "animals": met(Output::AnimalCalories),
        })
    }

    /// Everything a player can choose from in this session.
    pub fn menu(&self) -> Value {
        let state = &self.state;
        let projects: Vec<_> = state
            .world
            .projects
            .unlocked()
            .map(|p| {
                json!({
                    "name": p.name,
                    "kind": format!("{:?}", p.kind),
                    "status": format!("{:?}", p.status),
                    "cost": p.cost,
                    "points": p.points,
                    "progress": p.progress,
                    "level": p.level,
                    "upgrade": p.next_upgrade().map(|u| u.cost),
                    "allowed": p.is_add_allowed(state),
                    "effects": p.effects,
                })
            })
            .collect();
        let processes: Vec<_> = state
            .world
            .processes
            .unlocked()
            .map(|p| {
                json!({
                    "name": p.name,
                    "output": format!("{:?}", p.output),
                    "shares": p.mix_share,
                    "limit": state.core.process_max_share(&p.id),
                    "planned": state.ui.process_mix_changes[p.output].get(&p.id).unwrap_or(&0),
                })
            })
            .collect();
        let people: Vec<_> = state
            .npcs
            .iter()
            .filter(|n| !n.locked)
            .map(|n| json!({"id": n.id, "name": n.name, "relationship": n.relationship}))
            .collect();
        json!({"capital": state.political_capital, "projects": projects,
               "processes": processes, "people": people})
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const STEADY: Weather = Weather::Estimate(&|_| 1.2);

    fn buy(name: &str, points: usize) -> Action {
        Action::Buy(name.into(), points)
    }
    fn shift(from: &str, to: &str, shares: usize) -> Action {
        Action::Shift(from.into(), to.into(), shares)
    }
    fn game() -> Game {
        Game::start(&Game::opening(None))
    }
    fn shares(game: &Game, name: &str) -> usize {
        game.process(name).unwrap().mix_share
    }

    #[test]
    fn purchases_cost_what_the_screens_charge() {
        let mut game = game();
        assert_eq!(game.state.political_capital, 100);
        // Three for each point.
        assert_eq!(game.act(&buy("Compost", 4)), Ok(()));
        assert_eq!(game.state.political_capital, 88);
        assert_eq!(game.project("Compost").unwrap().points, 4);
        // Policies are paid at once.
        assert_eq!(game.act(&buy("Factory Farming Reform", 1)), Ok(()));
        assert_eq!(game.state.political_capital, 73);
        assert_eq!(
            game.act(&buy("Factory Farming Reform", 1)),
            Err("Factory Farming Reform is already planned".into())
        );
        assert_eq!(game.act(&buy("Biochar", 12)), Ok(()));
        assert_eq!(
            game.act(&buy("Biochar", 1)),
            Err("Biochar already has all its points".into())
        );
        assert_eq!(game.state.political_capital, 37);
        assert_eq!(game.act(&buy("Hempcrete", 12)), Ok(()));
        assert_eq!(
            game.act(&buy("Nuclear Fusion", 1)),
            Err("Not enough capital for Nuclear Fusion".into())
        );
        assert_eq!(game.state.political_capital, 1);
    }

    #[test]
    fn a_stopped_project_with_all_its_points_cannot_restart() {
        const NAME: &str = "Direct Air Capture";
        let restart = |points| {
            let mut game = game();
            game.act(&buy(NAME, points)).unwrap();
            while !game.project(NAME).unwrap().is_online() {
                game.advance(&STEADY);
            }
            game.act(&Action::Stop(NAME.into())).unwrap();
            game.act(&buy(NAME, 1))
        };
        assert_eq!(restart(11), Ok(()));
        assert_eq!(
            restart(12),
            Err(format!("{NAME} already has all its points"))
        );
    }

    #[test]
    fn locked_projects_open_when_another_is_done() {
        let mut game = game();
        assert_eq!(
            game.act(&buy("Vegan Mandate", 1)),
            Err("Vegan Mandate is not available".into())
        );
        game.act(&buy("Factory Farming Reform", 1)).unwrap();
        game.advance(&STEADY);
        assert_eq!(
            game.project("Factory Farming Reform").unwrap().status,
            Status::Active
        );
        assert!(!game.project("Vegan Mandate").unwrap().locked);
    }

    #[test]
    fn production_moves_five_shares_a_cycle_without_capital() {
        let mut game = game();
        assert_eq!(shares(&game, "Coal Power Generation"), 7);
        game.act(&shift("Coal Power Generation", "Solar PV", 7))
            .unwrap();
        assert_eq!(game.state.political_capital, 100);
        assert_eq!(
            game.act(&shift("Coal Power Generation", "Solar PV", 1)),
            Err("Coal Power Generation has no shares left".into())
        );
        assert_eq!(
            game.act(&shift("Petroleum", "Solar PV", 1)),
            Err("Solar PV cannot replace Petroleum".into())
        );
        game.advance(&STEADY);
        assert_eq!(
            (
                shares(&game, "Coal Power Generation"),
                shares(&game, "Solar PV")
            ),
            (2, 6)
        );
        game.advance(&STEADY);
        assert_eq!(
            (
                shares(&game, "Coal Power Generation"),
                shares(&game, "Solar PV")
            ),
            (0, 8)
        );
    }

    #[test]
    fn planning_years_and_losing_follow_the_original() {
        let mut game = game();
        let mut years = vec![];
        while game.outcome == Outcome::Playing {
            game.advance(&STEADY);
            years.push(game.state.world.year);
        }
        assert_eq!(years[..3], [2025, 2030, 2035]);
        // Nobody acts, so the capital runs out twice.
        assert_eq!(game.outcome, Outcome::Lost);
        let names: Vec<_> = game.happened.iter().map(|(_, n)| n.as_str()).collect();
        assert!(
            names.contains(&"Bail Out") && names.contains(&"Coup"),
            "{names:?}"
        );
        assert_eq!(game.act(&buy("Compost", 1)), Err("The game is over".into()));
    }

    #[test]
    fn winning_needs_all_three_limits() {
        for (temperature, extinction, outcome) in [
            (1., 20., Outcome::Won),
            (1.01, 20., Outcome::Playing),
            (1., 20.1, Outcome::Playing),
        ] {
            let mut game = game();
            game.state.core.emissions = Emissions::default();
            game.state.core.world.temperature = temperature;
            game.state.core.world.extinction_rate = extinction;
            game.interstitial();
            assert_eq!(game.outcome, outcome, "{temperature} {extinction}");
        }
    }

    #[test]
    fn nothing_is_left_to_chance_without_a_seed() {
        let play = |seed| {
            let mut game = Game::start(&Game::opening(seed));
            game.act(&buy("Wooden Skyscrapers", 12)).unwrap();
            for _ in 0..4 {
                game.advance(&STEADY);
            }
            (game.row(), game.happened)
        };
        assert_eq!(play(None), play(None));
        assert_ne!(play(Some(1)).1, play(None).1);
    }
}
