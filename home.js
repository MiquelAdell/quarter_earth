"use strict";
// The introduction. ?lang=ca opens it in Catalan, otherwise the browser decides.
// The cards were here first: old addresses such as /?lang=ca#14 go to the card.
if (/^#\d+$/.test(location.hash)) location.replace(`cards/${location.search}${location.hash}`);

const blocks = [...document.querySelectorAll("main, footer [lang]")];
const buttons = [...document.querySelectorAll("#langs button")];

function show(lang) {
  document.documentElement.lang = lang;
  for (const block of blocks) block.hidden = block.lang !== lang;
  for (const button of buttons) button.setAttribute("aria-pressed", button.lang === lang);
}

for (const button of buttons)
  button.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("lang", button.lang);
    history.replaceState(null, "", url);
    show(button.lang);
  };

const asked = new URLSearchParams(location.search).get("lang");
const wanted = [asked, ...navigator.languages.map((l) => l.slice(0, 2))];
show(wanted.find((lang) => blocks.some((block) => block.lang === lang)) ?? "en");
