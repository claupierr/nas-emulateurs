/* Barre du haut et ligne d'aide des pages.
 * Module de la page (static/js/commun/barre.js). */

import { $ } from "./dom.js";

export function majBarre({ titre, retour, recherche }) {
  $("#titre-barre").textContent = titre;
  $("#retour").hidden = !retour;
  $(".barre").classList.toggle("de-console", retour);   // pages d'une console : barre à sa couleur
  $("#recherche").hidden = !recherche;
  if (!recherche) $("#recherche").value = "";
}

export function majAide(parties) {
  $("#aide").innerHTML = parties.map((p) => `<span>${p}</span>`).join("");
}
