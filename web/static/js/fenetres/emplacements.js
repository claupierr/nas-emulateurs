/* Choix d'un emplacement de sauvegarde (avec effacement confirmé).
 * Module de la page (static/js/fenetres/emplacements.js). */

import { api } from "../commun/api.js";
import { $, h } from "../commun/dom.js";
import { etat } from "../commun/etat.js";
import { formatDate } from "../commun/format.js";
import { message } from "../commun/messages.js";
import { SVG_POUBELLE } from "../consoles/dessins.js";
import { focusPremier } from "../navigation/focus.js";
import { confirmer } from "./confirmation.js";

export function ouvrirSlots({ titre, aide, slots, autoriserVide, effacable, coeur, bloquer }) {
  return new Promise((resoudre) => {
    const boite = $("#dialogue");
    $("#dialogue-titre").textContent = titre;
    $("#dialogue-aide").textContent = aide || "";
    dessinerSlots(slots, { autoriserVide, effacable, coeur, bloquer }, choisir, effacer);
    boite.hidden = false;
    focusPremier(boite);

    function fermer(valeur) {
      boite.hidden = true;
      document.removeEventListener("keydown", surEchap, true);
      resoudre(valeur);
    }
    function choisir(n) { fermer(n); }
    // Effacer un emplacement est définitif (état, vignette et cœur) : on le
    // fait toujours confirmer. « Annuler » a le focus par défaut, si bien
    // qu'un appui distrait (Entrée, bouton A) ne supprime rien.
    async function effacer(n) {
      const s = slots.liste.find((x) => x.slot === n);
      const oui = await confirmer({
        titre: `Supprimer l'emplacement ${n} ?`,
        texte: (s && s.date ? `Sauvegarde du ${formatDate(s.date)}. ` : "")
             + "L'état, sa vignette et le cœur associé sont effacés du serveur. "
             + "Cette suppression ne peut pas être annulée depuis le site.",
        valider: "Supprimer",
      });
      if (!oui) {
        // Le focus était sur la corbeille, hors navigation : on le met sur
        // l'emplacement lui-même.
        boite.querySelector(`[data-slot="${n}"]`)?.focus({ preventScroll: true });
        return;
      }
      try {
        const r = await api(`/api/etat/${slots.cid}/${slots.jid}/${n}`, { method: "DELETE" });
        slots.liste = r.slots;
        dessinerSlots(slots, { autoriserVide, effacable, coeur, bloquer }, choisir, effacer);
        focusPremier(boite);
        message(`Emplacement ${n} effacé`);
      } catch (e) { message(`Effacement impossible : ${e.message}`, true); }
    }
    function surEchap(ev) {
      // Confirmation de suppression ouverte par-dessus : Échap ne ferme qu'elle.
      if (!$("#confirmation").hidden) return;
      if (ev.key === "Escape") { ev.stopPropagation(); ev.preventDefault(); fermer(null); }
    }
    document.addEventListener("keydown", surEchap, true);
    $("#dialogue-annuler").onclick = () => fermer(null);
    boite.onclick = (ev) => { if (ev.target === boite) fermer(null); };
    etat.fermerDialogue = () => fermer(null);
  });
}

function dessinerSlots(slots, options, choisir, effacer) {
  const { autoriserVide, effacable, coeur, bloquer } = options;
  const conteneur = $("#slots");
  conteneur.innerHTML = slots.liste.map((s) => {
    // Un état n'est relisible que par le cœur qui l'a écrit. Au lancement d'un
    // jeu, on bascule sur ce cœur (cf. demarrer) ; en cours de partie, le cœur
    // est déjà compilé et ne peut plus changer : l'emplacement est alors refusé.
    const incompatible = !s.vide && coeur && s.core && s.core !== coeur;
    const actif = (autoriserVide || !s.vide) && !(incompatible && bloquer);
    const statut = s.vide ? "libre"
      : `${formatDate(s.date)}${s.core ? ` · ${h(s.core)}` : " · cœur inconnu"}`;
    return `<button class="slot nav ${incompatible ? "incompatible" : ""}" data-slot="${s.slot}"
          ${actif ? "" : "disabled"}>
        <span class="apercu" ${s.image ? `style="background-image:url('${s.image}')"` : ""}>
          ${s.image ? "" : (s.vide ? "emplacement libre" : "sans aperçu")}
        </span>
        <span class="infos">
          <strong>Emplacement ${s.slot}</strong>
          <p class="secondaire">${statut}</p>
          ${incompatible ? (bloquer
              ? `<p class="alerte">illisible avec le cœur ${h(coeur)}</p>`
              : `<p class="avis">lancera le cœur ${h(s.core)}</p>`) : ""}
        </span>
        ${!s.vide && effacable ? `<span class="slot-effacer" data-effacer="${s.slot}"
          role="button" tabindex="-1" title="Effacer">${SVG_POUBELLE}</span>` : ""}
      </button>`;
  }).join("");

  conteneur.querySelectorAll("[data-slot]").forEach((el) => {
    el.addEventListener("click", (ev) => {
      const eff = ev.target.closest("[data-effacer]");
      if (eff) { ev.stopPropagation(); effacer(Number(eff.dataset.effacer)); return; }
      choisir(Number(el.dataset.slot));
    });
  });
}
