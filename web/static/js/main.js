/* Point d'entrée de la page (static/js/main.js), chargé par index.html en module.
 *
 * Organisation, dépendances vers le bas (un module n'importe que des modules plus bas dans cette liste) :
 *   bibliotheque/routage · navigation/clavier · manettes/boucle     page, clavier hors jeu, manettes
 *   navigation/retour · bibliotheque/console · bibliotheque/accueil
 *   lecteur/  demarrage · actions · raccourcis · triche · surimpression · reglages · lissage · barre-ejs ·
 *             plein-ecran · clavier · etats · voile · infos · pont-manettes · emulatorjs · partie
 *   mappage/  tableau · capture          fenetres/  emplacements · confirmation
 *   manettes/lecture · navigation/focus · consoles/ (touches, roles, dessins, coeurs) · commun/
 * Seule remontée : crochets.rafraichirManettes (commun/etat.js), posé par manettes/boucle.js.
 * fenetres/pile.js (fenêtres ouvertes, la plus récente au sommet) est sans dépendance : tout module peut l'importer.
 *
 * Les écouteurs sont posés DANS L'ORDRE d'origine (menus, puis lecteur) : la navigation au clavier doit écouter
 * « keydown » avant le relais du clavier en jeu, et les raccourcis du jeu l'interceptent en phase de capture. */

import { etat } from "./commun/etat.js";
import { initRoutage, reprendrePartie, router } from "./bibliotheque/routage.js";
import { initActions } from "./lecteur/actions.js";
import { initClavierJeu } from "./lecteur/clavier.js";
import { initDemarrage } from "./lecteur/demarrage.js";
import { initLissage } from "./lecteur/lissage.js";
import { partie } from "./lecteur/partie.js";
import { initRaccourcis } from "./lecteur/raccourcis.js";
import { initReglages } from "./lecteur/reglages.js";
import { initSurimpression } from "./lecteur/surimpression.js";
import { initTriche } from "./lecteur/triche.js";
import { initManettes, rafraichirManettes } from "./manettes/boucle.js";
import { initClavier } from "./navigation/clavier.js";
import { initPile } from "./fenetres/pile.js";

// Menus (ancien app.js)
initClavier();
initManettes();
initRoutage();
window.addEventListener("load", async () => {
  rafraichirManettes(true);
  if (!(await reprendrePartie())) router();
});

// Lecteur (ancien player.js)
initDemarrage();
initClavierJeu();
initSurimpression();
initRaccourcis();
initActions();
initLissage();
initTriche();
initReglages();

// Échap des fenêtres ouvertes : en dernier, après les raccourcis du jeu (voir fenetres/pile.js).
initPile();

// Diagnostic (diag.js, importé à la main depuis la console) : lecture seule.
window.EMU_DIAG = {
  etat,
  get controles() { return partie.controles; },
};
