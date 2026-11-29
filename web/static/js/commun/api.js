/* Appels à l'API du serveur.
 * Module de la page (static/js/commun/api.js). */

export async function api(chemin, options = {}) {
  const r = await fetch(chemin, options);
  if (!r.ok) {
    let detail = r.statusText;
    try { detail = (await r.json()).detail || detail; } catch (e) { /* réponse non JSON */ }
    throw new Error(`${r.status} — ${detail}`);
  }
  const type = r.headers.get("content-type") || "";
  return type.includes("json") ? r.json() : r;
}

export async function verifier(r) {
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return r;
}
