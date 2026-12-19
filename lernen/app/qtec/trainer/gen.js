// Zufallsaufgaben fuer den QTEC-Trainer (Quantentechnologien, FHNW FS 2026). Bezeichnungen nach Folien, Uebungen und Tests.
(function (root) {
'use strict';
// ---------- Kern: Zufall, Zahlen, Einheiten, Aufgabenformen ----------
let zufall = Math.random;
// String.raw, danach \uXXXX in echte Zeichen, damit der Quellcode ASCII bleibt und jede Engine gleich rechnet
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const r6 = x => +(+x).toFixed(6);
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const PI = Math.PI;

function zahl(x, sig = 3) {
  if (!isFinite(x)) return '?';
  if (Math.abs(x) < 1e-12) return '0';
  const neg = x < 0, a = Math.abs(x);
  const e = Math.floor(Math.log10(a));
  const dec = Math.min(Math.max(0, sig - 1 - e), 10);
  let s = a.toFixed(dec);
  if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  let [ip, fp] = s.split('.');
  if (ip.length > 4) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  return (neg ? '-' : '') + (fp ? ip + '.' + fp : ip);
}
const EINH = {
  mOhm: T`\mathrm{m\Omega}`, Ohm: T`\Omega`, kOhm: T`\mathrm{k\Omega}`, uH: T`\mu\mathrm{H}`, us: T`\mu\mathrm{s}`, uJ: T`\mu\mathrm{J}`,
  uF: T`\mu\mathrm{F}`, degC: T`^\circ\mathrm{C}`, '%': T`\%`, deg: T`^\circ`, cm2: T`\mathrm{cm^2}`, mm2: T`\mathrm{mm^2}`, A2: T`\mathrm{A^2}`
};
const einh = u => EINH[u] || T`\mathrm{${u}}`;
const Q = (x, u, sig = 3) => (u === 'deg' ? `${zahl(x, sig)}${einh(u)}` : `${zahl(x, sig)}\\,${einh(u)}`);
const pc = (x, sig = 3) => `${zahl(x * 100, sig)}\\,\\%`;
const M = s => '$' + s + '$';

function nahe(a, b, rel) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => nahe(x, b[i], rel));
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-15;
}
const gueltig = w => (Array.isArray(w) ? w.every(gueltig) : typeof w !== 'number' || isFinite(w));

// Vorzeichen in zusammengesetzten Formeln aufraeumen: '+ -3' wird '- 3', '\\cdot-3' wird '\\cdot(-3)'
const putz = s => (typeof s !== 'string' ? s : s.replace(/\+ -/g, '- ').replace(/- -/g, '+ ').replace(/\(\+ /g, '(')
  .replace(/\\cdot-([0-9.]+)/g, '\\cdot(-$1)').replace(/([-+] )1\\sin/g, '$1\\sin').replace(/([-+] )1([A-Za-z])/g, '$1$2')
  .replace(/(^|[\s${(-])1\\,(?=[a-zA-Z(])/g, '$1'));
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
    optionen: mischen(opts).map(x => ({text: putz(x.text), ok: x.ok, warum: putz(x.warum), wert: x.wert, vek: x.vek})),
    hinweis: putz(o.hinweis), zw: putz(o.zw), rechenweg: o.weg.map(putz), chk: o.chk || null, min: o.min || 2, pkt: o.pkt || 1};
}
function kette(thema, titel, fig, teile) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig: putz(fig), teile,
    min: teile.reduce((a, t) => a + t.min, 0), pkt: teile.reduce((a, t) => a + t.pkt, 0)};
}
// Textfrage ohne Zahlen: ok = [text, warum], falsch = [[text, warum], ...]
const textSc = (thema, frage, ok, falsch, hinweis, zw, weg) => sc(thema, {frage, ok: {text: ok[0], warum: ok[1]},
  falsch: falsch.map(([text, warum]) => ({text, warum})), hinweis, zw, weg: weg || [ok[0] + '.', ok[1]], min: 1});
const setFrage = (p, frage) => { if (p) p.frage = frage; return p; };
// Fragenliste: [{f, ok: [t, w], falsch: [[t, w], ...], h, z}]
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

// ---------- Hilfen fuer Zustaende ----------
const S2 = Math.SQRT1_2;
const K = s => T`\lvert ${s}\rangle`;
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
// Betrag einer Amplitude exakt: x^2 als Bruch p/q, dann Wurzeln wo noetig
function bruch(r) {
  for (let q = 1; q <= 400; q++) { const p = Math.round(r * q); if (Math.abs(p / q - r) < 1e-9) { const g = ggt(p, q) || 1; return [p / g, q / g]; } }
  return null;
}
const quadrat = n => { const w = Math.round(Math.sqrt(n)); return w * w === n ? w : 0; };
function amp(x) {
  const a = Math.abs(x), neg = x < 0 ? '-' : '';
  const b = bruch(a * a);
  if (!b) return neg + zahl(a, 4);
  const [p, q] = b, wp = quadrat(p), wq = quadrat(q);
  let s;
  if (q === 1) s = wp ? String(wp) : T`\sqrt{${p}}`;
  else if (wp && wq) s = T`\frac{${wp}}{${wq}}`;
  else if (wp) s = T`\frac{${wp}}{\sqrt{${q}}}`;
  else if (wq) s = T`\frac{\sqrt{${p}}}{${wq}}`;
  else s = T`\sqrt{\frac{${p}}{${q}}}`;
  return neg + s;
}
const bits = (i, n) => i.toString(2).padStart(n, '0');
// Zustand als Text: gleiche Betraege ausklammern, sonst Summe der Terme
function zustand(v) {
  const n = Math.round(Math.log2(v.length));
  const nz = v.map((x, i) => [x, i]).filter(([x]) => Math.abs(x) > 1e-9);
  if (!nz.length) return '0';
  const m = Math.abs(nz[0][0]);
  if (nz.every(([x]) => Math.abs(Math.abs(x) - m) < 1e-9)) {
    let s = '';
    nz.forEach(([x, i], k) => { s += (x < 0 ? (k ? ' - ' : '-') : (k ? ' + ' : '')) + K(bits(i, n)); });
    if (nz.length === 1) return s;
    return (Math.abs(m - 1) < 1e-9 ? '' : amp(m)) + T`\left(${s}\right)`;
  }
  let s = '';
  nz.forEach(([x, i], k) => { const a = amp(Math.abs(x)); s += (x < 0 ? (k ? ' - ' : '-') : (k ? ' + ' : '')) + a + K(bits(i, n)); });
  return s;
}
// Einzelqubit: bekannte Namen mit Vorzeichen
const NAMEN1 = [['0', [1, 0]], ['1', [0, 1]], ['+', [S2, S2]], ['-', [S2, -S2]]];
function name1(v) {
  for (const [n, w] of NAMEN1) {
    if (nahe(v, w, 1e-9)) return K(n);
    if (nahe(v, w.map(x => -x), 1e-9)) return '-' + K(n);
  }
  return zustand(v);
}
const START = {'0': [1, 0], '1': [0, 1], '+': [S2, S2], '-': [S2, -S2]};
const GATE = {X: [[0, 1], [1, 0]], Z: [[1, 0], [0, -1]], H: [[S2, S2], [S2, -S2]], I: [[1, 0], [0, 1]]};
const mv = (M, v) => M.map(z => z.reduce((s, x, j) => s + x * v[j], 0));
const mm = (A, Bm) => A.map(z => Bm[0].map((_, j) => z.reduce((s, x, k) => s + x * Bm[k][j], 0)));
// Operatorprodukt 'XZH' wirkt von rechts nach links: zuerst H
const wirke = (folge, v) => folge.split('').reverse().reduce((w, g) => mv(GATE[g], w), v);
// n-Qubit-Register, Index i = Bits |q_{n-1} ... q_0>, q_0 ist das niederwertigste Bit (IBM)
function gate1(v, g, k) {
  const M = GATE[g], w = v.slice();
  for (let i = 0; i < v.length; i++) if (!(i >> k & 1)) { const j = i | (1 << k); w[i] = M[0][0] * v[i] + M[0][1] * v[j]; w[j] = M[1][0] * v[i] + M[1][1] * v[j]; }
  return w;
}
function cnot(v, c, t) { const w = v.slice(); for (let i = 0; i < v.length; i++) if (i >> c & 1) w[i] = v[i ^ (1 << t)]; return w; }
const kron = (a, b) => a.flatMap(x => b.map(y => x * y));
const r9 = v => v.map(x => +x.toFixed(9));

