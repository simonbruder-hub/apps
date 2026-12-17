# Lernportal

Die Module der FHNW lernen, nach Fächern: eine Modulwahl und pro Modul eine Lernseite aus Simons Notizen im privaten
Vault (`fhnw-formelsammlungen_overleaf`). Auf der Website unter `/apps/lernen/app/`, für Suchmaschinen gesperrt
(`noindex`). Bis 16.12.2026 hiess es ET-App (`/apps/et/app/`, leitet weiter, siehe «Umzug von der ET-App»).

Pro Modul: Start mit Prüfung und Stand, Trainer (Themen, drei Stufen, immer neue Zahlen), Karten im Stapel, Quiz
(Prüfung auf Zeit oder Üben mit Erklärung), Generalprobe, Fallen mit den eigenen Fehlern, Kapitel zum Nachlesen.
Nicht nur für die Prüfung: «Meine Themen» schränkt das Lernen auf einzelne Themen ein, die eigene Prüfung zieht Fragen
für eine wählbare Dauer, und «Heute wiederholen» bringt Karten und Fehler nach Plan zurück (siehe «Themen und
Wiederholen»).
Das Prüfungsdatum aus den Notizen ist eine Vorgabe: Unter «Die Prüfung» setzt jede Person ihr eigenes Datum oder
«keine Prüfung» (`lernen-<kürzel>-pruefung`); Countdown und Modulwahl rechnen damit.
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
| `module.json` | Modulkatalog: Studiengänge, Fächer und Module (siehe «Katalog»). Nur Module von hier kommen auf die Website |
| `bau-app.mjs` | ganze App: Modulwahl (`seite/start.html`, `start.js`) und für jedes Modul mit Notizen `bau.mjs --geteilt` |
| `bau.mjs` | eine Lernseite: liest den Modulordner im Vault, schreibt `index.html` und `daten.json` |
| `teile.mjs` | Pfade, Katalog, gemeinsame Dateien (Aussehen, Programm, Schriften, KaTeX), Zeichen |
| `seite/` | Vorlagen und Programm der Seiten (`app.js`, `app.css`), Service Worker `sw.js`, Icons zum Installieren |
| `scripts/icons.mjs` | Icons aus dem Zeichen (`gemeinsam/logo/app-lernen.svg`): rund, maskable und PNGs, eingecheckt in `seite/` |
| `tests/` | Bau mit dem erfundenen Modul `demo` (`vault/`, `module.json`), Browser-Tests in `e2e/` |

## Katalog

`module.json` hat drei Listen:

- `studiengaenge`: `id`, `kurz` und `name` (heute nur EIT). Ab zwei Studiengängen zeigt die Modulwahl den Filter «Mein
  Studiengang» (Speicher `lernen-studiengang`, leer heisst alle); Fächer ohne passendes Modul verschwinden.
- `gruppen`: die Fächer in der Reihenfolge der Modulwahl. Jedes Modul steht nur einmal, auch wenn es in mehreren
  Studiengängen vorkommt (Mathematik, Physik, Sprachen); im Fach zuerst Grundlagen, dann Vertiefung.
- `module`: `kuerzel` (klein, wie in der Modultabelle der FHNW), `name`, `gruppe`, `zugang` (`offen` für alle; andere
  Werte, später `fhnw` mit Login, baut die App noch nicht) und `studiengaenge` (ohne Angabe für alle). Ein Modul mit
  eigener App bekommt `adresse` (relativ zur Modulwahl, zum Beispiel Spanisch `../../sprachen/app/`), `abzeichen`
  (bis vier Grossbuchstaben oder Ziffern) und `text`: Die Modulwahl verlinkt es nur, ohne Notizen und ohne Speicher im
  Lernportal; ohne Netz ist die Zeile gedämpft.

Der Bau bricht ab bei doppeltem Kürzel, unbekanntem Fach oder Studiengang und bei einer Adresse, die nicht relativ ist
(nie auf einen fremden Server).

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

## Installieren und offline

Die Modulwahl bringt ein Manifest (`manifest.webmanifest`) und einen Service Worker (`sw.js`, Vorlage in
`seite/sw.js`) für `/apps/lernen/app/` mit. Er speichert beim ersten Besuch die Modulwahl mit Programm, Aussehen,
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
Zeile, Speicher `viatempo-lernen-1` wie in `sw.js`); ohne Netz sind die übrigen gedämpft. «Als App installieren» erscheint
unten, wenn der Browser es anbietet (Chrome, Edge, Android); auf iPhone und iPad steht dort ein Hinweis für Safari.
Die Browsertests laufen ohne Service Worker (`serviceWorkers: 'block'`), nur `tests/e2e/offline.spec.mjs` erlaubt ihn
und stellt dafür einen eigenen Server ab.

## Website

`.github/workflows/pages.yml` holt den Vault mit dem Secret `LERNEN_TOKEN` (nur Lesen) und baut jede Nacht neu, damit
neue Notizen ohne Commit hier erscheinen. Ohne Token entsteht nur die Modulwahl. Neues Modul: Kürzel in `module.json`
eintragen, Notizen im Vault unter `notizen/<kürzel>/`.

## Umzug von der ET-App

`.github/pages-legacy/et/` liegt auf der Website unter `/apps/et/`: Die Seiten leiten `/apps/et/`, `/apps/et/app/` und
jedes frühere Modul (rads, msee, mev, ele) an dieselbe Stelle im Lernportal weiter, mit Suche und Anker. `et/app/sw.js`
ersetzt den Service Worker der ET-App: Er löscht ihren Speicher (`viatempo-et-*`), übernimmt auch Fenster, die eine
alte Seite aus dem Browser-Cache zeigen (GitHub Pages erlaubt 10 Minuten), schickt sie ins Lernportal und meldet sich
ab. Lernstand und Prüfungsdaten (`lernen-<kürzel>-…`) bleiben, sie hängen nicht an der Adresse. Geprüft am 17.12.2026
mit der installierten ET-App (alte Modulwahl und RADS aus dem Browser-Cache, alter Service Worker schon abgemeldet).
Wer die ET-App installiert hat, entfernt sie und installiert das Lernportal neu; sonst öffnet sie das Lernportal in
einem Browserfenster.

## Gestaltung

Wie alle Lernseiten nach `gemeinsam/lern-apps.md`: Akzent Türkisblau (`--akzent`), Band oben in `--flaeche`.
Fortschritt nur im Browser unter `lernen-<kürzel>-*`.

Kopf der Lernseite: links der Pfeil zur Modulwahl, dann Modul und Pille mit der Prüfung, rechts «Alle Apps» zu ViaTempo
(`../../../`; nur im Bau mit `--geteilt`, also nicht im Artifact). Unter 900 px liegen die Bereiche unten in der
Daumenzone; «Alle Apps» zeigt nur das Symbol, wo der Platz knapp ist (unter 600 px und von 900 bis 1023 px), unter
420 px fällt das Zeichen des Lernportals weg. Die Modulwahl hat oben rechts ebenfalls «Alle Apps» (`../../`).
