# ET-App

Elektrotechnik an der FHNW lernen: eine Modulwahl und pro Modul eine Lernseite aus Simons Notizen im privaten Vault
(`fhnw-formelsammlungen_overleaf`). Auf der Website unter `/apps/et/app/`, für Suchmaschinen gesperrt (`noindex`).

Pro Modul: Start mit Prüfung und Stand, Trainer (Themen, drei Stufen, immer neue Zahlen, in Ruhe oder auf Zeit), Karten im Stapel, Quiz
(Prüfung auf Zeit oder Üben mit Erklärung), Generalprobe, Formelsammlung (nachschlagen, als A4 drucken, abfragen),
Fallen mit den eigenen Fehlern, Kapitel zum Nachlesen.
Nicht nur für die Prüfung: «Meine Themen» schränkt das Lernen auf einzelne Themen ein, die eigene Prüfung zieht Fragen
für eine wählbare Dauer, und «Heute wiederholen» bringt Karten und Fehler nach Plan zurück (siehe «Themen und
Wiederholen»).
Lernen geht ohne Prüfung: Wer will, trägt seine Prüfung ein («Prüfung eintragen» im Kopf oder unter «Die Prüfung»,
das Datum aus den Notizen als Vorschlag, `lernen-<kürzel>-pruefung`). Erst dann zeigen Kopf, Countdown und Modulwahl
die Prüfung, und der Plan endet vor dem Prüfungstag.
Installierbar und offline: die Modulwahl gleich, jedes Modul nach dem ersten Öffnen ganz (siehe «Installieren und
offline»).

```bash
npm ci
npm run typecheck && npm test
PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e   # baut zuerst mit dem erfundenen Modul (tests/vault)
VAULT=../../fhnw-formelsammlungen_overleaf PW_CHROMIUM=/opt/pw-browsers/chromium npm run build   # echte Module nach dist/app
node bau.mjs <Vault>/notizen/rads aus    # eine eigenständige Lernseite (zum Beispiel für ein Artifact)
PW_CHROMIUM=/opt/pw-browsers/chromium npm run icons   # Icons zum Installieren neu, nach einer Änderung am Zeichen
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `module.json` | Modulkatalog: Obergruppen und Module. Nur Module von hier kommen auf die Website, nur mit `zugang: offen` |
| `bau-app.mjs` | ganze App: Modulwahl (`seite/start.html`, `start.js`) und für jedes Modul mit Notizen `bau.mjs --geteilt` |
| `bau.mjs` | eine Lernseite: liest den Modulordner im Vault, schreibt `index.html` und `daten.json` |
| `teile.mjs` | Pfade, Katalog, gemeinsame Dateien (Aussehen, Programm, Schriften, KaTeX), Zeichen |
| `seite/` | Vorlagen und Programm der Seiten (`app.js`, `app.css`), Service Worker `sw.js`, Icons zum Installieren |
| `scripts/icons.mjs` | Icons aus dem Zeichen (`gemeinsam/logo/app-et.svg`): rund, maskable und PNGs, eingecheckt in `seite/` |
| `tests/` | Bau mit dem erfundenen Modul `demo` (`vault/`, `module.json`), Browser-Tests in `e2e/` |

## Was der Bau liest

- `notizen/<kürzel>/00_start.md`: Titel, Tabelle «Prüfung» (Zeile «Wann» mit Datum), Tabelle «Kapitel» mit Stand,
  im Vorspann `personen: [N. Name, Name]` und `ersatz: [Name = Wort]` (siehe unten).
- `k<N>_*.md`: Kapitel, daraus Merkkern, Fallen und Schnelltests (Abschnitte `## Merkkern`, `## Fallen`, `## Schnelltests`).
- Vorspann `typ: karten`: Karten aus Callouts `> [!question]-`, Gruppen aus `##`.
- Vorspann `typ: quiz`: Fragen `### F1` in `## Teil ...`, Optionen `- **A**`, Kprim `### F3 (Kprim)` mit `1.` bis `4.`.
  Lösungen in `<name>_loesungen.md` (`typ: loesung`): Tabelle «Schlüssel» und Abschnitte `## F1` mit `**B.**` und `Merke:`.
- `fallenliste.md`: Tabelle mit den eigenen Fehlern (leere Zeilen fallen weg).
- `formeln.md`: Formelsammlung des Moduls (siehe «Formelsammlung»).
- `<kürzel>/web/generalprobe/aufgaben.py` (Python) und `<kürzel>/web/trainer/gen.js` mit `karten.js`, falls vorhanden.
- `quellen/` nie. Mermaid-Diagramme zeichnet Chromium (Playwright) als SVG; ohne Chromium steht ein Hinweis da.

