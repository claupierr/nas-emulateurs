"""Réglages par console (manettes, raccourcis, cœur, options de l'émulateur) et réglages communs."""
from __future__ import annotations

from .catalogue import PAR_ID, RACCOURCIS_DEFAUT, coeurs_connus
from .config import CDN_DEFAUT, CONFIG
from .fichiers import ecrire_json, lire_json

CLES_CONFIG = ("controls", "options", "volume", "manettes", "raccourcis", "core")


def lire_config(cid: str) -> dict:
    """Réglages d'une console : d'origine, puis ce que l'utilisateur a enregistré."""
    c = PAR_ID[cid]
    enregistre = lire_json(CONFIG / f"{cid}.json", {})
    if not isinstance(enregistre, dict):
        enregistre = {}
    options = dict(c.get("options", {}))
    options.update(enregistre.get("options") or {})
    raccourcis = {k: dict(v) for k, v in RACCOURCIS_DEFAUT.items()}
    for k, v in (enregistre.get("raccourcis") or {}).items():
        if k in raccourcis and isinstance(v, dict):
            raccourcis[k].update(v)
    return {
        "controls": enregistre.get("controls"),
        "options": options,
        "volume": enregistre.get("volume", 0.5),
        # quel périphérique pilote quel joueur : "<id>_<index>" ou "" (ordre par défaut)
        "manettes": enregistre.get("manettes") or ["", "", "", ""],
        # cœur d'émulation : vide = celui d'origine ; un nom inconnu est écarté,
        # car il finirait dans le chargeur d'EmulatorJS
        "core": enregistre.get("core") if enregistre.get("core") in coeurs_connus(c) else "",
        "raccourcis": raccourcis,
        "personnalise": bool(enregistre),
    }


def enregistrer_config(cid: str, recu: dict) -> None:
    """Fusionne les clés connues de « recu » dans les réglages actuels, puis les écrit."""
    config = lire_config(cid)
    for cle in CLES_CONFIG:
        if cle in recu:
            config[cle] = recu[cle]
    ecrire_json(CONFIG / f"{cid}.json", {k: config[k] for k in CLES_CONFIG})


def effacer_config(cid: str) -> None:
    p = CONFIG / f"{cid}.json"
    if p.is_file():
        p.unlink()


def lire_reglages() -> dict:
    """Réglages communs à toutes les consoles."""
    base = {
        # source des fichiers d'EmulatorJS (CDN ou copie locale)
        "emulatorjs": CDN_DEFAUT,
        # combinaison de repli, utilisée tant qu'aucun bouton n'est affecté aux
        # raccourcis dans le menu d'une console : Select + L1 / R1 / Start
        "manette": {"modificateur": 8, "sauver": 4, "charger": 5, "menu": 9},
    }
    perso = lire_json(CONFIG / "reglages.json", {})
    if isinstance(perso, dict):
        base.update(perso)
    base["emulatorjs"] = base.get("emulatorjs") or CDN_DEFAUT   # jamais vide
    return base
