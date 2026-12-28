"use strict";
const words = {
  title: ["The Assembly", "L’Assemblea", "La Asamblea"],
  resetTimer: ["Reset timer", "Reinicia el temps", "Reiniciar tiempo"],
  cards: ["Cards", "Cartes", "Cartas"],
  lookup: ["Look up the cards", "Consulteu les cartes", "Consultad las cartas"],
  lookupText: [
    "Explanations, arguments for and against, and sources for every project.",
    "Explicacions, arguments a favor i en contra, i fonts de cada projecte.",
    "Explicaciones, argumentos a favor y en contra, y fuentes de cada proyecto.",
  ],
  close: ["Close", "Tanca", "Cerrar"],
  unit: ["PC", "CP", "CP"],
  calculating: ["Calculating…", "S’està calculant…", "Calculando…"],
  setup: [
    "Start an assembly",
    "Comença una assemblea",
    "Comenzar una asamblea",
  ],
  tables: ["Tables", "Taules", "Mesas"],
  guide: ["Guide", "Guia", "Guía"],
  credits: ["Photo credits", "Crèdits de les fotos", "Créditos de las fotos"],
  start: [
    "Start · randomise presidency",
    "Comença · sorteja la presidència",
    "Empezar · sortear la presidencia",
  ],
  projects: [
    "Available projects",
    "Projectes disponibles",
    "Proyectos disponibles",
  ],
  hint: [
    "Select cards for the proposal",
    "Seleccioneu les cartes de la proposta",
    "Seleccionad las cartas de la propuesta",
  ],
  vote: ["Assembly vote", "Votació de l’assemblea", "Votación de la asamblea"],
  fallback: [
    "Plan rejected: enter each region’s top three, in order",
    "Pla rebutjat: introduïu els tres projectes prioritaris de cada regió, en ordre",
    "Plan rechazado: introducid los tres proyectos prioritarios de cada región, en orden",
  ],
  agendaChoices: [
    "Agenda regions: enter their top three to suggest the reserves",
    "Regions amb agenda: introduïu els seus tres projectes prioritaris per proposar les reserves",
    "Regiones con agenda: introducid sus tres proyectos prioritarios para proponer las reservas",
  ],
  retain: [
    "Keep up to two unfunded projects for the next round",
    "Reserveu per a la ronda següent fins a dos projectes no finançats",
    "Reservad para la ronda siguiente hasta dos proyectos no financiados",
  ],
  advance: [
    "Confirm vote and advance",
    "Confirma la votació i avança",
    "Confirmar votación y avanzar",
  ],
  history: [
    "Decision history and replay",
    "Historial i repetició",
    "Historial y repetición",
  ],
  mandates: ["Regional mandates", "Mandats regionals", "Mandatos regionales"],
  mandateHint: [
    "Current world value (2052 condition) → 2052 without intervention. Verdicts come in 2052.",
    "Valor actual del món (condició per al 2052) → 2052 sense intervenció. El resultat es decideix el 2052.",
    "Valor actual del mundo (condición para 2052) → 2052 sin intervención. El resultado se decide en 2052.",
  ],
  intro: ["Introduction", "Introducció", "Introducción"],
  new: ["New session", "Nova sessió", "Nueva sesión"],
};
const regions = [
  ["Industrial Federation", "Federació Industrial", "Federación Industrial"],
  ["Equatorial Union", "Unió Equatorial", "Unión Ecuatorial"],
  ["Coastal Alliance", "Aliança Costanera", "Alianza Costera"],
  [
    "Agricultural Commonwealth",
    "Mancomunitat Agrícola",
    "Mancomunidad Agrícola",
  ],
  ["Emerging Republics", "Repúbliques Emergents", "Repúblicas Emergentes"],
];
const RANKED = 3;
const REPLAY = ["Replay from here", "Repeteix des d’aquí", "Repetir desde aquí"];
// Rounds saved before regional rankings, and passed rounds, have no rankings.
function asDraft(decision = {}) {
  // Without a list of its own, the app suggests the reserves. See kept().
  const { proposal = [], votes = [], keep = null, rankings = [] } = decision;
  return structuredClone({ proposal, votes, keep, rankings });
}
const CYCLE_MS = 20000,
  IDLE_MS = 3000,
  LANGS = ["en", "ca", "es"];
