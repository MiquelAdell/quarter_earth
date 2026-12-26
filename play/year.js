"use strict";
// Opens each new year: the year and its numbers, then their path since 2027.
// It shares names with intro.js and results.js, graphs with recap.js, and state and language with
// app.js, which loads after this file.
const year = (() => {
  const FIRST = 2027,
    LAST = 2052;
  const TEXT = {
    first: ["The world today", "El món d’avui", "El mundo de hoy"],
    now: ["The world now", "El món ara", "El mundo ahora"],
    last: [
      "The world at the end of the game",
      "El món al final del joc",
      "El mundo al final del juego",
    ],
    people: ["billion people", "milions de persones", "millones de personas"],
    since: ["since 2027", "des del 2027", "desde 2027"],
    better: ["Better", "Millora", "Mejora"],
    worse: ["Worse", "Empitjora", "Empeora"],
    same: ["No change", "Sense canvis", "Sin cambios"],
    lower: ["Lower is better", "Com menys, millor", "Cuanto menos, mejor"],
    higher: ["Higher is better", "Com més, millor", "Cuanto más, mejor"],
    ours: ["Our world", "El nostre món", "Nuestro mundo"],
    idle: ["No intervention", "Sense intervenció", "Sin intervención"],
    demand: ["Demand met", "Demanda coberta", "Demanda cubierta"],
    pressure: [
      "Pressure on resources",
      "Pressió sobre els recursos",
      "Presión sobre los recursos",
    ],
    begin: ["Start round", "Comença la ronda", "Empezar la ronda"],
    end: ["The world we leave behind", "El món que deixem", "El mundo que dejamos"],
    back: ["Back to the results", "Torna als resultats", "Volver a los resultados"],
  };
  // Fixed ticks keep small changes small and the scale equal in every round.
  // A value outside them extends the axis.
  const HEADLINES = {
    temp: [1, 1.5, 2, 2.5],
    emissions: [0, 50, 100],
    bio: [50, 100, 150],
    mood: [0, 10, 20, 30],
  };
  const DEMAND = ["food", "power", "fuel"],
    PRESSURE = ["land", "water"];
  const COUNT = 1300,
    HERO = 1500,
    STAGGER = 550,
    TOTAL = HERO + 3 * STAGGER + COUNT + 500;

  // The state already presented, so that going back does not animate it again.
  let seen = null,
    frame = 0;
  const isOpen = () => document.body.classList.contains("year-open");
  const digitsOf = (key) => results.INDICATORS[key].digits ?? 1;
  const signed = (value, digits) =>
    (value > 0 ? "+" : value < 0 ? "−" : "") + number(Math.abs(value), digits);
  // Subtract the displayed values so that the sum on screen adds up.
  const change = (key) => {
    const [from, to] = [state.rows[0], state.rows.at(-1)].map((row) =>
      row[key].toFixed(digitsOf(key)),
    );
    return Number((to - from).toFixed(digitsOf(key)));
  };
  const count = (key) => {
    const to = state.rows.at(-1)[key];
    return `<span data-from="${state.rows.at(-2)?.[key] ?? 0}" data-to="${to}" data-digits="${digitsOf(key)}">${number(to, digitsOf(key))}</span>`;
  };

  const path = (list) => "M" + list.map((p) => p.join(" ")).join("L");
  // The path of the world without any project. It goes under the main line.
  const idleLine = (points) => `<path class="idle" d="${path(points)}"/>`;
  // Draws the rounds so far. The last segment is separate so it can animate.
  function lines(points) {
    const [x, y] = points.at(-1);
    return (
      (points.length > 2 ? `<path class="line" d="${path(points.slice(0, -1))}"/>` : "") +
      `<path class="line fresh" pathLength="1" d="${path(points.slice(-2))}"/>` +
      `<circle cx="${x}" cy="${y}" r="6"/>`
    );
  }
  // Places the reference label where no line crosses it. It prefers the right
  // edge and the side the line has moved away from.
  function labelSpot(start, rising, paths) {
    const WIDTH = 100,
      sides = rising ? [21, -8] : [-8, 21];
    const spots = [470, 420, 370, 320, 270, 220, 170].flatMap((right) =>
      sides.map((side) => ({ x: right, y: start + side })),
    );
    const heightAt = (points, at) => {
      const i = points.findIndex(([px], n) => n && px >= at);
      if (i < 1) return null;
      const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
      return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
    };
    const free = (spot) =>
      spot.y > 16 &&
      spot.y < 210 &&
      paths.every((points) =>
        Array.from({ length: 21 }, (_, i) => spot.x - (WIDTH * i) / 20).every((at) => {
          const height = heightAt(points, at);
          return height === null || height < spot.y - 18 || height > spot.y + 5;
        }),
      );
    return spots.find(free) ?? spots[0];
  }
  /** `without` holds the rows of our world without one project. See recap.js. */
  function graph(key, without = null) {
    const { name, unit } = results.INDICATORS[key];
    const digits = digitsOf(key);
    const values = state.rows.map((row) => row[key]);
    const idle = state.idle.map((row) => row[key]);
    const ticks = HEADLINES[key];
    const absent = (without ?? []).map((row) => row[key]);
    const low = Math.min(ticks[0], ...values, ...idle, ...absent),
      high = Math.max(ticks.at(-1), ...values, ...idle, ...absent);
    const x = (when) => 52 + ((when - FIRST) / (LAST - FIRST)) * 418;
    const y = (value) => 212 - ((value - low) / (high - low)) * 190;
    const start = y(values[0]);
    const own = state.rows.map((row, i) => [x(row.year), y(values[i])]);
    const untouched = state.idle.map((row, i) => [x(row.year), y(idle[i])]);
    const missing = (without ?? []).map((row) => [x(row.year), y(row[key])]);
    const label = labelSpot(start, values.at(-1) > values[0], [own, untouched, missing]);
    const years = [0, 1, 2, 3, 4, 5].map((i) => FIRST + i * 5);
    const readout = (row, i) =>
      `${row.year}: ${number(row[key], digits)}${tr(unit)} (${tr(TEXT.idle)}: ${number(idle[i], digits)}${tr(unit)})`;
    return (
      `<svg viewBox="0 0 500 250" role="img" aria-label="${tr(name)}. ${state.rows.map(readout).join(", ")}">` +
      ticks
        .map(
          (tick) =>
            `<path class="grid" d="M52 ${y(tick)}H470"/><text class="tick" x="42" y="${y(tick) + 6}">${number(tick, tick % 1 ? 1 : 0)}</text>`,
        )
        .join("") +
      years
        .map(
          (when) =>
            `<text class="year${when > state.year ? " ahead" : ""}" x="${x(when)}" y="242">${when}</text>`,
        )
        .join("") +
      `<path class="start" d="M52 ${start}H470"/>` +
      idleLine(untouched) +
      (without ? `<path class="without" d="${path(missing)}"/>` : "") +
      lines(own) +
      `<text class="start-label" x="${label.x}" y="${label.y}">2027: ${number(values[0], digits)}</text>` +
      state.rows
        .map(
          (row, i) =>
            `<rect x="${x(row.year) - 40}" y="0" width="80" height="220"><title>${readout(row, i)}</title></rect>`,
        )
        .join("") +
      "</svg>"
    );
  }
  function headline(key, i) {
    const { name, unit, better } = results.INDICATORS[key];
    const head = `<h3>${tr(name)}</h3><p class="year-value">${count(key)}<small>${tr(unit)}</small></p>`;
    if (state.rows.length === 1)
      return `<li style="--i:${i}"><div>${head}</div><div class="year-about"><p>${tr(intro.METRICS[i][2])}</p><b>${tr(better > 0 ? TEXT.higher : TEXT.lower)}</b></div></li>`;
    const delta = change(key);
    const verdict = !delta ? "same" : delta * better > 0 ? "better" : "worse";
    return `<li style="--i:${i}"><div>${head}<p class="year-change"><b>${signed(delta, digitsOf(key))}${tr(unit)}</b> <span>${tr(TEXT.since)}</span></p><span class="${verdict}">${tr(TEXT[verdict])}</span></div>${graph(key)}</li>`;
  }

  // The supply indicators are all percentages, so their graphs share one scale.
  function sparkline(key, range) {
    const start = state.rows[0][key];
    const y = (v) => 30 - ((v - start) / range) * 24;
    const points = (rows) => rows.map((row, i) => [8 + i * 20.8, y(row[key])]);
    return `<svg viewBox="0 0 120 60" aria-hidden="true"><path class="start" d="M8 30H112"/>${idleLine(points(state.idle))}${lines(points(state.rows))}</svg>`;
  }
  function supply(key, range) {
    const value = state.rows.at(-1)[key];
    const warn = DEMAND.includes(key) ? value < 99.95 : value > 90;
    const delta = change(key);
    const spark = state.rows.length > 1 ? sparkline(key, range) : "";
    return `<li${warn ? ' class="short"' : ""}><div><h4>${warn ? "⚠ " : ""}${tr(results.INDICATORS[key].name)}</h4><p><b>${count(key)}%</b>${spark ? ` <small>${signed(delta, 1)}</small>` : ""}</p></div>${spark}</li>`;
  }
  const supplyRange = () =>
    Math.max(
      25,
      ...[...state.rows, ...state.idle].flatMap((row) =>
        [...DEMAND, ...PRESSURE].map((key) => Math.abs(row[key] - state.rows[0][key])),
      ),
    );
  function supplies() {
    const range = supplyRange();
    return [
      [TEXT.demand, DEMAND],
      [TEXT.pressure, PRESSURE],
    ]
      .map(
        ([title, keys]) =>
          `<section style="--columns:${keys.length}"><h3>${tr(title)}</h3><ul>${keys.map((key) => supply(key, range)).join("")}</ul></section>`,
      )
      .join("");
  }
  function population() {
    const people = state.rows
      .at(-1)
      .regions.reduce((sum, region) => sum + region[2], 0);
    // A thin space groups thousands, so it cannot be read as a decimal mark.
    const millions = Math.round(people / 1e6).toLocaleString("es").replace(".", "\u202f");
    return `${language ? millions : number(people / 1e9, 2)} ${tr(TEXT.people)}`;
  }

  // Always draws the final numbers. Only open() animates them.
  function render() {
    if (!isOpen()) return;
    cancelAnimationFrame(frame);
    frame = 0;
    const now = state.year;
    const title = now === FIRST ? TEXT.first : now === LAST ? TEXT.last : TEXT.now;
    const legend =
      state.rows.length > 1
        ? `<ul class="year-legend"><li>${tr(TEXT.ours)}</li><li class="idle">${tr(TEXT.idle)}</li></ul>`
        : "";
    const stage = $("yearStage");
    delete stage.dataset.enter;
    stage.innerHTML =
      `<div class="year-head"><strong>${now}</strong><h2>${tr(title)}</h2>${legend}<p>${population()}</p></div>` +
      `<ul class="year-headlines">${Object.keys(HEADLINES).map(headline).join("")}</ul>` +
      `<div class="year-supplies">${supplies()}</div>` +
      `<div class="year-hero" aria-hidden="true"><span>${now}</span></div>`;
    $("yearBack").textContent = tr(TEXT.back);
    $("yearBack").hidden = !session.history.length;
    $("yearClose").textContent =
      now === LAST ? tr(TEXT.end) : `${tr(TEXT.begin)} ${session.history.length + 1}`;
  }
  function animate() {
    const stage = $("yearStage");
    const hero = stage.querySelector(".year-hero span");
    const numbers = [...stage.querySelectorAll("[data-to]")].map((el) => {
      const panel = el.closest("[style*='--i']");
      const order = panel ? Number(panel.style.getPropertyValue("--i")) : 3;
      return { el, from: +el.dataset.from, to: +el.dataset.to, order };
    });
    const eased = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
    let begun = null;
    stage.dataset.enter = "";
    const step = (time) => {
      begun ??= time;
      const elapsed = Math.max(0, time - begun);
      if (elapsed >= TOTAL) return render();
      if (state.year > FIRST)
        hero.textContent = state.year - 5 + Math.min(5, Math.floor(elapsed / 170));
      for (const { el, from, to, order } of numbers)
        el.textContent = number(
          from +
            (to - from) * eased((elapsed - HERO - order * STAGGER) / COUNT),
          el.dataset.digits,
        );
      frame = requestAnimationFrame(step);
    };
    step(performance.now());
  }
  function open() {
    document.body.classList.add("year-open");
    // Keys go to the screen, so a held Enter cannot press its button.
    document.activeElement.blur();
    nextSwitch = Date.now() + CYCLE_MS;
    render();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen !== state && !still) animate();
    seen = state;
  }
  function close() {
    cancelAnimationFrame(frame);
    frame = 0;
    document.body.classList.remove("year-open");
    window.scrollTo(0, 0);
  }
  // The last year leads to the recap of the whole game.
  function advance() {
    close();
    if (state.year === LAST) recap.open();
  }
  function back() {
    if (!session.history.length) return;
    close();
    results.open(session.history.length - 1, true);
  }
  function setup() {
    $("yearClose").onclick = advance;
    $("yearBack").onclick = back;
    document.addEventListener("keydown", (e) => {
      // The key that closed the results also arrives here.
      if (!isOpen() || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches("select,input")) return;
      const press = e.key === " " || e.key === "Enter";
      if (press && e.target.matches("button") && !e.repeat) return;
      // The first press shows the final numbers and the next one moves on.
      const forward = () => (frame ? render() : advance());
      const action = {
        Escape: advance,
        ArrowRight: forward,
        PageDown: forward,
        " ": forward,
        Enter: forward,
        ArrowLeft: back,
        PageUp: back,
      }[e.key];
      if (!action) return;
      e.preventDefault();
      if (!e.repeat) action();
    });
  }
  const spark = (key) => sparkline(key, supplyRange());
  return { setup, open, render, isOpen, graph, spark };
})();
