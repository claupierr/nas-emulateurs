/* Routage par l'adresse (#/, #/c/<console>, #/m/<console>) ; relance après
 * changement de cœur (sessionStorage).
 * Module de la page (static/js/bibliotheque/routage.js). */

import { api } from "../commun/api.js";
import { h, vue } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { coeurAutorise } from "../consoles/coeurs.js";
import { lancer } from "../lecteur/demarrage.js";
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

// Relance d'une partie après un changement de cœur : la page a dû être
// rechargée, mais l'utilisateur ne doit pas repasser par le menu.
export async function reprendrePartie() {
  let memo = null;
  try {
    memo = JSON.parse(sessionStorage.getItem("emu-relance") || "null");
    sessionStorage.removeItem("emu-relance");
  } catch (e) { return false; }
  if (!memo || !memo.cid || !memo.jid) return false;
  try {
    const donnees = await api(`/api/jeux/${memo.cid}/${memo.jid}`);
    lancer({
      donnees, slot: memo.slot || 1, charger: !!memo.charger,
      coeur: coeurAutorise(donnees.console, memo.coeur),
    });
    return true;
  } catch (e) {
    message(`Relance impossible : ${e.message}`, true);
    return false;
  }
}

export function initRoutage() {
  window.addEventListener("hashchange", router);
}
