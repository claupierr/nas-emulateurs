/* Tableau de mappage (page #/m/… ou fenêtre en jeu) : joueurs, périphériques,
 * enregistrement, copie, retour à l'origine.
 * Module de la page (static/js/mappage/tableau.js). */

import { api } from "../commun/api.js";
import { majAide, majBarre } from "../commun/barre.js";
import { $, h, vue } from "../commun/dom.js";
import { crochets, etat, manettesAuto } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { controlesParDefaut } from "../consoles/touches.js";
import { confirmer } from "../fenetres/confirmation.js";
import { ouvrirFenetre, retirerFenetre } from "../fenetres/pile.js";
import { focusPremier } from "../navigation/focus.js";
import { annulerEcoute, ecouter, libelle, marquerModifie } from "./capture.js";

function celluleRaccourci(cle, colonne) {
  const texte = libelle(((etat.raccourcis || {})[cle] || {})[colonne]);
  return `<button class="cellule nav ${texte === "—" ? "vide" : ""}"
      data-raccourci="${cle}" data-colonne="${colonne}">${h(texte)}</button>`;
}

// Réglages d'une console tels que renvoyés par le serveur (lecture, après
// enregistrement, ou après retour à l'origine) : seule porte d'entrée.
function chargerReglages(config) {
  etat.controles = config.controls || controlesParDefaut();
  etat.manettesJoueurs = config.manettes || manettesAuto();
  etat.raccourcis = config.raccourcis || {};
  etat.modifie = false;
}

// Deux entrées en bas du tableau, communes aux quatre joueurs et à toutes les consoles (le menu reste
// sur Échap, sur la combinaison manette de repli, ou sur la souris).
const RACCOURCIS = [["sauver", "Sauvegarde rapide"], ["charger", "Chargement rapide"]];

export async function pageMappage(cid) {
  const donnees = await api("/api/consoles");
  const c = donnees.consoles.find((x) => x.id === cid);
  if (!c) throw new Error("console inconnue");
  chargerReglages(await api(`/api/config/${cid}`));
  etat.console = c;
  document.documentElement.style.setProperty("--accent", c.couleur);
  majBarre({ titre: `Manettes — ${c.nom}`, retour: true, recherche: false });
  majAide([
    "Cliquez une case puis appuyez sur la touche ou le bouton voulu : la case suivante prend le relais",
    "<b>Suppr</b> efface l'affectation et passe à la suivante · <b>Échap</b> arrête",
    "Chaque console garde son propre réglage",
  ]);
  dessinerMappage(cid, 0);
}

