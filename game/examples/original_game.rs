//! Plays the original game from stdin. Each line is a plan:
//! {"plan": [[{"buy": ["Compost", 3]}, {"shift": ["Coal", "Biofuels", 2]}], []], "seed": null}
//! Each list in the plan is one planning session. Without a seed nothing is
//! left to chance. Add "menu": true for the choices after the last session.
//! "draft" holds steps to try in the next session without playing it.
use hes_game::headless::{Action, Game, Outcome, Weather};
use serde::Deserialize;
use serde_json::json;
use std::io::{self, BufRead};

#[derive(Deserialize)]
struct Request {
    plan: Vec<Vec<Action>>,
    seed: Option<u64>,
    #[serde(default)]
    draft: Vec<Action>,
    #[serde(default)]
    menu: bool,
}

fn main() {
    for line in io::stdin().lock().lines().map_while(Result::ok) {
        let request: Request = serde_json::from_str(&line).expect("a plan");
        let mut game = Game::new(request.seed);
        let mut rows = vec![game.row()];
        let mut refused = vec![];
        for (session, actions) in request.plan.iter().enumerate() {
            if game.outcome != Outcome::Playing {
                break;
            }
            for action in actions {
                if let Err(reason) = game.act(action) {
                    refused.push(json!([session, action, reason]));
                }
            }
            game.advance(&Weather::Hector);
            rows.push(game.row());
        }
        for action in &request.draft {
            if let Err(reason) = game.act(action) {
                refused.push(json!([request.plan.len(), action, reason]));
            }
        }
        let menu = request.menu.then(|| game.menu());
        println!(
            "{}",
            json!({"rows": rows, "refused": refused, "events": game.happened,
                   "emissions": game.emissions, "temps": game.tgav, "menu": menu})
        );
    }
}
