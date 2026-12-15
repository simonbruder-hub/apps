# Übersicht: Apps, Fächer, Ideen

Stand 15.12.2026. Hier steht auf einer Seite, was es gibt, was offen ist und welche Ideen anstehen. Entscheide und
Schritte stehen in [AUFGABEN.md](AUFGABEN.md), Einzelheiten in den Dateien der Apps. Nach jeder Aufgabe nachführen.

Begriffe: **fertig**, **teilweise** (begonnen oder Gerüst), **geplant** (entschieden, noch nicht begonnen), **Idee**
(noch nicht entschieden).

## 1 Fächer

### Elektrotechnik

| Fach | Formelsammlung (LaTeX) | Formelbuch (Study Hub) | Notizen, Karten, Quiz | Trainer | Lernlabor |
| --- | --- | --- | --- | --- | --- |
| RADS | fertig: Kompakt, Teile 1 bis 4, Gesamt, Handnotiz | nein | Kapitel 2 und 3 fertig, Kapitel 1 Gerüst; Karten und Quiz zu Kapitel 2 | fertig: 3 Stufen, dazu eine Generalprobe | nein |
| RtGl | teilweise: Reserve in RADS Teil 1 (PID, Einstellregeln, Zweipunktregler) | nein | nein | geplant | nein |
| Grundlagen: Gleichstrom, Wechselstrom, Schaltvorgänge | nein | 22 Knoten | nein | nein | 16 Aufgaben in 3 Stufen |
| Wärmetransport | nein | 2 Knoten | nein | nein | nein |
| Elektromagnetismus | nein | nein | nein | nein | Platzhalter |

- **Weitere Module:** Die Liste aller Module (Semester, Grundlagen bis Vertiefung) fehlt noch. Die Modulcodes im
  Formelbuch sind Beispiele (ETG1, ETG2, LEL).
- **RADS** hat dazu MATLAB- und Simulink-Vorlagen, ein Python-Skript zum Prüfen von Zustandsraum-Rechnungen und eine
  Fallenliste.
- **Prüfungen als eigene LaTeX-Fassung** gibt es noch für kein Fach (geplant in der ET-App). Eine Probeprüfung steht
  in RADS Teil 2.
- **Ablage** für Skripte, Übungen und alte Prüfungen: im Study Hub gebaut, ohne Server noch leer.

Wo es liegt: Formelsammlung und Notizen im privaten Repo `fhnw-formelsammlungen_overleaf` (Overleaf und Obsidian),
Formelbuch, Ablage und Spanisch im Repo `study-hub`, das Lernlabor in `lernlabor/`. Der RADS-Trainer und die
Generalprobe sind Artifacts auf claude.ai und noch in keinem Repo.

### Sprachen

| Fach | Zusammenfassungen | Übungen mit Lösungen | Quiz | Prüfungstrainer |
| --- | --- | --- | --- | --- |
| Spanisch A1 | fertig | fertig | fertig | fertig: Lücken, Lesen, ganze Verbtabellen, Probeprüfung |
| Spanisch A2 und höher | geplant | geplant | geplant | geplant |

### Ideen zum Lernen

- Jede Aufgabe aus einer Quelle: digital lösen oder als PDF aus LaTeX herunterladen (Wunsch, geplant in der ET-App).
- Karten aus Obsidian (Callout `[!question]-`) automatisch in die App holen und nach Plan wiederholen
  (Spaced Repetition).
- Die Fallenliste als eigenes Quiz: gezielt die eigenen Fehler üben.
- Vom Knoten im Formelbuch direkt zu passenden Aufgaben im Trainer und zurück.
- Prüfungsmodus auf Zeit, mit Auswertung pro Thema.
- MATLAB-, Simulink- und PLECS-Vorlagen pro Modul zum Herunterladen.
- Lernlabor ausbauen: Diode, Transistor, Operationsverstärker; Fächer Elektromagnetismus, Physik, Chemie, Mathematik.
- Taktwerk und ET-App verbinden: Ein Pomodoro startet direkt eine Runde im Trainer.

## 2 Apps

### Live auf der Website

**Startseite und Designsystem** (`startseite/`, `gemeinsam/`)
- Stand: live seit 15.12.2026, Stilseite unter `/apps/stil/`, Tests für Kontrast und Barrierefreiheit.
- Offen: Infoseite pro App; Datenschutz, Impressum, Lizenz.
- Ideen: Knopf «Installieren» pro App; zuletzt benutzte Apps zuerst.

**Taktwerk** (Lernen, Arbeiten)
- Stand: Pomodoro und Stechuhr, Abgleich über das Konto, Desktop-App 1.1.0, 10 Pausenspiele.
- Offen: Projekte, Kalender und Excel-Import (Phasen 2 bis 4), CSV-Export, mehr Browsertests, Updater beim nächsten
  Release prüfen; Code-Audit für Timer, Oberfläche, Excel, Spiele und Desktop-App.
- Ideen: Spiele aufräumen (Abschnitt 3), Android über Tauri, iPhone mit Web Push, Verbindung zur ET-App.

**Kochbuch** (Alltag)
- Stand: Rezepte filtern, Portionen, Einkauf; die Rezepte kommen aus dem privaten Repo. Code-Audit erledigt.
- Offen: auf dem Handy prüfen, Grundvorrat anpassen; im Kochbuch-Repo Overleaf abgleichen und die Einteilung
  durchsehen.
- Ideen: Buch mit mehr Charakter (Geschichten, Geheimtipps), Rezepte über das Konto synchronisieren, Einkaufszettel
  an den Haushalt (sobald dort M6 steht), Wochenplan.

