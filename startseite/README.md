# Startseite und Stilseite (ViaTempo)

Erzeugt die Startseite (`/apps/`) und die Stilseite mit allen Bausteinen (`/apps/stil/`) aus `../apps.json`. Python
ohne Abhängigkeiten (ab 3.10), kein Framework: das Ergebnis ist statisches HTML mit wenig JavaScript.

```bash
npm ci                 # nur für die Tests (Playwright, axe, TypeScript)
npm run build          # python3 bau.py: schreibt dist/
npm test               # Kontraste, Farben der Zeichen, Inhalt, Links und Schreibregeln (ohne Browser)
npm run typecheck      # Tests und Playwright-Konfiguration
PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e   # axe, Suche, Filter, Stapel, Farbschema
python3 -m http.server 4180 --directory dist             # ansehen unter http://localhost:4180/
```

## Was wo steht

| Datei | Inhalt |
|---|---|
| `../apps.json` | Bereiche mit ihren Zeilen (App, Text, Nebenlinks) und alle Apps (Status, Schnellstart, Suchwörter) |
| `daten.py` | liest `apps.json`: Links der Apps, Bereiche, Raster und Schnellstart |
| `seite.py` | Startseite: Einstieg am Laptop, Startbildschirm am Handy, Kartenstapel, Abschnitt mit stehendem Bild, Abschluss |
| `stil.py` | Stilseite: Farben mit Kontrasten, Schrift, Abstände, Formen, Bewegung, Bausteine, Icons, Zeichen |
| `teile.py`, `figuren.py` | Seitenkopf, Icons, Zeichen der Apps, Zeilen; bewegte Figuren der vier Bereiche |
| `farben.py` | liest die Farben aus `../gemeinsam/tokens.css` und rechnet die Kontraste nach WCAG |
| `startseite.css`, `startseite.js` | Aussehen und Verhalten der Startseite (Suche, Filter, Stapel, Bildwechsel) |
| `stil.css`, `stil.js` | Aussehen der Stilseite; das Farbschema schaltet `../gemeinsam/thema.js` für alle Seiten |
| `bilder/` | Bildschirmfotos der Apps, hell und dunkel, nur mit Beispieldaten oder öffentlichen Inhalten. Handy 600 × 1298 px: Kopf mit Lernportal (Trainer RADS) und Spanisch-Trainer (aufgenommen mit 360 × 779 Pixeln), im Abschnitt mit stehendem Bild Taktwerk und Lohnrechner (300 × 649); Lernlabor 1280 × 800 |
| `test_bau.py`, `tests/e2e/` | Tests ohne und mit Browser |

Gemeinsam mit allen Apps (Ordner `../gemeinsam/`): `tokens.css` (Farben, Abstände, Schrift, Bewegung),
`bausteine.css` (Knopf, Pille, Zeile, Suche, Filter …), `thema.js` (hell oder dunkel für ganz ViaTempo), `icons/`
(Lucide) und `logo/` (Logo und Zeichen der Apps).

Reihenfolge: wie die Bereiche in `../apps.json` (Lernen, Bewerben, Arbeiten, Alltag, Wahl von Simon am 16.12.2026).
Liste und Schnellstart am Handy folgen ihr, eine App steht beim ersten Bereich, der sie zeigt.

## Neue App auf der Startseite

1. In `../apps.json` bei `apps` eintragen (mit `status: "bald"` oder `"geplant"`, solange es sie noch nicht gibt) und
   in einem oder mehreren `bereiche` eine Zeile mit Text dazu.
2. Zeichen und Farbe in `../gemeinsam/logo/logo.py` (Liste `APPS`), `python3 gemeinsam/logo/logo.py` im Repo-Ordner,
   dann die drei Töne in `../gemeinsam/tokens.css` (`--app-<id>-d/-m/-l`) und eine Zeile `.i-<id>` in
   `../gemeinsam/bausteine.css`. Ein Test vergleicht die Farben.
3. `npm run build`, `npm test`, `npm run test:e2e`; `node scripts/apps.mjs pruefen` im Repo-Ordner.

GitHub Pages führt `bau.py` bei jedem Merge aus und kopiert `dist/` an die Wurzel der Website.
