/* Routage par l'adresse (#/, #/c/<console>, #/m/<console>).
 * Module de la page (static/js/bibliotheque/routage.js). */

import { h, vue } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { annulerEcoute } from "../mappage/capture.js";
import { pageMappage } from "../mappage/tableau.js";
import { pageAccueil } from "./accueil.js";
import { pageConsole } from "./console.js";

export async function router() {
  if (etat.enJeu) return;                    // le lecteur gère sa propre sortie
  annulerEcoute(false);
  const hash = location.hash || "#/";
  try {
    const mc = hash.match(/^#\/c\/([a-z0-9]+)$/);
    const mm = hash.match(/^#\/m\/([a-z0-9]+)$/);
    if (mm) await pageMappage(mm[1]);
    else if (mc) await pageConsole(mc[1]);
    else await pageAccueil();
  } catch (e) {
    vue.innerHTML = `<p class="vide">Erreur : ${h(e.message)}</p>`;
    message(e.message, true);
  }
}

export function initRoutage() {
  window.addEventListener("hashchange", router);
}
