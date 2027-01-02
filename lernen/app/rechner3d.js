/*
 * Taschenrechner in 3D (Lernportal, Hilfsseite #rechner): ein Modell aus HTML mit CSS-3D, zum Drehen mit Ziehen
 * oder Schiebern. Jede Taste ist ein echter Knopf: Antippen rechnet mit dem Rechenkern (rechnen.js, Modell mit
 * «rechnet: true») und zeigt das Ergebnis im Display (anzeige.js); ohne Kern nennt sie Haupt- und Zweitfunktion. Ein Codeblock
 * ```tasten auf der Hilfsseite («folge: 2nd mode») spielt eine Tastenfolge am Modell ab.
 * Weitere Rechner: ein Eintrag in MODELLE (gleicher Aufbau), dann «modell: <id>» im Vorspann der Hilfsseite.
 * Der Bau prüft die Tastenfolgen mit derselben Datei (module.exports).
 */
(function (wurzel) {
  'use strict';

  // ---------- Modelle ----------
  // Raster: zeile und spalte ab 1, fünf Spalten. art: blau (2nd), hell (Ziffern und Rechenzeichen), dunkel (Funktionen).
  // text und zweit sind festes HTML aus dieser Datei; name ist der Text für Screenreader und Ansagen.
  const T = (id, zeile, spalte, art, text, zweit, name, zname) => ({ id, zeile, spalte, art, text, zweit, name: name || text, zname: zname || zweit });
  const TI30X_PRO = {
    id: 'ti30x_pro', name: 'TI-30X Pro MathPrint', hersteller: 'Texas Instruments', spalten: 5, zeilen: 9, rechnet: true,
    abgleich: 'Tasten und Zweitbelegungen nach Fotos des Geräts und dem Handbuch von TI (Dezember 2026)',
    pfeile: { zeile: 1, spalte: 4, breite: 2, hoehe: 2 },
    // Masse in Metern für die Ansicht in 3D (Händlerangaben, Dezember 2026: 184 × 80 × 17 mm)
    masse: { breite: 0.080, hoehe: 0.184, tiefe: 0.017 },
    tasten: [
      T('2nd', 1, 1, 'blau', '2nd', '', '2nd', ''),
      T('mode', 1, 2, 'dunkel', 'mode', 'quit'),
      T('delete', 1, 3, 'dunkel', 'delete', 'insert'),
      T('lnlog', 2, 1, 'dunkel', 'ln<br>log', '<i>d</i>/<i>dx</i>', 'ln log', 'd/dx (Ableitung an einer Stelle)'),
      T('math', 2, 2, 'dunkel', 'math', 'matrix'),
      T('data', 2, 3, 'dunkel', 'data', 'stat-reg/distr', 'data', 'stat-reg/distr (Statistik, Regression, Verteilungen)'),
      T('exp', 3, 1, 'dunkel', 'e<sup>□</sup><br>10<sup>□</sup>', '∫□<i>dx</i>', 'e hoch und 10 hoch', 'Integral'),
      T('ee', 3, 2, 'dunkel', 'EE', 'vector', 'EE (mal 10 hoch)', 'vector'),
      T('prb', 3, 3, 'dunkel', '!<small>nCr<br>nPr</small>', 'random', 'Fakultät, nCr, nPr', 'random (Zufallszahlen)'),
      T('table', 3, 4, 'dunkel', 'table', 'expr-eval'),
      T('clear', 3, 5, 'dunkel', 'clear', ''),
      T('pi', 4, 1, 'dunkel', 'π<small><i>e</i><br><i>i</i></small>', 'complex', 'pi, e, i', 'complex (komplexe Zahlen)'),
      T('sin', 4, 2, 'dunkel', 'sin<br>sin⁻¹', 'num-solv', 'sin und arcsin', 'num-solv (Gleichung numerisch lösen)'),
      T('cos', 4, 3, 'dunkel', 'cos<br>cos⁻¹', 'poly-solv', 'cos und arccos', 'poly-solv (Polynomgleichung lösen)'),
      T('tan', 4, 4, 'dunkel', 'tan<br>tan⁻¹', 'sys-solv', 'tan und arctan', 'sys-solv (Gleichungssystem lösen)'),
      T('geteilt', 4, 5, 'grau', '÷', '%', 'geteilt', 'Prozent'),
      T('hoch', 5, 1, 'dunkel', '<i>x</i><sup>□</sup>', '<sup>□</sup>√', 'x hoch', 'n-te Wurzel'),
      T('bruch', 5, 2, 'dunkel', '<small>□<br>□</small>', '<i>x</i><sup>-1</sup>', 'Bruch n/d', 'Kehrwert x hoch minus 1'),
      T('kla', 5, 3, 'dunkel', '(', 'constants', 'Klammer auf', 'constants (Naturkonstanten)'),
      T('klz', 5, 4, 'dunkel', ')', 'op', 'Klammer zu', 'op (gespeicherte Operation)'),
      T('mal', 5, 5, 'grau', '×', 'set op', 'mal', 'set op'),
      T('quadrat', 6, 1, 'dunkel', '<i>x</i><sup>2</sup>', '√', 'x Quadrat', 'Wurzel'),
      T('7', 6, 2, 'hell', '7', 'U <small>n/d</small>', '7', 'gemischte Zahl'),
      T('8', 6, 3, 'hell', '8', 'convert', '8', 'convert (Einheiten umrechnen)'),
      T('9', 6, 4, 'hell', '9', 'base n', '9', 'base n (Zahlensysteme)'),
      T('minus', 6, 5, 'grau', '−', '◄◑', 'minus', 'Kontrast ändern'),
      T('var', 7, 1, 'dunkel', '<i>x</i><sup><small>yzt</small></sup><sub><small>abcd</small></sub>', 'clear var', 'Variablen x, y, z, t, a, b, c, d', 'clear var (Variablen löschen)'),
      T('4', 7, 2, 'hell', '4', 'D'),
      T('5', 7, 3, 'hell', '5', 'E'),
      T('6', 7, 4, 'hell', '6', 'F'),
      T('plus', 7, 5, 'grau', '+', '◑►', 'plus', 'Kontrast ändern, andere Richtung'),
      T('sto', 8, 1, 'dunkel', 'sto→', 'recall', 'sto (speichern)', 'recall (Variable holen)'),
      T('1', 8, 2, 'hell', '1', 'A'),
      T('2', 8, 3, 'hell', '2', 'B'),
      T('3', 8, 4, 'hell', '3', 'C'),
      T('umschalt', 8, 5, 'grau', '◄►≈', 'f◄►d', 'Umschalten exakt und dezimal', 'Bruch und Dezimalzahl umwandeln'),
      T('on', 9, 1, 'dunkel', 'on', 'off'),
      T('0', 9, 2, 'hell', '0', 'reset'),
      T('punkt', 9, 3, 'hell', '.', ',', 'Punkt', 'Komma (trennt Argumente)'),
      T('neg', 9, 4, 'hell', '(−)', 'answer', 'Vorzeichen minus', 'answer (letztes Ergebnis)'),
      T('enter', 9, 5, 'grau', 'enter', ''),
      // Pfeiltasten auf dem Kreuz oben rechts
      T('oben', 0, 0, 'pfeil', '▲', '', 'Pfeil nach oben', ''),
      T('unten', 0, 0, 'pfeil', '▼', '', 'Pfeil nach unten', ''),
      T('links', 0, 0, 'pfeil', '◄', '', 'Pfeil nach links', ''),
      T('rechts', 0, 0, 'pfeil', '►', '', 'Pfeil nach rechts', ''),
    ],
  };
  TI30X_PRO.kurz = 'TI-30X Pro';
  TI30X_PRO.vorsatz = { '2nd': 'zweit' };

  // TI-Nspire CX II-T CAS (Auftrag 39): nur Tastenfolgen, kein Rechenkern. Die Zweitfunktion (rot über der Taste)
  // kommt mit ctrl, Grossbuchstaben und einige Vorlagen mit shift. Aufbau in Reihen (reihen), nicht im Raster.
  // Tasten und Aufdrucke nach Simons Fotos (Auftrag 39), Funktionen nach dem «TI-Nspire CX II Handhelds Guidebook»
  // (Tasten S. 2, Tastenkürzel S. 9 bis 13) und dem «TI-Nspire CX CAS Reference Guide» (Tasten bei den Befehlen).
  const N = (id, art, text, zweit, name, zname, extra) => ({ id, zeile: 0, spalte: 0, art, text, zweit: zweit || '', name: name || text, zname: zname || zweit || '', ...(extra || {}) });
  const buchstabe = c => N(c, 'buchstabe', c.toUpperCase(), '', `Buchstabe ${c}`, '', { ein: c, sname: `Grossbuchstabe ${c.toUpperCase()}` });
  const NSPIRE = {
    id: 'ti_nspire_cas', name: 'TI-Nspire CX II-T CAS', kurz: 'TI-Nspire', hersteller: 'Texas Instruments', rechnet: false, farbe: true,
    abgleich: 'Tasten nach Fotos des Geräts, Funktionen nach dem Handbuch von TI (Handhelds Guidebook und CAS Reference Guide, Dezember 2026)',
    vorsatz: { ctrl: 'zweit', shift: 'shift' },
    // Masse in Metern (Händlerangaben, Dezember 2026: 197 × 86 × 16 mm); Display 4:3 als Annahme (320 × 240)
    masse: { breite: 0.086, hoehe: 0.197, tiefe: 0.016 },
    kopf: { links: ['esc', 'pad', 'tab'], rechts: ['on', 'doc', 'menu'] },
    reihen: [
      { art: 'gross', tasten: ['ctrl', 'shift', null, 'var', 'del'] },
      { art: 'gross', tasten: ['gleich', 'trig', '7', '8', '9', 'vorlagen', 'katalog'] },
      { art: 'klein', tasten: ['ee', 'a', 'b', 'c', 'd', 'e', 'f', 'g'] },
      { art: 'gross', tasten: ['hoch', 'quadrat', '4', '5', '6', 'mal', 'geteilt'] },
      { art: 'klein', tasten: ['zeichen', 'pi', 'h', 'i', 'j', 'k', 'l', 'm', 'n'] },
      { art: 'gross', tasten: ['epot', 'zpot', '1', '2', '3', 'plus', 'minus'] },
      { art: 'klein', tasten: ['flagge', 'komma', 'o', 'p', 'q', 'r', 's', 't', 'u'] },
      { art: 'gross', tasten: ['kla', 'klz', '0', 'punkt', 'neg', 'enter'] },
      { art: 'klein', tasten: ['return', 'v', 'w', 'x', 'y', 'z', 'leer'] },
    ],
    tasten: [
      N('esc', 'dunkel', 'esc', 'undo', 'esc (schliesst Menüs und Dialoge)', 'rückgängig'),
      N('pad', 'dunkel', '<small>scratch-<br>pad</small>', 'save', 'Scratchpad (rasch rechnen und zeichnen)', 'Dokument speichern'),
      N('tab', 'dunkel', 'tab', '', 'tab (nächstes Feld)'),
      N('on', 'dunkel', 'on<br><small>⌂</small>', 'off', 'on und Startbildschirm', 'Ausschalten'),
      N('doc', 'dunkel', 'doc', '+page', 'doc (Menü Dokument)', 'neue Seite'),
      N('menu', 'dunkel', 'menu', '', 'menu (Menü der Anwendung)'),
      N('ctrl', 'vorsatz', 'ctrl', '', 'ctrl', ''),
      N('shift', 'dunkel', 'shift', 'CAPS', 'shift (nächster Buchstabe gross)', 'Feststelltaste'),
      N('var', 'dunkel', 'var', 'sto→', 'var (gespeicherte Variablen)', 'sto→ (speichern)'),
      N('del', 'dunkel', 'del', 'clear', 'del (Zeichen löschen)', 'clear (löschen)'),
      N('gleich', 'dunkel', '=', '≠≥▸', 'Gleich', 'Vergleiche (≠, ≤, ≥, <, >)', { ein: '=' }),
      N('trig', 'dunkel', 'trig', '?', 'trig (sin, cos, tan und Umkehrfunktionen)', 'Hinweise'),
      N('vorlagen', 'dunkel', '<small>□□<br>□□</small>', ':=', 'Vorlagen (Bruch, Matrix, Ableitung, Integral)', ':= (zuweisen)'),
      N('katalog', 'dunkel', '<small>▤</small>', '∞β°', 'Katalog (alle Befehle)', 'Sonderzeichen (∠, ►, |)'),
      N('hoch', 'dunkel', '^', 'ⁿ√', 'hoch', 'n-te Wurzel', { ein: '^(', zu: ')' }),
      N('quadrat', 'dunkel', '<i>x</i>²', '√', 'x Quadrat', 'Wurzel', { ein: '^2', zein: '√(', zzu: ')' }),
      N('mal', 'hell', '×', '"□"', 'mal', 'Aufdruck "□", am Gerät prüfen', { ein: '*' }),
      N('geteilt', 'hell', '÷', '<small>□/□</small>', 'geteilt', 'Bruchvorlage', { ein: '/', zein: '/' }),
      N('epot', 'dunkel', 'e<sup><i>x</i></sup>', 'ln', 'e hoch', 'ln', { ein: 'e^(', zu: ')', zein: 'ln(', zzu: ')' }),
      N('zpot', 'dunkel', '10<sup><i>x</i></sup>', 'log', '10 hoch', 'log', { ein: '10^(', zu: ')', zein: 'log(', zzu: ')' }),
      N('plus', 'hell', '+', '<small>☼+</small>', 'plus', 'heller', { ein: '+', sname: 'Integralvorlage', sein: '∫(', szu: ')' }),
      N('minus', 'hell', '−', '<small>☼−</small>', 'minus', 'dunkler', { ein: '-', sname: 'Ableitungsvorlage', sein: 'd/dx(', szu: ')' }),
      N('kla', 'dunkel', '(', '[ ]', 'Klammer auf', 'eckige Klammern', { ein: '(', zein: '[', zzu: ']' }),
      N('klz', 'dunkel', ')', '{ }', 'Klammer zu', 'geschweifte Klammern', { ein: ')', zein: '{', zzu: '}' }),
      N('punkt', 'hell', '.', '<small>▣</small>', 'Punkt', 'Aufdruck Bildschirmfoto, am Gerät prüfen', { ein: '.' }),
      N('neg', 'hell', '(−)', 'ans', 'Vorzeichen minus', 'ans (letztes Ergebnis)', { ein: '-', zein: 'ans' }),
      N('enter', 'hell', 'enter', '≈', 'enter', '≈ (Ergebnis als Dezimalzahl)'),
      N('ee', 'buchstabe', 'EE', '', 'EE (mal 10 hoch)', '', { ein: 'E' }),
      N('zeichen', 'buchstabe', '?!▸', '', 'Satzzeichen (! für Fakultät, Strich für Ableitung)'),
      N('pi', 'buchstabe', 'π▸', '', 'π und Konstanten (π, e, i, °)'),
      N('flagge', 'buchstabe', '⚑', '', 'Flagge (Akzente)'),
      N('komma', 'buchstabe', ',', '', 'Komma (trennt Argumente)', '', { ein: ',' }),
      N('return', 'buchstabe', '↵', '', 'return (neue Zeile im Text)'),
      N('leer', 'buchstabe', '␣', '', 'Leerschlag', '', { ein: ' ' }),
      ...'abcdefghijklmnopqrstuvwxyz'.split('').map(buchstabe),
      ...'0123456789'.split('').map(c => N(c, 'hell', c, '', c, '', { ein: c })),
      // Touchpad: Pfeile am Rand, Klick in der Mitte
      N('oben', 'pfeil', '▲', '', 'Pfeil nach oben'),
      N('unten', 'pfeil', '▼', '', 'Pfeil nach unten'),
      N('links', 'pfeil', '◄', '', 'Pfeil nach links'),
      N('rechts', 'pfeil', '►', '', 'Pfeil nach rechts'),
      N('klick', 'pfeil', '', '', 'Klick in der Mitte des Touchpads'),
    ],
  };
  // Zeichen, die eine Tastenfolge in Anführungszeichen tippt («"solve(x^2"»); Buchstaben und Ziffern sind ihre eigene Taste
  NSPIRE.zeichen = { '=': 'gleich', '^': 'hoch', '*': 'mal', '/': 'geteilt', '+': 'plus', '-': 'minus', '(': 'kla', ')': 'klz', '.': 'punkt', ',': 'komma', ' ': 'leer' };

  const MODELLE = { ti30x_pro: TI30X_PRO, ti_nspire_cas: NSPIRE };

  const taste = (m, id) => m.tasten.find(t => t.id === id);

  /**
   * Tastenfolge lesen: Namen durch Leerzeichen getrennt. Eine Vorsatztaste (2nd, ctrl, shift) vor einer Taste heisst
   * deren Zweitfunktion. Text in Anführungszeichen tippt das Modell Zeichen für Zeichen («"solve("», nur mit Buchstaben),
   * «wahl:i» wählt einen Eintrag einer Palette (Klick in der Mitte des Touchpads).
   */
  function folge(text, modellId) {
    const m = MODELLE[modellId];
    if (!m) throw new Error(`Rechner «${modellId}» gibt es nicht`);
    const teile = String(text).trim().match(/"[^"]*"|\S+/g) || [];
    if (!teile.length) throw new Error('leere Tastenfolge');
    const vorsatz = m.vorsatz || {};
    const schritte = [];
    let gruppe = 0;
    for (let i = 0; i < teile.length; i++) {
      const w = teile[i];
      if (w.startsWith('"')) {
        const txt = w.slice(1, -1);
        if (!txt || !w.endsWith('"')) throw new Error(`Text «${w}» ohne Anführungszeichen am Schluss`);
        gruppe++;
        for (const c of txt) {
          const klein = c.toLowerCase();
          const id = (m.zeichen || {})[c] || klein;
          const t = taste(m, id);
          if (!t || !t.ein || (c !== klein && !t.sname)) throw new Error(`Zeichen «${c}» kann der ${m.name} nicht tippen`);
          if (c !== klein) {
            if (!vorsatz.shift) throw new Error(`Grossbuchstaben gibt es auf dem ${m.name} nicht`);
            schritte.push({ id: 'shift', name: 'shift', text: txt, gruppe });
          }
          schritte.push({ id, name: c, text: txt, gruppe, ...(c !== klein ? { shift: true } : {}) });
        }
        continue;
      }
      const wahl = w.match(/^wahl:(.+)$/);
      if (wahl) {
        if (!taste(m, 'klick')) throw new Error(`«${w}»: der ${m.name} hat kein Touchpad`);
        schritte.push({ id: 'klick', name: `«${wahl[1]}» wählen`, wahl: wahl[1] });
        continue;
      }
      const t = taste(m, w);
      if (!t) throw new Error(`Taste «${w}» gibt es auf dem ${m.name} nicht`);
      const art = vorsatz[t.id];
      if (art) {
        const n = taste(m, teile[i + 1] || '');
        const name = n && (art === 'shift' ? n.sname : n.zweit && n.zname);
        if (!name) throw new Error(`nach ${t.id} fehlt eine Taste mit ${art === 'shift' ? 'Funktion mit shift' : 'Zweitfunktion'} (${teile[i + 1] || 'Ende'})`);
        schritte.push({ id: t.id, name: t.id }, { id: n.id, name, [art === 'shift' ? 'shift' : 'zweit']: true });
        i++;
      } else schritte.push({ id: t.id, name: t.name });
    }
    return schritte;
  }

  /** Für den Bau: Codeblock «tasten» prüfen; gibt Titel, Schritte und die erwartete Anzeige zurück */
  function pruefe(text, modellId) {
    let titel = '', zeile = '', anzeige = '';
    for (const z of String(text).split('\n').map(x => x.trim()).filter(Boolean)) {
      const m = z.match(/^(titel|folge|anzeige):\s*(.*)$/);
      if (!m) throw new Error(`Zeile nicht verstanden: «${z}»`);
      if (m[1] === 'titel') titel = m[2]; else if (m[1] === 'folge') zeile = m[2]; else anzeige = m[2];
    }
    if (!zeile) throw new Error('Zeile «folge:» fehlt');
    return { titel, anzeige, schritte: folge(zeile, modellId) };
  }

  // ---------- Ansicht ----------
  const el = (tag, attr = {}, html) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
    if (html !== undefined) e.innerHTML = html;
    return e;
  };
  const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TON_SCHLUESSEL = 'lernen-tastenton';
  // Ansicht «Flach» oder «In 3D» (Auftrag 58); ohne Wahl am Handy flach, auf grossen Bildschirmen in 3D
  const ANSICHT_SCHLUESSEL = 'lernen-rechner-ansicht';
  const ansichtGespeichert = () => { try { return localStorage.getItem(ANSICHT_SCHLUESSEL); } catch (e) { return null; } };
  const ansichtMerken = a => { try { localStorage.setItem(ANSICHT_SCHLUESSEL, a); } catch (e) { /* ohne Speicher gilt die Wahl bis zum Neuladen */ } };
  let webgl = null;
  /** WebGL da? Ohne gibt es den Schalter nicht */
  const kannWebGL = () => {
    if (webgl === null) {
      try {
        const c = document.createElement('canvas');
        const g = c.getContext('webgl2') || c.getContext('webgl');
        webgl = !!g;
        if (g) { const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
      } catch (e) { webgl = false; }
    }
    return webgl;
  };
  let glModul = null;
  /** rechner_gl.js (mit three.js gebündelt) erst laden, wenn jemand «In 3D» wählt */
  const ladeGL = () => {
    if (!glModul) {
      const basis = (document.querySelector('script[src$="rechner3d.js"]') || {}).src || location.href;
      glModul = import(new URL('rechner_gl.js', basis).href);
      glModul.catch(() => { glModul = null; });
    }
    return glModul;
  };
  // Computertastatur, nur solange der Rechner den Fokus hat (Auftrag 40)
  const TASTATUR = {
    0: '0', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', '+': 'plus', '-': 'minus', '*': 'mal',
    '/': 'geteilt', '^': 'hoch', '(': 'kla', ')': 'klz', '.': 'punkt', Enter: 'enter', Backspace: 'delete', Escape: 'clear',
  };

  /** Tastenton: zwei leise Klicks mit Web Audio, ohne Dateien, erst nach dem ersten Antippen (stil.md) */
  const ton = {
    ctx: null,
    an: () => { try { return localStorage.getItem(TON_SCHLUESSEL) === '1'; } catch (e) { return false; } },
    klick(runter) {
      if (!this.an()) return;
      if (runter && typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* ohne Vibration */ } }
      const AC = typeof AudioContext !== 'undefined' ? AudioContext : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null); // eslint-disable-line no-undef
      if (!AC) return;
      this.ctx = this.ctx || new AC();
      const c = this.ctx, t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(runter ? 1900 : 1300, t);
      o.frequency.exponentialRampToValueAtTime(runter ? 900 : 700, t + 0.025);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(runter ? 0.08 : 0.05, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.05);
    },
  };

  /** Schritte für Text und Ansage: getippter Text als ein Schritt («solve(» tippen) */
  function gruppiert(schritte) {
    const aus = [];
    for (let i = 0; i < schritte.length; i++) {
      const s = schritte[i];
      if (s.gruppe) {
        aus.push(`«${s.text}» tippen`);
        while (schritte[i + 1] && schritte[i + 1].gruppe === s.gruppe) i++;
      } else aus.push(s.name);
    }
    return aus;
  }

  /**
   * Farbdisplay des TI-Nspire (nur Ansicht): Verlauf oben, Eingabezeile mit Cursor unten, oben rechts der Zustand von
   * ctrl und shift. Vorlagen (e hoch, hoch, Klammerpaare) setzen ein Paar, Pfeil rechts springt aus dem Paar.
   */
  function farbDisplay(box) {
    box.classList.add('r3d-farbe');
    const kopf = el('div', { class: 'r3d-farbe-kopf' });
    const status = el('span', { class: 'r3d-farbe-status' });
    kopf.append(el('span', { class: 'r3d-farbe-reiter' }, '1.1'), status);
    const verlauf = el('div', { class: 'r3d-farbe-verlauf' });
    const zeile = el('div', { class: 'r3d-farbe-zeile' });
    box.append(kopf, verlauf, zeile);
    let ein = '', pos = 0, vors = null, eintraege = [];
    let beiAenderung = () => {};
    const malen = () => {
      beiAenderung();
      status.textContent = vors === 'zweit' ? 'ctrl' : vors === 'shift' ? 'CAPS' : '';
      verlauf.innerHTML = '';
      for (const e of eintraege.slice(-3)) {
        const r = el('div', { class: 'r3d-farbe-eintrag' });
        const a = el('span'), b = el('span', { class: 'r3d-farbe-aus' });
        a.textContent = e.ein;
        b.textContent = e.aus;
        r.append(a, b);
        verlauf.append(r);
      }
      zeile.innerHTML = '';
      const vorn = el('span'), hinten = el('span');
      vorn.textContent = ein.slice(0, pos);
      hinten.textContent = ein.slice(pos);
      zeile.append(vorn, el('span', { class: 'r3d-farbe-cursor' }), hinten);
    };
    const setze = (text, zu = '') => { ein = ein.slice(0, pos) + text + zu + ein.slice(pos); pos += text.length; };
    const api = {
      leeren() { ein = ''; pos = 0; vors = null; eintraege = []; malen(); },
      /** f läuft nach jeder Änderung (Textur in 3D nachführen) */
      folgen(f) { beiAenderung = f; },
      vorsatz: () => (vors === 'zweit' ? 'ctrl' : vors),
      /** Taste aus einer Folge; s.zweit und s.shift sagen, ob ein Vorsatz davor stand */
      schritt(s, t) {
        if (s.wahl) { setze(s.wahl); malen(); return; }
        api.taste(t);
      },
      /** Taste von Hand oder aus einer Folge */
      taste(t, vonHand = false) {
        const m2 = vors;
        // Von Hand gibt enter kein Ergebnis: das Modell rechnet nicht, ein «…» sähe nach Fehler aus
        if (vonHand && t.id === 'enter' && t.art !== 'vorsatz') { vors = null; malen(); return 'bald'; }
        if (t.art === 'vorsatz' || (t.id === 'shift' && !m2)) { vors = t.id === 'shift' ? 'shift' : 'zweit'; malen(); return; }
        vors = null;
        if (m2 === 'shift' && t.sein) setze(t.sein, t.szu);
        else if (m2 === 'shift' && t.art === 'buchstabe' && t.ein) setze(t.ein.toUpperCase());
        else if (m2 === 'zweit' && t.zein) setze(t.zein, t.zzu);
        else if (m2 === 'zweit' && t.id === 'enter') { eintraege.push({ ein, aus: '≈ …' }); ein = ''; pos = 0; }
        else if (m2 === 'zweit' && t.id === 'del') { ein = ''; pos = 0; }
        else if (!m2 && t.ein) setze(t.ein, t.zu);
        else if (t.id === 'enter') { eintraege.push({ ein, aus: '…' }); ein = ''; pos = 0; }
        else if (t.id === 'del') { if (pos > 0) { ein = ein.slice(0, pos - 1) + ein.slice(pos); pos--; } }
        else if (t.id === 'rechts') pos = Math.min(ein.length, pos + 1);
        else if (t.id === 'links') pos = Math.max(0, pos - 1);
        malen();
      },
      /** Zustand auf einen Canvas malen (Textur in 3D): Kopf mit Reiter, Verlauf, Eingabezeile; 2 Pixel pro Bildpunkt */
      malAuf(c) {
        const B = 320, H = 240, k = 2;
        if (c.width !== B * k) { c.width = B * k; c.height = H * k; }
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, 0, 0);
        g.fillStyle = '#FCFCFD'; g.fillRect(0, 0, B, H);
        g.fillStyle = '#DDE3EA'; g.fillRect(0, 0, B, 18);
        g.fillStyle = '#FFFFFF'; g.fillRect(6, 3, 34, 15);
        const schrift = (px, w = 500) => `${w} ${px}px "Atkinson Hyperlegible", "DejaVu Sans", sans-serif`;
        g.fillStyle = '#15171A'; g.font = schrift(11); g.textBaseline = 'middle';
        g.fillText('1.1', 14, 11);
        const st = vors === 'zweit' ? 'ctrl' : vors === 'shift' ? 'CAPS' : '';
        g.fillStyle = '#7A1A1F'; g.font = schrift(11, 700); g.textAlign = 'right';
        g.fillText(st, B - 8, 10);
        g.textAlign = 'left';
        // passt den Text in die Breite: zu lang wird kleiner, dann von links gekürzt wie beim Scrollen am Gerät
        const passend = (t, w, px) => {
          g.font = schrift(px);
          let x = t;
          while (x.length > 1 && g.measureText(x).width > w) x = x.slice(1);
          return x === t ? t : `…${x.slice(1)}`;
        };
        const zeileY = H - 26, zeilenH = 30;
        let y = zeileY - 8;
        for (const e of eintraege.slice(-5).reverse()) {
          if (y - zeilenH < 22) break;
          g.strokeStyle = '#D3D8DE'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(8, y + 0.5); g.lineTo(B - 8, y + 0.5); g.stroke();
          g.fillStyle = '#15171A';
          g.font = schrift(13, 600); g.textAlign = 'right';
          g.fillText(passend(e.aus, B - 24, 13), B - 10, y - 8);
          g.textAlign = 'left';
          g.fillText(passend(e.ein, B - 24, 13), 10, y - 22);
          y -= zeilenH + 4;
        }
        g.strokeStyle = '#5B7FA8'; g.lineWidth = 1;
        g.strokeRect(6.5, zeileY + 0.5, B - 13, 20);
        g.fillStyle = '#15171A';
        const vorn = passend(ein.slice(0, pos), B - 30, 13);
        g.font = schrift(13);
        g.fillText(vorn, 11, zeileY + 11);
        const cx = 11 + g.measureText(vorn).width + 1;
        g.fillRect(cx, zeileY + 3, 1.5, 15);
        g.fillText(ein.slice(pos), cx + 3, zeileY + 11);
        // Raster der Bildpunkte, aus der Nähe sichtbar
        g.fillStyle = 'rgba(20,24,28,.05)';
        for (let x = 0; x < B; x++) g.fillRect(x, 0, 0.25, H);
        for (let yy = 0; yy < H; yy++) g.fillRect(0, yy, B, 0.25);
      },
      /** Schluss einer Folge: das Ergebnis aus «anzeige:» rechts beim letzten Eintrag, wie am Gerät */
      ergebnis(text) {
        if (eintraege.length) eintraege[eintraege.length - 1].aus = text;
        else eintraege.push({ ein, aus: text });
        malen();
      },
    };
    api.leeren();
    return api;
  }

  function baue(fig, m, bereich) {
    const R = wurzel.ViaRechnen, A = wurzel.ViaAnzeige;
    const rechnet = !!(R && A && m.rechnet);
    let z = rechnet ? R.neu() : null;
    const buehne = el('div', { class: 'r3d-buehne' });
    const koerper = el('div', { class: `r3d-koerper r3d-m-${m.id}` });
    const front = el('div', { class: 'r3d-front' });
    front.style.setProperty('--zeilen', m.zeilen);
    // Ohne Schriftzug und Logo des Herstellers: der Name steht nur im Text der Seite und für Screenreader
    if (!m.farbe) front.append(el('div', { class: 'r3d-solar', 'aria-hidden': 'true' }), el('div', { class: 'r3d-marke', 'aria-hidden': 'true' }));
    // Mit Rechenkern ist das Display fokussierbar: dort tippt die Computertastatur, auch Enter
    const anzeige = rechnet ? el('div', { class: 'r3d-anzeige', tabindex: '0', role: 'group', 'aria-label': 'Display, hier tippt die Computertastatur' }) : el('div', { class: 'r3d-anzeige', 'aria-hidden': 'true' });
    const leinwand = rechnet ? el('canvas', { class: 'r3d-lcd', 'aria-hidden': 'true' }) : null;
    if (leinwand) anzeige.append(leinwand);
    // Farbdisplay (TI-Nspire): Eingabezeile und Verlauf als Text, kein Rechenkern; das Ergebnis kommt aus «anzeige:»
    const farbe = m.farbe ? farbDisplay(anzeige) : null;
    front.append(anzeige);
    const feld = el('div', { class: `r3d-feld${m.reihen ? ' r3d-reihen' : ''}`, role: 'group', 'aria-label': `Tasten des ${m.name}` });
    // Was der Rechenkern noch nicht kann, ist gedämpft und heisst «kommt bald» (Simon 26.12.: nur anbieten, was geht)
    const bald = new Set(rechnet ? R.BALD.tasten : []);
    const knopf = t => {
      // «kommt bald»: aria-disabled (sichtbar, gibt beim Drücken nur den Hinweis), nicht disabled (bleibt im Tab)
      // Aufdruck nur fürs Auge, der Name für Screenreader steht unsichtbar daneben (kein aria-label: es müsste den Aufdruck enthalten)
      const b = el('button', { type: 'button', class: `r3d-taste r3d-${t.art}${/^\d$/.test(t.id) ? ' r3d-ziffer' : ''}${bald.has(t.id) ? ' r3d-bald' : ''}`, 'data-taste': t.id }, `<span class="r3d-auf" aria-hidden="true">${t.text}</span>`);
      if (bald.has(t.id)) b.setAttribute('aria-disabled', 'true');
      const sr = el('span', { class: 'sr-only' });
      const vor = Object.keys(m.vorsatz || {}).find(k => m.vorsatz[k] === 'zweit') || '2nd';
      const name = `${t.name}${bald.has(t.id) ? ' (kommt bald)' : ''}`;
      sr.textContent = t.zweit ? `${name}, mit ${vor}: ${t.zname}${bald.has(`2nd ${t.id}`) ? ' (kommt bald)' : ''}` : name;
      b.append(sr);
      return b;
    };
    const zelle = t => {
      const z = el('div', { class: 'r3d-zelle' });
      z.append(el('span', { class: `r3d-zweit${bald.has(`2nd ${t.id}`) ? ' r3d-zweit-bald' : ''}`, 'aria-hidden': 'true' }, t.zweit || '&nbsp;'), knopf(t));
      return z;
    };
    const kreuzBauen = mitKlick => {
      const kreuz = el('div', { class: `r3d-kreuz${mitKlick ? ' r3d-touchpad' : ''}`, role: 'group', 'aria-label': mitKlick ? 'Touchpad' : 'Pfeiltasten' });
      for (const id of ['oben', 'links', 'rechts', 'unten', ...(mitKlick ? ['klick'] : [])]) {
        const t = taste(m, id);
        kreuz.append(el('button', { type: 'button', class: `r3d-pfeil r3d-${id}`, 'data-taste': id, 'aria-label': t.name }, t.text));
      }
      return kreuz;
    };
    if (m.reihen) {
      // TI-Nspire: oben zwei Spalten mit je drei Tasten und das Touchpad, darunter Reihen grosser und kleiner Tasten
      const kopf = el('div', { class: 'r3d-kopf' });
      const spalte = ids => { const s = el('div', { class: 'r3d-kopfspalte' }); for (const id of ids) s.append(zelle(taste(m, id))); return s; };
      kopf.append(spalte(m.kopf.links), kreuzBauen(true), spalte(m.kopf.rechts));
      feld.append(kopf);
      for (const r of m.reihen) {
        const reihe = el('div', { class: `r3d-reihe r3d-reihe-${r.art}` });
        for (const id of r.tasten) reihe.append(id ? zelle(taste(m, id)) : el('div', { class: 'r3d-luecke', 'aria-hidden': 'true' }));
        feld.append(reihe);
      }
    } else {
      for (const t of m.tasten.filter(x => x.zeile)) {
        const z = zelle(t);
        z.style.gridRow = String(t.zeile);
        z.style.gridColumn = String(t.spalte);
        feld.append(z);
      }
      const p = m.pfeile;
      const kreuz = kreuzBauen(false);
      kreuz.style.gridRow = `${p.zeile} / span ${p.hoehe}`;
      kreuz.style.gridColumn = `${p.spalte} / span ${p.breite}`;
      feld.append(kreuz);
    }
    front.append(feld);
    koerper.append(front);
    buehne.append(koerper);

    // Inhalt des Displays als Text für Screenreader
    const lcdText = el('p', { class: 'sr-only r3d-lcd-text', 'aria-live': 'polite' });
    const legende = el('p', { class: 'leise r3d-legende' }, rechnet
      ? 'Gedämpfte Tasten und Beschriftungen kommen bald. Bis dahin zeigt die Hilfe darunter, wie es am Gerät geht.'
      : 'Selbst rechnen kommt bald. Die Tasten nennen ihre Funktion, «Am Rechner zeigen» spielt jede Folge mit dem Ergebnis vor.');
    const info = el('p', { class: 'r3d-info', 'aria-live': 'polite' }, rechnet ? 'Tasten antippen rechnet wie am Gerät. Hat der Rechner den Fokus, tippt auch die Computertastatur.' : 'Taste antippen: Haupt- und Zweitfunktion erscheinen hier.');
    const box = el('div', { class: 'graph-schieber' });
    const knoepfe = el('div', { class: 'knopfreihe' });
    if (rechnet) {
      const tonKnopf = el('button', { type: 'button', class: 'knopf zweit r3d-ton', 'aria-pressed': ton.an() ? 'true' : 'false' }, 'Tastenton');
      tonKnopf.addEventListener('click', () => {
        const an = tonKnopf.getAttribute('aria-pressed') !== 'true';
        try { localStorage.setItem(TON_SCHLUESSEL, an ? '1' : '0'); } catch (e) { /* ohne Speicher bleibt es aus */ }
        tonKnopf.setAttribute('aria-pressed', an ? 'true' : 'false');
        if (an) ton.klick(true);
      });
      const neuKnopf = el('button', { type: 'button', class: 'knopf zweit r3d-neu' }, 'Rechner leeren');
      neuKnopf.addEventListener('click', () => { beendeUeben(); z = R.neu(); zeige(); info.textContent = 'Rechner wie neu: Modus DEG, Speicher leer.'; });
      knoepfe.append(tonKnopf, neuKnopf);
    }
    box.append(knoepfe);

    // ---------- Ansicht «Flach» oder «In 3D» (Auftrag 58): ein Zustand, zwei Bilder ----------
    // In 3D bleibt die flache Ansicht unsichtbar liegen: ihre Knöpfe tragen Fokus und Screenreader, ihre Lage gibt das Modell.
    let gl = null, glLaedt = null;
    // Textur des Displays: beim TI-30X Pro derselbe Canvas wie flach, beim TI-Nspire ein eigener aus farbDisplay
    const glDisplay = m.farbe ? el('canvas') : leinwand;
    // Chips mit gleitender Pille (gemeinsam/bewegung.css, Auftrag 62) wie die Wahl des Rechners darüber
    const ansichtReihe = el('div', { class: 'chips r3d-ansicht', role: 'group', 'aria-label': 'Ansicht des Rechners', 'data-gleiten': '' });
    const blickReihe = el('div', { class: 'knopfreihe r3d-blicke', hidden: '' });
    const huelle = el('div', { class: 'r3d-gl', 'aria-hidden': 'true' });
    const skelett = el('div', { class: 'skelett r3d-skelett', 'aria-hidden': 'true' });
    const ansichtKnoepfe = {};
    for (const [a, text] of [['flach', 'Flach'], ['3d', 'In 3D']]) {
      const b = el('button', { type: 'button', class: 'chip', 'data-ansicht': a, 'aria-pressed': 'false' }, text);
      b.addEventListener('click', () => { ansichtMerken(a); setzeAnsicht(a); });
      ansichtKnoepfe[a] = b;
      ansichtReihe.append(b);
    }
    for (const [name, text] of [['vorn', 'Von vorn'], ['hinten', 'Rückseite'], ['start', 'Zurücksetzen']]) {
      const b = el('button', { type: 'button', class: 'knopf zweit', 'data-blick': name }, text);
      b.addEventListener('click', () => { if (gl) gl.blick(name); });
      blickReihe.append(b);
    }
    const gewaehlt = () => (ansichtKnoepfe['3d'].getAttribute('aria-pressed') === 'true' ? '3d' : 'flach');
    async function setzeAnsicht(a) {
      for (const [k, b] of Object.entries(ansichtKnoepfe)) b.setAttribute('aria-pressed', String(k === a));
      if (a !== '3d') {
        buehne.classList.remove('r3d-in-3d');
        blickReihe.hidden = true;
        if (gl) { gl.weg(); gl = null; }
        huelle.remove();
        skelett.remove();
        return;
      }
      if (gl || glLaedt) return;
      buehne.classList.add('r3d-in-3d');
      buehne.setAttribute('aria-busy', 'true');
      buehne.append(huelle, skelett);
      try {
        glLaedt = ladeGL();
        const gl3 = await glLaedt;
        if (gewaehlt() !== '3d') return;
        if (farbe) farbe.malAuf(glDisplay);
        gl = gl3.starte({
          huelle, front, modell: m, display: glDisplay, ruhig, bald,
          beiTaste: id => { ton.klick(true); tippe(id); setTimeout(() => ton.klick(false), 90); },
        });
        gl.fokus(document.activeElement && document.activeElement.closest && front.contains(document.activeElement) ? document.activeElement.dataset.taste || null : null);
        blickReihe.hidden = false;
      } catch (e) {
        info.textContent = 'Die Ansicht in 3D lädt nicht, der Rechner bleibt flach.';
        glLaedt = null;
        setzeAnsicht('flach');
      } finally {
        glLaedt = null;
        skelett.remove();
        buehne.removeAttribute('aria-busy');
      }
    }
    // Taste mit Fokus leuchtet am Modell
    front.addEventListener('focusin', e => { const b = e.target.closest('[data-taste]'); if (gl) gl.fokus(b ? b.dataset.taste : null); });
    front.addEventListener('focusout', () => { if (gl) gl.fokus(null); });
    if (farbe) farbe.folgen(() => { if (gl) { farbe.malAuf(glDisplay); gl.display(); } });

    // Üben: «Selbst drücken» führt durch eine Tastenfolge
    const ueben = el('div', { class: 'r3d-ueben', hidden: '' });
    const uebenText = el('p', { 'aria-live': 'polite' });
    const tippKnopf = el('button', { type: 'button', class: 'knopf' }, 'Tipp');
    const stopKnopf = el('button', { type: 'button', class: 'knopf zweit' }, 'Üben beenden');
    const uebenReihe = el('div', { class: 'knopfreihe' });
    uebenReihe.append(tippKnopf, stopKnopf);
    ueben.append(uebenText, uebenReihe);
    let uebung = null;

    // Druckgefühl: die Taste sinkt ein und kommt zurück, mit Klick beim Drücken und beim Loslassen
    const druck = b => { b.classList.add('gedrueckt'); ton.klick(true); };
    const loslassen = b => { if (b.classList.contains('gedrueckt')) { b.classList.remove('gedrueckt'); ton.klick(false); } };
    feld.addEventListener('pointerdown', e => { const b = e.target.closest('[data-taste]'); if (b) druck(b); });
    for (const art of ['pointerup', 'pointerleave', 'pointercancel']) feld.addEventListener(art, e => { const b = e.target.closest('[data-taste]'); if (b) loslassen(b); }, true);

    /** Display neu malen und als Text nachführen */
    function zeige() {
      if (!rechnet) return;
      A.zeichneAnzeige(leinwand, R.bild(z));
      if (gl) gl.display();
      const [kopf, ...zeilen] = R.text(z).split('\n');
      lcdText.textContent = `Display: ${[kopf, ...zeilen.filter(Boolean).slice(-2)].filter(Boolean).join(', ')}`;
    }
    /** Hinweis des Kerns (Fehler, Menü ohne Nachbau) mit Link auf den Abschnitt der Hilfe */
    function hinweis(vorne) {
      info.innerHTML = '';
      const s = el('span');
      s.textContent = vorne;
      info.append(s);
      const h = z && z.hinweis;
      if (!h) return;
      const t = el('span');
      t.textContent = ` ${h.text}`;
      info.append(t);
      const ziel = h.abschnitt && [...bereich.querySelectorAll('article h2')].find(x => x.textContent.trim() === h.abschnitt);
      if (ziel && ziel.id) {
        const a = el('a', { href: `#${ziel.id}`, class: 'r3d-abschnitt' });
        a.textContent = h.bald ? `So geht es am Gerät: ${h.abschnitt}` : `Mehr dazu: ${h.abschnitt}`;
        a.addEventListener('click', ev => { ev.preventDefault(); ziel.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' }); });
        info.append(' ', a);
      }
    }
    const vor = Object.keys(m.vorsatz || {}).find(k => m.vorsatz[k] === 'zweit') || '2nd';
    const beschreibe = t => (t.zweit ? `${t.name}. Mit ${vor} davor: ${t.zname}.` : `${t.name}.`);
    /** Eine Taste am Modell: rechnen, Display zeigen, Name nennen */
    function tippe(id) {
      const t = taste(m, id);
      if (gl) gl.druck(id);
      if (uebung) return uebenTaste(id);
      leuchte([id]);
      if (!rechnet) {
        if (farbe && farbe.taste(t, true) === 'bald') { hinweis('Selbst rechnen kommt bald: «Am Rechner zeigen» bei einer Tastenfolge zeigt das Ergebnis.'); return; }
        hinweis(farbe && farbe.vorsatz() ? `${farbe.vorsatz()}: die nächste Taste gibt ${farbe.vorsatz() === 'shift' ? 'ihre Funktion mit shift' : 'ihre Zweitfunktion'}.` : beschreibe(t));
        return;
      }
      const zweit = z.zweit;
      R.druecke(z, id);
      zeige();
      hinweis(id === '2nd' ? (z.zweit ? '2nd: die nächste Taste gibt ihre Zweitfunktion.' : '2nd aufgehoben.') : zweit ? `${t.zname}.` : beschreibe(t));
    }
    // Fläche des Pfeilkreuzes neben den Pfeilen: der Pfeil im Viertel um die Mitte (Nachprüfung PR 153, kleine Bildschirme)
    const naechsterPfeil = (k, x, y) => {
      const r = k.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      const id = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'links' : 'rechts') : dy < 0 ? 'oben' : 'unten';
      return k.querySelector(`[data-taste="${id}"]`);
    };
    feld.addEventListener('click', e => {
      let b = e.target.closest('[data-taste]');
      if (!b && e.target.classList?.contains('r3d-kreuz') && !e.target.classList.contains('r3d-touchpad')) b = naechsterPfeil(e.target, e.clientX, e.clientY);
      if (b) tippe(b.dataset.taste);
    });
    // Computertastatur: nur, wenn der Fokus im Rechner liegt; Enter und Leertaste auf einer Taste drücken diese Taste
    fig.addEventListener('keydown', e => {
      if (!rechnet || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!e.target.closest('.r3d-buehne')) return;
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button')) return;
      const id = TASTATUR[e.key];
      if (!id) return;
      e.preventDefault();
      const b = feld.querySelector(`[data-taste="${id}"]`);
      if (b) { b.classList.add('gedrueckt'); setTimeout(() => b.classList.remove('gedrueckt'), 90); }
      tippe(id);
    });

    let lauf = 0;
    function leuchte(ids) {
      for (const b of feld.querySelectorAll('.leuchtet')) b.classList.remove('leuchtet');
      for (const id of ids) feld.querySelector(`[data-taste="${id}"]`)?.classList.add('leuchtet');
      if (gl) gl.leuchte(ids);
    }
    /** Tastenfolge abspielen: jede Taste leuchtet nacheinander, das Display zeigt nach jeder Taste den Stand */
    function spiele(schritte, titel, ergebnis) {
      beendeUeben();
      const nr = ++lauf;
      info.textContent = `${titel ? `${titel}: ` : ''}${gruppiert(schritte).join(', dann ')}.`;
      if (rechnet) z = R.neu();
      if (farbe) farbe.leeren();
      const eine = s => {
        if (rechnet) { R.druecke(z, s.id); zeige(); } else if (farbe) farbe.schritt(s, taste(m, s.id));
        else anzeige.textContent = s.id === '2nd' ? '2nd' : s.name.replace(/ \(.*\)$/, '');
      };
      const schluss = () => { if (farbe && ergebnis) farbe.ergebnis(ergebnis); };
      if (ruhig()) {
        leuchte(schritte.map(s => s.id));
        if (rechnet) { for (const s of schritte) R.druecke(z, s.id); zeige(); } else if (farbe) { for (const s of schritte) farbe.schritt(s, taste(m, s.id)); } else anzeige.textContent = schritte.map(s => s.id === '2nd' ? '2nd' : s.name.replace(/ \(.*\)$/, '')).join(' → ');
        schluss();
        return;
      }
      let i = 0;
      const weiter = () => {
        if (nr !== lauf) return;
        if (i >= schritte.length) { schluss(); setTimeout(() => { if (nr === lauf) leuchte([]); }, 900); return; }
        const s = schritte[i++];
        leuchte([s.id]);
        eine(s);
        // getippter Text läuft schneller, eine Taste pro Zeichen
        setTimeout(weiter, s.gruppe && schritte[i] && schritte[i].gruppe === s.gruppe ? 350 : 900);
      };
      weiter();
    }
    /** Selbst drücken: falsche Taste gibt einen Hinweis und zählt nicht, «Tipp» lässt die nächste leuchten */
    function uebe(schritte, titel) {
      lauf++;
      z = R.neu();
      zeige();
      leuchte([]);
      uebung = { schritte, titel, i: 0 };
      ueben.hidden = false;
      uebenText.textContent = `${titel || 'Tastenfolge'}: Drück die ${schritte.length} Tasten der Reihe nach. Taste 1 von ${schritte.length}.`;
      info.textContent = '';
    }
    function uebenTaste(id) {
      const u = uebung, soll = u.schritte[u.i];
      if (id !== soll.id) {
        uebenText.textContent = `Nicht diese Taste. Gesucht ist Taste ${u.i + 1} von ${u.schritte.length}; «Tipp» zeigt sie.`;
        return;
      }
      leuchte([]);
      R.druecke(z, id);
      zeige();
      u.i++;
      if (u.i >= u.schritte.length) {
        uebenText.textContent = `Geschafft: ${u.titel || 'Tastenfolge'}. Im Display steht, was auch am Gerät steht.`;
        uebung = null;
        tippKnopf.hidden = true;
        stopKnopf.textContent = 'Schliessen';
        return;
      }
      uebenText.textContent = `Richtig: ${soll.name}. Taste ${u.i + 1} von ${u.schritte.length}.`;
    }
    tippKnopf.addEventListener('click', () => {
      if (!uebung) return;
      const s = uebung.schritte[uebung.i];
      leuchte([s.id]);
      uebenText.textContent = `Tipp: ${s.name}.`;
    });
    function beendeUeben() {
      uebung = null;
      ueben.hidden = true;
      tippKnopf.hidden = false;
      stopKnopf.textContent = 'Üben beenden';
      leuchte([]);
    }
    stopKnopf.addEventListener('click', beendeUeben);

    if (kannWebGL()) fig.append(ansichtReihe);
    fig.append(buehne, blickReihe, legende, lcdText, info, ueben, box);
    if (kannWebGL()) setzeAnsicht(ansichtGespeichert() || (typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches ? '3d' : 'flach'));
    else setzeAnsicht('flach');
    if (rechnet) {
      zeige();
      // Schrift des Displays nachladen, dann neu malen; Grösse folgt dem Layout
      if (typeof document !== 'undefined' && document.fonts && document.fonts.load) document.fonts.load('500 15px "Martian Mono"').then(zeige, () => {});
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => zeige()).observe(anzeige);
    }
    return { spiele, uebe, rechnet };
  }

  /** Modell in alle Bereiche der Seite setzen und die Tastenfolgen verbinden */
  function init(bereich) {
    const fig = bereich.querySelector('figure.r3d[data-modell]:not([data-fertig])');
    if (!fig) return;
    fig.dataset.fertig = '1';
    const m = MODELLE[fig.dataset.modell];
    if (!m) { fig.append(el('p', { class: 'leise' }, 'Für diesen Rechner gibt es noch kein Modell.')); return; }
    const modell = baue(fig, m, bereich);
    for (const f of bereich.querySelectorAll('.tasten-folge[data-folge]')) {
      let schritte;
      try { schritte = folge(f.dataset.folge, m.id); } catch (e) { continue; }
      const [zeigen, selbst] = f.querySelectorAll('button');
      if (!zeigen) continue;
      zeigen.disabled = false;
      zeigen.addEventListener('click', () => {
        fig.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' });
        modell.spiele(schritte, f.dataset.titel || '', f.dataset.anzeige || '');
      });
      if (selbst) {
        if (!modell.rechnet) { selbst.remove(); continue; }
        selbst.disabled = false;
        selbst.addEventListener('click', () => {
          fig.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' });
          modell.uebe(schritte, f.dataset.titel || '');
          fig.querySelector('.r3d-feld button')?.focus({ preventScroll: true });
        });
      }
    }
  }

  const api = { MODELLE, folge, pruefe, init };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaRechner = api;
})(typeof window !== 'undefined' ? window : globalThis);
