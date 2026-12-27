"""Tests du serveur emulateurs (web/app.py et paquet web/emu/) : inventaire, fichiers, sauvegardes, codes, réglages, page.

    python -m unittest discover -s tests -v

Suite rapide pendant un développement : EMULATEURS_TESTS_RAPIDES=1 ignore les tests lents (gros fichiers ; il n'y a
ni navigateur ni réseau ici). La suite complète reste à passer avant chaque commit.
Tout se passe dans un dossier temporaire (ROM factices, sauvegardes, réglages) : ni roms/ ni saves/ ne sont
touchés. L'environnement EMU_* est fixé AVANT l'import du serveur, qui le lit au chargement.
"""
from __future__ import annotations

import hashlib
import io
import json
import os
import re
import shutil
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest import mock

RACINE = Path(__file__).resolve().parent.parent
RAPIDE = os.environ.get("EMULATEURS_TESTS_RAPIDES") == "1"
lent = unittest.skipIf(RAPIDE, "suite rapide (EMULATEURS_TESTS_RAPIDES=1) : test lent ignoré")
TMP = Path(tempfile.mkdtemp(prefix="emu-tests-"))
ROMS = TMP / "roms"

FICHIERS = {
    "A-NES/Zelda.nes": b"zelda",
    "A-NES/sous/Metroid (Europe) [!].nes": b"metroid",
    "A-NES/The Battle.NES": b"battle",
    "A-NES/.cache.nes": b"cache",
    "A-NES/notes.txt": b"notes",
    "D-Super Nintendo/Le Monde_perdu.sfc": b"monde",
    "D-Super Nintendo/Axelay.smc": b"axelay",
    "Portable/Tetris.gb": b"tetris",
    "Neo-Geo MVS/mslug.zip": b"mslug",
    "Neo-Geo MVS/neogeo.zip": b"bios-zip",
    "Neo-Geo MVS/neogeo.7z": b"bios-7z",
    "Neo-Geo MVS/pgm.zip": b"pgm",
    "Neo-Geo MVS/Decrypted.zip": b"decrypted",
    "Sega Genesis/Sonic.md": b"sonic",
    "Inconnu/x.nes": b"x",
}

for rel, contenu in FICHIERS.items():
    (ROMS / rel).parent.mkdir(parents=True, exist_ok=True)
    (ROMS / rel).write_bytes(contenu)
(TMP / "ailleurs" / "N64").mkdir(parents=True)
(TMP / "ailleurs" / "N64" / "Mario.z64").write_bytes(b"mario")
(TMP / "dehors").mkdir()
(TMP / "config").mkdir()
# « .. » : ne doit pas faire sortir de EMU_ROMS ; la Mega Drive reste alors sans dossier
(TMP / "config" / "dossiers.json").write_text(json.dumps({"megadrive": "../dehors"}), encoding="utf-8")

for cle in [k for k in os.environ if k.startswith("EMU_")]:
    del os.environ[cle]
os.environ.update(
    EMU_ROMS=str(ROMS), EMU_SAVES=str(TMP / "saves"), EMU_CONFIG=str(TMP / "config"),
    EMU_ROMS_N64=str(TMP / "ailleurs" / "N64"),     # chemin absolu
    EMU_ROMS_GB='"Portable"',                        # sous-dossier, guillemets retirés
    EMU_ROMS_SNES="",                                # vide : reconnaissance par le nom
)

sys.path.insert(0, str(RACINE / "web"))
from app import app  # noqa: E402  (l'environnement doit être fixé avant)
from emu import config, fichiers, inventaire  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

client = TestClient(app)


def tearDownModule():
    shutil.rmtree(TMP, ignore_errors=True)


def ident(rel: str) -> str:
    return hashlib.sha1(rel.encode("utf-8")).hexdigest()[:16]


def vider_caches():
    inventaire.vider_caches()


def jeux(cid: str) -> list:
    return client.get(f"/api/consoles/{cid}/jeux").json()["jeux"]


ZELDA = ident("Zelda.nes")


