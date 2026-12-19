# Lern-Apps: gemeinsamer Kern

Die Lernseiten von ViaTempo sehen gleich aus und haben doch eigenen Charakter: gleicher Kern, eigene Farbe pro App.
Heute: **Lernportal** (`lernen/`, bis 16.12.2026 ET-App, Türkisblau, Zeichen Doktorhut) und **Sprachen**
(`sprachen/`, Sonnengelb, Zeichen Sprechblasen; der Trainer selbst entsteht im Repo `study-hub` unter
`faecher/spanisch/`). Sprachen ist im Lernportal schon ein Fach und zieht in Schritt 5 ganz hinein; Sonnengelb bleibt
dann die Farbe der Sprachen. Wer eine Lernseite ändert
oder neu baut, hält sich an diese Seite.

## Kern (gleich in allen Lern-Apps)

- **Schriften** aus `gemeinsam/schriften/`: Bricolage Grotesque für Titel und grosse Zahlen, Atkinson Hyperlegible
  17 px für Text und Eingaben, Ziffern in Zahlen und Zeiten mit `tabular-nums`. Auf der Website nie von Google laden.
- **Flächen:** Seite warmweiss (`#FBFAF7`), Karten weiss mit feinen Linien statt Schatten, dunkel ein fast schwarzer
  Grund in der Tönung der App. Text fast schwarz (`#1C1B17` bis `#1C201D`), nie reines Schwarz.
- **Band oben** in der Farbe der App, darauf Marke und Bereiche; auf dem Handy die Bereiche unten (Lernportal) oder als
  Pillen im Band (Sprachen).
- **Formen:** Radien 8, 16 und 28 px, Abstände in Schritten von 4 px, Knöpfe und Chips als Pillen, Ziele mindestens
  40 px (Handy 36 px nur im Band). Knöpfe sinken beim Tippen auf 97 %, ohne Bewegung bei `prefers-reduced-motion`.
- **Farbe als Signal:** Hauptknopf dunkel (Tintenfarbe), die Farbe der App nur für Band, Markierungen und Fokus.
  Grün nur für richtig, Rot nur für falsch und Korrekturen, Gelbbraun für halb richtig.
- **Kontrast:** Text 4.5:1, Ränder von Eingabefeldern und Chips 3:1, hell und dunkel. axe prüft jede Lernseite in der CI.
- **Lernen:** sofortige Rückmeldung mit Erklärung. Fehler kommen wieder (nach drei Aufgaben, dann nach 1, 3 und 7
  Tagen), gewusste Karten nach 3, 7, 14 und 30 Tagen, kein Abstand über die Prüfung hinaus; «Heute wiederholen»
  sammelt, was fällig ist. Stand nur im Browser.
- **Nicht nur für die Prüfung** (Simon, 16.12.2026): Themen wählen («Meine Themen») und eine eigene Prüfung aus den
  gewählten Themen mit wählbarer Dauer (auf Zeit, ohne Hilfe, Auswertung erst am Schluss, nach Thema). Ohne eingetragene
  Prüfung zeigt der Kopf das Fach statt der Prüfung. Gilt für alle Lern-Apps (Lernportal seit PR `simonbruder-hub/apps#29`,
  Sprachen in Schritt 5).
- **Für alle, nicht nur für Simon:** Lernen geht ohne Prüfung (Simon, 17.12.2026). Eine Prüfung trägt jede Person
  selbst ein, Termine aus den Notizen sind nur Vorschläge: Andere Klassen schreiben an anderen Tagen, und Prüfungen
  werden verschoben (Lernportal: «Prüfung eintragen» im Kopf oder unter «Die Prüfung», Schlüssel
  `lernen-<kürzel>-pruefung`). Erst dann kommen Prüfung im Kopf, Countdown und Plan bis zum Prüfungstag. Themen mit
  «(Labor)» im Titel zählen nur fürs Labor. Keine festen Daten in Texten und Aufgaben («wie Teil 2 am 17.12.»),
  sondern «wie in der Prüfung».
- **Website:** `noindex`, keine Anfrage an fremde Server. Weg zurück oben: links der Pfeil eine Ebene zurück, rechts
  «Alle Apps» direkt zu ViaTempo (Symbol mit vier Quadraten wie in Kochbuch und Lohn, auf dem Handy nur das Symbol).
- **Hell und dunkel:** Schalter oben rechts vor «Alle Apps» aus `gemeinsam/thema.js`, eine Einstellung für ganz
  ViaTempo (Anleitung in `gemeinsam/README.md`).
- **Installieren und offline** (16.12.2026): jede Lern-App einzeln installierbar. Die Startseite der App ist nach dem
  ersten Besuch offline da, jeder Inhalt (Modul, Niveau) nach dem ersten Öffnen ganz; mit Netz gilt immer der neuste
  Stand. Ein Haken zeigt, was gespeichert ist. Vorbild: `lernen/seite/sw.js` (Abschnitt «Installieren und offline» in
  `lernen/README.md`). Zieht eine App um, leitet die alte Adresse weiter und ein letzter Service Worker räumt ihren
  Speicher (Abschnitt «Umzug von der ET-App» dort).
- **Speicher:** alle Apps teilen sich die Adresse `simonbruder-hub.github.io`, darum jeder Schlüssel im `localStorage`
  mit eigenem Vorsatz: `lernen-<kürzel>-*` und `lernen-studiengang` (Lernportal), `spanisch-trainer-v2` (Sprachen), `semesterplaner.*`
  (Semesterplaner); gemeinsam nur `viatempo.theme` (hell oder dunkel).

## Pro App

| | Lernportal | Sprachen |
|---|---|---|
| Farbe hell | Türkisblau `#0E6F8A`, Band `#0A3A4C` | Sonnengelb, Band `#FFCD2E` mit dunkler Schrift |
| Farbe dunkel | `#68C6E0` auf `#0E1316` | Band `#3A2D00` mit `#FFD95C`, Grund `#12110E` |
| Werte | `lernen/seite/app.css` (`:root`) | `study-hub`: `faecher/spanisch/trainer/seite.html` (`:root`, README «Gestaltung») |
| Besonderheit | bewegtes Bild pro Modul, Formeln mit KaTeX, Formelsammlung zum Drucken (A4) und Abfragen | Eingabefelder im Text wie im Arbeitsheft, Akzent-Tasten |

Eine neue Lern-App bekommt eine eigene Farbe (Kontrast mit `startseite/test_bau.py` prüfen), ein Zeichen in
`gemeinsam/logo/logo.py` und übernimmt sonst diesen Kern.
