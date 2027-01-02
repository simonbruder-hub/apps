// Eigene Folien und Skripte (PDF) pro Modul.
//
// Simon lädt seine PDFs einmal vom Gerät. Sie liegen nur in diesem Browser (IndexedDB «viatempo-folien»), nichts wird
// hochgeladen; PDF.js zeigt sie, auch ohne Netz. bau.mjs liest aus den Notizen zwei Dinge (daten.json, folien):
//   saetze:   Tabelle «## Folien» in 00_start.md: Satz, Inhalt, Anzahl Folien, Anfang des Dateinamens. Darüber findet eine
//             geladene Datei ihren Satz selbst; von Hand geht es unter «Dateien verwalten».
//   verweise: Callout «> [!folien] Satz 7, Folie 12 bis 18» unter einer Überschrift. Er verbindet Thema und Folie in beide
//             Richtungen. Wo er fehlt, sucht ein Link den Titel des Abschnitts in den geladenen Folien.
//
// Eigene Lernfolien (bau-app.mjs mit FOLIEN=1, folien_eigene.mjs): je Kapitel ein PDF zum Ansehen und PPTX in zwei Stilen
// zum Herunterladen, Liste in daten.json (folien.eigene). Sie kommen aus dem Netz, nicht aus dem Speicher des Browsers.
// Adressen: #folien (Liste), #folien/suche/<Frage>, #folien/d-<Datei> (Übersicht), #folien/d-<Datei>/<Seite>, eigene
// Lernfolien #folien/e-<Kapitel>/<Seite> und aus den Notizen #folien/<Satz>/<Seite>. Der erste Teil rechnet nur (Tests ohne Browser), der zweite ist die Ansicht.
(function (wurzel, fabrik) {
  const api = fabrik(wurzel);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaFolien = api;
})(typeof self !== 'undefined' ? self : this, function (fenster) {
  'use strict';

  // ---------- Rechnen: Namen, Sätze, Verweise, Suche ----------

  const klein = s => String(s ?? '').normalize('NFC').toLowerCase();

  /** Dateiname als Kennung für Adresse und Speicher: «07_Trafo (Teil 2).pdf» gibt «07-trafo-teil-2» */
  function kennung(name) {
    return klein(name).replace(/\.pdf$/, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'datei';
  }

  /** Dateiname zum Lesen: ohne Endung, Unterstriche als Leerzeichen */
  const titelAus = name => String(name).replace(/\.pdf$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim() || 'Ohne Namen';

  /** Satz zu einem Dateinamen: passt der Anfang aus der Tabelle, gewinnt der längste */
  function satzFuer(name, saetze) {
    const n = klein(name);
    let best = null;
    for (const s of saetze) {
      const a = klein(s.beginnt).trim();
      if (a && n.startsWith(a) && (!best || a.length > klein(best.beginnt).trim().length)) best = s;
    }
    return best ? best.satz : '';
  }
  const satzVon = (d, saetze) => (d.satz && saetze.some(s => s.satz === d.satz) ? d.satz : satzFuer(d.name, saetze));

  const zaehlend = (a, b) => a.localeCompare(b, 'de', { numeric: true, sensitivity: 'base' });

  /** Zeilen der Liste: zuerst jeder Satz der Tabelle mit seinen Dateien (auch ohne), danach die übrigen Dateien */
  function ordnen(dateien, saetze) {
    const nachName = [...dateien].sort((a, b) => zaehlend(a.name, b.name));
    const zeilen = saetze.map(s => ({ satz: s, dateien: nachName.filter(d => satzVon(d, saetze) === s.satz) }));
    return { zeilen, uebrige: nachName.filter(d => !satzVon(d, saetze)) };
  }

  /** Themen, die auf diese Folie verweisen */
  const themenZu = (satz, seite, verweise) => (satz ? verweise.filter(v => v.satz === satz && v.bereiche.some(([a, b]) => seite >= a && seite <= b)) : []);

  /** Folien eines Themas als Adresse: [[12, 18], [22, 22]] gibt «12-18,22» */
  const bereichText = bereiche => bereiche.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(',');
  /** «12-18,22» gibt die Folien [12, 13, … 18, 22], aufsteigend und ohne doppelte; nichts Lesbares gibt null */
  function bereichLesen(text) {
    const seiten = new Set();
    for (const t of String(text ?? '').split(',')) {
      const m = t.trim().match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return null;
      const a = +m[1], b = +(m[2] ?? m[1]);
      if (!a || b < a || b - a > 2000) return null;
      for (let k = a; k <= b; k++) seiten.add(k);
    }
    return seiten.size ? [...seiten].sort((x, y) => x - y) : null;
  }
  /** Folien als kurzer Text: [2, 3, 4, 7] gibt «2 bis 4, 7» */
  function seitenText(seiten) {
    const teile = [];
    for (let i = 0; i < seiten.length;) {
      let j = i;
      while (j + 1 < seiten.length && seiten[j + 1] === seiten[j] + 1) j++;
      teile.push(j > i ? `${seiten[i]} bis ${seiten[j]}` : `${seiten[i]}`);
      i = j + 1;
    }
    return teile.join(', ');
  }

  /** «Satz 7, Folie 12 bis 18»: erste Folie des Verweises, sonst 1 */
  const ersteSeite = v => v.bereiche[0]?.[0] || 1;

  /** Text einer Seite aus den Stücken von PDF.js: Trennungen am Zeilenende zusammen, Umlaute alter LaTeX-Schriften ganz */
  function textAus(items) {
    return items.map(i => (i.str || '') + (i.hasEOL ? '\n' : '')).join('')
      .replace(/\u00ad/g, '')
      .replace(/(\p{L})-\n(?=\p{Ll})/gu, '$1')
      .replace(/\u00a8\s?([aouAOU])/g, '$1\u0308').replace(/([aouAOU])\s?\u00a8/g, '$1\u0308').normalize('NFC')
      .replace(/\s+/g, ' ').trim();
  }

  // Wörter, die in fast jeder Überschrift und auf fast jeder Folie stehen
  const LEER = new Set('und oder der die das den dem des ein eine einer eines einem einen mit ohne von vom zu zum zur im in am an auf aus bei für über unter nach vor als wie ist sind kapitel woche teil'.split(' '));
  function woerter(frage) {
    const alle = [...new Set(klein(frage).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !/^\d+$/.test(w)))];
    const gut = alle.filter(w => !LEER.has(w));
    return gut.length ? gut : [...new Set(klein(frage).split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
  }

  /** Stücke eines Textes, Treffer markiert: [{ t, treffer }] */
  function markieren(text, liste) {
    const muster = [...liste].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    if (!muster) return [{ t: text, treffer: false }];
    const teile = [];
    let ab = 0;
    for (const m of text.matchAll(new RegExp(muster, 'giu'))) {
      if (m.index > ab) teile.push({ t: text.slice(ab, m.index), treffer: false });
      teile.push({ t: m[0], treffer: true });
      ab = m.index + m[0].length;
    }
    if (ab < text.length) teile.push({ t: text.slice(ab), treffer: false });
    return teile;
  }

  /**
   * Suche in allen Folien. Eine Folie zählt, wenn sie alle Wörter hat; gibt es keine solche, die mit den meisten.
   * Vorne stehen Folien, bei denen die Wörter früh kommen (Titel der Folie) und oft.
   * texte: { Kennung: [Text pro Seite] }, Ergebnis: [{ id, seite, teile }]
   */
  function suchen(dateien, texte, frage, max = 60) {
    const liste = woerter(frage);
    if (!liste.length) return [];
    const funde = [];
    dateien.forEach((d, i) => (texte[d.id] || []).forEach((text, k) => {
      const t = klein(text);
      const da = liste.filter(w => t.includes(w));
      if (!da.length) return;
      const oft = da.reduce((s, w) => s + Math.min(5, t.split(w).length - 1), 0);
      const frueh = da.filter(w => t.indexOf(w) < 80).length;
      const erst = Math.min(...da.map(w => t.indexOf(w)));
      funde.push({ id: d.id, seite: k + 1, ordnung: i * 1e4 + k, n: da.length, punkte: frueh * 6 + oft, erst, text });
    }));
    const meiste = Math.max(0, ...funde.map(f => f.n));
    return funde.filter(f => f.n === meiste).sort((a, b) => b.punkte - a.punkte || a.ordnung - b.ordnung).slice(0, max).map(f => {
      const ab = Math.max(0, f.text.lastIndexOf(' ', Math.max(0, f.erst - 50)) + 1);
      let bis = Math.min(f.text.length, ab + 170);
      if (bis < f.text.length) bis = Math.max(ab + 60, f.text.lastIndexOf(' ', bis));
      const stueck = `${ab ? '… ' : ''}${f.text.slice(ab, bis)}${bis < f.text.length ? ' …' : ''}`;
      return { id: f.id, seite: f.seite, teile: markieren(stueck, liste) };
    });
  }

  const groesse = b => (b >= 1e6 ? `${(b / 1e6).toLocaleString('de-CH', { maximumFractionDigits: b >= 1e7 ? 0 : 1 })} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

  const rechnen = { kennung, titelAus, satzFuer, satzVon, ordnen, themenZu, ersteSeite, bereichText, bereichLesen, seitenText, textAus, woerter, markieren, suchen, groesse };
  if (!fenster?.document) return rechnen;

  // ---------- Speicher: IndexedDB, eine Datenbank für alle Module ----------
  // dateien: Angaben (Name, Seiten, Seitenverhältnisse, kleines Bild), pdf: die Datei, texte: Text pro Seite

  const DB = 'viatempo-folien';
  let verbindung = null;
  function db() {
    verbindung ??= new Promise((ok, nein) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('dateien', { keyPath: 'key' }).createIndex('modul', 'modul');
        r.result.createObjectStore('pdf');
        r.result.createObjectStore('texte');
      };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); verbindung = null; }; ok(r.result); };
      r.onerror = () => nein(r.error);
    }).catch(e => { verbindung = null; throw e; });
    return verbindung;
  }
  const antwort = r => new Promise((ok, nein) => { r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
  const fertig = t => new Promise((ok, nein) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => nein(t.error || new Error('Speicher')); });
  const LAEDEN = ['dateien', 'pdf', 'texte'];

  const speicher = {
    async liste(modul) { return antwort((await db()).transaction('dateien').objectStore('dateien').index('modul').getAll(modul)); },
    async pdf(key) { return antwort((await db()).transaction('pdf').objectStore('pdf').get(key)); },
    async texte(key) { return (await antwort((await db()).transaction('texte').objectStore('texte').get(key))) || []; },
    async lege(d, bytes, texte) {
      const t = (await db()).transaction(LAEDEN, 'readwrite');
      t.objectStore('dateien').put(d);
      t.objectStore('pdf').put(bytes, d.key);
      t.objectStore('texte').put(texte, d.key);
      return fertig(t);
    },
    async aendere(d) {
      const t = (await db()).transaction('dateien', 'readwrite');
      t.objectStore('dateien').put(d);
      return fertig(t);
    },
    async entferne(key) {
      const t = (await db()).transaction(LAEDEN, 'readwrite');
      for (const l of LAEDEN) t.objectStore(l).delete(key);
      return fertig(t);
    },
  };

  // ---------- PDF.js, erst wenn es gebraucht wird ----------

  const PDFJS = 'pdfjs-6.5.438/'; // teile.mjs setzt beim Kopieren die Version ein, damit Programm und Worker zusammenpassen
  const ordner = new URL(PDFJS, document.currentScript.src).href;
  let bibliothek = null;
  const pdfjs = () => {
    bibliothek ??= import(`${ordner}pdf.min.mjs`).then(m => {
      m.GlobalWorkerOptions.workerSrc = `${ordner}pdf.worker.min.mjs`;
      // Ganz speichern, damit auch ein PDF mit anderen Schriften oder Bildern offline geht (sw.js)
      navigator.serviceWorker?.controller?.postMessage({ speichern: 'folien' });
      return m;
    })
      .catch(e => { bibliothek = null; throw e; });
    return bibliothek;
  };
  /** Ohne Formulare (XFA), ohne Skripte des PDFs und ohne WebAssembly (die Policy der Seite erlaubt es nicht) */
  async function oeffne(bytes) {
    const lib = await pdfjs();
    return lib.getDocument({ data: new Uint8Array(bytes), enableXfa: false, useWasm: false, wasmUrl: `${ordner}wasm/`,
      standardFontDataUrl: `${ordner}standard_fonts/`, useWorkerFetch: false }).promise;
  }
  async function male(pdf, n, breite, dichte) {
    const seite = await pdf.getPage(n);
    const roh = seite.getViewport({ scale: 1 });
    const viewport = seite.getViewport({ scale: Math.min(4096, breite * dichte) / roh.width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const auftrag = seite.render({ canvas, viewport });
    return { canvas, auftrag, bereit: auftrag.promise };
  }

  /** Datei lesen: Seiten, Verhältnisse, Text und ein kleines Bild der ersten Seite */
  async function lies(datei, weiter) {
    const bytes = await datei.arrayBuffer();
    const pdf = await oeffne(bytes.slice(0));
    try {
      const masse = [], texte = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        const seite = await pdf.getPage(n);
        const v = seite.getViewport({ scale: 1 });
        masse.push(Math.round(v.width / v.height * 1e4) / 1e4);
        texte.push(textAus((await seite.getTextContent()).items));
        seite.cleanup();
        weiter(n / pdf.numPages);
      }
      const { canvas, bereit } = await male(pdf, 1, 176, 2);
      await bereit;
      return { bytes, seiten: pdf.numPages, masse, texte, bild: canvas.toDataURL('image/jpeg', .72) };
    } finally {
      void pdf.loadingTask.destroy();
    }
  }

  // ---------- Ansicht ----------

  /** h: { D, S, zeichne, esc, ic, haupt, gemerkt, bewegung } aus app.js; D und gemerkt als Funktionen */
  function ansicht(h) {
    const { S, zeichne, esc, ic, haupt, bewegung } = h;
    const modul = () => h.D().modul.kuerzel;
    const saetze = () => h.D().folien?.saetze || [];
    const verweise = () => h.D().folien?.verweise || [];
    const eigene = () => h.D().folien?.eigene || [];
    let dateien = null;           // Angaben aller Dateien dieses Moduls, null heisst noch nicht gelesen
    let texte = {};               // Kennung: Text pro Seite, für die Suche
    let frage = '', meldungen = [], ziel = null, gestoert = '';
    let offen = null;             // { id, pdf }: zuletzt geöffnete Datei
    let lauf = 0;                 // zählt Ansichten; eine späte Antwort gilt nur für die eigene
    let aktiv = false;
    let schau = [];               // Beobachter und Zeichenaufträge der aktuellen Ansicht

    // Wo man zuletzt war (nur die Seitenzahl), und die Anzahl für die Startseite: sofort da, ohne IndexedDB
    const merk = () => { const m = S.lesen('folien', null); return m && typeof m === 'object' ? { n: 0, seite: {}, zuletzt: '', ...m } : { n: 0, seite: {}, zuletzt: '' }; };
    const merke = f => { const m = merk(); f(m); S.schreiben('folien', m); };
    const datei = id => dateien?.find(d => d.id === id);
    const satz = nr => saetze().find(s => s.satz === nr);
    const wort = d => (d.masse[0] < 1 ? 'Seite' : 'Folie');
    const zahlText = (n, w) => `${n} ${n === 1 ? w : w === 'Seite' ? 'Seiten' : 'Folien'}`;
    /** «7 Transformatoren» aus der Tabelle, sonst der Dateiname */
    const name = d => { const s = satz(satzVon(d, saetze())); return s ? `${s.satz} ${s.inhalt}` : titelAus(d.name); };
    const kurzOrt = (d, seite) => { const s = satz(satzVon(d, saetze())); return `${s ? `Satz ${s.satz}, ` : ''}${wort(d)} ${seite}`; };
    // nur: Folien eines Themas als Text («12-18,22»), dann zeigt der Stapel nur diese
    const ort = (id, seite, nur) => `#folien/${id.startsWith('w-') ? '' : 'd-'}${id}/${seite}${nur ? `/${nur}` : ''}`;
    const uebersichtOrt = d => (d.html ? `#folien/${d.id}` : `#folien/d-${d.id}`);
    const HF = fenster.ViaFolienHtml;
    const ansage = t => fenster.ViaBewegung?.ansage(t);

    async function lade() {
      try {
        dateien = (await speicher.liste(modul())).sort((a, b) => zaehlend(a.name, b.name));
        gestoert = '';
      } catch {
        dateien = [];
        gestoert = 'Dieser Browser lässt hier keine Dateien speichern (zum Beispiel im privaten Fenster).';
      }
      if (merk().n !== dateien.length && !gestoert) merke(m => { m.n = dateien.length; });
      for (const d of dateien) speicher.texte(d.key).then(t => { texte[d.id] = t; }, () => {});
      return dateien;
    }

    // ---- Startseite und Kapitel ----

    /** Zeile auf der Startseite des Moduls */
    function kurz() {
      const m = merk();
      if (!m.n) return eigene().length ? `Eigene Lernfolien zu ${eigene().length} ${eigene().length === 1 ? 'Kapitel' : 'Kapiteln'}, dazu deine PDFs aus dem Unterricht` : 'Deine PDFs aus dem Unterricht ansehen, nur auf diesem Gerät';
      return `${m.n} ${m.n === 1 ? 'Datei' : 'Dateien'} auf diesem Gerät${m.titel ? ` · zuletzt ${m.titel}` : ''}`;
    }
    const OHNE = /^(Merkkern|Fallen|Schnelltests|Karten|Quellen|Stand|Start|Übersicht|Aufgaben|Lösungen|Werkzeuge?)\b/;
    /** Kapitel: Abschnitte ohne Verweis bekommen einen Link, der ihren Titel in den eigenen Folien sucht */
    function imKapitel(k) {
      if (!merk().n) return k.html;
      return k.html.split(/(?=<h2 )/).map(teil => {
        const a = k.abschnitte.find(x => teil.startsWith(`<h2 id="${x.id}"`));
        const titel = a ? a.titel.replace(/\$[^$]*\$/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/^[\d.]+\s*/, '').replace(/[*_`]/g, '').trim() : '';
        if (!titel || OHNE.test(titel) || !woerter(titel).length || teil.includes('class="folien-verweis"')) return teil;
        return teil.replace('</h2>', `</h2><p class="folien-verweis"><a href="#folien/suche/${encodeURIComponent(titel)}">${ic('search')}In deinen Folien suchen</a></p>`);
      }).join('');
    }

    // ---- Liste ----

    function zeile(d) {
      const m = merk(), da = m.seite[d.id];
      return `<li data-schluessel="d-${esc(d.id)}"><a class="zeile" href="${da ? ort(d.id, da) : ort(d.id, 1)}"><img class="folien-bild" src="${d.bild}" alt="" width="96" height="${Math.min(128, Math.round(96 / d.masse[0]))}">
        <span class="text"><span class="name">${esc(name(d))}</span><span class="neben">${zahlText(d.seiten, wort(d))}${da > 1 ? ` · zuletzt ${wort(d)} ${da}` : ''}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`;
    }
    const fehlt = s => `<li data-schluessel="s-${esc(s.satz)}"><a class="zeile fehlt" href="#folien/${encodeURIComponent(s.satz)}/1"><span class="folien-bild offen">${ic('file-up')}</span>
        <span class="text"><span class="name">${esc(`${s.satz} ${s.inhalt}`)}</span><span class="neben">${s.folien ? `${zahlText(s.folien, 'Folie')} · ` : ''}fehlt noch${s.beginnt ? ` · Datei «${esc(s.beginnt)}…»` : ''}</span></span></a></li>`;

    function treffer() {
      const liste = suchen(dateien, texte, frage);
      if (!liste.length) return `<p class="leise" role="status">Nichts gefunden. Eingescannte Seiten haben keinen Text, dort hilft nur Blättern.</p>`;
      return `<p class="leise" role="status">${liste.length} ${liste.length === 1 ? 'Treffer' : 'Treffer, die besten zuerst'}</p><ul class="liste folien-treffer">${liste.map(t => {
        const d = datei(t.id);
        return `<li data-schluessel="t-${esc(t.id)}-${t.seite}"><a class="zeile" href="${ort(t.id, t.seite)}"><span class="text"><span class="name">${esc(name(d))}, ${wort(d)} ${t.seite}</span>
        <span class="neben">${t.teile.map(x => (x.treffer ? `<mark>${esc(x.t)}</mark>` : esc(x.t))).join('')}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`;
      }).join('')}</ul>`;
    }

    function verwalten() {
      const summe = dateien.reduce((s, d) => s + d.groesse, 0);
      return `<details class="folien-verwalten" id="folien-verwalten"><summary>Dateien verwalten <span class="leise">${groesse(summe)} auf diesem Gerät</span></summary>
      <p class="leise">Ordnet sich eine Datei nicht selbst zu, wähle hier ihren Satz. Eine Datei mit gleichem Namen ersetzt die alte, gemerkte Folien bleiben.</p>
      <ul class="folien-dateien">${dateien.map(d => `<li data-schluessel="v-${esc(d.id)}"><span class="folien-name">${esc(d.name)} <span class="leise">${groesse(d.groesse)}</span></span>
        ${saetze().length ? `<label class="folien-satz"><span>Satz</span><select data-folien-satz="${esc(d.id)}">
          <option value="">${satzFuer(d.name, saetze()) ? 'Selbst erkannt' : 'Keiner'}</option>${saetze().map(s => `<option value="${esc(s.satz)}"${d.satz === s.satz ? ' selected' : ''}>${esc(`${s.satz} ${s.inhalt}`)}</option>`).join('')}</select></label>` : ''}
        <button type="button" class="knopf zweit klein halten" data-halten data-folien-weg="${esc(d.id)}" aria-label="${esc(d.name)} löschen, gedrückt halten">${ic('trash-2')}<span class="halten-text">Löschen</span><span class="halten-frage">Wirklich?</span></button></li>`).join('')}</ul></details>`;
    }

    function zeigeListe() {
      const hat = dateien.length > 0;
      const { zeilen, uebrige } = ordnen(dateien, saetze());
      const m = merk(), letzte = datei(m.zuletzt), s = ziel && satz(ziel.satz);
      const wartet = ziel ? `<p class="hinweis" role="status">${s ? `Satz ${esc(s.satz)} (${esc(s.inhalt)})` : `Satz ${esc(ziel.satz)}`} ist auf diesem Gerät noch nicht geladen. Nach dem Laden ${ziel.nur ? 'erscheinen gleich die Folien zum Thema' : `öffnet sich gleich Folie ${ziel.seite}`}.</p>
<p class="leise">Die Folien der Dozierenden stehen nicht im Netz. Lade dein PDF einmal mit «PDF laden» von deinem Gerät, danach bleibt es in diesem Browser, auch ohne Netz.</p>` : '';
      const ladeknopf = `<button type="button" class="knopf${letzte && !ziel ? ' zweit' : ''}" data-folien="laden">${ic('file-up')} PDF laden</button>`;
      const sucht = hat && frage.trim();
      zeichne('folien', `<div class="wrap folien">
<header class="seitenkopf"><p class="zurueck-link"><a href="#start">${ic('arrow-left')} Start</a></p><h1>Folien</h1>
<p>${hat ? 'Deine Folien und Skripte aus dem Unterricht. Sie bleiben auf diesem Gerät, auch ohne Netz.' : 'Lade deine Folien und Skripte einmal als PDF. Sie bleiben auf diesem Gerät, nichts wird hochgeladen, und sie gehen auch ohne Netz.'}</p></header>
${wartet}
<div class="knopfreihe">${letzte && !ziel ? `<a class="knopf" href="${ort(letzte.id, m.seite[letzte.id] || 1)}">Weiter: ${esc(kurzOrt(letzte, m.seite[letzte.id] || 1))}</a>` : ''}${ladeknopf}<input type="file" id="folien-datei" class="sr-only" accept="application/pdf,.pdf" multiple tabindex="-1" aria-label="PDF wählen"></div>
<div class="folien-meldung" aria-live="polite">${[gestoert, ...meldungen].filter(Boolean).map(t => `<p class="hinweis">${esc(t)}</p>`).join('')}</div>
${hat ? `<div class="folien-suche" role="search"><label class="sr-only" for="folien-frage">In den Folien suchen</label>${ic('search')}<input type="search" id="folien-frage" placeholder="In den Folien suchen" value="${esc(frage)}" autocomplete="off" enterkeyhint="search"></div>` : ''}
${sucht ? '' : paketHtml()}${sucht ? '' : eigeneListe()}${sucht ? '' : nachThema()}
<div id="folien-liste">${sucht ? treffer() : `
${verweise().length && (zeilen.length || uebrige.length) ? '<h2 class="klein danach">Dateien</h2>' : ''}
${zeilen.length ? `<ul class="liste">${zeilen.flatMap(z => (z.dateien.length ? z.dateien.map(zeile) : [fehlt(z.satz)])).join('')}</ul>` : ''}
${uebrige.length ? `${zeilen.length ? '<h2 class="klein danach">Weitere Dateien</h2>' : ''}<ul class="liste">${uebrige.map(zeile).join('')}</ul>` : ''}
${gemerkteListe()}${hat ? verwalten() : ''}`}</div></div>`);
    }

    const STIL = { fhnw: 'FHNW', privat: 'Privat' };
    /** Knöpfe zum Herunterladen der PowerPoint-Dateien eines Kapitels */
    const ladeChips = e => `<div class="chips umbruch folien-laden">${e.htmlDa ? `<a class="chip" href="#folien/w-${esc(String(e.nr))}/1">${ic('presentation')}Im Browser ansehen</a>` : ''}${Object.entries(e.pptx || {}).map(([stil, href]) => `<a class="chip" href="${esc(href)}" download>${ic('download')}PowerPoint ${esc(STIL[stil] || stil)}</a>`).join('')}</div>`;
    /** Eigene Lernfolien aus den Notizen: je Kapitel ansehen (PDF) oder herunterladen (PPTX) */
    function eigeneListe() {
      const alle = eigene();
      if (!alle.length) return '';
      return `<section class="folien-eigene" aria-labelledby="folien-eigene-titel"><h2 class="klein danach" id="folien-eigene-titel">Eigene Lernfolien</h2><p class="leise">Aus den Notizen gebaut, je Kapitel ein Satz. Zum Ansehen hier, zum Bearbeiten als PowerPoint im Stil FHNW oder Privat.</p>
<ul class="liste">${alle.map(e => `<li data-schluessel="e-${esc(String(e.nr))}">${e.pdf ? `<a class="zeile" href="#folien/e-${esc(String(e.nr))}/1"><span class="rund nr">${esc(String(e.nr))}</span><span class="text"><span class="name">${esc(e.titel)}</span><span class="neben">${zahlText(e.folien, 'Folie')}</span></span><span class="pfeil">${ic('chevron-right')}</span></a>`
    : `<div class="zeile fest"><span class="rund nr">${esc(String(e.nr))}</span><span class="text"><span class="name">${esc(e.titel)}</span><span class="neben">${zahlText(e.folien, 'Folie')} · nur zum Herunterladen</span></span></div>`}${ladeChips({ ...e, htmlDa: Boolean(e.html && HF) })}</li>`).join('')}</ul></section>`;
    }

    // ---------- Download-Center (Auftrag 98): alle eigenen Unterlagen des Moduls als ein ZIP ----------
    // Liste und Grössen aus daten.json (unterlagen, vom Bau). Die Dateien holt fetch von der Website, seite/zip.js packt
    // sie im Speicher; nichts verlässt das Gerät. Der gewählte Stil bleibt im Browser (paketstil).
    const PAKET = { fhnw: 'FHNW', privat: 'Privat', beide: 'Beide' };
    const paketStil = () => { const w = S.lesen('paketstil', 'fhnw'); return PAKET[w] ? w : 'fhnw'; };
    const paketDateien = stil => (h.D().unterlagen || []).filter(u => !u.stil || stil === 'beide' || u.stil === stil);
    const groesseText = n => (n < 1e6 ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / 1048576).toFixed(1)} MB`);
    let packt = false;
    function paketInhalt(stil) {
      const l = paketDateien(stil), n = o => l.filter(u => u.ziel.startsWith(o)).length;
      // Prüfungen und Kapitel (Auftrag 112) je mit und ohne Lösungen: gezählt wird jede einmal
      const k = (h.D().folien?.eigene || []).length, p = l.filter(u => u.ziel.startsWith('pruefungen/') && !u.ziel.endsWith('_ohne_loesungen.pdf')).length;
      const kp = new Set(l.filter(u => u.ziel.startsWith('kapitel/')).map(u => u.ziel.replace(/_(ohne|mit)_loesungen\.pdf$/, ''))).size;
      const teile = [n('folien/') && `Lernfolien zu ${k} ${k === 1 ? 'Kapitel' : 'Kapiteln'}`, n('formeln/') && 'Formelsammlung', p && `${p} ${p === 1 ? 'Prüfung' : 'Prüfungen'}`,
        kp && `${kp} ${kp === 1 ? 'Kapitel' : 'Kapitel'} mit Aufgaben`].filter(Boolean);
      return `${teile.join(', ')} · ${l.length} ${l.length === 1 ? 'Datei' : 'Dateien'}, ${groesseText(l.reduce((x, u) => x + u.bytes, 0))}`;
    }
    function paketHtml() {
      if (!(h.D().unterlagen || []).length) return '';
      const stil = paketStil();
      return `<section class="folien-paket" aria-labelledby="folien-paket-titel"><h2 class="klein danach" id="folien-paket-titel">Alle Unterlagen als ZIP</h2>
<p class="leise">Alle eigenen Unterlagen des Moduls als ein ZIP: Lernfolien, Formelsammlung und Prüfungen als PDF. Keine Unterlagen der Dozierenden.</p>
<div class="chips umbruch" role="group" aria-label="Stil der Folien">${Object.entries(PAKET).map(([w, t]) => `<button class="chip" type="button" data-paketstil="${w}" aria-pressed="${w === stil}">${t}</button>`).join('')}</div>
<div class="knopfreihe"><button class="knopf" type="button" data-paket>${ic('download')} Alles herunterladen</button></div>
<div class="paket-stand" aria-live="polite"><p class="leise paket-text">${esc(paketInhalt(stil))}</p><progress class="paket-balken" max="1" value="0" data-aus aria-label="Fortschritt"></progress></div></section>`;
    }
    function liesmich(l, stil) {
      const D = h.D();
      return [`${D.modul?.kurz || String(D.modul?.kuerzel || '').toUpperCase()} · ${D.modul?.name || ''}`, `Eigene Unterlagen aus dem Lernportal ViaTempo, Stand ${D.stand || ''}, Stil ${PAKET[stil]}`,
        'Keine Folien, Skripte oder Prüfungen der Dozierenden.', '', ...l.map(u => `${u.ziel} (${groesseText(u.bytes)})`), ''].join('\r\n');
    }
    async function paketLaden(sektion) {
      if (packt || !fenster.ViaZip) return;
      const stil = paketStil(), l = paketDateien(stil);
      const text = sektion.querySelector('.paket-text'), balken = sektion.querySelector('.paket-balken'), knopf = sektion.querySelector('[data-paket]');
      packt = true;
      knopf.disabled = true;
      balken.max = l.length;
      balken.value = 0;
      delete balken.dataset.aus;
      const ohneNetz = fenster.navigator?.onLine === false;
      const eintraege = [], fehlt = [];
      try {
        for (const u of l) {
          text.textContent = `${eintraege.length + fehlt.length + 1} von ${l.length} Dateien …`;
          try {
            const r = await fetch(u.datei, ohneNetz ? { cache: 'only-if-cached', mode: 'same-origin' } : {});
            if (!r.ok) throw new Error(String(r.status));
            eintraege.push({ name: u.ziel, daten: new Uint8Array(await r.arrayBuffer()) });
          } catch { fehlt.push(u); }
          balken.value = eintraege.length + fehlt.length;
        }
        if (fehlt.length) {
          text.textContent = ohneNetz
            ? `Ohne Netz: ${fehlt.length} von ${l.length} Dateien sind noch nicht auf diesem Gerät. Mit Netz noch einmal versuchen.`
            : `${fehlt.length} von ${l.length} Dateien liessen sich nicht laden. Später noch einmal versuchen.`;
          return;
        }
        eintraege.push({ name: 'LIESMICH.txt', daten: liesmich(l, stil) });
        const blob = new Blob([fenster.ViaZip.zip(eintraege)], { type: 'application/zip' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${h.D().modul?.kuerzel || 'modul'}_unterlagen_${stil}.zip`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        text.textContent = `Fertig: ${a.download}, ${groesseText(blob.size)}`;
      } finally {
        packt = false;
        knopf.disabled = false;
        balken.dataset.aus = '';
      }
    }
    haupt.addEventListener('click', e => {
      const w = e.target.closest('[data-paketstil]');
      const sektion = e.target.closest('.folien-paket');
      if (!sektion) return;
      if (w && !packt) {
        S.schreiben('paketstil', w.dataset.paketstil);
        for (const b of sektion.querySelectorAll('[data-paketstil]')) b.setAttribute('aria-pressed', String(b === w));
        sektion.querySelector('.paket-text').textContent = paketInhalt(w.dataset.paketstil);
        return;
      }
      if (e.target.closest('[data-paket]')) void paketLaden(sektion);
    });

    /** Folien nach Thema: pro Kapitel die Abschnitte mit Verweis, ein Druck zeigt nur ihre Folien als Stapel */
    function nachThema() {
      const alle = verweise();
      if (!alle.length) return '';
      const kaps = [...new Set(alle.map(v => v.kap))].sort((a, b) => a - b);
      const kapName = k => { const x = (h.D().kapitel || []).find(y => y.nr === k); return x ? `${k} ${x.titel}` : `Kapitel ${k}`; };
      const link = v => {
        const nur = bereichText(v.bereiche), d = dateien.find(x => satzVon(x, saetze()) === v.satz);
        const href = d ? ort(d.id, ersteSeite(v), nur) : `#folien/${encodeURIComponent(v.satz)}/${ersteSeite(v)}/${nur}`;
        const seiten = bereichLesen(nur) || [];
        return `<li data-schluessel="v-${esc(v.satz)}-${esc(v.anker)}-${esc(nur)}"><a class="zeile" href="${href}"><span class="rund">${ic('presentation')}</span><span class="text"><span class="name">${esc(v.titel)}</span>
        <span class="neben">Satz ${esc(v.satz)}, ${seiten.length === 1 ? 'Folie' : 'Folien'} ${esc(seitenText(seiten))}${d ? '' : ' · noch nicht geladen'}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`;
      };
      return `<section class="folien-nach-thema" aria-labelledby="folien-themen"><h2 class="klein danach" id="folien-themen">Nach Thema</h2><p class="leise">Ein Thema wählen: Seine Folien erscheinen eine nach der anderen.</p>
${kaps.map(k => `<details class="folien-kapitel" data-schluessel="k-${k}"><summary>${esc(kapName(k))} <span class="leise">${alle.filter(v => v.kap === k).length}</span></summary><ul class="liste">${alle.filter(v => v.kap === k).map(link).join('')}</ul></details>`).join('')}</section>`;
    }

    function gemerkteListe() {
      const alle = [...h.gemerkt()].filter(k => k.startsWith('folie:')).map(k => k.slice(6).split(':')).map(([id, n]) => ({ d: datei(id), n: +n })).filter(x => x.d && x.n <= x.d.seiten)
        .sort((a, b) => dateien.indexOf(a.d) - dateien.indexOf(b.d) || a.n - b.n);
      return alle.length ? `<h2 class="klein danach">Gemerkt</h2><div class="chips umbruch">${alle.map(x => `<a class="chip" data-schluessel="m-${esc(x.d.id)}-${x.n}" href="${ort(x.d.id, x.n)}">${esc(name(x.d))}, ${wort(x.d)} ${x.n}</a>`).join('')}</div>` : '';
    }

    // ---- Laden ----

    async function nimm(liste) {
      const knopf = haupt.querySelector('.knopf[data-folien="laden"]');
      const lauft = knopf && fenster.ViaBewegung?.fortschritt(knopf);
      meldungen = [];
      const neu = [];
      const alle = [...liste];
      void navigator.storage?.persist?.().catch(() => {});
      for (const [i, f] of alle.entries()) {
        if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') {
          meldungen.push(`«${f.name}» ist kein PDF.${/\.(pptx?|docx?|odp|odt)$/i.test(f.name) ? ' Speichere die Datei zuerst als PDF (Datei, Exportieren).' : ''}`);
          continue;
        }
        try {
          const g = await lies(f, a => lauft?.setze((i + a) / alle.length));
          let id = kennung(f.name);
          for (let k = 2; datei(id) && datei(id).name !== f.name; k++) id = `${kennung(f.name)}-${k}`;
          const alt = datei(id);
          const d = { key: `${modul()}/${id}`, id, modul: modul(), name: f.name, groesse: f.size, seiten: g.seiten, masse: g.masse, bild: g.bild, satz: alt?.satz || '', geladen: new Date().toISOString() };
          await speicher.lege(d, g.bytes, g.texte);
          if (offen?.id === id) schliesse();
          texte[id] = g.texte;
          dateien = [...dateien.filter(x => x.id !== id), d].sort((a, b) => zaehlend(a.name, b.name));
          neu.push(d);
        } catch (e) {
          meldungen.push(e?.name === 'PasswordException' ? `«${f.name}» ist mit einem Passwort geschützt. Speichere sie ohne Passwort und lade sie nochmals.`
            : e?.name === 'QuotaExceededError' ? `«${f.name}» hat keinen Platz mehr im Speicher des Browsers.`
              : e?.name === 'InvalidPDFException' ? `«${f.name}» lässt sich nicht lesen, die Datei ist beschädigt.` : `«${f.name}» liess sich nicht laden.`);
        }
      }
      merke(m => { m.n = dateien.length; });
      if (neu.length) lauft?.fertig(`${neu.length} ${neu.length === 1 ? 'Datei' : 'Dateien'} geladen`); else lauft?.fehler('Nichts geladen');
      const da = ziel && dateien.find(d => satzVon(d, saetze()) === ziel.satz);
      if (!aktiv) return;
      if (da) { const seite = Math.min(ziel.seite, da.seiten), nur = ziel.nur; ziel = null; location.hash = ort(da.id, seite, nur); return; }
      if (haupt.dataset.ansicht === 'folien') zeigeListe();
    }

    async function loesche(id) {
      const d = datei(id);
      if (!d) return;
      try { await speicher.entferne(d.key); } catch { meldungen = [`«${d.name}» liess sich nicht löschen.`]; zeigeListe(); return; }
      if (offen?.id === id) schliesse();
      delete texte[id];
      dateien = dateien.filter(x => x.id !== id);
      merke(m => { m.n = dateien.length; delete m.seite[id]; if (m.zuletzt === id) { m.zuletzt = ''; m.titel = ''; } });
      ansage(`${d.name} gelöscht`);
      zeigeListe();
      (document.querySelector('#folien-verwalten > summary') || document.querySelector('[data-folien="laden"]'))?.focus({ preventScroll: true });
    }

    // ---- Eine Datei: Übersicht und Folien untereinander ----

    function schliesse() { void offen?.pdf.loadingTask.destroy(); offen = null; }
    /** Eigene Lernfolien eines Kapitels aus dem Netz öffnen; liefert die Angaben wie bei einer geladenen Datei */
    async function eigeneOeffnen(e) {
      const id = `e-${e.nr}`;
      if (offen?.id === id && offen.d) return offen.d;
      schliesse();
      const antwort = await fetch(e.pdf);
      if (!antwort.ok) throw new Error('netz');
      const pdf = await oeffne(await antwort.arrayBuffer());
      const masse = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        const seite = await pdf.getPage(n);
        const v = seite.getViewport({ scale: 1 });
        masse.push(Math.round(v.width / v.height * 1e4) / 1e4);
        seite.cleanup();
      }
      const d = { id, name: `${e.nr} ${e.titel}`, seiten: pdf.numPages, masse, eigene: true, url: e.pdf, pptx: e.pptx };
      if (offen) { void pdf.loadingTask.destroy(); return offen.d || d; }
      offen = { id, pdf, d };
      return d;
    }
    async function hole(d) {
      if (offen?.id === d.id) return offen.pdf;
      schliesse();
      const bytes = d.eigene ? await (await fetch(d.url)).arrayBuffer() : await speicher.pdf(d.key);
      if (!bytes) throw new Error('fehlt');
      const pdf = await oeffne(bytes);
      if (offen) { void pdf.loadingTask.destroy(); return offen.pdf; }
      offen = { id: d.id, pdf };
      return pdf;
    }
    const stopp = () => { for (const f of schau) f(); schau = []; };

    /** Zeichnet die Kästchen [data-seite] unter wurzel, sobald sie in die Nähe kommen, und räumt weit entfernte auf */
    function zeichneSeiten(d, wurzel, rand, meine) {
      const auftraege = new Map(); // Kästchen: laufender Auftrag
      const dichte = Math.min(2, devicePixelRatio || 1);
      const nah = new Set();
      const eins = async kasten => {
        const breite = kasten.clientWidth;
        if (!breite || auftraege.has(kasten) || Math.abs((kasten.gemalt || 0) - breite) < breite * .12) return;
        auftraege.set(kasten, null);
        try {
          const pdf = await hole(d);
          if (meine !== lauf || !nah.has(kasten)) return;
          const { canvas, auftrag, bereit } = await male(pdf, +kasten.closest('[data-seite]').dataset.seite, breite, dichte);
          auftraege.set(kasten, auftrag);
          await bereit;
          if (meine !== lauf || !nah.has(kasten)) return;
          if (!kasten.gemalt) canvas.className = 'neu'; // blendet auf; in neuer Grösse gezeichnet, ersetzt sie die alte ohne Blitz
          kasten.replaceChildren(canvas);
          kasten.gemalt = breite;
          kasten.classList.remove('skelett');
        } catch (e) {
          if (meine !== lauf || e?.name === 'RenderingCancelledException') return;
          kasten.classList.remove('skelett');
          kasten.textContent = e?.message === 'fehlt' ? 'Die Datei fehlt im Speicher des Browsers. Lade sie nochmals.' : 'Diese Seite lässt sich nicht anzeigen.';
        } finally {
          auftraege.delete(kasten);
          // Während des Zeichnens gewachsen (Vollbild, Drehen): nochmals in der neuen Grösse
          if (meine === lauf && nah.has(kasten) && kasten.gemalt) void eins(kasten);
        }
      };
      const weg = kasten => {
        auftraege.get(kasten)?.cancel();
        if (!kasten.gemalt) return;
        kasten.gemalt = 0;
        kasten.replaceChildren();
        kasten.classList.add('skelett');
      };
      const kaesten = [...wurzel.querySelectorAll('.folie-bild')];
      const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { nah.add(e.target); void eins(e.target); } }, { rootMargin: rand });
      const fern = new IntersectionObserver(es => { for (const e of es) if (!e.isIntersecting) { nah.delete(e.target); weg(e.target); } }, { rootMargin: '400% 0px' });
      for (const k of kaesten) { io.observe(k); fern.observe(k); }
      const groesser = new ResizeObserver(() => { for (const k of nah) void eins(k); });
      groesser.observe(wurzel);
      schau.push(() => { io.disconnect(); fern.disconnect(); groesser.disconnect(); for (const a of auftraege.values()) a?.cancel(); });
    }

    const stilChips = d => (d.html && Object.keys(d.stile).length > 1 ? `<div class="chips umbruch folien-laden" role="group" aria-label="Stil der Folien">${Object.keys(d.stile).map(st => `<button class="chip" type="button" data-folien-stil="${esc(st)}" aria-pressed="${st === d.stil}">${esc(STIL[st] || st)}</button>`).join('')}</div>` : '');
    const kopf = (d, zurueck, text) => `<header class="folien-kopf"><p class="zurueck-link"><a href="${zurueck}">${ic('arrow-left')} ${text}</a></p><h1>${esc(name(d))}</h1>${stilChips(d)}${d.pptx ? ladeChips(d) : ''}</header>`;
    // ---- Eigene Lernfolien als HTML (folien_html.js): Beschreibung aus dem Bau, je Stil eine Datei ----
    const htmlStil = e => { const w = S.lesen('folienstil', ''); return e.html[w] ? w : e.html.fhnw ? 'fhnw' : Object.keys(e.html)[0]; };
    async function htmlOeffnen(e) {
      const stil = htmlStil(e);
      const antwort = await fetch(e.html[stil]);
      if (!antwort.ok) throw new Error('netz');
      const satz = await antwort.json();
      // Bilder liegen neben der Beschreibung (folien/bilder/)
      const basis = e.html[stil].replace(/[^/]*$/, '');
      for (const f of satz.folien) for (const el of f.el) if (el.src) el.src = basis + el.src;
      const n = satz.folien.length;
      return { id: `w-${e.nr}`, name: `${e.nr} ${e.titel}`, seiten: n, masse: Array(n).fill(16 / 9), eigene: true, html: true, satz, stil, stile: e.html, pptx: e.pptx };
    }
    /** Füllt die Kästchen mit den Folien und verkleinert übervolle Textfelder; quer und hochkant neu, sobald sich die Breite ändert */
    function zeichneHtml(d, wurzel) {
      for (const k of wurzel.querySelectorAll('.folie-bild')) {
        const i = +k.closest('[data-seite]').dataset.seite - 1;
        k.innerHTML = HF.folieHtml(d.satz, i);
        k.classList.remove('skelett');
      }
      let breite = 0;
      const neu = () => { const b = wurzel.clientWidth; if (Math.abs(b - breite) < 1) return; breite = b; HF.schrumpfen(wurzel); };
      requestAnimationFrame(neu);
      const ro = new ResizeObserver(() => requestAnimationFrame(neu));
      ro.observe(wurzel);
      schau.push(() => ro.disconnect());
    }

    function zeigeUebersicht(d) {
      const meine = lauf, da = merk().seite[d.id], w = wort(d);
      zeichne(`folien-uebersicht-${d.id}`, `<div class="wrap folien">${kopf(d, '#folien', 'Folien')}
<ol class="folien-raster">${d.masse.map((m, i) => `<li><a href="${ort(d.id, i + 1)}" data-seite="${i + 1}"${da === i + 1 ? ' aria-current="true"' : ''} aria-label="${w} ${i + 1}"><span class="folie-bild skelett" style="--ratio:${m}"></span><span class="zahl">${i + 1}</span></a></li>`).join('')}</ol></div>`);
      scrollTo(0, 0);
      if (da > 6) haupt.querySelector(`[data-seite="${da}"]`)?.scrollIntoView({ block: 'center' });
      if (d.html) zeichneHtml(d, haupt.querySelector('.folien-raster'));
      else zeichneSeiten(d, haupt.querySelector('.folien-raster'), '50% 0px', meine);
    }

    // Ein Thema (nur) zeigt nur seine Folien, sonst die ganze Datei
    function zeigeFolien(d, seite, nur) {
      const meine = lauf, w = wort(d), nr = satzVon(d, saetze()), n = d.seiten;
      const auswahl = nur ? (bereichLesen(nur) || []).filter(k => k <= n) : [];
      const reihe = auswahl.length ? auswahl : d.masse.map((_, i) => i + 1);
      const teil = auswahl.length > 0;
      const erste = reihe[0], letzte = reihe.at(-1);
      let hier = reihe.includes(seite) ? seite : erste;
      const vor = k => reihe[Math.max(0, reihe.indexOf(k) - 1)], nach = k => reihe[Math.min(reihe.length - 1, reihe.indexOf(k) + 1)];
      // Im Thema zählt der Platz in seiner Reihe (1 / 2), in der Datei die Nummer der Folie
      const platz = k => (teil ? reihe.indexOf(k) + 1 : k);
      const thema = teil && verweise().find(v => v.satz === nr && bereichText(v.bereiche) === nur);
      const kopfThema = teil ? `<p class="folien-thema">${thema ? `<b>${esc(thema.titel)}</b> · ` : ''}${zahlText(auswahl.length, w)}: ${seitenText(auswahl)} · <a href="${ort(d.id, hier)}">Alle ${zahlText(n, w)}</a></p>` : '';
      zeichne(`folien-${d.id}${teil ? `-${nur}` : ''}`, `<div class="wrap folien">${kopf(d, thema ? `#kapitel-${thema.kap}/${esc(thema.anker)}` : '#folien', thema ? 'Zum Thema' : 'Folien')}${kopfThema}
<div class="folien-blatt" id="folien-blatt">${reihe.map(k => {
        const i = k - 1, m = d.masse[i];
        const themen = themenZu(nr, i + 1, verweise()), key = `folie:${d.id}:${i + 1}`;
        return `<div class="folie${m < 1 ? ' hoch' : ''}" id="folie-${i + 1}" data-seite="${i + 1}" style="--ratio:${m}"><figure class="folie-karte"><div class="folie-bild skelett" ${d.html ? 'role="group" aria-roledescription="Folie"' : 'role="img"'} aria-label="${w} ${i + 1} von ${n}"></div>
<figcaption><span class="zahl">${i + 1}</span>${d.html && d.satz.folien[i].el.some(x => x.n === 'Loesung') ? `<button type="button" class="chip folie-loesung" data-folie-loesung aria-pressed="false">Lösung zeigen</button>` : ''}${d.html && d.satz.folien[i].el.some(x => x.a === 'd' && x.code) ? `<button type="button" class="chip folie-loesung" data-folie-graph="${i + 1}" aria-haspopup="dialog">${ic('sliders')}Graph einstellen</button>` : ''}${themen.length ? `<span class="folie-themen">${themen.map(v => `<a href="#kapitel-${v.kap}/${esc(v.anker)}">${esc(v.titel)}</a>`).join('')}</span>` : ''}<button type="button" class="herz" data-folie-herz="${i + 1}" aria-pressed="${h.gemerkt().has(key)}" aria-label="${w} ${i + 1} merken"><span class="herz-fuellung" aria-hidden="true"></span>${ic('heart')}</button></figcaption></figure><p class="sr-only"></p></div>`;
      }).join('')}
<div class="folien-leiste" role="group" aria-label="Blättern"><a class="folien-knopf" href="${uebersichtOrt(d)}" aria-label="Übersicht">${ic('grid')}</a><button type="button" class="folien-knopf" data-folie="-1" aria-label="Vorherige ${w}">${ic('chevron-up')}</button>
<span class="folien-zahl"><b id="folien-hier">${platz(hier)}</b> / ${reihe.length}</span><button type="button" class="folien-knopf" data-folie="1" aria-label="Nächste ${w}">${ic('chevron-down')}</button>${document.fullscreenEnabled ? `<button type="button" class="folien-knopf" data-folie="gross" aria-label="Vollbild">${ic('maximize')}</button>` : ''}</div>
</div></div>`);
      const blatt = document.getElementById('folien-blatt');
      const kasten = k => document.getElementById(`folie-${k}`);
      // Text der Folie für Vorleser: PDF.js zeichnet nur ein Bild
      (d.eigene ? Promise.resolve([]) : speicher.texte(d.key)).then(t => { if (meine === lauf) for (const f of blatt.querySelectorAll('.folie')) f.querySelector('.sr-only').textContent = t[+f.dataset.seite - 1] || ''; }, () => {});
      let takt = 0;
      const steht = k => {
        hier = k;
        document.getElementById('folien-hier').textContent = platz(k);
        blatt.querySelector('[data-folie="-1"]').disabled = k === erste;
        blatt.querySelector('[data-folie="1"]').disabled = k === letzte;
        clearTimeout(takt);
        // Die Adresse folgt der Folie, damit «Zurück» aus einem Thema wieder hier landet; gebremst, weil Browser häufige
        // Änderungen ablehnen
        takt = setTimeout(() => {
          history.replaceState(history.state, '', ort(d.id, k, teil ? nur : ''));
          merke(m => { m.zuletzt = d.id; m.seite[d.id] = k; m.titel = `${name(d)}, ${w} ${k}`; });
        }, 250);
      };
      const geh = (k, weich) => kasten(reihe.includes(k) ? k : erste)?.scrollIntoView({ behavior: weich && bewegung ? 'smooth' : 'instant', block: 'start' });
      if (hier === erste) scrollTo(0, 0); else geh(hier, false);
      steht(hier);
      // Es zählt die Folie, die auf der Lesezeile im oberen Drittel zuoberst liegt. Beim Blättern gilt das Ziel, bis die
      // Seite wieder steht, und ganz unten die letzte Folie: Kurze Dateien rollen nicht weit genug, damit sie oben ankommt.
      let blaettert = setTimeout(() => { blaettert = 0; }, 900);
      const messen = () => {
        if (blaettert || meine !== lauf) return;
        const r = document.fullscreenElement === blatt ? blatt : document.scrollingElement;
        const drueber = k => kasten(k).getBoundingClientRect().top <= r.clientHeight * .3;
        let k = hier;
        if (r.scrollTop > 0 && r.scrollTop + r.clientHeight >= r.scrollHeight - 2) k = letzte;
        else {
          while (k < letzte && drueber(nach(k))) k = nach(k);
          while (k > erste && !drueber(k)) k = vor(k);
        }
        if (k !== hier) steht(k);
      };
      document.addEventListener('scroll', messen, { passive: true, capture: true });
      schau.push(() => { clearTimeout(takt); clearTimeout(blaettert); document.removeEventListener('scroll', messen, { capture: true }); });
      if (d.html) { blatt.classList.add('html-folien'); zeichneHtml(d, blatt); } else zeichneSeiten(d, blatt, '80% 0px', meine);

      const blaettern = k => {
        k = reihe.includes(k) ? k : erste;
        clearTimeout(blaettert);
        blaettert = setTimeout(() => { blaettert = 0; }, 900);
        steht(k);
        geh(k, true);
        ansage(teil ? `${w} ${k}, ${platz(k)} von ${reihe.length}` : `${w} ${k} von ${n}`);
      };
      // Lösung auf Klick wie in PowerPoint: der Knopf unter der Folie, oder «weiter» zeigt sie zuerst
      const loesung = (k, an) => {
        const f = kasten(k), b = f?.querySelector('[data-folie-loesung]');
        if (!b) return false;
        f.classList.toggle('zeigt', an);
        b.setAttribute('aria-pressed', String(an));
        b.textContent = an ? 'Lösung verbergen' : 'Lösung zeigen';
        if (an) ansage('Lösung eingeblendet');
        return true;
      };
      const weiter = () => { if (!(d.html && !kasten(hier)?.classList.contains('zeigt') && loesung(hier, true))) blaettern(nach(hier)); };
      // Diagramm mit Schiebern (graph.js wie in den Notizen): im Fenster über der Folie, der Code kommt aus den Notizen
      const graphFenster = k => {
        const codes = d.satz.folien[k - 1].el.filter(x => x.a === 'd' && x.code).map(x => x.code);
        let dlg = document.getElementById('folien-graph');
        if (!dlg) {
          dlg = document.createElement('dialog');
          dlg.id = 'folien-graph';
          dlg.className = 'folien-graph';
          dlg.setAttribute('aria-labelledby', 'folien-graph-titel');
          dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-graph-zu]')) dlg.close(); });
          haupt.append(dlg);
          schau.push(() => { dlg.close(); dlg.remove(); });
        }
        dlg.innerHTML = `<header class="folien-graph-kopf"><h2 id="folien-graph-titel">${w} ${k}: Graph einstellen</h2><button type="button" class="folien-knopf" data-graph-zu aria-label="Schliessen">${ic('x')}</button></header>
${codes.map(c => `<figure class="graph" data-art="2d" data-spec="${esc(c)}"><pre class="graph-ersatz">${esc(c)}</pre></figure>`).join('')}`;
        dlg.showModal();
        fenster.ViaGraph?.init(dlg);
      };
      const klick = e => {
        const gr = e.target.closest('[data-folie-graph]');
        if (gr) { graphFenster(+gr.dataset.folieGraph); return; }
        const lo = e.target.closest('[data-folie-loesung]');
        if (lo) { loesung(+lo.closest('[data-seite]').dataset.seite, lo.getAttribute('aria-pressed') !== 'true'); return; }
        const herz = e.target.closest('[data-folie-herz]');
        if (herz) {
          const key = `folie:${d.id}:${herz.dataset.folieHerz}`, set = h.gemerkt();
          if (set.has(key)) set.delete(key); else set.add(key);
          S.schreiben('gemerkt', [...set]);
          herz.setAttribute('aria-pressed', String(set.has(key)));
          return;
        }
        const k = e.target.closest('[data-folie]');
        if (!k) return;
        if (k.dataset.folie !== 'gross') { if (+k.dataset.folie > 0) weiter(); else blaettern(vor(hier)); }
        else if (document.fullscreenElement) void document.exitFullscreen();
        else void blatt.requestFullscreen().catch(() => {});
      };
      const taste = e => {
        if (document.getElementById('folien-graph')?.open) return;
        if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, select, textarea')) return;
        const um = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
        if (um) { e.preventDefault(); if (um > 0) weiter(); else blaettern(vor(hier)); }
        else if (e.key === 'Home') { e.preventDefault(); blaettern(erste); }
        else if (e.key === 'End') { e.preventDefault(); blaettern(letzte); }
        else if (e.key === 'f' && document.fullscreenEnabled) { if (document.fullscreenElement) void document.exitFullscreen(); else void blatt.requestFullscreen().catch(() => {}); }
      };
      // Beim Wechsel ins Vollbild und zurück bleibt dieselbe Folie stehen
      const voll = () => { const k = hier; requestAnimationFrame(() => geh(k, false)); };
      blatt.addEventListener('click', klick);
      document.addEventListener('keydown', taste);
      document.addEventListener('fullscreenchange', voll);
      schau.push(() => { document.removeEventListener('keydown', taste); document.removeEventListener('fullscreenchange', voll); });
    }

    // ---- Wege ----

    async function zeige(rest) {
      stopp();
      aktiv = true;
      if (haupt.dataset.ansicht !== 'folien') meldungen = [];
      const meine = ++lauf;
      if (!dateien) {
        const warte = setTimeout(() => zeichne('folien-laden', '<div class="wrap laden">Folien werden geladen …</div>'), 150);
        await lade();
        clearTimeout(warte);
        if (meine !== lauf) return;
      }
      const [erst, zweit, dritt] = rest.split('/');
      const seite = Math.max(1, Math.floor(+zweit) || 1);
      const nur = bereichLesen(dritt) ? dritt : '';
      ziel = null;
      if (erst === 'suche') { try { frage = decodeURIComponent(rest.slice(6)); } catch { frage = ''; } }
      else if (erst.startsWith('d-')) {
        const d = datei(erst.slice(2));
        if (d) { if (zweit) zeigeFolien(d, seite, nur); else zeigeUebersicht(d); return; }
      } else if (erst.startsWith('w-') && HF) {
        const e = eigene().find(x => `w-${x.nr}` === erst);
        if (e?.html) {
          try {
            const d = await htmlOeffnen(e);
            if (meine !== lauf) return;
            if (zweit) zeigeFolien(d, seite, ''); else zeigeUebersicht(d);
            return;
          } catch {
            if (meine !== lauf) return;
            meldungen = ['Die Lernfolien liessen sich nicht laden. Ohne Netz geht nur, was auf diesem Gerät gespeichert ist.'];
          }
        }
      } else if (erst.startsWith('e-')) {
        const e = eigene().find(x => `e-${x.nr}` === erst);
        if (e?.pdf) {
          const warte = setTimeout(() => zeichne('folien-laden', '<div class="wrap laden">Lernfolien werden geladen …</div>'), 150);
          try {
            const d = await eigeneOeffnen(e);
            clearTimeout(warte);
            if (meine !== lauf) return;
            zeigeFolien(d, seite, nur);
            return;
          } catch {
            clearTimeout(warte);
            if (meine !== lauf) return;
            meldungen = ['Die Lernfolien liessen sich nicht laden. Ohne Netz geht nur, was auf diesem Gerät gespeichert ist.'];
          }
        }
      } else if (erst) {
        const d = dateien.find(x => klein(satzVon(x, saetze())) === klein(erst));
        if (d) { zeigeFolien(d, seite, nur); return; }
        ziel = { satz: satz(erst)?.satz || erst, seite, nur };
        frage = '';
      } else if (haupt.dataset.ansicht !== 'folien') frage = '';
      zeigeListe();
      scrollTo(0, 0);
    }

    /** Beim Verlassen: nichts mehr zeichnen, Speicher frei */
    function verlasse() {
      if (!aktiv) return;
      aktiv = false;
      lauf++;
      stopp();
      schliesse();
      meldungen = [];
      if (document.fullscreenElement) void document.exitFullscreen();
    }

    haupt.addEventListener('click', e => {
      if (e.target.closest('[data-folien="laden"]')) document.getElementById('folien-datei')?.click();
      // Stil der HTML-Folien: gilt für alle Kapitel, die Folie bleibt dieselbe
      const st = e.target.closest('[data-folien-stil]');
      if (st && aktiv) { S.schreiben('folienstil', st.dataset.folienStil); void zeige(location.hash.replace(/^#folien\/?/, '')); }
    });
    haupt.addEventListener('change', e => {
      if (e.target.id === 'folien-datei') { const l = [...e.target.files]; e.target.value = ''; if (l.length) void nimm(l); return; }
      const id = e.target.dataset?.folienSatz;
      if (id === undefined) return;
      const d = datei(id);
      d.satz = e.target.value;
      speicher.aendere(d).then(zeigeListe, () => { meldungen = ['Die Zuordnung liess sich nicht speichern.']; zeigeListe(); });
    });
    haupt.addEventListener('bestaetigt', e => { const id = e.target.dataset?.folienWeg; if (id !== undefined) void loesche(id); });
    haupt.addEventListener('input', e => { if (e.target.id === 'folien-frage') { frage = e.target.value; zeigeListe(); } });
    // Dateien aus dem Ordner auf die Seite ziehen (Laptop)
    const ablage = e => aktiv && haupt.dataset.ansicht === 'folien' && [...(e.dataTransfer?.types || [])].includes('Files');
    haupt.addEventListener('dragover', e => { if (ablage(e)) { e.preventDefault(); haupt.classList.add('folien-ablage'); } });
    haupt.addEventListener('dragleave', e => { if (!haupt.contains(e.relatedTarget)) haupt.classList.remove('folien-ablage'); });
    haupt.addEventListener('drop', e => { haupt.classList.remove('folien-ablage'); if (ablage(e)) { e.preventDefault(); const l = [...e.dataTransfer.files]; if (l.length) void nimm(l); } });

    // Ein zweites Fenster hat Dateien geladen oder gelöscht
    fenster.addEventListener('storage', e => {
      if (e.key !== S.schluessel('folien') || merk().n === dateien?.length) return;
      void lade().then(() => { if (aktiv && haupt.dataset.ansicht === 'folien') zeigeListe(); });
    });

    void lade();
    return { zeige, verlasse, kurz, imKapitel };
  }

  return { ...rechnen, ansicht };
});
