/* Réglages de la console pendant la partie : contrôles (clavier pour EmulatorJS,
 * manettes pour le pont), rechargement après le mappage, options d'image enregistrées.
 * Module de la page (static/js/lecteur/reglages.js). */

import { api } from "../commun/api.js";
import { manettesAuto } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { controlesParDefaut } from "../consoles/touches.js";
import { emu, ui } from "./emulatorjs.js";
import { majTexteAide } from "./infos.js";
import { partie } from "./partie.js";
import { relacherTout } from "./pont-manettes.js";

// Pour EmulatorJS, le clavier seul : les manettes passent par le pont de ce
// fichier, qui calibre leurs axes (value2 vidé, voir pontManettes).
export function clavierSeul(controles) {
  const copie = JSON.parse(JSON.stringify(controles));
  for (const j in copie) {
    for (const i in copie[j]) copie[j][i].value2 = "";
  }
  return copie;
}

// Réglages de la console reçus du serveur : au lancement, puis après le mappage.
export function prendreReglages(config) {
  partie.controles = config.controls || controlesParDefaut();
  partie.manettesJoueurs = config.manettes || manettesAuto();
  partie.raccourcis = config.raccourcis || {};
  majTexteAide();   // le menu rappelle ces raccourcis
}

// Après un passage par le mappage : nouveau réglage pour le pont manette, et
// nouveau clavier pour EmulatorJS (qui attend des codes de touches, pas des noms).
export async function rechargerReglages() {
  try {
    prendreReglages(await api(`/api/config/${partie.cid}`));
    const e = emu();
    e.controls = clavierSeul(partie.controles);
    if (typeof e.setupKeys === "function") e.setupKeys();
    partie.calibrage.vider();
    relacherTout();
    message("Réglages appliqués");
  } catch (err) { message(`Réglages non appliqués : ${err.message}`, true); }
}

// Les réglages du menu contextuel d'EmulatorJS (image, shader, volume…) sont
// conservés par console, côté serveur.
export function enregistrerOptions() {
  try {
    const e = emu();
    const options = ui() && ui().settings;
    if (!options) return;
    const corps = { options: { ...options } };
    if (typeof e.volume === "number") corps.volume = e.volume;
    fetch(`/api/config/${partie.cid}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps), keepalive: true,   // « Quitter » recharge la page
    });
  } catch (err) { console.warn("réglages non enregistrés", err); }
}

export function initReglages() {
  window.addEventListener("beforeunload", enregistrerOptions);
}
