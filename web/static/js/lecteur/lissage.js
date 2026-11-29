/* Lissage de l'image (shader SABR ou aucun).
 * Module de la page (static/js/lecteur/lissage.js). */

import { $ } from "../commun/dom.js";
import { message } from "../commun/messages.js";
import { emu } from "./emulatorjs.js";

// Lissage : bascule entre le shader SABR et aucun shader. Le réglage est
// enregistré avec les autres options de la console en reprenant la partie.
function lissageActif() {
  try { return emu().getSettingValue("shader") === "sabr"; } catch (e) { return false; }
}

export function majLissage() {
  const bouton = $("#btn-lissage");
  if (bouton) bouton.textContent = lissageActif() ? "Désactiver le lissage" : "Activer le lissage";
}

export function initLissage() {
  $("#btn-lissage").addEventListener("click", () => {
    const e = emu();
    if (!e || typeof e.changeSettingOption !== "function") {
      message("Réglage d'image indisponible", true);
      return;
    }
    const vise = lissageActif() ? "disabled" : "sabr";
    try {
      e.changeSettingOption("shader", vise);
      majLissage();
      message(vise === "sabr" ? "Lissage activé (SABR)" : "Lissage désactivé");
    } catch (err) { message(`Lissage impossible : ${err.message}`, true); }
  });
}
