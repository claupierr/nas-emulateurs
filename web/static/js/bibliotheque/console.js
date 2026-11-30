/* Page d'une console : bibliothèque (Mes jeux, Autres jeux), recherche, choix du
 * cœur, lancement d'un jeu après le choix de l'emplacement.
 * Module de la page (static/js/bibliotheque/console.js). */

import { api } from "../commun/api.js";
import { majAide, majBarre } from "../commun/barre.js";
import { $, h, vue } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { coeurAutorise } from "../consoles/coeurs.js";
import { SVG_DISQUETTE } from "../consoles/dessins.js";
import { ouvrirSlots } from "../fenetres/emplacements.js";
import { lancer } from "../lecteur/demarrage.js";
import { focusPremier } from "../navigation/focus.js";

export async function pageConsole(cid) {
  const donnees = await api(`/api/consoles/${cid}/jeux`);
  etat.console = donnees.console;
  etat.jeux = donnees.jeux;
  document.documentElement.style.setProperty("--accent", donnees.console.couleur);
  majBarre({ titre: donnees.console.nom, retour: true, recherche: true });
  majAide([
    "<b>Entrée</b> ou <b>A</b> : choisir un emplacement puis jouer",
    "<b>Échap</b> ou <b>B</b> : retour aux consoles",
    "Taper directement pour chercher",
  ]);
  dessinerJeux();
  focusPremierJeu();
}

// Focus de départ : le premier jeu de la liste, sinon le premier élément de la page ; jamais la barre du haut (D9).
export function focusPremierJeu() {
  const jeu = vue.querySelector("[data-jeu]");
  if (jeu) jeu.focus({ preventScroll: true }); else focusPremier(vue);
}

export function dessinerJeux() {
  const f = etat.filtre.trim().toLowerCase();
  const liste = f ? etat.jeux.filter((j) => j.titre.toLowerCase().includes(f)) : etat.jeux;
  const mes = liste.filter((j) => j.sauvegardes);
  const autres = liste.filter((j) => !j.sauvegardes);
  const c = etat.console;

  vue.innerHTML = `
      <div class="entete-console">
        <button class="tonal nav" id="vers-mappage">Manettes et touches</button>
        <label class="choix-pad">Cœur :
          <select id="choix-coeur" class="nav">${optionsCoeurs(c)}</select>
        </label>
        <p class="secondaire">${etat.jeux.length} jeu${etat.jeux.length > 1 ? "x" : ""} · ${h(c.dossier || "?")}</p>
      </div>
      ${!liste.length ? `<p class="vide">${etat.jeux.length
        ? "Aucun jeu ne correspond à cette recherche."
        : `Aucune ROM dans le dossier <code>${h(c.dossier || "?")}</code>.`}</p>` : ""}
      ${mes.length ? `<h3 class="titre-section">Mes jeux</h3>
      <div class="jeux">${mes.map(carteJeu).join("")}</div>` : ""}
      ${autres.length ? `<h3 class="titre-section">Autres jeux</h3>
      <div class="liste-compacte">${autres.map((j) => `
          <button class="ligne-jeu nav" data-jeu="${j.id}">${h(j.titre)}</button>`).join("")}</div>` : ""}`;

  vue.querySelectorAll("[data-jeu]").forEach((el) => {
    el.addEventListener("click", () => demarrer(c.id, el.dataset.jeu));
  });
  $("#vers-mappage").addEventListener("click", () => { location.hash = `#/m/${c.id}`; });
  $("#choix-coeur").addEventListener("change", async (ev) => {
    try {
      await api(`/api/config/${c.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ core: ev.target.value }),
      });
      c.core = ev.target.value || c.core_origine;
      message(`Cœur ${c.core} : appliqué au prochain lancement`);
    } catch (e) { message(`Choix du cœur non enregistré : ${e.message}`, true); }
  });
}

// Les jeux déjà sauvegardés méritent leur vignette ; les autres tiennent en
// une ligne, pour que la bibliothèque reste lisible même à plusieurs centaines.
function carteJeu(j) {
  return `<button class="carte-jeu nav" data-jeu="${j.id}">
      <span class="miniature" ${j.vignette ? `style="background-image:url('${j.vignette}')"` : ""}>
        ${j.vignette ? "" : h(j.titre.slice(0, 1).toUpperCase())}
      </span>
      <span class="nom">${h(j.titre)}
        <span class="marque">${SVG_DISQUETTE}${j.sauvegardes} sauvegarde${j.sauvegardes > 1 ? "s" : ""}</span>
      </span>
    </button>`;
}

function optionsCoeurs(c) {
  const origine = c.core_origine || c.core;
  const liste = (c.coeurs && c.coeurs.length) ? c.coeurs : [origine];
  const choisi = c.core === origine ? "" : c.core;
  return `<option value=""${choisi ? "" : " selected"}>${h(origine)} (d'origine)</option>`
    + liste.filter((n) => n !== origine)
           .map((n) => `<option value="${h(n)}"${n === choisi ? " selected" : ""}>${h(n)}</option>`).join("");
}

async function demarrer(cid, jid) {
  let donnees;
  try { donnees = await api(`/api/jeux/${cid}/${jid}`); }
  catch (e) { message(`Lecture impossible : ${e.message}`, true); return; }

  const slots = { cid, jid, liste: donnees.slots };
  const occupes = donnees.slots.filter((s) => !s.vide).length;
  const slot = await ouvrirSlots({
    titre: donnees.jeu.titre,
    aide: occupes
      ? `Cœur ${donnees.console.core}. Choisissez une sauvegarde à charger, ou un emplacement libre `
        + "pour commencer une partie."
      : "Aucune sauvegarde : choisissez l'emplacement où la partie sera sauvegardée.",
    slots, autoriserVide: true, effacable: true,
    coeur: donnees.console.core,
  });
  if (slot === null) return;
  const choisi = donnees.slots.find((s) => s.slot === slot);
  // Sauvegarde faite avec un autre cœur : on lance ce cœur-là pour cette partie,
  // sans modifier le réglage de la console.
  const autre = coeurAutorise(donnees.console, choisi.core);
  const coeur = (autre && autre !== donnees.console.core) ? autre : null;
  if (coeur) message(`Emplacement ${slot} : lancement avec le cœur ${coeur}`);
  lancer({ donnees, slot, charger: !choisi.vide, coeur });
}
