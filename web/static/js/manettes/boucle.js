/* Détection des manettes à la demande et boucle de lecture (seulement si une est connue) :
 * crochet du lecteur, témoin et capture du mappage, navigation dans les menus.
 * Module de la page (static/js/manettes/boucle.js). */

import { $ } from "../commun/dom.js";
import { crochets, etat } from "../commun/etat.js";
import { message } from "../commun/messages.js";
import { AXES_PAD, BOUTONS_PAD } from "../consoles/touches.js";
import { affecter, mappageAffiche, zoneMappage } from "../mappage/capture.js";
import { dessinerMappage } from "../mappage/tableau.js";
import { deplacer, focusPremier } from "../navigation/focus.js";
import { retourArriere } from "../navigation/retour.js";
import { ZONE_MORTE, appuiUnique, appuye, axes, pad, padsConnus } from "./lecture.js";

// Les manettes ne sont PLUS scrutées en permanence : la liste n'est établie
// qu'à la demande (bouton de rafraîchissement), au chargement de la page, et
// sur les événements du navigateur. Tant qu'aucune manette n'est connue, la
// boucle de lecture ne tourne pas du tout.
export function rafraichirManettes(silencieux) {
  const pads = [...navigator.getGamepads()].filter(Boolean);
  etat.manettes = pads.map((p) => ({ index: p.index, id: p.id }));
  pad.repos.clear();
  majPastille();
  if (!etat.manettes.length && etat.surPad) etat.surPad([]);   // relâcher les entrées
  demarrerBoucle();
  if (!silencieux) {
    message(etat.manettes.length
      ? `${etat.manettes.length} manette${etat.manettes.length > 1 ? "s" : ""} détectée${etat.manettes.length > 1 ? "s" : ""}`
      : "Aucune manette détectée — appuyez sur un bouton puis réessayez");
  }
  if (mappageAffiche() && etat.console) {
    dessinerMappage(etat.console.id, etat.mapJoueur || 0, zoneMappage());
  }
}

function majPastille() {
  const n = etat.manettes.length;
  $("#manettes").textContent = n ? `⟳ ${n} manette${n > 1 ? "s" : ""}` : "⟳ manettes";
  $("#manettes").title = etat.manettes.map((m) => m.id).join("\n")
    || "aucune manette connue — cliquer pour chercher";
}

function demarrerBoucle() {
  if (pad.anim || !etat.manettes.length) return;
  pad.anim = requestAnimationFrame(boucle);
}

function boucle() {
  pad.anim = null;
  try { tourDeBoucle(); } catch (e) { console.warn("boucle manette", e); }
  if (etat.manettes.length) pad.anim = requestAnimationFrame(boucle);
}

function tourDeBoucle() {
  const pads = padsConnus();
  if (etat.surPad) etat.surPad(pads);
  if (!pads.length) return;
  if (mappageAffiche()) temoinManette(pads);
  if (etat.capture) { capturerPad(pads); return; }
  const menuVisible = !etat.enJeu || !$("#mappage").hidden || !$("#confirmation").hidden
    || !$("#dialogue").hidden || !$("#surimpression").hidden;
  if (menuVisible) naviguerAvecPad(pads);
}

function naviguerAvecPad(pads) {
  const maintenant = performance.now();
  let dx = 0, dy = 0, valider = false, retour = false;
  for (const p of pads) {
    const [ax, ay] = axes(p);
    if (p.buttons[14]?.pressed || ax < -ZONE_MORTE) dx = -1;
    if (p.buttons[15]?.pressed || ax > ZONE_MORTE) dx = 1;
    if (p.buttons[12]?.pressed || ay < -ZONE_MORTE) dy = -1;
    if (p.buttons[13]?.pressed || ay > ZONE_MORTE) dy = 1;
    if (p.buttons[0]?.pressed || p.buttons[9]?.pressed) valider = true;
    if (p.buttons[1]?.pressed) retour = true;
  }
  if (pad.verrou && maintenant < pad.verrou) return;   // sortie de capture
  if (dx || dy) {
    // Garde-fou : une direction maintenue plus de 25 crans est tenue pour
    // bloquée (stick usé, adaptateur bavard) et ignorée jusqu'au retour au repos.
    if (pad.repetitions > 25) return;
    if (maintenant - pad.dernierMouvement > (pad.repete ? 140 : 340)) {
      pad.dernierMouvement = maintenant; pad.repete = true; pad.repetitions++;
      deplacer(dx, dy);
    }
  } else { pad.repete = false; pad.dernierMouvement = 0; pad.repetitions = 0; }

  appuiUnique("valider", valider, () => {
    const el = document.activeElement;
    if (el && el.classList.contains("nav")) el.click(); else focusPremier();
  });
  appuiUnique("retour", retour, retourArriere);
}

