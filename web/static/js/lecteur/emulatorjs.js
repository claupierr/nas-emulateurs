/* Accès à EmulatorJS (objet principal, gestionnaire, interface) ; pause et reprise.
 * La 4.2.3 porte tout sur l'objet principal, les versions récentes dans .frontend : les deux sont acceptées.
 * Module de la page (static/js/lecteur/emulatorjs.js). */

export const emu = () => window.EJS_emulator;

export const gestionnaire = () => window.EJS_emulator && window.EJS_emulator.gameManager;

// EmulatorJS 4.2.3 (version « stable » du CDN) porte tout sur l'objet principal ;
// les versions récentes déplacent l'interface dans .frontend. On accepte les deux.
export const ui = () => {
  const e = emu();
  if (!e) return null;
  return e.frontend || e;
};

export function mettreEnPause() {
  try { if (!emu().paused) emu().pause(); return; } catch (e) { /* repli ci-dessous */ }
  try { gestionnaire().toggleMainLoop(0); } catch (e) { console.warn("pause impossible", e); }
}

export function reprendre() {
  try { if (emu().paused) emu().play(); return; } catch (e) { /* repli ci-dessous */ }
  try { gestionnaire().toggleMainLoop(1); } catch (e) { console.warn("reprise impossible", e); }
}
