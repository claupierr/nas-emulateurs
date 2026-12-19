/* Dessins SVG des consoles et icônes.
 * Module de la page (static/js/consoles/dessins.js).
 *
 * Une classe par matière (corps, creux, détail, touche, gâchette) : les couleurs viennent de la feuille de style,
 * déduites de --accent, la couleur de la console (catalogue du serveur). */

// Croix directionnelle centrée en (x, y) : demi-longueur t, épaisseur e.
function croix(x, y, t = 15, e = 10) {
  const b = t - e / 2;
  return `<path class="detail" d="M${x - e / 2} ${y - t}h${e}v${b}h${b}v${e}h-${b}v${b}h-${e}v-${b}h-${b}v-${e}h${b}z"/>`;
}

const rond = (classe, r, ...points) =>
  points.map(([x, y]) => `<circle class="${classe}" cx="${x}" cy="${y}" r="${r}"/>`).join("");

const boite = (classe, x, y, l, h, r, rotation = "") =>
  `<rect class="${classe}" x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}"${rotation && ` transform="rotate(${rotation})"`}/>`;

const trace = (classe, d) => `<path class="${classe}" d="${d}"/>`;

const FORMES = {
  nes: boite("corps", 56, 56, 208, 90, 7) + boite("creux", 66, 76, 188, 58, 4) + croix(96, 105)
    + boite("detail", 128, 106, 20, 8, 4) + boite("detail", 156, 106, 20, 8, 4)
    + rond("touche", 12, [202, 108], [232, 108]),
  snes: boite("gachette", 70, 50, 48, 22, 10) + boite("gachette", 202, 50, 48, 22, 10)
    + trace("corps", "M88 60H232a44 44 0 1 1-30 76H118A44 44 0 1 1 88 60z") + croix(88, 104)
    + boite("detail", 132, 108, 20, 7, 3.5, "-35 142 111") + boite("detail", 160, 108, 20, 7, 3.5, "-35 170 111")
    + rond("detail", 9, [232, 86], [214, 104]) + rond("touche", 9, [232, 122], [250, 104]),
  gb: trace("corps", "M122 14h76a10 10 0 0 1 10 10v134a28 28 0 0 1-28 28h-58a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10z")
    + boite("creux", 122, 25, 76, 64, 5) + boite("touche", 137, 33, 46, 46, 2) + croix(136, 121, 13, 9)
    + rond("touche", 8, [171, 127], [191, 117])
    + boite("detail", 140, 155, 16, 6, 3, "-25 148 158") + boite("detail", 160, 155, 16, 6, 3, "-25 168 158"),
  megadrive: trace("corps", "M88 58h144a44 44 0 0 1 44 44c0 32-18 48-36 48-16 0-26-14-44-14h-72c-18 0-28 14-44 14-18 0-36-16-36-48a44 44 0 0 1 44-44z")
    + rond("creux", 27, [90, 102]) + croix(90, 102) + boite("detail", 148, 80, 24, 8, 4)
    + rond("touche", 11, [196, 116], [221, 106], [246, 94]),
  n64: trace("corps", "M92 40h136c26 0 42 18 42 42l-8 70c-2 14-22 14-26 0l-10-38h-34l-14 52c-3 16-33 16-36 0l-14-52H94l-10 38c-4 14-24 14-26 0l-8-70c0-24 16-42 42-42z")
    + croix(90, 78, 14, 9) + rond("creux", 17, [160, 126]) + rond("detail", 8, [160, 126])
    + rond("touche", 6, [160, 72]) + rond("touche", 8, [206, 98], [190, 82])
    + rond("detail", 5.5, [232, 62], [232, 88], [219, 75], [245, 75]),
  neogeo: boite("corps", 52, 90, 216, 78, 10) + `<ellipse class="creux" cx="102" cy="126" rx="26" ry="18"/>`
    + boite("detail", 98, 62, 8, 64, 4) + rond("corps", 19, [102, 50])
    + rond("detail", 11, [158, 138], [182, 124]) + rond("touche", 11, [209, 118], [237, 120]),
};

export function art(cid) {
  return `<svg class="art" viewBox="0 0 320 200" aria-hidden="true">${FORMES[cid] || ""}</svg>`;
}

export const SVG_DISQUETTE = `<svg viewBox="0 0 24 24"><path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H6V5h9v4z"/></svg>`;

export const SVG_POUBELLE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`;
