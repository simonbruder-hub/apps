# Aufgaben und Entscheidungen (Übergabe zwischen Chats)

Neuer Chat: «Mach Aufgabe N aus docs/AUFGABEN.md.» Ein Chat pro Aufgabe. Arbeitsweise, Befehle und Stolpersteine
in Kürze stehen in `CLAUDE.md` (lädt automatisch); `taktwerk/docs/STATUS.md` nur für Aufgaben zu Taktwerk.

## Arbeitsweise

- Deutsch, kein scharfes S, keine Gedankenstriche. Kurz und verständlich erklären (Elektrotechnik-Student,
  kennt Python und LaTeX, wenig Webentwicklung).
- Erst gezielte Fragen zu Unklarem, dann ein kurzer Plan, dann umsetzen.
- Eigener Branch und PR, CI grün machen. Mergen erst nach OK (erst dann baut GitHub Pages neu).
- Ein Chat pro Aufgabe. Sparsam mit Tokens: lokal nur die betroffenen Tests, die volle Prüfung macht die CI.
  Am Ende diese Datei nachführen (erledigte Aufgaben auf eine Zeile mit PR) und bei Taktwerk `taktwerk/docs/STATUS.md`.

## Geräte und Antworten (Oktober 2026)

- Laptop mit Windows, Browser Firefox und Chrome. Am Laptop vor allem die **Desktop-App** (Tauri).
- Handy: Android, daneben auch iPhone.
- Die Desktop-App soll lokal ohne Internet laufen, Sync, sobald Netz da ist.
- Anmeldung: Supabase schickt nur einen Link (Vorlage noch ohne `{{ .Token }}`), der Link endet auf einer
  Seite mit Fehler 404 (Site-URL). Eigenes Supabase-Projekt ist eingerichtet. Lösung: `konten/README.md`, Schritte 2 und 3.
- Widget bis Desktop-App 1.0.3: normales Fenster mit Rahmen, oben und unten zu viel Platz, viel zu gross,
  lässt sich nur begrenzt verkleinern (Mindestgrösse 360 × 560), muss jedes Mal von Hand angepasst werden.
  Mit 1.1 gelöst (eigenes Widget-Fenster, siehe Aufgabe 2).
- Entscheide zu Aufgabe 2: Daten der alten Desktop-App automatisch übernehmen; Signierschlüssel hat Claude erzeugt
  (geheimer Teil nur als GitHub-Secret); Hauptfenster wird beim Widget ausgeblendet; Widget kompakt.
- Kochbuch: Das Overleaf-Projekt liegt seit Aufgabe 3 im Repo `Kochbuch_Altstetten`. Overleaf Premium über die
  Hochschule (GitHub-Sync geht).
- Entscheide zu Aufgabe 3: Kategorie als zwei Felder, `art` (Frühstück, Salat, Suppe, Hauptgericht, Beilage, Dessert,
  Gebäck, Getränk, Snack) und `ernaehrung` (vegetarisch, Fisch, Fleisch). Verträglichkeit ist die Magen-Ampel
  (`gut`, `anpassung`, `meiden`). Zutaten bleiben Freitext, das Skript zerlegt sie für den Einkauf.
- Kochbuch-App: nach Kategorien, aber auch nach Jahreszeit, Verträglichkeit usw. ausrichten. Zutaten an den
  Einkauf der Haushaltsapp schicken, wenn umsetzbar.
- Entscheide zu Aufgabe 5: Die Rezepte kommen nicht auf die öffentliche Website. Die App lädt `rezepte.json` oder das
  ZIP aus der Kochbuch-CI einmal pro Gerät. Die neue Haushalt-App hat noch keine Einkaufsliste (M6), darum gehen die
  Zutaten direkt in die Liste der alten «Kasse unterwegs» (gleiche Website, gleicher Speicher; vorher schliessen).
- Repo-Name: `apps` (bis 27.10.2026 `application_study`), damit der Name zum Inhalt passt. Website jetzt unter
  `https://simonbruder-hub.github.io/apps/`; die alte Adresse leitet GitHub nicht weiter.
- Entscheid zu Aufgabe 4 (28.10.2026): zuerst nur verlinken, eine Karte auf der Startseite. Die Finanzapp bleibt im
  eigenen Repo `haushaltskasse-app`. Dort laufen zwei Apps: die neue «Haushalt» (`/haushaltskasse-app/neu/`, Belege,
  Ausgleich, Budget) und die ältere «Kasse unterwegs» (`/haushaltskasse-app/`, Einkaufsliste, an die das Kochbuch sendet).
- Lohnrechner (28.10.2026): aus der Excel-Vorlage «Berechnung ML auf Std.» eine eigene kleine App mit Karte unter
  «Für den Alltag». Gewünscht: freie Werte, rückwärts rechnen, Verdienst aus Stunden. Der echte Lohn aus der Vorlage
  kommt nicht auf die Website, nicht ins Repo und nicht in die Tests.
