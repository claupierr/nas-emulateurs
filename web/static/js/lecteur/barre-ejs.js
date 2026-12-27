/* Barre d'EmulatorJS (boutons qui résistent à EJS_Buttons) et curseur masqué.
 * Module de la page (static/js/lecteur/barre-ejs.js). */

import { $ } from "../commun/dom.js";
import { partie } from "./partie.js";

// Deux boutons de la barre d'EmulatorJS résistent à EJS_Buttons : « Context
// Menu », que la version 4.2.3 refuse explicitement de masquer, et « Play »,
// que la mise en pause réaffiche en forçant son style. On les neutralise donc
// par une classe, dont la règle CSS porte !important et l'emporte sur le style
// en ligne. Les libellés sont ceux d'EmulatorJS, non traduits.
const BOUTONS_MASQUES = /^(play|pause|context menu)$/i;

export function masquerBoutonsBarre() {
  document.querySelectorAll("#scene .ejs_menu_button").forEach((b) => {
    if (BOUTONS_MASQUES.test((b.innerText || "").trim())) b.classList.add("bouton-masque");
  });
}

export function montrerCurseur() {
  $("#scene").classList.remove("sans-curseur");
  clearTimeout(partie.curseur);
  partie.curseur = setTimeout(() => {
    if (!partie.menuOuvert) $("#scene").classList.add("sans-curseur");
  }, 3000);
}
