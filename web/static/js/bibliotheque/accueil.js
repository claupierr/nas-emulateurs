/* Page Accueil : une vignette par console.
 * Module de la page (static/js/bibliotheque/accueil.js). */

import { api } from "../commun/api.js";
import { majAide, majBarre } from "../commun/barre.js";
import { h, vue } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { art } from "../consoles/dessins.js";
import { focusPremier } from "../navigation/focus.js";

export async function pageAccueil() {
  document.documentElement.style.setProperty("--accent", "#f4f3f1");
  majBarre({ titre: "Consoles", retour: false, recherche: false });
  majAide([
    "<b>Flèches</b> ou <b>croix de la manette</b> pour se déplacer",
    "<b>Entrée</b> ou <b>A</b> pour ouvrir",
    "<b>Échap</b> ou <b>B</b> pour revenir",
  ]);
  vue.innerHTML = `<p class="secondaire">Lecture de la bibliothèque…</p>`;

  const donnees = await api("/api/consoles");
  etat.consoles = donnees.consoles;

  const sansJeu = etat.consoles.every((c) => c.jeux === 0);
  vue.innerHTML = `
      <div class="entete-console">
        <p class="secondaire">${h(donnees.racine)}</p>
      </div>
      <div class="consoles">
        ${etat.consoles.map((c) => `
        <button class="carte-console nav" data-console="${c.id}" data-vide="${c.jeux ? 0 : 1}" style="--accent:${c.couleur}">
          ${art(c.id)}
          <span class="legende">
            <h2>${h(c.nom)}</h2>
            <p class="secondaire">${c.jeux ? `${c.jeux} jeu${c.jeux > 1 ? "x" : ""}` : "aucun jeu trouvé"}
               · ${c.dossier ? h(c.dossier) : "dossier non trouvé"}</p>
          </span>
        </button>`).join("")}
      </div>
      ${sansJeu ? `<p class="vide" style="margin-top:24px">Aucun jeu trouvé. Copiez vos fichiers dans le
      dossier <code>roms</code>, un sous-dossier par console (<code>NES</code>, <code>SNES</code>, <code>GameBoy</code>,
      <code>MegaDrive</code>, <code>N64</code>, <code>NeoGeo</code>), puis rechargez la page après une minute.</p>` : ""}`;

  vue.querySelectorAll("[data-console]").forEach((el) => {
    el.addEventListener("click", () => { location.hash = `#/c/${el.dataset.console}`; });
  });
  focusPremier(vue);            // une console, jamais la barre du haut
}