// Kleine Schaltkreis-Grafik fuer zwei Qubits: spalten = [{q0: 'H', q1: 'X'}, {cnot: [c, t]}, ...]
function svgKreis(spalten) {
  const w = 92 + spalten.length * 52, y = {0: 22, 1: 62};
  let s = `<svg viewBox="0 0 ${w} 84" width="${w}" height="84" role="img" aria-label="Quantenschaltkreis" style="max-width:100%">`;
  s += '<g stroke="currentColor" stroke-width="1.5" fill="none">';
  for (const q of [0, 1]) s += `<line x1="60" y1="${y[q]}" x2="${w - 8}" y2="${y[q]}"/>`;
  s += '</g><g font-family="system-ui,sans-serif" font-size="13" fill="currentColor">';
  for (const q of [0, 1]) s += `<text x="4" y="${y[q] + 4}">q[${q}] |0&#x27E9;</text>`;
  spalten.forEach((sp, k) => {
    const x = 88 + k * 52;
    if (sp.cnot) {
      const [c, t] = sp.cnot;
      s += `<line x1="${x}" y1="${y[c]}" x2="${x}" y2="${y[t] + (t > c ? 10 : -10)}" stroke="currentColor" stroke-width="1.5"/>`;
      s += `<circle cx="${x}" cy="${y[c]}" r="4.5"/><circle cx="${x}" cy="${y[t]}" r="10" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
      s += `<line x1="${x - 10}" y1="${y[t]}" x2="${x + 10}" y2="${y[t]}" stroke="currentColor" stroke-width="1.5"/>`;
    } else for (const q of [0, 1]) if (sp['q' + q]) {
      s += `<rect x="${x - 13}" y="${y[q] - 13}" width="26" height="26" rx="3" fill="var(--pan, #eee)" stroke="currentColor" stroke-width="1.2"/>`;
      s += `<text x="${x}" y="${y[q] + 5}" text-anchor="middle" font-weight="600">${sp['q' + q]}</text>`;
    }
  });
  return s + '</g></svg>';
}

// ---------- Lektion 1: Qubit, Amplitude, Messung ----------
B.haeuf = ({N, p0}) => {
  const p1 = 1 - p0;
  const o = (w, warum) => ({text: T`ca. ${zahl(w[0], 4)}-mal $${K('0')}$, ${zahl(w[1], 4)}-mal $${K('1')}$`, wert: w, warum});
  return sc('qubit', {
    frage: T`${N} Quantenbits befinden sich im Zustand $\sqrt{${zahl(p0)}}\,${K('0')} + \sqrt{${zahl(p1)}}\,${K('1')}$. Sie messen alle in der Standardbasis. Welches Ergebnis erwarten Sie ungef\u00e4hr?`,
    ok: o([N * p0, N * p1], T`Wahrscheinlichkeit = Betragsquadrat der Amplitude: $(\sqrt{${zahl(p0)}})^2 = ${zahl(p0)}$.`),
    falsch: [o([N * p1, N * p0], T`$${K('0')}$ und $${K('1')}$ vertauscht.`),
      o([N * Math.sqrt(p0), N * Math.sqrt(p1)], 'Die Amplitude statt ihr Quadrat genommen. Die Summe ist dann nicht einmal N.'),
      o([N / 2, N / 2], T`Jede Superposition ist nicht automatisch 50:50. Das gilt nur f\u00fcr gleiche Betr\u00e4ge.`),
      o([N, 0], 'Ein einzelnes Qubit kollabiert, aber viele Qubits verteilen sich nach den Wahrscheinlichkeiten.')],
    hinweis: T`$P(${K('0')}) = \lvert\alpha\rvert^2$. Erwartete Anzahl = $N\cdot P$. Probepr\u00fcfung A1, Test 1 A1.`,
    zw: T`$${N}\cdot${zahl(p0)} = \ ?$`,
    weg: [T`$P(${K('0')}) = ${zahl(p0)}$, $P(${K('1')}) = ${zahl(p1)}$, Summe 1.`, T`$${N}\cdot${zahl(p0)} = ${zahl(N * p0, 4)}$ und $${N}\cdot${zahl(p1)} = ${zahl(N * p1, 4)}$.`],
    chk: {orakel: 'haeuf', N, p0}, min: 1});
};
GEN.q_haeuf = () => B.haeuf({N: pick([100, 200, 500, 800, 1000, 2000]), p0: pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.45, 0.55, 0.6, 0.7, 0.75, 0.8, 0.9])});

// Paare (alpha, beta), teils normiert, teils nicht (Uebung 1, A3)
const PAARE = [[1 / Math.sqrt(10), 3 / Math.sqrt(10)], [0.5, Math.sqrt(3) / 2], [1 / Math.sqrt(3), Math.sqrt(2 / 3)], [2 / Math.sqrt(5), 1 / Math.sqrt(5)],
  [Math.sqrt(0.3), Math.sqrt(0.7)], [1 / Math.sqrt(3), 2 / Math.sqrt(3)], [0.5, 0.5], [Math.sqrt(0.2), Math.sqrt(0.6)], [Math.sqrt(3) / 2, 0.5], [1 / Math.sqrt(5), 2 / Math.sqrt(5)]];
B.norm = ({a, b}) => {
  const s = a * a + b * b, ok = Math.abs(s - 1) < 1e-9;
  const oN = (p, warum) => ({text: T`normiert, $P(${K('1')}) = ${zahl(p, 4)}$`, wert: [1, p], warum});
  const oU = (q, warum) => ({text: T`nicht normiert, $\lvert\alpha\rvert^2 + \lvert\beta\rvert^2 = ${zahl(q, 4)}$`, wert: [0, q], warum});
  const richtig = ok ? oN(b * b, T`$\lvert\alpha\rvert^2 + \lvert\beta\rvert^2 = 1$, also gilt $P(${K('1')}) = \lvert\beta\rvert^2$.`) : oU(s, 'Die Quadrate summieren sich nicht zu 1. Wahrscheinlichkeiten lassen sich so nicht ablesen.');
  return sc('qubit', {
    frage: T`Ist $\lvert\psi\rangle = ${amp(a)}\,${K('0')} + ${amp(b)}\,${K('1')}$ normiert? Wenn ja, wie gross ist $P(${K('1')})$?`,
    ok: richtig,
    falsch: [ok ? oN(b, 'Das ist die Amplitude, nicht ihr Betragsquadrat.') : oN(b * b, T`Nicht gepr\u00fcft, ob die Quadrate 1 ergeben.`),
      ok ? oN(a * a, T`Das ist $P(${K('0')})$.`) : oU(a + b, 'Die Amplituden addiert statt ihre Quadrate.'),
      ok ? oU(a + b, T`Normierung pr\u00fcft man mit den Quadraten: $\lvert\alpha\rvert^2 + \lvert\beta\rvert^2$.`) : oN(b * b / s, T`Erst nachnormieren, aber die Frage ist, ob der Zustand so normiert ist.`),
      oN(1 - b, 'Gegenwahrscheinlichkeit ohne Quadrat.')],
    hinweis: T`Normiert heisst $\lvert\alpha\rvert^2 + \lvert\beta\rvert^2 = 1$. \u00dcbung 1, A3.`,
    zw: T`$(${amp(a)})^2 + (${amp(b)})^2 = \ ?$`,
    weg: [T`$\lvert\alpha\rvert^2 = ${zahl(a * a, 4)}$, $\lvert\beta\rvert^2 = ${zahl(b * b, 4)}$, Summe $${zahl(s, 4)}$.`, ok ? T`Normiert, $P(${K('1')}) = ${zahl(b * b, 4)}$.` : 'Nicht normiert.'],
    chk: {orakel: 'norm', a, b}, min: 1});
};
GEN.q_norm = () => { const [a, b] = pick(PAARE); return zufall() < 0.5 ? B.norm({a, b}) : B.norm({a: b, b: a}); };

const QUBIT = [
  {f: T`Ein Qubit wird gemessen und ergibt $${K('0')}$. Sie messen dasselbe Qubit sofort nochmals. Was kommt heraus?`,
    ok: [T`Sicher wieder $${K('0')}$`, 'Die Messung hat den Zustand auf $|0\\rangle$ kollabiert. \u00dcbung 3, A9.'],
    falsch: [['Mit den urspr\u00fcnglichen Wahrscheinlichkeiten 0 oder 1', 'Die \u00dcberlagerung ist nach der ersten Messung weg.'],
      [T`Sicher $${K('1')}$`, 'Messen dreht den Zustand nicht um.'], ['50:50', 'Gilt nur f\u00fcr eine \u00dcberlagerung, die nach der Messung nicht mehr besteht.']],
    h: 'Was macht eine Messung mit dem Zustand?', z: T`Nach der Messung ist das Qubit im gemessenen Basiszustand.`},
  {f: T`Wie bestimmt man $\lvert\alpha\rvert$ und $\lvert\beta\rvert$ eines unbekannten Zustands $\alpha${K('0')} + \beta${K('1')}$?`,
    ok: ['Viele gleich pr\u00e4parierte Qubits messen und die H\u00e4ufigkeiten z\u00e4hlen', 'Ein einzelnes Qubit liefert nur ein Bit. \u00dcbung 1, A4.'],
    falsch: [['Ein Qubit einmal messen', 'Ergibt nur 0 oder 1, nicht die Amplituden.'], ['Ein Qubit mehrmals hintereinander messen', 'Nach der ersten Messung kommt immer dasselbe heraus.'],
      ['Das Qubit kopieren und die Kopien messen', 'No-Cloning: Ein unbekannter Zustand l\u00e4sst sich nicht kopieren.']],
    h: 'Was liefert eine einzelne Messung?', z: 'Nur Statistik \u00fcber viele identische Qubits zeigt die Betragsquadrate.'},
  {f: T`Ein Freund sagt: Ein Teilchen in $\tfrac{1}{\sqrt2}(${K('0')} + ${K('1')})$ springt st\u00e4ndig zwischen $${K('0')}$ und $${K('1')}$ hin und her, je die H\u00e4lfte der Zeit. Stimmt das?`,
    ok: ['Nein, es ist bis zur Messung in beiden Zust\u00e4nden zugleich', '\u00dcbung 2, A1: Alle Teile der Aussage sind falsch.'],
    falsch: [['Ja, das ist die Bedeutung von 50:50', 'Das w\u00e4re ein klassisches Gemisch.'], ['Ja, aber nur bei Photonen', 'Gilt f\u00fcr kein Quantensystem.'],
      ['Nein, es ist immer in $|0\\rangle$, nur wissen wir es nicht', 'Das w\u00e4re eine verborgene Variable, die das Bell-Theorem widerlegt.']],
    h: 'Unterschied zwischen \u00dcberlagerung und Unwissen.', z: 'Superposition ist kein Mangel an Wissen.'},
  {f: T`Ein Qubit wird als $${K('0')}$ gemessen. Welcher Anfangszustand ist m\u00f6glich: $${K('0')}$, $\tfrac{1}{\sqrt3}${K('0')} + \sqrt{\tfrac23}${K('1')}$, $\tfrac12${K('0')} + \tfrac{\sqrt3}{2}${K('1')}$?`,
    ok: ['Alle drei', 'Alle haben einen Anteil $|0\\rangle$. \u00dcbung 1, A5.'],
    falsch: [['Nur $|0\\rangle$', 'Auch die \u00dcberlagerungen k\u00f6nnen $|0\\rangle$ ergeben.'], ['Nur die beiden \u00dcberlagerungen', '$|0\\rangle$ ergibt sicher $|0\\rangle$.'],
      ['Keiner, man misst nie $|0\\rangle$', 'Unsinn.']],
    h: T`Welche Zust\u00e4nde haben eine Amplitude ungleich null vor $${K('0')}$?`, z: T`Jede Amplitude $\alpha \neq 0$ erlaubt das Ergebnis $${K('0')}$.`},
  {f: 'Warum m\u00fcssen alle Quantengatter unit\u00e4r sein?',
    ok: ['Damit die Summe der Wahrscheinlichkeiten 1 bleibt', '$UU^\\dagger = 1$ erh\u00e4lt die Norm. \u00dcbung 1, A11.'],
    falsch: [['Damit sie schneller rechnen', 'Unitarit\u00e4t hat mit Tempo nichts zu tun.'], ['Damit sie reell sind', 'Unit\u00e4re Matrizen d\u00fcrfen komplex sein, etwa $Y$.'],
      ['Damit sie die Messung ersetzen', 'Messen ist nicht unit\u00e4r.']],
    h: 'Was passiert mit $|\\alpha|^2 + |\\beta|^2$ bei einer nicht unit\u00e4ren Matrix?', z: 'Beispiel $N = \\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$ macht aus $|0\\rangle$ den Nullvektor.'}
];
GEN.q_begriff = () => ausListe('qubit', QUBIT);

// ---------- Zwei-Qubit-Register ----------
const SIGNIERT = () => { const [a, b] = pick(PAARE.filter(([x, y]) => Math.abs(x * x + y * y - 1) < 1e-9)); return zufall() < 0.5 ? [a, b] : [a, -b]; };
B.kron = ({x1, x0}) => {
  const v = kron(x1, x0), vt = kron(x0, x1), q = v.map(x => x * x);
  const o = (w, warum) => ({text: '$' + zustand(w) + '$', wert: r9(w), warum});
  return sc('register', {
    frage: T`Zwei-Bit-Register: $${K('x_1')} = ${amp(x1[0])}${K('0')} ${x1[1] < 0 ? '-' : '+'} ${amp(Math.abs(x1[1]))}${K('1')}$, $${K('x_0')} = ${amp(x0[0])}${K('0')} ${x0[1] < 0 ? '-' : '+'} ${amp(Math.abs(x0[1]))}${K('1')}$. Welcher Zwei-Bit-Zustand $${K('x_1x_0')}$ entsteht?`,
    ok: o(v, T`Ausmultiplizieren: $${K('ab')}$ hat die Amplitude (Amplitude von $a$ in $x_1$) mal (Amplitude von $b$ in $x_0$).`),
    falsch: [o(vt, T`Reihenfolge vertauscht: links steht $x_1$, rechts $x_0$.`), o(v.map(Math.abs), 'Das Minuszeichen ging verloren.'),
      o(v.map((x, i) => (i === 3 ? -x : x)), T`Vorzeichen bei $${K('11')}$ falsch: Minus mal Minus oder Plus mal Minus.`), o(q, 'Wahrscheinlichkeiten statt Amplituden.')],
    hinweis: T`$${K('x_1')}${K('x_0')} = (\alpha_1${K('0')} + \beta_1${K('1')})(\alpha_0${K('0')} + \beta_0${K('1')})$ ausmultiplizieren. Probepr\u00fcfung A3, \u00dcbung 5, A3.`,
    zw: T`Amplitude von $${K('10')}$: $${amp(x1[1])}\cdot${amp(x0[0])}$`,
    weg: [T`$${K('00')}: ${amp(v[0])}$, $${K('01')}: ${amp(v[1])}$, $${K('10')}: ${amp(v[2])}$, $${K('11')}: ${amp(v[3])}$.`,
      T`Probe: $${q.map(x => zahl(x, 4)).join(' + ')} = 1$.`],
    chk: {orakel: 'kron', x1, x0}, min: 2});
};
GEN.r_kron = () => B.kron({x1: SIGNIERT(), x0: SIGNIERT()});

B.kronp = ({x1, x0, k}) => {
  const v = kron(x1, x0), p = v[k] * v[k], km = [0, 2, 1, 3][k];
  const o = (w, warum) => ({text: M(zahl(w, 4)), wert: w, warum});
  return sc('register', {
    frage: T`$${K('x_1')} = ${amp(x1[0])}${K('0')} ${x1[1] < 0 ? '-' : '+'} ${amp(Math.abs(x1[1]))}${K('1')}$, $${K('x_0')} = ${amp(x0[0])}${K('0')} ${x0[1] < 0 ? '-' : '+'} ${amp(Math.abs(x0[1]))}${K('1')}$. Mit welcher Wahrscheinlichkeit misst man $${K('x_1x_0')} = ${K(bits(k, 2))}$?`,
    ok: o(p, T`Betragsquadrat der Amplitude von $${K(bits(k, 2))}$ = Produkt der Einzelwahrscheinlichkeiten.`),
    falsch: [o(v[km] * v[km], T`Bits vertauscht, das ist $${K(bits(km, 2))}$.`), o(Math.abs(v[k]), 'Amplitude nicht quadriert.'),
      o(0.25, 'Gleichverteilung angenommen.'), o(x1[k >> 1] ** 2 + x0[k & 1] ** 2, 'Wahrscheinlichkeiten addiert statt multipliziert.')],
    hinweis: T`$P(${K('ab')}) = \lvert\text{Amp}_{x_1}(a)\rvert^2\cdot\lvert\text{Amp}_{x_0}(b)\rvert^2$.`,
    zw: T`$(${amp(x1[k >> 1])})^2\cdot(${amp(x0[k & 1])})^2$`,
    weg: [T`Amplitude $${amp(v[k])}$, quadriert $${zahl(p, 4)}$.`],
    chk: {orakel: 'kronp', x1, x0, k}, min: 1});
};
GEN.r_kronp = () => B.kronp({x1: SIGNIERT(), x0: SIGNIERT(), k: rnd(0, 3)});

// Zwei-Qubit-Zustaende in der Reihenfolge |00>, |01>, |10>, |11> (\u00dcbung 3, A20, A23)
const Z2 = [[S2, 0, 0.5, -0.5], [0.5, 0.5, 0.5, -0.5], [Math.sqrt(3) / 2, 0, 0, 0.5], [0, S2, S2, 0], [0.5, 0, Math.sqrt(0.5), 0.5], [0, 0.5, Math.sqrt(3) / 2, 0]];
const TEIL = {
  beide0: {t: 'beide Qubits 0', p: v => v[0] ** 2, f: v => [v[3] ** 2, Math.abs(v[0])]},
  links1: {t: 'das linke Qubit 1', p: v => v[2] ** 2 + v[3] ** 2, f: v => [v[1] ** 2 + v[3] ** 2, v[2] ** 2]},
  rechts0: {t: 'das rechte Qubit 0', p: v => v[0] ** 2 + v[2] ** 2, f: v => [v[0] ** 2 + v[1] ** 2, v[0] ** 2]},
  beide1: {t: 'beide Qubits 1', p: v => v[3] ** 2, f: v => [v[0] ** 2, Math.abs(v[3])]}
};
B.teil = ({v, art}) => {
  const A = TEIL[art], p = A.p(v), [f1, f2] = A.f(v);
  const o = (w, warum) => ({text: M(zahl(w, 4)), wert: w, warum});
  return sc('register', {
    frage: T`$\lvert\psi\rangle = ${zustand(v)}$. Mit welcher Wahrscheinlichkeit wird ${A.t} gemessen?`,
    ok: o(p, 'Betragsquadrate aller passenden Basiszust\u00e4nde addieren.'),
    falsch: [o(f1, 'Das falsche Qubit betrachtet (links und rechts vertauscht) oder den falschen Zustand.'), o(f2, 'Nur einen Term genommen oder nicht quadriert.'),
      o(1 - p, 'Gegenwahrscheinlichkeit.'), o(0.5, 'Einfach 50 % angenommen.'), o(0.25, 'Gleichverteilung auf vier Kets angenommen.'),
      o(Math.sqrt(p), 'Wurzel gezogen statt Quadrate addiert.'), o(0.75, 'Geraten.'), o(1, 'Nicht jeder Term passt.')],
    hinweis: T`Alle Kets suchen, die zur Frage passen, und ihre $\lvert c\rvert^2$ addieren. \u00dcbung 3, A20.`,
    zw: 'Welche der vier Kets passen?',
    weg: [T`$P = ${zahl(p, 4)}$.`],
    chk: {orakel: 'teil', v, art}, min: 1});
};
GEN.r_teil = () => B.teil({v: pick(Z2), art: pick(Object.keys(TEIL))});

B.versch = ({e, ps}) => {
  const det = v => v[0] * v[3] - v[1] * v[2];
  const o = (v, warum) => ({text: '$' + zustand(v) + '$', wert: Math.abs(det(v)) > 1e-9 ? 1 : 0, vek: v, warum});
  return sc('register', {
    frage: 'Welcher Zustand ist verschr\u00e4nkt?',
    ok: o(e, T`$c_{00}c_{11} - c_{01}c_{10} = ${zahl(det(e), 4)} \neq 0$: kein Produkt zweier Einzelzust\u00e4nde.`),
    falsch: ps.map(v => o(v, T`Produktzustand, $c_{00}c_{11} - c_{01}c_{10} = 0$. Ein Minuszeichen allein macht noch keine Verschr\u00e4nkung.`)),
    hinweis: T`Produkt $(a${K('0')} + b${K('1')})(c${K('0')} + d${K('1')})$ hat $c_{00}c_{11} = c_{01}c_{10}$. \u00dcbung 3, A22 und A23.`,
    zw: T`F\u00fcr jeden Zustand $c_{00}c_{11} - c_{01}c_{10}$ pr\u00fcfen.`,
    weg: [T`Verschr\u00e4nkt: $${zustand(e)}$.`, 'Bei den anderen l\u00e4sst sich ein Faktor ausklammern.'],
    chk: {orakel: 'versch', v: e}, min: 2});
};
const VERSCH = [[S2, 0, 0, S2], [0, S2, -S2, 0], [Math.sqrt(3) / 2, 0, 0, 0.5], [0.5, 0.5, 0.5, -0.5], [S2, 0, 0.5, -0.5], [0, S2, S2, 0], [S2, 0, 0, -S2]];
GEN.r_versch = () => {
  const ps = [];
  while (ps.length < 3) { const v = r9(kron(SIGNIERT(), pick([SIGNIERT(), [1, 0], [0, 1], [S2, S2]]))); if (!ps.some(w => nahe(w, v, 1e-9))) ps.push(v); }
  return B.versch({e: pick(VERSCH), ps});
};

// ---------- Gatter X, Z, H ----------
B.ausdruck = ({folge, start}) => {
  const v0 = START[start], v = wirke(folge, v0);
  const lr = folge.split('').reduce((w, g) => mv(GATE[g], w), v0);
  const ohne = wirke(folge.slice(1), v0);
  const o = (w, warum) => ({text: '$' + name1(w) + '$', wert: r9(w), warum});
  return sc('gatter', {
    frage: T`Berechnen Sie $${folge}\,${K(start)}$ mit den korrekten Amplituden.`,
    ok: o(v, 'Von rechts nach links: das Gatter direkt vor dem Ket wirkt zuerst.'),
    falsch: [o(lr, 'Von links nach rechts gerechnet. Operatoren wirken von rechts.'), o(v.map(x => -x), 'Vorzeichen falsch. Hier z\u00e4hlen die korrekten Amplituden.'),
      o(ohne, `Das Gatter ${folge[0]} am Schluss vergessen.`), o(wirke(folge, START[{0: '1', 1: '0', '+': '-', '-': '+'}[start]]), 'Mit dem falschen Startzustand gerechnet.'),
      ...mischen(NAMEN1).flatMap(([, w]) => [o(w, 'Ein Zwischenschritt ist falsch. Schritt f\u00fcr Schritt von rechts rechnen.'), o(w.map(x => -x), 'Vorzeichen oder Zwischenschritt falsch.')])],
    hinweis: T`$X$ tauscht $${K('0')} \leftrightarrow ${K('1')}$, $Z$ dreht das Vorzeichen von $${K('1')}$, $H${K('0')} = ${K('+')}$, $H${K('1')} = ${K('-')}$.`,
    zw: T`Zuerst $${folge.slice(-1)}${K(start)} = ${name1(wirke(folge.slice(-1), v0))}$`,
    weg: folge.split('').reverse().map((g, i, arr) => { const teil = arr.slice(0, i + 1).reverse().join(''); return T`$${teil}${K(start)} = ${name1(wirke(teil, v0))}$`; }),
    chk: {orakel: 'gates', folge, start}, min: 2});
};
GEN.g_ausdruck = () => { const n = pick([2, 3, 3]); let f = ''; for (let i = 0; i < n; i++) f += pick('XZH'); return B.ausdruck({folge: f, start: pick(['0', '1', '+', '-'])}); };

const MATNAMEN = [['I', GATE.I], ['X', GATE.X], ['Z', GATE.Z], ['H', GATE.H], ['-X', GATE.X.map(z => z.map(x => -x))], ['-Z', GATE.Z.map(z => z.map(x => -x))],
  ['-I', GATE.I.map(z => z.map(x => -x))], ['XZ', mm(GATE.X, GATE.Z)], ['ZX', mm(GATE.Z, GATE.X)]];
const matName = A => { for (const [n, Bm] of MATNAMEN) if (nahe(A.flat(), Bm.flat(), 1e-9)) return n; return null; };
B.produkt = ({folge}) => {
  const A = folge.split('').reduce((P, g) => mm(P, GATE[g]), GATE.I), n = matName(A);
  if (!n) return null;
  const o = (nm, warum) => ({text: M(nm), wert: MATNAMEN.find(x => x[0] === nm)[1].flat(), warum});
  const andere = MATNAMEN.map(x => x[0]).filter(x => x !== n && x !== 'H');
  return sc('gatter', {
    frage: T`Welchem einzelnen Gatter entspricht das Produkt $${folge}$?`,
    ok: o(n, 'Matrizen multiplizieren oder die Wirkung auf $|0\\rangle$ und $|1\\rangle$ verfolgen.'),
    falsch: mischen(andere).slice(0, 5).map(x => o(x, x[0] === '-' ? 'Vorzeichen falsch.' : 'Wirkung auf $|0\\rangle$ und $|1\\rangle$ stimmt nicht.')),
    hinweis: T`Wende $${folge}$ auf $${K('0')}$ und $${K('1')}$ an. Wichtige Identit\u00e4t: $HZH = X$, \u00dcbung 3, A16.`,
    zw: T`$${folge}${K('0')} = ${name1(wirke(folge, [1, 0]))}$`,
    weg: [T`$${folge}${K('0')} = ${name1(wirke(folge, [1, 0]))}$, $${folge}${K('1')} = ${name1(wirke(folge, [0, 1]))}$.`, T`Das ist $${n}$.`],
    chk: {orakel: 'produkt', folge}, min: 2});
};
GEN.g_produkt = () => { const a = pick('XZH'), b = pick('XZH'); return B.produkt({folge: pick([a + b + a, a + b, 'HZH', 'HXH'])}); };

const GATTER = [
  {f: T`Ein Qubit startet in $${K('1')}$ und l\u00e4uft durch zwei Hadamard-Gatter. Was misst man?`, ok: [T`100 % $${K('1')}$`, '$HH = 1$, \u00dcbung 3, A10.'],
    falsch: [['50 % / 50 %', 'Das gilt nach einem H, das zweite macht es r\u00fcckg\u00e4ngig.'], [T`100 % $${K('0')}$`, 'H ist kein NOT.'], [T`$${K('-')}$`, 'Das ist nach einem H.']], h: 'Was ist $H^2$?', z: 'H ist selbstinvers.'},
  {f: T`Was bewirkt das Z-Gatter im Messhistogramm (Standardbasis) eines Qubits in $${K('1')}$?`, ok: ['Nichts, nur das Vorzeichen \u00e4ndert sich', '$Z|1\\rangle = -|1\\rangle$, $|-1|^2 = 1$. \u00dcbung 3, A17.'],
    falsch: [['Es wird zu $|0\\rangle$', 'Das macht X.'], ['50 % / 50 %', 'Das macht H.'], ['Es wird zu $|-\\rangle$', '$Z$ macht aus $|+\\rangle$ ein $|-\\rangle$, nicht aus $|1\\rangle$.']],
    h: 'Wirkung von $Z$ auf $|1\\rangle$?', z: 'Ein globales oder relatives Vorzeichen allein sieht die Messung in z-Basis nicht.'},
  {f: T`Wie unterscheidet man $${K('+')}$ von $${K('-')}$?`, ok: ['In der x-Basis messen, oder zuerst H und dann in z-Basis messen', '$H|+\\rangle = |0\\rangle$, $H|-\\rangle = |1\\rangle$. Probepr\u00fcfung A2.'],
    falsch: [['Direkt in der z-Basis messen', 'Beide geben 50:50.'], ['Mehrmals in z-Basis messen', 'Auch dann 50:50 f\u00fcr beide.'], ['Gar nicht, sie sind gleich', 'Sie sind orthogonal.']],
    h: 'Welche Basis trennt die beiden zu 100 %?', z: 'Horizontale SGA oder H-Gatter vor der Messung.'},
  {f: 'Was ist der Zusammenhang zwischen 50/50-Strahlteiler und Hadamard-Gatter?', ok: ['Der Strahlteiler wirkt wie H: er erzeugt eine gleichgewichtete \u00dcberlagerung', '\u00dcbung 3, A8. Mach-Zehnder = zwei H hintereinander.'],
    falsch: [['Der Strahlteiler wirkt wie X', 'X tauscht nur die Wege.'], ['Es gibt keinen', 'Siehe Lektion 3.'], ['Der Strahlteiler misst das Photon', 'Er misst nicht, er \u00fcberlagert.']],
    h: 'Was macht H mit $|0\\rangle$?', z: '$H|0\\rangle = \\frac{1}{\\sqrt2}(|0\\rangle + |1\\rangle)$.'},
  {f: 'Klassische Logikgatter wie AND sind nicht umkehrbar. Wie ist das bei Quantengattern?', ok: ['Alle sind umkehrbar, weil sie unit\u00e4r sind', '$U^\\dagger U = 1$, Lektion 3.'],
    falsch: [['Nur H ist umkehrbar', 'Alle unit\u00e4ren sind es.'], ['Keines ist umkehrbar', 'Falsch.'], ['Nur Ein-Qubit-Gatter sind umkehrbar', 'CNOT ist selbstinvers.']],
    h: 'Eigenschaft unit\u00e4rer Matrizen.', z: '$U^{-1} = U^\\dagger$.'}
];
GEN.g_begriff = () => ausListe('gatter', GATTER);

// ---------- Stern-Gerlach ----------
const SPIN = {'+z': [1, 0], '-z': [0, 1], '+x': [S2, S2], '-x': [S2, -S2]};
const skp = (a, b) => a[0] * b[0] + a[1] * b[1];
// kette: [{d: 'z', blk: '-'}, ..., {d: 'x'}]; liefert Anteil am Eingang des letzten SGA und dessen Ausgaenge
function sgaLauf(kette) {
  let v = null, anteil = 1;
  for (let i = 0; i < kette.length - 1; i++) {
    const {d, blk} = kette[i], bleibt = (blk === '-' ? '+' : '-') + d;
    const p = v ? skp(v, SPIN[bleibt]) ** 2 : 0.5;
    anteil *= p; v = SPIN[bleibt];
    if (anteil < 1e-12) return {anteil: 0, plus: 0, minus: 0};
  }
  const d = kette[kette.length - 1].d;
  return {anteil, plus: skp(v, SPIN['+' + d]) ** 2, minus: skp(v, SPIN['-' + d]) ** 2};
}
const sgaText = kette => kette.map((s, i) => (i < kette.length - 1 ? T`SGA$_${s.d}$ $\to$ blockiere $${K((s.blk === '-' ? '-' : '+') + s.d)}$ $\to$ ` : T`SGA$_${s.d}$`)).join('');
const ausgText = (d, w) => (w[0] + w[1] < 1e-9 ? 'Nichts kommt an' : [[w[0], '+'], [w[1], '-']].filter(x => x[0] > 1e-9).map(([p, s]) => T`${zahl(p * 100)} % $${K(s + d)}$`).join(', '));
B.sga = ({kette}) => {
  const r = sgaLauf(kette), d = kette[kette.length - 1].d, w = [r.plus, r.minus];
  const o = (ww, warum, dd = d) => ({text: ausgText(dd, ww), wert: dd === d ? ww : ww.concat([9]), warum});
  const ohneBlock = sgaLauf(kette.map((s, i) => (i === 0 ? s : Object.assign({}, s, {blk: s.blk && (s.blk === '-' ? '+' : '-')}))));
  return sc('sga', {
    frage: sgaText(kette) + '. Ein Elektron mit zuf\u00e4lligem Spin l\u00e4uft durch diese Anordnung. Was ist die Ausgabe des letzten SGA (Anteile der dort ankommenden Elektronen)?',
    ok: o(w, r.anteil < 1e-12 ? 'Hinter der letzten Blende bleibt kein Zustand \u00fcbrig, der durchgelassen wird.' : 'Jede SGA misst neu. Der durchgelassene Zustand ist die Eingabe f\u00fcr die n\u00e4chste SGA.'),
    falsch: [o([1, 0], 'Die SGA davor hat keine z-Information \u00fcbrig gelassen, oder umgekehrt.'), o([0.5, 0.5], 'Nicht jede Folge gibt 50:50, etwa zwei gleich gerichtete SGAs.'),
      o([0, 0], 'Es kommt sehr wohl etwas an.'), o([0, 1], 'Das andere Vorzeichen.'), o([ohneBlock.plus, ohneBlock.minus], 'Die Blenden vertauscht.')],
    hinweis: T`Nach einer SGA mit Blende ist der Spin in deren Richtung festgelegt. In anderer Richtung gilt $${K('+z')} = \tfrac{1}{\sqrt2}(${K('+x')} + ${K('-x')})$, also 50:50.`,
    zw: 'Welcher Zustand verl\u00e4sst die vorletzte SGA?',
    weg: kette.slice(0, -1).map((s, i) => T`Nach SGA ${i + 1}: $${K((s.blk === '-' ? '+' : '-') + s.d)}$.`).concat([r.anteil < 1e-12 ? 'Nichts kommt durch.' : T`Letzte SGA$_${d}$: ${ausgText(d, w)}.`]),
    chk: {orakel: 'sga', kette}, min: 1});
};
const sgaZufall = n => { const k = []; for (let i = 0; i < n; i++) k.push({d: pick(['z', 'x']), blk: pick(['+', '-'])}); delete k[n - 1].blk; return k; };
GEN.s_kette = () => B.sga({kette: sgaZufall(pick([2, 3, 3, 4]))});

B.sgaAnteil = ({kette}) => {
  const r = sgaLauf(kette), d = kette[kette.length - 1].d, a = r.anteil * r.plus;
  if (a < 1e-9) return null;
  const o = (w, warum) => ({text: T`${zahl(w * 100, 3)} %`, wert: w, warum});
  return sc('sga', {
    frage: sgaText(kette) + T`. Welcher Anteil der Elektronen aus der Quelle verl\u00e4sst die letzte SGA am Ausgang $${K('+' + d)}$?`,
    ok: o(a, 'Wahrscheinlichkeiten aller Stufen multiplizieren.'),
    falsch: [o(r.plus, 'Nur die letzte SGA betrachtet.'), o(a * 2, 'Die erste Blende vergessen: Die Quelle verliert dort schon die H\u00e4lfte.'), o(a / 2, 'Eine Blende zu viel gerechnet.'), o(r.anteil, 'Anteil am Eingang der letzten SGA, nicht am Ausgang.'),
      o(a * 4, 'Zwei Blenden vergessen.'), o(0.5, 'Nur die erste SGA betrachtet.'), o(a / 4, 'Zu viele Faktoren.'), o(0.125, 'Geraten: drei Halbierungen.')],
    hinweis: 'Zuf\u00e4lliger Spin: an der ersten SGA 50 % pro Ausgang. Danach jedes Mal neu.',
    zw: T`Anteil vor der letzten SGA: $${zahl(r.anteil, 4)}$`,
    weg: [T`Vor der letzten SGA: $${zahl(r.anteil, 4)}$, dort $P_+ = ${zahl(r.plus, 4)}$.`, T`Zusammen $${zahl(a, 4)}$.`],
    chk: {orakel: 'sgaanteil', kette}, min: 2});
};
GEN.s_anteil = () => B.sgaAnteil({kette: sgaZufall(pick([3, 3, 4]))});

const WINKEL = [[PI / 6, T`\frac{\pi}{6}`], [PI / 8, T`\frac{\pi}{8}`], [PI / 3, T`\frac{\pi}{3}`], [PI / 12, T`\frac{\pi}{12}`], [PI / 5, T`\frac{\pi}{5}`]];
B.winkel = ({i, ziel}) => {
  const [th, tex] = WINKEL[i], v = [Math.cos(th), Math.sin(th)], p = skp(v, SPIN[ziel]) ** 2;
  const o = (w, warum) => ({text: M(zahl(w, 3)), wert: w, warum});
  const gegen = SPIN[ziel[0] === '+' ? '-' + ziel[1] : '+' + ziel[1]];
  return sc('sga', {
    frage: T`Ein Elektron ist im Zustand $\cos(${tex})${K('0')} + \sin(${tex})${K('1')}$. Mit welcher Wahrscheinlichkeit misst man $${K(ziel === '+z' ? '0' : ziel === '-z' ? '1' : ziel[0])}$ ${ziel[1] === 'x' ? '(x-Basis)' : '(z-Basis)'}?`,
    ok: o(p, T`Projektion auf den Zielzustand quadrieren. In der x-Basis: $\langle\pm\vert\psi\rangle = \frac{\cos\theta \pm \sin\theta}{\sqrt2}$.`),
    falsch: [o(Math.sqrt(p), 'Nicht quadriert.'), o(skp(v, gegen) ** 2, 'Den anderen Ausgang berechnet.'),
      o(ziel[1] === 'x' ? Math.cos(th) ** 2 : 0.5, ziel[1] === 'x' ? 'Das ist die Wahrscheinlichkeit in der z-Basis.' : 'Nicht jede \u00dcberlagerung ist 50:50.'), o(Math.cos(th + PI / 4), '$\\cos(\\theta + \\pi/4)$ ohne Quadrat.')],
    hinweis: T`$P = \lvert\langle\text{Ziel}\vert\psi\rangle\rvert^2$. $${K('\pm')} = \frac{1}{\sqrt2}(${K('0')} \pm ${K('1')})$. \u00dcbung 2, A8.`,
    zw: T`$\theta = ${zahl(th * 180 / PI)}^\circ$`,
    weg: [T`Amplitude $${zahl(skp(v, SPIN[ziel]), 4)}$, quadriert $${zahl(p, 4)}$.`],
    chk: {orakel: 'winkel', th, ziel}, min: 2});
};
GEN.s_winkel = () => B.winkel({i: rnd(0, WINKEL.length - 1), ziel: pick(['+z', '-z', '+x', '-x', '-x'])});

// ---------- Strahlteiler und Mach-Zehnder ----------
B.koinz = ({N}) => {
  const p = 1 - 2 ** (1 - N);
  const o = (w, warum) => ({text: T`${zahl(w * 100, 3)} %`, wert: w, warum});
  return sc('mzi', {
    frage: T`${N} Photonen treffen gleichzeitig auf einen 50/50-Strahlteiler mit zwei Detektoren dahinter. Mit welcher Wahrscheinlichkeit klicken beide Detektoren?`,
    ok: o(p, T`Nur die zwei F\u00e4lle \u201ealle oben\u201c und \u201ealle unten\u201c l\u00f6sen nicht beide aus: $1 - 2/2^N$.`),
    falsch: [o(1 - 2 ** (-N), 'Nur einen der zwei Ausnahmef\u00e4lle abgezogen.'), o(2 ** (1 - N), 'Das ist die Gegenwahrscheinlichkeit.'), o(0.5, 'Das gilt nur f\u00fcr zwei Photonen.'), o((N - 1) / N, 'Keine Abz\u00e4hlung, geraten.'), o(2 ** (-N), 'Das ist ein einzelnes Muster.'), o(1, 'Zwei Muster l\u00f6sen nicht beide aus.'), o(0.25, 'Geraten.')],
    hinweis: T`Jedes Photon geht unabh\u00e4ngig zu Detektor 1 oder 2. Es gibt $2^N$ gleich wahrscheinliche Muster. \u00dcbung 2, A2.`,
    zw: T`$2^{${N}} = ${2 ** N}$ Muster, davon 2 ohne Koinzidenz.`,
    weg: [T`$P = \frac{2^{${N}} - 2}{2^{${N}}} = ${zahl(p, 4)}$.`],
    chk: {orakel: 'koinz', N}, min: 1});
};
GEN.m_koinz = () => B.koinz({N: rnd(2, 10)});

B.phase = ({phi}) => {
  const p1 = Math.cos(phi * PI / 360) ** 2;
  const o = (w, warum) => ({text: T`$P(D_1) = ${zahl(w * 100, 3)}\,\%$`, wert: w, warum});
  return sc('mzi', {
    frage: T`Mach-Zehnder wie in der Vorlesung: ohne Phasenschieber klickt immer $D_1$. Nun wird in einen Arm eine Phase $\varphi = ${phi}^\circ$ eingef\u00fcgt. Mit welcher Wahrscheinlichkeit klickt $D_1$?`,
    ok: o(p1, T`$H\,\mathrm{diag}(1, e^{i\varphi})\,H${K('0')}$ ergibt $P(D_1) = \cos^2(\varphi/2)$.`),
    falsch: [o(1 - p1, T`Das ist $P(D_2) = \sin^2(\varphi/2)$.`), o(Math.cos(phi * PI / 180) ** 2, T`Halber Winkel vergessen: $\cos^2\varphi$.`), o(Math.abs(Math.cos(phi * PI / 360)), 'Nicht quadriert.'), o(0.5, 'Eine Phase blockiert keinen Weg, also nicht automatisch 50:50.'), o(Math.sin(phi * PI / 180) ** 2, 'Sinus des vollen Winkels.'), o(1, 'Die Phase wirkt sehr wohl.'), o(p1 / 2, 'Halbiert, als w\u00e4re ein Arm blockiert.')],
    hinweis: T`Die Phase verschiebt die Interferenz. $\varphi = 0$: alles bei $D_1$, $\varphi = 180^\circ$: alles bei $D_2$.`,
    zw: T`$\cos^2(${phi / 2}^\circ) = \ ?$`,
    weg: [T`$P(D_1) = \cos^2(${zahl(phi / 2)}^\circ) = ${zahl(p1, 4)}$, $P(D_2) = ${zahl(1 - p1, 4)}$.`],
    chk: {orakel: 'phase', phi}, min: 2});
};
GEN.m_phase = () => B.phase({phi: pick([30, 45, 60, 90, 120, 135, 150])});

B.teiler = ({R1, R2}) => {
  const T1 = 1 - R1, T2 = 1 - R2, p = (Math.sqrt(R1 * R2) + Math.sqrt(T1 * T2)) ** 2;
  const o = (w, warum) => ({text: M(zahl(w, 3)), wert: w, warum});
  return sc('mzi', {
    frage: T`Ein Strahlteiler mit Reflexion $R$ hat die Matrix $M_R = \begin{pmatrix}\sqrt{R} & \sqrt{1-R}\\ \sqrt{1-R} & -\sqrt{R}\end{pmatrix}$ (\u00dcbung 2, A3). Ein Photon in $${K('0')}$ l\u00e4uft durch $M_{${zahl(R1)}}$ und dann durch $M_{${zahl(R2)}}$. Wie gross ist $P(${K('0')})$ am Ende?`,
    ok: o(p, T`$M_{R_2}M_{R_1}${K('0')}$: Amplitude von $${K('0')}$ ist $\sqrt{R_1R_2} + \sqrt{T_1T_2}$.`),
    falsch: [o(R1 * R2 + T1 * T2, 'Wahrscheinlichkeiten addiert statt Amplituden: Interferenz vergessen.'), o((Math.sqrt(R1 * R2) - Math.sqrt(T1 * T2)) ** 2, 'Vorzeichen in der Matrix falsch.'), o(R1 * R2, 'Nur einen Weg gerechnet.'), o(1 - p, T`Das ist $P(${K('1')})$.`)],
    hinweis: 'Zuerst $M_{R_1}|0\\rangle = (\\sqrt{R_1}, \\sqrt{T_1})$, dann zweite Matrix anwenden. Amplituden addieren, dann quadrieren.',
    zw: T`$M_{${zahl(R1)}}${K('0')} = (${zahl(Math.sqrt(R1), 4)},\ ${zahl(Math.sqrt(T1), 4)})$`,
    weg: [T`Amplitude: $${zahl(Math.sqrt(R1 * R2), 4)} + ${zahl(Math.sqrt(T1 * T2), 4)} = ${zahl(Math.sqrt(p), 4)}$.`, T`$P = ${zahl(p, 4)}$. Bei $R_1 = R_2$ immer 1: Die Matrix ist ihr eigenes Inverses.`],
    chk: {orakel: 'teiler', R1, R2}, min: 2});
};
GEN.m_teiler = () => { const R1 = pick([0.3, 0.5, 0.2, 0.4]); let R2 = pick([0.5, 0.7, 0.3, 0.8, 0.6]); if (R2 === R1) R2 = 0.9; return B.teiler({R1, R2}); };

const MZI = [
  {f: 'Mach-Zehnder, beide Wege offen, einzelnes Photon. Was passiert?', ok: ['Immer derselbe Detektor (in der Vorlesung $D_1$)', 'Konstruktive Interferenz an einem Ausgang, destruktive am anderen.'],
    falsch: [['$D_1$ oder $D_2$ je 50 %', 'So w\u00e4re es ohne zweiten Strahlteiler.'], ['Beide gleichzeitig', 'Ein Photon l\u00f6st nur einen Detektor aus.'], ['Keiner', 'Das Photon geht nicht verloren.']],
    h: 'Der zweite Strahlteiler ist ein zweites H.', z: '$HH|0\\rangle = |0\\rangle$.'},
  {f: 'Mach-Zehnder, ein Arm wird blockiert. Was zeigen die Detektoren?', ok: ['Beide gleich wahrscheinlich, die H\u00e4lfte der Photonen wird absorbiert', 'Keine Interferenz mehr, das Photon kommt sicher aus einem Arm. Test 1, A12b.'],
    falsch: [['Weiterhin immer $D_1$', 'Ohne zweiten Weg keine Interferenz.'], ['Immer der dunkle Detektor', 'Er klickt nur in 25 % aller F\u00e4lle.'], ['Keiner mehr', 'Der offene Arm liefert weiter Photonen.']],
    h: 'Gibt es noch zwei Wege, die interferieren?', z: 'Nur ein Weg: zweiter Strahlteiler teilt 50:50.'},
  {f: 'Mach-Zehnder, in einem Arm eine Phasenverschiebung von $\\pi$. Was passiert?', ok: ['Der andere Detektor klickt zu 100 %', 'Die Interferenz kehrt sich um. Test 1, A12c.'],
    falsch: [['Nichts \u00e4ndert sich', 'Die Phase ist genau, was das Interferometer misst.'], ['50:50', 'Das w\u00e4re $\\pi/2$.'], ['Kein Photon kommt an', 'Phase absorbiert nicht.']],
    h: '$Z$ zwischen zwei $H$.', z: '$HZH = X$.'},
  {f: 'Mach-Zehnder mit Welcher-Weg-Messung (ein Detektor im Arm, \u201eAugapfel\u201c). Was zeigen $D_1$ und $D_2$?', ok: ['Je 50 %, die Interferenz ist weg', 'Die Messung kollabiert die \u00dcberlagerung. \u00dcbung 2, A5.'],
    falsch: [['Weiterhin 100 % $D_1$', 'Information \u00fcber den Weg zerst\u00f6rt die Interferenz.'], ['Nur noch $D_2$', 'Kein Grund daf\u00fcr.'], ['Keiner', 'Die Photonen kommen weiterhin an.']],
    h: 'Was passiert mit einer Superposition bei einer Messung?', z: 'Kollaps auf einen Weg, danach 50:50 am zweiten Strahlteiler.'},
  {f: 'Was belegt eine niedrige Koinzidenzrate zweier Detektoren hinter einem Strahlteiler bei $t = 0$ (\u00dcbung 2, A4)?', ok: ['Licht verh\u00e4lt sich hier wie ein Teilchen, ein Photon geht nur zu einem Detektor', 'Eine klassische Welle w\u00fcrde beide gleichzeitig treffen.'],
    falsch: [['Licht ist eine Welle', 'Dann g\u00e4be es viele Koinzidenzen.'], ['Die Detektoren sind defekt', 'Die Peaks bei $t \\neq 0$ zeigen, dass sie funktionieren.'], ['Das Photon wird geteilt', 'Dann klicken beide.']],
    h: 'Was macht ein unteilbares Photon am Strahlteiler?', z: 'Peaks bei $t \\neq 0$ kommen von Photonen aus verschiedenen Pulsen.'}
];
GEN.m_begriff = () => ausListe('mzi', MZI);

// ---------- BB84 und One-Time-Pad ----------
B.eve = ({art, n, N}) => {
  const A = {
    ein: {f: T`Alice und Bob vergleichen nur ihre Basen. Eve misst jedes Photon in einer zuf\u00e4lligen Basis. Mit welcher Wahrscheinlichkeit kennt Eve ein einzelnes Schl\u00fcsselbit richtig?`, w: 0.75,
      falsch: [[0.5, 'Nur die richtige Basis gez\u00e4hlt, ohne den Zufallstreffer bei falscher Basis.'], [0.25, 'Das ist die Fehlerwahrscheinlichkeit, die Eve bei Bob verursacht.'], [1, 'Eve kennt die Basis bei der Messung nicht.']],
      weg: [T`$P = \frac12\cdot1 + \frac12\cdot\frac12 = \frac34$.`]},
    alle: {f: T`Mit welcher Wahrscheinlichkeit err\u00e4t Eve einen ${n}-Bit-Schl\u00fcssel vollst\u00e4ndig richtig?`, w: 0.75 ** n,
      falsch: [[0.5 ** n, 'Mit $\\frac12$ pro Bit gerechnet.'], [0.75 * n / n ** 2, 'Durch die Bitzahl geteilt statt potenziert.'], [1 - 0.75 ** n, 'Gegenwahrscheinlichkeit.'], [0.25 ** n, 'Fehlerwahrscheinlichkeit potenziert.']],
      weg: [T`Unabh\u00e4ngige Bits: $\left(\frac34\right)^{${n}} = ${zahl(0.75 ** n, 3)}$.`]},
    entdeckt: {f: T`Eve h\u00f6rt jedes Bit ab (messen und neu senden). Alice und Bob vergleichen ${n} Schl\u00fcsselbits. Mit welcher Wahrscheinlichkeit entdecken sie Eve?`, w: 1 - 0.75 ** n,
      falsch: [[0.75 ** n, 'Das ist die Wahrscheinlichkeit, dass Eve unentdeckt bleibt.'], [1 - 0.5 ** n, 'Mit $\\frac12$ Fehler pro Bit gerechnet. Fehler entstehen nur bei falscher Basis von Eve und dann zu 50 %.'], [0.25 * n > 1 ? 0.999 : 0.25 * n, 'Wahrscheinlichkeiten addiert statt Gegenereignis.'], [0.25, 'Nur ein Bit betrachtet.']],
      weg: [T`Pro Bit fehlerfrei mit $\frac34$. Alle ${n} unauff\u00e4llig: $\left(\frac34\right)^{${n}} = ${zahl(0.75 ** n, 3)}$.`, T`Entdeckt: $1 - ${zahl(0.75 ** n, 3)} = ${zahl(1 - 0.75 ** n, 3)}$.`]},
    laenge: {f: T`Alice und Bob tauschen ${zahl(N)} Bits mit BB84 aus. Wie lang wird ihr Schl\u00fcssel ungef\u00e4hr (vor der Kontrolle)?`, w: N / 2,
      falsch: [[N, 'Bits mit verschiedener Basis werden verworfen.'], [N / 4, 'Nur ein Viertel w\u00e4re es, wenn es vier Basen g\u00e4be.'], [0.75 * N, '$\\frac34$ ist Eves Trefferquote, nicht die Schl\u00fcssell\u00e4nge.']],
      weg: [T`Die Basen stimmen in etwa der H\u00e4lfte der F\u00e4lle \u00fcberein: $${zahl(N / 2)}$ Bits.`]}
  }[art];
  const fm = w => (art === 'laenge' ? zahl(w) : w < 0.01 ? zahl(w, 3) : T`${zahl(w * 100, 3)}\,\%`);
  return sc('bb84', {frage: A.f, ok: {text: M(fm(A.w)), wert: A.w, warum: 'BB84, \u00dcbung 3, A1 bis A6.'},
    falsch: A.falsch.map(([w, warum]) => ({text: M(fm(w)), wert: w, warum})),
    tol: 0.001, hinweis: T`Eve w\u00e4hlt die Basis zuf\u00e4llig: zu 50 % richtig (Bit sicher), zu 50 % falsch (Bit zu 50 % richtig).`,
    zw: T`$P(\text{Bit richtig}) = \frac12 + \frac12\cdot\frac12$`, weg: A.weg, chk: {orakel: 'eve', art, n, N, tol: 0.001}, min: 1});
};
GEN.b_eve = () => B.eve({art: pick(['ein', 'alle', 'entdeckt', 'laenge']), n: pick([5, 10, 15, 20]), N: pick([1000, 10000, 1e6])});

const bitsZ = n => { let s = ''; for (let i = 0; i < n; i++) s += zufall() < 0.5 ? '0' : '1'; return s; };
const op2 = (a, b, f) => a.split('').map((x, i) => String(f(+x, +b[i]))).join('');
B.otp = ({m, k}) => {
  const c = op2(m, k, (x, y) => x ^ y);
  const o = (w, warum) => ({text: T`$${w}$`, wert: w, warum});
  const plus = (parseInt(m, 2) + parseInt(k, 2)).toString(2).slice(-m.length).padStart(m.length, '0');
  return sc('bb84', {
    frage: T`One-Time-Pad: Nachricht $${m}$, Schl\u00fcssel $${k}$. Wie lautet der verschl\u00fcsselte Text?`,
    ok: o(c, 'Bitweise addieren ohne \u00dcbertrag, also XOR.'),
    falsch: [o(op2(m, k, (x, y) => x & y), 'UND statt XOR.'), o(op2(m, k, (x, y) => x | y), 'ODER statt XOR: $1 + 1$ muss 0 geben.'), o(plus, 'Bin\u00e4r addiert mit \u00dcbertrag.'), o(op2(m, k, (x, y) => 1 - (x ^ y)), 'XNOR, alles invertiert.'), o(k, 'Das ist nur der Schl\u00fcssel.'), o(m, 'Das ist die Nachricht selbst.'), o(c.split('').reverse().join(''), 'Bitreihenfolge umgedreht.')],
    hinweis: T`$0 + 0 = 0$, $0 + 1 = 1 + 0 = 1$, $1 + 1 = 0$. Beispiel Lektion 2: $0110 + 1101 = 1011$.`,
    zw: T`Erstes Bit: $${m[0]} \oplus ${k[0]} = ${c[0]}$`,
    weg: [T`$${m} \oplus ${k} = ${c}$.`, T`Bob rechnet $${c} \oplus ${k} = ${m}$ und hat die Nachricht wieder.`],
    chk: {orakel: 'xor', m, k}, min: 1});
};
GEN.b_otp = () => { const n = pick([4, 5, 6, 8]); return B.otp({m: bitsZ(n), k: bitsZ(n)}); };

B.tab = ({ab, bb}) => {
  const n = ab.length, pos = s => s.join(', ') || 'keine';
  const gleich = [], ungleich = [];
  for (let i = 0; i < n; i++) (ab[i] === bb[i] ? gleich : ungleich).push(i + 1);
  if (!gleich.length || !ungleich.length) return null;
  const o = (w, warum) => ({text: T`Positionen ${pos(w)}`, wert: w.join(','), warum});
  return sc('bb84', {
    frage: T`BB84. Alice-Basen: ${ab.map(x => '$' + x + '$').join(' ')}. Bob-Basen: ${bb.map(x => '$' + x + '$').join(' ')}. Welche Positionen behalten sie nach dem Basisvergleich f\u00fcr den Schl\u00fcssel?`,
    ok: o(gleich, 'Gleiche Basis: Bob misst sicher Alices Bit.'),
    falsch: [o(ungleich, 'Umgekehrt: Bei verschiedener Basis ist Bobs Ergebnis Zufall.'), o(gleich.concat(ungleich).sort((a, b) => a - b), 'Alle behalten geht nicht, die H\u00e4lfte ist Zufall.'),
      o(gleich.filter(x => ab[x - 1] === 'z'), 'Auch die x-Basis liefert Schl\u00fcsselbits, wenn beide sie w\u00e4hlen.'), o(gleich.filter(x => ab[x - 1] === 'x'), 'Auch die z-Basis z\u00e4hlt.')],
    hinweis: 'Ver\u00f6ffentlicht werden nur die Basen, nicht die Bits. Test 1, A11.',
    zw: 'Spalte f\u00fcr Spalte: gleiche Basis?',
    weg: [T`Gleiche Basis an den Positionen ${pos(gleich)}. Dort hat Bob dasselbe Bit wie Alice (ohne Eve).`],
    chk: {orakel: 'tab', ab, bb}, min: 1});
};
GEN.b_tab = () => { const n = pick([4, 5, 6]), ab = [], bb = []; for (let i = 0; i < n; i++) { ab.push(pick(['z', 'x'])); bb.push(pick(['z', 'x'])); } return B.tab({ab, bb}); };

const BB84 = [
  {f: 'Warum darf Eve den \u00f6ffentlichen Basisvergleich mith\u00f6ren?', ok: ['Die Basen verraten nichts \u00fcber die Bitwerte', 'Lektion 2, BB84-Abh\u00f6rangriff.'],
    falsch: [['Darf sie nicht, dann ist alles unsicher', 'Der Vergleich ist ungef\u00e4hrlich.'], ['Weil sie die Bits ohnehin kennt', 'Sie kennt sie nicht.'], ['Weil die Basen verschl\u00fcsselt sind', 'Sie werden offen verglichen.']],
    h: 'Was wird \u00f6ffentlich gesagt, was nicht?', z: 'Nur z oder x pro Position.'},
  {f: 'Wie verr\u00e4t sich Eve bei BB84?', ok: ['Misst sie in der falschen Basis, \u00e4ndert sie den Zustand. Bob hat dann bei gleicher Basis wie Alice zu 25 % ein anderes Bit', 'Vergleich einer Stichprobe deckt Fehler auf.'],
    falsch: [['Gar nicht', 'Messen ver\u00e4ndert Quantenzust\u00e4nde.'], ['Ihre Messung l\u00f6scht das Photon immer', 'Sie sendet neu.'], ['Durch eine l\u00e4ngere Laufzeit', 'Darauf beruht BB84 nicht.']],
    h: 'Was macht eine Messung in falscher Basis?', z: '$|0\\rangle$ in x-Basis gemessen ergibt $|\\pm\\rangle$, dann bei Bob 50:50.'},
  {f: 'K\u00f6nnte Eve mit einer Klonmaschine BB84 knacken?', ok: ['Ja, sie kopiert, wartet den Basisvergleich ab und misst dann richtig. Das No-Cloning-Theorem verbietet das', '\u00dcbung 3, A7.'],
    falsch: [['Nein, Klonen hilft nicht', 'Doch, sie k\u00f6nnte in der richtigen Basis messen.'], ['Ja, und das ist heute schon m\u00f6glich', 'No-Cloning verbietet es.'], ['Nur bei Elektronen, nicht bei Photonen', 'Gilt f\u00fcr alle Quantenzust\u00e4nde.']],
    h: 'Was w\u00fcrde Eve mit einer Kopie gewinnen?', z: 'Sie k\u00f6nnte die Basis abwarten.'},
  {f: 'Kann Eve ein One-Time-Pad knacken, indem sie alle Schl\u00fcssel durchprobiert?', ok: ['Nein, jeder Klartext gleicher L\u00e4nge ist m\u00f6glich', '\u00dcbung 3, A4.'],
    falsch: [['Ja, mit genug Rechenzeit', 'Viele Schl\u00fcssel ergeben sinnvolle Texte.'], ['Ja, mit Shor', 'Shor bricht RSA, nicht das One-Time-Pad.'], ['Nur bei kurzen Nachrichten', 'Auch dann nicht eindeutig.']],
    h: 'Was ergibt ein falscher Schl\u00fcssel?', z: 'Einen anderen, ebenso plausiblen Text.'}
];
GEN.b_begriff = () => ausListe('bb84', BB84);

// ---------- CNOT und Schaltkreise ----------
// Schritte: Liste von {q0: 'H', q1: 'X'} oder {cnot: [c, t]}
function kreisLauf(schritte) {
  let v = [1, 0, 0, 0];
  for (const s of schritte) {
    if (s.cnot) v = cnot(v, s.cnot[0], s.cnot[1]);
    else for (const q of [0, 1]) if (s['q' + q]) v = gate1(v, s['q' + q], q);
  }
  return r9(v);
}
const tausch = v => [v[0], v[2], v[1], v[3]];
const kreisText = schritte => schritte.map(s => (s.cnot ? T`CNOT (Kontrolle q[${s.cnot[0]}], Ziel q[${s.cnot[1]}])` : [0, 1].filter(q => s['q' + q]).map(q => `${s['q' + q]} auf q[${q}]`).join(', '))).join(T` $\to$ `);
B.kreis = ({schritte}) => {
  const v = kreisLauf(schritte), ohne = kreisLauf(schritte.filter(s => !s.cnot));
  const umk = kreisLauf(schritte.map(s => (s.cnot ? {cnot: [s.cnot[1], s.cnot[0]]} : s)));
  const o = (w, warum) => ({text: '$' + zustand(w) + '$', wert: w, warum});
  const q = {thema: 'cnot',
    frage: T`Schaltkreis ab $${K('00')}$: ${kreisText(schritte)}. Welcher Zustand $${K('q[1]\\,q[0]')}$ (IBM-Reihenfolge) entsteht?`,
    ok: o(v, 'Gatter in der gezeichneten Reihenfolge anwenden. CNOT flippt das Ziel, wo die Kontrolle 1 ist.'),
    falsch: [o(tausch(v), T`Bitreihenfolge vertauscht: Bei IBM steht q[0] rechts im Ket.`), o(ohne, 'Das CNOT vergessen.'), o(umk, 'Kontrolle und Ziel vertauscht.'), o(v.map((x, i) => (i === 3 ? -x : x)), T`Vorzeichen bei $${K('11')}$ falsch.`), o(v.map(Math.abs), 'Minuszeichen verloren.'),
      ...[[1, 0, 0, 0], [0, 0, 0, 1], [S2, 0, 0, S2], [0, S2, S2, 0], [0.5, 0.5, 0.5, 0.5], [0, 1, 0, 0], [0, 0, 1, 0], [S2, S2, 0, 0], [S2, 0, S2, 0]].map(w => o(w, 'Ein Gatter falsch angewendet.'))],
    hinweis: T`Startzustand $${K('00')}$. $H${K('0')} = ${K('+')}$, $X${K('0')} = ${K('1')}$. CNOT: $${K('q_1 q_0')} \to ${K('q_1\\oplus q_0,\\ q_0')}$ bei Kontrolle q[0].`,
    zw: 'Zustand direkt vor dem CNOT aufschreiben.',
    weg: [T`Ergebnis: $${zustand(v)}$.`], chk: {orakel: 'kreis', schritte}, min: 2};
  const it = sc(q.thema, q);
  if (it) it.svg = svgKreis(schritte);
  return it;
};
const KREISE = () => {
  const vor0 = pick(['H', 'H', 'X', '']), vor1 = pick(['', 'X', 'H', '']);
  const s = [];
  if (vor0 || vor1) s.push(Object.assign({}, vor0 ? {q0: vor0} : {}, vor1 ? {q1: vor1} : {}));
  if (zufall() < 0.3) s.push(pick([{q1: 'X'}, {q0: 'Z'}, {q1: 'H'}]));
  s.push({cnot: zufall() < 0.75 ? [0, 1] : [1, 0]});
  if (zufall() < 0.35) s.push(pick([{q0: 'H'}, {q0: 'H', q1: 'H'}, {q1: 'X'}]));
  return s;
};
GEN.c_kreis = () => B.kreis({schritte: KREISE()});

const BELL = [[[{q0: 'H'}, {cnot: [0, 1]}], 'H auf q[0]'], [[{q0: 'X'}, {q0: 'H'}, {cnot: [0, 1]}], 'X, dann H auf q[0]'],
  [[{q0: 'H', q1: 'X'}, {cnot: [0, 1]}], 'H auf q[0], X auf q[1]'], [[{q0: 'X', q1: 'X'}, {q0: 'H'}, {cnot: [0, 1]}], 'X auf beide, dann H auf q[0]']];
B.bell = ({i}) => {
  const ziel = kreisLauf(BELL[i][0]);
  const o = (k, warum) => ({text: BELL[k][1] + ', dann CNOT (Kontrolle q[0])', wert: kreisLauf(BELL[k][0]), warum});
  return sc('cnot', {
    frage: T`Welche Schaltung erzeugt aus $${K('00')}$ den Bell-Zustand $${zustand(ziel)}$ (Reihenfolge $${K('q[1]\\,q[0]')}$)?`,
    ok: o(i, 'H erzeugt die \u00dcberlagerung, X vor H setzt das Minus, X auf das Ziel tauscht 00/11 gegen 01/10.'),
    falsch: [0, 1, 2, 3].filter(k => k !== i).map(k => o(k, T`Erzeugt $${zustand(kreisLauf(BELL[k][0]))}$.`)),
    hinweis: T`$H${K('1')} = ${K('-')}$ bringt das Minus, $X$ auf q[1] macht aus $${K('00')}$ und $${K('11')}$ die Kets $${K('10')}$ und $${K('01')}$.`,
    zw: 'Rechne jede Option kurz durch.',
    weg: [T`${BELL[i][1]}, CNOT: $${zustand(ziel)}$.`], chk: {orakel: 'kreis', schritte: BELL[i][0]}, min: 2});
};
GEN.c_bell = () => B.bell({i: rnd(0, 3)});

const CNOT = [
  {f: 'Was macht ein CNOT, wenn die Kontrolle in $\\frac{1}{\\sqrt2}(|0\\rangle + |1\\rangle)$ und das Ziel in $|0\\rangle$ ist?', ok: ['Es erzeugt den verschr\u00e4nkten Zustand $\\frac{1}{\\sqrt2}(|00\\rangle + |11\\rangle)$', 'Lektion 3, Anwendung auf Superposition.'],
    falsch: [['Nichts, die Kontrolle ist ja nicht 1', 'Sie ist zur H\u00e4lfte 1.'], ['Es misst die Kontrolle', 'CNOT ist unit\u00e4r, keine Messung.'], ['Es erzeugt $|+\\rangle|1\\rangle$', 'Kein Produktzustand.']],
    h: 'Linear: auf jeden Term einzeln wirken.', z: '$|00\\rangle \\to |00\\rangle$, $|10\\rangle \\to |11\\rangle$ (Kontrolle links).'},
  {f: 'K\u00f6nnen Alice und Bob mit einem verschr\u00e4nkten Paar schneller als Licht kommunizieren?', ok: ['Nein, beide sehen nur korrelierten Zufall', '\u00dcbung 3, A29.'],
    falsch: [['Ja, Alices Messung \u00e4ndert Bobs Qubit sofort', 'Sie kann das Ergebnis nicht w\u00e4hlen.'], ['Ja, mit Teleportation', 'Die braucht zwei klassische Bits.'], ['Nur bei kurzen Distanzen', 'Gilt immer.']],
    h: 'Kann Alice beeinflussen, was sie misst?', z: 'Erst der klassische Vergleich zeigt die Korrelation.'},
  {f: 'Was hat das Bellsche Theorem gezeigt?', ok: ['Die Korrelation verschr\u00e4nkter Teilchen ist st\u00e4rker als mit verborgenen Variablen m\u00f6glich', 'Lektion 3, L\u00fccken seit 2016 geschlossen.'],
    falsch: [['Verschr\u00e4nkung ist ein Messfehler', 'Nein.'], ['Es gibt verborgene Variablen', 'Das Gegenteil.'], ['Information reist schneller als Licht', 'Es wird keine Information \u00fcbertragen.']],
    h: 'Klassische Erkl\u00e4rung m\u00f6glich?', z: 'Nein, Verschr\u00e4nkung ist rein quantenmechanisch.'},
  {f: 'Wie entstehen verschr\u00e4nkte Photonenpaare im Labor?', ok: ['Spontane parametrische Abw\u00e4rtskonversion in einem nichtlinearen Kristall', 'Lektion 3.'],
    falsch: [['Mit einem 50/50-Strahlteiler aus einem Photon', 'Gibt Superposition eines Photons, kein Paar.'], ['Durch Erhitzen', 'Nein.'], ['Mit einer Stern-Gerlach-Apparatur', 'Die misst Spins.']],
    h: 'Ein Pumpphoton zerf\u00e4llt in zwei.', z: 'BBO-Kristall, auch beim Ghost Imaging.'}
];
GEN.c_begriff = () => ausListe('cnot', CNOT);

// ---------- Deutsch-Jozsa ----------
const FTAB = {f1: [0, 0], f2: [0, 1], f3: [1, 0], f4: [1, 1]};
// Register |x y>, x links (Bit 1), y rechts (Bit 0); U_f |x,y> = |x, y xor f(x)>
function djLauf(f, start) {
  let v = [0, 0, 0, 0]; v[parseInt(start, 2)] = 1;
  v = gate1(gate1(v, 'H', 1), 'H', 0);
  const w = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) { const x = i >> 1, y = i & 1; w[(x << 1) | (y ^ f[x])] += v[i]; }
  v = gate1(w, 'H', 1);
  return v[2] ** 2 + v[3] ** 2;
}
B.dj = ({f, start}) => {
  const F = FTAB[f], p1 = djLauf(F, start), x = p1 > 0.5 ? 1 : 0, konst = F[0] === F[1];
  const o = (xx, kk, warum) => ({text: T`$x = ${xx}$, also ${kk ? 'konstant' : 'balanciert'}`, wert: [xx, kk ? 1 : 0], warum});
  return sc('dj', {
    frage: T`Deutsch-Algorithmus mit $f(0) = ${F[0]}$, $f(1) = ${F[1]}$, Startzustand $${K('xy')} = ${K(start)}$, dann $H\otimes H$, $U_f$, $H$ auf $x$. Was misst man am ersten Qubit, und was folgt?`,
    ok: o(x, konst, start === '01' ? 'Vorlesung: $x = 0$ heisst konstant, $x = 1$ balanciert.' : 'Mit $|11\\rangle$ ist die Zuordnung umgekehrt, \u00dcbung 5, A5.'),
    falsch: [o(1 - x, konst, 'Zuordnung vertauscht.'), o(x, !konst, T`$f$ falsch eingeordnet: konstant heisst $f(0) = f(1)$.`), o(1 - x, !konst, 'Beides vertauscht.')],
    hinweis: T`Nach dem Orakel: $\tfrac{1}{\sqrt2}\left((-1)^{f(0)}${K('0')} + (-1)^{f(1)}${K('1')}\right)${K('-')}$. Bei Start $${K('1')}$ im ersten Qubit kommt ein Minus vor $${K('1')}$ dazu.`,
    zw: T`$f(0) \oplus f(1) = ${F[0] ^ F[1]}$`,
    weg: [T`$f(0) \oplus f(1) = ${F[0] ^ F[1]}$: ${konst ? 'konstant' : 'balanciert'}.`, T`Start $${K(start)}$: man misst $x = ${x}$ mit Sicherheit.`],
    chk: {orakel: 'dj', f: F, start}, min: 2});
};
GEN.d_dj = () => B.dj({f: pick(Object.keys(FTAB)), start: pick(['01', '01', '11'])});

B.djklass = ({n}) => {
  const w = 2 ** (n - 1) + 1;
  const o = (x, warum) => ({text: T`${x} Auswertungen`, wert: x, warum});
  return sc('dj', {
    frage: T`Eine Funktion $f:\{0,1\}^{${n}} \to \{0,1\}$ ist sicher konstant oder balanciert. Wie viele Auswertungen braucht ein klassischer Rechner im schlechtesten Fall mindestens, um sicher zu entscheiden? (Quantenrechner: 1)`,
    ok: o(w, T`Nach $2^{n-1}$ gleichen Werten ist noch beides m\u00f6glich, der n\u00e4chste entscheidet.`),
    falsch: [o(2 ** n, T`Alle auswerten geht, aber die H\u00e4lfte plus eins reicht. \u00dcbung 4, A7 nennt die einfachste Methode mit $2^n$.`), o(2 ** (n - 1), 'Eins zu wenig: Bei lauter gleichen Werten ist noch beides m\u00f6glich.'), o(n, 'Anzahl Bits statt Anzahl Eing\u00e4nge.'), o(2, 'Das reicht nur bei einem Bit.'), o(2 ** n - 1, 'Alle bis auf einen: zu viele.'), o(1, 'Das schafft nur der Quantenrechner.')],
    hinweis: T`Es gibt $2^{${n}} = ${2 ** n}$ Eing\u00e4nge. Balanciert heisst: genau die H\u00e4lfte liefert 1.`,
    zw: T`$2^{${n - 1}} + 1$`,
    weg: [T`$2^{${n - 1}} + 1 = ${w}$.`],
    chk: {orakel: 'djklass', n}, min: 1});
};
GEN.d_klass = () => B.djklass({n: rnd(2, 6)});

const DJ = [
  {f: 'Was nutzt der Deutsch-Jozsa-Algorithmus, um mit einer Abfrage auszukommen?', ok: ['Superposition aller Eing\u00e4nge und Interferenz am Ende', 'Lektion 4 und \u00dcbung 4, A6.'],
    falsch: [['Verschr\u00e4nkung mit einem zweiten Rechner', 'Nein.'], ['Viele Messungen hintereinander', 'Eine einzige Messung reicht.'], ['Einen schnelleren Takt', 'Kein Taktvorteil.']],
    h: 'Was macht der zweite Strahlteiler bzw. das letzte H?', z: 'Interferenz macht eine globale Eigenschaft sichtbar.'},
  {f: 'Mach-Zehnder als Deutsch-Algorithmus (\u00dcbung 4): Glas mit Phase $\\pi$ in einem Weg. Wann klickt Detektor 2?', ok: ['Wenn die Funktion balanciert ist (Glas in genau einem Weg)', '\u00dcbung 4, A5.'],
    falsch: [['Wenn die Funktion konstant ist', 'Dann Detektor 1.'], ['Immer 50:50', 'Interferenz bleibt.'], ['Nie', 'Bei balanciert immer.']],
    h: 'Gleiche Phase in beiden Wegen \u00e4ndert die Interferenz nicht.', z: 'Nur eine Phasen-Differenz z\u00e4hlt.'},
  {f: 'Was bedeutet Quanten\u00fcberlegenheit (Google 2019)?', ok: ['Ein Quantenrechner l\u00f6st eine Aufgabe, die klassisch praktisch nicht l\u00f6sbar ist, auch ohne praktischen Nutzen', 'Lektion 4: 53 Qubits, 200 s.'],
    falsch: [['Quantenrechner sind in allem schneller', 'Nur bei bestimmten Problemen.'], ['Quantennutzen f\u00fcr die Industrie', 'Das ist ein anderer Meilenstein.'], ['RSA ist gebrochen', 'Daf\u00fcr fehlen noch viele fehlerkorrigierte Qubits.']],
    h: '\u00dcberlegenheit oder Nutzen?', z: 'IBM hielt dagegen: 2.5 Tage klassisch.'},
  {f: 'Ein Register aus $n$ Qubits kann eine Superposition von $2^n$ Zust\u00e4nden halten. Kann man damit $2^n$ Zahlen speichern und auslesen?', ok: ['Nein, eine Messung liefert nur einen Basiszustand', 'Lektion 4.'],
    falsch: [['Ja, das ist der Quantenvorteil', 'Auslesen geht nicht.'], ['Ja, mit mehreren Messungen am selben Register', 'Nach der ersten Messung ist es kollabiert.'], ['Nur bei $n \\leq 46$', 'Die 46 betreffen die klassische Simulation.']],
    h: 'Was liefert die Messung?', z: 'Nutzen nur durch Algorithmen mit Interferenz.'}
];
GEN.d_begriff = () => ausListe('dj', DJ);

// ---------- Teleportation und Superdense Coding ----------
const KORR = {I: 'nichts', Z: '$Z$', X: '$X$', ZX: '$X$, dann $Z$'};
B.tele = ({m}) => {
  const k = {'00': 'I', '10': 'Z', '01': 'X', '11': 'ZX'}[m];
  const o = (x, warum) => ({text: KORR[x], wert: x, warum});
  return sc('tele', {
    frage: T`Teleportation: Alice wendet CNOT (Kontrolle Qubit 1) und H auf Qubit 1 an und misst ihre Qubits 1 und 2 mit dem Ergebnis $${m}$. Was muss Bob auf Qubit 3 anwenden?`,
    ok: o(k, 'Bit von Qubit 2 entscheidet \u00fcber X, Bit von Qubit 1 \u00fcber Z. Lektion 5.'),
    falsch: Object.keys(KORR).filter(x => x !== k).map(x => o(x, x === 'I' ? 'Nur bei 00 hat Bob den Zustand schon.' : 'Bitzuordnung vertauscht: Qubit 2 steuert X, Qubit 1 steuert Z.')),
    hinweis: T`Bob hat $X^{m_2}Z^{m_1}\lvert\psi\rangle$. Er macht das r\u00fcckg\u00e4ngig: erst $X$ (falls $m_2 = 1$), dann $Z$ (falls $m_1 = 1$).`,
    zw: T`$m_1 = ${m[0]}$, $m_2 = ${m[1]}$`,
    weg: [T`00: nichts, 10: Z, 01: X, 11: X dann Z.`, T`Bei $${m}$: ${KORR[k]}.`],
    chk: {orakel: 'tele', m}, min: 1});
};
GEN.t_tele = () => B.tele({m: pick(['00', '10', '01', '11'])});

B.sdc = ({b}) => {
  const k = {'00': 'I', '10': 'Z', '01': 'X', '11': 'ZX'}[b];
  const o = (x, warum) => ({text: x === 'I' ? 'nichts (Identit\u00e4t)' : x === 'ZX' ? '$ZX$ (erst X, dann Z)' : '$' + x + '$', wert: x, warum});
  return sc('tele', {
    frage: T`Superdense Coding mit $\tfrac{1}{\sqrt2}(${K('00')} + ${K('11')})$. Bob dekodiert mit CNOT (Kontrolle A) und H auf A und liest $${K('AB')}$. Was wendet Alice auf ihr Qubit A an, um $${b}$ zu senden?`,
    ok: o(k, 'Lektion 6: 00 nichts, 10 Z, 01 X, 11 ZX.'),
    falsch: Object.keys(KORR).filter(x => x !== k).map(x => o(x, `Damit liest Bob ${{I: '00', Z: '10', X: '01', ZX: '11'}[x]}.`)),
    hinweis: T`Jede der vier Operationen macht aus dem Bell-Paar einen anderen Bell-Zustand. Bob unterscheidet sie sicher.`,
    zw: 'Welche Operation erzeugt das Minus, welche tauscht 00/11 gegen 01/10?',
    weg: [T`F\u00fcr $${b}$: ${k === 'I' ? 'nichts' : '$' + k + '$'}.`],
    chk: {orakel: 'sdc', b}, min: 1});
};
GEN.t_sdc = () => B.sdc({b: pick(['00', '10', '01', '11'])});

const TELE = [
  {f: 'Warum \u00fcbertr\u00e4gt Teleportation keine Information schneller als Licht?', ok: ['Bob braucht Alices zwei klassische Bits, die h\u00f6chstens mit Lichtgeschwindigkeit kommen', 'Ohne die Bits hat Bob ein zuf\u00e4lliges Qubit. Test 1, A10.'],
    falsch: [['Weil die Verschr\u00e4nkung zu schwach ist', 'Nein.'], ['Sie tut es doch', 'Nein.'], ['Weil das Qubit physisch reist', 'Es reist nicht, nur zwei Bits.']],
    h: 'Was fehlt Bob ohne Alices Nachricht?', z: 'Die Korrektur X/Z.'},
  {f: 'Was passiert bei der Teleportation mit Alices urspr\u00fcnglichem Qubit?', ok: ['Sein Zustand wird durch die Messung zerst\u00f6rt, sonst w\u00e4re No-Cloning verletzt', 'Lektion 5.'],
    falsch: [['Es bleibt unver\u00e4ndert, Bob hat eine Kopie', 'Das w\u00e4re Klonen.'], ['Es fliegt zu Bob', 'Nur Information wird \u00fcbertragen.'], ['Es wird verst\u00e4rkt', 'Nein.']],
    h: 'No-Cloning-Theorem.', z: 'Am Ende gibt es den Zustand nur bei Bob.'},
  {f: 'Was \u00fcbertr\u00e4gt Superdense Coding?', ok: ['Zwei klassische Bits mit einem Qubit, wenn vorher ein Bell-Paar geteilt wurde', 'Lektion 6, umgekehrt zur Teleportation.'],
    falsch: [['Ein Qubit mit zwei klassischen Bits', 'Das ist Teleportation.'], ['Beliebig viele Bits mit einem Qubit', 'Maximal zwei.'], ['Zwei Qubits ohne Verschr\u00e4nkung', 'Ohne Bell-Paar geht es nicht.']],
    h: 'Teleportation r\u00fcckw\u00e4rts.', z: '1 Qubit + 1 geteiltes Bell-Paar = 2 Bits.'},
  {f: 'Was braucht man f\u00fcr Teleportation?', ok: ['Ein geteiltes verschr\u00e4nktes Paar und einen klassischen Kanal f\u00fcr zwei Bits', 'Bennett et al. 1993.'],
    falsch: [['Nur einen Quantenkanal f\u00fcr das Qubit', 'Dann m\u00fcsste man nicht teleportieren.'], ['Nur einen klassischen Kanal', 'Ohne Verschr\u00e4nkung keine Teleportation.'], ['Eine Kopie des Qubits', 'No-Cloning.']],
    h: 'Zwei Ressourcen.', z: 'Ebit plus zwei Bits.'}
];
GEN.t_begriff = () => ausListe('tele', TELE);

// ---------- Lektion 7: Laser, Photonen ----------
const HP = 6.626e-34, C0 = 3e8, QE = 1.602e-19;
const LAMBDA = [[633, 'He-Ne-Laser'], [532, 'gr\u00fcner Laser (Nd:YAG verdoppelt)'], [488, 'Argonlaser'], [635, 'Halbleiterlaser'], [337, 'Stickstofflaser'], [1064, 'Nd:YAG-Laser'], [10600, 'CO$_2$-Laser']];
const fLam = l => (l >= 10000 ? Q(l / 1000, '\\mu m') : Q(l, 'nm'));
const sci = (x, sig = 3) => { const e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e; return e === 0 ? zahl(x, sig) : T`${zahl(m, sig)}\cdot10^{${e}}`; };
B.photonen = ({P, l}) => {
  const lam = l * 1e-9, n = P * lam / (HP * C0);
  const o = (w, warum) => ({text: T`$${sci(w)}\,\mathrm{s^{-1}}$`, wert: w, warum});
  return sc('laser', {
    frage: T`Wie viele Photonen pro Sekunde strahlt ein Laser mit $P = ${Q(P * 1e3, 'mW')}$ und $\lambda = ${fLam(l)}$ ab?`,
    ok: o(n, T`$\dot N = \frac{P}{hf} = \frac{P\lambda}{hc}$.`),
    falsch: [o(n * 1e3, 'mW nicht in W umgerechnet.'), o(n * 10, 'Wellenl\u00e4nge falsch umgerechnet (Faktor 10).'), o(P / (HP * lam), 'Mit $h\\lambda$ statt $hc/\\lambda$ gerechnet.'), o(n / 1e3, 'Leistung zweimal durch 1000 geteilt.')],
    hinweis: T`Energie eines Photons $E = hf = \frac{hc}{\lambda}$. Leistung = Photonen pro Sekunde mal $E$. \u00dcbung 6, A3.`,
    zw: T`$E = \frac{hc}{\lambda} = ${sci(HP * C0 / lam)}\,\mathrm{J}$`,
    weg: [T`$E = \frac{6.626\cdot10^{-34}\cdot3\cdot10^8}{${sci(lam)}} = ${sci(HP * C0 / lam)}\,\mathrm J$.`, T`$\dot N = \frac{${sci(P)}}{${sci(HP * C0 / lam)}} = ${sci(n)}\,\mathrm{s^{-1}}$.`],
    chk: {orakel: 'photonen', P, l}, min: 2});
};
GEN.l_photonen = () => { const [l] = pick(LAMBDA); return B.photonen({P: pick([1e-3, 5e-3, 10e-3, 0.5e-3]), l}); };

B.energie = ({l, art}) => {
  const lam = l * 1e-9, E = HP * C0 / lam, f = C0 / lam;
  const W = {eV: [E / QE, T`\mathrm{eV}`], J: [E, T`\mathrm{J}`], f: [f, T`\mathrm{Hz}`]}[art];
  const o = (w, warum) => ({text: T`$${sci(w)}\,${W[1]}$`, wert: art === 'J' ? w * 1e19 : w, warum});
  const fr = {eV: 'Welche Photonenenergie in eV', J: 'Welche Photonenenergie in J', f: 'Welche Frequenz'}[art];
  return sc('laser', {
    frage: T`${fr} hat Licht mit $\lambda = ${fLam(l)}$?`,
    ok: o(W[0], art === 'f' ? '$f = c/\\lambda$.' : T`$E = \frac{hc}{\lambda}$${art === 'eV' ? ', dann durch $e = 1.602\\cdot10^{-19}$' : ''}.`),
    falsch: [o(W[0] * 1e3, 'Nanometer falsch umgerechnet.'), o(W[0] / 1e3, 'Nanometer falsch umgerechnet.'), o(art === 'eV' ? E : art === 'J' ? E / QE : lam / C0, art === 'f' ? 'Kehrwert genommen.' : 'J und eV verwechselt.'), o(W[0] * 2, 'Faktor 2 zu viel.')],
    hinweis: T`$c = 3\cdot10^8\,\mathrm{m/s}$, $h = 6.626\cdot10^{-34}\,\mathrm{Js}$, $1\,\mathrm{eV} = 1.602\cdot10^{-19}\,\mathrm J$. Faustregel $E[\mathrm{eV}] \approx \frac{1240}{\lambda[\mathrm{nm}]}$.`,
    zw: T`$\lambda = ${sci(lam)}\,\mathrm m$`,
    weg: [T`$f = \frac{c}{\lambda} = ${sci(f)}\,\mathrm{Hz}$, $E = hf = ${sci(E)}\,\mathrm J = ${zahl(E / QE, 3)}\,\mathrm{eV}$.`],
    chk: {orakel: 'energie', l, art}, min: 1});
};
GEN.l_energie = () => B.energie({l: pick(LAMBDA)[0], art: pick(['eV', 'J', 'f'])});

B.intens = ({P, d, art}) => {
  const A = art === 'strahl' ? PI * d * d / 4 : 4 * PI * d * d, I = P / A;
  const o = (w, warum) => ({text: T`$${sci(w)}\,\mathrm{W/m^2}$`, wert: w, warum});
  const fr = art === 'strahl' ? T`Leistungsdichte eines Laserstrahls mit $P = ${Q(P * 1e3, 'mW')}$ und Durchmesser $d = ${Q(d * 1e3, 'mm')}$?` : T`Leistungsdichte einer Lampe mit Lichtleistung $P = ${Q(P, 'W')}$ in $r = ${Q(d, 'm')}$ Abstand (gleichm\u00e4ssig in alle Richtungen)?`;
  return sc('laser', {
    frage: 'Wie gross ist die ' + fr,
    ok: o(I, art === 'strahl' ? '$I = \\frac{P}{\\pi d^2/4}$.' : 'Kugeloberfl\u00e4che: $I = \\frac{P}{4\\pi r^2}$.'),
    falsch: [o(art === 'strahl' ? P / (PI * d * d) : P / (PI * d * d), art === 'strahl' ? 'Durchmesser als Radius genommen.' : 'Kreisfl\u00e4che statt Kugeloberfl\u00e4che.'), o(I * 1e6, 'mm nicht in m umgerechnet.'), o(I / 1e3, 'mW doppelt umgerechnet.'), o(I * 4, 'Fl\u00e4che zu klein, Faktor 4.')],
    hinweis: '\u00dcbung 6, A1 und A2. Leistungsdichte = Leistung durch Fl\u00e4che.',
    zw: T`$A = ${sci(A)}\,\mathrm{m^2}$`,
    weg: [T`$A = ${sci(A)}\,\mathrm{m^2}$, $I = ${sci(I)}\,\mathrm{W/m^2}$.`],
    chk: {orakel: 'intens', P, d, art}, min: 1});
};
GEN.l_intens = () => (zufall() < 0.6 ? B.intens({P: pick([1e-3, 10e-3, 5e-3]), d: pick([0.7e-3, 1e-3, 2e-3]), art: 'strahl'}) : B.intens({P: pick([1, 2, 5]), d: pick([0.1, 0.5, 1, 2]), art: 'lampe'}));

B.puls = ({E, tau, f, art}) => {
  const w = art === 'spitze' ? E / tau : E * f;
  const o = (x, warum) => ({text: T`$${sci(x)}\,\mathrm{W}$`, wert: x, warum});
  return sc('laser', {
    frage: T`Ein Laser liefert Pulse mit $E = ${Q(E * 1e3, 'mJ')}$, Dauer $\tau = ${tau >= 1e-6 ? Q(tau * 1e3, 'ms') : Q(tau * 1e9, 'ns')}$, Pulsfolgefrequenz $${Q(f, 'Hz')}$. Wie gross ist die ${art === 'spitze' ? 'Pulsspitzenleistung' : 'mittlere Leistung'}?`,
    ok: o(w, art === 'spitze' ? '$P_{max} = E/\\tau$.' : '$P_{mittel} = E\\cdot f$.'),
    falsch: [o(art === 'spitze' ? E * f : E / tau, 'Spitzen- und Mittelleistung verwechselt.'), o(art === 'spitze' ? E * tau : E / f, 'Multipliziert statt dividiert oder umgekehrt.'), o(w * 1e3, 'mJ nicht umgerechnet.'), o(art === 'spitze' ? E / tau * f : E * f * tau, 'Unn\u00f6tige Faktoren.')],
    hinweis: T`Spitzenleistung: Energie durch Pulsdauer. Mittelwert: Energie pro Puls mal Pulse pro Sekunde. \u00dcbung 6, A10 und A11.`,
    zw: art === 'spitze' ? T`$\frac{${sci(E)}}{${sci(tau)}}$` : T`$${sci(E)}\cdot${f}$`,
    weg: [T`$P = ${sci(w)}\,\mathrm W$.`],
    chk: {orakel: 'puls', E, tau, f, art}, min: 1});
};
GEN.l_puls = () => B.puls({E: pick([10e-3, 1, 50e-3, 0.3]), tau: pick([0.5e-3, 5e-9, 20e-9, 10e-9]), f: pick([10, 100, 50]), art: pick(['spitze', 'mittel'])});

const LASER = [
  {f: 'Was ist induzierte (stimulierte) Emission?', ok: ['Ein Photon trifft ein angeregtes Elektron, das f\u00e4llt herunter und erzeugt ein zweites gleichartiges Photon', 'Lektion 7. Das ist die Verst\u00e4rkung im Laser.'],
    falsch: [['Ein Photon hebt ein Elektron an und verschwindet', 'Das ist Absorption.'], ['Ein angeregtes Elektron f\u00e4llt ohne \u00e4usseren Anlass herunter', 'Das ist spontane Emission.'], ['Ein Photon wird am Spiegel reflektiert', 'Das ist der Resonator.']],
    h: 'Drei Prozesse: Absorption, spontane und induzierte Emission.', z: 'Light Amplification by Stimulated Emission of Radiation.'},
  {f: 'Beim Stickstofflaser lebt das obere Laserniveau 40 ns, das untere 10 \u00b5s bis 10 ms. Folge?', ok: ['Die Inversion bricht schnell zusammen, er arbeitet nur gepulst im ns-Bereich', '\u00dcbung 6, A7.'],
    falsch: [['Er l\u00e4uft im Dauerbetrieb', 'Dazu m\u00fcsste das untere Niveau schneller leer werden.'], ['Er hat besonders hohe Pulsenergie', 'Gas speichert wenig Energie, einige 10 mJ.'], ['Keine', 'Die Lebensdauern bestimmen das Zeitverhalten.']],
    h: 'Besetzungsinversion: oben mehr als unten.', z: 'Unten l\u00e4uft voll, Inversion weg.'},
  {f: 'Welche Wellenl\u00e4nge hat der Stickstofflaser aus der Demonstration?', ok: ['337 nm, ultraviolett', 'Lektion 7.'],
    falsch: [['633 nm, rot', 'Das ist He-Ne.'], ['10.6 \u00b5m, infrarot', 'Das ist CO$_2$.'], ['532 nm, gr\u00fcn', 'Frequenzverdoppelter Nd:YAG.']],
    h: 'UV, pumpt Farbstofflaser.', z: '337 nm.'},
  {f: 'Was braucht ein Laser neben dem aktiven Medium?', ok: ['Eine Pumpe f\u00fcr die Besetzungsinversion und einen Resonator aus zwei Spiegeln', 'Lektion 7.'],
    falsch: [['Nur eine helle Lampe', 'Ohne Inversion keine Verst\u00e4rkung.'], ['Einen Strahlteiler', 'Nicht n\u00f6tig.'], ['Einen Kristall zur Verschr\u00e4nkung', 'Das ist SPDC.']],
    h: 'Woher kommt die Energie, wo wird verst\u00e4rkt?', z: 'Superstrahler kommt ohne Resonator aus.'}
];
GEN.l_begriff = () => ausListe('laser', LASER);

// ---------- Lektion 8: Grover ----------
// Mittelwert-Spiegelung mit einem markierten Element
function groverAmp(N, k) {
  let a = Array(N).fill(1 / Math.sqrt(N));
  for (let t = 0; t < k; t++) { a[1] = -a[1]; const m = a.reduce((s, x) => s + x, 0) / N; a = a.map(x => 2 * m - x); }
  return a;
}
B.grover = ({n, k}) => {
  const N = 2 ** n, a = groverAmp(N, k), p = a[1] ** 2, th = Math.asin(1 / Math.sqrt(N));
  const o = (w, warum) => ({text: M(zahl(w, 4)), wert: w, warum});
  return sc('grover', {
    frage: T`Grover mit $N = ${N}$ Eintr\u00e4gen, ein markierter. Mit welcher Wahrscheinlichkeit findet man ihn nach ${k} Grover-Iteration${k > 1 ? 'en' : ''}?`,
    ok: o(p, T`Orakel dreht das Vorzeichen, dann Spiegelung am Mittelwert: $a \to 2m - a$. Allgemein $\sin^2((2k+1)\theta)$.`),
    falsch: [o(Math.sin((k + 1) * th) ** 2, T`Mit $(k+1)\theta$ statt $(2k+1)\theta$.`), o(1 / N, 'Das ist ohne Iteration.'), o(Math.abs(a[1]), 'Amplitude nicht quadriert.'), o(groverAmp(N, k + 1)[1] ** 2, 'Eine Iteration zu viel.'), o(Math.min(1, (k + 1) / N * 2), 'Klassisch gesch\u00e4tzt.'), o(0.5, 'Geraten.'), o(Math.sin(2 * k * th) ** 2, T`Mit $2k\theta$.`), o((k + 1) / N, 'Klassisch: $k+1$ Versuche.')],
    hinweis: T`Start: alle Amplituden $\frac{1}{\sqrt{${N}}}$. Pro Iteration: Vorzeichen des markierten umdrehen, Mittelwert $m$, jede Amplitude $a \to 2m - a$.`,
    zw: T`$\sin\theta = \frac{1}{\sqrt{${N}}}$, $\theta = ${zahl(th * 180 / PI, 4)}^\circ$`,
    weg: [T`Amplitude des markierten nach ${k} Iteration(en): $${zahl(a[1], 4)}$.`, T`$P = ${zahl(p, 4)} = \sin^2(${2 * k + 1}\theta)$.`],
    chk: {orakel: 'grover', N, k}, min: 2});
};
GEN.gr_prob = () => { const n = pick([2, 3, 3, 4, 5]); return B.grover({n, k: pick([1, 2, n >= 4 ? 3 : 1])}); };

B.groverOpt = ({n}) => {
  const N = 2 ** n, th = Math.asin(1 / Math.sqrt(N)), k = Math.round(PI / (4 * th) - 0.5);
  const o = (w, warum) => ({text: T`${w} Iteration${w === 1 ? '' : 'en'}`, wert: w, warum});
  return sc('grover', {
    frage: T`Wie viele Grover-Iterationen sind f\u00fcr $N = ${N}$ (ein markierter Eintrag) optimal?`,
    ok: o(k, T`$(2k+1)\theta \approx \frac{\pi}{2}$, also $k \approx \frac{\pi}{4\theta} - \frac12 \approx \frac{\pi}{4}\sqrt N$.`),
    falsch: [o(Math.round(Math.sqrt(N)), T`$\sqrt N$ ohne Faktor $\frac{\pi}{4}$.`), o(N / 2, 'Klassischer Mittelwert.'), o(k + 2, 'Zu viele: Danach sinkt die Wahrscheinlichkeit wieder.'), o(Math.max(1, k - 1) === k ? k + 1 : Math.max(1, k - 1), 'Eins daneben.')],
    hinweis: T`Jede Iteration dreht um $2\theta$ mit $\sin\theta = \frac{1}{\sqrt N}$. Ziel: Winkel $\frac{\pi}{2}$. Lektion 8.`,
    zw: T`$\theta = ${zahl(th, 4)}$ rad`,
    weg: [T`$k = \frac{\pi}{4\cdot${zahl(th, 4)}} - \frac12 = ${zahl(PI / (4 * th) - 0.5, 3)} \approx ${k}$.`, T`Dann $P = ${zahl(Math.sin((2 * k + 1) * th) ** 2, 4)}$.`],
    chk: {orakel: 'groveropt', N}, min: 2});
};
GEN.gr_opt = () => B.groverOpt({n: rnd(2, 10)});

B.groverSchritt = ({n}) => {
  const N = 2 ** n, a = groverAmp(N, 1), w = [a[1], a[0]];
  const o = (x, warum) => ({text: T`markiert $${zahl(x[0], 4)}$, \u00fcbrige je $${zahl(x[1], 4)}$`, wert: x, warum});
  const s = 1 / Math.sqrt(N), m = (N - 2) * s / N;
  return sc('grover', {
    frage: T`$N = ${N}$, Start alle Amplituden $\frac{1}{\sqrt{${N}}}$. Orakel (Vorzeichen des markierten) und Spiegelung am Mittelwert einmal anwenden. Welche Amplituden entstehen?`,
    ok: o(w, T`$m = \frac{(N-2)}{N\sqrt N}$, markiert $2m + \frac{1}{\sqrt N}$, \u00fcbrige $2m - \frac{1}{\sqrt N}$.`),
    falsch: [o([2 * m - s, 2 * m + s], 'Spiegelung beim falschen Element.'), o([-s, s], 'Spiegelung am Mittelwert vergessen.'), o([2 * s, s], 'Mittelwert ohne Vorzeichenwechsel berechnet.'), o([m + s, m - s], 'Faktor 2 bei der Spiegelung vergessen.')],
    hinweis: 'Spiegelung: $a \\to 2m - a$. F\u00fcr $N = 4$ landet alles beim markierten.',
    zw: T`$m = ${zahl(m, 4)}$`,
    weg: [T`$m = \frac{${N - 2}}{${N}\sqrt{${N}}} = ${zahl(m, 4)}$.`, T`Markiert: $2m + ${zahl(s, 4)} = ${zahl(w[0], 4)}$, \u00fcbrige: $2m - ${zahl(s, 4)} = ${zahl(w[1], 4)}$.`],
    chk: {orakel: 'groverschritt', N}, min: 2});
};
GEN.gr_schritt = () => B.groverSchritt({n: pick([2, 3, 4])});

const GROVER = [
  {f: 'Welches Problem l\u00f6st Grover?', ok: ['Suche eines markierten Eintrags in einer unsortierten Liste mit etwa $\\sqrt N$ Abfragen', 'Lektion 8, Pr\u00fcfung FS25 A12.'],
    falsch: [['Faktorisieren grosser Zahlen', 'Das ist Shor.'], ['Sortieren in $\\log N$', 'Nein.'], ['Konstant oder balanciert', 'Das ist Deutsch-Jozsa.']],
    h: 'Telefonbuch r\u00fcckw\u00e4rts.', z: 'Quadratischer Vorteil.'},
  {f: 'Was passiert, wenn man Grover zu oft iteriert?', ok: ['Die Wahrscheinlichkeit sinkt wieder, man dreht \u00fcber das Ziel hinaus', 'Lektion 8, $N = 4$ zweimal: alle wieder $\\frac14$.'],
    falsch: [['Sie bleibt bei 100 %', 'Die Drehung l\u00e4uft weiter.'], ['Der Rechner st\u00fcrzt ab', 'Nein.'], ['Man findet mehrere L\u00f6sungen', 'Nein.']],
    h: 'Grover ist eine Drehung um $2\\theta$.', z: 'Abbruchzeitpunkt beachten.'},
  {f: 'Was ist das Orakel bei Grover?', ok: ['Eine Blackbox, die das Vorzeichen des gesuchten Zustands umdreht und nur ja oder nein \u201ekennt\u201c', 'Lektion 8.'],
    falsch: [['Eine Datenbank mit der L\u00f6sung zum Auslesen', 'Es kann die L\u00f6sung nicht sagen.'], ['Eine Messung', 'Unit\u00e4r.'], ['Ein Hadamard auf alle Qubits', 'Das erzeugt nur die Superposition.']],
    h: '$U_f = I - 2|w\\rangle\\langle w|$.', z: 'F\u00fcr zwei Qubits und $|11\\rangle$: Controlled-Z.'},
  {f: 'Was kann der Shor-Algorithmus, und warum ist das wichtig?', ok: ['Er faktorisiert grosse Zahlen effizient und bricht damit RSA', 'Lektion 2 und 4. BB84 ist eine Antwort darauf.'],
    falsch: [['Er sucht in Datenbanken', 'Das ist Grover.'], ['Er korrigiert Fehler', 'Nein.'], ['Er erzeugt Zufallszahlen', 'Nein.']],
    h: 'RSA beruht auf schwerem Faktorisieren.', z: 'Braucht grosse, fehlerkorrigierte Quantenrechner.'}
];
GEN.gr_begriff = () => ausListe('grover', GROVER);

// ---------- Lektion 9 und 11: Bombentest (Elitzur-Vaidman), Bayes ----------
// 50/50-Mach-Zehnder, ohne Bombe klickt immer D_hell. Scharfe Bombe in einem Arm wirkt als Welcher-Weg-Messung.
B.bombe = ({art}) => {
  const A = {
    expl: [0.5, 'Wie oft explodiert eine scharfe Bombe?', 'Das Photon nimmt zu 50 % den Arm mit der Bombe.'],
    dunkel: [0.25, T`Wie oft klickt bei scharfer Bombe der Detektor, der ohne Bombe nie klickt ($D_{dunkel}$)?`, T`50 % freier Arm, dann 50:50 am zweiten Strahlteiler: $\frac12\cdot\frac12$.`],
    hell: [0.25, T`Wie oft klickt bei scharfer Bombe der helle Detektor?`, T`Ebenfalls $\frac12\cdot\frac12$.`],
    wiederholt: [1 / 3, T`Man wiederholt den Test, solange $D_{hell}$ klickt. Welcher Anteil der scharfen Bomben wird am Ende sicher erkannt, ohne zu explodieren?`, T`Jede Runde: Explosion $\frac12$, erkannt $\frac14$, nochmals $\frac14$. Erkannt: $\frac{1/4}{1/4 + 1/2} = \frac13$.`]
  }[art];
  const o = (w, warum) => ({text: T`${zahl(w * 100, 3)} %`, wert: w, warum});
  return sc('bombe', {
    frage: T`Bombentest mit 50/50-Mach-Zehnder, scharfe Bombe im unteren Arm. ${A[1]}`,
    ok: o(A[0], A[2]),
    falsch: [o(art === 'expl' ? 0.25 : 0.5, art === 'expl' ? 'Das ist der Anteil eines Detektors.' : 'Das ist die Explosion.'), o(art === 'wiederholt' ? 0.25 : 1, art === 'wiederholt' ? 'Nur eine Runde gerechnet.' : 'Ohne Bombe, mit Interferenz.'),
      o(art === 'wiederholt' ? 0.5 : 0, art === 'wiederholt' ? 'Explosionen vergessen.' : 'Mit Bombe gibt es keine Interferenz mehr.'), o(0.75, 'Die nicht explodierten zusammengez\u00e4hlt.')],
    hinweis: T`Die scharfe Bombe misst den Weg. Danach keine Interferenz: Der zweite Strahlteiler verteilt 50:50. Pr\u00fcfung FS25, A2.`,
    zw: T`Wege: Bombe $\frac12$, frei $\frac12$`,
    weg: [A[2]],
    chk: {orakel: 'bombe', art}, min: 1});
};
GEN.bo_bombe = () => B.bombe({art: pick(['expl', 'dunkel', 'hell', 'wiederholt'])});

B.bayes = ({q, art}) => {
  const pH = q * 0.25 + (1 - q), w = art === 'hell' ? q * 0.25 / pH : art === 'dunkel' ? 1 : q * 0.25;
  const fr = {hell: T`Der helle Detektor klickt. Wie wahrscheinlich ist die Bombe trotzdem scharf?`, dunkel: T`Der dunkle Detektor klickt. Wie wahrscheinlich ist die Bombe scharf?`, pd: T`Wie wahrscheinlich klickt bei einer zuf\u00e4llig gezogenen Bombe der dunkle Detektor?`}[art];
  const o = (x, warum) => ({text: M(zahl(x, 4)), wert: x, warum});
  return sc('bombe', {
    frage: T`Ein Anteil $${zahl(q)}$ der Bomben ist scharf, der Rest Blindg\u00e4nger (kein Detektor im Arm, Interferenz bleibt). ${fr}`,
    ok: o(w, art === 'hell' ? T`Bayes: $P(S\mid h) = \frac{P(h\mid S)P(S)}{P(h)}$ mit $P(h\mid S) = \frac14$, $P(h\mid B) = 1$.` : art === 'dunkel' ? 'Ein Blindg\u00e4nger kann den dunklen Detektor nie ausl\u00f6sen.' : T`$P(d) = P(d\mid S)P(S) = \frac14\cdot${zahl(q)}$.`),
    falsch: [o(q, 'A-priori-Wert ohne Messung.'), o(art === 'hell' ? q * 0.25 : 0.25, 'Nicht durch $P(h)$ geteilt oder die Vorinformation vergessen.'), o(art === 'hell' ? 0.25 : q * 0.25 / (q * 0.25 + (1 - q)), art === 'hell' ? 'Nur $P(h\\mid S)$.' : 'Mit dem hellen Detektor verwechselt.'), o(1 - w, 'Gegenwahrscheinlichkeit.')],
    hinweis: T`Bedingte Wahrscheinlichkeit: Scharf: explodiert $\frac12$, hell $\frac14$, dunkel $\frac14$. Blindg\u00e4nger: hell 1. Lektion 9.`,
    zw: T`$P(h) = ${zahl(q)}\cdot\frac14 + ${zahl(1 - q)}\cdot1 = ${zahl(pH, 4)}$`,
    weg: [T`$P(h) = ${zahl(pH, 4)}$.`, T`Ergebnis $${zahl(w, 4)}$.`],
    chk: {orakel: 'bayes', q, art}, min: 2});
};
GEN.bo_bayes = () => B.bayes({q: pick([0.1, 0.2, 0.5, 0.8, 0.3]), art: pick(['hell', 'hell', 'dunkel', 'pd'])});

const BOMBE = [
  {f: 'Welches Interferometer zeigt das Bomben-Test-Problem?', ok: ['Mach-Zehnder-Interferometer', 'Pr\u00fcfung FS25, A2a.'],
    falsch: [['Michelson', 'Das ist LIGO.'], ['Fabry-Perot', 'Resonator, Lektion 11.'], ['Stern-Gerlach', 'Kein Interferometer.']], h: 'Zwei Strahlteiler, zwei Spiegel.', z: 'Elitzur-Vaidman 1993.'},
  {f: 'Warum klickt ohne Bombe immer derselbe Detektor?', ok: ['Die zwei Wege interferieren: konstruktiv am einen, destruktiv am anderen Ausgang', 'Pr\u00fcfung FS25, A2b.'],
    falsch: [['Weil der Strahlteiler das Photon immer reflektiert', 'Er teilt 50:50.'], ['Zufall', 'Es ist 100 %.'], ['Weil das Photon geteilt wird', 'Es wird nicht geteilt.']], h: 'Zwei Hadamard hintereinander.', z: '$HH = 1$.'},
  {f: 'Mit welcher Art von Wahrscheinlichkeiten behandelt man das Bombenproblem?', ok: ['Bedingte Wahrscheinlichkeiten (Satz von Bayes)', 'Lektion 9, Pr\u00fcfung FS25, A2d.'],
    falsch: [['Nur mit Amplituden, nie mit Wahrscheinlichkeiten', 'Die Auswertung ist klassisch-bedingt.'], ['Gleichverteilung', 'Nein.'], ['Gar nicht, es ist deterministisch', 'Nein.']], h: 'Was weiss man nach einem Klick?', z: '$P(S\\mid d) = 1$.'},
  {f: 'Was ist der Quanten-Zeno-Effekt in diesem Zusammenhang?', ok: ['H\u00e4ufiges Messen friert die Entwicklung ein, damit l\u00e4sst sich der Bombentest fast ohne Explosion machen', 'Lektion 1, Lernziele, und Lektion 11 (Science 2010).'],
    falsch: [['Messungen beschleunigen den Zerfall immer', 'Das ist der Anti-Zeno-Effekt.'], ['Ein Laser verliert Leistung', 'Nein.'], ['Photonen werden langsamer', 'Nein.']], h: 'Viele kleine Schritte, jeweils gemessen.', z: 'Effizienz gegen 100 %.'}
];
GEN.bo_begriff = () => ausListe('bombe', BOMBE);

// ---------- Lektion 10: Fehlerkorrektur ----------
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
const pFail = (n, p) => { let s = 0; for (let k = (n + 1) / 2; k <= n; k++) s += binom(n, k) * p ** k * (1 - p) ** (n - k); return s; };
B.pfail = ({n, p}) => {
  const w = pFail(n, p), t = (n + 1) / 2;
  const o = (x, warum) => ({text: M(sci(x)), wert: x, warum});
  return sc('fehler', {
    frage: T`Jedes Bit kippt unabh\u00e4ngig mit $p = ${zahl(p)}$. Wie gross ist die logische Fehlerwahrscheinlichkeit des ${n}-Bit-Wiederholungscodes mit Mehrheitsentscheid?`,
    ok: o(w, T`Fehler, wenn mindestens ${t} von ${n} Bits kippen.`),
    falsch: [o(binom(n, t) * p ** t, 'Nur der f\u00fchrende Term: gute N\u00e4herung, aber nicht exakt.'), o(p ** t, 'Binomialkoeffizient vergessen.'), o(p, 'Das ist ohne Code.'), o(binom(n, t - 1) * p ** (t - 1) * (1 - p) ** (n - t + 1), 'Einen Fehler zu wenig: Der wird noch korrigiert.')],
    hinweis: T`$P_{fail} = \sum_{k \ge ${t}} \binom{${n}}{k}p^k(1-p)^{${n}-k}$. F\u00fcr $n = 3$: $3p^2(1-p) + p^3$. \u00dcbung 8, A8.`,
    zw: T`F\u00fchrender Term $\binom{${n}}{${t}}p^{${t}} = ${sci(binom(n, t) * p ** t)}$`,
    weg: [T`$P_{fail} = ${sci(w)}$, gegen\u00fcber $p = ${zahl(p)}$ um den Faktor $${zahl(p / w, 3)}$ besser.`],
    chk: {orakel: 'pfail', n, p, tol: 0.005}, tol: 0.005, min: 2});
};
GEN.f_pfail = () => B.pfail({n: pick([3, 3, 5]), p: pick([0.01, 0.02, 0.05, 0.1, 0.001])});

const xorb = (a, b) => (+a) ^ (+b);
B.syndrom = ({w}) => {
  const s1 = xorb(w[0], w[1]), s2 = xorb(w[1], w[2]), bit = {'00': 0, '10': 1, '11': 2, '01': 3}[`${s1}${s2}`];
  const fix = bit ? w.split('').map((c, i) => (i === bit - 1 ? String(1 - +c) : c)).join('') : w;
  const txt = (a, b, k) => T`$(s_1, s_2) = (${a}, ${b})$, ${k ? `Bit ${k} verd\u00e4chtig` : 'kein Fehler erkannt'}`;
  const o = (a, b, k, warum) => ({text: txt(a, b, k), wert: `${a}${b}${k}`, warum});
  return sc('fehler', {
    frage: T`3-Bit-Wiederholungscode, Syndrom $s_1 = b_1 \oplus b_2$, $s_2 = b_2 \oplus b_3$. Empfangen: $${w}$. Was ergibt das Syndrom?`,
    ok: o(s1, s2, bit, bit ? T`Korrigiert: $${fix}$.` : 'G\u00fcltiges Codewort.'),
    falsch: [o(s2, s1, {0: 0, 1: 3, 2: 2, 3: 1}[bit], 'Die beiden Pr\u00fcfungen vertauscht.'), o(s1, s2, bit === 2 ? 1 : 2, T`(1,1) zeigt auf das mittlere Bit, (1,0) auf Bit 1, (0,1) auf Bit 3.`),
      o(1 - s1, 1 - s2, bit === 0 ? 2 : 0, 'XOR falsch: gleiche Bits geben 0.'), o(s1, s2, bit === 3 ? 1 : 3, 'Zuordnung verwechselt.')],
    hinweis: 'Das Syndrom fragt nur, ob Nachbarn gleich sind. \u00dcbung 8, A5 und A6.',
    zw: T`$s_1 = ${w[0]} \oplus ${w[1]} = ${s1}$`,
    weg: [T`$s_1 = ${s1}$, $s_2 = ${s2}$.`, bit ? T`Bit ${bit} kippen: $${fix}$, Mehrheit ergibt ${fix[0]}.` : 'Kein Fehler.'],
    chk: {orakel: 'syndrom', w}, min: 1});
};
GEN.f_syndrom = () => B.syndrom({w: pick(['000', '111', '100', '010', '001', '011', '101', '110'])});

B.mehrheit = ({gesendet, w}) => {
  const n = w.length, eins = w.split('').filter(c => c === '1').length, dek = eins > n / 2 ? 1 : 0, kipp = w.split('').filter(c => c !== String(gesendet)).length;
  const o = (d, ok, warum) => ({text: T`Logisch ${d}, ${ok ? 'richtig' : 'falsch'} dekodiert`, wert: [d, ok ? 1 : 0], warum});
  return sc('fehler', {
    frage: T`Logisches Bit ${gesendet} wurde als $${String(gesendet).repeat(n)}$ gesendet, empfangen wird $${w}$. Was liefert der Mehrheitsentscheid?`,
    ok: o(dek, dek === gesendet, T`${kipp} Bit(s) gekippt. Der ${n}-Bit-Code korrigiert bis ${(n - 1) / 2}.`),
    falsch: [o(1 - dek, 1 - dek === gesendet, 'Mehrheit falsch gez\u00e4hlt.'), o(dek, dek !== gesendet, 'Mit dem gesendeten Bit vergleichen.'), o(1 - dek, 1 - dek !== gesendet, 'Beides falsch.')],
    hinweis: T`Mehrheit z\u00e4hlen. Fehlschlag erst ab ${(n + 1) / 2} gekippten Bits. \u00dcbung 8, A2 bis A4.`,
    zw: T`Anzahl Einsen in $${w}$: ${eins}`,
    weg: [T`${eins} Einsen von ${n}: logisch ${dek}.`, dek === gesendet ? 'Richtig.' : T`Falsch: ${kipp} Fehler sind zu viele.`],
    chk: {orakel: 'mehrheit', gesendet, w}, min: 1});
};
GEN.f_mehrheit = () => { const n = pick([3, 5]), g = rnd(0, 1); let w = ''; for (let i = 0; i < n; i++) w += zufall() < 0.3 ? String(1 - g) : String(g); return B.mehrheit({gesendet: g, w}); };

const FEHLER = [
  {f: 'Warum misst man bei $\\alpha|000\\rangle + \\beta|111\\rangle$ nicht einfach alle drei Qubits?', ok: ['Das w\u00fcrde 0 oder 1 verraten und die Superposition zerst\u00f6ren', '\u00dcbung 8, A10.'],
    falsch: [['Weil Messen zu langsam ist', 'Nicht der Grund.'], ['Weil man dann nur zwei Qubits hat', 'Nein.'], ['Man darf es, es ist harmlos', 'Kollaps.']], h: 'Was macht eine Messung?', z: 'Syndrom statt Nachricht messen.'},
  {f: 'Was soll eine Syndrommessung verraten?', ok: ['Nur, ob und wo ein Fehler sitzt, nicht den logischen Wert', 'Beide Codew\u00f6rter haben Syndrom (0,0). \u00dcbung 8, A7.'],
    falsch: [['Den logischen Wert', 'Das w\u00fcrde kollabieren.'], ['Die Amplituden $\\alpha$, $\\beta$', 'Nein.'], ['Die Anzahl Qubits', 'Nein.']], h: 'Fehlerinformation.', z: 'Parit\u00e4ten $Z_1Z_2$, $Z_2Z_3$ mit Hilfsqubits.'},
  {f: 'Wie viele Bitfehler korrigiert ein 5-Bit-Wiederholungscode?', ok: ['Bis zu 2, ab 3 versagt er', '\u00dcbung 8, Zusatz.'],
    falsch: [['1', 'Das ist der 3-Bit-Code.'], ['5', 'Nein.'], ['3', 'Bei 3 gewinnt die falsche Mehrheit.']], h: 'Mehrheit von 5.', z: '$(n-1)/2$.'},
  {f: 'Was ist ein logisches Qubit?', ok: ['Ein gesch\u00fctztes Qubit aus vielen physikalischen Qubits mit Fehlerkorrektur', 'Gastvorlesung, Surface Code.'],
    falsch: [['Ein Qubit mit nur zwei Zust\u00e4nden', 'Das sind alle.'], ['Ein klassisches Bit', 'Nein.'], ['Ein Qubit ohne Rauschen von Natur aus', 'Gibt es nicht.']], h: 'NISQ gegen FTQC.', z: 'Google: Distanz 7, rund 100 physikalische Qubits.'}
];
GEN.f_begriff = () => ausListe('fehler', FEHLER);

// ---------- Lektion 11: Quantensensoren ----------
B.nv = ({df}) => {
  const Bm = df / 56;
  const o = (x, warum) => ({text: T`$${zahl(x, 3)}\,\mathrm{mT}$`, wert: x, warum});
  return sc('sensor', {
    frage: T`NV-Zentrum: Die zwei Fluoreszenz-Dips liegen $${zahl(df)}\,\mathrm{MHz}$ auseinander. Wie gross ist das Magnetfeld l\u00e4ngs der NV-Achse? (Lektion 11: 56 MHz entsprechen etwa 1 mT)`,
    ok: o(Bm, T`Aufspaltung $= 2\gamma B$ mit $\gamma \approx 28\,\mathrm{GHz/T}$.`),
    falsch: [o(df / 28, T`Nur $\gamma$, Faktor 2 der zwei Dips vergessen.`), o(df * 56 / 1000, 'Verh\u00e4ltnis umgedreht.'), o(df / 2870, 'Durch die Nullfeldfrequenz 2.87 GHz geteilt.'), o(Bm * 1000, 'Einheit: mT, nicht \u00b5T.')],
    hinweis: T`Bei $B = 0$ liegt ein Dip bei $2.87\,\mathrm{GHz}$. Das Feld spaltet ihn in $2.87\,\mathrm{GHz} \pm \gamma B$.`,
    zw: T`$\frac{${zahl(df)}}{56}$`,
    weg: [T`$B = \frac{${zahl(df)}\,\mathrm{MHz}}{56\,\mathrm{MHz/mT}} = ${zahl(Bm, 3)}\,\mathrm{mT}$.`],
    chk: {orakel: 'nv', df}, min: 1});
};
GEN.se_nv = () => B.nv({df: pick([28, 112, 168, 280, 84, 14, 560])});

B.rauschen = ({N, art}) => {
  const w = art === 'shot' ? 1 / Math.sqrt(N) : art === 'noon' ? 1 / N : Math.sqrt(N);
  const fr = {shot: T`Phasenmessung mit $N = ${zahl(N)}$ unabh\u00e4ngigen Photonen. Wie gross ist die Unsicherheit $\Delta\varphi$ (Shot-Noise-Grenze)?`,
    noon: T`Phasenmessung mit einem NOON-Zustand aus $N = ${zahl(N)}$ Photonen. Wie gross ist $\Delta\varphi$ (Heisenberg-Grenze)?`,
    faktor: T`Um welchen Faktor verbessert ein NOON-Zustand mit $N = ${zahl(N)}$ Photonen die Phasenaufl\u00f6sung gegen\u00fcber $N$ unabh\u00e4ngigen Photonen?`}[art];
  const o = (x, warum) => ({text: M(sci(x)), wert: x, warum});
  return sc('sensor', {
    frage: fr,
    ok: o(w, {shot: T`Poisson: Schwankung $\sqrt N$, also $\Delta\varphi = 1/\sqrt N$.`, noon: T`Der NOON-Zustand sammelt die Phase $N\varphi$: $\Delta\varphi = 1/N$.`, faktor: T`$\frac{1/\sqrt N}{1/N} = \sqrt N$.`}[art]),
    falsch: [o(art === 'faktor' ? N : art === 'shot' ? 1 / N : 1 / Math.sqrt(N), 'Shot-Noise- und Heisenberg-Grenze verwechselt.'), o(art === 'faktor' ? 1 / Math.sqrt(N) : Math.sqrt(N), 'Kehrwert.'), o(art === 'faktor' ? 2 : 1 / (2 * N), 'Faktor ohne Bezug zu N.'), o(art === 'faktor' ? N * N : 1 / (N * N), 'Zu stark skaliert.')],
    hinweis: T`Klassisch (Laser, Poisson): $\Delta\varphi \sim 1/\sqrt N$. Verschr\u00e4nkt (NOON): $\Delta\varphi \sim 1/N$. Lektion 11.`,
    zw: T`$\sqrt{${zahl(N)}} = ${zahl(Math.sqrt(N), 4)}$`,
    weg: [T`Ergebnis $${sci(w)}$.`],
    chk: {orakel: 'rauschen', N, art}, min: 1});
};
GEN.se_rauschen = () => B.rauschen({N: pick([100, 400, 10000, 1e6, 2500]), art: pick(['shot', 'noon', 'faktor'])});

B.ligo = ({L, h}) => {
  const dL = h * L;
  const o = (x, warum) => ({text: T`$${sci(x)}\,\mathrm{m}$`, wert: x * 1e18, warum});
  return sc('sensor', {
    frage: T`Eine Gravitationswelle mit Dehnung $h = ${sci(h)}$ l\u00e4uft durch ein Michelson-Interferometer mit Armen von $${zahl(L / 1000)}\,\mathrm{km}$. Um wie viel \u00e4ndert sich eine Arml\u00e4nge?`,
    ok: o(dL, '$\\Delta L = h\\cdot L$.'),
    falsch: [o(dL * 1000, 'km nicht in m umgerechnet: Faktor 1000.'), o(h, 'Die Dehnung ist relativ, keine L\u00e4nge.'), o(dL * 200, 'Die 200 Reflexionen verl\u00e4ngern den Lichtweg, nicht die Arm\u00e4nderung.'), o(dL / 2, 'Faktor 2 eingef\u00fchrt.')],
    hinweis: T`Dehnung $h = \Delta L / L$. LIGO: 4 km, $\Delta L$ ein Tausendstel eines Protons. Lektion 11.`,
    zw: T`$L = ${sci(L)}\,\mathrm m$`,
    weg: [T`$\Delta L = ${sci(h)}\cdot${sci(L)} = ${sci(dL)}\,\mathrm m$.`],
    chk: {orakel: 'ligo', L, h}, min: 1});
};
GEN.se_ligo = () => B.ligo({L: pick([4000, 3000, 600]), h: pick([1e-21, 5e-22, 2e-21])});

B.eff = ({Nc, N1, N2, k}) => {
  const w = k === 1 ? Nc / N2 : Nc / N1;
  const o = (x, warum) => ({text: T`$\eta_${k} = ${zahl(x * 100, 3)}\,\%$`, wert: x, warum});
  return sc('sensor', {
    frage: T`Absolute Kalibrierung mit Photonenpaaren: Detektor 1 z\u00e4hlt $N_1 = ${zahl(N1)}$, Detektor 2 $N_2 = ${zahl(N2)}$, Koinzidenzen $N_c = ${zahl(Nc)}$ pro Sekunde. Wie gross ist die Effizienz von Detektor ${k}?`,
    ok: o(w, T`$\eta_1 = N_c/N_2$, $\eta_2 = N_c/N_1$: Jeder Klick des Partners k\u00fcndigt ein Photon an.`),
    falsch: [o(k === 1 ? Nc / N1 : Nc / N2, 'Durch die eigene Z\u00e4hlrate geteilt.'), o(Nc / (N1 + N2), 'Summe der Raten.'), o(Nc * Nc / (N1 * N2), 'Das ist $\\eta_1\\eta_2$.'), o(k === 1 ? N1 / N2 : N2 / N1, 'Ohne Koinzidenzen.')],
    hinweis: 'Die Paare entstehen gemeinsam. Klickt Detektor 2, ist bei Detektor 1 sicher ein Photon unterwegs. Lektion 11.',
    zw: T`$\eta_${k} = N_c / N_${k === 1 ? 2 : 1}$`,
    weg: [T`$\eta_${k} = \frac{${zahl(Nc)}}{${zahl(k === 1 ? N2 : N1)}} = ${zahl(w, 3)}$.`],
    chk: {orakel: 'eff', Nc, N1, N2, k}, min: 1});
};
GEN.se_eff = () => { const N0 = pick([1e5, 2e5, 5e4]), e1 = pick([0.2, 0.4, 0.6]), e2 = pick([0.3, 0.5, 0.7]); return B.eff({Nc: Math.round(N0 * e1 * e2), N1: Math.round(N0 * e1), N2: Math.round(N0 * e2), k: rnd(1, 2)}); };

const SENSOR = [
  {f: 'Warum heisst das Verfahren Ghost Imaging?', ok: ['Das Bild entsteht mit Photonen, die das Objekt nie ber\u00fchrt haben', 'Kamera-Photon und Partner sind korreliert. Pr\u00fcfung FS25, A3.'],
    falsch: [['Weil das Objekt unsichtbar ist', 'Nein.'], ['Weil es Geisterbilder durch Reflexe gibt', 'Nein.'], ['Weil nur ein Detektor verwendet wird', 'Es sind zwei: Bucket und Kamera.']], h: 'Wer trifft das Objekt, wer die Kamera?', z: 'Nur Koinzidenzen z\u00e4hlen.'},
  {f: 'Was misst der Bucket-Detektor beim Ghost Imaging?', ok: ['Nur ob ein Photon durch das Objekt kam, nicht wo', 'Lektion 11.'],
    falsch: [['Das ortsaufgel\u00f6ste Bild', 'Das macht die Kamera.'], ['Die Wellenl\u00e4nge', 'Nein.'], ['Die Polarisation', 'Nein.']], h: 'Ein Pixel.', z: 'Ortsinformation kommt vom Partner.'},
  {f: 'Welches Interferometer eignet sich f\u00fcr Gravitationswellen?', ok: ['Michelson mit langen Armen (LIGO)', 'Pr\u00fcfung FS25, A4.'],
    falsch: [['Mach-Zehnder mit kurzen Armen', 'LIGO ist ein Michelson.'], ['Fabry-Perot allein', 'Wird zur Verl\u00e4ngerung genutzt, ist aber nicht der Detektor.'], ['Stern-Gerlach', 'Kein Interferometer.']], h: 'Zwei senkrechte Arme.', z: 'Ein Arm wird l\u00e4nger, der andere k\u00fcrzer.'},
  {f: 'Wie misst ein NV-Zentrum ein Magnetfeld?', ok: ['Gr\u00fcnes Licht, Mikrowelle um 2.87 GHz durchstimmen, Dips in der roten Fluoreszenz; ihr Abstand gibt B', 'Lektion 11.'],
    falsch: [['Mit einer Kompassnadel im Diamanten', 'Nur als Bild.'], ['Durch Erw\u00e4rmung', 'Nein.'], ['\u00dcber die Farbe des Diamanten', 'Nein.']], h: 'Optisch detektierte Magnetresonanz.', z: '56 MHz pro mT.'},
  {f: 'Was ist ein Transition Edge Sensor (TES)?', ok: ['Ein supraleitender Film bei rund 100 mK, der einzelne Photonen \u00fcber ihre W\u00e4rme z\u00e4hlt', 'Lektion 11.'],
    falsch: [['Ein Laser', 'Nein.'], ['Ein Strahlteiler', 'Nein.'], ['Ein Magnetometer', 'Das ist NV.']], h: 'Kalorimeter am Sprungpunkt.', z: 'Photonenzahl aufl\u00f6sen.'}
];
GEN.se_begriff = () => ausListe('sensor', SENSOR);

// ---------- Richtig oder falsch ----------
RF.qubit = [
  [T`Die Messung eines Qubits liefert einen gewichteten Mittelwert aus 0 und 1.`, false, 'Sie liefert genau 0 oder 1, Lektion 1.'],
  [T`$\lvert\alpha\rvert^2 + \lvert\beta\rvert^2 = 1$ muss f\u00fcr jeden Qubitzustand gelten.`, true, 'Normierung.'],
  [T`$\frac{1}{\sqrt3}\lvert K\rangle + \frac{2}{\sqrt3}\lvert Z\rangle$ ist normiert.`, false, T`$\frac13 + \frac43 \neq 1$, \u00dcbung 1, A3b.`],
  [T`$Y^\dagger = Y$ f\u00fcr $Y = \begin{pmatrix}0 & -j\\ j & 0\end{pmatrix}$.`, true, '\u00dcbung 1, A9.'],
  [T`$\lvert 0\rangle$ und $\lvert +\rangle$ bilden eine orthogonale Basis.`, false, T`$\langle 0\vert +\rangle = \frac{1}{\sqrt2} \neq 0$. Linear unabh\u00e4ngig sind sie aber schon.`],
  [T`Elektrische Ladung ist quantisiert, L\u00e4nge (klassisch) kontinuierlich.`, true, 'Lektion 1, Verst\u00e4ndnisfrage 1.'],
  [T`Eine gewichtete M\u00fcnze, die doppelt so oft Kopf zeigt, hat $\sqrt{\frac23}\lvert K\rangle + \sqrt{\frac13}\lvert Z\rangle$.`, true, 'Lektion 1, Beispiele.']
];
RF.register = [
  [T`Ein Zustand mit Minuszeichen ist immer verschr\u00e4nkt.`, false, T`$\frac{1}{\sqrt2}(\lvert 00\rangle - \lvert 01\rangle) = \lvert 0\rangle\lvert -\rangle$.`],
  [T`$\frac{1}{\sqrt2}(\lvert 00\rangle + \lvert 01\rangle)$ ist nicht verschr\u00e4nkt.`, true, '\u00dcbung 3, A22.'],
  [T`$\frac{\sqrt3}{2}\lvert 00\rangle + \frac12\lvert 11\rangle$ ist verschr\u00e4nkt.`, true, '\u00dcbung 3, A23c.'],
  [T`Misst man in $\frac{1}{\sqrt2}\lvert 00\rangle + \frac12\lvert 10\rangle - \frac12\lvert 11\rangle$ das erste Qubit als 1, bleibt $\frac{1}{\sqrt2}(\lvert 10\rangle - \lvert 11\rangle)$.`, true, 'Lektion 3, Beispiel: nachnormieren.'],
  [T`Zwei faire Quantenm\u00fcnzen in der Luft: $\frac12(\lvert kk\rangle + \lvert kz\rangle + \lvert zk\rangle + \lvert zz\rangle)$.`, true, '\u00dcbung 3, A21.'],
  [T`Ein Register aus 3 Qubits hat 6 Basiszust\u00e4nde.`, false, '$2^3 = 8$.']
];
RF.gatter = [
  [T`$X = HZH$.`, true, '\u00dcbung 3, A16.'],
  [T`$Z\lvert +\rangle = \lvert -\rangle$.`, true, 'Lektion 3.'],
  [T`$H$ ist selbstinvers: $HH = 1$.`, true, 'Selbstunit\u00e4r und hermitesch.'],
  [T`$XZH\lvert 0\rangle = \lvert -\rangle$.`, false, T`$= X\lvert -\rangle = -\lvert -\rangle$. Probepr\u00fcfung A4a.`],
  [T`$X(\alpha\lvert 0\rangle + \beta\lvert 1\rangle) = \beta\lvert 0\rangle + \alpha\lvert 1\rangle$.`, true, '\u00dcbung 1, A8.'],
  [T`Ein Quantencomputer misst in der Regel in der x-Basis.`, false, 'Immer in der z-Basis, Lektion 3.']
];
RF.sga = [
  [T`Zwei vertikale SGAs hintereinander, $-z$ nach der ersten blockiert: Die zweite gibt 100 % $+z$.`, true, '\u00dcbung 2, A10.'],
  [T`Horizontale SGA, dann vertikale: 50 % $+z$, 50 % $-z$.`, true, '\u00dcbung 2, A12.'],
  [T`Nach $\mathrm{SGA}_z \to \mathrm{SGA}_x \to \mathrm{SGA}_z$ (Blenden je auf einem Ausgang) erh\u00e4lt man wieder 100 % $+z$.`, false, 'Die x-Messung l\u00f6scht die z-Information: 50:50.'],
  [T`$\lvert +z\rangle = \frac{1}{\sqrt2}(\lvert +x\rangle + \lvert -x\rangle)$.`, true, 'Lektion 2, Basiswechsel.'],
  [T`Spin ist eine echte Drehung des Elektrons um seine Achse.`, false, 'Nur eine Analogie, Lektion 2.'],
  [T`Spin-up-Elektronen in eine horizontale SGA schicken wirkt wie H auf $\lvert 0\rangle$.`, true, '\u00dcbung 3, A11.']
];
RF.mzi = [
  [T`Ein 50/50-Strahlteiler halbiert das Photon.`, false, 'Das Photon bleibt ganz, es ist in \u00dcberlagerung beider Wege.'],
  [T`Bei Reflexion an der dielektrischen Seite erh\u00e4lt das Licht eine Phase $\pi$.`, true, 'Lektion 2, Folie 5.'],
  [T`Zehn Photonen am Strahlteiler l\u00f6sen fast immer beide Detektoren aus.`, true, T`$1 - 2^{-9} = 99.8\,\%$, \u00dcbung 2, A2.`],
  [T`Zwei gleiche Strahlteiler hintereinander wirken wie zwei Hadamard-Gatter.`, true, '\u00dcbung 3, A12.'],
  [T`Eine Welcher-Weg-Messung l\u00e4sst die Interferenz bestehen.`, false, 'Sie zerst\u00f6rt sie.'],
  [T`Ein 30/70-Strahlteiler hat die Matrix $\begin{pmatrix}\sqrt{0.3} & \sqrt{0.7}\\ \sqrt{0.7} & -\sqrt{0.3}\end{pmatrix}$.`, true, '\u00dcbung 2, A3.']
];
RF.bb84 = [
  [T`Das One-Time-Pad ist bewiesen sicher, wenn der Schl\u00fcssel zuf\u00e4llig, geheim und so lang wie die Nachricht ist.`, true, 'Vernam-Chiffre, Lektion 2.'],
  [T`Bei BB84 werden die Bitwerte \u00f6ffentlich verglichen.`, false, 'Nur die Basen. Dann eine Stichprobe der Bits zur Kontrolle.'],
  [T`Eve kennt nach dem Basisvergleich ein Bit mit Wahrscheinlichkeit $\frac34$.`, true, '\u00dcbung 3, A2.'],
  [T`BB84 wurde von Bennett und Brassard vorgeschlagen.`, true, 'B und B, 1984.'],
  [T`Shor bedroht RSA, BB84 ist eine Antwort darauf.`, true, 'Lektion 2, Zusammenfassung.'],
  [T`Bei BB84 bleibt nach dem Basisvergleich etwa ein Viertel der Bits.`, false, 'Etwa die H\u00e4lfte.']
];
RF.cnot = [
  [T`Bei IBM steht q[0] im Ket rechts: $\lvert q_1 q_0\rangle$.`, true, 'Probepr\u00fcfung A9.'],
  [T`CNOT mit Kontrolle rechts: $\lvert 01\rangle \to \lvert 11\rangle$.`, true, '\u00dcbung 3, A24b.'],
  [T`Das CNOT ver\u00e4ndert die Kontrolle nie.`, false, T`In der Standardbasis nicht. Mit Ziel in $\lvert -\rangle$ bekommt die Kontrolle eine Phase (Test 1, A9b).`],
  [T`$H$ auf q[0], dann CNOT (Kontrolle q[0]) erzeugt $\frac{1}{\sqrt2}(\lvert 00\rangle + \lvert 11\rangle)$.`, true, 'Bell-Zustand.'],
  [T`$\frac{1}{\sqrt2}(\lvert 10\rangle + \lvert 11\rangle)$ ist verschr\u00e4nkt.`, false, T`$= \lvert 1\rangle\lvert +\rangle$, \u00dcbung 3, A23d.`],
  [T`Verschr\u00e4nkung wird mit einem Zwei-Qubit-Gatter erzeugt.`, true, 'Ein-Qubit-Gatter allein erzeugen nur Produkte.']
];
RF.dj = [
  [T`$f(0) = 1$, $f(1) = 0$ ist balanciert.`, true, 'Verschiedene Werte.'],
  [T`Klassisch reicht f\u00fcr ein Bit eine Abfrage, um konstant von balanciert zu unterscheiden.`, false, T`Man braucht $f(0)$ und $f(1)$.`],
  [T`Mit Start $\lvert 01\rangle$ zeigt $x = 0$ eine konstante Funktion an.`, true, 'Lektion 4.'],
  [T`Mit Start $\lvert 11\rangle$ zeigt $x = 0$ eine konstante Funktion an.`, false, 'Umgekehrt, \u00dcbung 5, A5.'],
  [T`Das Ancilla-Qubit wird in $\lvert -\rangle$ gebracht, damit $U_f$ eine Phase $(-1)^{f(x)}$ erzeugt.`, true, 'Phase Kickback.'],
  [T`Der Deutsch-Jozsa-Algorithmus hat grosse kommerzielle Anwendungen.`, false, 'Lektion 4: keine bekannt, aber er zeigt das Prinzip.']
];
RF.tele = [
  [T`Teleportation \u00fcbertr\u00e4gt Materie.`, false, 'Nur den Zustand.'],
  [T`Alice muss den Zustand des Qubits nicht kennen.`, true, 'Unbekannter Zustand, Lektion 5.'],
  [T`Bei Alices Ergebnis 00 muss Bob nichts tun.`, true, 'Lektion 5.'],
  [T`Superdense Coding: Alice sendet 01 mit X auf ihr Qubit.`, true, 'Lektion 6.'],
  [T`Eve kann beim Superdense Coding aus Alices Qubit allein die zwei Bits lesen.`, false, 'Ohne Bobs Qubit hat sie nur einen Teil eines verschr\u00e4nkten Zustands.'],
  [T`Teleportation ist umgekehrtes Superdense Coding.`, true, 'Lektion 6, Vergleich.']
];
RF.laser = [
  [T`Laser steht f\u00fcr Light Amplification by Stimulated Emission of Radiation.`, true, 'Lektion 7.'],
  [T`Ein Photon bei 488 nm hat etwa 2.5 eV.`, true, T`$1240/488 = 2.54$.`],
  [T`He-Ne-Laser strahlen gr\u00fcn bei 532 nm.`, false, 'He-Ne: 633 nm rot. 532 nm ist ein frequenzverdoppelter Nd:YAG.'],
  [T`Laserlicht hat Intensit\u00e4tsschwankungen nach Poisson.`, true, T`Schwankung $\sqrt N$, Lektion 11.`],
  [T`Der Wirkungsgrad eines N$_2$-Lasers liegt \u00fcber 10 %.`, false, 'Unter 1 %, Lektion 7.'],
  [T`Spontane Emission braucht ein einfallendes Photon.`, false, 'Das ist induzierte Emission.']
];
RF.grover = [
  [T`Grover braucht etwa $\frac{\pi}{4}\sqrt N$ Iterationen.`, true, 'Lektion 8.'],
  [T`Bei $N = 4$ findet Grover das Element nach einer Iteration sicher.`, true, T`$\sin^2(3\cdot30^\circ) = 1$.`],
  [T`Bei $N = 8$ ist die Erfolgswahrscheinlichkeit nach zwei Iterationen $\frac{121}{128}$.`, true, 'Lektion 8, Aufgabe.'],
  [T`Grover beschleunigt die Suche exponentiell.`, false, 'Quadratisch.'],
  [T`Das Orakel f\u00fcr $\lvert 11\rangle$ bei zwei Qubits ist ein Controlled-Z.`, true, 'Lektion 8.'],
  [T`Ein klassischer Rechner kann Quantenrechner beliebiger Gr\u00f6sse simulieren.`, false, 'Speicher verdoppelt sich pro Qubit, rund 46 Qubits sind die Grenze (Lektion 4).']
];
RF.bombe = [
  [T`Bei einem Blindg\u00e4nger klickt immer der helle Detektor.`, true, 'Interferenz bleibt.'],
  [T`Klickt der dunkle Detektor, ist die Bombe sicher scharf.`, true, 'Ein Blindg\u00e4nger kann ihn nicht ausl\u00f6sen.'],
  [T`Bei scharfer Bombe klicken beide Detektoren je in 50 % der F\u00e4lle.`, false, 'Je 25 %, 50 % explodiert.'],
  [T`Die Bombe wirkt wie eine Welcher-Weg-Messung.`, true, 'Sie absorbiert das Photon im Arm oder nicht.'],
  [T`Der Satz von Bayes liefert $P(A\mid B) = \frac{P(B\mid A)P(A)}{P(B)}$.`, true, 'Lektion 9.']
];
RF.fehler = [
  [T`Der 3-Bit-Code korrigiert einen Bitfehler.`, true, '\u00dcbung 8.'],
  [T`$P_{fail} = 3p^2 - 2p^3$ beim 3-Bit-Code.`, true, T`$3p^2(1-p) + p^3$ ausmultipliziert.`],
  [T`Bei $p = 0.01$ verbessert der 3-Bit-Code die Fehlerrate etwa um den Faktor 34.`, true, T`$0.01/0.000298 = 33.6$.`],
  [T`$000$ und $111$ haben verschiedene Syndrome.`, false, 'Beide (0, 0).'],
  [T`Das Syndrom (1, 1) zeigt auf das mittlere Bit.`, true, '\u00dcbung 8, A6.'],
  [T`Wiederholung hilft auch, wenn $p > 0.5$ ist.`, false, 'Dann wird es schlechter.']
];
RF.sensor = [
  [T`LIGO ist ein Michelson-Interferometer mit 4 km langen Armen.`, true, 'Lektion 11.'],
  [T`Ohne Gravitationswelle ist der LIGO-Detektor hell.`, false, 'Dunkel: Die Strahlen l\u00f6schen sich aus.'],
  [T`Ein NOON-Zustand erreicht die Heisenberg-Grenze $\Delta\varphi \sim 1/N$.`, true, 'Lektion 11.'],
  [T`Ein TES arbeitet bei Raumtemperatur.`, false, 'Bei rund 100 mK.'],
  [T`Beim Ghost Imaging tr\u00e4gt das Kamera-Photon die Ortsinformation.`, true, 'Lektion 11.'],
  [T`Ein NV-Zentrum sitzt in einem Diamanten.`, true, 'Stickstoff-Fehlstelle.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.x_qubit = () => { const p0 = pick([0.2, 0.55, 0.1, 0.8]); return kette('qubit', 'Wie Test 1, Aufgabe 1', 'Messung vieler Qubits und Normierung.', [B.haeuf({N: pick([500, 800, 2000]), p0}), GEN.q_norm(), GEN.q_begriff()]); };
GEN.x_register = () => { const x1 = SIGNIERT(), x0 = SIGNIERT(); return kette('register', 'Zwei-Bit-Register wie Probepr\u00fcfung, Aufgabe 3', 'Amplituden, Wahrscheinlichkeiten, Verschr\u00e4nkung.', [B.kron({x1, x0}), B.kronp({x1, x0, k: rnd(0, 3)}), GEN.r_versch()]); };
GEN.x_gatter = () => kette('gatter', 'Ausdr\u00fccke wie Test 1, Aufgabe 4', 'Gatter von rechts nach links.', [GEN.g_ausdruck(), GEN.g_ausdruck(), GEN.g_produkt()]);
GEN.x_sga = () => kette('sga', 'Stern-Gerlach-Ketten wie Test 1, A5 bis A7', 'Elektronen mit zuf\u00e4lligem Spin.', [B.sga({kette: sgaZufall(2)}), B.sga({kette: sgaZufall(3)}), GEN.s_winkel()]);
GEN.x_mzi = () => kette('mzi', 'Mach-Zehnder wie Test 1, Aufgabe 12', 'Einzelne Photonen im Interferometer.', [GEN.m_begriff(), GEN.m_phase(), GEN.m_koinz()]);
GEN.x_bb84 = () => kette('bb84', 'BB84 wie Pr\u00fcfung FS25, Aufgabe 13', 'Tabelle, Schl\u00fcssel, Eve.', [GEN.b_tab(), B.eve({art: 'laenge', N: 1e6}), B.eve({art: 'alle', n: 20})]);
GEN.x_cnot = () => kette('cnot', 'Schaltkreise wie Test 1, Aufgabe 9', 'IBM-Reihenfolge $\\lvert q_1 q_0\\rangle$.', [GEN.c_kreis(), GEN.c_kreis(), GEN.c_bell()]);
GEN.x_dj = () => kette('dj', 'Deutsch-Jozsa wie Probepr\u00fcfung, Aufgabe 10', 'Konstant oder balanciert mit einer Abfrage.', [GEN.d_dj(), GEN.d_klass(), GEN.d_begriff()]);
GEN.x_tele = () => kette('tele', 'Teleportation und Superdense Coding', 'Test 1, A13 und A14.', [GEN.t_tele(), GEN.t_sdc(), GEN.t_begriff()]);
GEN.x_laser = () => { const [l] = pick(LAMBDA.slice(0, 4)); return kette('laser', 'Laser wie Pr\u00fcfung FS25, A15 und A16', T`$\lambda = ${fLam(l)}$.`, [B.intens({P: 10e-3, d: 1e-3, art: 'strahl'}), B.photonen({P: 1e-3, l}), B.energie({l, art: 'f'})]); };
GEN.x_grover = () => { const n = pick([3, 4]); return kette('grover', 'Grover von Hand', T`$N = ${2 ** n}$, ein markierter Eintrag.`, [B.groverSchritt({n}), B.grover({n, k: 2}), B.groverOpt({n})]); };
GEN.x_bombe = () => kette('bombe', 'Bombentest wie Pr\u00fcfung FS25, Aufgabe 2', 'Mach-Zehnder mit Bombe im unteren Arm.', [GEN.bo_begriff(), B.bombe({art: 'dunkel'}), GEN.bo_bayes()]);
GEN.x_fehler = () => kette('fehler', 'Wiederholungscode wie \u00dcbung 8', 'Kodieren, Syndrom, Fehlerrate.', [GEN.f_syndrom(), GEN.f_mehrheit(), GEN.f_pfail()]);
GEN.x_sensor = () => kette('sensor', 'Quantensensoren wie Pr\u00fcfung FS25, A3 und A4', 'Ghost Imaging, LIGO, NV.', [GEN.se_begriff(), GEN.se_ligo(), GEN.se_nv()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
