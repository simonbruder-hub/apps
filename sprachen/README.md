# Sprachen

Sprachen lernen auf ViaTempo, unter `/apps/sprachen/app/`, für Suchmaschinen gesperrt (`noindex`). Zurzeit der
Spanisch-Trainer (A1, weitere Niveaus folgen): Heute mit Wiederholungen, Üben, Drill, Probeprüfung.

Der Trainer entsteht im Repo `study-hub` (`faecher/spanisch/`, Quellen in `trainer/`, `npm run spanisch`). Dort steht
auch seine Gestaltung (README, Abschnitt «Gestaltung»). Diese App baut ihn nur ein:

- holt `faecher/spanisch/luecken.html` aus einem Checkout des Study Hub (`STUDYHUB`),
- ersetzt Google Fonts durch die Schriften von ViaTempo (`gemeinsam/schriften/`), damit die Seite keinen fremden Server
  fragt,
- setzt `noindex`, das Zeichen der App und im Kopf des Trainers den Knopf «Alle Apps» wie in den anderen Apps
  (für den Platzhalter `<!--ALLE-APPS-->`, Gestaltung im Trainer; fehlt der Platzhalter, warnt der Bau und setzt die
  Zeile «Zurück zu ViaTempo» darüber).

```bash
npm ci
npm run typecheck && npm test
PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e    # mit dem erfundenen Trainer in tests/studyhub
STUDYHUB=../../study-hub npm run build                    # echter Trainer nach dist/app
```

Ohne `STUDYHUB` entsteht die Seite «Trainer folgt» (so baut die CI). Die Website holt den Study Hub beim Bau selbst
(`.github/workflows/pages.yml`), auch nachts: Änderungen am Trainer erscheinen ohne Commit hier.

Lernstand im Browser unter `spanisch-trainer-v2`, gleich wie im Study Hub: Seiten unter derselben Domain teilen ihn.

Später (Aufgabe 9, Schritt 5): Quiz A1 im gleichen Design, weitere Niveaus und Sprachen, Umzug der Quellen hierher.
