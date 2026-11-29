/* Lecture des manettes : appui, zone morte, position de repos des axes, état de la
 * navigation (verrou, boutons tenus).
 * Module de la page (static/js/manettes/lecture.js). */

import { etat } from "../commun/etat.js";

export const pad = {
  dernierMouvement: 0, repete: false, repetitions: 0, verrou: 0,
  boutons: new Set(), repos: new Map(), anim: null,
};

export const ZONE_MORTE = 0.6;

// Certaines manettes HID ne lèvent pas « pressed » : on lit aussi la valeur.
export const appuye = (b) => (typeof b === "object" ? (b.pressed || b.value > 0.5) : b > 0.5);

// État courant des seules manettes connues (le navigateur renvoie un instantané
// à chaque appel : c'est la lecture, pas la détection).
export function padsConnus() {
  const tous = navigator.getGamepads();
  return etat.manettes.map((m) => tous[m.index]).filter(Boolean);
}

// Beaucoup de manettes ne renvoient pas exactement 0 au repos, et certains
// adaptateurs déclarent une croix sur les axes. On mémorise la position de
// repos à la première lecture et on ne compte que l'écart par rapport à elle.
export function axes(p) {
  let repos = pad.repos.get(p.index);
  if (!repos) { repos = [p.axes[0] || 0, p.axes[1] || 0]; pad.repos.set(p.index, repos); }
  return [(p.axes[0] || 0) - repos[0], (p.axes[1] || 0) - repos[1]];
}

export function appuiUnique(nom, actif, action) {
  if (actif && !pad.boutons.has(nom)) { pad.boutons.add(nom); action(); }
  if (!actif) pad.boutons.delete(nom);
}
