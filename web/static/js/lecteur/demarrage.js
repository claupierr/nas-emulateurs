/* Lancement d'une partie : variables EJS_*, chargement d'EmulatorJS, surveillance du
 * démarrage, restauration de l'état, codes actifs. Une partie par chargement de page.
 * Module de la page (static/js/lecteur/demarrage.js). */

import { $ } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { coeurAutorise } from "../consoles/coeurs.js";
import { masquerBoutonsBarre, montrerCurseur } from "./barre-ejs.js";
import { centrerImage } from "./cadrage.js";
import { ui } from "./emulatorjs.js";
import { chargerAuDemarrage, lireEtat } from "./etats.js";
import { majSlot, texteAide } from "./infos.js";
import { majLissage } from "./lissage.js";
import { partie } from "./partie.js";
import { entrerPleinEcran, reprendrePleinEcran } from "./plein-ecran.js";
import { relacherTout } from "./pont-manettes.js";
import { surPad } from "./raccourcis.js";
import { clavierSeul, prendreReglages } from "./reglages.js";
import { appliquerCodes, majBoutonCodes } from "./triche.js";
import { voile } from "./voile.js";

// « charger » : true si l'emplacement contient un état à restaurer.
export async function lancer({ donnees, slot, charger: aCharger, coeur }) {
  const c = donnees.console, jeu = donnees.jeu;
  // « coeur » : cœur imposé pour cette partie seulement (sauvegarde enregistrée
  // avec un autre cœur). Le réglage de la console n'est pas modifié.
  const core = coeurAutorise(c, coeur) || c.core;
  // Plein écran demandé tout de suite, avant toute attente : le navigateur
  // ne l'accorde que dans les secondes qui suivent un geste de l'utilisateur
  // (ici, le choix de l'emplacement). Refus silencieux sinon : validation à
  // la manette, qui ne compte pas comme un geste.
  entrerPleinEcran();
  partie.cid = c.id; partie.jid = jeu.id; partie.titre = jeu.titre; partie.slot = slot;
  partie.console = c; partie.maxCodes = donnees.limites.codes;
  partie.reglages = donnees.reglages;
  partie.core = core;
  partie.codes = Array.isArray(donnees.codes) ? donnees.codes : [];
  etat.enJeu = true;

  document.documentElement.style.setProperty("--accent", c.couleur);
  $("#appli").hidden = true;
  $("#scene").hidden = false;
  $("#chargement").hidden = false;
  $("#chargement-texte").textContent =
    `Préparation de ${c.nom} — cœur ${core} (téléchargé au premier lancement)`;
  $("#chargement-detail").textContent = "";
  $("#sur-console").textContent = c.nom;
  $("#sur-titre").textContent = jeu.titre;
  majSlot();
  majBoutonCodes();
  $("#sur-aide").innerHTML = texteAide();

  const config = donnees.config || {};
  const base = donnees.reglages.emulatorjs.replace(/\/?$/, "/");   // jamais vide (serveur)

  window.EJS_player = "#game";
  window.EJS_core = core;
  window.EJS_controlScheme = c.scheme;
  window.EJS_pathtodata = base;
  // L'URL se termine par le vrai nom de fichier : les cœurs arcade identifient
  // le jeu par ce nom, et EmulatorJS écrit le fichier sous le dernier segment.
  const nomRom = (jeu.fichier || "").split("/").pop() || "game";
  window.EJS_gameUrl = `/api/rom/${c.id}/${jeu.id}/${encodeURIComponent(nomRom)}`;
  window.EJS_gameName = jeu.titre;
  window.EJS_gameID = parseInt(jeu.id.slice(0, 8), 16) % 1000000000;
  window.EJS_color = c.couleur;
  window.EJS_startOnLoaded = true;
  // Mode diagnostic : ajouter « ?debug » à l'adresse de la page recopie les
  // messages du cœur d'émulation dans la console du navigateur. Indispensable
  // pour les cœurs arcade, qui n'affichent à l'écran qu'un message générique.
  window.EJS_DEBUG_XX = location.search.includes("debug");
  window.EJS_noAutoFocus = false;
  window.EJS_backgroundColor = "#000";
  window.EJS_disableLocalStorage = true;          // les réglages viennent du serveur
  window.EJS_volume = typeof config.volume === "number" ? config.volume : 0.5;
  prendreReglages(config);
  // EmulatorJS lit les axes sans tenir compte de leur position de repos, ce qui
  // bloque une direction sur les manettes HID : on ne lui laisse que le clavier.
  window.EJS_defaultControls = clavierSeul(partie.controles);
  // « menu-bar-button » est le bouton à trois barres d'EmulatorJS, en haut à
  // droite : il ouvre SA barre d'outils, que nous gardons cachée hors du menu.
  // On le masque donc, et le bouton #btn-menu-tactile ouvre la surimpression.
  window.EJS_defaultOptions = { ...(config.options || {}), "menu-bar-button": "hidden" };
  // Fichier système : EmulatorJS décompresse le BIOS par défaut, ce qui détruit
  // l'archive que les cœurs arcade exigent (FBNeo veut « neogeo.zip » entier).
  // On lui interdit de l'extraire, et comme il écrit alors le fichier sous le
  // chemin de l'URL, celle-ci se réduit au nom du fichier, servi à la racine.
  if (c.bios) {
    window.EJS_biosUrl = c.bios;
    window.EJS_dontExtractBIOS = true;
  }

  // La barre d'outils d'EmulatorJS est masquée : tout passe par la surimpression.
  // Noms des boutons tels que les attend EmulatorJS 4.2.3 : « play » et
  // « pause » (et non « playPause »), « contextMenu » pour le bouton à trois
  // barres près de la roue crantée. Seuls le volume, les réglages et le plein
  // écran restent : tout le reste passe par la surimpression.
  window.EJS_Buttons = {
    play: false, pause: false, restart: false, mute: true, unmute: true, volume: true,
    settings: true, enterFullscreen: true, exitFullscreen: true,
    saveState: false, loadState: false, saveSavFiles: false, loadSavFiles: false,
    quickSave: false, quickLoad: false, screenshot: false, screenRecord: false,
    gamepad: false, cheat: false, cacheManager: false, netplay: false,
    contextMenu: false, diskButton: false, exitEmulation: false,
  };

  // Les contrôles sont appliqués par EJS_defaultControls AVANT le démarrage :
  // EmulatorJS convertit alors les noms de touches en codes. Les réécrire après
  // coup (dans EJS_ready) remettrait des chaînes et le clavier ne répondrait plus.
  window.EJS_ready = centrerImage;
  window.EJS_onGameStart = () => {
    partie.demarre = true;
    clearInterval(partie.surveillance);
    $("#chargement").hidden = true;
    $("#btn-menu-tactile").hidden = false;   // affiché sur écran tactile seulement (CSS)
    // Chaque étape est isolée : une erreur ici ne doit pas empêcher le
    // chargement de l'état, qui vient juste après.
    try {
      montrerCurseur();
      relacherTout();                    // aucune entrée maintenue au départ
      reprendrePleinEcran();
      majLissage();
      masquerBoutonsBarre();
      setTimeout(masquerBoutonsBarre, 1500);   // barre complétée après coup
    } catch (e) { console.warn("préparation du jeu", e); }
    // Codes de triche activés lors d'une partie précédente. EmulatorJS vient
    // de vider la liste du cœur (updateCheatUI) juste avant cet événement.
    const n = partie.codes.filter((k) => k.actif).length;
    if (n) {
      appliquerCodes();
      message(`${n} code${n > 1 ? "s" : ""} de triche actif${n > 1 ? "s" : ""}`);
    }
    // L'état est chargé APRÈS le démarrage, et non pendant (EJS_loadStateURL) :
    // un état refusé par le cœur bloquait sinon le lancement, sans message.
    // Le voile est reposé ici : le filet de sécurité repart du démarrage réel,
    // et le son peut enfin être coupé (l'émulateur n'existait pas avant).
    if (aCharger) { voile(true); chargerAuDemarrage(slot); }
    else message("Bonne partie");
  };

  // L'état est demandé AU PLUS TÔT, en parallèle du téléchargement du cœur :
  // il est ainsi prêt à l'instant du démarrage, sans latence réseau visible.
  partie.etatPromis = aCharger ? lireEtat(slot) : null;
  if (aCharger) voile(true);

  surveillerDemarrage();

  const script = document.createElement("script");
  script.src = base + "loader.js";
  script.onerror = () => {
    clearInterval(partie.surveillance);
    $("#chargement-texte").textContent =
      `EmulatorJS n'a pas pu être chargé depuis ${base}. Vérifiez l'accès au réseau depuis ce poste.`;
    $("#chargement-detail").textContent = "";
  };
  document.body.appendChild(script);

  etat.surPad = surPad;
}

