/* Dates affichées.
 * Module de la page (static/js/commun/format.js). */

const dateFr = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

export const formatDate = (iso) => (iso ? dateFr.format(new Date(iso)) : "");
