// Zufallsaufgaben fuer den WST-Trainer (Wahrscheinlichkeitstheorie und Statistik, Folien HS 2025). Bezeichnungen nach Folien und Tutorials.
(function (root) {
'use strict';
// ---------- Kern: Zufall, Zahlen, Aufgabenformen ----------
let zufall = Math.random;
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const r6 = x => +(+x).toFixed(6);
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));

function zahl(x, sig = 3) {
  if (!isFinite(x)) return '?';
  if (Math.abs(x) < 1e-12) return '0';
  const neg = x < 0, a = Math.abs(x);
  const e = Math.floor(Math.log10(a));
  const dec = Math.min(Math.max(0, sig - 1 - e), 10);
  let s = a.toFixed(dec);
  if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  let [ip, fp] = s.split('.');
  if (ip.length > 4) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return (neg ? '-' : '') + (fp ? ip + '.' + fp : ip);
}
const fZ = x => zahl(x);
const f4 = x => zahl(x, 4);
const pc = (x, sig = 3) => `${zahl(x * 100, sig)}\\,\\%`;
const liste = a => a.map(x => zahl(x, 6)).join(',\\ ');

function nahe(a, b, rel) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => nahe(x, b[i], rel));
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-12;
}
const gueltig = w => (Array.isArray(w) ? w.every(gueltig) : typeof w !== 'number' || isFinite(w));
const putz = s => (typeof s !== 'string' ? s : s.replace(/\+ -/g, '- ').replace(/- -/g, '+ '));

// Einfachauswahl: ok = {text, warum, wert}, falsch = [{text, warum, wert}, ...]
function sc(thema, o) {
  if (!o.ok || !gueltig(o.ok.wert)) return null;
  const opts = [Object.assign({}, o.ok, {ok: true})], texte = new Set([o.ok.text]);
  for (const f of mischen(o.falsch.filter(Boolean))) {
    if (opts.length === 4) break;
    if (texte.has(f.text)) continue;
    if (f.wert !== undefined && (!gueltig(f.wert) || (o.ok.wert !== undefined && nahe(f.wert, o.ok.wert, o.tol || 0.02)))) continue;
    texte.add(f.text);
    opts.push(Object.assign({}, f, {ok: false}));
  }
  if (opts.length < 4) return null;
  return {thema, typ: 'sc', fig: putz(o.fig || ''), frage: putz(o.frage),
    optionen: mischen(opts).map(x => ({text: putz(x.text), ok: x.ok, warum: putz(x.warum), wert: x.wert})),
    hinweis: putz(o.hinweis), zw: putz(o.zw), rechenweg: o.weg.map(putz), chk: o.chk || null, min: o.min || 2, pkt: o.pkt || 1};
}
// Zahlenaufgabe: ok = [wert, warum], falsch = [[wert, warum], ...], fmt macht aus dem Wert den Optionstext
function nsc(thema, o) {
  const fmt = o.fmt || (w => `$${o.sym ? o.sym + ' = ' : ''}${f4(w)}$`);
  return sc(thema, {fig: o.fig, frage: o.frage, ok: {text: fmt(o.ok[0]), wert: o.ok[0], warum: o.ok[1]},
    falsch: o.falsch.map(([w, warum]) => ({text: fmt(w), wert: w, warum})), hinweis: o.hinweis, zw: o.zw, weg: o.weg, chk: o.chk, min: o.min, pkt: o.pkt, tol: o.tol});
}
function kette(thema, titel, fig, teile) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig: putz(fig), teile,
    min: teile.reduce((a, t) => a + t.min, 0), pkt: teile.reduce((a, t) => a + t.pkt, 0)};
}
const textSc = (thema, frage, ok, falsch, hinweis, zw, weg) => sc(thema, {frage, ok: {text: ok[0], warum: ok[1]},
  falsch: falsch.map(([text, warum]) => ({text, warum})), hinweis, zw, weg: weg || [ok[0] + '.', ok[1]], min: 1});
const ausListe = (thema, liste) => { const a = pick(liste); return textSc(thema, a.f, a.ok, a.falsch, a.h, a.z); };

const RF = {};
const DECK = {};
function rf(th) {
  if (!DECK[th] || !DECK[th].length) DECK[th] = mischen(RF[th]);
  const s = DECK[th].pop();
  return {thema: th, typ: 'rf', frage: s[0], r: s[1], warum: s[2], min: 0.5, pkt: 1};
}
const GEN = {};
const B = {};

