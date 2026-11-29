/* Rôles des boutons par console, raccourcis du tableau, illustrations des manettes.
 * Module de la page (static/js/consoles/roles.js). */

// Rôles affichés, par console. Les noms des boutons sont ceux de la console
// d'origine ; leur correspondance exacte dépend du cœur d'émulation.
const CROIX = [[4, "Haut"], [5, "Bas"], [6, "Gauche"], [7, "Droite"]];

export const ROLES = {
  nes: [...CROIX, [0, "B"], [8, "A"], [2, "Select"], [3, "Start"]],
  gb: [...CROIX, [0, "B"], [8, "A"], [2, "Select"], [3, "Start"]],
  snes: [...CROIX, [0, "B"], [8, "A"], [1, "Y"], [9, "X"], [10, "L"], [11, "R"],
    [2, "Select"], [3, "Start"]],
  megadrive: [...CROIX, [1, "A"], [0, "B"], [8, "C"], [9, "X"], [10, "Y"], [11, "Z"],
    [2, "Mode"], [3, "Start"]],
  n64: [...CROIX, [8, "A"], [0, "B"], [12, "Z"], [10, "L"], [11, "R"], [3, "Start"],
    [19, "Stick haut"], [18, "Stick bas"], [17, "Stick gauche"], [16, "Stick droite"],
    [23, "C haut"], [22, "C bas"], [21, "C gauche"], [20, "C droite"]],
  neogeo: [...CROIX, [0, "A"], [8, "B"], [1, "C"], [9, "D"], [2, "Select / pièce"],
    [3, "Start"]],
};

// Deux entrées en bas du tableau, communes aux quatre joueurs (le menu reste
// sur Échap, sur la combinaison manette de repli, ou sur la souris).
export const RACCOURCIS = [["sauver", "Sauvegarde rapide"], ["charger", "Chargement rapide"]];

// Illustrations des manettes, dans static/img/ (le nom de fichier ne suit pas
// l'identifiant de console : la Game Boy est illustrée par une Game Boy Advance).
export const IMAGES = {
  nes: "NES.jpg", snes: "SNES.jpg", gb: "GBA.jpg",
  megadrive: "MegaDrive.jpg", n64: "N64.jpg", neogeo: "NEOGEO.jpg",
};
