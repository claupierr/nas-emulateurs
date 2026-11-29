/* Retour arrière (Échap, Retour arrière, bouton B) : fenêtre ouverte, menu en jeu, page.
 * Module de la page (static/js/navigation/retour.js). */

import { etat } from "../commun/etat.js";
import { fenetreDuDessus } from "../fenetres/pile.js";
import { basculerMenu } from "../lecteur/surimpression.js";

export function retourArriere() {
  const fenetre = fenetreDuDessus();       // la plus récente seulement (D1 : jamais deux à la fois)
  if (fenetre) { fenetre.fermer(); return; }
  if (etat.enJeu) { basculerMenu(); return; }
  const mm = (location.hash || "").match(/^#\/m\/([a-z0-9]+)$/);
  if (mm) { location.hash = `#/c/${mm[1]}`; return; }
  if (location.hash && location.hash !== "#/") location.hash = "#/";
}
