/* État partagé de la page : console affichée, manettes, mappage, fenêtres ouvertes,
 * et crochets posés par les modules de niveau supérieur.
 * Module de la page (static/js/commun/etat.js). */

export const etat = {
  consoles: [],
  console: null,       // console affichée
  jeux: [],
  filtre: "",
  reglages: null,
  enJeu: false,        // player.js passe à true pendant une partie
  surPad: null,        // crochet posé par player.js : manettes et raccourcis
  manettes: [],        // manettes connues, établies à la demande seulement
  capture: null,       // écoute d'une touche ou d'un bouton, page de mappage
  // page de mappage (ou fenêtre de mappage en jeu)
  controles: null,     // touches et boutons de la console en cours de réglage
  manettesJoueurs: null, // périphérique choisi pour chaque joueur
  raccourcis: null,    // sauvegarde et chargement rapides
  modifie: false,      // modifications non enregistrées
  mapJoueur: 0,        // onglet de joueur affiché
  // fermeture de la fenêtre ouverte, pour Échap et le bouton B de la manette
  fermerMappage: null, fermerConfirmation: null, fermerTriche: null, fermerDialogue: null,
};

// Aucun périphérique imposé : les quatre joueurs suivent l'ordre de branchement.
export const manettesAuto = () => ["", "", "", ""];

// Mappage → manettes : le bouton « Rafraîchir les manettes » du tableau appelle la détection, qui vit
// au-dessus du mappage (elle redessine le tableau). Posé par manettes/boucle.js à l'initialisation.
export const crochets = { rafraichirManettes: null };