// ---------- Statistik-Werkzeuge (wie Excel) ----------
const summe = a => a.reduce((s, x) => s + x, 0);
const mittel = a => summe(a) / a.length;
const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
const sxx = a => { const m = mittel(a); return summe(a.map(x => (x - m) * (x - m))); };
const stabwS = a => Math.sqrt(sxx(a) / (a.length - 1));
const stabwN = a => Math.sqrt(sxx(a) / a.length);
function lnFak(n) { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; }
const komb = (n, k) => Math.round(Math.exp(lnFak(n) - lnFak(k) - lnFak(n - k)));
const binP = (k, n, p) => (k < 0 || k > n ? 0 : Math.exp(lnFak(n) - lnFak(k) - lnFak(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p)));
const binF = (k, n, p) => { let s = 0; for (let i = 0; i <= Math.min(k, n); i++) s += binP(i, n, p); return Math.min(1, s); };
const poiP = (k, l) => (k < 0 ? 0 : Math.exp(k * Math.log(l) - l - lnFak(k)));
const poiF = (k, l) => { let s = 0; for (let i = 0; i <= k; i++) s += poiP(i, l); return Math.min(1, s); };
function erfc(x) { // Numerical Recipes, relativer Fehler < 1.2e-7
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
const Phi = z => 0.5 * erfc(-z / Math.SQRT2);
const normF = (x, mu, s) => Phi((x - mu) / s);
function zInv(p) { let lo = -12, hi = 12; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
// Quantile t(0.9), t(0.95), t(0.975), t(0.99), t(0.995) und Chi-Quadrat(0.90, 0.95, 0.99), aus Tabellen (nachgerechnet mit scipy)
const TTAB = {1: [3.0777, 6.3138, 12.7062, 31.8205, 63.6567], 2: [1.8856, 2.9200, 4.3027, 6.9646, 9.9248], 3: [1.6377, 2.3534, 3.1824, 4.5407, 5.8409], 4: [1.5332, 2.1318, 2.7764, 3.7469, 4.6041], 5: [1.4759, 2.0150, 2.5706, 3.3649, 4.0321], 6: [1.4398, 1.9432, 2.4469, 3.1427, 3.7074], 7: [1.4149, 1.8946, 2.3646, 2.9980, 3.4995], 8: [1.3968, 1.8595, 2.3060, 2.8965, 3.3554], 9: [1.3830, 1.8331, 2.2622, 2.8214, 3.2498], 10: [1.3722, 1.8125, 2.2281, 2.7638, 3.1693], 11: [1.3634, 1.7959, 2.2010, 2.7181, 3.1058], 12: [1.3562, 1.7823, 2.1788, 2.6810, 3.0545], 13: [1.3502, 1.7709, 2.1604, 2.6503, 3.0123], 14: [1.3450, 1.7613, 2.1448, 2.6245, 2.9768], 15: [1.3406, 1.7531, 2.1314, 2.6025, 2.9467], 16: [1.3368, 1.7459, 2.1199, 2.5835, 2.9208], 17: [1.3334, 1.7396, 2.1098, 2.5669, 2.8982], 18: [1.3304, 1.7341, 2.1009, 2.5524, 2.8784], 19: [1.3277, 1.7291, 2.0930, 2.5395, 2.8609], 20: [1.3253, 1.7247, 2.0860, 2.5280, 2.8453], 21: [1.3232, 1.7207, 2.0796, 2.5176, 2.8314], 22: [1.3212, 1.7171, 2.0739, 2.5083, 2.8188], 23: [1.3195, 1.7139, 2.0687, 2.4999, 2.8073], 24: [1.3178, 1.7109, 2.0639, 2.4922, 2.7969], 25: [1.3163, 1.7081, 2.0595, 2.4851, 2.7874], 26: [1.3150, 1.7056, 2.0555, 2.4786, 2.7787], 27: [1.3137, 1.7033, 2.0518, 2.4727, 2.7707], 28: [1.3125, 1.7011, 2.0484, 2.4671, 2.7633], 29: [1.3114, 1.6991, 2.0452, 2.4620, 2.7564], 30: [1.3104, 1.6973, 2.0423, 2.4573, 2.7500]};
const CHITAB = {1: [2.7055, 3.8415, 6.6349], 2: [4.6052, 5.9915, 9.2103], 3: [6.2514, 7.8147, 11.3449], 4: [7.7794, 9.4877, 13.2767], 5: [9.2364, 11.0705, 15.0863], 6: [10.6446, 12.5916, 16.8119], 7: [12.0170, 14.0671, 18.4753], 8: [13.3616, 15.5073, 20.0902], 9: [14.6837, 16.9190, 21.6660], 10: [15.9872, 18.3070, 23.2093]};
// zweiseitiges alpha 0.2, 0.1, 0.05, 0.02, 0.01 -> Spalte 0 bis 4 (Excel TINV(alpha; nu))
const TSP = {0.2: 0, 0.1: 1, 0.05: 2, 0.02: 3, 0.01: 4};
const tkrit = (alpha2, nu) => TTAB[nu][TSP[alpha2]];
const CSP = {0.1: 0, 0.05: 1, 0.01: 2};
const datenSatz = (n, lo, hi) => Array.from({length: n}, () => rnd(lo, hi));
function korrel(x, y) { const mx = mittel(x), my = mittel(y); let a = 0, b = 0, c = 0; x.forEach((xi, i) => { a += (xi - mx) * (y[i] - my); b += (xi - mx) ** 2; c += (y[i] - my) ** 2; }); return {r: a / Math.sqrt(b * c), m: a / b, b: my - a / b * mx, sxy: a, sxx: b, mx, my}; }

// ---------- 1 Deskriptive Statistik ----------
B.lage = ({d}) => {
  const m = mittel(d), md = median(d), n = d.length, mitteUnsort = n % 2 ? d[(n - 1) / 2] : (d[n / 2 - 1] + d[n / 2]) / 2;
  const fmt = w => T`$\bar x = ${f4(w[0])}$, Median $= ${f4(w[1])}$`;
  return sc('desk', {frage: T`Stichprobe: $${liste(d)}$. Mittelwert und Median?`,
    ok: {text: fmt([m, md]), wert: [m, md], warum: 'Mittelwert: Summe durch n. Median: Mitte der sortierten Liste.'},
    falsch: [{text: fmt([md, m]), wert: [md, m], warum: 'Vertauscht.'}, {text: fmt([m, mitteUnsort]), wert: [m, mitteUnsort], warum: 'Median aus der unsortierten Liste genommen. Zuerst sortieren.'},
      {text: fmt([summe(d) / (n - 1), md]), wert: [summe(d) / (n - 1), md], warum: 'Durch n - 1 geteilt. Das gilt nur bei der Varianz.'},
      {text: fmt([m, (Math.min(...d) + Math.max(...d)) / 2]), wert: [m, (Math.min(...d) + Math.max(...d)) / 2], warum: 'Mitte der Spannweite ist nicht der Median.'}],
    hinweis: 'Liste sortieren. Bei gerader Anzahl ist der Median der Mittelwert der beiden mittleren Werte.',
    zw: T`Sortiert: $${liste(d.slice().sort((a, b) => a - b))}$`,
    weg: [T`$\bar x = \frac{${zahl(summe(d), 6)}}{${n}} = ${f4(m)}$ (Excel MITTELWERT).`, T`Sortiert: $${liste(d.slice().sort((a, b) => a - b))}$, Median $= ${f4(md)}$ (Excel MEDIAN).`],
    chk: {orakel: 'lage', d}, min: 2});
};
GEN.d_lage = () => { const n = rnd(7, 10); const d = datenSatz(n, 2, 30); if (n % 2 === 0) d[rnd(0, n - 1)] += rnd(20, 60); return B.lage({d}); };

B.stabw = ({d, art}) => {
  const s = stabwS(d), sn = stabwN(d), m = mittel(d), n = d.length;
  const ok = art === 'S' ? s : sn, wo = art === 'S' ? sn : s;
  return nsc('desk', {frage: T`Stichprobe: $${liste(d)}$. ${art === 'S' ? T`Sch\u00e4tze die Standardabweichung der Grundgesamtheit (Formel mit $\frac{1}{n-1}$).` : T`Berechne die empirische Standardabweichung der Stichprobe (Formel mit $\frac1n$).`}`,
    sym: art === 'S' ? 's' : T`s_n`,
    ok: [ok, art === 'S' ? T`$\sqrt{\frac{${f4(sxx(d))}}{${n - 1}}}$, Excel STABW.S.` : T`$\sqrt{\frac{${f4(sxx(d))}}{${n}}}$, Excel STABW.N.`],
    falsch: [[wo, art === 'S' ? T`Durch $n$ statt $n - 1$ geteilt.` : T`Durch $n - 1$ statt $n$ geteilt.`], [ok * ok, 'Das ist die Varianz, die Wurzel fehlt.'],
      [summe(d.map(x => Math.abs(x - m))) / n, 'Mittlere absolute Abweichung, nicht Standardabweichung.'], [Math.sqrt(sxx(d)), 'Nicht durch n geteilt.']],
    hinweis: T`Abweichungen vom Mittelwert quadrieren, summieren, teilen, Wurzel.`,
    zw: T`$\bar x = ${f4(m)}$, $\sum (x_i - \bar x)^2 = ${f4(sxx(d))}$`,
    weg: [T`$\bar x = ${f4(m)}$.`, T`$\sum (x_i - \bar x)^2 = ${f4(sxx(d))}$.`, T`$${art === 'S' ? 's' : 's_n'} = \sqrt{\frac{${f4(sxx(d))}}{${art === 'S' ? n - 1 : n}}} = ${f4(ok)}$.`],
    chk: {orakel: 'stabw', d, art}, min: 3});
};
GEN.d_stabw = () => B.stabw({d: datenSatz(rnd(5, 8), 1, 20), art: pick(['S', 'S', 'N'])});

B.klass = ({g, H}) => {
  const mi = g.slice(0, -1).map((x, i) => (x + g[i + 1]) / 2), N = summe(H), m = summe(mi.map((x, i) => x * H[i])) / N;
  const s = Math.sqrt(summe(mi.map((x, i) => (x - m) ** 2 * H[i])) / N);
  const unten = summe(g.slice(0, -1).map((x, i) => x * H[i])) / N, oben = summe(g.slice(1).map((x, i) => x * H[i])) / N;
  const tab = T`\begin{array}{l|${'c'.repeat(H.length)}}\text{Klasse} & ${g.slice(0, -1).map((x, i) => `${x}\\text{ bis }${g[i + 1]}`).join(' & ')}\\\hline H_i & ${H.join(' & ')}\end{array}`;
  return nsc('desk', {fig: `$${tab}$`, frage: T`Klassierte Daten wie in FP 1, Aufgabe 1. Sch\u00e4tze den Mittelwert.`, sym: T`\bar x`,
    ok: [m, 'Klassenmitten mit den H\u00e4ufigkeiten gewichtet.'],
    falsch: [[mittel(mi), 'Klassenmitten ungewichtet gemittelt.'], [unten, 'Untere Klassengrenzen statt Klassenmitten.'], [oben, 'Obere Klassengrenzen statt Klassenmitten.'], [s, 'Das ist die Standardabweichung (1/n).']],
    hinweis: T`$\bar x = \frac{1}{n}\sum 0.5\,(x_i + x_{i-1})\,H_i$.`,
    zw: T`Klassenmitten $${liste(mi)}$, $n = ${N}$`,
    weg: [T`Klassenmitten: $${liste(mi)}$.`, T`$\bar x = \frac{${mi.map((x, i) => `${zahl(x, 6)}\\cdot${H[i]}`).join(' + ')}}{${N}} = ${f4(m)}$.`],
    chk: {orakel: 'klass', g, H}, min: 3});
};
GEN.d_klass = () => { const w = pick([2, 4, 5, 10]), a = pick([0, 10, 20, 100]), k = rnd(4, 5); const g = Array.from({length: k + 1}, (_, i) => a + i * w); return B.klass({g, H: Array.from({length: k}, () => rnd(2, 30))}); };

B.fehlend = ({d, m}) => {
  const n = d.length + 1, x = n * m - summe(d);
  return nsc('desk', {frage: T`Von $${n}$ Messwerten ist einer unlesbar: $${liste(d)},\ x$. Der Mittelwert war $${zahl(m, 6)}$. Wie gross ist $x$? (Tutorial 1, Aufgabe 4)`, sym: 'x',
    ok: [x, T`$x = n\bar x - \sum$ der bekannten Werte.`],
    falsch: [[(n - 1) * m - summe(d), T`Mit $n - 1$ statt $n$ multipliziert.`], [m, 'Der fehlende Wert muss nicht gleich dem Mittelwert sein.'], [n * m - summe(d) + m, 'Summe falsch gebildet.'], [summe(d) / (n - 1), 'Mittelwert der bekannten Werte.']],
    hinweis: T`Summe aller Werte $= n\cdot\bar x$.`, zw: T`$n\bar x = ${zahl(n * m, 6)}$`,
    weg: [T`$\sum = ${n}\cdot${zahl(m, 6)} = ${zahl(n * m, 6)}$.`, T`$x = ${zahl(n * m, 6)} - ${zahl(summe(d), 6)} = ${f4(x)}$.`],
    chk: {orakel: 'fehlend', d, m}, min: 2});
};
GEN.d_fehlend = () => { const d = Array.from({length: rnd(5, 9)}, () => r6(12 + rnd(0, 6) / 10)); const m = r6(Math.round(mittel(d) * 100 + rnd(-3, 3)) / 100); return B.fehlend({d, m}); };

const DESK = [
  {f: 'Die Temperatur in Grad Celsius hat welches Skalenniveau?', ok: ['Intervallskala', 'Abst\u00e4nde sind sinnvoll, der Nullpunkt ist willk\u00fcrlich.'],
    falsch: [['Verh\u00e4ltnisskala', '20 Grad Celsius ist nicht doppelt so warm wie 10 Grad. Kelvin w\u00e4re eine Verh\u00e4ltnisskala.'], ['Ordinalskala', 'Es gibt mehr als eine Reihenfolge: Abst\u00e4nde sind messbar.'], ['Nominalskala', 'Temperaturen lassen sich ordnen und subtrahieren.']],
    h: 'Gibt es einen nat\u00fcrlichen Nullpunkt?', z: 'Folie Messen, Merkmale und Skalen.'},
  {f: 'Die Trikotnummer eines Fussballers ist auf welcher Skala?', ok: ['Nominalskala', 'Sie unterscheidet nur.'],
    falsch: [['Ordinalskala', 'Nummer 10 ist nicht besser als Nummer 3.'], ['Intervallskala', 'Abst\u00e4nde zwischen Nummern bedeuten nichts.'], ['Verh\u00e4ltnisskala', 'Kein Verh\u00e4ltnis sinnvoll.']],
    h: 'Kann man rechnen oder ordnen?', z: 'Folie Messen, Merkmale und Skalen.'},
  {f: 'Eine Stichprobe enth\u00e4lt einen extremen Ausreisser. Welches Lagemass bleibt fast unver\u00e4ndert?', ok: ['Der Median', 'Er h\u00e4ngt nur von der Reihenfolge ab.'],
    falsch: [['Der Mittelwert', 'Der Mittelwert ist empfindlich auf Ausreisser.'], ['Die Spannweite', 'Die Spannweite ist kein Lagemass und reagiert am st\u00e4rksten.'], ['Die Varianz', 'Kein Lagemass, und quadratisch empfindlich.']],
    h: 'Welches Mass sieht nur die Mitte der sortierten Liste?', z: 'FP 1, Aufgabe 2 d.'},
  {f: 'Wie viele Klassen empfiehlt die Folie f\u00fcr ein Histogramm mit n = 200 Werten?', ok: [T`$k = 1 + 3.32\log_{10}200 \approx 8.6$, also 8 bis 9`, 'Regel f\u00fcr n ab 50.'],
    falsch: [[T`$k = \sqrt{200} \approx 14$`, 'Wurzelregel gilt laut Folie nur f\u00fcr n unter 50.'], [T`$k = 200$`, 'Jeder Wert eine Klasse sagt nichts aus.'], [T`$k = 3.32\ln 200 \approx 17.6$`, 'Zehnerlogarithmus, und plus 1.']],
    h: 'Folie Histogramme: Sturges-Regel.', z: T`$\log_{10}200 = 2.30$`}
];
GEN.d_begriff = () => ausListe('desk', DESK);
RF.desk = [
  ['Der Mittelwert ist immer gr\u00f6sser als der Median.', false, 'FP 1, Aufgabe 2 a: bei linksschiefer Verteilung ist er kleiner.'],
  ['Die Standardabweichung (1/n) ist immer kleiner als die Varianz.', false, 'FP 1: f\u00fcr Varianz unter 1 ist die Wurzel gr\u00f6sser.'],
  ['Die Standardabweichung ist nie gr\u00f6sser als der Mittelwert.', false, 'FP 1: Beispiel 0, 0, 0, 10 hat Mittelwert 2.5 und s = 4.33.'],
  ['Die Spannweite ist weniger empfindlich auf Ausreisser als die Varianz.', false, 'FP 1: Die Spannweite besteht nur aus Extremwerten.'],
  ['Die Varianz mit 1/n ist nie negativ.', true, 'Summe von Quadraten. FP 1 sagt "immer positiv", bei lauter gleichen Werten ist sie aber 0.'],
  ['Excel STABW.S teilt durch n - 1.', true, 'S wie Sch\u00e4tzwert (sample), STABW.N teilt durch n.'],
  ['Bei symmetrischer Verteilung sind Mittelwert und Median etwa gleich.', true, 'Folie Lagemasse.'],
  ['Der Interdezilbereich entfernt die oberen und unteren 10 % der sortierten Werte.', true, 'Folie Streuungsmasse.']
];

// ---------- 2 Kombinatorik ----------
B.zaehl = ({art, n, k}) => {
  const fak = x => Math.exp(lnFak(x));
  const V = Math.round(fak(n) / fak(n - k)), W = n ** k, C = komb(n, k);
  const F = {var: ['Variation ohne Wiederholung', V, T`$\frac{n!}{(n-k)!}$, Excel VARIATIONEN`], wdh: ['Variation mit Wiederholung', W, T`$n^k$`], komb: ['Kombination', C, T`$\binom nk$, Excel KOMBINATIONEN`]};
  const txt = {var: T`Bei einem Lauf mit $${n}$ Teilnehmenden werden die Pl\u00e4tze 1 bis $${k}$ vergeben. Wie viele Podeste sind m\u00f6glich?`,
    wdh: T`Ein Zahlenschloss hat $${k}$ R\u00e4der mit je $${n}$ Ziffern. Wie viele Codes gibt es?`,
    komb: T`Aus $${n}$ Personen wird ein Team von $${k}$ gebildet, ohne Rollen. Wie viele Teams gibt es?`}[art];
  const ok = F[art];
  return nsc('komb', {frage: txt, fmt: w => `$${zahl(w, 12)}$`, ok: [ok[1], `${ok[0]}: ${ok[2]}.`],
    falsch: Object.keys(F).filter(a => a !== art).map(a => [F[a][1], `Das w\u00e4re ${F[a][0]}.`]).concat([[n * k, 'Multiplizieren statt Produktregel.'], [Math.round(fak(n)), 'Alle n vertauscht.']]),
    hinweis: 'Zwei Fragen: Spielt die Reihenfolge eine Rolle? D\u00fcrfen sich Elemente wiederholen?',
    zw: T`$n = ${n}$, $k = ${k}$`, weg: [`${ok[0]}.`, T`Anzahl $= ${zahl(ok[1], 12)}$.`],
    chk: {orakel: 'zaehl', art, n, k}, min: 1});
};
GEN.k_zaehl = () => { const art = pick(['var', 'wdh', 'komb']); const n = art === 'wdh' ? pick([4, 6, 10]) : rnd(6, 40), k = art === 'wdh' ? pick([3, 4, 5]) : rnd(2, Math.min(5, n - 2)); return B.zaehl({art, n, k}); };

B.hyper = ({N, M, n, r, wer}) => {
  const p = komb(M, r) * komb(N - M, n - r) / komb(N, n);
  return nsc('komb', {frage: T`${wer[0]} Von $${N}$ ${wer[1]} sind $${M}$ ${wer[2]}. Es werden zuf\u00e4llig $${n}$ gezogen, ohne Zur\u00fccklegen. Wie gross ist die Wahrscheinlichkeit f\u00fcr genau $${r}$ ${wer[2]}?`,
    ok: [p, T`G\u00fcnstige durch m\u00f6gliche: $\binom{${M}}{${r}}\binom{${N - M}}{${n - r}} / \binom{${N}}{${n}}$.`],
    falsch: [[binP(r, n, M / N), 'Binomial, also mit Zur\u00fccklegen gerechnet.'], [komb(M, r) / komb(N, n), T`Den Faktor $\binom{${N - M}}{${n - r}}$ f\u00fcr die anderen vergessen.`], [(M / N) ** r, 'Nur die gew\u00fcnschten Z\u00fcge betrachtet.'], [1 - p, 'Gegenwahrscheinlichkeit.']],
    hinweis: 'Laplace mit Kombinationen: Auswahl der gew\u00fcnschten mal Auswahl der \u00fcbrigen.',
    zw: T`$\binom{${N}}{${n}} = ${zahl(komb(N, n), 12)}$`,
    weg: [T`M\u00f6glich: $\binom{${N}}{${n}} = ${zahl(komb(N, n), 12)}$.`, T`G\u00fcnstig: $\binom{${M}}{${r}}\cdot\binom{${N - M}}{${n - r}} = ${zahl(komb(M, r), 12)}\cdot${zahl(komb(N - M, n - r), 12)}$.`, T`$P = ${f4(p)}$.`],
    chk: {orakel: 'hyper', N, M, n, r}, min: 3});
};
GEN.k_hyper = () => pick([
  () => B.hyper({N: 49, M: 6, n: 6, r: rnd(2, 4), wer: ['Lotto 6 aus 49.', 'Kugeln', 'Gewinnzahlen']}),
  () => { const N = rnd(20, 30), M = rnd(8, 14), n = 5; return B.hyper({N, M, n, r: rnd(0, 5), wer: ['Klasse wie auf der Folie.', 'Personen', 'M\u00e4dchen']}); },
  () => { const N = pick([20, 50, 100]), M = rnd(2, 6), n = pick([4, 5, 8]); return B.hyper({N, M, n, r: rnd(0, 1), wer: ['Lieferkontrolle.', 'Teilen', 'defekt']}); }])();

B.geb = ({k}) => {
  let q = 1; for (let i = 0; i < k; i++) q *= (365 - i) / 365;
  return nsc('komb', {frage: T`Wie gross ist die Wahrscheinlichkeit, dass von $${k}$ Personen mindestens zwei am gleichen Tag Geburtstag haben (365 Tage)?`,
    ok: [1 - q, T`$1 - \frac{365\cdot364\cdots${366 - k}}{365^{${k}}}$.`],
    falsch: [[q, 'Das ist die Wahrscheinlichkeit, dass alle verschieden sind.'], [Math.min(0.999, komb(k, 2) / 365), 'Paare durch 365, Mehrfachz\u00e4hlung.'], [k / 365, 'Viel zu klein: es geht um Paare, nicht um eine Person.']],
    hinweis: 'Gegenereignis: alle Geburtstage verschieden, Variation ohne Wiederholung.', zw: T`$P(\text{alle verschieden}) = ${f4(q)}$`,
    weg: [T`$P(\bar A) = \frac{365!/(365 - ${k})!}{365^{${k}}} = ${f4(q)}$.`, T`$P(A) = 1 - ${f4(q)} = ${f4(1 - q)}$.`], chk: {orakel: 'geb', k}, min: 2});
};
GEN.k_geb = () => B.geb({k: pick([10, 15, 20, 23, 27, 30, 40])});
const KOMB = [
  {f: 'Wie viele Anordnungen hat das Wort ANANAS?', ok: [T`$\frac{6!}{3!\,2!\,1!} = 60$`, 'Permutation mit Wiederholung: 3 A, 2 N, 1 S.'],
    falsch: [[T`$6! = 720$`, 'Gleiche Buchstaben sind nicht unterscheidbar.'], [T`$\binom63 = 20$`, 'Nur die A platziert.'], [T`$6^6$`, 'Nicht jede Stelle ist frei w\u00e4hlbar.']],
    h: T`$P_{3,2,1} = \frac{n!}{n_1!\,n_2!\,n_3!}$`, z: 'Folie Permutation mit Wiederholung.'},
  {f: 'Wie viele bilaterale Beziehungen gibt es in einer Firma mit 20 Mitarbeitenden?', ok: [T`$\binom{20}{2} = 190$`, 'Paare ohne Reihenfolge.'],
    falsch: [[T`$20\cdot19 = 380$`, 'Jedes Paar doppelt gez\u00e4hlt.'], [T`$20^2 = 400$`, 'Mit Wiederholung und Reihenfolge.'], [T`$2^{20}$`, 'Das sind Teilmengen.']],
    h: 'Kombination ohne Wiederholung, k = 2.', z: 'Folie Kombination, Beispiel 1.'}
];
GEN.k_begriff = () => ausListe('komb', KOMB);
RF.komb = [
  ['Lotto 6 aus 49 hat 13 983 816 m\u00f6gliche Tipps.', true, T`$\binom{49}{6}$, Folie.`],
  ['Bei der Kombination spielt die Reihenfolge eine Rolle.', false, 'Das ist die Variation.'],
  [T`$\binom nk = \binom n{n-k}$`, true, 'k ausw\u00e4hlen ist dasselbe wie n - k weglassen.'],
  ['Mit 27 Personen ist ein gemeinsamer Geburtstag wahrscheinlicher als nicht.', true, 'Folie: 0.63.'],
  ['Ein dreistelliges Zahlenschloss hat 3! Codes.', false, T`$10^3 = 1000$, Variation mit Wiederholung.`]
];

// ---------- 3 Wahrscheinlichkeit, Additionsregel, Unabhaengigkeit ----------
B.mind = ({p, n, was}) => {
  const ok = 1 - (1 - p) ** n;
  return nsc('wkt', {frage: T`${was}: Die Wahrscheinlichkeit pro Versuch ist $${zahl(p, 4)}$, die Versuche sind unabh\u00e4ngig. Wie gross ist die Wahrscheinlichkeit f\u00fcr mindestens einen Erfolg bei $${n}$ Versuchen?`,
    ok: [ok, T`$1 - (1 - p)^n$ \u00fcber das Gegenereignis.`],
    falsch: [[Math.min(n * p, 0.999), 'Additionsregel ohne Abzug der Schnittmengen.'], [p ** n, 'Das ist alle Erfolge.'], [(1 - p) ** n, 'Das ist kein Erfolg.'], [1 - p ** n, 'Das ist mindestens ein Misserfolg.']],
    hinweis: 'Gegenereignis von "mindestens einer" ist "keiner".', zw: T`$P(\text{keiner}) = ${f4((1 - p) ** n)}$`,
    weg: [T`$P(\text{keiner}) = (1 - ${zahl(p, 4)})^{${n}} = ${f4((1 - p) ** n)}$.`, T`$P = 1 - ${f4((1 - p) ** n)} = ${f4(ok)}$.`], chk: {orakel: 'mind', p, n}, min: 2});
};
GEN.w_mind = () => pick([() => B.mind({p: pick([0.2, 0.3, 0.5, 0.7]), n: rnd(2, 6), was: 'Ampel gr\u00fcn wie Probe-MSP Aufgabe 2'}), () => B.mind({p: 1 / 6, n: rnd(2, 6), was: 'Eine Sechs w\u00fcrfeln'}), () => B.mind({p: pick([0.01, 0.02, 0.05]), n: pick([10, 20, 50]), was: 'Ein Bauteil f\u00e4llt aus'})])();

B.nmin = ({p, Q}) => {
  const x = Math.log(1 - Q) / Math.log(1 - p), n = Math.ceil(x - 1e-12);
  return nsc('wkt', {frage: T`Pro Kreuzung ist die Ampel mit Wahrscheinlichkeit $${zahl(p, 3)}$ gr\u00fcn. Wie viele Kreuzungen braucht es mindestens, damit mit mehr als $${pc(Q)}$ Wahrscheinlichkeit mindestens eine gr\u00fcne Ampel kommt? (Probe-MSP, Aufgabe 2 d)`,
    fmt: w => T`$n = ${w}$`, ok: [n, T`$n > \frac{\ln(${zahl(1 - Q, 3)})}{\ln(${zahl(1 - p, 3)})} = ${f4(x)}$, aufrunden.`],
    falsch: [[Math.floor(x) === n ? n - 1 : Math.floor(x), 'Abgerundet: Dann ist die Bedingung noch nicht erf\u00fcllt.'], [Math.ceil(Math.log(Q) / Math.log(1 - p)), T`$Q$ statt $1 - Q$ eingesetzt.`], [Math.ceil(Q / p), 'Linear gerechnet.'], [n + 2, 'Zu viele.']],
    hinweis: T`$1 - (1 - p)^n > Q \Leftrightarrow (1 - p)^n < 1 - Q$, logarithmieren. Achtung: $\ln(1 - p) < 0$ dreht die Ungleichung.`,
    zw: T`$n > ${f4(x)}$`, weg: [T`$(${zahl(1 - p, 3)})^n < ${zahl(1 - Q, 3)}$.`, T`$n > \frac{\ln ${zahl(1 - Q, 3)}}{\ln ${zahl(1 - p, 3)}} = ${f4(x)}$, also $n = ${n}$.`], chk: {orakel: 'nmin', p, Q}, min: 2});
};
GEN.w_nmin = () => { const p = pick([0.2, 0.3, 0.1, 0.4]), Q = pick([0.9, 0.95, 0.99]); const x = Math.log(1 - Q) / Math.log(1 - p); return Math.abs(x - Math.round(x)) < 0.05 ? null : B.nmin({p, Q}); };

B.genau1 = ({ps}) => {
  const alle = ps.reduce((a, x) => a * x, 1), g1 = summe(ps.map(q => alle / q * (1 - q)));
  return nsc('wkt', {frage: T`Penaltyschiessen wie FP 1, Aufgabe 4: Trefferwahrscheinlichkeiten $${liste(ps)}$, unabh\u00e4ngig. Wie gross ist die Wahrscheinlichkeit, dass genau einer verschiesst?`,
    ok: [g1, 'Summe \u00fcber die Sch\u00fctzen: einer daneben, alle anderen treffen.'],
    falsch: [[alle, 'Das ist: alle treffen.'], [1 - alle, 'Das ist: mindestens einer daneben.'], [summe(ps.map(q => 1 - q)), 'Nur die Fehlwahrscheinlichkeiten addiert.'], [summe(ps.map(q => 1 - q)) / ps.length, 'Gemittelt.']],
    hinweis: 'F\u00fcr jeden Sch\u00fctzen ein Pfad: er daneben, alle anderen Tor. Pfade addieren.', zw: T`$P(\text{alle Tor}) = ${f4(alle)}$`,
    weg: ps.map((q, i) => T`Sch\u00fctze ${i + 1} daneben: $${f4(alle / q * (1 - q))}$.`).concat([T`Summe $= ${f4(g1)}$.`]), chk: {orakel: 'genau1', ps}, min: 3});
};
GEN.w_genau1 = () => B.genau1({ps: Array.from({length: rnd(3, 5)}, () => pick([0.7, 0.75, 0.8, 0.83, 0.85, 0.87, 0.9, 0.92]))});

B.teil = ({a, b, c, lo, hi}) => {
  const G = []; for (let x = lo; x <= hi; x += 2) G.push(x);
  const nA = G.filter(x => x % a === 0).length, nB = G.filter(x => x % b === 0).length, nAB = G.filter(x => x % a === 0 && x % b === 0).length, N = G.length;
  const p = (nA + nB - nAB) / N;
  return nsc('wkt', {frage: T`$G$ enth\u00e4lt alle geraden Zahlen von $${lo}$ bis $${hi}$ (wie FP 1, Aufgabe 3). Wie gross ist die Wahrscheinlichkeit, dass eine zuf\u00e4llig gezogene Zahl durch $${a}$ oder durch $${b}$ teilbar ist?`,
    ok: [p, T`Additionsregel: $P(A) + P(B) - P(A\cap B)$.`],
    falsch: [[(nA + nB) / N, T`Schnittmenge doppelt gez\u00e4hlt.`], [nAB / N, 'Das ist "und".'], [nA * nB / N / N, 'Als unabh\u00e4ngig multipliziert, und das w\u00e4re "und".'], [nA / N, T`Nur $A$.`]],
    hinweis: 'Abz\u00e4hlen: Wie viele Elemente hat G, wie viele sind durch beide teilbar?', zw: T`$\lvert G\rvert = ${N}$, $\lvert A\rvert = ${nA}$, $\lvert B\rvert = ${nB}$, $\lvert A\cap B\rvert = ${nAB}$`,
    weg: [T`$\lvert G\rvert = ${N}$.`, T`$P = \frac{${nA} + ${nB} - ${nAB}}{${N}} = ${f4(p)}$.`], chk: {orakel: 'teil', a, b, lo, hi}, min: 2});
};
GEN.w_teil = () => { const [a, b] = pick([[4, 6], [4, 10], [6, 10], [3, 4], [4, 3], [6, 8]]); const lo = pick([10, 20, 2]), hi = lo + 2 * rnd(9, 20); const q = B.teil({a, b, lo, hi}); return q; };
RF.wkt = [
  [T`F\u00fcr unvereinbare Ereignisse gilt $P(A\cup B) = P(A) + P(B)$.`, true, 'Axiom.'],
  [T`Beim zweifachen W\u00fcrfeln ist $P(\text{mindestens eine 6}) = \frac13$.`, false, T`$\frac16 + \frac16 - \frac1{36} = \frac{11}{36}$, Folie Additionsregel.`],
  [T`Unabh\u00e4ngig heisst $P(A\cap B) = P(A)\cdot P(B)$.`, true, 'Definition.'],
  ['Unvereinbare Ereignisse mit positiver Wahrscheinlichkeit sind unabh\u00e4ngig.', false, T`Sie sind sogar abh\u00e4ngig: $P(A\cap B) = 0 \ne P(A)P(B)$.`],
  ['Nach f\u00fcnfmal Rot beim Roulette ist Schwarz wahrscheinlicher.', false, 'Irrtum des Spielers: die Drehungen sind unabh\u00e4ngig.'],
  ['Probiert der Raumpfleger jeden Schl\u00fcssel nur einmal, ist P(beim 3. Versuch) = 1/10.', true, 'Folie Schl\u00fcsselbund: 9/10 mal 8/9 mal 1/8.']
];

// ---------- 4 Bedingte Wahrscheinlichkeit, Bayes ----------
B.bayes = ({a, fa, fb, gut}) => {
  const b = 1 - a, pf = a * fa + b * fb, ok = gut ? a * (1 - fa) / (1 - pf) : a * fa / pf;
  return nsc('bayes', {frage: T`$${pc(a)}$ der Teile kommen von Maschine A, der Rest von B. Fehlerquote A: $${pc(fa)}$, B: $${pc(fb)}$. Ein zuf\u00e4llig gew\u00e4hltes Teil ist ${gut ? 'fehlerfrei' : 'defekt'}. Mit welcher Wahrscheinlichkeit stammt es von A?`,
    ok: [ok, 'Bayes: Pfad \u00fcber A durch alle Pfade mit diesem Befund.'],
    falsch: [[gut ? a * fa / pf : a * (1 - fa) / (1 - pf), 'Mit dem falschen Befund gerechnet.'], [a, 'Das ist die A-priori-Wahrscheinlichkeit, der Befund fehlt.'], [gut ? a * (1 - fa) : a * fa, 'Nur der Pfad, nicht durch P(Befund) geteilt.'], [gut ? 1 - fa : fa, 'Bedingung vertauscht.']],
    hinweis: T`$P(A\mid F) = \frac{P(F\mid A)P(A)}{P(F\mid A)P(A) + P(F\mid B)P(B)}$`, zw: T`$P(\text{defekt}) = ${f4(pf)}$`,
    weg: [T`$P(\text{defekt}) = ${zahl(a, 3)}\cdot${zahl(fa, 3)} + ${zahl(b, 3)}\cdot${zahl(fb, 3)} = ${f4(pf)}$.`, gut ? T`$P(A\mid\text{ok}) = \frac{${zahl(a, 3)}\cdot${zahl(1 - fa, 3)}}{1 - ${f4(pf)}} = ${f4(ok)}$.` : T`$P(A\mid\text{defekt}) = \frac{${zahl(a, 3)}\cdot${zahl(fa, 3)}}{${f4(pf)}} = ${f4(ok)}$.`],
    chk: {orakel: 'bayes', a, fa, fb, gut}, min: 3});
};
GEN.b_bayes = () => { const fa = pick([0.02, 0.05, 0.1]), fb = pick([0.03, 0.08, 0.2]); return fa === fb ? null : B.bayes({a: pick([0.3, 0.4, 0.6, 0.7]), fa, fb, gut: zufall() < 0.4}); };

B.test = ({pk, se, fp}) => {
  const pp = pk * se + (1 - pk) * fp, ok = pk * se / pp;
  return nsc('bayes', {frage: T`Ein Feuermelder (oder Schnelltest) schl\u00e4gt bei Feuer mit $${zahl(se, 3)}$ an, ohne Feuer mit $${zahl(fp, 3)}$ (Fehlalarm). Feuer gibt es mit $P = ${zahl(pk, 3)}$. Der Alarm geht los. Wie wahrscheinlich brennt es wirklich?`,
    ok: [ok, 'Bayes mit totaler Wahrscheinlichkeit im Nenner.'],
    falsch: [[se, T`$P(\text{Alarm}\mid\text{Feuer})$ statt $P(\text{Feuer}\mid\text{Alarm})$.`], [pk * se, 'Nicht durch P(Alarm) geteilt.'], [pk, 'Befund ignoriert.'], [1 - fp, 'Spezifit\u00e4t ist nicht die gesuchte Gr\u00f6sse.']],
    hinweis: 'Zuerst P(Alarm) \u00fcber beide \u00c4ste.', zw: T`$P(\text{Alarm}) = ${f4(pp)}$`,
    weg: [T`$P(\text{Alarm}) = ${zahl(pk, 3)}\cdot${zahl(se, 3)} + ${zahl(1 - pk, 4)}\cdot${zahl(fp, 3)} = ${f4(pp)}$.`, T`$P(F\mid A) = \frac{${f4(pk * se)}}{${f4(pp)}} = ${f4(ok)}$.`], chk: {orakel: 'test', pk, se, fp}, min: 3});
};
GEN.b_test = () => B.test({pk: pick([0.001, 0.01, 0.02, 0.05]), se: pick([0.9, 0.95, 0.99]), fp: pick([0.01, 0.02, 0.05, 0.1])});

B.tab = ({a, b, c, d, frage}) => {
  const N = a + b + c + d;
  const W = {jm: [a / (a + c), 'P(\\text{Ja} | M)', T`$\frac{${a}}{${a + c}}$`], jf: [b / (b + d), 'P(\\text{Ja} | F)', T`$\frac{${b}}{${b + d}}$`], mj: [a / (a + b), 'P(M | \\text{Ja})', T`$\frac{${a}}{${a + b}}$`]};
  const ok = W[frage];
  return nsc('bayes', {fig: T`$\begin{array}{l|cc|c} & M & F & \text{Total}\\\hline \text{Ja} & ${a} & ${b} & ${a + b}\\ \text{Nein} & ${c} & ${d} & ${c + d}\\\hline \text{Total} & ${a + c} & ${b + d} & ${N}\end{array}$`,
    frage: T`Befragung wie auf der Folie Bedingte Wahrscheinlichkeit. Berechne $${ok[1].replace('|', '\\mid')}$.`,
    ok: [ok[0], T`${ok[2]}: Die Bedingung schr\u00e4nkt auf ihre Spalte oder Zeile ein.`],
    falsch: Object.keys(W).filter(k => k !== frage).map(k => [W[k][0], `Das ist $${W[k][1].replace('|', '\\mid')}$.`]).concat([[a / N, T`Das ist $P(M\cap\text{Ja})$.`], [(a + b) / N, 'Das ist P(Ja).']]),
    hinweis: T`$P(A\mid B) = \frac{P(A\cap B)}{P(B)}$: im Nenner steht die Bedingung.`, zw: T`$N = ${N}$`,
    weg: [T`$${ok[1].replace('|', '\\mid')} = ${ok[2].slice(1, -1)} = ${f4(ok[0])}$.`], chk: {orakel: 'tab', a, b, c, d, frage}, min: 2});
};
GEN.b_tab = () => B.tab({a: rnd(10, 40), b: rnd(10, 40), c: rnd(10, 40), d: rnd(10, 40), frage: pick(['jm', 'jf', 'mj'])});
const BAYES = [
  {f: T`Was bedeutet $P(A\mid B)$?`, ok: [T`Die Wahrscheinlichkeit von $A$, wenn bekannt ist, dass $B$ eingetreten ist`, 'Ergebnisraum auf B eingeschr\u00e4nkt.'],
    falsch: [[T`Die Wahrscheinlichkeit, dass $A$ und $B$ eintreten`, T`Das ist $P(A\cap B)$.`], [T`Die Wahrscheinlichkeit von $B$, wenn $A$ eingetreten ist`, 'Vertauscht.'], [T`$P(A) - P(B)$`, 'Keine Formel f\u00fcr bedingte W.']],
    h: 'Lies den senkrechten Strich als "unter der Bedingung".', z: T`$P(A\mid B) = \frac{P(A\cap B)}{P(B)}$`},
  {f: 'Der Feueralarm l\u00f6st bei Feuer mit 0.99 aus, trotzdem brennt es bei einem Alarm nur mit etwa 0.1. Warum?', ok: ['Feuer ist selten, die meisten Alarme sind Fehlalarme', 'Kleine A-priori-Wahrscheinlichkeit 0.001 gegen\u00fcber P(Alarm) = 0.01.'],
    falsch: [['Der Melder ist schlecht kalibriert', '0.99 ist sehr gut.'], ['Weil 0.99 und 0.1 komplement\u00e4r sind', 'Sind sie nicht.'], ['Die Rechnung auf der Folie ist falsch', 'Sie stimmt: 0.001 mal 0.99 durch 0.01.']],
    h: 'Wie viele Alarme kommen \u00fcberhaupt von echten Feuern?', z: 'Folie Feueralarm.'}
];
GEN.b_begriff = () => ausListe('bayes', BAYES);
RF.bayes = [
  [T`$P(A\mid B) = P(B\mid A)$ gilt im Allgemeinen.`, false, T`Nur wenn $P(A) = P(B)$.`],
  [T`$P(A\cap B) = P(A\mid B)\cdot P(B)$`, true, 'Multiplikationssatz.'],
  [T`Totale Wahrscheinlichkeit: $P(W) = \sum_i P(W\mid A_i)P(A_i)$, wenn die $A_i$ $\Omega$ zerlegen.`, true, 'Folie Urnen A, B, C.'],
  [T`Sind $A$ und $B$ unabh\u00e4ngig, ist $P(A\mid B) = P(A)$.`, true, 'Folie Statistische Unabh\u00e4ngigkeit.'],
  ['Bei den Urnen der Folie ist P(A | weiss) = 6/25.', true, '(0.2 mal 3/6) durch 5/12.']
];

// ---------- 5 Diskrete Zufallsvariablen ----------
const tabZV = (x, f, kopf = 'f(x)') => T`$\begin{array}{c|${'c'.repeat(x.length)}} x & ${x.join(' & ')}\\\hline ${kopf} & ${f.map(v => zahl(v, 4)).join(' & ')}\end{array}$`;
function zvZufall() {
  const k = rnd(4, 5), x = []; let v = rnd(0, 2); for (let i = 0; i < k; i++) { x.push(v); v += rnd(1, 5); }
  const w = Array.from({length: k}, () => rnd(1, 6)), s = summe(w); let f = w.map(q => Math.round(q / s * 20) / 20);
  const rest = r6(1 - summe(f.slice(0, -1))); if (rest <= 0) return null; f[k - 1] = rest; f = f.map(r6);
  return {x, f};
}
B.ew = ({x, f, gefragt}) => {
  const E = summe(x.map((v, i) => v * f[i])), E2 = summe(x.map((v, i) => v * v * f[i])), V = E2 - E * E;
  if (gefragt === 'E') return nsc('zv', {fig: tabZV(x, f), frage: T`Erwartungswert der Zufallsvariablen?`, sym: 'E(X)',
    ok: [E, T`$\sum x_i f(x_i)$.`], falsch: [[mittel(x), 'Ungewichteter Mittelwert der Werte.'], [E2, T`Das ist $E(X^2)$.`], [summe(f) / x.length, 'Wahrscheinlichkeiten gemittelt.'], [V, 'Das ist die Varianz.']],
    hinweis: 'Gewichtetes Mittel mit den Wahrscheinlichkeiten.', zw: T`$E = ${x.map((v, i) => `${v}\\cdot${zahl(f[i], 4)}`).join(' + ')}$`,
    weg: [T`$E(X) = ${x.map((v, i) => `${v}\\cdot${zahl(f[i], 4)}`).join(' + ')} = ${f4(E)}$.`], chk: {orakel: 'ew', x, f, gefragt}, min: 2});
  return nsc('zv', {fig: tabZV(x, f), frage: T`Varianz der Zufallsvariablen?`, sym: 'V(X)',
    ok: [V, T`$E(X^2) - E(X)^2$.`], falsch: [[Math.sqrt(V), 'Das ist die Standardabweichung.'], [E2, T`$\mu^2$ nicht abgezogen.`], [summe(x.map(v => (v - E) ** 2)) / x.length, 'Ohne Gewichte gerechnet.'], [E2 - E, 'Nicht quadriert.']],
    hinweis: T`Verschiebungssatz $V = \sum x_i^2 f(x_i) - \mu^2$.`, zw: T`$E(X) = ${f4(E)}$, $E(X^2) = ${f4(E2)}$`,
    weg: [T`$E(X) = ${f4(E)}$.`, T`$E(X^2) = ${f4(E2)}$.`, T`$V(X) = ${f4(E2)} - ${f4(E)}^2 = ${f4(V)}$.`], chk: {orakel: 'ew', x, f, gefragt}, min: 3});
};
GEN.z_ew = () => { const z = zvZufall(); return z && B.ew(Object.assign(z, {gefragt: 'E'})); };
GEN.z_var = () => { const z = zvZufall(); return z && B.ew(Object.assign(z, {gefragt: 'V'})); };

B.ausF = ({x, F, i, art}) => {
  const p = art === 'gleich' ? F[i] - (i ? F[i - 1] : 0) : 1 - (i ? F[i - 1] : 0);
  return nsc('zv', {fig: tabZV(x, F, 'F(x)'), frage: art === 'gleich' ? T`Verteilungsfunktion wie FP 2, Aufgabe 1. Wie gross ist $P(X = ${x[i]})$?` : T`Verteilungsfunktion wie FP 2, Aufgabe 1. Wie gross ist $P(X \ge ${x[i]})$?`,
    ok: [p, art === 'gleich' ? 'Sprungh\u00f6he von F an dieser Stelle.' : T`$1 - F(\text{Wert davor})$.`],
    falsch: [[F[i], T`$F(x) = P(X \le x)$, nicht die Einzelwahrscheinlichkeit.`], [1 - F[i], T`Das ist $P(X > ${x[i]})$.`], [art === 'gleich' ? 1 - (i ? F[i - 1] : 0) : F[i] - (i ? F[i - 1] : 0), art === 'gleich' ? 'Das ist P(X gr\u00f6sser gleich).' : 'Das ist P(X gleich).'], [i ? F[i - 1] : 0.5, 'Wert davor.']],
    hinweis: T`$F$ springt bei jedem Wert um dessen Wahrscheinlichkeit.`, zw: T`$F(${x[i]}) = ${zahl(F[i], 4)}$`,
    weg: [art === 'gleich' ? T`$P(X = ${x[i]}) = F(${x[i]}) - F(${i ? x[i - 1] : 'davor'}) = ${f4(p)}$.` : T`$P(X\ge ${x[i]}) = 1 - P(X \le ${i ? x[i - 1] : 'davor'}) = ${f4(p)}$.`],
    chk: {orakel: 'ausF', F, i, art}, min: 1});
};
GEN.z_ausF = () => { const z = zvZufall(); if (!z) return null; let s = 0; const F = z.f.map(v => r6(s += v)); F[F.length - 1] = 1; return B.ausF({x: z.x, F, i: rnd(1, z.x.length - 2), art: pick(['gleich', 'ab'])}); };
RF.zv = [
  ['Die Verteilungsfunktion F ist monoton steigend und strebt gegen 1.', true, 'Folie Eigenschaften.'],
  [T`Beim Roulette (18/37 auf Rot) ist der erwartete Gewinn $-0.027\,s$.`, true, T`$\frac{18}{37}s - \frac{19}{37}s$.`],
  ['Die Augenzahl eines W\u00fcrfels hat die Varianz 2.917.', true, '91/6 - 3.5^2.'],
  ['Der Erwartungswert muss ein Wert sein, den X annehmen kann.', false, 'W\u00fcrfel: 3.5.'],
  [T`$V(X) = E(X^2) - E(X)^2$`, true, 'Verschiebungssatz.'],
  ['Die Gondel aus FP 2 transportiert im Mittel 2.5 Personen, bei 300 Fahrten also 750.', true, 'Erwartungswert ist linear.']
];

// ---------- 6 Binomialverteilung ----------
B.binom = ({n, p, k, art, was}) => {
  const W = {gleich: binP(k, n, p), hoechst: binF(k, n, p), mind: 1 - binF(k - 1, n, p), mehr: 1 - binF(k, n, p)};
  const tx = {gleich: `genau ${k}`, hoechst: `h\u00f6chstens ${k}`, mind: `mindestens ${k}`, mehr: `mehr als ${k}`};
  const ex = {gleich: `BINOMVERT(${k};${n};${zahl(p, 3)};0)`, hoechst: `BINOMVERT(${k};${n};${zahl(p, 3)};1)`, mind: `1-BINOMVERT(${k - 1};${n};${zahl(p, 3)};1)`, mehr: `1-BINOMVERT(${k};${n};${zahl(p, 3)};1)`};
  const ok = W[art];
  return nsc('binom', {frage: T`${was} $n = ${n}$ unabh\u00e4ngige Versuche, Erfolgswahrscheinlichkeit $p = ${zahl(p, 3)}$. Wie gross ist die Wahrscheinlichkeit f\u00fcr ${tx[art]} Erfolge?`,
    ok: [ok, `Excel ${ex[art]}.`],
    falsch: Object.keys(W).filter(a => a !== art).map(a => [W[a], `Das w\u00e4re ${tx[a]}.`]).concat([[Math.min(0.99, komb(n, k) * p ** k), T`$(1 - p)^{n - k}$ vergessen.`], [poiP(k, n * p * 1.5), 'Falsche Verteilung.']]),
    hinweis: T`$P(X = k) = \binom nk p^k(1 - p)^{n-k}$. "Mindestens k" ist $1 - F(k - 1)$.`, zw: T`$E(X) = np = ${fZ(n * p)}$`,
    weg: [T`$X \sim \text{Bin}(${n};\,${zahl(p, 3)})$.`, `Excel ${ex[art]}.`, T`$P = ${f4(ok)}$.`], chk: {orakel: 'binom', n, p, k, art}, min: 2});
};
GEN.bi_prob = () => { const n = pick([6, 8, 10, 16, 20]), p = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.6]); return B.binom({n, p, k: rnd(1, Math.min(n - 1, Math.round(n * p) + 3)), art: pick(['gleich', 'hoechst', 'mind', 'mehr']), was: pick(['J\u00e4ger trifft.', 'Datenkanal.', 'Bienenv\u00f6lker \u00fcberleben.', 'Kunde kauft.', ''])}); };

