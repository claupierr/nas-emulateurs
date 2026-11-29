/* Plein écran de la page entière (jamais #scene : ses voisines resteraient invisibles).
 * Module de la page (static/js/lecteur/plein-ecran.js). */

import { $ } from "../commun/dom.js";
import { emu } from "./emulatorjs.js";
import { partie } from "./partie.js";

// Plein écran : EmulatorJS le demande sur son seul cadre de jeu, ce qui laisse
// la surimpression hors de l'écran. « toggleFullscreen » étant une propriété
// d'instance, on la remplace par la nôtre.
// C'est la PAGE ENTIÈRE qui passe en plein écran, et non #scene : seuls
// l'élément en plein écran et ses descendants sont affichés, or les fenêtres
// de second niveau (confirmation, emplacements, mappage, codes) et les
// messages sont des voisins de #scene. Avec #scene, elles restaient invisibles.
export function entrerPleinEcran() {
  const page = document.documentElement;
  if (document.fullscreenElement || typeof page.requestFullscreen !== "function") return;
  page.requestFullscreen({ navigationUI: "hide" })
    .catch((x) => console.warn("plein écran refusé :", x.message));
}

export function reprendrePleinEcran() {
  const e = emu();
  if (!e) return;
  e.toggleFullscreen = () => {
    if (document.fullscreenElement) {
      partie.sortieVoulue = true;
      document.exitFullscreen().catch((x) => console.warn(x));
    } else entrerPleinEcran();
  };
}

// Bouton « Reprendre en plein écran » de la surimpression : affiché seulement
// hors plein écran, et si le navigateur sait le faire (pas l'iPhone).
export function majPleinEcran() {
  const b = $("#btn-plein-ecran");
  if (b) b.hidden = !!document.fullscreenElement
    || typeof document.documentElement.requestFullscreen !== "function";
}
