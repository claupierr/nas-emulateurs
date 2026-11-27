"""Fichiers servis au lecteur EmulatorJS : la ROM d'un jeu, et le BIOS à la racine.

Deux routeurs : « routeur » (ROM) est inclus avec l'API ; « routeur_racine » (BIOS) doit être inclus EN DERNIER,
après le montage de /static et la page, car /{nom} capturerait sinon toute adresse d'un seul segment.
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from ..catalogue import CONSOLES
from ..controles import console_ou_404
from ..inventaire import chemin_rom, fichier_bios, jeu_ou_404

routeur = APIRouter()
routeur_racine = APIRouter()


@routeur.api_route("/api/rom/{cid}/{jid}", methods=["GET", "HEAD"])
@routeur.api_route("/api/rom/{cid}/{jid}/{nom}", methods=["GET", "HEAD"])
def api_rom(cid: str, jid: str, nom: str = ""):
    """Sert la ROM au lecteur.

    HEAD est indispensable : EmulatorJS interroge d'abord la taille du fichier,
    et un 405 fait échouer tout le chargement. Le segment « nom » ne sert qu'à
    terminer l'URL par le vrai nom de fichier : les cœurs arcade (FBNeo, MAME)
    identifient le jeu par ce nom — « mslug.zip » et rien d'autre."""
    console_ou_404(cid)
    jeu = jeu_ou_404(cid, jid)
    p = chemin_rom(cid, jeu)
    return FileResponse(p, media_type="application/octet-stream", filename=p.name,
                        headers={"Cache-Control": "public, max-age=86400"})


@routeur_racine.api_route("/{nom}", methods=["GET", "HEAD"])
def api_bios_racine(nom: str):
    """Sert un fichier système à la racine, sous son vrai nom.

    EmulatorJS, quand on lui interdit de décompresser le BIOS, l'écrit dans son
    système de fichiers sous le chemin de l'URL : seule une URL réduite à
    « neogeo.zip » produit le fichier que FBNeo cherche. Déclarée en dernier,
    cette route ne masque ni la page ni /api ni /static."""
    for c in CONSOLES:
        p = fichier_bios(c["id"])
        if p and p.name == nom:
            return FileResponse(p, media_type="application/octet-stream", filename=p.name)
    raise HTTPException(404, "introuvable")
