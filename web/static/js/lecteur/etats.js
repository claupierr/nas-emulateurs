/* États de sauvegarde : lecture, application (deux fois au lancement), sauvegarde avec
 * vignette, chargement.
 * Module de la page (static/js/lecteur/etats.js). */

import { api, verifier } from "../commun/api.js";
import { message } from "../commun/messages.js";
import { emu, gestionnaire, reprendre } from "./emulatorjs.js";
import { majSlot } from "./infos.js";
import { partie } from "./partie.js";
import { relacherTout } from "./pont-manettes.js";
import { voile } from "./voile.js";

// Au lancement, l'état est appliqué puis RÉAPPLIQUÉ 900 ms après : dans la
// première seconde, le cœur termine son initialisation et peut écraser l'état
// tout juste chargé — le jeu repart alors du début sans la moindre erreur.
// Les deux sauts se font derrière le voile, donc sans rien montrer à l'écran.
export async function chargerAuDemarrage(slot) {
  const donnees = await (partie.etatPromis || lireEtat(slot));
  partie.etatPromis = null;
  if (!donnees) {
    voile(false);
    message(`L'emplacement ${slot} n'a pas pu être lu : la partie commence au début.`, true);
    return;
  }
  partie.slot = slot; majSlot();
  appliquerEtat(donnees, "1er essai");
  setTimeout(() => {
    appliquerEtat(donnees, "2e essai");
    setTimeout(() => voile(false), 150);
  }, 900);
  message(`Emplacement ${slot} chargé`);
}

export async function lireEtat(slot) {
  try {
    const r = await fetch(`/api/etat/${partie.cid}/${partie.jid}/${slot}`);
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    return new Uint8Array(await r.arrayBuffer());
  } catch (e) {
    console.warn("lecture de l'état", e);
    return null;
  }
}

function appliquerEtat(donnees, quand) {
  const gm = gestionnaire();
  if (!gm) return;
  try {
    if (emu().paused) reprendre();
    gm.loadState(donnees);
    relacherTout();
    console.log(`état appliqué (${quand}, ${donnees.length} octets)`);
  } catch (e) {
    console.warn(`état refusé (${quand})`, e);
  }
}

export async function sauver(slot) {
  const gm = gestionnaire();
  if (!gm || !partie.demarre) { message("La partie n'est pas encore lancée", true); return false; }
  try {
    let donnees = await gm.getState();
    if (donnees && donnees.state) donnees = donnees.state;
    if (!donnees || !donnees.length) throw new Error("état vide renvoyé par le cœur");
    await fetch(`/api/etat/${partie.cid}/${partie.jid}/${slot}?core=${encodeURIComponent(partie.core)}`, {
      method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: donnees,
    }).then(verifier);

    // Vignette : EmulatorJS 4.2.3 attend SANS LIMITE que le cœur écrive l'image, ce qu'il ne fait
    // qu'en tournant (jamais en pause). Au-delà de 2 s, la sauvegarde se termine sans vignette.
    try {
      let image = await Promise.race([
        gm.screenshot(),
        new Promise((resoudre) => setTimeout(() => resoudre(null), 2000)),
      ]);
      if (!image) console.warn("vignette non reçue du cœur en 2 s : sauvegarde sans vignette");
      if (image && image.screenshot) image = image.screenshot;
      if (image) {
        await fetch(`/api/image/${partie.cid}/${partie.jid}/${slot}`, {
          method: "PUT", headers: { "Content-Type": "image/png" }, body: image,
        }).then(verifier);
      }
    } catch (e) { console.warn("vignette non enregistrée", e); }

    partie.slot = slot; majSlot();
    message(`Sauvegardé dans l'emplacement ${slot}`);
    return true;
  } catch (e) {
    message(`Sauvegarde impossible : ${e.message}`, true);
    return false;
  }
}

export async function charger(slot) {
  const gm = gestionnaire();
  if (!gm || !partie.demarre) return false;
  try {
    // Le cœur doit tourner pour accepter un état.
    if (emu().paused) reprendre();
    const r = await fetch(`/api/etat/${partie.cid}/${partie.jid}/${slot}`);
    if (r.status === 404) { message(`Emplacement ${slot} vide`, true); return false; }
    await verifier(r);
    const donnees = new Uint8Array(await r.arrayBuffer());
    appliquerEtat(donnees, "menu");
    partie.slot = slot; majSlot();
    voile(false);
    message(`Emplacement ${slot} chargé`);
    return true;
  } catch (e) {
    message(`Chargement impossible : ${e.message}`, true);
    return false;
  }
}

export async function slots() {
  const d = await api(`/api/jeux/${partie.cid}/${partie.jid}`);
  return { cid: partie.cid, jid: partie.jid, liste: d.slots };
}
