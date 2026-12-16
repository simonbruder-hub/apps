# ET-App

Elektrotechnik an der FHNW lernen: eine Modulwahl und pro Modul eine Lernseite aus Simons Notizen im privaten Vault
(`fhnw-formelsammlungen_overleaf`). Auf der Website unter `/apps/et/app/`, für Suchmaschinen gesperrt (`noindex`).

Pro Modul: Start mit Prüfung und Stand, Trainer (Themen, drei Stufen, immer neue Zahlen), Karten im Stapel, Quiz
(Prüfung auf Zeit oder Üben mit Erklärung), Generalprobe, Fallen mit den eigenen Fehlern, Kapitel zum Nachlesen.
Nicht nur für die Prüfung: «Meine Themen» schränkt das Lernen auf einzelne Themen ein, die eigene Prüfung zieht Fragen
für eine wählbare Dauer, und «Heute wiederholen» bringt Karten und Fehler nach Plan zurück (siehe «Themen und
Wiederholen»).
Das Prüfungsdatum aus den Notizen ist eine Vorgabe: Unter «Die Prüfung» setzt jede Person ihr eigenes Datum oder
«keine Prüfung» (`lernen-<kürzel>-pruefung`); Countdown und Modulwahl rechnen damit.

```bash
npm ci
npm run typecheck && npm test
PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e   # baut zuerst mit dem erfundenen Modul (tests/vault)
VAULT=../../fhnw-formelsammlungen_overleaf PW_CHROMIUM=/opt/pw-browsers/chromium npm run build   # echte Module nach dist/app
node bau.mjs <Vault>/notizen/rads aus    # eine eigenständige Lernseite (zum Beispiel für ein Artifact)
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `module.json` | Modulkatalog: Obergruppen und Module. Nur Module von hier kommen auf die Website, nur mit `zugang: offen` |
| `bau-app.mjs` | ganze App: Modulwahl (`seite/start.html`, `start.js`) und für jedes Modul mit Notizen `bau.mjs --geteilt` |
| `bau.mjs` | eine Lernseite: liest den Modulordner im Vault, schreibt `index.html` und `daten.json` |
| `teile.mjs` | Pfade, Katalog, gemeinsame Dateien (Aussehen, Programm, Schriften, KaTeX), Zeichen |
| `seite/` | Vorlagen und Programm der Seiten (`app.js`, `app.css`) |
| `tests/` | Bau mit dem erfundenen Modul `demo` (`vault/`, `module.json`), Browser-Tests in `e2e/` |

## Was der Bau liest

- `notizen/<kürzel>/00_start.md`: Titel, Tabelle «Prüfung» (Zeile «Wann» mit Datum), Tabelle «Kapitel» mit Stand,
  im Vorspann `personen: [N. Name, Name]` (siehe unten).
- `k<N>_*.md`: Kapitel, daraus Merkkern, Fallen und Schnelltests (Abschnitte `## Merkkern`, `## Fallen`, `## Schnelltests`).
- Vorspann `typ: karten`: Karten aus Callouts `> [!question]-`, Gruppen aus `##`.
- Vorspann `typ: quiz`: Fragen `### F1` in `## Teil ...`, Optionen `- **A**`, Kprim `### F3 (Kprim)` mit `1.` bis `4.`.
  Lösungen in `<name>_loesungen.md` (`typ: loesung`): Tabelle «Schlüssel» und Abschnitte `## F1` mit `**B.**` und `Merke:`.
- `fallenliste.md`: Tabelle mit den eigenen Fehlern (leere Zeilen fallen weg).
- `<kürzel>/web/generalprobe/aufgaben.py` (Python) und `<kürzel>/web/trainer/gen.js` mit `karten.js`, falls vorhanden.
- `quellen/` nie. Mermaid-Diagramme zeichnet Chromium (Playwright) als SVG; ohne Chromium steht ein Hinweis da.

Fehlt etwas oder passt der Schlüssel nicht zur Erklärung, meldet der Bau eine Warnung. Scheitert ein Modul, fehlt auf
der Website nur dieses, die Pages-Seite auf GitHub zeigt den Fehler.