B.bev = ({n, p}) => {
  const E = n * p, s = Math.sqrt(n * p * (1 - p)), fmt = w => T`$E = ${f4(w[0])}$, $\sigma = ${f4(w[1])}$`;
  return sc('binom', {frage: T`Herr X verkauft bei $p = ${zahl(p, 3)}$ pro Besuch und macht $${n}$ Besuche (Tutorial 3, Aufgabe 4). Erwartungswert und Standardabweichung der Anzahl Verk\u00e4ufe?`,
    ok: {text: fmt([E, s]), wert: [E, s], warum: T`$np$ und $\sqrt{np(1 - p)}$.`},
    falsch: [{text: fmt([E, n * p * (1 - p)]), wert: [E, n * p * (1 - p)], warum: 'Das ist die Varianz.'}, {text: fmt([E, Math.sqrt(E)]), wert: [E, Math.sqrt(E)], warum: 'Poisson-Formel.'}, {text: fmt([n * (1 - p), s]), wert: [n * (1 - p), s], warum: 'Misserfolge gez\u00e4hlt.'}, {text: fmt([E, Math.sqrt(p * (1 - p))]), wert: [E, Math.sqrt(p * (1 - p))], warum: 'n vergessen.'}],
    hinweis: T`$E(X) = np$, $V(X) = np(1 - p)$.`, zw: T`$V = ${f4(n * p * (1 - p))}$`, weg: [T`$E = ${n}\cdot${zahl(p, 3)} = ${f4(E)}$.`, T`$\sigma = \sqrt{${f4(n * p * (1 - p))}} = ${f4(s)}$.`], chk: {orakel: 'bev', n, p}, min: 1});
};
GEN.bi_ev = () => B.bev({n: pick([10, 16, 20, 50, 100, 200]), p: pick([0.02, 0.1, 0.2, 0.25, 0.4, 0.55])});
RF.binom = [
  ['Ein Bernoulli-Experiment hat genau zwei Ausg\u00e4nge.', true, 'Erfolg und Misserfolg.'],
  ['Die Binomialverteilung setzt Ziehen ohne Zur\u00fccklegen voraus.', false, 'Mit Zur\u00fccklegen oder unabh\u00e4ngig. Ohne Zur\u00fccklegen: hypergeometrisch.'],
  [T`$P(X \ge 3) = 1 - \text{BINOMVERT}(3;n;p;1)$`, false, 'Es muss 2 heissen: 1 - P(X kleiner gleich 2).'],
  ['Bei 60 % Bef\u00fcrwortern ist P(h\u00f6chstens 50 % in der Umfrage) f\u00fcr n = 100 etwa 0.027.', true, 'Folie Praktische Anwendung.'],
  ['FP 2, Aufgabe 9: P(8 oder mehr Ausschuss bei n = 200, p = 0.02) ist etwa 0.049.', true, '1 - BINOMVERT(7;200;0.02;1).']
];

