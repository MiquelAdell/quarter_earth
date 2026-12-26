"use strict";
// Answers the requests for rounds, effects and previews. A source checkout asks
// server.py. The web version, which web/build.sh marks in index.html, calculates
// everything in this browser.
const backend = (() => {
  const inBrowser = document.documentElement.dataset.backend === "browser";
  let loading;
  const browser = () =>
    (loading ??= import("./browser.js").catch((e) => {
      loading = null;
      throw e;
    }));

  async function ask(action, body) {
    const response = await fetch(action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok || result.error)
      throw Error(result.error || response.statusText);
    return result;
  }
  // sw.js keeps a copy of one complete version for use without a connection.
  // A newer version waits, because it must not arrive in the middle of a game.
  async function keepCopy() {
    const { waiting } = await navigator.serviceWorker.register("sw.js");
    if (!waiting || localStorage.getItem("qe-session")) return;
    navigator.serviceWorker.addEventListener("controllerchange", () =>
      location.reload(),
    );
    waiting.postMessage("activate");
  }
  if (inBrowser) {
    // Loading it early also prepares the first world.
    browser().catch(() => {});
    if ("serviceWorker" in navigator)
      window.addEventListener("load", () => keepCopy().catch(() => {}));
  }
  return {
    /** `action` is state, effects, recap or preview. Rejects with the rule that failed. */
    call: async (action, body) =>
      inBrowser ? (await browser()).call(action, body) : ask(action, body),
  };
})();
