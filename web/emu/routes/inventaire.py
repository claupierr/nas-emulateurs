"""Santé du service et inventaire : consoles, jeux d'une console, fiche d'un jeu."""
from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import Response

from ..catalogue import CONSOLES
from ..codes import lire_codes
from ..config import MAX_CODES, ROMS
from ..controles import console_ou_404
from ..inventaire import decrire_console, fichier_bios, jeu_ou_404, lister_jeux
from ..reglages import lire_config, lire_reglages
from ..sauvegardes import etat_des_slots, resume_sauvegardes

routeur = APIRouter()


@routeur.get("/sante")
def sante():
    return Response("ok", media_type="text/plain")


@routeur.get("/api/consoles")
def api_consoles():
    sortie = []
    for c in CONSOLES:
        console = decrire_console(c)
        console["jeux"] = len(lister_jeux(c["id"])) if console["dossier"] else 0
        sortie.append(console)
    return {"consoles": sortie, "racine": str(ROMS)}


@routeur.get("/api/consoles/{cid}/jeux")
def api_jeux(cid: str):
    c = console_ou_404(cid)
    resume = resume_sauvegardes(cid)
    jeux = []
    for j in lister_jeux(cid):
        r = resume.get(j["id"], {})
        jeux.append({**j, "sauvegardes": r.get("sauvegardes", 0), "vignette": r.get("vignette")})
    return {"console": decrire_console(c, lire_config(cid)), "jeux": jeux}


@routeur.get("/api/jeux/{cid}/{jid}")
def api_jeu(cid: str, jid: str):
    c = console_ou_404(cid)
    jeu = jeu_ou_404(cid, jid)
    bios = fichier_bios(cid)
    config = lire_config(cid)
    return {
        "jeu": jeu,
        "slots": etat_des_slots(cid, jid),
        "console": {**decrire_console(c, config), "scheme": c["scheme"],
                    "bios": bios.name if bios else ""},
        "config": config,
        "codes": lire_codes(cid, jid),
        "reglages": lire_reglages(),
        "limites": {"codes": MAX_CODES},     # la page refuse d'elle-même un code de trop
    }