Fehlt etwas oder passt der Schlüssel nicht zur Erklärung, meldet der Bau eine Warnung. Scheitert ein Modul, fehlt auf
der Website nur dieses, die Pages-Seite auf GitHub zeigt den Fehler.

**Namen der Dozierenden** kommen vorerst nicht auf die Website (Simon, 16.12.2026). Der Bau entfernt sie aus allen
Texten und aus `trainer/gen.js`. Es gelten die Namen aus `personen` aller Module (Dozierende unterrichten oft mehrere
Module) und die Namen unter `namen` in `lernportal.json`. Listen, Klammern und «von», «nach» oder «bei» fallen ganz weg,
der Nachname allein (zu «N. Name») überall, klein geschrieben auch in Code, Dateinamen und Ankern (`name_beispiele`,
`k2_name`). Heisst ein Teil eines Moduls nach einer Person («Teil Name»), setzt `ersatz: [Name = Wort]` im Vorspann von
`00_start.md` dieses Moduls dort ein neutrales Wort ein (zum Beispiel «Teil Batterie»), sonst fällt der Name weg. Die
Listen stehen nur im privaten Vault, nie in diesem öffentlichen Repo. Reste und Formen wie «N. Name», die in keiner
Liste stehen, meldet der Bau als Warnung, auf GitHub ohne den Namen (die Protokolle dort sind öffentlich). Ist
`lernportal.json` kaputt, fehlt das Modul lieber auf der Website, als dass Namen darauf kommen.

## Themen und Wiederholen

**Themen** leitet der Bau aus den Nummern der Abschnitte ab (`## 2.1 …`, `## FS 3 …`): Hat ein Kapitel mindestens
zwei verschiedene Nummern, ist jede ein Thema, sonst ist das Kapitel ein Thema. Karten erhalten ihr Thema aus der
Gruppe (`## 2.1 …`), Quizfragen aus der Klammer im Teil (`## Teil A (2.1 bis 2.3)`), Fragen der Generalprobe aus
`fs` oder dem Block, Trainer-Themen aus `skript`; ohne Nummer gelten die Themen des Kapitels. Findet der Bau gar
keins, warnt er. Endet der Abschnitt mit der Nummer (oder das Kapitel, wenn es ein Thema ist) auf «(Labor)», zählt das
Thema nur fürs Labor: Es trägt das Zeichen «Labor», und wer eine Prüfung einträgt und alle Themen gewählt hat, lernt
danach ohne diese Themen.

**Meine Themen** (`lernen-<kürzel>-themen`, ohne Eintrag alle) wählt man auf dem Start des Moduls. Karten, Trainer,
eigene Prüfung und «Heute wiederholen» nehmen nur diese Themen.

**Zeit im Trainer:** Standard ist «In Ruhe»: beim Rechnen keine Uhr und keine Zeitangabe, nach der Lösung die Zeit
und der Schnitt des Aufgabentyps. «Auf Zeit» (`lernen.aufzeit`, gilt für alle Module) zeigt Uhr und Zielzeit: den
eigenen Schnitt (Median der letzten fünf Zeiten, ab drei), sonst die Schätzung `min` aus `gen.js` mal 2, mindestens
eine Minute. Die Uhr steht, solange die Seite im Hintergrund oder ein anderer Bereich offen ist. Gespeichert werden
pro Aufgabentyp die letzten zehn Zeiten (`zeiten` im Stand des Trainers), nur Lösungen im ersten Versuch, mit oder
ohne Tipp, und höchstens 30 Minuten. Die Themen zeigen in der gewählten Stufe den Schnitt der letzten fünf Zeiten und
«schneller» oder «langsamer» (pro Aufgabentyp die letzten zwei gegen die vier davor, ab zehn Prozent).

**Wiederholen nach Plan:** Karten und Formeln mit «Nochmal» oder «Unsicher» kommen morgen wieder, mit «Gewusst» eine Stufe weiter
(nach 3, 7, 14 und 30 Tagen; vor dem Termin gewusst bleibt die Stufe). Fehler aus Quiz und Trainer kommen nach 1, 3
und 7 Tagen wieder; richtig gelöst rücken sie weiter, nach dem dritten Mal sitzen sie. Kein Abstand reicht über das
Prüfungsdatum hinaus. «Heute wiederholen» im Kopf sammelt, was fällig ist: zuerst Karten, dann Formeln, dann Fragen (im
Modus Üben), dann der Trainer. Ältere Stände ohne Plan übernimmt die Seite beim Laden.