- Nettolohn im Lohnrechner (03.11.2026, PR `simonbruder-hub/apps#14`): nur Sozialabzüge, keine Steuern. Die
  Pensionskasse ist ein eigener Betrag pro Monat aus der Lohnabrechnung, keine Schätzung. Startwerte sind die Sätze
  2026 (AHV/IV/EO 5.3 %, ALV 1.1 % bis 148'200 Fr.), Nichtberufsunfall 1 %, Krankentaggeld 0 %.
- Design und Struktur (05.11.2026, Aufgabe 4, PR `simonbruder-hub/apps#15`): Basis gleich, Farbe eigen. Gemeinsame
  `gemeinsam/basis.css` (Schriften im Repo statt bei Google, Grundfarben aus dem Standardstil von Taktwerk), jede App
  nur mit eigener Akzentfarbe, in jeder App «Alle Apps». Taktwerk behält seine 17 Stile. Neue Apps aus `vorlage/`, alle
  Apps in `apps.json`, danach bauen CI und Pages. Apps aus anderen Repos (Haushalt, später Bachelorarbeit) bleiben
  verlinkt. Konten: privat zusammen, der Study Hub getrennt (Aufgabe 7).
- Gemeinsame Konten (05.11.2026, Aufgabe 7): Das Supabase-Projekt von Taktwerk wird das gemeinsame Konto für Taktwerk,
  Haushalt und später Kochbuch; das bisherige Haushalt-Projekt hatte keine echten Daten und geht an den Study Hub.
  Die Tabellen der Haushalt-App kommen ohne eigenes Schema nach `public` (keine gleichen Namen; zusammen in einer
  Testdatenbank laufen alle Prüfungen). Konten nur für Adressen auf einer Liste im Projekt (`konten/zugang.sql`, Hook
  «Before User Created»), die Adressen nie im Repo. Die Haushalt-App verbindet sich auf der Website von selbst. Ein
  gemeinsames Modul `konto.ts` braucht es nicht: gleiche Projekt-Adresse heisst eine Sitzung für alle Apps im Browser.
- Study Hub (28.10.2026): vernetztes Formelbuch mit Simulationen und Lernhilfen als eigenes, öffentliches Projekt im
  Repo `simonbruder-hub/study-hub` (Briefing, Entscheide und Aufgaben dort). Das Lernlabor zieht dorthin um.
- Bachelorarbeit: eigenes Repo und eigene Chats. Später App und Website dazu, jetzt nichts veröffentlichen,
  aber darauf auslegen.
- Website als Plattform (15.12.2026, Aufgabe 9): Die Startseite wird die eine Seite für alle Angebote, in vier
  Kategorien: **Lernen** (Study Hub mit Formelbuch, Semesterplaner, Spanisch-Trainer und später der Ablage; Lernlabor;
  Taktwerk), **Arbeiten** (Taktwerk, Lohnrechner), **Bewerben** (neu: Bewerbungs-Tracker, Lebenslauf-Vorlagen für
  Overleaf, Lohnrechner für die Lohnvorstellung) und **Alltag und Freizeit** (Haushalt, Kochbuch, Pausenspiele aus
  Taktwerk). Zuerst für Simon und sein Umfeld, später für Freunde; anbieten erst, wenn alles gut ist. Name
  **ViaTempo** statt «apps» (Wahl von Simon), vorerst keine eigene Domain. Die Repos bleiben getrennt (Publikum, Datenschutz, kleiner Kontext pro
  Chat), die Startseite verlinkt die anderen über `apps.json`. Alle Apps unter `simonbruder-hub.github.io` teilen sich
  Speicher und Anmeldungen (für den Browser eine Herkunft): Der Study Hub zieht darum in eine kostenlose
  GitHub-Organisation, spätestens bevor die Ablage Uploads anderer annimmt. Das Lernlabor bleibt auf der Startseite,
  Simon arbeitet bald weiter daran. «Kasse unterwegs» nur noch als Nebenlink beim Haushalt. Lebenslauf-Vorlagen nur
  mit erfundener Person, Elianas Designs nur mit ihrem OK; `Bewerbung_SimonBruder` bleibt privat und kommt nie auf die
  Website.
- Designrichtung (15.12.2026, Vorbild von Simon: ebury.com/de-ch). Übernehmen: wenige Farben (warmes Fast-Schwarz,
  Weiss, eine ruhige Stimmungsfarbe als sanfter Verlauf), grosse Titel in normaler statt fetter Stärke, Hauptknöpfe
  dunkel statt farbig, Etiketten als Pille mit farbigem Punkt (dort erscheint die Farbe der Kategorie oder App),
  Listen mit Trennlinien und runden Pfeilknöpfen statt Karten, echte Bildschirmfotos der Apps, dunkler Abschluss mit
  grossem Namen im Hintergrund des Fusses. Nicht übernehmen: Fliesstext 14 px (bei uns mindestens 16 px), sehr lange
  Seite (dort 11800 px), Werbesprache und «Sie» (bei uns «du», kurz und direkt), Kundenlogos und Kennzahlen. Die Titel
  setzt Ebury in KMR Apparat (kostenpflichtig), bei uns Bricolage Grotesque in normaler Stärke (frei, Wahl von Simon).
- Marke und Startseite (15.12.2026, Aufgabe 9 Schritt 2, PR `simonbruder-hub/apps#20`): Hauptfarbe Waldgrün; das Grün
  des Haushalts war fast gleich, darum ist der Haushalt jetzt Beere und der Study Hub Türkisblau statt Petrol (Wahl
  von Simon in Schritt 3). Wortmarke «ViaTempo», Titel in Bricolage Grotesque. Logo:
  offenes Buch in drei Tönen im offenen Sechseck, darüber eine Spirale für Weg und Zeit (Reserve: zwei Blätter als V
  mit Ranke). Jede App hat ein eigenes Zeichen nach derselben Regel (offenes Sechseck in ihrer dunklen Farbe, Symbol
  in zwei Tönen, darüber die Spirale im hellen Ton): Taktwerk Metronom, Lernlabor Kolben, Study Hub Doktorhut,
  Kochbuch Topf mit Dampf, Haushalt Haus, Lohnrechner Banknoten, Bewerben Papierflieger. SVG und Generator in
  `gemeinsam/logo/` (`python3 gemeinsam/logo/logo.py`, Übersicht `uebersicht.html`), später kann ein Designer alles
  ausarbeiten.
  Illustrationen sparsam (leere Zustände, Fehlerseite, Erfolgsmomente): kräftige Kontur, flächige Farbe, Spiralmuster,
  Ton in Ton; keine fremden Figuren. Die Startseite folgt dem Entwurf «Kombination» in `docs/entwuerfe/startseite/`
  (`kombi.html`, erzeugt mit `python3 docs/entwuerfe/startseite/bau.py`): am Laptop der ruhige Einstieg mit Titel und
  Bildschirmfotos (Entwurf A), am Handy der Startbildschirm mit Suche, Schnellstart und allen Apps mit Filter (Entwurf
  C), die Strichsymbole der Bereiche aus Entwurf B. Dazu nach Ebury die vier Bereiche als Kartenstapel mit bewegten
  Bildern (`figuren.py`) und ein Abschnitt, in dem das Bild stehen bleibt und beim Scrollen wechselt; am Ende der
  dunkle Abschluss mit grossem Namen. Die Entwürfe A, B und C bleiben dort zum Vergleich; zum Durchklicken als
  Artefakt: https://claude.ai/artifact/6a2muJFkFE6w1Uuiu5R8sc.
- Designsystem (15.12.2026, Aufgabe 9 Schritt 3, PR `simonbruder-hub/apps#21`): `gemeinsam/tokens.css` (Farben hell
  und dunkel, Abstände in 4er- und 8er-Schritten, Schriftskala, Radien, Ziele 44 px, Bewegung) und
  `gemeinsam/bausteine.css` (Knopf, Pille, Chip, Suche, Filter, Zeile, leerer Zustand, Glaskarte), Icons von Lucide
  in `gemeinsam/icons/`. Die Startseite erzeugt `startseite/bau.py` (Python ohne Abhängigkeiten) aus `apps.json`,
  dazu die Stilseite `/apps/stil/` mit allen Bausteinen; Pages baut beide bei jedem Merge. Kochbuch, Lohnrechner und
  Vorlage behalten `gemeinsam/basis.css` bis Schritt 8 (Wahl von Simon), damit keine App halb alt und halb neu
  aussieht. Tests: Kontraste aller Farbpaare und der Zeichen, Inhalt und Links des Builds, axe auf beiden Seiten
  (hell, dunkel, Handy, Laptop), Suche, Filter, Stapel und Farbschema.
- Lernen (15.12.2026, Aufgabe 9 Schritt 4): Zwei eigene Lern-Apps. **Sprachen** (Spanisch A1, dann A2 und höher,
  später Englisch) und **Elektrotechnik** (Arbeitsname ET-App) mit allen Modulen des Studiengangs, auch Mathematik,
  Physik und Informatik: Modul wählen, Prüfungen wie im RADS-Trainer digital lösen oder als PDF herunterladen. Alte
  Prüfungen nie 1:1 übernehmen, sondern Aufbau und Aufgabentypen in einer eigenen, sauberen Fassung in LaTeX. Sechs
  Obergruppen (Mathematik, Physik, Elektrotechnik und Elektronik, Signale und Regelung, Energie und Antriebe,
  Informatik), darunter die Module mit Kürzel aus der Modultabelle der FHNW (Liste in `docs/UEBERSICHT.md`); ein Modul
  kommt dazu, wenn Simon es braucht. Zugang: zuerst alles offen, pro Inhalt so vorbereitet, dass einzelne Inhalte
  später nur mit FHNW-Login sichtbar sind. In die Apps kommt nur Eigenes in eigenen Worten; Unterlagen der Dozierenden
  (Skripte, alte Prüfungen) nie ins Repo, nur in die Ablage mit Login und erst mit Erlaubnis. Die Formelsammlungen und
  Notizen bleiben im Repo `fhnw-formelsammlungen_overleaf`, solange Overleaf es synchronisiert; ihre PDFs und daraus
  erzeugte Karten kommen in die ET-App. Projekt- und Bachelor-Repos bleiben privat und getrennt. Am Ende ein Repo für
  die Apps (ersetzt «Die Repos bleiben getrennt»), wo es sicherer ist zuerst getrennt und später zusammengeführt; der
  Study Hub wird privat. Eigene Domain erst, wenn alles gut läuft und Kollegen und Bekannte es ausführlich getestet
  haben. Nach dem Ausbau eine Runde Qualität (Schritt 8); Stand aller Apps und Fächer, Ideen und Prüfliste in
  `docs/UEBERSICHT.md`.
- Lern-Apps gebaut (16.12.2026, Aufgabe 9 Schritt 4): **ET-App** in `et/` (Türkisblau, Zeichen Blitz) mit
  Modulkatalog `et/module.json` (Obergruppen, Kürzel, Name, `zugang`), Modulwahl mit der nächsten Prüfung und pro Modul
  einer Lernseite aus dem Vault (Trainer, Karten, Quiz, Generalprobe, Fallen, Kapitel); heute RADS und MSEE, MEV und ELE
  auf «bald». **Sprachen** in `sprachen/` (Sonnengelb, Zeichen Sprechblasen) holt den Spanisch-Trainer beim Bau aus dem
  Study Hub, der seine Quelle bleibt, bis er umzieht (Design Sonnengelb: PR `simonbruder-hub/study-hub#22`). Beide
  öffentlich wie abgemacht, aber für Suchmaschinen gesperrt (`noindex`), ohne Anfragen an fremde Server (Wahl von
  Simon, 16.12.2026). Pages holt Vault und Study Hub mit dem Secret `LERNEN_TOKEN` (Fine-grained Token von Simon, nur
  Lesen) und baut jede Nacht neu: neue Notizen erscheinen ohne Commit. Ohne Token zeigt die ET-App nur die Modulwahl.
  Den Study Hub erst auf privat stellen, wenn der Token steht. Der gemeinsame Kern beider Lern-Apps steht in
  `gemeinsam/lern-apps.md`. Sonnengelb liegt nahe beim Ocker von Bewerben: vor Schritt 7 Bewerben umfärben. Das Quiz A1
  bleibt bis zum Umzug des Study Hub draussen; der Semesterplaner ist seit 16.12.2026 eine eigene App (unten).
- Für alle, nicht nur für Simon (16.12.2026, Kritik von Simon): Andere schreiben an anderen Tagen, Prüfungen werden
  verschoben. Termine aus den Notizen sind darum nur Vorgaben, jede Person kann ihr Prüfungsdatum im Browser ändern
  (ET-App: im Modul unter «Die Prüfung»). Keine festen Daten in Texten; Regel in `gemeinsam/lern-apps.md`.
- Weg zurück (16.12.2026, Wunsch von Simon): Oben links der Pfeil eine Ebene zurück, oben rechts «Alle Apps» direkt zu
  ViaTempo, in jeder App gleich (Kochbuch, Lohn, ET-App). In der ET-App liegen die Bereiche darum bis 899 px unten
  (vorher bis 759 px), sonst passt der Kopf nicht. Taktwerk hat den Link erst in den Einstellungen, das Lernlabor noch
  keinen: in Schritt 8 angleichen. Sprachen hat seit 17.12.2026 (Wunsch von Simon) «Alle Apps» oben rechts im Kopf des
  Trainers, statt der Leiste «Zurück zu ViaTempo».
- Semesterplaner in ViaTempo (16.12.2026, Wahl von Simon): Der Planer zieht aus dem Study Hub als eigene App nach
  `planer/` (Vue 3, eigene PWA, Bereich Lernen), statt beim Bau von dort geholt zu werden. Die fünf Regeln für die
  Klassenkürzel aus dem Code des offiziellen Modulplaners (AGPL) sind durch eigenen Code ersetzt (`planer/src/data/
  klassen.ts`), darum darf er öffentlich sein. Design Wald ist der Standard, Swiss bleibt wählbar; Zeichen Kalender in
  Waldgrün (Ausnahme zur Regel aus Schritt 3, Wahl von Simon). Die Stundenpläne holt der nächtliche Bau von ViaTempo
  (`planer/scripts/daten.mjs`, nie im Repo), der stündliche Lauf im Study Hub entfällt. Speicher unter
  `semesterplaner.*`, frühere Pläne gibt es keine (die Seite im Study Hub war nie online).
- Hell und dunkel, Reihenfolge der Startseite (16.12.2026, Wahl von Simon, PR `simonbruder-hub/apps#27`): Ein Schalter für ganz ViaTempo
  (`gemeinsam/thema.js`, Schlüssel `viatempo.theme`): runder Knopf oben rechts vor «Alle Apps» auf Startseite, ET-App
  und Lohnrechner; Planer, Kochbuch und Lernlabor behalten ihren Schalter, nutzen aber dieselbe Einstellung. Taktwerk
  behält Tag und Nacht (über das Konto abgeglichen), Sprachen bekommt den Schalter in Schritt 5. Bereiche in der
  Reihenfolge Lernen, Bewerben, Arbeiten, Alltag (Namen bleiben), Liste und Schnellstart folgen ihr. Der Kopf am Laptop
  zeigt ET-App (Trainer RADS) und Spanisch-Trainer, Knopf «ET-App öffnen».
- Namen der Dozierenden (16.12.2026, Simon): vorerst nicht auf der Website. Die Liste steht im privaten Vault im
  Vorspann von `00_start.md` (`personen`, PR `simonbruder-hub/fhnw-formelsammlungen_overleaf#7`), der Bau der ET-App
  entfernt diese Namen (PR `simonbruder-hub/apps#28`). Wird die Website offiziell, kommen sie wieder dazu.
- Lernen nicht nur für die Prüfung (16.12.2026, Simon, für alle Lern-Apps): Themen wählen, eigene Prüfung aus den
  gewählten Themen (Quiz und Generalprobe, Dauer wählbar, Auswertung erst am Schluss), alle Karten und Fehler nach Plan
  wiederholen (Karten 1 bis 30 Tage, Fehler 1, 3 und 7 Tage, nie über die Prüfung hinaus). Für mündliche Prüfungen
  reichen die Karten. Offline: jedes Modul beim ersten Öffnen ganz speichern, nicht alle beim Installieren.
- Lernportal (16.12.2026, Wahl von Simon, PR `simonbruder-hub/apps#32`): Die ET-App heisst Lernportal und liegt unter
  `/apps/lernen/app/` (Ordner `lernen/`), weil auch andere Studiengänge Module teilen (Mathematik, Physik, Sprachen).
  Oben die Fächer, jedes Modul nur einmal, Grundlagen vor Vertiefung; jedes Modul kennt seine Studiengänge (heute
  EIT), ab zwei Studiengängen filtert «Mein Studiengang». Sprachen ist ein Fach im Lernportal: Spanisch ist dort zuerst
  verlinkt und zieht in Schritt 5 ganz hinein (Sonnengelb bleibt). Die alten Adressen `/apps/et/…` leiten weiter, ein
  letzter Service Worker räumt den Speicher der ET-App; Lernstand und Prüfungsdaten bleiben. Zuerst alles auf der
  Website, die schon installierbar ist und offline läuft; eine App für die Stores später als Hülle um dieselbe Website
  (zum Beispiel Capacitor), kein zweiter Code. Zeichen: Doktorhut als Entwurf, Wahl offen.
- Verzeichnis im Vault (17.12.2026, Simon in einem anderen Chat, PR `simonbruder-hub/fhnw-formelsammlungen_overleaf#14`):
  `lernportal.json` im Vault ist die einzige Quelle für Ordnung, Pfade und Links aller Module (Stufen Grundlagen und
  Vertiefungen, Fachgebiete); das Lernportal der Website und das Portal im Vault (`portal/web/`, Artifact mit Suche,
  Einstufungstest und Lernplan) lesen von dort. Hier noch nicht umgesetzt: `lernen/module.json` listet die Module der
  Website von Hand (Schritt 6).

## Aufgaben

1. **Ton am Laptop zuverlässig** (erledigt, siehe STATUS.md). Offen: auf dem Laptop prüfen, Desktop-App neu
   installieren (Version 1.0.2).
2. **Desktop-App als Hauptapp am Laptop** (erledigt: Desktop-App 1.1.0, am Laptop getestet und veröffentlicht, siehe
   STATUS.md und `taktwerk/desktop/README.md`). Offen: Updater beim nächsten Release prüfen.
   Ursprünglicher Auftrag (frühere Aufgaben «Widget» und «richtige App»):
   - App fest in die Desktop-App einbauen statt die Online-Version zu laden: läuft offline, eine Datenquelle.
     Updates über den Tauri-Updater (Signierschlüssel als GitHub-Secret).
   - Widget als eigenes Tauri-Fenster: ohne Rahmen, immer im Vordergrund, Grösse passt sich dem Inhalt an,
     frei verkleinerbar, merkt sich Ort und Grösse, alle Stile, Steuerung und Ton, auch nach dem Neuladen.
   - Ton und Benachrichtigung nativ über Tauri (unabhängig vom Webfenster).
   - Browser: Bild-im-Bild in Chrome passend machen (`src/app/pip.tsx`, `src/ui/components/Mini.tsx`).
     Firefox kennt kein Bild-im-Bild, dort bleibt die Mini-Ansicht.
   - Installer und Code-Signing gegen die SmartScreen-Warnung prüfen. Android (TWA oder Capacitor) und
     iPhone (PWA über Safari, Grenzen im Hintergrund) vergleichen und eine Lösung empfehlen.
3. **Kochbuch nach LaTeX** (erledigt: PR `simonbruder-hub/Kochbuch_Altstetten#1`, Aufbau und JSON-Format im README
   dort). Offen: Overleaf mit dem Repo abgleichen (das bisherige Overleaf-Projekt nicht mehr nach GitHub pushen),
   Einteilung nach Art und Ernährung durchsehen.
   Ursprünglicher Auftrag (Repo `simonbruder-hub/Kochbuch_Altstetten`, privat):
   - Feste Rezeptvorlage (Umgebung `rezept` mit Kategorie, Jahreszeit, Verträglichkeit, Zutaten, Schritten,
     Geschichte, Geheimtipp), ein Gericht pro Datei, Overleaf über GitHub-Sync.
   - Lokale LaTeX- und PDF-Teile ins Repo übernehmen.
   - Python-Skript liest die Vorlage und erzeugt die Daten (JSON) für die App. Das Kochbuch bleibt die
     einzige Quelle.
4. **Website als App-Sammlung** (dieses Repo). Erledigt: Karte «Haushalt» (PR `simonbruder-hub/apps#11`), Lohnrechner
   (PR `simonbruder-hub/apps#12`, `#14`), einheitliches Design und Struktur für neue Apps (PR `simonbruder-hub/apps#15`,
   siehe Entscheide). Die Haushalt-App bleibt im eigenen Repo und verlinkt (Entscheid vom 15.12.2026), Schriften und
   Farben gleicht Aufgabe 9 an. «Kasse unterwegs» verschwindet, sobald die neue App eine Einkaufsliste hat (dort M6).
   Weiter geht es in Aufgabe 9.
5. **Kochbuch-App** (erledigt: PR `simonbruder-hub/apps#8`, App `kochbuch/`, siehe STATUS.md und
   `kochbuch/README.md`). Offen: auf dem Handy
   prüfen (ZIP aus der Kochbuch-CI laden, an Kasse unterwegs senden), Grundvorrat-Liste in `src/logic/einkauf.ts`
   nach Bedarf anpassen.
   Ursprünglicher Auftrag: Liest die Daten aus Aufgabe 3, Filter nach Kategorie, Jahreszeit, Verträglichkeit,
   Zutaten in den Einkauf der Haushaltsapp. Achtung: Die Website ist öffentlich, das Kochbuch-Repo privat.
   Vor dem Veröffentlichen klären, was sichtbar sein darf.
   Daten: `python skripte/rezepte_json.py` im Kochbuch-Repo erzeugt `daten/rezepte.json` (nicht im Repo, die CI
   lädt sie als Artefakt hoch). Filter über `art`, `ernaehrung`, `saison.jahreszeiten` und `magen.stufe`, für den
   Einkauf `zutaten[].einkauf` (Menge, Einheit, Name).

6. **Study Hub** (eigenes Repo `simonbruder-hub/study-hub`, Startsatz dort). Hier betrifft es nur den Umzug des
   Lernlabors: Startseite, Links in Taktwerk und eine Weiterleitung auf die neue Adresse, sobald es dort läuft.
7. **Gemeinsame Konten** (Code und Anleitung erledigt: PR `simonbruder-hub/apps#16` und
   `simonbruder-hub/haushaltskasse-app#1`, siehe Entscheide). Offen bei Simon, Schritt für Schritt in
   `konten/README.md`: im Dashboard Anmeldecode, Adressen der Website, Liste der Adressen mit Hook, Tabellen der
   Haushalt-App; dann den Haushalt auf dem Handy verbinden, die Partnerin einladen, das alte Haushalt-Projekt löschen.
   Danach im Repo `study-hub` vermerken, dass er das frei werdende Projekt bekommt, und das Kochbuch über das Konto
   synchronisieren (STATUS.md, Offen 10).
8. **Code-Audit pro App** (Prüfliste: Architektur, Stabilität, Performance, Sicherheit, Texte; Funde nach
   KRITISCH, WICHTIG, OPTIONAL, die ersten beiden direkt beheben). Erledigt: Kochbuch (PR `simonbruder-hub/apps#17`),
   Taktwerk Konto und Abgleich (PR `simonbruder-hub/apps#18`); die optionalen Funde stehen in den PRs. Offen: Taktwerk
   Timer und Stechuhr, Oberfläche, Excel, Pausenspiele, Desktop-App; Lohnrechner; Haushalt (dort meldet «Abmelden»
   noch alle Geräte ab, eine Zeile in `v2/src/lib/sync.ts`). Ein Teil pro Chat.
9. **Website als Plattform** (Entscheide und Designrichtung oben, 15.12.2026). Ein Chat pro Schritt, vor jedem
   Schritt entscheidet Simon.
   1. Zielbild und Struktur (erledigt, PR `simonbruder-hub/apps#19`; Name ViaTempo).
   2. Logo und Entwürfe der Startseite (erledigt, PR `simonbruder-hub/apps#20`; Entscheide oben unter «Marke und
      Startseite»).
   3. Designsystem und Startseite (erledigt, PR `simonbruder-hub/apps#21`; Entscheide oben unter «Designsystem»).
   4. Fundament für die Lern-Apps (erledigt, PR `simonbruder-hub/apps#23` und `simonbruder-hub/study-hub#22`;
      Entscheid oben unter «Lern-Apps gebaut»). Erledigt am 16.12.2026: Secret `LERNEN_TOKEN` (läuft
      am 16.12.2027 ab) und Study Hub privat. Semesterplaner als eigene App (PR `simonbruder-hub/apps#26`, Entscheid oben). Offen bei
      Simon: Student Developer Pack beantragen. Nach den Prüfungen: Taktwerk-Updates umziehen, `apps` privat, Study Hub als Ordner nach
      `apps`, Adresse der Lern-Apps (GitHub-Organisation oder eigene Domain), Supabase für die Ablage.
   5. Spanisch ins Lernportal: Der Trainer A1 läuft heute in der Sprachen-App (Schritt 4) und ist im Lernportal unter
      Sprachen verlinkt. Weiter: ganz ins Lernportal mit dessen Kern (Themen, eigene Prüfung, Wiederholen nach Plan,
      eigenes Prüfungsdatum, offline), `/apps/sprachen/` leitet dann weiter; Quiz A1 und Zusammenfassungen im gleichen
      Design, Quellen aus dem Study Hub hierher, die Vorlage auf das neue Design umstellen; feste Daten aus den Texten
      nehmen (`a1.js`: «Wie Teil 2 am 17.12.»), dann Verbkarte, Vorlesen und Konjugationstabelle (Ideen vom
      16.12.2026 in `docs/UEBERSICHT.md`, «Ideen für Sprachen»); dann A2 und höher, später Englisch.
   6. Lernportal (bis 16.12.2026 ET-App): läuft mit RADS, MSEE, MEV und ELE. Erledigt: Themen wählen, eigene Prüfung und Wiederholen nach Plan (PR
      `simonbruder-hub/apps#29`, Entscheid oben); installierbar und offline, jedes Modul beim ersten Öffnen ganz (PR
      `simonbruder-hub/apps#30`); Lernportal mit Fächern, Studiengängen und Spanisch verlinkt (PR
      `simonbruder-hub/apps#32`, `lernen/README.md`). Weiter: `lernportal.json` aus dem Vault lesen, damit die elf
      Module dort (dazu an, wst, sww, aet, python, mds, qtec) ohne Handarbeit erscheinen; der Bau liest dafür auch
      Quiz ohne `## Teil`. Dann Suche, Einstufungstest und Lernplan aus dem Vault-Portal übernehmen, die mündlichen
      Prüfungen (mev, ele und rads), das Blockmodul, danach laufend nach Bedarf. Später PDF-Prüfungen aus LaTeX, Formelbuch, Ablage und das Lernlabor,
      ausgebaut auf das Niveau der Module (Wunsch von Simon).
   7. Lebenslauf-App (Bereich Bewerben): im Formular mit Vorschau ausfüllen oder die LaTeX-Vorlage herunterladen;
      Design, Farben, Foto ja oder nein und seine Form, Sprachen mit Regler; Lebenslauf, Brief, Dossier oder einzelne
      Bausteine. Dazu der Bewerbungs-Tracker.
   8. Qualität, ein Chat pro App (ersetzt «Apps angleichen»): Prüfliste und Stand in `docs/UEBERSICHT.md`; Design aus
      `gemeinsam/` mit eigenem Charakter pro App, Sicherheit, Stabilität, Taktwerk-Spiele aufräumen (wenige, dafür
      gute), jede App einzeln installierbar. Sicherheit nach OWASP ASVS Stufe 1 (Abgleich vom 17.12.2026 mit den
      üblichen Standards, siehe Prüfliste): Dependabot in `apps` und `haushaltskasse-app` (der Study Hub hat ihn),
      Abhängigkeiten von Taktwerk erneuern (`npm audit`: 2 hoch und 6 mittel über `exceljs`, im Browser kaum
      ausnutzbar), Content Security Policy pro App als `<meta>` (GitHub Pages setzt keine eigenen Kopfzeilen), ESLint,
      Actions auf feste Versionen, in den Einstellungen Secret Scanning und Push Protection prüfen.
   9. Bereit zum Anbieten: Infoseite pro App, Datenschutzerklärung nach revDSG (Konten in Taktwerk und Haushalt, Region
      der Supabase-Datenbank prüfen: Schweiz oder EU), Impressum, Lizenz (heute in keinem Repo), Test mit Kollegen und
      Bekannten, dann Domain und Markenprüfung (Swissreg).

   Funde vom 15.12.2026: Startseite veraltet (Lernlabor vorne, Study Hub fehlt), 5 Akzentfarben mit 5 farbigen
   Hauptknöpfen, auf dem Handy 5300 px lang, Navigation bricht um. In `gemeinsam/basis.css`: Rand der Eingabefelder
   1.7:1 hell und 1.9:1 dunkel (nötig 3:1), Chips und Symbolknöpfe 34 bis 36 px.

## Später

- Offizielle Skripte und Folien in der App (Wunsch von Simon, 16.12.2026), erst mit Zustimmung der FHNW und der
  Dozierenden und nur mit Login für die FHNW: Skript ganz oder kapitelweise lesen, durchsuchen und drucken, immer die
  neuste Fassung. Dozierende laden neue Folien selbst hoch und passen Einzelnes an, ohne KI. Jede neue Fassung prüft
  eine KI (Fehler, Einheiten, Formeln) und schlägt ein sauberes Design vor; die Dozierenden geben frei. Dann auch die
  Namen der Dozierenden. Dazu Rückmeldungen: Dozierende und Studierende melden Fehler und Vorschläge zu einer Stelle
  und sehen den Stand (neu, in Arbeit, umgesetzt, abgelehnt) mit kurzer Antwort. Baut auf der Ablage im Study Hub auf
  (Supabase mit Login und Speicher, PDF.js und pdf-lib).
- Simulation einer Speicherregelung zum Spielen mit den Werten, mit Wissen aus mehreren Disziplinen und eigener
  Recherche (Wunsch von Simon, 15.12.2026). Erst wenn sein Projekt dazu abgeschlossen ist, ohne vertrauliche Daten aus
  dem Projekt.
- Android-App mit Tauri 2 und iPhone mit Web Push über Supabase (Empfehlung in `taktwerk/docs/PLATTFORMEN.md`).
- Code-Signing gegen die SmartScreen-Warnung, sobald die App weitergegeben wird (SignPath Foundation, braucht eine
  Open-Source-Lizenz für das Repository).

- Kochbuch als Buch überarbeiten: mehr Charakter, eigene Geschichten, Geheimtipps, weniger KI-Ton.
  Veröffentlichung, sobald es passt. Die Vorlage hat dafür `\geschichte{}` und `\geheimtipp{}` (noch leer).
- Pausenspiele ans Laptop-Format anpassen, alte Spiele verbessern, neue dazu.
- Lernlabor: Der Ausbau geht im Study Hub weiter (Aufgabe 6). Name und Domain: `taktwerk/docs/STATUS.md`, Punkt «Offen».
- Kochbuch: Rezepte über gemeinsame Konten synchronisieren statt Import pro Gerät; Einkaufszettel an die neue
  Haushalt-App, sobald sie eine Einkaufsliste hat (M6).

## Technische Hinweise

- In jedem App-Ordner aus `apps.json` (`taktwerk/`, `lernen/`, `sprachen/`, `planer/`, `lernlabor/`, `kochbuch/`,
  `lohn/`, `vorlage/`, `startseite/`):
  `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`; in `taktwerk/` dazu `npm run build:single`.
  `startseite/` baut mit Python (`python3 bau.py`), Node braucht es nur für die Tests. Im Repo-Ordner
  `node scripts/apps.mjs pruefen` (Liste, Bereiche, Ordner). CI: ein Job pro App aus der Liste, Taktwerk
  mit eigenem Job. `npm run db:test` in `taktwerk/` prüft auch `konten/zugang.sql` (Zugang des gemeinsamen
  Projekts).
- Aussehen: `gemeinsam/basis.css` gilt bis Schritt 8 für Kochbuch, Lohnrechner und Vorlage, die Startseite nutzt
  `gemeinsam/tokens.css` und `gemeinsam/bausteine.css`. Nach Änderungen dort die betroffenen Apps ansehen (hell,
  dunkel, 360 px breit) und ihre Tests laufen lassen.
- Playwright in der Cloud: Chromium unter `/opt/pw-browsers/chromium`. Lokale Config mit
  `launchOptions.executablePath`, nicht committen. Der Testbrowser ohne Bildschirm erlaubt Ton immer,
  `tests/e2e/sound.spec.ts` bildet die Ton-Sperre darum nach.
- 3D-Spiele laufen ohne Grafikkarte sehr langsam. E2E-Tests mit 3D unter Last einzeln wiederholen.
- Der E2E-Test «läuft nach dem Neuladen an der richtigen Stelle weiter» (mobile) schlägt lokal fehl, in der CI
  meist nicht (15.12.2026 einmal mit Zeitüberschreitung bei einer Änderung nur in `docs/`).
- Der E2E-Test «Logo führt zur Fokus-Ansicht, der Timer läuft weiter» (Taktwerk, mobile) schlug am 17.12.2026 in der
  CI einmal fehl (Uhr blieb auf 25:00) in einem PR ohne Änderung an Taktwerk; lokal 6 von 6 bestanden. In Schritt 8
  stabil machen.
- `pkill` immer in einem eigenen Bash-Aufruf.
- Umzug einer App an eine neue Adresse: die alte in `.github/pages-legacy/<alt>/` weiterleiten (mit Suche und Anker)
  und einen letzten Service Worker an die alte Stelle legen, der den Speicher löscht, mit `clients.claim()` auch
  Fenster mit einer alten Seite aus dem Browser-Cache übernimmt, sie weiterschickt und sich abmeldet. Vorbild und
  Prüfung mit der installierten alten App: `lernen/README.md`, «Umzug von der ET-App».
- Desktop-App: `npm run build:desktop` baut die eingebaute App nach `dist/desktop`. Rust prüfen im Ordner
  `taktwerk/desktop/src-tauri` mit `cargo check` (Linux braucht `libwebkit2gtk-4.1-dev libasound2-dev`). Die echte App
  läuft in der Cloud unter `Xvfb` (Steuerung mit `xdotool`, Bilder mit `import`), sehr langsam ohne Grafikkarte.
  Windows baut der Workflow «Desktop-App» bei jedem PR, der die Desktop-App betrifft.
- Kochbuch-Repo: `python -m unittest discover -s skripte` und `python skripte/rezepte_json.py`. PDF lokal mit
  `latexmk -pdf main.tex`; in der Cloud vorher TeX Live per apt installieren (`texlive-latex-extra texlive-pictures
  texlive-fonts-recommended texlive-lang-german tex-gyre lmodern latexmk`). `gh pr create` geht in der Cloud nicht
  (GraphQL gesperrt), PRs über `gh api repos/<owner>/<repo>/pulls`.
