/* Fenêtre de confirmation (Échap = Annuler, focus rendu à l'appelant).
 * Module de la page (static/js/fenetres/confirmation.js). */

import { $ } from "../commun/dom.js";
import { focusPremier } from "../navigation/focus.js";
import { ouvrirFenetre, retirerFenetre } from "./pile.js";

// Le focus revient à l'élément qui l'avait à l'ouverture (bouton qui a
// demandé la confirmation) ; l'appelant peut le déplacer ensuite.
export function confirmer({ titre, texte, valider }) {
  return new Promise((resoudre) => {
    const boite = $("#confirmation");
    const avant = document.activeElement;
    $("#confirmation-titre").textContent = titre;
    $("#confirmation-texte").textContent = texte || "";
    $("#confirmation-oui").textContent = valider || "Confirmer";
    boite.hidden = false;
    focusPremier(boite);
    const fermer = (v) => {
      boite.hidden = true;
      retirerFenetre(boite);
      if (avant && avant.isConnected && typeof avant.focus === "function") {
        avant.focus({ preventScroll: true });
      }
      resoudre(v);
    };
    ouvrirFenetre(boite, () => fermer(false));
    $("#confirmation-oui").onclick = () => fermer(true);
    $("#confirmation-non").onclick = () => fermer(false);
    boite.onclick = (ev) => { if (ev.target === boite) fermer(false); };
  });
}
