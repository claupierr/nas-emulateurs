/* Écoute d'une case du tableau : affectation, enchaînement de case en case.
 * Module de la page (static/js/mappage/capture.js). */

import { $, vue } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { pad } from "../manettes/lecture.js";

// Texte d'une case du tableau de mappage : « — » quand rien n'est affecté.
export const libelle = (v) => (v === undefined || v === null || v === "" ? "—" : String(v));

// « repos » n'est fourni qu'en enchaînement (case suivante, voir affecter) :
// c'est l'état des manettes relevé au début de la série. La capture attend
// alors que tout y soit revenu, sinon le bouton encore enfoncé, ou le stick
// qui revient au centre, serait aussitôt affecté à la case suivante.
export function ecouter(cid, el, repos = null) {
  annulerEcoute();
  el.classList.add("ecoute");
  el.textContent = el.dataset.colonne === "value" ? "appuyez sur une touche…" : "appuyez sur un bouton…";
  etat.capture = {
    cid, el,
    raccourci: el.dataset.raccourci || null,
    joueur: Number(el.dataset.joueur),
    index: Number(el.dataset.index),
    colonne: el.dataset.colonne,
    base: null,
    repos, attente: !!repos,
  };
}

// Case suivante de la même colonne (clavier ou manette), raccourcis compris.
function caseSuivante(el) {
  const zone = el.closest("#mappage-contenu") || vue;
  const colonne = [...zone.querySelectorAll(`.cellule[data-colonne="${el.dataset.colonne}"]`)];
  const i = colonne.indexOf(el);
  return i >= 0 ? colonne[i + 1] || null : null;
}

function valeurCapturee(c) {
  if (c.raccourci) return ((etat.raccourcis || {})[c.raccourci] || {})[c.colonne];
  return (etat.controles[c.joueur][c.index] || {})[c.colonne];
}

export function annulerEcoute(remettre = true) {
  const c = etat.capture;
  etat.capture = null;
  if (c && remettre) {
    c.el.classList.remove("ecoute");
    const texte = libelle(valeurCapturee(c));
    c.el.textContent = texte;
    c.el.classList.toggle("vide", texte === "—");
  }
}

export function affecter(valeur) {
  const c = etat.capture;
  if (!c) return;
  const suivante = caseSuivante(c.el);
  if (c.raccourci) {
    if (!etat.raccourcis[c.raccourci]) etat.raccourcis[c.raccourci] = {};
    etat.raccourcis[c.raccourci][c.colonne] = valeur;
  } else {
    if (!etat.controles[c.joueur][c.index]) etat.controles[c.joueur][c.index] = {};
    etat.controles[c.joueur][c.index][c.colonne] = valeur;
  }
  annulerEcoute();
  // Le bouton est encore enfoncé : on bloque brièvement la navigation à la
  // manette, sinon Start (bouton 9 = « valider ») relancerait aussitôt la capture.
  pad.verrou = performance.now() + 500;
  pad.boutons.clear();
  marquerModifie();
  // Enchaînement : la case suivante de la colonne se met à l'écoute.
  if (suivante && suivante.isConnected) {
    suivante.focus({ preventScroll: true });
    suivante.scrollIntoView({ block: "nearest", inline: "nearest" });
    ecouter(c.cid, suivante, c.repos || c.base);
  } else {
    c.el.focus({ preventScroll: true });
    message("Fin de la colonne — pensez à enregistrer");
  }
}

// Le tableau de mappage est affiché, en page (#/m/…) ou par-dessus un jeu.
export const mappageAffiche = () => !$("#mappage").hidden || (location.hash || "").startsWith("#/m/");

export const zoneMappage = () => (!$("#mappage").hidden ? $("#mappage-contenu") : vue);

export function marquerModifie() {
  etat.modifie = true;
  const zone = zoneMappage();
  const b = zone.querySelector("#enregistrer");
  if (b) { b.disabled = false; b.textContent = "Enregistrer les modifications"; }
}
