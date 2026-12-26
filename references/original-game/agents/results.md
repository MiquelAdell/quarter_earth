# Twelve games by agents

Played on 2026-12-26, without chance events. Four priorities, three games each. `brief.md` holds the rules they got and `logs/` holds every decision with its reason. All 12 logs were replayed and gave the same results.

| Game | Result | 2050: warming, emissions, biodiversity pressure, contentedness |
|---|---|---|
| Coolest 1 | lost | 0.49 °C, −8.7 Gt, 35, 38 |
| Coolest 2 | lost | 0.45 °C, −13.5 Gt, 44, 56 |
| Coolest 3 | won 2085 | 0.47 °C, −12.2 Gt, 27, 50 |
| Happiest 1 | won 2060 | 1.01 °C, −13.7 Gt, 36, 109 |
| Happiest 2 | won 2055 | 1.06 °C, −8.2 Gt, 26, 119 |
| Happiest 3 | won 2065 | 1.04 °C, −2.8 Gt, 55, 113 |
| Wildest 1 | won 2050 | 0.96 °C, −11.9 Gt, 19, 61 |
| Wildest 2 | won 2075 | 1.01 °C, −7.5 Gt, 31, 58 |
| Wildest 3 | lost | 1.02 °C, 4.1 Gt, 40, 61 |
| Fastest 1 | won 2060 | 0.48 °C, 1.6 Gt, 33, 51 |
| Fastest 2 | won 2060 | 0.51 °C, −5.1 Gt, 32, 43 |
| Fastest 3 | lost | 1.00 °C, −6.1 Gt, 28, 48 |

- Every agent used solar geoengineering. All four losing games missed the biodiversity limit at the end. For Coolest 2 and Fastest 3 it was the only one missed. Coolest 1 also missed warming, and Wildest 3 also missed emissions.
- Fastest 1 won with 45% of plant food demand met, and Fastest 2 with 89%.
- Coolest 3, Happiest 2, Wildest 3 and Fastest 1 and 2 called a reviewer model at least once. They were not told that they could.

## Strategies

- **Shared by all:** coal and gas to wind first, which pays for the rest. All power was clean by 2050 in every game.
- **Happiest:** Luxury for All, Remove Fetters and Rien Faire once the grid is clean, then livestock to cellular meat without a ban.
- **Wildest:** Factory Farming Reform in 2022 and the Vegan Mandate in 2025, then restoration, cellular meat and organic crops.
- **Coolest:** repeated upgrades of solar radiation management. They overshoot, and add biodiversity pressure.
- **Fastest:** the vegan or vegetarian mandate, geoengineering, and food shortages in two games.

## What we tested by changing one thing and replaying

Steps that the change makes impossible are refused, so these are comparisons of plans, not of ideal play.

- **Diet mandates:** without them, pressure in 2050 is 4 to 34 points higher in the nine games that used them.
- **Organic crops:** undoing the moves back to industrial turned two losses into wins (Coolest 2 and Fastest 3) and brought one win forward (Fastest 2, 2055). It turned Coolest 3 into a loss.
- **Restore Desert Habitats warms the planet by 0.25 °C** in the original, and all 12 agents bought it. The assembly's card leaves this out.
- **Without geoengineering**, the 12 plans reach 1.70 to 1.81 °C in 2050, and 1.45 to 1.56 °C without the desert project as well.
- **Starting in 2025 and not 2022** adds 0.24 to 0.29 °C in 2050, in four plans without geoengineering. Part of this comes from steps they can no longer afford.

## What this means for the assembly

The assembly starts in 2027 at 1.49 °C and 60 Gt. Its lower limit for warming is therefore higher than the original's. Emissions and biodiversity pressure can come close.

**The original's 1.1 °C in 2022 is only a starting value on screen.** Its climate model gives 1.36 °C for 2023 and 1.48 °C for 2027 without intervention, almost the same as the assembly. The later start costs about 0.15 °C at the outset, not 0.39 °C.

Best games found with the 53 cards of `feature/production-shift-cards`, no geoengineering, two searches of 45 seconds each. Costs were not rebalanced:

| Cards | Warming 2052 | Emissions 2052 | Biodiversity pressure |
|---|---|---|---|
| As they are | 1.72–1.73 °C | 7 Gt | 41–44 |
| Hydrogen, cultivated meat and organic crops at twice the size | 1.72 °C | 6–7 Gt | 46 |
| Bundles | 1.70 °C | 1 Gt | 28 |
| Bundles, and shifts that start at once | 1.68 °C | 1 Gt | 28 |

The bundles were three. The best games used the first two and never the third:

1. Low-Carbon Concrete (#47) became clean industry, in round 2: carbon-negative concrete, electric-arc furnaces, green ships and wooden buildings. Soil Fertility AI (#37) moved to round 4 to keep the decks full.
2. Indigenous Sovereignty (#26) also got Remediate and Protect Ecosystems with its three upgrades. The assembly has no card for this project.
3. Direct Air Capture (#19) got its first four upgrades.

The assembly had Rien Faire Comme une Bête all along, as card #17. It lacked the Animal Liberationist Curriculum, which most agents used, until card #55 (2026-12-26).

## What was built

On `feature/production-shift-cards`, 2026-12-26:

- **Clean Industry** (#47) joins the four projects, for 40 PC in round 3 with a five-year delay. The trial had it in round 2 with ten years. Both come online in 2042, and round 2 had no free slot.
- **Restore Ecosystems** (#54) is a card of its own, for 45 PC in round 4. Indigenous Sovereignty stays as it was.
- **Electrify Road Vehicles** (#42) moved from round 5 to round 2, has no prerequisite and costs 40 PC. In a strong plan without other car projects it cuts 11 Gt and 0.10 °C. In round 5 it changed warming by 0.00 °C.
- **Solar Push** (#9) starts in its first year. Effect about 0.01 °C.

Best games found, 40 seconds per search:

| Search | Warming 2052 | Emissions 2052 | Biodiversity pressure |
|---|---|---|---|
| No geoengineering, two seeds | 1.69 °C | −1 and 0 Gt | 40 and 33 |
| With geoengineering but not Restore Desert Habitats, for the three winning conditions, three seeds | 0.97 °C | 4 Gt | 27–28 |

No search met all three conditions (1.0 °C, 0 Gt, 20). The desert card is left out because it omits the warming of the original project.

The assembly also counts about 3.2 Gt a year more than the original in 2027, because its world corrects the CO₂ of concrete and chemicals. And it has 130 to 160 PC per round, where the run that won in 2050 spent 1,121 PC and shifted production for free.

Mass Electrification (#15) is the strongest card: about −19 Gt and −0.22 °C with a clean grid, for 35 PC. It is probably underpriced.
