"""Les consoles : un seul endroit pour en ajouter une. La page reçoit d'ici, par l'API (decrire_console), le nom, la
couleur, les cœurs, les rôles des boutons du mappage, l'illustration de la manette et les formats de codes de triche ;
seul le dessin de la vignette (static/js/consoles/dessins.js) reste dans la page."""
from __future__ import annotations

# Raccourcis d'une console : nom de touche (table d'EmulatorJS) et étiquette de
# bouton de manette. Vides côté manette tant que l'utilisateur n'a rien affecté.
RACCOURCIS_DEFAUT = {
    "sauver": {"value": "f2", "value2": ""},
    "charger": {"value": "f4", "value2": ""},
    "menu": {"value": "escape", "value2": ""},
    "pause": {"value": "p", "value2": ""},
}

# Croix commune à toutes les consoles : [index d'entrée EmulatorJS, libellé affiché au mappage].
CROIX = [[4, "Haut"], [5, "Bas"], [6, "Gauche"], [7, "Droite"]]

# Une entrée par console. « roles » : boutons proposés au mappage, dans l'ordre d'affichage (les noms sont ceux de la
# console d'origine ; leur correspondance exacte dépend du cœur). « manette » : illustration dans static/img/ (la Game
# Boy est illustrée par une Game Boy Advance). « formats_codes » : codes de triche acceptés (un code incompris est
# ignoré sans message par le cœur). « jetons » = mots entiers du nom de dossier (NES ≠ SNES),
# « motifs » = sous-chaînes cherchées dans le nom réduit aux lettres et chiffres.
CONSOLES = [
    {
        "id": "nes", "nom": "NES", "constructeur": "Nintendo, 1983",
        "core": "nes", "coeurs": ["fceumm", "nestopia"], "scheme": "nes", "couleur": "#E53935",
        "jetons": {"NES", "FAMICOM", "FC"},
        "motifs": ["NINTENDOENTERTAINMENT"],
        "ext": [".nes", ".fds", ".unf", ".unif", ".zip", ".7z"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [0, "B"], [8, "A"], [2, "Select"], [3, "Start"]],
        "manette": "NES.jpg",
        "formats_codes": "Game Genie (SXIOPO, 6 ou 8 lettres) ou adresse brute (0079:05)",
    },
    {
        "id": "snes", "nom": "Super NES", "constructeur": "Nintendo, 1990",
        "core": "snes", "coeurs": ["snes9x", "snes9x2010", "snes9x2005"], "scheme": "snes", "couleur": "#7E57C2",
        "jetons": {"SNES", "SFC"},
        "motifs": ["SUPERNINTENDO", "SUPERFAMICOM", "SUPERNES"],
        "ext": [".sfc", ".smc", ".fig", ".swc", ".zip", ".7z"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [0, "B"], [8, "A"], [1, "Y"], [9, "X"], [10, "L"], [11, "R"], [2, "Select"], [3, "Start"]],
        "manette": "SNES.jpg",
        "formats_codes": "Game Genie (DD62-6DAD) ou Pro Action Replay (7E0DBF09)",
    },
    {
        "id": "gb", "nom": "Game Boy", "constructeur": "Nintendo, 1989",
        "core": "gb", "coeurs": ["gambatte", "mgba"], "scheme": "gb", "couleur": "#43A047",
        "jetons": {"GB", "GBC", "GAMEBOY"},
        "motifs": ["GAMEBOY"],
        "ext": [".gb", ".gbc", ".dmg", ".zip", ".7z"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [0, "B"], [8, "A"], [2, "Select"], [3, "Start"]],
        "manette": "GBA.jpg",
        "formats_codes": "Game Genie (00A-17B-C49) ou GameShark (01FFC6C2)",
    },
    {
        "id": "megadrive", "nom": "Mega Drive", "constructeur": "Sega, 1988",
        "core": "segaMD", "coeurs": ["genesis_plus_gx", "picodrive"], "scheme": "segaMD", "couleur": "#1E88E5",
        "jetons": {"MD", "SMD", "GENESIS", "MEGADRIVE"},
        "motifs": ["MEGADRIVE", "SEGAGENESIS"],
        "ext": [".md", ".gen", ".smd", ".bin", ".zip", ".7z"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [1, "A"], [0, "B"], [8, "C"], [9, "X"], [10, "Y"], [11, "Z"], [2, "Mode"], [3, "Start"]],
        "manette": "MegaDrive.jpg",
        "formats_codes": "Game Genie (ATDT-EA6J) ou Pro Action Replay",
    },
    {
        "id": "n64", "nom": "Nintendo 64", "constructeur": "Nintendo, 1996",
        "core": "n64", "coeurs": ["mupen64plus_next", "parallel_n64"], "scheme": "n64", "couleur": "#00ACC1",
        "jetons": {"N64"},
        "motifs": ["NINTENDO64"],
        "ext": [".n64", ".z64", ".v64", ".zip", ".7z"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [8, "A"], [0, "B"], [12, "Z"], [10, "L"], [11, "R"], [3, "Start"],
                  [19, "Stick haut"], [18, "Stick bas"], [17, "Stick gauche"], [16, "Stick droite"],
                  [23, "C haut"], [22, "C bas"], [21, "C gauche"], [20, "C droite"]],
        "manette": "N64.jpg",
        "formats_codes": "GameShark (8033B174 0005)",
    },
    {
        "id": "neogeo", "nom": "Neo Geo", "constructeur": "SNK, 1990",
        "core": "arcade", "coeurs": ["fbneo", "mame2003_plus", "mame2003"], "scheme": "arcade", "couleur": "#FB8C00",
        "jetons": {"NEOGEO", "NEO", "NG", "MVS", "AES"},
        "motifs": ["NEOGEO"],
        "ext": [".zip", ".7z", ".neo"],
        "options": {"shader": "disabled"},
        "roles": [*CROIX, [0, "A"], [8, "B"], [1, "C"], [9, "D"], [2, "Select / pièce"], [3, "Start"]],
        "manette": "NEOGEO.jpg",
        "formats_codes": "les cœurs arcade gèrent mal les codes saisis à la main",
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
