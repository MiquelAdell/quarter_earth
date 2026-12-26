# AlmostHalfEarth

**A cooperative game about planning a planet. 12 to 30 people, one projector and 150 minutes to agree on what to change.**

[Website](https://almosthalf.earth) · [Play](https://almosthalf.earth/play/) · [Look up the cards](https://almosthalf.earth/cards/) · [Català](#en-català) · [Español](#en-español) · [Run it](#run-the-assembly) · [Original game](https://github.com/frnsys/half_earth)

![The screen that opens 2032, with warming, emissions, biodiversity pressure and contentedness since 2027](assembly/screenshots/year.png)

It is 2027. The world assembly has voted to move beyond capitalism, but the world still depends on fossil fuels, industrial farming and unequal supply chains. You can change them. Who should carry the cost?

Players sit at regional tables, negotiate one shared plan and vote on it. A simulation of climate, energy, food and land then shows what the plan did to the world. Everyone shares the same planet, so nobody wins alone.

## How a game works

The room splits into four or five regions: the Industrial Federation, the Equatorial Union, the Coastal Alliance, the Agricultural Commonwealth and the Emerging Republics. Each person at a table runs a ministry, such as energy, agriculture or social affairs.

There are five rounds, and each covers five years, from 2027 to 2052. In a round of about 18 minutes:

1. The screen shows eight projects. They range from solar power and rail to a vegetarian mandate, a shorter working week or cooling the planet artificially.
2. Each table decides what it wants and what it needs in return for a yes.
3. Representatives negotiate one plan within a shared budget of political capital.
4. Each region has one vote. More than half must say yes.
5. The model runs five years. The screen shows what changed, what each project did and what is still to come.

If the plan is rejected, three quarters of the budget remains. It pays for projects from each region's top three, when the regions that want them can afford them together.

Contentedness sets the budget for the next round, so a plan that people hate leaves less to work with. Some projects take ten years to arrive. Some solve one problem and worsen another: protecting 30% more land relieves biodiversity, then causes shortages of food and energy if nothing else changes.

The game ends with a debate about what the group gave up, whose voices were heard and which promises were broken.

A facilitator runs the app on one computer. Players need only paper. The app, the 50 cards and the guides are in English, Catalan and Spanish.

![The result of a vote, region by region](assembly/screenshots/vote.png)

## Where it comes from

- **[Half-Earth Socialism](https://www.versobooks.com/books/3818-half-earth-socialism)**, the 2022 book by Troy Vettese and Drew Pendergrass. It asks how a society could plan its economy to live well within the planet's limits.
- **[Half-Earth Socialism: The Game](https://play.half.earth)**, based on the book, with design and development by Son La Pham and Francis Tseng. One player acts as the global planner. AlmostHalfEarth is a fork of it: the simulation, the world data and most of the projects come from there.
- **[Half-Earth](https://en.wikipedia.org/wiki/Half-Earth)**, the biologist E. O. Wilson's proposal to set aside half of the planet for nature. The book, the original game and our name all refer to it.
- **[Daybreak](https://daybreakgame.org)**, the cooperative board game about climate change by Matt Leacock and Matteo Menapace. It is another example of debating climate action with a model on the table. Our card website links to related Daybreak cards.
- **[acTe](https://assembleaecosocial.cat)**, the Catalan Assembly for the Ecosocial Transition. The project started from its wish for a group version of the original game. Abstract arguments about land and energy tended to go in circles, and numbers gave people something concrete to disagree about.

AlmostHalfEarth is an independent adaptation. The authors of these works have not endorsed it.

## What the model can and cannot say

Warming comes from [Hector](https://jgcri.github.io/hector/), a simple climate model used in research. Energy, food, land, water and biodiversity come from the original game's model of production and demand.

The results are a scenario for discussion, not a forecast. Contentedness and biodiversity pressure are indices made for the game, and some card effects are our own estimates. The model also leaves things out, such as nuclear accidents or the effect of solar geoengineering on rainfall. Where that matters most, the card says so.

The [assembly documentation](assembly/README.md) lists the sources, assumptions and known limits.

## Run the assembly

Open <https://almosthalf.earth/play/> in a browser. There is nothing to install.

- **Without a connection:** open the page once with a connection, wait a minute and reload it. That computer can then run the game offline.
- **Facilitator's guide:** read it in [English](https://almosthalf.earth/play/guide-en.html), [Catalan](https://almosthalf.earth/play/guide-ca.html) or [Spanish](https://almosthalf.earth/play/guide-es.html).
- **Cards and kits:** the [printing guide](https://almosthalf.earth/play/print/printing-en.html) links to the pages to print, in colour and in black and white.

### Run it from source

This is only needed to change the game. You need a Mac with [Rust](https://rustup.rs), Python 3 and [Homebrew](https://brew.sh). It has only been tested on macOS.

```bash
brew install boost
git clone https://github.com/MiquelAdell/quarter_earth.git
cd quarter_earth
./assembly/run.command
```

The first build takes several minutes. The game then opens at <http://127.0.0.1:8727>.

## Other versions in this repository

The original game is still here, and so is an earlier workshop of about an hour with a simplified set of policies. Both run in a browser, and building them also needs Node:

```bash
rustup target add wasm32-unknown-unknown
cargo install trunk just
(cd game/assets/js && npm ci && bash build.sh)
just run-web
```

Open <http://localhost:8080/> for the original game or <http://localhost:8080/?workshop=1> for the workshop.

This fork's engine differs from the original in how it allocates scarce resources, records emissions for the climate model and calculates the land and water that changes in yield require. Results will therefore not always match those of the original game.

## What is in the repository

| Folder | Contents |
|---|---|
| [`assembly/`](assembly/) | The assembly: app, cards, rules, guides, print kits and tests |
| [`assembly/card-site/`](assembly/card-site/) | The public website: introduction and cards |
| `engine/` | The simulation, in Rust |
| `game/` | The original game and the hour-long workshop. The assembly's link to the engine is `game/examples/assembly_2027.rs`. |
| `editor/` | The original editor for projects and world data |
| `references/` | Design notes, reference runs and the project's history |

To check a change to the assembly:

```bash
export CXXFLAGS="-I/opt/homebrew/include"
cargo test -p hes-engine -p hes-game
cd assembly && python3 -m unittest test_game
```

The [assembly documentation](assembly/README.md#verification-and-limits) describes the browser test and the balance checks.

## Contributing

The Catalan and Spanish texts, the assumptions behind the cards and reports from real sessions are where help is most useful. Pull requests are welcome in any of the three languages.

## Licence and credits

The code is under the [GNU AGPL 3.0](LICENSE), like the original game. The card photos come from Wikimedia Commons, each with its own licence, listed in the [photo credits](https://almosthalf.earth/cards/photos/credits.html). The illustrations are from [OpenMoji](https://openmoji.org), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

---

## En català

**Un joc cooperatiu sobre com planificar un planeta. De 12 a 30 persones, un projector i 150 minuts per acordar què cal canviar.**

Som al 2027. L'assemblea mundial ha decidit superar el capitalisme, però el món encara depèn dels combustibles fòssils, de l'agricultura industrial i de cadenes de subministrament desiguals. Ho podeu canviar. Qui n'ha d'assumir el cost?

La sala es reparteix en quatre o cinc regions, i cada persona porta un ministeri. En cinc rondes, del 2027 al 2052, les regions negocien un sol pla amb un pressupost comú i el voten. Una simulació del clima, l'energia, els aliments i el sòl mostra després com ha canviat el món. Tothom comparteix el mateix planeta: ningú no guanya sol.

El joc és una adaptació de [Half-Earth Socialism: The Game](https://play.half.earth), basat en el llibre de Troy Vettese i Drew Pendergrass. També s'inspira en la proposta d'E. O. Wilson de reservar mig planeta per a la natura i en el joc de taula [Daybreak](https://daybreakgame.org). Va néixer perquè [acTe](https://assembleaecosocial.cat), l'Assemblea Catalana per la Transició Ecosocial, en volia una versió per jugar en grup.

Els resultats serveixen per debatre. No són una previsió.

- [Jugueu-hi al navegador](https://almosthalf.earth/play/)
- [Consulteu les cartes](https://almosthalf.earth/cards/?lang=ca)
- [Com es posa en marxa](#run-the-assembly) (en anglès)

## En español

**Un juego cooperativo sobre cómo planificar un planeta. De 12 a 30 personas, un proyector y 150 minutos para acordar qué hay que cambiar.**

Estamos en 2027. La asamblea mundial ha decidido superar el capitalismo, pero el mundo aún depende de los combustibles fósiles, de la agricultura industrial y de cadenas de suministro desiguales. Podéis cambiarlo. ¿Quién debe asumir el coste?

La sala se reparte en cuatro o cinco regiones, y cada persona lleva un ministerio. En cinco rondas, de 2027 a 2052, las regiones negocian un solo plan con un presupuesto común y lo votan. Una simulación del clima, la energía, los alimentos y el suelo muestra después cómo ha cambiado el mundo. Se comparte el mismo planeta: nadie gana por su cuenta.

El juego es una adaptación de [Half-Earth Socialism: The Game](https://play.half.earth), basado en el libro de Troy Vettese y Drew Pendergrass. También se inspira en la propuesta de E. O. Wilson de reservar medio planeta para la naturaleza y en el juego de mesa [Daybreak](https://daybreakgame.org). Nació porque [acTe](https://assembleaecosocial.cat), la Asamblea Catalana por la Transición Ecosocial, quería una versión para jugar en grupo.

Los resultados sirven para debatir. No son una previsión.

- [Jugad en el navegador](https://almosthalf.earth/play/)
- [Consultad las cartas](https://almosthalf.earth/cards/?lang=es)
- [Cómo se pone en marcha](#run-the-assembly) (en inglés)
