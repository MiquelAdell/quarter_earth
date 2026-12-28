"use strict";
// The last slide: our 2052 beside a winning run of Half-Earth Socialism: The
// Game, which starts five years earlier and can go on until 2082.
// app.js loads after this file and shares its state and language.
const epilogue = (() => {
  // One of twelve runs of the original, replayed on its climate model. The page
  // card-site/half-earth.html shows the same figures. test_site.py compares them.
  const RUN = {
    year: 2050,
    without: 1.71, // Warming of the same plan without geoengineering.
    rows: [
      { key: "temp", limit: 1, run: 0.96 },
      { key: "emissions", limit: 0, run: -11.9 },
      { key: "bio", limit: 20, run: 19.1 },
    ],
  };
  const TEXT = {
    open: [
      "Compare with Half-Earth Socialism",
      "Compara-ho amb Half-Earth Socialism",
      "Comparar con Half-Earth Socialism",
    ],
    title: [
      "How far would the original game have got?",
      "Fins on hauria arribat el joc original?",
      "¿Hasta dónde habría llegado el juego original?",
    ],
    indicator: ["Indicator", "Indicador", "Indicador"],
    limit: ["To win Half-Earth", "Per guanyar a Half-Earth", "Para ganar en Half-Earth"],
    run: ["A winning run", "Una partida guanyada", "Una partida ganada"],
    ours: ["Our world", "El nostre món", "Nuestro mundo"],
    idle: ["if nobody had acted:", "sense actuar:", "sin actuar:"],
    method: ["How that run won", "Com es va guanyar aquella partida", "Cómo se ganó aquella partida"],
    steps: [
      [
        "2022: coal gives way to wind, and factory farming is reformed",
        "2022: el vent substitueix el carbó i es reforma la ramaderia industrial",
        "2022: el viento sustituye al carbón y se reforma la ganadería industrial",
      ],
      [
        "2025: a vegan mandate frees land for nature",
        "2025: un mandat vegà allibera terra per a la natura",
        "2025: un mandato vegano libera tierra para la naturaleza",
      ],
      [
        "2030–2035: green hydrogen, cultivated meat and restored ecosystems",
        "2030–2035: hidrogen verd, carn cultivada i ecosistemes restaurats",
        "2030–2035: hidrógeno verde, carne cultivada y ecosistemas restaurados",
      ],
      [
        "2040: emissions are below zero",
        "2040: les emissions ja són sota zero",
        "2040: las emisiones ya están por debajo de cero",
      ],
    ],
    facts: [
      {
        title: ["We started five years later", "Hem començat 5 anys més tard", "Empezamos 5 años más tarde"],
        text: [
          "Five years at today’s pace add about 220 Gt of CO₂ and 0.1 °C. That carbon stays in the air.",
          "Cinc anys al ritme actual afegeixen uns 220 Gt de CO₂ i 0,1 °C. Aquest carboni es queda a l’aire.",
          "Cinco años al ritmo actual añaden unas 220 Gt de CO₂ y 0,1 °C. Ese carbono se queda en el aire.",
        ],
      },
      {
        title: ["It had a shortcut", "Tenia una drecera", "Tenía un atajo"],
        text: [
          `That run cooled the planet artificially. Without it, warming would be ${RUN.without} °C.`,
          `Aquella partida va refredar el planeta artificialment. Sense això, l’escalfament seria d’${String(RUN.without).replace(".", ",")} °C.`,
          `Aquella partida enfrió el planeta artificialmente. Sin eso, el calentamiento sería de ${String(RUN.without).replace(".", ",")} °C.`,
        ],
      },
      {
        title: ["It goes on until 2082", "Continua fins al 2082", "Continúa hasta 2082"],
        text: [
          "Our five plans end in 2052. Most winning runs needed longer.",
          "Els nostres cinc plans acaben el 2052. Gairebé totes les partides guanyades van necessitar més temps.",
          "Nuestros cinco planes acaban en 2052. Casi todas las partidas ganadas necesitaron más tiempo.",
        ],
      },
    ],
    question: [
      "With thirty more years, what would you do next?",
      "Amb trenta anys més, què faríeu ara?",
      "Con treinta años más, ¿qué haríais ahora?",
    ],
    close: ["Return to the game", "Torna al joc", "Volver al juego"],
  };

  const isOpen = () => document.body.classList.contains("epilogue-open");
  const level = (value, key) =>
    number(value, results.INDICATORS[key].digits ?? 1).replace("-", "−") +
    tr(results.INDICATORS[key].unit);

  function row({ key, limit, run }) {
    const ours = state.rows.at(-1)[key];
    // Marks what was reached and never what was not: hardly any game gets there.
    const cell = (value, more = "") => {
      // Compares the displayed value, so that the mark agrees with the number.
      const met = Number(value.toFixed(results.INDICATORS[key].digits ?? 1)) <= limit;
      return `<td${met ? ' class="met"' : ""}>${met ? "✓ " : ""}${level(value, key)}${more}</td>`;
    };
    const idle = `<small class="idle">${tr(TEXT.idle)} ${level(state.baseline[key], key)}</small>`;
    return `<tr><th scope="row">${escapeHTML(tr(results.INDICATORS[key].name))}</th><td>≤ ${level(limit, key)}</td>${cell(run)}${cell(ours, idle)}</tr>`;
  }
  function render() {
    if (!isOpen()) return;
    const heads = [
      tr(TEXT.indicator),
      tr(TEXT.limit),
      `${tr(TEXT.run)} · ${RUN.year}`,
      `${tr(TEXT.ours)} · ${state.year}`,
    ];
    $("epilogueStage").innerHTML =
      `<h2>${tr(TEXT.title)}</h2>` +
      `<div class="epilogue-body"><table><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join("")}</tr></thead><tbody>${RUN.rows.map(row).join("")}</tbody></table>` +
      `<section><h3>${tr(TEXT.method)}</h3><ul>${TEXT.steps.map((step) => `<li>${tr(step)}</li>`).join("")}</ul></section></div>` +
      `<ul class="epilogue-facts">${TEXT.facts.map(({ title, text }) => `<li><h3>${tr(title)}</h3><p>${tr(text)}</p></li>`).join("")}</ul>` +
      `<p class="epilogue-question">${tr(TEXT.question)}</p>`;
    $("epilogueClose").textContent = tr(TEXT.close);
    $("epilogueShare").textContent = tr(share.TEXT.open);
    $("epilogueShare").hidden = !share.available();
  }
  function open() {
    document.body.classList.add("epilogue-open");
    document.activeElement.blur();
    nextSwitch = Date.now() + CYCLE_MS;
    render();
  }
  function close() {
    document.body.classList.remove("epilogue-open");
    window.scrollTo(0, 0);
  }
  function button() {
    const b = document.createElement("button");
    b.id = "epilogueOpen";
    b.className = "primary";
    b.textContent = tr(TEXT.open);
    b.onclick = open;
    return b;
  }
  function setup() {
    $("epilogueClose").onclick = close;
    $("epilogueShare").onclick = share.open;
    document.addEventListener("keydown", (e) => {
      if (!isOpen() || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.matches("select,input,button")) return;
      if (!["Escape", "ArrowRight", "ArrowLeft", "PageDown", "PageUp", " ", "Enter"].includes(e.key))
        return;
      e.preventDefault();
      if (e.repeat) return;
      close();
      if (["ArrowLeft", "PageUp"].includes(e.key)) recap.openLast();
    });
  }
  return { setup, open, render, button, isOpen, RUN };
})();