// ---------- 7 Poisson und Exponentialverteilung ----------
B.pois = ({l, k, art, was}) => {
  const W = {gleich: poiP(k, l), hoechst: poiF(k, l), mind: 1 - poiF(k - 1, l)};
  const tx = {gleich: `genau ${k}`, hoechst: `h\u00f6chstens ${k}`, mind: `mindestens ${k}`};
  const ex = {gleich: `POISSON(${k};${zahl(l, 4)};0)`, hoechst: `POISSON(${k};${zahl(l, 4)};1)`, mind: `1-POISSON(${k - 1};${zahl(l, 4)};1)`};
  return nsc('poisson', {frage: T`${was} Im Mittel $\lambda = ${zahl(l, 4)}$. Wie gross ist die Wahrscheinlichkeit f\u00fcr ${tx[art]}?`,
    ok: [W[art], `Excel ${ex[art]}.`],
    falsch: Object.keys(W).filter(a => a !== art).map(a => [W[a], `Das w\u00e4re ${tx[a]}.`]).concat([[1 - poiF(k, l), T`$1 - F(k)$ statt $1 - F(k - 1)$.`], [l ** k * Math.exp(-l), T`$k!$ vergessen.`]]),
    hinweis: T`$P(X = k) = \frac{\lambda^k}{k!}e^{-\lambda}$.`, zw: T`$P(X = 0) = e^{-${zahl(l, 4)}} = ${f4(Math.exp(-l))}$`,
    weg: [`Excel ${ex[art]}.`, T`$P = ${f4(W[art])}$.`], chk: {orakel: 'pois', l, k, art}, min: 2});
};
GEN.po_prob = () => pick([() => B.pois({l: 8, k: pick([6, 10, 13]), art: pick(['gleich', 'mind']), was: 'Druckfehler im Buch (Tutorial 3, Aufgabe 6).'}),
  () => B.pois({l: pick([0.5, 1, 2, 3.5]), k: rnd(1, 4), art: pick(['gleich', 'hoechst', 'mind']), was: 'Fehlerhafte Teile pro Los.'})])();

B.papprox = ({n, p, k}) => {
  const l = n * p, ok = poiP(k, l);
  return nsc('poisson', {frage: T`Autoverk\u00e4ufer wie FP 2, Aufgabe 5: $${n}$ Kontakte pro Monat, Abschlusswahrscheinlichkeit $${zahl(p, 4)}$. N\u00e4herung mit Poisson: Wahrscheinlichkeit f\u00fcr genau $${k}$ Verk\u00e4ufe?`,
    ok: [ok, T`$\lambda = np = ${f4(l)}$, POISSON(${k};${f4(l)};0).`],
    falsch: [[poiP(k, p), T`$\lambda = p$ statt $np$.`], [poiF(k, l), 'Kumuliert.'], [poiP(k, n * (1 - p)), T`$\lambda = n(1 - p)$.`], [Math.exp(-l), 'Das ist P(X = 0).']].filter(x => k !== 0 || x[1] !== 'Das ist P(X = 0).'),
    hinweis: T`Gro\u00dfes n, kleines p: $\lambda = np$.`.replace('\u00df', 'ss'), zw: T`$\lambda = ${f4(l)}$`,
    weg: [T`$\lambda = ${n}\cdot${zahl(p, 4)} = ${f4(l)}$.`, T`$P(X = ${k}) = \frac{${f4(l)}^{${k}}}{${k}!}e^{-${f4(l)}} = ${f4(ok)}$.`, T`Exakt binomial: $${f4(binP(k, n, p))}$.`], chk: {orakel: 'papprox', n, p, k}, min: 2});
};
GEN.po_approx = () => B.papprox({n: pick([107, 200, 500, 1000]), p: pick([0.001, 0.005, 0.01, 0.037]), k: rnd(1, 4)});