**Namen der Dozierenden** kommen vorerst nicht auf die Website (Simon, 16.12.2026). Der Bau entfernt die Namen aus
`personen` aus allen Texten und aus `trainer/gen.js`: in Klammern, nach «von», «nach» oder «bei» und frei stehend;
den Nachnamen allein (zu «N. Name») nur in Klammern und nach diesen Wörtern, als freies Wort könnte er ein Fachbegriff
sein. Die Liste steht nur im privaten Vault, nie in diesem öffentlichen Repo. Reste und Formen wie «N. Name», die nicht
in der Liste stehen, meldet der Bau als Warnung, auf GitHub ohne den Namen (die Protokolle dort sind öffentlich).

## Themen und Wiederholen

**Themen** leitet der Bau aus den Nummern der Abschnitte ab (`## 2.1 …`, `## FS 3 …`): Hat ein Kapitel mindestens
zwei verschiedene Nummern, ist jede ein Thema, sonst ist das Kapitel ein Thema. Karten erhalten ihr Thema aus der
Gruppe (`## 2.1 …`), Quizfragen aus der Klammer im Teil (`## Teil A (2.1 bis 2.3)`), Fragen der Generalprobe aus
`fs` oder dem Block, Trainer-Themen aus `skript`; ohne Nummer gelten die Themen des Kapitels. Findet der Bau gar
keins, warnt er.

**Meine Themen** (`lernen-<kürzel>-themen`, ohne Eintrag alle) wählt man auf dem Start des Moduls. Karten, Trainer,
eigene Prüfung und «Heute wiederholen» nehmen nur diese Themen.

**Wiederholen nach Plan:** Karten mit «Nochmal» oder «Unsicher» kommen morgen wieder, mit «Gewusst» eine Stufe weiter
(nach 3, 7, 14 und 30 Tagen; vor dem Termin gewusst bleibt die Stufe). Fehler aus Quiz und Trainer kommen nach 1, 3
und 7 Tagen wieder; richtig gelöst rücken sie weiter, nach dem dritten Mal sitzen sie. Kein Abstand reicht über das
Prüfungsdatum hinaus. «Heute wiederholen» im Kopf sammelt, was fällig ist: zuerst Karten, dann Fragen (im Modus
Üben), dann der Trainer. Ältere Stände ohne Plan übernimmt die Seite beim Laden.

**Eigene Prüfung** (`lernen-<kürzel>-dauer`): Fragen aus allen Quiz und der Generalprobe der gewählten Themen,
abwechselnd aus jedem Thema, bis 85 Prozent der Dauer gefüllt sind (Zeit pro Frage aus der Generalprobe, sonst aus
dem Quiz). Auf Zeit, ohne Tipps, Auswertung am Schluss nach Thema; ein Fehler zählt bei der Frage in ihrem Quiz.

Ohne anstehende Prüfung (Datum vorbei oder «keine Prüfung») zeigt der Kopf das Modul statt der Prüfung und die eigene
Prüfung statt der Generalprobe.

## Website

`.github/workflows/pages.yml` holt den Vault mit dem Secret `LERNEN_TOKEN` (nur Lesen) und baut jede Nacht neu, damit
neue Notizen ohne Commit hier erscheinen. Ohne Token entsteht nur die Modulwahl. Neues Modul: Kürzel in `module.json`
eintragen, Notizen im Vault unter `notizen/<kürzel>/`.

## Gestaltung

Wie alle Lernseiten nach `gemeinsam/lern-apps.md`: Akzent Türkisblau (`--akzent`), Band oben in `--flaeche`.
Fortschritt nur im Browser unter `lernen-<kürzel>-*`.

Kopf der Lernseite: links der Pfeil zur Modulwahl, dann Modul und Pille mit der Prüfung, rechts «Alle Apps» zu ViaTempo
(`../../../`; nur im Bau mit `--geteilt`, also nicht im Artifact). Unter 900 px liegen die Bereiche unten in der
Daumenzone; «Alle Apps» zeigt nur das Symbol, wo der Platz knapp ist (unter 600 px und von 900 bis 1023 px), unter
420 px fällt das Zeichen der ET-App weg. Die Modulwahl hat oben rechts ebenfalls «Alle Apps» (`../../`).
