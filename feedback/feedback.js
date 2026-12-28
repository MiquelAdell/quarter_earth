"use strict";
// Comments from the phones of the players. The QR code of a finished game adds
// its code to the address: feedback/#ABC2345. The page also works without one.
const LANGS = ["en", "ca", "es"];
const TEXT = {
  title: ["What did you think?", "Què us ha semblat?", "¿Qué os ha parecido?"],
  lead: [
    "How did the game go? Did anything go wrong? What would you change?",
    "Com ha anat la partida? Ha fallat res? Què canviaríeu?",
    "¿Cómo ha ido la partida? ¿Ha fallado algo? ¿Qué cambiaríais?",
  ],
  closed: [
    "This form is not open yet.",
    "Aquest formulari encara no està obert.",
    "Este formulario todavía no está abierto.",
  ],
  type: ["Type of message", "Tipus de missatge", "Tipo de mensaje"],
  comment: ["Comment", "Comentari", "Comentario"],
  bug: ["Bug", "Error", "Error"],
  suggestion: ["Suggestion", "Suggeriment", "Sugerencia"],
  promptComment: ["Your comment", "El vostre comentari", "Vuestro comentario"],
  promptBug: [
    "What happened, and what did you expect?",
    "Què ha passat i què esperàveu?",
    "¿Qué ha pasado y qué esperabais?",
  ],
  promptSuggestion: ["What would you change?", "Què canviaríeu?", "¿Qué cambiaríais?"],
  contact: [
    "Email, if you want a reply (optional)",
    "Correu electrònic, si voleu resposta (opcional)",
    "Correo electrónico, si queréis respuesta (opcional)",
  ],
  code: ["Game code (optional)", "Codi de la partida (opcional)", "Código de la partida (opcional)"],
  send: ["Send", "Envia", "Enviar"],
  sending: ["Sending…", "S’està enviant…", "Enviando…"],
  sent: ["Sent. Thank you!", "Enviat. Moltes gràcies!", "Enviado. ¡Muchas gracias!"],
  again: ["Send another", "Envia’n un altre", "Enviar otro"],
  empty: ["Write your message before sending it.", "Escriviu el missatge abans d’enviar-lo.", "Escribid el mensaje antes de enviarlo."],
  email: ["Check the email address.", "Reviseu l’adreça de correu.", "Revisad la dirección de correo."],
  wrongCode: [
    "The game code has seven letters or numbers. You can also leave it empty.",
    "El codi de la partida té set lletres o números. També el podeu deixar buit.",
    "El código de la partida tiene siete letras o números. También podéis dejarlo vacío.",
  ],
  failed: [
    "It could not be sent. Your text is still here. Check the connection and try again.",
    "No s’ha pogut enviar. El text encara és aquí. Reviseu la connexió i torneu-ho a provar.",
    "No se ha podido enviar. El texto sigue aquí. Revisad la conexión y volved a intentarlo.",
  ],
  privacy: sending.PRIVACY,
  saved: ["Send a saved game", "Envia una partida desada", "Enviar una partida guardada"],
  savedText: [
    "If the game could not be sent and you saved it as a file, choose the file here. It will be sent straight away.",
    "Si la partida no es va poder enviar i la vau desar en un fitxer, trieu-lo aquí. S’enviarà de seguida.",
    "Si la partida no se pudo enviar y la guardasteis en un archivo, elegidlo aquí. Se enviará enseguida.",
  ],
  wrongFile: [
    "This is not a saved game.",
    "Aquest fitxer no és una partida desada.",
    "Este archivo no es una partida guardada.",
  ],
  failedFile: [
    "It could not be sent. Check the connection and choose the file again.",
    "No s’ha pogut enviar. Reviseu la connexió i torneu a triar el fitxer.",
    "No se ha podido enviar. Revisad la conexión y volved a elegir el archivo.",
  ],
};
const PROMPTS = { comment: "promptComment", bug: "promptBug", suggestion: "promptSuggestion" };
const $ = (id) => document.getElementById(id);
const form = $("form");
let language = 0;
let submission = crypto.randomUUID();
let busy = false;
// Names in TEXT, so that the messages follow the language.
let status = "";
let fileStatus = "";

function render() {
  document.documentElement.lang = LANGS[language];
  const tr = (key) => (key ? TEXT[key][language] : "");
  for (const element of document.querySelectorAll("[data-t]"))
    element.textContent = tr(element.dataset.t);
  for (const button of document.querySelectorAll("#langs button"))
    button.setAttribute("aria-pressed", button.lang === LANGS[language]);
  $("prompt").textContent = tr(PROMPTS[form.elements.type.value]);
  $("send").textContent = tr(busy ? "sending" : "send");
  $("send").disabled = $("file").disabled = busy;
  $("status").textContent = tr(status);
  $("fileStatus").textContent = tr(fileStatus);
}
async function deliver(data) {
  busy = true;
  render();
  try {
    await sending.send(FEEDBACK_URL, data);
    return true;
  } catch {
    return false;
  } finally {
    busy = false;
  }
}
const gameCode = () => $("code").value.trim().toUpperCase();
function mistake() {
  if (!$("comments").value.trim()) return ["empty", "comments"];
  if (!$("contact").checkValidity()) return ["email", "contact"];
  if (gameCode() && !/^[A-Z0-9]{7}$/.test(gameCode())) return ["wrongCode", "code"];
  return null;
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  const wrong = mistake();
  status = wrong?.[0] ?? "";
  if (wrong) {
    render();
    return $(wrong[1]).focus();
  }
  const sent = await deliver({
    kind: "comment",
    submission,
    game: gameCode(),
    type: form.elements.type.value,
    comments: $("comments").value.trim(),
    contact: $("contact").value.trim(),
    language: LANGS[language],
    extra: $("extra").value,
  });
  status = sent ? "" : "failed";
  form.hidden = sent;
  $("done").hidden = !sent;
  render();
};
form.onchange = render;
$("again").onclick = () => {
  submission = crypto.randomUUID();
  $("comments").value = "";
  form.hidden = false;
  $("done").hidden = true;
  $("comments").focus();
};
$("file").onchange = async () => {
  const [file] = $("file").files;
  if (!file) return;
  fileStatus = "";
  const data = await file.text().then(JSON.parse).catch(() => null);
  if (data?.kind !== "game") fileStatus = "wrongFile";
  else fileStatus = (await deliver(data)) ? "sent" : "failedFile";
  // Choosing the same file again must count as a change.
  $("file").value = "";
  render();
};
for (const button of document.querySelectorAll("#langs button"))
  button.onclick = () => {
    language = LANGS.indexOf(button.lang);
    render();
  };

const asked = new URLSearchParams(location.search).get("lang");
const wanted = [asked, ...navigator.languages.map((l) => l.slice(0, 2))];
language = Math.max(0, LANGS.indexOf(wanted.find((l) => LANGS.includes(l))));
$("code").value = location.hash.slice(1, 8).toUpperCase();
// Without an address to send to, the page only says so.
for (const id of ["form", "saved"]) $(id).hidden = !FEEDBACK_URL;
$("closed").hidden = !!FEEDBACK_URL;
render();
