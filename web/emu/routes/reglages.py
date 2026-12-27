"""Réglages par console (manettes + options de l'émulateur) et réglages communs."""
from __future__ import annotations

import json

from fastapi import APIRouter, HTTPException, Request

from ..catalogue import coeurs_connus
from ..config import MAX_CONFIG
from ..controles import console_ou_404
from ..reglages import effacer_config, enregistrer_config, erreur_config, lire_config, lire_reglages

routeur = APIRouter()


@routeur.get("/api/config/{cid}")
def api_config_lire(cid: str):
    console_ou_404(cid)
    return lire_config(cid)


@routeur.put("/api/config/{cid}")
async def api_config_ecrire(cid: str, request: Request):
    c = console_ou_404(cid)
    brut = await request.body()
    if len(brut) > MAX_CONFIG:
        raise HTTPException(413, "réglages trop volumineux")
    try:
        recu = json.loads(brut)
    except ValueError:
        raise HTTPException(400, "JSON invalide")
    if not isinstance(recu, dict):
        raise HTTPException(400, "objet attendu")
    motif = erreur_config(recu)
    if motif:
        raise HTTPException(422, f"réglages refusés : {motif}")
    if recu.get("core") and recu["core"] not in coeurs_connus(c):
        raise HTTPException(400, "cœur inconnu pour cette console")
    enregistrer_config(cid, recu)
    return {"ok": True}


@routeur.delete("/api/config/{cid}")
def api_config_effacer(cid: str):
    """Retour aux réglages d'origine de la console (manettes et options)."""
    console_ou_404(cid)
    effacer_config(cid)
    return lire_config(cid)


@routeur.get("/api/reglages")
def api_reglages_lire():
    return lire_reglages()
