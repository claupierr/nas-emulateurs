"""Lecture et écriture sur le disque (écritures atomiques), dates."""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path


def lire_json(chemin: Path, defaut):
    """Fichier absent : valeur par défaut, en silence. Fichier illisible ou JSON
    abîmé : valeur par défaut aussi, mais signalé dans le journal du service."""
    try:
        return json.loads(chemin.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return defaut
    except (OSError, ValueError) as e:
        print(f"{chemin} ignoré : {type(e).__name__} : {e}", file=sys.stderr, flush=True)
        return defaut


def ecrire_json(chemin: Path, contenu) -> None:
    """Écriture atomique : fichier temporaire puis renommage."""
    chemin.parent.mkdir(parents=True, exist_ok=True)
    tmp = chemin.with_suffix(chemin.suffix + ".tmp")
    tmp.write_text(json.dumps(contenu, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, chemin)


def ecrire_binaire(chemin: Path, donnees: bytes) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    tmp = chemin.with_suffix(chemin.suffix + ".tmp")
    tmp.write_bytes(donnees)
    os.replace(tmp, chemin)


def dans(chemin: Path, racine: Path) -> bool:
    """Le chemin résolu reste-t-il sous la racine ? (Une simple comparaison de
    préfixes accepterait « /racine-bis » pour « /racine ».)"""
    return chemin.resolve().is_relative_to(racine.resolve())


def iso(horodatage: float) -> str:
    return datetime.fromtimestamp(horodatage, tz=timezone.utc).astimezone().isoformat(timespec="seconds")