**Eigene Prüfung** (`lernen-<kürzel>-dauer`): Fragen aus allen Quiz und der Generalprobe der gewählten Themen,
abwechselnd aus jedem Thema, bis 85 Prozent der Dauer gefüllt sind (Zeit pro Frage aus der Generalprobe, sonst aus
dem Quiz). Auf Zeit, ohne Tipps, Auswertung am Schluss nach Thema; ein Fehler zählt bei der Frage in ihrem Quiz.

Ohne eingetragene Prüfung (oder wenn sie vorbei ist) zeigt der Kopf das Modul statt der Prüfung, die eigene Prüfung
statt der Generalprobe und darunter «Prüfung eintragen».

## Formelsammlung

`notizen/<kürzel>/formeln.md` (Vorspann `modul` und `stand`, kein `typ`) ergibt den Bereich «Formeln»:

```markdown
# msee Formelsammlung

Vorzeichen und Bezeichnungen, die überall gelten (wahlweise).

## 3 Elektrochemie

Text vor der ersten Karte steht unter dem Titel (wahlweise).

### Ladung und Stoffmenge

- Faraday: $Q = z\,n\,F$
- Spezifische Ladung: $q_{th} = \dfrac{z\,F}{M}$

Zeichen: $Q$ Ladung in C; $z$ Elektronen pro Formelumsatz;
$n$ Stoffmenge in mol

Hinweis: Siehe [Kapitel 3](k3_chemie/k3_chemie.md).
```

- `##` ist ein Bereich. Seine Nummer ordnet ihn dem Thema mit derselben Nummer zu (wie bei den Karten), «(Labor)» am
  Ende wie bei den Themen. Ein Bereich ohne Nummer (zum Beispiel Konstanten) ist immer dabei.
- `###` ist eine Karte mit 1 bis 5 Formeln `- Name: $Formel$`, darunter `Zeichen:` (Semikolon trennt, umbrochene
  Zeilen gehören dazu) und wahlweise `Hinweis:`. Alles andere, Karten ohne oder mit mehr als 5 Formeln, doppelte Namen
  und Bereiche mit einer Nummer ohne Thema meldet der Bau als Warnung.

Die Seite zeigt die Bereiche aus «Meine Themen» in zwei Spalten, was man sieht, druckt und fragt man ab. **Drucken**
ergibt A4 hoch in zwei Spalten, keine Karte über zwei Seiten, immer hell, oben Modul und Stand, unten «Seite 1 von 2»
(Kopf und Fuss in Chrome und Edge, andere Browser drucken ohne). **Abfragen** zeigt den Namen einer Formel: aufschreiben,
aufdecken, bewerten wie bei den Karten, mit demselben Plan (`boxen`, Fehler in Fallen als «Formel»).

## Installieren und offline

Die Modulwahl bringt ein Manifest (`manifest.webmanifest`) und einen Service Worker (`sw.js`, Vorlage in
`seite/sw.js`) für `/apps/et/app/` mit. Er speichert beim ersten Besuch die Modulwahl mit Programm, Aussehen,
Schriften und KaTeX (rund 0.85 MB) und jedes Modul beim ersten Öffnen ganz: Seite, `daten.json` und `trainer/gen.js`
(Stand 16.12.2026: RADS 4.3 MB, MSEE 3 MB, ELE 2.1 MB, über das Netz gepackt deutlich weniger). Hatte die Seite beim
allerersten Besuch noch keinen Service Worker, bittet sie ihn danach um ihr Modul.

Mit Netz gilt immer der neuste Stand (Netz zuerst). Antwortet das Netz nicht innert 3 s, kommt der gespeicherte Stand,
und eine Seite aus dem Speicher holt auch ihre Teile von dort, damit Programm und Daten zusammenpassen. Ohne Netz und
ohne gespeichertes Modul kommt eine kurze Seite «Ohne Netz». Der Bau schreibt die Liste der Dateien und eine Fassung aus
ihrem Inhalt in `sw.js`; ändert sich etwas, holt der Service Worker beim nächsten Besuch mit Netz die Modulwahl und alle
gespeicherten Module neu. Darum gibt der Bau bei gleichen Notizen genau gleiche Dateien (Diagramme mit festem
`handDrawnSeed`), sonst gäbe es jede Nacht eine neue Fassung.

Die Modulwahl zeigt einen Haken am Kürzel, wenn alle Dateien eines Moduls gespeichert sind (`data-dateien` an der
Zeile, Speicher `viatempo-et-1` wie in `sw.js`); ohne Netz sind die übrigen gedämpft. «Als App installieren» erscheint
unten, wenn der Browser es anbietet (Chrome, Edge, Android); auf iPhone und iPad steht dort ein Hinweis für Safari.
Die Browsertests laufen ohne Service Worker (`serviceWorkers: 'block'`), nur `tests/e2e/offline.spec.mjs` erlaubt ihn
und stellt dafür einen eigenen Server ab.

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
