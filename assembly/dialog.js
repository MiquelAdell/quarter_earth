"use strict";
// What opens over the page: questions before a decision, the QR code of the
// card website and the result of a vote. share.js adds the panel of a finished game. app.js loads after this file and shares its state and
// language. All use a native modal, so the page behind cannot be operated.
const modalOpen = () => !!document.querySelector("dialog[open]");
// Shortcuts of the page, slides and results listen on the document. Stop keys
// here, before they arrive. A held key must not answer or skip anything, nor
// press the button that gets the focus once the modal closes.
let modalClosedAt = 0;
document.addEventListener(
  "keydown",
  (e) => {
    const typing = e.target.matches?.("input,textarea");
    if (e.repeat && e.key === "Enter" && !typing) e.preventDefault();
    if (!modalOpen()) return;
    e.stopPropagation();
    // A held Backspace or arrow is normal in a text field.
    if (typing) return;
    if (e.repeat && e.key !== "Tab") e.preventDefault();
    else verdict.key(e);
  },
  true,
);
// The second click of a double click must not reach the page behind.
document.addEventListener(
  "click",
  (e) => {
    if (e.detail < 2 || modalOpen() || Date.now() - modalClosedAt > 500) return;
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);

const dialog = (() => {
  const CANCEL = ["Cancel", "Cancel·la", "Cancelar"];
  let question = null,
    settle = null;

  function render() {
    if (!question) return;
    $("askTitle").textContent = tr(question.title);
    $("askText").textContent = question.text ? tr(question.text) : "";
    $("askText").hidden = !question.text;
    $("askConfirm").textContent = tr(question.confirm);
    $("askCancel").textContent = tr(CANCEL);
  }
  function answer(value) {
    settle?.(value);
    settle = question = null;
    if (!$("ask").open) return;
    modalClosedAt = Date.now();
    $("ask").close();
  }
  // Texts come in all three languages, because the language can rotate while
  // the question is open. careful puts the focus on Cancel.
  function ask(options) {
    if (modalOpen()) return Promise.resolve(false);
    question = options;
    render();
    $("ask").showModal();
    $(options.careful ? "askCancel" : "askConfirm").focus();
    return new Promise((resolve) => (settle = resolve));
  }
  function setup() {
    // The second click of a double click on the button that asked.
    const once = (value) => (e) => e.detail > 1 || answer(value);
    $("askConfirm").onclick = once(true);
    $("askCancel").onclick = once(false);
    // Esc closes a native dialog without a click. That event arrives late, so
    // it must not answer a question opened since.
    $("ask").addEventListener("close", () => $("ask").open || answer(false));
  }
  return { ask, render, setup, cancel: () => answer(false) };
})();

// The address of the card website, large enough to scan from the tables.
const lookup = (() => {
  function close() {
    if ($("lookup").open) $("lookup").close();
  }
  function setup() {
    $("lookupOpen").onclick = () => modalOpen() || $("lookup").showModal();
    $("lookupClose").onclick = close;
    $("lookup").addEventListener("close", () => (modalClosedAt = Date.now()));
  }
  return { setup, close };
})();

const verdict = (() => {
  const ARMED_MS = 500;
  const TEXT = {
    kicker: ["Assembly vote", "Votació de l’assemblea", "Votación de la asamblea"],
    passed: ["Plan passed", "Pla aprovat", "Plan aprobado"],
    rejected: ["Plan rejected", "Pla rebutjat", "Plan rechazado"],
    yes: ["Yes", "Sí", "Sí"],
    no: ["No", "No", "No"],
    count: ["voted yes", "hi han votat a favor", "han votado a favor"],
    funded: ["Projects funded", "Projectes finançats", "Proyectos financiados"],
    plan: [
      "The assembly’s plan goes ahead.",
      "El pla de l’assemblea tira endavant.",
      "El plan de la asamblea sale adelante.",
    ],
    empty: [
      "It includes no projects.",
      "No inclou cap projecte.",
      "No incluye ningún proyecto.",
    ],
    priorities: [
      "There is still funding for regional priorities.",
      "Encara hi ha fons per a les prioritats regionals.",
      "Todavía hay fondos para las prioridades regionales.",
    ],
    apart: [
      "There was still funding for regional priorities, but they did not match closely enough to pay for a project.",
      "Encara hi havia fons per a les prioritats regionals, però no coincidien prou per pagar cap projecte.",
      "Todavía había fondos para las prioridades regionales, pero no coincidían lo suficiente para pagar ningún proyecto.",
    ],
    tie: ["Tie", "Empat", "Empate"],
    presidency: [
      "The presidency decides",
      "Decideix la presidència",
      "Decide la presidencia",
    ],
    facilitator: [
      "With the facilitator presiding, the plan is rejected.",
      "Si presideix la facilitació, el pla es rebutja.",
      "Si preside la facilitación, el plan se rechaza.",
    ],
    results: ["See the results", "Mira els resultats", "Ver los resultados"],
  };
  let round = null,
    shownAt = 0;

  function tie(votes) {
    if (votes.filter(Boolean).length * 2 !== votes.length) return "";
    // The facilitator presides over the rounds before every table has a turn.
    const region = session.order[round - (5 - session.tables)];
    return `${tr(TEXT.tie)}. ${
      region === undefined
        ? tr(TEXT.facilitator)
        : `${tr(TEXT.presidency)}: ${tr(regions[region])}, ${tr(votes[region] ? TEXT.yes : TEXT.no)}.`
    }`;
  }
  // Only the texts change here, so a new language does not restart the motion.
  function render() {
    if (round === null) return;
    const { passed, funded } = state.decisions[round];
    const { votes } = session.history[round];
    const total = `${tr(TEXT.funded)}: ${funded.length}`;
    const outcome = passed
      ? `${tr(TEXT.plan)} ${funded.length ? total : tr(TEXT.empty)}`
      : funded.length
        ? `${tr(TEXT.priorities)} ${total}`
        : tr(TEXT.apart);
    $("verdictKicker").textContent = `${2027 + round * 5} · ${tr(TEXT.kicker)}`;
    $("verdictTitle").textContent = tr(passed ? TEXT.passed : TEXT.rejected);
    $("verdictCount").textContent =
      `${votes.filter(Boolean).length}/${votes.length} ${tr(TEXT.count)}. ${tie(votes)}`;
    $("verdictOutcome").textContent = outcome;
    $("verdictSkip").textContent = tr(TEXT.results);
    [...$("verdictVotes").children].forEach((item, i) => {
      item.firstChild.textContent = tr(regions[i]);
      item.lastChild.textContent = votes[i]
        ? `✓\u00a0 ${tr(TEXT.yes)}`
        : `✗\u00a0 ${tr(TEXT.no)}`;
    });
  }
  function finish() {
    round = null;
    if (!$("verdict").open) return;
    modalClosedAt = Date.now();
    $("verdict").close();
  }
  // A double click or a second Enter should not jump over the result.
  function skip() {
    if (Date.now() - shownAt >= ARMED_MS) finish();
  }
  function key(e) {
    if (round === null || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!["Escape", "Enter", " ", "ArrowRight", "ArrowDown", "PageDown"].includes(e.key))
      return;
    e.preventDefault();
    skip();
  }
  function play(index) {
    // The footer stays available while a round is calculated.
    dialog.cancel();
    lookup.close();
    round = index;
    const { votes } = session.history[index];
    $("verdict").dataset.result = state.decisions[index].passed
      ? "passed"
      : "rejected";
    $("verdictVotes").replaceChildren(
      ...votes.map((yes, i) => {
        const item = document.createElement("li");
        item.className = yes ? "yes" : "no";
        item.style.setProperty("--turn", i);
        item.append(document.createElement("span"), document.createElement("b"));
        return item;
      }),
    );
    render();
    shownAt = Date.now();
    $("verdict").showModal();
    $("verdictSkip").focus();
  }
  function setup() {
    $("verdict").onclick = skip;
    $("verdict").addEventListener("close", () => $("verdict").open || finish());
  }
  return { play, render, key, setup };
})();
