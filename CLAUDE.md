# apps: Hinweise für Claude

Diese Datei lädt in jedem Chat automatisch. Kurz halten, nur Orientierung.

**Repo:** Simons eigene Apps für Studium und Alltag, eine gemeinsame Website «ViaTempo» auf GitHub Pages
(https://simonbruder-hub.github.io/apps/, Startseite aus `startseite/`). Jede App hat ihren eigenen Ordner mit
eigenem `package.json`; Befehle immer im Ordner der App.

| Ordner | App | Stand und Doku |
|---|---|---|
| `taktwerk/` | Pomodoro-Timer und Stechuhr, Sync über Supabase, Desktop-App (Tauri) | `taktwerk/docs/STATUS.md` |
| `kochbuch/` | Rezepte filtern, Portionen, Einkauf; die Rezepte kommen aus dem privaten Repo `Kochbuch_Altstetten` | `kochbuch/README.md` |
| `lohn/` | Lohnrechner: Monatslohn und Stundenlohn umrechnen, nach der Excel-Vorlage «Berechnung ML auf Std.» | `lohn/README.md` |
| `lernen/` | Lernportal (bis 16.12.2026 ET-App): Fächer, Modulwahl und pro Modul eine Lernseite aus Simons privatem Vault (Trainer, Karten, Quiz, Generalprobe) | `lernen/README.md` |
| `sprachen/` | Sprachen: holt beim Bau den Spanisch-Trainer aus dem Repo `study-hub` | `sprachen/README.md` |
| `planer/` | Semesterplaner (Vue 3): Module der Technik FHNW, Stundenplan, Konflikte; Stundenpläne holt der Bau | `planer/README.md` |
| `lernlabor/` | Elektrotechnik-Lernapp; vorerst stillgelegt, zieht ins Lernportal um (Aufgabe 9, Schritt 6) | `lernlabor/README.md` |
| `vorlage/` | Leere App mit Beispiel und Tests, Ausgangspunkt für neue Apps (nicht veröffentlicht) | `vorlage/README.md` |
| `startseite/` | Startseite und Stilseite (`/apps/stil/`), mit Python aus `apps.json` erzeugt | `startseite/README.md` |
| `gemeinsam/` | Gemeinsames Aussehen: `tokens.css` und `bausteine.css` (Startseite), Logo, Icons, `lern-apps.md` (Kern der Lern-Apps); `basis.css` der Apps bis Aufgabe 9, Schritt 8 | `gemeinsam/README.md` |
| `konten/` | Gemeinsames Supabase-Konto (Projekt von Taktwerk, auch Haushalt): Anleitung fürs Dashboard, SQL für den Zugang | `konten/README.md` |

Die Haushalt-App ist nur auf der Startseite verlinkt, sie liegt im eigenen Repo `haushaltskasse-app`.
`apps.json` listet alle Apps und die Bereiche der Startseite; CI und Pages bauen daraus. Neue App: `vorlage/README.md`.

**Neuer Chat:** «Mach Aufgabe N aus docs/AUFGABEN.md.» Dort stehen Entscheide, Aufgaben und technische Hinweise.
`taktwerk/docs/STATUS.md` nur für Aufgaben zu Taktwerk lesen.

## Arbeitsweise

- Deutsch, kein scharfes S, keine Gedankenstriche. Kurz erklären: Simon studiert Elektrotechnik, kennt Python und
  LaTeX, wenig Webentwicklung.
- Erst gezielte Fragen zu Unklarem, dann ein kurzer Plan, dann umsetzen. Eigener Branch und PR, CI grün machen,
  mergen erst nach Simons OK (erst dann baut GitHub Pages neu).
- Tokens sparen: nur lesen, was die Aufgabe braucht; lokal nur die betroffenen Tests, die volle Prüfung macht die CI.
- Am Ende: in `docs/AUFGABEN.md` die erledigte Aufgabe auf eine Zeile mit PR kürzen, `docs/UEBERSICHT.md` (Stand
  aller Apps und Fächer) und bei Taktwerk `taktwerk/docs/STATUS.md` nachführen; diese Datei, wenn sich Befehle oder
  Stolpersteine ändern.
- Private Inhalte (Rezepte, Daten aus Taktwerk) kommen nicht auf die öffentliche Website.

## Befehle (im Ordner der App)

```bash
npm ci
npm run typecheck && npm test
npm run build
PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e
npm run db:test        # nur taktwerk, braucht PostgreSQL 16; prüft auch konten/zugang.sql
npm run build:single   # nur taktwerk
VAULT=<Vault-Ordner> npm run build      # nur lernen; ohne VAULT nur die Modulwahl
STUDYHUB=<study-hub-Ordner> npm run build   # nur sprachen
npm run daten          # nur planer: Stundenpläne nach web/public/daten/ (aus der Cloud nicht erreichbar)
node scripts/apps.mjs pruefen   # im Repo-Ordner: apps.json, Bereiche und Ordner
python3 gemeinsam/logo/logo.py  # im Repo-Ordner: Logo und Zeichen der Apps neu erzeugen
```

## Stolpersteine in der Cloud

- PR erstellen: `gh api repos/simonbruder-hub/apps/pulls -f title=... -f head=... -f base=main -F body=@datei`
  (`gh pr create` geht nicht). CI-Logs sind gesperrt; Fehler stehen in den Annotations:
  `gh api repos/simonbruder-hub/apps/check-runs/<id>/annotations`.
- Neuer Branch: zusätzlich `git config --add remote.origin.fetch +refs/heads/<branch>:refs/remotes/origin/<branch>`,
  sonst meldet der Stop-Hook ihn als nicht gepusht.
- `pkill` nur in einem eigenen Aufruf und mit Klammer im Muster: `pkill -f "vite previe[w]"`.
- Taktwerk-E2E: die Config kennt `PW_CHROMIUM` nicht; lokal eine `playwright.local.config.ts` mit
  `launchOptions.executablePath` anlegen (nicht committen) und `npx playwright test -c playwright.local.config.ts`.
- Lernportal: die Diagramme (Mermaid) brauchen Chromium, lokal mit `PW_CHROMIUM=/opt/pw-browsers/chromium`. Pages holt
  Vault und Study Hub mit dem Secret `LERNEN_TOKEN` und baut jede Nacht neu. Inhalte aus `quellen/` im Vault (Skripte
  der Dozierenden) nie kopieren. Namen der Dozierenden nur in `personen` im Vault, nie in diesem öffentlichen
  Repo (auch nicht in Tests, Commits oder PRs).
- `npm run build:single` in Taktwerk überschreibt `download/taktwerk.html`; nicht mitcommitten, ausser gewollt.
- Semesterplaner: Die Stundenpläne der Hochschule (`planer/web/public/daten/`) nie ins Repo, die Tests nutzen
  erfundene Daten. Eigene `.npmrc` mit `legacy-peer-deps=true`, sonst bricht `npm install` ab.
- Unicode-Escapes (Backslash, u, vier Hexziffern) nicht mit dem Write-Werkzeug schreiben, es macht echte Zeichen
  daraus; solche Stellen per Skript schreiben.
- Weitere Hinweise (Desktop-App, Kochbuch-Repo, 3D-Spiele, bekannte wacklige Tests): `docs/AUFGABEN.md`, Abschnitt
  «Technische Hinweise».
