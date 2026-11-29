/* Manettes → cœur d'émulation (simulateInput), d'après le mappage de la console,
 * avec calibrage du repos des axes ; front montant des raccourcis.
 * Module de la page (static/js/lecteur/pont-manettes.js). */

import { AXES_PAD, BOUTONS_PAD } from "../consoles/touches.js";
import { appuye } from "../manettes/lecture.js";
import { gestionnaire } from "./emulatorjs.js";
import { NB_ENTREES, partie } from "./partie.js";

// EmulatorJS n'accepte une manette que s'il a réussi à l'attribuer à un joueur,
// ce que ses manettes HID génériques ne déclenchent pas toujours. On lit donc
// les manettes ici et on transmet les entrées nous-mêmes, d'après le mappage
// de la console ; le périphérique de chaque joueur est donné par padDuJoueur.
const ANALOGIQUES = [16, 17, 18, 19, 20, 21, 22, 23];

// Position de repos de chaque manette, relevée à la première lecture.
function repos(p) {
  let r = partie.repos[p.index];
  if (!r) { r = [...p.axes]; partie.repos[p.index] = r; }
  return r;
}

export function valeurEntree(p, etiquette) {
  if (typeof etiquette !== "string" || !etiquette) return 0;
  if (etiquette.includes(":")) {
    const [nom, signe] = etiquette.split(":");
    let i = AXES_PAD.indexOf(nom);
    if (i < 0 && nom.startsWith("EXTRA_STICK_")) i = parseInt(nom.slice(12), 10);
    const axe = p.axes[i];
    if (i < 0 || axe === undefined) return 0;
    const ecart = (axe - (repos(p)[i] || 0)) * (signe === "-1" ? -1 : 1);
    return ecart > 0.35 ? Math.min(ecart, 1) : 0;
  }
  let i = BOUTONS_PAD.indexOf(etiquette);
  if (i < 0 && etiquette.startsWith("GAMEPAD_")) i = parseInt(etiquette.slice(8), 10);
  const b = p.buttons[i];
  if (i < 0 || !b) return 0;
  return appuye(b) ? 1 : 0;
}

// Remet toutes les entrées à zéro : au démarrage, à la mise en pause, et quand
// une manette disparaît (sinon la dernière valeur envoyée reste maintenue).
export function relacherTout() {
  const gm = gestionnaire();
  if (!gm || typeof gm.simulateInput !== "function") return;
  for (let joueur = 0; joueur < 4; joueur++) {
    for (let j = 0; j < NB_ENTREES; j++) {
      if (partie.envoye[`${joueur}:${j}`] === 0) continue;
      partie.envoye[`${joueur}:${j}`] = 0;
      try { gm.simulateInput(joueur, j, 0); } catch (e) { /* bouton absent du cœur */ }
    }
  }
}

export function pontManettes(pads) {
  const gm = gestionnaire();
  if (!gm || typeof gm.simulateInput !== "function") return;
  if (!pads.length) { relacherTout(); partie.repos = {}; return; }
  const enPause = partie.menuOuvert;
  for (let joueur = 0; joueur < 4; joueur++) {
    const p = padDuJoueur(pads, joueur);
    if (!p) continue;
    const mappage = partie.controles[joueur] || {};
    for (const cle in mappage) {
      const j = Number(cle);
      if (j >= NB_ENTREES) continue;
      const analogique = ANALOGIQUES.includes(j);
      const brut = enPause ? 0 : valeurEntree(p, mappage[cle].value2);
      const valeur = analogique ? Math.round(0x7fff * brut) : (brut ? 1 : 0);
      const memo = `${joueur}:${j}`;
      if (partie.envoye[memo] === valeur) continue;
      partie.envoye[memo] = valeur;
      try { gm.simulateInput(joueur, j, valeur); } catch (e) { /* bouton absent du cœur */ }
    }
  }
}

// Périphérique affecté à un joueur : celui choisi dans le menu de la console,
// sinon l'ordre de branchement. Dès qu'une affectation existe, les périphériques
// non affectés sont ignorés — pédales et joysticks ne parasitent plus le jeu.
export function padDuJoueur(pads, joueur) {
  const voulu = (partie.manettesJoueurs || [])[joueur];
  if (voulu === "none") return null;                       // joueur désactivé
  if (voulu) return pads.find((p) => `${p.id}_${p.index}` === voulu) || null;
  if ((partie.manettesJoueurs || []).some(Boolean)) return null;
  return pads[joueur] || null;
}

// Front montant : l'action part une fois par appui, pas à chaque image.
export function front(cle, actif, action) {
  if (actif && !partie.boutons.has(cle)) { partie.boutons.add(cle); action(); }
  if (!actif) partie.boutons.delete(cle);
}
