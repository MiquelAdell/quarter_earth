"use strict";
// Projected introduction. It shares the language selector and the timed "All"
// rotation with app.js, which loads after this file and calls these functions.
const intro = (() => {
  const REGIONS = [
    {
      art: ["ene", 19],
      text: [
        "Protect livelihoods while transforming an energy-intensive economy.",
        "Protegiu els mitjans de vida mentre transformeu una economia intensiva en energia.",
        "Proteged los medios de vida mientras transformáis una economía intensiva en energía.",
      ],
    },
    {
      art: ["bio", 28],
      text: [
        "Protect ecosystems while improving material conditions.",
        "Protegiu els ecosistemes i milloreu les condicions materials.",
        "Proteged los ecosistemas y mejorad las condiciones materiales.",
      ],
    },
    {
      art: ["cit", 21],
      text: [
        "Cut warming and protect vulnerable coastal communities.",
        "Reduïu l’escalfament i protegiu les comunitats costaneres vulnerables.",
        "Reducid el calentamiento y proteged las comunidades costeras vulnerables.",
      ],
    },
    {
      art: ["foo", 30],
      text: [
        "Secure food and care for agricultural land.",
        "Garantiu l’alimentació i cuideu les terres agrícoles.",
        "Garantizad la alimentación y cuidad las tierras agrícolas.",
      ],
    },
    {
      art: ["soc", 15],
      text: [
        "Expand access to energy and basic services.",
        "Amplieu l’accés a l’energia i als serveis bàsics.",
        "Ampliad el acceso a la energía y a los servicios básicos.",
      ],
    },
  ];
  const MINISTRIES = [
    {
      art: ["bio", 5],
      name: ["Environment", "Medi ambient", "Medio ambiente"],
      text: [
        "How will this affect biodiversity and land?",
        "Com afectarà això la biodiversitat i el sòl?",
        "¿Cómo afectará esto a la biodiversidad y al suelo?",
      ],
    },
    {
      art: ["ene", 10],
      name: ["Energy", "Energia", "Energía"],
      text: [
        "Will energy remain available as emissions fall?",
        "Hi haurà prou energia mentre baixin les emissions?",
        "¿Habrá suficiente energía mientras bajan las emisiones?",
      ],
    },
    {
      art: ["foo", 12],
      name: ["Agriculture", "Agricultura", "Agricultura"],
      text: [
        "Can people be fed within land and water limits?",
        "Podrem alimentar tothom dins dels límits de sòl i aigua?",
        "¿Podremos alimentar a todo el mundo dentro de los límites de suelo y agua?",
      ],
    },
    {
      art: ["soc", 3],
      name: ["Social affairs", "Afers socials", "Asuntos sociales"],
      text: [
        "Who bears the costs? What happens to contentedness?",
        "Qui assumeix els costos? Què passa amb la satisfacció?",
        "¿Quién asume los costes? ¿Qué ocurre con la satisfacción?",
      ],
    },
    {
      art: ["cit", 50],
      name: [
        "Industry and research",
        "Indústria i recerca",
        "Industria e investigación",
      ],
      text: [
        "What production and research will this future need?",
        "Quina producció i recerca necessita aquest futur?",
        "¿Qué producción e investigación necesita este futuro?",
      ],
    },
  ];
  const ROLES = [
    {
      art: ["ene", 44],
      name: ["Representative", "Representant", "Representante"],
      text: [
        "Negotiates for the table and breaks its ties. A different person each round.",
        "Negocia en nom de la taula i en desfà els empats. Canvia a cada ronda.",
        "Negocia en nombre de la mesa y deshace sus empates. Cambia en cada ronda.",
      ],
    },
    {
      art: ["foo", 6],
      name: ["Presidency", "Presidència", "Presidencia"],
      text: [
        "Drafts the shared plan for the round. The app draws the order.",
        "Redacta el pla comú de la ronda. L’aplicació en sorteja l’ordre.",
        "Redacta el plan común de la ronda. La aplicación sortea el orden.",
      ],
    },
    {
      art: ["bio", 36],
      name: ["Agenda", "Agenda", "Agenda"],
      text: [
        "Two regions can each save one unfunded project for the next round.",
        "Dues regions poden reservar cadascuna un projecte no finançat per a la ronda següent.",
        "Dos regiones pueden reservar cada una un proyecto no financiado para la ronda siguiente.",
      ],
    },
    {
      art: ["cit", 41],
      name: ["Facilitator", "Facilitació", "Facilitación"],
      text: [
        "Runs the app, keeps time and enters every decision.",
        "Porta l’aplicació, controla el temps i introdueix totes les decisions.",
        "Lleva la aplicación, controla el tiempo e introduce todas las decisiones.",
      ],
    },
  ];
  const FACTS = [
    {
      art: ["ene", 48],
      name: ["5 rounds", "5 rondes", "5 rondas"],
      text: [
        "Each round covers five years. The app offers eight to ten projects that change the world.",
        "Cada ronda són cinc anys. L’aplicació ofereix de vuit a deu projectes que canvien el món.",
        "Cada ronda son cinco años. La aplicación ofrece de ocho a diez proyectos que cambian el mundo.",
      ],
    },
    {
      art: ["bio", 26],
      name: ["1 shared plan", "1 pla comú", "1 plan común"],
      text: [
        "The regions negotiate a single plan and vote on it. Each region has one vote.",
        "Les regions negocien un sol pla i el voten. Cada regió té un vot.",
        "Las regiones negocian un solo plan y lo votan. Cada región tiene un voto.",
      ],
    },
    {
      art: ["cit", 23],
      name: ["1 world", "1 món", "1 mundo"],
      text: [
        "Every decision affects the same planet. Nobody wins alone.",
        "Totes les decisions afecten el mateix planeta. Ningú no guanya sol.",
        "Todas las decisiones afectan al mismo planeta. Nadie gana en solitario.",
      ],
    },
  ];
  const STEPS = [
    [
      2,
      ["Reveal", "Presentació", "Presentación"],
      [
        "Eight to ten available projects.",
        "De vuit a deu projectes disponibles.",
        "De ocho a diez proyectos disponibles.",
      ],
    ],
    [
      5,
      ["Tables", "Taules", "Mesas"],
      [
        "Agree what you want and your conditions for a yes.",
        "Acordeu què voleu i amb quines condicions votaríeu que sí.",
        "Acordad qué queréis y con qué condiciones votaríais que sí.",
      ],
    ],
    [
      5,
      ["Negotiation", "Negociació", "Negociación"],
      [
        "Representatives negotiate one shared plan.",
        "Les persones representants negocien un sol pla comú.",
        "Las personas representantes negocian un solo plan común.",
      ],
    ],
    [
      2,
      ["Vote", "Votació", "Votación"],
      [
        "Each table decides and writes down its top three projects.",
        "Cada taula decideix i escriu els seus tres projectes prioritaris.",
        "Cada mesa decide y escribe sus tres proyectos prioritarios.",
      ],
    ],
    [
      2,
      ["Resolution", "Resolució", "Resolución"],
      [
        "The facilitator enters the decision.",
        "La facilitació introdueix la decisió.",
        "La facilitación introduce la decisión.",
      ],
    ],
    [
      2,
      ["Results", "Resultats", "Resultados"],
      [
        "See how the world has changed.",
        "Mireu com ha quedat el món.",
        "Mirad cómo ha quedado el mundo.",
      ],
    ],
  ];
  const METRICS = [
    [
      "↓",
      ["Warming", "Escalfament", "Calentamiento"],
      [
        "Temperature rise since preindustrial times.",
        "Augment de la temperatura des de l’època preindustrial.",
        "Aumento de la temperatura desde la época preindustrial.",
      ],
    ],
    [
      "↓",
      ["Emissions", "Emissions", "Emisiones"],
      [
        "Greenhouse gases per year.",
        "Gasos d’efecte hivernacle per any.",
        "Gases de efecto invernadero por año.",
      ],
    ],
    [
      "↓",
      [
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      ["Harm to nature.", "Dany a la natura.", "Daño a la naturaleza."],
    ],
    [
      "↑",
      ["Contentedness", "Satisfacció", "Satisfacción"],
      [
        "How satisfied people are. It sets the budget for each round.",
        "Com de satisfeta està la gent. Determina el pressupost de cada ronda.",
        "Lo satisfecha que está la gente. Determina el presupuesto de cada ronda.",
      ],
    ],
  ];
  const TEXT = {
    skip: ["Skip introduction", "Omet la introducció", "Omitir introducción"],
    back: ["Back", "Enrere", "Atrás"],
    next: ["Next", "Següent", "Siguiente"],
    begin: ["Begin", "Comencem", "Empezamos"],
    resume: ["Return to the game", "Torna al joc", "Volver al juego"],
    slide: ["Slide", "Diapositiva", "Diapositiva"],
  };

  const photo = ([category, id]) =>
    `<div class="poster ${category}"><img alt="" src="photos/${id}.jpg"></div>`;
  const heading = (title, lead) =>
    `<div class="intro-head"><h2>${tr(title)}</h2>${lead ? `<p>${tr(lead)}</p>` : ""}</div>`;
  const people = (items) =>
    `<div class="intro-grid" style="--columns:${items.length}">${items
      .map(
        ({ art, name, text }) =>
          `<article class="${art[0]}">${photo(art)}<h3>${tr(name)}</h3><p>${tr(text)}</p></article>`,
      )
      .join("")}</div>`;
  const note = (text) => `<p class="intro-note">${tr(text)}</p>`;

  const cover = () =>
    `<div class="intro-cover"><div class="intro-strips" aria-hidden="true">${[
      ["ene", 10],
      ["foo", 12],
      ["bio", 5],
      ["cit", 6],
      ["soc", 44],
      ["cli", 23],
    ]
      .map(photo)
      .join(
        "",
      )}</div><div class="intro-title"><div class="brand"><i aria-hidden="true"></i>AlmostHalfEarth</div><h2>${tr(words.title)}</h2><p>2027 → 2052</p></div></div>`;

  const story = () =>
    `<div class="intro-split">${photo(["ene", 16])}<div><strong class="intro-year">2027</strong><h2>${tr(
      [
        "The world is starting to move beyond capitalism.",
        "El món comença a superar el capitalisme.",
        "El mundo empieza a superar el capitalismo.",
      ],
    )}</h2><p>${tr([
      "The world has already warmed by 1.5 °C. We still depend on fossil fuels, industrial farming and unequal supply chains. You can change them.",
      "El món ja s’ha escalfat 1,5 °C. Encara depenem dels combustibles fòssils, de l’agricultura industrial i de cadenes de subministrament desiguals. Podeu canviar-ho.",
      "El mundo ya se ha calentado 1,5 °C. Todavía dependemos de los combustibles fósiles, de la agricultura industrial y de cadenas de suministro desiguales. Podéis cambiarlo.",
    ])}</p><p class="intro-question">${tr([
      "Who should carry the cost?",
      "Qui n’hauria d’assumir el cost?",
      "¿Quién debería asumir el coste?",
    ])}</p></div></div>`;

  const game = () =>
    heading(
      ["What are we playing?", "A què juguem?", "¿A qué jugamos?"],
      [
        "All the tables plan 25 years of the world’s future together.",
        "Entre totes les taules planifiquem 25 anys del futur del món.",
        "Entre todas las mesas planificamos 25 años del futuro del mundo.",
      ],
    ) +
    `<ol class="intro-timeline">${[2027, 2032, 2037, 2042, 2047, 2052].map((y) => `<li>${y}</li>`).join("")}</ol>` +
    people(FACTS);

  const regionSlide = () =>
    heading(
      ["Who is who? The regions", "Qui és qui? Les regions", "¿Quién es quién? Las regiones"],
      ["Each table is a region.", "Cada taula és una regió.", "Cada mesa es una región."],
    ) +
    people(REGIONS.map((r, i) => ({ ...r, name: regions[i] }))) +
    note(
      config.regionalMandates
        ? [
            "With four tables, the Emerging Republics have no table of their own. Everyone shares their mandate.",
            "Amb quatre taules, les Repúbliques Emergents no en tenen cap de pròpia. Tothom en comparteix el mandat.",
            "Con cuatro mesas, las Repúblicas Emergentes no tienen mesa propia. Todas comparten su mandato.",
          ]
        : [
            "With four tables, the Emerging Republics have no table of their own.",
            "Amb quatre taules, les Repúbliques Emergents no en tenen cap de pròpia.",
            "Con cuatro mesas, las Repúblicas Emergentes no tienen mesa propia.",
          ],
    );

  const ministrySlide = () =>
    heading(
      ["Who is who? Your table", "Qui és qui? La vostra taula", "¿Quién es quién? Vuestra mesa"],
      [
        "Each person at the table runs a ministry and asks its question.",
        "Cada persona de la taula porta un ministeri i en fa la pregunta.",
        "Cada persona de la mesa lleva un ministerio y hace su pregunta.",
      ],
    ) +
    people(MINISTRIES) +
    note([
      "With three or four people, some run two ministries. With six, split industry and research.",
      "Amb tres o quatre persones, algunes porten dos ministeris. Amb sis, separeu indústria i recerca.",
      "Con tres o cuatro personas, algunas llevan dos ministerios. Con seis, separad industria e investigación.",
    ]);

  const roleSlide = () =>
    heading(
      ["Who is who? The assembly", "Qui és qui? L’assemblea", "¿Quién es quién? La asamblea"],
      [
        "These roles change hands during the game. Only the facilitator stays the same.",
        "Aquests papers canvien de mans durant el joc. Només la facilitació és fixa.",
        "Estos papeles cambian de manos durante el juego. Solo la facilitación es fija.",
      ],
    ) + people(ROLES);

  const mandateSlide = () => {
    const goals = ({ max, min }) =>
      [
        ...Object.entries(max).map((goal) => [...goal, "≤"]),
        ...Object.entries(min).map((goal) => [...goal, "≥"]),
      ]
        .map(
          ([key, value, sign]) =>
            `<li>${escapeHTML(tr(mandates.labels[key]))} <b>${sign} ${key === "temp" ? number(value) : value}${mandates.units[key]}</b></li>`,
        )
        .join("");
    const redLines = ({ avoid }) =>
      avoid
        .map(
          (id) =>
            `<li><b>#${id}</b> ${escapeHTML(tr(cards.find((c) => c.id === id).name))}</li>`,
        )
        .join("");
    return (
      heading(
        ["What does each region promise?", "Què promet cada regió?", "¿Qué promete cada región?"],
        [
          "Mandates are public. They describe the whole world in 2052.",
          "Els mandats són públics. Descriuen el món sencer el 2052.",
          "Los mandatos son públicos. Describen el mundo entero en 2052.",
        ],
      ) +
      `<div class="intro-grid intro-mandates" style="--columns:5">${mandates.regions
        .map(
          (region, i) =>
            `<article class="${REGIONS[i].art[0]}"><h3>${tr(regions[i])}</h3><h4>${tr(["In 2052", "El 2052", "En 2052"])}</h4><ul>${goals(region)}</ul><h4 class="red">${tr(["Red line", "Línia vermella", "Línea roja"])}</h4><ul>${redLines(region)}</ul></article>`,
        )
        .join("")}</div>` +
      note([
        "Red lines do not forbid a project. They show what a region would be giving up. Ask for something in return.",
        "Les línies vermelles no prohibeixen cap projecte. Mostren a què renunciaria la regió. Demaneu alguna cosa a canvi.",
        "Las líneas rojas no prohíben ningún proyecto. Muestran a qué renunciaría la región. Pedid algo a cambio.",
      ])
    );
  };

  const roundSlide = () =>
    heading(
      ["How does a round work?", "Com va una ronda?", "¿Cómo funciona una ronda?"],
      ["18 minutes, five times.", "18 minuts, cinc vegades.", "18 minutos, cinco veces."],
    ) +
    `<ol class="intro-steps">${STEPS.map(
      ([minutes, name, text]) =>
        `<li><span>${minutes} min</span><h3>${tr(name)}</h3><p>${tr(text)}</p></li>`,
    ).join("")}</ol><div class="intro-outcomes"><p><b>✓ ${tr([
      "The plan passes",
      "S’aprova el pla",
      "Se aprueba el plan",
    ])}</b>${tr([
      "More than half of the regions say yes. In a 2–2 tie, the presiding region’s vote decides. If the facilitator presides, the plan fails.",
      "Més de la meitat de les regions voten que sí. Si hi ha empat a dos, decideix el vot de la regió que presideix. Si presideix la facilitació, el pla es rebutja.",
      "Más de la mitad de las regiones votan que sí. Si hay empate a dos, decide el voto de la región que preside. Si preside la facilitación, el plan se rechaza.",
    ])}</p><p><b>✗ ${tr([
      "The plan fails",
      "Es rebutja el pla",
      "Se rechaza el plan",
    ])}</b>${tr([
      "75% of the budget remains, split equally. It funds each region’s top three projects where regions can pay for them together.",
      "Queda el 75% del pressupost, a parts iguals. Finança els tres projectes prioritaris de cada regió que les regions puguin pagar juntes.",
      "Queda el 75% del presupuesto, a partes iguales. Financia los tres proyectos prioritarios de cada región que las regiones puedan pagar juntas.",
    ])}</p></div>`;

  const worldSlide = () => {
    const card = cards.find((c) => c.id === 9);
    return (
      heading([
        "What will you see on screen?",
        "Què veureu a la pantalla?",
        "¿Qué veréis en la pantalla?",
      ]) +
      `<div class="intro-world"><div><article class="card ${card.category}"><div class="poster"><img alt="" src="photos/${card.id}.jpg"><span>#${String(card.id).padStart(2, "0")}</span></div><small><b>${escapeHTML(tr(card.theme))}</b><span>${card.cost} ${tr(words.unit)}</span><span>${card.delay} ${tr(["years", "anys", "años"])}</span></small><strong>${escapeHTML(tr(card.name))}</strong><p>${escapeHTML(tr(card.text))}</p></article><p><b>${tr(words.unit)}</b> ${tr(
        [
          "Political capital. What the project costs.",
          "Capital polític. El que costa el projecte.",
          "Capital político. Lo que cuesta el proyecto.",
        ],
      )}</p><p><b>${tr(["Years", "Anys", "Años"])}</b> ${tr([
        "The time it takes to have an effect.",
        "El temps que triga a tenir efecte.",
        "El tiempo que tarda en tener efecto.",
      ])}</p></div><ul class="intro-metrics">${METRICS.map(
        ([arrow, name, text]) =>
          `<li><i aria-hidden="true">${arrow}</i><div><h3>${tr(name)}</h3><p>${tr(text)}</p></div><b>${tr(
            arrow === "↑"
              ? ["Higher is better", "Com més, millor", "Cuanto más, mejor"]
              : ["Lower is better", "Com menys, millor", "Cuanto menos, mejor"],
          )}</b></li>`,
      ).join("")}</ul></div>`
    );
  };

  const allSlides = () => [
    cover,
    story,
    game,
    regionSlide,
    ministrySlide,
    roleSlide,
    ...(config.regionalMandates ? [mandateSlide] : []),
    roundSlide,
    worldSlide,
  ];
  let slides = [],
    current = 0,
    scroll = 0;
  const isOpen = () => document.body.classList.contains("intro-open");

  function render() {
    if (!isOpen()) return;
    const last = current === slides.length - 1;
    delete $("introStage").dataset.enter;
    $("introStage").innerHTML = slides[current]();
    $("introStage").dataset.slide = current + 1;
    $("introSkip").textContent = tr(TEXT.skip);
    $("introSkip").style.visibility = last ? "hidden" : "";
    $("introBack").textContent = tr(TEXT.back);
    $("introBack").disabled = current === 0;
    $("introNext").textContent = tr(
      last ? (session ? TEXT.resume : TEXT.begin) : TEXT.next,
    );
    [...$("introDots").children].forEach((dot, i) => {
      dot.setAttribute("aria-current", String(i === current));
      dot.setAttribute("aria-label", `${tr(TEXT.slide)} ${i + 1}`);
    });
    $("introLanguages").hidden = !cycling;
    $("introLanguages").innerHTML = ["EN", "CA", "ES"]
      .map((code, i) => `<span${i === language ? ' class="on"' : ""}>${code}</span>`)
      .join("");
  }
  function go(index) {
    if (index >= slides.length) return close();
    current = Math.max(0, index);
    // Each slide gets a full interval before the language changes.
    nextSwitch = Date.now() + CYCLE_MS;
    render();
    // Animate slide changes only. A language change stays still.
    void $("introStage").offsetWidth;
    $("introStage").dataset.enter = "";
  }
  function open() {
    scroll = window.scrollY;
    document.body.classList.add("intro-open");
    go(0);
  }
  function close() {
    document.body.classList.remove("intro-open");
    window.scrollTo(0, scroll);
  }
  function setup() {
    slides = allSlides();
    $("introLanguages").style.setProperty("--cycle", `${CYCLE_MS}ms`);
    $("introDots").append(
      ...slides.map((_, i) => {
        const dot = document.createElement("button");
        dot.onclick = () => go(i);
        return dot;
      }),
    );
    $("introSkip").onclick = close;
    $("introBack").onclick = () => go(current - 1);
    $("introNext").onclick = () => go(current + 1);
    $("introOpen").onclick = open;
    // After a mouse click, keep Space and the arrows moving the slides.
    $("intro").addEventListener("click", (e) => {
      if (e.detail) document.activeElement.blur();
    });
    document.addEventListener("keydown", (e) => {
      if (!isOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches("select,input")) return;
      if (e.key === "Escape") return close();
      if (e.key === " " && e.target.matches("button")) return;
      const step = {
        ArrowRight: 1,
        PageDown: 1,
        " ": 1,
        ArrowLeft: -1,
        PageUp: -1,
      }[e.key];
      if (!step) return;
      e.preventDefault();
      // A held key should not run past the last slide and close.
      if (!e.repeat) go(current + step);
    });
  }
  return { setup, open, render, isOpen, METRICS };
})();