class Utilitaires(unittest.TestCase):
    def test_titre_lisible(self):
        self.assertEqual(inventaire.titre_lisible("Super_Mario_World (Europe) [!].sfc"), "Super Mario World (Europe)")
        self.assertEqual(inventaire.titre_lisible("a.b.c [h1].nes"), "a b c")

    def test_cle_tri_sans_article(self):
        self.assertEqual(inventaire.cle_tri("The Battle"), "battle")
        self.assertEqual(inventaire.cle_tri("Les Ponts"), "ponts")
        self.assertEqual(inventaire.cle_tri("Lemmings"), "lemmings")

    def test_jetons_distinguent_nes_et_snes(self):
        self.assertIn("NES", inventaire.jetons("A-NES"))
        self.assertNotIn("NES", inventaire.jetons("D-SNES"))

    def test_dans(self):
        self.assertTrue(fichiers.dans(ROMS / "A-NES", ROMS))
        self.assertFalse(fichiers.dans(TMP / "roms-bis", ROMS))
        self.assertFalse(fichiers.dans(ROMS / ".." / "dehors", ROMS))

    def test_json_abime_signale_et_remplace(self):
        p = TMP / "abime.json"
        p.write_text("{pas du json", encoding="utf-8")
        erreur = io.StringIO()
        with redirect_stderr(erreur):
            self.assertEqual(fichiers.lire_json(p, {"defaut": 1}), {"defaut": 1})
        self.assertIn("ignoré", erreur.getvalue())
        self.assertEqual(fichiers.lire_json(TMP / "absent.json", []), [])


class Inventaire(unittest.TestCase):
    def setUp(self):
        vider_caches()

    def test_dossiers_reconnus(self):
        d = {c["id"]: c["dossier"] for c in client.get("/api/consoles").json()["consoles"]}
        self.assertEqual(d, {"nes": "A-NES", "snes": "D-Super Nintendo", "gb": "Portable",
                             "megadrive": None, "n64": "N64", "neogeo": "Neo-Geo MVS"})

    def test_dossiers_livres(self):
        """Une installation neuve, sans réglage : chaque console trouve son sous-dossier de roms/."""
        sans_reglage = {k: v for k, v in os.environ.items() if not k.startswith("EMU_")}
        with mock.patch.dict(os.environ, sans_reglage, clear=True), mock.patch.object(inventaire, "CONFIG", TMP / "vide"), \
                mock.patch.object(inventaire, "ROMS", RACINE / "roms"):
            trouves = {cid: d.name for cid, d in inventaire.dossiers_roms().items()}
        vider_caches()
        self.assertEqual(trouves, {"nes": "NES", "snes": "SNES", "gb": "GameBoy", "megadrive": "MegaDrive", "n64": "N64", "neogeo": "NeoGeo"})

    def test_racine_annoncee(self):
        self.assertEqual(client.get("/api/consoles").json()["racine"], str(ROMS))

    def test_extensions_caches_recursif_tri(self):
        liste = jeux("nes")
        self.assertEqual([j["fichier"] for j in liste], ["The Battle.NES", "sous/Metroid (Europe) [!].nes", "Zelda.nes"])
        self.assertEqual(liste[1]["titre"], "Metroid (Europe)")
        self.assertEqual(liste[1]["id"], ident("sous/Metroid (Europe) [!].nes"))
        self.assertEqual(liste[2]["taille"], 5)

    def test_neogeo_sans_fichiers_systeme(self):
        self.assertEqual([j["fichier"] for j in jeux("neogeo")], ["mslug.zip"])

    def test_console_sans_dossier(self):
        self.assertEqual(jeux("megadrive"), [])
        c = [x for x in client.get("/api/consoles").json()["consoles"] if x["id"] == "megadrive"][0]
        self.assertEqual(c["jeux"], 0)

    def test_cache_puis_relecture(self):
        jeux("gb")
        (ROMS / "Portable" / "Zelda DX.gbc").write_bytes(b"dx")
        try:
            self.assertEqual(len(jeux("gb")), 1)          # encore en cache
            vider_caches()
            self.assertEqual(len(jeux("gb")), 2)
        finally:
            (ROMS / "Portable" / "Zelda DX.gbc").unlink()

    def test_console_inconnue(self):
        self.assertEqual(client.get("/api/consoles/xx/jeux").status_code, 404)


