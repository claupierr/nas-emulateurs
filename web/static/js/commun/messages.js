/* Messages éphémères en bas de l'écran.
 * Module de la page (static/js/commun/messages.js). */

import { $ } from "./dom.js";

export function message(texte, erreur = false) {
  const el = document.createElement("div");
  el.className = "message" + (erreur ? " erreur" : "");
  el.textContent = texte;
  $("#messages").appendChild(el);
  setTimeout(() => el.remove(), erreur ? 6000 : 2600);
}
