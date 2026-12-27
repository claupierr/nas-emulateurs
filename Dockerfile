# Consoles : image du serveur. Les jeux et les sauvegardes restent dehors (dossier roms, volume /app/data), jamais dans l'image.
FROM python:3.14-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 EMU_SAVES=/app/data/saves EMU_CONFIG=/app/data/config
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
 && useradd --uid 1000 --no-create-home consoles \
 && install -d -o consoles -g consoles -m 750 data
COPY . .
USER consoles
VOLUME /app/data
EXPOSE 8097
HEALTHCHECK --interval=60s --timeout=5s --start-period=20s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8097/sante', timeout=4)"]
CMD ["python", "-m", "uvicorn", "app:app", "--app-dir", "web", "--host", "0.0.0.0", "--port", "8097", "--no-server-header"]