class Fichiers(unittest.TestCase):
    def test_rom_sous_son_nom_et_head(self):
        url = f"/api/rom/nes/{ZELDA}/Zelda.nes"
        r = client.get(url)
        self.assertEqual((r.status_code, r.content), (200, b"zelda"))
        self.assertIn('filename="Zelda.nes"', r.headers["content-disposition"])
        h = client.head(url)          # EmulatorJS demande d'abord la taille : HEAD indispensable
        self.assertEqual((h.status_code, h.headers["content-length"]), (200, "5"))
        self.assertEqual(client.get(f"/api/rom/nes/{ZELDA}").content, b"zelda")

    def test_rom_refusee(self):
        self.assertEqual(client.get("/api/rom/nes/zz").status_code, 400)
        self.assertEqual(client.get("/api/rom/nes/0000000000000000").status_code, 404)

    def test_bios_prefere_et_route_racine(self):
        detail = client.get(f"/api/jeux/neogeo/{ident('mslug.zip')}").json()
        self.assertEqual(detail["console"]["bios"], "neogeo.zip")
        r = client.get("/neogeo.zip")
        self.assertEqual((r.status_code, r.content), (200, b"bios-zip"))
        self.assertEqual(client.head("/neogeo.zip").status_code, 200)
        # seul le BIOS retenu est servi ; tout autre NOM DE FICHIER à la racine reçoit un vrai 404
        for nom in ("/neogeo.7z", "/favicon.ico"):
            r = client.get(nom)
            self.assertEqual((r.status_code, r.json()), (404, {"erreur": "introuvable"}))
        self.assertEqual(client.get(f"/api/jeux/nes/{ZELDA}").json()["console"]["bios"], "")


