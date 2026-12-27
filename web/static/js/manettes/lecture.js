/* Lecture des manettes, écrite une fois pour les menus et pour le jeu : appui, zone morte, calibrage du repos des
 * axes (Calibrage), front montant (Fronts) ; état de la navigation dans les menus (pad).
 * Module de la page (static/js/manettes/lecture.js). */

import { etat } from "../commun/etat.js";

// Beaucoup de manettes ne renvoient pas exactement 0 au repos, et certains
// adaptateurs déclarent une croix sur les axes. On mémorise la position de
// repos à la première lecture et on ne compte que l'écart par rapport à elle.
// Une instance pour les menus (pad), une pour le jeu (lecteur/partie.js) : elles
// sont remises à zéro à des moments différents.
export class Calibrage {
  constructor() { this.repos = new Map(); }

  ecart(p, i) {
    let repos = this.repos.get(p.index);
    if (!repos) { repos = [...p.axes]; this.repos.set(p.index, repos); }
    return (p.axes[i] || 0) - (repos[i] || 0);
  }

  vider() { this.repos.clear(); }
}

// Front montant : l'action part une fois par appui, pas à chaque image.
export class Fronts {
  constructor() { this.tenus = new Set(); }

  front(cle, actif, action) {
    if (actif && !this.tenus.has(cle)) { this.tenus.add(cle); action(); }
    if (!actif) this.tenus.delete(cle);
  }

  vider() { this.tenus.clear(); }
}

export const pad = {
  dernierMouvement: 0, repete: false, repetitions: 0, verrou: 0,
  fronts: new Fronts(), calibrage: new Calibrage(), anim: null,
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

// Écart au repos du premier stick (ou de la croix déclarée en axes), pour la navigation dans les menus.
export function axes(p) {
  return [pad.calibrage.ecart(p, 0), pad.calibrage.ecart(p, 1)];
}
