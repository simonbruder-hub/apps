# Lernseite eines Moduls (Entwurf)

Aufgabe 9, Schritt 4: erster Entwurf für das Aussehen der ET-App, mit echten Inhalten aus RADS. `bau.mjs` liest den
Obsidian-Ordner eines Moduls und schreibt eine fertige Seite: Start mit Prüfung und Stand, Karten im Stapel,
Quiz (Prüfung auf Zeit oder Üben mit Erklärung), Fallen mit den eigenen Fehlern, Kapitel zum Nachlesen.

```bash
npm ci
node bau.mjs ../../../../fhnw-formelsammlungen_overleaf/notizen/rads aus
```

- **Inhalt:** bleibt im Vault. `aus/` ist in `.gitignore` und kommt nie ins Repository.
- **Formeln:** KaTeX rendert sie beim Bau, die Seite lädt nur das CSS von KaTeX. Mermaid-Diagramme werden mit
  Chromium (Playwright) zu SVG.
- **Was der Bau liest:** Karten aus Callouts `> [!question]-`, Quiz aus `### F1` mit Optionen `- **A**` oder
  Kprim-Aussagen `1.`, Lösungen aus der Tabelle «Schlüssel» und den Abschnitten `## F1`, Fallen und Schnelltests aus
  den Kapiteln, Prüfung und Stand der Kapitel aus `00_start.md`. Fehlt etwas oder passt der Schlüssel nicht zur
  Erklärung, meldet der Bau eine Warnung.
- **Fortschritt:** Fächer der Karten, Quiz-Ergebnisse und Fehler bleiben im Browser (`localStorage`).
- **Aussehen:** Werte aus `gemeinsam/tokens.css`, Akzent Türkisblau, Schriften und Zeichen aus `gemeinsam/`.
