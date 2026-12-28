"use strict";
// Sharing a finished game: the decisions, the results and the comments of the
// group. Players can comment from their phones with the QR code beside it.
// app.js loads after this file and shares its state and language.
const share = (() => {
  const FEEDBACK = "https://almosthalf.earth/feedback/";
  // No 0, 1, I or O, which look alike when a player copies the code by hand.
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  // With seven letters the address just fits in the QR code.
  const CODE_LENGTH = 7;
  const STORE = "qe-share";
  const FIELDS = ["comments", "group", "place", "players", "contact"];
  const TEXT = {
    open: ["Share your game", "Comparteix la partida", "Compartir la partida"],
    lead: [
      "Send your decisions and results to help improve the game. You can add comments too.",
      "Envieu les vostres decisions i els resultats per ajudar a millorar el joc. També hi podeu afegir comentaris.",
      "Enviad vuestras decisiones y los resultados para ayudar a mejorar el juego. También podéis añadir comentarios.",
    ],
    comments: [
      "Comments, bugs and suggestions",
      "Comentaris, errors i suggeriments",
      "Comentarios, errores y sugerencias",
    ],
    hint: [
      "What worked well? What was confusing or went wrong? What would you change?",
      "Què ha anat bé? Què no s’ha entès o ha fallat? Què canviaríeu?",
      "¿Qué ha ido bien? ¿Qué no se ha entendido o ha fallado? ¿Qué cambiaríais?",
    ],
    group: ["Group", "Grup", "Grupo"],
    place: ["Town or city", "Població", "Población"],
    players: ["Number of players", "Nombre de participants", "Número de participantes"],
    contact: ["Email, if you want a reply", "Correu electrònic, si voleu resposta", "Correo electrónico, si queréis respuesta"],
    optional: [
      "Every field is optional. Remember that the whole room can see this screen.",
      "Tots els camps són opcionals. Recordeu que tota la sala veu aquesta pantalla.",
      "Todos los campos son opcionales. Recordad que toda la sala ve esta pantalla.",
    ],
    included: ["See what will be sent", "Mira què s’enviarà", "Ver qué se enviará"],
    send: ["Send", "Envia", "Enviar"],
    save: ["Save as a file", "Desa en un fitxer", "Guardar en un archivo"],
    close: ["Close", "Tanca", "Cerrar"],
    sending: ["Sending…", "S’està enviant…", "Enviando…"],
    sent: [
      "Sent. Thank you!",
      "Enviat. Moltes gràcies!",
      "Enviado. ¡Muchas gracias!",
    ],
    failed: [
      "It could not be sent. Check the connection and try again. You can also save it as a file and send it later from almosthalf.earth/feedback.",
      "No s’ha pogut enviar. Reviseu la connexió i torneu-ho a provar. També ho podeu desar en un fitxer i enviar-lo més tard des d’almosthalf.earth/feedback.",
      "No se ha podido enviar. Revisad la conexión y volved a intentarlo. También podéis guardarlo en un archivo y enviarlo más tarde desde almosthalf.earth/feedback.",
    ],
    email: [
      "Check the email address.",
      "Reviseu l’adreça de correu.",
      "Revisad la dirección de correo.",
    ],
    phones: [
      "Comment from your phone",
      "Comenteu des del mòbil",
      "Comentad desde el móvil",
    ],
    phonesText: [
      "Anyone can add a comment, report a bug or suggest a change. Comments are not published.",
      "Tothom pot afegir un comentari, avisar d’un error o proposar un canvi. Els comentaris no es publiquen.",
      "Cualquiera puede añadir un comentario, avisar de un error o proponer un cambio. Los comentarios no se publican.",
    ],
    code: ["Game code", "Codi de la partida", "Código de la partida"],
  };

  const newCode = () =>
    [...crypto.getRandomValues(new Uint8Array(CODE_LENGTH))]
      .map((n) => ALPHABET[n % ALPHABET.length])
      .join("");
  /** What a new session records besides its decisions. */
  const start = () => ({ id: newCode(), started: new Date().toISOString() });

  // The assembly's own game, also while an alternative is on screen.
  const game = () => replay?.original ?? session;
  const available = () => !!config?.feedbackUrl && game()?.history.length === 5;

  // The form and whether it was sent. It stays out of the session, because the
  // recap belongs to one exact session.
  const blank = () => ({ game: game().id, submission: crypto.randomUUID(), fields: {}, sent: false });
  function stored() {
    const saved = JSON.parse(localStorage.getItem(STORE) || "null");
    return saved?.game === game().id ? saved : blank();
  }
  const store = () => localStorage.setItem(STORE, JSON.stringify(form));
  let form = null,
    report = null,
    status = "";

  const nameOf = (id) => cards.find((c) => c.id === id).name[0];
  /** Everything that is sent. The result reads without the rules of its version. */
  function payload() {
    const { id, started, tables, order, agendaOrder, history } = game();
    const rounds = history.map((decision, i) => ({
      year: 2027 + i * 5,
      ...decision,
      passed: report.decisions[i].passed,
      funded: report.decisions[i].funded,
    }));
    const used = rounds.flatMap((r) => [r.proposal, r.keep, r.rankings ?? [], r.funded].flat(2));
    const { comments, group, place, players, contact } = form.fields;
    return {
      kind: "game",
      submission: form.submission,
      game: id,
      comments,
      group,
      place,
      players,
      contact,
      language: cycling ? "all" : LANGS[language],
      version: document.documentElement.dataset.version ?? "source",
      started,
      tables,
      regions: regions.slice(0, tables).map((name) => name[0]),
      order,
      agendaOrder,
      rounds,
      results: report.rows,
      withoutProjects: report.baseline,
      cards: Object.fromEntries([...new Set(used)].map((card) => [card, nameOf(card)])),
    };
  }

  const inputs = () => FIELDS.map((name) => $("share-" + name));
  function render() {
    if (!form) return;
    for (const element of $("share").querySelectorAll("[data-share]"))
      element.textContent = tr(TEXT[element.dataset.share]);
    $("share-comments").placeholder = tr(TEXT.hint);
    $("sharePrivacy").textContent = tr(sending.PRIVACY);
    $("shareStatus").textContent = status ? tr(TEXT[status]) : "";
    $("shareStatus").dataset.status = status;
    const busy = status === "sending";
    $("shareSend").disabled = busy || form.sent || !report;
    $("shareSave").disabled = !report;
    for (const input of inputs()) input.disabled = busy || form.sent;
    if (report && $("shareIncluded").open)
      $("shareData").textContent = JSON.stringify(payload(), null, 1);
  }
  async function open() {
    if (modalOpen()) return;
    form = stored();
    status = form.sent ? "sent" : "";
    report = game() === session ? state : null;
    for (const name of FIELDS) $("share-" + name).value = form.fields[name] ?? "";
    $("shareCode").textContent = form.game;
    $("shareQr").innerHTML = qr.svg(`${FEEDBACK}#${form.game}`);
    render();
    $("share").showModal();
    $("share").scrollTop = 0;
    if (report) return;
    try {
      report = await backend.call("state", game());
    } catch {
      status = "failed";
    }
    render();
  }
  async function send() {
    if (!$("share-contact").checkValidity()) {
      status = "email";
      render();
      return $("share-contact").focus();
    }
    const mine = form;
    status = "sending";
    render();
    try {
      await sending.send(config.feedbackUrl, payload());
      // The address is only needed to send it.
      mine.fields.contact = "";
      mine.sent = true;
      status = "sent";
    } catch {
      status = "failed";
    }
    store();
    render();
  }
  function save() {
    const link = document.createElement("a");
    const file = new Blob([JSON.stringify(payload(), null, 1)], { type: "application/json" });
    link.href = URL.createObjectURL(file);
    link.download = `almosthalfearth-${form.game}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  function button() {
    const b = document.createElement("button");
    b.className = "primary";
    b.id = "shareOpen";
    b.textContent = tr(TEXT.open);
    b.onclick = open;
    return b;
  }
  /** Sessions saved before sharing existed have no code. */
  function adopt() {
    for (const one of [session, replay?.original]) if (one) one.id ??= newCode();
  }
  function setup() {
    for (const name of FIELDS)
      $("share-" + name).oninput = (e) => {
        form.fields[name] = e.target.value.trim();
        if (status !== "sending") status = "";
        store();
        render();
      };
    $("shareIncluded").ontoggle = render;
    $("shareSend").onclick = send;
    $("shareSave").onclick = save;
    $("shareClose").onclick = () => $("share").close();
    $("share").addEventListener("close", () => {
      modalClosedAt = Date.now();
      // The last slide leaves the keys to a button that has the focus.
      document.activeElement.blur();
    });
  }
  return { TEXT, start, adopt, available, open, button, render, setup, STORE };
})();
