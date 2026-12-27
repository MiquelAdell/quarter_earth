"use strict";
// Sends a game or a comment to the script in feedback/. The game and the
// feedback page of the website share this file.
const sending = (() => {
  const TIMEOUT_MS = 30000;
  const PRIVACY = [
    "Miquel Adell, who makes this game, receives what you send and uses it to review how games went and to improve the game. It is stored in a private Google spreadsheet. Email addresses are deleted after 12 months, and the rest is kept until you ask to have it deleted. To do that, write through almosthalf.earth/feedback and give the game code.",
    "Miquel Adell, que fa aquest joc, rep el que envieu i ho fa servir per revisar com han anat les partides i millorar el joc. Es desa en un full de càlcul privat de Google. Les adreces de correu s’esborren al cap de 12 mesos, i la resta es conserva fins que demaneu que s’esborri. Per fer-ho, escriviu a almosthalf.earth/feedback i indiqueu el codi de la partida.",
    "Miquel Adell, que hace este juego, recibe lo que enviáis y lo usa para revisar cómo han ido las partidas y mejorar el juego. Se guarda en una hoja de cálculo privada de Google. Las direcciones de correo se borran a los 12 meses, y el resto se conserva hasta que pidáis que se borre. Para hacerlo, escribid en almosthalf.earth/feedback e indicad el código de la partida.",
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
