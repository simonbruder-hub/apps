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
  // Matrizen (S. 50 bis 52, Fehler S. 70 bis 73)
  const typFehler = () => fehler('Invalid data type', 'Hier passt eine Matrix nicht hin (oder es fehlt eine).');
  const dimFehler = () => fehler('Dimension mismatch', 'Die Dimensionen der Matrizen passen nicht zu dieser Rechnung.');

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
  const zahl = w => (w.k === 'm' || w.k === 'c' ? (() => { throw typFehler(); })() : w.k === 'f' ? w.v : (Number(w.n) / Number(w.d)) * (w.r === 1n ? 1 : Math.sqrt(Number(w.r))) * (w.p ? Math.PI : 1));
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

  // ---------- Komplexe Zahlen (S. 67 bis 69) ----------
  // { k: 'c', re, im } mit reellen Teilen; ohne Imaginärteil wird daraus wieder eine reelle Zahl
  const AKTIV = { komplex: 'REAL' }; // Modus der laufenden Rechnung (rechneZeile setzt ihn)
  const istC = w => !!w && w.k === 'c';
  const C = (re, im) => (istNull(im) ? re : { k: 'c', re, im });
  const reT = w => (istC(w) ? w.re : w);
  const imT = w => (istC(w) ? w.im : NULL);
  function plus(a, b) {
    if (istC(a) || istC(b)) return C(plus(reT(a), reT(b)), plus(imT(a), imT(b)));
    if (a.k === 'q' && b.k === 'q') {
      if (istNull(a)) return b;
      if (istNull(b)) return a;
      if (a.r === b.r && a.p === b.p) return Q(a.n * b.d + b.n * a.d, a.d * b.d, a.r, a.p);
    }
    const x = zahl(a), y = zahl(b);
    return F(putze(x + y, x, y));
  }
  const minus = w => (istC(w) ? C(minus(w.re), minus(w.im)) : w.k === 'q' ? Q(-w.n, w.d, w.r, w.p) : F(-zahl(w)));
  function mal(a, b) {
    if (istC(a) || istC(b)) {
      const [p, q, r, t] = [reT(a), imT(a), reT(b), imT(b)];
      return C(plus(mal(p, r), minus(mal(q, t))), plus(mal(p, t), mal(q, r)));
    }
    if (a.k === 'q' && b.k === 'q') {
      if (istNull(a) || istNull(b)) return NULL;
      if (a.p + b.p <= 1) return Qw(a.n * b.n, a.d * b.d, a.r * b.r, a.p + b.p);
    }
    return F(zahl(a) * zahl(b));
  }
  function durch(a, b) {
    if (istC(a) || istC(b)) {
      const [r, t] = [reT(b), imT(b)];
      const n = plus(mal(r, r), mal(t, t));
      if (istNull(n)) throw fehler('Division by 0');
      const z = mal(a, C(r, minus(t)));
      return C(durch(reT(z), n), durch(imT(z), n));
    }
    if (istNull(b)) throw fehler('Division by 0');
    if (a.k === 'q' && b.k === 'q' && a.p - b.p >= 0) {
      // a/b = (an·bd)/(ad·bn·br) · √(ar·br)
      return Qw(a.n * b.d, a.d * b.n * b.r, a.r * b.r, a.p - b.p);
    }
    return F(zahl(a) / zahl(b));
  }
  const kehrwert = w => durch(EINS, w);

  function wurzelAus(w) {
    if (istC(w)) return komplexPot(w, 0.5);
    // im Modus a+bi oder r∠θ: Wurzel aus einer negativen Zahl gibt i (S. 16)
    if (AKTIV.komplex !== 'REAL' && zahl(w) < 0) return C(NULL, wurzelAus(minus(w)));
    if (zahl(w) < 0) throw fehler('Domain', 'Die Wurzel aus einer negativen Zahl gibt es im Modus REAL nicht.');
    if (istNull(w)) return NULL;
    if (rational(w)) return Qw(1n, w.d, w.n * w.d, 0);
    return F(Math.sqrt(zahl(w)));
  }
  /** Ganzzahlige Potenz exakt, sonst dezimal */
  /** Komplexe Potenz über die Polarform (dezimal) */
  function komplexPot(a, y) {
    const re = zahl(reT(a)), im = zahl(imT(a));
    const r = Math.pow(Math.hypot(re, im), y), t = Math.atan2(im, re) * y;
    const c = Math.cos(t) * r, s = Math.sin(t) * r;
    return C(F(Math.abs(c) < 1e-13 * r ? 0 : c), F(Math.abs(s) < 1e-13 * r ? 0 : s));
  }
  function hoch(a, b) {
    if (istC(b)) throw typFehler();
    if (istC(a)) {
      if (ganz(b) && babs(b.n) <= 64n) {
        let e = EINS;
        for (let k = 0n; k < babs(b.n); k++) e = mal(e, a);
        return b.n < 0n ? durch(EINS, e) : e;
      }
      return komplexPot(a, zahl(b));
    }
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
  const FELDER = { bruch: 2, hoch: 1, wurzel: 1, nwurzel: 2, epot: 1, zpot: 1, logb: 2, ddx: 2, int: 3, gemischt: 3, gleich: 2, summe: 3, produkt: 3 };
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
  const WINKELZEICHEN = ['°', '′', '″', 'ʳ', 'ᵍ'];
  const POST = new Set(['²', '⁻¹', '!', '%', 'ᵀ', ...WINKELZEICHEN]);
  function tokens(l) {
    const out = [];
    for (let i = 0; i < l.length; i++) {
      const el = l[i];
      if (el.t) { out.push({ typ: 'tpl', el }); continue; }
      if (el.f) { out.push({ typ: 'fn', f: el.f.slice(0, -1) }); continue; }
      if (el.w) { out.push({ typ: 'wert', w: el.w }); continue; }
      if (el.m) { out.push({ typ: 'mat', m: el.m }); continue; }
      if (el.kst) { out.push({ typ: 'kst', v: el.kst }); continue; }
      if (el.sv) { out.push({ typ: 'sv', v: el.sv }); continue; }
      if (el.liste) { out.push({ typ: 'liste', v: el.liste }); continue; }
      if (el.konv) { out.push({ typ: 'konv', v: el.konv }); continue; }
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
      else if (z === 'rand') out.push({ typ: 'rand' });
      else if (z === '∠') out.push({ typ: 'polar' });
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
    // Umrechnung (convert) steht am Schluss und gilt für den ganzen Ausdruck (S. 64)
    if (ts[ts.length - 1].typ === 'konv') {
      const k = ts[ts.length - 1].v;
      return { k: 'konv', v: k, a: parse(l.slice(0, -1)) };
    }
    if (ts.some(t => t.typ === 'konv')) throw fehler('Syntax', 'Die Umrechnung muss am Schluss stehen.');
    let i = 0;
    const peek = () => ts[i];
    const start = t => t && (['zahl', 'var', 'ans', 'kon', 'wert', 'mat', 'kst', 'sv', 'liste', 'rand', 'auf', 'fn', 'neg'].includes(t.typ) || (t.typ === 'tpl' && t.el.t !== 'hoch'));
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
      while (peek() && peek().typ === 'post') {
        const op = ts[i++].v;
        a = { k: 'post', op, a };
        // 12°31′45″: Grad, Minuten und Sekunden zählen zusammen (S. 21)
        const folgt = ts[i + 1];
        if ((op === '°' || op === '′') && peek() && peek().typ === 'zahl' && folgt && folgt.typ === 'post' && (folgt.v === '′' || folgt.v === '″')) {
          const b = { k: 'post', op: (i++, folgt.v), a: { k: 'wert', w: ts[i - 1].w } };
          i++;
          a = { k: 'bin', op: '+', a, b: post2(b) };
        }
      }
      return a;
    }
    // nach Minuten noch Sekunden
    function post2(b) {
      const folgt = ts[i + 1];
      if (b.op === '′' && peek() && peek().typ === 'zahl' && folgt && folgt.typ === 'post' && folgt.v === '″') {
        const c = { k: 'post', op: '″', a: { k: 'wert', w: ts[i].w } };
        i += 2;
        return { k: 'bin', op: '+', a: b, b: c };
      }
      return b;
    }
    // r∠θ: Betrag und Winkel, schwächer als alle Rechenzeichen (Annahme)
    function polar() {
      const a = add();
      if (peek() && peek().typ === 'polar') { i++; return { k: 'polar', r: a, t: add() }; }
      return a;
    }
    function klammer() {
      const a = polar();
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
        case 'mat': return { k: 'mat', m: t.m };
        case 'kst': return { k: 'kst', v: t.v };
        case 'sv': return { k: 'sv', v: t.v };
        case 'liste': return { k: 'liste', v: t.v };
        case 'rand': return { k: 'rand' };
        case 'kon': return { k: 'kon', v: t.v };
        case 'auf': return klammer();
        case 'fn': {
          // mehrere Argumente mit Komma: randint(, DotP(, CrossP( (S. 40 und 53)
          const args = [polar()];
          while (peek() && peek().typ === 'komma') { i++; args.push(polar()); }
          if (peek() && peek().typ === 'zu') i++;
          else if (peek()) throw fehler('Syntax');
          if (args.length !== (STELLIG[t.f] || 1)) throw fehler('Syntax', `${t.f}( braucht ${STELLIG[t.f] || 1} Argument${(STELLIG[t.f] || 1) > 1 ? 'e mit Komma' : ''}.`);
          return { k: 'fn', f: t.f, a: args[0], b: args[1] };
        }
        case 'tpl': return vorlage(t.el);
        default: throw fehler('Syntax');
      }
    }
    const r = polar();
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
      case 'summe': case 'produkt': return { k: el.t, u: feld(f[0]), o: feld(f[1]), f: feld(f[2]) };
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
      case 'mat': return matrixVon(n.m, u);
      case 'polar': {
        const r = werte(n.r, u), t = werte(n.t, u);
        if (istC(r) || istC(t)) throw typFehler();
        return C(mal(r, trig('cos', t, u.winkel)), mal(r, trig('sin', t, u.winkel)));
      }
      case 'kst': return KONSTANTEN_WERT[n.v];
      case 'sv': return statVar(n.v, u);
      case 'liste': {
        // nur in einer Listenformel: der Eintrag mit derselben Nummer (S. 44)
        if (u.listeI === undefined) throw typFehler();
        const w = u.listen[n.v][u.listeI];
        if (!w) throw fehler('Formula', 'Die Liste ist kürzer als die anderen in der Formel.');
        return w;
      }
      case 'rand': return F(u.zufall());
      case 'konv': return SONDER_KONV[n.v] ? SONDER_KONV[n.v](werte(n.a, u), u) : F(UMRECHNUNG_FN[n.v](zahl(werte(n.a, u))));
      case 'kon':
        if (n.v === 'π') return PI;
        if (n.v === 'e') return F(EULER);
        return C(NULL, EINS); // i
      case 'neg': { const a = werte(n.a, u); return istM(a) ? M(a.r, a.c, (i, j) => minus(a.z[i][j])) : minus(a); }
      case 'bin': {
        const a = werte(n.a, u), b = werte(n.b, u);
        if (istM(a) || istM(b)) return matBin(n.op, a, b);
        return n.op === '+' ? plus(a, b) : n.op === MINUS ? plus(a, minus(b)) : n.op === '×' ? mal(a, b) : durch(a, b);
      }
      case 'nc': return kombi(n.op, werte(n.a, u), werte(n.b, u));
      case 'post': {
        const a = werte(n.a, u);
        if (n.op === 'ᵀ') return transponiert(a);
        if (WINKELZEICHEN.includes(n.op)) return winkelZeichen(n.op, a, u.winkel);
        if (istM(a)) { if (n.op === '⁻¹') return inverse(a); if (n.op === '²') return matBin('×', quadratisch_(a), a); throw typFehler(); }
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
      case 'fn':
        if (n.f === 'x′' || n.f === 'y′') return schaetzung(n.f, werte(n.a, u), u);
        if (n.f === 'f' || n.f === 'g') return fktWert(n.f, werte(n.a, u), u);
        if (FN2[n.f]) return FN2[n.f](werte(n.a, u), n.b && werte(n.b, u), u);
        if (n.f === 'randint') return zufallGanz(werte(n.a, u), werte(n.b, u), u);
        if (VEKFN[n.f]) return VEKFN[n.f](werte(n.a, u), n.b && werte(n.b, u));
        return MATFN[n.f] ? MATFN[n.f](werte(n.a, u)) : FN[n.f](werte(n.a, u), u.winkel);
      case 'ddx': return ableitung(n.f, zahl(werte(n.s, u)), u);
      case 'summe': case 'produkt': return summeProdukt(n.k, n.f, werte(n.u, u), werte(n.o, u), u);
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

  // ---------- Matrizen (S. 50 bis 52) ----------
  // Bis 3×3, [A], [B], [C] definierbar, [Ans] ist das letzte Ergebnis als Matrix, [I2] und [I3] Einheitsmatrizen.
  // Erlaubt: Matrix + Matrix, − Matrix, × Matrix, Zahl × Matrix, dazu det(, ᵀ, ⁻¹, ref(, rref(.
  const MAT_NAMEN = ['A', 'B', 'C'];
  const istM = w => !!w && w.k === 'm';
  const M = (r, c, f) => ({ k: 'm', r, c, z: Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => f(i, j))) });
  const einheit = n => M(n, n, (i, j) => (i === j ? EINS : NULL));
  const vektor = w => ({ ...M(1, w.length, (i, j) => w[j]), vek: true });
  const mitArt = (a, f) => ({ ...M(a.r, a.c, f), ...(a.vek ? { vek: true } : {}) });
  const VEK_NAMEN = ['u', 'v', 'w'];
  const nurVektor = a => { if (!istM(a) || !a.vek) throw typFehler(); return a.z[0]; };
  // Vektoren (S. 52 und 53): DotP(, CrossP(, norm(
  const VEKFN = {
    DotP: (a, b) => { const x = nurVektor(a), y = nurVektor(b); if (x.length !== y.length) throw dimFehler(); return x.reduce((s, w, i) => plus(s, mal(w, y[i])), NULL); },
    CrossP: (a, b) => {
      const x = nurVektor(a), y = nurVektor(b);
      if (x.length !== y.length || x.length < 2) throw dimFehler();
      // zweidimensional: mit z = 0 gerechnet, Ergebnis dreidimensional (Annahme)
      const [a1, a2, a3 = NULL] = x, [b1, b2, b3 = NULL] = y;
      const d = (p, q, r, t) => plus(mal(p, q), minus(mal(r, t)));
      return vektor([d(a2, b3, a3, b2), d(a3, b1, a1, b3), d(a1, b2, a2, b1)]);
    },
    norm: a => wurzelAus(nurVektor(a).reduce((s, w) => plus(s, mal(w, w)), NULL)),
  };
  const nah0 = w => (w.k === 'q' ? w.n === 0n : Math.abs(w.v) < 1e-12);
  function matrixVon(name, u) {
    if (name === 'I2') return einheit(2);
    if (name === 'I3') return einheit(3);
    const vek = VEK_NAMEN.includes(name);
    const m = name === 'Ans' ? u.ansM : vek ? u.vek && u.vek[name] : u.mat && u.mat[name];
    if (!m) throw fehler('Undefined', vek ? `Der Vektor [${name}] ist noch nicht definiert: 2nd vector, EDIT.` : `Die Matrix [${name}] ist noch nicht definiert: 2nd matrix, EDIT.`);
    return m;
  }
  function matBin(op, a, b) {
    if (op === '+' || op === MINUS) {
      if (!istM(a) || !istM(b)) throw typFehler();
      if (a.r !== b.r || a.c !== b.c || !!a.vek !== !!b.vek) throw dimFehler();
      return mitArt(a, (i, j) => plus(a.z[i][j], op === '+' ? b.z[i][j] : minus(b.z[i][j])));
    }
    if (op === '×') {
      if (!istM(a)) return mitArt(b, (i, j) => mal(a, b.z[i][j]));
      if (!istM(b)) return mitArt(a, (i, j) => mal(a.z[i][j], b));
      if (a.vek && b.vek) throw typFehler(); // Vektor mal Vektor: DotP( oder CrossP(
      if (b.vek) { // Matrix mal Vektor: der Vektor gilt als Spalte (S. 50)
        if (a.c !== b.c) throw dimFehler();
        return vektor(Array.from({ length: a.r }, (_, i) => { let s = NULL; for (let k = 0; k < a.c; k++) s = plus(s, mal(a.z[i][k], b.z[0][k])); return s; }));
      }
      if (a.vek) throw dimFehler();
      if (a.c !== b.r) throw dimFehler();
      return M(a.r, b.c, (i, j) => { let s = NULL; for (let k = 0; k < a.c; k++) s = plus(s, mal(a.z[i][k], b.z[k][j])); return s; });
    }
    throw typFehler(); // Geteilt mit Matrizen nennt das Handbuch nicht
  }
  /** Gauss: Zeilenstufenform (ref) oder reduziert (rref); Pivot mit dem grössten Betrag (Annahme). Gibt auch det. */
  function stufen(m, reduziert) {
    const a = m.z.map(r => r.slice());
    let zeile = 0, det = EINS;
    for (let sp = 0; sp < m.c && zeile < m.r; sp++) {
      let p = -1, best = 0;
      for (let i = zeile; i < m.r; i++) { const v = Math.abs(zahl(a[i][sp])); if (!nah0(a[i][sp]) && (p < 0 || v > best * (1 + 1e-12))) { p = i; best = v; } }
      if (p < 0) { det = NULL; continue; }
      if (p !== zeile) { [a[zeile], a[p]] = [a[p], a[zeile]]; det = minus(det); }
      const t = a[zeile][sp];
      det = mal(det, t);
      a[zeile] = a[zeile].map(w => durch(w, t));
      for (let i = reduziert ? 0 : zeile + 1; i < m.r; i++) {
        if (i === zeile || nah0(a[i][sp])) continue;
        const f = a[i][sp];
        a[i] = a[i].map((w, j) => plus(w, minus(mal(f, a[zeile][j]))));
      }
      zeile++;
    }
    return { m: M(m.r, m.c, (i, j) => (nah0(a[i][j]) ? NULL : a[i][j])), det };
  }
  const quadratisch_ = m => { if (!istM(m)) throw typFehler(); if (m.r !== m.c) throw fehler('Invalid Dimension', 'Das geht nur mit einer quadratischen Matrix.'); return m; };
  function determinante(m) {
    quadratisch_(m);
    const d = stufen(m, false).det;
    return nah0(d) ? NULL : d;
  }
  function inverse(m) {
    quadratisch_(m);
    const n = m.r;
    const erw = M(n, 2 * n, (i, j) => (j < n ? m.z[i][j] : i === j - n ? EINS : NULL));
    const r = stufen(erw, true).m;
    for (let i = 0; i < n; i++) if (!(r.z[i][i].k === 'q' ? r.z[i][i].n === 1n && r.z[i][i].d === 1n && r.z[i][i].r === 1n && !r.z[i][i].p : Math.abs(r.z[i][i].v - 1) < 1e-12)) throw fehler('Singular matrix', 'Die Determinante ist 0, darum gibt es keine Inverse.');
    return M(n, n, (i, j) => r.z[i][j + n]);
  }
  const transponiert = m => { if (!istM(m)) throw typFehler(); return M(m.c, m.r, (i, j) => m.z[j][i]); };
  const MATFN = {
    det: determinante,
    ref: m => { if (!istM(m)) throw typFehler(); return stufen(m, false).m; },
    rref: m => { if (!istM(m)) throw typFehler(); return stufen(m, true).m; },
  };

  const STELLIG = { randint: 2, DotP: 2, CrossP: 2, lcm: 2, gcd: 2, round: 2, min: 2, max: 2, mod: 2, 'P►Rx': 2, 'P►Ry': 2, 'R►Pr': 2, 'R►Pθ': 2 };

  // ---------- Taste math (S. 18 bis 23): MATH, NUM, DMS, R►P ----------
  const ganzOder = (w, name) => { if (!ganz(w)) throw fehler('Domain', `${name}( braucht ganze Zahlen.`); return w.n; };
  const abrunden = w => (rational(w) ? Q(w.n >= 0n ? w.n / w.d : -((-w.n + w.d - 1n) / w.d)) : F(Math.floor(zahl(w))));
  const ganzteil = w => (rational(w) ? Q(w.n / w.d) : F(Math.trunc(zahl(w))));
  function runde(w, st) {
    const k = ganzOder(st, 'round');
    if (k < 0n || k > 9n) throw fehler('Domain', 'round( rundet auf 0 bis 9 Stellen.');
    const f = 10n ** k;
    if (rational(w)) {
      // exakt, die Hälfte weg von 0
      const a = babs(w.n) * f * 2n + w.d, q = a / (2n * w.d);
      return Q(w.n < 0n ? -q : q, f);
    }
    const x = zahl(w), y = Math.round(Number((Math.abs(x) * Number(f)).toPrecision(15)));
    return F(Math.sign(x) * y / Number(f));
  }
  const FN2 = {
    abs: a => (istC(a) ? wurzelAus(plus(mal(a.re, a.re), mal(a.im, a.im))) : zahl(a) < 0 ? minus(a) : a),
    angle: (a, b, u) => (istNull(a) ? NULL : FN2['R►Pθ'](reT(a), imT(a), u)),
    conj: a => C(reT(a), minus(imT(a))),
    real: a => reT(a),
    imag: a => imT(a),
    iPart: ganzteil,
    fPart: a => plus(a, minus(ganzteil(a))),
    int: abrunden,
    round: runde,
    min: (a, b) => (zahl(a) <= zahl(b) ? a : b),
    max: (a, b) => (zahl(a) >= zahl(b) ? a : b),
    // mod: Rest mit dem Vorzeichen des Teilers (Annahme)
    mod: (a, b) => { if (istNull(b)) throw fehler('Division by 0'); return plus(a, minus(mal(b, abrunden(durch(a, b))))); },
    gcd: (a, b) => Q(bggt(ganzOder(a, 'gcd'), ganzOder(b, 'gcd'))),
    lcm: (a, b) => { const x = babs(ganzOder(a, 'lcm')), y = babs(ganzOder(b, 'lcm')); return x === 0n || y === 0n ? NULL : Q(x / bggt(x, y) * y); },
    'P►Rx': (r, t, u) => mal(r, trig('cos', t, u.winkel)),
    'P►Ry': (r, t, u) => mal(r, trig('sin', t, u.winkel)),
    'R►Pr': (x, y) => wurzelAus(plus(mal(x, x), mal(y, y))),
    'R►Pθ': (x, y, u) => {
      const a = zahl(x), b = zahl(y);
      if (a === 0 && b === 0) throw fehler('Domain', 'Der Winkel von (0, 0) ist nicht festgelegt.');
      if (a === 0) return ausGrad(b > 0 ? 90 : -90, u.winkel);
      const t = umkehr('tan', durch(y, x), u.winkel);
      if (a > 0) return t;
      return plus(t, ausGrad(b >= 0 ? 180 : -180, u.winkel)); // zweiter und dritter Quadrant
    },
  };
  /** Winkelzeichen: der Wert in der Einheit des Zeichens, umgerechnet in den eingestellten Modus (S. 20) */
  function winkelZeichen(z, w, winkel) {
    const grad = z === '°' ? w : z === '′' ? durch(w, Q(60n)) : z === '″' ? durch(w, Q(3600n)) : null;
    if (grad) return winkel === 'DEG' ? grad : winkel === 'RAD' ? mal(grad, Q(1n, 180n, 1n, 1)) : mal(grad, Q(10n, 9n));
    if (z === 'ʳ') return winkel === 'RAD' ? w : winkel === 'DEG' ? durch(mal(w, Q(180n)), PI) : durch(mal(w, Q(200n)), PI);
    return winkel === 'GRAD' ? w : winkel === 'DEG' ? mal(w, Q(9n, 10n)) : mal(w, Q(1n, 200n, 1n, 1)); // ᵍ
  }
  /** Summe und Produkt über x von unten bis oben (S. 18), ganze Grenzen */
  function summeProdukt(art, f, a, b, u) {
    const lo = ganzOder(a, art === 'summe' ? 'sum' : 'prod'), hi = ganzOder(b, art === 'summe' ? 'sum' : 'prod');
    if (lo > hi) throw fehler('Argument', 'Die untere Grenze ist grösser als die obere (S. 70).');
    if (hi - lo > 10000n) throw fehler('Overflow', 'Zu viele Glieder.');
    let s = art === 'summe' ? NULL : EINS;
    for (let k = lo; k <= hi; k++) {
      const w = werte(f, { ...u, vars: { ...u.vars, x: Q(k) } });
      s = art === 'summe' ? plus(s, w) : mal(s, w);
    }
    return s;
  }
  function primfaktoren(w) {
    const n = ganzOder(w, '►Pfactor');
    if (n < 2n || n > 9999999999n) throw fehler('Domain', '►Pfactor zerlegt ganze Zahlen von 2 bis 9999999999.');
    const f = [];
    let r = n;
    for (let p = 2n; p * p <= r; p++) { let e = 0; while (r % p === 0n) { r /= p; e++; } if (e) f.push([p, e]); }
    if (r > 1n) f.push([r, 1]);
    return f;
  }
  // Umrechnen am Schluss, das Ergebnis zeigt sich anders (Wert bleibt gleich): gemischt, Primfaktoren, Grad Minuten Sekunden
  const SONDER_KONV = {
    '►n/d◄►Un/d': w => ({ ...w, zeig: 'gem' }),
    '►Pfactor': w => ({ ...w, zeig: 'pf', faktoren: primfaktoren(w) }),
    '►r∠θ': w => ({ ...w, zeig: 'polar' }),
    '►a+bi': w => ({ ...w, zeig: 'rect' }),
    '►DMS': (w, u) => ({ ...w, zeig: 'dms', grad: zahl(u.winkel === 'DEG' ? w : u.winkel === 'RAD' ? durch(mal(w, Q(180n)), PI) : mal(w, Q(9n, 10n))) }),
  };

  // ---------- Konstanten (S. 63 und 64, Werte für die Rechnung wie in der Tabelle des Handbuchs) ----------
  // [Zeichen im Display, Name im Reiter NAMES, Einheit im Reiter UNITS, Wert]
  const KONSTANTEN = [
    ['c', 'speed of light', 'm/s', '299792458'], ['g', 'gravit. accel.', 'm/s²', '9.80665'], ['h', 'Planck', 'J·s', '6.626070040E-34'],
    ['Nᴀ', 'Avogadro', '1/mol', '6.022140857E23'], ['R', 'ideal gas', 'J/(mol·K)', '8.3144598'], ['mₑ', 'electron mass', 'kg', '9.10938356E-31'],
    ['mₚ', 'proton mass', 'kg', '1.672621898E-27'], ['mₙ', 'neutron mass', 'kg', '1.674927471E-27'], ['mμ', 'muon mass', 'kg', '1.883531594E-28'],
    ['G', 'gravitation', 'm³/(kg·s²)', '6.67408E-11'], ['F', 'Faraday', 'C/mol', '96485.33289'], ['a₀', 'Bohr radius', 'm', '5.2917721067E-11'],
    ['rₑ', 'electron radius', 'm', '2.8179403227E-15'], ['k', 'Boltzmann', 'J/K', '1.38064852E-23'], ['e', 'electron charge', 'C', '1.6021766208E-19'],
    ['u', 'atomic mass', 'kg', '1.66053904E-27'], ['atm', 'std. atmosphere', 'Pa', '101325'], ['ε₀', 'permittivity', 'F/m', '8.85418781762E-12'],
    ['μ₀', 'permeability', 'N/A²', '1.256637061436E-6'], ['Cc', 'Coulomb', 'm/F', '8.987551787368E9'],
  ];
  const KONSTANTEN_WERT = Object.fromEntries(KONSTANTEN.map(([z, , , v]) => [z, /^\d+$/.test(v) ? Q(BigInt(v)) : F(Number(v))]));

  // ---------- Umrechnen (convert, S. 64 und 65) ----------
  // Faktoren: gesetzliche Definitionen (inch 2.54 cm, lb 0.45359237 kg, gal US 3.785411784 L, gal UK 4.54609 L usw.).
  // Nicht im Handbuch und darum am Gerät zu prüfen: cal (hier 4.184 J), hp (745.699872 W), LitYr, pc, mmHg.
  const hin = (a, b, f) => [[`${a}►${b}`, x => x * f], [`${b}►${a}`, x => x / f]];
  const UMRECHNUNG = [
    ['English-Metric', [...hin('in', 'cm', 2.54), ...hin('ft', 'm', 0.3048), ...hin('yd', 'm', 0.9144), ...hin('mile', 'km', 1.609344), ...hin('acre', 'm²', 4046.8564224),
      ...hin('gal US', 'L', 3.785411784), ...hin('gal UK', 'L', 4.54609), ...hin('oz', 'gm', 28.349523125), ...hin('lb', 'kg', 0.45359237)]],
    ['Temperature', [['°F►°C', x => (x - 32) * 5 / 9], ['°C►°F', x => x * 9 / 5 + 32], ['°C►K', x => x + 273.15], ['K►°C', x => x - 273.15]]],
    ['Speed and Length', [...hin('km/hr', 'm/s', 1 / 3.6), ...hin('LitYr', 'm', 9.4607304725808e15), ...hin('pc', 'm', 3.0856775814913673e16), ...hin('Ang', 'm', 1e-10)]],
    ['Pressure', [...hin('atm', 'Pa', 101325), ...hin('mmHg', 'Pa', 133.322387415)]],
    ['Power and Energy', [...hin('J', 'kWh', 1 / 3.6e6), ...hin('J', 'cal', 1 / 4.184), ...hin('hp', 'kW', 0.745699872)]],
  ];
  const UMRECHNUNG_FN = Object.fromEntries(UMRECHNUNG.flatMap(([, l]) => l));

  // ---------- Zufall (random, S. 40 und 41) ----------
  // rand: Zahl zwischen 0 und 1; eine ganze Zahl sto→ rand setzt den Startwert, dann kommt immer dieselbe Folge.
  function naechsteZufall(z) {
    z.seed = (z.seed + 0x6D2B79F5) >>> 0; // mulberry32
    let t = z.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function zufallGanz(a, b, u) {
    if (!ganz(a) || !ganz(b)) throw fehler('Domain', 'randint( braucht zwei ganze Zahlen.');
    let lo = a.n, hi = b.n;
    if (lo > hi) [lo, hi] = [hi, lo];
    return Q(lo + BigInt(Math.floor(u.zufall() * Number(hi - lo + 1n))));
  }

  // ---------- Funktionen f und g (table, S. 48 und 49) ----------
  function fktWert(name, w, u) {
    const l = u.fkt && u.fkt[name];
    if (!l || !l.length) throw fehler('Invalid Function', `${name}(x) ist noch nicht definiert: table, Add/Edit Func.`);
    if (istM(w)) throw typFehler();
    return werte(parse(kopie(l)), { ...u, vars: { ...u.vars, x: w } });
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
    if (istC(w)) return komplexErgebnis(w, modus, dez);
    if (w.zeig === 'pf') {
      const items = [], text = w.faktoren.map(([p, e]) => `${p}${e > 1 ? `^${e}` : ''}`).join('·');
      w.faktoren.forEach(([p, e], i) => { if (i) items.push({ z: '·' }); items.push(...ZEICHEN(String(p))); if (e > 1) items.push({ t: 'hoch', s: [ZEICHEN(String(e))] }); });
      return { text, items, exakt: false };
    }
    if (w.zeig === 'dms') {
      const neg = w.grad < 0, sek = Math.round(Math.abs(w.grad) * 3600 * 100) / 100;
      const d = Math.floor(sek / 3600), m = Math.floor((sek - d * 3600) / 60), s = Math.round((sek - d * 3600 - m * 60) * 100) / 100;
      const text = `${neg ? '-' : ''}${d}°${m}′${s}″`;
      return { text, items: ZEICHEN(text), exakt: false };
    }
    if (w.zeig === 'gem' && rational(w) && !ganz(w) && babs(w.n) > w.d && darstellbar(w)) {
      const g = w.n / w.d, rest = babs(w.n - g * w.d);
      const neg = w.n < 0n, gt = (neg ? '-' : '') + babs(g).toString();
      return { text: `${gt} ${rest}/${w.d}`, items: [{ t: 'gemischt', s: [ZEICHEN(gt), ZEICHEN(rest.toString()), ZEICHEN(w.d.toString())] }], exakt: true };
    }
    if (istM(w)) {
      const z = w.z.map(r => r.map(x => ergebnis(x, modus, dez)));
      const zeilen = z.map(r => `[${r.map(x => x.text).join(',')}]`).join('');
      return { text: w.vek ? zeilen : `[${zeilen}]`, items: [{ t: 'matrix', r: w.r, c: w.c, s: z.flat().map(x => x.items) }], exakt: false };
    }
    if (!dez && w.k === 'q' && modus.fix === null && modus.not === 'NORM' && darstellbar(w) && !(ganz(w) && babs(w.n) >= 10n ** 10n)) return { ...exakt(w), exakt: !ganz(w) };
    return { ...dezimal(zahl(w), modus), exakt: false };
  }
  /** Komplexes Ergebnis: a+bi oder r∠θ nach Modus, ►r∠θ und ►a+bi am Schluss gehen vor (S. 67 und 68) */
  function komplexErgebnis(w, modus, dez) {
    const polar = w.zeig === 'polar' || (w.zeig !== 'rect' && modus.komplex === 'r∠θ');
    if (polar) {
      const u = { winkel: modus.winkel };
      const r = ergebnis(FN2.abs(w), modus, dez), t = ergebnis(FN2.angle(w, null, u), modus, dez);
      return { text: `${r.text}∠${t.text}`, items: [...r.items, { z: '∠' }, ...t.items], exakt: false };
    }
    const items = [];
    let text = '';
    if (!istNull(w.re)) { const a = ergebnis(w.re, modus, dez); items.push(...a.items); text += a.text; }
    const neg = zahl(w.im) < 0, b = ergebnis(neg ? minus(w.im) : w.im, modus, dez);
    if (neg) { items.push({ z: text ? MINUS : NEG }); text += '-'; } else if (text) { items.push({ z: '+' }); text += '+'; }
    if (b.text !== '1') { items.push(...b.items); text += b.text; }
    items.push({ z: 'i' });
    return { text: `${text}i`, items, exakt: false };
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
      if (el.m) return `[${el.m}]`;
      if (el.kst) return el.kst;
      if (el.sv) return el.sv;
      if (el.liste) return el.liste;
      if (el.konv) return el.konv;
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
        case 'summe': return `Σ(x=${s[0]},${s[1]})(${s[2]})`;
        case 'produkt': return `Π(x=${s[0]},${s[1]})(${s[2]})`;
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


    '2nd 9': ['base n', 'Konstanten und Einheiten'],

    '2nd 4': ['D (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 5': ['E (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 6': ['F (Ziffer nur in HEX)', 'Konstanten und Einheiten'],
    '2nd 1': ['A (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 2': ['B (Ziffer nur in HEX)', 'Konstanten und Einheiten'], '2nd 3': ['C (Ziffer nur in HEX)', 'Konstanten und Einheiten'],
  };
  // Modus-Bildschirm (S. 2 und 3); das Modell rechnet mit Winkel, Notation und Stellen, der Rest bleibt am Gerät
  const MODUS_ZEILEN = [
    ['winkel', ['DEG', 'RAD', 'GRAD']], ['not', ['NORM', 'SCI', 'ENG']], ['fix', ['FLOAT', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']],
    ['komplex', ['REAL', 'a+bi', 'r∠θ']], ['basis', ['DEC', 'HEX', 'BIN', 'OCT']], ['druck', ['MATHPRINT', 'CLASSIC']],
  ];
  const MODUS_NACHGEBAUT = new Set(['winkel', 'not', 'fix', 'komplex']);

  function neu() {
    return {
      modus: { winkel: 'DEG', not: 'NORM', fix: null, komplex: 'REAL', basis: 'DEC', druck: 'MATHPRINT' },
      zweit: false, an: true, schirm: { art: 'home' }, ed: neuEditor(), verlauf: [], ans: null,
      vars: Object.fromEntries(VARS.map(v => [v, NULL])), mt: null, hinweis: null,
      fkt: { f: null, g: null }, tab: null, kontrast: 0,
      listen: { L1: [], L2: [], L3: [] }, formel: { L1: null, L2: null, L3: null }, stat: null,
      mat: { A: null, B: null, C: null }, vek: { u: null, v: null, w: null }, ansM: null, seed: Math.floor(Math.random() * 2 ** 31),
    };
  }

  /** Eine Zeile auswerten (Home oder Feld eines Lösers) */
  function rechneZeile(z, l) {
    AKTIV.komplex = z.modus.komplex;
    const u = { stat: z.stat, listen: z.listen, vars: z.vars, ans: z.ans, winkel: z.modus.winkel, mat: z.mat, vek: z.vek, fkt: z.fkt, ansM: z.ansM, zufall: () => naechsteZufall(z) };
    const s = l.findIndex(el => el.z === '→');
    if (s >= 0) {
      const rest = l.slice(s + 1);
      if (rest.length === 1 && rest[0].z === 'rand') {
        // Startwert für rand (S. 41): ganze Zahl ab 0
        const w = werte(parse(l.slice(0, s)), u);
        if (!ganz(w) || w.n < 0n) throw fehler('Domain', 'Der Startwert für rand ist eine ganze Zahl ab 0.');
        z.seed = Number(w.n % 4294967296n);
        return w;
      }
      if (rest.length !== 1 || !VARS.includes(rest[0].z)) throw fehler('Syntax', 'Nach sto→ muss genau eine Variable stehen.');
      const w = werte(parse(l.slice(0, s)), u);
      if (istM(w)) throw typFehler();
      z.vars[rest[0].z] = w;
      return w;
    }
    return werte(parse(l), u);
  }

  function fehlerZeigen(z, e, zurueck) {
    if (e instanceof NichtNachgebaut) { z.hinweis = { text: `${e.name2}: kommt bald.`, abschnitt: e.abschnitt, bald: true }; return; }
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
      if (istM(w)) z.ansM = w;
      z.verlauf.push({ ein, w, dez: false, modus: { ...z.modus }, ...(z.ed.opN ? { opN: z.ed.opN } : {}) });
      if (z.verlauf.length > 20) z.verlauf.shift();
      z.ed = neuEditor();
    } catch (e) { fehlerZeigen(z, e, 'home'); }
  }

  // ---------- Gespeicherte Operation (set op, op, S. 42 und 43) ----------
  function opSetzenTaste(z, id, zweit) {
    const s = z.schirm;
    if (s.gesetzt) { z.schirm = { art: 'home' }; return z; } // «Press any key to continue»
    if (!zweit && id === 'clear') {
      // «If a stored op is present, press clear to clear it»
      if (!leer(s.ed)) { s.ed = neuEditor(); z.op = null; } else z.schirm = { art: 'home' };
      return z;
    }
    if (zweit && ['math', 'sto', 'var', 'cos', 'tan', 'sin', 'ee', 'prb', '8', 'kla', 'pi', 'data', 'table', 'mal', 'klz'].includes(id)) return z;
    return editTaste(z, s.ed, id, zweit, () => {
      if (leer(s.ed)) { z.op = null; z.schirm = { art: 'home' }; return; }
      z.op = kopie(s.ed.wurzel);
      s.gesetzt = true;
    });
  }
  /** op: gespeicherte Operation an die Eingabe oder an ans hängen und gleich rechnen (Aufgabe S. 43 ohne enter) */
  function opAnwenden(z) {
    if (!z.op) { fehlerZeigen(z, fehler('Operation is not defined.', 'Zuerst mit 2nd set op eine Operation speichern.'), 'home'); return; }
    const v = z.verlauf[z.verlauf.length - 1];
    let n = 1;
    if (leer(z.ed)) {
      if (!z.ans) { fehlerZeigen(z, fehler('Syntax', 'Vor op fehlt eine Zahl.'), 'home'); return; }
      // op direkt auf ein op-Ergebnis: Zähler n eins weiter
      if (v && v.opN) n = v.opN + 1;
      z.ed = neuEditor([{ z: 'ans' }]);
    }
    z.ed = neuEditor([...kopie(z.ed.wurzel), ...kopie(z.op)]);
    z.ed.opN = n;
    enterHome(z);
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
  /** Menü mit Reitern (Pfeil links und rechts wechseln), wie 2nd matrix: NAMES, MATH, EDIT (S. 50 und 51) */
  const reiterMenue = (reiter, zurueck) => ({ ...menue(reiter[0].titel, reiter[0].eintraege, reiter[0].aktion, zurueck), reiter, tab: 0 });
  const dimText = m => (m ? `${m.r}×${m.c}` : '');
  const matrixMenue = z => reiterMenue([
    { titel: 'NAMES', aktion: 'matName', eintraege: [...MAT_NAMEN.map(n => `[${n}] ${dimText(z.mat[n])}`.trim()), `[Ans] ${dimText(z.ansM)}`.trim(), '[I2]', '[I3]'] },
    { titel: 'MATH', aktion: 'matMath', eintraege: ['Determinant', 'ᵀ Transpose', 'Inverse', 'ref', 'rref'] },
    { titel: 'EDIT', aktion: 'matEdit', eintraege: MAT_NAMEN.map(n => `[${n}] ${dimText(z.mat[n])}`.trim()) },
  ], { art: 'home' });
  // math (S. 18 bis 23): Reiter MATH, NUM, DMS, R►P
  const MATH_MENUE = [
    ['MATH', [['►n/d◄►Un/d', { konv: '►n/d◄►Un/d' }], ['lcm(', { f: 'lcm(' }], ['gcd(', { f: 'gcd(' }], ['►Pfactor', { konv: '►Pfactor' }], ['sum(', { t: 'summe' }], ['prod(', { t: 'produkt' }], ['nDeriv(', { t: 'ddx' }], ['fnInt(', { t: 'int' }]]],
    ['NUM', ['abs(', 'round(', 'iPart(', 'fPart(', 'int(', 'min(', 'max(', 'mod('].map(f => [f, { f }])],
    ['DMS', [['°', { z: '°' }], ['′', { z: '′' }], ['″', { z: '″' }], ['ʳ', { z: 'ʳ' }], ['ᵍ', { z: 'ᵍ' }], ['►DMS', { konv: '►DMS' }]]],
    ['R►P', ['P►Rx(', 'P►Ry(', 'R►Pr(', 'R►Pθ('].map(f => [f, { f }])],
  ];
  const mathMenue = () => ({ ...reiterMenue(MATH_MENUE.map(([titel, l], k) => ({ titel, aktion: 'math', eintraege: l.map(x => x[0]), k })), { art: 'home' }) });
  const KOMPLEX_MENUE = [['∠', { z: '∠' }], ['polar angle', { f: 'angle(' }], ['magnitude', { f: 'abs(' }], ['►r∠θ', { konv: '►r∠θ' }], ['►a+bi', { konv: '►a+bi' }],
    ['conjugate', { f: 'conj(' }], ['real', { f: 'real(' }], ['imaginary', { f: 'imag(' }]];
  const MAT_MATH = [{ f: 'det(' }, { z: 'ᵀ' }, { z: '⁻¹' }, { f: 'ref(' }, { f: 'rref(' }];
  const vektorMenue = z => reiterMenue([
    { titel: 'NAMES', aktion: 'vekName', eintraege: [...VEK_NAMEN.map(n => `[${n}] ${z.vek[n] ? `dim=${z.vek[n].c}` : ''}`.trim()), `[Ans] ${z.ansM ? (z.ansM.vek ? `dim=${z.ansM.c}` : dimText(z.ansM)) : ''}`.trim()] },
    { titel: 'MATH', aktion: 'vekMath', eintraege: ['DotProduct', 'CrossProduct', 'norm'] },
    { titel: 'EDIT', aktion: 'vekEdit', eintraege: VEK_NAMEN.map(n => `[${n}] ${z.vek[n] ? `dim=${z.vek[n].c}` : ''}`.trim()) },
  ], { art: 'home' });
  const konstMenue = () => reiterMenue([
    { titel: 'NAMES', aktion: 'konst', eintraege: KONSTANTEN.map(([zch, n]) => `${zch} ${n}`) },
    { titel: 'UNITS', aktion: 'konst', eintraege: KONSTANTEN.map(([zch, , e]) => `${zch} ${e}`) },
  ], { art: 'home' });
  const MENUE_AKTION = {
    recall: (z, i) => { const v = VARS[i]; setze(z.ed, { w: z.vars[v], txt: ergebnis(z.vars[v], z.modus).text }); z.schirm = { art: 'home' }; },
    clearvar: (z, i) => { if (i === 0) for (const v of VARS) z.vars[v] = NULL; z.schirm = { art: 'home' }; },
    reset: (z, i) => { if (i === 1) Object.assign(z, neu()); else z.schirm = { art: 'home' }; },
    poly: (z, i) => polyStart(z, i + 2),
    sys: (z, i) => sysStart(z, i + 2),
    matName: (z, i) => { setze(z.ed, { m: [...MAT_NAMEN, 'Ans', 'I2', 'I3'][i] }); z.schirm = { art: 'home' }; },
    matMath: (z, i) => { setze(z.ed, kopie(MAT_MATH[i])); z.schirm = { art: 'home' }; },
    matEdit: (z, i) => matDimStart(z, MAT_NAMEN[i]),
    vekName: (z, i) => { setze(z.ed, { m: [...VEK_NAMEN, 'Ans'][i] }); z.schirm = { art: 'home' }; },
    vekMath: (z, i) => { setze(z.ed, { f: ['DotP(', 'CrossP(', 'norm('][i] }); z.schirm = { art: 'home' }; },
    vekEdit: (z, i) => matDimStart(z, VEK_NAMEN[i]),
    daten: datenMenueWahl,
    statMenue: statMenueWahl,
    statVar: (z, i) => {
      const [n] = z.stat.werte[i];
      setze(z.ed, n.endsWith('(') ? { f: n } : { sv: n });
      z.schirm = { art: 'home' };
    },
    distrZurueck: z => { z.schirm = z.schirm.alt; },
    zurueckDaten: z => { z.schirm = z.schirm.zurueck || { art: 'home' }; },
    listeEin: (z, i) => {
      const ziel = z.schirm.zurueck;
      const ed = ziel.art === 'assist' ? ziel.zeilen[ziel.zeile].ed : ziel.ed;
      setze(ed, { liste: LISTEN[i] });
      z.schirm = ziel;
    },
    komplex: (z, i) => { setze(z.ed, kopie(KOMPLEX_MENUE[i][1])); z.schirm = { art: 'home' }; },
    math: (z, i) => { setze(z.ed, kopie(MATH_MENUE[z.schirm.tab][1][i][1])); z.schirm = { art: 'home' }; },
    tabelle: (z, i) => {
      if (i === 0) { tabFktStart(z); return; }
      setze(z.ed, { f: i === 1 ? 'f(' : 'g(' }); z.schirm = { art: 'home' };
    },
    zufall: (z, i) => { setze(z.ed, i === 0 ? { z: 'rand' } : { f: 'randint(' }); z.schirm = { art: 'home' }; },
    konst: (z, i) => { setze(z.ed, { kst: KONSTANTEN[i][0] }); z.schirm = { art: 'home' }; },
    konvKat: (z, i) => { z.schirm = { ...menue(UMRECHNUNG[i][0], UMRECHNUNG[i][1].map(x => x[0]), 'konv', z.schirm), kat: i }; },
    konv: (z, i) => { setze(z.ed, { konv: UMRECHNUNG[z.schirm.kat][1][i][0] }); z.schirm = { art: 'home' }; },
  };

  // ---------- Wertetabelle (table, S. 48 und 49) ----------
  // Add/Edit Func: f(x)= und g(x)=, enter; dann Start, Step, Auto oder Ask-x, OK; dann die Tabelle mit x, f(x), g(x).
  const zuEd = (z, l) => neuEditor(l ? kopie(l) : []);
  function tabFktStart(z) {
    z.schirm = { art: 'tabFkt', felder: [zuEd(z, z.fkt.f), zuEd(z, z.fkt.g)], fokus: 0 };
  }
  function tabFktTaste(z, id, zweit) {
    const s = z.schirm, ed = s.felder[s.fokus];
    if (!zweit && (id === 'oben' || id === 'unten') && !ed.pfad.length) { s.fokus = id === 'oben' ? 0 : 1; return z; }
    if (!zweit && id === 'clear' && leer(ed)) { z.schirm = { art: 'home' }; return z; }
    if (zweit && id !== 'delete' && !ZWEIT[id]) return z; // Menüs gehen hier nicht
    return editTaste(z, ed, id, zweit, () => {
      z.fkt.f = s.felder[0].wurzel.length ? kopie(s.felder[0].wurzel) : null;
      z.fkt.g = s.felder[1].wurzel.length ? kopie(s.felder[1].wurzel) : null;
      if (!z.fkt.f && !z.fkt.g) { fehlerZeigen(z, fehler('Invalid Function', 'Zuerst f(x) oder g(x) eingeben.'), 'tabFkt'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; return; }
      const t = z.tab || { start: [{ z: '0' }], step: [{ z: '1' }], auto: true };
      z.schirm = { art: 'tabSetup', felder: [neuEditor(kopie(t.start)), neuEditor(kopie(t.step))], auto: t.auto, spalte: t.auto ? 0 : 1, zeile: 0 };
    });
  }
  function tabSetupTaste(z, id, zweit) {
    const s = z.schirm;
    if (!zweit && id === 'oben') { s.zeile = Math.max(0, s.zeile - 1); return z; }
    if (!zweit && id === 'unten') { s.zeile = Math.min(3, s.zeile + 1); return z; }
    if (s.zeile === 2) {
      if (id === 'links' || id === 'rechts') s.spalte = id === 'links' ? 0 : 1;
      else if (id === 'enter') { s.auto = s.spalte === 0; s.zeile = 3; } else if (id === 'clear') z.schirm = { art: 'home' };
      return z;
    }
    if (s.zeile === 3) {
      if (id === 'enter') tabelleStart(z);
      else if (id === 'clear') z.schirm = { art: 'home' };
      return z;
    }
    const ed = s.felder[s.zeile];
    if (!zweit && id === 'clear' && leer(ed)) { z.schirm = { art: 'home' }; return z; }
    return editTaste(z, ed, id, zweit, () => { s.zeile++; });
  }
  function tabelleStart(z) {
    const s = z.schirm;
    let start, step;
    try { start = feldWert(z, s.felder[0]); step = feldWert(z, s.felder[1]); if (istM(start) || istM(step)) throw typFehler(); zahl(start); zahl(step); } catch (e) {
      fehlerZeigen(z, e, 'tabSetup'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; return;
    }
    if (istNull(step) && s.auto) { fehlerZeigen(z, fehler('Step size must not be 0.', 'Die Schrittweite darf nicht 0 sein.'), 'tabSetup'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; return; }
    z.tab = { start: kopie(s.felder[0].wurzel), step: kopie(s.felder[1].wurzel), auto: s.auto };
    // Ask-x: drei Zeilen, x selbst eingeben (S. 48)
    z.schirm = { art: 'tabelle', start, step, auto: s.auto, oben: 0, zeile: 0, xs: [null, null, null], ed: s.auto ? null : neuEditor() };
  }
  /** Ein Wert der Tabelle: Text für eine schmale Spalte (Annahme: höchstens 7 Zeichen, sonst gerundet) */
  function zelle(z, w) {
    if (!w) return '';
    const t = ergebnis(w, z.modus).text;
    if (t.length <= 7) return t;
    const v = zahl(w);
    if (Math.abs(v) < 1e7 && Math.abs(v) >= 1e-3) for (let p = 7; p >= 1; p--) { const k = Number(v.toPrecision(p)).toString(); if (k.length <= 7) return k; }
    for (let d = 5; d >= 0; d--) { const e = v.toExponential(d).replace('e+', 'E').replace('e', 'E'); if (e.length <= 7) return e; }
    return t.slice(0, 7);
  }
  function tabX(z, s, i) {
    if (!s.auto) return s.xs[i];
    return plus(s.start, mal(Q(BigInt(s.oben + i)), s.step));
  }
  function tabWert(z, name, x) {
    if (!x || !z.fkt[name]) return '';
    const u = { stat: z.stat, listen: z.listen, vars: z.vars, ans: z.ans, winkel: z.modus.winkel, mat: z.mat, vek: z.vek, ansM: z.ansM, fkt: z.fkt, zufall: () => naechsteZufall(z) };
    try { return zelle(z, fktWert(name, x, u)); } catch (e) { if (e instanceof RechenFehler) return 'undef'; throw e; }
  }
  function tabelleTaste(z, id, zweit) {
    const s = z.schirm;
    if (id === 'table' && !zweit) { tabFktStart(z); return z; } // table nochmals: Funktionen und Setup bearbeiten (S. 48)
    if (id === 'clear' && (!s.ed || leer(s.ed))) { z.schirm = { art: 'home' }; return z; }
    if (id === 'oben') { if (s.zeile > 0) s.zeile--; else if (s.auto) s.oben--; if (s.ed) s.ed = neuEditor(); return z; }
    if (id === 'unten') { if (s.zeile < 2) s.zeile++; else if (s.auto) s.oben++; if (s.ed) s.ed = neuEditor(); return z; }
    if (s.auto) return z;
    return editTaste(z, s.ed, id, zweit, () => {
      try { const w = feldWert(z, s.ed); if (istM(w)) throw typFehler(); zahl(w); s.xs[s.zeile] = w; s.ed = neuEditor(); if (s.zeile < 2) s.zeile++; } catch (e) {
        fehlerZeigen(z, e, 'tabelle'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s;
      }
    });
  }

  // ---------- Ausdruck auswerten (expr-eval, S. 62) ----------
  // Expr= eingeben, enter fragt nach jeder Variablen (gespeicherter Wert steht schon da), am Schluss das Ergebnis.
  function exprStart(z) {
    const ed = neuEditor(leer(z.ed) ? [] : kopie(z.ed.wurzel));
    ed.pos = ed.wurzel.length;
    z.schirm = { art: 'expr', ed };
  }
  function exprTaste(z, id, zweit) {
    const s = z.schirm;
    if (s.vs) {
      // Werte der Variablen
      if (!zweit && id === 'clear' && leer(s.felder[s.fokus])) { z.schirm = { art: 'expr', ed: s.ed }; return z; }
      return editTaste(z, s.felder[s.fokus], id, zweit, () => {
        try { const w = feldWert(z, s.felder[s.fokus]); if (istM(w)) throw typFehler(); s.werte[s.vs[s.fokus]] = w; } catch (e) { fehlerZeigen(z, e, 'expr'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; return; }
        if (s.fokus < s.vs.length - 1) { s.fokus++; return; }
        exprRechnen(z, s.ed, s.werte);
      });
    }
    if (s.erg) { if (id === 'enter' || id === 'clear') z.schirm = { art: 'expr', ed: s.ed }; return z; }
    if (!zweit && id === 'clear' && leer(s.ed)) { z.schirm = { art: 'home' }; return z; }
    return editTaste(z, s.ed, id, zweit, () => {
      if (leer(s.ed)) return;
      const vs = VARS.filter(v => variablenIn(s.ed.wurzel).has(v));
      if (!vs.length) { exprRechnen(z, s.ed, {}); return; }
      z.schirm = { art: 'expr', ed: s.ed, vs, werte: {}, fokus: 0, felder: vs.map(v => neuEditor([{ w: z.vars[v], txt: ergebnis(z.vars[v], z.modus).text }])) };
    });
  }
  function exprRechnen(z, ed, werteVars) {
    // die eingegebenen Werte landen in den Variablen (S. 62)
    Object.assign(z.vars, werteVars);
    try {
      const w = rechneZeile(z, kopie(ed.wurzel));
      z.schirm = { art: 'expr', ed, erg: w };
    } catch (e) { const zur = { art: 'expr', ed }; fehlerZeigen(z, e, 'expr'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = zur; }
  }

  // ---------- Assistent: Zeilen mit Auswahl oder Feld, am Schluss CALC (Statistik, Verteilungen, Listen) ----------
  // zeilen: { typ: 'wahl', name, opts, wert, bald? } oder { typ: 'feld', name, ed }; enter wählt und geht weiter.
  const wahl = (name, opts, wert = 0, bald = []) => ({ typ: 'wahl', name, opts, wert, bald });
  // Vorgabe als ein Wert: die erste Taste ersetzt ihn ganz (wie bei poly-solv)
  const feldZ = (name, text) => ({ typ: 'feld', name, ed: neuEditor(text ? [{ w: leseZahl(text.replace('-', '')).k === 'f' && text.startsWith('-') ? F(-Number(text.slice(1))) : text.startsWith('-') ? minus(leseZahl(text.slice(1))) : leseZahl(text), txt: text }] : []) });
  function assistent(z, titel, zeilen, aktion, mehr = {}) {
    z.schirm = { art: 'assist', titel, zeilen, zeile: 0, spalte: zeilen[0] && zeilen[0].typ === 'wahl' ? zeilen[0].wert : 0, aktion, ende: mehr.ende || 'CALC', ...mehr };
  }
  function assistTaste(z, id, zweit) {
    const s = z.schirm, n = s.zeilen.length;
    const geh = k => { s.zeile = Math.max(0, Math.min(n, k)); const zl = s.zeilen[s.zeile]; if (zl && zl.typ === 'wahl') s.spalte = zl.wert; };
    if (s.zeile === n) {
      if (zweit) return z;
      if (id === 'oben') geh(n - 1);
      else if (id === 'enter') ASSIST_AKTION[s.aktion](z, s);
      else if (id === 'clear') z.schirm = s.zurueck || { art: 'home' };
      return z;
    }
    const zl = s.zeilen[s.zeile];
    if (zl.typ === 'wahl') {
      if (zweit) return z;
      if (id === 'links') s.spalte = Math.max(0, s.spalte - 1);
      else if (id === 'rechts') s.spalte = Math.min(zl.opts.length - 1, s.spalte + 1);
      else if (id === 'enter') {
        if (zl.bald.includes(s.spalte)) { z.hinweis = { text: `${zl.opts[s.spalte]}: kommt bald.`, abschnitt: 'Wahrscheinlichkeit und Verteilungen', bald: true }; return z; }
        zl.wert = s.spalte;
        if (s.neu) s.neu(z, s); // Auswahl ändert die Zeilen (zum Beispiel SINGLE, LIST)
        geh(s.zeile + 1);
      } else if (id === 'oben') geh(s.zeile - 1);
      else if (id === 'unten') geh(s.zeile + 1);
      else if (id === 'clear') z.schirm = s.zurueck || { art: 'home' };
      return z;
    }
    const ed = zl.ed;
    if (!zweit && (id === 'oben' || id === 'unten') && !ed.pfad.length) { geh(s.zeile + (id === 'oben' ? -1 : 1)); return z; }
    if (!zweit && id === 'clear' && leer(ed)) { z.schirm = s.zurueck || { art: 'home' }; return z; }
    if (zweit && ['math', 'sto', 'var', 'cos', 'tan', 'sin', 'ee', 'prb', '8', 'kla', 'pi', 'data', 'table'].includes(id)) return z;
    if (!zweit && id === 'data' && s.listenMenue) { z.schirm = menue('LISTS', ['L1', 'L2', 'L3'], 'listeEin', s); return z; }
    return editTaste(z, ed, id, zweit, () => geh(s.zeile + 1));
  }
  /** Wert eines Felds im Assistenten; Fehler zeigen und zum Assistenten zurück */
  function assistWert(z, s, name) {
    const zl = s.zeilen.find(x => x.name === name);
    const w = feldWert(z, zl.ed);
    if (istM(w) || istC(w)) throw typFehler();
    zahl(w);
    return w;
  }
  const assistWahl = (s, name) => { const zl = s.zeilen.find(x => x.name === name); return zl ? zl.opts[zl.wert] : null; };
  function assistFehler(z, s, e) { fehlerZeigen(z, e, 'assist'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; }

  // ---------- Listen L1 bis L3 (data, S. 44 bis 47) ----------
  const LISTEN = ['L1', 'L2', 'L3'];
  function formelnRechnen(z) {
    // zweimal, falls eine Formel eine andere Formelliste braucht
    for (let k = 0; k < 2; k++) for (const L of LISTEN) {
      const f = z.formel[L];
      if (!f) continue;
      const namen = [...new Set(listenIn(f))];
      const n = Math.min(...namen.map(x => z.listen[x].length));
      const u = { vars: z.vars, ans: z.ans, winkel: z.modus.winkel, listen: z.listen, fkt: z.fkt, stat: z.stat, zufall: () => naechsteZufall(z) };
      const neu = [];
      for (let i = 0; i < Math.min(n, 50); i++) neu.push(werte(parse(kopie(f)), { ...u, listeI: i }));
      z.listen[L] = neu;
    }
  }
  function listenIn(l, out = []) { for (const el of l) { if (el.liste) out.push(el.liste); if (el.s) el.s.forEach(f => listenIn(f, out)); } return out; }
  function datenStart(z) { z.schirm = { art: 'daten', sp: 0, zei: 0, oben: 0, ed: neuEditor() }; }
  function datenSpeichern(z, s) {
    if (leer(s.ed)) return true;
    const L = LISTEN[s.sp];
    try {
      if (z.formel[L]) throw fehler('Formula', `${L} hat eine Formel; zuerst die Formel löschen (data, FORMULA).`);
      const w = feldWert(z, s.ed);
      if (istM(w) || istC(w)) throw typFehler();
      zahl(w);
      if (s.zei >= 50) throw fehler('List Dimension 1≤dim(list)≤50', 'Eine Liste hat höchstens 50 Einträge.');
      z.listen[L][s.zei] = w;
      formelnRechnen(z);
      s.ed = neuEditor();
      return true;
    } catch (e) { fehlerZeigen(z, e, 'daten'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; return false; }
  }
  function datenTaste(z, id, zweit) {
    const s = z.schirm, L = LISTEN[s.sp], laenge = () => z.listen[LISTEN[s.sp]].length;
    const zeige = () => { if (s.zei < s.oben) s.oben = s.zei; if (s.zei > s.oben + 2) s.oben = s.zei - 2; };
    if (!zweit && id === 'data') { z.schirm = { ...reiterMenue(DATEN_MENUE.map(([titel, l], k) => ({ titel, aktion: 'daten', eintraege: l, k })), s), daten: s }; return z; }
    if (!zweit && (id === 'enter' || id === 'oben' || id === 'unten')) {
      if (!datenSpeichern(z, s)) return z;
      s.zei = Math.max(0, Math.min(Math.min(laenge(), 49), s.zei + (id === 'oben' ? -1 : 1)));
      zeige();
      return z;
    }
    if (leer(s.ed) && !zweit) {
      if (id === 'links' || id === 'rechts') { s.sp = Math.max(0, Math.min(2, s.sp + (id === 'links' ? -1 : 1))); s.zei = Math.min(s.zei, laenge()); zeige(); return z; }
      if (id === 'delete') { if (s.zei < laenge() && !z.formel[L]) { z.listen[L].splice(s.zei, 1); formelnRechnen(z); } return z; }
      if (id === 'clear') { z.schirm = { art: 'home' }; return z; }
    }
    if (zweit && ['math', 'sto', 'var', 'cos', 'tan', 'sin', 'ee', 'prb', '8', 'kla', 'pi', 'data', 'table'].includes(id)) return z;
    return editTaste(z, s.ed, id, zweit, () => {});
  }
  const DATEN_MENUE = [
    ['CLR', ['Clear L1', 'Clear L2', 'Clear L3', 'Clear ALL']],
    ['FORMULA', ['Add/Edit Frmla', 'Clear L1 Frmla', 'Clear L2 Frmla', 'Clear L3 Frmla', 'Clear ALL']],
    ['OPS', ['Sort Sm-Lg...', 'Sort Lg-Sm...', 'Sequence...', 'Sum List...']],
  ];
  function datenMenueWahl(z, i) {
    const s = z.schirm, d = s.daten, tab = s.tab;
    const zurueck = () => { z.schirm = d; };
    if (tab === 0) {
      for (const L of i === 3 ? LISTEN : [LISTEN[i]]) z.listen[L] = [];
      formelnRechnen(z);
      d.zei = 0; d.oben = 0;
      return zurueck();
    }
    if (tab === 1) {
      if (i === 0) {
        const L = LISTEN[d.sp];
        z.schirm = { art: 'formel', L, ed: neuEditor(z.formel[L] ? kopie(z.formel[L]) : []), daten: d };
        return;
      }
      for (const L of i === 4 ? LISTEN : [LISTEN[i - 1]]) z.formel[L] = null;
      return zurueck();
    }
    if (i < 2) { assistent(z, i === 0 ? 'SORT Sm-Lg' : 'SORT Lg-Sm', [wahl('LIST', LISTEN, d.sp)], i === 0 ? 'sortAuf' : 'sortAb', { zurueck: d, ende: 'SORT' }); return; }
    if (i === 2) { assistent(z, 'SEQUENCE', [wahl('LIST', LISTEN, d.sp), feldZ('Expr=', ''), feldZ('Start=', '1'), feldZ('End=', '10'), feldZ('Step=', '1')], 'folge', { zurueck: d, ende: 'FILL' }); return; }
    assistent(z, 'SUM LIST', [wahl('LIST', LISTEN, d.sp), wahl('STORE', ['NONE', ...VARS])], 'summeListe', { zurueck: d });
  }
  function formelTaste(z, id, zweit) {
    const s = z.schirm;
    if (!zweit && id === 'data') { z.schirm = menue('LISTS', LISTEN, 'listeEin', s); return z; }
    if (!zweit && id === 'clear' && leer(s.ed)) { z.schirm = s.daten; return z; }
    if (zweit && ['math', 'sto', 'var', 'cos', 'tan', 'sin', 'ee', 'prb', '8', 'kla', 'pi', 'data', 'table'].includes(id)) return z;
    return editTaste(z, s.ed, id, zweit, () => {
      const f = kopie(s.ed.wurzel);
      const namen = listenIn(f);
      try {
        // Formel braucht eine Liste und darf sich nicht selbst nennen (S. 44 und 71)
        if (!namen.length) throw fehler('Formula', 'Die Formel braucht eine Liste L1, L2 oder L3 (data drücken).');
        if (namen.includes(s.L)) throw fehler('Formula', `Die Formel für ${s.L} darf ${s.L} nicht enthalten.`);
        const alt = z.formel[s.L];
        z.formel[s.L] = f.length ? f : null;
        try { formelnRechnen(z); } catch (e) { z.formel[s.L] = alt; formelnRechnen(z); throw e; }
        z.schirm = s.daten;
      } catch (e) { fehlerZeigen(z, e, 'formel'); if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = s; }
    });
  }

  // ---------- Statistik (2nd data, STAT-REG, S. 30 bis 39) ----------
  const REGRESSIONEN = ['LinReg ax+b', 'PropReg ax', 'RecipReg a/x+b', 'QuadraticReg', 'CubicReg', 'LnReg a+blnx', 'PwrReg ax^b', 'ExpReg ab^x', 'expReg ae^(bx)'];
  const STAT_EINTRAEGE = ['StatVars', '1-VAR STATS', '2-VAR STATS', ...REGRESSIONEN];
  const DISTR_EINTRAEGE = ['Normalpdf', 'Normalcdf', 'invNormal', 'Binomialpdf', 'Binomialcdf', 'Poissonpdf', 'Poissoncdf'];
  function statMenueWahl(z, i) {
    if (z.schirm.tab === 1) return distrStart(z, i);
    if (i === 0) {
      if (!z.stat) { fehlerZeigen(z, fehler('Calculate 1-Var,2-Var Stat or a regression.', 'Zuerst 1-VAR STATS, 2-VAR STATS oder eine Regression rechnen.'), 'home'); return; }
      return statVarsZeigen(z);
    }
    const frq = wahl('FRQ', ['ONE', ...LISTEN]);
    if (i === 1) return assistent(z, '1-VAR STATS', [wahl('DATA', LISTEN), frq], 'stat1');
    const zeilen = [wahl('xDATA', LISTEN), wahl('yDATA', LISTEN, 1), frq];
    if (i === 2) return assistent(z, '2-VAR STATS', zeilen, 'stat2');
    return assistent(z, REGRESSIONEN[i - 3], [...zeilen, wahl('RegEQ', ['NONE', 'f(x)', 'g(x)'])], 'reg', { reg: i - 3 });
  }
  /** Daten und Häufigkeiten aus den Listen; Fehler wie am Gerät */
  function statDaten(z, s, namen) {
    const ls = namen.map(n => z.listen[assistWahl(s, n)]);
    const f = assistWahl(s, 'FRQ');
    const frq = f === 'ONE' ? null : z.listen[f];
    const n = ls[0].length;
    if (!n) throw fehler('Statistics', 'Die Liste ist leer: zuerst Werte mit data eingeben.');
    if (ls.some(l => l.length !== n) || (frq && frq.length !== n)) throw fehler('Dimension mismatch', 'Die Listen sind nicht gleich lang.');
    const w = frq ? frq.map(zahl) : Array(n).fill(1);
    if (w.some(x => x < 0)) throw fehler('Frequency: Enter FREQ≥0', 'Eine Häufigkeit ist negativ.');
    return { xs: ls[0].map(zahl), ys: ls[1] ? ls[1].map(zahl) : null, w, ganzeH: w.every(Number.isInteger) };
  }
  const summe = a => a.reduce((x, y) => x + y, 0);
  function kennzahlen(xs, w) {
    const n = summe(w), sx = summe(xs.map((x, i) => x * w[i])), sxx = summe(xs.map((x, i) => x * x * w[i]));
    const m = sx / n, q = Math.max(0, sxx - n * m * m);
    return { n, m, sx, sxx, S: n > 1 ? Math.sqrt(q / (n - 1)) : NaN, sig: Math.sqrt(q / n) };
  }
  /** Median und Quartile wie bei TI: Hälften ohne den Median bei ungerader Anzahl */
  function quartile(xs, w) {
    const a = [];
    xs.forEach((x, i) => { for (let k = 0; k < w[i]; k++) a.push(x); });
    a.sort((p, q) => p - q);
    const med = l => (l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2);
    const h = Math.floor(a.length / 2);
    if (a.length < 2) return [a[0], a[0], a[0]];
    return [med(a.slice(0, h)), med(a), med(a.slice(a.length - h))];
  }
  const Wf = v => (Number.isFinite(v) ? F(Math.abs(v) < 1e-14 ? 0 : v) : null);
  /** Linearer Fit y = a x + b mit Gewichten; r aus den (eventuell umgeformten) Daten */
  function linFit(xs, ys, w) {
    const n = summe(w), mx = summe(xs.map((x, i) => x * w[i])) / n, my = summe(ys.map((y, i) => y * w[i])) / n;
    const sxx = summe(xs.map((x, i) => (x - mx) ** 2 * w[i])), syy = summe(ys.map((y, i) => (y - my) ** 2 * w[i])), sxy = summe(xs.map((x, i) => (x - mx) * (ys[i] - my) * w[i]));
    if (sxx === 0) throw fehler('Statistics', 'Alle x-Werte sind gleich, die Gerade ist nicht festgelegt.');
    const a = sxy / sxx;
    return { a, b: my - a * mx, r: syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy) };
  }
  /** Polynom vom Grad g mit kleinsten Quadraten (Normalgleichungen, Gauss) */
  function polyFit(xs, ys, w, g) {
    const m = g + 1, A = Array.from({ length: m }, () => Array(m + 1).fill(0));
    xs.forEach((x, k) => { for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] += w[k] * x ** (2 * g - i - j); A[i][m] += w[k] * ys[k] * x ** (g - i); } });
    for (let c = 0; c < m; c++) {
      let p = c; for (let i = c + 1; i < m; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
      [A[c], A[p]] = [A[p], A[c]];
      if (Math.abs(A[c][c]) < 1e-300) throw fehler('Statistics', 'Zu wenige verschiedene x-Werte für dieses Polynom.');
      for (let i = 0; i < m; i++) if (i !== c) { const f = A[i][c] / A[c][c]; for (let j = c; j <= m; j++) A[i][j] -= f * A[c][j]; }
    }
    const k = A.map((r, i) => r[m] / r[i]);
    const my = summe(ys.map((y, i) => y * w[i])) / summe(w);
    const yh = x => k.reduce((s, c, i) => s + c * x ** (g - i), 0);
    const ssr = summe(ys.map((y, i) => (y - yh(xs[i])) ** 2 * w[i])), sst = summe(ys.map((y, i) => (y - my) ** 2 * w[i]));
    return { k, R2: sst === 0 ? NaN : 1 - ssr / sst };
  }
  function statRechnen(z, s, art) {
    let d;
    try { d = statDaten(z, s, art === 'stat1' ? ['DATA'] : ['xDATA', 'yDATA']); } catch (e) { return assistFehler(z, s, e); }
    const werte1 = [];
    const kx = kennzahlen(d.xs, d.w);
    const S = v => (d.ganzeH ? Wf(v) : null); // Sx bei Häufigkeiten mit Komma: Error (S. 34)
    if (art === 'stat1') {
      const q = d.ganzeH ? quartile(d.xs, d.w) : [NaN, NaN, NaN];
      werte1.push(['n', Wf(kx.n)], ['x̄', Wf(kx.m)], ['Sx', S(kx.S)], ['σx', Wf(kx.sig)], ['Σx', Wf(kx.sx)], ['Σx²', Wf(kx.sxx)],
        ['minX', Wf(Math.min(...d.xs))], ['Q1', Wf(q[0])], ['Med', Wf(q[1])], ['Q3', Wf(q[2])], ['maxX', Wf(Math.max(...d.xs))]);
      z.stat = { titel: '1-Var Stats', werte: werte1 };
      return statVarsZeigen(z);
    }
    const ky = kennzahlen(d.ys, d.w);
    const sxy = summe(d.xs.map((x, i) => x * d.ys[i] * d.w[i]));
    const kopf = [['n', Wf(kx.n)], ['x̄', Wf(kx.m)], ['Sx', S(kx.S)], ['σx', Wf(kx.sig)], ['ȳ', Wf(ky.m)], ['Sy', S(ky.S)], ['σy', Wf(ky.sig)],
      ['Σx', Wf(kx.sx)], ['Σx²', Wf(kx.sxx)], ['Σy', Wf(ky.sx)], ['Σy²', Wf(ky.sxx)], ['Σxy', Wf(sxy)]];
    const schluss = [['minX', Wf(Math.min(...d.xs))], ['maxX', Wf(Math.max(...d.xs))], ['minY', Wf(Math.min(...d.ys))], ['maxY', Wf(Math.max(...d.ys))]];
    let mitte, titel = '2-Var Stats', gl = null;
    try {
      if (art === 'stat2' || s.reg === 0) {
        const f = linFit(d.xs, d.ys, d.w);
        mitte = [['a', Wf(f.a)], ['b', Wf(f.b)], ['r²', Wf(f.r * f.r)], ['r', Wf(f.r)], ['x′(', null], ['y′(', null]];
        if (art === 'reg') { titel = REGRESSIONEN[0]; gl = ['ax+b', f.a, f.b]; }
      } else {
        const r = s.reg;
        titel = REGRESSIONEN[r];
        const pos = (l, was) => { if (l.some(v => v <= 0)) throw fehler('Domain', `${was} müssen für ${REGRESSIONEN[r]} grösser als 0 sein.`); return l; };
        if (r === 1) {
          const sxx = summe(d.xs.map((x, i) => x * x * d.w[i]));
          if (sxx === 0) throw fehler('Statistics', 'Alle x-Werte sind 0.');
          const a = sxy / sxx; mitte = [['a', Wf(a)]]; gl = ['ax', a];
        } else if (r === 3 || r === 4) {
          const g = r === 3 ? 2 : 3;
          if (d.xs.length < g + 1) throw fehler('Statistics', `${REGRESSIONEN[r]} braucht mindestens ${g + 1} Punkte.`);
          const f = polyFit(d.xs, d.ys, d.w, g);
          mitte = [...f.k.map((c, i) => ['abcd'[i], Wf(c)]), ['R²', Wf(f.R2)]]; gl = [g === 2 ? 'ax²+bx+c' : 'ax³+bx²+cx+d', ...f.k];
        } else {
          // umgeformte Daten, dann linear (S. 31)
          const T = {
            2: () => [d.xs.map(x => { if (x === 0) throw fehler('Division by 0'); return 1 / x; }), d.ys, f => [f.a, f.b], 'a/x+b'],
            5: () => [pos(d.xs, 'Die x-Werte').map(Math.log), d.ys, f => [f.b, f.a], 'a+blnx'],
            6: () => [pos(d.xs, 'Die x-Werte').map(Math.log), pos(d.ys, 'Die y-Werte').map(Math.log), f => [Math.exp(f.b), f.a], 'ax^b'],
            7: () => [d.xs, pos(d.ys, 'Die y-Werte').map(Math.log), f => [Math.exp(f.b), Math.exp(f.a)], 'ab^x'],
            8: () => [d.xs, pos(d.ys, 'Die y-Werte').map(Math.log), f => [Math.exp(f.b), f.a], 'ae^(bx)'],
          }[r]();
          const f = linFit(T[0], T[1], d.w);
          const [a, b] = T[2](f);
          mitte = [['a', Wf(a)], ['b', Wf(b)], ['r²', Wf(f.r * f.r)], ['r', Wf(f.r)]]; gl = [T[3], a, b];
        }
      }
    } catch (e) { return assistFehler(z, s, e); }
    z.stat = { titel, werte: [...kopf, ...mitte, ...schluss], lin: art === 'stat2' || s.reg === 0 };
    // Regressionsgleichung in f(x) oder g(x) speichern (S. 30, RegEQ)
    const ziel = assistWahl(s, 'RegEQ');
    if (gl && ziel && ziel !== 'NONE') z.fkt[ziel[0]] = regGleichung(gl, z);
    return statVarsZeigen(z);
  }
  /** Gleichung der Regression als Eingabe für f(x) oder g(x), Koeffizienten in voller Genauigkeit */
  function regGleichung([form, ...k], z) {
    const W = v => ({ w: F(v), txt: ergebnis(F(v), { ...z.modus, fix: null, not: 'NORM' }).text });
    const x = { z: 'x' };
    switch (form) {
      case 'ax+b': return [W(k[0]), x, { z: '+' }, W(k[1])];
      case 'ax': return [W(k[0]), x];
      case 'a/x+b': return [{ t: 'bruch', s: [[W(k[0])], [x]] }, { z: '+' }, W(k[1])];
      case 'ax²+bx+c': return [W(k[0]), x, { z: '²' }, { z: '+' }, W(k[1]), x, { z: '+' }, W(k[2])];
      case 'ax³+bx²+cx+d': return [W(k[0]), x, { t: 'hoch', s: [[{ z: '3' }]] }, { z: '+' }, W(k[1]), x, { z: '²' }, { z: '+' }, W(k[2]), x, { z: '+' }, W(k[3])];
      case 'a+blnx': return [W(k[0]), { z: '+' }, W(k[1]), { f: 'ln(' }, x, { z: ')' }];
      case 'ax^b': return [W(k[0]), x, { t: 'hoch', s: [[W(k[1])]] }];
      case 'ab^x': return [W(k[0]), { z: '×' }, W(k[1]), { t: 'hoch', s: [[x]] }];
      default: return [W(k[0]), { t: 'epot', s: [[W(k[1]), x]] }];
    }
  }
  function statVarsZeigen(z) {
    const st = z.stat;
    z.schirm = { ...menue(st.titel, st.werte.map(([n, w]) => (n.endsWith('(') ? n : `${n}=${w ? ergebnis(w, z.modus).text : 'Error'}`)), 'statVar', { art: 'home' }) };
  }
  function statVar(name, u) {
    if (!u.stat) throw fehler('Calculate 1-Var,2-Var Stat or a regression.', 'Zuerst 1-VAR STATS, 2-VAR STATS oder eine Regression rechnen.');
    const e = u.stat.werte.find(([n]) => n === name);
    if (!e) throw fehler('Statistics', `${name} gehört nicht zur letzten Rechnung (${u.stat.titel}).`);
    if (!e[1]) throw fehler('Statistics', `${name} ist bei dieser Rechnung nicht festgelegt.`);
    return e[1];
  }
  /** x′( und y′( mit a und b der Geraden (S. 32) */
  function schaetzung(f, w, u) {
    if (!u.stat || !u.stat.lin) throw fehler('Statistics', 'x′( und y′( brauchen 2-VAR STATS oder LinReg ax+b.');
    const a = statVar('a', u), b = statVar('b', u);
    return f === 'y′' ? plus(mal(a, w), b) : durch(plus(w, minus(b)), a);
  }

  // ---------- Verteilungen (2nd data, DISTR, S. 31 und 32) ----------
  const SQ2 = Math.SQRT2;
  function erfReihe(x) { // erf für |x| < 3: Reihe mit positiven Gliedern
    let t = x, s = x;
    for (let n = 1; n < 200; n++) { t *= 2 * x * x / (2 * n + 1); s += t; if (Math.abs(t) < 1e-17 * Math.abs(s)) break; }
    return 2 / Math.sqrt(Math.PI) * Math.exp(-x * x) * s;
  }
  function erfc(x) {
    if (x < 0) return 2 - erfc(-x);
    if (x < 3) return 1 - erfReihe(x);
    // Kettenbruch (Lentz) für den Rand
    let f = x, C = x, D = 0;
    for (let n = 1; n < 300; n++) {
      const a = n / 2;
      D = x + a * D; D = D === 0 ? 1e-300 : 1 / D;
      C = x + a / C; if (C === 0) C = 1e-300;
      const d = C * D; f *= d;
      if (Math.abs(d - 1) < 1e-16) break;
    }
    return Math.exp(-x * x) / Math.sqrt(Math.PI) / f;
  }
  const Phi = x => 0.5 * erfc(-x / SQ2);
  function invPhi(p) {
    // rechte Hälfte spiegeln: Phi nahe 1 verliert sonst Stellen (Hinweis Nachprüfung PR 151)
    if (p > 0.5) return -invPhi(1 - p);
    // Startwert nach Acklam, dann Newton mit Phi
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    let x;
    if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    for (let k = 0; k < 3; k++) { const e = Phi(x) - p; x -= e / (Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)); }
    return x;
  }
  const lnFak = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
  function binomPdf(n, p, k) {
    if (k > n) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(lnFak(n) - lnFak(k) - lnFak(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  const poissonPdf = (m, k) => Math.exp(-m + k * Math.log(m) - lnFak(k));
  function distrStart(z, i) {
    const name = DISTR_EINTRAEGE[i];
    const art = i >= 3 ? [wahl('', i <= 4 ? ['SINGLE', 'LIST', 'ALL'] : ['SINGLE', 'LIST'])] : [];
    const zeilen = {
      0: [feldZ('x=', ''), feldZ('μ=', '0'), feldZ('σ=', '1')],
      1: [feldZ('LOWER=', '-1E99'), feldZ('UPPER=', '1E99'), feldZ('μ=', '0'), feldZ('σ=', '1')],
      2: [feldZ('area=', '1'), feldZ('μ=', '0'), feldZ('σ=', '1')],
    }[i];
    if (zeilen) return assistent(z, name, zeilen, 'distr', { distr: i });
    assistent(z, name, [...art, ...distrZeilen(i, 'SINGLE')], 'distr', { distr: i, neu: (zz, s) => { if (s.zeile === 0) s.zeilen = [s.zeilen[0], ...distrZeilen(i, s.zeilen[0].opts[s.zeilen[0].wert])]; } });
  }
  function distrZeilen(i, form) {
    const x = form === 'SINGLE' ? [feldZ('x=', '')] : form === 'LIST' ? [wahl('LIST', LISTEN)] : [];
    const ende = form === 'SINGLE' ? [] : [wahl('STORE', ['NONE', ...LISTEN])];
    // x oder LIST zuerst (Tastenfolge S. 40), dann die Parameter
    if (i <= 4) return [...x, feldZ('n=', ''), feldZ('p=', ''), ...ende];
    return [...x, feldZ('μ=', '1'), ...ende];
  }
  const nichtNeg = w => { if (!ganz(w) || w.n < 0n) throw fehler('Input must be non-negative Integer.', 'Hier passt nur eine ganze Zahl ab 0.'); return Number(w.n); };
  function distrRechnen(z, s) {
    const i = s.distr, W = n => zahl(assistWert(z, s, n));
    let ergebnisse;
    try {
      if (i <= 2) {
        const mu = W('μ='), sig = W('σ=');
        if (!(sig > 0)) throw fehler('Enter sigma>0', 'Die Standardabweichung σ muss grösser als 0 sein.');
        if (i === 0) { const x = (W('x=') - mu) / sig; ergebnisse = [['', Math.exp(-x * x / 2) / (sig * Math.sqrt(2 * Math.PI))]]; }
        else if (i === 1) {
          const lo = W('LOWER='), hi = W('UPPER=');
          if (lo > hi) throw fehler('Bounds: Enter LOWER≤UPPER', 'Die untere Grenze ist grösser als die obere.');
          const a = (lo - mu) / sig, b = (hi - mu) / sig;
          // beide Grenzen rechts: mit den Rändern rechnen, das bleibt genau
          ergebnisse = [['', a > 0 ? Phi(-a) - Phi(-b) : Phi(b) - Phi(a)]];
        } else {
          const p = W('area=');
          if (!(p > 0 && p < 1)) throw fehler('Enter 0<area<1', 'Die Fläche liegt zwischen 0 und 1.');
          ergebnisse = [['', mu + sig * invPhi(p)]];
        }
      } else {
        const form = s.zeilen[0].opts[s.zeilen[0].wert];
        let pdf, oben;
        if (i <= 4) {
          const n = nichtNeg(assistWert(z, s, 'n=')), p = W('p=');
          if (!(p >= 0 && p <= 1)) throw fehler('Probability: Enter 0≤p≤1', 'Die Wahrscheinlichkeit p liegt zwischen 0 und 1.');
          if (form === 'ALL' && n > 49) throw fehler('TRIALS: Enter 0≤n≤49', 'Mit ALL höchstens 49 Versuche.');
          pdf = k => binomPdf(n, p, k); oben = n;
        } else {
          const m = W('μ=');
          if (!(m > 0)) throw fehler('Mean: Enter mu>0', 'Der Mittelwert μ muss grösser als 0 sein.');
          pdf = k => poissonPdf(m, k); oben = Infinity;
        }
        const cdf = i === 4 || i === 6;
        const wert = k => { if (!cdf) return pdf(k); let t = 0; for (let j = 0; j <= Math.min(k, oben); j++) t += pdf(j); return Math.min(1, t); };
        let xs;
        if (form === 'SINGLE') xs = [nichtNeg(assistWert(z, s, 'x='))];
        else if (form === 'ALL') xs = Array.from({ length: oben + 1 }, (_, k) => k);
        else { const l = z.listen[assistWahl(s, 'LIST')]; if (!l.length) throw fehler('Statistics', 'Die Liste ist leer.'); xs = l.map(nichtNeg); }
        ergebnisse = xs.map(k => [form === 'SINGLE' ? '' : `x=${k}: `, wert(k)]);
        const ziel = assistWahl(s, 'STORE');
        if (ziel && ziel !== 'NONE') { if (ergebnisse.length > 50) throw fehler('List Dimension 1≤dim(list)≤50', 'Eine Liste hat höchstens 50 Einträge.'); z.listen[ziel] = ergebnisse.map(e => F(e[1])); formelnRechnen(z); }
      }
    } catch (e) { return assistFehler(z, s, e); }
    const w = ergebnisse.map(([t, v]) => [t, F(Math.abs(v) < 1e-300 ? 0 : v)]);
    z.ans = w[w.length - 1][1];
    z.schirm = { ...menue(DISTR_EINTRAEGE[i], w.map(([t, v]) => `${t}${ergebnis(v, z.modus).text}`), 'distrZurueck', s), alt: s, werteListe: w };
  }
  const ASSIST_AKTION = {
    stat1: (z, s) => statRechnen(z, s, 'stat1'),
    stat2: (z, s) => statRechnen(z, s, 'stat2'),
    reg: (z, s) => statRechnen(z, s, 'reg'),
    distr: distrRechnen,
    sortAuf: (z, s) => listeSortieren(z, s, 1),
    sortAb: (z, s) => listeSortieren(z, s, -1),
    folge: (z, s) => {
      const L = assistWahl(s, 'LIST');
      try {
        if (z.formel[L]) throw fehler('Formula', `${L} hat eine Formel; zuerst die Formel löschen.`);
        const ex = s.zeilen.find(x => x.name === 'Expr=').ed;
        if (leer(ex)) throw fehler('Syntax', 'Expr= ist leer: Ausdruck in x eingeben.');
        const a = assistWert(z, s, 'Start='), b = assistWert(z, s, 'End='), h = assistWert(z, s, 'Step=');
        if (istNull(h)) throw fehler('Step size must not be 0.', 'Die Schrittweite darf nicht 0 sein.');
        const n = Math.floor((zahl(b) - zahl(a)) / zahl(h) + 1e-9) + 1;
        if (n < 1 || n > 50) throw fehler('List Dimension 1≤dim(list)≤50', 'Die Folge hätte nicht 1 bis 50 Glieder.');
        const u = { vars: z.vars, ans: z.ans, winkel: z.modus.winkel, fkt: z.fkt, listen: z.listen, stat: z.stat, zufall: () => naechsteZufall(z) };
        const f = parse(kopie(ex.wurzel));
        z.listen[L] = Array.from({ length: n }, (_, k) => { const w = werte(f, { ...u, vars: { ...u.vars, x: plus(a, mal(Q(BigInt(k)), h)) } }); zahl(w); return w; });
        formelnRechnen(z);
        z.schirm = s.zurueck;
      } catch (e) { assistFehler(z, s, e); }
    },
    summeListe: (z, s) => {
      const L = assistWahl(s, 'LIST'), v = assistWahl(s, 'STORE');
      const l = z.listen[L];
      if (!l.length) return assistFehler(z, s, fehler('List Dimension 1≤dim(list)≤50', 'Die Liste ist leer.'));
      const sum = l.reduce((a, b) => plus(a, b), NULL);
      if (v !== 'NONE') z.vars[v] = sum;
      z.ans = sum;
      z.schirm = { ...menue('SUM LIST', [`sum(${L})=${ergebnis(sum, z.modus).text}`, ...(v !== 'NONE' ? [`→ ${v}`] : [])], 'zurueckDaten', s.zurueck) };
    },
  };
  function listeSortieren(z, s, richtung) {
    const L = assistWahl(s, 'LIST');
    if (z.formel[L]) return assistFehler(z, s, fehler('Formula', `${L} hat eine Formel; zuerst die Formel löschen.`));
    z.listen[L].sort((a, b) => richtung * (zahl(a) - zahl(b)));
    formelnRechnen(z);
    z.schirm = s.zurueck;
  }

  // ---------- Matrix bearbeiten (EDIT, S. 51) ----------
  // Zuerst die Dimension (Zeilen, Spalten, je 1 bis 3), dann die Werte Feld für Feld; enter oder Pfeil runter geht weiter.
  const speicher = (z, name) => (VEK_NAMEN.includes(name) ? z.vek : z.mat);
  function matDimStart(z, name) {
    const m = speicher(z, name)[name];
    // Vektor: nur DIM (wie Spalten), Zeile ROWS fällt weg
    if (VEK_NAMEN.includes(name)) { z.schirm = { art: 'matDim', name, vek: true, r: 1, c: m ? m.c : 1, zeile: 1, spalte: m ? m.c - 1 : 0 }; return; }
    z.schirm = { art: 'matDim', name, r: m ? m.r : 1, c: m ? m.c : 1, zeile: 0, spalte: m ? m.r - 1 : 0 };
  }
  function matDimTaste(z, id) {
    const s = z.schirm;
    if (id === 'oben') { s.zeile = Math.max(s.vek ? 1 : 0, s.zeile - 1); s.spalte = (s.zeile === 0 ? s.r : s.c) - 1; }
    else if (id === 'unten') { s.zeile = Math.min(2, s.zeile + 1); s.spalte = (s.zeile === 0 ? s.r : s.zeile === 1 ? s.c : 1) - 1; }
    else if (id === 'links' && s.zeile < 2) s.spalte = Math.max(0, s.spalte - 1);
    else if (id === 'rechts' && s.zeile < 2) s.spalte = Math.min(2, s.spalte + 1);
    else if (/^[1-3]$/.test(id) && s.zeile < 2) { s.spalte = +id - 1; matDimTaste(z, 'enter'); }
    else if (id === 'enter') {
      if (s.zeile === 0) { s.r = s.spalte + 1; s.zeile = 1; s.spalte = s.c - 1; }
      else if (s.zeile === 1) { s.c = s.spalte + 1; s.zeile = 2; }
      else matEditStart(z, s.name, s.r, s.c, s.vek);
    } else if (id === 'clear') z.schirm = { art: 'home' };
    return z;
  }
  function matEditStart(z, name, r, c, vek) {
    const alt = speicher(z, name)[name];
    // vorhandene Werte bleiben, neue Felder sind 0
    const werteNeu = { ...M(r, c, (i, j) => (alt && i < alt.r && j < alt.c ? alt.z[i][j] : NULL)), ...(vek ? { vek: true } : {}) };
    speicher(z, name)[name] = werteNeu;
    const felder = werteNeu.z.flat().map(w => neuEditor([{ w, txt: ergebnis(w, z.modus).text }]));
    z.schirm = { art: 'matEdit', name, vek: !!vek, r, c, felder, fokus: 0 };
  }
  /** Feld mit dem Fokus in die Matrix übernehmen; false bei einem Fehler */
  function matFeldSpeichern(z) {
    const s = z.schirm;
    try {
      const w = feldWert(z, s.felder[s.fokus]);
      if (istM(w) || istC(w)) throw typFehler(); // keine komplexen Zahlen in Matrizen (S. 67)
      speicher(z, s.name)[s.name].z[Math.floor(s.fokus / s.c)][s.fokus % s.c] = w;
      s.felder[s.fokus] = neuEditor([{ w, txt: ergebnis(w, z.modus).text }]);
      return true;
    } catch (e) {
      const zurueck = s;
      fehlerZeigen(z, e, 'matEdit');
      if (z.schirm.art === 'fehler') z.schirm.zurueckSchirm = zurueck;
      return false;
    }
  }
  function matEditTaste(z, id, zweit) {
    const s = z.schirm;
    const ed = s.felder[s.fokus];
    const n = s.felder.length;
    if (!zweit && (id === 'enter' || ((id === 'unten' || id === 'oben') && !ed.pfad.length))) {
      if (!matFeldSpeichern(z)) return z;
      s.fokus = id === 'oben' ? Math.max(0, s.fokus - 1) : Math.min(n - 1, s.fokus + 1);
      return z;
    }
    if (!zweit && id === 'clear' && leer(ed)) { z.schirm = { art: 'home' }; return z; }
    // ein Feld nimmt nur Zahlen und Rechnungen, keine Menüs
    if (zweit && ['math', 'sto', 'var', 'cos', 'tan', 'sin', 'ee', 'prb', '8', 'kla'].includes(id)) return z;
    return editTaste(z, ed, id, zweit, () => {});
  }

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
    if (name === '2nd mode') { // quit
      if (z.schirm.art === 'matEdit' && !matFeldSpeichern(z)) return z;
      z.schirm = { art: 'home' }; z.mt = null; return z;
    }
    if (name === '2nd 0') { z.schirm = menue('RESET', ['No', 'Yes'], 'reset', z.schirm); return z; }
    if (name === 'on') return z;
    if (name === '2nd plus' || name === '2nd minus') { z.kontrast = Math.max(-4, Math.min(4, (z.kontrast || 0) + (id === 'plus' ? 1 : -1))); return z; }
    const art = z.schirm.art;
    if (art === 'fehler') {
      // clear oder eine Pfeiltaste zurück zur Eingabe (S. 70)
      if (['clear', 'links', 'rechts', 'oben', 'unten', 'delete', 'enter'].includes(id)) z.schirm = z.schirm.zurueck === 'home' ? { art: 'home' } : z.schirm.zurueckSchirm || { art: 'home' };
      return z;
    }
    if (art === 'menue') return menueTaste(z, id);
    if (art === 'mode') return modusTaste(z, id);
    if (art === 'matDim') return matDimTaste(z, id);
    if (art === 'matEdit') return matEditTaste(z, id, zweit);
    if (art === 'tabFkt') return tabFktTaste(z, id, zweit);
    if (art === 'tabSetup') return tabSetupTaste(z, id, zweit);
    if (art === 'tabelle') return tabelleTaste(z, id, zweit);
    if (art === 'expr') return exprTaste(z, id, zweit);
    if (art === 'assist') return assistTaste(z, id, zweit);
    if (art === 'opSetzen') return opSetzenTaste(z, id, zweit);
    if (art === 'daten') return datenTaste(z, id, zweit);
    if (art === 'formel') return formelTaste(z, id, zweit);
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
    if (name === '2nd math') { z.schirm = matrixMenue(z); return z; }
    if (name === '2nd ee') { z.schirm = vektorMenue(z); return z; }
    if (name === '2nd kla') { z.schirm = konstMenue(); return z; }
    if (name === '2nd prb') { z.schirm = menue('RANDOM', ['rand', 'randint('], 'zufall', { art: 'home' }); return z; }
    if (name === 'data') { datenStart(z); return z; }
    if (name === '2nd mal') { z.schirm = { art: 'opSetzen', ed: neuEditor(z.op ? kopie(z.op) : []) }; return z; }
    if (name === '2nd klz') { opAnwenden(z); return z; }
    if (name === '2nd data') { z.schirm = reiterMenue([{ titel: 'STAT-REG', aktion: 'statMenue', eintraege: STAT_EINTRAEGE }, { titel: 'DISTR', aktion: 'statMenue', eintraege: DISTR_EINTRAEGE }], { art: 'home' }); return z; }
    if (name === '2nd pi') { z.schirm = menue('COMPLEX', KOMPLEX_MENUE.map(x => x[0]), 'komplex', { art: 'home' }); return z; }
    if (name === 'math') { z.schirm = mathMenue(); return z; }
    if (name === 'table') { z.schirm = menue('TABLE', ['Add/Edit Func', 'f(', 'g('], 'tabelle', { art: 'home' }); return z; }
    if (name === '2nd table') { exprStart(z); return z; }
    if (name === '2nd 8') { z.schirm = menue('CONVERSIONS', UMRECHNUNG.map(x => x[0]), 'konvKat', { art: 'home' }); return z; }
    if ((id === 'umschalt' || name === '2nd umschalt') && leer(z.ed) && z.verlauf.length) {
      // ◄►≈ und f◄►d auf das letzte Ergebnis (S. 6)
      const v = z.verlauf[z.verlauf.length - 1];
      if ((v.w.k === 'q' && !ganz(v.w)) || istC(v.w)) v.dez = !v.dez;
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
      z.hinweis = { text: `${n}: kommt bald.`, abschnitt, bald: true };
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
    if (!el) { z.hinweis = { text: `${zweit ? '2nd, dann ' : ''}${id}: kommt bald.`, abschnitt: '', bald: true }; return z; }
    setze(ed, el);
    return z;
  }

  function menueTaste(z, id) {
    const s = z.schirm;
    const n = s.eintraege.length;
    if (s.reiter && (id === 'links' || id === 'rechts')) {
      s.tab = (s.tab + (id === 'links' ? s.reiter.length - 1 : 1)) % s.reiter.length;
      Object.assign(s, { titel: s.reiter[s.tab].titel, eintraege: s.reiter[s.tab].eintraege, aktion: s.reiter[s.tab].aktion, wahl: 0 });
      return z;
    }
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
      if (!MODUS_NACHGEBAUT.has(feld)) { z.hinweis = { bald: true, text: `${w}: kommt bald, bis dahin rechnet das Modell mit ${MODUS_ZEILEN[s.zeile][1][0]}.`, abschnitt: feld === 'komplex' ? 'Komplexe Zahlen (Elektrotechnik)' : 'Vor jeder Prüfung' }; return z; }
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
    const anz = { kontrast: z.kontrast || 0, zweit: z.zweit, winkel: z.modus.winkel, fix: z.modus.fix !== null, not: z.modus.not !== 'NORM' ? z.modus.not : '', mt: !!z.mt };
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
          // nach op: Zähler n links vom Ergebnis (Annahme)
          const n = v.opN ? `n=${v.opN}  ` : '';
          zeilen.push(I(kopie(v.ein), alsText(v.ein)), I([...ZEICHEN(n), ...e.items], n + e.text, { rechts: true, ergebnis: true }));
        }
        zeilen.push(ein(z.ed));
        break;
      }
      case 'fehler': zeilen = [T(s.name.toUpperCase().length <= 16 ? s.name : s.name), T(''), T('[clear] zurück')]; break;
      case 'menue': zeilen = [s.reiter ? { teile: s.reiter.map((r, i) => ({ text: r.titel, gewaehlt: i === s.tab })), text: s.reiter.map((r, i) => (i === s.tab ? `[${r.titel}]` : r.titel)).join(' ') } : T(s.titel), ...s.eintraege.map((e, i) => T(`${i < 9 ? i + 1 : ''}:${e}`, { invers: i === s.wahl }))]; break;
      case 'mode':
        zeilen = MODUS_ZEILEN.map(([feld, w], zi) => {
          const aktuell = feld === 'fix' ? (z.modus.fix === null ? 'FLOAT' : String(z.modus.fix)) : z.modus[feld];
          // Werte, die das Modell noch nicht rechnet: blass (kommt bald)
          return { teile: w.map((x, j) => ({ text: x, gewaehlt: x === aktuell, cursor: zi === s.zeile && j === s.spalte, bald: j > 0 && !MODUS_NACHGEBAUT.has(feld) })), text: w.map(x => (x === aktuell ? `[${x}]` : x)).join(' '), oben: zi === s.zeile };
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
      case 'matDim': {
        const zahlen = (wert, zi) => [1, 2, 3].map((x, j) => ({ text: String(x), gewaehlt: x === wert, cursor: s.zeile === zi && s.spalte === j }));
        zeilen = s.vek ? [
          T(`VECTOR [${s.name}]`),
          { teile: [{ text: 'DIM' }, ...zahlen(s.c, 1)], text: `DIM ${s.c}`, oben: s.zeile === 1 },
          T('OK', { invers: s.zeile === 2 }),
        ] : [
          T(`MATRIX [${s.name}]`),
          { teile: [{ text: 'ROWS' }, ...zahlen(s.r, 0)], text: `ROWS ${s.r}`, oben: s.zeile === 0 },
          { teile: [{ text: 'COLUMNS' }, ...zahlen(s.c, 1)], text: `COLUMNS ${s.c}`, oben: s.zeile === 1 },
          T('OK', { invers: s.zeile === 2 }),
        ];
        break;
      }
      case 'matEdit': {
        zeilen.push(T(s.vek ? `VECTOR [${s.name}] dim=${s.c}` : `MATRIX [${s.name}] ${s.r}×${s.c}`));
        for (let i = 0; i < s.r; i++) {
          zeilen.push(T(s.felder.slice(i * s.c, (i + 1) * s.c).map((ed, j) => {
            const k = i * s.c + j, t = ed.wurzel.length ? alsText(ed.wurzel) : '0';
            return k === s.fokus ? `[${t}]` : ` ${t} `;
          }).join(' ')));
        }
        const i = Math.floor(s.fokus / s.c), j = s.fokus % s.c;
        zeilen.push(ein(s.felder[s.fokus], ZEICHEN(s.vek ? `${s.name}${j + 1}=` : `${s.name}(${i + 1},${j + 1})=`)));
        break;
      }
      case 'assist': {
        zeilen.push(T(s.titel));
        s.zeilen.forEach((zl, k) => {
          if (zl.typ === 'wahl') {
            zeilen.push({ teile: [...(zl.name ? [{ text: zl.name }] : []), ...zl.opts.map((o, j) => ({ text: o, gewaehlt: j === zl.wert, cursor: k === s.zeile && j === s.spalte, bald: zl.bald.includes(j) }))], text: `${zl.name ? `${zl.name} ` : ''}${zl.opts[zl.wert]}`, oben: k === s.zeile });
          } else zeilen.push(k === s.zeile ? ein(zl.ed, ZEICHEN(zl.name)) : I([...ZEICHEN(zl.name), ...zl.ed.wurzel], zl.name + alsText(zl.ed.wurzel)));
        });
        zeilen.push(T(s.ende, { invers: s.zeile === s.zeilen.length }));
        break;
      }
      case 'daten': {
        const spalte = t => String(t).padEnd(8).slice(0, 8);
        const ende = t => t.replace(/ +$/, '');
        const kopf = LISTEN.map(L => (z.formel[L] ? `${L}*` : L));
        zeilen.push({ teile: kopf.map(text => ({ text })), raster: 3, text: ende(kopf.map(spalte).join('')) });
        for (let r = s.oben; r < s.oben + 3; r++) {
          const zellen = LISTEN.map(L => (z.listen[L][r] ? zelle(z, z.listen[L][r]) : ''));
          // leere gewählte Zelle als Strich, damit der Cursor sichtbar ist
          zeilen.push({ teile: zellen.map((text, j) => ({ text: text || (r === s.zei && j === s.sp ? '- - -' : ''), gewaehlt: r === s.zei && j === s.sp })), raster: 3, text: ende(zellen.map(spalte).join('')), oben: r === s.zei });
        }
        const L = LISTEN[s.sp], vorne = ZEICHEN(`${L}(${s.zei + 1})=`);
        const alt = z.listen[L][s.zei];
        if (leer(s.ed)) zeilen.push(z.formel[L] ? I([...ZEICHEN(`${L}=`), ...z.formel[L]], `${L}=${alsText(z.formel[L])}`) : I([...vorne, ...(alt ? ZEICHEN(ergebnis(alt, z.modus).text) : [])], `${L}(${s.zei + 1})=${alt ? ergebnis(alt, z.modus).text : ''}`, { cursor: { pfad: [], pos: 0, versatz: vorne.length } }));
        else zeilen.push(ein(s.ed, vorne));
        break;
      }
      case 'opSetzen': zeilen = s.gesetzt ? [T('Operation set!'), T('[2nd] [op] pastes'), T('to Home Screen.')] : [T('OP'), ein(s.ed, ZEICHEN('op=')), T(z.op ? '[clear] löscht op' : '')]; break;
      case 'formel': zeilen = [T(`FORMULA ${s.L}`), ein(s.ed, ZEICHEN(`${s.L}=`)), T('data: L1, L2, L3')]; break;
      case 'tabFkt':
        s.felder.forEach((ed, i) => {
          const vorne = ZEICHEN(i === 0 ? 'f(x)=' : 'g(x)=');
          zeilen.push(i === s.fokus ? ein(ed, vorne) : I([...vorne, ...ed.wurzel], `${i === 0 ? 'f' : 'g'}(x)=${alsText(ed.wurzel)}`));
        });
        break;
      case 'tabSetup':
        zeilen = [T('TABLE SETUP')];
        ['Start=', 'Step='].forEach((t, i) => zeilen.push(i === s.zeile ? ein(s.felder[i], ZEICHEN(t)) : I([...ZEICHEN(t), ...s.felder[i].wurzel], t + alsText(s.felder[i].wurzel))));
        zeilen.push({ teile: ['Auto', 'Ask-x'].map((t, j) => ({ text: t, gewaehlt: (j === 0) === s.auto, cursor: s.zeile === 2 && s.spalte === j })), text: s.auto ? 'Auto' : 'Ask-x', oben: s.zeile === 2 });
        zeilen.push(T('OK', { invers: s.zeile === 3 }));
        break;
      case 'tabelle': {
        const spalte = t => String(t).padEnd(8).slice(0, 8);
        const ende = t => t.replace(/ +$/, '');
        const g = !!z.fkt.g, f = !!z.fkt.f;
        zeilen.push(T(ende(spalte('x') + (f ? spalte('f(x)') : '') + (g ? 'g(x)' : ''))));
        for (let i = 0; i < 3; i++) {
          const x = tabX(z, s, i);
          const zeile = spalte(zelle(z, x)) + (f ? spalte(tabWert(z, 'f', x)) : '') + (g ? tabWert(z, 'g', x) : '');
          zeilen.push(T(ende(zeile), { invers: i === s.zeile && (s.auto || !s.ed || leer(s.ed)) }));
        }
        if (s.ed && !leer(s.ed)) zeilen.push(ein(s.ed, ZEICHEN('x=')));
        else if (s.ed) zeilen.push({ ...ein(s.ed, ZEICHEN('x=')), text: 'x=' });
        break;
      }
      case 'expr':
        if (s.vs) {
          zeilen.push(I([...ZEICHEN('Expr='), ...s.ed.wurzel], `Expr=${alsText(s.ed.wurzel)}`));
          s.vs.forEach((v, i) => zeilen.push(i === s.fokus ? ein(s.felder[i], ZEICHEN(`${v}=`)) : I([...ZEICHEN(`${v}=`), ...s.felder[i].wurzel], `${v}=${alsText(s.felder[i].wurzel)}`)));
        } else if (s.erg) {
          const e = ergebnis(s.erg, z.modus);
          zeilen = [I([...ZEICHEN('Expr='), ...s.ed.wurzel], `Expr=${alsText(s.ed.wurzel)}`), I(e.items, e.text, { rechts: true, ergebnis: true })];
        } else zeilen = [T('EXPRESSION EVAL'), ein(s.ed, ZEICHEN('Expr='))];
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
    'Matrix EDIT: Dimension mit ROWS, COLUMNS und einer Zeile OK; der Name der Zeile OK ist angenommen.',
    'ref: Pivot ist der Eintrag mit dem grössten Betrag (wie beim TI-84), führende Einträge 1.',
    'Statistik: Assistent mit Zeilen DATA, FRQ und CALC; enter in einer Auswahl wählt und geht zur nächsten Zeile (Tastenfolgen S. 34 bis 39).',
    'Statistik: Q1, Med und Q3 wie TI-84 (Hälften ohne Median), bei Häufigkeiten mit Komma Error wie Sx.',
    'Statistik: x′( und y′( nur nach 2-VAR STATS und LinReg ax+b; Regression mit x ≤ 0 oder y ≤ 0, wo ln nötig ist, gibt Domain.',
    'Verteilungen: Felder in der Reihenfolge des Handbuchs, bei LIST und ALL eine Zeile STORE für die Ergebnisse; invNormal verlangt 0 < area < 1.',
    'Listen: clear ohne Eingabe verlässt den Data Editor; Formeln rechnen nach jeder Änderung neu.',
    'op: steht in der Eingabe als gespeicherte Rechenzeichen (zum Beispiel ans×2+3), der Zähler n steht links vom Ergebnis.',
    'op: hängt ohne Klammer an, 1+4 mit op ×2 gibt 9 (am Gerät prüfen, ob es klammert).',
    'Komplex: im Modus REAL zeigt eine Rechnung mit i ihr Ergebnis als a+bi; Wurzel aus negativen Zahlen gibt dort Domain.',
    'Komplex: ∠ bindet schwächer als alle Rechenzeichen, 2∠30+1 ist 2∠31.',
    'Komplex: Potenzen mit Kommazahl rechnet das Modell über die Polarform dezimal.',
    'nDeriv( und fnInt( im Menü math setzen in MathPrint dieselben Vorlagen wie 2nd ln und 2nd eˣ.',
    'sum( und prod( laufen über x mit ganzen Grenzen; ►Pfactor zerlegt 2 bis 9999999999.',
    'mod( gibt den Rest mit dem Vorzeichen des Teilers; round( rundet die Hälfte weg von 0.',
    '►DMS zeigt Sekunden auf zwei Stellen gerundet.',
    'table: Werte in der Tabelle mit höchstens 7 Zeichen, sonst gerundet; Fehler in einer Zelle zeigt undef.',
    'table: Setup mit Start, Step, Auto oder Ask-x und einer Zeile OK (Tastenfolge im Handbuch S. 48 und 49).',
    'expr-eval: nach dem Ergebnis führt enter zurück zu Expr=.',
    'Kontrast: neun Stufen, 2nd + dunkler, 2nd − heller (S. 1 nennt die Zahl der Stufen nicht).',
    'Vektor EDIT: nur DIM und OK (wie ROWS und COLUMNS bei Matrizen).',
    'CrossP( mit zwei Vektoren der Dimension 2 rechnet mit z = 0 und gibt einen Vektor der Dimension 3.',
    'randint( mit Kommazahlen gibt Domain; rand ohne Startwert beginnt zufällig.',
    'Umrechnen: cal = 4.184 J, hp = 745.699872 W, LitYr = 9.4607304725808E15 m, pc = 3.0856775814913673E16 m, mmHg = 133.322387415 Pa; Reihenfolge der Untermenüs Pressure vor Power and Energy.',
    'Konstanten: Kurznamen im Reiter NAMES sind angenommen, die Werte stehen im Handbuch.',
    'Matrix geteilt durch eine Zahl gibt Invalid data type (das Handbuch nennt nur +, −, × und Zahl × Matrix).',
  ];

  // Tasten und Modi, die noch fehlen: die Ansicht zeigt sie gedämpft mit «bald» (rechner3d.js)
  const BALD = { tasten: Object.keys(ANDERE), modi: MODUS_ZEILEN.map(r => r[0]).filter(f => !MODUS_NACHGEBAUT.has(f)) };
  const api = { BALD, neu, druecke, folge, bild, text, resultat, RechenFehler, ANNAHMEN, VARS, _intern: { parse, werte, ergebnis, alsBruch, alsText, Q, F, zahl } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaRechnen = api;
})(typeof window !== 'undefined' ? window : globalThis);
