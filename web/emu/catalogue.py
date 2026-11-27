"""Les consoles : un seul endroit pour en ajouter une (côté serveur)."""
from __future__ import annotations

# Raccourcis d'une console : nom de touche (table d'EmulatorJS) et étiquette de
# bouton de manette. Vides côté manette tant que l'utilisateur n'a rien affecté.
RACCOURCIS_DEFAUT = {
    "sauver": {"value": "f2", "value2": ""},
    "charger": {"value": "f4", "value2": ""},
    "menu": {"value": "escape", "value2": ""},
    "pause": {"value": "p", "value2": ""},
}

# Une entrée par console. « jetons » = mots entiers du nom de dossier (NES ≠ SNES),
# « motifs » = sous-chaînes cherchées dans le nom réduit aux lettres et chiffres.
CONSOLES = [
    {
        "id": "nes", "nom": "NES", "constructeur": "Nintendo, 1983",
        "core": "nes", "coeurs": ["fceumm", "nestopia"], "scheme": "nes", "couleur": "#E53935",
        "jetons": {"NES", "FAMICOM", "FC"},
        "motifs": ["NINTENDOENTERTAINMENT"],
        "ext": [".nes", ".fds", ".unf", ".unif", ".zip", ".7z"],
        "options": {"shader": "disabled"},
    },
    {
        "id": "snes", "nom": "Super NES", "constructeur": "Nintendo, 1990",
        "core": "snes", "coeurs": ["snes9x", "snes9x2010", "snes9x2005"], "scheme": "snes", "couleur": "#7E57C2",
        "jetons": {"SNES", "SFC"},
        "motifs": ["SUPERNINTENDO", "SUPERFAMICOM", "SUPERNES"],
        "ext": [".sfc", ".smc", ".fig", ".swc", ".zip", ".7z"],
        "options": {"shader": "disabled"},
    },
    {
        "id": "gb", "nom": "Game Boy", "constructeur": "Nintendo, 1989",
        "core": "gb", "coeurs": ["gambatte", "mgba"], "scheme": "gb", "couleur": "#43A047",
        "jetons": {"GB", "GBC", "GAMEBOY"},
        "motifs": ["GAMEBOY"],
        "ext": [".gb", ".gbc", ".dmg", ".zip", ".7z"],
        "options": {"shader": "disabled"},
    },
    {
        "id": "megadrive", "nom": "Mega Drive", "constructeur": "Sega, 1988",
        "core": "segaMD", "coeurs": ["genesis_plus_gx", "picodrive"], "scheme": "segaMD", "couleur": "#1E88E5",
        "jetons": {"MD", "SMD", "GENESIS", "MEGADRIVE"},
        "motifs": ["MEGADRIVE", "SEGAGENESIS"],
        "ext": [".md", ".gen", ".smd", ".bin", ".zip", ".7z"],
        "options": {"shader": "disabled"},
    },
    {
        "id": "n64", "nom": "Nintendo 64", "constructeur": "Nintendo, 1996",
        "core": "n64", "coeurs": ["mupen64plus_next", "parallel_n64"], "scheme": "n64", "couleur": "#00ACC1",
        "jetons": {"N64"},
        "motifs": ["NINTENDO64"],
        "ext": [".n64", ".z64", ".v64", ".zip", ".7z"],
        "options": {"shader": "disabled"},
    },
    {
        "id": "neogeo", "nom": "Neo Geo", "constructeur": "SNK, 1990",
        "core": "arcade", "coeurs": ["fbneo", "mame2003_plus", "mame2003"], "scheme": "arcade", "couleur": "#FB8C00",
        "jetons": {"NEOGEO", "NEO", "NG", "MVS", "AES"},
        "motifs": ["NEOGEO"],
        "ext": [".zip", ".7z", ".neo"],
        "options": {"shader": "disabled"},
        # BIOS servi au cœur arcade, par ordre de préférence
        "bios": ["neogeo.zip", "neogeo.7z"],
        # fichiers système : jamais proposés comme jeu (le BIOS s'y ajoute)
        "exclus": {"pgm.zip", "decrypted.zip"},
    },
]

PAR_ID = {c["id"]: c for c in CONSOLES}


def coeurs_connus(c: dict) -> set:
    """Cœurs acceptés pour une console : celui d'origine et ses variantes."""
    return {c["core"], *c.get("coeurs", [])}


def noms_systeme(c: dict) -> set:
    """Fichiers d'une console qui ne sont jamais des jeux (BIOS compris)."""
    return {n.lower() for n in (*c.get("bios", []), *c.get("exclus", []))}
