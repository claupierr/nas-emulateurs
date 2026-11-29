#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Site émulateur du serveur « nas » — moteur (backend), point d'entrée.

Emplacement prévu : /srv/data/server/emulateurs/web/app.py
Lancé par /etc/systemd/system/emulateurs-web.service (uvicorn app:app, port 8097).

Rôles :
  - inventorier les ROM par console dans /srv/data/Documents/Emulateurs ;
  - servir les ROM au lecteur EmulatorJS (navigateur) ;
  - stocker les sauvegardes d'état (slots) et leurs vignettes côté serveur,
    donc dans le miroir du mardi ;
  - garder un réglage de manettes et d'options DIFFÉRENT pour chaque console.

Rien n'est écrit dans /srv/data/Documents : les ROM sont ouvertes en lecture seule.
Le code est rangé par fonction dans le paquet emu/ (voir emu/__init__.py) ; ce
fichier ne fait qu'assembler l'application, dans un ordre qui compte.
"""
from __future__ import annotations

import os
import sys

from fastapi import FastAPI

from emu.config import BASE
from emu.routes import codes, etats, fichiers, inventaire, page, reglages
from emu.statiques import StatiquesRevalides

app = FastAPI(title="Émulateur nas", docs_url=None, redoc_url=None)

# ⚠️ Ordre d'inclusion = ordre de recherche des routes (et de /openapi.json).
# La route du BIOS à la racine (/{nom}) vient EN DERNIER : avant la page ou le
# montage de /static, elle capturerait leurs adresses.
app.include_router(inventaire.routeur)        # /sante, /api/consoles, /api/jeux
app.include_router(fichiers.routeur)          # /api/rom
app.include_router(etats.routeur)             # /api/etat, /api/image
app.include_router(codes.routeur)             # /api/codes
app.include_router(reglages.routeur)          # /api/config, /api/reglages
app.mount("/static", StatiquesRevalides(directory=str(BASE / "static")), name="static")   # js/ : no-cache
app.include_router(page.routeur)              # /
app.include_router(fichiers.routeur_racine)   # /{nom} : en dernier
app.add_exception_handler(404, page.page_404)


def main() -> None:
    if "--info" in sys.argv:
        from emu.info import afficher
        afficher()
        return
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("EMU_PORT", "8097")))


if __name__ == "__main__":
    main()
