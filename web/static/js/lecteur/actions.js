/* Boutons du menu en jeu : sauvegarder, charger, manettes et touches, quitter.
 * Module de la page (static/js/lecteur/actions.js). */

import { $ } from "../commun/dom.js";
import { confirmer } from "../fenetres/confirmation.js";
import { ouvrirSlots } from "../fenetres/emplacements.js";
import { ouvrirMappage } from "../mappage/tableau.js";
import { focusPremier } from "../navigation/focus.js";
import { charger, sauver, slots } from "./etats.js";
import { partie } from "./partie.js";
import { enregistrerOptions, rechargerReglages } from "./reglages.js";
import { fermerMenu } from "./surimpression.js";

function quitter() {
  enregistrerOptions();
  const cid = partie.cid;
  setTimeout(() => {
    location.hash = `#/c/${cid}`;
    location.reload();
  }, 150);
}

export function initActions() {
  $("#btn-sauver").addEventListener("click", async () => {
    const n = await ouvrirSlots({
      titre: "Sauvegarder",
      aide: `Cœur ${partie.core}. La partie est enregistrée sur le serveur, dans la sauvegarde du mardi.`,
      slots: await slots(), autoriserVide: true, effacable: true, coeur: partie.core,
    });
    // Le menu se referme AVANT la sauvegarde : le cœur doit tourner pour produire la vignette (D8 de
    // l'audit : en pause, la sauvegarde restait suspendue jusqu'à la reprise). Comme « Charger ».
    if (n !== null) { fermerMenu(); await sauver(n); }
    else { focusPremier($("#surimpression")); }
  });

  $("#btn-charger").addEventListener("click", async () => {
    const n = await ouvrirSlots({
      titre: "Charger",
      aide: `Cœur ${partie.core}. Un emplacement enregistré avec un autre cœur n'est pas lisible ici : `
          + "il faut quitter le jeu et le relancer depuis la bibliothèque.",
      slots: await slots(), autoriserVide: false, effacable: true,
      coeur: partie.core, bloquer: true,
    });
    if (n === null) { focusPremier($("#surimpression")); return; }
    // On rend la main au cœur AVANT de charger : un état chargé alors que la
    // boucle d'émulation est en pause peut repartir à zéro.
    fermerMenu();
    setTimeout(() => charger(n), 200);
  });

  $("#btn-mappage").addEventListener("click", async () => {
    await ouvrirMappage(partie.console);
    await rechargerReglages();
    focusPremier($("#surimpression"));
  });

  $("#btn-quitter").addEventListener("click", async () => {
    const oui = await confirmer({
      titre: "Quitter le jeu ?",
      texte: "La partie en cours est perdue si elle n'a pas été sauvegardée dans un emplacement.",
      valider: "Quitter",
    });
    if (oui) quitter();
  });
}