// The website opens the game in the language of the visitor. Forget the address
// afterwards, so that a reload keeps the menu. "All" already includes it.
const asked = LANGS.indexOf(new URLSearchParams(location.search).get("lang"));
if (asked >= 0) {
  if (localStorage.getItem("qe-language") !== "all")
    localStorage.setItem("qe-language", asked);
  history.replaceState(null, "", location.pathname + location.hash);
}
let cycling = localStorage.getItem("qe-language") === "all",
  language = cycling ? 0 : Number(localStorage.getItem("qe-language") || 0),
  nextSwitch = Date.now() + CYCLE_MS,
  lastActivity = 0,
  cards = [],
  mandates = null,
  config = null,
  session = JSON.parse(localStorage.getItem("qe-session") || "null"),
  state = null,
  draft = asDraft(),
  preview = { key: "" },
  seconds = 1080,
  clock = null,
  replay = JSON.parse(localStorage.getItem("qe-replay") || "null");
const $ = (id) => document.getElementById(id),
  tr = (a) => a[language],
  // Decimal commas in Catalan and Spanish, as on the cards.
  number = (value, digits = 1) =>
    Number(value).toLocaleString(["en", "ca", "es"][language], {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    }),
  escapeHTML = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
share.adopt();
// A saved session takes seconds to recalculate. The start form would look like
// a new game, and starting one would overwrite the saved session.
$("setup").hidden = !!session;
function localise() {
  const lang = LANGS[language];
  document.documentElement.lang = lang;
  $("guide").href = `guide-${lang}.html`;
  $("credits").href = `photos/credits.html?lang=${lang}`;
  document
    .querySelectorAll("[data-i]")
    .forEach((e) => (e.textContent = tr(words[e.dataset.i])));
  $("langAll").textContent =
    tr(["All", "Tots", "Todos"]) +
    (cycling ? " · " + ["EN", "CA", "ES"][language] : "");
  $("lang").value = cycling ? "all" : language;
  intro.render();
  results.render();
  dialog.render();
  verdict.render();
  year.render();
  recap.render();
  epilogue.render();
  share.render();
  render();
}
// The backend reports problems in English.
const PROBLEMS = {
  "Proposal exceeds budget": [
    "The proposal exceeds the budget.",
    "La proposta supera el pressupost.",
    "La propuesta supera el presupuesto.",
  ],
  "Budget exceeded": [
    "The funded projects exceed the budget.",
    "Els projectes finançats superen el pressupost.",
    "Los proyectos financiados superan el presupuesto.",
  ],
  "Unavailable project": [
    "A chosen project is not available this round.",
    "Un dels projectes triats no està disponible en aquesta ronda.",
    "Uno de los proyectos elegidos no está disponible en esta ronda.",
  ],
  "Invalid retention": [
    "Check the projects saved for the next round.",
    "Reviseu els projectes reservats per a la ronda següent.",
    "Revisad los proyectos reservados para la ronda siguiente.",
  ],
};
function problem(message) {
  const known = Object.keys(PROBLEMS).find((key) => message.startsWith(key));
  if (known) return tr(PROBLEMS[known]);
  return `${tr(["Something went wrong", "Hi ha hagut un error", "Ha habido un error"])} (${message})`;
}
function saveReplay() {
  if (replay) localStorage.setItem("qe-replay", JSON.stringify(replay));
  else localStorage.removeItem("qe-replay");
}
function toggle(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
async function update() {
  document.body.classList.add("calculating");
  try {
    state = await backend.call("state", session);
    localStorage.setItem("qe-session", JSON.stringify(session));
    $("error").textContent = "";
    render();
    return true;
  } catch (e) {
    $("error").textContent = problem(e.message);
    return false;
  } finally {
    document.body.classList.remove("calculating");
  }
}
function btn(id, list, handler) {
  const b = document.createElement("button");
  b.setAttribute("aria-pressed", String(list.includes(id)));
  b.textContent = `#${id} ${tr(cards.find((c) => c.id === id)?.name || ["?", "?", "?"])}`;
  b.className = list.includes(id) ? "selected" : "";
  b.onclick = () => handler(id);
  return b;
}
function render() {
  if (!session || !state) return;
  $("setup").hidden = true;
  $("game").hidden = false;
  const row = state.rows.at(-1),
    names = [
      ["Warming", "Escalfament", "Calentamiento"],
      ["Emissions", "Emissions", "Emisiones"],
      [
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      ["Contentedness", "Satisfacció", "Satisfacción"],
    ];
  const vals = [
    `${number(row.temp, 2)} °C`,
    `${number(row.emissions)} Gt`,
    number(row.bio),
    number(row.mood),
  ];
  $("summary").innerHTML =
    `<h2>${state.year} · ${state.budget} ${tr(words.unit)} ${state.reserve ? "· " + tr(["Carryover", "Sobrant", "Sobrante"]) + " " + state.reserve : ""}</h2><p>${tr(["Presidency", "Presidència", "Presidencia"])}: ${state.president < 0 ? tr(["Facilitator", "Facilitació", "Facilitación"]) : tr(regions[state.president])}${state.agenda?.length ? ` · ${tr(["Agenda", "Agenda", "Agenda"])}: ${state.agenda.map((i) => tr(regions[i])).join(", ")}` : ""}</p><div class="metrics">${names.map((n, i) => `<div class="metric"><label>${tr(n)}</label><strong>${vals[i]}</strong></div>`).join("")}</div>${[
      "food",
      "power",
      "fuel",
    ]
      .filter((k) => row[k] < 99.95)
      .map(
        (k) =>
          `<p class="warn">⚠ ${tr({ food: ["Food", "Aliments", "Alimentos"], power: ["Electricity", "Electricitat", "Electricidad"], fuel: ["Fuel", "Combustible", "Combustible"] }[k])}: ${number(row[k])}% ${tr(["of demand met", "de la demanda coberta", "de la demanda cubierta"])}</p>`,
      )
      .join("")}`;
  $("deck").replaceChildren();
  $("deck").classList.toggle("wide", state.deck.length > 8);
  $("rankings").style.setProperty("--offers", state.deck.length || 8);
  (state.deck || []).forEach((id) => {
    const c = cards.find((x) => x.id === id);
    if (!c) return;
    const el = document.createElement("article");
    el.className = "card " + c.category;
    el.innerHTML = `<div class="poster"><img alt="" src="photos/${id}.jpg"><span>#${String(id).padStart(2, "0")}</span></div><small><b>${escapeHTML(tr(c.theme))}</b><span>${c.cost} ${tr(words.unit)}</span><span>${c.delay} ${tr(["years", "anys", "años"])}</span></small><strong>${escapeHTML(tr(c.name))}</strong><p>${escapeHTML(tr(c.text))}</p>`;
    el.append(
      btn(id, draft.proposal, (x) => {
        draft.proposal = toggle(draft.proposal, x);
        render();
      }),
    );
    $("deck").append(el);
  });
  $("proposal").textContent =
    `${tr(["Selected", "Seleccionats", "Seleccionados"])}: ${draft.proposal.join(", ") || "—"} · ${draft.proposal.reduce((s, id) => s + (cards.find((c) => c.id === id)?.cost || 0), 0)} ${tr(words.unit)}`;
  $("votes").replaceChildren();
  for (let i = 0; i < session.tables; i++) {
    const label = document.createElement("label");
    label.textContent = tr(regions[i]) + " ";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!draft.votes[i];
    input.setAttribute("aria-label", `${tr(regions[i])} YES`);
    input.onchange = () => {
      draft.votes[i] = input.checked;
      render();
    };
    label.append(input, " " + tr(["Yes", "Sí", "Sí"]));
    $("votes").append(label);
  }
  renderRankings();
  const spoken = unkeepable(),
    reserved = kept();
  $("keep").replaceChildren(
    ...state.deck
      .filter((id) => state.keepable.includes(id) && !spoken.includes(id))
      .map((id) =>
        btn(id, reserved, (x) => {
          draft.keep = toggle(draft.keep ?? reserved, x);
          render();
        }),
      ),
  );
  $("keep").parentElement.hidden = session.history.length === 5;
  $("deck").parentElement.hidden = session.history.length === 5;
  $("keep").previousElementSibling.hidden = session.history.length >= 4;
  report(row);
  $("mandateSection").hidden = !config.regionalMandates;
  if (config.regionalMandates) renderMandates(row);
  renderControls();
  $("history").replaceChildren();
  session.history.forEach((h, i) => {
    const year = 2027 + i * 5;
    const p = document.createElement("p");
    p.textContent = `${year}: ${state.decisions[i].funded.join(", ") || "—"} · ${state.decisions[i].passed ? "✓" : "✗"} ${h.votes.filter(Boolean).length}/${session.tables} `;
    const b = document.createElement("button");
    b.textContent = tr(REPLAY);
    b.disabled = !!replay;
    b.onclick = async () => {
      if (
        await dialog.ask({
          title: [
            "Explore an alternative?",
            "Voleu explorar una alternativa?",
            "¿Queréis explorar una alternativa?",
          ],
          text: [
            `The assembly returns to ${year}. Your original session will be saved.`,
            `L’assemblea torna al ${year}. Es desarà la sessió original.`,
            `La asamblea vuelve a ${year}. Se guardará la sesión original.`,
          ],
          confirm: REPLAY,
        })
      ) {
        replay = {
          original: structuredClone(session),
          later: structuredClone(session.history.slice(i + 1)),
        };
        saveReplay();
        session.history = session.history.slice(0, i);
        draft = asDraft(h);
        await update();
      }
    };
    const review = document.createElement("button");
    review.textContent = tr(["Results", "Resultats", "Resultados"]);
    review.onclick = () => results.open(i);
    p.append(b, " ", review);
    $("history").append(p);
  });
  $("advance").disabled =
    session.history.length >= 5 || $("advance").dataset.invalid === "true";
  $("ending").innerHTML = "";
  if (session.history.length >= 5) {
    const title = document.createElement("h2");
    title.textContent = tr(recap.TEXT.title);
    const review = document.createElement("button");
    review.className = "primary";
    review.textContent = tr(recap.TEXT.open);
    review.onclick = recap.open;
    $("ending").append(title, review);
    const table = document.createElement("table");
    table.className = "comparison";
    const headings = [
      tr(["Indicator", "Indicador", "Indicador"]),
      tr(["Starting world", "Món inicial", "Mundo inicial"]),
      tr(["No intervention", "Sense intervenció", "Sin intervención"]),
      tr(["Our world", "El nostre món", "Nuestro mundo"]),
    ];
    const rows = [
      ["temp", "Warming", "Escalfament", "Calentamiento"],
      ["emissions", "Emissions", "Emissions", "Emisiones"],
      [
        "bio",
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      ["mood", "Contentedness", "Satisfacció", "Satisfacción"],
      [
        "food",
        "Food availability (%)",
        "Disponibilitat d’aliments (%)",
        "Disponibilidad de alimentos (%)",
      ],
      [
        "power",
        "Electricity availability (%)",
        "Disponibilitat elèctrica (%)",
        "Disponibilidad eléctrica (%)",
      ],
      [
        "fuel",
        "Fuel availability (%)",
        "Disponibilitat de combustible (%)",
        "Disponibilidad de combustible (%)",
      ],
    ];
    const fmt = (v, key) =>
      typeof v === "number" ? number(v, key === "temp" ? 2 : 1) : "—";
    table.innerHTML =
      "<thead><tr>" +
      headings
        .map((h) => '<th scope="col">' + escapeHTML(h) + "</th>")
        .join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          ([key, ...label]) =>
            '<tr><th scope="row">' +
            escapeHTML(tr(label)) +
            "</th>" +
            [state.rows[0], state.baseline, row]
              .map((r) => "<td>" + fmt(r?.[key], key) + "</td>")
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody>";
    $("ending").append(table);
    const question = document.createElement("h2");
    question.textContent = tr(recap.TEXT.question);
    $("ending").append(question, epilogue.button());
    if (share.available()) $("ending").append(" ", share.button());
  }
}
$("start").onclick = async () => {
  const tables = Number($("tables").value);
  function shuffle() {
    const order = Array.from({ length: tables }, (_, i) => i);
    for (let i = tables - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }
  session = { ...share.start(), tables, order: shuffle(), agendaOrder: shuffle(), history: [] };
  draft = asDraft();
  if (await update()) year.open();
};
$("advance").onclick = async () => {
  const yes = draft.votes.filter(Boolean).length,
    count = `${yes}/${session.tables}`,
    next = state.year + 5;
  const confirmed = await dialog.ask({
    title: [
      "Confirm this round?",
      "Confirmeu aquesta ronda?",
      "¿Confirmáis esta ronda?",
    ],
    text: [
      `Votes in favour: ${count}. The world moves on to ${next}.`,
      `Vots a favor: ${count}. El món avança fins al ${next}.`,
      `Votos a favor: ${count}. El mundo avanza hasta ${next}.`,
    ],
    confirm: words.advance,
  });
  if (!confirmed) return;
  $("game").inert = true;
  const decision = {
    proposal: draft.proposal,
    votes: Array.from({ length: session.tables }, (_, i) => !!draft.votes[i]),
    keep: kept(),
    at: new Date().toISOString(),
  };
  if (!planPasses()) decision.rankings = rankings();
  session.history.push(decision);
  const round = session.history.length - 1;
  let show = await update();
  if (show) {
    draft = asDraft();
    if (replay?.later?.length) {
      while (replay.later.length) {
        const next = replay.later[0];
        session.history.push(next);
        if (!(await update())) {
          session.history.pop();
          show = false;
          const offered = (ids) => ids.filter((id) => state.deck.includes(id));
          draft = asDraft(next);
          draft.proposal = offered(draft.proposal);
          draft.keep = draft.keep?.filter((id) => state.keepable.includes(id));
          draft.rankings = draft.rankings.map(offered);
          replay.later.shift();
          saveReplay();
          await update();
          $("error").textContent = tr([
            "A later decision is no longer valid. Review it before continuing.",
            "Una decisió posterior ja no és vàlida. Reviseu-la abans de continuar.",
            "Una decisión posterior ya no es válida. Revisadla antes de continuar.",
          ]);
          break;
        }
        replay.later.shift();
        saveReplay();
      }
    }
  } else session.history.pop();
  $("game").inert = false;
  window.scrollTo(0, 0);
  render();
  if (show) {
    results.open(round, true);
    // The vote covers the results while their effects are calculated.
    verdict.play(round);
  }
};
$("new").onclick = async () => {
  if (
    await dialog.ask({
      title: [
        "Start a new session?",
        "Voleu començar una nova sessió?",
        "¿Queréis empezar una nueva sesión?",
      ],
      text: session && [
        "The saved session will be deleted and cannot be recovered.",
        "La sessió desada s’esborrarà i no es podrà recuperar.",
        "La sesión guardada se borrará y no se podrá recuperar.",
      ],
      confirm: words.new,
      careful: true,
    })
  ) {
    localStorage.removeItem("qe-session");
    localStorage.removeItem("qe-replay");
    localStorage.removeItem(share.STORE);
    location.reload();
  }
};
$("lang").onchange = (e) => {
  cycling = e.target.value === "all";
  if (!cycling) language = Number(e.target.value);
  nextSwitch = Date.now() + CYCLE_MS;
  localStorage.setItem("qe-language", e.target.value);
  localise();
  // Give the arrow keys back to the slides.
  if (
    intro.isOpen() ||
    results.isOpen() ||
    year.isOpen() ||
    recap.isOpen() ||
    epilogue.isOpen()
  )
    e.target.blur();
};
// Switching redraws the page, so wait until the facilitator pauses.
for (const type of ["pointermove", "pointerdown", "keydown", "wheel"])
  document.addEventListener(type, () => (lastActivity = Date.now()), {
    passive: true,
  });
setInterval(() => {
  const now = Date.now();
  if (
    !cycling ||
    !cards.length ||
    $("game").inert ||
    now < nextSwitch ||
    now - lastActivity < IDLE_MS
  )
    return;
  language = (language + 1) % 3;
  nextSwitch = now + CYCLE_MS;
  localise();
}, 250);
function timerText() {
  $("timer").textContent =
    `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")} ${clock ? "❚❚" : "▶"}`;
}
$("timer").onclick = () => {
  if (clock) {
    clearInterval(clock);
    clock = null;
  } else
    clock = setInterval(() => {
      seconds = Math.max(0, seconds - 1);
      if (!seconds) {
        clearInterval(clock);
        clock = null;
      }
      timerText();
    }, 1000);
  timerText();
};
$("resetTimer").onclick = () => {
  seconds = 1080;
  timerText();
};
Promise.all(
  ["cards.json", "mandates.json", "config.json"].map((url) =>
    fetch(url).then((r) => r.json()),
  ),
)
  .then((data) => {
    [cards, mandates, config] = data;
    intro.setup();
    results.setup();
    dialog.setup();
    verdict.setup();
    lookup.setup();
    year.setup();
    recap.setup();
    epilogue.setup();
    share.setup();
    localise();
    if (session) update();
    else intro.open();
  })
  .catch((e) => ($("error").textContent = problem(e.message)));

const controls = document.createElement("div");
controls.className = "replay-controls";
$("history").before(controls);
function renderControls() {
  controls.replaceChildren();
  if (replay) {
    // The way back to the original must stay in sight.
    $("historyWrap").open = true;
    const label = document.createElement("p");
    label.textContent = tr([
      "Alternative session in progress. Original saved.",
      "Sessió alternativa en curs. Original desada.",
      "Sesión alternativa en curso. Original guardada.",
    ]);
    controls.append(label);
    const restore = document.createElement("button");
    restore.textContent = tr([
      "Restore original",
      "Recupera l’original",
      "Recuperar la original",
    ]);
    restore.onclick = async () => {
      session = replay.original;
      replay = null;
      saveReplay();
      draft = asDraft();
      await update();
      renderControls();
    };
    controls.append(restore);
  } else if (session) {
    const practice = document.createElement("button");
    practice.textContent = tr([
      "Practise on a copy",
      "Practica amb una còpia",
      "Practicar con una copia",
    ]);
    practice.onclick = async () => {
      replay = { original: structuredClone(session), later: [] };
      saveReplay();
      session = { ...session, history: [] };
      draft = asDraft();
      await update();
      renderControls();
    };
    controls.append(practice);
  }
}
function renderMandates(row) {
  // Early values can look safe and still fail by 2052, so verdicts wait.
  const final = state.year === 2052;
  const mark = (ok) => (final ? (ok ? "✓ " : "✗ ") : "");
  const head = [
    ["Region", "Regió", "Región"],
    ["2052 conditions", "Condicions per al 2052", "Condiciones para 2052"],
    ["Red line", "Línia vermella", "Línea roja"],
  ];
  const body = mandates.regions.map((region, i) => {
    const status = state.mandates[i];
    const goals = [
      ...Object.entries(region.max).map((goal) => [...goal, "≤"]),
      ...Object.entries(region.min).map((goal) => [...goal, "≥"]),
    ].map(([key, target, sign]) => {
      const [value, idle] = [row, state.baseline].map((r) =>
        number(r[key], key === "temp" ? 2 : 1),
      );
      return `<div>${mark(status.goals[key])}${escapeHTML(tr(mandates.labels[key]))} ${value} (${sign} ${key === "temp" ? number(target) : target}${mandates.units[key]}) → ${idle}</div>`;
    });
    const lines = region.avoid.map((id) => {
      const crossed = status.crossed.includes(id);
      const label = crossed
        ? ["Funded", "Finançat", "Financiado"]
        : ["Not funded", "No finançat", "No financiado"];
      return `<div${crossed ? ' class="crossed"' : ""}>#${id} ${escapeHTML(tr(cards.find((c) => c.id === id).name))} · ${tr(label)}</div>`;
    });
    const shared =
      i >= session.tables
        ? `<br><small>${tr(["Shared by all tables", "Compartit per totes les taules", "Compartido por todas las mesas"])}</small>`
        : "";
    return `<tr data-met="${status.met}"><th scope="row">${status.crossed.length ? "✗ " : mark(status.met)}${escapeHTML(tr(regions[i]))}${shared}</th><td>${goals.join("")}</td><td>${lines.join("")}</td></tr>`;
  });
  $("mandates").innerHTML =
    `<thead><tr>${head.map((h) => `<th scope="col">${tr(h)}</th>`).join("")}</tr></thead><tbody>${body.join("")}</tbody>`;
}
function planPasses() {
  const n = session.tables,
    yes = draft.votes.filter(Boolean).length;
  return yes * 2 > n || (yes * 2 === n && !!draft.votes[state.president]);
}
const rankings = () =>
  Array.from({ length: session.tables }, (_, i) => draft.rankings[i] || []);
// Regions that still owe projects, with how many.
const unranked = () =>
  rankings()
    .map((list, i) => ({ region: tr(regions[i]), missing: RANKED - list.length }))
    .filter(({ missing }) => missing > 0);
// The backend owns the funding rule. Null until the rankings are complete.
function contingency() {
  if (planPasses() || unranked().length || session.history.length >= 5)
    return null;
  const body = { budget: state.budget, rankings: rankings() };
  const key = JSON.stringify(body);
  if (preview.key !== key) {
    const current = (preview = { key });
    backend
      .call("preview", body)
      .then((result) => (current.result = result))
      .catch((e) => (current.error = e.message))
      .finally(() => {
        if (preview === current) render();
      });
  }
  return preview;
}
// Projects that this round funds cannot be reserved. Until a rejected plan has
// its regional priorities, the proposal stands in for them.
function unkeepable() {
  const plan = contingency();
  return plan?.result ? plan.result.funded.map((f) => f.id) : draft.proposal;
}
// The reserves of this round. Until the facilitator changes them, they are the
// first choice of each agenda region that is still free. A chosen reserve that
// the round now funds stays in the draft, so it comes back if that is undone.
function kept() {
  const spoken = unkeepable();
  const free = (id) => state.keepable.includes(id) && !spoken.includes(id);
  if (draft.keep) return draft.keep.filter(free);
  if (!planPasses() && !contingency()?.result) return [];
  return state.agenda.reduce((chosen, region) => {
    const first = rankings()[region].find(
      (id) => free(id) && !chosen.includes(id),
    );
    return first ? [...chosen, first] : chosen;
  }, []);
}
function renderRankings() {
  const lists = rankings();
  // An approved plan only needs the choices of the regions that can reserve.
  const shown = planPasses() ? state.agenda : lists.keys();
  $("rankings").replaceChildren(
    ...[...shown].map((i) => {
      const list = lists[i];
      const line = document.createElement("div");
      const name = document.createElement("b");
      name.textContent = tr(regions[i]);
      // Reserves can do without a full list, but a rejected plan cannot.
      if (!planPasses() && list.length < RANKED) {
        const count = document.createElement("span");
        count.textContent = `${list.length}/${RANKED}`;
        name.append(" ", count);
      }
      line.append(
        name,
        ...state.deck.map((id) => {
          const place = list.indexOf(id) + 1;
          const title = `#${id} ${tr(cards.find((c) => c.id === id).name)}`;
          const b = document.createElement("button");
          b.innerHTML = (place ? `<i>${place}</i>` : "") + `#${id}`;
          b.className = place ? "selected" : "";
          b.title = title;
          b.setAttribute("aria-pressed", String(!!place));
          b.setAttribute(
            "aria-label",
            `${tr(regions[i])} · ${title}${place ? ` · ${place}` : ""}`,
          );
          b.disabled = !place && list.length >= RANKED;
          b.onclick = () => {
            draft.rankings = lists.with(i, toggle(list, id));
            render();
          };
          return b;
        }),
      );
      return line;
    }),
  );
}
// Why the round cannot be confirmed yet, shown beside the button.
function blockedBy(invalid) {
  if (invalid)
    return tr([
      "Check cost and reserves",
      "Reviseu cost i reserves",
      "Revisad coste y reservas",
    ]);
  const owed = planPasses() ? [] : unranked();
  return owed.length
    ? `${tr(["Projects still to choose", "Falten projectes per triar", "Faltan proyectos por elegir"])}: ${owed.map(({ region, missing }) => `${region} (${missing})`).join(", ")}`
    : "";
}
function renderContingency(plan) {
  if (unranked().length) {
    $("contingency").textContent = "";
    return;
  }
  if (!plan?.result) {
    $("contingency").textContent = plan?.error ? problem(plan.error) : "…";
    return;
  }
  const { funded, pot, left } = plan.result;
  const items = funded.map(({ id, payers }) => {
    const card = cards.find((c) => c.id === id);
    return `<li><b>#${id} ${escapeHTML(tr(card.name))}</b> · ${card.cost} ${tr(words.unit)} · ${payers.map((i) => escapeHTML(tr(regions[i]))).join(" + ")}</li>`;
  });
  $("contingency").innerHTML =
    `<b>${tr(["Funded", "Finançat", "Financiado"])}: ${pot - left}/${pot} ${tr(words.unit)}</b>` +
    (items.length
      ? `<ul>${items.join("")}</ul>`
      : `<p>${tr(["No regions agree enough to pay for a project.", "Cap grup de regions coincideix prou per pagar un projecte.", "Ningún grupo de regiones coincide lo suficiente para pagar un proyecto."])}</p>`);
}
function report(row) {
  const n = session.tables,
    prev = state.rows.at(-2),
    final = state.year === 2052;
  const sum = (ids) =>
    ids.reduce((total, id) => total + cards.find((c) => c.id === id).cost, 0);
  const yes = draft.votes.filter(Boolean).length;
  const passes = planPasses();
  const plan = contingency();
  $("fallbackWrap").hidden = passes && !state.agenda.length;
  $("contingency").hidden = passes;
  $("fallbackTitle").textContent = tr(
    passes ? words.agendaChoices : words.fallback,
  );
  if (!passes) renderContingency(plan);
  $("proposal").textContent +=
    " / " +
    state.budget +
    " · " +
    yes +
    "/" +
    n +
    " · " +
    (passes
      ? tr(["Passed", "Aprovat", "Aprobado"])
      : tr(["Rejected", "Rebutjat", "Rechazado"]));
  const invalid = sum(draft.proposal) > state.budget || kept().length > 2;
  const blocked = blockedBy(invalid);
  if (invalid) $("proposal").textContent += " · " + blocked;
  $("proposal").classList.toggle("warn", invalid);
  // Unchanged text is left alone, so that screen readers do not repeat it.
  if ($("blocked").textContent !== blocked) $("blocked").textContent = blocked;
  $("advance").dataset.invalid = String(
    invalid || (!passes && !plan?.result),
  );
  const summary = $("summary");
  if (final) {
    summary.querySelector("h2").textContent = "2052";
    summary.querySelector("p").remove();
  }
  if (prev)
    summary.querySelectorAll(".metric").forEach((el, i) => {
      const k = ["temp", "emissions", "bio", "mood"][i],
        digits = i === 0 ? 2 : 1,
        // Subtract the displayed values, as the results do.
        delta =
          Number((row[k].toFixed(digits) - prev[k].toFixed(digits)).toFixed(digits));
      const change = document.createElement("span");
      change.textContent =
        (delta > 0 ? "+" : delta < 0 ? "−" : "") + number(Math.abs(delta), digits);
      el.append(change);
    });
  const pressure = document.createElement("p");
  pressure.textContent =
    tr(["Land use", "Ús del sòl", "Uso del suelo"]) +
    " " +
    number(row.land) +
    "% · " +
    tr(["Water use", "Ús d’aigua", "Uso de agua"]) +
    " " +
    number(row.water) +
    "%";
  if (Math.max(row.land, row.water) > 90) pressure.className = "warn";
  summary.append(pressure);
  const describe = (ids) =>
    ids
      .map((id) => "#" + id + " " + tr(cards.find((c) => c.id === id).name))
      .join(" · ");
  for (const [label, ids] of [
    [["Online", "En funcionament", "En funcionamiento"], state.online],
    [["Pending", "Pendents", "Pendientes"], state.pending],
  ]) {
    if (ids.length) {
      const line = document.createElement("p");
      line.textContent = tr(label) + " · " + describe(ids);
      summary.append(line);
    }
  }
  $("deck")
    .querySelectorAll(".card")
    .forEach((el) => {
      const b = el.querySelector("button");
      b.setAttribute("aria-label", b.textContent);
      b.textContent = b.getAttribute("aria-pressed") === "true" ? "✓" : "";
      el.classList.toggle("chosen", b.getAttribute("aria-pressed") === "true");
    });
  document.querySelector(".sectionhead span").textContent =
    `${tr(["Available", "Disponible", "Disponible"])}: ${state.budget - sum(draft.proposal)} ${tr(words.unit)}`;
}
