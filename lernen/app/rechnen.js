/*
 * Rechenkern des TI-30X Pro im Lernportal (Hilfsseite #rechner), ohne Ansicht: Eingabe als Liste von Tasten (Namen wie
 * in rechner3d.js), Ausgabe Bildschirm und Ergebnis. Das Modell (rechner3d.js) und das Display (anzeige.js) zeigen nur.
 * Kein eval, kein Function, keine fremde Bibliothek.
 *
 * Belegt mit dem «TI-30X Pro MathPrint Scientific Calculator Guidebook» von Texas Instruments (englisch, gelesen im
 * Dezember 2026), Seitenzahlen in den Kommentaren. Was das Handbuch offenlässt, steht in ANNAHMEN und auf der Hilfsseite.
 *
 * Zahlen: exakt als Bruch mit BigInt, dazu eine Wurzel oder pi als Faktor (wie MathPrint: 3/4, 2√2, π/4), sonst als
 * Gleitkommazahl. Eine Dezimalzahl in der Eingabe macht das Ergebnis dezimal (S. 13). Anzeige mit 10 Stellen (S. 3).
 */
(function (wurzel) {
  'use strict';

  // ---------- Fehler ----------
  /** Fehler mit dem Namen, den das Gerät zeigt (Liste «Errors and Messages», S. 70 bis 73), und einem Satz dazu */
  class RechenFehler extends Error {
    constructor(name, grund) { super(name); this.geraet = name; this.grund = grund || ''; }
  }
  /** Etwas, das das Modell nicht nachbaut: kein Fehler am Gerät, nur ein Hinweis neben dem Display */
  class NichtNachgebaut extends Error {
    constructor(name, abschnitt) { super(name); this.name2 = name; this.abschnitt = abschnitt || ''; }
  }
  const GRUND = {
    'Division by 0': 'Im Ausdruck steht eine Division durch null.',
    Domain: 'Das Argument liegt ausserhalb des Definitionsbereichs der Funktion.',
    Syntax: 'Ein Rechenzeichen, eine Klammer oder ein Feld steht am falschen Ort oder ist leer.',
    Overflow: 'Das Ergebnis ist grösser als 9.999999999E99, das kann der Rechner nicht darstellen.',
    Argument: 'Die Zahl der Argumente stimmt nicht.',
  };
  const fehler = (name, grund) => new RechenFehler(name, grund || GRUND[name] || '');

  // ---------- Zahlen ----------
  const babs = x => (x < 0n ? -x : x);
  const bggt = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
  const GRENZE = 10n ** 40n; // grössere Brüche rechnet der Kern dezimal weiter
  const GROSS = 1e100; // ab hier «Overflow» (Anzeige bis 9.999999999E99)

  const F = v => {
    if (Number.isNaN(v)) throw fehler('Domain');
    if (!Number.isFinite(v) || Math.abs(v) >= GROSS) throw fehler('Overflow');
    return { k: 'f', v: v === 0 ? 0 : v };
  };
  /** Exakter Wert n/d · √r · π^p, gekürzt; zu gross wird er dezimal */
  function Q(n, d = 1n, r = 1n, p = 0) {
    if (d === 0n) throw fehler('Division by 0');
    if (d < 0n) { n = -n; d = -d; }
    if (n === 0n) return { k: 'q', n: 0n, d: 1n, r: 1n, p: 0 };
    const g = bggt(n, d);
    n /= g; d /= g;
    const q = { k: 'q', n, d, r, p };
    if (babs(n) > GRENZE || d > GRENZE) return F(zahl(q));
    return q;
  }
  const NULL = Q(0n), EINS = Q(1n), PI = Q(1n, 1n, 1n, 1);
  const EULER = 2.718281828459045;
  const zahl = w => (w.k === 'f' ? w.v : (Number(w.n) / Number(w.d)) * (w.r === 1n ? 1 : Math.sqrt(Number(w.r))) * (w.p ? Math.PI : 1));
  const rational = w => w.k === 'q' && w.r === 1n && w.p === 0;
  const ganz = w => rational(w) && w.d === 1n;
  const istNull = w => (w.k === 'q' ? w.n === 0n : w.v === 0);

  /** r = s² · rest mit rest quadratfrei; null, wenn r zu gross ist */
  function quadratfrei(r) {
    if (r > 10n ** 12n) return null;
    let s = 1n, rest = r;
    for (let f = 2n; f * f <= rest; f++) while (rest % (f * f) === 0n) { rest /= f * f; s *= f; }
    return [s, rest];
  }
  /** Q mit beliebigem r (nicht quadratfrei) */
  function Qw(n, d, r, p) {
    if (r === 1n || n === 0n) return Q(n, d, 1n, p);
    const z = quadratfrei(r);
    if (!z) return F((Number(n) / Number(d)) * Math.sqrt(Number(r)) * (p ? Math.PI : 1));
    return Q(n * z[0], d, z[1], p);
  }

  /** Auslöschung wie bei 13 Stellen im Gerät: 1 − 0.9 − 0.1 gibt 0 */
  const putze = (s, a, b) => (Math.abs(s) < 1e-12 * Math.max(Math.abs(a), Math.abs(b)) ? 0 : s);

  function plus(a, b) {
    if (a.k === 'q' && b.k === 'q') {
      if (istNull(a)) return b;
      if (istNull(b)) return a;
      if (a.r === b.r && a.p === b.p) return Q(a.n * b.d + b.n * a.d, a.d * b.d, a.r, a.p);
    }
    const x = zahl(a), y = zahl(b);
    return F(putze(x + y, x, y));
  }
  const minus = w => (w.k === 'q' ? Q(-w.n, w.d, w.r, w.p) : F(-w.v));
  function mal(a, b) {
    if (a.k === 'q' && b.k === 'q') {
      if (istNull(a) || istNull(b)) return NULL;
      if (a.p + b.p <= 1) return Qw(a.n * b.n, a.d * b.d, a.r * b.r, a.p + b.p);
    }
    return F(zahl(a) * zahl(b));
  }
  function durch(a, b) {
    if (istNull(b)) throw fehler('Division by 0');
    if (a.k === 'q' && b.k === 'q' && a.p - b.p >= 0) {
      // a/b = (an·bd)/(ad·bn·br) · √(ar·br)
      return Qw(a.n * b.d, a.d * b.n * b.r, a.r * b.r, a.p - b.p);
    }
    return F(zahl(a) / zahl(b));
  }
  const kehrwert = w => durch(EINS, w);

  function wurzelAus(w) {
    if (zahl(w) < 0) throw fehler('Domain', 'Die Wurzel aus einer negativen Zahl gibt es im Modus REAL nicht.');
    if (rational(w)) return Qw(1n, w.d, w.n * w.d, 0);
    return F(Math.sqrt(zahl(w)));
  }
  /** Ganzzahlige Potenz exakt, sonst dezimal */
  function hoch(a, b) {
    const x = zahl(a), y = zahl(b);
    if (x === 0 && y === 0) throw fehler('Domain', '0 hoch 0 ist nicht festgelegt.');
    if (x === 0 && y < 0) throw fehler('Division by 0');
    if (ganz(b) && a.k === 'q' && babs(b.n) <= 400n) {
      const k = b.n < 0n ? -b.n : b.n;
      let erg;
      if (k === 0n) erg = EINS;
      else if (a.p === 0 || k === 1n) {
        if (a.p && k > 1n) erg = null;
        else {
          const n = a.n ** k, d = a.d ** k;
          const halb = k / 2n;
          const rr = a.r ** halb;
          erg = k % 2n === 0n ? Q(n * rr, d) : Q(n * rr, d, a.r, a.p);
          if (erg.k === 'q' && (babs(n) > GRENZE || d > GRENZE)) erg = null;
        }
      } else erg = null;
      if (erg && erg.k === 'q') return b.n < 0n ? kehrwert(erg) : erg;
    }
    // Wurzel als Potenz: x^(1/2) exakt
    if (rational(b) && b.n === 1n && b.d === 2n) return wurzelAus(a);
    if (x < 0) {
      // negative Basis: nur mit ganzem Exponenten oder Bruch mit ungeradem Nenner
      if (Number.isInteger(y)) return F(Math.pow(x, y));
      if (rational(b) && b.d % 2n === 1n) return F((b.n % 2n === 0n ? 1 : -1) * Math.pow(-x, y));
      throw fehler('Domain', 'Eine negative Zahl hoch eine Kommazahl gibt es im Modus REAL nicht.');
    }
    return F(Math.pow(x, y));
  }
  /** x-te Wurzel aus y (S. 17 und 71) */
  function nteWurzel(xw, yw) {
    const x = zahl(xw), y = zahl(yw);
    if (x === 0) throw fehler('Domain', 'Die 0-te Wurzel gibt es nicht.');
    const ungerade = ganz(xw) && babs(xw.n) % 2n === 1n;
    if (y < 0 && !ungerade) throw fehler('Domain', 'Eine gerade Wurzel aus einer negativen Zahl gibt es im Modus REAL nicht.');
    if (ganz(xw) && xw.n === 2n) return wurzelAus(yw);
    if (ganz(xw) && xw.n > 0n && rational(yw)) {
      const k = Number(xw.n);
      const ganzeWurzel = v => { // v ≥ 0
        if (v === 0n) return 0n;
        let g = BigInt(Math.round(Math.pow(Number(v), 1 / k)));
        for (const c of [g - 1n, g, g + 1n]) if (c >= 0n && c ** BigInt(k) === v) return c;
        return null;
      };
      const zn = ganzeWurzel(babs(yw.n)), nn = ganzeWurzel(yw.d);
      if (zn !== null && nn !== null) return Q(yw.n < 0n ? -zn : zn, nn);
    }
    const v = Math.pow(Math.abs(y), 1 / x);
    return F(y < 0 ? -v : v);
  }

  // ---------- Winkel ----------
  // Exakte Werte bei Vielfachen von 30° und 45°, wie das Handbuch beim Umrechnen R◄►P zeigt (S. 23: 5√3/2 und 5/2)
  const W2 = Q(1n, 2n, 2n), W3 = Q(1n, 2n, 3n);
  const SIN = { 0: NULL, 30: Q(1n, 2n), 45: W2, 60: W3, 90: EINS };
  function sinGrad(g) { // g ganz, Vielfaches von 15
    g = ((g % 360) + 360) % 360;
    const vz = g >= 180 ? -1 : 1;
    let h = g % 180;
    if (h > 90) h = 180 - h;
    const w = SIN[h];
    return w ? (vz < 0 ? minus(w) : w) : null;
  }
  /** Winkel in Grad als Bruch, wenn exakt: DEG rational, RAD als Vielfaches von π, GRAD rational */
  function gradExakt(w, winkel) {
    if (w.k !== 'q') return null;
    if (winkel === 'DEG' && rational(w)) return [w.n, w.d];
    if (winkel === 'RAD' && w.p === 1 && w.r === 1n) return [w.n * 180n, w.d];
    if (winkel === 'GRAD' && rational(w)) return [w.n * 9n, w.d * 10n];
    return null;
  }
  const inRad = (x, winkel) => (winkel === 'DEG' ? x * Math.PI / 180 : winkel === 'GRAD' ? x * Math.PI / 200 : x);
  const ausGrad = (g, winkel) => (winkel === 'DEG' ? Q(BigInt(g)) : winkel === 'GRAD' ? Q(BigInt(g) * 10n, 9n) : Q(BigInt(g), 180n, 1n, 1));
  const ausRad = (x, winkel) => F(winkel === 'DEG' ? x * 180 / Math.PI : winkel === 'GRAD' ? x * 200 / Math.PI : x);

  function trig(f, w, winkel) {
    let g = gradExakt(w, winkel);
    // Dezimalzahl in Grad, die ein Vielfaches von 90 ist: wie am Gerät genau 0 oder 1
    if (!g && w.k === 'f' && winkel !== 'RAD') {
      const deg = winkel === 'DEG' ? w.v : w.v * 0.9;
      if (Number.isInteger(deg) && deg % 90 === 0) g = [BigInt(deg), 1n];
    }
    if (g && g[1] !== 0n && g[0] % g[1] === 0n) {
      const grad = Number(g[0] / g[1]);
      const s = sinGrad(grad), c = sinGrad(grad + 90);
      if (s && c) {
        const exakt = w.k === 'q';
        if (f === 'sin') return exakt ? s : F(zahl(s));
        if (f === 'cos') return exakt ? c : F(zahl(c));
        if (istNull(c)) throw fehler('Domain', 'Den Tangens von ±90° (π/2) gibt es nicht.');
        const t = durch(s, c);
        return exakt ? t : F(zahl(t));
      }
    }
    const x = inRad(zahl(w), winkel);
    return F({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[f](x));
  }
  const schluessel = w => (w.k === 'q' ? `${w.n}/${w.d}/${w.r}/${w.p}` : '');
  const UMKEHR = {
    sin: { '0/1/1/0': 0, '1/2/1/0': 30, '1/2/2/0': 45, '1/2/3/0': 60, '1/1/1/0': 90 },
    cos: { '1/1/1/0': 0, '1/2/3/0': 30, '1/2/2/0': 45, '1/2/1/0': 60, '0/1/1/0': 90 },
    tan: { '0/1/1/0': 0, '1/3/3/0': 30, '1/1/1/0': 45, '1/1/3/0': 60 },
  };
  function umkehr(f, w, winkel) {
    const x = zahl(w);
    if (f !== 'tan' && Math.abs(x) > 1 + 1e-15) throw fehler('Domain', `${f}⁻¹ gibt es nur für Werte zwischen −1 und 1.`);
    if (w.k === 'q') {
      const neg = w.n < 0n, k = schluessel(neg ? minus(w) : w);
      let g = UMKEHR[f][k];
      if (g !== undefined) {
        if (neg) g = f === 'cos' ? 180 - g : -g;
        return ausGrad(g, winkel);
      }
    }
    const r = { sin: Math.asin, cos: Math.acos, tan: Math.atan }[f](Math.max(-1, Math.min(1, x)) === x || f === 'tan' ? x : Math.sign(x));
    return ausRad(r, winkel);
  }
  function hyper(f, w) {
    const x = zahl(w);
    if (f === 'acosh' && x < 1) throw fehler('Domain', 'cosh⁻¹ gibt es nur ab 1.');
    if (f === 'atanh' && Math.abs(x) >= 1) throw fehler('Domain', 'tanh⁻¹ gibt es nur zwischen −1 und 1.');
    return F(Math[f](x));
  }

  // ---------- Weitere Funktionen ----------
  function ln(w) {
    const x = zahl(w);
    if (x <= 0) throw fehler('Domain', 'Den Logarithmus gibt es nur für Zahlen grösser als null.');
    return F(Math.log(x));
  }
  function lg(w) {
    const x = zahl(w);
    if (x <= 0) throw fehler('Domain', 'Den Logarithmus gibt es nur für Zahlen grösser als null.');
    // Zehnerpotenz exakt
    if (rational(w)) {
      for (const [z, n, vz] of [[w.n, w.d, 1n], [w.d, w.n, -1n]]) {
        if (n === 1n && z > 0n) { const s = z.toString(); if (/^10*$/.test(s)) return Q(vz * BigInt(s.length - 1)); }
      }
    }
    return F(Math.log10(x));
  }
  function logBasis(b, w) {
    const x = zahl(w), y = zahl(b);
    if (x <= 0 || y <= 0) throw fehler('Domain', 'Den Logarithmus gibt es nur für Zahlen und Basen grösser als null.');
    if (y === 1) throw fehler('Division by 0', 'Zur Basis 1 gibt es keinen Logarithmus (ln 1 = 0 im Nenner).');
    return F(Math.log(x) / Math.log(y));
  }
  const ePot = w => F(Math.exp(zahl(w)));
  const zPot = w => (ganz(w) ? hoch(Q(10n), w) : F(Math.pow(10, zahl(w))));
  function fakultaet(w) {
    // S. 40 und 71: n ganz zwischen 0 und 69
    if (!ganz(w) || w.n < 0n || w.n > 69n) throw fehler('Domain', 'n! rechnet der Rechner nur für ganze Zahlen von 0 bis 69.');
    let p = 1n;
    for (let i = 2n; i <= w.n; i++) p *= i;
    return Q(p);
  }
  function kombi(art, nw, rw) {
    if (!ganz(nw) || !ganz(rw) || nw.n < 0n || rw.n < 0n) throw fehler('Domain', 'nCr und nPr brauchen ganze Zahlen ab 0.');
    const n = nw.n, r = rw.n;
    if (r > n) return NULL;
    let p = 1n;
    for (let i = 0n; i < r; i++) p *= n - i;
    if (art === 'nCr') { let f = 1n; for (let i = 2n; i <= r; i++) f *= i; p /= f; }
    return Q(p);
  }

  // ---------- Eingabe als Baum ----------
  // Element: Zeichen {z}, Funktion mit Klammer {f}, Vorlage {t, s: [Felder]}, gespeicherter Wert {w, txt}.
  // Vorlagen (MathPrint): bruch (Zähler, Nenner), hoch (Exponent, gilt für das Glied davor), wurzel, nwurzel (Index,
  // Radikand), epot und zpot (e und 10 hoch), logb (Basis, Argument), ddx (Ausdruck, Stelle), int (unten, oben,
  // Ausdruck), gemischt (Ganze, Zähler, Nenner).
  const FELDER = { bruch: 2, hoch: 1, wurzel: 1, nwurzel: 2, epot: 1, zpot: 1, logb: 2, ddx: 2, int: 3, gemischt: 3, gleich: 2 };
  const NEG = '‐'; // Vorzeichen (−), kürzer als das Minus zum Rechnen
  const MINUS = '−';
  const ZIFFER = /^[0-9]$/;
  const neuEditor = (wurzel = []) => ({ wurzel, pfad: [], pos: 0, einfuegen: false });
  const liste = ed => ed.pfad.reduce((l, s) => l[s.i].s[s.s], ed.wurzel);
  const kopie = x => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? { $b: v.toString() } : v)), (k, v) => (v && typeof v === 'object' && '$b' in v ? BigInt(v.$b) : v));
  const leer = ed => !ed.wurzel.length;

  function setze(ed, el) {
    const l = liste(ed);
    if (el.t) {
      const s = Array.from({ length: FELDER[el.t] }, () => []);
      el.s = el.s || s;
      // Bruch und n-te Wurzel nehmen die Zahl davor mit (S. 13 «may pre-populate», S. 17 «6 2nd x√ 64»)
      if ((el.t === 'bruch' || el.t === 'nwurzel') && !el.s[0].length) {
        let a = ed.pos;
        while (a > 0 && l[a - 1].z !== undefined && (/^[0-9.E]$/.test(l[a - 1].z) || KONST.has(l[a - 1].z) || VARS.includes(l[a - 1].z))) a--;
        if (a < ed.pos) { el.s[0] = l.splice(a, ed.pos - a); ed.pos = a; }
      }
      l.splice(ed.pos, 0, el);
      const fuell = el.s.findIndex(f => !f.length);
      ed.pfad.push({ i: ed.pos, s: fuell < 0 ? el.s.length - 1 : fuell });
      ed.pos = fuell < 0 ? el.s[el.s.length - 1].length : 0;
      return;
    }
    // Normaler Cursor ersetzt das Zeichen unter ihm, nach «insert» wird eingefügt (S. 1 und 9)
    const ersetze = !ed.einfuegen && ed.pos < l.length && !l[ed.pos].t;
    l.splice(ed.pos, ersetze ? 1 : 0, el);
    ed.pos++;
    ed.einfuegen = false;
  }
  function links(ed) {
    const l = liste(ed);
    if (ed.pos > 0) {
      const v = l[ed.pos - 1];
      if (v.t) { ed.pfad.push({ i: ed.pos - 1, s: v.s.length - 1 }); ed.pos = v.s[v.s.length - 1].length; } else ed.pos--;
      return;
    }
    if (!ed.pfad.length) return;
    const oben = ed.pfad[ed.pfad.length - 1];
    if (oben.s > 0) { oben.s--; ed.pos = liste(ed).length; return; }
    ed.pfad.pop();
    ed.pos = oben.i;
  }
  function rechts(ed) {
    const l = liste(ed);
    if (ed.pos < l.length) {
      const v = l[ed.pos];
      if (v.t) { ed.pfad.push({ i: ed.pos, s: 0 }); ed.pos = 0; } else ed.pos++;
      return;
    }
    if (!ed.pfad.length) return;
    const oben = ed.pfad[ed.pfad.length - 1];
    const vorlage = ed.pfad.slice(0, -1).reduce((x, s) => x[s.i].s[s.s], ed.wurzel)[oben.i];
    if (oben.s < vorlage.s.length - 1) { oben.s++; ed.pos = 0; return; }
    ed.pfad.pop();
    ed.pos = oben.i + 1;
  }
  /** Pfeil hoch und runter: im Bruch zwischen Zähler und Nenner (S. 13) */
  function hochRunter(ed, richtung) {
    for (let k = ed.pfad.length - 1; k >= 0; k--) {
      const s = ed.pfad[k];
      const v = ed.pfad.slice(0, k).reduce((x, p) => x[p.i].s[p.s], ed.wurzel)[s.i];
      if (v.t === 'bruch' || v.t === 'gemischt') {
        const ziel = richtung < 0 ? (v.t === 'bruch' ? 0 : 1) : (v.t === 'bruch' ? 1 : 2);
        if (s.s === ziel || (v.t === 'gemischt' && s.s === 0)) continue;
        ed.pfad = ed.pfad.slice(0, k + 1);
        ed.pfad[k] = { i: s.i, s: ziel };
        ed.pos = Math.min(ed.pos, v.s[ziel].length);
        return true;
      }
    }
    return false;
  }
  function loesche(ed) {
    const l = liste(ed);
    if (ed.pos < l.length) { l.splice(ed.pos, 1); return; }
    if (ed.pos > 0) { l.splice(ed.pos - 1, 1); ed.pos--; return; }
    // leeres Feld am Anfang: ganze Vorlage weg, wenn alle Felder leer sind
    if (ed.pfad.length) {
      const oben = ed.pfad[ed.pfad.length - 1];
      const ueber = ed.pfad.slice(0, -1).reduce((x, s) => x[s.i].s[s.s], ed.wurzel);
      if (ueber[oben.i].s.every(f => !f.length)) { ed.pfad.pop(); ueber.splice(oben.i, 1); ed.pos = oben.i; }
    }
  }

  // ---------- Lesen (Tokens) und Rangfolge ----------
  // Rangfolge nach S. 7 und 8: 1 Klammern, 2 Funktionen mit Klammer (sin, log), 3 Zeichen nach dem Argument (x², !),
  // 4 Potenz und Wurzel, 5 Vorzeichen (−), 6 Brüche, 7 nPr und nCr, 8 Mal, Mal ohne Zeichen und Geteilt, 9 Plus und Minus.
  // In einer Stufe von links nach rechts, die Potenz in MathPrint von rechts nach links.
  const KONST = new Set(['π', 'e', 'i']);
  const VARS = ['x', 'y', 'z', 't', 'a', 'b', 'c', 'd'];
  const POST = new Set(['²', '⁻¹', '!', '%']);
  function tokens(l) {
    const out = [];
    for (let i = 0; i < l.length; i++) {
      const el = l[i];
      if (el.t) { out.push({ typ: 'tpl', el }); continue; }
      if (el.f) { out.push({ typ: 'fn', f: el.f.slice(0, -1) }); continue; }
      if (el.w) { out.push({ typ: 'wert', w: el.w }); continue; }
      const z = el.z;
      if (ZIFFER.test(z) || z === '.' || z === 'E') {
        let s = '';
        while (i < l.length && l[i].z !== undefined && (ZIFFER.test(l[i].z) || l[i].z === '.' || l[i].z === 'E' || (l[i].z === NEG && l[i - 1] && l[i - 1].z === 'E'))) { s += l[i].z === NEG ? '-' : l[i].z; i++; }
        i--;
        out.push({ typ: 'zahl', w: leseZahl(s) });
      } else if (z === '+' || z === MINUS || z === '×' || z === '÷') out.push({ typ: 'op', v: z });
      else if (z === NEG) out.push({ typ: 'neg' });
      else if (z === '(') out.push({ typ: 'auf' });
      else if (z === ')') out.push({ typ: 'zu' });
      else if (z === ',') out.push({ typ: 'komma' });
      else if (z === '→') out.push({ typ: 'sto' });
      else if (z === ' nCr ' || z === ' nPr ') out.push({ typ: 'nc', v: z.trim() });
      else if (POST.has(z)) out.push({ typ: 'post', v: z });
      else if (KONST.has(z)) out.push({ typ: 'kon', v: z });
      else if (VARS.includes(z)) out.push({ typ: 'var', v: z });
      else if (z === 'ans') out.push({ typ: 'ans' });
      else throw fehler('Syntax');
    }
    return out;
  }
  function leseZahl(s) {
    const m = s.match(/^(\d*)(?:\.(\d*))?(?:E(-?\d+))?$/);
    if (!m || (!m[1] && !m[2]) || (s.includes('E') && m[3] === undefined)) throw fehler('Syntax');
    if (!s.includes('.') && !s.includes('E')) return Q(BigInt(m[1]));
    return F(Number(s.replace('E', 'e')));
  }

  function parse(l) {
    const ts = tokens(l);
    if (!ts.length) throw fehler('Syntax');
    let i = 0;
    const peek = () => ts[i];
    const start = t => t && (['zahl', 'var', 'ans', 'kon', 'wert', 'auf', 'fn', 'neg'].includes(t.typ) || (t.typ === 'tpl' && t.el.t !== 'hoch'));
    function add() {
      let a = mul();
      while (peek() && peek().typ === 'op' && (peek().v === '+' || peek().v === MINUS)) { const op = ts[i++].v; a = { k: 'bin', op, a, b: mul() }; }
      return a;
    }
    function mul() {
      let a = komb();
      for (;;) {
        const t = peek();
        if (t && t.typ === 'op' && (t.v === '×' || t.v === '÷')) { i++; a = { k: 'bin', op: t.v, a, b: komb() }; } else if (start(t)) a = { k: 'bin', op: '×', a, b: komb() }; else break;
      }
      return a;
    }
    function komb() {
      let a = neg();
      while (peek() && peek().typ === 'nc') { const op = ts[i++].v; a = { k: 'nc', op, a, b: neg() }; }
      return a;
    }
    function neg() {
      if (peek() && peek().typ === 'neg') { i++; return { k: 'neg', a: neg() }; }
      return pot();
    }
    function pot() {
      const basis = post(atom());
      const exps = [];
      while (peek() && peek().typ === 'tpl' && peek().el.t === 'hoch') exps.push(feld(ts[i++].el.s[0]));
      if (!exps.length) return basis;
      let e = exps.pop();
      while (exps.length) e = { k: 'pot', a: exps.pop(), b: e };
      return post({ k: 'pot', a: basis, b: e });
    }
    function post(a) {
      while (peek() && peek().typ === 'post') a = { k: 'post', op: ts[i++].v, a };
      return a;
    }
    function klammer() {
      const a = add();
      if (peek() && peek().typ === 'zu') i++;
      else if (peek()) throw fehler('Syntax');
      // fehlt die Klammer zu am Schluss, schliesst der Rechner sie (Annahme, siehe ANNAHMEN)
      return a;
    }
    function atom() {
      const t = ts[i++];
      if (!t) throw fehler('Syntax');
      switch (t.typ) {
        case 'zahl': case 'wert': return { k: 'wert', w: t.w };
        case 'var': return { k: 'var', v: t.v };
        case 'ans': return { k: 'ans' };
        case 'kon': return { k: 'kon', v: t.v };
        case 'auf': return klammer();
        case 'fn': return { k: 'fn', f: t.f, a: klammer() };
        case 'tpl': return vorlage(t.el);
        default: throw fehler('Syntax');
      }
    }
    const r = add();
    if (i < ts.length) throw fehler('Syntax');
    return r;
  }
  const feld = l => { if (!l.length) throw fehler('Syntax', 'Ein Feld der Vorlage ist leer.'); return parse(l); };
  function vorlage(el) {
    const f = el.s.map(s => s);
    switch (el.t) {
      case 'bruch': return { k: 'bruch', a: feld(f[0]), b: feld(f[1]) };
      case 'wurzel': return { k: 'wurzel', a: feld(f[0]) };
      case 'nwurzel': return { k: 'nwurzel', n: feld(f[0]), a: feld(f[1]) };
      case 'epot': return { k: 'epot', a: feld(f[0]) };
      case 'zpot': return { k: 'zpot', a: feld(f[0]) };
      case 'logb': return { k: 'logb', b: feld(f[0]), a: feld(f[1]) };
      case 'ddx': return { k: 'ddx', f: feld(f[0]), s: feld(f[1]) };
      case 'int': return { k: 'int', u: feld(f[0]), o: feld(f[1]), f: feld(f[2]) };
      case 'gemischt': return { k: 'gem', g: feld(f[0]), z: feld(f[1]), n: feld(f[2]) };
      default: throw fehler('Syntax');
    }
  }

  // ---------- Auswerten ----------
  const FN = {
    sin: (w, m) => trig('sin', w, m), cos: (w, m) => trig('cos', w, m), tan: (w, m) => trig('tan', w, m),
    'sin⁻¹': (w, m) => umkehr('sin', w, m), 'cos⁻¹': (w, m) => umkehr('cos', w, m), 'tan⁻¹': (w, m) => umkehr('tan', w, m),
    sinh: w => hyper('sinh', w), cosh: w => hyper('cosh', w), tanh: w => hyper('tanh', w),
    'sinh⁻¹': w => hyper('asinh', w), 'cosh⁻¹': w => hyper('acosh', w), 'tanh⁻¹': w => hyper('atanh', w),
    ln, log: lg,
  };
  function werte(n, u) {
    switch (n.k) {
      case 'wert': return n.w;
      case 'var': return u.vars[n.v] || NULL;
      case 'ans': return u.ans || NULL;
      case 'kon':
        if (n.v === 'π') return PI;
        if (n.v === 'e') return F(EULER);
        throw new NichtNachgebaut('Komplexe Zahlen mit i', 'Komplexe Zahlen (Elektrotechnik)');
      case 'neg': return minus(werte(n.a, u));
      case 'bin': {
        const a = werte(n.a, u), b = werte(n.b, u);
        return n.op === '+' ? plus(a, b) : n.op === MINUS ? plus(a, minus(b)) : n.op === '×' ? mal(a, b) : durch(a, b);
      }
      case 'nc': return kombi(n.op, werte(n.a, u), werte(n.b, u));
      case 'post': {
        const a = werte(n.a, u);
        return n.op === '²' ? mal(a, a) : n.op === '⁻¹' ? kehrwert(a) : n.op === '!' ? fakultaet(a) : durch(a, Q(100n));
      }
      case 'pot': return hoch(werte(n.a, u), werte(n.b, u));
      case 'bruch': return durch(werte(n.a, u), werte(n.b, u));
      case 'gem': {
        const g = werte(n.g, u), b = durch(werte(n.z, u), werte(n.n, u));
        return zahl(g) < 0 ? plus(g, minus(b)) : plus(g, b);
      }
      case 'wurzel': return wurzelAus(werte(n.a, u));
      case 'nwurzel': return nteWurzel(werte(n.n, u), werte(n.a, u));
      case 'epot': return ePot(werte(n.a, u));
      case 'zpot': return zPot(werte(n.a, u));
      case 'logb': return logBasis(werte(n.b, u), werte(n.a, u));
      case 'fn': return FN[n.f](werte(n.a, u), u.winkel);
      case 'ddx': return ableitung(n.f, zahl(werte(n.s, u)), u);
      case 'int': return integral(n.f, zahl(werte(n.u, u)), zahl(werte(n.o, u)), u);
      default: throw fehler('Syntax');
    }
  }
  const mitX = (u, x) => ({ ...u, vars: { ...u.vars, x: F(x) } });
  const fx = (f, u) => x => zahl(werte(f, mitX(u, x)));
  /** Ableitung an einer Stelle: symmetrischer Differenzenquotient (S. 27), mit Richardson verfeinert */
  function ableitung(f, x0, u) {
    const g = fx(f, u);
    const h = 1e-3 * Math.max(1, Math.abs(x0));
    const D = s => (g(x0 + s) - g(x0 - s)) / (2 * s);
    const d1 = D(h), d2 = D(h / 2), d3 = D(h / 4);
    const r1 = (4 * d2 - d1) / 3, r2 = (4 * d3 - d2) / 3;
    return F(putze((16 * r2 - r1) / 15, r1, r1));
  }
  /** Bestimmtes Integral: adaptive Simpsonregel (das Gerät rechnet ebenfalls numerisch, S. 28) */
  function integral(f, a, b, u) {
    const g = fx(f, u);
    if (a === b) return NULL;
    const simpson = (a, fa, b, fb) => { const m = (a + b) / 2, fm = g(m); return [m, fm, (b - a) / 6 * (fa + 4 * fm + fb)]; };
    let schritte = 0;
    const teil = (a, fa, b, fb, m, fm, ganzes, tol, tiefe) => {
      if (++schritte > 200000) throw fehler('Tolerance not met', 'Das Integral konvergiert nicht.');
      const [lm, flm, l] = simpson(a, fa, m, fm), [rm, frm, r] = simpson(m, fm, b, fb);
      const d = l + r - ganzes;
      if (tiefe <= 0 || Math.abs(d) <= 15 * tol) return l + r + d / 15;
      return teil(a, fa, m, fm, lm, flm, l, tol / 2, tiefe - 1) + teil(m, fm, b, fb, rm, frm, r, tol / 2, tiefe - 1);
    };
    const fa = g(a), fb = g(b);
    const [m, fm, s] = simpson(a, fa, b, fb);
    const tol = 1e-13 * Math.max(1, Math.abs(s));
    return F(teil(a, fa, b, fb, m, fm, s, tol, 50));
  }

  // ---------- Anzeige des Ergebnisses ----------
  // FLOAT: bis 10 Stellen (S. 3). Wissenschaftlich ab 10^10 und unter 0.001 (Annahme). Brüche bis Nenner 9999 (Annahme).
  const ZEICHEN = s => [...s].map(z => ({ z: z === '-' ? NEG : z }));
  function dezimal(v, modus) {
    if (v === 0) return { text: '0', items: ZEICHEN('0') };
    const fix = modus.fix;
    const a = Math.abs(v);
    let art = modus.not;
    if (art === 'NORM' && (a >= 1e10 || (fix === null ? a < 1e-3 : a < 0.5 * Math.pow(10, -fix) && a !== 0))) art = 'SCI';
    if (art === 'NORM') {
      let s = fix === null ? v.toPrecision(10) : v.toFixed(fix);
      if (fix === null && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
      if (fix === null && Math.abs(Number(s)) >= 1e10) return dezimal(v, { ...modus, not: 'SCI' });
      return { text: s, items: ZEICHEN(s) };
    }
    let e = Math.floor(Math.log10(a));
    let m = v / Math.pow(10, e);
    if (art === 'ENG') { const e3 = Math.floor(e / 3) * 3; m = v / Math.pow(10, e3); e = e3; }
    let ms = fix === null ? m.toPrecision(art === 'ENG' ? 10 : 10) : m.toFixed(fix);
    if (Math.abs(Number(ms)) >= (art === 'ENG' ? 1000 : 10)) { e += art === 'ENG' ? 3 : 1; m = v / Math.pow(10, e); ms = fix === null ? m.toPrecision(10) : m.toFixed(fix); }
    if (Math.abs(Number(ms)) < 1 && art === 'SCI') { e -= 1; m = v / Math.pow(10, e); ms = fix === null ? m.toPrecision(10) : m.toFixed(fix); }
    if (fix === null && ms.includes('.')) ms = ms.replace(/0+$/, '').replace(/\.$/, '');
    if (e >= 100) throw fehler('Overflow');
    const es = String(e);
    return { text: `${ms}E${es}`, items: [...ZEICHEN(ms), { z: '×' }, { z: '1' }, { z: '0' }, { t: 'hoch', s: [ZEICHEN(es)] }] };
  }
  const darstellbar = w => w.k === 'q' && w.d <= 9999n && babs(w.n) < 10n ** 10n && w.r <= 9999n;
  function exakt(w) {
    const neg = w.n < 0n, c = babs(w.n);
    const zaehler = [];
    let txt = '';
    if (c !== 1n || (w.r === 1n && !w.p)) { zaehler.push(...ZEICHEN(c.toString())); txt += c.toString(); }
    if (w.p) { zaehler.push({ z: 'π' }); txt += 'π'; }
    if (w.r !== 1n) { zaehler.push({ t: 'wurzel', s: [ZEICHEN(w.r.toString())] }); txt += `√${w.r}`; }
    const vz = neg ? [{ z: NEG }] : [];
    if (w.d === 1n) return { text: (neg ? '-' : '') + txt, items: [...vz, ...zaehler] };
    return { text: `${neg ? '-' : ''}${txt}/${w.d}`, items: [...vz, { t: 'bruch', s: [zaehler, ZEICHEN(w.d.toString())] }] };
  }
  /** Ergebnis zum Anzeigen: exakt, wenn möglich und nicht umgeschaltet */
  function ergebnis(w, modus, dez) {
    if (!dez && w.k === 'q' && modus.fix === null && modus.not === 'NORM' && darstellbar(w) && !(ganz(w) && babs(w.n) >= 10n ** 10n)) return { ...exakt(w), exakt: !ganz(w) };
    return { ...dezimal(zahl(w), modus), exakt: false };
  }
  /** Dezimalzahl als Bruch, wenn er genau passt (Nenner bis 9999), für ◄►≈ und f◄►d (S. 6 und 13) */
  function alsBruch(v) {
    if (!Number.isFinite(v) || Math.abs(v) >= 1e10) return null;
    let h0 = 0n, h1 = 1n, k0 = 1n, k1 = 0n, x = Math.abs(v);
    for (let i = 0; i < 30; i++) {
      const a = Math.floor(x);
      const A = BigInt(a);
      [h0, h1] = [h1, A * h1 + h0];
      [k0, k1] = [k1, A * k1 + k0];
      if (k1 > 9999n) return null;
      const n = Number(h1) / Number(k1);
      if (Math.abs(n - Math.abs(v)) <= 1e-12 * Math.max(1, Math.abs(v))) return Q(v < 0 ? -h1 : h1, k1);
      const rest = x - a;
      if (rest < 1e-15) return null;
      x = 1 / rest;
    }
    return null;
  }

  // ---------- Text der Eingabe (für Screenreader und Tests) ----------
  function alsText(l) {
    return l.map(el => {
      if (el.z !== undefined) return el.z === NEG ? '-' : el.z;
      if (el.f) return el.f;
      if (el.w) return el.txt;
      const s = el.s.map(alsText);
      switch (el.t) {
        case 'bruch': return `(${s[0]})/(${s[1]})`;
        case 'hoch': return `^(${s[0]})`;
        case 'wurzel': return `√(${s[0]})`;
        case 'nwurzel': return `${s[0]}√(${s[1]})`;
        case 'epot': return `e^(${s[0]})`;
        case 'zpot': return `10^(${s[0]})`;
        case 'logb': return `log_${s[0]}(${s[1]})`;
        case 'ddx': return `d/dx(${s[0]})|x=${s[1]}`;
        case 'int': return `∫(${s[0]},${s[1]})(${s[2]})dx`;
        case 'gemischt': return `${s[0]}+(${s[1]})/(${s[2]})`;
        default: return '';
      }
    }).join('');
  }

  // ---------- Tasten ----------
  // Mehrfachtasten (S. 4): nochmals drücken gibt die nächste Funktion, Pfeil rechts beendet.
  const MEHRFACH = {
    lnlog: [{ f: 'ln(' }, { f: 'log(' }, { t: 'logb' }],
    exp: [{ t: 'epot' }, { t: 'zpot' }],
    prb: [{ z: '!' }, { z: ' nCr ' }, { z: ' nPr ' }],
    pi: [{ z: 'π' }, { z: 'e' }, { z: 'i' }],
    sin: [{ f: 'sin(' }, { f: 'sin⁻¹(' }, { f: 'sinh(' }, { f: 'sinh⁻¹(' }],
    cos: [{ f: 'cos(' }, { f: 'cos⁻¹(' }, { f: 'cosh(' }, { f: 'cosh⁻¹(' }],
    tan: [{ f: 'tan(' }, { f: 'tan⁻¹(' }, { f: 'tanh(' }, { f: 'tanh⁻¹(' }],
    var: VARS.map(v => ({ z: v })),
  };
  const EINFACH = {
    0: '0', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', punkt: '.', ee: 'E',
    plus: '+', minus: MINUS, mal: '×', geteilt: '÷', neg: NEG, kla: '(', klz: ')', quadrat: '²', sto: '→',
  };
  const ZWEIT = { bruch: { z: '⁻¹' }, geteilt: { z: '%' }, punkt: { z: ',' }, neg: { z: 'ans' }, quadrat: { t: 'wurzel' }, hoch: { t: 'nwurzel' }, lnlog: { t: 'ddx' }, exp: { t: 'int' }, 7: { t: 'gemischt' } };
  // Rechenzeichen am Anfang einer leeren Zeile holen «ans» davor (S. 7)
  const MIT_ANS = new Set(['plus', 'minus', 'mal', 'geteilt', 'quadrat', 'hoch', 'sto']);
  // Menüs, die das Modell nicht nachbaut: Name und Abschnitt der Hilfe (ti30x_pro.md)
  const ANDERE = {
    math: ['math', 'Summen und Produkte'], data: ['data', 'Statistik und Regression'], table: ['table', 'Funktionen und Wertetabelle (table)'],
    '2nd math': ['matrix', 'Matrizen und lineare Gleichungssysteme'], '2nd data': ['stat-reg/distr', 'Wahrscheinlichkeit und Verteilungen'],
    '2nd ee': ['vector', 'Geometrie und Vektoren'], '2nd prb': ['random', 'Wahrscheinlichkeit und Verteilungen'], '2nd table': ['expr-eval', 'Funktionen und Wertetabelle (table)'],
    '2nd pi': ['complex', 'Komplexe Zahlen (Elektrotechnik)'], '2nd kla': ['constants', 'Konstanten und Einheiten'], '2nd klz': ['op', 'Gute Gewohnheiten'],
    '2nd mal': ['set op', 'Gute Gewohnheiten'], '2nd 8': ['convert', 'Konstanten und Einheiten'], '2nd 9': ['base n', 'Konstanten und Einheiten'],
    '2nd minus': ['Kontrast', 'Vor jeder Prüfung'], '2nd plus': ['Kontrast', 'Vor jeder Prüfung'],
    '2nd 4': ['D (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 5': ['E (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 6': ['F (Ziffer nur in HEX)', 'Konstanten und Einheiten'],
    '2nd 1': ['A (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 2': ['B (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 3': ['C (Ziffer nur in HEX)', 'Konstanten und Einheiten'],
  };
  // Modus-Bildschirm (S. 2 und 3); das Modell rechnet mit Winkel, Notation und Stellen, der Rest bleibt am Gerät
  const MODUS_ZEILEN = [
    ['winkel', ['DEG', 'RAD', 'GRAD']], ['not', ['NORM', 'SCI', 'ENG']], ['fix', ['FLOAT', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']],
    ['komplex', ['REAL', 'a+bi', 'r∠θ']], ['basis', ['DEC', 'HEX', 'BIN', 'OCT']], ['druck', ['MATHPRINT', 'CLASSIC']],
  ];
  const MODUS_NACHGEBAUT = new Set(['winkel', 'not', 'fix']);

  function neu() {
    return {
      modus: { winkel: 'DEG', not: 'NORM', fix: null, komplex: 'REAL', basis: 'DEC', druck: 'MATHPRINT' },
      zweit: false, an: true, schirm: { art: 'home' }, ed: neuEditor(), verlauf: [], ans: null,
      vars: Object.fromEntries(VARS.map(v => [v, NULL])), mt: null, hinweis: null,
    };
  }

  /** Eine Zeile auswerten (Home oder Feld eines Lösers) */
  function rechneZeile(z, l) {
    const u = { vars: z.vars, ans: z.ans, winkel: z.modus.winkel };
    const s = l.findIndex(el => el.z === '→');
    if (s >= 0) {
      const rest = l.slice(s + 1);
      if (rest.length !== 1 || !VARS.includes(rest[0].z)) throw fehler('Syntax', 'Nach sto→ muss genau eine Variable stehen.');
      const w = werte(parse(l.slice(0, s)), u);
      z.vars[rest[0].z] = w;
      return w;
    }
    return werte(parse(l), u);
  }

  function fehlerZeigen(z, e, zurueck) {
    if (e instanceof NichtNachgebaut) { z.hinweis = { text: `${e.name2}: im Modell nicht nachgebaut.`, abschnitt: e.abschnitt }; return; }
    if (!(e instanceof RechenFehler)) throw e;
    z.schirm = { art: 'fehler', name: e.geraet, grund: e.grund, zurueck };
    z.hinweis = { text: `${e.geraet}: ${e.grund}`, fehler: true };
  }

  function enterHome(z) {
    if (leer(z.ed)) {
      // leere Zeile: letzte Eingabe nochmals rechnen (Annahme)
      const v = z.verlauf[z.verlauf.length - 1];
      if (!v) return;
      z.ed = neuEditor(kopie(v.ein));
    }
    const ein = kopie(z.ed.wurzel);
    try {
      const w = rechneZeile(z, ein);
      z.ans = w;
      z.verlauf.push({ ein, w, dez: false, modus: { ...z.modus } });
      if (z.verlauf.length > 20) z.verlauf.shift();
      z.ed = neuEditor();
    } catch (e) { fehlerZeigen(z, e, 'home'); }
  }

  /** Feld eines Lösers rechnen: leer gibt 0 */
  function feldWert(z, ed) {
    if (leer(ed)) return NULL;
    return rechneZeile(z, kopie(ed.wurzel));
  }

  // ---------- Löser (S. 55 bis 59) ----------
  function polyStart(z, grad) {
    const namen = grad === 2 ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'];
    // «If you have already defined variables, the solver will assume those values» (S. 56)
    const felder = namen.map(n => neuEditor(istNull(z.vars[n]) ? [] : [{ w: z.vars[n], txt: ergebnis(z.vars[n], z.modus).text }]));
    z.schirm = { art: 'poly', grad, namen, felder, fokus: 0 };
  }
  function polyLoesen(z) {
    const s = z.schirm;
    let k;
    try { k = s.felder.map(ed => feldWert(z, ed)); } catch (e) { fehlerZeigen(z, e, 'poly'); return; }
    if (istNull(k[0])) { fehlerZeigen(z, fehler('Highest degree coefficient cannot be zero.', 'Der Koeffizient a vor der höchsten Potenz darf nicht 0 sein.'), 'poly'); return; }
    const lsg = s.grad === 2 ? quadratisch(...k) : kubisch(...k);
    z.schirm = { art: 'polyLsg', alt: s, lsg, wahl: 0, dez: false };
  }
  /** Lösung einer Polynomgleichung: {re, im} als Werte */
  function quadratisch(a, b, c) {
    const D = plus(mal(b, b), minus(mal(Q(4n), mal(a, c))));
    const zwei_a = mal(Q(2n), a);
    if (rational(D) && rational(a) && rational(b)) {
      const w = D.n >= 0n ? wurzelAus(D) : wurzelAus(minus(D));
      const re = durch(minus(b), zwei_a), t = durch(w, zwei_a);
      if (D.n >= 0n) {
        if (rational(w)) return [{ re: plus(re, t) }, { re: plus(re, minus(t)) }];
        return [{ re: F(zahl(re) + zahl(t)) }, { re: F(zahl(re) - zahl(t)) }];
      }
      return [{ re, im: t }, { re, im: minus(t) }];
    }
    const d = zahl(D), A = zahl(zwei_a), B = zahl(b);
    if (d >= 0) return [{ re: F((-B + Math.sqrt(d)) / A) }, { re: F((-B - Math.sqrt(d)) / A) }];
    return [{ re: F(-B / A), im: F(Math.sqrt(-d) / A) }, { re: F(-B / A), im: F(-Math.sqrt(-d) / A) }];
  }
  /** Rationale Lösung von a x³ + b x² + c x + d: Näherung mal Teiler von a runden und mit ganzen Zahlen einsetzen */
  function rationaleLoesung(koeff, naeherungen) {
    const k = koeff.map(w => (rational(w) ? w : w.k === 'f' ? alsBruch(w.v) : null));
    if (k.some(w => !w)) return null;
    const hn = k.reduce((s, w) => (s * w.d) / bggt(s, w.d), 1n);
    const [a, b, c, d] = k.map(w => (w.n * hn) / w.d);
    for (const [re, im] of naeherungen) {
      if (Math.abs(im) > 1e-3 * Math.max(1, Math.abs(re))) continue; // doppelte Lösungen sind nur auf etwa 1e-5 genau
      for (let q = 1n; q <= babs(a) && q <= 10000n; q++) {
        if (a % q !== 0n) continue;
        const p = BigInt(Math.round(re * Number(q)));
        if (a * p * p * p + b * p * p * q + c * p * q * q + d * q * q * q === 0n) return { r: Q(p, q), k };
      }
    }
    return null;
  }
  function kubisch(a, b, c, d) {
    // Durand-Kerner als Näherung; gibt es eine rationale Lösung, wird sie exakt abgespalten
    const k = [b, c, d].map(x => zahl(x) / zahl(a));
    const f = (re, im) => { // x³ + k0 x² + k1 x + k2, komplex
      let pr = 1, pi = 0;
      for (const kk of k) { [pr, pi] = [pr * re - pi * im + kk, pr * im + pi * re]; }
      return [pr, pi];
    };
    let w = [[0.4, 0.9], [-0.65, 0.72], [0.9, -0.3]];
    for (let it = 0; it < 500; it++) {
      let max = 0;
      w = w.map((x, i) => {
        let [nr, ni] = f(...x);
        let dr = 1, di = 0;
        w.forEach((y, j) => { if (j !== i) { const er = x[0] - y[0], ei = x[1] - y[1]; [dr, di] = [dr * er - di * ei, dr * ei + di * er]; } });
        const q = dr * dr + di * di;
        const sr = (nr * dr + ni * di) / q, si = (ni * dr - nr * di) / q;
        max = Math.max(max, Math.hypot(sr, si));
        return [x[0] - sr, x[1] - si];
      });
      if (max < 1e-15) break;
    }
    const genau = rationaleLoesung([a, b, c, d], w);
    let aus;
    if (genau) {
      // durch (x - r) teilen, der Rest ist quadratisch: so stimmen auch doppelte und dreifache Lösungen
      const [A, B, C] = genau.k, b2 = plus(B, mal(A, genau.r));
      aus = [{ re: genau.r }, ...quadratisch(A, b2, plus(C, mal(b2, genau.r)))];
      if (![a, b, c, d].every(rational)) aus = aus.map(x => ({ re: F(zahl(x.re)), ...(x.im && { im: F(zahl(x.im)) }) }));
    } else aus = w.map(([re, im]) => (Math.abs(im) < 1e-9 * Math.max(1, Math.abs(re)) ? { re: F(re) } : { re: F(re), im: F(im) }));
    aus.sort((x, y) => (x.im ? 1 : 0) - (y.im ? 1 : 0) || zahl(y.re) - zahl(x.re) || (y.im ? zahl(y.im) : 0) - (x.im ? zahl(x.im) : 0));
    return aus;
  }
  function sysStart(z, n) {
    z.schirm = { art: 'sys', n, felder: Array.from({ length: n * (n + 1) }, () => neuEditor()), fokus: 0 };
  }
  /** Lineares System exakt (Gauss-Jordan); eindeutig, unendlich viele oder keine Lösung (S. 57) */
  function sysLoesen(z) {
    const s = z.schirm, n = s.n;
    let m;
    try { m = Array.from({ length: n }, (_, i) => s.felder.slice(i * (n + 1), (i + 1) * (n + 1)).map(ed => feldWert(z, ed))); } catch (e) { fehlerZeigen(z, e, 'sys'); return; }
    const exaktRechnen = m.every(r => r.every(rational));
    const nah0 = w => (w.k === 'q' ? w.n === 0n : Math.abs(w.v) < 1e-12);
    if (!exaktRechnen) m = m.map(r => r.map(w => F(zahl(w))));
    const piv = [];
    let zeile = 0;
    for (let sp = 0; sp < n && zeile < n; sp++) {
      let p = -1, best = 0;
      for (let i = zeile; i < n; i++) { const v = Math.abs(zahl(m[i][sp])); if (!nah0(m[i][sp]) && (exaktRechnen ? p < 0 : v > best)) { p = i; best = v; } }
      if (p < 0) continue;
      [m[zeile], m[p]] = [m[p], m[zeile]];
      const t = m[zeile][sp];
      m[zeile] = m[zeile].map(w => durch(w, t));
      for (let i = 0; i < n; i++) if (i !== zeile && !nah0(m[i][sp])) { const f = m[i][sp]; m[i] = m[i].map((w, j) => plus(w, minus(mal(f, m[zeile][j])))); }
      piv.push(sp);
      zeile++;
    }
    const namen = VARS.slice(0, n);
    for (let i = zeile; i < n; i++) if (!nah0(m[i][n])) { z.schirm = { art: 'sysLsg', alt: s, zeilen: [{ text: 'No solution found' }], dez: false }; return; }
    if (piv.length === n) {
      const w = m.map(r => r[n]);
      namen.forEach((v, i) => { z.vars[v] = w[i]; });
      z.schirm = { art: 'sysLsg', alt: s, werte: namen.map((v, i) => ({ name: v, w: w[i] })), dez: false };
      return;
    }
    // unendlich viele Lösungen: Pivotvariablen durch die freien ausdrücken
    const frei = namen.filter((_, j) => !piv.includes(j));
    const zeilen = piv.map((sp, i) => {
      let txt = ergebnis(m[i][n], z.modus).text;
      if (txt === '0') txt = '';
      for (const fv of frei) {
        const j = namen.indexOf(fv), k = m[i][j];
        if (nah0(k)) continue;
        const kn = minus(k), neg = zahl(kn) < 0, b = ergebnis(neg ? k : kn, z.modus).text;
        txt += `${neg ? MINUS : txt ? '+' : ''}${b === '1' ? '' : b}${fv}`;
      }
      return { text: `${namen[sp]}=${txt || '0'}` };
    });
    for (const fv of frei) zeilen.push({ text: `${fv}=${fv}` });
    z.schirm = { art: 'sysLsg', alt: s, zeilen, dez: false };
  }
  // num-solv vereinfacht: Gleichung links = rechts, Startwerte, Variable wählen, Lösung mit LEFT−RIGHT (S. 55)
  function numStart(z) {
    z.schirm = { art: 'num', ed: neuEditor() };
    setze(z.schirm.ed, { t: 'gleich' });
  }
  function variablenIn(l, menge = new Set()) {
    for (const el of l) { if (el.z && VARS.includes(el.z)) menge.add(el.z); if (el.s) el.s.forEach(f => variablenIn(f, menge)); }
    return menge;
  }
  function numVars(z) {
    const g = z.schirm.ed.wurzel[0];
    const vs = VARS.filter(v => variablenIn(g.s[0]).has(v) || variablenIn(g.s[1]).has(v));
    if (!vs.length || !g.s[0].length || !g.s[1].length) { fehlerZeigen(z, fehler('Invalid equation', 'Die Gleichung braucht zwei Seiten und eine Variable.'), 'num'); return; }
    z.schirm = { art: 'numVars', gl: g, vs, felder: vs.map(v => neuEditor(istNull(z.vars[v]) ? [] : [{ w: z.vars[v], txt: ergebnis(z.vars[v], z.modus).text }])), fokus: 0, alt: z.schirm };
  }
  function numLoesen(z) {
    const s = z.schirm, v = s.vs[s.fokus];
    let start;
    const werteVars = {};
    try { s.vs.forEach((n, i) => { werteVars[n] = feldWert(z, s.felder[i]); }); start = zahl(werteVars[v]); } catch (e) { fehlerZeigen(z, e, 'numVars'); return; }
    let li, re;
    try { li = parse(kopie(s.gl.s[0])); re = parse(kopie(s.gl.s[1])); } catch (e) { fehlerZeigen(z, e, 'numVars'); return; }
    const u = x => ({ vars: { ...z.vars, ...werteVars, [v]: F(x) }, ans: z.ans, winkel: z.modus.winkel });
    const g = x => { try { return zahl(werte(li, u(x))) - zahl(werte(re, u(x))); } catch (e) { return NaN; } };
    const x = nullstelle(g, start);
    if (x === null) { fehlerZeigen(z, fehler('No sign change found. Try new guess.', 'Um den Startwert wechselt die Differenz das Vorzeichen nicht; anderen Startwert wählen.'), 'numVars'); return; }
    z.vars[v] = F(x);
    z.schirm = { art: 'numLsg', alt: s, name: v, w: F(x), diff: F(putze(g(x), 1, 1)) };
  }
  function nullstelle(g, x0) {
    // Vorzeichenwechsel suchen, dann Bisektion mit Sekante
    const f0 = g(x0);
    if (f0 === 0) return x0;
    let a = x0, b = null, fa = f0;
    for (let k = 0; k < 120 && b === null; k++) {
      const d = 0.01 * Math.pow(1.4, k) * Math.max(1, Math.abs(x0));
      for (const x of [x0 + d, x0 - d]) {
        const fx = g(x);
        if (Number.isFinite(fx) && Math.sign(fx) !== Math.sign(f0)) { b = x; break; }
      }
    }
    if (b === null || !Number.isFinite(fa)) return null;
    let fb = g(b);
    for (let i = 0; i < 300; i++) {
      const m = (a + b) / 2, fm = g(m);
      if (fm === 0 || Math.abs(b - a) < 1e-15 * Math.max(1, Math.abs(m))) return m;
      if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else { b = m; fb = fm; }
    }
    return (a + b) / 2;
  }

  // ---------- Menüs ----------
  const menue = (titel, eintraege, wahl, zurueck) => ({ art: 'menue', titel, eintraege, wahl: 0, aktion: wahl, zurueck });
  const MENUE_AKTION = {
    recall: (z, i) => { const v = VARS[i]; setze(z.ed, { w: z.vars[v], txt: ergebnis(z.vars[v], z.modus).text }); z.schirm = { art: 'home' }; },
    clearvar: (z, i) => { if (i === 0) for (const v of VARS) z.vars[v] = NULL; z.schirm = { art: 'home' }; },
    reset: (z, i) => { if (i === 1) Object.assign(z, neu()); else z.schirm = { art: 'home' }; },
    poly: (z, i) => polyStart(z, i + 2),
    sys: (z, i) => sysStart(z, i + 2),
  };

  // ---------- Taste drücken ----------
  /** Eine Taste (id aus rechner3d.js); «2nd» schaltet die Zweitfunktion für die nächste Taste */
  function druecke(z, id) {
    z.hinweis = null;
    if (!z.an) { if (id === 'on') z.an = true; return z; }
    if (id === '2nd') { z.zweit = !z.zweit; return z; }
    const zweit = z.zweit;
    z.zweit = false;
    const name = zweit ? `2nd ${id}` : id;
    if (name === '2nd on') { z.an = false; return z; }
    if (name === '2nd mode') { z.schirm = { art: 'home' }; z.mt = null; return z; } // quit
    if (name === '2nd 0') { z.schirm = menue('RESET', ['No', 'Yes'], 'reset', z.schirm); return z; }
    if (name === 'on') return z;
    const art = z.schirm.art;
    if (art === 'fehler') {
      // clear oder eine Pfeiltaste zurück zur Eingabe (S. 70)
      if (['clear', 'links', 'rechts', 'oben', 'unten', 'delete', 'enter'].includes(id)) z.schirm = z.schirm.zurueck === 'home' ? { art: 'home' } : z.schirm.zurueckSchirm || { art: 'home' };
      return z;
    }
    if (art === 'menue') return menueTaste(z, id);
    if (art === 'mode') return modusTaste(z, id);
    if (['poly', 'sys', 'numVars'].includes(art)) return formularTaste(z, id, zweit);
    if (art === 'polyLsg' || art === 'sysLsg' || art === 'numLsg') {
      if (id === 'umschalt') z.schirm.dez = !z.schirm.dez;
      else if (id === 'oben' || id === 'unten') { if (z.schirm.lsg) z.schirm.wahl = Math.max(0, Math.min(z.schirm.lsg.length - 1, z.schirm.wahl + (id === 'oben' ? -1 : 1))); }
      else if (id === 'enter' || id === 'clear') z.schirm = z.schirm.alt;
      return z;
    }
    if (art === 'num') return editTaste(z, z.schirm.ed, id, zweit, () => numVars(z));
    // Home
    if (id === 'mode') { z.schirm = { art: 'mode', zeile: 0, spalte: 0 }; return z; }
    if (name === '2nd sto') { z.schirm = menue('RECALL VAR', VARS.map(v => `${v} = ${ergebnis(z.vars[v], z.modus).text}`), 'recall', { art: 'home' }); return z; }
    if (name === '2nd var') { z.schirm = menue('CLEAR VAR', ['Yes', 'No'], 'clearvar', { art: 'home' }); return z; }
    if (name === '2nd cos') { z.schirm = menue('POLY-SOLV', ['ax²+bx+c=0', 'ax³+bx²+cx+d=0'], 'poly', { art: 'home' }); return z; }
    if (name === '2nd tan') { z.schirm = menue('SYS-SOLV', ['2×2 system', '3×3 system'], 'sys', { art: 'home' }); return z; }
    if (name === '2nd sin') { numStart(z); return z; }
    if ((id === 'umschalt' || name === '2nd umschalt') && leer(z.ed) && z.verlauf.length) {
      // ◄►≈ und f◄►d auf das letzte Ergebnis (S. 6)
      const v = z.verlauf[z.verlauf.length - 1];
      if (v.w.k === 'q' && !ganz(v.w)) v.dez = !v.dez;
      else if (v.w.k === 'f') { const q = alsBruch(v.w.v); if (q) { v.w = q; v.dez = false; z.ans = q; } }
      return z;
    }
    if (id === 'clear') {
      if (!leer(z.ed)) z.ed = neuEditor(); else z.verlauf = [];
      z.mt = null;
      return z;
    }
    return editTaste(z, z.ed, id, zweit, () => enterHome(z));
  }

  function editTaste(z, ed, id, zweit, enter) {
    const name = zweit ? `2nd ${id}` : id;
    const ort = () => JSON.stringify([ed.pfad, ed.pos]);
    // Mehrfachtaste nochmals: nächste Funktion an derselben Stelle
    if (!zweit && MEHRFACH[id] && z.mt && z.mt.taste === id && z.mt.ort === ort()) {
      Object.assign(ed, kopie(z.mt.vorher));
      const k = (z.mt.k + 1) % MEHRFACH[id].length;
      const vorher = kopie({ wurzel: ed.wurzel, pfad: ed.pfad, pos: ed.pos, einfuegen: ed.einfuegen });
      setze(ed, kopie(MEHRFACH[id][k]));
      z.mt = { taste: id, k, ort: ort(), vorher };
      return z;
    }
    if (id === 'rechts' && z.mt) { z.mt = null; return z; } // Pfeil rechts beendet die Mehrfachtaste (S. 4)
    z.mt = null;
    if (ANDERE[name]) {
      const [n, abschnitt] = ANDERE[name];
      z.hinweis = { text: `${n}: im Modell nicht nachgebaut.`, abschnitt };
      return z;
    }
    if (id === 'enter') { enter(); return z; }
    if (id === 'links') { links(ed); return z; }
    if (id === 'rechts') { rechts(ed); return z; }
    if (id === 'oben' || id === 'unten') { hochRunter(ed, id === 'oben' ? -1 : 1); return z; }
    if (id === 'delete') { if (zweit) ed.einfuegen = true; else loesche(ed); return z; }
    if (id === 'clear') { ed.wurzel = []; ed.pfad = []; ed.pos = 0; return z; }
    if (id === 'umschalt') return z;
    if (MIT_ANS.has(id) && !zweit && ed === z.ed && leer(ed) && z.ans) setze(ed, { z: 'ans' });
    let el = null;
    if (zweit) el = ZWEIT[id] ? kopie(ZWEIT[id]) : null;
    else if (MEHRFACH[id]) {
      const vorher = kopie({ wurzel: ed.wurzel, pfad: ed.pfad, pos: ed.pos, einfuegen: ed.einfuegen });
      setze(ed, kopie(MEHRFACH[id][0]));
      z.mt = { taste: id, k: 0, ort: ort(), vorher };
      return z;
    } else if (id === 'hoch') el = { t: 'hoch' };
    else if (id === 'bruch') el = { t: 'bruch' };
    else if (EINFACH[id] !== undefined) el = { z: EINFACH[id] };
    if (!el) { z.hinweis = { text: `${zweit ? '2nd, dann ' : ''}${id}: im Modell nicht nachgebaut.`, abschnitt: '' }; return z; }
    setze(ed, el);
    return z;
  }

  function menueTaste(z, id) {
    const s = z.schirm;
    const n = s.eintraege.length;
    if (id === 'oben') s.wahl = (s.wahl + n - 1) % n;
    else if (id === 'unten') s.wahl = (s.wahl + 1) % n;
    else if (id === 'enter') MENUE_AKTION[s.aktion](z, s.wahl);
    else if (/^[1-9]$/.test(id) && +id <= n) MENUE_AKTION[s.aktion](z, +id - 1);
    else if (id === 'clear') z.schirm = s.zurueck && s.zurueck.art !== 'menue' ? s.zurueck : { art: 'home' };
    return z;
  }
  function modusTaste(z, id) {
    const s = z.schirm;
    const [feld, werteListe] = MODUS_ZEILEN[s.zeile];
    if (id === 'oben') { s.zeile = Math.max(0, s.zeile - 1); s.spalte = 0; }
    else if (id === 'unten') { s.zeile = Math.min(MODUS_ZEILEN.length - 1, s.zeile + 1); s.spalte = 0; }
    else if (id === 'links') s.spalte = Math.max(0, s.spalte - 1);
    else if (id === 'rechts') s.spalte = Math.min(werteListe.length - 1, s.spalte + 1);
    else if (id === 'enter') {
      const w = werteListe[s.spalte];
      if (!MODUS_NACHGEBAUT.has(feld)) { z.hinweis = { text: `${w}: im Modell nicht nachgebaut, es rechnet mit ${MODUS_ZEILEN[s.zeile][1][0]}.`, abschnitt: feld === 'komplex' ? 'Komplexe Zahlen (Elektrotechnik)' : 'Vor jeder Prüfung' }; return z; }
      z.modus[feld] = feld === 'fix' ? (w === 'FLOAT' ? null : +w) : w;
    } else if (id === 'clear') z.schirm = { art: 'home' };
    return z;
  }
  function formularTaste(z, id, zweit) {
    const s = z.schirm;
    const n = s.felder.length;
    // poly-solv und sys-solv: nach dem letzten Feld eine eigene Zeile zum Lösen, enter dort löst (S. 56 und 57)
    const loeseZeile = s.art === 'poly' || s.art === 'sys';
    const letzte = loeseZeile ? n : n - 1;
    if (s.fokus === n) {
      if (zweit) return z;
      if (id === 'oben') s.fokus = n - 1;
      else if (id === 'enter') { if (s.art === 'poly') polyLoesen(z); else sysLoesen(z); } else if (id === 'clear') z.schirm = { art: 'home' };
      return z;
    }
    const ed = s.felder[s.fokus];
    if (!zweit && id === 'oben' && !ed.pfad.length) { s.fokus = Math.max(0, s.fokus - 1); return z; }
    if (!zweit && id === 'unten' && !ed.pfad.length) { s.fokus = Math.min(letzte, s.fokus + 1); return z; }
    if (!zweit && id === 'clear' && leer(ed)) { z.schirm = { art: 'home' }; return z; }
    if (s.art === 'numVars' && !zweit && id === 'enter') { numLoesen(z); return z; }
    return editTaste(z, ed, id, zweit, () => { s.fokus = Math.min(letzte, s.fokus + 1); });
  }

  // ---------- Bild des Displays ----------
  /**
   * Was im Display steht, unabhängig von der Darstellung: Anzeiger oben, dann Zeilen.
   * Zeile: { items, cursor?, rechts?, invers? } mit items wie in der Eingabe (Zeichen und Vorlagen).
   */
  function bild(z) {
    const anz = { zweit: z.zweit, winkel: z.modus.winkel, fix: z.modus.fix !== null, not: z.modus.not !== 'NORM' ? z.modus.not : '', mt: !!z.mt };
    if (!z.an) return { aus: true, anzeiger: anz, zeilen: [] };
    const s = z.schirm;
    const T = (text, mehr = {}) => ({ items: ZEICHEN(text).map(x => (x.z === NEG && !text.startsWith('-') ? { z: '-' } : x)), text, ...mehr });
    const I = (items, text, mehr = {}) => ({ items, text, ...mehr });
    let zeilen = [];
    const ein = (ed, vorne = []) => I([...vorne, ...ed.wurzel], vorne.map(x => x.z).join('') + alsText(ed.wurzel), { cursor: { pfad: ed.pfad, pos: ed.pos, versatz: vorne.length }, einfuegen: ed.einfuegen });
    switch (s.art) {
      case 'home': {
        for (const v of z.verlauf) {
          const e = ergebnis(v.w, v.modus || z.modus, v.dez);
          zeilen.push(I(kopie(v.ein), alsText(v.ein)), I(e.items, e.text, { rechts: true, ergebnis: true }));
        }
        zeilen.push(ein(z.ed));
        break;
      }
      case 'fehler': zeilen = [T(s.name.toUpperCase().length <= 16 ? s.name : s.name), T(''), T('[clear] zurück')]; break;
      case 'menue': zeilen = [T(s.titel), ...s.eintraege.map((e, i) => T(`${i + 1}:${e}`, { invers: i === s.wahl }))]; break;
      case 'mode':
        zeilen = MODUS_ZEILEN.map(([feld, w], zi) => {
          const aktuell = feld === 'fix' ? (z.modus.fix === null ? 'FLOAT' : String(z.modus.fix)) : z.modus[feld];
          return { teile: w.map((x, j) => ({ text: x, gewaehlt: x === aktuell, cursor: zi === s.zeile && j === s.spalte })), text: w.map(x => (x === aktuell ? `[${x}]` : x)).join(' '), oben: zi === s.zeile };
        });
        break;
      case 'poly': {
        zeilen.push(T(s.grad === 2 ? 'ax²+bx+c=0' : 'ax³+bx²+cx+d=0'));
        s.felder.forEach((ed, i) => zeilen.push(i === s.fokus ? ein(ed, ZEICHEN(`${s.namen[i]}=`)) : I([...ZEICHEN(`${s.namen[i]}=`), ...ed.wurzel], `${s.namen[i]}=${alsText(ed.wurzel)}`)));
        zeilen.push(T('SOLVE', { invers: s.fokus === s.felder.length }));
        break;
      }
      case 'polyLsg':
        s.lsg.forEach((l, i) => {
          const re = ergebnis(l.re, z.modus, s.dez);
          let items = [...ZEICHEN(`x${i + 1}=`), ...re.items], text = `x${i + 1}=${re.text}`;
          if (l.im) {
            const neg = zahl(l.im) < 0, im = ergebnis(neg ? minus(l.im) : l.im, z.modus, s.dez);
            const imItems = im.text === '1' ? [] : im.items;
            items = [...items, { z: neg ? MINUS : '+' }, ...imItems, { z: 'i' }];
            text += `${neg ? '-' : '+'}${im.text === '1' ? '' : im.text}i`;
          }
          zeilen.push(I(items, text, { invers: false }));
        });
        break;
      case 'sys': {
        const n = s.n, nm = VARS.slice(0, n);
        zeilen.push(T(n === 2 ? 'ax+by=c' : 'ax+by+cz=d'));
        for (let r = 0; r < n; r++) {
          const teile = [];
          for (let j = 0; j <= n; j++) {
            const k = r * (n + 1) + j, ed = s.felder[k];
            const inhalt = ed.wurzel.length ? alsText(ed.wurzel) : '0';
            teile.push(`${k === s.fokus ? '[' : ''}${inhalt}${k === s.fokus ? ']' : ''}${j < n - 1 ? `${nm[j]}+` : j === n - 1 ? `${nm[j]}=` : ''}`);
          }
          zeilen.push(T(teile.join('')));
        }
        if (s.fokus < s.felder.length) {
          const ed = s.felder[s.fokus], r = Math.floor(s.fokus / (n + 1)), j = s.fokus % (n + 1);
          zeilen.push(ein(ed, ZEICHEN(`${'abcd'[j]}${r + 1}=`)));
        }
        zeilen.push(T('SOLVE', { invers: s.fokus === s.felder.length }));
        break;
      }
      case 'sysLsg':
        if (s.werte) for (const { name, w } of s.werte) { const e = ergebnis(w, z.modus, s.dez); zeilen.push(I([...ZEICHEN(`${name}=`), ...e.items], `${name}=${e.text}`)); }
        else zeilen = s.zeilen.map(x => T(x.text));
        break;
      case 'num': zeilen = [T('EQUATION:'), { ...ein(s.ed) }]; break;
      case 'numVars':
        zeilen.push(T(`${alsText(s.gl.s[0])}=${alsText(s.gl.s[1])}`));
        s.felder.forEach((ed, i) => zeilen.push(i === s.fokus ? ein(ed, ZEICHEN(`${s.vs[i]}=`)) : I([...ZEICHEN(`${s.vs[i]}=`), ...ed.wurzel], `${s.vs[i]}=${alsText(ed.wurzel)}`)));
        zeilen.push(T('enter: löst nach der Variablen mit Cursor'));
        break;
      case 'numLsg': {
        const e = ergebnis(s.w, z.modus, s.dez), d = ergebnis(s.diff, z.modus, true);
        zeilen = [T('SOLUTION'), I([...ZEICHEN(`${s.name}=`), ...e.items], `${s.name}=${e.text}`), I([...ZEICHEN('LEFT−RIGHT='), ...d.items], `LEFT−RIGHT=${d.text}`)];
        break;
      }
      default: break;
    }
    return { aus: false, anzeiger: anz, zeilen, art: s.art };
  }
  /** Alles im Display als Text (Screenreader, Tests) */
  function text(z) {
    const b = bild(z);
    if (b.aus) return 'aus';
    const a = b.anzeiger;
    const kopf = [a.zweit ? '2ND' : '', a.winkel, a.not, a.fix ? 'FIX' : ''].filter(Boolean).join(' ');
    return [kopf, ...b.zeilen.map(x => x.text)].join('\n');
  }
  /** Letztes Ergebnis als Text, oder die Meldung des Fehlers */
  function resultat(z) {
    if (z.schirm.art === 'fehler') return z.schirm.name;
    const b = bild(z);
    const e = b.zeilen.filter(x => x.ergebnis);
    if (z.schirm.art === 'home') return e.length ? e[e.length - 1].text : '';
    return b.zeilen.map(x => x.text).join('; ');
  }
  /** Tastenfolge von Anfang an (neuer Rechner) */
  function folge(ids, z = neu()) {
    for (const id of ids) druecke(z, id);
    return z;
  }

  const ANNAHMEN = [
    'Brüche zeigt das Modell bis zum Nenner 9999, Wurzeln bis 9999 unter dem Zeichen, sonst dezimal.',
    'Dezimal ab 10^10 und unter 0.001 in wissenschaftlicher Schreibweise.',
    'Eine fehlende Klammer zu am Schluss ergänzt das Modell.',
    'enter auf leerer Zeile rechnet die letzte Eingabe nochmals.',
    'Polynom mit irrationalen Lösungen: dezimal statt mit Wurzel.',
    'num-solv in kurzer Form: Gleichung, Startwerte, enter löst nach der Variablen beim Cursor.',
    'poly-solv und sys-solv: Die Zeile zum Lösen heisst im Modell SOLVE, das Handbuch nennt nur «Solution».',
  ];

  const api = { neu, druecke, folge, bild, text, resultat, RechenFehler, ANNAHMEN, VARS, _intern: { parse, werte, ergebnis, alsBruch, alsText, Q, F, zahl } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaRechnen = api;
})(typeof window !== 'undefined' ? window : globalThis);