// EmulatorJS affiche sa progression et ses erreurs dans son propre élément de
// texte, que mon bandeau recouvrait : on l'y recopie, sinon rien n'indique ce
// qui bloque. Les commandes de secours restent accessibles à tout moment.
function surveillerDemarrage() {
  const depart = Date.now();
  clearInterval(partie.surveillance);
  partie.surveillance = setInterval(() => {
    if (partie.demarre) { clearInterval(partie.surveillance); return; }
    let dit = "";
    try { dit = ((ui().textElem || {}).innerText || "").trim(); } catch (e) { /* pas encore prêt */ }
    const secondes = Math.round((Date.now() - depart) / 1000);
    $("#chargement-detail").textContent = dit ? `${dit} — ${secondes} s` : `${secondes} s écoulées`;
    if (secondes === 25) {
      $("#chargement-texte").textContent = "Le jeu ne démarre pas. Causes possibles : cœur "
        + "indisponible, ROM refusée par le cœur, mémoire insuffisante. Revenez au menu, puis "
        + "essayez un autre cœur.";
    }
  }, 700);
}

export function initDemarrage() {
  $("#chargement-retour").addEventListener("click", () => {
    clearInterval(partie.surveillance);
    location.hash = `#/c/${partie.cid}`;
    location.reload();
  });
}
