/* Clavier hors jeu : flèches, Échap, recherche directe, capture du mappage.
 * Module de la page (static/js/navigation/clavier.js). */

import { $ } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { dessinerJeux, focusPremierJeu } from "../bibliotheque/console.js";
import { TOUCHES } from "../consoles/touches.js";
import { fenetreOuverte } from "../fenetres/pile.js";
import { affecter, annulerEcoute } from "../mappage/capture.js";
import { deplacer } from "./focus.js";
import { retourArriere } from "./retour.js";

export function initClavier() {
  document.addEventListener("keydown", (ev) => {
    // Page de mappage : la frappe sert à affecter une touche, pas à naviguer.
    if (etat.capture) {
      ev.preventDefault(); ev.stopPropagation();
      // Touche maintenue : sa répétition ne doit pas remplir les cases suivantes.
      if (ev.repeat) return;
      if (ev.key === "Escape") { annulerEcoute(); return; }
      if (ev.key === "Delete") { affecter(""); return; }   // les deux colonnes
      if (etat.capture.colonne !== "value") return;
      const nom = TOUCHES[ev.keyCode];
      if (nom !== undefined) affecter(nom);
      return;
    }
    // Saisie d'un code de triche : les touches vont au champ. Haut et bas
    // passent d'un élément à l'autre, Échap ferme la fenêtre (player.js).
    if (ev.target.matches && ev.target.matches("#triche input")) {
      if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
        ev.preventDefault(); deplacer(0, ev.key === "ArrowUp" ? -1 : 1);
      }
      return;
    }
    if (ev.target === $("#recherche")) {
      if (ev.key === "Escape") { $("#recherche").value = ""; etat.filtre = ""; dessinerJeux(); focusPremierJeu(); }
      if (ev.key === "Enter" || ev.key === "ArrowDown") { ev.preventDefault(); focusPremierJeu(); }
      return;
    }
    // Pendant une partie, le clavier appartient au jeu : la navigation ne reprend
    // que si la surimpression est ouverte avec mise en pause.
    if (etat.enJeu && !fenetreOuverte() && $("#surimpression").hidden) return;

    switch (ev.key) {
      case "ArrowLeft": ev.preventDefault(); deplacer(-1, 0); break;
      case "ArrowRight": ev.preventDefault(); deplacer(1, 0); break;
      case "ArrowUp": ev.preventDefault(); deplacer(0, -1); break;
      case "ArrowDown": ev.preventDefault(); deplacer(0, 1); break;
      case "Escape": ev.preventDefault(); retourArriere(); break;
      case "Backspace": ev.preventDefault(); retourArriere(); break;
      default:
        // frappe directe = recherche, sur la page d'une console
        if (!etat.enJeu && !$("#recherche").hidden && ev.key.length === 1 && !ev.ctrlKey && !ev.altKey) {
          $("#recherche").focus();
        }
    }
  });

  // Un clic ailleurs que sur la case à l'écoute (Enregistrer, un onglet, la
  // fenêtre…) arrête l'enchaînement. Phase de capture : avant le bouton cliqué.
  document.addEventListener("click", (ev) => {
    if (etat.capture && ev.target !== etat.capture.el && !etat.capture.el.contains(ev.target)) annulerEcoute();
  }, true);

  $("#retour").addEventListener("click", retourArriere);

  $("#recherche").addEventListener("input", (ev) => { etat.filtre = ev.target.value; dessinerJeux(); });
}