B.expo = ({T0, t, art}) => {
  const ok = art === 'innert' ? 1 - Math.exp(-t / T0) : Math.exp(-t / T0);
  return nsc('poisson', {frage: T`Im Mittel passiert alle $${zahl(T0, 4)}$ Jahre ein grosses Ungl\u00fcck (FP 2, Aufgabe 6). Zeit zwischen Ereignissen exponentialverteilt. Wie gross ist die Wahrscheinlichkeit, dass ${art === 'innert' ? T`in den n\u00e4chsten $${zahl(t, 4)}$ Jahren mindestens eines` : T`in den n\u00e4chsten $${zahl(t, 4)}$ Jahren keines`} passiert?`,
    ok: [ok, art === 'innert' ? T`$F(t) = 1 - e^{-t/T}$.` : T`$e^{-t/T}$.`],
    falsch: [[art === 'innert' ? Math.exp(-t / T0) : 1 - Math.exp(-t / T0), 'Gegenwahrscheinlichkeit.'], [Math.min(0.999, t / T0), 'Linear gen\u00e4hert, gilt nur f\u00fcr kurze Zeiten.'], [1 - Math.exp(-T0 / t), 'Bruch umgedreht.'], [Math.exp(-1), 'Nur f\u00fcr t = T.']],
    hinweis: T`$\lambda = \frac1T$ pro Jahr. $P(\text{mindestens eins bis } t) = 1 - e^{-\lambda t}$, gleich Poisson $1 - P(0)$.`, zw: T`$\lambda t = ${f4(t / T0)}$`,
    weg: [T`$\lambda t = \frac{${zahl(t, 4)}}{${zahl(T0, 4)}} = ${f4(t / T0)}$.`, T`$P = ${art === 'innert' ? '1 - ' : ''}e^{-${f4(t / T0)}} = ${f4(ok)}$.`], chk: {orakel: 'expo', T0, t, art}, min: 2});
};
GEN.ex_zeit = () => { const T0 = pick([2, 5, 7, 10]), t = pick([1, 3, 7, 10, 0.5]); return t === T0 && false ? null : B.expo({T0, t, art: pick(['innert', 'keins'])}); };
RF.poisson = [
  [T`Bei der Poisson-Verteilung gilt $E(X) = V(X) = \lambda$.`, true, 'Folie Poisson.'],
  ['Poisson n\u00e4hert die Binomialverteilung f\u00fcr grosses n und kleines p.', true, 'FP 2, Aufgabe 2 c.'],
  ['Die Exponentialverteilung beschreibt die Anzahl Ereignisse pro Zeit.', false, 'Sie beschreibt die Zeit zwischen Ereignissen. Die Anzahl ist Poisson.'],
  ['FP 2: P(mindestens ein Ungl\u00fcck in 7 Jahren bei Mittel 7 Jahre) = 0.632.', true, '1 - e hoch -1.'],
  [T`Excel POISSON(2;3.96;1) liefert $P(X = 2)$.`, false, T`Kumuliert: $P(X\le 2)$.`]
];

// ---------- 8 Stetige Zufallsvariablen, Dichte, Rechteck ----------
B.recht = ({a, b, c, d, art}) => {
  if (art === 'p') {
    const lo = Math.max(a, c), hi = Math.min(b, d), ok = Math.max(0, hi - lo) / (b - a);
    return nsc('stetig', {frage: T`$X$ ist gleichverteilt (Rechteck) auf $[${a},\ ${b}]$. Wie gross ist $P(${c} < X \le ${d})$?`,
      ok: [ok, T`$\frac{${zahl(hi - lo, 4)}}{${b - a}}$: Fl\u00e4che unter der Dichte.`],
      falsch: [[(d - c) / (b - a) === ok ? (d - c) / (b - a + 1) : (d - c) / (b - a), 'Intervall nicht auf den Tr\u00e4ger beschnitten.'], [1 / (b - a), 'Das ist die Dichte, keine Wahrscheinlichkeit.'], [(hi - lo) / b, T`Durch $b$ statt $b - a$.`], [1 - ok, 'Gegenwahrscheinlichkeit.']],
      hinweis: T`$F(x) = \frac{x - a}{b - a}$ auf $[a, b]$.`, zw: T`$f = \frac1{${b - a}}$`,
      weg: [T`Relevanter Teil: $(${zahl(lo, 4)},\ ${zahl(hi, 4)}]$.`, T`$P = \frac{${zahl(hi - lo, 4)}}{${b - a}} = ${f4(ok)}$.`], chk: {orakel: 'recht', a, b, c, d, art}, min: 2});
  }
  const E = (a + b) / 2, s = (b - a) / Math.sqrt(12), fmt = w => T`$E = ${f4(w[0])}$, $\sigma = ${f4(w[1])}$`;
  return sc('stetig', {frage: T`Bus alle $${b - a}$ Minuten, Ankunft zuf\u00e4llig: Wartezeit gleichverteilt auf $[${a},\ ${b}]$. Erwartungswert und Standardabweichung?`,
    ok: {text: fmt([E, s]), wert: [E, s], warum: T`$\frac{a + b}2$ und $\frac{b - a}{\sqrt{12}}$.`},
    falsch: [{text: fmt([E, (b - a) ** 2 / 12]), wert: [E, (b - a) ** 2 / 12], warum: 'Das ist die Varianz.'}, {text: fmt([E, (b - a) / 2]), wert: [E, (b - a) / 2], warum: 'Halbe Breite ist keine Standardabweichung.'}, {text: fmt([(b - a) / 2 + 1, s]), wert: [(b - a) / 2 + 1, s], warum: 'Erwartungswert falsch.'}, {text: fmt([E, (b - a) / Math.sqrt(6)]), wert: [E, (b - a) / Math.sqrt(6)], warum: T`$\sqrt{12}$, nicht $\sqrt6$.`}],
    hinweis: T`$V(X) = \frac{(b - a)^2}{12}$.`, zw: T`$V = ${f4(s * s)}$`, weg: [T`$E = ${f4(E)}$.`, T`$\sigma = \frac{${b - a}}{\sqrt{12}} = ${f4(s)}$.`], chk: {orakel: 'recht', a, b, art}, min: 2});
};
GEN.s_recht = () => { const a = pick([0, 2, 10]), b = a + pick([4, 10, 30]); const c = a + rnd(-2, 3), d = c + rnd(2, 8); return B.recht({a, b, c, d, art: pick(['p', 'p', 'ev'])}); };

B.dreieck = ({c, w, gefragt}) => {
  const a = 2 / (w * w), E = c + 2 * w / 3, V = w * w / 18, m = c + w / 2, Pm = 0.25;
  if (gefragt === 'a') return nsc('stetig', {frage: T`Dichte $f(x) = a\,(x - ${c})$ f\u00fcr $${c} < x \le ${c + w}$, sonst 0 (Tutorial 3, Aufgabe 2). Wie gross ist $a$?`, sym: 'a',
    ok: [a, T`Dreiecksfl\u00e4che $\frac12\cdot${w}\cdot a${w} = 1$.`], falsch: [[1 / w, 'Wie Rechteck gerechnet.'], [1 / (w * w), 'Faktor 2 vergessen.'], [2 / w, T`$w^2$ statt $w$ im Nenner fehlt.`], [w * w / 2, 'Kehrwert.']],
    hinweis: T`$\int f\,dx = 1$.`, zw: T`$\int_{${c}}^{${c + w}} a(x - ${c})\,dx = a\frac{${w}^2}{2}$`, weg: [T`$a\cdot\frac{${w * w}}{2} = 1 \Rightarrow a = ${f4(a)}$.`], chk: {orakel: 'dreieck', c, w, gefragt}, min: 2});
  if (gefragt === 'E') return nsc('stetig', {frage: T`Dichte $f(x) = ${f4(a)}\,(x - ${c})$ f\u00fcr $${c} < x \le ${c + w}$, sonst 0. Erwartungswert?`, sym: 'E(X)',
    ok: [E, T`$\int x f(x)\,dx$, Schwerpunkt des Dreiecks bei zwei Dritteln.`], falsch: [[m, 'Mitte des Intervalls: gilt nur bei symmetrischer Dichte.'], [c + w / 3, 'Schwerpunkt von der falschen Seite.'], [V, 'Varianz.'], [c + w, 'Rechter Rand.']],
    hinweis: T`$E(X) = \int_{${c}}^{${c + w}} x\,a(x - ${c})\,dx$.`, zw: T`$E = ${c} + \frac23\cdot${w}$`, weg: [T`$E = ${c} + \frac{2\cdot${w}}{3} = ${f4(E)}$.`], chk: {orakel: 'dreieck', c, w, gefragt}, min: 3});
  return nsc('stetig', {frage: T`Dichte $f(x) = ${f4(a)}\,(x - ${c})$ f\u00fcr $${c} < x \le ${c + w}$, sonst 0. Wie gross ist $P(X \le ${zahl(m, 4)})$?`,
    ok: [Pm, T`$F(x) = \frac{a}{2}(x - ${c})^2$, bei der halben Breite ein Viertel.`], falsch: [[0.5, 'Fl\u00e4che ist nicht symmetrisch verteilt.'], [0.75, 'Gegenwahrscheinlichkeit.'], [a * (m - c), 'Dichtewert statt Fl\u00e4che.'].filter(Boolean), [1 / 3, 'Geraten.']],
    hinweis: T`$F(x) = \int_{${c}}^x a(u - ${c})\,du$.`, zw: T`$F(x) = ${f4(a / 2)}(x - ${c})^2$`, weg: [T`$F(${zahl(m, 4)}) = ${f4(a / 2)}\cdot${zahl(w / 2, 4)}^2 = 0.25$.`], chk: {orakel: 'dreieck', c, w, gefragt}, min: 2});
};
GEN.s_dreieck = () => B.dreieck({c: pick([0, 1, 2]), w: pick([1, 2, 4]), gefragt: pick(['a', 'E', 'P'])});
RF.stetig = [
  ['Eine Dichtefunktion kann Werte gr\u00f6sser als 1 annehmen.', true, 'Folie Dichtefunktion, Eigenschaften. Nur die Fl\u00e4che ist 1.'],
  ['F\u00fcr eine stetige Zufallsvariable ist P(X = x) = 0.', true, 'Ein Punkt hat keine Fl\u00e4che.'],
  [T`$F'(x) = f(x)$`, true, 'Dichte ist die Ableitung der Verteilungsfunktion.'],
  [T`$\int F(x)\,dx = f(x)$`, false, 'FP 2, Aufgabe 2 e: umgekehrt.'],
  ['Die Postschalter-Wartezeit der Folie hat den Erwartungswert 5.', true, 'Folie Erwartungswert stetig.'],
  [T`Rechteck auf $[2, 6]$: die Dichte ist $\frac14$.`, true, 'FP 2, Aufgabe 3.']
];

// ---------- 9 Normalverteilung ----------
B.nprob = ({mu, s, a, b, art}) => {
  const Fa = normF(a, mu, s), Fb = normF(b, mu, s);
  const W = {unter: Fa, ueber: 1 - Fb, zw: Fb - Fa};
  const tx = {unter: T`$P(X < ${zahl(a, 6)})$`, ueber: T`$P(X > ${zahl(b, 6)})$`, zw: T`$P(${zahl(a, 6)} < X < ${zahl(b, 6)})$`};
  const ex = {unter: `NORMVERT(${zahl(a, 6)};${zahl(mu, 6)};${zahl(s, 6)};1)`, ueber: `1-NORMVERT(${zahl(b, 6)};${zahl(mu, 6)};${zahl(s, 6)};1)`, zw: `NORMVERT(${zahl(b, 6)};...;1)-NORMVERT(${zahl(a, 6)};...;1)`};
  return nsc('normal', {frage: T`$X \sim N(\mu = ${zahl(mu, 6)};\ \sigma = ${zahl(s, 6)})$. Berechne ${tx[art]}.`,
    ok: [W[art], `Excel ${ex[art]}.`],
    falsch: Object.keys(W).filter(k => k !== art).map(k => [W[k], 'Anderer Bereich.']).concat([[art === 'unter' ? 1 - Fa : art === 'ueber' ? Fb : Fb + Fa - 1, 'Seite verwechselt.'], [Phi((art === 'unter' ? a : b) - mu), T`Nicht durch $\sigma$ geteilt.`]]),
    hinweis: T`$z = \frac{x - \mu}{\sigma}$, dann Tabelle oder NORMVERT.`, zw: T`$z_a = ${f4((a - mu) / s)}$, $z_b = ${f4((b - mu) / s)}$`,
    weg: [T`$z = \frac{x - ${zahl(mu, 6)}}{${zahl(s, 6)}}$.`, `Excel ${ex[art]}.`, T`${tx[art]} $= ${f4(W[art])}$.`], chk: {orakel: 'nprob', mu, s, a, b, art}, min: 2});
};
GEN.n_prob = () => pick([() => { const mu = 125, s = 5; return B.nprob({mu, s, a: pick([110, 115, 120]), b: pick([128, 130, 135]), art: pick(['unter', 'ueber', 'zw'])}); },
  () => { const mu = 11.8, s = 4.5; return B.nprob({mu, s, a: 9, b: 13, art: pick(['unter', 'ueber', 'zw'])}); },
  () => { const mu = pick([50, 100, 500]), s = pick([2, 5, 15]); return B.nprob({mu, s, a: mu - rnd(1, 20) / 10 * s, b: mu + rnd(1, 20) / 10 * s, art: pick(['unter', 'ueber', 'zw'])}); }])();

B.nquant = ({mu, s, q}) => {
  const z = zInv(q), x = mu + z * s;
  return nsc('normal', {frage: T`Regenmenge $N \sim N(${zahl(mu, 6)};\ ${zahl(s, 6)})$ wie Probe-MSP Aufgabe 3. Welcher Wert wird mit Wahrscheinlichkeit $${zahl(q, 4)}$ nicht \u00fcberschritten?`, sym: 'x',
    ok: [x, `Excel NORMINV(${zahl(q, 4)};${zahl(mu, 6)};${zahl(s, 6)}).`],
    falsch: [[mu - z * s, 'Seite verwechselt.'], [mu + q * s, T`$q$ statt $z$ eingesetzt.`], [mu + zInv((1 + q) / 2) * s, 'Zweiseitiges Quantil.'], [mu + z, T`Nicht mit $\sigma$ multipliziert.`]],
    hinweis: T`$z = \Phi^{-1}(q)$, dann $x = \mu + z\sigma$.`, zw: T`$z = ${f4(z)}$`, weg: [T`$z = \text{STANDNORMINV}(${zahl(q, 4)}) = ${f4(z)}$.`, T`$x = ${zahl(mu, 6)} + ${f4(z)}\cdot${zahl(s, 6)} = ${f4(x)}$.`], chk: {orakel: 'nquant', mu, s, q}, min: 2});
};
GEN.n_quant = () => B.nquant({mu: pick([1300, 500, 100, 125]), s: pick([10, 4, 15, 5]), q: pick([0.9, 0.95, 0.99, 0.2, 0.05])});

