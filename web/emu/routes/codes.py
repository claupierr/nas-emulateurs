"""Codes de triche d'un jeu : lecture, remplacement de la liste."""
from __future__ import annotations

import json

from fastapi import APIRouter, HTTPException, Request

from ..codes import enregistrer_codes, lire_codes
from ..config import MAX_CODES, MAX_CODES_OCTETS
from ..controles import console_ou_404, id_ou_400
from ..inventaire import jeu_ou_404

routeur = APIRouter()


@routeur.get("/api/codes/{cid}/{jid}")
def api_codes_lire(cid: str, jid: str):
    console_ou_404(cid); id_ou_400(jid)
    return {"codes": lire_codes(cid, jid)}


@routeur.put("/api/codes/{cid}/{jid}")
async def api_codes_ecrire(cid: str, jid: str, request: Request):
    """Remplace la liste complète des codes du jeu (liste vide = tout effacer)."""
    console_ou_404(cid)
    jeu = jeu_ou_404(cid, jid)
    brut = await request.body()
    if len(brut) > MAX_CODES_OCTETS:
        raise HTTPException(413, "liste de codes trop volumineuse")
    try:
        recu = json.loads(brut)
    except ValueError:
        raise HTTPException(400, "JSON invalide")
    liste = recu.get("codes") if isinstance(recu, dict) else None
    if not isinstance(liste, list) or len(liste) > MAX_CODES:
        raise HTTPException(400, f"liste de {MAX_CODES} codes au plus attendue")
    codes = enregistrer_codes(cid, jeu, liste)
    return {"ok": True, "codes": codes}
