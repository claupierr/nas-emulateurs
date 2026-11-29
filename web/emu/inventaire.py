"""Inventaire des ROM : dossier de chaque console, liste des jeux, fichiers à servir.

Rien n'est jamais écrit dans les dossiers de ROM : ils sont seulement parcourus et lus.
"""
from __future__ import annotations

import hashlib
import os
import re
import time
from pathlib import Path

from fastapi import HTTPException

from .catalogue import CONSOLES, PAR_ID, noms_systeme
from .config import CONFIG, DUREE_CACHE, ROMS
from .controles import console_ou_404, id_ou_400
from .fichiers import dans, lire_json


def normaliser(nom: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", nom.upper())


def jetons(nom: str) -> set:
    return {m for m in re.split(r"[^A-Za-z0-9]+", nom.upper()) if m}


def titre_lisible(nom_fichier: str) -> str:
    """« Super_Mario_World (Europe) [!].sfc » → « Super Mario World (Europe) »."""
    t = Path(nom_fichier).stem
    t = re.sub(r"\[[^\]]*\]", " ", t)
    t = t.replace("_", " ").replace(".", " ")
    return re.sub(r"\s+", " ", t).strip()


def cle_tri(titre: str) -> str:
    t = titre.lower()
    for article in ("the ", "le ", "la ", "les ", "a ", "an "):
        if t.startswith(article):
            t = t[len(article):]
    return t


def racine_console(cid: str):
    """Dossier imposé pour une console, par l'environnement (fichier .env, lu au
    démarrage du service) : EMU_ROMS_NES, EMU_ROMS_SNES, EMU_ROMS_GB,
    EMU_ROMS_MEGADRIVE, EMU_ROMS_N64, EMU_ROMS_NEOGEO. Chemin absolu, ou nom d'un
    sous-dossier de EMU_ROMS. Vide ou absent : reconnaissance automatique."""
    valeur = (os.environ.get(f"EMU_ROMS_{cid.upper()}") or "").strip().strip('"')
    if not valeur:
        return None
    p = Path(valeur)
    if not p.is_absolute():
        p = ROMS / valeur
    return p if p.is_dir() else None


_cache_dossiers: list = [0.0, {}]


def dossiers_roms() -> dict:
    """Associe chaque console à son sous-dossier de /srv/data/Documents/Emulateurs.

    La reconnaissance est automatique (A-NES, D-SNES, Mega Drive…). Elle peut être
    forcée par config/dossiers.json, par exemple : {"neogeo": "F-NEOGEO"}.
    Résultat gardé DUREE_CACHE secondes : chaque requête en a besoin, parfois
    plusieurs fois, et la recherche parcourt le dossier des ROM.
    """
    if time.time() - _cache_dossiers[0] < DUREE_CACHE:
        return _cache_dossiers[1]
    forces = lire_json(CONFIG / "dossiers.json", {})
    trouves: dict = {}
    sous = (sorted((d for d in ROMS.iterdir() if d.is_dir()), key=lambda d: d.name)
            if ROMS.is_dir() else [])
    for c in CONSOLES:
        cid = c["id"]
        # priorité : variable d'environnement, puis config/dossiers.json, puis le nom
        impose = racine_console(cid)
        if impose:
            trouves[cid] = impose
            continue
        if cid in forces:
            p = (ROMS / str(forces[cid])).resolve()
            # un « .. » glissé dans le fichier ne doit pas faire sortir de la racine
            if p.is_dir() and dans(p, ROMS):
                trouves[cid] = p
            continue
        for d in sous:
            if d in trouves.values():
                continue
            if (jetons(d.name) & c["jetons"]) or any(m in normaliser(d.name) for m in c["motifs"]):
                trouves[cid] = d
                break
    _cache_dossiers[0], _cache_dossiers[1] = time.time(), trouves
    return trouves


_cache_jeux: dict = {}


def inventaire(cid: str) -> tuple:
    """Liste triée des ROM d'une console, et index de cette liste par identifiant.

    Cache de DUREE_CACHE secondes : le disque est relu tout seul peu après l'ajout
    d'un fichier par Samba, sans que l'utilisateur ait à demander quoi que ce soit."""
    c = console_ou_404(cid)
    dossier = dossiers_roms().get(cid)
    cle = (cid, str(dossier))
    vieux = _cache_jeux.get(cle)
    if vieux and time.time() - vieux[0] < DUREE_CACHE:
        return vieux[1], vieux[2]

    jeux = []
    if dossier and dossier.is_dir():
        exclus = noms_systeme(c)
        for f in sorted(dossier.rglob("*")):
            if not f.is_file() or f.name.startswith("."):
                continue
            if f.suffix.lower() not in c["ext"] or f.name.lower() in exclus:
                continue
            rel = f.relative_to(dossier).as_posix()
            titre = titre_lisible(f.name)
            jeux.append({
                "id": hashlib.sha1(rel.encode("utf-8")).hexdigest()[:16],
                "fichier": rel,
                "titre": titre,
                "taille": f.stat().st_size,
            })
    jeux.sort(key=lambda j: cle_tri(j["titre"]))
    index = {j["id"]: j for j in jeux}
    _cache_jeux[cle] = (time.time(), jeux, index)
    return jeux, index


def vider_caches() -> None:
    """Oublie les deux caches (tests ; le service, lui, attend DUREE_CACHE)."""
    _cache_dossiers[0], _cache_dossiers[1] = 0.0, {}
    _cache_jeux.clear()


def lister_jeux(cid: str) -> list:
    return inventaire(cid)[0]


def jeu_ou_404(cid: str, jid: str) -> dict:
    id_ou_400(jid)
    jeu = inventaire(cid)[1].get(jid)
    if not jeu:
        raise HTTPException(404, "jeu introuvable")
    return jeu


def chemin_rom(cid: str, jeu: dict) -> Path:
    dossier = dossiers_roms().get(cid)
    if not dossier:
        raise HTTPException(404, "dossier de ROM introuvable")
    p = (dossier / jeu["fichier"]).resolve()
    if not dans(p, dossier) or not p.is_file():
        raise HTTPException(404, "fichier introuvable")
    return p


def fichier_bios(cid: str):
    """BIOS éventuel de la console (neogeo.zip pour le cœur arcade), cherché à
    côté des jeux dans l'ordre de préférence de la clé « bios »."""
    c = PAR_ID.get(cid)
    d = dossiers_roms().get(cid)
    if not c or not d:
        return None
    for nom in c.get("bios", []):
        p = d / nom
        if p.is_file():
            return p
    return None


def decrire_console(c: dict, config: dict | None = None) -> dict:
    """Ce que le navigateur sait d'une console ; avec ses réglages, le cœur
    choisi et la liste des variantes en plus."""
    d = dossiers_roms().get(c["id"])
    sortie = {"id": c["id"], "nom": c["nom"], "constructeur": c["constructeur"],
              "couleur": c["couleur"], "dossier": d.name if d else None,
              "roles": c["roles"], "manette": c["manette"], "formats_codes": c["formats_codes"]}
    if config is not None:
        sortie.update(core=config["core"] or c["core"], core_origine=c["core"],
                      coeurs=c.get("coeurs", []))
    return sortie