B.nsig = ({d, Q}) => {
  const z = zInv((1 + Q) / 2), s = d / z;
  return nsc('normal', {frage: T`Eine Maschine soll mit Wahrscheinlichkeit $${pc(Q, 4)}$ innerhalb $\pm${zahl(d, 4)}\,\mathrm{mm}$ um den Sollwert fertigen (FP 2, Aufgabe 8). Wie gross darf $\sigma$ h\u00f6chstens sein?`, sym: T`\sigma`,
    ok: [s, T`$\sigma = \frac{d}{z}$ mit $z = \Phi^{-1}\left(\frac{1 + Q}{2}\right) = ${f4(z)}$.`],
    falsch: [[d / zInv(Q), 'Einseitiges Quantil, beide Enden zusammen d\u00fcrfen nur 1 - Q haben.'], [d * z, 'Multipliziert statt dividiert.'], [d / 2, 'Faustregel 2 sigma ohne Bezug zu Q.'], [2 * d / z, 'Ganze Breite statt Halbbreite.']],
    hinweis: T`$P(\mu - d < X < \mu + d) = 2\Phi(d/\sigma) - 1 = Q$.`, zw: T`$z = ${f4(z)}$`, weg: [T`$\Phi(z) = \frac{1 + ${zahl(Q, 4)}}{2} = ${f4((1 + Q) / 2)}$, $z = ${f4(z)}$.`, T`$\sigma = \frac{${zahl(d, 4)}}{${f4(z)}} = ${f4(s)}$.`], chk: {orakel: 'nsig', d, Q}, min: 2});
};
GEN.n_sig = () => B.nsig({d: pick([0.2, 0.1, 30, 0.05]), Q: pick([0.95, 0.9544, 0.99, 0.997, 0.9])});

B.naus = ({nenn, tol, mu, s}) => {
  const ok = 1 - (normF(nenn + tol, mu, s) - normF(nenn - tol, mu, s));
  return nsc('normal', {frage: T`Vorgabe $${zahl(nenn, 6)} \pm ${zahl(tol, 4)}$. Die Maschine fertigt $N(${zahl(mu, 6)};\ ${zahl(s, 4)})$ (Folie Qualit\u00e4tssicherung). Welcher Anteil liegt ausserhalb der Toleranz?`,
    ok: [ok, '1 minus Anteil im Toleranzfeld, beide Seiten.'],
    falsch: [[1 - normF(nenn + tol, mu, s), 'Nur die obere Seite.'], [normF(nenn - tol, mu, s), 'Nur die untere Seite.'], [1 - (2 * Phi(tol / s) - 1), T`So getan, als l\u00e4ge $\mu$ genau in der Mitte.`], [normF(nenn + tol, mu, s) - normF(nenn - tol, mu, s), 'Das ist der Anteil innerhalb.']],
    hinweis: T`$z_1 = \frac{${zahl(nenn - tol, 6)} - \mu}{\sigma}$, $z_2 = \frac{${zahl(nenn + tol, 6)} - \mu}{\sigma}$.`, zw: T`$z_1 = ${f4((nenn - tol - mu) / s)}$, $z_2 = ${f4((nenn + tol - mu) / s)}$`,
    weg: [T`$z_1 = ${f4((nenn - tol - mu) / s)}$, $z_2 = ${f4((nenn + tol - mu) / s)}$.`, T`Innerhalb: $\Phi(z_2) - \Phi(z_1) = ${f4(1 - ok)}$.`, T`Ausserhalb: $${f4(ok)}$.`], chk: {orakel: 'naus', nenn, tol, mu, s}, min: 3});
};
GEN.n_aus = () => { const nenn = pick([22, 50, 8]), s = pick([0.03, 0.04, 0.05]), tol = r6(s * pick([2, 2.5, 3])); return B.naus({nenn, tol, mu: r6(nenn + s * pick([-1, -0.5, 0.5, 1])), s}); };
RF.normal = [
  [T`Im Intervall $\mu \pm \sigma$ liegen etwa 68 %.`, true, 'FP 2, Aufgabe 2 f: etwa 2/3.'],
  [T`Im Intervall $\mu \pm 3\sigma$ liegen 99.5 %.`, false, 'Es sind 99.73 %. Die Folie schreibt 0.9974 und 99.5 % in der Daumenregel.'],
  [T`$F(\mu) = 0.5$`, true, 'Symmetrie.'],
  [T`Aus $F(\mu + x) = a$ folgt $F(\mu - x) = 1 - a$.`, true, 'Folie Symmetrie.'],
  ['P(Packung wiegt genau 125 g) ist bei N(125; 5) gleich der Dichte bei 125.', false, 'Sie ist 0, Tutorial 3, Aufgabe 8 a.'],
  ['Die Dichte der Normalverteilung kann Werte \u00fcber 1 annehmen.', true, T`Bei $\sigma < 0.4$: N(-1; 0.3) hat Maximum 1.33 (Tutorial 3, Aufgabe 7).`]
];

// ---------- 10 Parameterschaetzung, Konfidenzintervall ----------
B.kiz = ({xq, s, n, Q, was}) => {
  const z = zInv(1 - (1 - Q) / 2), sf = s / Math.sqrt(n), d = z * sf, fmt = w => T`$[${f4(w[0])},\ ${f4(w[1])}]$`;
  return sc('schaetz', {frage: T`${was} Stichprobe $n = ${n}$, $\bar x = ${zahl(xq, 6)}$, $s = ${zahl(s, 6)}$. Konfidenzintervall f\u00fcr $\mu$ zum Niveau $${pc(Q, 4)}$ (Normalverteilung, n gross)?`,
    ok: {text: fmt([xq - d, xq + d]), wert: [xq - d, xq + d], warum: T`$\bar x \pm z\frac{s}{\sqrt n}$ mit $z = ${f4(z)}$.`},
    falsch: [{text: fmt([xq - z * s, xq + z * s]), wert: [xq - z * s, xq + z * s], warum: 'Ohne Wurzel n: das ist der Bereich der Einzelwerte.'},
      {text: fmt([xq - zInv(Q) * sf, xq + zInv(Q) * sf]), wert: [xq - zInv(Q) * sf, xq + zInv(Q) * sf], warum: T`$z$ einseitig mit $\Phi(z) = Q$ statt $1 - \frac\alpha2$.`},
      {text: fmt([xq - z * s / n, xq + z * s / n]), wert: [xq - z * s / n, xq + z * s / n], warum: T`Durch $n$ statt $\sqrt n$.`},
      {text: fmt([xq - sf, xq + sf]), wert: [xq - sf, xq + sf], warum: 'Nur ein Standardfehler.'}],
    hinweis: T`Standardfehler $\sigma_{\bar x} = \frac{s}{\sqrt n}$, $z = \text{STANDNORMINV}(1 - \frac\alpha2)$.`, zw: T`$\sigma_{\bar x} = ${f4(sf)}$, $z = ${f4(z)}$`,
    weg: [T`$\sigma_{\bar x} = \frac{${zahl(s, 6)}}{\sqrt{${n}}} = ${f4(sf)}$.`, T`$z = ${f4(z)}$, $t = z\sigma_{\bar x} = ${f4(d)}$.`, T`$I = [${f4(xq - d)},\ ${f4(xq + d)}]$.`], chk: {orakel: 'kiz', xq, s, n, Q}, min: 3});
};
GEN.p_kiz = () => pick([() => B.kiz({xq: pick([50, 54]), s: 7, n: 1000, Q: pick([0.95, 0.9]), was: 'Abfertigungszeiten wie Probe-MSP Aufgabe 4.'}),
  () => B.kiz({xq: 0.824, s: 0.005, n: 225, Q: pick([0.95, 0.99]), was: 'Kugellager (Tutorial 4, Aufgabe 11).'}),
  () => B.kiz({xq: 600000, s: 90000, n: 225, Q: pick([0.9545, 0.95]), was: 'Jahresgewinn (Tutorial 4, Aufgabe 10).'}),
  () => B.kiz({xq: rnd(40, 200), s: rnd(5, 30), n: pick([36, 50, 100, 400]), Q: pick([0.9, 0.95, 0.99]), was: ''})])();

B.kit = ({d, Q}) => {
  const n = d.length, m = mittel(d), s = stabwS(d), sf = s / Math.sqrt(n), t = tkrit(r6(1 - Q), n - 1), z = zInv(1 - (1 - Q) / 2), fmt = w => T`$[${f4(w[0])},\ ${f4(w[1])}]$`;
  return sc('schaetz', {frage: T`Kleine Stichprobe aus einer Normalverteilung: $${liste(d)}$. Konfidenzintervall f\u00fcr $\mu$ zum Niveau $${pc(Q)}$?`,
    ok: {text: fmt([m - t * sf, m + t * sf]), wert: [m - t * sf, m + t * sf], warum: T`t-Verteilung mit $\nu = ${n - 1}$: $t = ${f4(t)}$.`},
    falsch: [{text: fmt([m - z * sf, m + z * sf]), wert: [m - z * sf, m + z * sf], warum: T`Normalverteilung bei $n < 30$: Intervall zu schmal.`},
      {text: fmt([m - t * stabwN(d) / Math.sqrt(n), m + t * stabwN(d) / Math.sqrt(n)]), wert: [m - t * stabwN(d) / Math.sqrt(n), m + t * stabwN(d) / Math.sqrt(n)], warum: T`$s$ mit $\frac1n$ statt $\frac1{n-1}$.`},
      {text: fmt([m - t * s, m + t * s]), wert: [m - t * s, m + t * s], warum: T`Ohne $\sqrt n$.`},
      {text: fmt([m - tkrit(r6(1 - Q), n - 1) * sf / 2, m + tkrit(r6(1 - Q), n - 1) * sf / 2]), wert: [m - tkrit(r6(1 - Q), n - 1) * sf / 2, m + tkrit(r6(1 - Q), n - 1) * sf / 2], warum: 'Halbe Breite: der Faktor gilt f\u00fcr jede Seite.'}],
    hinweis: T`$t = \text{TINV}(\alpha;\ n - 1)$, $I = \bar x \pm t\frac{s}{\sqrt n}$.`, zw: T`$\bar x = ${f4(m)}$, $s = ${f4(s)}$, $t = ${f4(t)}$`,
    weg: [T`$\bar x = ${f4(m)}$, $s = ${f4(s)}$ (STABW.S), $\frac{s}{\sqrt n} = ${f4(sf)}$.`, T`$t = \text{TINV}(${zahl(1 - Q, 3)};\ ${n - 1}) = ${f4(t)}$.`, T`$I = [${f4(m - t * sf)},\ ${f4(m + t * sf)}]$.`], chk: {orakel: 'kit', d, Q}, min: 4});
};
GEN.p_kit = () => { const Q = pick([0.9, 0.95, 0.99]); return pick([() => B.kit({d: [24, 34, 32, 36, 38, 32, 28], Q}), () => B.kit({d: [50.12, 49.96, 50.35, 50.02, 49.8, 51, 50.12, 49.75], Q}), () => B.kit({d: datenSatz(rnd(5, 10), 230, 260), Q})])(); };

B.kia = ({k, n, Q}) => {
  const p = k / n, z = zInv(1 - (1 - Q) / 2), d = z / n * Math.sqrt(n * p * (1 - p)), fmt = w => T`$[${f4(w[0])},\ ${f4(w[1])}]$`;
  return sc('schaetz', {frage: T`Umfrage: $${k}$ von $${n}$ sagen Ja. Konfidenzintervall f\u00fcr den Anteil zum Niveau $${pc(Q)}$?`,
    ok: {text: fmt([p - d, p + d]), wert: [p - d, p + d], warum: T`$\Delta p = \frac zn\sqrt{n\hat p(1 - \hat p)}$.`},
    falsch: [{text: fmt([p - z * Math.sqrt(p * (1 - p)), p + z * Math.sqrt(p * (1 - p))]), wert: [p - z * Math.sqrt(p * (1 - p)), p + z * Math.sqrt(p * (1 - p))], warum: T`Ohne $n$: Streuung einer einzelnen Antwort.`},
      {text: fmt([p - z * p * (1 - p) / Math.sqrt(n), p + z * p * (1 - p) / Math.sqrt(n)]), wert: [p - z * p * (1 - p) / Math.sqrt(n), p + z * p * (1 - p) / Math.sqrt(n)], warum: 'Wurzel vergessen.'},
      {text: fmt([p - zInv(Q) * d / z, p + zInv(Q) * d / z]), wert: [p - zInv(Q) * d / z, p + zInv(Q) * d / z], warum: 'Einseitiges z.'},
      {text: fmt([p - d / 2, p + d / 2]), wert: [p - d / 2, p + d / 2], warum: 'Halbe Breite.'}],
    hinweis: T`$\hat p = \frac kn$, Standardfehler $\sqrt{\frac{\hat p(1 - \hat p)}{n}}$.`, zw: T`$\hat p = ${f4(p)}$, $z = ${f4(z)}$`,
    weg: [T`$\hat p = ${f4(p)}$.`, T`$\Delta p = \frac{${f4(z)}}{${n}}\sqrt{${n}\cdot${f4(p)}\cdot${f4(1 - p)}} = ${f4(d)}$.`, T`$I = [${f4(p - d)},\ ${f4(p + d)}]$.`], chk: {orakel: 'kia', k, n, Q}, min: 3});
};
GEN.p_anteil = () => pick([() => B.kia({k: 300, n: 500, Q: pick([0.95, 0.99])}), () => B.kia({k: 120, n: 200, Q: 0.95}), () => { const n = pick([100, 400, 1000]); return B.kia({k: Math.round(n * pick([0.3, 0.45, 0.52, 0.6])), n, Q: pick([0.9, 0.95])}); }])();

B.sf = ({mu, s, n, a, b}) => {
  const sf = s / Math.sqrt(n), ok = normF(b, mu, sf) - normF(a, mu, sf);
  return nsc('schaetz', {frage: T`IQ $\sim N(${mu};\ ${s})$ (Tutorial 4, Aufgabe 2). Mit welcher Wahrscheinlichkeit liegt der Mittelwert einer Gruppe von $${n}$ Personen zwischen $${a}$ und $${b}$?`,
    ok: [ok, T`Standardfehler $\frac{${s}}{\sqrt{${n}}} = ${f4(sf)}$.`],
    falsch: [[normF(b, mu, s) - normF(a, mu, s), 'Mit sigma einer Einzelperson gerechnet.'], [normF(b, mu, s / n) - normF(a, mu, s / n), T`Durch $n$ statt $\sqrt n$.`], [normF(b, mu, sf), 'Nur die obere Grenze.'], [1 - ok, 'Gegenwahrscheinlichkeit.']],
    hinweis: T`$\bar X \sim N\left(\mu;\ \frac{\sigma}{\sqrt n}\right)$.`, zw: T`$\sigma_{\bar x} = ${f4(sf)}$`,
    weg: [T`$\sigma_{\bar x} = ${f4(sf)}$.`, T`$P = \Phi\left(\frac{${b} - ${mu}}{${f4(sf)}}\right) - \Phi\left(\frac{${a} - ${mu}}{${f4(sf)}}\right) = ${f4(ok)}$.`], chk: {orakel: 'sf', mu, s, n, a, b}, min: 2});
};
GEN.p_sf = () => { const d = pick([2, 3, 5]); return B.sf({mu: 100, s: 15, n: pick([9, 25, 36, 100]), a: 100 - d, b: 100 + d}); };
RF.schaetz = [
  [T`Die Sch\u00e4tzung der Varianz teilt durch $n - 1$.`, true, 'Folie Punktsch\u00e4tzung.'],
  [T`Der Standardfehler ist $\frac{\sigma}{\sqrt n}$.`, true, 'Standardabweichung des Mittelwerts.'],
  ['Ein 90 %-Intervall ist bei sonst gleichen Daten l\u00e4nger als ein 95 %-Intervall.', false, 'K\u00fcrzer: kleineres z. Probe-MSP Aufgabe 4 d.'],
  ['F\u00fcr n kleiner 30 nimmt die Folie die t-Verteilung.', true, 'Mit nu = n - 1.'],
  ['Mit 95 % liegt der wahre Mittelwert in einem bereits berechneten Intervall.', false, 'Streng: 95 % aller so konstruierten Intervalle enthalten mu. Folie Interpretation.'],
  ['Vierfache Stichprobe halbiert die L\u00e4nge des Konfidenzintervalls.', true, T`Wegen $\sqrt n$.`]
];

