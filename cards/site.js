"use strict";
// Card lookup for players. The address keeps the state: ?lang=ca#14 opens
// card 14 in Catalan, so it can be shared or printed as a QR code.
const LANGS = ["en", "ca", "es"];
const TEXT = {
  title: ["Look up a card", "Busca una carta", "Busca una carta"],
  search: ["Number or word", "Número o paraula", "Número o palabra"],
  found: [["card", "cards"], ["carta", "cartes"], ["carta", "cartas"]],
  none: ["No card matches", "Cap carta coincideix amb", "Ninguna carta coincide con"],
  back: ["All cards", "Totes les cartes", "Todas las cartas"],
  years: ["years", "anys", "años"],
  round: ["From round", "Des de la ronda", "Desde la ronda"],
  requires: ["Needs first", "Abans cal", "Antes hace falta"],
  opens: ["Makes possible", "Fa possible", "Hace posible"],
  what: ["What is it?", "Què és?", "¿Qué es?"],
  for: ["In favour", "A favor", "A favor"],
  against: ["Against", "En contra", "En contra"],
  reality: ["The game and real life", "El joc i la realitat", "El juego y la realidad"],
  more: ["Read more", "Per saber-ne més", "Para saber más"],
  english: ["", " (en anglès)", " (en inglés)"],
  daybreak: [
    "A related card in the game Daybreak",
    "Una carta relacionada del joc Daybreak",
    "Una carta relacionada del juego Daybreak",
  ],
  photo: ["Photo", "Foto", "Foto"],
  credits: ["Photo credits", "Crèdits de les fotos", "Créditos de las fotos"],
  source: ["Source code (AGPL-3.0)", "Codi font (AGPL-3.0)", "Código fuente (AGPL-3.0)"],
};
const $ = (id) => document.getElementById(id);
const escapeHTML = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const plain = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[’']/g, "'")
    .toLowerCase();

const cards = CARDS.map((c) => {
  const title = plain(c.name.join(" "));
  const rest = [c.text, c.theme, c.what].map((t) => plain(t.join(" ")));
  return { ...c, title, index: [title, ...rest].join(" ") };
});
let language = 0;
let listScroll = 0;
const tr = (texts) => texts[language];
const html = (texts) => escapeHTML(tr(texts));

function initialLanguage() {
  const asked = new URLSearchParams(location.search).get("lang");
  const wanted = [asked, ...navigator.languages.map((l) => l.slice(0, 2))];
  return Math.max(0, LANGS.indexOf(wanted.find((l) => LANGS.includes(l))));
}

// A number finds that card first, then the others whose number contains it.
// Words match in any language, so a table can search in its own.
function search(query) {
  const text = plain(query.trim());
  const digits = text.match(/^#?0*(\d+)$/)?.[1];
  if (digits)
    return cards
      .filter((c) => String(c.id).includes(digits))
      .sort((a, b) => (b.id === +digits) - (a.id === +digits) || a.id - b.id);
  const words = text.split(/\s+/).filter(Boolean);
  const has = (s) => words.every((w) => s.includes(w));
  return cards
    .filter((c) => has(c.index))
    .sort((a, b) => has(b.title) - has(a.title) || a.id - b.id);
}

const poster = (c, lazy) =>
  `<div class="poster ${c.category}"><img alt="" src="photos/${c.id}.jpg"${lazy ? ' loading="lazy"' : ""}><span>#${String(c.id).padStart(2, "0")}</span></div>`;
const facts = (c) =>
  `<p class="facts ${c.category}"><b>${html(c.theme)}</b><span>${c.cost} ${tr(["PC", "CP", "CP"])}</span><span>${c.delay} ${tr(TEXT.years)}</span></p>`;

function renderList() {
  const query = $("search").value;
  const found = search(query);
  $("count").textContent = found.length
    ? `${found.length} ${tr(TEXT.found)[found.length === 1 ? 0 : 1]}`
    : `${tr(TEXT.none)} «${query.trim()}»`;
  $("cards").innerHTML = found
    .map(
      (c) =>
        `<li><a href="#${c.id}">${poster(c, true)}${facts(c)}<h2>${html(c.name)}</h2><p>${html(c.text)}</p></a></li>`,
    )
    .join("");
}

const link = (url, text) =>
  `<li><a href="${escapeHTML(url)}" target="_blank" rel="noopener">${escapeHTML(text)}</a></li>`;

function renderCard(c) {
  const related = (label, list) =>
    list.length
      ? `<p class="related"><b>${tr(label)}</b> ${list.map((o) => `<a href="#${o.id}">#${o.id} ${html(o.name)}</a>`).join(", ")}</p>`
      : "";
  const section = (name, body) =>
    `<section class="${name}"><h2>${tr(TEXT[name])}</h2>${body}</section>`;
  const local = c.wikipedia[LANGS[language]];
  const wiki = local ?? c.wikipedia.en;
  const english = tr(TEXT.english);
  $("card").innerHTML =
    `<a class="back" href="#">← ${tr(TEXT.back)}</a>` +
    `<div class="face">${poster(c)}${facts(c)}<h1>${html(c.name)}</h1><p class="lead">${html(c.text)}</p>` +
    `<p class="when">${tr(TEXT.round)} ${c.round} · ${2022 + 5 * c.round}</p>` +
    related(TEXT.requires, cards.filter((o) => c.requires.includes(o.id))) +
    related(TEXT.opens, cards.filter((o) => o.requires.includes(c.id))) +
    `</div><div class="info">` +
    section("what", `<p>${html(c.what)}</p>`) +
    section("for", `<p>${html(c.for)}</p>`) +
    section("against", `<p>${html(c.against)}</p>`) +
    (c.game ? section("reality", `<p>${html(c.game)}</p>`) : "") +
    section(
      "more",
      `<ul>${link(wiki.url, `Wikipedia: ${wiki.title}${local ? "" : english}`)}${c.sources
        .map((s) => link(s.url, s.title + english))
        .join("")}${
        c.daybreak
          ? link(`https://www.daybreakgame.org/card/${c.daybreak}`, tr(TEXT.daybreak) + english)
          : ""
      }</ul>`,
    ) +
    // The credit comes from the app's own credits page and holds its links.
    `<p class="credit">${tr(TEXT.photo)}: ${c.credit}</p></div>`;
}

function render() {
  const lang = LANGS[language];
  document.documentElement.lang = lang;
  for (const b of $("langs").children) b.setAttribute("aria-pressed", b.lang === lang);
  $("home").href = `../?lang=${lang}`;
  $("title").textContent = tr(TEXT.title);
  $("search").placeholder = tr(TEXT.search);
  $("search").setAttribute("aria-label", tr(TEXT.search));
  $("credits").textContent = tr(TEXT.credits);
  $("credits").href = `photos/credits.html?lang=${lang}`;
  $("source").textContent = tr(TEXT.source);
  const card = cards.find((c) => c.id === Number(location.hash.slice(1)));
  $("list").hidden = Boolean(card);
  $("card").hidden = !card;
  document.title = card ? `#${card.id} ${tr(card.name)} · AlmostHalfEarth` : `${tr(TEXT.title)} · AlmostHalfEarth`;
  if (card) renderCard(card);
  else renderList();
  return card;
}

$("langs").onclick = (e) => {
  if (!e.target.lang) return;
  language = LANGS.indexOf(e.target.lang);
  const url = new URL(location.href);
  url.searchParams.set("lang", e.target.lang);
  history.replaceState(null, "", url);
  render();
};
$("search").oninput = renderList;
document.addEventListener("click", (e) => {
  // Remember the place in the list before a card opens.
  if (e.target.closest("#cards a")) listScroll = scrollY;
});
window.onhashchange = () => {
  const card = render();
  scrollTo(0, card ? 0 : listScroll);
};

language = initialLanguage();
render();
