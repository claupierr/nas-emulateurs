/* Cœurs d'émulation autorisés.
 * Module de la page (static/js/consoles/coeurs.js). */

// Le nom de cœur d'une sauvegarde ne doit pouvoir désigner que l'un des cœurs
// déclarés pour la console : il finit dans le chargeur d'EmulatorJS.
export function coeurAutorise(console, nom) {
  if (!nom) return null;
  const connus = [console.core_origine || console.core, ...(console.coeurs || [])];
  return connus.includes(nom) ? nom : null;
}
