"""La page unique, versionnée par la date du statique le plus récent, et le gestionnaire des 404."""
from __future__ import annotations

import time

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse, JSONResponse

from ..config import BASE

routeur = APIRouter()

_version: list = [0.0, ""]


def version_statique() -> str:
    """Horodatage du fichier statique le plus récent : les URL changent, le
    navigateur recharge seul (même principe que traitement_medias)."""
    if _version[1] and time.time() - _version[0] < 10:
        return _version[1]
    recent = 0.0
    for p in (BASE / "static").rglob("*"):
        if p.is_file() and "emulatorjs" not in p.parts:
            recent = max(recent, p.stat().st_mtime)
    recent = max(recent, (BASE / "index.html").stat().st_mtime)
    _version[0], _version[1] = time.time(), str(int(recent))
    return _version[1]


@routeur.get("/", response_class=HTMLResponse)
def page_accueil():
    html = (BASE / "index.html").read_text(encoding="utf-8")
    html = html.replace("{{V}}", version_statique())
    return HTMLResponse(html, headers={"Cache-Control": "no-store"})


def page_404(request: Request, exc):
    """Toute adresse inconnue hors /api et /static reçoit la page (routage côté navigateur), sauf un nom de fichier
    (point dans le dernier segment : /favicon.ico, /neogeo.7z quand neogeo.zip est retenu), qui reçoit un vrai 404 (D7).
    Une 404 levée avec un motif (« jeu introuvable », « emplacement vide »…) le garde dans « detail », que la page
    affiche (D4)."""
    chemin = request.url.path
    fichier = "." in chemin.rstrip("/").rsplit("/", 1)[-1]
    if chemin.startswith(("/api/", "/static/")) or fichier:
        corps = {"erreur": "introuvable"}
        motif = getattr(exc, "detail", None)
        if isinstance(motif, str) and motif not in ("Not Found", "introuvable"):
            corps["detail"] = motif
        return JSONResponse(corps, status_code=404)
    return page_accueil()
