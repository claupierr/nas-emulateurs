/* Pile des fenêtres ouvertes : choix d'emplacement (#dialogue), confirmation, mappage en jeu, codes de triche.
 * La plus récente est au sommet : Échap, le bouton B (retour arrière) et la navigation (focus, flèches) ne
 * s'adressent qu'à elle. Une seule écoute d'Échap pour toutes, en capture, posée EN DERNIER par main.js : les
 * raccourcis du jeu, posés avant, voient la fenêtre encore ouverte et s'effacent (comme avant la pile).
 * Module de la page (static/js/fenetres/pile.js), sans dépendance. */

const pile = [];   // { el, fermer, echap } : élément, fermeture « annuler », Échap accepté maintenant ?

export function ouvrirFenetre(el, fermer, echap = () => true) {
  pile.push({ el, fermer, echap });
}

export function retirerFenetre(el) {
  const i = pile.findIndex((f) => f.el === el);
  if (i >= 0) pile.splice(i, 1);
}

export const fenetreDuDessus = () => pile[pile.length - 1] || null;
export const fenetreOuverte = () => pile.length > 0;

export function initPile() {
  document.addEventListener("keydown", (ev) => {
    const f = fenetreDuDessus();
    if (ev.key !== "Escape" || !f || !f.echap()) return;
    ev.stopPropagation(); ev.preventDefault(); f.fermer();
  }, true);
}
