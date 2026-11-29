/* Raccourcis en jeu : clavier (Échap, sauvegarde et chargement rapides, pause) et
 * manette (affectés au mappage, sinon Select + L1 / R1 / Start) ; crochet de la boucle des manettes.
 * Module de la page (static/js/lecteur/raccourcis.js). */

import { $ } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { nomTouche } from "../consoles/touches.js";
import { emu, mettreEnPause, reprendre } from "./emulatorjs.js";
import { charger, sauver } from "./etats.js";
import { partie } from "./partie.js";
import { front, padDuJoueur, pontManettes, valeurEntree } from "./pont-manettes.js";
import { basculerMenu } from "./surimpression.js";

// Raccourcis manette : les boutons affectés dans le menu de la console (une
// gâchette, par exemple). Tant qu'aucun n'est affecté, l'ancienne combinaison
// Select + L1 / R1 / Start reste disponible.
export function surPad(pads) {
  if (!etat.enJeu || !partie.demarre) return;
  pontManettes(pads);
  if (!pads.length) return;
  const r = partie.raccourcis || {};
  const actions = { sauver: () => sauver(partie.slot), charger: () => charger(partie.slot), menu: basculerMenu };
  let affecte = false;

  for (let joueur = 0; joueur < 4; joueur++) {
    const p = padDuJoueur(pads, joueur);
    if (!p) continue;
    for (const nom in actions) {
      const etiquette = (r[nom] || {}).value2;
      if (!etiquette) continue;
      affecte = true;
      front(`${p.index}-${nom}`, valeurEntree(p, etiquette) > 0, actions[nom]);
    }
  }
  if (affecte) return;

  const m = partie.reglages.manette;
  for (const p of pads) {
    if (!p.buttons[m.modificateur]?.pressed) continue;
    front(`${p.index}-sauver`, p.buttons[m.sauver]?.pressed, actions.sauver);
    front(`${p.index}-charger`, p.buttons[m.charger]?.pressed, actions.charger);
    front(`${p.index}-menu`, p.buttons[m.menu]?.pressed, actions.menu);
    return;
  }
  partie.boutons.clear();
}

export function initRaccourcis() {
  document.addEventListener("keydown", (ev) => {
    if (!etat.enJeu || !$("#dialogue").hidden) return;
    if (!$("#mappage").hidden || !$("#confirmation").hidden) return;   // ces fenêtres gèrent Échap
    if (!$("#triche").hidden) return;     // saisie d'un code : P ou F2 ne sont pas des raccourcis
    const r = partie.raccourcis || {};
    const nom = nomTouche(ev.keyCode);
    if (ev.key === "Escape" || (r.menu && nom && nom === r.menu.value)) {
      ev.preventDefault();
      ev.stopPropagation();          // sinon app.js refermerait le menu aussitôt
      basculerMenu();
      return;
    }
    if (r.sauver && nom && nom === r.sauver.value) { ev.preventDefault(); sauver(partie.slot); return; }
    if (r.charger && nom && nom === r.charger.value) { ev.preventDefault(); charger(partie.slot); return; }
    if (r.pause && nom && nom === r.pause.value) {
      ev.preventDefault();
      try { emu().paused ? reprendre() : mettreEnPause(); } catch (e) { /* ignoré */ }
      message("Pause / reprise");
    }
  }, true);
}
