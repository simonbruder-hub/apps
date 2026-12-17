# Übersicht: Apps, Fächer, Ideen

Stand 17.12.2026. Hier steht auf einer Seite, was es gibt, was offen ist und welche Ideen anstehen. Entscheide und
Schritte stehen in [AUFGABEN.md](AUFGABEN.md), Einzelheiten in den Dateien der Apps. Nach jeder Aufgabe nachführen.

Begriffe: **fertig**, **teilweise** (begonnen oder Gerüst), **geplant** (entschieden, noch nicht begonnen), **Idee**
(noch nicht entschieden).

## 1 Fächer

### Module

Sechs Obergruppen nach Themen (Entscheid vom 15.12.2026), darunter die Module mit Kürzel aus der
[Modultabelle der FHNW](https://www.fhnw.ch/de/technik-umwelt/studium/rund-ums-studium/modultabellen/modultabelle-eit-ab-25hs_final_sg-3.pdf).
Sie gilt ab Studienbeginn HS25, für frühere Jahrgänge können Namen abweichen. Eine Auswahl, weitere Module aus der
Tabelle jederzeit. Ein Modul kommt in die App, wenn Simon es braucht. **Fett:** die Module der nächsten Prüfungen.

| Obergruppe | Module |
| --- | --- |
| Mathematik | lalg1 Lineare Algebra 1, alg Algebra, an1 bis an3E Analysis 1 bis 3, mds Modellieren dynamischer Systeme, wst Wahrscheinlichkeitstheorie und Statistik |
| Physik | mech Mechanik, wus Wärme und Strahlung, elmag Elektromagnetismus, sww Schwingungen und Wellen, thd Thermodynamik, werkE Werkstoffe |
| Elektrotechnik und Elektronik | aet1 und aet2 Allgemeine Elektrotechnik, ant Analogtechnik, astGL Analoge Schaltungstechnik, dt1 und dt2 Digitaltechnik, emtL Labor Elektrische Messtechnik, mst Mess- und Sensortechnik |
| Signale und Regelung | siv Signalverarbeitung, dsvGL und dsv Digitale Signalverarbeitung, komGL Kommunikationstechnik, rtGL Regelungstechnik Grundlagen, **rads Reglerauslegung für dynamische Systeme** |
| Energie und Antriebe | eetGL Elektrische Energietechnik, leaGL Leistungselektronik und Antriebe, **ele Effiziente Leistungselektronik**, dya Dynamische Antriebe, **mev Moderne Energieversorgung**, spe Smart Power Engineering, **msee Moderne Speichertechnologien für elektrische Energie**, enau Energieautomation, enwi Energiewirtschaft |
| Informatik | oop1 und oop2 Objektorientierte Programmierung, spy Scientific Python, mcGL Mikrocontroller, dnet Datennetze, matl MATLAB-Workshop, pyws Python-Workshop |

Sprachen haben eine eigene App: Spanisch, später Englisch (den1, den2, ten1, ten2).

**Nächste Prüfungen** (Stand 16.12.2026): rads Test 2 am 16.12., msee Teil 1 Batterie und Spanisch am 17.12.;
danach mündlich mev, rads und ele; dann ein Blockmodul von zwei Wochen.

### Was es schon gibt

| Modul | Formelsammlung (LaTeX) | Formelbuch (Study Hub) | Notizen, Karten, Quiz | Trainer | Lernlabor |
| --- | --- | --- | --- | --- | --- |
| rads | fertig: Kompakt, Teile 1 bis 4, Gesamt, Handnotiz | nein | Kapitel 2 und 3 fertig, Kapitel 1 Gerüst; Karten und Quiz zu Kapitel 2; Lernseite im Lernportal | fertig: 3 Stufen, dazu eine Generalprobe; Quelle im Vault (`rads/web/`), im Lernportal eingebaut | nein |
| rtGL | teilweise: Reserve in RADS Teil 1 (PID, Einstellregeln, Zweipunktregler) | nein | nein | geplant | nein |
| aet1, aet2: Gleichstrom, Wechselstrom, Schaltvorgänge | nein | 22 Knoten | nein | nein | 16 Aufgaben in 3 Stufen |
| wus: Wärmetransport | nein | 2 Knoten | nein | nein | nein |
| elmag | nein | nein | nein | nein | Platzhalter |
| msee | nein | nein | Teil 1 Batterie: Kapitel, Karten, Quiz 1; Lernseite im Lernportal | fertig: Trainer und Generalprobe; Quelle im Vault (`msee/web/`), im Lernportal eingebaut | nein |
| ele | nein | nein | Teil 1: Kapitel, Karten, Quiz; Lernseite im Lernportal | fertig: Trainer und Generalprobe; Quelle im Vault (`ele/web/`), im Lernportal eingebaut | nein |
| mev | nein | nein | Kapitel 1 und 2, Karten, 2 Quiz; Lernseite im Lernportal | fertig: Trainer und Generalprobe; Quelle im Vault (`mev/web/`), im Lernportal eingebaut | nein |

- **msee**, **ele** und **mev** stehen im Lernportal (PRs `simonbruder-hub/fhnw-formelsammlungen_overleaf#4`, `#5`
  und `#8` im Vault).
- **Neu im Vault** seit dem 17.12.2026 (PRs `#9` bis `#17` dort): an (Analysis 1 bis 3), wst, sww, aet (AET 1 und 2),
  python, mds und qtec, je mit Notizen, Karten, Quiz, Trainer und meist Generalprobe, dazu der Baukasten und das
  Verzeichnis `lernportal.json` (Stufen, Fachgebiete, Links; PR `#14`). Auf der Website noch nicht: Alle elf Module
  bauen probeweise ohne Fehler, die Quiz ohne `## Teil` liest der Bau aber noch nicht (Aufgabe 9, Schritt 6).
- **RADS** hat dazu MATLAB- und Simulink-Vorlagen, ein Python-Skript zum Prüfen von Zustandsraum-Rechnungen und eine
  Fallenliste.
- **Prüfungen als eigene LaTeX-Fassung** gibt es noch für kein Fach (geplant im Lernportal). Eine Probeprüfung steht
  in RADS Teil 2.
- **Ablage** für Skripte, Übungen und alte Prüfungen: im Study Hub gebaut, ohne Server noch leer. Unterlagen der
  Dozierenden kommen nie ins Repo, nur dorthin und erst mit Login und Erlaubnis.
- **Modulcodes im Formelbuch** sind noch Beispiele (ETG1, ETG2, LEL), sie werden durch die Kürzel oben ersetzt.

Wo es liegt: Formelsammlung und Notizen im privaten Repo `fhnw-formelsammlungen_overleaf` (Overleaf und Obsidian),
Formelbuch, Ablage und die Quellen von Spanisch im Repo `study-hub`, das Lernlabor in `lernlabor/`. Die Quellen der
Trainer und Generalproben liegen im Vault unter `<modul>/web/`. Das Lernportal (`lernen/`) baut daraus jede Nacht die
Lernseiten, die Sprachen-App (`sprachen/`) holt den Spanisch-Trainer aus dem Study Hub.

### Sprachen

| Fach | Zusammenfassungen | Übungen mit Lösungen | Quiz | Prüfungstrainer |
| --- | --- | --- | --- | --- |
| Spanisch A1 | fertig | fertig | fertig | fertig: Lücken, Lesen, ganze Verbtabellen, Probeprüfung; auf der Website in der Sprachen-App, im Lernportal unter Sprachen verlinkt |
| Spanisch A2 und höher | geplant | geplant | geplant | geplant |
| Englisch | Idee | Idee | Idee | Idee |

### Ideen für Sprachen

Gesammelt am 16.12.2026, nach Bildern einer Verb-App. Übernommen wird nur die Mechanik; Aussehen und Texte bleiben
eigen (Sonnengelb). Reihenfolge wie vorgeschlagen, alles als Bausteine, die später auch Englisch nutzt.

Zuerst (Aufgabe 9, Schritt 5):
1. Kern des Lernportals (Spanisch zieht dafür ganz hinein): Themen wählen, eigene Prüfung mit Dauer, «Heute wiederholen» nach Plan, eigenes Prüfungsdatum,
   hell und dunkel, offline.
2. Verbkarte: Infinitiv und Übersetzung, Zeitform als Etikett, Person und Form; unten zwei grosse Knöpfe «Nochmal» und
   «Gewusst», auch per Wischen; Fehler kommen nach Plan wieder.
3. Vorlesen mit der Stimme des Geräts (Spanien oder Lateinamerika nach Einstellung), nur Stimmen auf dem Gerät, damit
   es offline und ohne fremden Server geht. Keine Spracherkennung: Chrome schickt das Audio dafür meist an Google.
4. Konjugationstabelle per Knopf auf jeder Verbkarte, dazu ein Bereich «Verben» mit Suche, unregelmässige Formen
   markiert.

Danach:
5. Quiz zu typischen Fallen: ser und estar, por und para, Genus (el problema, la mano), ähnliche Verben, später
   Subjuntivo; je 10 bis 15 Fragen.
6. Auswertung nach Regel: Listen «Sitzt» und «Nochmal», geordnet nach Gebrauch (por: Grund, Weg, ungefähre Zeit;
   para: Ziel, Frist, Meinung); eine Regel antippen zeigt sie kurz und 3 passende Übungen.
7. Quiz des Tages: das Thema, das am längsten liegt oder die meisten Fehler hat, mit «zuletzt geübt vor N Tagen».
8. Wochenziel neben den Tagen in Folge, damit ein freier Tag keine Serie bricht.

Später:
9. Hören: Diktat, Zahlen und Uhrzeit nach Gehör.
10. Fehlerart erkennen (Akzent, Endung, falsches Verb), je mit eigenem Hinweis.
11. Lesetexte: ein Wort antippen zeigt die Übersetzung.
12. Pause in Taktwerk: zwei Minuten Verbkarten statt eines Spiels.
13. Abgleich zwischen Geräten über das Konto.

### Ideen zum Lernen

- Jede Aufgabe aus einer Quelle: digital lösen oder als PDF aus LaTeX herunterladen (Wunsch, geplant im Lernportal).
- Karten für mündliche Prüfungen: Frage lesen, laut antworten, aufdecken, selbst bewerten.
- Karten aus Obsidian (Callout `[!question]-`) automatisch in die App holen und nach Plan wiederholen
  (Spaced Repetition).
- Die Fallenliste als eigenes Quiz: gezielt die eigenen Fehler üben.
- Eine eigene Quiz-Datei laden, die nur auf dem Gerät bleibt, zum Beispiel für ein Blockmodul.
- «Meine Module»: in der Modulwahl nur die eigenen Module zeigen, die anderen ausblenden.
- Vom Knoten im Formelbuch direkt zu passenden Aufgaben im Trainer und zurück.
- Prüfungsmodus auf Zeit, mit Auswertung pro Thema.
- Offizielle Skripte und Folien mit Login: kapitelweise lesen, suchen und drucken; Dozierende laden selbst hoch, eine
  KI prüft und gestaltet, die Dozierenden geben frei (Zustimmung der FHNW nötig, `docs/AUFGABEN.md`, «Später»).
- Rückmeldungen zu jeder Stelle (Fehler, Vorschläge) mit sichtbarem Stand: neu, in Arbeit, umgesetzt, abgelehnt.
- MATLAB-, Simulink- und PLECS-Vorlagen pro Modul zum Herunterladen.
- Lernlabor auf das Niveau der Module ausbauen: Diode, Transistor, Operationsverstärker; Fächer Elektromagnetismus,
  Physik, Chemie, Mathematik.
- Taktwerk und Lernportal verbinden: Ein Pomodoro startet direkt eine Runde im Trainer.
- Suche über alle Module, Einstufungstest pro Modul und Lernplan aus Prüfungsdatum und Stunden pro Woche: im
  Vault-Portal (`portal/web/`, als Artifact) schon gebaut, fürs Lernportal der Website übernehmen.
- Simulation einer Speicherregelung zum Spielen mit den Werten, mit Wissen aus mehreren Disziplinen; erst nach
  Abschluss des eigenen Projekts, ohne vertrauliche Daten.

## 2 Apps

### Live auf der Website

**Startseite und Designsystem** (`startseite/`, `gemeinsam/`)
- Stand: live seit 15.12.2026, Stilseite unter `/apps/stil/`, Tests für Kontrast und Barrierefreiheit. Seit 16.12.2026
  Bereiche in der Reihenfolge Lernen, Bewerben, Arbeiten, Alltag, Kopf mit Lernportal (Trainer RADS) und Spanisch-Trainer, Schalter hell
  und dunkel für ganz ViaTempo (Startseite, Lernportal, Lohnrechner, Planer, Kochbuch, Lernlabor; Sprachen in Schritt 5,
  Taktwerk behält Tag und Nacht).
- Offen: Infoseite pro App; Datenschutz, Impressum, Lizenz.
- Ideen: Knopf «Installieren» pro App; zuletzt benutzte Apps zuerst.

**Taktwerk** (Lernen, Arbeiten)
- Stand: Pomodoro und Stechuhr, Abgleich über das Konto, Desktop-App 1.1.0, 10 Pausenspiele.
- Offen: Projekte, Kalender und Excel-Import (Phasen 2 bis 4), CSV-Export, mehr Browsertests, Updater beim nächsten
  Release prüfen; Code-Audit für Timer, Oberfläche, Excel, Spiele und Desktop-App; «Alle Apps» oben statt nur in den
  Einstellungen.
- Ideen: Spiele aufräumen (Abschnitt 3), Android über Tauri, iPhone mit Web Push, Verbindung zum Lernportal.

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

**Lernportal** (Lernen, `lernen/`, bis 16.12.2026 ET-App in `et/`)
- Stand: ab PR `simonbruder-hub/apps#23`. Modulwahl nach Fächern mit der nächsten Prüfung, pro Modul eine
  Lernseite aus dem Vault: Trainer, Karten, Quiz auf Zeit oder zum Üben, Generalprobe, Fallen, Kapitel. Heute RADS,
  MSEE, MEV und ELE. Baut jede Nacht neu, für Suchmaschinen gesperrt. Das Prüfungsdatum setzt jede Person
  selbst (eigene Klasse, verschobene Prüfung). Oben rechts führt «Alle Apps» zurück zu ViaTempo. Seit PR
  `simonbruder-hub/apps#29`: Meine Themen, eigene Prüfung mit wählbarer Dauer, «Heute wiederholen» nach Plan. Seit
  PR `simonbruder-hub/apps#30`: installierbar, Modulwahl offline, jedes Modul nach dem ersten Öffnen ganz (Haken in der
  Modulwahl). Mit PR `simonbruder-hub/apps#32` (nach Simons OK): Name Lernportal unter `/apps/lernen/app/`, alte
  Adressen leiten weiter, jedes Modul einmal unter seinem Fach mit seinen Studiengängen (Filter ab zwei Studiengängen),
  Spanisch unter Sprachen verlinkt.
- Token: `LERNEN_TOKEN` läuft am 16.12.2027 ab, dann neu anlegen (sonst zeigt die Website nur die Modulwahl).
- Offen: die neuen Module aus `lernportal.json` im Vault (Schritt 6); am Handy installieren und offline prüfen (die
  alte ET-App vorher entfernen); Lernstand über Geräte.
- Ideen: Abschnitt «Ideen zum Lernen».

**Sprachen** (Lernen, `sprachen/`)
- Stand: ab PR `simonbruder-hub/apps#23`. Spanisch-Trainer A1 aus dem Study Hub (Heute, Üben, Drill, Probeprüfung) im
  Design Sonnengelb, mit den Schriften von ViaTempo, für Suchmaschinen gesperrt.
- Offen: Quiz A1 und Zusammenfassungen im gleichen Design, Quellen aus dem Study Hub hierher, installieren und offline.
- Geplant: A2 und höher, später Englisch.
- Ideen: Abschnitt «Ideen für Sprachen» (Verbkarte, Vorlesen, Quiz zu Fallen, Auswertung nach Regel).

**Semesterplaner** (Lernen, `planer/`)
- Stand: seit 16.12.2026 eigene App, vorher im Study Hub. Module der Technik FHNW suchen, Stundenplan zusammenstellen,
  Konflikte sehen, teilen und exportieren (Kalender, Sicherung). Design Wald (Standard) oder Swiss, hell und dunkel,
  offline nutzbar. Die Stundenpläne holt der nächtliche Bau, für Suchmaschinen gesperrt.
- Offen: am Handy prüfen, sobald die ersten echten Stundenpläne online sind.
- Ideen: Module aus dem Plan direkt im Lernportal öffnen; Prüfungsdaten der Module in den Plan.

**Lernlabor** (Lernen)
- Stand: Elektrotechnik mit 16 Aufgaben in 3 Stufen, stillgelegt.
- Geplant: Umzug ins Lernportal.

### Noch nicht online

**Study Hub** (Lernen, Repo `study-hub`)
- Stand: privat seit 16.12.2026. Formelbuch mit 24 Knoten, Ablage mit Login, Quellen von Spanisch A1 (auf der
  Website über die Sprachen-App). GitHub Pages ist aus und wird nicht gebraucht, Supabase fehlt. Der Semesterplaner
  ist seit 16.12.2026 eine eigene App in ViaTempo.
- Offen: Supabase einrichten, Studienplan eintragen, Knoten mit den Skripten abgleichen, echte Modulcodes.
- Geplant: wird Teil des Lernportals; die Quellen von Spanisch ziehen ins Lernportal (Schritt 5).

**Vorlage** (`vorlage/`, nicht veröffentlicht)
- Offen: auf das neue Design umstellen (Schritt 5).

### Geplant

| App | Bereich | Inhalt |
| --- | --- | --- |
| Lebenslauf-App | Bewerben | Formular oder LaTeX-Vorlage, Designs, Farben, Foto, Sprachen mit Regler; Lebenslauf, Brief, Dossier oder einzelne Bausteine |
| Bewerbungs-Tracker | Bewerben | Stellen, Status, Fristen, Nachfassen; die Daten bleiben im Browser |

## 3 Qualität

Nach dem Ausbau (Aufgabe 9, Schritt 8), eine App pro Chat. Ziel: Jede App läuft sauber, lässt sich einzeln
installieren, passt zur Familie und hat trotzdem ihren eigenen Charakter.

### Prüfliste

| Bereich | Massstab |
| --- | --- |
| Design | Tokens aus `gemeinsam/`, Abstände aus der Skala, Kontrast 4.5:1 für Text und 3:1 für Ränder, Ziele 44 px, eine Hauptaktion pro Ansicht, `tabular-nums` für Zahlen, leere Zustände mit erstem Schritt |
| Charakter | eigene Farbe und eigenes Zeichen, eine Besonderheit, die nur diese App hat |
| Sicherheit | OWASP ASVS Stufe 1 als Prüfliste; keine Schlüssel im Code (alle Repos samt Geschichte geprüft am 17.12.2026), Zugriffsregeln der Datenbank getestet, Content Security Policy, Abhängigkeiten aktuell (Dependabot, `npm audit`) |
| Stabilität | Unit- und Browsertests in der CI, keine wackligen Tests, ESLint |
| Tempo | Start unter 2 s auf dem Handy, Antwort auf Eingaben unter 400 ms |
| Installieren | einzeln als App installierbar, läuft offline; Taktwerk zusätzlich als Desktop-App |
| Datenschutz | keine privaten Inhalte öffentlich, Daten auf dem Gerät oder im eigenen Konto, nur nötige Daten, Datenbank in der Schweiz oder EU, Datenschutzerklärung nach revDSG, sobald andere ein Konto anlegen |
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
| Lernportal | ja (Türkisblau) | offen | ja | ja, offline pro Modul |
| Sprachen | ja (Sonnengelb) | offen | ja | nein |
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

1. Welches Blockmodul nach den mündlichen Prüfungen kommt (mev heisst in der Tabelle «Moderne Energieversorgung»).
2. Zwei Lernportale zusammenführen: das der Website (`lernen/`) und das im Vault (`portal/web/`, Artifact mit Suche,
   Einstufungstest und Lernplan). Vorschlag: Die Website liest `lernportal.json` und übernimmt die Funktionen des
   Vault-Portals Schritt für Schritt.
3. Zeichen des Lernportals: Doktorhut (Entwurf), Glühbirne oder Stufen.
