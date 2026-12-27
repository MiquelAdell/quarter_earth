"use strict";
// Sends a game or a comment to the script in feedback/. The game and the
// feedback page of the website share this file.
const sending = (() => {
  const TIMEOUT_MS = 30000;
  const PRIVACY = [
    "What you send comes to me, Miquel Adell. I adapted this game, and I use what you send to see how games went and to improve it. I will keep it in a private Google spreadsheet. I will keep email addresses for 12 months at most, and the rest until you ask me to delete it. To ask, write to me at almosthalf.earth/feedback and include the game code.",
    "El que envieu m’arriba a mi, Miquel Adell, que he adaptat aquest joc. Em serveix per veure com han anat les partides i per millorar el joc. Ho guardaré en un full de càlcul privat de Google. Guardaré les adreces de correu com a molt 12 mesos, i la resta fins que em demaneu que l’esborri. Per demanar-m’ho, escriviu-me a almosthalf.earth/feedback i poseu-hi el codi de la partida.",
    "Lo que enviáis me llega a mí, Miquel Adell, que he adaptado este juego. Me sirve para ver cómo han ido las partidas y para mejorar el juego. Lo guardaré en una hoja de cálculo privada de Google. Guardaré las direcciones de correo como máximo 12 meses, y el resto hasta que me pidáis que lo borre. Para pedírmelo, escribidme en almosthalf.earth/feedback e incluid el código de la partida.",
  ];

  /**
   * Resolves once the script confirms that it saved the data. Sending the same
   * `submission` again replaces it, so a retry never leaves two copies.
   */
  async function send(url, data) {
    // A text body needs no preflight request, which Apps Script cannot answer.
    const response = await fetch(url, {
      method: "POST",
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // The script reports its errors with status 200, some of them as a page.
    const answer = await response.json();
    if (answer.ok !== true) throw Error(answer.error || "Not saved");
  }
  return { send, PRIVACY };
})();
