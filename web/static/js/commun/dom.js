/* Accès au DOM et échappement de tout texte venu du disque ou du navigateur.
 * Module de la page (static/js/commun/dom.js). */

export const $ = (sel) => document.querySelector(sel);

// Tout ce qui vient du disque (noms de ROM, de dossiers) ou du navigateur
// (identifiants de manette) traverse ceci avant d'entrer dans du HTML.
export const h = (t) => String(t == null ? "" : t)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export const vue = $("#vue");
