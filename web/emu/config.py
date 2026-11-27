"""Chemins, environnement et limites.

L'environnement (fichier .env, chargé par systemd) est lu À L'IMPORT : un changement demande un redémarrage du
service, et les tests fixent EMU_* avant d'importer le serveur.
"""
from __future__ import annotations

import os
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent   # .../emulateurs/web
RACINE = BASE.parent                            # .../emulateurs
ROMS = Path(os.environ.get("EMU_ROMS", "/srv/data/Documents/Emulateurs"))
SAVES = Path(os.environ.get("EMU_SAVES", str(RACINE / "saves")))
CONFIG = Path(os.environ.get("EMU_CONFIG", str(RACINE / "config")))
NB_SLOTS = int(os.environ.get("EMU_SLOTS", "6"))
MAX_ETAT = 96 * 1024 * 1024        # garde-fou : un état n64 dépasse rarement 20 Mo
MAX_IMAGE = 4 * 1024 * 1024
MAX_CODES = 100                    # codes de triche par jeu
MAX_CODES_OCTETS = 64 * 1024
MAX_CONFIG = 512 * 1024            # réglages d'une console
DUREE_CACHE = 45                   # s : inventaire relu seul après un dépôt par Samba
CDN_DEFAUT = "https://cdn.emulatorjs.org/4.2.3/data/"   # version épinglée : EMULATEURS.md, section 6
