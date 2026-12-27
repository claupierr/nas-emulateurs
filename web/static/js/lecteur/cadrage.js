/* Place de l'image du jeu dans l'écran : centrée aussi sur un téléphone ou une tablette tenus debout.
 * Module de la page (static/js/lecteur/cadrage.js). */

import { emu } from "./emulatorjs.js";

const CONFIG = "/home/web_user/.config/retroarch/retroarch.cfg";   // dans le système de fichiers du cœur
// Part du vide laissée au-dessus de l'image. Quand l'écran est plus haut que large, les cœurs d'EmulatorJS 4.2.3
// doublent le décalage : 0,5 (leur valeur) colle l'image en haut, 0,75 la centre. Leur option
// « video_top_portrait_viewport » est sans effet (mesuré le 19/12/2026).
const PLACE_VERTICALE = 0.75;

// Le cœur lit ce fichier une seule fois, à son démarrage : la ligne doit être ajoutée avant.
function regler(fs) {
  try {
    fs.writeFile(CONFIG, `${fs.readFile(CONFIG, { encoding: "utf8" })}video_viewport_bias_y = ${PLACE_VERTICALE}\n`);
  } catch (e) { console.warn("cadrage de l'image impossible", e); }
}

// À appeler sur EJS_ready. Écrans tactiles seulement : en fenêtre presque carrée, sur ordinateur, l'image
// descendrait. Tenu couché, un téléphone n'a pas de vide en hauteur : rien ne change.
export function centrerImage() {
  if (!matchMedia("(hover: none), (pointer: coarse)").matches) return;
  const gm = emu().gameManager;   // n'existe en général pas encore
  if (gm) regler(gm.FS);
  else emu().on("saveDatabaseLoaded", regler);
}
