"""Validation des paramètres d'URL : erreurs HTTP 400 ou 404 avant tout accès au disque."""
from __future__ import annotations

import re

from fastapi import HTTPException

from .catalogue import PAR_ID
from .config import NB_SLOTS

RE_ID = re.compile(r"^[0-9a-f]{16}$")


def console_ou_404(cid: str) -> dict:
    c = PAR_ID.get(cid)
    if not c:
        raise HTTPException(404, "console inconnue")
    return c


def slot_ou_400(slot: int) -> int:
    if not 1 <= slot <= NB_SLOTS:
        raise HTTPException(400, "numéro d'emplacement hors bornes")
    return slot


def id_ou_400(jid: str) -> str:
    if not RE_ID.match(jid):
        raise HTTPException(400, "identifiant de jeu invalide")
    return jid
