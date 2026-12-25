"use strict";
// Results of one round: what was funded, how the world moved and what is still
// to come. app.js loads after this file and shares its state and language.
const results = (() => {
  const TEXT = {
    passed: ["The plan passed", "S’ha aprovat el pla", "Se ha aprobado el plan"],
    failed: [
      "The plan was rejected",
      "S’ha rebutjat el pla",
      "Se ha rechazado el plan",
    ],
    votes: ["voted yes", "hi han votat a favor", "han votado a favor"],
    funded: ["Funded", "Finançat", "Financiado"],
    contingency: [
      "Funded by regional priorities",
      "Finançat segons les prioritats regionals",
      "Financiado según las prioridades regionales",
    ],
    payers: ["Paid by", "Pagat per", "Pagado por"],
    none: [
      "No projects were funded. The world followed its own course.",
      "No s’ha finançat cap projecte. El món ha seguit el seu curs.",
      "No se ha financiado ningún proyecto. El mundo ha seguido su curso.",
    ],
    without: [
      "Without these projects",
      "Sense aquests projectes",
      "Sin estos proyectos",
    ],
    projects: [
      "What did each project change?",
      "Què ha canviat cada projecte?",
      "¿Qué ha cambiado cada proyecto?",
    ],
    legend: [
      "Compared with the same world without that project",
      "En comparació amb el mateix món sense el projecte",
      "En comparación con el mismo mundo sin el proyecto",
    ],
    better: ["Better", "Millora", "Mejora"],
    worse: ["Worse", "Empitjora", "Empeora"],
    loading: ["Calculating…", "S’està calculant…", "Calculando…"],
    error: [
      "The effects could not be calculated.",
      "No s’han pogut calcular els efectes.",
      "No se han podido calcular los efectos.",
    ],
    building: ["Ready in", "A punt el", "Listo en"],
    earlier: ["Funded in", "Finançat el", "Financiado en"],
    unseen: [
      "No visible change yet",
      "Encara no s’hi veu cap canvi",
      "Todavía no se ve ningún cambio",
    ],
    small: [
      "Too small to show in the indicators",
      "Massa petit per notar-se en els indicadors",
      "Demasiado pequeño para notarse en los indicadores",
    ],
    later: ["Still to come", "Encara ha d’arribar", "Todavía por llegar"],
    next: ["Next round", "Ronda següent", "Ronda siguiente"],
    end: ["See the final world", "Mira el món final", "Ver el mundo final"],
    back: ["Return to the game", "Torna al joc", "Volver al juego"],
  };
  const points = [" pts", " pts", " pts"];
  // better is the direction that improves the indicator.
  const INDICATORS = {
    temp: {
      name: ["Warming", "Escalfament", "Calentamiento"],
      unit: [" °C", " °C", " °C"],
      digits: 2,
      better: -1,
    },
    emissions: {
      name: ["Emissions", "Emissions", "Emisiones"],
      unit: [" Gt", " Gt", " Gt"],
      better: -1,
    },
    bio: {
      name: [
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      unit: ["", "", ""],
      better: -1,
    },
    mood: {
      name: ["Wellbeing", "Benestar", "Bienestar"],
      unit: ["", "", ""],
      better: 1,
    },
    food: { name: ["Food", "Aliments", "Alimentos"], unit: points, better: 1 },
    power: {
      name: ["Electricity", "Electricitat", "Electricidad"],
      unit: points,
      better: 1,
    },
    fuel: {
      name: ["Fuel", "Combustible", "Combustible"],
      unit: points,
      better: 1,
    },
    land: {
      name: ["Land use", "Ús del sòl", "Uso del suelo"],
      unit: points,
      better: -1,
    },
    water: {
      name: ["Water use", "Ús d’aigua", "Uso de agua"],
      unit: points,
      better: -1,
    },
  };
  const percent = (key) => [(row) => number(row[key]), () => "%"];
  const energy = (key) => [
    (row) =>
      Math.round(row[key] / 1e9).toLocaleString(["en", "ca", "es"][language]),
    () => " TWh",
  ];
  const population = [
    (row) => {
      const people = row.regions.reduce((sum, region) => sum + region[2], 0);
      return language ? (people / 1e6).toFixed(0) : number(people / 1e9, 2);
    },
    () => tr([" billion", " milions", " millones"]),
  ];
  const DETAILS = [
    [
      ["Food available", "Aliments disponibles", "Alimentos disponibles"],
      percent("food"),
      (row) => row.food < 99.95,
    ],
    [
      ["Electricity available", "Electricitat disponible", "Electricidad disponible"],
      percent("power"),
      (row) => row.power < 99.95,
    ],
    [
      ["Fuel available", "Combustible disponible", "Combustible disponible"],
      percent("fuel"),
      (row) => row.fuel < 99.95,
    ],
    [["Land use", "Ús del sòl", "Uso del suelo"], percent("land"), (row) => row.land > 90],
    [["Water use", "Ús d’aigua", "Uso de agua"], percent("water"), (row) => row.water > 90],
    [
      ["Power demand", "Demanda elèctrica", "Demanda eléctrica"],
      energy("demand"),
    ],
    [
      ["Fuel demand", "Demanda de combustible", "Demanda de combustible"],
      energy("fuelDemand"),
    ],
    [["Population", "Població", "Población"], population],
  ];

  const signed = (value, digits) =>
    (value > 0 ? "+" : value < 0 ? "−" : "") + number(Math.abs(value), digits);
  const effect = ([key, value]) => {
    const { name, unit, digits = 1, better } = INDICATORS[key];
    const good = value * better > 0;
    return `<li class="${good ? "better" : "worse"}">${tr(name)} <b>${signed(value, digits)}${tr(unit)}</b></li>`;
  };

  let index = null,
    fresh = false,
    request = 0,
    effects = null,
    failed = false;
  const isOpen = () => document.body.classList.contains("results-open");

  function metrics(before, now) {
    return ["temp", "emissions", "bio", "mood"]
      .map((key) => {
        const { name, unit, digits = 1 } = INDICATORS[key];
        // Subtract the displayed values so that the sum on screen adds up.
        const [from, to] = [before, now].map((r) => r[key].toFixed(digits));
        const change = Number((to - from).toFixed(digits));
        const without = effects
          ? number(effects.without[key], digits) + tr(unit)
          : "…";
        return `<li><h3>${tr(name)}</h3><p class="move">${number(from, digits)} → <strong>${number(to, digits)}${tr(unit)}</strong> <span>${signed(change, digits)}</span></p>${
          state.decisions[index].funded.length
            ? `<p>${tr(TEXT.without)}: <b>${without}</b></p>`
            : ""
        }</li>`;
      })
      .join("");
  }
  function outcome(id, year) {
    if (failed) return `<p>${tr(TEXT.error)}</p>`;
    if (!effects) return `<p>${tr(TEXT.loading)}</p>`;
    const { online, now, later } = effects.projects.find((p) => p.id === id);
    const changes = Object.entries(now);
    const status =
      online > year
        ? `<p class="building">${tr(TEXT.building)} ${online}</p>`
        : changes.length
          ? `<ul>${changes.map(effect).join("")}</ul>`
          : `<p>${tr(later.length ? TEXT.unseen : TEXT.small)}</p>`;
    const hint = later.length
      ? `<p class="later"><b>${tr(TEXT.later)}</b> ${later.map((key) => tr(INDICATORS[key].name)).join(", ")}</p>`
      : "";
    return status + hint;
  }
  function project(id, year) {
    const card = cards.find((c) => c.id === id);
    const since = state.decisions.findIndex((d) => d.funded.includes(id));
    const origin =
      since < index
        ? `<small>${tr(TEXT.earlier)} ${2027 + since * 5}</small>`
        : "";
    const { funded, payers } = state.decisions[index];
    const paid = payers?.[funded.indexOf(id)];
    const backers = paid
      ? `<small>${tr(TEXT.payers)} ${paid.map((i) => escapeHTML(tr(regions[i]))).join(" + ")}</small>`
      : "";
    return `<article class="${card.category}"><div class="poster"><img alt="" src="/photos/${id}.jpg"><span>#${String(id).padStart(2, "0")}</span></div><h3>${escapeHTML(tr(card.name))}</h3><div class="outcome">${origin}${backers}${outcome(id, year)}</div></article>`;
  }
  // Projects from earlier rounds that came into operation during this one.
  const arriving = (year) =>
    state.decisions.slice(0, index).flatMap(({ funded }, i) =>
      funded.filter(
        (id) => 2027 + i * 5 + cards.find((c) => c.id === id).delay === year,
      ),
    );

  function render() {
    if (!isOpen()) return;
    const { passed, funded } = state.decisions[index];
    const [before, now] = state.rows.slice(index, index + 2);
    const yes = session.history[index].votes.filter(Boolean).length;
    const cost = funded.reduce(
      (sum, id) => sum + cards.find((c) => c.id === id).cost,
      0,
    );
    const shown = [...funded, ...arriving(now.year)];
    const summary = funded.length
      ? `${tr(passed ? TEXT.funded : TEXT.contingency)}: ${cost} PC`
      : tr(TEXT.none);
    $("resultsStage").innerHTML =
      `<div class="results-head"><strong>${before.year} → ${now.year}</strong><h2>${passed ? "✓" : "✗"} ${tr(passed ? TEXT.passed : TEXT.failed)}</h2><p>${yes}/${session.tables} ${tr(TEXT.votes)} · ${summary}</p></div>` +
      `<ul class="results-metrics">${metrics(before, now)}</ul>` +
      `<dl class="results-details">${DETAILS.map(
        ([name, [format, unit], short]) =>
          `<div${short?.(now) ? ' class="short"' : ""}><dt>${short?.(now) ? "⚠ " : ""}${tr(name)}</dt><dd>${format(before)} → <b>${format(now)}${unit()}</b></dd></div>`,
      ).join("")}</dl>` +
      (shown.length
        ? `<div class="results-title"><h2>${tr(TEXT.projects)}</h2><p>${tr(TEXT.legend)} · <span class="better">${tr(TEXT.better)}</span> <span class="worse">${tr(TEXT.worse)}</span></p></div><div class="results-projects" style="--columns:${shown.length > 5 ? Math.ceil(shown.length / 2) : shown.length};--rows:${shown.length > 5 ? 2 : 1}">${shown.map((id) => project(id, now.year)).join("")}</div>`
        : "");
    $("resultsClose").textContent = tr(
      !fresh ? TEXT.back : index === 4 ? TEXT.end : TEXT.next,
    );
  }
  async function load() {
    const current = ++request;
    effects = null;
    failed = false;
    try {
      const r = await fetch("/effects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...session, round: index }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      if (current === request) effects = result;
    } catch {
      if (current === request) failed = true;
    }
    if (current === request) render();
  }
  function open(round, afterVote = false) {
    index = round;
    fresh = afterVote;
    document.body.classList.add("results-open");
    nextSwitch = Date.now() + CYCLE_MS;
    load();
    render();
    $("resultsStage").scrollTop = 0;
    $("resultsClose").focus();
  }
  function close() {
    request++;
    document.body.classList.remove("results-open");
    window.scrollTo(0, 0);
    // A freshly confirmed round starts a new year. A replay may have moved past it.
    if (fresh && index === session.history.length - 1) year.open();
  }
  function setup() {
    $("resultsClose").onclick = close;
    document.addEventListener("keydown", (e) => {
      if (!isOpen() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches("select,input")) return;
      const stage = $("resultsStage");
      const page = stage.clientHeight * 0.8;
      const ended =
        stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 8;
      // A presenter remote reads to the end before it moves on.
      const action = {
        Escape: close,
        ArrowRight: () => (ended ? close() : stage.scrollBy(0, page)),
        ArrowDown: () => stage.scrollBy(0, 60),
        ArrowUp: () => stage.scrollBy(0, -60),
        PageUp: () => stage.scrollBy(0, -page),
        ArrowLeft: () => stage.scrollBy(0, -page),
      };
      action.PageDown = action.ArrowRight;
      if (!action[e.key]) return;
      e.preventDefault();
      action[e.key]();
    });
  }
  return { setup, open, render, isOpen, INDICATORS };
})();
