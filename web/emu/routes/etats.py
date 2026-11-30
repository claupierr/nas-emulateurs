"""Emplacements : état d'une partie (lecture, écriture, suppression) et sa vignette."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse

from ..config import MAX_ETAT, MAX_IMAGE
from ..controles import console_ou_404, id_ou_400, slot_ou_400
from ..inventaire import jeu_ou_404
from ..sauvegardes import (dossier_sauvegarde, ecrire_etat, ecrire_vignette, etat_des_slots,
                           supprimer_etat)

routeur = APIRouter()


@routeur.api_route("/api/etat/{cid}/{jid}/{slot}", methods=["GET", "HEAD"])
def api_etat_lire(cid: str, jid: str, slot: int):
    console_ou_404(cid); id_ou_400(jid); slot_ou_400(slot)
    p = dossier_sauvegarde(cid, jid) / f"slot{slot}.state"
    if not p.is_file():
        raise HTTPException(404, "emplacement vide")
    return FileResponse(p, media_type="application/octet-stream",
                        headers={"Cache-Control": "no-store"})


@routeur.put("/api/etat/{cid}/{jid}/{slot}")
async def api_etat_ecrire(cid: str, jid: str, slot: int, request: Request, core: str = ""):
    """Un état n'est relisible que par le cœur qui l'a produit : on note lequel,
    pour pouvoir refuser un chargement incompatible plutôt que de planter."""
    c = console_ou_404(cid); slot_ou_400(slot)
    jeu = jeu_ou_404(cid, jid)
    donnees = await request.body()
    if not donnees:
        raise HTTPException(400, "contenu vide")
    if len(donnees) > MAX_ETAT:
        raise HTTPException(413, "état trop volumineux")
    ecrire_etat(c, jeu, slot, donnees, core)
    return {"ok": True, "slots": etat_des_slots(cid, jid)}


@routeur.delete("/api/etat/{cid}/{jid}/{slot}")
def api_etat_supprimer(cid: str, jid: str, slot: int):
    console_ou_404(cid); id_ou_400(jid); slot_ou_400(slot)
    jeu_ou_404(cid, jid)          # jeu inconnu : 404, et aucun dossier créé sous saves/ (D6)
    supprimer_etat(cid, jid, slot)
    return {"ok": True, "slots": etat_des_slots(cid, jid)}


@routeur.api_route("/api/image/{cid}/{jid}/{slot}", methods=["GET", "HEAD"])
def api_image_lire(cid: str, jid: str, slot: int):
    console_ou_404(cid); id_ou_400(jid); slot_ou_400(slot)
    p = dossier_sauvegarde(cid, jid) / f"slot{slot}.png"
    if not p.is_file():
        raise HTTPException(404, "pas de vignette")
    return FileResponse(p, media_type="image/png",
                        headers={"Cache-Control": "public, max-age=604800"})


@routeur.put("/api/image/{cid}/{jid}/{slot}")
async def api_image_ecrire(cid: str, jid: str, slot: int, request: Request):
    console_ou_404(cid); id_ou_400(jid); slot_ou_400(slot)
    jeu_ou_404(cid, jid)          # jeu inconnu : 404, et aucun dossier créé sous saves/ (D6)
    donnees = await request.body()
    if not donnees or len(donnees) > MAX_IMAGE:
        raise HTTPException(400, "vignette absente ou trop volumineuse")
    ecrire_vignette(cid, jid, slot, donnees)
    return {"ok": True}
