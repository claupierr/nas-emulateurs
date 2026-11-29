/* Codes de triche du jeu : liste, bascule, ajout, suppression, application au cœur.
 * Module de la page (static/js/lecteur/triche.js). */

import { verifier } from "../commun/api.js";
import { $, h } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { SVG_POUBELLE } from "../consoles/dessins.js";
import { confirmer } from "../fenetres/confirmation.js";
import { focusPremier } from "../navigation/focus.js";
import { gestionnaire } from "./emulatorjs.js";
import { partie } from "./partie.js";

const MAX_CODES = 100;      // même limite que le serveur (MAX_CODES de app.py)

// Le cœur ne sait pas désactiver un code : fceumm, par exemple, ignore
// l'argument « enabled » de retro_cheat_set. On vide donc toute la liste du
// cœur, puis on y remet les seuls codes actifs, avec des index consécutifs.
// C'est aussi ce que fait RetroArch.
export function appliquerCodes() {
  const gm = gestionnaire();
  if (!gm || typeof gm.resetCheat !== "function" || typeof gm.setCheat !== "function") {
    message("Codes de triche indisponibles avec ce cœur", true);
    return false;
  }
  try {
    gm.resetCheat();
    let n = 0;
    for (const c of partie.codes) if (c.actif && c.code) gm.setCheat(n++, 1, c.code);
    return true;
  } catch (e) {
    console.warn("codes non appliqués", e);
    message(`Codes non appliqués : ${e.message}`, true);
    return false;
  }
}

export function majBoutonCodes() {
  const n = partie.codes.filter((c) => c.actif).length;
  $("#btn-codes").textContent = n ? `Codes de triche (${n} actif${n > 1 ? "s" : ""})` : "Codes de triche";
}

async function enregistrerCodes() {
  try {
    const r = await fetch(`/api/codes/${partie.cid}/${partie.jid}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codes: partie.codes }),
    }).then(verifier);
    partie.codes = (await r.json()).codes || [];
    return true;
  } catch (e) {
    message(`Codes non enregistrés : ${e.message}`, true);
    return false;
  }
}

// Formats acceptés, selon la console (le cœur refuse sans message un code
// qu'il ne sait pas lire).
const FORMATS_CODES = {
  nes: "Game Genie (SXIOPO, 6 ou 8 lettres) ou adresse brute (0079:05)",
  snes: "Game Genie (DD62-6DAD) ou Pro Action Replay (7E0DBF09)",
  gb: "Game Genie (00A-17B-C49) ou GameShark (01FFC6C2)",
  megadrive: "Game Genie (ATDT-EA6J) ou Pro Action Replay",
  n64: "GameShark (8033B174 0005)",
  neogeo: "les cœurs arcade gèrent mal les codes saisis à la main",
};

function dessinerCodes(focusSur) {
  const liste = $("#codes-liste");
  liste.innerHTML = partie.codes.length ? partie.codes.map((c, i) => `
      <div class="code-ligne">
        <button class="code-bascule nav" data-basculer="${i}" aria-pressed="${c.actif ? "true" : "false"}">
          <span class="interrupteur" aria-hidden="true"></span>
          <span class="code-texte"><span class="code-nom">${h(c.nom)}</span>
            <span class="code-valeur">${h(c.code)}</span></span>
        </button>
        <button class="icone code-effacer nav" data-effacer="${i}" aria-label="Supprimer ${h(c.nom)}"
                title="Supprimer">${SVG_POUBELLE}</button>
      </div>`).join("")
    : `<p class="vide">Aucun code pour ce jeu. Ajoutez-en un ci-dessous.</p>`;

  liste.querySelectorAll("[data-basculer]").forEach((el) => {
    el.addEventListener("click", async () => {
      const i = Number(el.dataset.basculer);
      partie.codes[i].actif = !partie.codes[i].actif;
      appliquerCodes();
      majBoutonCodes();
      dessinerCodes(`[data-basculer="${i}"]`);
      message(`${partie.codes[i].nom} : ${partie.codes[i].actif ? "activé" : "désactivé"}`);
      await enregistrerCodes();
    });
  });
  liste.querySelectorAll("[data-effacer]").forEach((el) => {
    el.addEventListener("click", async () => {
      const i = Number(el.dataset.effacer);
      const oui = await confirmer({
        titre: "Supprimer ce code ?",
        texte: `« ${partie.codes[i].nom} » (${partie.codes[i].code}) sera retiré de ce jeu.`,
        valider: "Supprimer",
      });
      if (!oui) return;          // le focus est déjà revenu sur la corbeille
      partie.codes.splice(i, 1);
      appliquerCodes();
      majBoutonCodes();
      await enregistrerCodes();
      dessinerCodes();
    });
  });
  const cible = focusSur && liste.querySelector(focusSur);
  if (cible) cible.focus({ preventScroll: true });
  else focusPremier($("#triche"));
}

async function ajouterCode() {
  const nom = $("#code-nom").value.trim();
  // Majuscules : Game Genie et codes hexadécimaux s'écrivent ainsi. Une ligne
  // par code, ou des « + », pour plusieurs codes formant un même effet.
  const code = $("#code-code").value.trim().toUpperCase().replace(/\s*[\r\n]+\s*/g, "+");
  if (!code) { message("Saisissez un code", true); $("#code-code").focus(); return; }
  if (partie.codes.length >= MAX_CODES) { message(`${MAX_CODES} codes au plus par jeu`, true); return; }
  partie.codes.push({ nom: nom || code, code, actif: true });
  appliquerCodes();
  majBoutonCodes();
  if (await enregistrerCodes()) {
    $("#code-nom").value = ""; $("#code-code").value = "";
    message(`Code ajouté et activé : ${nom || code}`);
  }
  dessinerCodes(`[data-basculer="${partie.codes.length - 1}"]`);
}

function ouvrirCodes() {
  const boite = $("#triche");
  const format = FORMATS_CODES[partie.cid];
  $("#triche-aide").textContent = `Propres à ce jeu et conservés sur le serveur. `
    + (format ? `Formats : ${format}. ` : "")
    + "Plusieurs codes pour un même effet : les séparer par +. Un code désactivé cesse "
    + "d'agir, mais une valeur qu'il a déjà écrite en mémoire peut subsister.";
  boite.hidden = false;
  dessinerCodes();
  return new Promise((resoudre) => {
    const fermer = () => {
      boite.hidden = true;
      document.removeEventListener("keydown", surTouche, true);
      etat.fermerTriche = null;
      resoudre();
    };
    const surTouche = (ev) => {
      if (ev.key !== "Escape" || !$("#confirmation").hidden) return;
      ev.stopPropagation(); ev.preventDefault(); fermer();
    };
    document.addEventListener("keydown", surTouche, true);
    $("#triche-fermer").onclick = fermer;
    boite.onclick = (ev) => { if (ev.target === boite) fermer(); };
    etat.fermerTriche = fermer;
  });
}

export function initTriche() {
  $("#code-ajouter").addEventListener("click", ajouterCode);

  ["#code-nom", "#code-code"].forEach((s) => $(s).addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") { ev.preventDefault(); ajouterCode(); }
  }));

  $("#btn-codes").addEventListener("click", async () => {
    await ouvrirCodes();
    focusPremier($("#surimpression"));
  });
}
