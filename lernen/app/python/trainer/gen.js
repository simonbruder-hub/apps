// Zufallsaufgaben fuer den Python-Trainer (RtgL, MDS, RADS, AET).
// Jede Aufgabe mit Code traegt chk-Daten: trainer/test/pruefen.py fuehrt den Code mit echtem Python aus
// und prueft, dass die richtige Option stimmt und keine falsche Option zufaellig auch stimmt.
(function (root) {
'use strict';
// ---------- Kern ----------
let zufall = Math.random;
const Tx = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const r6 = x => +(+x).toFixed(6);
const C = (...z) => z.join('\n');
const PI = Math.PI;
const deg = r => r * 180 / PI;
const pa = v => (v < 0 ? `(${v})` : `${v}`);
const sg = (k, s = '') => (k < 0 ? `- ${-k}${s}` : `+ ${k}${s}`);

function zahl(x, sig = 4) {
  if (!isFinite(x)) return x > 0 ? 'inf' : x < 0 ? '-inf' : 'nan';
  if (Math.abs(x) < 1e-12) return '0';
  const neg = x < 0, a = Math.abs(x);
  const e = Math.floor(Math.log10(a));
  const dec = Math.min(Math.max(0, sig - 1 - e), 10);
  let s = a.toFixed(dec);
  if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return (neg ? '-' : '') + s;
}
// Python-artige Darstellung fuer Optionen in Code-Schrift
const pz = (x, sig = 4) => (typeof x === 'number' ? zahl(x, sig) : String(x));
const pl = (a, sig = 4) => '[' + a.map(x => (Array.isArray(x) ? pl(x, sig) : pz(x, sig))).join(', ') + ']';
const pc = (z, sig = 4) => { const re = zahl(z.re, sig), im = zahl(Math.abs(z.im), sig); return Math.abs(z.re) < 1e-12 ? `${z.im < 0 ? '-' : ''}${im}j` : `(${re}${z.im < 0 ? '-' : '+'}${im}j)`; };
const cod = s => '`' + s + '`';
const F = name => ({fehler: name});
// komplex
const cx = (re, im = 0) => ({re, im});
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const n = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / n, (a.im * b.re - a.re * b.im) / n); };
const cabs = a => Math.hypot(a.re, a.im);
const carg = a => Math.atan2(a.im, a.re);
const cconj = a => cx(a.re, -a.im);

function nahe(a, b, rel = 1e-3) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => nahe(x, b[i], rel));
  if (a && typeof a === 'object') return b && typeof b === 'object' && (a.fehler ? a.fehler === b.fehler : nahe(a.re, b.re, rel) && nahe(a.im, b.im, rel));
  if (typeof a !== 'number' || typeof b !== 'number') return a === b;
  if (!isFinite(a) || !isFinite(b)) return a === b;
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
}
const gueltig = w => (Array.isArray(w) ? w.every(gueltig) : typeof w !== 'number' || !isNaN(w));

// Einfachauswahl: ok = {text, warum, wert, py}, falsch = [...]
function sc(thema, o) {
  if (!o.ok || !gueltig(o.ok.wert)) return null;
  const opts = [Object.assign({}, o.ok, {ok: true})], texte = new Set([o.ok.text]);
  for (const f of mischen(o.falsch.filter(Boolean))) {
    if (opts.length === 4) break;
    if (texte.has(f.text)) continue;
    if (f.wert !== undefined && o.ok.wert !== undefined && (!gueltig(f.wert) || nahe(f.wert, o.ok.wert, 0.01))) continue;
    texte.add(f.text);
    opts.push(Object.assign({}, f, {ok: false}));
  }
  if (opts.length < 4) return null;
  return {thema, typ: 'sc', fig: o.fig || '', code: o.code || '', frage: o.frage,
    optionen: mischen(opts).map(x => ({text: x.text, ok: x.ok, warum: x.warum, wert: x.wert, py: x.py})),
    hinweis: o.hinweis, zw: o.zw, rechenweg: o.weg, chk: o.chk || null, min: o.min || 2, pkt: o.pkt || 1};
}
function kette(thema, titel, fig, teile, code) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig, code: code || '', teile,
    min: teile.reduce((a, t) => a + t.min, 0), pkt: teile.reduce((a, t) => a + t.pkt, 0)};
}
const textSc = (thema, frage, ok, falsch, hinweis, zw, weg, code) => sc(thema, {frage, code, ok: {text: ok[0], warum: ok[1]},
  falsch: falsch.map(([text, warum]) => ({text, warum})), hinweis, zw, weg: weg || [ok[0] + '.', ok[1]], min: 1});
const setFrage = (p, frage) => { if (p) p.frage = frage; return p; };
const ausListe = (thema, liste) => { const a = pick(liste); return textSc(thema, a.f, a.ok, a.falsch, a.h, a.z, null, a.c); };
// Option mit Wert: o(text, wert, warum)
const o = (text, wert, warum) => ({text, wert, warum});
// Option als Python-Ausdruck, der im Setup ausgewertet wird
const ox = (py, wert, warum) => ({text: cod(py), py, wert, warum});

const RF = {};
const DECK = {};
function rf(th) {
  if (!DECK[th] || !DECK[th].length) DECK[th] = mischen(RF[th]);
  const s = DECK[th].pop();
  return {thema: th, typ: 'rf', frage: s[0], r: s[1], warum: s[2], min: 0.5, pkt: 1};
}
const GEN = {};
const B = {};
const IMP = 'import numpy as np';
const IMPC = C('import numpy as np', 'import control as ctrl', "s = ctrl.tf('s')");

