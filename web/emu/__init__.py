"""Site émulateur du serveur « nas » — paquet du serveur (FastAPI).

Rangement par fonction (EMULATEURS.md, section « Organisation du code ») :
  config       chemins, environnement (.env), limites, version épinglée d'EmulatorJS
  catalogue    les consoles : cœurs, extensions, reconnaissance des dossiers, BIOS
  fichiers     lecture et écriture atomique sur le disque
  controles    validation des paramètres d'URL (console, identifiant, emplacement)
  inventaire   dossiers des consoles et liste des ROM (caches de 45 s)
  sauvegardes  emplacements : états, vignettes, cœur utilisé, mémo jeu.txt
  codes        codes de triche par jeu
  reglages     réglages par console et réglages communs
  info         sortie de « app.py --info »
  statiques    fichiers statiques, modules JavaScript revalidés (no-cache)
  routes/      routes HTTP minces, incluses dans l'ordre par app.py
"""
