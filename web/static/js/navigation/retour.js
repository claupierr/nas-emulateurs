/* Retour arrière (Échap, Retour arrière, bouton B) : fenêtre ouverte, menu en jeu, page.
 * Module de la page (static/js/navigation/retour.js). */

import { $ } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { basculerMenu } from "../lecteur/surimpression.js";

export function retourArriere() {
  if (!$("#mappage").hidden) { etat.fermerMappage?.(); return; }
  if (!$("#confirmation").hidden) { etat.fermerConfirmation?.(); return; }
  if (!$("#triche").hidden) { etat.fermerTriche?.(); return; }
  if (!$("#dialogue").hidden) { etat.fermerDialogue?.(); return; }
  if (etat.enJeu) { basculerMenu(); return; }
  const mm = (location.hash || "").match(/^#\/m\/([a-z0-9]+)$/);
  if (mm) { location.hash = `#/c/${mm[1]}`; return; }
  if (location.hash && location.hash !== "#/") location.hash = "#/";
}