// ---------- 11 t-Test ----------
B.t1 = ({xq, s, n, mu0, alpha, seite}) => {
  const sf = s / Math.sqrt(n), t = (xq - mu0) / sf, k2 = tkrit(alpha, n - 1), k1 = tkrit(r6(2 * alpha), n - 1);
  const krit = seite === 'zwei' ? k2 : k1;
  const verw = seite === 'zwei' ? Math.abs(t) >= krit : seite === 'klein' ? t <= -krit : t >= krit;
  const H = {zwei: [T`\mu = ${zahl(mu0, 6)}`, T`\mu \ne ${zahl(mu0, 6)}`], klein: [T`\mu \ge ${zahl(mu0, 6)}`, T`\mu < ${zahl(mu0, 6)}`], gross: [T`\mu \le ${zahl(mu0, 6)}`, T`\mu > ${zahl(mu0, 6)}`]}[seite];
  const fmt = w => T`$t = ${f4(w[0])}$, ${w[1] ? T`$H_0$ verwerfen` : T`$H_0$ nicht verwerfen`}`;
  const tSchlecht = (xq - mu0) / s;
  const andereK = seite === 'zwei' ? k1 : k2, andersVerw = seite === 'zwei' ? Math.abs(t) >= andereK : seite === 'klein' ? t <= -andereK : t >= andereK;
  return sc('ttest', {frage: T`$H_0: ${H[0]}$, $H_1: ${H[1]}$. Stichprobe $n = ${n}$, $\bar x = ${zahl(xq, 6)}$, $s = ${zahl(s, 6)}$, $\alpha = ${pc(alpha)}$. Testgr\u00f6sse und Entscheid?`,
    ok: {text: fmt([t, verw ? 1 : 0]), wert: [t, verw ? 1 : 0], warum: T`Kritischer Wert ${seite === 'zwei' ? T`$t_{\alpha,\nu} = \text{TINV}(${zahl(alpha, 3)};${n - 1})` : T`$t_{2\alpha,\nu} = \text{TINV}(${zahl(2 * alpha, 3)};${n - 1})`} = ${f4(krit)}$.`},
    falsch: [{text: fmt([t, verw ? 0 : 1]), wert: [t, verw ? 0 : 1], warum: andersVerw !== verw ? (seite === 'zwei' ? 'Einseitigen kritischen Wert genommen.' : 'Zweiseitigen kritischen Wert genommen.') : 'Entscheidungsregel verkehrt.'},
      {text: fmt([tSchlecht, Math.abs(tSchlecht) >= krit ? 1 : 0]), wert: [tSchlecht, Math.abs(tSchlecht) >= krit ? 1 : 0], warum: T`Durch $s$ statt durch $\frac{s}{\sqrt n}$ geteilt.`},
      {text: fmt([-t, verw ? 1 : 0]), wert: [-t, verw ? 1 : 0], warum: T`Vorzeichen: $t = \frac{\bar x - \mu_0}{s_{\bar x}}$.`},
      {text: fmt([(xq - mu0) / (s / n), 1]), wert: [(xq - mu0) / (s / n), 1], warum: T`Durch $n$ statt $\sqrt n$.`}],
    hinweis: T`$t = \frac{\bar x - \mu_0}{s/\sqrt n}$. ${seite === 'zwei' ? 'Zweiseitig: TINV(alpha).' : 'Einseitig: TINV(2 alpha), Vorzeichen beachten.'}`,
    zw: T`$s_{\bar x} = ${f4(sf)}$`,
    weg: [T`$s_{\bar x} = \frac{${zahl(s, 6)}}{\sqrt{${n}}} = ${f4(sf)}$, $t = ${f4(t)}$.`, T`Kritisch: $${f4(krit)}$ (${seite === 'zwei' ? 'zweiseitig' : 'einseitig'}, $\nu = ${n - 1}$).`, verw ? T`Im Verwerfungsbereich: $H_0$ verwerfen.` : T`Nicht im Verwerfungsbereich: kein Grund, $H_0$ zu verwerfen. Das ist kein Beweis f\u00fcr $H_0$.`],
    chk: {orakel: 't1', xq, s, n, mu0, alpha, seite}, min: 3});
};
GEN.h_t1 = () => pick([() => B.t1({xq: 821.3, s: 5, n: 25, mu0: 824, alpha: pick([0.01, 0.05]), seite: pick(['zwei', 'klein'])}),
  () => { const n = rnd(6, 30), s = rnd(3, 20), mu0 = pick([100, 500, 50]); return B.t1({xq: r6(mu0 + pick([-1, 1]) * rnd(2, 30) / 10 * s / Math.sqrt(n)), s, n, mu0, alpha: pick([0.05, 0.01, 0.1]), seite: pick(['zwei', 'klein', 'gross'])}); }])();

B.t2 = ({x, y, alpha}) => {
  const m = x.length, n = y.length, mx = mittel(x), my = mittel(y), sp = Math.sqrt((sxx(x) + sxx(y)) / (m + n - 2)), t = (mx - my) / (sp * Math.sqrt(1 / m + 1 / n));
  const krit = tkrit(r6(2 * alpha), m + n - 2), verw = t <= -krit, fmt = w => T`$t = ${f4(w[0])}$, ${w[1] ? T`$H_0$ verwerfen` : T`$H_0$ nicht verwerfen`}`;
  const tw = (mx - my) / Math.sqrt(stabwS(x) ** 2 / m + stabwS(y) ** 2 / n);
  return sc('ttest', {frage: T`Alte Sorte: $${liste(x)}$. Neue Sorte: $${liste(y)}$. $H_0: \mu_1 \ge \mu_2$, $H_1: \mu_1 < \mu_2$ (neue besser), $\alpha = ${pc(alpha)}$. Zweistichproben-t-Test wie Folie Kartoffeln?`,
    ok: {text: fmt([t, verw ? 1 : 0]), wert: [t, verw ? 1 : 0], warum: T`$\nu = ${m + n - 2}$, einseitig $t_{2\alpha} = ${f4(krit)}$.`},
    falsch: [{text: fmt([t, verw ? 0 : 1]), wert: [t, verw ? 0 : 1], warum: 'Kritischen Wert oder Seite falsch.'},
      {text: fmt([tw, Math.abs(tw) >= krit ? 1 : 0]), wert: [tw, Math.abs(tw) >= krit ? 1 : 0], warum: 'Varianzen nicht gepoolt (Welch). Die Folie poolt.'},
      {text: fmt([-t, 0]), wert: [-t, 0], warum: 'Vorzeichen verkehrt: x minus y.'},
      {text: fmt([(mx - my) / Math.sqrt((sxx(x) + sxx(y)) / (m + n - 2)), 1]), wert: [(mx - my) / Math.sqrt((sxx(x) + sxx(y)) / (m + n - 2)), 1], warum: T`Faktor $\sqrt{\frac1m + \frac1n}$ vergessen.`}],
    hinweis: T`$t = \frac{\bar x - \bar y}{\sqrt{\frac1m + \frac1n}\sqrt{\frac{S_{xx} + S_{yy}}{m + n - 2}}}$`, zw: T`$\bar x = ${f4(mx)}$, $\bar y = ${f4(my)}$, $S_{xx} = ${f4(sxx(x))}$, $S_{yy} = ${f4(sxx(y))}$`,
    weg: [T`$\bar x = ${f4(mx)}$, $\bar y = ${f4(my)}$, $S_{xx} = ${f4(sxx(x))}$, $S_{yy} = ${f4(sxx(y))}$.`, T`$t = ${f4(t)}$.`, T`Kritisch $-t_{2\alpha,\nu} = -${f4(krit)}$: ${verw ? T`$t$ kleiner, $H_0$ verwerfen.` : T`$t$ nicht kleiner, $H_0$ bleibt.`}`],
    chk: {orakel: 't2', x, y, alpha}, min: 4});
};
GEN.h_t2 = () => pick([() => B.t2({x: [410, 420, 430, 440, 450, 450, 480], y: [440, 450, 455, 480, 490, 505], alpha: pick([0.05, 0.01])}),
  () => { const x = datenSatz(rnd(5, 8), 40, 60), d = rnd(0, 10); return B.t2({x, y: datenSatz(rnd(5, 8), 40 + d, 60 + d), alpha: pick([0.05, 0.1])}); }])();

const TBEGR = [
  {f: 'Was ist ein Fehler 1. Art?', ok: [T`$H_0$ wird verworfen, obwohl sie richtig ist`, T`Seine Wahrscheinlichkeit ist $\alpha$.`],
    falsch: [[T`$H_0$ wird beibehalten, obwohl sie falsch ist`, 'Das ist der Fehler 2. Art.'], ['Ein Rechenfehler in der Testgr\u00f6sse', 'Kein Fachbegriff.'], [T`$H_1$ wird verworfen, obwohl sie richtig ist`, 'Das ist auch der Fehler 2. Art.']],
    h: 'Folie Vorgehen.', z: T`$\alpha$ = Irrtumswahrscheinlichkeit`},
  {f: 'Die ABD (Tutorial 5, Aufgabe 4) behauptet eine Verbesserung von 50 % auf 45.8 % Defekte bei n = 400. Welcher Test passt?', ok: [T`Einseitiger Anteilstest, $H_0: p \ge 0.5$, $z = -1.68 < -1.645$: signifikant`, 'Behauptet ist eine Richtung.'],
    falsch: [[T`Zweiseitiger Anteilstest, $\lvert z\rvert = 1.68 < 1.96$: nicht signifikant, also keine Verbesserung`, 'Zweiseitig pr\u00fcft auf Unterschied, nicht auf Verbesserung. Das Excel-Hauptblatt rechnet so.'], [T`t-Test f\u00fcr zwei Stichproben`, 'Keine zwei Messreihen.'], [T`Chi-Quadrat mit $\nu = 2$`, 'Zwei Klassen geben nu = 1, und das ist zweiseitig.']],
    h: 'Welche Richtung behauptet die ABD?', z: T`$z = \frac{0.458 - 0.5}{\sqrt{0.25/400}} = -1.68$`},
  {f: T`Der t-Test liefert $\lvert t\rvert < t_{\alpha,\nu}$. Was darf man schliessen?`, ok: [T`Es gibt keinen Grund, $H_0$ zu verwerfen, bewiesen ist sie nicht`, 'Folie Rezept, Punkt 5.'],
    falsch: [[T`$H_0$ ist bewiesen`, 'Statistik beweist nichts.'], [T`$H_1$ ist mit $1 - \alpha$ richtig`, 'Falsch interpretiert.'], [T`Der Fehler 1. Art ist eingetreten`, 'Unbekannt.']],
    h: 'Was ist das bestm\u00f6gliche Ergebnis eines Tests?', z: 'Ablehnen von H0.'}
];
GEN.h_begriff = () => ausListe('ttest', TBEGR);
RF.ttest = [
  ['Einseitige Tests nehmen in Excel TINV(2 alpha; nu).', true, 'Folie t-Test.'],
  ['Beim Zweistichproben-t-Test ist nu = m + n - 2.', true, 'Folie.'],
  ['Kleineres alpha macht den Fehler 2. Art wahrscheinlicher.', true, 'Folie Vorgehen.'],
  ['Die Folie Kartoffeln rechnet t = -2.268.', true, 'Steht so da, richtig ist aber -2.227. Der Entscheid (verwerfen bei 5 %) bleibt.'],
  ['Der t-Test setzt normalverteilte Grundgesamtheiten voraus.', true, 'Kleinere Abweichungen werden in Kauf genommen.'],
  ['Bei 25 Teilen, s = 5, Mittel 821.3 statt 824 wird H0 bei alpha = 1 % zweiseitig verworfen.', false, 'Tutorial 5: |t| = 2.7 < 2.797.']
];

// ---------- 12 Chi-Quadrat und Anteilstest ----------
B.chi = ({o, p, alpha, was}) => {
  const n = summe(o), e = p.map(q => n * q), chi = summe(o.map((x, i) => (x - e[i]) ** 2 / e[i])), nu = o.length - 1, krit = CHITAB[nu][CSP[alpha]];
  const verw = chi >= krit ? 1 : 0, fmt = w => T`$\chi^2 = ${f4(w[0])}$, ${w[1] ? T`$H_0$ verwerfen` : T`$H_0$ nicht verwerfen`}`;
  const roh = summe(o.map((x, i) => (x - e[i]) ** 2)), oDurch = summe(o.map((x, i) => (x - e[i]) ** 2 / x));
  return sc('chi', {fig: T`$\begin{array}{l|${'c'.repeat(o.length)}}\text{Klasse} & ${o.map((_, i) => i + 1).join(' & ')}\\\hline \text{beobachtet} & ${o.join(' & ')}\\ \text{erwartet} & ${e.map(v => zahl(v, 5)).join(' & ')}\end{array}$`,
    frage: T`${was} Chi-Quadrat-Anpassungstest mit $\alpha = ${pc(alpha)}$: Testgr\u00f6sse und Entscheid?`,
    ok: {text: fmt([chi, verw]), wert: [chi, verw], warum: T`$\nu = k - 1 = ${nu}$, kritisch CHIQU.INV(${zahl(1 - alpha, 3)};${nu}) $= ${f4(krit)}$.`},
    falsch: [{text: fmt([chi, 1 - verw]), wert: [chi, 1 - verw], warum: T`Falscher Freiheitsgrad oder Regel verkehrt: kritisch ist $${f4(krit)}$.`},
      {text: fmt([roh, 1]), wert: [roh, 1], warum: 'Nicht durch die erwarteten H\u00e4ufigkeiten geteilt.'},
      {text: fmt([oDurch, oDurch >= krit ? 1 : 0]), wert: [oDurch, oDurch >= krit ? 1 : 0], warum: 'Durch beobachtete statt erwartete H\u00e4ufigkeit geteilt.'},
      {text: fmt([Math.sqrt(chi), 0]), wert: [Math.sqrt(chi), 0], warum: 'Wurzel gezogen.'}],
    hinweis: T`$\chi^2 = \sum\frac{(\text{beob} - \text{erw})^2}{\text{erw}}$, $\nu = k - 1$ ohne gesch\u00e4tzte Parameter.`, zw: T`$\nu = ${nu}$`,
    weg: [T`$\chi^2 = ${o.map((x, i) => `\\frac{(${x} - ${zahl(e[i], 5)})^2}{${zahl(e[i], 5)}}`).slice(0, 3).join(' + ')}${o.length > 3 ? ' + \\dots' : ''} = ${f4(chi)}$.`, T`Kritisch: $${f4(krit)}$.`, verw ? T`$\chi^2 \ge$ kritisch: $H_0$ verwerfen.` : T`$\chi^2 <$ kritisch: kein Grund, $H_0$ zu verwerfen.`],
    chk: {orakel: 'chi', o, p, alpha}, min: 4});
};
GEN.c_chi = () => pick([() => { const o = Array.from({length: 6}, () => rnd(4, 18)); return B.chi({o, p: Array(6).fill(1 / 6), alpha: pick([0.05, 0.1]), was: `Ein W\u00fcrfel wird ${summe(o)}-mal geworfen.`}); },
  () => B.chi({o: [8, 14, 8, 4, 10, 16], p: Array(6).fill(1 / 6), alpha: pick([0.05, 0.1]), was: 'W\u00fcrfel der Folie, 60 W\u00fcrfe.'}),
  () => { const z = rnd(0, 8); return B.chi({o: [rnd(55, 75), rnd(55, 75), rnd(55, 75), z], p: [12 / 37, 12 / 37, 12 / 37, 1 / 37], alpha: 0.05, was: 'Roulette, Dutzende und Null (Probe-MSP Aufgabe 5).'}); }])();