class Etats(unittest.TestCase):
    def setUp(self):
        shutil.rmtree(TMP / "saves", ignore_errors=True)

    def url(self, slot, cid="nes", jid=ZELDA):
        return f"/api/etat/{cid}/{jid}/{slot}"

    def test_aller_retour(self):
        r = client.put(self.url(2) + "?core=nestopia", content=b"ETAT")
        self.assertEqual(r.status_code, 200)
        slots = r.json()["slots"]
        self.assertEqual(len(slots), config.NB_SLOTS)
        self.assertEqual((slots[1]["vide"], slots[1]["core"], slots[1]["taille"]), (False, "nestopia", 4))
        self.assertTrue(slots[0]["vide"])
        g = client.get(self.url(2))
        self.assertEqual((g.content, g.headers["cache-control"]), (b"ETAT", "no-store"))
        memo = (TMP / "saves" / "nes" / ZELDA / "jeu.txt").read_text(encoding="utf-8")
        self.assertEqual(memo, "nes\nZelda.nes\nZelda\n")

    def test_coeur_inconnu_efface(self):
        client.put(self.url(1) + "?core=snes9x", content=b"E")
        meta = json.loads((TMP / "saves" / "nes" / ZELDA / "slot1.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["core"], "")

    def test_garde_fous(self):
        self.assertEqual(client.put(self.url(1), content=b"").status_code, 400)
        self.assertEqual(client.put(self.url(0), content=b"E").status_code, 400)
        self.assertEqual(client.put(self.url(config.NB_SLOTS + 1), content=b"E").status_code, 400)
        self.assertEqual(client.put(self.url(1, jid="0000000000000000"), content=b"E").status_code, 404)
        self.assertEqual(client.get(self.url(1, jid="ZZ")).status_code, 400)
        self.assertEqual(client.get(self.url(1)).status_code, 404)

    @lent
    def test_etat_trop_volumineux(self):
        # gros fichier : 96 Mo en mémoire ; pic de la suite ≈ 255 Mo avec lui, ≈ 60 Mo sans (mesuré le 27/11/2026)
        self.assertEqual(client.put(self.url(1), content=b"\0" * (config.MAX_ETAT + 1)).status_code, 413)

    def test_vignette_et_suppression(self):
        client.put(self.url(3) + "?core=fceumm", content=b"E")
        self.assertEqual(client.put(f"/api/image/nes/{ZELDA}/3", content=b"PNG").status_code, 200)
        self.assertEqual(client.put(f"/api/image/nes/{ZELDA}/3", content=b"").status_code, 400)
        i = client.get(f"/api/image/nes/{ZELDA}/3")
        self.assertEqual((i.content, i.headers["content-type"]), (b"PNG", "image/png"))
        slot = client.get(f"/api/jeux/nes/{ZELDA}").json()["slots"][2]
        self.assertTrue(slot["image"].startswith(f"/api/image/nes/{ZELDA}/3?v="))
        r = client.delete(self.url(3))
        self.assertTrue(r.json()["slots"][2]["vide"])
        restants = sorted(p.name for p in (TMP / "saves" / "nes" / ZELDA).iterdir())
        self.assertEqual(restants, ["jeu.txt"])

    def test_jeu_inconnu_sans_dossier_orphelin(self):
        # identifiant bien formé mais inconnu → 404, et rien n'est créé sous saves/
        inconnu = "0123456789abcdef"
        self.assertEqual(client.put(f"/api/image/nes/{inconnu}/1", content=b"PNG").status_code, 404)
        self.assertEqual(client.delete(self.url(1, jid=inconnu)).status_code, 404)
        self.assertFalse((TMP / "saves" / "nes" / inconnu).exists())

    def test_motif_des_404_garde(self):
        # la page affiche le motif (« emplacement vide »…) au lieu de « 404 — Not Found »
        r = client.get(self.url(4))
        self.assertEqual((r.status_code, r.json()), (404, {"erreur": "introuvable", "detail": "emplacement vide"}))
        self.assertEqual(client.get("/api/jeux/nes/0123456789abcdef").json()["detail"], "jeu introuvable")

    def test_resume_par_console(self):
        d = TMP / "saves" / "nes" / ZELDA
        client.put(self.url(1), content=b"E")
        client.put(self.url(2), content=b"E")
        client.put(f"/api/image/nes/{ZELDA}/1", content=b"P")
        client.put(f"/api/image/nes/{ZELDA}/2", content=b"P")
        os.utime(d / "slot1.png", (2_000_000_000, 2_000_000_000))      # la plus récente
        (d / "slot99.state").write_bytes(b"hors bornes")                # ignoré
        j = [x for x in jeux("nes") if x["id"] == ZELDA][0]
        self.assertEqual(j["sauvegardes"], 2)
        self.assertEqual(j["vignette"], f"/api/image/nes/{ZELDA}/1?v=2000000000")
        autre = [x for x in jeux("nes") if x["id"] != ZELDA][0]
        self.assertEqual((autre["sauvegardes"], autre["vignette"]), (0, None))


class Codes(unittest.TestCase):
    url = f"/api/codes/nes/{ZELDA}"

    def test_nettoyage_et_effacement(self):
        r = client.put(self.url, json={"codes": [
            {"nom": "Vie\ninfinie", "code": "SXIOPO\nAEAEAE", "actif": 1},
            {"nom": "", "code": "0079:05"},
            {"nom": "vide", "code": " + "}, "pas un objet"]})
        self.assertEqual(r.json()["codes"], [
            {"nom": "Vie infinie", "code": "SXIOPO+AEAEAE", "actif": True},
            {"nom": "0079:05", "code": "0079:05", "actif": False}])
        self.assertEqual(client.get(self.url).json()["codes"][0]["nom"], "Vie infinie")
        self.assertIn("codes", client.get(f"/api/jeux/nes/{ZELDA}").json())
        client.put(self.url, json={"codes": []})
        self.assertFalse((TMP / "saves" / "nes" / ZELDA / "codes.json").exists())
        self.assertEqual(client.get(self.url).json(), {"codes": []})

    def test_limites(self):
        self.assertEqual(client.put(self.url, json={"codes": [{"code": "A"}] * 101}).status_code, 400)
        self.assertEqual(client.put(self.url, content=b"{x").status_code, 400)
        self.assertEqual(client.put(self.url, json={"codes": [{"code": "A" * 900}] * 80}).status_code, 413)
        self.assertEqual(client.put("/api/codes/nes/0000000000000000", json={"codes": []}).status_code, 404)


class Reglages(unittest.TestCase):
    url = "/api/config/snes"

    def tearDown(self):
        client.delete(self.url)

    def test_origine(self):
        c = client.get(self.url).json()
        self.assertEqual((c["controls"], c["volume"], c["core"], c["personnalise"]), (None, 0.5, "", False))
        self.assertEqual(c["manettes"], ["", "", "", ""])
        self.assertEqual(c["raccourcis"]["sauver"], {"value": "f2", "value2": ""})
        self.assertEqual(c["options"], {"shader": "disabled"})

    def test_ecriture_et_fusion(self):
        client.put(self.url, json={"core": "snes9x2010", "options": {"shader": "sabr"}, "inconnu": 1,
                                   "raccourcis": {"sauver": {"value2": "BUTTON_3"}, "bidon": {"value": "x"}}})
        c = client.get(self.url).json()
        self.assertEqual((c["core"], c["personnalise"], c["options"]["shader"]), ("snes9x2010", True, "sabr"))
        self.assertEqual(c["raccourcis"]["sauver"], {"value": "f2", "value2": "BUTTON_3"})
        self.assertNotIn("bidon", c["raccourcis"])
        ecrit = json.loads((TMP / "config" / "snes.json").read_text(encoding="utf-8"))
        self.assertEqual(sorted(ecrit), ["controls", "core", "manettes", "options", "raccourcis", "volume"])
        console = client.get("/api/consoles/snes/jeux").json()["console"]
        self.assertEqual((console["core"], console["core_origine"]), ("snes9x2010", "snes"))

    def test_refus(self):
        self.assertEqual(client.put(self.url, json={"core": "fceumm"}).status_code, 400)
        self.assertEqual(client.put(self.url, json=[1]).status_code, 400)
        self.assertEqual(client.put(self.url, content=b"x").status_code, 400)
        self.assertEqual(client.put(self.url, content=b" " * (config.MAX_CONFIG + 1)).status_code, 413)

    def test_types_refuses(self):
        # un type inattendu est refusé (422) au lieu d'être écrit puis de faire échouer toute lecture (500)
        for corps in ({"options": [1]}, {"volume": "fort"}, {"volume": 2}, {"volume": True}, {"manettes": "a"},
                      {"manettes": [1]}, {"raccourcis": {"sauver": "f2"}}, {"controls": [1]}, {"core": 3}):
            with self.subTest(corps=corps):
                self.assertEqual(client.put(self.url, json=corps).status_code, 422)
        self.assertEqual(client.get(self.url).status_code, 200)
        self.assertEqual(client.put(self.url, json={"volume": 0.3, "options": {"shader": "sabr"},
                                                    "manettes": ["", "none"], "controls": None}).status_code, 200)

    def test_coeur_inconnu_ecarte_a_la_lecture(self):
        (TMP / "config" / "snes.json").write_text(json.dumps({"core": "bidon"}), encoding="utf-8")
        self.assertEqual(client.get(self.url).json()["core"], "")

    def test_retour_origine(self):
        client.put(self.url, json={"volume": 0.9})
        self.assertEqual(client.delete(self.url).json()["volume"], 0.5)
        self.assertFalse((TMP / "config" / "snes.json").exists())

    def test_reglages_communs(self):
        r = client.get("/api/reglages").json()
        self.assertEqual(r["emulatorjs"], "https://cdn.emulatorjs.org/4.2.3/data/")   # version épinglée
        self.assertEqual(r["manette"], {"modificateur": 8, "sauver": 4, "charger": 5, "menu": 9})
        (TMP / "config" / "reglages.json").write_text(json.dumps({"emulatorjs": ""}), encoding="utf-8")
        try:
            self.assertEqual(client.get("/api/reglages").json()["emulatorjs"], config.CDN_DEFAUT)
        finally:
            (TMP / "config" / "reglages.json").unlink()


class PageEtRoutes(unittest.TestCase):
    def test_page_versionnee(self):
        r = client.get("/")
        self.assertEqual(r.headers["cache-control"], "no-store")
        self.assertNotIn("{{V}}", r.text)
        self.assertIn('<script type="module" src="/static/js/main.js?v=', r.text)

    def test_modules_js_revalides(self):
        # Les modules importés par main.js n'ont pas de ?v= : revalidés à chaque chargement (304 s'ils n'ont pas changé)
        r = client.get("/static/js/lecteur/demarrage.js")
        self.assertEqual((r.status_code, r.headers["cache-control"]), (200, "no-cache"))
        self.assertEqual(client.get("/static/js/lecteur/demarrage.js",
                                    headers={"If-None-Match": r.headers["etag"]}).status_code, 304)
        self.assertNotIn("cache-control", client.get("/static/css/app.css").headers)

    def test_police_hebergee(self):
        # Chaque fichier nommé par la feuille de style ou préchargé par la page est servi ; aucune police d'un site tiers
        css = client.get("/static/css/app.css").text
        page = client.get("/").text
        urls = set(re.findall(r'url\("([^"]+)"\)', css)) | set(re.findall(r'rel="preload" href="([^"]+)"', page))
        self.assertTrue(urls)
        for url in sorted(urls):
            with self.subTest(url=url):
                self.assertTrue(url.startswith("/static/fonts/"))
                r = client.get(url)
                self.assertEqual((r.status_code, r.content[:4]), (200, b"wOF2"))

    def test_dessin_pour_chaque_console(self):
        from emu.catalogue import CONSOLES
        dessins = client.get("/static/js/consoles/dessins.js").text
        for c in CONSOLES:
            with self.subTest(console=c["id"]):
                self.assertRegex(dessins, rf"(?m)^  {c['id']}: ")

    def test_url_inconnue_donne_la_page(self):
        self.assertIn("<!DOCTYPE html>", client.get("/c/nes/quelque/chose").text)

    def test_api_et_static_inconnus_en_json(self):
        for url in ("/api/zzz", "/static/zzz.js"):
            r = client.get(url)
            self.assertEqual((r.status_code, r.json()), (404, {"erreur": "introuvable"}))

    def test_ordre_des_routes(self):
        # la route du BIOS à la racine, déclarée en dernier, ne masque ni la page ni l'API ni les statiques
        self.assertEqual(client.get("/sante").text, "ok")
        self.assertEqual(client.get("/static/css/app.css").status_code, 200)
        self.assertEqual(client.get("/api/reglages").status_code, 200)
        self.assertEqual(client.get("/neogeo.zip").content, b"bios-zip")

    def test_documentation_fastapi_fermee(self):
        self.assertIn("<!DOCTYPE html>", client.get("/docs").text)     # docs_url=None : la page


class Catalogue(unittest.TestCase):
    """Le catalogue (emu/catalogue.py) est la seule description des consoles : la page la reçoit par l'API."""

    def test_chaque_console_complete(self):
        from emu.catalogue import CONSOLES
        for c in CONSOLES:
            with self.subTest(console=c["id"]):
                index = [i for i, _ in c["roles"]]
                self.assertEqual(len(index), len(set(index)), "entrée affectée deux fois")
                self.assertTrue(all(0 <= i < 24 for i in index), "entrées EmulatorJS de 0 à 23")
                self.assertTrue((RACINE / "web" / "static" / "img" / c["manette"]).is_file())
                self.assertTrue(c["formats_codes"])

    def test_servi_par_l_api(self):
        for c in client.get("/api/consoles").json()["consoles"]:
            with self.subTest(console=c["id"]):
                self.assertTrue(c["roles"] and c["manette"] and c["formats_codes"])
        jeu = client.get("/api/consoles/nes/jeux").json()["jeux"][0]["id"]
        self.assertEqual(client.get(f"/api/jeux/nes/{jeu}").json()["limites"], {"codes": config.MAX_CODES})


class ModulesDeLaPage(unittest.TestCase):
    """Test statique des modules ES de la page, sans navigateur : chaque import désigne un fichier existant et des
    noms que ce fichier exporte ; chaque module est atteint depuis main.js (aucun orphelin)."""
    JS = RACINE / "web" / "static" / "js"
    IMPORT = re.compile(r'^import \{([^}]*)\} from "(\.{1,2}/[^"]+)";', re.M)
    EXPORT = re.compile(r"^export (?:async )?(?:function|const|let|class) ([\w$]+)", re.M)

    def test_imports_resolus(self):
        for module in sorted(self.JS.rglob("*.js")):
            texte = module.read_text(encoding="utf-8")
            for noms, chemin in self.IMPORT.findall(texte):
                cible = (module.parent / chemin).resolve()
                with self.subTest(module=module.relative_to(self.JS).as_posix(), cible=chemin):
                    self.assertTrue(cible.is_file(), "fichier importé absent")
                    exportes = set(self.EXPORT.findall(cible.read_text(encoding="utf-8")))
                    importes = {n.split(" as ")[0].strip() for n in noms.split(",") if n.strip()}
                    manquants = importes - exportes
                    self.assertFalse(manquants, f"non exportés par {chemin}")

    def test_aucun_module_orphelin(self):
        atteints, a_voir = set(), [self.JS / "main.js"]
        while a_voir:
            module = a_voir.pop()
            if module in atteints:
                continue
            atteints.add(module)
            for _, chemin in self.IMPORT.findall(module.read_text(encoding="utf-8")):
                a_voir.append((module.parent / chemin).resolve())
        tous = {m.resolve() for m in self.JS.rglob("*.js")} - {(self.JS / "diag.js").resolve()}
        self.assertEqual(sorted(m.relative_to(self.JS).as_posix() for m in tous - atteints), [])


if __name__ == "__main__":
    unittest.main()