// Lecture d'un bouton ou d'une direction de manette pour la page de mappage.
function capturerPad(pads) {
  const c = etat.capture;
  if (c.colonne !== "value2") return;
  if (c.attente) {
    // Enchaînement : on attend le retour au repos (boutons relâchés, axes
    // revenus), puis on relève une nouvelle référence au tour suivant.
    if (manettesAuRepos(pads, c.repos)) c.attente = false;
    return;
  }
  if (!c.base) {
    c.base = pads.map((p) => ({
      index: p.index,
      boutons: p.buttons.map(appuye),
      axes: [...p.axes],
    }));
    return;
  }
  for (const p of pads) {
    const ref = c.base.find((r) => r.index === p.index);
    if (!ref) continue;
    for (let i = 0; i < p.buttons.length; i++) {
      if (appuye(p.buttons[i]) && !ref.boutons[i]) {
        affecter(BOUTONS_PAD[i] !== undefined ? BOUTONS_PAD[i] : `GAMEPAD_${i}`);
        return;
      }
    }
    for (let i = 0; i < p.axes.length; i++) {
      const ecart = p.axes[i] - (ref.axes[i] || 0);
      if (Math.abs(ecart) > ZONE_MORTE) {
        const nom = AXES_PAD[i] !== undefined ? AXES_PAD[i] : `EXTRA_STICK_${i}`;
        affecter(`${nom}:${ecart > 0 ? "+1" : "-1"}`);
        return;
      }
    }
  }
}

function manettesAuRepos(pads, repos) {
  return pads.every((p) => {
    const ref = repos.find((r) => r.index === p.index);
    if (!ref) return true;
    return p.buttons.every((b, i) => !appuye(b) || ref.boutons[i])
      && p.axes.every((a, i) => Math.abs(a - (ref.axes[i] || 0)) < ZONE_MORTE / 2);
  });
}

// Identification : le témoin s'allume quand le périphérique choisi pour le
// joueur affiché envoie quelque chose. Indispensable quand deux manettes
// portent le même nom.
function temoinManette(pads) {
  const temoin = zoneMappage().querySelector("#temoin");
  if (!temoin) return;
  const choix = (etat.manettesJoueurs || [])[etat.mapJoueur] || "";
  let periph = null;
  if (choix && choix !== "none") periph = pads.find((p) => `${p.id}_${p.index}` === choix) || null;
  else if (!choix) periph = pads[etat.mapJoueur] || null;

  let actif = false;
  if (periph) {
    actif = periph.buttons.some(appuye);
    if (!actif) {
      const [ax, ay] = axes(periph);
      actif = Math.abs(ax) > ZONE_MORTE || Math.abs(ay) > ZONE_MORTE;
    }
  }
  temoin.classList.toggle("allume", actif);
  temoin.textContent = !periph ? (choix === "none" ? "joueur désactivé" : "aucun périphérique pour ce joueur")
    : (actif ? "périphérique actif — c'est celui-là" : "appuyez sur un bouton pour identifier le périphérique");
}

export function initManettes() {
  crochets.rafraichirManettes = rafraichirManettes;
  // Branchement et débranchement sont des événements, pas de la scrutation :
  // on en profite pour tenir la liste à jour sans rien coûter.
  window.addEventListener("gamepadconnected", () => { rafraichirManettes(true); message("Manette connectée"); });

  window.addEventListener("gamepaddisconnected", () => rafraichirManettes(true));

  $("#manettes").addEventListener("click", () => rafraichirManettes(false));
}
