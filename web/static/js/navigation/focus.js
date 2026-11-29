/* Éléments navigables, premier focus, déplacement spatial (flèches, croix).
 * Module de la page (static/js/navigation/focus.js). */

import { $ } from "../commun/dom.js";

function elementsNav(racine) {
  const base = racine
    || (!$("#mappage").hidden ? $("#mappage")
    : (!$("#confirmation").hidden ? $("#confirmation")
    : (!$("#triche").hidden ? $("#triche")
    : (!$("#dialogue").hidden ? $("#dialogue")
    : (!$("#surimpression").hidden ? $("#surimpression") : document)))));
  return [...base.querySelectorAll(".nav")].filter((el) =>
    !el.hidden && !el.disabled && el.offsetParent !== null);
}

export function focusPremier(racine) {
  const items = elementsNav(racine);
  if (items.length) items[0].focus({ preventScroll: true });
}

export function deplacer(dx, dy) {
  const items = elementsNav();
  if (!items.length) return;
  const courant = document.activeElement;
  if (!items.includes(courant)) { items[0].focus(); return; }
  const r = courant.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let meilleur = null, meilleureDistance = Infinity;
  for (const el of items) {
    if (el === courant) continue;
    const b = el.getBoundingClientRect();
    const ox = b.left + b.width / 2 - cx, oy = b.top + b.height / 2 - cy;
    const principal = dx ? ox * dx : oy * dy;
    if (principal <= 4) continue;
    const travers = dx ? Math.abs(oy) : Math.abs(ox);
    const d = principal + travers * 2.5;
    if (d < meilleureDistance) { meilleureDistance = d; meilleur = el; }
  }
  if (meilleur) {
    meilleur.focus({ preventScroll: true });
    meilleur.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}
