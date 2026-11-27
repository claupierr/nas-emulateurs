"""Codes de triche, propres à chaque jeu.

Rangés avec les sauvegardes du jeu (saves/<console>/<id>/codes.json), donc
dans le miroir du mardi. Chaque code garde son état activé ou désactivé, qui
est réappliqué au lancement suivant.
"""
from __future__ import annotations

import re
import time

from .fichiers import ecrire_json, iso, lire_json
from .sauvegardes import dossier_sauvegarde, ecrire_memo


def lire_codes(cid: str, jid: str) -> list:
    brut = lire_json(dossier_sauvegarde(cid, jid) / "codes.json", {})
    codes = brut.get("codes") if isinstance(brut, dict) else None
    return codes if isinstance(codes, list) else []


def nettoyer_code(entree) -> dict | None:
    """Un code reçu du navigateur : nom libre, code sans caractère de contrôle.
    Les espaces sont gardés (les codes GameShark N64 en contiennent)."""
    if not isinstance(entree, dict):
        return None
    nom = re.sub(r"[\x00-\x1f]", " ", str(entree.get("nom") or "")).strip()[:120]
    code = re.sub(r"[\x00-\x1f]+", "+", str(entree.get("code") or "")).strip(" +")[:1000]
    if not code:
        return None
    return {"nom": nom or code[:40], "code": code, "actif": bool(entree.get("actif"))}


def enregistrer_codes(cid: str, jeu: dict, liste: list) -> list:
    """Remplace la liste du jeu par les codes valides de « liste » (aucun : codes.json supprimé)."""
    codes = [c for c in (nettoyer_code(e) for e in liste) if c]
    p = dossier_sauvegarde(cid, jeu["id"]) / "codes.json"
    if codes:
        ecrire_json(p, {"codes": codes, "date": iso(time.time())})
        ecrire_memo(cid, jeu)
    elif p.is_file():
        p.unlink()
    return codes
