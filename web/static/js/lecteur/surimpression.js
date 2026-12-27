/* Menu en jeu (surimpression) : ouverture à Échap, à la souris (300 px), au toucher,
 * à la sortie du plein écran ; fermeture et reprise.
 * Module de la page (static/js/lecteur/surimpression.js). */

import { $ } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { fenetreOuverte } from "../fenetres/pile.js";
import { focusPremier } from "../navigation/focus.js";
import { montrerCurseur } from "./barre-ejs.js";
import { rendreLeFocusAuJeu } from "./clavier.js";
import { mettreEnPause, reprendre, ui } from "./emulatorjs.js";
import { majLissage } from "./lissage.js";
import { partie } from "./partie.js";
import { entrerPleinEcran, majPleinEcran } from "./plein-ecran.js";
import { relacherTout } from "./pont-manettes.js";
import { enregistrerOptions } from "./reglages.js";

export function ouvrirMenu() {
  if (partie.menuOuvert) return;
  partie.menuOuvert = true;
  partie.course = 0;
  clearTimeout(partie.fondu);
  mettreEnPause();
  relacherTout();
  majLissage();
  majPleinEcran();
  $("#surimpression").classList.remove("sortie");
  $("#surimpression").hidden = false;
  $("#scene").classList.add("menu");          // fait apparaître la barre EmulatorJS
  $("#scene").classList.remove("sans-curseur");
  focusPremier($("#surimpression"));
}

export function fermerMenu() {
  if (!partie.menuOuvert) return;
  fermerPopups();
  partie.menuOuvert = false;
  partie.course = 0;
  // Fondu de sortie : la surimpression n'est retirée qu'une fois l'animation finie.
  $("#surimpression").classList.add("sortie");
  clearTimeout(partie.fondu);
  partie.fondu = setTimeout(() => {
    $("#surimpression").hidden = true;
    $("#surimpression").classList.remove("sortie");
  }, 300);
  $("#scene").classList.remove("menu");
  montrerCurseur();
  reprendre();
  rendreLeFocusAuJeu();
  enregistrerOptions();
}

export function basculerMenu() {
  if (fenetreOuverte()) return;     // une fenêtre ouverte par-dessus se ferme d'abord
  partie.menuOuvert ? fermerMenu() : ouvrirMenu();
}

// EmulatorJS ignore clavier et manette tant qu'une de ses fenêtres est ouverte
// (isPopupOpen) : on s'assure qu'aucune ne reste ouverte en reprenant la partie.
function fermerPopups() {
  try {
    const f = ui();
    if (f.controlMenu) f.controlMenu.style.display = "none";
    if (f.cheatMenu) f.cheatMenu.style.display = "none";
    if (f.currentPopup) f.closePopup();
  } catch (e) { /* aucune fenêtre ouverte */ }
}

// La souris ouvre le menu après 300 px de déplacement cumulé, où qu'elle soit.
// Elle redevient visible dès qu'elle bouge, et s'efface 3 s après son dernier
// mouvement si le menu est fermé.
const COURSE = 300;

export function initSurimpression() {
  // Un clic dans le vide de la surimpression revient au jeu.
  $("#surimpression").addEventListener("click", (ev) => {
    if (ev.target.closest("button, select, input, a")) return;
    fermerMenu();
  });

  // Écran tactile : ni Échap ni souris, d'où ce bouton à trois barres en haut à
  // droite. stopPropagation : le même toucher ne doit pas refermer le menu.
  $("#btn-menu-tactile").addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (partie.demarre) ouvrirMenu();
  });

  document.addEventListener("mousemove", (ev) => {
    if (!etat.enJeu || !partie.demarre) return;
    montrerCurseur();
    if (partie.menuOuvert) return;
    if (partie.sourisX !== null) {
      partie.course += Math.hypot(ev.clientX - partie.sourisX, ev.clientY - partie.sourisY);
    }
    partie.sourisX = ev.clientX;
    partie.sourisY = ev.clientY;
    if (partie.course >= COURSE) ouvrirMenu();
  });

  // Échap fait sortir du plein écran : le navigateur se réserve cette touche, et
  // la page ne reçoit pas toujours l'appui. Toute sortie que nous n'avons pas
  // demandée ouvre donc le menu, où « Reprendre en plein écran » y ramène.
  document.addEventListener("fullscreenchange", () => {
    majPleinEcran();
    if (document.fullscreenElement) return;
    const voulue = partie.sortieVoulue;
    partie.sortieVoulue = false;
    if (!voulue && etat.enJeu && partie.demarre) ouvrirMenu();
  });

  $("#btn-reprendre").addEventListener("click", fermerMenu);

  // Le clic (ou Entrée) est un geste de l'utilisateur : le navigateur accepte
  // alors la demande. La partie reprend même s'il la refuse.
  $("#btn-plein-ecran").addEventListener("click", () => {
    entrerPleinEcran();
    fermerMenu();
  });
}
