# Gemeinsame Basis

Aussehen, das alle Apps teilen. Zwei Stufen: `tokens.css` und `bausteine.css` sind das Designsystem von ViaTempo
(Startseite und Stilseite `/apps/stil/`, Aufgabe 9). `basis.css` nutzen Kochbuch, Lohnrechner und die Vorlage, bis sie
in Aufgabe 9, Schritt 8 umgestellt werden. Taktwerk behält seine 17 Stile; die Grundfarben von `basis.css` sind die
seines Standardstils.

| Datei | Inhalt |
|---|---|
| `tokens.css` | Farben hell und dunkel (`--bg`, `--zone`, `--ink`, `--muted`, `--line`, `--wald` …), Farben der Apps (`--app-<id>-d/-m/-l`), Abstände, Schriftgrössen, Radien, Ziele, Bewegung |
| `bausteine.css` | Knopf, Pfeil, Pille, Chip, Suche, Filter, Liste mit Zeilen, Zeichen der Apps (`.ic`, `.i-<id>`), leerer Zustand, Glaskarte, Schalter hell und dunkel |
| `thema.js` | Hell oder dunkel für ganz ViaTempo: eine Einstellung, ein Schalter (siehe unten) |
| `icons/` | Icons von Lucide (Lizenz `LICENSE`), werden beim Bau in die Seite geschrieben |
| `logo/` | Logo und Zeichen der Apps als SVG, Generator `logo.py`, Übersicht `uebersicht.html`; für die Kopfzeile jeder App `zeichen.js` und `zeichen.css` (erzeugt von `zeichen.py`, siehe unten) |
| `basis.css` | Ältere Basis der Apps: Schriften, Farben (`--bg`, `--surface`, `--accent` …), Bausteine |
| `schriften/` | Atkinson Hyperlegible (Text), Bricolage Grotesque (Titel), Martian Mono (Zahlen); Lizenz `OFL.txt` |
| `lern-apps.md` | Gemeinsamer Kern der Lern-Apps (Lernportal, Sprachen): Schriften, Flächen, Formen, Farbe als Signal, Speicher |

Die Kontraste aller Farbpaare und die Farben der Zeichen prüft `startseite/test_bau.py`; die Stilseite zeigt alle
Bausteine. Eine neue App bekommt ihr Zeichen in `logo/logo.py` und ihre Farben in `tokens.css` und `bausteine.css`
(Anleitung in `startseite/README.md`).

Die Schriften liegen im Repo statt bei Google: kein Aufruf an fremde Server, und eine installierte App hat sie
schon beim ersten Start offline (Vite packt sie in den Build, der Service Worker speichert sie).

## Hell und dunkel

Eine Einstellung für alle Seiten (Wahl von Simon, 16.12.2026): `localStorage` «viatempo.theme» mit `light` oder
`dark`, sonst gilt das Gerät. Sie setzt `data-theme` auf `<html>`; `tokens.css`, `basis.css` und die Stile der Apps
richten sich danach. Der Schalter ist ein runder Knopf oben rechts vor «Alle Apps», das Symbol zeigt die Wahl (Gerät,
Sonne, Mond), ein Klick wechselt Gerät, hell, dunkel.

- Statische Seiten (Startseite, Stilseite, Lernportal): `<script src="…/thema.js"></script>` im `<head>` vor den Stilen,
  ohne `defer`, dazu `<button type="button" class="thema-knopf" data-thema-schalter aria-label="Farbschema">` mit drei
  Symbolen (`.t-auto`, `.t-light`, `.t-dark`). Bilder in zwei Fassungen: `<source data-dunkel media="(prefers-color-scheme: dark)">`,
  Farbe der Adressleiste: `<meta name="theme-color" data-thema-farbe="light|dark">`; beides führt `thema.js` nach.
- Apps mit Vite: kurzes Skript in `web/index.html` vor dem ersten Bild (wie im Lohnrechner), dann entweder
  `import '../../gemeinsam/thema.js'` und derselbe Knopf (Lohnrechner) oder ein eigener Schalter mit demselben
  Schlüssel (Kochbuch, Lernlabor, Semesterplaner).
