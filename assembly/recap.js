"use strict";
// The end of the game: the path of each measure since 2027 and the projects
// that moved it most. It borrows graphs from year.js and names from results.js.
// app.js loads after this file and shares its state and language.
const recap = (() => {
  const TEXT = {
    title: ["The world we leave behind", "El món que deixem", "El mundo que dejamos"],
    supplies: ["Supplies and resources", "Subministraments i recursos", "Suministros y recursos"],
    summary: ["In short", "En resum", "En resumen"],
    ours: ["Our world", "El nostre món", "Nuestro mundo"],
    idle: ["No intervention", "Sense intervenció", "Sin intervención"],
    without: ["Without", "Sense", "Sin"],
    better: [
      "Better than without intervention",
      "Millor que sense intervenció",
      "Mejor que sin intervención",
    ],
    worse: [
      "Worse than without intervention",
      "Pitjor que sense intervenció",
      "Peor que sin intervención",
    ],
    same: [
      "The same as without intervention",
      "Igual que sense intervenció",
      "Igual que sin intervención",
    ],
    improved: ["Improved it most", "Els que més han ajudat", "Los que más han ayudado"],
    worsened: ["Worsened it most", "Els que més han perjudicat", "Los que más han perjudicado"],
    method: [
      "Each figure compares our 2052 with the same world without that project. Projects affect each other, so the figures do not add up.",
      "Cada xifra compara el nostre 2052 amb el mateix món sense aquell projecte. Els projectes s’influeixen, així que les xifres no es poden sumar.",
      "Cada cifra compara nuestro 2052 con el mismo mundo sin ese proyecto. Los proyectos se influyen, así que las cifras no se pueden sumar.",
    ],
    alone: [
      "No single project made a visible difference in 2052.",
      "Cap projecte per si sol ha marcat una diferència visible el 2052.",
      "Ningún proyecto por sí solo ha marcado una diferencia visible en 2052.",
    ],
    unfunded: [
      "No projects were funded. The world followed its own course.",
      "No s’ha finançat cap projecte. El món ha seguit el seu curs.",
      "No se ha financiado ningún proyecto. El mundo ha seguido su curso.",
    ],
    loading: [
      "Calculating the world without each project…",
      "S’està calculant el món sense cada projecte…",
      "Calculando el mundo sin cada proyecto…",
    ],
    error: [
      "The effects could not be calculated.",
      "No s’han pogut calcular els efectes.",
      "No se han podido calcular los efectos.",
    ],
    retry: ["Try again", "Torna-ho a provar", "Volver a intentarlo"],
    funded: ["Funded in", "Finançat el", "Financiado en"],
    indicator: ["Indicator", "Indicador", "Indicador"],
    question: [
      "Have we left a better world for those who come after us?",
      "Hem deixat un món millor a les generacions futures?",
      "¿Hemos dejado un mundo mejor a las generaciones futuras?",
    ],
    back: ["Back", "Enrere", "Atrás"],
    next: ["Next", "Següent", "Siguiente"],
    open: [
      "See which projects changed each indicator",
      "Mira quins projectes han canviat cada indicador",
      "Ver qué proyectos han cambiado cada indicador",
    ],
  };
  const HEADLINES = ["temp", "emissions", "bio", "mood"],
    SUPPLIES = ["food", "power", "fuel", "land", "water"],
    STEPS = [...HEADLINES, "supplies", "summary"];
  // How many projects each list names at most.
  const IMPROVED = 5,
    WORSENED = 3,
    CHIPS = 4;

  let step = 0,
    // Position in the projects of the recap, or null for none.
    selected = null,
    // The recap of one session. A replay or a restored session replaces it.
    known = { key: "" };
  const isOpen = () => document.body.classList.contains("recap-open");
  const keyOf = () => JSON.stringify(session);
  const current = () => (known.key === keyOf() ? known : {});

  const digitsOf = (key) => results.INDICATORS[key].digits ?? 1;
  const unitOf = (key) => tr(results.INDICATORS[key].unit);
  const nameOf = (key) => escapeHTML(tr(results.INDICATORS[key].name));
  const signed = (value, digits) =>
    (value > 0 ? "+" : value < 0 ? "−" : "") + number(Math.abs(value), digits);
  const level = (value, key) =>
    number(value, digitsOf(key)).replace("-", "−") + (SUPPLIES.includes(key) ? "%" : unitOf(key));
  const change = (value, key) => signed(value, digitsOf(key)) + unitOf(key);
  const cardOf = ({ id }) => cards.find((c) => c.id === id);
  const label = (project) => `#${project.id} ${escapeHTML(tr(cardOf(project).name))}`;

  const bySize = (a, b) =>
    Math.abs(b.gap) - Math.abs(a.gap) || Math.abs(b.exact) - Math.abs(a.exact);
  // Subtracts the displayed values, so that the numbers on screen add up.
  const shownGap = (rows, key) => {
    const [ours, without] = [state.rows, rows].map((list) =>
      list.at(-1)[key].toFixed(digitsOf(key)),
    );
    return Number((ours - without).toFixed(digitsOf(key)));
  };
  /** The projects that moved a measure, strongest first, by direction. */
  function movers(key) {
    const { better } = results.INDICATORS[key];
    const all = current()
      .result.projects.map((project, i) => ({
        project,
        i,
        gap: key in project.impact ? shownGap(project.rows, key) : 0,
        exact: project.impact[key],
      }))
      .filter(({ gap }) => gap)
      .toSorted(bySize);
    return {
      improved: all.filter(({ gap }) => gap * better > 0).slice(0, IMPROVED),
      worsened: all.filter(({ gap }) => gap * better < 0).slice(0, WORSENED),
    };
  }
  const listed = (key) => {
    const { improved, worsened } = movers(key);
    return [...improved, ...worsened];
  };
  const strongest = (key) => listed(key).toSorted(bySize);
  // The strongest project starts selected, so that its line is in the graph.
  function preselect() {
    const key = STEPS[step];
    selected =
      HEADLINES.includes(key) && current().result
        ? (strongest(key)[0]?.i ?? null)
        : null;
  }

  // What stands in for the projects while there is nothing to list.
  function notice() {
    const { result, failed } = current();
    if (failed)
      return `<div class="recap-note" role="status"><p>${tr(TEXT.error)}</p><button data-retry>${tr(TEXT.retry)}</button></div>`;
    if (!result)
      return `<div class="recap-note loading" role="status"><p>${tr(TEXT.loading)}</p></div>`;
    if (!result.projects.length)
      return `<div class="recap-note"><p>${tr(TEXT.unfunded)}</p></div>`;
    return "";
  }

  // Compares the displayed values, so that the text agrees with the numbers.
  function verdict(key) {
    const [ours, idle] = [state.rows.at(-1), state.baseline].map((row) =>
      Number(row[key].toFixed(digitsOf(key))),
    );
    const gap = (ours - idle) * results.INDICATORS[key].better;
    return !gap ? "same" : gap > 0 ? "better" : "worse";
  }
  function bar({ project, i, gap }, key, largest, order) {
    const good = gap * results.INDICATORS[key].better > 0;
    return `<li style="--i:${order}"><button data-project="${i}" aria-pressed="${i === selected}"><span class="${cardOf(project).category}"><span class="poster"><img alt="" src="photos/${project.id}.jpg"></span></span><span class="recap-name"><b>${label(project)}</b> <small>${tr(TEXT.funded)} ${project.year}</small></span><strong>${change(gap, key)}</strong><i class="${good ? "better" : "worse"}" style="--size:${Math.abs(gap) / largest}"></i></button></li>`;
  }
  function ranking(key) {
    const missing = notice();
    if (missing) return missing;
    const { improved, worsened } = movers(key);
    const all = [...improved, ...worsened];
    if (!all.length) return `<div class="recap-note"><p>${tr(TEXT.alone)}</p></div>`;
    const largest = Math.max(...all.map(({ gap }) => Math.abs(gap)));
    const list = (title, items, from) =>
      items.length
        ? `<h3>${tr(title)}</h3><ol>${items.map((item, n) => bar(item, key, largest, from + n)).join("")}</ol>`
        : "";
    return (
      list(TEXT.improved, improved, 0) +
      list(TEXT.worsened, worsened, improved.length) +
      `<p class="recap-method">${tr(TEXT.method)}</p>`
    );
  }
  function headline(key) {
    const project = current().result?.projects[selected];
    const kind = verdict(key);
    const reading = (name, text, value) =>
      `<li class="${name}"><span>${text}</span><b>${level(value, key)}</b></li>`;
    return (
      `<div class="recap-measure ${key}"><div class="recap-about"><h2>${nameOf(key)}</h2><p>${level(state.rows[0][key], key)} → <strong>${level(state.rows.at(-1)[key], key)}</strong></p><span class="${kind}">${tr(TEXT[kind])}</span></div>` +
      `<div class="recap-graph">${year.graph(key, project?.rows)}</div>` +
      `<ul class="recap-legend">${reading("ours", tr(TEXT.ours), state.rows.at(-1)[key])}${reading("idle", tr(TEXT.idle), state.baseline[key])}${project ? reading("without", `${tr(TEXT.without)} ${label(project)}`, project.rows.at(-1)[key]) : ""}</ul></div>` +
      `<div class="recap-ranking">${ranking(key)}</div>`
    );
  }
  const chip = ({ project, gap }, key) =>
    `<li class="${gap * results.INDICATORS[key].better > 0 ? "better" : "worse"}">${label(project)} <b>${change(gap, key)}</b></li>`;
  function supplies() {
    const missing = notice();
    const panel = (key) => {
      const found = missing ? [] : strongest(key);
      const value = state.rows.at(-1)[key];
      const short = ["land", "water"].includes(key) ? value > 90 : value < 99.95;
      const projects = missing
        ? ""
        : found.length
          ? `<ul>${found.slice(0, CHIPS).map((item) => chip(item, key)).join("")}</ul>`
          : `<p class="recap-none">${tr(TEXT.alone)}</p>`;
      return `<li${short ? ' class="short"' : ""}><h3>${short ? "⚠ " : ""}${nameOf(key)}</h3><p class="recap-level">${level(state.rows[0][key], key)} → <strong>${level(value, key)}</strong></p>${year.spark(key)}<p class="recap-idle">${tr(TEXT.idle)}: <b>${level(state.baseline[key], key)}</b></p>${projects}</li>`;
    };
    return `<ul class="recap-supplies">${SUPPLIES.map(panel).join("")}</ul>${missing || `<p class="recap-method">${tr(TEXT.method)}</p>`}`;
  }
  function summary() {
    const missing = notice();
    const cell = (item, key) =>
      `<td>${item ? `${label(item.project)} <b>${change(item.gap, key)}</b>` : "—"}</td>`;
    const row = (key) => {
      const { improved, worsened } = missing ? { improved: [], worsened: [] } : movers(key);
      const found = missing ? "" : cell(improved[0], key) + cell(worsened[0], key);
      return `<tr><th scope="row">${nameOf(key)}</th><td>${level(state.rows[0][key], key)}</td><td>${level(state.baseline[key], key)}</td><td class="${verdict(key)}">${level(state.rows.at(-1)[key], key)}</td>${found}</tr>`;
    };
    const heads = [
      tr(TEXT.indicator),
      "2027",
      `2052 · ${tr(TEXT.idle)}`,
      `2052 · ${tr(TEXT.ours)}`,
      ...(missing ? [] : [tr(TEXT.improved), tr(TEXT.worsened)]),
    ];
    return `<table class="recap-table"><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join("")}</tr></thead><tbody>${[...HEADLINES, ...SUPPLIES].map(row).join("")}</tbody></table>${missing}<h2 class="recap-question">${tr(TEXT.question)}</h2>`;
  }

  /** `enter` animates the whole step ("step") or only its projects ("projects"). */
  function render(enter = "") {
    if (!isOpen()) return;
    const key = STEPS[step];
    const stage = $("recapStage");
    // Redrawing must not take the keyboard away from a chosen project.
    const focused = document.activeElement?.closest?.("#recapStage [data-project]");
    stage.dataset.play = enter;
    stage.dataset.step = key;
    stage.innerHTML =
      `<div class="recap-head"><strong>2052</strong><h2>${tr(TEXT.title)}</h2>${key === "summary" ? `<p><span class="better">${tr(TEXT.better)}</span> <span class="worse">${tr(TEXT.worse)}</span></p>` : ""}</div>` +
      `<div class="recap-body">${key === "supplies" ? supplies() : key === "summary" ? summary() : headline(key)}</div>`;
    if (focused)
      stage.querySelector(`[data-project="${selected}"]`)?.focus({ preventScroll: true });
    $("recapSteps").replaceChildren(
      ...STEPS.map((name, i) => {
        const b = document.createElement("button");
        b.textContent = tr(results.INDICATORS[name]?.name ?? TEXT[name]);
        if (i === step) b.setAttribute("aria-current", "step");
        b.onclick = () => go(i);
        return b;
      }),
    );
    $("recapBack").textContent = tr(TEXT.back);
    $("recapNext").textContent = tr(TEXT.next);
  }
  function go(to) {
    if (to < 0) {
      close();
      return year.open();
    }
    if (to >= STEPS.length) {
      close();
      return epilogue.open();
    }
    step = to;
    preselect();
    nextSwitch = Date.now() + CYCLE_MS;
    render("step");
  }
  function select(i) {
    selected = i;
    render("line");
  }
  // Up and down go through the listed projects.
  function move(by) {
    const key = STEPS[step];
    if (!HEADLINES.includes(key) || !current().result) return;
    const order = listed(key).map(({ i }) => i);
    if (!order.length) return;
    const at = order.indexOf(selected);
    select(order[at < 0 ? 0 : Math.min(order.length - 1, Math.max(0, at + by))]);
  }

  /** Calculates the world without each project. Repeated calls share one request. */
  async function load() {
    const key = keyOf();
    if (known.key === key && !known.failed) return;
    const mine = (known = { key });
    try {
      mine.result = await backend.call("recap", session);
    } catch {
      mine.failed = true;
    }
    if (known !== mine || current() !== mine) return;
    preselect();
    render("projects");
  }
  function open(from = 0) {
    document.body.classList.add("recap-open");
    document.activeElement.blur();
    load();
    go(from);
  }
  function close() {
    document.body.classList.remove("recap-open");
    window.scrollTo(0, 0);
  }
  function setup() {
    $("recapBack").onclick = () => go(step - 1);
    $("recapNext").onclick = () => go(step + 1);
    $("recapStage").onclick = (e) => {
      const chosen = e.target.closest("[data-project]");
      if (chosen) select(Number(chosen.dataset.project));
      else if (e.target.closest("[data-retry]")) {
        load();
        render();
      }
    };
    document.addEventListener("keydown", (e) => {
      // The key that closed the year also arrives here.
      if (!isOpen() || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches("select,input")) return;
      const press = e.key === " " || e.key === "Enter";
      if (press && e.target.matches("button") && !e.repeat) return;
      const forward = () => go(step + 1),
        back = () => go(step - 1);
      const action = {
        Escape: close,
        ArrowRight: forward,
        PageDown: forward,
        " ": forward,
        Enter: forward,
        ArrowLeft: back,
        PageUp: back,
        ArrowDown: () => move(1),
        ArrowUp: () => move(-1),
      }[e.key];
      if (!action) return;
      e.preventDefault();
      if (!e.repeat) action();
    });
  }
  // The comparison with the original game follows the last step.
  const openLast = () => open(STEPS.length - 1);
  return { setup, open: () => open(), openLast, load, render: () => render(), isOpen, TEXT };
})();
