# Pièges d'EmulatorJS 4.2.3 — à lire avant de modifier le lecteur

Rien de ceci n'est documenté en amont.

- ⚠️ **URL de ROM et de BIOS terminées par le vrai nom de fichier** (`…/mslug.zip`) : les cœurs arcade
  identifient le jeu par ce nom.
- ⚠️ **HEAD autorisé** sur les routes de fichiers (`api_route(methods=["GET","HEAD"])`) : sinon blocage sur
  « Download Game Data », sans message.
- ⚠️ **BIOS arcade** : `EJS_dontExtractBIOS = true` et URL réduite à `neogeo.zip` (route racine) ; sinon FBNeo croit
  l'archive incomplète. `neogeo.zip` = **version FBNeo à 38 fichiers**, sets modernes (`201-p1.p1`…) ; les sets MAME
  0.78 ne vont qu'aux cœurs `mame2003*`.
- **Manettes** : EmulatorJS n'en lit aucune (`value2` vidé dans `EJS_defaultControls`) ; `lecteur/pont-manettes.js` les relaie par
  `gameManager.simulateInput`, avec **calibrage du repos des axes** (périphériques HID dont les axes ne reposent pas
  à zéro). L'ordre des périphériques n'a rien à voir avec les joueurs, d'où le choix par joueur.
- **Contrôles jamais réécrits après le démarrage** : `setupKeys()` convertit les noms en codes ; les réinjecter dans
  `EJS_ready` remet des chaînes et le clavier ne répond plus.
- **Clavier** écouté sur le cadre de jeu : relais dans `lecteur/clavier.js` quand un bouton du menu a le focus, focus rendu
  à la fermeture.
- **Fenêtres d'EmulatorJS** : tant qu'une est ouverte, toutes les entrées sont ignorées (`isPopupOpen`) : refermées
  de force à la reprise.
- **Barre** : clés `play` et `pause` (pas `playPause`) ; `contextMenu` non masquable et `play` réaffiché à la
  pause : neutralisés par une classe CSS `!important`.
- **Plein écran** : `toggleFullscreen` remplacé pour basculer **la page entière** (`document.documentElement`). ⚠️ Pas
  `#scene` : `#confirmation`, `#dialogue`, `#mappage`, `#triche` et `#messages` en sont voisins et resteraient
  invisibles. Ne pas sortir puis redemander le plein écran (refusé sans geste ; un appui de manette n'en est pas un).
  Keyboard Lock exige HTTPS : indisponible.
- **Bouton à trois barres d'EmulatorJS** (`menu-bar-button`) : invisible mais cliquable en mode `hidden` ; retiré par
  CSS (`.ejs_virtualGamepad_open`) et remplacé par `#btn-menu-tactile`.
- **Manette virtuelle** : `transform: scale(1.2)` depuis le coin extérieur de chaque bloc, **sauf la croix** : sa
  direction est calculée avec `getBoundingClientRect()` moins `clientWidth / 2`, un transform décalerait le centre de
  12 px. Son bloc est agrandi par la taille (125 → 150 px, `:has(.ejs_dpad_main)`), ses voisins (L de la SNES) un
  par un. Le stick N64 (nipplejs) supporte le transform.
- **Image collée en haut, téléphone debout** : les cœurs 4.2.3 doublent le décalage vertical quand l'écran est plus haut
  que large ; `lecteur/cadrage.js` ajoute `video_viewport_bias_y = 0.75` à `retroarch.cfg` avant le démarrage (écrans
  tactiles seulement) et l'image est centrée. `video_top_portrait_viewport` est **sans effet**. À revérifier à chaque
  changement de version d'EmulatorJS.
- **Forme de l'objet EmulatorJS** : la 4.2.3 porte tout sur l'objet principal, les récentes dans `.frontend` ;
  `lecteur/emulatorjs.js` accepte les deux.
- **Codes de triche** : bouton `cheat` masqué ; `gameManager.resetCheat()` puis `setCheat(index, 1, code)`. ⚠️ Le
  cœur **ne sait pas désactiver un code** (fceumm ignore `enabled`) : chaque changement vide la liste et remet les
  seuls actifs, index consécutifs. Un code « RAM » laisse sa dernière valeur. EmulatorJS vide la liste juste avant
  `EJS_onGameStart` : les codes sont appliqués là, jamais avant.
- ⚠️ **Vignette** : `gameManager.screenshot()` attend **sans limite** que le cœur écrive l'image, ce qu'il ne fait
  qu'en tournant. Jamais en pause : « Sauvegarder » du menu referme donc le menu **avant** de sauvegarder, et l'attente
  est bornée à 2 s (au-delà : sauvegarde sans vignette, avertissement dans la console).
- `fr-FR` **n'existe pas** sur le CDN : ne pas définir `EJS_language`.

## Changer de version d'EmulatorJS

La version est épinglée (`4.2.3`, `CDN_DEFAUT` de `web/emu/config.py`) : `stable/` change sans prévenir, et une sauvegarde d'état dépend de
la version des cœurs. Lire les notes de la nouvelle version (GitHub `EmulatorJS/EmulatorJS`, Releases), vérifier que
`https://cdn.emulatorjs.org/<version>/data/loader.js` répond, changer le numéro (et dans `config/reglages.json` s'il la définit), redémarrer,
puis lancer un jeu et charger une sauvegarde. Une ancienne sauvegarde d'état peut ne plus se charger : sauvegarder dans le jeu avant.

## Diagnostic

Jeu lancé, dans la console du navigateur :
```js
await import('/static/js/diag.js?x=' + Date.now())
DIAG.aide()        // état, manettes, espion des entrées, test d'appui, focus
```
