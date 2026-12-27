"""« app.py --info » : contrôler l'inventaire sans navigateur."""
from __future__ import annotations

from .catalogue import CONSOLES
from .config import CONFIG, ROMS, SAVES
from .inventaire import dossiers_roms, lister_jeux


def afficher() -> None:
    print(f"ROM        : {ROMS}  ({'présent' if ROMS.is_dir() else 'ABSENT'})")
    print(f"Sauvegardes: {SAVES}")
    print(f"Config     : {CONFIG}")
    dossiers = dossiers_roms()
    for c in CONSOLES:
        d = dossiers.get(c["id"])
        n = len(lister_jeux(c["id"])) if d else 0
        print(f"  {c['nom']:<14} core {c['core']:<8} dossier {d.name if d else '— non trouvé —':<20} {n:>5} jeu(x)")
    inconnus = [d.name for d in sorted(ROMS.iterdir()) if d.is_dir() and d not in dossiers.values()] \
        if ROMS.is_dir() else []
    if inconnus:
        print("  Dossiers non reconnus :", ", ".join(inconnus))
        print("  (les associer dans config/dossiers.json, ex. {\"neogeo\": \"F-NEOGEO\"})")
