# Consoles

**Vos jeux rétro dans le navigateur, avec vos sauvegardes sur votre serveur.** Consoles range vos jeux par machine, les lance avec
[EmulatorJS](https://emulatorjs.org/) et garde les sauvegardes, les réglages de manettes et les codes de triche côté serveur : une partie
commencée sur l'ordinateur se reprend sur le téléphone.

![Accueil : six consoles](docs/accueil.png)

- Six consoles : NES, Super NES, Game Boy, Mega Drive, Nintendo 64 et Neo Geo.
- Jusqu'à quatre joueurs, au clavier, à la manette ou au doigt ; chaque console a ses propres touches.
- Interface en français, utilisable entièrement à la manette, sur ordinateur, téléviseur et téléphone.

**Aucun jeu ni BIOS n'est fourni.** N'utilisez que des jeux que vous avez le droit d'utiliser.

> ⚠️ **Consoles n'a pas de mot de passe** : quiconque atteint l'adresse peut jouer, télécharger les jeux et effacer les sauvegardes.
> Gardez-la sur un réseau local de confiance ou derrière un VPN (Tailscale, WireGuard…). **Ne l'exposez jamais sur Internet.**

## Démarrer en cinq minutes

Il faut [Docker](https://docs.docker.com/get-docker/) et Git.

```bash
git clone https://github.com/claupierr/nas-emulateurs.git consoles
cd consoles
docker compose up -d
```

1. Copiez vos jeux dans le dossier **`roms`**, chacun dans le sous-dossier de sa console :

   | Dossier | Fichiers reconnus |
   |---|---|
   | `NES` | `.nes` `.fds` `.unf` `.unif` `.zip` `.7z` |
   | `SNES` | `.sfc` `.smc` `.fig` `.swc` `.zip` `.7z` |
   | `GameBoy` | `.gb` `.gbc` `.dmg` `.zip` `.7z` |
   | `MegaDrive` | `.md` `.gen` `.smd` `.bin` `.zip` `.7z` |
   | `N64` | `.n64` `.z64` `.v64` `.zip` `.7z` |
   | `NeoGeo` | `.zip` `.7z` `.neo`, avec le BIOS `neogeo.zip` (version FBNeo) à côté des jeux |

2. Ouvrez **http://localhost:8097**, ou `http://adresse-du-serveur:8097` depuis un autre appareil.
3. Choisissez une console, un jeu, puis un emplacement de sauvegarde.

Un jeu ajouté apparaît en moins d'une minute, sans redémarrage. Les sous-dossiers sont parcourus aussi.

## Jouer

| Action | Clavier | Autrement |
|---|---|---|
| Menu du jeu (met en pause) | `Échap` | bouger la souris, ou bouton à trois barres sur écran tactile |
| Sauvegarde rapide | `F2` | menu → Sauvegarder |
| Chargement rapide | `F4` | menu → Charger |
| Pause | `P` | |

- **Sauvegardes** : six emplacements par jeu, avec une vignette. Renommer ou déplacer le fichier d'un jeu le détache de ses sauvegardes.
- **Manettes** : appuyez sur un bouton de la manette, puis sur **⟳ manettes** en haut de la page. « Manettes et touches », dans la page
  d'une console, règle chaque bouton, joueur par joueur, et les raccourcis.
- **Codes de triche** : dans le menu du jeu. Formats habituels : Game Genie, Pro Action Replay (SNES, Mega Drive), GameShark (Game Boy,
  N64). Un code que l'émulateur ne comprend pas est ignoré sans message.
- **Un jeu passe mal ?** Essayez un autre cœur d'émulation, dans la page de la console. Une sauvegarde se recharge toujours avec le cœur
  qui l'a écrite.

![Manettes et touches](docs/manettes.png)

## Réglages

Tout se fait dans le site. Au besoin, dans `docker-compose.yml` : le **port**, et le **dossier des jeux** (monté en lecture seule). Un
dossier déjà rangé convient souvent tel quel : `A-NES`, `Super Nintendo` ou `Sega Genesis` sont reconnus à leur nom.

| Problème | Solution |
|---|---|
| Une console reste vide | nom de dossier ou extension non reconnus : `docker compose exec consoles python web/app.py --info` montre ce que le serveur a trouvé |
| Jeux présents mais refusés | le conteneur tourne avec l'utilisateur 1000 : `chmod -R a+rX roms` |
| Le jeu ne se charge pas | le navigateur doit pouvoir joindre `cdn.emulatorjs.org` (voir Vie privée) |
| Neo Geo : « romset is missing files » | BIOS `neogeo.zip` absent ou d'une autre version : il faut celui de FBNeo |

## Mettre à jour, sauvegarder

```bash
git pull && docker compose up -d --build                # mettre à jour
docker compose cp consoles:/app/data ./copie-consoles   # emporter sauvegardes et réglages
```

Les données sont dans le volume Docker `donnees`. ⚠️ `docker compose down -v` l'efface ; `docker compose down` le garde.

## Installer sans Docker

Python 3.12 ou plus récent (essayé sous Linux, avec Python 3.12 et 3.14). Sous Ubuntu et Debian, installez d'abord
`sudo apt install python3-venv`.

```bash
git clone https://github.com/claupierr/nas-emulateurs.git consoles && cd consoles
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn app:app --app-dir web --host 127.0.0.1 --port 8097
```

`--host 127.0.0.1` réserve le site à cet ordinateur ; `--host 0.0.0.0` l'ouvre à tout le réseau.

<details>
<summary>Lancer Consoles au démarrage de Linux, avec systemd</summary>

Les chemins de `systemd/emulateurs-web.service` sont ceux du serveur de l'auteur ; ces commandes les adaptent. Exemple avec le projet dans
`/opt/consoles` ; `.env.example` montre comment choisir un autre dossier de jeux.

```bash
cd /opt/consoles
sed -e "s#/srv/data/server/emulateurs#$PWD#g" -e "s#/opt/miniconda3/bin/python#$PWD/.venv/bin/python#" -e '/^RequiresMountsFor=/d' \
    -e "s#^User=.*#User=$(id -un)#" -e "s#^Group=.*#Group=$(id -gn)#" \
    systemd/emulateurs-web.service | sudo tee /etc/systemd/system/emulateurs-web.service > /dev/null
sudo systemctl daemon-reload && sudo systemctl enable --now emulateurs-web
curl -s http://localhost:8097/sante        # ok
```
</details>

## Vie privée

- **Le serveur** ne contacte personne. Il lit vos jeux, sans jamais écrire dans leur dossier.
- **Votre navigateur** télécharge l'émulateur depuis `cdn.emulatorjs.org`, qui voit donc votre adresse IP ; l'émulation se fait ensuite
  entièrement dans le navigateur, et vos jeux n'y sont pas envoyés. Pour vous en passer, copiez EmulatorJS 4.2.3 dans
  `web/static/emulatorjs/` et écrivez dans `reglages.json` (dossier `config/`, ou `/app/data/config/` avec Docker) :
  `{"emulatorjs": "/static/emulatorjs/data/"}`.

## Contribuer

Serveur en Python (FastAPI), page en JavaScript natif : ni framework, ni étape de construction. Le code, les commentaires et la
documentation sont en français.

```
web/app.py       point d'entrée ; web/emu/ : un module par fonction (catalogue des consoles, inventaire, sauvegardes, codes, réglages), routes/
web/static/js/   main.js, puis un dossier par rôle : bibliotheque/ · lecteur/ · mappage/ · manettes/ · fenetres/ · navigation/ · consoles/ · commun/
tests/           unittest, sur des jeux factices
```

```bash
.venv/bin/pip install httpx
.venv/bin/python -m unittest discover -s tests      # quelques secondes, sans réseau
```

- **Ajouter une console** : une entrée dans `web/emu/catalogue.py`, le dessin de sa manette (SVG) dans `web/static/img/` et celui de sa
  vignette dans `web/static/js/consoles/dessins.js`.
- **Toucher au lecteur** : lire d'abord [docs/EMULATORJS.md](docs/EMULATORJS.md), qui rassemble les comportements d'EmulatorJS que sa
  documentation ne dit pas.

## Licence

[MIT](LICENSE). [EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) et les cœurs [libretro](https://www.libretro.com/) qu'il charge
(FCEUmm, Nestopia, Snes9x, Gambatte, mGBA, Genesis Plus GX, PicoDrive, Mupen64Plus-Next, ParaLLEl N64, FinalBurn Neo, MAME 2003) ne sont
pas inclus et gardent leurs licences. Police Bricolage Grotesque sous [licence OFL](web/static/fonts/OFL.txt).

Projet personnel, sans lien avec Nintendo, Sega ou SNK ; les noms des consoles appartiennent à leurs propriétaires.