- Taktwerk behält Tag und Nacht in seinen Einstellungen (wird über das Konto abgeglichen), Sprachen bekommt den
  Schalter in Aufgabe 9, Schritt 5.

## Zeichen in der Kopfzeile

Jede App zeigt oben links ihr Zeichen (32 px) und daneben ihren Namen; auf schmalen Bildschirmen darf der Name
wegfallen, das Zeichen bleibt. Quelle ist `logo/logo.py`; `logo/zeichen.py` (läuft mit `logo.py`) schreibt die
Zeichen mit CSS-Variablen nach `zeichen.js` (ein Export pro App), `zeichen.d.ts` und `zeichen.css` (Töne pro App,
im Dunkeln wie auf der Startseite getauscht, gesteuert über `color-scheme`).

```tsx
import { lohnrechner } from '../../gemeinsam/logo/zeichen.js';
import '../../gemeinsam/logo/zeichen.css';
<svg class="vt-zeichen z-lohnrechner" viewBox="0 0 120 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lohnrechner }} />
```

Vue: `v-html` statt `dangerouslySetInnerHTML`. Die Fugen haben die Farbe aus `--zeichen-grund` (Standard `Canvas`),
eine App setzt sie auf den Grund ihrer Kopfzeile. Das Lernportal setzt das Zeichen beim Bau ein (`lernen/teile.mjs`),
Sprachen ebenso (`sprachen/bau.mjs`, vor dem Titel des Trainers).

## Einbinden (basis.css, bis Schritt 8)

In einer App, oben in `src/styles/app.css`, danach nur die eigene Farbe:

```css
@import "../../../gemeinsam/basis.css";

:root {
  --app-accent: #6a46c9;        /* Akzent hell */
  --app-accent-dark: #a98cff;   /* Akzent im Dunkeln, heller */
  --app-on-accent-dark: #1b1030; /* Schrift auf dem dunklen Akzent */
}
```

In `vite.config.ts` den Ordner für den Entwicklungsserver freigeben:
`server: { fs: { allow: [<App-Ordner>, <../gemeinsam>] } }` (siehe `vorlage/vite.config.ts`).
Pages kopiert den Ordner nach `/apps/gemeinsam/` (die Übersicht der Zeichen liegt so unter
`/apps/gemeinsam/logo/uebersicht.html`).

## Bausteine (basis.css)

| Klasse | Wofür |
|---|---|
| `.top`, `.brand`, `.brand-logo`, `.bl-bg` | Kopfzeile mit Logo links |
| `.alle-apps` | Link zur Startseite: `<a class="alle-apps" href="../../" title="Alle Apps"><span>Alle Apps</span></a>`, auf dem Handy nur das Symbol |
| `main`, `.page`, `.hero`, `.lead`, `.eyebrow` | Seitenaufbau |
| `.card`, `.panel-note` (`.is-bad`, `.is-good`), `.aktionen` | Karten und Hinweise |
| `.btn`, `.btn-primary`, `.btn-icon`, `.link`, `.chip`, `.badge` | Knöpfe und Chips |
| `.feld`, `.eingabe`, `.einheit`, `.feld-info`, `.felder`, `.seg`, `.schalter` | Formulare, Zahlen mit Einheit |
| `.gross .betrag`, `.eckdaten` | Ergebnis als grosse Zahl, Eckdaten darunter |
| `.toast`, `.sr-only`, `.mono`, `.muted`, `.small` | Meldung unten und Hilfsklassen |

Hell und dunkel folgen dem Gerät; `data-theme="light"` oder `"dark"` auf `<html>` legt eines fest (wie im
Kochbuch). Ändert sich `basis.css`, betrifft es Kochbuch, Lohnrechner und Vorlage: danach alle drei ansehen
und ihre Tests laufen lassen. Bei `tokens.css` und `bausteine.css` die Tests in `startseite/`.
