/* Textes de la surimpression : emplacement courant, rappel des raccourcis.
 * Module de la page (static/js/lecteur/infos.js). */

import { $, h } from "../commun/dom.js";
import { partie } from "./partie.js";

function texteAide() {
  const r = partie.raccourcis || {};
  const dit = (a) => {
    const c = (r[a] || {}).value, g = (r[a] || {}).value2;
    return h([c ? c.toUpperCase() : null, g || null].filter(Boolean).join(" ou ") || "non affecté");
  };
  return `Sauvegarde rapide : <b>${dit("sauver")}</b> · chargement rapide : <b>${dit("charger")}</b> ·
      menu : <b>${dit("menu")}</b>, ou un mouvement de souris.
      Touches et boutons se règlent par le bouton « Manettes et touches ».`;
}

export function majTexteAide() {
  $("#sur-aide").innerHTML = texteAide();
}

export function majSlot() {
  $("#sur-slot").textContent = `Emplacement courant : ${partie.slot}`;
}
