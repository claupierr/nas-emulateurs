"""Emplacements de sauvegarde : saves/<console>/<id jeu>/slot<n>.state, .png, .json et jeu.txt."""
from __future__ import annotations

import re
import sys
import time
from pathlib import Path

from .catalogue import coeurs_connus
from .config import NB_SLOTS, SAVES
from .fichiers import ecrire_binaire, ecrire_json, iso, lire_json

RE_FICHIER_SLOT = re.compile(r"^slot(\d+)\.(state|png)$")


def dossier_sauvegarde(cid: str, jid: str) -> Path:
    return SAVES / cid / jid


def ecrire_memo(cid: str, jeu: dict) -> None:
    """jeu.txt : mémo lisible dans la sauvegarde hebdomadaire (console, chemin
    relatif et nom de la ROM), l'identifiant du dossier n'étant qu'un condensé."""
    (dossier_sauvegarde(cid, jeu["id"]) / "jeu.txt").write_text(
        f"{cid}\n{jeu['fichier']}\n{jeu['titre']}\n", encoding="utf-8")


def etat_des_slots(cid: str, jid: str) -> list:
    d = dossier_sauvegarde(cid, jid)
    slots = []
    for n in range(1, NB_SLOTS + 1):
        etat = d / f"slot{n}.state"
        image = d / f"slot{n}.png"
        try:
            st = etat.stat()
            vignette = (f"/api/image/{cid}/{jid}/{n}?v={int(image.stat().st_mtime)}"
                        if image.is_file() else None)
            meta = lire_json(d / f"slot{n}.json", {})
            slots.append({"slot": n, "vide": False, "date": iso(st.st_mtime),
                          "taille": st.st_size, "image": vignette,
                          "core": meta.get("core") or ""})
        except OSError:
            slots.append({"slot": n, "vide": True, "date": None, "taille": 0,
                          "image": None, "core": ""})
    return slots


def resume_sauvegardes(cid: str) -> dict:
    """Nombre d'états et vignette la plus récente de chaque jeu d'une console.

    Un seul parcours du dossier, au lieu de douze appels à stat() par jeu : sur
    une bibliothèque de plusieurs centaines de titres, la différence est nette.
    Seuls comptent les emplacements 1 à NB_SLOTS, comme dans etat_des_slots."""
    resume: dict = {}
    racine = SAVES / cid
    if not racine.is_dir():
        return resume
    for d in racine.iterdir():
        if not d.is_dir():
            continue
        etats, image, recent = 0, None, -1.0
        try:
            for f in d.iterdir():
                m = RE_FICHIER_SLOT.match(f.name)
                if not m or not 1 <= int(m.group(1)) <= NB_SLOTS:
                    continue
                if m.group(2) == "state":
                    etats += 1
                else:
                    date = f.stat().st_mtime
                    if date > recent:
                        recent, image = date, int(m.group(1))
        except OSError as e:
            print(f"{d} ignoré : {type(e).__name__} : {e}", file=sys.stderr, flush=True)
            continue
        if etats:
            resume[d.name] = {
                "sauvegardes": etats,
                "vignette": f"/api/image/{cid}/{d.name}/{image}?v={int(recent)}" if image else None,
            }
    return resume


def ecrire_etat(c: dict, jeu: dict, slot: int, donnees: bytes, core: str) -> None:
    """État, cœur qui l'a écrit (un nom inconnu est noté vide) et mémo du jeu."""
    d = dossier_sauvegarde(c["id"], jeu["id"])
    ecrire_binaire(d / f"slot{slot}.state", donnees)
    ecrire_json(d / f"slot{slot}.json",
                {"core": core if core in coeurs_connus(c) else "", "date": iso(time.time())})
    ecrire_memo(c["id"], jeu)


def supprimer_etat(cid: str, jid: str, slot: int) -> None:
    """État, vignette et cœur de l'emplacement ; jeu.txt et codes.json restent."""
    d = dossier_sauvegarde(cid, jid)
    for suffixe in (".state", ".png", ".json"):
        p = d / f"slot{slot}{suffixe}"
        if p.is_file():
            p.unlink()


def ecrire_vignette(cid: str, jid: str, slot: int, donnees: bytes) -> None:
    ecrire_binaire(dossier_sauvegarde(cid, jid) / f"slot{slot}.png", donnees)