export function dessinerMappage(cid, joueur, cible) {
  annulerEcoute(false);           // la case écoutée va être remplacée
  const zone = cible || vue;
  etat.mapJoueur = joueur;
  const q = (sel) => zone.querySelector(sel);
  // Rôles des boutons et illustration de la manette : catalogue du serveur (emu/catalogue.py), par l'API.
  const roles = etat.console.roles;
  zone.innerHTML = `
      <div class="entete-console">
        <label class="choix-pad">Manette du joueur ${joueur + 1} :
          <select id="pad-joueur" class="nav">${optionsManettes(joueur)}</select>
        </label>
        <button class="tonal nav" id="relire-manettes">Rafraîchir les manettes</button>
        <span id="temoin" class="temoin">appuyez sur un bouton pour identifier le périphérique</span>
      </div>
      <div class="joueurs" role="tablist">
        ${[0, 1, 2, 3].map((j) => `<button class="onglet nav" role="tab" data-onglet="${j}"
        aria-selected="${j === joueur}">Joueur ${j + 1}</button>`).join("")}
      </div>
      <div class="map-colonnes">
      <div class="map-gauche">
      <div class="mappage">
        <div class="ligne-map entetes"><span>Bouton</span><span>Clavier</span><span>Manette</span></div>
        ${roles.map(([i, nom]) => `
        <div class="ligne-map">
          <span class="role">${h(nom)}</span>
          ${celluleHtml(joueur, i, "value")}
          ${celluleHtml(joueur, i, "value2")}
        </div>`).join("")}
        ${RACCOURCIS.map(([cle, nom]) => `
        <div class="ligne-map raccourci">
          <span class="role">${h(nom)}</span>
          ${celluleRaccourci(cle, "value")}
          ${celluleRaccourci(cle, "value2")}
        </div>`).join("")}
      </div>
      </div>
      ${etat.console.manette ? `<div class="map-droite">
      <img src="/static/img/${etat.console.manette}" alt="Manette ${h(etat.console.nom)}"
           onerror="this.closest('.map-droite').remove()">
    </div>` : ""}
      </div>
      <div class="entete-console" style="margin-top:16px">
        <button class="rempli nav" id="enregistrer" ${etat.modifie ? "" : "disabled"}>${
          etat.modifie ? "Enregistrer les modifications" : "Aucune modification à enregistrer"}</button>
        <button class="tonal nav" id="copier">Copier ce réglage sur les 4 joueurs</button>
        <button class="texte nav" id="defaut">Rétablir les réglages d'origine</button>
      </div>`;

  // Attribut distinct des cases du tableau : sinon un clic sur une case
  // déclencherait aussi le changement d'onglet et redessinerait tout.
  zone.querySelectorAll("[data-onglet]").forEach((el) => {
    el.addEventListener("click", () => dessinerMappage(cid, Number(el.dataset.onglet), cible));
  });
  zone.querySelectorAll(".cellule").forEach((el) => {
    el.addEventListener("click", () => ecouter(cid, el));
  });
  q("#relire-manettes").addEventListener("click", () => crochets.rafraichirManettes(false));

  q("#pad-joueur").addEventListener("change", (ev) => {
    etat.manettesJoueurs[joueur] = ev.target.value;
    marquerModifie();
  });

  q("#enregistrer").addEventListener("click", async () => {
    try {
      await api(`/api/config/${cid}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ controls: etat.controles, manettes: etat.manettesJoueurs,
          raccourcis: etat.raccourcis }),
      });
      // Relecture : on affiche ce que le serveur a réellement conservé.
      chargerReglages(await api(`/api/config/${cid}`));
      dessinerMappage(cid, joueur, cible);
      message("Réglages enregistrés");
    } catch (e) { message(`Enregistrement impossible : ${e.message}`, true); }
  });

  q("#copier").addEventListener("click", async () => {
    const oui = await confirmer({
      titre: "Copier sur les quatre joueurs ?",
      texte: "Les boutons de manette du joueur affiché sont recopiés sur les joueurs 1 à 4. "
           + "Utile quand une manette n'est pas reconnue comme joueur 1. Le clavier n'est pas touché.",
      valider: "Copier",
    });
    if (!oui) return;
    for (let j = 0; j < 4; j++) {
      if (j === joueur) continue;
      for (const i in etat.controles[joueur]) {
        if (!etat.controles[j][i]) etat.controles[j][i] = {};
        etat.controles[j][i].value2 = etat.controles[joueur][i].value2;
      }
    }
    marquerModifie();
    dessinerMappage(cid, joueur, cible);
    message("Réglage copié — pensez à enregistrer");
  });

  q("#defaut").addEventListener("click", async () => {
    const oui = await confirmer({
      titre: "Rétablir les réglages d'origine ?",
      texte: `Les touches, les boutons et les options d'image de ${etat.console.nom} reviennent à leur état initial.`,
      valider: "Rétablir",
    });
    if (!oui) return;
    try {
      // Le serveur renvoie les réglages d'origine : raccourcis compris.
      chargerReglages(await api(`/api/config/${cid}`, { method: "DELETE" }));
      dessinerMappage(cid, joueur, cible);
      message("Réglages d'origine rétablis");
    } catch (e) { message(`Retour à l'origine impossible : ${e.message}`, true); }
  });
  focusPremier(zone);
}

// Choix du périphérique pour ce joueur : indispensable quand plusieurs
// périphériques de jeu sont branchés (pédales, joystick, manette…), car le
// navigateur les présente dans un ordre qui n'a rien à voir avec les joueurs.
function optionsManettes(joueur) {
  const pads = etat.manettes;
  const choisi = etat.manettesJoueurs[joueur] || "";
  const auto = `<option value=""${choisi ? "" : " selected"}>— automatique (ordre de branchement) —</option>`
    + `<option value="none"${choisi === "none" ? " selected" : ""}>— joueur désactivé —</option>`;
  if (!pads.length) return auto + `<option disabled>aucun périphérique connu : rafraîchir</option>`;
  return auto + pads.map((p) => {
    const cle = `${p.id}_${p.index}`;
    return `<option value="${h(cle)}"${cle === choisi ? " selected" : ""}>${h(p.id)}</option>`;
  }).join("");
}

function celluleHtml(joueur, index, colonne) {
  const texte = libelle(((etat.controles[joueur] || {})[index] || {})[colonne]);
  return `<button class="cellule nav ${texte === "—" ? "vide" : ""}"
      data-joueur="${joueur}" data-index="${index}" data-colonne="${colonne}">${h(texte)}</button>`;
}

// Mappage ouvert par-dessus une partie mise en pause. Renvoie une promesse
// résolue à la fermeture, pour que le lecteur recharge les réglages.
export async function ouvrirMappage(console) {
  const cid = console.id;
  etat.console = console;
  chargerReglages(await api(`/api/config/${cid}`));
  const boite = $("#mappage");
  dessinerMappage(cid, 0, $("#mappage-contenu"));
  boite.hidden = false;
  focusPremier(boite);
  return new Promise((resoudre) => {
    const fermer = () => {
      annulerEcoute(false);       // sinon le clavier resterait capturé en jeu
      boite.hidden = true;
      retirerFenetre(boite);
      resoudre();
    };
    // Case à l'écoute : Échap arrête l'écoute (navigation/clavier.js), il ne ferme pas la fenêtre.
    ouvrirFenetre(boite, fermer, () => !etat.capture);
    $("#mappage-fermer").onclick = fermer;
  });
}
