"use strict";
const words = {
  title: ["The Assembly", "L’Assemblea", "La Asamblea"],
  resetTimer: ["Reset timer", "Reinicia el temps", "Reiniciar tiempo"],
  setup: [
    "Start an assembly",
    "Comença una assemblea",
    "Comenzar una asamblea",
  ],
  tables: ["Tables", "Taules", "Mesas"],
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
    "If the vote fails, select the funded projects",
    "Si la votació falla, seleccioneu els projectes finançats",
    "Si falla la votación, seleccionad los proyectos financiados",
  ],
  retain: [
    "Keep up to two unselected projects for next round",
    "Reserveu fins a dos projectes no aprovats",
    "Reservad hasta dos proyectos no aprobados",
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
const CYCLE_MS = 20000,
  IDLE_MS = 3000;
let cycling = localStorage.getItem("qe-language") === "all",
  language = cycling ? 0 : Number(localStorage.getItem("qe-language") || 0),
  nextSwitch = Date.now() + CYCLE_MS,
  lastActivity = 0,
  cards = [],
  mandates = null,
  config = null,
  session = JSON.parse(localStorage.getItem("qe-session") || "null"),
  state = null,
  draft = { proposal: [], votes: [], fallback: [], keep: [] },
  seconds = 1080,
  clock = null,
  replay = JSON.parse(localStorage.getItem("qe-replay") || "null");
const $ = (id) => document.getElementById(id),
  tr = (a) => a[language],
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
function localise() {
  document.documentElement.lang = ["en", "ca", "es"][language];
  document
    .querySelectorAll("[data-i]")
    .forEach((e) => (e.textContent = tr(words[e.dataset.i])));
  $("langAll").textContent =
    tr(["All", "Tots", "Todos"]) +
    (cycling ? " · " + ["EN", "CA", "ES"][language] : "");
  $("lang").value = cycling ? "all" : language;
  intro.render();
  render();
}
function saveReplay() {
  if (replay) localStorage.setItem("qe-replay", JSON.stringify(replay));
  else localStorage.removeItem("qe-replay");
}
function toggle(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
async function update() {
  try {
    const r = await fetch("/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(session),
    });
    const result = await r.json();
    if (!r.ok || result.error) throw Error(result.error || r.statusText);
    state = result;
    localStorage.setItem("qe-session", JSON.stringify(session));
    $("error").textContent = "";
    render();
    return true;
  } catch (e) {
    $("error").textContent = e.message;
    return false;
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
      ["Temperature", "Temperatura", "Temperatura"],
      ["Emissions", "Emissions", "Emisiones"],
      [
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      ["Wellbeing", "Benestar", "Bienestar"],
    ];
  const vals = [
    `${row.temp?.toFixed(2)} °C`,
    `${row.emissions?.toFixed(1)} Gt`,
    row.bio?.toFixed(1),
    row.mood?.toFixed(1),
  ];
  $("summary").innerHTML =
    `<h2>${state.year} · ${state.budget} PC ${state.reserve ? "· " + tr(["Carryover", "Romanent", "Remanente"]) + " " + state.reserve : ""}</h2><p>${tr(["Presidency", "Presidència", "Presidencia"])}: ${state.president < 0 ? tr(["Moderator", "Moderació", "Moderación"]) : tr(regions[state.president])} · ${tr(["Agenda", "Agenda", "Agenda"])}: ${(state.agenda || []).map((i) => tr(regions[i])).join(", ")}</p><div class="metrics">${names.map((n, i) => `<div class="metric"><label>${tr(n)}</label><strong>${vals[i]}</strong></div>`).join("")}</div>${[
      "food",
      "power",
      "fuel",
    ]
      .filter((k) => row[k] < 99.95)
      .map(
        (k) =>
          `<p class="warn">⚠ ${tr({ food: ["Food", "Aliments", "Alimentos"], power: ["Electricity", "Electricitat", "Electricidad"], fuel: ["Fuel", "Combustible", "Combustible"] }[k])}: ${row[k].toFixed(1)}% ${tr(["of demand met", "de la demanda coberta", "de la demanda cubierta"])}</p>`,
      )
      .join("")}`;
  $("deck").replaceChildren();
  (state.deck || []).forEach((id) => {
    const c = cards.find((x) => x.id === id);
    if (!c) return;
    const el = document.createElement("article");
    el.className = "card " + c.category;
    el.innerHTML = `<div class="poster"><img alt="" src="/photos/${id}.jpg"><span>#${String(id).padStart(2, "0")}</span></div><small><b>${escapeHTML(tr(c.theme))}</b><span>${c.cost} PC</span><span>${c.delay} ${tr(["years", "anys", "años"])}</span></small><strong>${escapeHTML(tr(c.name))}</strong><p>${escapeHTML(tr(c.text))}</p>`;
    el.append(
      btn(id, draft.proposal, (x) => {
        draft.proposal = toggle(draft.proposal, x);
        render();
      }),
    );
    $("deck").append(el);
  });
  $("proposal").textContent =
    `${tr(["Selected", "Seleccionats", "Seleccionados"])}: ${draft.proposal.join(", ") || "—"} · ${draft.proposal.reduce((s, id) => s + (cards.find((c) => c.id === id)?.cost || 0), 0)} PC`;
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
  for (const key of ["fallback", "keep"]) {
    $(key).replaceChildren();
    (state.deck || [])
      .filter((id) => key !== "keep" || state.keepable.includes(id))
      .forEach((id) =>
        $(key).append(
          btn(id, draft[key], (x) => {
            draft[key] = toggle(draft[key], x);
            render();
          }),
        ),
      );
  }
  $("keep").parentElement.hidden = session.history.length === 5;
  $("deck").parentElement.hidden = session.history.length === 5;
  $("keep").previousElementSibling.hidden = session.history.length >= 4;
  report(row);
  $("mandateSection").hidden = !config.regionalMandates;
  if (config.regionalMandates) renderMandates(row);
  renderControls();
  $("history").replaceChildren();
  session.history.forEach((h, i) => {
    const p = document.createElement("p");
    p.textContent = `${2027 + i * 5}: ${state.decisions[i].funded.join(", ") || "—"} · ${state.decisions[i].passed ? "✓" : "✗"} ${h.votes.filter(Boolean).length}/${session.tables} `;
    const b = document.createElement("button");
    b.textContent = tr([
      "Replay from here",
      "Repeteix des d’aquí",
      "Repetir desde aquí",
    ]);
    b.disabled = !!replay;
    b.onclick = async () => {
      if (
        confirm(
          tr([
            "Explore an alternative? Your original session will be saved.",
            "Explorar una alternativa? Es desarà la sessió original.",
            "¿Explorar una alternativa? Se guardará la sesión original.",
          ]),
        )
      ) {
        replay = {
          original: structuredClone(session),
          later: structuredClone(session.history.slice(i + 1)),
        };
        saveReplay();
        session.history = session.history.slice(0, i);
        draft = structuredClone(h);
        await update();
      }
    };
    p.append(b);
    $("history").append(p);
  });
  $("advance").disabled =
    session.history.length >= 5 || $("advance").dataset.invalid === "true";
  $("ending").innerHTML = "";
  if (session.history.length >= 5) {
    const title = document.createElement("h2");
    title.textContent = tr([
      "The world we leave behind",
      "El món que deixem",
      "El mundo que dejamos",
    ]);
    $("ending").append(title);
    const table = document.createElement("table");
    table.className = "comparison";
    const headings = [
      tr(["Indicator", "Indicador", "Indicador"]),
      tr(["Starting world", "Món inicial", "Mundo inicial"]),
      tr(["No intervention", "Sense intervenció", "Sin intervención"]),
      tr(["Our world", "El nostre món", "Nuestro mundo"]),
    ];
    const rows = [
      ["temp", "Temperature", "Temperatura", "Temperatura"],
      ["emissions", "Emissions", "Emissions", "Emisiones"],
      [
        "bio",
        "Biodiversity pressure",
        "Pressió sobre la biodiversitat",
        "Presión sobre la biodiversidad",
      ],
      ["mood", "Wellbeing", "Benestar", "Bienestar"],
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
    const fmt = (v) => (typeof v === "number" ? v.toFixed(1) : "—");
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
              .map((r) => "<td>" + fmt(r?.[key]) + "</td>")
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody>";
    $("ending").append(table);
    const question = document.createElement("h2");
    question.textContent = tr([
      "Have we left a better world for those who come after us?",
      "Hem deixat un món millor a les generacions futures?",
      "¿Hemos dejado un mundo mejor a las generaciones futuras?",
    ]);
    $("ending").append(question);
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
  session = { tables, order: shuffle(), agendaOrder: shuffle(), history: [] };
  draft = { proposal: [], votes: [], fallback: [], keep: [] };
  await update();
};
$("advance").onclick = async () => {
  if (
    !confirm(
      tr([
        "Confirm this round?",
        "Confirmeu aquesta ronda?",
        "¿Confirmar esta ronda?",
      ]),
    )
  )
    return;
  $("game").inert = true;
  session.history.push({
    ...draft,
    votes: Array.from({ length: session.tables }, (_, i) => !!draft.votes[i]),
  });
  if (await update()) {
    draft = { proposal: [], votes: [], fallback: [], keep: [] };
    if (replay?.later?.length) {
      while (replay.later.length) {
        const next = replay.later[0];
        session.history.push(next);
        if (!(await update())) {
          session.history.pop();
          draft = {
            ...next,
            ...Object.fromEntries(
              ["proposal", "fallback", "keep"].map((k) => [
                k,
                next[k].filter((id) =>
                  (k === "keep" ? state.keepable : state.deck).includes(id),
                ),
              ]),
            ),
          };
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
};
$("new").onclick = () => {
  if (
    confirm(
      tr([
        "Start a new session?",
        "Començar una nova sessió?",
        "¿Empezar una nueva sesión?",
      ]),
    )
  ) {
    localStorage.removeItem("qe-session");
    localStorage.removeItem("qe-replay");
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
  if (intro.isOpen()) e.target.blur();
};
// Switching redraws the page, so wait until the moderator pauses.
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
  ["/cards.json", "/mandates.json", "/config.json"].map((url) =>
    fetch(url).then((r) => r.json()),
  ),
)
  .then((data) => {
    [cards, mandates, config] = data;
    intro.setup();
    localise();
    if (session) update();
    else intro.open();
  })
  .catch((e) => ($("error").textContent = e.message));

const controls = document.createElement("div");
controls.className = "replay-controls";
$("history").before(controls);
function renderControls() {
  controls.replaceChildren();
  if (replay) {
    const label = document.createElement("p");
    label.textContent = tr([
      "Alternative session in progress. Original saved.",
      "Sessió alternativa en curs. Original desat.",
      "Sesión alternativa en curso. Original guardada.",
    ]);
    controls.append(label);
    const restore = document.createElement("button");
    restore.textContent = tr([
      "Restore original",
      "Recupera l’original",
      "Restaurar original",
    ]);
    restore.onclick = async () => {
      session = replay.original;
      replay = null;
      saveReplay();
      draft = { proposal: [], votes: [], fallback: [], keep: [] };
      await update();
      renderControls();
    };
    controls.append(restore);
  } else if (session) {
    const practice = document.createElement("button");
    practice.textContent = tr([
      "Practice a copy",
      "Practica amb una còpia",
      "Practicar con una copia",
    ]);
    practice.onclick = async () => {
      replay = { original: structuredClone(session), later: [] };
      saveReplay();
      session = { ...session, history: [] };
      draft = { proposal: [], votes: [], fallback: [], keep: [] };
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
        r[key].toFixed(key === "temp" ? 2 : 1),
      );
      return `<div>${mark(status.goals[key])}${escapeHTML(tr(mandates.labels[key]))} ${value} (${sign} ${key === "temp" ? target.toFixed(1) : target}${mandates.units[key]}) → ${idle}</div>`;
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
function report(row) {
  const n = session.tables,
    prev = state.rows.at(-2),
    final = state.year === 2052;
  const sum = (ids) =>
    ids.reduce((total, id) => total + cards.find((c) => c.id === id).cost, 0);
  const yes = draft.votes.filter(Boolean).length;
  const passes =
    yes * 2 > n || (yes * 2 === n && !!draft.votes[state.president]);
  const share = Math.floor((state.budget * 0.75) / n / 5) * 5;
  $("fallbackWrap").hidden = passes;
  $("fallbackWrap").querySelector("h3").textContent =
    tr(["Contingency", "Contingència", "Contingencia"]) +
    " · " +
    share +
    " × " +
    n +
    " · " +
    sum(draft.fallback) +
    "/" +
    share * n +
    " PC";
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
  const funded = passes ? draft.proposal : draft.fallback;
  const invalid =
    sum(draft.proposal) > state.budget ||
    (!passes && sum(funded) > share * n) ||
    draft.keep.length > 2 ||
    draft.keep.some((i) => funded.includes(i) || state.retained.includes(i));
  if (invalid)
    $("proposal").textContent +=
      " · " +
      tr([
        "Check cost and retained cards",
        "Reviseu cost i reserves",
        "Revisad coste y reservas",
      ]);
  $("proposal").classList.toggle("warn", invalid);
  $("advance").title = invalid
    ? tr([
        "Check cost and retained cards",
        "Reviseu cost i reserves",
        "Revisad coste y reservas",
      ])
    : "";
  $("advance").dataset.invalid = String(invalid);
  const summary = $("summary");
  if (final) {
    summary.querySelector("h2").textContent = "2052";
    summary.querySelector("p").remove();
  }
  if (prev)
    summary.querySelectorAll(".metric").forEach((el, i) => {
      const k = ["temp", "emissions", "bio", "mood"][i],
        delta = row[k] - prev[k];
      const change = document.createElement("span");
      change.textContent =
        (delta > 0 ? "+" : "") + delta.toFixed(i === 0 ? 2 : 1);
      el.append(change);
    });
  const pressure = document.createElement("p");
  pressure.textContent =
    tr(["Land", "Terra", "Tierra"]) +
    " " +
    row.land.toFixed(1) +
    "% · " +
    tr(["Water", "Aigua", "Agua"]) +
    " " +
    row.water.toFixed(1) +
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
    .forEach((el, i) => {
      const b = el.querySelector("button");
      b.textContent =
        (b.getAttribute("aria-pressed") === "true" ? "✓ " : "+ ") + (i + 1);
      el.classList.toggle("chosen", b.getAttribute("aria-pressed") === "true");
    });
  document.querySelector(".sectionhead span").textContent =
    tr(["Keys 1–8", "Tecles 1–8", "Teclas 1–8"]) +
    " · " +
    (state.budget - sum(draft.proposal)) +
    " PC";
}
document.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    !state ||
    intro.isOpen() ||
    $("game").inert ||
    e.target.matches("input,select")
  )
    return;
  if (/^[1-8]$/.test(e.key))
    $("deck").querySelectorAll("button")[+e.key - 1]?.click();
});
