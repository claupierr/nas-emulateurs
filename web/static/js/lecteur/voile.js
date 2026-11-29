/* Voile noir et son coupé pendant une restauration (filet de 4 s).
 * Module de la page (static/js/lecteur/voile.js). */

import { $ } from "../commun/dom.js";
import { emu } from "./emulatorjs.js";
import { partie } from "./partie.js";

// Voile noir et son coupé pendant la restauration. Le filet de sécurité est
// essentiel : quoi qu'il advienne, l'image revient au bout de 4 s.
export function voile(actif) {
  const el = $("#voile");
  if (!el) return;
  clearTimeout(partie.filet);
  el.hidden = !actif;
  try {
    const e = emu();
    if (actif) {
      partie.volumeAvant = (typeof e.volume === "number") ? e.volume : null;
      if (typeof e.setVolume === "function") e.setVolume(0);
    } else if (typeof e.setVolume === "function" && partie.volumeAvant !== null) {
      e.setVolume(partie.volumeAvant);
      partie.volumeAvant = null;
    }
  } catch (err) { /* émulateur pas encore prêt */ }
  if (actif) partie.filet = setTimeout(() => voile(false), 4000);
}