// ======================= Kapitel 1: numpy =======================
// ---------- Arrays und Indizes ----------
B.arange = ({a, b, c}) => {
  const n = Math.ceil((b - a) / c), code = C(IMP, `x = np.arange(${a}, ${b}, ${c})`, 'erg = len(x)');
  const werte = Array.from({length: n}, (_, i) => a + i * c);
  return sc('idx', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(n), n, `x = ${pl(werte)}. Das Ende ${b} ist nie dabei.`),
    falsch: [o(cod(n + 1), n + 1, `Das Ende ${b} mitgez\u00e4hlt. arange schliesst es aus, anders als MATLAB a:c:b.`),
      o(cod(Math.floor((b - a) / c)), Math.floor((b - a) / c), 'Abgerundet statt aufgerundet: Der letzte Wert unter dem Ende z\u00e4hlt mit.'),
      o(cod(b - a), b - a, 'Das ist die Spannweite, nicht die Anzahl.'),
      o(cod(n - 1), n - 1, 'Den Startwert vergessen.')],
    hinweis: 'np.arange(start, stop, schritt) z\u00e4hlt vom Start in Schritten, solange der Wert kleiner als stop ist.',
    zw: Tx`Werte aufschreiben: ${a}, ${a + c}, ${a + 2 * c}, \u2026 bis unter ${b}.`,
    weg: [`x = ${pl(werte)}.`, `len(x) = ${n}. MATLAB ${a}:${c}:${b} h\u00e4tte ${b} dabei, falls es genau getroffen wird.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.i_arange = () => { const a = rnd(0, 5), c = pick([2, 3, 4, 5]), b = a + c * rnd(2, 5) + pick([0, 0, 1, 2]); return B.arange({a, b, c}); };

B.linspace = ({a, b, n, k}) => {
  const d = (b - a) / (n - 1), ok = a + k * d, code = C(IMP, `x = np.linspace(${a}, ${b}, ${n})`, `erg = x[${k}]`);
  return sc('idx', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, `Schritt (${b} - ${a})/(${n} - 1) = ${pz(d)}, Index ${k} ist der ${k + 1}. Wert.`),
    falsch: [o(cod(pz(a + k * (b - a) / n)), a + k * (b - a) / n, `Schritt (b - a)/n. linspace hat n Punkte, also n - 1 Abst\u00e4nde.`),
      o(cod(pz(a + (k - 1) * d)), a + (k - 1) * d, 'Ab 1 gez\u00e4hlt wie in MATLAB. Python beginnt bei 0.'),
      o(cod(pz(a + (k + 1) * d)), a + (k + 1) * d, 'Einen Schritt zu weit.'),
      o(cod(pz(k)), k, 'Den Index mit dem Wert verwechselt.')],
    hinweis: Tx`linspace(a, b, n): n Punkte, Ende inklusive, Schritt $\frac{b - a}{n - 1}$.`,
    zw: Tx`Schritt $= ${pz(d)}$.`,
    weg: [Tx`Schritt $\frac{${b} - ${a}}{${n} - 1} = ${pz(d)}$.`, `x[${k}] = ${a} + ${k} \u00b7 ${pz(d)} = ${pz(ok)}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.i_linspace = () => { const n = pick([5, 6, 9, 11, 21]), a = pick([0, 0, 1, 2]), b = a + pick([1, 2, 4, 10]); return B.linspace({a, b, n, k: rnd(2, n - 2)}); };

const zufallsliste = n => { const s = new Set(); while (s.size < n) s.add(rnd(1, 60)); return [...s]; };
B.slice = ({x, i, j}) => {
  const code = C(IMP, `x = np.array(${pl(x)})`, `erg = x[${i}:${j}]`);
  const sl = (a, b) => x.slice(a, b);
  return sc('idx', {code, frage: 'Welche Werte enth\u00e4lt `erg`?',
    ok: o(cod(pl(sl(i, j))), sl(i, j), `Index ${i} bis ${j - 1}: Start dabei, Ende nicht.`),
    falsch: [o(cod(pl(sl(i - 1, j))), sl(i - 1, j), 'Ab 1 gez\u00e4hlt wie MATLAB.'),
      o(cod(pl(sl(i, j + 1))), sl(i, j + 1), 'Das Ende mitgenommen. Beim Slicing ist es exklusiv.'),
      o(cod(pl(sl(i - 1, j - 1))), sl(i - 1, j - 1), 'Beide Grenzen um eins verschoben.'),
      o(cod(pl(sl(i + 1, j + 1))), sl(i + 1, j + 1), 'Um eins zu weit nach rechts.')],
    hinweis: 'x[a:b] beginnt bei Index a (das (a+1)-te Element) und endet vor Index b. Es hat b - a Elemente.',
    zw: `Indizes ${i}, ..., ${j - 1}: das sind ${j - i} Elemente.`,
    weg: [`Index: ${x.map((v, k) => k + ':' + v).join(', ')}.`, `x[${i}:${j}] = ${pl(sl(i, j))}. MATLAB: x(${i + 1}:${j}).`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.i_slice = () => { const n = rnd(6, 8), i = rnd(1, 3), j = rnd(i + 2, n - 1); return B.slice({x: zufallsliste(n), i, j}); };

B.neg = ({x, k}) => {
  const n = x.length, code = C(IMP, `x = np.array(${pl(x)})`, `erg = x[-${k}]`);
  return sc('idx', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(x[n - k]), x[n - k], `x[-${k}] ist das ${k}. Element von hinten, MATLAB x(end-${k - 1}).`),
    falsch: [o(cod(x[k]), x[k], 'Das Minus \u00fcbersehen: Das ist x[' + k + '].'),
      o(cod(x[n - k - 1]), x[n - k - 1], `Von hinten ab 0 gez\u00e4hlt. x[-1] ist schon das letzte, nicht x[-0].`),
      o(cod(x[n - k + 1] !== undefined ? x[n - k + 1] : x[0]), x[n - k + 1] !== undefined ? x[n - k + 1] : x[0], 'Einen Platz zu weit hinten.'),
      o('IndexError', F('IndexError'), 'Negative Indizes sind erlaubt und z\u00e4hlen von hinten.')],
    hinweis: 'x[-1] ist das letzte Element, x[-2] das vorletzte.',
    zw: `x hat ${n} Elemente, x[-${k}] ist x[${n - k}].`,
    weg: [`x[-${k}] = x[${n} - ${k}] = x[${n - k}] = ${x[n - k]}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.i_neg = () => { const x = zufallsliste(rnd(5, 8)); return B.neg({x, k: rnd(2, 3)}); };

B.matidx = ({A, i, j, art}) => {
  const zeile = A[i], spalte = A.map(r => r[j]);
  const code = C(IMP, `A = np.array(${pl(A)})`, art === 'el' ? `erg = A[${i}, ${j}]` : art === 'z' ? `erg = A[${i}, :]` : `erg = A[:, ${j}]`);
  const ok = art === 'el' ? A[i][j] : art === 'z' ? zeile : spalte;
  const W = v => (Array.isArray(v) ? cod(pl(v)) : cod(v));
  const kand = art === 'el' ? [[A[j][i], 'Zeile und Spalte vertauscht. Zuerst kommt die Zeile.'], [A[i - 1] ? A[i - 1][j - 1 >= 0 ? j - 1 : j] : A[0][0], 'Ab 1 gez\u00e4hlt wie MATLAB.'], [A[i][j - 1 >= 0 ? j - 1 : j + 1], 'Spalte um eins verschoben.'], [A[(i + 1) % 3][j], 'Zeile um eins verschoben.']]
    : art === 'z' ? [[A.map(r => r[i]), 'Spalte statt Zeile: A[:, i] ist eine Spalte.'], [A[(i + 2) % 3], 'Ab 1 gez\u00e4hlt wie MATLAB.'], [A[(i + 1) % 3], 'Falsche Zeile.']]
      : [[A[j], 'Zeile statt Spalte: A[i, :] ist eine Zeile.'], [A.map(r => r[(j + 2) % 3]), 'Ab 1 gez\u00e4hlt wie MATLAB.'], [A.map(r => r[(j + 1) % 3]), 'Falsche Spalte.']];
  return sc('idx', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(W(ok), ok, art === 'el' ? `Zeile ${i}, Spalte ${j}, beide ab 0.` : art === 'z' ? `Zeile ${i} (die ${i + 1}.), alle Spalten.` : `Spalte ${j} (die ${j + 1}.), alle Zeilen.`),
    falsch: kand.map(([v, w]) => o(W(v), v, w)).concat([o('IndexError', F('IndexError'), 'Alle Indizes liegen zwischen 0 und 2.')]),
    hinweis: 'A[zeile, spalte], beide ab 0. Ein Doppelpunkt heisst: alles in dieser Richtung.',
    zw: `A hat 3 Zeilen und 3 Spalten, Indizes 0, 1, 2.`,
    weg: [`${code.split('\n').pop()} gibt ${W(ok)}. MATLAB: ${art === 'el' ? `A(${i + 1},${j + 1})` : art === 'z' ? `A(${i + 1},:)` : `A(:,${j + 1})`}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.i_mat = () => { const v = zufallsliste(9); const A = [v.slice(0, 3), v.slice(3, 6), v.slice(6, 9)]; return B.matidx({A, i: rnd(0, 2), j: rnd(1, 2), art: pick(['el', 'z', 's'])}); };

const IDX = [
  {f: 'MATLAB x(end) in Python?', ok: ['`x[-1]`', 'Negative Indizes z\u00e4hlen von hinten, -1 ist das letzte Element.'],
    falsch: [['`x[end]`', '`end` gibt es in Python nicht: NameError.'], ['`x[len(x)]`', 'Der letzte Index ist len(x) - 1: IndexError.'], ['`x[-0]`', '-0 ist 0, also das erste Element.']],
    h: 'Python z\u00e4hlt ab 0, von hinten ab -1.', z: 'x[-1], x[-2], ...'},
  {f: 'MATLAB x(3:5) in Python?', ok: ['`x[2:5]`', 'Start minus eins, das Ende bleibt, weil es in Python exklusiv ist.'],
    falsch: [['`x[3:5]`', 'Das sind die MATLAB-Elemente 4 und 5.'], ['`x[2:4]`', 'Nur zwei Elemente, MATLAB 3:5 hat drei.'], ['`x(3:5)`', 'Runde Klammern sind in Python ein Funktionsaufruf: TypeError.']],
    h: 'Wie viele Elemente hat x(3:5)? So viele muss das Python-Slice auch haben.', z: 'x[a:b] hat b - a Elemente.'},
  {f: 'Was unterscheidet np.arange(0, 1, 0.25) von np.linspace(0, 1, 5)?', ok: ['arange endet vor 1, linspace enth\u00e4lt die 1', 'arange: 0, 0.25, 0.5, 0.75. linspace: 0, 0.25, 0.5, 0.75, 1.'],
    falsch: [['Nichts, beide geben f\u00fcnf Werte', 'arange hat nur vier.'], ['linspace endet vor 1', 'Umgekehrt.'], ['arange braucht ganze Zahlen und bricht bei 0.25 ab', 'arange geht auch mit 0.25, nur Rundung kann st\u00f6ren.']],
    h: 'Bei arange z\u00e4hlt der Schritt, bei linspace die Anzahl.', z: 'Endwert: arange exklusiv, linspace inklusiv.'},
  {f: 'Wie greifst du auf die zweite Spalte einer Matrix A zu?', ok: ['`A[:, 1]`', 'Doppelpunkt f\u00fcr alle Zeilen, Spalte 1 ist die zweite.'],
    falsch: [['`A[1]`', 'Das ist die zweite Zeile.'], ['`A[:, 2]`', 'Das ist die dritte Spalte.'], ['`A(:, 2)`', 'MATLAB-Schreibweise, in Python ein Fehler.']],
    h: 'A[zeile, spalte], beide ab 0.', z: 'Zweite Spalte hat Index 1.'},
  {f: 'Du brauchst den Wert von y bei t = 0.5 s aus zwei Arrays t und y. Was ist robust?', ok: ['`np.interp(0.5, t, y)`', 'Interpoliert linear, auch wenn 0.5 nicht genau im Raster liegt.'],
    falsch: [['`y[0.5]`', 'Indizes sind ganze Zahlen: IndexError.'], ['`y[t == 0.5]` mit boolescher Maske', 'Bei Gleitkommazahlen trifft == oft nicht genau, das gibt ein leeres Array.'], ['`y[5]`', 'Nur richtig, wenn der Schritt genau 0.1 ist und bei 0 beginnt.']],
    h: 'Gleitkommazahlen nie mit == suchen.', z: 'np.interp(x_neu, x, y).'}
];
GEN.i_begriff = () => ausListe('idx', IDX);

// ---------- Vektoren und Matrizen ----------
const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
const tr = A => A[0].map((_, j) => A.map(r => r[j]));
const ew = (A, B) => A.map((r, i) => r.map((a, j) => a * B[i][j]));
const kl = () => [[rnd(-3, 4), rnd(0, 4)], [rnd(1, 4), rnd(-2, 4)]];
B.prod = ({A, Bm, art}) => {
  const code = C(IMP, `A = np.array(${pl(A)})`, `B = np.array(${pl(Bm)})`, `erg = A ${art} B`);
  const opts = {'@': [mm(A, Bm), 'Matrixprodukt: Zeile mal Spalte.'], '*': [ew(A, Bm), 'Elementweise: jedes Element mit dem an derselben Stelle.']};
  const ok = opts[art][0], falsch = art === '@' ? [[ew(A, Bm), 'Das ist A * B, elementweise.'], [mm(Bm, A), 'Das ist B @ A. Die Reihenfolge z\u00e4hlt.'], [mm(tr(A), Bm), 'A transponiert.']]
    : [[mm(A, Bm), 'Das ist A @ B. In numpy ist * elementweise, wie MATLAB .*'], [mm(Bm, A), 'Das ist B @ A.'], [ew(A, tr(Bm)), 'B transponiert.']];
  return sc('mat', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(ok)), ok, opts[art][1]),
    falsch: falsch.map(([v, w]) => o(cod(pl(v)), v, w)).concat([o('ValueError', F('ValueError'), 'Beide sind 2x2, das passt f\u00fcr beide Produkte.')]),
    hinweis: 'In numpy ist * elementweise, @ das Matrixprodukt. In MATLAB ist es umgekehrt: .* und *.',
    zw: art === '@' ? `Erstes Element: ${A[0][0]}\u00b7${Bm[0][0]} + ${A[0][1]}\u00b7${Bm[1][0]} = ${ok[0][0]}.` : `Erstes Element: ${A[0][0]}\u00b7${Bm[0][0]} = ${ok[0][0]}.`,
    weg: [`A ${art} B = ${pl(ok)}.`, art === '@' ? 'MATLAB: A*B.' : 'MATLAB: A.*B.'],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.m_prod = () => { const A = kl(), Bm = kl(); if (JSON.stringify(mm(A, Bm)) === JSON.stringify(ew(A, Bm))) return null; return B.prod({A, Bm, art: pick(['@', '*'])}); };

B.solve = ({A, x}) => {
  const b = A.map(r => r[0] * x[0] + r[1] * x[1]);
  const code = C(IMP, `A = np.array(${pl(A)})`, `b = np.array(${pl(b)})`, 'erg = np.linalg.solve(A, b)');
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const At = tr(A), dt = det;
  const xt = [(b[0] * At[1][1] - At[0][1] * b[1]) / dt, (At[0][0] * b[1] - b[0] * At[1][0]) / dt];
  return sc('mat', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(x)), x, Tx`L\u00f6sung von $Ax = b$, MATLAB A\b.`),
    falsch: [o(cod(pl(xt)), xt, 'Das l\u00f6st A transponiert.'),
      o(cod(pl([b[0] / A[0][0], b[1] / A[1][1]])), [b[0] / A[0][0], b[1] / A[1][1]], 'Nur durch die Diagonale geteilt, die Kopplung vergessen.'),
      o(cod(pl([x[1], x[0]])), [x[1], x[0]], 'Reihenfolge der Unbekannten vertauscht.'),
      o(cod(pl(A.map(r => r[0] * b[0] + r[1] * b[1]))), A.map(r => r[0] * b[0] + r[1] * b[1]), 'Das ist A @ b, kein Gleichungssystem gel\u00f6st.')],
    hinweis: Tx`np.linalg.solve(A, b) l\u00f6st $Ax = b$. Kontrolle: A @ erg muss b geben.`,
    zw: Tx`Probe: Zeile 1 $${A[0][0]}x_1 ${sg(A[0][1], 'x_2')} = ${b[0]}$.`,
    weg: [Tx`$${A[0][0]}\cdot${pa(x[0])} + ${pa(A[0][1])}\cdot${pa(x[1])} = ${b[0]}$, $${A[1][0]}\cdot${pa(x[0])} + ${A[1][1]}\cdot${pa(x[1])} = ${b[1]}$.`, `erg = ${pl(x)}.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.m_solve = () => { const A = [[rnd(1, 5), rnd(-3, 3)], [rnd(-2, 3), rnd(1, 5)]]; if (A[0][0] * A[1][1] - A[0][1] * A[1][0] === 0 || A[0][1] === 0 || A[1][0] === 0) return null; return B.solve({A, x: [rnd(-4, 5), rnd(-4, 5)]}); };

const SHAPES = [
  () => { const n = rnd(2, 5), m = rnd(1, 4); return {code: C(IMP, `x = np.zeros((${n}, ${m}))`, 'print(x.shape)'), ok: `(${n}, ${m})`, f: [[`(${m}, ${n})`, 'Zuerst Zeilen, dann Spalten.'], [`(${n * m},)`, 'Ein Tupel als Form gibt eine Matrix.'], ['TypeError', 'Die Form als Tupel ist richtig. np.zeros(n, m) w\u00e4re der Fehler.']], h: 'np.zeros((zeilen, spalten)).'}; },
  () => { const n = rnd(2, 4), m = rnd(2, 4); if (n === m) return null; return {code: C(IMP, `A = np.ones((${n}, ${m}))`, 'print(A.T.shape)'), ok: `(${m}, ${n})`, f: [[`(${n}, ${m})`, '.T vertauscht Zeilen und Spalten.'], [`(${n * m},)`, '.T macht keinen Vektor.'], ['AttributeError', '.T gibt es f\u00fcr jedes Array.']], h: 'Transponieren vertauscht die Form.'}; },
  () => { const n = rnd(2, 4), m = rnd(2, 4); if (n === m) return null; return {code: C(IMP, `A = np.ones((${n}, ${m}))`, `v = np.ones(${m})`, 'print((A @ v).shape)'), ok: `(${n},)`, f: [[`(${m},)`, 'Das Ergebnis hat so viele Elemente wie A Zeilen.'], [`(${n}, 1)`, 'Ein 1D-Vektor bleibt 1D, kein Spaltenvektor.'], ['ValueError', 'A hat ' + m + ' Spalten, v hat ' + m + ' Elemente, das passt.']], h: '(n x m) @ (m) gibt (n).'}; },
  () => { const n = rnd(3, 5); return {code: C(IMP, `x = np.array([${Array.from({length: n}, (_, i) => '[' + (i + 1) + ']').join(', ')}])`, 'print(x.shape)'), ok: `(${n}, 1)`, f: [[`(${n},)`, 'Jedes Element ist eine eigene Liste: Spaltenvektor.'], [`(1, ${n})`, 'Das w\u00e4re eine Zeile.'], [`(${n}, ${n})`, 'Nur eine Spalte.']], h: 'Liste von Listen: \u00e4ussere Liste = Zeilen.'}; },
  () => { const n = rnd(3, 6); return {code: C(IMP, `x = np.zeros(${n}, 1)`, 'print(x.shape)'), ok: 'TypeError', f: [[`(${n}, 1)`, 'Das w\u00e4re np.zeros((n, 1)) mit Tupel. Das zweite Argument ist der Datentyp.'], [`(${n},)`, 'Es kommt gar nicht bis zur Form.'], [`(1, ${n})`, 'Es kommt gar nicht bis zur Form.']], h: 'Das zweite Argument von np.zeros ist dtype, nicht die Spaltenzahl.'}; }
];
GEN.m_shape = () => {
  const s = pick(SHAPES)(); if (!s) return null;
  const istF = x => /Error$/.test(x);
  const W = x => (istF(x) ? F(x) : x);
  return sc('mat', {code: s.code, frage: 'Was gibt der Code aus?',
    ok: o(cod(s.ok), W(s.ok), istF(s.ok) ? 'np.zeros(3, 1) liest 1 als Datentyp: TypeError.' : `Die Form ist ${s.ok}.`),
    falsch: s.f.map(([t, w]) => o(cod(t), W(t), w)),
    hinweis: s.h, zw: 'shape ist ein Tupel (Zeilen, Spalten). Ein 1D-Array hat (n,).',
    weg: [s.h, `Ausgabe: ${s.ok}.`], chk: {lauf: s.code, aus: true}, min: 1});
};

B.eig = ({p1, p2}) => {
  const A = [[0, 1], [-p1 * p2, -(p1 + p2)]];
  const code = C(IMP, `A = np.array(${pl(A)})`, 'erg = np.sort(np.linalg.eigvals(A).real)');
  const ok = [-Math.max(p1, p2), -Math.min(p1, p2)];
  return sc('mat', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(ok)), ok, Tx`$\det(\lambda I - A) = \lambda^2 + ${p1 + p2}\lambda + ${p1 * p2} = (\lambda + ${p1})(\lambda + ${p2})$.`),
    falsch: [o(cod(pl([Math.min(p1, p2), Math.max(p1, p2)])), [Math.min(p1, p2), Math.max(p1, p2)], 'Vorzeichen vergessen: Nullstellen von (\u03bb + p) liegen bei -p.'),
      o(cod(pl([-(p1 + p2), 0])), [-(p1 + p2), 0], 'Die Diagonale ist nur bei Dreiecksmatrizen gleich den Eigenwerten.'),
      o(cod(pl([-(p1 * p2), -(p1 + p2)].sort((a, b) => a - b))), [-(p1 * p2), -(p1 + p2)].sort((a, b) => a - b), 'Das sind die Koeffizienten, nicht die Nullstellen.'),
      o(cod(pl([-p1 * p2, 1])), [-p1 * p2, 1], 'Die erste Spalte und Zeile gelesen.')],
    hinweis: Tx`Begleitmatrix $\begin{pmatrix}0 & 1\\ -a_0 & -a_1\end{pmatrix}$ hat das charakteristische Polynom $\lambda^2 + a_1\lambda + a_0$.`,
    zw: Tx`$\lambda^2 + ${p1 + p2}\lambda + ${p1 * p2} = 0$.`,
    weg: [Tx`$\lambda^2 + ${p1 + p2}\lambda + ${p1 * p2} = (\lambda + ${p1})(\lambda + ${p2})$.`, `Sortiert: ${pl(ok)}. Die Eigenwerte sind die Pole des Systems.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.m_eig = () => { const p1 = rnd(1, 6), p2 = rnd(1, 9); if (p1 === p2) return null; return B.eig({p1, p2}); };

const MAT = [
  {f: 'Ein Zustandsraummodell rechnet x_neu = A * x mit numpy-Arrays. Was passiert?', ok: ['Es rechnet ohne Fehler elementweise, also falsch', 'Mit Broadcasting passt die Form, das Ergebnis ist aber kein Matrixprodukt. Richtig: A @ x.'],
    falsch: [['Es gibt einen ValueError', 'Broadcasting macht die Formen passend, es kommt kein Fehler.'], ['Es rechnet das Matrixprodukt wie MATLAB', 'In numpy ist * elementweise.'], ['Es rechnet richtig, solange A quadratisch ist und b passt', 'Auch bei quadratischen Matrizen ist * elementweise.']],
    h: 'Was bedeutet * in numpy?', z: 'MATLAB A*x ist Python A @ x.'},
  {f: 'Wie l\u00f6st du ein Gleichungssystem A x = b am saubersten?', ok: ['`np.linalg.solve(A, b)`', 'Direkt gel\u00f6st, genauer und schneller als mit der Inversen.'],
    falsch: [['`np.linalg.inv(A) * b` f\u00fcr jedes b', 'Inverse mal b elementweise, also falsch.'], ['`b / A`', 'Elementweise Division, kein Gleichungssystem.'], ['`A \\ b`', 'Der Backslash ist MATLAB.']],
    h: 'MATLAB A\\b hat eine direkte Entsprechung in numpy.linalg.', z: 'np.linalg.solve.'},
  {f: 'Wie setzt du in numpy eine Blockmatrix [A B; C D] zusammen?', ok: ['`np.block([[A, B], [C, D]])`', 'Liste von Zeilen, jede Zeile eine Liste von Bl\u00f6cken.'],
    falsch: [['`[A, B; C, D]`', 'MATLAB-Syntax, in Python ein SyntaxError.'], ['`np.array([A, B, C, D]).T` als Block', 'Das stapelt vier Matrizen in eine dritte Dimension.'], ['`A + B + C + D`', 'Das addiert.']],
    h: 'Es gibt eine Funktion, die wie MATLAB Bl\u00f6cke anordnet.', z: 'np.block.'}
];
GEN.m_begriff = () => ausListe('mat', MAT);

// ---------- Plots ----------
B.subplots = ({r, c}) => {
  const code = C('import matplotlib.pyplot as plt', `fig, ax = plt.subplots(${r}, ${c})`, 'print(ax.shape)');
  const ok = r === 1 || c === 1 ? `(${r * c},)` : `(${r}, ${c})`;
  const kand = [`(${r}, ${c})`, `(${c}, ${r})`, `(${r * c},)`, `(${r * c}, 1)`].filter(x => x !== ok);
  return sc('plot', {code, frage: 'Was gibt der Code aus?',
    ok: o(cod(ok), ok, r === 1 || c === 1 ? 'Bei einer Zeile oder Spalte ist ax ein 1D-Array: ax[0], ax[1], ...' : 'Gitter: ax[zeile, spalte].'),
    falsch: kand.map(t => o(cod(t), t, t === `(${c}, ${r})` ? 'Zuerst Zeilen, dann Spalten.' : (r === 1 || c === 1) && t === `(${r}, ${c})` ? 'matplotlib entfernt die Dimension 1: ax ist 1D.' : 'Nicht die Form, die subplots liefert.')),
    hinweis: 'plt.subplots(zeilen, spalten). Ist eine der beiden 1, wird ax ein 1D-Array.',
    zw: 'MATLAB subplot(2,1,1) ist hier ax[0].',
    weg: [`ax.shape = ${ok}.`, r === 1 || c === 1 ? 'Darum schreibt man ax[0].plot(...), nicht ax[0, 0].' : `Oben links ist ax[0, 0], unten rechts ax[${r - 1}, ${c - 1}].`],
    chk: {lauf: code, aus: true}, min: 1});
};
GEN.p_subplots = () => { const r = rnd(1, 3), c = rnd(1, 3); if (r * c === 1 || r === c) return null; return B.subplots({r, c}); };

B.logspace = ({a, b, n, k}) => {
  const code = C(IMP, `w = np.logspace(${a}, ${b}, ${n})`, `erg = w[${k}]`);
  const ex = a + k * (b - a) / (n - 1), ok = Math.pow(10, ex);
  return sc('plot', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`Exponenten gleichm\u00e4ssig von ${a} bis ${b}: $10^{${pz(ex)}}$.`),
    falsch: [o(cod(pz(ex)), ex, 'Das ist der Exponent, nicht der Wert.'),
      o(cod(pz(Math.pow(10, a) + k * (Math.pow(10, b) - Math.pow(10, a)) / (n - 1))), Math.pow(10, a) + k * (Math.pow(10, b) - Math.pow(10, a)) / (n - 1), 'Linear verteilt wie linspace.'),
      o(cod(pz(Math.pow(10, a + (k + 1) * (b - a) / (n - 1)))), Math.pow(10, a + (k + 1) * (b - a) / (n - 1)), 'Einen Index zu weit.')],
    hinweis: Tx`logspace(a, b, n) gibt $10^a$ bis $10^b$, die Exponenten wie linspace(a, b, n).`,
    zw: Tx`Exponent bei Index ${k}: $${a} + ${k}\cdot\frac{${b} - (${a})}{${n - 1}} = ${pz(ex)}$.`,
    weg: [Tx`Exponent $${pz(ex)}$, Wert $10^{${pz(ex)}} = ${pz(ok)}$.`, 'Typisch f\u00fcr Bode: w = np.logspace(-2, 2, 500).'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.p_logspace = () => { const a = pick([-2, -1, 0]), b = a + pick([2, 3, 4]), n = b - a + 1; return B.logspace({a, b, n: pick([n, 2 * n - 1]), k: rnd(1, n - 2 > 1 ? n - 2 : 1)}); };

const PLOT = [
  {f: 'Du willst einen Bode-Betrag in dB \u00fcber der Frequenz zeichnen. Welche Funktion?', ok: ['`plt.semilogx(w, magdB)`', 'Frequenz logarithmisch, dB sind schon logarithmisch, also linear auftragen.'],
    falsch: [['`plt.loglog(w, magdB)`', 'dB sind oft negativ, eine log-Achse geht da nicht.'], ['`plt.plot(w, magdB)`', 'Lineare Frequenzachse quetscht die tiefen Frequenzen zusammen.'], ['`plt.semilogy(w, magdB)`', 'Log-Achse auf der falschen Seite.']],
    h: 'Welche Achse ist bei Bode logarithmisch?', z: 'x log, y in dB linear.'},
  {f: 'Was macht plt.show() in einem Skript?', ok: ['Es \u00f6ffnet die Fenster mit allen Figuren', 'Ohne plt.show() sieht man in einem Skript ausserhalb von Spyder oder Jupyter nichts.'],
    falsch: [['Es speichert das Bild als PNG', 'Dazu dient plt.savefig.'], ['Es l\u00f6scht die Figur', 'Das macht plt.close oder plt.clf.'], ['Es ist n\u00f6tig, damit plot \u00fcberhaupt rechnet und Daten speichert', 'Gezeichnet wird schon vorher, show zeigt nur an.']],
    h: 'Denk an ein Skript, das aus der Konsole l\u00e4uft.', z: 'show zeigt an, savefig speichert.'},
  {f: 'Wie zeichnest du zwei Kurven untereinander mit gemeinsamer Zeitachse?', ok: ['`fig, ax = plt.subplots(2, 1, sharex=True)`', 'Zwei Zeilen, eine Spalte, gemeinsame x-Achse.'],
    falsch: [['`plt.subplots(1, 2)`', 'Das sind zwei nebeneinander.'], ['Zweimal `plt.plot` hintereinander, dann `plt.show()`', 'Beide Kurven landen im selben Bild.'], ['`plt.figure(2)`', 'Das \u00f6ffnet ein zweites Fenster.']],
    h: 'subplots(zeilen, spalten).', z: 'MATLAB subplot(2,1,1) und subplot(2,1,2).'}
];
GEN.p_begriff = () => ausListe('plot', PLOT);

// ---------- Typische Fehler ----------
B.xor = ({a, b}) => {
  const code = C(`erg = ${a} ^ ${b}`);
  return sc('fehl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(a ^ b), a ^ b, `^ ist bitweises XOR: ${a.toString(2)} XOR ${b.toString(2)} = ${(a ^ b).toString(2)} bin\u00e4r.`),
    falsch: [o(cod(Math.pow(a, b)), Math.pow(a, b), 'Das w\u00e4re a**b. In Python ist ^ keine Potenz.'),
      o(cod(a * b), a * b, 'Multiplikation.'),
      o('TypeError', F('TypeError'), 'Mit ganzen Zahlen geht ^ ohne Fehler. Erst mit Floats gibt es einen TypeError.')],
    hinweis: 'Potenz in Python: **. Das Zeichen ^ ist bitweises XOR.',
    zw: `Bin\u00e4r: ${a} = ${a.toString(2)}, ${b} = ${b.toString(2)}.`,
    weg: [`${a.toString(2)} XOR ${b.toString(2)} = ${(a ^ b).toString(2)} = ${a ^ b}.`, 'Gef\u00e4hrlich: kein Fehler, nur ein falscher Wert.'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_xor = () => { const a = rnd(2, 9), b = rnd(2, 3); if ((a ^ b) === Math.pow(a, b)) return null; return B.xor({a, b}); };

B.liste = ({L, k}) => {
  const code = C(IMP, `L = ${pl(L)}`, `erg = L * ${k}`);
  const rep = [].concat(...Array(k).fill(L));
  return sc('fehl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(rep)), rep, 'Eine Liste mal k h\u00e4ngt sie k-mal aneinander.'),
    falsch: [o(cod(pl(L.map(x => x * k))), L.map(x => x * k), 'So rechnet erst np.array(L) * k.'),
      o('TypeError', F('TypeError'), 'Liste mal ganze Zahl ist erlaubt.'),
      o(cod(pl(L.map(x => x + k))), L.map(x => x + k), 'Addiert statt multipliziert.')],
    hinweis: 'Python-Listen sind keine Vektoren. Rechnen nur mit np.array.',
    zw: 'Was macht [1, 2] * 2 mit einer Liste?',
    weg: [`L * ${k} = ${pl(rep)}.`, `np.array(L) * ${k} = ${pl(L.map(x => x * k))}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_liste = () => B.liste({L: [rnd(1, 4), rnd(5, 9)], k: rnd(2, 3)});

B.range = ({a, b}) => {
  const code = C('n = 0', `for k in range(${a}, ${b}):`, '    n = n + k', 'erg = n');
  let s = 0; for (let k = a; k < b; k++) s += k;
  return sc('fehl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(s), s, `range(${a}, ${b}) l\u00e4uft von ${a} bis ${b - 1}.`),
    falsch: [o(cod(s + b), s + b, `Das Ende ${b} mitgez\u00e4hlt, range schliesst es aus.`),
      o(cod(s - a), s - a, 'Den Start vergessen, er ist dabei.'),
      o(cod(b - a), b - a, 'Das ist die Anzahl der Durchl\u00e4ufe, nicht die Summe.')],
    hinweis: 'range(a, b) gibt a, a+1, ..., b-1. MATLAB a:b hat b dabei.',
    zw: `Werte: ${Array.from({length: b - a}, (_, i) => a + i).join(', ')}.`,
    weg: [`${Array.from({length: b - a}, (_, i) => a + i).join(' + ')} = ${s}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_range = () => { const a = rnd(0, 3); return B.range({a, b: a + rnd(3, 5)}); };

B.sinus = ({g, fn}) => {
  const code = C(IMP, `erg = np.${fn}(${g})`);
  const f = fn === 'sin' ? Math.sin : Math.cos, ok = f(g), grad = f(g * PI / 180);
  return sc('fehl', {code, frage: `Welchen Wert hat \`erg\` ungef\u00e4hr? Gemeint waren ${g} Grad.`,
    ok: o(cod(pz(ok, 3)), ok, `np.${fn} rechnet in Radiant: ${g} rad sind ${pz(g * 180 / PI, 3)} Grad.`),
    falsch: [o(cod(pz(grad, 3)), grad, `Das w\u00e4re np.${fn}(np.deg2rad(${g})).`),
      o(cod(pz(fn === 'sin' ? Math.cos(g * PI / 180) : Math.sin(g * PI / 180), 3)), fn === 'sin' ? Math.cos(g * PI / 180) : Math.sin(g * PI / 180), 'Sinus und Cosinus vertauscht und in Grad.'),
      o('TypeError', F('TypeError'), 'Jede Zahl ist als Winkel erlaubt.')],
    hinweis: 'Alle Winkelfunktionen in numpy erwarten Radiant.',
    zw: `Grad in Radiant: np.deg2rad(${g}) = ${pz(g * PI / 180)}.`,
    weg: [`np.${fn}(${g}) = ${pz(ok)}.`, `Richtig f\u00fcr Grad: np.${fn}(np.deg2rad(${g})) = ${pz(grad)}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_sinus = () => B.sinus({g: pick([30, 45, 60, 90, 120]), fn: pick(['sin', 'cos'])});

B.kopie = ({x, v, mit}) => {
  const code = C(IMP, `x = np.array(${pl(x)})`, mit ? 'y = x.copy()' : 'y = x', `y[0] = ${v}`, 'erg = x[0]');
  const ok = mit ? x[0] : v;
  return sc('fehl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(ok), ok, mit ? 'copy() legt ein neues Array an, x bleibt.' : 'y = x kopiert nicht. Beide Namen zeigen auf dasselbe Array.'),
    falsch: [o(cod(mit ? v : x[0]), mit ? v : x[0], mit ? 'Mit copy() ist y unabh\u00e4ngig.' : 'Nur mit y = x.copy() bliebe x unver\u00e4ndert.'),
      o(cod(x[1]), x[1], 'Index 0 ist das erste Element.'),
      o('NameError', F('NameError'), 'Alle Namen sind definiert.')],
    hinweis: 'Zuweisung mit = erzeugt bei Arrays und Listen keine Kopie.',
    zw: mit ? 'Was macht copy()?' : 'Zeigen x und y auf dasselbe Objekt?',
    weg: [mit ? 'y ist eine Kopie, die \u00c4nderung trifft nur y.' : `y[0] = ${v} \u00e4ndert auch x[0].`, `erg = ${ok}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_kopie = () => { const x = zufallsliste(3); const v = 99; return B.kopie({x, v, mit: zufall() < 0.4}); };

B.idxerr = ({n}) => {
  const code = C(IMP, `x = np.arange(${n})`, `erg = x[${n}]`);
  return sc('fehl', {code, frage: 'Was passiert?',
    ok: o('IndexError', F('IndexError'), `x hat ${n} Elemente mit Index 0 bis ${n - 1}.`),
    falsch: [o(cod(n - 1), n - 1, `Das w\u00e4re x[-1] oder x[${n - 1}].`), o(cod(n), n, `${n} ist kein Element von np.arange(${n}).`), o(cod(0), 0, 'Python springt nicht an den Anfang zur\u00fcck.')],
    hinweis: 'np.arange(n) gibt 0, 1, ..., n-1.',
    zw: `Gr\u00f6sster Index: ${n - 1}.`,
    weg: [`x[${n}] liegt hinter dem Ende: IndexError.`, 'MATLAB x(end) entspricht x[-1].'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.f_index = () => B.idxerr({n: rnd(4, 9)});

const FEHL = [
  {f: 'Welche Zeile rechnet 3 hoch 2?', ok: ['`3**2`', 'Potenz ist ** in Python.'], falsch: [['`3^2`', 'XOR, gibt 1.'], ['`pow(3; 2)`', 'Strichpunkt ist kein Argumenttrenner.'], ['`3.^2`', 'MATLAB-Syntax.']], h: 'Zwei Sterne.', z: '**'},
  {f: 'Was gibt np.log(100)?', ok: ['etwa 4.605, ln', 'np.log ist ln. Zehnerlogarithmus: np.log10.'], falsch: [['2', 'Das w\u00e4re np.log10(100).'], ['einen Fehler, log braucht Basis', 'np.log(100) ist erlaubt.'], ['6.64', 'Das w\u00e4re log2.']], h: 'Wie heisst der Zehnerlogarithmus in numpy?', z: 'ln = np.log, lg = np.log10.'},
  {f: 'Was ist 7 // 2 und 7 / 2 in Python 3?', ok: ['3 und 3.5', '// ist Ganzzahldivision, / ergibt immer ein Float.'], falsch: [['3.5 und 3.5', '// rundet ab.'], ['3 und 3', 'In Python 3 ist / keine Ganzzahldivision mehr.'], ['4 und 3.5', '// rundet ab, nicht auf.']], h: 'Zwei Schr\u00e4gstriche.', z: '//'},
  {f: 'Warum ist for j in range(3): ... gef\u00e4hrlich, wenn danach z = 3 + 4*j folgt?', ok: ['j ist die Zahl 2, z wird 11 statt komplex', 'Die imagin\u00e4re Einheit schreibt man 1j, nie j allein.'], falsch: [['Python verbietet j als Variable', 'j ist ein normaler Name.'], ['range(3) gibt komplexe Zahlen', 'range gibt ganze Zahlen.'], ['Es ist nicht gef\u00e4hrlich, 4*j bleibt imagin\u00e4r wie in MATLAB', 'Ohne Zahl davor ist j eine Variable.']], h: 'Ist j in Python reserviert?', z: '4j vs. 4*j.'}
];
GEN.f_begriff = () => ausListe('fehl', FEHL);

// ======================= Kapitel 2: Rechnen =======================
// ---------- Komplexe Zahlen ----------
B.betrag = ({a, b}) => {
  const z = cx(a, b), code = C(IMP, `z = ${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}j`, 'erg = [abs(z), np.angle(z, deg=True)]');
  const r = cabs(z), w = deg(carg(z)), naiv = deg(Math.atan(b / a));
  const tx = v => cod(pl([v[0], v[1]], 4));
  return sc('kompl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx([r, w]), [r, w], `Betrag mit Pythagoras, Winkel mit Quadrant (np.angle rechnet wie atan2).`),
    falsch: [o(tx([r, naiv]), [r, naiv], 'arctan(b/a) ohne Quadrant. Bei negativem Realteil fehlen 180 Grad.'),
      o(tx([r, carg(z)]), [r, carg(z)], 'Winkel in Radiant, aber deg=True gibt Grad.'),
      o(tx([a * a + b * b, w]), [a * a + b * b, w], 'Betrag ohne Wurzel.'),
      o(tx([Math.abs(a) + Math.abs(b), w]), [Math.abs(a) + Math.abs(b), w], 'Betr\u00e4ge addiert statt Pythagoras.')],
    hinweis: Tx`abs(z) = $\sqrt{a^2 + b^2}$. np.angle(z, deg=True) liefert den Winkel zwischen $-180^\circ$ und $180^\circ$ im richtigen Quadranten.`,
    zw: Tx`Quadrant: Realteil ${a < 0 ? 'negativ' : 'positiv'}, Imagin\u00e4rteil ${b < 0 ? 'negativ' : 'positiv'}.`,
    weg: [Tx`$\vert z\vert = \sqrt{${a * a} + ${b * b}} = ${pz(r)}$.`, Tx`Winkel $${pz(w)}^\circ$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.c_betrag = () => { const a = pick([-4, -3, -2, -1, 1, 2, 3, 5]), b = pick([-4, -3, -2, 2, 3, 4]); if (a > 0 && zufall() < 0.6) return null; return B.betrag({a, b}); };

B.polar = ({r, phi}) => {
  const code = C(IMP, `z = ${r} * np.exp(1j * np.deg2rad(${phi}))`, 'erg = [z.real, z.imag]');
  const p = phi * PI / 180, ok = [r * Math.cos(p), r * Math.sin(p)];
  const tx = v => cod(pl(v, 4));
  return sc('kompl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx(ok), ok, Tx`$r\cos\varphi$ und $r\sin\varphi$.`),
    falsch: [o(tx([r * Math.cos(phi), r * Math.sin(phi)]), [r * Math.cos(phi), r * Math.sin(phi)], 'Grad als Radiant gerechnet. Hier steht aber deg2rad.'),
      o(tx([r * Math.sin(p), r * Math.cos(p)]), [r * Math.sin(p), r * Math.cos(p)], 'Sinus und Cosinus vertauscht.'),
      o(tx([r, phi]), [r, phi], 'Das ist die Polarform selbst.'),
      o(tx([r * Math.cos(p), -r * Math.sin(p)]), [r * Math.cos(p), -r * Math.sin(p)], 'Konjugiert.')],
    hinweis: Tx`$re^{j\varphi} = r\cos\varphi + jr\sin\varphi$, Winkel in Radiant.`,
    zw: Tx`$\varphi = ${phi}^\circ = ${pz(p)}$ rad.`,
    weg: [Tx`$${r}\cos(${phi}^\circ) = ${pz(ok[0])}$, $${r}\sin(${phi}^\circ) = ${pz(ok[1])}$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.c_polar = () => B.polar({r: pick([2, 5, 10, 230, 400]), phi: pick([-120, -60, -30, 30, 45, 60, 120, 150])});

B.imp = ({U, R, L, Cc, f, art}) => {
  const w = 2 * PI * f, ZL = cx(0, w * L), ZC = cdiv(cx(1), cx(0, w * Cc));
  const Z = art === 'RL' ? cadd(cx(R), ZL) : art === 'RC' ? cadd(cx(R), ZC) : cadd(cadd(cx(R), ZL), ZC);
  const I = cdiv(cx(U), Z), ok = [cabs(I), deg(carg(I))];
  const zeile = art === 'RL' ? 'Z = R + 1j*w*L' : art === 'RC' ? 'Z = R + 1/(1j*w*C)' : 'Z = R + 1j*w*L + 1/(1j*w*C)';
  const code = C(IMP, `U, R, L, C, f = ${U}, ${R}, ${L}, ${Cc}, ${f}`, 'w = 2*np.pi*f', zeile, 'I = U/Z', 'erg = [abs(I), np.angle(I, deg=True)]');
  const tx = v => cod(pl(v, 4));
  const ohne2pi = (() => { const w2 = f; const Z2 = art === 'RL' ? cadd(cx(R), cx(0, w2 * L)) : art === 'RC' ? cadd(cx(R), cdiv(cx(1), cx(0, w2 * Cc))) : cadd(cadd(cx(R), cx(0, w2 * L)), cdiv(cx(1), cx(0, w2 * Cc))); const I2 = cdiv(cx(U), Z2); return [cabs(I2), deg(carg(I2))]; })();
  const summe = U / (R + (art === 'RC' ? 0 : w * L) + (art === 'RL' ? 0 : 1 / (w * Cc)));
  return sc('kompl', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx(ok), ok, `Komplex gerechnet: Z = ${pc(Z)} Ohm.`),
    falsch: [o(tx(ohne2pi), ohne2pi, 'Mit f statt w = 2 pi f gerechnet.'),
      o(tx([summe, 0]), [summe, 0], 'Betr\u00e4ge addiert, als w\u00e4ren alle Spannungen in Phase.'),
      o(tx([ok[0], -ok[1]]), [ok[0], -ok[1]], 'Vorzeichen des Winkels: Der Strom eilt bei induktiver Last nach (negativer Winkel), bei kapazitiver vor.'),
      o(tx([cabs(Z), deg(carg(Z))]), [cabs(Z), deg(carg(Z))], 'Das ist Z, nicht I.')],
    hinweis: 'Impedanzen komplex addieren, dann I = U/Z. Klammern bei 1/(1j*w*C).',
    zw: `w = ${pz(w)} rad/s, Z = ${pc(Z)} Ohm.`,
    weg: [`Z = ${pc(Z)} Ohm, |Z| = ${pz(cabs(Z))} Ohm.`, Tx`$\vert I\vert = \frac{${U}}{${pz(cabs(Z))}} = ${pz(ok[0])}$ A, Winkel $${pz(ok[1])}^\circ$.`],
    chk: {lauf: code, var: 'erg'}, min: 3});
};
GEN.c_imp = () => B.imp({U: pick([10, 100, 230]), R: pick([5, 10, 22, 47, 100]), L: pick([0.01, 0.05, 0.1, 0.2]), Cc: pick([10e-6, 47e-6, 100e-6, 220e-6]), f: pick([50, 60, 100]), art: pick(['RL', 'RC', 'RLC'])});

B.klammer = ({w, Cc}) => {
  const code = C(IMP, `w, C = ${w}, ${Cc}`, 'erg = 1/1j*w*C');
  const ok = cx(0, -w * Cc), richtig = cx(0, -1 / (w * Cc));
  return sc('kompl', {code, frage: 'Gemeint war die Impedanz eines Kondensators. Welchen Wert hat `erg` wirklich?',
    ok: o(cod(pc(ok)), ok, 'Von links nach rechts: (1/1j) * w * C = -1j * w * C.'),
    falsch: [o(cod(pc(richtig)), richtig, 'Das w\u00e4re 1/(1j*w*C) mit Klammern.'),
      o(cod(pc(cx(0, w * Cc))), cx(0, w * Cc), '1/1j ist -1j, nicht +1j.'),
      o('SyntaxError', F('SyntaxError'), 'Die Zeile ist g\u00fcltiges Python, nur falsch gemeint.')],
    hinweis: 'Punkt vor Strich, gleichrangige Operatoren von links nach rechts.',
    zw: '1/1j = -1j.',
    weg: [`1/1j*w*C = -1j * ${w} * ${Cc} = ${pc(ok)}.`, `Gemeint: 1/(1j*w*C) = ${pc(richtig)} Ohm.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.c_klammer = () => B.klammer({w: pick([100, 314.16, 1000]), Cc: pick([1e-3, 1e-4, 1e-5])});

B.leistung = ({U, I, phi}) => {
  const Uz = cx(U, 0), Iz = cx(I * Math.cos(phi * PI / 180), I * Math.sin(phi * PI / 180));
  const S = cmul(Uz, cconj(Iz)), ohne = cmul(Uz, Iz);
  const code = C(IMP, `U = ${U}`, `I = ${I} * np.exp(1j * np.deg2rad(${phi}))`, 'S = U * np.conj(I)', 'erg = [S.real, S.imag]');
  const tx = v => cod(pl(v, 4));
  return sc('kompl', {code, frage: 'Welchen Wert hat `erg` (P und Q)?',
    ok: o(tx([S.re, S.im]), [S.re, S.im], Tx`$\underline S = \underline U\,\underline I^*$: induktiv (Strom nacheilend) gibt $Q > 0$.`),
    falsch: [o(tx([ohne.re, ohne.im]), [ohne.re, ohne.im], 'Ohne conj: Q hat das falsche Vorzeichen.'),
      o(tx([U * I, 0]), [U * I, 0], 'Scheinleistung als Wirkleistung genommen.'),
      o(tx([S.im, S.re]), [S.im, S.re], 'P und Q vertauscht.')],
    hinweis: 'Mit Effektivwertzeigern: S = U * np.conj(I), P = S.real, Q = S.imag.',
    zw: Tx`$S = ${U}\cdot${I} = ${U * I}$ VA, $\cos(${-phi}^\circ) = ${pz(Math.cos(phi * PI / 180))}$.`,
    weg: [Tx`$P = ${U}\cdot${I}\cos(${-phi}^\circ) = ${pz(S.re)}$ W, $Q = ${pz(S.im)}$ var.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.c_leistung = () => B.leistung({U: pick([100, 230, 400]), I: pick([2, 5, 10]), phi: pick([-60, -45, -30, 30, 45])});

const KOMPL = [
  {f: 'Wie schreibst du 3 + 4j in Python?', ok: ['`3 + 4j`', 'j klebt direkt an der Zahl.'], falsch: [['`3 + 4i`', 'i gibt es nicht, SyntaxError.'], ['`3 + 4*j`', 'j allein ist eine Variable.'], ['`complex(3; 4)`', 'Strichpunkt statt Komma.']], h: 'Die imagin\u00e4re Einheit ist 1j.', z: 'Zahl direkt gefolgt von j.'},
  {f: 'Was liefert np.angle(z) ohne weitere Angabe?', ok: ['Den Winkel in Radiant', 'Grad nur mit deg=True.'], falsch: [['Den Winkel in Grad', 'Erst mit deg=True.'], ['Den Betrag', 'Das ist abs(z).'], ['Den Winkel zwischen 0 und 360 Grad', 'Bereich -pi bis pi.']], h: 'Standard in numpy sind Radiant.', z: 'np.angle(z, deg=True).'},
  {f: 'Warum braucht man np.unwrap beim Phasengang?', ok: ['np.angle springt bei -180 auf +180 Grad', 'unwrap entfernt die 360-Grad-Spr\u00fcnge.'], falsch: [['Weil np.angle Radiant liefert', 'Das l\u00f6st np.degrees.'], ['Weil der Betrag sonst negativ wird', 'Der Betrag ist nie negativ.'], ['Weil komplexe Arrays sonst gar nicht geplottet werden k\u00f6nnen', 'Man plottet Betrag und Phase getrennt.']], h: 'Welcher Wertebereich hat np.angle?', z: 'Sprung bei -180 Grad.'}
];
GEN.c_begriff = () => ausListe('kompl', KOMPL);

// ---------- Polynome ----------
B.roots = ({a, b}) => {
  const p = [1, a + b, a * b], code = C(IMP, `erg = np.sort(np.roots(${pl(p)}).real)`);
  const ok = [-Math.max(a, b), -Math.min(a, b)];
  return sc('poly', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(ok)), ok, Tx`$s^2 + ${a + b}s + ${a * b} = (s + ${a})(s + ${b})$.`),
    falsch: [o(cod(pl([Math.min(a, b), Math.max(a, b)])), [Math.min(a, b), Math.max(a, b)], 'Vorzeichen: (s + a) = 0 bei s = -a.'),
      o(cod(pl([-1 / Math.min(a, b), -1 / Math.max(a, b)])), [-1 / Math.min(a, b), -1 / Math.max(a, b)], 'Koeffizienten aufsteigend gelesen. np.roots will die h\u00f6chste Potenz zuerst.'),
      o(cod(pl([-(a + b), -(a * b)].sort((x, y) => x - y))), [-(a + b), -(a * b)].sort((x, y) => x - y), 'Das sind die Koeffizienten.')],
    hinweis: 'np.roots([a_n, ..., a_1, a_0]): h\u00f6chste Potenz zuerst, wie MATLAB roots.',
    zw: Tx`Zwei Zahlen mit Summe ${a + b} und Produkt ${a * b}.`,
    weg: [Tx`$(s + ${a})(s + ${b}) = s^2 + ${a + b}s + ${a * b}$.`, `Nullstellen ${pl(ok)}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.p_roots = () => { const a = rnd(1, 6), b = rnd(1, 10); if (a === b) return null; return B.roots({a, b}); };

B.polyval = ({p, x}) => {
  const code = C(IMP, `erg = np.polyval(${pl(p)}, ${x})`);
  const ok = p[0] * x * x + p[1] * x + p[2], auf = p[2] * x * x + p[1] * x + p[0];
  return sc('poly', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(ok), ok, `${p[0]}\u00b7${x}\u00b2 ${sg(p[1], '\u00b7' + x)} + ${p[2]}.`),
    falsch: [o(cod(auf), auf, 'Koeffizienten aufsteigend gelesen.'), o(cod(p[0] + p[1] + p[2]), p[0] + p[1] + p[2], 'Bei x = 1 ausgewertet.'), o(cod(p[0] * x + p[1] * x + p[2] * x), p[0] * x + p[1] * x + p[2] * x, 'Alle Potenzen als x gerechnet.')],
    hinweis: 'np.polyval(p, x): p mit der h\u00f6chsten Potenz zuerst.',
    zw: `p = ${pl(p)} heisst ${p[0]}x\u00b2 ${sg(p[1], 'x')} + ${p[2]}.`,
    weg: [`${p[0]}\u00b7${x * x} ${sg(p[1], '\u00b7' + x)} + ${p[2]} = ${ok}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.p_polyval = () => { const p = [rnd(1, 4), rnd(-3, 5), rnd(1, 6)]; if (p[0] === p[2]) return null; return B.polyval({p, x: rnd(2, 4)}); };

B.polymul = ({T1, T2}) => {
  const code = C(IMP, `erg = np.polymul([${T1}, 1], [${T2}, 1])`);
  const ok = [T1 * T2, T1 + T2, 1];
  return sc('poly', {code, frage: Tx`Welchen Wert hat ${cod('erg')}? Das ist der Nenner von $\frac{1}{(${T1}s + 1)(${T2}s + 1)}$.`,
    ok: o(cod(pl(ok)), ok, 'Ausmultipliziert, h\u00f6chste Potenz zuerst.'),
    falsch: [o(cod(pl([T1 * T2, 1])), [T1 * T2, 1], 'Elementweise multipliziert, der Mittelterm fehlt.'),
      o(cod(pl([1, T1 + T2, T1 * T2])), [1, T1 + T2, T1 * T2], 'Aufsteigend geschrieben.'),
      o(cod(pl([T1, 1, T2, 1])), [T1, 1, T2, 1], 'Aneinandergeh\u00e4ngt, nicht multipliziert.')],
    hinweis: 'np.polymul (oder np.convolve) multipliziert Polynome, MATLAB conv.',
    zw: Tx`$(T_1s + 1)(T_2s + 1) = T_1T_2s^2 + (T_1 + T_2)s + 1$.`,
    weg: [Tx`$${pz(T1 * T2)}s^2 + ${pz(T1 + T2)}s + 1$.`, `Damit: signal.TransferFunction([K], erg).`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.p_polymul = () => { const T1 = pick([0.5, 1, 2, 5]), T2 = pick([0.1, 0.2, 0.05]); return B.polymul({T1, T2}); };

B.sym = ({a}) => {
  const code = C('import sympy as sp', "t, s = sp.symbols('t s', positive=True)", `F = sp.laplace_transform(sp.exp(-${a}*t), t, s, noconds=True)`, 'erg = F.subs(s, 1)');
  const ok = 1 / (1 + a);
  return sc('poly', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`$\mathcal L\{e^{-at}\} = \frac{1}{s + a}$, bei $s = 1$: $\frac{1}{${1 + a}}$.`),
    falsch: [o(cod(pz(1 / (1 - a))), 1 / (1 - a), 'Vorzeichen: Pol bei s = -a.'),
      o(cod(pz(Math.exp(-a))), Math.exp(-a), 'Das ist die Zeitfunktion bei t = 1.'),
      o(cod(pz(a / (1 + a))), a / (1 + a), 'Z\u00e4hler a statt 1.')],
    hinweis: Tx`Tabelle: $e^{-at} \to \frac{1}{s + a}$. subs setzt einen Wert ein.`,
    zw: Tx`$F(s) = \frac{1}{s + ${a}}$.`,
    weg: [Tx`$F(1) = \frac{1}{1 + ${a}} = ${pz(ok)}$.`, 'noconds=True l\u00e4sst die Konvergenzbedingung weg, sonst kommt ein Tupel.'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.p_sym = () => B.sym({a: rnd(2, 9)});

const POLY = [
  {f: 'In welcher Reihenfolge erwarten np.roots, np.polyval und scipy.signal die Koeffizienten?', ok: ['H\u00f6chste Potenz zuerst', 'Wie MATLAB: [1, 3, 2] ist s\u00b2 + 3s + 2.'], falsch: [['Konstante zuerst', 'Das macht numpy.polynomial.Polynomial, nicht np.roots.'], ['Jede Funktion anders', 'Alle drei gleich.'], ['Egal, numpy sortiert selbst', 'Die Reihenfolge bestimmt das Polynom.']], h: 'Wie in MATLAB.', z: 'Absteigend.'},
  {f: 'Wie bekommst du den Endwert einer Sprungantwort symbolisch mit sympy?', ok: ['`sp.limit(s * G * 1/s, s, 0)`', 'Endwertsatz: y(inf) = lim s Y(s) f\u00fcr s gegen 0.'], falsch: [['`G.subs(s, sp.oo)` und dann vereinfachen', 'Das ist der Anfangswert-Gedanke.'], ['`sp.solve(G, s)`', 'Das gibt Nullstellen.'], ['`sp.apart(G)`', 'Partialbruch, nicht der Endwert.']], h: 'Endwertsatz.', z: 's gegen 0.'}
];
GEN.p_begriff = () => ausListe('poly', POLY);

// ======================= Kapitel 3: Regelung =======================
const fT = x => pz(x, 3);
B.pole = ({K, T1, T2}) => {
  const code = C(IMPC, `G = ${K}/((${T1}*s + 1)*(${T2}*s + 1))`, 'erg = np.sort(ctrl.poles(G).real)');
  const ok = [-1 / T2, -1 / T1].sort((a, b) => a - b);
  return sc('tf', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pl(ok)), ok, 'Pol bei Ts + 1 = 0, also s = -1/T.'),
    falsch: [o(cod(pl([-T1, -T2].sort((a, b) => a - b))), [-T1, -T2].sort((a, b) => a - b), 'Zeitkonstanten statt Pole. Pol = -1/T.'),
      o(cod(pl([1 / T1, 1 / T2].sort((a, b) => a - b))), [1 / T1, 1 / T2].sort((a, b) => a - b), 'Vorzeichen vergessen.'),
      o(cod(pl([-K / T1, -K / T2].sort((a, b) => a - b))), [-K / T1, -K / T2].sort((a, b) => a - b), 'Die Verst\u00e4rkung beeinflusst die Pole nicht.')],
    hinweis: 'Pole sind die Nullstellen des Nenners. ctrl.poles(G) gibt sie als komplexe Zahlen.',
    zw: Tx`$${T1}s + 1 = 0 \Rightarrow s = -${fT(1 / T1)}$.`,
    weg: [Tx`$s_1 = -\frac{1}{${T1}} = ${pz(-1 / T1)}$, $s_2 = -\frac{1}{${T2}} = ${pz(-1 / T2)}$.`, 'Beide links: stabil.'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.t_pole = () => { const T1 = pick([0.5, 1, 2, 4]), T2 = pick([0.05, 0.1, 0.2, 0.25]); return B.pole({K: pick([2, 3, 5, 10]), T1, T2}); };

B.dcfb = ({K, T, kp}) => {
  const code = C(IMPC, `GS = ${K}/(${T}*s + 1)`, `T = ctrl.feedback(${kp}*GS, 1)`, 'erg = ctrl.dcgain(T)');
  const V = kp * K, ok = V / (1 + V);
  return sc('tf', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`$T(0) = \frac{k_PK}{1 + k_PK}$, P-Regler: bleibende Abweichung.`),
    falsch: [o(cod(pz(V)), V, 'Das ist der offene Kreis.'),
      o(cod(pz(1 / (1 + V))), 1 / (1 + V), 'Das ist die bleibende Regelabweichung.'),
      o(cod('1.0'), 1, 'Nur mit I-Anteil.'),
      o(cod(pz(K / (1 + K))), K / (1 + K), 'k_P vergessen.')],
    hinweis: Tx`dcgain ist $G(0)$. Geschlossener Kreis $T = \frac{G_0}{1 + G_0}$.`,
    zw: Tx`$G_0(0) = ${kp}\cdot${K} = ${pz(V)}$.`,
    weg: [Tx`$T(0) = \frac{${pz(V)}}{1 + ${pz(V)}} = ${pz(ok)}$.`, Tx`Bleibende Abweichung $${pz(1 / (1 + V))}$.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.t_dc = () => B.dcfb({K: pick([0.5, 2, 4, 5]), T: pick([0.2, 1, 3]), kp: pick([1, 2, 3, 4, 9])});

B.rhp = ({a3, a2, a1, a0}) => {
  const code = C(IMPC, `G = 1/(${a3}*s**3 + ${a2}*s**2 + ${a1}*s + ${a0})`, 'erg = int(sum(ctrl.poles(G).real > 0))');
  const b1 = (a2 * a1 - a3 * a0) / a2, ok = b1 > 0 ? 0 : 2;
  return sc('tf', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(ok), ok, ok ? Tx`Hurwitz: $a_2a_1 = ${a2 * a1} < a_3a_0 = ${a3 * a0}$, zwei Pole rechts.` : Tx`Hurwitz: $a_2a_1 = ${a2 * a1} > a_3a_0 = ${a3 * a0}$, alle Pole links.`),
    falsch: [0, 1, 2, 3].filter(v => v !== ok).map(v => o(cod(v), v, v === 1 ? 'Komplexe Pole kommen paarweise, bei reellen Koeffizienten wechselt die Zahl rechts in Zweierschritten.' : v === 3 ? 'Alle Koeffizienten sind positiv, es gibt einen reellen Pol links.' : ok ? 'Positive Koeffizienten reichen ab 3. Ordnung nicht.' : 'Die Bedingung ist erf\u00fcllt.')),
    hinweis: Tx`3. Ordnung: stabil genau dann, wenn alle $a_i > 0$ und $a_2a_1 > a_3a_0$.`,
    zw: Tx`$a_2a_1 = ${a2 * a1}$, $a_3a_0 = ${a3 * a0}$.`,
    weg: [Tx`Routh, erste Spalte: $${a3}$, $${a2}$, $${pz(b1)}$, $${a0}$.`, `${ok ? 'Zwei Vorzeichenwechsel: zwei Pole rechts.' : 'Kein Vorzeichenwechsel: stabil.'}`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.t_rhp = () => { const a3 = rnd(1, 4), a2 = rnd(1, 5), a1 = rnd(1, 20), a0 = rnd(1, 20); if (Math.abs(a2 * a1 - a3 * a0) < 3) return null; return B.rhp({a3, a2, a1, a0}); };

B.fbpol = ({K, T, kp}) => {
  const code = C(IMPC, `GS = ${K}/(${T}*s + 1)`, `T = ctrl.feedback(${kp}*GS, 1)`, 'erg = ctrl.poles(T)[0].real');
  const ok = -(1 + kp * K) / T;
  return sc('tf', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`$Ts + 1 + k_PK = 0 \Rightarrow s = -\frac{1 + k_PK}{T}$. Der Kreis wird schneller.`),
    falsch: [o(cod(pz(-1 / T)), -1 / T, 'Das ist der Pol der Strecke allein.'),
      o(cod(pz(-kp * K / T)), -kp * K / T, 'Die 1 im Nenner vergessen.'),
      o(cod(pz(-(1 + kp * K) * T)), -(1 + kp * K) * T, 'Mit T multipliziert statt geteilt.')],
    hinweis: Tx`Nenner von $\frac{G_0}{1 + G_0}$: $Ts + 1 + k_PK$.`,
    zw: Tx`$${T}s + 1 + ${pz(kp * K)} = 0$.`,
    weg: [Tx`$s = -\frac{${pz(1 + kp * K)}}{${T}} = ${pz(ok)}$.`, Tx`Zeitkonstante des Kreises $\frac{T}{1 + k_PK} = ${pz(T / (1 + kp * K))}$ s.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.t_fbpol = () => B.fbpol({K: pick([1, 2, 4]), T: pick([0.5, 1, 2]), kp: pick([1, 2, 5])});

B.mess = ({K, kp, km}) => {
  const code = C(IMPC, `GS = ${K}/(0.5*s + 1)`, `GM = ${km}/(0.01*s + 1)`, `T = ctrl.feedback(${kp}*GS, GM)`, 'erg = ctrl.dcgain(T)');
  const V = kp * K, ok = V / (1 + V * km);
  return sc('tf', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`Messglied in der R\u00fcckf\u00fchrung: $T = \frac{G_RG_S}{1 + G_RG_SG_M}$.`),
    falsch: [o(cod(pz(V * km / (1 + V * km))), V * km / (1 + V * km), 'Das w\u00e4re feedback(GR*GS*GM, 1), also das Messsignal als Ausgang.'),
      o(cod(pz(V / (1 + V))), V / (1 + V), 'Messglied vergessen.'),
      o(cod(pz(1 / km)), 1 / km, 'Nur bei unendlicher Verst\u00e4rkung.')],
    hinweis: 'feedback(vorwaerts, rueckwaerts): Ausgang ist der Ausgang des Vorw\u00e4rtszweigs.',
    zw: Tx`$G_RG_S(0) = ${pz(V)}$, $G_M(0) = ${km}$.`,
    weg: [Tx`$T(0) = \frac{${pz(V)}}{1 + ${pz(V)}\cdot${km}} = ${pz(ok)}$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.t_mess = () => B.mess({K: pick([2, 4, 10]), kp: pick([1, 2, 5]), km: pick([0.1, 0.5, 2])});

const TF = [
  {f: 'Was gibt ctrl.pole(G) mit control 0.10?', ok: ['Einen AttributeError, es heisst ctrl.poles', 'pole und zero wurden in control 0.10 entfernt.'], falsch: [['Die Pole als Array', 'So war es bis Version 0.9.'], ['Den ersten Pol', 'Es gibt keine solche Funktion mehr.'], ['Eine Warnung, aber trotzdem die Pole als Array', 'Die Funktion ist weg.']], h: 'RtgL Ue4 wurde 2026 umgestellt.', z: 'poles mit s.'},
  {f: 'Wie schliesst du den Kreis mit Regler GR, Strecke GS und Messglied GM?', ok: ['`ctrl.feedback(GR*GS, GM)`', 'Vorw\u00e4rtszweig zuerst, R\u00fcckf\u00fchrung als zweites Argument.'], falsch: [['`ctrl.feedback(GR*GS*GM, 1)`', 'Dann ist der Ausgang das Messsignal, nicht y.'], ['`GR*GS/(1 - GR*GS*GM)`', 'Mitkopplung.'], ['`ctrl.feedback(GM, GR*GS)`', 'Vorw\u00e4rts und R\u00fcckw\u00e4rts vertauscht.']], h: 'feedback(sys1, sys2).', z: 'Ausgang = Ausgang von sys1.'},
  {f: 'Was ist s = ctrl.tf(\'s\') und warum ist es praktisch?', ok: ['Die Laplace-Variable, um G als Formel zu schreiben', 'Wie MATLAB s = tf(\'s\'). Lesbarer als Koeffizientenlisten.'], falsch: [['Ein sympy-Symbol, das man sp\u00e4ter numerisch einsetzt', 'Das w\u00e4re sp.symbols(\'s\').'], ['Ein String', 'tf(\'s\') gibt ein TransferFunction-Objekt.'], ['Die Abtastzeit', 'Die heisst dt oder Ts.']], h: 'Wie im RtgL-Skript.', z: 'G = 1/(s + 2).'}
];
GEN.t_begriff = () => ausListe('tf', TF);

// ---------- Sprungantwort ----------
B.pt1 = ({A, K, T, t1}) => {
  const code = C(IMPC, `G = ${K}/(${T}*s + 1)`, `t = np.linspace(0, ${t1}, 1001)`, `t, y = ctrl.step_response(${A}*G, t)`, 'erg = y[-1]');
  const ok = A * K * (1 - Math.exp(-t1 / T));
  return sc('step', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`$y(t) = AK(1 - e^{-t/T})$ bei $t = ${t1}$ s.`),
    falsch: [o(cod(pz(A * K * Math.exp(-t1 / T))), A * K * Math.exp(-t1 / T), 'Das ist der Abstand zum Endwert.'),
      o(cod(pz(A * K)), A * K, 'Der Endwert, erst nach etwa 5T erreicht.'),
      o(cod(pz(A * K * (1 - Math.exp(-t1 * T)))), A * K * (1 - Math.exp(-t1 * T)), 'Mit T multipliziert statt geteilt.'),
      o(cod(pz(K * (1 - Math.exp(-t1 / T)))), K * (1 - Math.exp(-t1 / T)), 'Die Sprungh\u00f6he vergessen.')],
    hinweis: 'step_response gibt die Antwort auf einen Einheitssprung. A*G skaliert ihn. y[-1] ist der Wert am Ende von t.',
    zw: Tx`$\frac{t}{T} = ${pz(t1 / T)}$, $e^{-${pz(t1 / T)}} = ${pz(Math.exp(-t1 / T))}$.`,
    weg: [Tx`$y(${t1}) = ${A}\cdot${K}\cdot(1 - ${pz(Math.exp(-t1 / T))}) = ${pz(ok)}$.`, 'Nach T: 63 %, nach 3T: 95 %, nach 5T: 99 %.'],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.s_pt1 = () => { const T = pick([0.2, 0.5, 1, 2]); return B.pt1({A: pick([1, 2, 5, 10]), K: pick([0.5, 2, 3]), T, t1: r6(T * pick([0.5, 1, 2, 3]))}); };

B.matstep = ({K, T, te}) => {
  const code = C(IMP, 'import control.matlab as cm', "s = cm.tf('s')", `G = ${K}/(${T}*s + 1)`, `t, y = cm.step(G, np.linspace(0, ${te}, 101))`, 'erg = y[-1]');
  const yend = K * (1 - Math.exp(-te / T));
  return sc('step', {code, frage: 'Welchen Wert hat `erg`? Achtung, `control.matlab`.',
    ok: o(cod(pz(te)), te, 'control.matlab.step gibt wie MATLAB zuerst y, dann t. Die Namen sind vertauscht: y ist hier der Zeitvektor.'),
    falsch: [o(cod(pz(yend)), yend, 'So w\u00e4re es mit y, t = cm.step(...) oder mit ctrl.step_response.'),
      o(cod(pz(K)), K, 'Der Endwert, und auch die Reihenfolge ist anders.'),
      o('ValueError', F('ValueError'), 'Zwei R\u00fcckgabewerte, zwei Namen: kein Fehler, nur vertauscht.')],
    hinweis: 'ctrl.step_response gibt (t, y). control.matlab.step gibt (y, t) wie MATLAB.',
    zw: 'Welche Gr\u00f6sse kommt bei control.matlab zuerst?',
    weg: ['cm.step gibt (y, t). Mit t, y = ... landet die Zeit in y.', `y[-1] = ${te}, der letzte Zeitpunkt. Richtig: y, t = cm.step(G, t).`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.s_matstep = () => B.matstep({K: pick([2, 3, 5]), T: pick([0.5, 1]), te: pick([4, 5, 8])});

B.ueber = ({z, w0}) => {
  const code = C(IMPC, `G = ${w0 * w0}/(s**2 + ${r6(2 * z * w0)}*s + ${w0 * w0})`, 'erg = ctrl.step_info(G)["Overshoot"]');
  const ok = 100 * Math.exp(-PI * z / Math.sqrt(1 - z * z));
  return sc('step', {code, frage: 'Welchen Wert hat `erg` ungef\u00e4hr (in Prozent)?',
    ok: o(cod(pz(ok, 3)), ok, Tx`$\ddot u = e^{-\pi D/\sqrt{1 - D^2}}$ mit $D = ${z}$.`),
    falsch: [o(cod(pz(100 * Math.exp(-PI * z), 3)), 100 * Math.exp(-PI * z), 'Die Wurzel im Nenner vergessen.'),
      o(cod(pz(100 * (1 - z), 3)), 100 * (1 - z), 'Faustformel, die so nicht gilt.'),
      o(cod(pz(ok / 100, 3)), ok / 100, 'step_info gibt Prozent, nicht einen Bruchteil.')],
    hinweis: Tx`$\omega_0^2/(s^2 + 2D\omega_0 s + \omega_0^2)$: D aus dem Mittelterm ablesen.`,
    zw: Tx`$2D\omega_0 = ${r6(2 * z * w0)}$, $\omega_0 = ${w0}$, also $D = ${z}$.`,
    weg: [Tx`$e^{-\pi\cdot${z}/\sqrt{1 - ${pz(z * z)}}} = ${pz(ok / 100)}$, also $${pz(ok, 3)}\,\%$.`],
    chk: {lauf: code, var: 'erg', tol: 0.01}, min: 2});
};
GEN.s_ueber = () => B.ueber({z: pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7]), w0: pick([2, 4, 5, 10])});

B.endwert = ({K, kp, TN, mitI}) => {
  const code = C(IMPC, `GS = ${K}/((s + 1)*(0.2*s + 1))`, mitI ? `GR = ${kp}*(1 + 1/(${TN}*s))` : `GR = ${kp}`, 'T = ctrl.feedback(GR*GS, 1)', 't, y = ctrl.step_response(T, 40)', 'erg = y[-1]');
  const V = kp * K, ok = mitI ? 1 : V / (1 + V);
  return sc('step', {code, frage: 'Welchen Wert hat `erg` (Endwert der F\u00fchrungssprungantwort)?',
    ok: o(cod(pz(ok)), ok, mitI ? 'Mit I-Anteil verschwindet die bleibende Abweichung.' : Tx`P-Regler: $\frac{k_PK}{1 + k_PK}$.`),
    falsch: [o(cod(pz(mitI ? V / (1 + V) : 1)), mitI ? V / (1 + V) : 1, mitI ? 'Der I-Anteil wurde \u00fcbersehen.' : 'Ein P-Regler l\u00e4sst eine bleibende Abweichung.'),
      o(cod(pz(V)), V, 'Offener Kreis.'), o(cod(pz(K)), K, 'Strecke allein.')],
    hinweis: Tx`Endwertsatz: $y(\infty) = T(0)$. Ein Integrator im offenen Kreis macht $T(0) = 1$.`,
    zw: mitI ? Tx`$G_R(0) \to \infty$.` : Tx`$G_0(0) = ${pz(V)}$.`,
    weg: [mitI ? 'T(0) = 1, egal welches k_P (solange stabil).' : Tx`$T(0) = \frac{${pz(V)}}{${pz(1 + V)}} = ${pz(ok)}$.`, 'Nach 40 s ist der Kreis eingeschwungen.'],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.s_endwert = () => B.endwert({K: pick([1, 2, 4]), kp: pick([0.5, 1, 2]), TN: 1, mitI: zufall() < 0.5});

const STEP = [
  {f: 'In welcher Reihenfolge geben ctrl.step_response und scipy.signal.step ihre Werte zur\u00fcck?', ok: ['Beide t, y', 'Nur control.matlab.step gibt y, t wie MATLAB.'], falsch: [['Beide y, t', 'Das ist die MATLAB-Reihenfolge.'], ['step_response y, t, signal.step t, y', 'step_response gibt t zuerst.'], ['Sie geben nur y', 'Beide geben zwei Arrays.']], h: 'Python-Pakete: Zeit zuerst.', z: 'Ausnahme control.matlab.'},
  {f: 'Wie liest du \u00dcberschwingen und Ausregelzeit ab?', ok: ['`ctrl.step_info(T)` mit Overshoot und SettlingTime', 'Wie MATLAB stepinfo, R\u00fcckgabe als W\u00f6rterbuch.'], falsch: [['`ctrl.step_response(T).overshoot` und `.settling_time`', 'Gibt es nicht.'], ['`max(y) - 1`', 'Nur bei Endwert 1 und als Bruchteil, nicht in Prozent.'], ['`ctrl.margin(T)`', 'Das sind Stabilit\u00e4tsreserven.']], h: 'MATLAB stepinfo.', z: 'step_info.'}
];
GEN.s_begriff = () => ausListe('step', STEP);

// ---------- Frequenzgang ----------
B.fpt1 = ({K, T, w}) => {
  const code = C(IMPC, `G = ${K}/(${T}*s + 1)`, `mag, ph, w = ctrl.frequency_response(G, np.array([${w}.0]))`, 'erg = [20*np.log10(mag[0]), np.degrees(ph[0])]');
  const m = K / Math.sqrt(1 + w * w * T * T), p = -deg(Math.atan(w * T)), ok = [20 * Math.log10(m), p];
  const tx = v => cod(pl(v, 4));
  return sc('freq', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx(ok), ok, Tx`$\vert G\vert = \frac{K}{\sqrt{1 + (\omega T)^2}}$, $\varphi = -\arctan(\omega T)$.`),
    falsch: [o(tx([m, p]), [m, p], 'Betrag linear, nicht in dB.'),
      o(tx([10 * Math.log10(m), p]), [10 * Math.log10(m), p], '10 log statt 20 log: Das gilt f\u00fcr Leistungen.'),
      o(tx([20 * Math.log10(m), -Math.atan(w * T)]), [20 * Math.log10(m), -Math.atan(w * T)], 'Phase in Radiant, np.degrees vergessen.'),
      o(tx([20 * Math.log10(K) - 3.01, -45]), [20 * Math.log10(K) - 3.01, -45], 'Das gilt nur bei der Eckfrequenz 1/T.')],
    hinweis: 'frequency_response gibt Betrag linear und Phase in Radiant.',
    zw: Tx`$\omega T = ${pz(w * T)}$.`,
    weg: [Tx`$\vert G\vert = \frac{${K}}{\sqrt{1 + ${pz(w * w * T * T)}}} = ${pz(m)}$, also $${pz(20 * Math.log10(m))}$ dB.`, Tx`$\varphi = -\arctan(${pz(w * T)}) = ${pz(p)}^\circ$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.q_pt1 = () => { const T = pick([0.1, 0.2, 0.5, 1]), w = pick([1, 2, 5, 10, 20]); if (Math.abs(w * T - 1) < 1e-9) return null; return B.fpt1({K: pick([1, 2, 5, 10]), T, w}); };

B.margin = ({K, T}) => {
  const code = C(IMPC, `G0 = ${K}/(s*(${T}*s + 1))`, 'gm, pm, wcg, wcp = ctrl.margin(G0)', 'erg = [pm, wcp]');
  const w2 = (-1 + Math.sqrt(1 + 4 * T * T * K * K)) / (2 * T * T), wd = Math.sqrt(w2), pm = 90 - deg(Math.atan(wd * T));
  const tx = v => cod(pl(v, 4));
  return sc('freq', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx([pm, wd]), [pm, wd], Tx`Durchtritt bei $\vert G_0\vert = 1$, $\varphi_R = 180^\circ - 90^\circ - \arctan(\omega_DT)$.`),
    falsch: [o(tx([wd, pm]), [wd, pm], 'Reihenfolge: margin gibt gm, pm, wcg, wcp.'),
      o(tx([pm * PI / 180, wd]), [pm * PI / 180, wd], 'Phasenreserve in Radiant. margin gibt Grad.'),
      o(tx([90 - deg(Math.atan(K * T)), K]), [90 - deg(Math.atan(K * T)), K], Tx`Durchtritt bei $\omega = K$ gen\u00e4hert, gilt nur f\u00fcr $\omega T \ll 1$.`),
      o(tx([180 - pm, wd]), [180 - pm, wd], 'Das ist der Phasenwinkel ohne die 180 Grad.')],
    hinweis: Tx`$\vert G_0(j\omega)\vert = \frac{K}{\omega\sqrt{1 + (\omega T)^2}} = 1$ nach $\omega^2$ aufl\u00f6sen.`,
    zw: Tx`$\omega^2(1 + \omega^2T^2) = K^2 \Rightarrow \omega_D^2 = \frac{-1 + \sqrt{1 + 4T^2K^2}}{2T^2} = ${pz(w2)}$.`,
    weg: [Tx`$\omega_D = ${pz(wd)}$ rad/s.`, Tx`$\varphi_R = 90^\circ - \arctan(${pz(wd * T)}) = ${pz(pm)}^\circ$. gm ist inf: Die Phase erreicht -180 Grad nie.`],
    chk: {lauf: code, var: 'erg'}, min: 3});
};
GEN.q_margin = () => B.margin({K: pick([2, 4, 5, 10, 20]), T: pick([0.1, 0.2, 0.5])});

B.bereich = ({w1, w2}) => {
  const code = C(IMPC, 'G = 1/(s + 1)', `mag, ph, w = ctrl.bode(G, [${w1}, ${w2}], plot=False)`, 'erg = len(w)');
  return sc('freq', {code, frage: 'Gemeint waren die Werte bei zwei Frequenzen. Welchen Wert hat `erg`?',
    ok: o(cod(1000), 1000, 'Eine Liste mit zwei Zahlen versteht control als Frequenzbereich und rechnet 1000 Punkte dazwischen.'),
    falsch: [o(cod(2), 2, 'Erst mit np.array([w1, w2]) sind es zwei Punkte.'), o(cod(1), 1, 'Es ist mehr als ein Punkt.'), o('TypeError', F('TypeError'), 'Kein Fehler, das ist das T\u00fcckische.')],
    hinweis: 'In control 0.10 heisst eine Liste mit genau zwei Zahlen omega_limits.',
    zw: 'Wie unterscheidet control einen Bereich von einzelnen Frequenzen?',
    weg: ['len(w) = 1000, von ' + w1 + ' bis ' + w2 + ' rad/s.', 'F\u00fcr Einzelwerte: ctrl.frequency_response(G, np.array([w1, w2])).'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.q_bereich = () => B.bereich({w1: pick([1, 2, 5]), w2: pick([10, 20, 50])});

const FREQ = [
  {f: 'In welcher Einheit gibt ctrl.margin die Amplitudenreserve gm?', ok: ['Als Faktor, dB mit 20*np.log10(gm)', 'Wie MATLAB margin mit R\u00fcckgabewerten.'], falsch: [['In dB, wie in MATLAB \u00fcblich angezeigt', 'Nur das Bild zeigt dB.'], ['In Grad', 'Das ist pm.'], ['In rad/s', 'Das sind wcg und wcp.']], h: 'Gleich wie MATLAB.', z: 'Faktor.'},
  {f: 'margin gibt gm = inf. Was heisst das?', ok: ['Die Phase erreicht nie -180 Grad', 'Typisch f\u00fcr Systeme bis 2. Ordnung ohne Totzeit. wcg ist dann nan.'], falsch: [['Der Kreis ist instabil', 'Unendliche Reserve ist sehr stabil.'], ['Ein Rechenfehler', 'Das ist korrekt.'], ['Die Durchtrittsfrequenz ist unendlich gross', 'Das ist wcp und hat einen Wert.']], h: 'Wann gibt es keinen Schnittpunkt mit -180 Grad?', z: 'Ordnung 2, keine Totzeit.'},
  {f: 'Wie bekommst du |G(j\u03c9)| bei \u03c9 = 3 rad/s am schnellsten?', ok: ['`abs(G(3j))`', 'Ein TransferFunction-Objekt l\u00e4sst sich mit einer komplexen Zahl aufrufen.'], falsch: [['`G(3)`', 'Das wertet bei s = 3 aus, nicht bei j3.'], ['`ctrl.dcgain(G, 3)`', 'dcgain ist immer bei s = 0.'], ['`ctrl.bode(G, [3])`', 'Das gibt einen Plot oder Arrays, nicht einfach den Betrag.']], h: 's = j\u03c9 einsetzen.', z: 'G(1j*w).'}
];
GEN.q_begriff = () => ausListe('freq', FREQ);

// ---------- scipy.signal ----------
B.sbode = ({K, T, w}) => {
  const code = C(IMP, 'from scipy import signal', `sys = signal.TransferFunction([${K}], [${T}, 1])`, `w, mag, ph = signal.bode(sys, w=[${w}])`, 'erg = [mag[0], ph[0]]');
  const m = K / Math.sqrt(1 + w * w * T * T), p = -deg(Math.atan(w * T)), ok = [20 * Math.log10(m), p];
  const tx = v => cod(pl(v, 4));
  return sc('sig', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(tx(ok), ok, 'signal.bode gibt den Betrag schon in dB und die Phase in Grad.'),
    falsch: [o(tx([m, p]), [m, p], 'Betrag linear: So liefert es control, nicht scipy.'),
      o(tx([20 * Math.log10(m), -Math.atan(w * T)]), [20 * Math.log10(m), -Math.atan(w * T)], 'Phase in Radiant: So liefert es control.'),
      o(tx([20 * Math.log10(K / Math.sqrt(1 + w * w / (T * T))), -deg(Math.atan(w / T))]), [20 * Math.log10(K / Math.sqrt(1 + w * w / (T * T))), -deg(Math.atan(w / T))], 'Koeffizienten [T, 1] als 1/T gelesen.')],
    hinweis: 'scipy.signal.bode(sys, w) gibt (w, mag_dB, phase_deg).',
    zw: Tx`$\omega T = ${pz(w * T)}$.`,
    weg: [Tx`$20\log_{10}\frac{${K}}{\sqrt{1 + ${pz(w * w * T * T)}}} = ${pz(ok[0])}$ dB, $${pz(p)}^\circ$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.g_bode = () => { const T = pick([0.1, 0.5, 1, 2]), w = pick([1, 2, 5, 10]); if (Math.abs(w * T - 1) < 1e-9) return null; return B.sbode({K: pick([1, 2, 10]), T, w}); };

B.sden = ({T1, T2, K}) => {
  const setup = C(IMP, 'from scipy import signal');
  const ok = [T1 * T2, T1 + T2, 1];
  return sc('sig', {code: '', frage: Tx`Welcher Nenner geh\u00f6rt in signal.TransferFunction([${K}], den) f\u00fcr $G(s) = \frac{${K}}{(${T1}s + 1)(${T2}s + 1)}$?`,
    ok: ox(`np.polymul([${T1}, 1], [${T2}, 1])`, ok, 'Ausmultipliziert, h\u00f6chste Potenz zuerst.'),
    falsch: [ox(`[${T1}*${T2}, 1]`, [T1 * T2, 1], 'Der Mittelterm T1 + T2 fehlt.'),
      ox(`[1, ${T1}+${T2}, ${T1}*${T2}]`, [1, T1 + T2, T1 * T2], 'Aufsteigend, scipy will absteigend.'),
      ox(`[${T1}, 1, ${T2}, 1]`, [T1, 1, T2, 1], 'Aneinandergeh\u00e4ngt: Das w\u00e4re ein Polynom 3. Grades.')],
    hinweis: 'Koeffizientenlisten absteigend, Produkte mit np.polymul.',
    zw: Tx`$(${T1}s + 1)(${T2}s + 1) = ${pz(T1 * T2)}s^2 + ${pz(T1 + T2)}s + 1$.`,
    weg: [`den = ${pl(ok)}.`, 'Mit control einfacher: G = K/((T1*s + 1)*(T2*s + 1)).'],
    chk: {setup, ausdruck: true}, min: 1});
};
GEN.g_den = () => B.sden({T1: pick([0.5, 1, 2]), T2: pick([0.1, 0.2]), K: pick([2, 5])});

const SIG = [
  {f: 'Wann ist scipy.signal statt control sinnvoll?', ok: ['Ohne control-Paket oder f\u00fcr Filter und Signale', 'scipy ist in jeder Anaconda-Umgebung. F\u00fcr Regelkreise ist control bequemer (feedback, margin).'], falsch: [['Nie, scipy kann keine \u00dcbertragungsfunktionen darstellen', 'signal.TransferFunction und lti gibt es.'], ['Immer, control ist veraltet', 'control ist das Werkzeug in RtgL.'], ['Nur f\u00fcr Zustandsraum', 'scipy kann beides.']], h: 'Was fehlt in scipy.signal?', z: 'feedback und margin.'},
  {f: 'Wie schliesst du in scipy.signal einen Regelkreis G0/(1 + G0)?', ok: ['Von Hand: num0 und num0 + den0 als Nenner', 'scipy hat kein feedback. Z\u00e4hler bleibt, Nenner wird den0 + num0 (gleiche L\u00e4nge, mit Nullen auff\u00fcllen).'], falsch: [['`signal.feedback(G0)`', 'Gibt es nicht.'], ['`G0 / (1 + G0)` direkt mit den lti-Objekten rechnen', 'lti-Objekte kann man nicht so verrechnen.'], ['Mit `signal.bode`', 'Das ist der Frequenzgang.']], h: 'Welche Funktionen hat signal nicht?', z: 'Polynome addieren.'}
];
GEN.g_begriff = () => ausListe('sig', SIG);

// ---------- Zustandsraum ----------
B.zrdc = ({p1, p2, b}) => {
  const A = [[0, 1], [-p1 * p2, -(p1 + p2)]];
  const code = C(IMPC, `A = np.array(${pl(A)})`, `B = np.array([[0], [${b}]])`, 'C = np.array([[1, 0]])', 'sys = ctrl.ss(A, B, C, 0)', 'erg = float(ctrl.dcgain(sys))');
  const ok = b / (p1 * p2);
  return sc('zr', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`$K = -CA^{-1}B = \frac{b}{p_1p_2}$.`),
    falsch: [o(cod(pz(-ok)), -ok, 'Das Minus in -C A\u207b\u00b9 B vergessen.'), o(cod(pz(b)), b, 'Nur B gelesen.'), o(cod(pz(b / (p1 + p2))), b / (p1 + p2), 'Durch den falschen Koeffizienten geteilt.')],
    hinweis: Tx`Station\u00e4r $\dot x = 0$: $x = -A^{-1}Bu$, $y = Cx$.`,
    zw: Tx`Begleitform: $G(s) = \frac{${b}}{s^2 + ${p1 + p2}s + ${p1 * p2}}$.`,
    weg: [Tx`$G(0) = \frac{${b}}{${p1 * p2}} = ${pz(ok)}$.`, 'Exakt mit Br\u00fcchen: rads/python/zr_pruefen.py.'],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.z_dc = () => { const p1 = rnd(1, 5), p2 = rnd(2, 8); return B.zrdc({p1, p2, b: pick([2, 4, 6, 10, 12])}); };

B.zrdim = ({n, m, p}) => {
  const code = C(IMP, `A = np.zeros((${n}, ${n}))`, `B = np.zeros((${n}, ${m}))`, `C = np.zeros((${p}, ${n}))`, 'x = np.zeros((' + n + ', 1))', 'u = np.zeros((' + m + ', 1))', 'print((A @ x + B @ u).shape, (C @ x).shape)');
  const ok = `(${n}, 1) (${p}, 1)`;
  return sc('zr', {code, frage: 'Was gibt der Code aus?',
    ok: o(cod(ok), ok, `x' hat n = ${n} Zeilen, y hat p = ${p} Zeilen.`),
    falsch: [o(cod(`(${n}, 1) (${n}, 1)`), `(${n}, 1) (${n}, 1)`, 'y hat so viele Zeilen wie C.'),
      o(cod(`(${n}, ${m}) (${p}, 1)`), `(${n}, ${m}) (${p}, 1)`, 'B @ u ist (n x m)(m x 1) = (n x 1).'),
      o('ValueError', F('ValueError'), 'Alle Dimensionen passen.')],
    hinweis: 'A: n x n, B: n x m, C: p x n. Matrixprodukt mit @.',
    zw: `n = ${n} Zust\u00e4nde, m = ${m} Eing\u00e4nge, p = ${p} Ausg\u00e4nge.`,
    weg: [`A @ x + B @ u: (${n}, 1). C @ x: (${p}, 1).`],
    chk: {lauf: code, aus: true}, min: 1});
};
GEN.z_dim = () => { const n = rnd(2, 4), m = rnd(1, 2), p = rnd(1, 3); if (p === n) return null; return B.zrdim({n, m, p}); };

const ZR = [
  {f: 'Was liefert np.linalg.eigvals(A) f\u00fcr ein Zustandsraummodell?', ok: ['Die Pole des Systems', 'Eigenwerte von A = Nullstellen von det(sI - A).'], falsch: [['Die Nullstellen', 'Die h\u00e4ngen auch von B, C, D ab.'], ['Die Verst\u00e4rkung', 'Das ist -C A^-1 B + D.'], ['Die Steuerbarkeit des Systems', 'Dazu braucht man die Steuerbarkeitsmatrix.']], h: 'det(sI - A) = 0.', z: 'Pole.'},
  {f: 'Wie rechnest du ein Zustandsraummodell in eine \u00dcbertragungsfunktion um?', ok: ['`ctrl.ss2tf(ctrl.ss(A, B, C, D))`', 'Wie MATLAB ss2tf, Ergebnis ist ein TransferFunction-Objekt.'], falsch: [['`np.linalg.inv(A)`', 'Das ist nur die Inverse.'], ['`ctrl.tf(A, B)` mit den Matrizen direkt', 'tf erwartet Z\u00e4hler und Nenner.'], ['`C @ A @ B`', 'Das ist kein G(s).']], h: 'Gleicher Name wie MATLAB.', z: 'ss2tf.'}
];
GEN.z_begriff = () => ausListe('zr', ZR);

// ======================= Kapitel 4: Simulation =======================
// ---------- Euler ----------
const eulerPT1 = (K, T, u, h, n, y0 = 0) => { let y = y0; for (let k = 0; k < n; k++) y = y + h * (K * u - y) / T; return y; };
B.epT1 = ({K, T, u, h, n}) => {
  const code = C(`K, T, u, h = ${K}, ${T}, ${u}, ${h}`, 'y = 0.0', `for k in range(${n}):`, '    y = y + h*(K*u - y)/T', 'erg = y');
  const ok = eulerPT1(K, T, u, h, n), ex = K * u * (1 - Math.exp(-n * h / T));
  return sc('euler', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, `${n} Euler-Schritte: y_(k+1) = (1 - h/T) y_k + (h/T) K u.`),
    falsch: [o(cod(pz(ex)), ex, 'Das ist die exakte L\u00f6sung. Euler weicht davon ab.'),
      o(cod(pz(eulerPT1(K, T, u, h, n - 1))), eulerPT1(K, T, u, h, n - 1), `Ein Schritt zu wenig: range(${n}) macht ${n} Schritte.`),
      o(cod(pz(eulerPT1(K, T, u, h, n + 1))), eulerPT1(K, T, u, h, n + 1), 'Ein Schritt zu viel.'),
      o(cod(pz((() => { let y = 0; for (let k = 0; k < n; k++) y = y + h * (K * u - y); return y; })())), (() => { let y = 0; for (let k = 0; k < n; k++) y = y + h * (K * u - y); return y; })(), 'Durch T geteilt vergessen.')],
    hinweis: Tx`Jeder Schritt: $y_{k+1} = y_k + h\cdot\frac{Ku - y_k}{T}$.`,
    zw: Tx`$\frac hT = ${pz(h / T)}$, erster Schritt $y_1 = ${pz(eulerPT1(K, T, u, h, 1))}$.`,
    weg: Array.from({length: n}, (_, k) => Tx`$y_{${k + 1}} = ${pz(eulerPT1(K, T, u, h, k))} + ${pz(h / T)}\cdot(${pz(K * u)} - ${pz(eulerPT1(K, T, u, h, k))}) = ${pz(eulerPT1(K, T, u, h, k + 1))}$`).concat([`Exakt w\u00e4re ${pz(ex)}.`]),
    chk: {lauf: code, var: 'erg'}, min: 3});
};
GEN.e_pt1 = () => B.epT1({K: pick([1, 2, 4]), T: pick([0.5, 1, 2]), u: pick([1, 2]), h: pick([0.1, 0.2, 0.25]), n: rnd(2, 3)});

B.estab = ({T, h, n, y0}) => {
  const code = C(`T, h = ${T}, ${h}`, `y = ${y0}.0`, `for k in range(${n}):`, '    y = y + h*(-y/T)', 'erg = y');
  const q = 1 - h / T, ok = y0 * Math.pow(q, n), ex = y0 * Math.exp(-n * h / T);
  return sc('euler', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, h > 2 * T ? Tx`$\vert 1 - \frac hT\vert > 1$: Euler ist instabil und w\u00e4chst mit wechselndem Vorzeichen.` : Tx`Faktor pro Schritt $1 - \frac hT = ${pz(q)}$.`),
    falsch: [o(cod(pz(ex)), ex, 'Exakte L\u00f6sung. Euler mit grossem h liegt weit daneben.'),
      o(cod(pz(Math.abs(ok))), Math.abs(ok), 'Das Vorzeichen wechselt bei 1 - h/T < 0.'),
      o(cod(pz(y0 * Math.pow(1 + h / T, n))), y0 * Math.pow(1 + h / T, n), 'Vorzeichen in der DG vertauscht.'),
      o(cod('0'), 0, 'Euler erreicht nicht exakt null.')],
    hinweis: Tx`$y_{k+1} = (1 - \frac hT)y_k$. Stabil nur f\u00fcr $h < 2T$.`,
    zw: Tx`$1 - \frac{${h}}{${T}} = ${pz(q)}$.`,
    weg: [Tx`$y_{${n}} = ${y0}\cdot(${pz(q)})^{${n}} = ${pz(ok)}$.`, h > 2 * T ? `h = ${h} > 2T = ${2 * T}: instabil, obwohl das System stabil ist.` : `h = ${h} < 2T = ${2 * T}: stabil.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.e_stab = () => { const T = pick([0.1, 0.2, 0.5]); return B.estab({T, h: r6(T * pick([0.5, 1.5, 2.5, 3])), n: rnd(2, 4), y0: pick([1, 2, 10])}); };

B.evec = ({m, d, c, F0, x0, v0, h}) => {
  const code = C(IMP, `m, d, c, F, h = ${m}, ${d}, ${c}, ${F0}, ${h}`, 'def f(t, z):', '    x, v = z', '    return np.array([v, (F - d*v - c*x)/m])', `z = np.array([${x0}, ${v0}])`, 'z = z + h*f(0, z)', 'erg = z');
  const a = (F0 - d * v0 - c * x0) / m, ok = [x0 + h * v0, v0 + h * a];
  return sc('euler', {code, frage: 'Welchen Wert hat `erg` nach einem Euler-Schritt?',
    ok: o(cod(pl(ok)), ok, Tx`$x_1 = x_0 + hv_0$, $v_1 = v_0 + h\frac{F - dv_0 - cx_0}{m}$.`),
    falsch: [o(cod(pl([x0 + h * a, v0 + h * v0])), [x0 + h * a, v0 + h * v0], 'Ableitungen den falschen Zust\u00e4nden zugeordnet.'),
      o(cod(pl([v0, a])), [v0, a], 'Das ist f(0, z), die Ableitung, ohne Schritt.'),
      o(cod(pl([x0 + h * v0, v0 + h * (F0 - d * v0 - c * x0)])), [x0 + h * v0, v0 + h * (F0 - d * v0 - c * x0)], 'Durch m teilen vergessen.'),
      o(cod(pl([x0, v0, h * v0, h * a])), [x0, v0, h * v0, h * a], 'So s\u00e4he es mit Listen statt Arrays aus: + h\u00e4ngt an. Hier sind es Arrays.')],
    hinweis: 'Zustand [x, v], Ableitung [v, a]. Ein Schritt: z + h*f(t, z).',
    zw: Tx`$a_0 = \frac{${F0} - ${d}\cdot${v0} - ${c}\cdot${x0}}{${m}} = ${pz(a)}$.`,
    weg: [Tx`$x_1 = ${x0} + ${h}\cdot${v0} = ${pz(ok[0])}$.`, Tx`$v_1 = ${v0} + ${h}\cdot${pz(a)} = ${pz(ok[1])}$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.e_vec = () => B.evec({m: pick([1, 2]), d: pick([0, 1, 2]), c: pick([10, 20, 50]), F0: pick([0, 5, 10]), x0: pick([0.1, 0.2, 0.5]), v0: pick([0, 1, -1]), h: pick([0.01, 0.05, 0.1])});

B.eanz = ({te, h}) => {
  const code = C(IMP, `t = np.arange(0, ${te}, ${h})`, 'erg = len(t)');
  const ok = Math.round(te / h);
  return sc('euler', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(ok), ok, `arange endet vor ${te}: ${ok} Zeitpunkte, der letzte ist ${pz(te - h)}.`),
    falsch: [o(cod(ok + 1), ok + 1, `Mit dem Endpunkt ${te}. Den bekommt man mit np.arange(0, ${te} + ${h}, ${h}) oder linspace.`),
      o(cod(ok - 1), ok - 1, 'Die 0 z\u00e4hlt mit.'), o(cod(te), te, 'Endzeit, nicht Anzahl.')],
    hinweis: 'np.arange(0, te, h) hat te/h Elemente, ohne te.',
    zw: `${te} / ${h} = ${ok}.`,
    weg: [`t = 0, ${h}, ..., ${pz(te - h)}: ${ok} Punkte.`, 'Euler-Schleife mit for k in range(len(t) - 1) macht dann ' + (ok - 1) + ' Schritte.'],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.e_anz = () => B.eanz({te: pick([1, 2, 5]), h: pick([0.5, 0.25, 0.125])});

const EULER = [
  {f: 'Warum braucht eine Euler-Schleife f\u00fcr Vektoren numpy-Arrays?', ok: ['+ h\u00e4ngt Listen aneinander statt zu addieren', '[1, 2] + [3, 4] gibt [1, 2, 3, 4].'], falsch: [['Weil Listen keine Floats speichern k\u00f6nnen, nur ganze Zahlen', 'Listen speichern alles.'], ['Weil range nur mit Arrays geht', 'range ist unabh\u00e4ngig davon.'], ['Es ist nicht n\u00f6tig', 'Mit Listen kommt Unsinn oder ein TypeError.']], h: 'Was macht + mit Listen?', z: 'np.array.'},
  {f: 'Welche Schrittweite ist f\u00fcr Euler bei y\' = -y/T mit T = 0.1 s gerade noch stabil?', ok: ['h knapp unter 0.2 s', 'Stabil f\u00fcr h < 2T. Genau genug erst bei h deutlich kleiner als T.'], falsch: [['Jede, das System ist stabil', 'Das Verfahren kann instabil sein, obwohl das System stabil ist.'], ['h < 0.1 s', 'Das ist Genauigkeit, nicht Stabilit\u00e4t.'], ['h < 1 s', 'Zu gross: Faktor 1 - 10 = -9.']], h: 'Faktor pro Schritt 1 - h/T.', z: '|1 - h/T| < 1.'},
  {f: 'Wie pr\u00fcfst du, ob deine Schrittweite reicht?', ok: ['Mit halber Schrittweite wiederholen', '\u00c4ndert sich das Ergebnis in der gefragten Stelle nicht mehr, reicht h.'], falsch: [['Mit dem Plot, wenn die Kurve glatt aussieht', 'Glatt heisst nicht genau.'], ['Mit h = 1, das ist Standard', 'Es gibt keinen Standard, h h\u00e4ngt von den Zeitkonstanten ab.'], ['Mit gr\u00f6sserem h, das ist stabiler', 'Kleineres h ist stabiler und genauer.']], h: 'Konvergenz.', z: 'h halbieren.'}
];
GEN.e_begriff = () => ausListe('euler', EULER);

// ---------- solve_ivp ----------
B.vshape = ({n, m, te}) => {
  const y0 = Array.from({length: n}, (_, i) => i === 0 ? 1 : 0);
  const rhs = n === 1 ? '[-y[0]]' : n === 2 ? '[y[1], -y[0]]' : '[y[1], y[2], -y[0]]';
  const code = C(IMP, 'from scipy.integrate import solve_ivp', 'def f(t, y):', `    return ${rhs}`, `sol = solve_ivp(f, (0, ${te}), ${pl(y0)}, t_eval=np.linspace(0, ${te}, ${m}))`, 'print(sol.y.shape)');
  const ok = `(${n}, ${m})`;
  return sc('ivp', {code, frage: 'Was gibt der Code aus?',
    ok: o(cod(ok), ok, 'Zust\u00e4nde in den Zeilen, Zeitpunkte in den Spalten.'),
    falsch: [o(cod(`(${m}, ${n})`), `(${m}, ${n})`, 'Transponiert. So gibt es odeint zur\u00fcck, nicht solve_ivp.'),
      o(cod(`(${n}, ${m - 1})`), `(${n}, ${m - 1})`, `linspace(0, ${te}, ${m}) hat ${m} Punkte.`),
      o(cod(`(${m},)`), `(${m},)`, 'Das w\u00e4re sol.t.shape.')],
    hinweis: 'sol.y[i] ist der i-te Zustand \u00fcber alle Zeiten.',
    zw: `${n} Zust\u00e4nde, ${m} Ausgabezeitpunkte.`,
    weg: [`sol.y.shape = ${ok}.`, 'sol.y[0, -1] ist der erste Zustand am Ende.'],
    chk: {lauf: code, aus: true}, min: 1});
};
GEN.v_shape = () => B.vshape({n: rnd(1, 3), m: pick([11, 51, 101, 201]), te: pick([1, 2, 5])});

B.vzust = ({a, b, c, Fk, x0, v0}) => {
  const setup = C(IMP, `a, b, c, F = ${a}, ${b}, ${c}, ${Fk}`, `t, z = 0.0, [${x0}, ${v0}]`);
  const ok = [v0, (Fk - b * v0 - c * x0) / a];
  return sc('ivp', {code: '', frage: Tx`$${a}\ddot x + ${b}\dot x + ${c}x = ${Fk}$ soll mit solve_ivp gel\u00f6st werden, Zustand z = [x, v]. Was gibt f(t, z) zur\u00fcck?`,
    ok: ox('[z[1], (F - b*z[1] - c*z[0])/a]', ok, Tx`$\dot x = v$, $\dot v = \frac{F - b v - c x}{a}$.`),
    falsch: [ox('[z[1], F - b*z[1] - c*z[0]]', [v0, Fk - b * v0 - c * x0], 'Nicht durch a geteilt.'),
      ox('[z[0], (F - b*z[0] - c*z[1])/a]', [x0, (Fk - b * x0 - c * v0) / a], 'x und v vertauscht.'),
      ox('[(F - b*z[1] - c*z[0])/a, z[1]]', [(Fk - b * v0 - c * x0) / a, v0], 'Reihenfolge der Ableitungen passt nicht zur Reihenfolge der Zust\u00e4nde.'),
      ox('[z[1], (F + b*z[1] + c*z[0])/a]', [v0, (Fk + b * v0 + c * x0) / a], 'Vorzeichen beim Aufl\u00f6sen.')],
    hinweis: 'Nach der h\u00f6chsten Ableitung aufl\u00f6sen. Die Ableitungen in derselben Reihenfolge wie die Zust\u00e4nde zur\u00fcckgeben.',
    zw: Tx`$\ddot x = \frac{${Fk} - ${b}\dot x - ${c}x}{${a}}$.`,
    weg: [Tx`$\dot z_0 = z_1$, $\dot z_1 = \frac{F - bz_1 - cz_0}{a}$.`, `Mit z = [${x0}, ${v0}]: ${pl(ok)}.`],
    chk: {setup, ausdruck: true}, min: 2});
};
GEN.v_zust = () => B.vzust({a: pick([2, 4, 5]), b: pick([1, 3]), c: pick([10, 20]), Fk: pick([1, 6]), x0: pick([0.5, 2]), v0: pick([1.5, -3])});

B.vend = ({K, T, u, te}) => {
  const code = C(IMP, 'from scipy.integrate import solve_ivp', `K, T, u = ${K}, ${T}, ${u}`, 'def f(t, y):', '    return [(K*u - y[0])/T]', `sol = solve_ivp(f, (0, ${te}), [0.0], rtol=1e-8)`, 'erg = sol.y[0, -1]');
  const ok = K * u * (1 - Math.exp(-te / T));
  return sc('ivp', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, Tx`PT1-Sprungantwort $Ku(1 - e^{-t/T})$ am Ende.`),
    falsch: [o(cod(pz(K * u)), K * u, 'Der Endwert f\u00fcr t gegen unendlich.'), o(cod(pz(eulerPT1(K, T, u, te, 1))), eulerPT1(K, T, u, te, 1), 'Ein Euler-Schritt \u00fcber das ganze Intervall.'), o(cod(0), 0, 'sol.y[0, -1] ist der letzte, nicht der erste Wert.')],
    hinweis: 'sol.y[0, -1]: Zustand 0, letzter Zeitpunkt. rtol=1e-8 macht das Ergebnis praktisch exakt.',
    zw: Tx`$\frac{t_e}{T} = ${pz(te / T)}$.`,
    weg: [Tx`$${K}\cdot${u}\cdot(1 - e^{-${pz(te / T)}}) = ${pz(ok)}$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.v_end = () => { const T = pick([0.5, 1, 2]); return B.vend({K: pick([1, 2, 3]), T, u: pick([1, 2]), te: r6(T * pick([1, 2, 3]))}); };

B.vchain = ({a, te}) => {
  const code = C(IMP, 'from scipy.integrate import solve_ivp', 'def f(t, y):', `    return [y[1], ${a}]`, `sol = solve_ivp(f, (0, ${te}), [0, 0], rtol=1e-8)`, 'erg = sol.y[1, -1]');
  const ok = a * te;
  return sc('ivp', {code, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, 'Zustand 1 ist die Geschwindigkeit: v = a t.'),
    falsch: [o(cod(pz(a * te * te / 2)), a * te * te / 2, 'Das ist der Weg, sol.y[0, -1].'), o(cod(pz(a)), a, 'Das ist die Beschleunigung.'), o(cod(pz(a * te * te)), a * te * te, 'Weg ohne den Faktor 1/2, und falscher Zustand.')],
    hinweis: 'y[0] ist der Weg, y[1] die Geschwindigkeit, ihre Ableitung ist konstant.',
    zw: Tx`$\dot v = ${a}$, $v(0) = 0$.`,
    weg: [Tx`$v(${te}) = ${a}\cdot${te} = ${pz(ok)}$, $x(${te}) = ${pz(a * te * te / 2)}$.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.v_chain = () => B.vchain({a: pick([2, 3, 9.81]), te: pick([1, 2, 3])});

const IVP = [
  {f: 'Was ist bei solve_ivp(f, (0, 5), [1, 0]) falsch, wenn f als def f(y, t) definiert ist?', ok: ['Vertauschte Argumente, solve_ivp ruft f(t, y) auf', 'Die Reihenfolge f(y, t) ist die von odeint.'], falsch: [['Der Startwert muss ein Tupel sein', 'Eine Liste ist richtig.'], ['Das Intervall muss eine Liste sein, kein Tupel wie (0, 10)', 'Ein Tupel ist richtig.'], ['Nichts', 'Dann rechnet f mit t als Zustand.']], h: 'odeint und solve_ivp unterscheiden sich.', z: 'f(t, y).'},
  {f: 'Der Eingang springt bei t = 1 s. Was ist bei solve_ivp wichtig?', ok: ['max_step klein oder zwei Intervalle', 'Sonst springt der Schrittweitenregler \u00fcber die Stelle.'], falsch: [['Nichts, RK45 erkennt Spr\u00fcnge selbst und passt h an', 'Er erkennt sie nicht zuverl\u00e4ssig.'], ['t_eval feiner w\u00e4hlen', 't_eval \u00e4ndert nur die Ausgabe.'], ['method=\'Euler\'', 'Gibt es in solve_ivp nicht.']], h: 'Was steuert die Schrittweite?', z: 'max_step.'},
  {f: 'Was bewirkt t_eval in solve_ivp?', ok: ['Zu welchen Zeiten die L\u00f6sung ausgegeben wird', 'Die interne Schrittweite bleibt gleich.'], falsch: [['Es legt die feste Schrittweite des Verfahrens fest', 'Das macht max_step.'], ['Es erh\u00f6ht die Genauigkeit', 'Das machen rtol und atol.'], ['Es ist der Startzeitpunkt', 'Das ist t_span[0].']], h: 'Ausgabe oder Rechnung?', z: 'Ausgabe.'}
];
GEN.v_begriff = () => ausListe('ivp', IVP);

// ---------- Nichtlinear und diskret ----------
B.clip = ({u, lo, hi}) => {
  const code = C(IMP, `u = np.array(${pl(u)})`, `erg = np.clip(u, ${lo}, ${hi})`);
  const ok = u.map(x => Math.min(hi, Math.max(lo, x)));
  const dz = u.map(x => (Math.abs(x) < hi ? 0 : x));
  return sc('nonlin', {code, frage: 'Welchen Wert hat `erg`? Dieser Block heisst in Simulink Saturation.',
    ok: o(cod(pl(ok)), ok, 'Alles unter lo wird lo, alles \u00fcber hi wird hi.'),
    falsch: [o(cod(pl(u.map(x => Math.max(lo, x)))), u.map(x => Math.max(lo, x)), 'Nur unten begrenzt.'),
      o(cod(pl(dz)), dz, 'Das w\u00e4re eine Totzone (Dead Zone).'),
      o(cod(pl(u.map(x => (x >= 0 ? hi : lo)))), u.map(x => (x >= 0 ? hi : lo)), 'Das w\u00e4re ein Relay.')],
    hinweis: 'np.clip(u, untere Grenze, obere Grenze).',
    zw: `Grenzen ${lo} und ${hi}.`,
    weg: [`erg = ${pl(ok)}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.n_clip = () => { const hi = pick([1, 2, 5]), lo = pick([0, -hi]); return B.clip({u: [r6(-hi * 3), r6(hi * 0.4), r6(hi * 2.5), r6(-hi * 0.2)], lo, hi}); };

const zweipunkt = (w, b, U, n) => { let y = 0, an = true; for (let k = 0; k < n; k++) { if (y < w - b) an = true; else if (y > w + b) an = false; y = y + (an ? U : 0) - 1; } return y; };
B.zweip = ({w, b, U, n}) => {
  const code = C(`w, band, U = ${w}, ${b}, ${U}`, 'y, an = 0, True', `for k in range(${n}):`, '    if y < w - band:', '        an = True', '    elif y > w + band:', '        an = False', '    y = y + (U if an else 0) - 1', 'erg = y');
  const ok = zweipunkt(w, b, U, n);
  const ohneHyst = (() => { let y = 0; for (let k = 0; k < n; k++) y = y + (y < w ? U : 0) - 1; return y; })();
  const kand = [[zweipunkt(w, b, U, n - 1), 'Ein Schritt zu wenig.'], [ohneHyst, 'Ohne Hysterese gerechnet: Im Band beh\u00e4lt der Regler den letzten Zustand.'], [zweipunkt(w, b, U, n + 1), 'Ein Schritt zu viel.'], [n * (U - 1), 'Immer eingeschaltet gerechnet.'], [w, 'Der Sollwert wird nicht genau gehalten.']];
  return sc('nonlin', {code, frage: 'Welchen Wert hat `erg`? Am besten eine kleine Tabelle k, y, an.',
    ok: o(cod(ok), ok, 'Schritt f\u00fcr Schritt mit Hysterese gerechnet.'),
    falsch: kand.map(([v, t]) => o(cod(v), v, t)),
    hinweis: 'Im Band zwischen w - band und w + band bleibt an unver\u00e4ndert.',
    zw: `Einschalten unter ${w - b}, ausschalten \u00fcber ${w + b}. Mit an steigt y um ${U - 1}, sonst f\u00e4llt es um 1.`,
    weg: [(() => { let y = 0, an = true; const z = []; for (let k = 0; k < n; k++) { if (y < w - b) an = true; else if (y > w + b) an = false; y = y + (an ? U : 0) - 1; z.push(`k=${k}: ${an ? 'an' : 'aus'}, y=${y}`); } return z.join('; ') + '.'; })()],
    chk: {lauf: code, var: 'erg'}, min: 3});
};
GEN.n_zweip = () => B.zweip({w: pick([5, 6, 8]), b: pick([1, 2]), U: pick([3, 4]), n: rnd(5, 8)});

const piDisk = (kp, TsTN, e) => { let u = 0, ep = 0; const us = []; for (const ek of e) { u = u + kp * (ek - ep) + kp * TsTN * ek; ep = ek; us.push(u); } return us; };
B.pid = ({kp, Ts, TN, e}) => {
  const code = C(`kP, Ts, TN = ${kp}, ${Ts}, ${TN}`, `e = ${pl(e)}`, 'u, e_alt = 0.0, 0.0', 'for ek in e:', '    u = u + kP*(ek - e_alt) + kP*Ts/TN*ek', '    e_alt = ek', 'erg = u');
  const us = piDisk(kp, Ts / TN, e), ok = us[us.length - 1];
  const nurP = kp * e[e.length - 1], nurI = kp * Ts / TN * e.reduce((a, b) => a + b, 0);
  return sc('nonlin', {code, frage: 'Welchen Wert hat `erg` (Stellgr\u00f6sse eines diskreten PI-Reglers)?',
    ok: o(cod(pz(ok)), ok, 'Inkrementeller PI: P-Teil auf die \u00c4nderung, I-Teil auf den Fehler.'),
    falsch: [o(cod(pz(nurP)), nurP, 'Nur der P-Anteil.'), o(cod(pz(nurI)), nurI, 'Nur der I-Anteil.'), o(cod(pz(us[us.length - 2])), us[us.length - 2], 'Einen Schritt fr\u00fcher.'), o(cod(pz(nurP + kp * e.reduce((a, b) => a + b, 0))), nurP + kp * e.reduce((a, b) => a + b, 0), 'Ts/TN vergessen.')],
    hinweis: Tx`Am Ende gilt $u = k_P e_k + k_P\frac{T_s}{T_N}\sum e$, die P-\u00c4nderungen summieren sich auf $k_Pe_k$.`,
    zw: Tx`$k_P = ${kp}$, $\frac{T_s}{T_N} = ${pz(Ts / TN)}$, $\sum e = ${pz(e.reduce((a, b) => a + b, 0))}$.`,
    weg: [Tx`$u = ${kp}\cdot${e[e.length - 1]} + ${kp}\cdot${pz(Ts / TN)}\cdot${pz(e.reduce((a, b) => a + b, 0))} = ${pz(ok)}$.`, 'Schrittweise: ' + us.map(pz).join(', ') + '.'],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.n_pid = () => B.pid({kp: pick([0.5, 2, 4]), Ts: pick([0.01, 0.1]), TN: pick([0.05, 0.2, 0.5]), e: [pick([1, 2]), pick([0.8, 1.5]), pick([0.5, 1])]});

B.delay = ({u, d, k}) => {
  const code = C(IMP, `u = np.array(${pl(u)})`, `d = ${d}`, 'y = np.concatenate((np.zeros(d), u[:-d]))', `erg = y[${k}]`);
  const ok = k - d >= 0 ? u[k - d] : 0;
  return sc('nonlin', {code, frage: 'Welchen Wert hat `erg`? Das ist ein Transport Delay um d Schritte.',
    ok: o(cod(pz(ok)), ok, `y[k] = u[k - d] = u[${k - d}].`),
    falsch: [o(cod(pz(u[k])), u[k], 'Ohne Verz\u00f6gerung.'), o(cod(pz(u[Math.min(k + d, u.length - 1)])), u[Math.min(k + d, u.length - 1)], 'In die falsche Richtung verschoben.'), o(cod(pz(u[k - d + 1])), u[k - d + 1], 'Um eins zu wenig verschoben.')],
    hinweis: 'Vorne d Nullen, hinten d Werte weg: Alles r\u00fcckt d Pl\u00e4tze nach rechts.',
    zw: `y = [0, ..., 0 (${d}x), u[0], u[1], ...].`,
    weg: [`y[${k}] = u[${k - d}] = ${pz(ok)}.`],
    chk: {lauf: code, var: 'erg'}, min: 1});
};
GEN.n_delay = () => { const u = zufallsliste(7); const d = rnd(1, 3); return B.delay({u, d, k: rnd(d + 1, 6)}); };

const NONLIN = [
  {f: 'Warum simuliert man einen Zweipunktregler meist mit einer Euler-Schleife statt mit solve_ivp?', ok: ['Der Schalter braucht einen Zustand, Spr\u00fcnge st\u00f6ren die Schrittweite', 'Mit fester kleiner Schrittweite ist das Verhalten klar und reproduzierbar.'], falsch: [['Weil solve_ivp keine if-Abfragen erlaubt', 'Erlaubt, aber ohne Ged\u00e4chtnis f\u00fcr die Hysterese.'], ['Weil Euler genauer ist', 'Euler ist ungenauer, aber robust bei Schaltern.'], ['Weil scipy keine nichtlinearen DG l\u00f6st, nur lineare mit festen Koeffizienten', 'solve_ivp l\u00f6st nichtlineare DG.']], h: 'Woran erinnert sich eine Hysterese?', z: 'Zustand an/aus.'},
  {f: 'Was ist Anti-Windup in einem diskreten PI?', ok: ['Den I-Anteil anhalten, solange begrenzt wird', 'Sonst l\u00e4uft der Integrator hoch und der Regler \u00fcberschwingt beim Verlassen der Begrenzung.'], falsch: [['Die Stellgr\u00f6sse begrenzen und den I-Anteil weiterlaufen lassen', 'Das ist die Begrenzung selbst, Anti-Windup kommt dazu.'], ['Den P-Anteil erh\u00f6hen', 'Das ver\u00e4ndert die Dynamik, nicht das Windup.'], ['Die Abtastzeit verkleinern', 'Hilft nicht gegen Windup.']], h: 'Was l\u00e4uft hoch?', z: 'Integrator.'}
];
GEN.n_begriff = () => ausListe('nonlin', NONLIN);

// ======================= Kapitel 5: MATLAB und Simulink =======================
B.mlidx = ({x, art, a, b}) => {
  const setup = C(IMP, `x = np.array(${pl(x)})`);
  const n = x.length;
  if (art === 'end') {
    const ok = x[n - 1 - a];
    return sc('ml', {code: '', frage: `MATLAB: x = ${pl(x).replace(/,/g, '')}. Welcher Python-Ausdruck gibt dasselbe wie x(end-${a})?`,
      ok: ox(`x[-${a + 1}]`, ok, `end ist -1, end-${a} ist -${a + 1}.`),
      falsch: [ox(`x[-${a}]`, x[n - a], `x[-${a}] ist MATLAB x(end-${a - 1}).`), ox(`x[${n - a}]`, x[n - a] !== undefined ? x[n - a] : F('IndexError'), 'Ab 1 gedacht.'), ox(`x[len(x) - ${a}]`, x[n - a] !== undefined ? x[n - a] : F('IndexError'), 'len(x) - ' + a + ' ist eins zu weit.'), ox(`x[${a}]`, x[a], 'Von vorne gez\u00e4hlt.')],
      hinweis: 'MATLAB x(end) ist x[-1].', zw: `x(end-${a}) ist das ${a + 1}. Element von hinten.`,
      weg: [`x(end-${a}) = ${ok}, Python x[-${a + 1}].`], chk: {setup, ausdruck: true}, min: 1});
  }
  const ok = x.slice(a - 1, b);
  return sc('ml', {code: '', frage: `MATLAB: x = ${pl(x).replace(/,/g, '')}. Welcher Python-Ausdruck gibt dasselbe wie x(${a}:${b})?`,
    ok: ox(`x[${a - 1}:${b}]`, ok, 'Start minus eins, Ende bleibt (exklusiv).'),
    falsch: [ox(`x[${a}:${b}]`, x.slice(a, b), 'Start nicht angepasst.'), ox(`x[${a - 1}:${b - 1}]`, x.slice(a - 1, b - 1), 'Auch das Ende minus eins: ein Element zu wenig.'), ox(`x[${a}:${b + 1}]`, x.slice(a, b + 1), 'Alles um eins nach rechts.')],
    hinweis: 'MATLAB a:b hat b - a + 1 Elemente, Python [a-1:b] auch.', zw: `MATLAB x(${a}:${b}) = ${pl(ok)}.`,
    weg: [`Python x[${a - 1}:${b}] = ${pl(ok)}.`], chk: {setup, ausdruck: true}, min: 1});
};
GEN.ml_idx = () => { const x = zufallsliste(rnd(6, 8)), a = rnd(2, 3); return B.mlidx({x, art: pick(['end', 'slice']), a, b: a + rnd(1, 3)}); };

B.mlmat = ({A, Bm, art}) => {
  const setup = C(IMP, `A = np.array(${pl(A)})`, `B = np.array(${pl(Bm)})`);
  const M = {
    '*': {ml: 'A*B', ok: ['A @ B', mm(A, Bm)], f: [['A * B', ew(A, Bm), 'Elementweise. MATLAB A*B ist das Matrixprodukt.'], ['B @ A', mm(Bm, A), 'Reihenfolge vertauscht.'], ['np.dot(B, A)', mm(Bm, A), 'Reihenfolge vertauscht.']]},
    '.*': {ml: 'A.*B', ok: ['A * B', ew(A, Bm)], f: [['A @ B', mm(A, Bm), 'Matrixprodukt. MATLAB .* ist elementweise.'], ['A .* B', F('SyntaxError'), 'MATLAB-Syntax.'], ['np.dot(A, B)', mm(A, Bm), 'Matrixprodukt.']]},
    "'": {ml: "A'", ok: ['A.T', tr(A)], f: [['A', A, 'Nicht transponiert.'], ["A'", F('SyntaxError'), 'Ein Hochkomma beginnt in Python einen String.'], ['np.linalg.inv(A)', null, 'Das ist die Inverse.']]},
    '.^2': {ml: 'A.^2', ok: ['A**2', ew(A, A)], f: [['A^2', F('TypeError'), '^ ist XOR: Mit int-Arrays rechnet es bitweise, ohne Fehler und falsch.'], ['A @ A', mm(A, A), 'Das ist MATLAB A^2, das Matrixquadrat.'], ['2**A', A.map(r => r.map(v => Math.pow(2, v))), 'Basis und Exponent vertauscht.']]}
  }[art];
  const inv = (() => { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; })();
  const xorv = A.map(r => r.map(v => v ^ 2));
  const falsch = M.f.map(([py, v, w]) => ox(py, v === null ? inv : py === 'A^2' ? xorv : v, w));
  return sc('ml', {code: '', frage: `MATLAB: ${M.ml} mit A = ${pl(A).replace(/\], \[/g, '; ').replace(/,/g, '')} und B = ${pl(Bm).replace(/\], \[/g, '; ').replace(/,/g, '')}. Welcher Python-Ausdruck rechnet dasselbe? A und B sind numpy-Arrays.`,
    ok: ox(M.ok[0], M.ok[1], 'Die richtige Entsprechung.'), falsch,
    hinweis: 'MATLAB * ist Python @, MATLAB .* ist Python *, MATLAB .^ ist Python **, MATLAB \' ist .T (reell).',
    zw: `Ist ${M.ml} in MATLAB elementweise oder ein Matrixprodukt?`,
    weg: [`${M.ml} in Python: ${M.ok[0]} = ${pl(M.ok[1])}.`], chk: {setup, ausdruck: true}, min: 1});
};
GEN.ml_mat = () => { const A = kl(), Bm = kl(); if (JSON.stringify(mm(A, Bm)) === JSON.stringify(mm(Bm, A)) || A[0][1] === A[1][0]) return null; const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; if (!d) return null; return B.mlmat({A, Bm, art: pick(['*', '.*', "'", '.^2'])}); };

B.mlctrl = ({K, T, art}) => {
  const setup = C(IMPC, 'import control.matlab as cm', `G = ${K}/(s*(${T}*s + 1))`, 'Tk = ctrl.feedback(G, 1)');
  const w2 = (-1 + Math.sqrt(1 + 4 * T * T * K * K)) / (2 * T * T), wd = Math.sqrt(w2), pm = 90 - deg(Math.atan(wd * T));
  if (art === 'pm') return sc('ml', {code: '', frage: `MATLAB: [Gm, Pm, Wcg, Wcp] = margin(G) mit G = ${K}/(s*(${T}*s + 1)). Welcher Python-Ausdruck gibt Pm?`,
    ok: ox('ctrl.margin(G)[1]', pm, 'Gleiche Reihenfolge wie MATLAB, Index ab 0.'),
    falsch: [ox('ctrl.margin(G)[2]', NaN, 'Index 2 ist Wcg, hier nan.'), ox('ctrl.margin(G)[3]', wd, 'Index 3 ist Wcp, die Durchtrittsfrequenz.'), ox('ctrl.margin(G)[0]', Infinity, 'Index 0 ist Gm.'), ox('np.radians(ctrl.margin(G)[1])', pm * PI / 180, 'margin gibt schon Grad, und MATLAB auch.')],
    hinweis: 'gm, pm, wcg, wcp = ctrl.margin(G). Python z\u00e4hlt ab 0.', zw: 'Pm steht an zweiter Stelle.',
    weg: [`Pm = ${pz(pm)} Grad bei Wcp = ${pz(wd)} rad/s.`], chk: {setup, ausdruck: true}, min: 1});
  return sc('ml', {code: '', frage: `MATLAB: [y, t] = step(feedback(G, 1), 3); y(end) mit G = ${K}/(s*(${T}*s + 1)). Welcher Python-Ausdruck gibt dasselbe? Tk = ctrl.feedback(G, 1).`,
    ok: ox('ctrl.step_response(Tk, 3)[1][-1]', null, 'step_response gibt (t, y), also Index 1 f\u00fcr y.'),
    falsch: [ox('ctrl.step_response(Tk, 3)[0][-1]', 3, 'Index 0 ist die Zeit.'), ox('cm.step(Tk, 3)[1][-1]', 3, 'control.matlab gibt (y, t), Index 1 ist die Zeit.'), ox('ctrl.step_response(Tk, 3)[1][0]', 0, 'Das ist der erste Wert, MATLAB end ist -1.')],
    hinweis: 'ctrl.step_response: (t, y). control.matlab.step: (y, t).', zw: 'Welcher Index ist y, welcher t?',
    weg: ['ctrl.step_response(Tk, 3)[1][-1] oder cm.step(Tk, 3)[0][-1].'], chk: {setup, ausdruck: true, okFrei: true}, min: 1});
};
GEN.ml_ctrl = () => B.mlctrl({K: pick([2, 4, 10]), T: pick([0.2, 0.5]), art: pick(['pm', 'step'])});

B.mlloop = ({x, n}) => {
  const setup = C(IMP, `x = np.array(${pl(x)})`);
  const s = (a, b) => x.slice(a, b).reduce((p, q) => p + q, 0);
  return sc('ml', {code: '', frage: `MATLAB: x = ${pl(x).replace(/,/g, '')}; s = 0; for k = 1:${n}, s = s + x(k); end. Welcher Python-Ausdruck gibt dasselbe s?`,
    ok: ox(`sum(x[0:${n}])`, s(0, n), `MATLAB k = 1..${n} sind Python-Indizes 0..${n - 1}.`),
    falsch: [ox(`sum(x[1:${n}])`, s(1, n), 'Das erste Element fehlt.'), ox(`sum(x[1:${n + 1}])`, s(1, n + 1), 'Um eins verschoben.'), ox(`sum(x[0:${n - 1}])`, s(0, n - 1), 'Ein Element zu wenig.')],
    hinweis: `for k = 1:${n} l\u00e4uft ${n}-mal. In Python: for k in range(${n}) mit x[k].`, zw: `Die ersten ${n} Elemente.`,
    weg: [`s = ${s(0, n)}.`], chk: {setup, ausdruck: true}, min: 1});
};
GEN.ml_loop = () => { const x = zufallsliste(7); return B.mlloop({x, n: rnd(3, 5)}); };

const ML = [
  {f: 'MATLAB fprintf(\'%.3f\\n\', x) in Python?', ok: ['`print(f"{x:.3f}")`', 'f-String mit Formatangabe nach dem Doppelpunkt.'], falsch: [['`print(x, 3)`', 'Gibt x und 3 aus.'], ['`print("%.3f")` ohne Variable', 'Druckt den Text %.3f.'], ['`fprintf(x)`', 'Gibt es in Python nicht.']], h: 'f-Strings.', z: '{wert:.3f}'},
  {f: 'Wie schreibst du in Python eine MATLAB-Funktion function y = f(x) y = 2*x; end?', ok: ['`def f(x):`, einger\u00fcckt `return 2*x`', 'Die Einr\u00fcckung ersetzt end.'], falsch: [['`function f(x): return 2*x` wie in MATLAB', 'Das Schl\u00fcsselwort heisst def.'], ['`f = def(x) 2*x`', 'Kein g\u00fcltiges Python.'], ['`def f(x) = 2*x`', 'Python braucht return.']], h: 'Schl\u00fcsselwort def.', z: 'Einr\u00fcckung statt end.'},
  {f: 'Was entspricht dem MATLAB-Semikolon am Zeilenende in Python?', ok: ['Nichts, nur print zeigt Werte', 'In einem Skript erscheint nur, was man ausgibt.'], falsch: [['Auch ein Semikolon am Zeilenende', 'Ein Semikolon trennt in Python zwei Anweisungen, unterdr\u00fcckt aber nichts.'], ['Ein Doppelpunkt', 'Der leitet Bl\u00f6cke ein.'], ['#', 'Das ist ein Kommentar.']], h: 'Zeigt Python ohne print etwas an?', z: 'Nur in der Konsole.'}
];
GEN.ml_begriff = () => ausListe('ml', ML);

// ---------- Simulink nach Python ----------
B.slint = ({A, t1, k, x0, t2}) => {
  const code = C(IMP, 'from scipy.integrate import solve_ivp', `A, t1, k = ${A}, ${t1}, ${k}`, 'def f(t, x):', '    u = A if t >= t1 else 0', '    return [k*u]', `sol = solve_ivp(f, (0, ${t2}), [${x0}], max_step=0.001)`, 'erg = sol.y[0, -1]');
  const ok = x0 + k * A * (t2 - t1);
  return sc('sl', {code, fig: `Simulink: Step (Step time ${t1}, Final value ${A}) \u2192 Gain ${k} \u2192 Integrator (Initial condition ${x0}) \u2192 Scope. Simuliert bis ${t2} s.`, frage: 'Welchen Wert hat `erg`?',
    ok: o(cod(pz(ok)), ok, 'Der Integrator summiert k A ab t1 auf, dazu der Anfangswert.'),
    falsch: [o(cod(pz(x0 + k * A * t2)), x0 + k * A * t2, 'Step time \u00fcbersehen.'), o(cod(pz(k * A * (t2 - t1))), k * A * (t2 - t1), 'Anfangswert vergessen.'), o(cod(pz(x0 + A * (t2 - t1))), x0 + A * (t2 - t1), 'Gain vergessen.')],
    hinweis: 'Integrator: x(t) = x0 + Integral des Eingangs.',
    zw: Tx`Eingang des Integrators: $${k}\cdot${A} = ${k * A}$ ab $t = ${t1}$ s.`,
    weg: [Tx`$x(${t2}) = ${x0} + ${k * A}\cdot(${t2} - ${t1}) = ${pz(ok)}$.`, 'max_step=0.001 sorgt daf\u00fcr, dass der Sprung nicht \u00fcbersprungen wird.'],
    chk: {lauf: code, var: 'erg', tol: 0.005}, min: 2});
};
GEN.sl_int = () => B.slint({A: pick([1, 2, 5]), t1: pick([0.5, 1, 2]), k: pick([0.5, 2, 3]), x0: pick([0, 1, -2]), t2: pick([3, 4, 5])});

B.slkreis = ({A, g, r, t2}) => {
  const code = C(IMP, 'from scipy.integrate import solve_ivp', `A, g, r = ${A}, ${g}, ${r}`, 'def f(t, x):', '    return [g*(A - r*x[0])]', `sol = solve_ivp(f, (0, ${t2}), [0], rtol=1e-8)`, 'erg = sol.y[0, -1]');
  const ok = A / r * (1 - Math.exp(-g * r * t2));
  return sc('sl', {code, fig: `Simulink: Step (Final value ${A}) auf eine Sum mit den Vorzeichen +\u2212. Ausgang der Sum \u2192 Gain ${g} \u2192 Integrator (IC 0) = x. x \u2192 Gain ${r} zur\u00fcck auf das Minus der Sum.`, frage: `Welchen Wert hat \`erg\` (x bei ${t2} s)?`,
    ok: o(cod(pz(ok)), ok, Tx`$\dot x = g(A - rx)$: Endwert $\frac Ar$, Zeitkonstante $\frac{1}{gr}$.`),
    falsch: [o(cod(pz(A / r)), A / r, 'Endwert, noch nicht erreicht.'), o(cod(pz(A * (1 - Math.exp(-g * r * t2)))), A * (1 - Math.exp(-g * r * t2)), 'R\u00fcckf\u00fchrgain beim Endwert vergessen.'), o(cod(pz(A / r * (1 - Math.exp(-g * t2)))), A / r * (1 - Math.exp(-g * t2)), 'Zeitkonstante 1/g statt 1/(g r).')],
    hinweis: Tx`DG aus dem Bild: Integratoreingang $= g\,(A - r\,x)$.`,
    zw: Tx`Endwert $\frac{${A}}{${r}} = ${pz(A / r)}$, $\tau = \frac{1}{${g}\cdot${r}} = ${pz(1 / (g * r))}$ s.`,
    weg: [Tx`$x(${t2}) = ${pz(A / r)}\,(1 - e^{-${pz(g * r * t2)}}) = ${pz(ok)}$.`],
    chk: {lauf: code, var: 'erg'}, min: 2});
};
GEN.sl_kreis = () => B.slkreis({A: pick([2, 4, 10]), g: pick([0.5, 1, 2]), r: pick([1, 2, 4]), t2: pick([0.5, 1, 2])});

B.sltf = ({b, a1, a0}) => {
  const setup = C(IMPC);
  const sv = cx(0, 0.7), val = (num, den) => cdiv(cx(num), cadd(cmul(cx(den[0]), sv), cx(den[1])));
  return sc('sl', {code: '', frage: `Simulink-Block Transfer Fcn mit Numerator [${b}] und Denominator [${a1} ${a0}]. Welcher Python-Ausdruck ist dasselbe?`,
    ok: ox(`ctrl.tf([${b}], [${a1}, ${a0}])`, val(b, [a1, a0]), 'Gleiche Koeffizientenlisten, h\u00f6chste Potenz zuerst.'),
    falsch: [ox(`ctrl.tf([${b}], [${a0}, ${a1}])`, val(b, [a0, a1]), 'Nenner aufsteigend gelesen.'), ox(`${b}/(${a1} + ${a0}*s)`, val(b, [a0, a1]), 'Koeffizienten den falschen Potenzen zugeordnet.'), ox(`ctrl.tf([${a1}, ${a0}], [${b}])`, cdiv(cadd(cmul(cx(a1), sv), cx(a0)), cx(b)), 'Z\u00e4hler und Nenner vertauscht.')],
    hinweis: Tx`[${a1} ${a0}] heisst $${a1}s + ${a0}$.`, zw: Tx`$G(s) = \frac{${b}}{${a1}s + ${a0}}$.`,
    weg: [Tx`ctrl.tf([${b}], [${a1}, ${a0}]) oder ${b}/(${a1}*s + ${a0}).`], chk: {setup, ausdruck: true}, min: 1});
};
GEN.sl_tf = () => { const a1 = pick([0.5, 2, 5]), a0 = pick([1, 3]); if (a1 === a0) return null; return B.sltf({b: pick([2, 4, 10]), a1, a0}); };

const SL = [
  {f: 'Wie viele Zust\u00e4nde hat das Python-Modell zu einem Simulink-Bild mit drei Integratoren und einer Transfer Fcn 2. Ordnung?', ok: ['F\u00fcnf', 'Jeder Integrator ist ein Zustand, die Transfer Fcn 2. Ordnung bringt zwei.'], falsch: [['Drei', 'Die Transfer Fcn hat eigene Zust\u00e4nde.'], ['Vier', 'Eine Transfer Fcn 2. Ordnung hat zwei Zust\u00e4nde.'], ['So viele wie Bl\u00f6cke', 'Gains und Sums haben keine Zust\u00e4nde.']], h: 'Wo steckt Ged\u00e4chtnis?', z: 'Ordnung = Anzahl Zust\u00e4nde.'},
  {f: 'Welcher solve_ivp-Parameter entspricht der Simulink-Einstellung Max step size?', ok: ['`max_step`', 'Begrenzt die Schrittweite des variablen L\u00f6sers.'], falsch: [['`t_eval`', 'Nur die Ausgabepunkte.'], ['`rtol`', 'Relative Toleranz, in Simulink auch Relative tolerance.'], ['`first_step`', 'Nur der erste Schritt.']], h: 'Gleicher Name.', z: 'max_step.'},
  {f: 'Was entspricht dem Simulink-L\u00f6ser ode45?', ok: ['solve_ivp mit RK45, dem Standard', 'Beide nutzen Dormand-Prince mit variabler Schrittweite.'], falsch: [['Euler mit fester, sehr kleiner Schrittweite', 'Das ist ode1 mit Fixed-step.'], ['np.linspace', 'Das ist nur ein Zeitvektor.'], ['ctrl.step_response', 'Das rechnet lineare Systeme exakt diskretisiert.']], h: 'Dormand-Prince.', z: 'RK45.'}
];
GEN.sl_begriff = () => ausListe('sl', SL);

// ======================= Richtig oder falsch =======================
RF.idx = [
  ['np.arange(0, 1, 0.1) enth\u00e4lt den Wert 1.', false, 'Das Ende ist bei arange ausgeschlossen.'],
  ['np.linspace(0, 1, 11) hat die Schrittweite 0.1.', true, '11 Punkte, 10 Abst\u00e4nde.'],
  ['x[1:3] enth\u00e4lt zwei Elemente.', true, 'Index 1 und 2.'],
  ['x[-1] ist das letzte Element.', true, 'Negative Indizes z\u00e4hlen von hinten.'],
  ['MATLAB x(2) ist Python x[2].', false, 'Python z\u00e4hlt ab 0: x[1].'],
  ['A[0, :] ist die erste Spalte von A.', false, 'Das ist die erste Zeile.']
];
RF.mat = [
  ['In numpy ist A * B das Matrixprodukt.', false, 'Elementweise. Matrixprodukt: A @ B.'],
  ['np.linalg.solve(A, b) entspricht MATLAB A\\b.', true, 'L\u00f6st A x = b.'],
  ['np.zeros(3, 1) gibt einen Spaltenvektor.', false, 'TypeError. Richtig: np.zeros((3, 1)).'],
  ['A.T transponiert eine Matrix.', true, 'Wie MATLAB A.\' (ohne Konjugation).'],
  ['Ein 1D-Array der L\u00e4nge 3 hat die Form (3,).', true, 'Kein Zeilen- oder Spaltenvektor.']
];
RF.plot = [
  ['plt.semilogx stellt die x-Achse logarithmisch dar.', true, 'Typisch f\u00fcr Bode-Diagramme.'],
  ['plt.subplots(2, 1) gibt ein ax-Array der Form (2, 1).', false, 'Bei einer Spalte wird es 1D: (2,).'],
  ['Ohne plt.show() erscheint in einem Skript aus der Konsole kein Fenster.', true, 'Spyder und Jupyter zeigen Plots auch so.'],
  ['np.logspace(0, 2, 3) gibt 0, 1, 2.', false, 'Es gibt 1, 10, 100.']
];
RF.fehl = [
  ['2^3 ergibt in Python 8.', false, 'XOR: 1. Potenz: 2**3.'],
  ['np.log(x) ist der nat\u00fcrliche Logarithmus.', true, 'Zehnerlogarithmus: np.log10.'],
  ['np.sin(90) ist 1.', false, 'Radiant: np.sin(np.deg2rad(90)).'],
  ['[1, 2] * 2 ergibt [2, 4].', false, 'Es gibt [1, 2, 1, 2]. Erst np.array.'],
  ['y = x kopiert ein numpy-Array.', false, 'Beide Namen zeigen auf dasselbe Array. Kopie: x.copy().'],
  ['range(5) l\u00e4uft von 0 bis 4.', true, 'Ende exklusiv.']
];
RF.kompl = [
  ['3 + 4j ist in Python eine komplexe Zahl.', true, 'j direkt an der Zahl.'],
  ['np.angle(z) gibt Grad.', false, 'Radiant, ausser mit deg=True.'],
  ['1/1j*w*C ist die Impedanz eines Kondensators.', false, 'Das ist (1/j)*w*C. Richtig: 1/(1j*w*C).'],
  ['abs(z) gibt bei komplexem z den Betrag.', true, 'Wie MATLAB abs.'],
  ['Die Scheinleistung ist S = U * np.conj(I).', true, 'Mit Effektivwertzeigern.']
];
RF.poly = [
  ['np.roots([1, 3, 2]) gibt -1 und -2.', true, 's\u00b2 + 3s + 2 = (s + 1)(s + 2).'],
  ['np.polyval erwartet die Konstante zuerst.', false, 'H\u00f6chste Potenz zuerst.'],
  ['np.polymul multipliziert Polynome wie MATLAB conv.', true, 'Gleich wie np.convolve.']
];
RF.tf = [
  ['ctrl.feedback(G0, 1) schliesst den Kreis mit Gegenkopplung.', true, 'Standard ist sign=-1.'],
  ['ctrl.poles und ctrl.zeros heissen so seit control 0.10.', true, 'pole und zero wurden entfernt.'],
  ['dcgain gibt G(s) f\u00fcr s gegen unendlich.', false, 'F\u00fcr s = 0, den Endwert der Sprungantwort.'],
  ['Die Verst\u00e4rkung K beeinflusst die Pole einer offenen Strecke K/(Ts + 1).', false, 'Nur im geschlossenen Kreis.'],
  ['s = ctrl.tf(\'s\') entspricht MATLAB s = tf(\'s\').', true, 'Damit G als Formel schreiben.']
];
RF.step = [
  ['ctrl.step_response gibt t, y zur\u00fcck.', true, 'Zeit zuerst.'],
  ['control.matlab.step gibt t, y zur\u00fcck.', false, 'Wie MATLAB: y, t.'],
  ['step_info gibt das \u00dcberschwingen in Prozent.', true, 'info["Overshoot"].'],
  ['Ein PT1 erreicht nach einer Zeitkonstante 63 % des Endwerts.', true, '1 - e^-1 = 0.632.']
];
RF.freq = [
  ['ctrl.margin gibt die Phasenreserve in Grad.', true, 'pm in Grad, gm als Faktor.'],
  ['ctrl.frequency_response gibt den Betrag in dB.', false, 'Linear, dB selbst rechnen.'],
  ['ctrl.bode(G, [1, 10]) rechnet genau zwei Frequenzen.', false, 'Zwei Zahlen sind ein Bereich.'],
  ['G(2j) gibt den komplexen Frequenzgang bei 2 rad/s.', true, 'TransferFunction-Objekte sind aufrufbar.'],
  ['python-control kann exp(-td*s) direkt darstellen.', false, 'Pad\u00e9 oder von Hand im Frequenzbereich.']
];
RF.sig = [
  ['scipy.signal.bode gibt den Betrag in dB und die Phase in Grad.', true, 'Anders als control.'],
  ['scipy.signal hat eine Funktion feedback.', false, 'Kreis von Hand mit Polynomen schliessen.'],
  ['signal.step gibt t, y zur\u00fcck.', true, 'Zeit zuerst.']
];
RF.zr = [
  ['Die Eigenwerte von A sind die Pole des Systems.', true, 'det(sI - A) = 0.'],
  ['Die DC-Verst\u00e4rkung ist C A^-1 B.', false, 'Mit Minus: -C A^-1 B + D.'],
  ['In numpy rechnet man A x mit A @ x.', true, '* w\u00e4re elementweise.']
];
RF.euler = [
  ['Euler ist f\u00fcr y\' = -y/T bei h > 2T instabil.', true, 'Faktor 1 - h/T kleiner als -1.'],
  ['for k in range(10) macht 10 Euler-Schritte.', true, 'k = 0 bis 9.'],
  ['Euler mit kleinerem h ist genauer.', true, 'Fehler proportional zu h.'],
  ['np.arange(0, 1, 0.25) hat 5 Elemente.', false, '0, 0.25, 0.5, 0.75: vier.']
];
RF.ivp = [
  ['solve_ivp ruft f(t, y) auf.', true, 'Erst t, dann y.'],
  ['sol.y[0] ist der Zustandsvektor zum ersten Zeitpunkt.', false, 'Es ist der erste Zustand \u00fcber alle Zeiten. Startvektor: sol.y[:, 0].'],
  ['t_eval ver\u00e4ndert die Genauigkeit.', false, 'Nur die Ausgabepunkte.'],
  ['Der Standard von solve_ivp ist RK45.', true, 'Dormand-Prince wie MATLAB ode45.'],
  ['Eine DG 2. Ordnung braucht in solve_ivp zwei Zust\u00e4nde.', true, 'Lage und Geschwindigkeit.']
];
RF.nonlin = [
  ['np.clip(u, lo, hi) entspricht dem Simulink-Block Saturation.', true, 'Begrenzung oben und unten.'],
  ['Ein Zweipunktregler mit Hysterese braucht einen gespeicherten Schaltzustand.', true, 'Im Band bleibt der letzte Zustand.'],
  ['Ein Transport Delay verschiebt das Signal nach links.', false, 'Nach rechts, sp\u00e4ter.'],
  ['Anti-Windup h\u00e4lt den I-Anteil in der Begrenzung an.', true, 'Sonst l\u00e4uft der Integrator hoch.']
];
RF.ml = [
  ['MATLAB x(end) ist Python x[-1].', true, 'Letztes Element.'],
  ['MATLAB A\' ist bei komplexen Matrizen Python A.T.', false, 'A\' konjugiert auch: A.conj().T.'],
  ['MATLAB for k = 1:n ist Python for k in range(n).', true, 'Mit Index k statt k+1 beim Zugriff.'],
  ['MATLAB % ist in Python ein Kommentar.', false, 'Kommentar ist #, % ist Modulo.'],
  ['MATLAB [Gm, Pm, Wcg, Wcp] = margin(G) hat in Python dieselbe Reihenfolge.', true, 'gm, pm, wcg, wcp.']
];
RF.sl = [
  ['Jeder Simulink-Integrator wird in Python ein Zustand.', true, 'Eingang = Ableitung, Ausgang = Zustand.'],
  ['Der Simulink-Step-Block springt immer bei t = 0.', false, 'Standard Step time ist 1 s.'],
  ['Eine Simulink-Sum mit +- rechnet oberer minus unterer Eingang.', true, 'Reihenfolge der Zeichen wie die Eing\u00e4nge.'],
  ['Simulink ode45 entspricht solve_ivp mit RK45.', true, 'Gleiches Verfahren.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ======================= Ketten (Stufe 3) =======================
GEN.k_numpy = () => { const n = pick([5, 9, 11]); return kette('idx', 'Zeitvektor und Ausschnitte', 'Ein Messsignal liegt als numpy-Array vor.', [B.linspace({a: 0, b: pick([1, 2, 4]), n, k: rnd(2, n - 2)}), GEN.i_slice(), GEN.i_neg(), GEN.i_mat()]); };
GEN.k_matrix = () => kette('mat', 'Matrizen wie im Zustandsraum', 'Lineare Algebra mit numpy, MATLAB-Gewohnheiten ablegen.', [GEN.m_prod(), GEN.m_solve(), GEN.m_eig(), GEN.m_shape()]);
GEN.k_fehler = () => kette('fehl', 'Code-Review: Was l\u00e4uft schief?', 'Ein Kollege hat sein MATLAB-Skript nach Python \u00fcbersetzt. Pr\u00fcfe einzelne Zeilen.', [GEN.f_xor(), GEN.f_sinus(), GEN.f_liste(), GEN.f_kopie()]);
GEN.k_zeiger = () => kette('kompl', 'Wechselstrom mit numpy', 'Zeiger und Impedanzen ohne Bibliothek rechnen, wie in AET 2 erlaubt.', [GEN.c_betrag(), GEN.c_polar(), GEN.c_imp(), GEN.c_leistung()]);
GEN.k_poly = () => kette('poly', 'Polynome f\u00fcr \u00dcbertragungsfunktionen', 'Nenner aufbauen und Pole finden.', [GEN.p_polymul(), GEN.p_roots(), GEN.p_polyval(), GEN.p_sym()]);
GEN.k_kreis = () => {
  const K = pick([2, 4]), T1 = pick([1, 2]), T2 = pick([0.1, 0.2]), kp = pick([1, 2, 5]);
  return kette('tf', 'Regelkreis mit P-Regler', Tx`Strecke $G_S = \frac{${K}}{(${T1}s + 1)(${T2}s + 1)}$, P-Regler $k_P = ${kp}$.`,
    [B.pole({K, T1, T2}), setFrage(B.dcfb({K, T: T1, kp}), 'N\u00e4herung mit nur der grossen Zeitkonstante. Welchen Wert hat `erg`?'), GEN.t_rhp(), GEN.t_mess()]);
};
GEN.k_step = () => kette('step', 'Sprungantworten auswerten', 'Sprungantworten mit python-control.', [GEN.s_pt1(), GEN.s_ueber(), GEN.s_endwert(), GEN.s_matstep()]);
GEN.k_freq = () => { const K = pick([4, 10]), T = pick([0.1, 0.2]); return kette('freq', 'Reserven eines Regelkreises', Tx`Offener Kreis $G_0 = \frac{${K}}{s(${T}s + 1)}$.`, [B.margin({K, T}), B.fpt1({K, T, w: pick([1, 2, 20])}), GEN.q_bereich(), GEN.g_bode()]); };
GEN.k_zr = () => kette('zr', 'Zustandsraummodell', 'Ein System 2. Ordnung in Begleitform.', [GEN.m_eig(), GEN.z_dc(), GEN.z_dim()]);
GEN.k_euler = () => { const T = pick([0.5, 1]); return kette('euler', 'Euler von Hand', Tx`PT1 mit $T = ${T}$ s, wie in der MDS-Pr\u00fcfung ohne Computer.`, [B.epT1({K: pick([1, 2]), T, u: 1, h: r6(T * pick([0.2, 0.4])), n: 2}), B.estab({T, h: r6(T * 2.5), n: 3, y0: 1}), GEN.e_vec(), GEN.e_anz()]); };
GEN.k_ivp = () => kette('ivp', 'Feder-Masse mit solve_ivp', 'Ein Feder-Masse-D\u00e4mpfer-System wird simuliert.', [GEN.v_zust(), GEN.v_shape(), GEN.v_end(), GEN.v_chain()]);
GEN.k_nonlin = () => kette('nonlin', 'Regler mit Begrenzung und Abtastung', 'Nichtlineare und diskrete Bausteine als Schleife.', [GEN.n_clip(), GEN.n_pid(), GEN.n_delay(), GEN.n_zweip()]);
GEN.k_ml = () => kette('ml', 'MATLAB-Skript \u00fcbersetzen', 'Ein RADS-Skript soll in Python laufen. Zeile f\u00fcr Zeile.', [GEN.ml_idx(), GEN.ml_mat(), GEN.ml_loop(), GEN.ml_ctrl()]);
GEN.k_sl = () => kette('sl', 'Simulink-Modell nachbauen', 'Ein Simulink-Modell wird in Python \u00fcbersetzt.', [GEN.sl_int(), GEN.sl_kreis(), GEN.sl_tf(), GEN.n_clip()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
