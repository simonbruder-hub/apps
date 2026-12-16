"""ViaTempo: erzeugt die Startseite und die Stilseite aus apps.json (Aufgabe 9, Schritt 3).

    python3 startseite/bau.py

schreibt startseite/dist/: index.html (Startseite), stil/index.html (Stilseite), Stile, Skripte, Bilder und die
nötigen Dateien aus gemeinsam/. GitHub Pages kopiert dist/ an die Wurzel der Website (/apps/).
Ohne Abhängigkeiten, Python ab 3.10. Inhalte: apps.json; Texte der Seiten: seite.py und stil.py.
"""
import shutil
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # kein __pycache__ im Repo

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))

import daten  # noqa: E402
import seite  # noqa: E402
import stil  # noqa: E402

ZIEL = HIER / 'dist'
GEMEINSAM = HIER.parent / 'gemeinsam'


def bauen(ziel=ZIEL):
    d = daten.lade()
    if ziel.exists():
        shutil.rmtree(ziel)
    (ziel / 'stil').mkdir(parents=True)
    (ziel / 'index.html').write_text(seite.seite(d), encoding='utf-8')
    (ziel / 'stil' / 'index.html').write_text(stil.seite(d), encoding='utf-8')
    for datei in ('startseite.css', 'startseite.js'):
        shutil.copy(HIER / datei, ziel)
    for datei in ('stil.css', 'stil.js'):
        shutil.copy(HIER / datei, ziel / 'stil')
    shutil.copytree(HIER / 'bilder', ziel / 'bilder')
    g = ziel / 'gemeinsam'
    (g / 'logo').mkdir(parents=True)
    for datei in ('tokens.css', 'bausteine.css', 'thema.js'):
        shutil.copy(GEMEINSAM / datei, g)
    shutil.copytree(GEMEINSAM / 'schriften', g / 'schriften')
    shutil.copy(GEMEINSAM / 'logo' / 'viatempo.svg', g / 'logo')
    return ziel


if __name__ == '__main__':
    ziel = bauen()
    print(f'Gebaut: {ziel.relative_to(HIER.parent)}/index.html und {ziel.relative_to(HIER.parent)}/stil/index.html')
