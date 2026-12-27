/* Clavier en jeu : focus rendu au cadre d'EmulatorJS, relais des touches qu'il n'a pas reçues.
 * Module de la page (static/js/lecteur/clavier.js). */

import { etat } from "../commun/etat.js";
import { emu, ui } from "./emulatorjs.js";
import { partie } from "./partie.js";

// EmulatorJS écoute le clavier sur son propre cadre : dès qu'un bouton du menu
// prend le focus, le jeu ne reçoit plus rien. On lui rend le focus, et surtout
// on lui relaie les touches directement quand il ne les a pas reçues.
function cadreJeu() {
  try { return ui().elements.parent; } catch (e) { return null; }
}

export function rendreLeFocusAuJeu() {
  const el = cadreJeu();
  try {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (el && typeof el.focus === "function") { el.setAttribute("tabindex", "-1"); el.focus(); }
  } catch (e) { console.warn("focus non rendu au jeu", e); }
}

function relaisClavier(ev) {
  if (!etat.enJeu || !partie.demarre) return;
  if (partie.menuOuvert) return;        // menu ouvert : le clavier navigue dans le menu
  const e = emu();
  if (!e || typeof e.keyChange !== "function") return;
  const cadre = cadreJeu();
  if (cadre && cadre.contains(document.activeElement)) return; // le jeu l'a déjà reçue
  try { e.keyChange(ev); } catch (err) { /* touche non reconnue */ }
}

export function initClavierJeu() {
  document.addEventListener("keydown", relaisClavier);

  document.addEventListener("keyup", relaisClavier);
}