B.zant = ({p0, ph, n, alpha, seite}) => {
  const s = Math.sqrt(p0 * (1 - p0) / n), z = (ph - p0) / s, k = seite === 'zwei' ? zInv(1 - alpha / 2) : zInv(1 - alpha);
  const verw = (seite === 'zwei' ? Math.abs(z) >= k : seite === 'klein' ? z <= -k : z >= k) ? 1 : 0, fmt = w => T`$z = ${f4(w[0])}$, ${w[1] ? T`$H_0$ verwerfen` : T`$H_0$ nicht verwerfen`}`;
  const H = {zwei: [`p = ${zahl(p0, 3)}`, T`p \ne ${zahl(p0, 3)}`], klein: [T`p \ge ${zahl(p0, 3)}`, `p < ${zahl(p0, 3)}`], gross: [T`p \le ${zahl(p0, 3)}`, `p > ${zahl(p0, 3)}`]}[seite];
  const z2 = (ph - p0) / Math.sqrt(ph * (1 - ph) / n), kAnders = seite === 'zwei' ? zInv(1 - alpha) : zInv(1 - alpha / 2);
  const verwAnders = (seite === 'zwei' ? Math.abs(z) >= kAnders : seite === 'klein' ? z <= -kAnders : z >= kAnders) ? 1 : 0;
  return sc('chi', {frage: T`Anteilstest: $H_0: ${H[0]}$, $H_1: ${H[1]}$. Umfrage $n = ${n}$, $\hat p = ${zahl(ph, 4)}$, $\alpha = ${pc(alpha)}$. Testgr\u00f6sse und Entscheid?`,
    ok: {text: fmt([z, verw]), wert: [z, verw], warum: T`$\sigma = \sqrt{\frac{p_0(1 - p_0)}{n}} = ${f4(s)}$, kritisch $${f4(k)}$.`},
    falsch: [{text: fmt([z, 1 - verw]), wert: [z, 1 - verw], warum: verwAnders !== verw ? (seite === 'zwei' ? 'Einseitigen kritischen Wert genommen.' : 'Zweiseitigen kritischen Wert genommen.') : 'Entscheidungsregel verkehrt.'},
      {text: fmt([-z, verw]), wert: [-z, verw], warum: 'Vorzeichen verloren, wie auf der Folie Marktanteil (0.731 statt -0.731).'},
      {text: fmt([z2, verw]), wert: [z2, verw], warum: T`Mit $\hat p$ statt $p_0$ im Standardfehler.`},
      {text: fmt([(ph - p0) / Math.sqrt(p0 * (1 - p0)), 0]), wert: [(ph - p0) / Math.sqrt(p0 * (1 - p0)), 0], warum: T`$n$ vergessen.`}],
    hinweis: T`$z = \frac{\hat p - p_0}{\sigma}$, $\sigma$ mit $p_0$.`, zw: T`$\sigma = ${f4(s)}$`,
    weg: [T`$\sigma = \sqrt{\frac{${zahl(p0, 3)}\cdot${zahl(1 - p0, 3)}}{${n}}} = ${f4(s)}$.`, T`$z = \frac{${zahl(ph, 4)} - ${zahl(p0, 3)}}{${f4(s)}} = ${f4(z)}$.`, T`Kritisch ${seite === 'zwei' ? T`$\pm${f4(k)}$` : seite === 'klein' ? T`$-${f4(k)}$` : T`$${f4(k)}$`}: ${verw ? T`$H_0$ verwerfen.` : T`$H_0$ nicht verwerfen.`}`],
    chk: {orakel: 'zant', p0, ph, n, alpha, seite}, min: 3});
};
GEN.c_anteil = () => pick([() => B.zant({p0: 0.34, ph: 0.32, n: pick([300, 2000, 5000]), alpha: 0.05, seite: 'klein'}), () => B.zant({p0: 0.5, ph: 0.458, n: 400, alpha: 0.05, seite: pick(['klein', 'zwei'])}),
  () => { const p0 = pick([0.2, 0.3, 0.5, 0.6]), n = pick([100, 200, 500, 1000]); return B.zant({p0, ph: r6(Math.round((p0 + rnd(-8, 8) / 100) * n) / n), n, alpha: pick([0.05, 0.01]), seite: pick(['zwei', 'klein', 'gross'])}); }])();
RF.chi = [
  ['Beim Chi-Quadrat-Test sollen alle erwarteten H\u00e4ufigkeiten mindestens 5 sein.', true, 'Folie Voraussetzungen.'],
  ['nu = k - f - 1, f ist die Zahl gesch\u00e4tzter Parameter.', true, 'Folie.'],
  ['Wolfs 20 000 W\u00fcrfe (Tutorial 5) geben chi2 = 271: der W\u00fcrfel ist nicht fair.', true, 'Kritisch 11.07.'],
  ['Der Chi-Quadrat-Anpassungstest ist einseitig nach oben.', true, 'Nur grosse Abweichungen sprechen gegen H0.'],
  ['Beim Roulette (Probe-MSP) ist die erwartete H\u00e4ufigkeit der Null bei 200 W\u00fcrfen 5.4.', true, '200 / 37.']
];

// ---------- 13 Korrelation und Regression ----------
function xyZufall() {
  const n = rnd(5, 7), m = pick([-2, -1.5, -0.5, 0.5, 1, 2, 3]), b = rnd(-5, 10);
  const x = []; let v = rnd(1, 4); for (let i = 0; i < n; i++) { x.push(v); v += rnd(1, 3); }
  const y = x.map(xi => Math.round(m * xi + b + rnd(-3, 3)));
  return {x, y};
}
const tabXY = (x, y) => T`$\begin{array}{c|${'c'.repeat(x.length)}} x_i & ${x.join(' & ')}\\\hline y_i & ${y.join(' & ')}\end{array}$`;
B.korr = ({x, y}) => {
  const k = korrel(x, y);
  if (!isFinite(k.r) || Math.abs(k.r) > 0.999) return null;
  return nsc('regr', {fig: tabXY(x, y), frage: T`Korrelationskoeffizient $r$?`, sym: 'r',
    ok: [k.r, 'Excel KORREL.'], falsch: [[-k.r, 'Vorzeichen: steigende Punkte geben positives r.'], [k.r * k.r, T`Das ist $r^2$.`], [k.m, 'Das ist die Steigung.'], [k.sxy / x.length, 'Kovarianz, nicht normiert.']],
    hinweis: T`$r = \frac{\sum(x_i - \bar x)(y_i - \bar y)}{n\,s_x s_y}$ mit $\frac1n$ in $s_x$, $s_y$.`, zw: T`$\bar x = ${f4(k.mx)}$, $\bar y = ${f4(k.my)}$, $\sum(x_i - \bar x)(y_i - \bar y) = ${f4(k.sxy)}$`,
    weg: [T`$\bar x = ${f4(k.mx)}$, $\bar y = ${f4(k.my)}$.`, T`$S_{xy} = ${f4(k.sxy)}$, $S_{xx} = ${f4(k.sxx)}$, $S_{yy} = ${f4(sxx(y))}$.`, T`$r = \frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}} = ${f4(k.r)}$: ${Math.abs(k.r) >= 0.9 ? 'sehr hohe' : Math.abs(k.r) >= 0.7 ? 'hohe' : Math.abs(k.r) >= 0.5 ? 'mittlere' : 'geringe'} Korrelation.`],
    chk: {orakel: 'korr', x, y}, min: 3});
};
GEN.r_korr = () => { const z = xyZufall(); return B.korr(z); };
B.reg = ({x, y}) => {
  const k = korrel(x, y), fmt = w => T`$y = ${f4(w[0])}\,x ${w[1] < 0 ? '- ' + f4(-w[1]) : '+ ' + f4(w[1])}$`;
  if (!isFinite(k.m)) return null;
  const um = sxx(y) / k.sxy;
  return sc('regr', {fig: tabXY(x, y), frage: 'Regressionsgerade nach der Methode der kleinsten Quadrate?',
    ok: {text: fmt([k.m, k.b]), wert: [k.m, k.b], warum: T`$m = \frac{S_{xy}}{S_{xx}}$, $b = \bar y - m\bar x$.`},
    falsch: [{text: fmt([k.sxy / sxx(y), k.my - k.sxy / sxx(y) * k.mx]), wert: [k.sxy / sxx(y), k.my - k.sxy / sxx(y) * k.mx], warum: T`Durch $S_{yy}$ geteilt (Umkehrregression).`},
      {text: fmt([k.m, k.mx - k.m * k.my]), wert: [k.m, k.mx - k.m * k.my], warum: T`$x$ und $y$ im Achsenabschnitt vertauscht.`},
      {text: fmt([k.m, k.my + k.m * k.mx]), wert: [k.m, k.my + k.m * k.mx], warum: 'Vorzeichen im Achsenabschnitt.'},
      {text: fmt([um, k.my - um * k.mx]), wert: [um, k.my - um * k.mx], warum: 'Kehrwert der Umkehrsteigung.'}],
    hinweis: 'Excel STEIGUNG und ACHSENABSCHNITT.', zw: T`$S_{xy} = ${f4(k.sxy)}$, $S_{xx} = ${f4(k.sxx)}$`,
    weg: [T`$\bar x = ${f4(k.mx)}$, $\bar y = ${f4(k.my)}$.`, T`$m = \frac{${f4(k.sxy)}}{${f4(k.sxx)}} = ${f4(k.m)}$.`, T`$b = ${f4(k.my)} - ${f4(k.m)}\cdot${f4(k.mx)} = ${f4(k.b)}$.`], chk: {orakel: 'reg', x, y}, min: 3});
};
GEN.r_reg = () => { const z = xyZufall(); return Math.abs(korrel(z.x, z.y).r) < 0.3 ? null : B.reg(z); };
B.prog = ({m, b, y0}) => {
  const x = (y0 - b) / m;
  return nsc('regr', {frage: T`Temperatur in Abh\u00e4ngigkeit der H\u00f6he (Probe-MSP Aufgabe 6): $T = ${zahl(m, 4)}\,h + ${zahl(b, 5)}$. Ab welcher H\u00f6he erwartet man $T \le ${zahl(y0, 3)}$?`, fmt: w => T`$h = ${zahl(w, 4)}\,\mathrm m$`,
    ok: [x, T`$h = \frac{T - b}{m}$.`], falsch: [[(b - y0) / m, 'Vorzeichen.'], [m * y0 + b, 'Eingesetzt statt aufgel\u00f6st.'], [y0 / m, 'Achsenabschnitt vergessen.'], [(y0 + b) / m, 'b mit falschem Vorzeichen.']],
    hinweis: 'Geradengleichung nach x aufl\u00f6sen.', zw: T`$${zahl(y0, 3)} = ${zahl(m, 4)}\,h + ${zahl(b, 5)}$`, weg: [T`$h = \frac{${zahl(y0, 3)} - ${zahl(b, 5)}}{${zahl(m, 4)}} = ${zahl(x, 4)}$.`], chk: {orakel: 'prog', m, b, y0}, min: 1});
};
GEN.r_prog = () => B.prog({m: pick([-0.00742, -0.0065, -0.006]), b: pick([13.37, 15, 12]), y0: pick([0.3, 0, -2, 5])});
RF.regr = [
  ['r = 0 heisst, dass es keinen Zusammenhang gibt.', false, 'Nur kein linearer. Folie: r beschreibt nur lineare Zusammenh\u00e4nge.'],
  ['Ein einzelner Ausreisser kann r stark ver\u00e4ndern.', true, 'Folie Einfluss von Ausreissern: 0.2 zu 0.94.'],
  ['Korrelation beweist Kausalit\u00e4t.', false, 'Kindersterblichkeit und Fruchtbarkeit: statistischer, kein funktionaler Zusammenhang.'],
  ['Liegen alle Punkte auf einer fallenden Geraden, ist r = -1.', true, 'Folie Interpretation.'],
  ['Bei 0.7 bis 0.9 spricht die Folie von hoher Korrelation.', true, 'Folie Interpretation.'],
  ['Die Regressionsgerade geht immer durch den Schwerpunkt.', true, T`$b = \bar y - m\bar x$.`]
];

for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.x_desk = () => { const d = datenSatz(8, 2, 30); d[0] += 80; return kette('desk', 'Sal\u00e4re mit Ausreisser wie Probe-MSP Aufgabe 1'.replace('\u00e4', '\u00e4'), 'Eine Stichprobe, drei Fragen.', [B.lage({d}), B.stabw({d, art: 'S'}), GEN.d_begriff()]); };
GEN.x_komb = () => kette('komb', 'Abz\u00e4hlen', 'Kombinatorik wie FP 1.', [GEN.k_zaehl(), GEN.k_hyper(), GEN.k_geb()]);
GEN.x_wkt = () => kette('wkt', 'Ampeln und Penaltys', 'Probe-MSP Aufgabe 2 und FP 1, Aufgabe 4.', [GEN.w_mind(), GEN.w_nmin(), GEN.w_genau1()]);
GEN.x_bayes = () => kette('bayes', 'Baum und Bayes', 'FP 1, Aufgabe 6, und Folien.', [GEN.b_tab(), GEN.b_bayes(), GEN.b_test()]);
GEN.x_zv = () => { const z = zvZufall(); if (!z) return null; let s = 0; const F = z.f.map(v => r6(s += v)); F[F.length - 1] = 1; return kette('zv', 'Wie FP 2, Aufgabe 1', 'Eine Zufallsvariable, drei Fragen.', [B.ausF({x: z.x, F, i: rnd(1, z.x.length - 2), art: 'gleich'}), B.ew(Object.assign({}, z, {gefragt: 'E'})), B.ew(Object.assign({}, z, {gefragt: 'V'}))]); };
GEN.x_binom = () => { const n = 200, p = 0.02; return kette('binom', 'Ausschuss wie FP 2, Aufgabe 9', T`Stichprobe von $${n}$ Teilen, $p = ${p}$.`, [B.bev({n, p}), B.binom({n, p, k: pick([7, 8, 9]), art: 'mind', was: 'Ausschuss.'}), B.papprox({n, p, k: pick([2, 4, 6])})]); };
GEN.x_poisson = () => kette('poisson', 'Seltene Ereignisse', 'FP 2, Aufgaben 5 und 6.', [GEN.po_prob(), GEN.po_approx(), GEN.ex_zeit()]);
GEN.x_stetig = () => { const c = pick([0, 1]), w = pick([1, 2]); return kette('stetig', 'Dreieckdichte wie Tutorial 3, Aufgabe 2', 'Konstante, Erwartungswert, Wahrscheinlichkeit.', [B.dreieck({c, w, gefragt: 'a'}), B.dreieck({c, w, gefragt: 'E'}), B.dreieck({c, w, gefragt: 'P'})]); };
GEN.x_normal = () => kette('normal', 'Qualit\u00e4tszahl wie FP 2, Aufgabe 7', T`$N(11.8;\ 4.5)$, Grenzen 9 und 13.`, [B.nprob({mu: 11.8, s: 4.5, a: 9, b: 13, art: 'unter'}), B.nprob({mu: 11.8, s: 4.5, a: 9, b: 13, art: 'zw'}), B.nprob({mu: 11.8, s: 4.5, a: 9, b: 13, art: 'ueber'})]);
GEN.x_schaetz = () => kette('schaetz', 'Sch\u00e4tzen', 'Tutorial 4.', [GEN.p_sf(), GEN.p_kit(), GEN.p_anteil()]);
GEN.x_ttest = () => kette('ttest', 'Testen', 'Tutorial 5 und Folie Kartoffeln.', [GEN.h_begriff(), GEN.h_t1(), GEN.h_t2()]);
GEN.x_chi = () => kette('chi', 'H\u00e4ufigkeiten testen', 'Probe-MSP Aufgabe 5 und Tutorial 5.', [GEN.c_chi(), GEN.c_anteil(), GEN.c_chi()]);
GEN.x_regr = () => { const z = xyZufall(); return kette('regr', 'Regression wie Probe-MSP Aufgabe 6', 'Eine Messreihe.', [B.korr(z), B.reg(z), GEN.r_prog()]); };

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