**Lohnrechner** (Arbeiten)
- Stand: Monatslohn und Stundenlohn umrechnen, nach der Excel-Vorlage.
- Offen: Code-Audit.
- Ideen: Hilfe für die Lohnvorstellung beim Bewerben (entschieden), Netto aus Brutto mit den üblichen Abzügen.

**Haushalt** (Alltag, Repo `haushaltskasse-app`)
- Stand: Module M1 bis M5 veröffentlicht, bis Budget und Sparziele.
- Offen bei Simon: Konto einrichten (`konten/README.md`), auf dem Handy testen (Scanner, KI-Scan, Budget), einen
  Export von Cumulus oder Supercard für den Import liefern. Im Code: «Abmelden» meldet alle Geräte ab.
- Geplant: M6 Rechnungen und Planung (QR-Rechnung, Garantien, Einkaufsliste), M7 alte Daten übernehmen. Danach
  fällt «Kasse unterwegs» weg.

**Lernlabor** (Lernen)
- Stand: Elektrotechnik mit 16 Aufgaben in 3 Stufen, stillgelegt.
- Geplant: Umzug in die ET-App.

### Noch nicht online

**Study Hub** (Lernen, Repo `study-hub`)
- Stand: Formelbuch mit 24 Knoten, Ablage mit Login, Semesterplaner, Spanisch A1. GitHub Pages ist aus, Supabase
  fehlt.
- Offen: Repo privat stellen (Wunsch), Supabase einrichten, Studienplan eintragen, Knoten mit den Skripten abgleichen,
  echte Modulcodes, 5 Regeln im Semesterplaner ersetzen, die aus fremdem Code (AGPL) stammen.
- Geplant: wird Teil der ET-App; Spanisch zieht in die Sprachen-App.

**Vorlage** (`vorlage/`, nicht veröffentlicht)
- Offen: auf das neue Design umstellen, beim Bau der Sprachen-App.

### Geplant

| App | Bereich | Inhalt |
| --- | --- | --- |
| Sprachen-App | Lernen | Spanisch A1 aus dem Study Hub, dann A2 und höher |
| ET-App | Lernen | alle Module der Elektrotechnik: Modul wählen, Prüfungen digital lösen oder als PDF laden, Trainer, Formelbuch, Lernlabor, Ablage |
| Lebenslauf-App | Bewerben | Formular oder LaTeX-Vorlage, Designs, Farben, Foto, Sprachen mit Regler; Lebenslauf, Brief, Dossier oder einzelne Bausteine |
| Bewerbungs-Tracker | Bewerben | Stellen, Status, Fristen, Nachfassen; die Daten bleiben im Browser |

## 3 Qualität

Nach dem Ausbau, eine App pro Chat. Ziel: Jede App läuft sauber, lässt sich einzeln installieren, passt zur Familie
und hat trotzdem ihren eigenen Charakter.

### Prüfliste

| Bereich | Massstab |
| --- | --- |
| Design | Tokens aus `gemeinsam/`, Kontrast 4.5:1 für Text und 3:1 für Ränder, Ziele 44 px, eine Hauptaktion pro Ansicht, leere Zustände mit erstem Schritt |
| Charakter | eigene Farbe und eigenes Zeichen, eine Besonderheit, die nur diese App hat |
| Sicherheit | keine Schlüssel im Code, Regeln der Datenbank getestet, Content Security Policy, Abhängigkeiten aktuell |
| Stabilität | Unit- und Browsertests in der CI, keine wackligen Tests |
| Tempo | Start unter 2 s auf dem Handy, Antwort auf Eingaben unter 400 ms |
| Installieren | einzeln als App installierbar, läuft offline; Taktwerk zusätzlich als Desktop-App |
| Datenschutz | keine privaten Inhalte öffentlich, Daten auf dem Gerät oder im eigenen Konto |
| Texte | kurz und direkt, Schweizer Schreibweise |

### Stand pro App

| App | Design angeglichen | Code-Audit | Browsertests | Installierbar |
| --- | --- | --- | --- | --- |
| Startseite | ja | offen | ja | nicht nötig |
| Taktwerk | nein | teilweise (Konto und Abgleich) | ja | ja, auch als Desktop-App |
| Kochbuch | nein | ja | ja | ja |
| Lohnrechner | nein | offen | ja | ja |
| Haushalt | nein | offen | ja | ja |
| Lernlabor | nein | offen | ja | ja |
| Study Hub | nein | offen | ja | ja |

### Taktwerk-Spiele

Ziel: wenige, dafür gute Spiele. Simon spielt jedes an und entscheidet: behalten, verbessern oder entfernen.
Entfernte Spiele bleiben in der Git-Geschichte und lassen sich zurückholen.

| Spiel | 3D-Fassung | Entscheid |
| --- | --- | --- |
| Space Rider | nein | offen |
| Hummelflug | nein | offen |
| Grand Prix | nein | offen |
| Waldjagd | nein | offen |
| Sudoku | nein | offen |
| Geschenkejagd | nein | offen |
| Kürbismann | ja | offen |
| Dschungelschlange | Idee | offen |
| Baustellen-Run | ja | offen |
| Memory | nein | offen |

## 4 Offene Entscheide

1. Was ist offen, was nur mit FHNW-Login: Formelbuch, Lernlabor, Sprachen-App, Lebenslauf-App, Formelsammlungen,
   Prüfungen, Ablage.
2. Reihenfolge der Schritte: Fundament, Sprachen-App, ET-App, Lebenslauf-App, Qualität, Testen und Anbieten.
3. Liste aller Module.
4. RADS-Trainer und Generalprobe als HTML-Dateien ins Repo holen.
5. Nächste Prüfungstermine, damit das passende Fach zuerst kommt.
