"use strict";
// Answers the requests for rounds, effects and previews. The Mac app asks its
// server. The web version, which web/build.sh marks in index.html, calculates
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
  // Loading it early also prepares the first world.
  if (inBrowser) browser().catch(() => {});
  return {
    /** `action` is state, effects or preview. Rejects with the rule that failed. */
    call: async (action, body) =>
      inBrowser ? (await browser()).call(action, body) : ask(action, body),
  };
})();
