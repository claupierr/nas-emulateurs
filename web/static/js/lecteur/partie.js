/* État de la partie en cours (une partie par chargement de page).
 * Module de la page (static/js/lecteur/partie.js). */

import { Calibrage, Fronts } from "../manettes/lecture.js";

export const NB_ENTREES = 24;      // entrées 0 à 23 d'EmulatorJS (boutons, croix, sticks)

export const partie = {
  cid: null, jid: null, titre: "", slot: 1,
  console: null,        // description de la console (API : nom, rôles, formats de codes…)
  maxCodes: 0,          // codes de triche au plus par jeu (limite du serveur, par l'API)
  demarre: false, menuOuvert: false,
  reglages: null, raccourcis: {}, controles: null, manettesJoueurs: [], core: "",
  sourisX: null, sourisY: null, course: 0,  // déplacement cumulé de la souris
  curseur: null, fondu: null,               // minuteries du curseur et du fondu
  fronts: new Fronts(),     // fronts montants des raccourcis manette
  envoye: {},           // dernière valeur transmise au cœur, par joueur et bouton
  calibrage: new Calibrage(),   // position de repos des axes, par manette
  surveillance: null,   // surveillance du démarrage du cœur
  etatPromis: null,     // état téléchargé pendant que le cœur se charge
  filet: null, volumeAvant: null,   // voile de restauration
  codes: [],            // codes de triche du jeu : { nom, code, actif }
  sortieVoulue: false,  // sortie du plein écran demandée par nos soins
};
