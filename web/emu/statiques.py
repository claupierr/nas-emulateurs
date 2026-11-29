"""Fichiers statiques. Les modules JavaScript (static/js/) sont revalidés à chaque chargement : seul main.js porte
?v=<date>, les modules qu'il importe non, et un module resté en cache serait sinon servi après une mise à jour.
Revalidation peu coûteuse : StaticFiles répond 304 (ETag) quand le fichier n'a pas changé."""
from __future__ import annotations

from pathlib import Path

from fastapi.staticfiles import StaticFiles


class StatiquesRevalides(StaticFiles):
    def file_response(self, full_path, stat_result, scope, status_code=200):
        reponse = super().file_response(full_path, stat_result, scope, status_code)
        if Path(full_path).resolve().is_relative_to(Path(self.directory, "js").resolve()):
            reponse.headers["Cache-Control"] = "no-cache"
        return reponse
