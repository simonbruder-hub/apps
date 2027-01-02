// Zufallsaufgaben fuer den AN-Trainer: Analysis 1 bis 3 (Folien). Bezeichnungen nach den Folien.
(function (root) {
'use strict';
// ---------- Kern: Zufall, Zahlen, Aufgabenformen ----------
let zufall = Math.random;
// String.raw, danach \uXXXX in echte Zeichen, damit der Quellcode ASCII bleibt
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const r6 = x => { x = +x; if (Math.abs(x) < 1e-11) return 0; return +x.toPrecision(10); };
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const PI = Math.PI;

function zahl(x, sig = 4) {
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
const M = s => '$' + s + '$';
const fZ = x => zahl(x);

function nahe(a, b, rel) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => nahe(x, b[i], rel));
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  // Grenze wie an_pruefen.py (nah): genau 2 % daneben gilt auch als zu nahe, sonst rutscht ein Ablenker durch
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-6;
}
const gueltig = w => (Array.isArray(w) ? w.every(gueltig) : typeof w !== 'number' || isFinite(w));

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
  return {thema, typ: 'sc', fig: o.fig || '', frage: o.frage,
    optionen: mischen(opts).map(x => ({text: x.text, ok: x.ok, warum: x.warum, wert: x.wert})),
    hinweis: o.hinweis, zw: o.zw, rechenweg: o.weg, chk: o.chk ? Object.assign({}, o.chk, o.tol ? {tol: o.tol} : {}) : null, min: o.min || 2, pkt: o.pkt || 1};
}
function kette(thema, titel, fig, teile) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig, teile,
    min: teile.reduce((a, t) => a + t.min, 0), pkt: teile.reduce((a, t) => a + t.pkt, 0)};
}
const textSc = (thema, frage, ok, falsch, hinweis, zw, weg) => sc(thema, {frage, ok: {text: ok[0], warum: ok[1]},
  falsch: falsch.map(([text, warum]) => ({text, warum})), hinweis, zw, weg: weg || [ok[0] + '.', ok[1]], min: 1});
const setFrage = (p, frage) => { if (p) p.frage = frage; return p; };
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

// ---------- Ausdrucksbaum: LaTeX, Zahlwert und Python-Text aus derselben Quelle ----------
// Knoten: Zahl | 'x' (Variable) | 'pi' | ['q', p, q] Bruch | ['+', ...] | ['*', ...] | ['/', z, n] | ['^', b, e] | ['f', name, arg]
const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
function Q(p, q = 1) { if (q < 0) { p = -p; q = -q; } const g = ggt(Math.round(p), Math.round(q)) || 1; p /= g; q /= g; return q === 1 ? p : ['q', p, q]; }
const add = (...t) => ['+', ...t];
const mul = (...t) => ['*', ...t];
const dv = (a, b) => ['/', a, b];
const pw = (a, b) => ['^', a, b];
const F = (name, a) => ['f', name, a];
const neg = a => mul(-1, a);
const sub = (a, b) => add(a, neg(b));
const istZahl = e => typeof e === 'number' || (Array.isArray(e) && e[0] === 'q');
const zwert = e => (typeof e === 'number' ? e : e[1] / e[2]);

function vereinf(e) {
  if (!Array.isArray(e) || e[0] === 'q') return e;
  if (e[0] === 'f') return ['f', e[1], vereinf(e[2])];
  const k = e.slice(1).map(vereinf);
  if (e[0] === '+') {
    let t = [];
    for (const x of k) { if (Array.isArray(x) && x[0] === '+') t.push(...x.slice(1)); else t.push(x); }
    t = t.filter(x => !(istZahl(x) && zwert(x) === 0));
    const zs = t.filter(x => typeof x === 'number');
    if (zs.length > 1) { const s = zs.reduce((a, b) => a + b, 0); t = t.filter(x => typeof x !== 'number'); if (s !== 0) t.push(r6(s)); }
    if (!t.length) return 0;
    return t.length === 1 ? t[0] : ['+', ...t];
  }
  if (e[0] === '*') {
    let t = [];
    for (const x of k) { if (Array.isArray(x) && x[0] === '*') t.push(...x.slice(1)); else t.push(x); }
    let c = 1, qn = null;
    const rest = [];
    for (const x of t) {
      if (typeof x === 'number') c *= x;
      else if (Array.isArray(x) && x[0] === 'q') qn = qn ? [qn[0] * x[1], qn[1] * x[2]] : [x[1], x[2]];
      else rest.push(x);
    }
    let kz = qn ? Q(Math.round(c * qn[0]), qn[1]) : r6(c);
    if (qn && !Number.isInteger(c * qn[0])) kz = r6(c * qn[0] / qn[1]);
    if (istZahl(kz) && zwert(kz) === 0) return 0;
    if (!rest.length) return kz;
    if (istZahl(kz) && zwert(kz) === 1) return rest.length === 1 ? rest[0] : ['*', ...rest];
    return ['*', kz, ...rest];
  }
  if (e[0] === '/') { if (istZahl(k[1]) && zwert(k[1]) === 1) return k[0]; if (istZahl(k[0]) && zwert(k[0]) === 0) return 0; return ['/', k[0], k[1]]; }
  if (e[0] === '^') { if (istZahl(k[1]) && zwert(k[1]) === 1) return k[0]; if (istZahl(k[1]) && zwert(k[1]) === 0) return 1; return ['^', k[0], k[1]]; }
  return [e[0], ...k];
}

// negativ fuehrend? (fuer das Vorzeichen in Summen)
function negativ(e) {
  if (typeof e === 'number') return e < 0;
  if (Array.isArray(e) && e[0] === 'q') return e[1] < 0;
  if (Array.isArray(e) && e[0] === '*') return istZahl(e[1]) && zwert(e[1]) < 0;
  if (Array.isArray(e) && e[0] === '/') return negativ(e[1]);
  return false;
}
function absT(e) {
  if (typeof e === 'number') return -e;
  if (e[0] === 'q') return ['q', -e[1], e[2]];
  if (e[0] === '/') return ['/', absT(e[1]), e[2]];
  const c = e[1], cn = typeof c === 'number' ? -c : ['q', -c[1], c[2]];
  return vereinf(['*', cn, ...e.slice(2)]);
}
const VAR = {x: 'x', t: 't', s: 's', n: 'n', y: 'y', k: 'k', u: 'u'};
const FN = {sin: '\\sin', cos: '\\cos', tan: '\\tan', ln: '\\ln', sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', arcsin: '\\arcsin', arccos: '\\arccos', arctan: '\\arctan', arsinh: '\\operatorname{arsinh}', arcosh: '\\operatorname{arcosh}', artanh: '\\operatorname{artanh}'};
function tex(e, ctx) {
  e = vereinf(e);
  return texR(e, ctx || '');
}
function atom(e) { return typeof e === 'string' || (typeof e === 'number' && e >= 0) || (Array.isArray(e) && (e[0] === 'f' || e[0] === '^')); }
function texR(e, ctx) {
  if (typeof e === 'number') return zahl(e, 6);
  if (typeof e === 'string') return e === 'pi' ? '\\pi' : (VAR[e] || e);
  const op = e[0];
  if (op === 'q') return (e[1] < 0 ? '-' : '') + `\\frac{${Math.abs(e[1])}}{${e[2]}}`;
  if (op === '+') {
    let s = '';
    e.slice(1).forEach((t, i) => {
      if (i === 0) { s += texR(t, '+'); return; }
      if (negativ(t)) s += ' - ' + texR(absT(t), '+'); else s += ' + ' + texR(t, '+');
    });
    return ctx === '*' || ctx === '^' || ctx === 'neg' ? `\\left(${s}\\right)` : s;
  }
  if (op === '*') {
    const f = e.slice(1);
    let s = '', start = 0;
    if (istZahl(f[0])) {
      const c = zwert(f[0]);
      if (c === -1) s = '-';
      else if (typeof f[0] === 'number') s = zahl(c, 6);
      else s = texR(f[0], '*');
      start = 1;
    }
    for (let i = start; i < f.length; i++) {
      const t = f[i];
      let ts = texR(t, '*');
      if (typeof t === 'number' || (Array.isArray(t) && t[0] === 'q')) ts = (i > 0 ? '\\cdot ' : '') + ts;
      else if (i > 0 && s && s !== '-' && /[0-9}]$/.test(s) && /^[0-9]/.test(ts)) ts = '\\cdot ' + ts;
      else if (i > start && Array.isArray(t) && (t[0] === 'f' || t[0] === '/')) ts = '\\,' + ts;
      s += ts;
    }
    return ctx === '^' ? `\\left(${s}\\right)` : s;
  }
  if (op === '/') {
    const n = e[1];
    if (negativ(n)) return '-\\frac{' + texR(absT(n), '') + '}{' + texR(e[2], '') + '}';
    return `\\frac{${texR(n, '')}}{${texR(e[2], '')}}`;
  }
  if (op === '^') {
    const b = e[1], x = e[2];
    let bs = texR(b, '^');
    if (!atom(b) || (Array.isArray(b) && (b[0] === 'f' || b[0] === '^'))) bs = `\\left(${texR(b, '')}\\right)`;
    if (Array.isArray(b) && b[0] === 'f' && b[1] !== 'exp' && b[1] !== 'sqrt' && b[1] !== 'abs' && FN[b[1]]) return `${FN[b[1]]}^{${texR(x, '')}}\\left(${texR(b[2], '')}\\right)`;
    return `${bs}^{${texR(x, '')}}`;
  }
  if (op === 'f') {
    const n = e[1], a = e[2];
    if (n === 'exp') return `e^{${texR(a, '')}}`;
    if (n === 'sqrt') return `\\sqrt{${texR(a, '')}}`;
    if (n === 'abs') return `\\left\\lvert ${texR(a, '')}\\right\\rvert`;
    if (n === 'eps') return `\\varepsilon\\left(${texR(a, '')}\\right)`;
    return `${FN[n]}\\left(${texR(a, '')}\\right)`;
  }
  throw new Error('tex ' + JSON.stringify(e));
}
const FV = {sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, arsinh: Math.asinh, arcosh: Math.acosh, artanh: Math.atanh, eps: v => (v >= 0 ? 1 : 0)};
function ev(e, env) {
  if (typeof e === 'number') return e;
  if (typeof e === 'string') return e === 'pi' ? PI : env[e];
  const op = e[0];
  if (op === 'q') return e[1] / e[2];
  if (op === '+') return e.slice(1).reduce((a, t) => a + ev(t, env), 0);
  if (op === '*') return e.slice(1).reduce((a, t) => a * ev(t, env), 1);
  if (op === '/') return ev(e[1], env) / ev(e[2], env);
  if (op === '^') return Math.pow(ev(e[1], env), ev(e[2], env));
  if (op === 'f') return FV[e[1]](ev(e[2], env));
  throw new Error('ev ' + op);
}
// Python-Text fuer das Pruefskript (math-Namensraum, eps = Heaviside)
const PYF = {ln: 'log', arsinh: 'asinh', arcosh: 'acosh', artanh: 'atanh', arcsin: 'asin', arccos: 'acos', arctan: 'atan'};
function py(e) {
  if (typeof e === 'number') return '(' + String(e) + ')';
  if (typeof e === 'string') return e;
  const op = e[0];
  if (op === 'q') return `(${e[1]}/${e[2]})`;
  if (op === '+') return '(' + e.slice(1).map(py).join('+') + ')';
  if (op === '*') return '(' + e.slice(1).map(py).join('*') + ')';
  if (op === '/') return `(${py(e[1])}/${py(e[2])})`;
  if (op === '^') return `(${py(e[1])}**${py(e[2])})`;
  if (op === 'f') return `${PYF[e[1]] || e[1]}(${py(e[2])})`;
  throw new Error('py ' + op);
}
// Werte an Teststellen
const werte = (e, v, pts) => pts.map(p => r6(ev(e, {[v]: p})));
// Formel-Option: Text aus dem Baum, Wert an den Teststellen
const fo = (e, v, pts, warum, links) => ({text: M((links || '') + tex(e)), wert: werte(e, v, pts), warum});
// Zahl als Bruch, wenn ein kleiner Nenner passt
function zn(x, sig = 4) {
  for (let q = 2; q <= 12; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9 && Math.abs(Math.round(x) - x) > 1e-9) return (p < 0 ? '-' : '') + `\\frac{${Math.abs(p) / ggt(Math.abs(p), q)}}{${q / ggt(Math.abs(p), q)}}`; }
  return zahl(x, sig);
}
const zo = (x, warum, sig) => ({text: M(zn(x, sig || 4)), wert: r6(x), warum});
const X = 'x';
// Polynom aus Koeffizienten [c0, c1, c2, ...]
const poly = (c, v = X) => vereinf(add(...c.map((k, i) => (i === 0 ? k : mul(k, i === 1 ? v : pw(v, i)))).reverse()));
const N = 'n', TT = 't', SS = 's';
const ex = (k, v = X) => F('exp', mul(k, v));
const sinT = (k, v = X) => F('sin', mul(k, v));
const cosT = (k, v = X) => F('cos', mul(k, v));
const intv = (a, b, ia, ib) => ({a, b, ia, ib});
const PT = [0.5, 1.2, 2];

// ======================= AN 1 =======================
// ---------- Folgen und Grenzwerte (Woche 1, 2, 4) ----------
B.grat = ({dz, dn, a, b, c, d}) => {
  const z = add(mul(a, pw(N, dz)), mul(c, pw(N, dz - 1))), nn = add(mul(b, pw(N, dn)), mul(d, dn - 1 ? pw(N, dn - 1) : 1));
  const ok = dz === dn ? a / b : dz < dn ? 0 : 'div';
  const o = (w, warum) => ({text: w === 'div' ? 'divergiert (gegen $\\pm\\infty$)' : M(zahl(w)), wert: w === 'div' ? 'div' : r6(w), warum});
  const txt = T`$\lim\limits_{n\to\infty}${tex(dv(z, nn))}$`;
  return sc('grenz', {fig: '', frage: T`Wie gross ist ${txt}?`,
    ok: o(ok, dz === dn ? 'Gleicher Grad: Quotient der f\u00fchrenden Koeffizienten.' : dz < dn ? 'Nennergrad gr\u00f6sser: Der Bruch geht gegen null.' : 'Z\u00e4hlergrad gr\u00f6sser: Der Betrag w\u00e4chst \u00fcber alle Grenzen.'),
    falsch: [o(dz === dn ? 0 : a / b, dz === dn ? 'Null gilt nur, wenn der Nenner den h\u00f6heren Grad hat.' : 'Quotient der f\u00fchrenden Koeffizienten gilt nur bei gleichem Grad.'),
      o(c / d, 'Die Koeffizienten der niedrigeren Potenzen spielen f\u00fcr $n\\to\\infty$ keine Rolle.'),
      o(ok === 'div' ? 0 : 'div', ok === 'div' ? 'Null w\u00e4re es bei h\u00f6herem Nennergrad.' : 'Divergenz nur bei h\u00f6herem Z\u00e4hlergrad.'),
      o(b / a, 'Kehrwert: Z\u00e4hler durch Nenner, nicht umgekehrt.'), o(1, 'Nicht jeder Bruch von Polynomen strebt gegen 1.')],
    hinweis: 'Z\u00e4hler und Nenner durch die h\u00f6chste Potenz von $n$ im Nenner teilen.',
    zw: T`Grad Z\u00e4hler ${dz}, Grad Nenner ${dn}.`,
    weg: [T`Durch $n^{${dn}}$ teilen: Alle Terme mit negativer Potenz von $n$ gehen gegen null.`, dz === dn ? T`Grenzwert $\frac{${fZ(a)}}{${fZ(b)}} = ${zahl(a / b)}$.` : dz < dn ? 'Im Z\u00e4hler bleibt nur $n^{-k}$-Terme: Grenzwert 0.' : 'Im Z\u00e4hler bleibt eine positive Potenz von $n$: bestimmte Divergenz.'],
    chk: {orakel: 'lim_n', f: py(dv(z, nn))}, min: 2});
};
GEN.g_rat = () => { const dn = pick([2, 3, 4]), dz = dn + pick([0, 0, 0, -1, 1]); return B.grat({dz, dn, a: pick([2, 3, 5, 6, -4, 30]), b: pick([4, -3, 2, 7]), c: pick([-2, 1, 5, -7]), d: pick([1, -3, 8, 6])}); };

B.gwurz = ({a, b}) => {
  const ok = b / (2 * a);
  const e = sub(F('sqrt', add(mul(a * a, pw(N, 2)), mul(b, N))), mul(a, N));
  return sc('grenz', {frage: T`Wie gross ist $\lim\limits_{n\to\infty}\left(${tex(e)}\right)$?`,
    ok: zo(ok, 'Mit der 3. binomischen Formel erweitern, dann durch $n$ teilen.'),
    falsch: [zo(0, T`$\infty - \infty$ ist unbestimmt, nicht null.`), zo(b / a, 'Den Faktor 2 im Nenner $\\sqrt{a^2} + a$ vergessen.'),
      {text: 'divergiert', wert: 'div', warum: 'Die Differenz bleibt beschr\u00e4nkt, weil sich die f\u00fchrenden Terme aufheben.'}, zo(b / (2 * a * a), T`Nach dem Erweitern steht im Nenner $\sqrt{${a * a}} + ${a} = ${2 * a}$, nicht $2\cdot${a * a}$.`)],
    hinweis: T`Erweitern mit $\sqrt{\ldots} + ${a}n$ (3. binomische Formel), Folie Woche 2.`,
    zw: T`$\frac{${b}n}{\sqrt{${a * a}n^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}n} + ${a}n}$`,
    weg: [T`$\left(\sqrt{\ldots} - ${a}n\right)\frac{\sqrt{\ldots} + ${a}n}{\sqrt{\ldots} + ${a}n} = \frac{${b}n}{\sqrt{${a * a}n^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}n} + ${a}n}$.`, T`Durch $n$ teilen: $\frac{${b}}{\sqrt{${a * a}} + ${a}} = ${zahl(ok)}$.`],
    chk: {orakel: 'lim_n', f: py(e)}, min: 3});
};
GEN.g_wurzel = () => B.gwurz({a: pick([2, 3, 4, 5, 8]), b: pick([-20, -12, -6, 4, 10, 15, 24])});

B.gx0 = ({x0, r1, r2}) => {
  const z = poly([x0 * r1, -(x0 + r1), 1]), nn = poly([x0 * r2, -(x0 + r2), 1]);
  const ok = (x0 - r1) / (x0 - r2);
  return sc('grenz', {frage: T`Wie gross ist $\lim\limits_{x\to ${x0}}${tex(dv(z, nn))}$?`,
    ok: zo(ok, T`Beide Polynome haben die Nullstelle $${x0}$: Faktor $(x ${x0 < 0 ? '+' : '-'} ${Math.abs(x0)})$ k\u00fcrzen, dann einsetzen.`),
    falsch: [{text: T`existiert nicht, weil $\frac{0}{0}$`, wert: 'nein', warum: T`$\frac00$ ist unbestimmt, nicht undefiniert: erst k\u00fcrzen.`},
      zo(r1 / r2, 'Die Nullstellen der Restfaktoren dividiert, statt $x_0$ einzusetzen.'), zo(0, 'Nur der Z\u00e4hler wird null, wenn man nicht k\u00fcrzt. Der Nenner auch.'),
      zo((x0 - r2) / (x0 - r1), 'Z\u00e4hler und Nenner vertauscht.'), zo(1, 'Der gemeinsame Faktor k\u00fcrzt sich, der Rest nicht.')],
    hinweis: 'Folie Woche 4, Definitionsl\u00fccke: Faktorisieren, gemeinsamen Faktor k\u00fcrzen, dann einsetzen.',
    zw: T`$${tex(z)} = (x ${x0 < 0 ? '+' : '-'} ${Math.abs(x0)})(x ${r1 < 0 ? '+' : '-'} ${Math.abs(r1)})$`,
    weg: [T`$\frac{(x - (${x0}))(x - (${r1}))}{(x - (${x0}))(x - (${r2}))} = \frac{x - (${r1})}{x - (${r2})}$ f\u00fcr $x \ne ${x0}$.`, T`Einsetzen: $\frac{${x0 - r1}}{${x0 - r2}} = ${zahl(ok)}$.`],
    chk: {orakel: 'lim_x', f: py(dv(z, nn)), x0}, min: 2});
};
GEN.g_x0 = () => { const x0 = pick([-3, -2, -1, 1, 2, 3, 4]); const r1 = pick([-4, -1, 0, 2, 5]), r2 = pick([-5, -3, 1, 3, 6]); if (r1 === x0 || r2 === x0 || r1 === r2 || x0 === r2) return null; return B.gx0({x0, r1, r2}); };

const GRENZ = [
  {f: T`Was bedeutet $\lim\limits_{n\to\infty} a_n = a$?`, ok: [T`F\u00fcr jedes $\varepsilon > 0$ liegen ab einem Index alle $a_n$ in $(a - \varepsilon, a + \varepsilon)$.`, 'Das ist die Definition aus Woche 2: fast alle Folgenglieder liegen beliebig nahe bei $a$.'],
    falsch: [[T`Irgendein $a_n$ ist gleich $a$.`, 'Die Glieder m\u00fcssen $a$ nie erreichen, etwa $a_n = \\frac1n$.'], [T`Die Folge ist monoton und beschr\u00e4nkt.`, 'Das ist ein hinreichendes Kriterium, nicht die Definition.'], [T`Unendlich viele $a_n$ liegen nahe bei $a$.`, 'Das reicht nicht: $(-1)^n$ hat unendlich viele Glieder nahe bei 1 und divergiert.']], h: 'Woche 2: Konvergenz und Grenzwertbegriff.', z: 'Ab einem Index alle Glieder.'},
  {f: T`Welche Folge divergiert?`, ok: [T`$a_n = (-1)^n\frac{n}{n + 1}$`, 'Die Glieder springen zwischen der N\u00e4he von $-1$ und $+1$, es gibt keinen Grenzwert.'],
    falsch: [[T`$a_n = \frac{(-1)^n}{n}$`, 'Der Betrag geht gegen null, also konvergiert die Folge gegen 0.'], [T`$a_n = \left(\frac23\right)^n$`, 'Geometrische Folge mit $\\lvert q\\rvert < 1$: Grenzwert 0.'], [T`$a_n = \frac{3n^2 + 1}{n^2}$`, 'Gleicher Grad: Grenzwert 3.']], h: 'Alternierende Vorzeichen.', z: 'Teilfolgen gerade und ungerade.'},
  {f: T`$\lim\limits_{n\to\infty}\frac{4^n + (-1)^n 7^n}{5^n + 7^n}$?`, ok: ['existiert nicht', 'Durch $7^n$ teilen: $\\frac{(4/7)^n + (-1)^n}{(5/7)^n + 1} \\to \\pm1$, also zwei H\u00e4ufungspunkte.'],
    falsch: [['1', 'Nur die geraden $n$ geben 1.'], ['0', 'Die Potenzen von 7 dominieren, nicht die von 4.'], ['$\\frac45$', 'Basis 7 ist am gr\u00f6ssten, sie bestimmt das Verhalten.']], h: 'Durch die gr\u00f6sste Potenz teilen.', z: '$(-1)^n$ bleibt stehen.'}
];
GEN.g_begriff = () => ausListe('grenz', GRENZ);

// ---------- Funktionen, Stetigkeit, Ungleichungen (Woche 1, 3, 4) ----------
B.fstetig = ({a, b, c, x0}) => {
  const d = a * x0 + b - c * x0 * x0;
  const links = add(mul(a, X), b), rechts = add(mul(c, pw(X, 2)), 'd');
  return sc('fkt', {fig: T`$f(x) = \begin{cases} ${tex(links)}, & x \le ${x0}\\ ${tex(rechts)}, & x > ${x0}\end{cases}$`,
    frage: T`F\u00fcr welches $d$ ist $f$ auf ganz $\mathbb R$ stetig?`,
    ok: zo(d, 'Linker Wert an der Nahtstelle gleich rechter Grenzwert.'),
    falsch: [zo(a * x0 + b, T`Das ist $f(${x0})$. Davon muss noch $${c}\cdot${x0 * x0}$ abgezogen werden.`), zo(a * x0 + b + c * x0 * x0, 'Vorzeichen: $d = f_{links}(x_0) - c x_0^2$.'),
      zo(b - c * x0 * x0, T`Den Term $${a}x_0$ des linken Teils vergessen.`), zo(a - 2 * c * x0, 'Das ist die Bedingung f\u00fcr gleiche Steigung, nicht f\u00fcr Stetigkeit.')],
    hinweis: 'Stetig an der Nahtstelle: beide Teilfunktionen liefern dort denselben Wert.',
    zw: T`$${tex(links).replace(/x/g, '(' + x0 + ')')} = ${c}\cdot(${x0})^2 + d$`,
    weg: [T`Links: $f(${x0}) = ${zahl(a * x0 + b)}$. Rechts: $${zahl(c * x0 * x0)} + d$.`, T`$d = ${zahl(a * x0 + b)} - ${zahl(c * x0 * x0)} = ${zahl(d)}$.`],
    chk: {orakel: 'stetig', l: py(links), r: py(add(mul(c, pw(X, 2)))), x0}, min: 2});
};
GEN.f_stetig = () => B.fstetig({a: pick([2, -3, 4, 5]), b: pick([-1, 3, 6]), c: pick([1, -2, 0.5, 3]), x0: pick([-2, 1, 2, 3])});

B.fknick = ({a, x0}) => {
  const m = 2 * a * x0, c = -a * x0 * x0;
  const o = (mm, cc, warum) => ({text: T`$m = ${zahl(mm)}$, $c = ${zahl(cc)}$`, wert: [r6(mm), r6(cc)], warum});
  return sc('fkt', {fig: T`$f(x) = ${tex(mul(a, pw(X, 2)))}$ f\u00fcr $x \le ${x0}$ und $f(x) = mx + c$ f\u00fcr $x > ${x0}$.`,
    frage: T`Wie m\u00fcssen $m$ und $c$ gew\u00e4hlt werden, damit der Graph bei $x = ${x0}$ ohne Sprung und ohne Knick weiterl\u00e4uft?`,
    ok: o(m, c, 'Gleicher Funktionswert und gleiche Ableitung an der Nahtstelle: Die Gerade ist die Tangente.'),
    falsch: [o(a * x0, a * x0 * x0 - a * x0 * x0, 'Ableitung von $ax^2$ ist $2ax$, nicht $ax$.'), o(m, a * x0 * x0, 'Nur die Bedingung $c = f(x_0)$ genommen: $c$ ist der Achsenabschnitt, nicht der Funktionswert.'),
      o(2 * a, a * x0 * x0 - 2 * a * x0, 'Die Ableitung an der Stelle $x_0$ auswerten: $m = 2ax_0$.'), o(m, -c, 'Vorzeichen von $c$: $c = f(x_0) - mx_0$.')],
    hinweis: T`Ohne Knick: $f$ und $f'$ stimmen bei $x_0$ \u00fcberein (Folie Woche 5, \u00dcbergang ohne Knick).`,
    zw: T`$m = f'(${x0})$, $c = f(${x0}) - m\cdot${x0}$`,
    weg: [T`$m = 2\cdot${a}\cdot${x0} = ${zahl(m)}$.`, T`$c = ${zahl(a * x0 * x0)} - ${zahl(m)}\cdot${x0} = ${zahl(c)}$.`],
    chk: {orakel: 'knick', f: py(mul(a, pw(X, 2))), x0}, min: 3, pkt: 2});
};
GEN.f_knick = () => B.fknick({a: pick([0.5, 2, -1, 3, -0.25]), x0: pick([-2, 1, 2, 3, 4])});

function intvTxt(l) {
  return l.map(I => (I.ia ? '[' : '(') + (I.a === -Infinity ? '-\\infty' : tex(I.qa)) + ', ' + (I.b === Infinity ? '\\infty' : tex(I.qb)) + (I.ib ? ']' : ')')).join(' \\cup ');
}
const drin = (l, x) => (l.some(I => (x > I.a || (I.ia && x === I.a)) && (x < I.b || (I.ib && x === I.b))) ? 1 : 0);
B.fungl = ({p, q, r, s, sg}) => {
  // (sg*(q x - p)) / (r x - s) <= 0, Nullstelle xz = p/q (dabei), Pol xn = s/r (nie dabei)
  const xz = p / q, xn = s / r, qz = Q(p, q), qn = Q(s, r);
  const lo = Math.min(xz, xn), hi = Math.max(xz, xn), qlo = xz < xn ? qz : qn, qhi = xz < xn ? qn : qz;
  const inZ = v => (v === xz);
  const I = (a, b, qa, qb, ia, ib) => ({a, b, qa, qb, ia, ib});
  const aussen = [I(-Infinity, lo, null, qlo, false, inZ(lo)), I(hi, Infinity, qhi, null, inZ(hi), false)];
  const innen = [I(lo, hi, qlo, qhi, inZ(lo), inZ(hi))];
  const okL = sg > 0 ? innen : aussen, ggL = sg > 0 ? aussen : innen;
  const pts = [lo - 1, lo, (lo + hi) / 2, hi, hi + 1];
  const o = (l, warum) => ({text: M('L = ' + intvTxt(l)), wert: pts.map(x => drin(l, x)), warum});
  const z = sg > 0 ? add(mul(q, X), -p) : add(p, mul(-q, X));
  const allesDabei = l => l.map(J => Object.assign({}, J, {ia: J.a > -Infinity, ib: J.b < Infinity}));
  const nichtsDabei = l => l.map(J => Object.assign({}, J, {ia: false, ib: false}));
  return sc('fkt', {frage: T`Welche L\u00f6sungsmenge hat die Ungleichung $${tex(dv(z, add(mul(r, X), -s)))} \le 0$?`,
    ok: o(okL, T`Vorzeichentabelle: Z\u00e4hler null bei $${tex(qz)}$ (geh\u00f6rt dazu), Nenner null bei $${tex(qn)}$ (nie dabei).`),
    falsch: [o(ggL, 'Das ist die Menge f\u00fcr $\\ge 0$: Vorzeichen vertauscht.'), o(allesDabei(okL), 'Die Nennernullstelle geh\u00f6rt nie zur L\u00f6sung, dort ist der Bruch nicht definiert.'),
      o(nichtsDabei(okL), 'Bei $\\le$ geh\u00f6rt die Z\u00e4hlernullstelle dazu, der Bruch ist dort 0.'), o(allesDabei(ggL), 'Vorzeichen vertauscht und den Pol mitgenommen.')],
    hinweis: 'Folie Woche 1, Ungleichungen: nicht mit dem Nenner multiplizieren, sondern Vorzeichentabelle mit Z\u00e4hler- und Nennernullstelle.',
    zw: T`Kritische Stellen: $${tex(qz)}$ und $${tex(qn)}$.`,
    weg: [T`Z\u00e4hler $= 0$ bei $x = ${tex(qz)}$, Nenner $= 0$ bei $x = ${tex(qn)}$.`, T`Testwerte in den drei Bereichen einsetzen, Vorzeichen des Bruchs ablesen.`, T`$L = ${intvTxt(okL)}$.`],
    chk: {orakel: 'ungl', p, q, r, s, sg, pts}, min: 3, pkt: 2});
};
GEN.f_ungl = () => { const p = pick([1, 3, 4, 5]), q = pick([2, 3, 1]), r = pick([1, 2, 3]), s = pick([1, 2, 5, -1]); if (p * r === s * q) return null; return B.fungl({p, q, r, s, sg: pick([1, -1])}); };

const FKT = [
  {f: T`Der Graph von $y = \frac1x$ wird mit Faktor $a$ von der $x$-Achse weggestreckt und um $c$ nach oben verschoben. Neue Vorschrift?`, ok: [T`$y = \frac{a}{x} + c$`, 'Streckung in $y$-Richtung multipliziert den Funktionswert, Verschiebung addiert.'],
    falsch: [[T`$y = \frac{1}{ax} + c$`, 'Das staucht in $y$-Richtung um $\\frac1a$.'], [T`$y = \frac{a}{x + c}$`, 'Das verschiebt um $c$ nach links.'], [T`$y = a\cdot\frac{1}{x} - c$`, 'Nach oben verschieben heisst $+c$.']], h: 'Folie Woche 3, Transformationen.', z: 'Was passiert mit dem Funktionswert?'},
  {f: T`Wie entsteht $y = f(x - 2)$ aus $y = f(x)$?`, ok: ['Verschiebung um 2 nach rechts', 'Der Wert, den $f$ bei $x$ hatte, kommt jetzt erst bei $x + 2$.'],
    falsch: [['Verschiebung um 2 nach links', 'Das w\u00e4re $f(x + 2)$.'], ['Verschiebung um 2 nach unten', 'Das w\u00e4re $f(x) - 2$.'], ['Streckung um 2 in $x$-Richtung', 'Das w\u00e4re $f(\\frac x2)$.']], h: 'Folie Woche 3, Transformationen.', z: 'Wo liegt der Wert $f(0)$ jetzt?'},
  {f: T`Welche Funktion ist bei $x_0 = 0$ stetig fortsetzbar?`, ok: [T`$f(x) = \frac{x^2 + 3x}{x}$`, 'K\u00fcrzen ergibt $x + 3$, also Fortsetzung mit $f(0) = 3$.'],
    falsch: [[T`$f(x) = \frac{1}{x}$`, 'Pol: Die Funktion w\u00e4chst betragsm\u00e4ssig \u00fcber alle Grenzen.'], [T`$f(x) = \frac{\lvert x\rvert}{x}$`, 'Sprung von $-1$ auf $+1$, linker und rechter Grenzwert verschieden.'], [T`$f(x) = \frac{x + 1}{x^2}$`, 'Der Z\u00e4hler ist bei 0 nicht null: Pol.']], h: 'Folie Woche 4: Definitionsl\u00fccke und Grenzwert.', z: 'Gemeinsamen Faktor k\u00fcrzen.'}
];
GEN.f_begriff = () => ausListe('fkt', FKT);

// ---------- Ableitungsregeln (Woche 5, 8, 9, 12, 14) ----------
const ABL = {
  prod: ({n, c, k}) => { const g = add(pw(X, n), c), f = mul(g, ex(k)); return {f, ok: mul(add(mul(n, pw(X, n - 1)), mul(k, pw(X, n)), k * c), ex(k)),
    falsch: [[mul(n, k, pw(X, n - 1), ex(k)), "Produktregel ist $u'v + uv'$, nicht $u'v'$."], [mul(k, g, ex(k)), "Den Term $u'v$ vergessen."],
      [mul(add(mul(n, pw(X, n - 1)), pw(X, n), c), ex(k)), T`Innere Ableitung von $e^{${k}x}$ vergessen.`], [mul(add(mul(n, pw(X, n - 1)), mul(-k, pw(X, n)), -k * c), ex(k)), 'Vorzeichenfehler: In der Produktregel wird addiert.']],
    regel: 'Produktregel und Kettenregel'}; },
  kette: ({a, b}) => { const in_ = add(mul(a, pw(X, 2)), b), f = F('sqrt', in_); return {f, ok: dv(mul(a, X), F('sqrt', in_)),
    falsch: [[dv(1, mul(2, F('sqrt', in_))), 'Innere Ableitung vergessen.'], [dv(mul(2 * a, X), F('sqrt', in_)), T`Faktor $\frac12$ aus $\left(\sqrt u\right)' = \frac{1}{2\sqrt u}$ vergessen.`],
      [mul(a, X, F('sqrt', in_)), 'Die Wurzel geh\u00f6rt nach dem Ableiten in den Nenner.'], [dv(mul(a, X), in_), 'Wurzel vergessen: $(u^{1/2})\' = \\frac12u^{-1/2}$.']], regel: 'Kettenregel'}; },
  quot: ({c}) => { const f = dv(X, add(pw(X, 2), c)); return {f, ok: dv(add(c, neg(pw(X, 2))), pw(add(pw(X, 2), c), 2)),
    falsch: [[dv(add(pw(X, 2), -c), pw(add(pw(X, 2), c), 2)), 'Vorzeichen: Z\u00e4hler ist $u\'v - uv\'$.'], [dv(add(c, neg(pw(X, 2))), add(pw(X, 2), c)), 'Nenner muss quadriert werden.'],
      [dv(1, mul(2, X)), 'Z\u00e4hler und Nenner einzeln abgeleitet: Das ist keine Regel.'], [dv(add(mul(3, pw(X, 2)), c), pw(add(pw(X, 2), c), 2)), 'Plus statt Minus im Z\u00e4hler der Quotientenregel.']], regel: 'Quotientenregel'}; },
  sinprod: ({n, k}) => { const f = mul(pw(X, n), sinT(k)); return {f, ok: add(mul(n, pw(X, n - 1), sinT(k)), mul(k, pw(X, n), cosT(k))),
    falsch: [[mul(n * k, pw(X, n - 1), cosT(k)), "Produktregel ist $u'v + uv'$, nicht $u'v'$."], [add(mul(n, pw(X, n - 1), sinT(k)), mul(pw(X, n), cosT(k))), T`Innere Ableitung $${k}$ vergessen.`],
      [add(mul(n, pw(X, n - 1), sinT(k)), mul(-k, pw(X, n), cosT(k))), 'Die Ableitung von $\\sin$ ist $+\\cos$.'], [mul(k, pw(X, n), cosT(k)), "Den Term $u'v$ vergessen."]], regel: 'Produktregel und Kettenregel'}; },
  ln: ({a, b}) => { const in_ = add(mul(a, pw(X, 2)), b), f = F('ln', in_); return {f, ok: dv(mul(2 * a, X), in_),
    falsch: [[dv(1, in_), 'Innere Ableitung vergessen.'], [dv(mul(2 * a, X), pw(in_, 2)), 'Die Ableitung von $\\ln u$ ist $\\frac{1}{u}$, nicht $\\frac{1}{u^2}$.'],
      [mul(2 * a, X, F('ln', in_)), 'Kettenregel: \u00e4ussere Ableitung $\\frac1u$, nicht $\\ln u$ stehen lassen.'], [dv(mul(a, X), in_), 'Innere Ableitung von $ax^2$ ist $2ax$.']], regel: 'Kettenregel mit $\\ln$'}; },
  potenz: ({c, n}) => { const f = dv(c, pw(X, n)); return {f, ok: dv(-c * n, pw(X, n + 1)),
    falsch: [[dv(c * n, pw(X, n + 1)), 'Vorzeichen: Exponent $-n$ kommt als Faktor herunter.'], [dv(-c * n, pw(X, n - 1)), T`Exponent: $x^{-${n}}$ abgeleitet gibt $x^{-${n + 1}}$.`],
      [dv(-c, mul(n, pw(X, n + 1))), 'Der Exponent wird Faktor, nicht Teiler.'], [dv(c, mul(n, pw(X, n - 1))), 'Wie den Nenner einzeln abgeleitet.']], regel: 'Potenzregel mit negativem Exponenten'}; }
};
B.aregel = (art, par) => {
  const d = ABL[art](par);
  return sc('abl', {frage: T`Wie lautet die Ableitung von $f(x) = ${tex(d.f)}$?`,
    ok: fo(d.ok, X, PT, d.regel + ' korrekt angewendet.', "f'(x) = "),
    falsch: d.falsch.map(([e, w]) => fo(e, X, PT, w, "f'(x) = ")),
    hinweis: T`${d.regel}. Erst die Struktur erkennen: Produkt, Quotient oder Verkettung?`,
    zw: 'Formelblatt: $(uv)\' = u\'v + uv\'$, $\\left(\\frac uv\\right)\' = \\frac{u\'v - uv\'}{v^2}$, $(g(h(x)))\' = g\'(h(x))\\,h\'(x)$.',
    weg: [T`${d.regel}.`, T`$f'(x) = ${tex(d.ok)}$.`],
    chk: {orakel: 'abl', f: py(d.f), pts: PT}, min: 2});
};
GEN.a_regel = () => {
  const art = pick(Object.keys(ABL));
  const par = {prod: {n: pick([2, 3]), c: pick([1, -2, 4]), k: pick([2, -1, 3, -2])}, kette: {a: pick([1, 2, 3, 4]), b: pick([1, 4, 5, 9])}, quot: {c: pick([1, 2, 4, 9])},
    sinprod: {n: pick([2, 3]), k: pick([2, 3, 4])}, ln: {a: pick([1, 2, 3]), b: pick([1, 2, 5])}, potenz: {c: pick([2, 3, 5]), n: pick([2, 3, 4, 6])}}[art];
  return B.aregel(art, par);
};

B.atang = ({c, x0}) => {
  const f = poly(c), fx = ev(f, {x: x0}), m = c[1] + 2 * c[2] * x0 + 3 * (c[3] || 0) * x0 * x0, b0 = fx - m * x0;
  const o = (mm, bb, warum) => ({text: T`$y = ${tex(add(mul(r6(mm), X), r6(bb)))}$`, wert: [r6(mm), r6(bb)], warum});
  return sc('abl', {frage: T`Wie lautet die Tangente an $f(x) = ${tex(f)}$ im Punkt mit $x_0 = ${x0}$?`,
    ok: o(m, b0, T`$m = f'(x_0)$, und die Tangente geht durch $(x_0\,|\,f(x_0))$.`),
    falsch: [o(m, fx, T`$y = mx + f(x_0)$ geht durch $(0\,|\,f(x_0))$, nicht durch den Ber\u00fchrpunkt.`), o(fx, b0, 'Steigung ist $f\'(x_0)$, nicht $f(x_0)$.'),
      o(m, fx + m * x0, T`Vorzeichen: $y = f(x_0) + m(x - x_0)$, also Achsenabschnitt $f(x_0) - mx_0$.`), o(-1 / m, fx + x0 / m, 'Das ist die Normale, nicht die Tangente.')],
    hinweis: T`Folie Woche 5, Tangentengleichung: $y = f(x_0) + f'(x_0)\,(x - x_0)$.`,
    zw: T`$f(${x0}) = ${zahl(fx)}$, $f'(${x0}) = ${zahl(m)}$`,
    weg: [T`$f'(x) = ${tex(poly([c[1], 2 * c[2], 3 * (c[3] || 0)]))}$, $f'(${x0}) = ${zahl(m)}$, $f(${x0}) = ${zahl(fx)}$.`, T`$y = ${zahl(fx)} + ${zahl(m)}\,(x - (${x0})) = ${tex(add(mul(r6(m), X), r6(b0)))}$.`],
    chk: {orakel: 'tangente', f: py(f), x0}, min: 2});
};
GEN.a_tang = () => { const c = [pick([1, -2, 3, 7 / 2]), pick([-1, 2, -1 / 10]), pick([1, -1 / 2, 2]), pick([0, 1 / 10, -1])], x0 = pick([-1, 1, 2, 3]); const m = c[1] + 2 * c[2] * x0 + 3 * c[3] * x0 * x0; if (Math.abs(m) < 0.05) return null; return B.atang({c, x0}); };

const ABLB = [
  {f: T`Was gibt $f'(x_0)$ geometrisch an?`, ok: [T`die Steigung der Tangente an den Graphen im Punkt $(x_0\,|\,f(x_0))$`, 'Grenzwert der Sekantensteigungen, Woche 5.'],
    falsch: [['die Fl\u00e4che unter dem Graphen bis $x_0$', 'Das ist das Integral.'], ['den Funktionswert an der Stelle $x_0$', 'Das ist $f(x_0)$.'], ['die Kr\u00fcmmung des Graphen bei $x_0$', 'Die Kr\u00fcmmungsrichtung zeigt $f\'\'$.']], h: 'Folie Woche 5.', z: 'Sekante, dann $h \\to 0$.'},
  {f: T`$s(t)$ ist die Position eines Fahrzeugs. Was ist $\dot s(t)$, was $\ddot s(t)$?`, ok: ['Geschwindigkeit und Beschleunigung', 'Woche 9: erste und zweite Ableitung nach der Zeit.'],
    falsch: [['Beschleunigung und Ruck', 'Eine Ableitung weniger.'], ['zur\u00fcckgelegte Strecke und Geschwindigkeit', 'Die Strecke ist $s$ selbst.'], ['Durchschnitts- und Momentangeschwindigkeit', 'Beides w\u00e4re eine Geschwindigkeit.']], h: 'Folie Woche 9, Position und Geschwindigkeit.', z: 'Punkt = Ableitung nach $t$.'},
  {f: T`Welche Ableitung stimmt f\u00fcr $f(x) = 2^x$?`, ok: [T`$f'(x) = 2^x\ln 2$`, '$2^x = e^{x\\ln 2}$, Kettenregel.'],
    falsch: [[T`$f'(x) = x\cdot2^{x - 1}$`, 'Potenzregel gilt f\u00fcr $x^n$, nicht f\u00fcr $a^x$.'], [T`$f'(x) = 2^x$`, 'Nur f\u00fcr die Basis $e$ ist die Funktion ihre eigene Ableitung.'], [T`$f'(x) = \frac{2^x}{\ln 2}$`, 'Das ist die Stammfunktion.']], h: 'Folie Woche 9, allgemeine Exponentialfunktion.', z: 'Basis in $e$ umschreiben.'}
];
GEN.a_begriff = () => ausListe('abl', ABLB);

// ---------- Kurvendiskussion und Optimierung (Woche 6, 8, 9) ----------
// f(x) = k (x^3/3 - (p+q)/2 x^2 + pq x) + c, f'(x) = k (x - p)(x - q)
const kubik = ({k, p, q, c}) => vereinf(add(mul(Q(k, 3), pw(X, 3)), mul(Q(-k * (p + q), 2), pw(X, 2)), mul(k * p * q, X), c));
B.kextrem = ({k, p, q, c}) => {
  const f = kubik({k, p, q, c}), xmax = k > 0 ? p : q, xmin = k > 0 ? q : p;
  const o = (a, b, warum) => ({text: T`Maximum bei $x = ${zn(a)}$, Minimum bei $x = ${zn(b)}$`, wert: [r6(a), r6(b)], warum});
  return sc('kurv', {frage: T`Wo hat $f(x) = ${tex(f)}$ ihr lokales Maximum und ihr lokales Minimum?`,
    ok: o(xmax, xmin, T`$f'(x) = ${tex(mul(k, add(X, -p), add(X, -q)))}$. Vorzeichenwechsel von $+$ nach $-$ ist ein Maximum.`),
    falsch: [o(xmin, xmax, T`Maximum und Minimum vertauscht: Pr\u00fcfe $f''$ oder den Vorzeichenwechsel von $f'$.`), o((p + q) / 2, xmin, T`Bei $x = ${zn((p + q) / 2)}$ liegt der Wendepunkt, kein Extremum.`),
      o(-xmax, -xmin, T`Vorzeichen der Nullstellen: $f'(x) = 0$ bei $x = ${p}$ und $x = ${q}$.`), o(xmax, (p + q) / 2, T`Bei $x = ${zn((p + q) / 2)}$ ist $f'' = 0$: Wendepunkt.`)],
    hinweis: T`Station\u00e4re Punkte aus $f'(x) = 0$, Art aus $f''$ (Folie Woche 8).`,
    zw: T`$f'(x) = ${tex(poly([k * p * q, -k * (p + q), k]))}$`,
    weg: [T`$f'(x) = ${tex(poly([k * p * q, -k * (p + q), k]))} = ${tex(mul(k, add(X, -p), add(X, -q)))}$, Nullstellen ${p} und ${q}.`, T`$f''(x) = ${tex(poly([-k * (p + q), 2 * k]))}$: $f''(${xmax}) = ${zahl(k * (2 * xmax - p - q))} < 0$ Maximum, $f''(${xmin}) = ${zahl(k * (2 * xmin - p - q))} > 0$ Minimum.`],
    chk: {orakel: 'extrema', f: py(f), lo: Math.min(p, q) - 3, hi: Math.max(p, q) + 3}, min: 3, pkt: 2});
};
const kubZufall = () => { const p = pick([-3, -2, -1, 0, 1]), q = p + pick([2, 3, 4, 5]); return {k: pick([3, -3, 6, -6, 1, -1]), p, q, c: pick([0, 1, 2, -4])}; };
GEN.k_extrem = () => B.kextrem(kubZufall());

B.kwende = ({k, p, q, c}) => {
  const f = kubik({k, p, q, c}), xw = (p + q) / 2;
  const links = k > 0 ? 'rechtsgekr\u00fcmmt' : 'linksgekr\u00fcmmt';
  const o = (x, l, warum) => ({text: T`$x_W = ${zn(x)}$, links davon ${l}`, wert: [r6(x), l], warum});
  return sc('kurv', {frage: T`Wo hat $f(x) = ${tex(f)}$ ihren Wendepunkt, und wie ist der Graph links davon gekr\u00fcmmt?`,
    ok: o(xw, links, T`$f''(x) = ${tex(poly([-k * (p + q), 2 * k]))}$, Nullstelle mit Vorzeichenwechsel bei $${zn(xw)}$.`),
    falsch: [o(xw, k > 0 ? 'linksgekr\u00fcmmt' : 'rechtsgekr\u00fcmmt', T`Links von $x_W$ hat $f''$ das Vorzeichen von $${-k}$: $f'' < 0$ heisst rechtsgekr\u00fcmmt.`), o(p, links, T`Bei $x = ${p}$ ist $f' = 0$: station\u00e4rer Punkt, kein Wendepunkt.`),
      o(-xw, links, 'Vorzeichenfehler beim Aufl\u00f6sen von $f\'\'(x) = 0$.'), o(q, links, T`Bei $x = ${q}$ ist $f' = 0$: station\u00e4rer Punkt.`)],
    hinweis: T`Wendepunkt: $f'' = 0$ mit Vorzeichenwechsel. $f'' > 0$ linksgekr\u00fcmmt, $f'' < 0$ rechtsgekr\u00fcmmt (Woche 9).`,
    zw: T`$f''(x) = ${tex(poly([-k * (p + q), 2 * k]))}$`,
    weg: [T`$f''(x) = ${tex(poly([-k * (p + q), 2 * k]))} = 0 \Rightarrow x_W = ${zn(xw)}$.`, T`Links davon, z.B. bei $x_W - 1$: $f'' = ${zahl(-2 * k)}$, also ${links}.`],
    chk: {orakel: 'wende', f: py(f), lo: Math.min(p, q) - 3, hi: Math.max(p, q) + 3}, min: 2});
};
GEN.k_wende = () => B.kwende(kubZufall());

const OPT = {
  schachtel: ({a}) => ({fig: T`Aus einem quadratischen Blech mit Seitenl\u00e4nge $${a}\,\mathrm{cm}$ werden an den Ecken Quadrate der Seite $x$ ausgeschnitten und die R\u00e4nder hochgebogen.`,
    frage: 'F\u00fcr welches $x$ wird das Volumen der offenen Schachtel maximal?', ok: a / 6, ziel: `x*(${a}-2*x)**2`, lo: 0, hi: a / 2, max: true, einh: '\\,\\mathrm{cm}',
    falsch: [[a / 2, 'Bei $x = \\frac a2$ ist die Grundfl\u00e4che null.'], [a / 4, T`$V'(x) = (a - 2x)(a - 6x)$: Nullstelle $\frac a6$, nicht $\frac a4$.`], [a / 3, 'Rechenfehler beim Ableiten von $x(a - 2x)^2$.'], [a / 8, 'Produktregel unvollst\u00e4ndig angewendet.']],
    weg: [T`$V(x) = x(${a} - 2x)^2$, $V'(x) = (${a} - 2x)(${a} - 6x)$.`, T`$V'(x) = 0$: $x = ${zn(a / 6)}\,\mathrm{cm}$ (die L\u00f6sung $x = ${zn(a / 2)}$ gibt $V = 0$).`]}),
  eimer: ({v}) => { const r = Math.cbrt(v / (3 * PI)); return {fig: T`Ein Eimer hat die Form eines Zylinders (mit Boden) und eine aufgesetzte Halbkugel als Deckel. Der Zylinder fasst $${v}\,\mathrm{dm^3}$.`,
    frage: 'F\u00fcr welchen Radius $r$ wird die Oberfl\u00e4che minimal?', ok: r, ziel: `3*pi*x**2+2*${v}/x`, lo: 0.05, hi: 20, max: false, einh: '\\,\\mathrm{dm}',
    falsch: [[Math.cbrt(v / (2 * PI)), 'Halbkugel vergessen: Das ist die geschlossene Dose mit Deckel als Kreisscheibe.'], [Math.cbrt(v / PI), 'Die Oberfl\u00e4che hat $\\pi r^2 + 2\\pi r^2 = 3\\pi r^2$ f\u00fcr Boden und Halbkugel.'], [Math.sqrt(v / (3 * PI)), 'Aus $6\\pi r = \\frac{2V}{r^2}$ folgt $r^3$, nicht $r^2$.'], [Math.cbrt(2 * v / (3 * PI)), 'Faktor 2 doppelt gez\u00e4hlt.']],
    weg: [T`$h = \frac{${v}}{\pi r^2}$, $O(r) = \pi r^2 + 2\pi r h + 2\pi r^2 = 3\pi r^2 + \frac{${2 * v}}{r}$.`, T`$O'(r) = 6\pi r - \frac{${2 * v}}{r^2} = 0 \Rightarrow r = \sqrt[3]{\frac{${v}}{3\pi}} = ${zahl(r)}\,\mathrm{dm}$.`]}; },
  zelt: ({s}) => { const h = s / Math.sqrt(3); return {fig: T`Vier Stangen der L\u00e4nge $${s}\,\mathrm m$ bilden ein Pyramidenzelt mit quadratischer Grundfl\u00e4che.`,
    frage: 'Bei welcher H\u00f6he $h$ wird das Zeltvolumen maximal?', ok: h, ziel: `(2/3)*(${s * s}*x-x**3)`, lo: 0, hi: s, max: true, einh: '\\,\\mathrm m',
    falsch: [[s / 2, 'Das w\u00e4re ein Maximum von $h(s^2 - h^2)$ ohne Ableitung, geraten.'], [s / Math.sqrt(2), 'Aus $V\'(h) = \\frac23(s^2 - 3h^2)$ folgt $h^2 = \\frac{s^2}{3}$.'], [s / 3, 'Wurzel vergessen: $h^2 = \\frac{s^2}{3}$.'], [s * Math.sqrt(2 / 3), 'Das ist die halbe Diagonale, nicht die H\u00f6he.']],
    weg: [T`Halbe Diagonale $\frac{a}{\sqrt2}$: $h^2 + \frac{a^2}{2} = ${s * s}$, also $a^2 = 2(${s * s} - h^2)$.`, T`$V(h) = \frac13 a^2 h = \frac23(${s * s}h - h^3)$, $V'(h) = \frac23(${s * s} - 3h^2) = 0 \Rightarrow h = \frac{${s}}{\sqrt3} = ${zahl(h)}\,\mathrm m$.`]}; }
};
B.kopt = (art, par) => {
  const d = OPT[art](par);
  return sc('kurv', {fig: d.fig, frage: d.frage, ok: {text: M(zahl(d.ok) + d.einh), wert: r6(d.ok), warum: 'Zielfunktion in einer Variablen, Ableitung null setzen.'},
    falsch: d.falsch.map(([w, warum]) => ({text: M(zahl(w) + d.einh), wert: r6(w), warum})),
    hinweis: 'Folie Woche 8, Optimierung: Nebenbedingung einsetzen, dann Zielfunktion in einer Variablen ableiten.',
    zw: d.weg[0], weg: d.weg, chk: {orakel: 'opt', f: d.ziel, lo: d.lo, hi: d.hi, max: d.max}, min: 4, pkt: 2});
};
GEN.k_opt = () => { const art = pick(Object.keys(OPT)); return B.kopt(art, {a: pick([12, 18, 24, 30, 60]), v: pick([50, 100, 200]), s: pick([2, 3, 4])}); };

const KURV = [
  {f: T`$f'(x_0) = 0$ und $f''(x_0) = 0$. Was folgt?`, ok: ['Ohne weitere Untersuchung keine Aussage', 'Beispiele: $x^3$ (Sattelpunkt), $x^4$ (Minimum), $-x^4$ (Maximum). Vorzeichenwechsel von $f\'$ pr\u00fcfen.'],
    falsch: [['$x_0$ ist ein Wendepunkt', 'Bei $x^4$ ist $x_0 = 0$ ein Minimum.'], ['$x_0$ ist kein Extremum', 'Bei $x^4$ doch.'], ['$f$ ist bei $x_0$ nicht differenzierbar', 'Die Ableitungen existieren ja.']], h: 'Folie Woche 8, station\u00e4re Punkte und Vorzeichenwechsel von $f\'$.', z: 'Denk an $x^3$ und $x^4$.'},
  {f: T`Wo liegt das globale Maximum einer stetigen Funktion auf $[a, b]$?`, ok: ['an einem station\u00e4ren Punkt im Innern oder an einem Rand', 'Alle Kandidaten vergleichen: station\u00e4re Punkte und $f(a)$, $f(b)$.'],
    falsch: [['immer an einem station\u00e4ren Punkt', 'Am Rand muss $f\' \\ne 0$ nicht null sein. Beispiel: Maximum bei $x = 2$ am Rand.'], ['immer am Rand', 'Eine nach unten ge\u00f6ffnete Parabel hat das Maximum innen.'], ['dort, wo $f\'\' < 0$ am kleinsten ist', '$f\'\'$ sagt nur etwas \u00fcber die Kr\u00fcmmung.']], h: 'Folie Woche 6, globale und lokale Extrema.', z: 'Kandidatenliste.'},
  {f: T`Ein Polynom 3. Grades hat wie viele Wendepunkte?`, ok: ['genau einen', '$f\'\'$ ist linear mit einer Nullstelle und Vorzeichenwechsel.'],
    falsch: [['h\u00f6chstens zwei', 'Das gilt f\u00fcr die station\u00e4ren Punkte.'], ['keinen oder einen', '$f\'\'$ ist eine Gerade mit Steigung $6a \\ne 0$, also immer eine Nullstelle.'], ['drei', 'Das w\u00e4ren die Nullstellen.']], h: 'Grad von $f\'\'$.', z: '$f\'\'(x) = 6ax + 2b$.'}
];
GEN.k_begriff = () => ausListe('kurv', KURV);

// ---------- Integral und Flaechen (Woche 10, 11) ----------
B.ibest = ({c1, n, c2, c3, a, b}) => {
  const f = add(mul(c1, pw(X, n)), dv(c2, pw(X, 2)), mul(c3, F('sqrt', X)));
  const Fs = add(mul(Q(c1, n + 1), pw(X, n + 1)), dv(-c2, X), mul(Q(2 * c3, 3), pw(X, Q(3, 2))));
  const Ffalsch1 = add(mul(Q(c1, n + 1), pw(X, n + 1)), dv(c2, X), mul(Q(2 * c3, 3), pw(X, Q(3, 2))));
  const Ffalsch2 = add(mul(c1, pw(X, n + 1)), dv(-c2, X), mul(c3, pw(X, Q(3, 2))));
  const Fd = (G, u, v) => ev(G, {x: v}) - ev(G, {x: u});
  const ok = Fd(Fs, a, b);
  return sc('int', {frage: T`Wie gross ist $\displaystyle\int_{${a}}^{${b}}\left(${tex(f)}\right)dx$?`,
    ok: zo(ok, 'Potenzregel r\u00fcckw\u00e4rts: $\\int x^r\\,dx = \\frac{x^{r + 1}}{r + 1}$, auch f\u00fcr $r = -2$ und $r = \\frac12$.'),
    falsch: [zo(Fd(Ffalsch1, a, b), T`Stammfunktion von $x^{-2}$ ist $-x^{-1}$, das Minus fehlt.`), zo(Fd(Ffalsch2, a, b), 'Exponent erh\u00f6ht, aber nicht durch den neuen Exponenten geteilt.'),
      zo(ev(Fs, {x: b}), 'Untere Grenze vergessen: $F(b) - F(a)$.'), zo(Fd(Fs, b, a), 'Grenzen vertauscht: $F(a) - F(b)$.')],
    hinweis: T`Hauptsatz (Woche 10): $\int_a^b f\,dx = F(b) - F(a)$. Erst alles als Potenz schreiben: $\frac{1}{x^2} = x^{-2}$, $\sqrt x = x^{1/2}$.`,
    zw: T`$F(x) = ${tex(Fs)}$`,
    weg: [T`$F(x) = ${tex(Fs)}$.`, T`$F(${b}) - F(${a}) = ${zahl(ev(Fs, {x: b}))} - (${zahl(ev(Fs, {x: a}))}) = ${zahl(ok)}$.`],
    chk: {orakel: 'int', f: py(f), a, b}, min: 3, pkt: 2});
};
GEN.i_best = () => B.ibest({c1: pick([2, 3, Q(20, 9), 4]), n: pick([1, 2, 3, 4]), c2: pick([1, 3, -2, 4]), c3: pick([0, 3, -6, 14]), a: pick([1, 2]), b: pick([3, 4, 9])});

B.iflaeche = ({k, b}) => {
  const f = add(pw(X, 2), -k * k);
  const bil = b ** 3 / 3 - k * k * b, a1 = 2 * k ** 3 / 3, a2 = (b ** 3 - k ** 3) / 3 - k * k * (b - k);
  return sc('int', {frage: T`Wie gross ist die Fl\u00e4che zwischen dem Graphen von $f(x) = ${tex(f)}$ und der $x$-Achse auf $[0, ${b}]$?`,
    ok: zo(a1 + a2, T`Bei $x = ${k}$ wechselt $f$ das Vorzeichen: Teilfl\u00e4chen getrennt, Betr\u00e4ge addieren.`),
    falsch: [zo(bil, 'Das ist die Fl\u00e4chenbilanz: Teile unter der Achse z\u00e4hlen negativ.'), zo(Math.abs(bil), 'Betrag der Bilanz: Die Teilfl\u00e4chen heben sich teilweise auf.'),
      zo(a2, T`Nur der Teil oberhalb der Achse ab $x = ${k}$.`), zo(a1, T`Nur der Teil unterhalb der Achse bis $x = ${k}$.`)],
    hinweis: 'Folie Woche 11, Integral und Fl\u00e4chenbilanz: Nullstellen suchen und an ihnen aufteilen.',
    zw: T`Nullstelle bei $x = ${k}$`,
    weg: [T`$A_1 = \left\lvert\int_0^{${k}} f\,dx\right\rvert = ${zahl(a1)}$, $A_2 = \int_{${k}}^{${b}} f\,dx = ${zahl(a2)}$.`, T`$A = ${zahl(a1 + a2)}$, die Bilanz w\u00e4re $${zahl(bil)}$.`],
    chk: {orakel: 'flaeche', f: py(f), a: 0, b}, min: 3, pkt: 2});
};
GEN.i_flaeche = () => { const k = pick([1, 2, 3]), b = k + pick([1, 2, 3]); return B.iflaeche({k, b}); };

B.izwischen = ({p, q}) => {
  const g = add(mul(p + q, X), -p * q), ok = (q - p) ** 3 / 6;
  return sc('int', {frage: T`Wie gross ist die Fl\u00e4che zwischen der Parabel $y = x^2$ und der Geraden $y = ${tex(g)}$?`,
    ok: zo(ok, T`Schnittstellen $${p}$ und $${q}$, dazwischen liegt die Gerade oben: $\int (g - f)\,dx$.`),
    falsch: [zo(-ok, 'Parabel minus Gerade gerechnet: Die Gerade liegt dazwischen oben, Fl\u00e4chen sind positiv.'), zo((q ** 3 - p ** 3) / 3, 'Nur die Fl\u00e4che unter der Parabel, die Gerade vergessen.'),
      zo((q - p) ** 3 / 3, 'Faktor beim Integrieren: Das Ergebnis ist $\\frac{(q - p)^3}{6}$.'), zo((q - p) ** 2 / 2, 'Exponent falsch.')],
    hinweis: T`Folie Woche 11, Fl\u00e4che zwischen zwei Funktionen: Schnittpunkte bestimmen, obere minus untere Funktion integrieren.`,
    zw: T`$x^2 = ${tex(g)} \Rightarrow x = ${p},\ ${q}$`,
    weg: [T`Schnittpunkte: $x^2 - (${tex(g)}) = (x - (${p}))(x - (${q})) = 0$.`, T`$A = \int_{${p}}^{${q}}\left(${tex(g)} - x^2\right)dx = ${zn(ok)}$.`],
    chk: {orakel: 'zwischen', f: 'x**2', g: py(g)}, min: 3, pkt: 2});
};
GEN.i_zwischen = () => { const p = pick([-3, -2, -1, 0, 1]), q = p + pick([1, 2, 3, 4]); return B.izwischen({p, q}); };

const INTB = [
  {f: T`Was sagt der Hauptsatz der Differential- und Integralrechnung?`, ok: [T`Die Fl\u00e4cheninhaltsfunktion $A(x) = \int_a^x f(t)\,dt$ hat die Ableitung $f(x)$`, 'Deshalb rechnet man Integrale mit einer Stammfunktion: $F(b) - F(a)$ (Woche 10).'],
    falsch: [[T`Jede stetige Funktion ist differenzierbar`, 'Falsch, $\\lvert x\\rvert$ ist stetig, aber bei 0 nicht differenzierbar.'], [T`Das Integral ist immer positiv`, 'Teile unter der $x$-Achse z\u00e4hlen negativ.'], [T`$\int_a^b f\,dx = f(b) - f(a)$`, 'Mit der Stammfunktion, nicht mit $f$ selbst.']], h: 'Folie Woche 10.', z: 'Fl\u00e4cheninhaltsfunktion ableiten.'},
  {f: T`$v(t)$ ist die Geschwindigkeit. Was ist $\int_{t_1}^{t_2} v(t)\,dt$?`, ok: ['die Positions\u00e4nderung $s(t_2) - s(t_1)$', '$s$ ist Stammfunktion von $v$ (Woche 11).'],
    falsch: [['die mittlere Geschwindigkeit', 'Dazu m\u00fcsste man noch durch $t_2 - t_1$ teilen.'], ['die Beschleunigung', 'Das w\u00e4re die Ableitung von $v$.'], ['immer der zur\u00fcckgelegte Weg', 'Nur wenn $v$ das Vorzeichen nicht wechselt. Sonst ist es die Bilanz.']], h: 'Folie Woche 11, Position und Geschwindigkeit.', z: 'Stammfunktion von $v$.'},
  {f: T`Wie gross ist $\int_{-2}^{2} x^3\,dx$?`, ok: ['0', 'Ungerade Funktion auf symmetrischem Intervall: Die Bilanz ist null.'],
    falsch: [['8', 'Nur von 0 bis 2 gerechnet und verdoppelt.'], ['4', 'Das ist $\\int_0^2 x^3\\,dx$.'], ['16', 'Stammfunktion falsch: $\\frac{x^4}{4}$.']], h: 'Symmetrie.', z: '$\\frac{x^4}{4}$ an beiden Grenzen gleich.'}
];
GEN.i_begriff = () => ausListe('int', INTB);

// ---------- Exp, Log, Trig, L'Hospital (Woche 2, 9, 12, 14, 15) ----------
const LHOP = {
  expsin: ({a, b}) => ({f: dv(add(ex(a), -1), sinT(b)), ok: a / b, weg: T`Ableiten: $\frac{${a}e^{${a}x}}{${b}\cos(${b}x)} \to \frac{${a}}{${b}}$.`,
    falsch: [[b / a, 'Z\u00e4hler und Nenner beim Ableiten vertauscht.'], [1, 'Ohne innere Ableitungen gerechnet.'], [0, '$\\frac00$ ist unbestimmt, nicht null.']]}),
  cos: ({a}) => ({f: dv(add(1, neg(cosT(a))), pw(X, 2)), ok: a * a / 2, weg: T`Zweimal ableiten: $\frac{${a}\sin(${a}x)}{2x} \to \frac{${a * a}\cos(${a}x)}{2} \to \frac{${a * a}}{2}$.`,
    falsch: [[a / 2, 'Innere Ableitung beim zweiten Mal vergessen.'], [a * a, 'Die Ableitung von $x^2$ ist $2x$, der Faktor 2 bleibt im Nenner.'], [0, 'Nach dem ersten Ableiten ist es immer noch $\\frac00$.']]}),
  ln: ({a, b}) => ({f: dv(F('ln', add(1, mul(a, X))), mul(b, X)), ok: a / b, weg: T`Ableiten: $\frac{${a}/(1 + ${a}x)}{${b}} \to \frac{${a}}{${b}}$.`,
    falsch: [[1 / b, 'Innere Ableitung von $\\ln(1 + ax)$ vergessen.'], [b / a, 'Kehrwert.'], [0, '$\\ln 1 = 0$ heisst nur, dass es $\\frac00$ ist.']]}),
  sinsin: ({a, b}) => ({f: dv(sinT(a), sinT(b)), ok: a / b, weg: T`Ableiten: $\frac{${a}\cos(${a}x)}{${b}\cos(${b}x)} \to \frac{${a}}{${b}}$.`,
    falsch: [[1, 'Innere Ableitungen vergessen.'], [b / a, 'Kehrwert.'], [a * b, 'Faktoren multipliziert statt dividiert.']]})
};
B.elhop = (art, par) => {
  const d = LHOP[art](par);
  return sc('explog', {frage: T`Wie gross ist $\lim\limits_{x\to0}${tex(d.f)}$?`,
    ok: zo(d.ok, 'Typ $\\frac00$: Z\u00e4hler und Nenner getrennt ableiten (L\'H\u00f4pital), dann einsetzen.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: T`Folie Woche 15: Bei $\frac00$ gilt $\lim\frac{f}{g} = \lim\frac{f'}{g'}$, wenn der rechte Grenzwert existiert.`,
    zw: 'Einsetzen gibt $\\frac00$.', weg: ['Einsetzen gibt $\\frac00$, also L\'H\u00f4pital.', d.weg],
    chk: {orakel: 'lim_x', f: py(d.f), x0: 0}, min: 2});
};
GEN.e_lhop = () => { const art = pick(Object.keys(LHOP)); const a = pick([2, 3, 4, 5]), b = pick([2, 3, 6, 7]); if (a === b) return null; return B.elhop(art, {a, b}); };

B.eentl = ({u0, u1, tau}) => {
  const ok = tau * Math.log(u0 / u1);
  const ms = x => M(zahl(x * 1000) + '\\,\\mathrm{ms}');
  const o = (w, warum) => ({text: ms(w), wert: r6(w * 1000), warum});
  return sc('explog', {fig: T`Kondensatorentladung: $u(t) = ${u0}\,\mathrm V\cdot e^{-t/\tau}$ mit $\tau = ${zahl(tau * 1000)}\,\mathrm{ms}$.`,
    frage: T`Nach welcher Zeit ist die Spannung auf $${u1}\,\mathrm V$ gefallen?`,
    ok: o(ok, 'Logarithmieren: $t = \\tau\\ln\\frac{u_0}{u_1}$.'),
    falsch: [o(tau * u0 / u1, 'Den Logarithmus vergessen.'), o(tau * Math.log10(u0 / u1), 'Zehnerlogarithmus statt $\\ln$: Die Basis ist $e$.'), o(tau * (1 - u1 / u0), 'Linear gerechnet, die Entladung ist exponentiell.'), o(Math.log(u0 / u1) / tau * 1e-6, 'Durch $\\tau$ geteilt statt mit $\\tau$ multipliziert.')],
    hinweis: T`Folie Woche 2, Kondensatorentladung und Woche 12, Logarithmus: $e^{-t/\tau} = \frac{u_1}{u_0}$.`,
    zw: T`$-\frac{t}{\tau} = \ln\frac{${u1}}{${u0}}$`,
    weg: [T`$e^{-t/\tau} = \frac{${u1}}{${u0}} \Rightarrow t = \tau\ln\frac{${u0}}{${u1}}$.`, T`$t = ${zahl(tau * 1000)}\,\mathrm{ms}\cdot${zahl(Math.log(u0 / u1))} = ${zahl(ok * 1000)}\,\mathrm{ms}$.`],
    chk: {orakel: 'nullst', f: `${u0}*exp(-x/${tau})-${u1}`, lo: 0, hi: 50 * tau, faktor: 1000}, min: 2});
};
GEN.e_entl = () => { const u0 = pick([10, 12, 24, 230, 400]), u1 = r6(u0 * pick([0.5, 0.25, 0.1, 0.05, 0.01])); return B.eentl({u0, u1, tau: pick([2, 4.7, 10, 22, 100]) / 1000}); };

B.etrig = ({A, k, c}) => {
  const f = mul(A, sinT(k)), cv = ev(c, {}), ok = A / k * (1 - Math.cos(k * cv));
  const cT = tex(c);
  return sc('explog', {frage: T`Wie gross ist $\displaystyle\int_0^{${cT}} ${tex(f)}\,dx$?`,
    ok: zo(ok, T`Stammfunktion $-\frac{${A}}{${k}}\cos(${k}x)$, lineare Substitution.`),
    falsch: [zo(A * k * (1 - Math.cos(k * cv)), T`Mit $${k}$ multipliziert statt geteilt: Beim Integrieren teilt man durch die innere Ableitung.`), zo(A * (1 - Math.cos(k * cv)), 'Die innere Ableitung nicht ber\u00fccksichtigt.'),
      zo(-ok, 'Vorzeichen: $\\int\\sin = -\\cos$.'), zo(A / k * Math.sin(k * cv), 'Stammfunktion von $\\sin$ ist $-\\cos$, nicht $\\sin$.')].map(o => o),
    hinweis: T`Folie Woche 14: $\int\sin(kx)\,dx = -\frac1k\cos(kx)$.`,
    zw: T`$F(x) = ${tex(mul(Q(-A, k), cosT(k)))}$`,
    weg: [T`$F(x) = ${tex(mul(Q(-A, k), cosT(k)))}$.`, T`$F(${cT}) - F(0) = ${zahl(ok)}$.`],
    chk: {orakel: 'int', f: py(f), a: 0, b: cv}, min: 2});
};
GEN.e_trig = () => { const k = pick([1, 2, 3, 4]); const c = pick([mul(Q(1, 2), 'pi'), mul(Q(1, 3), 'pi'), mul(Q(1, 4), 'pi'), 'pi']); return B.etrig({A: pick([1, 2, 3, 6]), k, c}); };

const EXPLOG = [
  {f: T`Welche Gleichung stimmt?`, ok: [T`$\ln(a\cdot b) = \ln a + \ln b$`, 'Logarithmus macht aus Produkten Summen (Woche 12).'],
    falsch: [[T`$\ln(a + b) = \ln a\cdot\ln b$`, 'F\u00fcr Summen gibt es keine solche Regel.'], [T`$\ln(a^b) = (\ln a)^b$`, 'Richtig ist $b\\ln a$.'], [T`$e^{a + b} = e^a + e^b$`, 'Richtig ist $e^a\\cdot e^b$.']], h: 'Logarithmengesetze.', z: 'Umkehrung von $e^{a + b} = e^ae^b$.'},
  {f: T`Was ist $\frac{d}{dx}\ln\lvert x\rvert$ f\u00fcr $x \ne 0$?`, ok: [T`$\frac1x$`, 'F\u00fcr $x < 0$: $\\ln(-x)$ abgeleitet gibt $\\frac{-1}{-x} = \\frac1x$ (Formelblatt).'],
    falsch: [[T`$\frac{1}{\lvert x\rvert}$`, 'F\u00fcr $x < 0$ ist die Ableitung negativ.'], [T`$\ln x$`, 'Das ist keine Ableitung.'], [T`$\frac1x$ nur f\u00fcr $x > 0$, sonst nicht definiert`, '$\\ln\\lvert x\\rvert$ ist auch f\u00fcr $x < 0$ definiert.']], h: 'Folie Woche 12, Stammfunktion von $\\frac1x$.', z: 'Fall $x < 0$ getrennt.'},
  {f: T`Welche Periode hat $y = 3\sin(2x - 1)$?`, ok: ['$\\pi$', 'Periode $\\frac{2\\pi}{2}$.'],
    falsch: [['$2\\pi$', 'Der Faktor 2 vor $x$ staucht.'], ['$4\\pi$', 'Die Stauchung halbiert die Periode.'], ['$\\frac{2\\pi}{3}$', 'Die Amplitude 3 \u00e4ndert die Periode nicht.']], h: 'Folie Woche 12, Transformationen.', z: '$\\sin(kx)$ hat Periode $\\frac{2\\pi}{k}$.'}
];
GEN.e_begriff = () => ausListe('explog', EXPLOG);

// ======================= AN 2 =======================
// ---------- Umkehrfunktion, Arkusfunktionen (Woche 1, 2) ----------
B.uablumk = ({a, b, x0, typ}) => {
  const f = typ === 'kub' ? add(pw(X, 3), mul(a, X), b) : add(ex(a), mul(b, X));
  const df = typ === 'kub' ? 3 * x0 * x0 + a : a * Math.exp(a * x0) + b;
  const y0 = ev(f, {x: x0});
  const dfy = typ === 'kub' ? 3 * y0 * y0 + a : a * Math.exp(a * y0) + b;
  return sc('umk', {frage: T`$f(x) = ${tex(f)}$ ist streng monoton wachsend. Wie gross ist die Ableitung der Umkehrfunktion $u = f^{-1}$ an der Stelle $y_0 = ${zahl(y0)}$?`,
    ok: zo(1 / df, T`$u'(y_0) = \frac{1}{f'(x_0)}$ mit $f(x_0) = y_0$, also $x_0 = ${x0}$.`),
    falsch: [zo(df, 'Kehrwert vergessen.'), zo(1 / dfy, T`$f'$ an der Stelle $y_0$ ausgewertet, richtig ist $x_0 = u(y_0) = ${x0}$.`),
      zo(-1 / df, 'Die Umkehrfunktion einer wachsenden Funktion w\u00e4chst auch: kein Minus.'), zo(1 / y0, 'Das ist $\\frac{1}{y_0}$, nicht $\\frac{1}{f\'(x_0)}$.')],
    hinweis: T`Folie Woche 1: $u'(y) = \frac{1}{f'(u(y))}$. Zuerst $x_0$ mit $f(x_0) = y_0$ finden.`,
    zw: T`$f(${x0}) = ${zahl(y0)}$, $f'(x) = ${typ === 'kub' ? tex(add(mul(3, pw(X, 2)), a)) : tex(add(mul(a, ex(a)), b))}$`,
    weg: [T`$x_0 = ${x0}$, denn $f(${x0}) = ${zahl(y0)}$.`, T`$f'(${x0}) = ${zahl(df)}$, $u'(${zahl(y0)}) = \frac{1}{${zahl(df)}} = ${zahl(1 / df)}$.`],
    chk: {orakel: 'umkabl', f: py(f), y0, lo: -20, hi: 20}, min: 3, pkt: 2});
};
GEN.u_ablumk = () => pick([() => B.uablumk({typ: 'kub', a: pick([1, 2, 3, 5]), b: pick([-2, 0, 1, 4]), x0: pick([-2, -1, 1, 2])}), () => B.uablumk({typ: 'exp', a: pick([1, 2]), b: pick([1, 3]), x0: pick([0, 1, -1])})])();

const ARC = {
  atan: ({a, b}) => ({f: F('arctan', add(mul(a, X), b)), ok: dv(a, add(1, pw(add(mul(a, X), b), 2))),
    falsch: [[dv(1, add(1, pw(add(mul(a, X), b), 2))), 'Innere Ableitung vergessen.'], [dv(a, F('sqrt', add(1, neg(pw(add(mul(a, X), b), 2))))), 'Das ist die Ableitung von $\\arcsin$.'], [dv(a, pw(add(1, pw(add(mul(a, X), b), 2)), 2)), 'Nenner nicht quadrieren.'], [dv(a, add(1, mul(a, pw(X, 2)))), 'Die ganze innere Funktion quadrieren.']]}),
  asin: ({a}) => ({f: F('arcsin', dv(X, a)), ok: dv(1, F('sqrt', add(a * a, neg(pw(X, 2))))),
    falsch: [[dv(1, F('sqrt', add(1, neg(pw(dv(X, a), 2))))), T`Innere Ableitung $\frac{1}{${a}}$ vergessen.`], [dv(-1, F('sqrt', add(a * a, neg(pw(X, 2))))), 'Das Minus geh\u00f6rt zu $\\arccos$.'], [dv(1, add(a * a, pw(X, 2))), 'Das geh\u00f6rt zu $\\arctan$.'], [dv(1, mul(a, F('sqrt', add(a * a, neg(pw(X, 2)))))), T`Den Faktor $\frac1{${a}}$ doppelt genommen: $\frac{1}{${a}}\cdot\frac{1}{\sqrt{1 - (x/${a})^2}} = \frac{1}{\sqrt{${a * a} - x^2}}$.`]]}),
  acos: ({a}) => ({f: F('arccos', mul(a, X)), ok: dv(-a, F('sqrt', add(1, mul(-a * a, pw(X, 2))))),
    falsch: [[dv(a, F('sqrt', add(1, mul(-a * a, pw(X, 2))))), 'Vorzeichen: $(\\arccos x)\' = -\\frac{1}{\\sqrt{1 - x^2}}$.'], [dv(-1, F('sqrt', add(1, mul(-a * a, pw(X, 2))))), 'Innere Ableitung vergessen.'], [dv(-a, add(1, mul(a * a, pw(X, 2)))), 'Das geh\u00f6rt zu $\\arctan$.'], [dv(-a, F('sqrt', add(1, mul(-a, pw(X, 2))))), T`Die innere Funktion $${a}x$ quadrieren: $${a * a}x^2$.`]]})
};
const PTA = [0.1, 0.2, 0.3];
B.uarc = (art, par) => {
  const d = ARC[art](par);
  return sc('umk', {frage: T`Wie lautet die Ableitung von $f(x) = ${tex(d.f)}$?`,
    ok: fo(d.ok, X, PTA, 'Ableitung der Arkusfunktion mal innere Ableitung.', "f'(x) = "),
    falsch: d.falsch.map(([e, w]) => fo(e, X, PTA, w, "f'(x) = ")),
    hinweis: T`Formelblatt: $(\arcsin x)' = \frac{1}{\sqrt{1 - x^2}}$, $(\arccos x)' = -\frac{1}{\sqrt{1 - x^2}}$, $(\arctan x)' = \frac{1}{1 + x^2}$. Dann Kettenregel.`,
    zw: 'Innere Funktion und ihre Ableitung notieren.', weg: [T`$f'(x) = ${tex(d.ok)}$.`],
    chk: {orakel: 'abl', f: py(d.f), pts: PTA}, min: 2});
};
GEN.u_arc = () => { const art = pick(Object.keys(ARC)); return B.uarc(art, {a: pick([2, 3, 4]), b: pick([1, -1, 2])}); };

B.uschw = ({a, b, w}) => {
  const r = Math.hypot(a, b), phi = Math.atan2(-b, a);
  const o = (rr, pp, warum) => ({text: T`$r = ${zahl(rr)}$, $\varphi_0 = ${zahl(pp)}$`, wert: [r6(rr), r6(pp)], warum});
  return sc('umk', {frage: T`$f(t) = ${tex(add(mul(a, cosT(w, TT)), mul(b, sinT(w, TT))))}$ soll als $r\cos(${w}t + \varphi_0)$ mit $r > 0$ und $\varphi_0 \in (-\pi, \pi]$ geschrieben werden. Welche Werte?`,
    ok: o(r, phi, T`$a = r\cos\varphi_0$, $b = -r\sin\varphi_0$ (Folie Woche 2).`),
    falsch: [o(r, -phi, 'Vorzeichen: Aus dem Additionstheorem folgt $b = -r\\sin\\varphi_0$.'), o(a + b, phi, '$r = \\sqrt{a^2 + b^2}$, nicht $a + b$.'),
      o(r, Math.atan(b / a), 'Arkustangens ohne Quadrantenkorrektur und ohne Minus.'), o(r, Math.acos(a / r), 'Mit $\\arccos$ nur richtig, wenn $b \\le 0$, sonst Vorzeichen wechseln.')],
    hinweis: T`$r\cos(\omega t + \varphi_0) = r\cos\varphi_0\cos\omega t - r\sin\varphi_0\sin\omega t$. Koeffizientenvergleich.`,
    zw: T`$r = \sqrt{${a}^2 + ${b}^2} = ${zahl(r)}$`,
    weg: [T`$r = \sqrt{${a * a} + ${b * b}} = ${zahl(r)}$.`, T`$\cos\varphi_0 = \frac{${a}}{r}$, $\sin\varphi_0 = \frac{${-b}}{r}$, also $\varphi_0 = ${zahl(phi)}$ (Radiant).`],
    chk: {orakel: 'schwing', a, b}, min: 3, pkt: 2});
};
GEN.u_schw = () => { const a = pick([3, -3, 4, 1, -1, 2]), b = pick([4, -4, 3, 1, -2, 5]); return B.uschw({a, b, w: pick([1, 2, 5, 100])}); };

const UMK = [
  {f: 'Wann ist eine Funktion auf einem Intervall umkehrbar?', ok: ['wenn sie dort streng monoton ist', 'Monotoniekriterium aus Woche 1: dann geh\u00f6rt zu jedem $y$ genau ein $x$.'],
    falsch: [['wenn sie dort stetig ist', '$x^2$ ist auf $\\mathbb R$ stetig, aber nicht umkehrbar.'], ['wenn $f\'(x) \\ne 0$ an einer Stelle', 'Es braucht strenge Monotonie auf dem ganzen Intervall.'], ['immer, wenn der Definitionsbereich ein Intervall ist', '$\\sin$ auf $[0, \\pi]$ ist nicht umkehrbar.']], h: 'Folie Woche 1, Monotoniekriterium.', z: 'Jedes $y$ genau einmal.'},
  {f: T`Welchen Wertebereich hat $\arcsin$?`, ok: [T`$\left[-\frac\pi2, \frac\pi2\right]$`, 'Umkehrung von $\\sin$ auf $[-\\frac\\pi2, \\frac\\pi2]$.'],
    falsch: [[T`$[0, \pi]$`, 'Das ist der Wertebereich von $\\arccos$.'], [T`$[-1, 1]$`, 'Das ist der Definitionsbereich.'], [T`$\left(-\frac\pi2, \frac\pi2\right)$`, 'Offen ist es bei $\\arctan$.']], h: 'Folie Woche 1, Umkehrfunktionen von sin und cos.', z: 'Wo ist $\\sin$ monoton?'},
  {f: T`Wie bekommt man den Graphen von $f^{-1}$ aus dem von $f$?`, ok: [T`Spiegelung an der Geraden $y = x$`, '$x$ und $y$ tauschen die Rollen.'],
    falsch: [[T`Spiegelung an der $x$-Achse`, 'Das ergibt $-f(x)$.'], [T`Spiegelung an der $y$-Achse`, 'Das ergibt $f(-x)$.'], [T`Punktspiegelung am Ursprung`, 'Das ergibt $-f(-x)$.']], h: 'Folie Woche 1.', z: '$(a\\,|\\,b)$ wird zu $(b\\,|\\,a)$.'}
];
GEN.u_begriff = () => ausListe('umk', UMK);

// ---------- Rotationsvolumen, Mittelwert (Woche 3) ----------
const ROTX = {
  pot: ({c, n, b}) => ({f: mul(c, pw(X, n)), a: 0, b, ok: PI * c * c * b ** (2 * n + 1) / (2 * n + 1), ohnePi: c * c * b ** (2 * n + 1) / (2 * n + 1), linear: PI * c * b ** (n + 1) / (n + 1)}),
  wurz: ({c, b}) => ({f: F('sqrt', mul(c, X)), a: 0, b, ok: PI * c * b * b / 2, ohnePi: c * b * b / 2, linear: PI * Math.sqrt(c) * 2 / 3 * b ** 1.5}),
  exp: ({k, b}) => ({f: ex(k), a: 0, b, ok: PI * (Math.exp(2 * k * b) - 1) / (2 * k), ohnePi: (Math.exp(2 * k * b) - 1) / (2 * k), linear: PI * (Math.exp(k * b) - 1) / k})
};
B.vrotx = (art, par) => {
  const d = ROTX[art](par);
  return sc('vol', {frage: T`Der Graph von $f(x) = ${tex(d.f)}$ auf $[${d.a}, ${d.b}]$ rotiert um die $x$-Achse. Wie gross ist das Volumen des Rotationsk\u00f6rpers?`,
    ok: zo(d.ok, 'Scheiben mit Radius $f(x)$: $V = \\pi\\int_a^b f(x)^2\\,dx$.'),
    falsch: [zo(d.ohnePi, 'Faktor $\\pi$ der Kreisfl\u00e4che vergessen.'), zo(d.linear, '$f(x)$ statt $f(x)^2$ integriert.'), zo(2 * d.ok, 'Kreisfl\u00e4che ist $\\pi r^2$, nicht $2\\pi r^2$.'), zo(d.ok / 2, 'Faktor beim Integrieren verloren.')],
    hinweis: 'Folie Woche 3, Rotationsvolumen: Querschnitt ist ein Kreis mit Fl\u00e4che $\\pi f(x)^2$.',
    zw: T`$V = \pi\int_{${d.a}}^{${d.b}}\left(${tex(d.f)}\right)^2dx$`,
    weg: [T`$V = \pi\int_{${d.a}}^{${d.b}}\left(${tex(d.f)}\right)^2dx$.`, T`$V = ${zahl(d.ok)}$.`],
    chk: {orakel: 'rotx', f: py(d.f), a: d.a, b: d.b}, min: 3, pkt: 2});
};
GEN.v_rotx = () => { const art = pick(Object.keys(ROTX)); return B.vrotx(art, {c: pick([1, 2, 3]), n: pick([1, 2]), b: pick([1, 2, 3]), k: pick([1, -1, 0.5])}); };

B.vroty = ({typ, a, h}) => {
  // Flaeche zwischen Kurve und y-Achse fuer 0 <= y <= h (bzw. Bereich) rotiert um die y-Achse
  const d = typ === 'par' ? {f: mul(a, pw(X, 2)), xy: dv('y', a), ok: PI * h * h / (2 * a), lo: 0, hi: h, ohne: h * h / (2 * a), falsch: PI * Math.sqrt(h / a) ** 2 * h}
    : {f: F('ln', X), xy: F('exp', 'y'), ok: PI * (Math.exp(2 * h) - 1) / 2, lo: 0, hi: h, ohne: (Math.exp(2 * h) - 1) / 2, falsch: PI * (Math.exp(h) - 1)};
  return sc('vol', {frage: T`Die Fl\u00e4che zwischen dem Graphen von $y = ${tex(d.f)}$, der $y$-Achse und den Geraden $y = 0$ und $y = ${h}$ rotiert um die $y$-Achse. Volumen?`,
    ok: zo(d.ok, 'Nach $x$ aufl\u00f6sen und $V = \\pi\\int x(y)^2\\,dy$ rechnen (Folie Woche 3, Rotation um die $y$-Achse).'),
    falsch: [zo(d.ohne, 'Faktor $\\pi$ vergessen.'), zo(d.falsch, typ === 'par' ? 'Das ist der Zylinder mit Radius $x(h)$, nicht der Rotationsk\u00f6rper.' : '$x(y)$ statt $x(y)^2$ integriert.'),
      zo(typ === 'par' ? PI * h ** 3 / (3 * a * a) : PI * h * h * h / 3, 'Um die $x$-Achse statt um die $y$-Achse gerechnet.'), zo(2 * d.ok, 'Kreisfl\u00e4che ist $\\pi r^2$.')],
    hinweis: T`Umkehrfunktion $x = x(y)$ bilden, dann $V = \pi\int_{y_1}^{y_2} x(y)^2\,dy$.`,
    zw: T`$x(y) = ${tex(d.xy)}$`,
    weg: [T`$x(y) = ${tex(d.xy)}$.`, T`$V = \pi\int_0^{${h}} \left(${tex(d.xy)}\right)^2dy = ${zahl(d.ok)}$.`],
    chk: {orakel: 'roty', f: py(d.f), lo: d.lo, hi: d.hi}, min: 3, pkt: 2});
};
GEN.v_roty = () => pick([() => B.vroty({typ: 'par', a: pick([1, 2, 0.5]), h: pick([1, 2, 4])}), () => B.vroty({typ: 'ln', h: pick([1, 2])})])();

const MITTEL = {
  sin: ({A}) => ({f: mul(A, F('sin', X)), a: 0, b: 'pi', bv: PI, ok: 2 * A / PI, falsch: [[0, 'Auf einer ganzen Periode w\u00e4re es null, hier nur auf der halben.'], [A / Math.SQRT2, 'Das ist der Effektivwert.'], [2 * A, 'Nicht durch die Intervalll\u00e4nge $\\pi$ geteilt.'], [A / 2, 'Das ist der Mittelwert von $\\sin^2$, mal $A$.']]}),
  quad: ({A, b}) => ({f: mul(A, pw(X, 2)), a: 0, b, bv: b, ok: A * b * b / 3, falsch: [[A * b ** 3 / 3, 'Nicht durch die Intervalll\u00e4nge geteilt.'], [A * b * b / 2, 'Mittelwert der Endwerte, das gilt nur f\u00fcr lineare Funktionen.'], [A * b * b, 'Das ist der Maximalwert.']]}),
  exp: ({A, b}) => ({f: mul(A, F('exp', neg(X))), a: 0, b, bv: b, ok: A * (1 - Math.exp(-b)) / b, falsch: [[A * (1 - Math.exp(-b)), 'Nicht durch die Intervalll\u00e4nge geteilt.'], [A * (1 + Math.exp(-b)) / 2, 'Mittelwert der Endwerte, gilt nur f\u00fcr lineare Funktionen.'], [A * Math.exp(-b / 2), 'Funktionswert in der Mitte ist nicht der Mittelwert.']]})
};
B.vmittel = (art, par) => {
  const d = MITTEL[art](par);
  return sc('vol', {frage: T`Wie gross ist der Mittelwert von $f(x) = ${tex(d.f)}$ auf $[${d.a}, ${tex(d.b)}]$?`,
    ok: zo(d.ok, '$\\bar f = \\frac{1}{b - a}\\int_a^b f(x)\\,dx$.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: 'Folie Woche 3, Mittelwert: Fl\u00e4che geteilt durch Intervalll\u00e4nge, so dass das Rechteck mit H\u00f6he $\\bar f$ dieselbe Fl\u00e4che hat.',
    zw: T`$\bar f = \frac{1}{${tex(d.b)}}\int_0^{${tex(d.b)}} ${tex(d.f)}\,dx$`,
    weg: [T`$\int_0^{${tex(d.b)}} ${tex(d.f)}\,dx = ${zahl(d.ok * d.bv)}$.`, T`$\bar f = \frac{${zahl(d.ok * d.bv)}}{${zahl(d.bv)}} = ${zahl(d.ok)}$.`],
    chk: {orakel: 'mittel', f: py(d.f), a: 0, b: d.bv}, min: 2});
};
GEN.v_mittel = () => { const art = pick(Object.keys(MITTEL)); return B.vmittel(art, {A: pick([1, 2, 5, 10]), b: pick([1, 2, 3])}); };

const VOLB = [
  {f: 'Mit welcher Formel rechnest du das Volumen eines K\u00f6rpers mit bekanntem Querschnitt $Q(x)$?', ok: [T`$V = \int_a^b Q(x)\,dx$`, 'Scheiben der Dicke $dx$ mit Fl\u00e4che $Q(x)$ aufsummieren (Woche 3, allgemeine Querschnitte).'],
    falsch: [[T`$V = \pi\int_a^b Q(x)^2\,dx$`, 'Das ist der Spezialfall Rotationsk\u00f6rper mit $Q = \\pi f^2$, falsch kombiniert.'], [T`$V = Q(b) - Q(a)$`, 'Das ist keine Volumenformel.'], [T`$V = (b - a)\cdot Q(a)$`, 'Nur bei konstantem Querschnitt.']], h: 'Riemann-Summe mit Scheiben.', z: 'Scheibenvolumen $Q(x)\\,dx$.'},
  {f: 'Welches Volumen hat eine Kugelkappe der H\u00f6he $h$ einer Kugel mit Radius $R$?', ok: [T`$V = \frac{\pi h^2(3R - h)}{3}$`, '$\\pi\\int_{R - h}^R (R^2 - x^2)\\,dx$.'],
    falsch: [[T`$V = \frac{4}{3}\pi h^3$`, 'Das ist eine Kugel mit Radius $h$.'], [T`$V = \pi R^2h$`, 'Das ist ein Zylinder.'], [T`$V = \frac{\pi h(3R - h)}{3}$`, 'Ein Faktor $h$ fehlt, Einheit stimmt nicht.']], h: 'Rotation von $\\sqrt{R^2 - x^2}$.', z: 'Grenzen $R - h$ bis $R$.'}
];
GEN.v_begriff = () => ausListe('vol', VOLB);

// ---------- Substitution, partielle Integration (Woche 4, 10) ----------
const PART = {
  xexp: ({k, c}) => ({f: mul(X, ex(k)), b: c, F: mul(Q(1, k * k), add(mul(k, X), -1), ex(k)), Ff: [[mul(Q(1, k), X, ex(k)), 'Nur $uv$, das Integral $\\int u\'v$ fehlt.'], [mul(Q(1, k * k), add(mul(k, X), 1), ex(k)), 'Vorzeichen: $uv - \\int u\'v$.'], [mul(Q(1, 2), pw(X, 2), Q(1, k), ex(k)), 'Beide Faktoren getrennt integriert.']]}),
  xsin: ({k, c}) => ({f: mul(X, sinT(k)), b: c, F: add(mul(Q(-1, k), X, cosT(k)), mul(Q(1, k * k), sinT(k))), Ff: [[mul(Q(-1, k), X, cosT(k)), 'Nur $uv$, das Integral $\\int u\'v$ fehlt.'], [add(mul(Q(1, k), X, cosT(k)), mul(Q(1, k * k), sinT(k))), 'Stammfunktion von $\\sin$ ist $-\\cos$.'], [add(mul(Q(-1, k), X, cosT(k)), mul(Q(-1, k * k), sinT(k))), 'Vorzeichen bei $-\\int u\'v$.']]}),
  xln: ({n, c}) => ({f: mul(pw(X, n), F('ln', X)), a: 1, b: c, F: add(mul(Q(1, n + 1), pw(X, n + 1), F('ln', X)), mul(Q(-1, (n + 1) * (n + 1)), pw(X, n + 1))), Ff: [[mul(Q(1, n + 1), pw(X, n + 1), F('ln', X)), 'Nur $uv$, das Integral fehlt.'], [add(mul(Q(1, n + 1), pw(X, n + 1), F('ln', X)), mul(Q(1, (n + 1) * (n + 1)), pw(X, n + 1))), 'Vorzeichen bei $-\\int u\'v$.'], [add(mul(Q(1, n + 1), pw(X, n + 1), F('ln', X)), mul(Q(-1, n + 1), pw(X, n + 1))), 'Beim Integral $\\int\\frac{x^{n}}{n + 1}dx$ nochmals durch $n + 1$ teilen.']]})
};
B.spart = (art, par) => {
  const d = PART[art](par), a = d.a || 0, b = d.b;
  const Fd = G => ev(G, {x: b}) - ev(G, {x: a});
  return sc('subst', {frage: T`Wie gross ist $\displaystyle\int_{${a}}^{${tex(par.cT)}} ${tex(d.f)}\,dx$?`,
    ok: zo(Fd(d.F), T`Partielle Integration, Stammfunktion $${tex(d.F)}$.`),
    falsch: d.Ff.map(([G, w]) => zo(Fd(G), w)).concat([zo(-Fd(d.F), 'Grenzen vertauscht.')]),
    hinweis: T`Folie Woche 4: $\int u\,v'\,dx = u\,v - \int u'\,v\,dx$. Den Faktor ableiten, der dabei einfacher wird (${art === 'xln' ? '$\\ln x$' : '$x$'}).`,
    zw: T`$F(x) = ${tex(d.F)}$`,
    weg: [T`$F(x) = ${tex(d.F)}$.`, T`$F(${tex(par.cT)}) - F(${a}) = ${zahl(Fd(d.F))}$.`],
    chk: {orakel: 'int', f: py(d.f), a, b}, min: 3, pkt: 2});
};
GEN.s_part = () => {
  const art = pick(Object.keys(PART));
  if (art === 'xexp') { const c = pick([1, 2]); return B.spart(art, {k: pick([1, 2, -1, 3]), c, cT: c}); }
  if (art === 'xsin') { const cT = pick(['pi', mul(Q(1, 2), 'pi')]); return B.spart(art, {k: pick([1, 2, 3]), c: ev(cT, {}), cT}); }
  const c = pick([2, 3, Math.E]); return B.spart(art, {n: pick([1, 2]), c, cT: c === Math.E ? 'e' : c});
};

const SUBST = {
  gauss: ({a, c}) => ({f: mul(X, F('exp', mul(-a, pw(X, 2)))), b: c, ok: (1 - Math.exp(-a * c * c)) / (2 * a), sub: T`u = -${a}x^2`, falsch: [[1 - Math.exp(-a * c * c), T`Faktor $\frac{1}{${2 * a}}$ aus $du = -${2 * a}x\,dx$ vergessen.`], [-(1 - Math.exp(-a * c * c)) / (2 * a), 'Vorzeichen beim R\u00fccksubstituieren.'], [(Math.exp(-a * c * c)) / (2 * a), 'Untere Grenze vergessen.']]}),
  bruch: ({a, c}) => ({f: dv(X, add(pw(X, 2), a)), b: c, ok: 0.5 * Math.log((c * c + a) / a), sub: T`u = x^2 + ${a}`, falsch: [[Math.log((c * c + a) / a), 'Faktor $\\frac12$ aus $du = 2x\\,dx$ vergessen.'], [Math.atan(c / Math.sqrt(a)) / Math.sqrt(a), 'Das w\u00e4re $\\int\\frac{1}{x^2 + a}$, hier steht $x$ im Z\u00e4hler.'], [0.5 * Math.log(c * c + a), 'Untere Grenze: $\\ln a \\ne 0$.']]}),
  sinln: ({c}) => ({f: dv(F('sin', F('ln', X)), X), a: 1, b: Math.exp(c), bT: c === 1 ? 'e' : T`e^{${c}}`, ok: 1 - Math.cos(c), sub: 'u = \\ln x', falsch: [[Math.cos(c) - 1, 'Stammfunktion von $\\sin$ ist $-\\cos$.'], [1 - Math.cos(Math.exp(c)), 'Grenzen nicht mitsubstituiert: $u$ l\u00e4uft von 0 bis ' + c + '.'], [Math.sin(c), 'Stammfunktion von $\\sin$ ist $-\\cos$, nicht $\\sin$.']]})
};
B.ssub = (art, par) => {
  const d = SUBST[art](par), a = d.a || 0;
  return sc('subst', {frage: T`Wie gross ist $\displaystyle\int_{${a}}^{${d.bT || d.b}} ${tex(d.f)}\,dx$?`,
    ok: zo(d.ok, T`Substitution $${d.sub}$, Grenzen mitsubstituieren.`),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: T`Folie Woche 4, Substitution: $${d.sub}$, $du$ durch $dx$ ausdr\u00fccken, Grenzen umrechnen.`,
    zw: T`$${d.sub}$`,
    weg: [T`$${d.sub}$, $du$ ersetzt den Faktor vor der Verkettung.`, T`Ergebnis $${zahl(d.ok)}$.`],
    chk: {orakel: 'int', f: py(d.f), a, b: d.b}, min: 3, pkt: 2});
};
GEN.s_sub = () => { const art = pick(Object.keys(SUBST)); const a = pick([1, 2, 3, 4]), c = pick([1, 2]); if (art === 'gauss' && a * c * c > 4) return null; return B.ssub(art, {a, c}); };

B.satan = ({p, q, t}) => {
  const f = dv(1, add(pw(X, 2), mul(-2 * p, X), p * p + q * q)), ok = Math.atan(t) / q;
  const bT = t === 1 ? p + q : T`${p} + ${q}\sqrt3`, b = p + q * t;
  return sc('subst', {frage: T`Wie gross ist $\displaystyle\int_{${p}}^{${bT}} ${tex(f)}\,dx$?`,
    ok: zo(ok, T`Quadratisch erg\u00e4nzen: $(x - ${p})^2 + ${q * q}$, dann $\frac{1}{${q}}\arctan\frac{x - ${p}}{${q}}$.`),
    falsch: [zo(Math.atan(t), T`Faktor $\frac{1}{${q}}$ aus der linearen Substitution vergessen.`), zo(Math.atan(t) / (q * q), T`Durch $${q * q}$ statt durch $${q}$ geteilt.`), zo(Math.log(1 + t * t) / 2, 'Das w\u00e4re $\\int\\frac{u}{1 + u^2}$.'), zo(Math.atan(b) - Math.atan(p), 'Ohne quadratische Erg\u00e4nzung $\\arctan x$ eingesetzt.')],
    hinweis: T`Folie Woche 2, $\arctan$ als Stammfunktion: $\int\frac{dx}{(x - p)^2 + q^2} = \frac1q\arctan\frac{x - p}{q}$.`,
    zw: T`$x^2 - ${2 * p}x + ${p * p + q * q} = (x - ${p})^2 + ${q}^2$`,
    weg: [T`$(x - ${p})^2 + ${q * q}$, $u = \frac{x - ${p}}{${q}}$ l\u00e4uft von 0 bis $${t === 1 ? 1 : '\\sqrt3'}$.`, T`$\frac{1}{${q}}\arctan(${t === 1 ? 1 : '\\sqrt3'}) = ${zahl(ok)}$.`],
    chk: {orakel: 'int', f: py(f), a: p, b}, min: 3, pkt: 2});
};
GEN.s_arctan = () => B.satan({p: pick([1, 2, 3, 5]), q: pick([1, 2, 3]), t: pick([1, Math.sqrt(3)])});

// Orthogonalit\u00e4t (Woche 10): Produktformeln, Integral \u00fcber eine Periode
const ORTH = {ss: ['sin', 'sin'], cc: ['cos', 'cos'], sc: ['sin', 'cos']};
const fk = k => (k === 1 ? '' : k === -1 ? '-' : String(k));
B.sorth = ({art, m, n}) => {
  const [a, b] = ORTH[art], gleich = m === n, ok = art !== 'sc' && gleich ? Math.PI : 0;
  const fT = T`${'\\' + a}(${m === 1 ? '' : m}x)\,${'\\' + b}(${n === 1 ? '' : n}x)`;
  const o = (w, wT, warum) => ({text: M(wT), wert: r6(w), warum});
  const alle = [[0, '0'], [Math.PI, '\\pi'], [2 * Math.PI, '2\\pi'], [Math.PI / 2, '\\frac{\\pi}{2}']];
  const warumF = {0: art === 'sc' ? 'Das ist richtig f\u00fcr Sinus mal Kosinus.' : (gleich ? 'Bei gleicher Frequenz bleibt $\\frac12\\cos 0 = \\frac12$ \u00fcbrig, das gibt nicht 0.' : 'Das ist richtig f\u00fcr verschiedene Frequenzen.'),
    [Math.PI]: art === 'sc' ? 'Sinus mal Kosinus ergibt nach der Produktformel nur Sinusterme, ihr Integral \u00fcber eine Periode ist 0.' : 'Nur bei gleicher Frequenz bleibt ein konstanter Anteil $\\frac12$.',
    [2 * Math.PI]: 'Den Faktor $\\frac12$ der Produktformel vergessen.',
    [Math.PI / 2]: 'Ein Faktor $\\frac12$ zu viel: $\\int_0^{2\\pi}\\frac12\\,dx = \\pi$.'};
  return sc('subst', {frage: T`Wie gross ist $\displaystyle\int_0^{2\pi} ${fT}\,dx$?`,
    ok: o(ok, ok ? '\\pi' : '0', art === 'sc' ? T`Produktformel: $\sin u\cos v = \frac12(\sin(u - v) + \sin(u + v))$, jeder Sinus hat \u00fcber eine Periode das Integral 0.` : gleich ? T`Quadrat: $\frac12(1 ${art === 'ss' ? '-' : '+'} \cos(${2 * m}x))$, nur $\frac12$ tr\u00e4gt bei, also $\pi$.` : 'Produktformel: zwei Kosinusterme mit Frequenz ungleich 0, beide integrieren \u00fcber eine Periode zu 0.'),
    falsch: alle.filter(([w]) => w !== ok).map(([w, wT]) => o(w, wT, warumF[w])),
    hinweis: T`Folie Woche 10, Produktformeln: $\sin u\sin v = \frac12(\cos(u - v) - \cos(u + v))$, $\cos u\cos v = \frac12(\cos(u - v) + \cos(u + v))$.`,
    zw: art === 'sc' ? (gleich ? T`$\frac12\sin(${2 * m}x)$` : T`$\frac12(\sin(${fk(m - n)}x) + \sin(${m + n}x))$`) : gleich ? T`$\frac12(1 ${art === 'ss' ? '-' : '+'} \cos(${2 * m}x))$` : T`$\frac12(\cos(${fk(m - n)}x) ${art === 'ss' ? '-' : '+'} \cos(${m + n}x))$`,
    weg: [art === 'sc' || !gleich ? 'Produktformel anwenden: nur Sinus- und Kosinusterme mit Frequenz ungleich 0.' : 'Bei gleicher Frequenz entsteht der konstante Anteil $\\frac12$.', T`Integral \u00fcber $[0, 2\pi]$: $${ok ? '\\pi' : '0'}$.`],
    chk: {orakel: 'int', f: `${a}(${m}*x)*${b}(${n}*x)`, a: 0, b: 2 * Math.PI}, min: 2});
};
GEN.s_orth = () => { const art = pick(['ss', 'cc', 'sc']), m = pick([1, 2, 3, 4]); return B.sorth({art, m, n: pick([m, m, 1, 2, 3, 5])}); };

const SUBB = [
  {f: T`Welche Methode passt f\u00fcr $\int x^2e^{x^3}\,dx$?`, ok: [T`Substitution $u = x^3$`, '$du = 3x^2\\,dx$ steht fast schon da.'],
    falsch: [['partielle Integration mit $u = x^2$', 'Das macht es schwieriger: $\\int e^{x^3}$ hat keine elementare Stammfunktion.'], ['Partialbruchzerlegung', 'Kein Bruch rationaler Funktionen.'], ['quadratische Erg\u00e4nzung', 'Kein quadratischer Nenner.']], h: 'Innere Ableitung als Faktor?', z: '$(x^3)\' = 3x^2$.'},
  {f: T`$\int\cos^2(x)\,dx$ rechnest du am einfachsten mit?`, ok: [T`$\cos^2 x = \frac12 + \frac12\cos(2x)$`, 'Formelblatt: Danach elementar integrieren.'],
    falsch: [['Substitution $u = \\cos x$', '$du = -\\sin x\\,dx$ fehlt im Integranden.'], ['$\\frac{\\cos^3 x}{3}$ als Stammfunktion', 'Kettenregel: Ableitung gibt $-\\cos^2 x\\sin x$.'], ['Partialbruchzerlegung', 'Kein Bruch.']], h: 'Trigonometrische Identit\u00e4ten, Woche 10.', z: 'Doppelwinkel.'},
  {f: T`$\int\ln x\,dx$?`, ok: [T`$x\ln x - x + c$`, 'Partielle Integration mit $v\' = 1$, $u = \\ln x$.'],
    falsch: [[T`$\frac1x + c$`, 'Das ist die Ableitung.'], [T`$\frac{(\ln x)^2}{2} + c$`, 'Das ist $\\int\\frac{\\ln x}{x}dx$.'], [T`$x\ln x + c$`, 'Ableiten gibt $\\ln x + 1$.']], h: 'Trick: $\\ln x = 1\\cdot\\ln x$.', z: '$u = \\ln x$, $v\' = 1$.'}
];
GEN.s_begriff = () => ausListe('subst', SUBB);

// ---------- Uneigentliche Integrale, Kurvenlaenge, Mantelflaeche (Woche 5) ----------
const POTX = {'1/2': [Q(1, 2), 'F(\'sqrt\', X)'], '1': [1], '3/2': [Q(3, 2)], '2': [2], '3': [3], '4/3': [Q(4, 3)], '2/3': [Q(2, 3)]};
B.npot = ({c, pz, pn, oben}) => {
  const p = pz / pn, pT = Q(pz, pn);
  const nenner = p === 0.5 ? F('sqrt', X) : p === 1 ? X : pw(X, pT);
  const f = dv(c, nenner);
  const konv = oben ? p > 1 : p < 1;
  const wert = oben ? c / (p - 1) : c / (1 - p);
  const o = (w, warum) => (w === 'div' ? {text: 'divergent', wert: 'div', warum} : zo(w, warum));
  const grenz = oben ? '\\int_1^{\\infty}' : '\\int_0^{1}';
  return sc('uneig', {frage: T`Wie gross ist $\displaystyle${grenz} ${tex(f)}\,dx$?`,
    ok: o(konv ? wert : 'div', oben ? (konv ? T`F\u00fcr $p > 1$ konvergiert $\int_1^\infty x^{-p}dx = \frac{1}{p - 1}$.` : T`F\u00fcr $p \le 1$ w\u00e4chst die Stammfunktion f\u00fcr $x\to\infty$ \u00fcber alle Grenzen.`)
      : (konv ? T`F\u00fcr $p < 1$ konvergiert $\int_0^1 x^{-p}dx = \frac{1}{1 - p}$.` : T`F\u00fcr $p \ge 1$ ist die Polstelle bei 0 zu stark.`)),
    falsch: [o(konv ? 'div' : Math.abs(wert), konv ? 'Der Integrand geht schnell genug gegen null bzw. die Polstelle ist schwach genug.' : 'Mit der Stammfunktion formal eingesetzt, obwohl ein Grenzwert unendlich ist.'),
      o(c / (p + 1), 'Exponent falsch: $\\int x^{-p}dx = \\frac{x^{1 - p}}{1 - p}$.'), o(c / p, 'Nicht durch $1 - p$ geteilt, sondern durch $p$.'), o(c, 'Grenzwert nicht bestimmt, nur $c$ \u00fcbernommen.'), o(-wert, 'Vorzeichen beim Einsetzen der Grenzen.')],
    hinweis: T`Folie Woche 5, uneigentliche Integrale und Potenzfunktionen: Grenze durch $b$ ersetzen, integrieren, dann $b\to${oben ? '\\infty' : '0'}$.`,
    zw: T`$\int x^{-${zn(p)}}dx = \frac{x^{${zn(1 - p)}}}{${zn(1 - p)}}$${p === 1 ? ' (f\u00fcr $p = 1$: $\\ln x$)' : ''}`,
    weg: [oben ? T`$\int_1^b ${tex(f)}\,dx$ und $b\to\infty$.` : T`$\int_a^1 ${tex(f)}\,dx$ und $a\to0$.`, konv ? T`Grenzwert $${zahl(wert)}$.` : 'Kein endlicher Grenzwert: divergent.'],
    chk: {orakel: 'uneig', f: py(f), oben}, min: 2});
};
GEN.n_pot = () => { const [pz, pn] = pick([[1, 2], [1, 1], [3, 2], [2, 1], [3, 1], [4, 3], [2, 3]]); return B.npot({c: pick([1, 2, 3, 6]), pz, pn, oben: pick([true, false])}); };

const LAENGE = {
  pot32: ({b}) => ({f: mul(Q(2, 3), pw(X, Q(3, 2))), a: 0, b, ok: 2 / 3 * ((1 + b) ** 1.5 - 1), falsch: [[2 / 3 * b ** 1.5, 'Funktionswert-Differenz statt Kurvenl\u00e4nge.'], [b + b * b / 2, '$\\sqrt{1 + f\'^2} \\ne 1 + f\'$.'], [Math.sqrt(1 + b) * b, 'Wurzel nicht integriert.']]}),
  cosh: ({b}) => ({f: F('cosh', X), a: 0, b, ok: Math.sinh(b), falsch: [[Math.cosh(b) - 1, 'Funktionswert-Differenz statt Kurvenl\u00e4nge.'], [Math.cosh(b), '$\\sqrt{1 + \\sinh^2 x} = \\cosh x$ integriert gibt $\\sinh x$.'], [Math.hypot(b, Math.cosh(b) - 1), 'Das ist die Sehne, nicht der Bogen.']]}),
  gerade: ({b, m}) => ({f: mul(m, X), a: 0, b, ok: b * Math.sqrt(1 + m * m), falsch: [[b * (1 + m), '$\\sqrt{1 + m^2} \\ne 1 + m$.'], [m * b, 'Nur der H\u00f6henunterschied.'], [b, 'Nur die horizontale Strecke.']]})
};
B.nlaenge = (art, par) => {
  const d = LAENGE[art](par);
  return sc('uneig', {frage: T`Wie lang ist der Graph von $f(x) = ${tex(d.f)}$ zwischen $x = ${d.a}$ und $x = ${d.b}$?`,
    ok: zo(d.ok, '$L = \\int_a^b\\sqrt{1 + f\'(x)^2}\\,dx$.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: T`Folie Woche 5, Kurvenl\u00e4nge: kleine Hypotenusen $\sqrt{dx^2 + dy^2} = \sqrt{1 + f'^2}\,dx$.`,
    zw: T`$f'(x)$ bestimmen, dann $1 + f'(x)^2$ vereinfachen.`,
    weg: [T`$L = \int_{${d.a}}^{${d.b}}\sqrt{1 + f'(x)^2}\,dx$.`, T`$L = ${zahl(d.ok)}$.`],
    chk: {orakel: 'laenge', f: py(d.f), a: d.a, b: d.b}, min: 3, pkt: 2});
};
GEN.n_laenge = () => { const art = pick(Object.keys(LAENGE)); return B.nlaenge(art, {b: art === 'pot32' ? pick([3, 8, 15, 24]) : art === 'cosh' ? pick([1, 2, Math.log(2)]) : pick([2, 3, 4]), m: pick([2, 3, 0.75])}); };

B.nmantel = ({typ, r, h, R, a, b}) => {
  const d = typ === 'kegel' ? {f: mul(Q(r, h), X), lo: 0, hi: h, ok: PI * r * Math.hypot(r, h), falsch: [[PI * r * h, 'Ohne $\\sqrt{1 + f\'^2}$: Das ist die Projektion, nicht die Mantelfl\u00e4che.'], [PI * r * r * h / 3, 'Das ist das Volumen.'], [2 * PI * r * Math.hypot(r, h), 'Faktor 2 zu viel: $2\\pi\\int f\\sqrt{1 + f\'^2}dx$ gibt schon $\\pi r s$.']]}
    : {f: F('sqrt', add(R * R, neg(pw(X, 2)))), lo: a, hi: b, ok: 2 * PI * R * (b - a), falsch: [[PI * R * (b - a), 'Faktor 2 im Umfang $2\\pi f(x)$ vergessen.'], [PI * (R * R * (b - a) - (b ** 3 - a ** 3) / 3), 'Das ist das Volumen der Kugelschicht.'], [PI * R * R * (b - a), 'Kreisfl\u00e4che mal L\u00e4nge: Das ist ein Zylindervolumen.']]};
  return sc('uneig', {frage: T`Der Graph von $f(x) = ${tex(d.f)}$ auf $[${d.lo}, ${d.hi}]$ rotiert um die $x$-Achse. Wie gross ist die Mantelfl\u00e4che?`,
    ok: zo(d.ok, '$M = 2\\pi\\int_a^b f(x)\\sqrt{1 + f\'(x)^2}\\,dx$.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: 'Folie Woche 5, Mantelfl\u00e4che: Umfang $2\\pi f(x)$ mal Bogenst\u00fcck $\\sqrt{1 + f\'^2}\\,dx$.',
    zw: typ === 'kegel' ? T`$f' = ${zn(r / h)}$ konstant` : T`$f\sqrt{1 + f'^2} = ${R}$ konstant`,
    weg: [typ === 'kegel' ? T`$M = 2\pi\int_0^{${h}}\frac{${r}}{${h}}x\sqrt{1 + \frac{${r * r}}{${h * h}}}\,dx = \pi\cdot${r}\cdot\sqrt{${r * r + h * h}}$.` : T`$f\sqrt{1 + f'^2} = \sqrt{${R * R} - x^2}\cdot\frac{${R}}{\sqrt{${R * R} - x^2}} = ${R}$.`, T`$M = ${zahl(d.ok)}$.`],
    chk: {orakel: 'mantel', f: py(d.f), a: d.lo, b: d.hi}, min: 3, pkt: 2});
};
GEN.n_mantel = () => pick([() => B.nmantel({typ: 'kegel', r: pick([3, 5, 6]), h: pick([4, 8, 12])}), () => { const R = pick([2, 3, 5]); return B.nmantel({typ: 'kugel', R, a: pick([-1, 0]), b: R - 1}); }])();

const UNEIGB = [
  {f: T`$\int_1^\infty\frac{1}{x}\,dx$?`, ok: ['divergent', '$\\ln b \\to \\infty$: Der Grenzfall $p = 1$ divergiert.'],
    falsch: [['1', 'Das w\u00e4re $\\int_1^\\infty\\frac{1}{x^2}dx$.'], ['0', 'Der Integrand geht gegen 0, das reicht nicht.'], ['$\\ln 2$', 'Kein Wert, das Integral w\u00e4chst unbeschr\u00e4nkt.']], h: 'Woche 5, Potenzfunktionen.', z: 'Stammfunktion $\\ln x$.'},
  {f: 'Gabriels Horn: $y = \\frac1x$ f\u00fcr $x \\ge 1$ rotiert um die $x$-Achse. Was gilt?', ok: ['endliches Volumen $\\pi$, aber unendliche Mantelfl\u00e4che', '$\\pi\\int_1^\\infty x^{-2}dx = \\pi$, die Mantelfl\u00e4che ist gr\u00f6sser als $2\\pi\\int_1^\\infty\\frac1x dx$.'],
    falsch: [['beides endlich', 'Die Mantelfl\u00e4che divergiert.'], ['beides unendlich', 'Das Volumen ist $\\pi$.'], ['unendliches Volumen, aber endliche Mantelfl\u00e4che $2\\pi$', 'Umgekehrt.']], h: 'Folie Woche 5, unbeschr\u00e4nkte Rotationsk\u00f6rper.', z: '$\\int x^{-2}$ und $\\int x^{-1}$.'}
];
GEN.n_begriff = () => ausListe('uneig', UNEIGB);

// ---------- Parametrisierte Kurven (Woche 6, 7) ----------
B.ptang = ({a, b, c, d, t0}) => {
  const x = add(mul(a, pw(TT, 2)), mul(b, TT)), y = add(mul(c, pw(TT, 3)), mul(d, TT));
  const vx = 2 * a * t0 + b, vy = 3 * c * t0 * t0 + d, v = Math.hypot(vx, vy);
  const o = (p, q, w, warum) => ({text: T`$\vec r\,'(${t0}) = \begin{pmatrix}${zahl(p)}\\${zahl(q)}\end{pmatrix}$, $\lvert\vec r\,'\rvert = ${zahl(w)}$`, wert: [r6(p), r6(q), r6(w)], warum});
  const px = ev(x, {t: t0}), py_ = ev(y, {t: t0});
  return sc('param', {fig: T`$\vec r(t) = \begin{pmatrix}${tex(x)}\\${tex(y)}\end{pmatrix}$ (Bahnkurve, $t$ in s)`,
    frage: T`Wie lauten Geschwindigkeitsvektor und Bahngeschwindigkeit bei $t = ${t0}$?`,
    ok: o(vx, vy, v, 'Komponentenweise ableiten, Betrag mit Pythagoras.'),
    falsch: [o(px, py_, Math.hypot(px, py_), 'Das ist der Ortsvektor, nicht abgeleitet.'), o(vx, vy, Math.abs(vx) + Math.abs(vy), 'Betrag ist $\\sqrt{\\dot x^2 + \\dot y^2}$, nicht die Summe.'),
      o(2 * a, 6 * c * t0, Math.hypot(2 * a, 6 * c * t0), 'Das ist der Beschleunigungsvektor.'), o(vy, vx, v, 'Komponenten vertauscht.')],
    hinweis: T`Folie Woche 6: $\vec r\,'(t) = \begin{pmatrix}\dot x(t)\\\dot y(t)\end{pmatrix}$, Bahngeschwindigkeit $\lvert\vec r\,'(t)\rvert$.`,
    zw: T`$\dot x = ${tex(add(mul(2 * a, TT), b))}$, $\dot y = ${tex(add(mul(3 * c, pw(TT, 2)), d))}$`,
    weg: [T`$\dot x(${t0}) = ${zahl(vx)}$, $\dot y(${t0}) = ${zahl(vy)}$.`, T`$\lvert\vec r\,'\rvert = \sqrt{${zahl(vx * vx)} + ${zahl(vy * vy)}} = ${zahl(v)}$.`],
    chk: {orakel: 'ptang', x: py(x), y: py(y), t0}, min: 2});
};
GEN.p_tang = () => B.ptang({a: pick([1, 2, -1]), b: pick([0, 1, -3]), c: pick([1, Q(4, 3), -1]), d: pick([-1, 2, 0]), t0: pick([1, 2, -1])});

const KRUEMM = {
  ellipse: ({a, b, oben}) => ({x: mul(a, cosT(1, TT)), y: mul(b, sinT(1, TT)), t0: oben ? PI / 2 : 0, t0T: oben ? '\\frac\\pi2' : '0', ok: oben ? a * a / b : b * b / a,
    falsch: [[oben ? b * b / a : a * a / b, T`Halbachsen vertauscht: Am Ende der grossen Halbachse ist die Kr\u00fcmmung am st\u00e4rksten.`], [oben ? b : a, 'Der Abstand zum Mittelpunkt ist nicht der Kr\u00fcmmungsradius.'], [oben ? a : b, 'Nur bei einem Kreis ist der Radius konstant.']]}),
  parabel: ({c, t0}) => ({x: TT, y: mul(c, pw(TT, 2)), t0, t0T: String(t0), ok: (1 + 4 * c * c * t0 * t0) ** 1.5 / (2 * Math.abs(c)),
    falsch: [[1 / (2 * Math.abs(c)), 'Das ist der Radius im Scheitel.'], [(1 + 4 * c * c * t0 * t0) / (2 * Math.abs(c)), 'Exponent $\\frac32$ vergessen.'], [2 * Math.abs(c), 'Das ist $f\'\'$, kein Kr\u00fcmmungsradius.']]})
};
B.pkr = (art, par) => {
  const d = KRUEMM[art](par);
  return sc('param', {fig: T`$\vec r(t) = \begin{pmatrix}${tex(d.x)}\\${tex(d.y)}\end{pmatrix}$`,
    frage: T`Wie gross ist der Kr\u00fcmmungsradius im Kurvenpunkt mit $t = ${d.t0T}$?`,
    ok: zo(d.ok, '$\\rho = \\frac{(\\dot x^2 + \\dot y^2)^{3/2}}{\\lvert\\dot x\\ddot y - \\dot y\\ddot x\\rvert}$.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: T`Folie Woche 7, Kr\u00fcmmungskreis: $\rho = \frac{(\dot x^2 + \dot y^2)^{3/2}}{\lvert\dot x\,\ddot y - \dot y\,\ddot x\rvert}$.`,
    zw: 'Erste und zweite Ableitungen bei $t_0$ ausrechnen.',
    weg: [T`Ableitungen bei $t = ${d.t0T}$ einsetzen.`, T`$\rho = ${zahl(d.ok)}$.`],
    chk: {orakel: 'kruemm', x: py(d.x), y: py(d.y), t0: d.t0}, min: 3, pkt: 2});
};
GEN.p_kr = () => { const art = pick(Object.keys(KRUEMM)); return B.pkr(art, {a: pick([2, 3, 4, 5]), b: pick([1, 2]), oben: pick([true, false]), c: pick([1, 0.5, 2]), t0: pick([0, 1, 2])}); };

const PLAENGE = {
  kreis: ({R, w}) => ({x: mul(R, cosT(1, TT)), y: mul(R, sinT(1, TT)), b: w, bT: tex(mul(Q(Math.round(w / PI * 6), 6), 'pi')), ok: R * w, falsch: [[w, 'Radius vergessen.'], [2 * PI * R, 'Das ist der ganze Umfang.'], [R * R * w / 2, 'Das ist die Sektorfl\u00e4che.']]}),
  neil: ({b}) => ({x: pw(TT, 2), y: pw(TT, 3), b, bT: String(b), ok: ((4 + 9 * b * b) ** 1.5 - 8) / 27, falsch: [[Math.hypot(b * b, b ** 3), 'Das ist die Sehne vom Ursprung, nicht die Bogenl\u00e4nge.'], [b * b + b ** 3, 'Komponenten addiert.'], [((4 + 9 * b * b) ** 1.5) / 27, 'Untere Grenze vergessen.']]}),
  astroid: () => ({x: pw(cosT(1, TT), 3), y: pw(sinT(1, TT), 3), b: PI / 2, bT: '\\frac\\pi2', ok: 1.5, falsch: [[Math.SQRT2, 'Das ist die Sehne von $(1|0)$ nach $(0|1)$.'], [PI / 2, 'Das w\u00e4re der Viertelkreis.'], [6, 'Das ist die ganze Astroide.']]})
};
B.plaenge = (art, par) => {
  const d = PLAENGE[art](par);
  return sc('param', {fig: T`$\vec r(t) = \begin{pmatrix}${tex(d.x)}\\${tex(d.y)}\end{pmatrix}$, $0 \le t \le ${d.bT}$`,
    frage: 'Wie lang ist dieses Kurvenst\u00fcck?',
    ok: zo(d.ok, '$L = \\int\\sqrt{\\dot x^2 + \\dot y^2}\\,dt$.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: 'Folie Woche 6, Kurvenl\u00e4nge: Bahngeschwindigkeit \u00fcber die Zeit integrieren.',
    zw: '$\\dot x^2 + \\dot y^2$ vereinfachen.',
    weg: [T`$L = \int_0^{${d.bT}}\sqrt{\dot x^2 + \dot y^2}\,dt$.`, T`$L = ${zahl(d.ok)}$.`],
    chk: {orakel: 'plaenge', x: py(d.x), y: py(d.y), a: 0, b: d.b}, min: 3, pkt: 2});
};
GEN.p_laenge = () => { const art = pick(Object.keys(PLAENGE)); return B.plaenge(art, {R: pick([2, 3, 5]), w: pick([PI / 2, PI, PI / 3]), b: pick([1, 2])}); };

const PARAMB = [
  {f: T`Wie bestimmst du die Normale einer Kurve im Punkt $\vec r(t_0)$?`, ok: [T`Tangentenvektor $\begin{pmatrix}\dot x\\\dot y\end{pmatrix}$ um $90^\circ$ drehen: $\begin{pmatrix}-\dot y\\\dot x\end{pmatrix}$`, 'Folie Woche 7, Normalenvektor.'],
    falsch: [[T`die zweite Ableitung $\vec r\,''(t_0)$ nehmen`, 'Der Beschleunigungsvektor steht im Allgemeinen nicht senkrecht zur Bahn.'], [T`$\vec r(t_0)$ selbst`, 'Das ist der Ortsvektor, senkrecht nur beim Kreis um den Ursprung.'], [T`$\begin{pmatrix}\dot y\\\dot x\end{pmatrix}$`, 'Komponenten tauschen reicht nicht, ein Vorzeichen muss wechseln.']], h: 'Skalarprodukt mit dem Tangentenvektor null.', z: '$(a, b) \\perp (-b, a)$.'},
  {f: T`Eine Kurve ist parallel zur $y$-Achse, wenn?`, ok: [T`$\dot x(t) = 0$ und $\dot y(t) \ne 0$`, 'Der Tangentenvektor zeigt dann senkrecht.'],
    falsch: [[T`$\dot y(t) = 0$`, 'Dann l\u00e4uft sie waagrecht.'], [T`$x(t) = 0$`, 'Dann liegt der Punkt auf der $y$-Achse.'], [T`$\ddot x(t) = 0$`, 'Das betrifft die Beschleunigung.']], h: 'Richtung des Tangentenvektors.', z: 'Keine horizontale Komponente.'}
];
GEN.p_begriff = () => ausListe('param', PARAMB);

// ---------- Hyperbelfunktionen (Woche 9, 10) ----------
const HGLG = {
  cosh: c => ({glg: T`\cosh(x) = ${zahl(c)}`, ok: Math.log(c + Math.sqrt(c * c - 1)), falsch: [[Math.log(2 * c), 'N\u00e4herung f\u00fcr grosse $c$, nicht exakt.'], [Math.log(c - Math.sqrt(c * c - 1)), 'Das ist die negative L\u00f6sung.'], [Math.acos(1 / c), 'Kreisfunktion statt Hyperbelfunktion.'], [Math.log(c + Math.sqrt(c * c + 1)), 'Das ist $\\operatorname{arsinh}$, nicht $\\operatorname{arcosh}$.']], f: `cosh(x)-${c}`}),
  sinh: c => ({glg: T`\sinh(x) = ${zahl(c)}`, ok: Math.log(c + Math.sqrt(c * c + 1)), falsch: [[Math.log(c + Math.sqrt(c * c - 1)), 'Das ist $\\operatorname{arcosh}$: Vorzeichen unter der Wurzel.'], [Math.log(2 * c), 'N\u00e4herung f\u00fcr grosse $c$.'], [Math.asin(Math.min(c, 1) / 1.0001), 'Kreisfunktion statt Hyperbelfunktion.'], [Math.log(c), 'Den Term $\\sqrt{c^2 + 1}$ vergessen.']], f: `sinh(x)-${c}`}),
  tanh: c => ({glg: T`\tanh(x) = ${zahl(c)}`, ok: 0.5 * Math.log((1 + c) / (1 - c)), falsch: [[Math.log((1 + c) / (1 - c)), 'Faktor $\\frac12$ vergessen.'], [Math.atan(c), 'Kreisfunktion statt Hyperbelfunktion.'], [0.5 * Math.log((1 - c) / (1 + c)), 'Bruch umgedreht, das gibt die negative Zahl.']], f: `tanh(x)-${c}`})
};
B.hglg = (art, c) => {
  const d = HGLG[art](c);
  return sc('hyp', {frage: T`Welche positive L\u00f6sung hat $${d.glg}$?`,
    ok: zo(d.ok, 'Umkehrfunktion: $\\operatorname{arcosh}$, $\\operatorname{arsinh}$, $\\operatorname{artanh}$ mit der Logarithmusformel.'),
    falsch: d.falsch.map(([w, warum]) => zo(w, warum)),
    hinweis: T`Formelblatt: $\operatorname{arsinh}x = \ln(x + \sqrt{x^2 + 1})$, $\operatorname{arcosh}x = \ln(x + \sqrt{x^2 - 1})$, $\operatorname{artanh}x = \frac12\ln\frac{1 + x}{1 - x}$.`,
    zw: T`Mit $e^x = u$ entsteht eine quadratische Gleichung in $u$.`,
    weg: [T`$x = ${art === 'tanh' ? '\\operatorname{artanh}' : art === 'cosh' ? '\\operatorname{arcosh}' : '\\operatorname{arsinh}'}(${zahl(c)})$.`, T`$x = ${zahl(d.ok)}$.`],
    chk: {orakel: 'nullst', f: d.f, lo: 0, hi: 20, faktor: 1}, min: 2});
};
GEN.h_glg = () => { const art = pick(Object.keys(HGLG)); const c = art === 'tanh' ? pick([0.2, 0.5, 0.6, 0.8]) : art === 'cosh' ? pick([1.25, 2, 3, 5]) : pick([0.75, 1, 2, 4]); return B.hglg(art, c); };

const HABL = {
  cosh2: ({a}) => ({f: pw(F('cosh', mul(a, X)), 2), ok: mul(2 * a, F('cosh', mul(a, X)), F('sinh', mul(a, X))),
    falsch: [[mul(2, F('cosh', mul(a, X)), F('sinh', mul(a, X))), 'Innere Ableitung vergessen.'], [mul(-2 * a, F('cosh', mul(a, X)), F('sinh', mul(a, X))), '$(\\cosh)\' = +\\sinh$, anders als bei $\\cos$.'], [mul(2 * a, F('sinh', mul(a, X))), '\u00c4ussere Ableitung von $u^2$ ist $2u$.']]}),
  arsinh: ({a}) => ({f: F('arsinh', mul(a, X)), ok: dv(a, F('sqrt', add(mul(a * a, pw(X, 2)), 1))),
    falsch: [[dv(1, F('sqrt', add(mul(a * a, pw(X, 2)), 1))), 'Innere Ableitung vergessen.'], [dv(a, F('sqrt', add(mul(a * a, pw(X, 2)), -1))), 'Das ist $\\operatorname{arcosh}$.'], [dv(a, add(1, mul(a * a, pw(X, 2)))), 'Das ist $\\arctan$.']]}),
  tanh: ({a}) => ({f: F('tanh', mul(a, X)), ok: dv(a, pw(F('cosh', mul(a, X)), 2)),
    falsch: [[dv(1, pw(F('cosh', mul(a, X)), 2)), 'Innere Ableitung vergessen.'], [dv(a, pw(F('sinh', mul(a, X)), 2)), 'Das geh\u00f6rt zu $\\coth$, mit Minus.'], [dv(-a, pw(F('cosh', mul(a, X)), 2)), '$\\tanh$ w\u00e4chst, die Ableitung ist positiv.']]}),
  xsinh: () => ({f: mul(X, F('sinh', X)), ok: add(F('sinh', X), mul(X, F('cosh', X))),
    falsch: [[mul(X, F('cosh', X)), 'Produktregel: Term $u\'v = \\sinh x$ fehlt.'], [F('cosh', X), 'Produktregel nicht angewendet.'], [add(F('sinh', X), mul(-1, X, F('cosh', X))), 'Vorzeichen: $(\\sinh)\' = \\cosh$.']]})
};
B.habl = (art, par) => {
  const d = HABL[art](par);
  return sc('hyp', {frage: T`Wie lautet die Ableitung von $f(x) = ${tex(d.f)}$?`,
    ok: fo(d.ok, X, PT, 'Formelblatt plus Kettenregel.', "f'(x) = "),
    falsch: d.falsch.map(([e, w]) => fo(e, X, PT, w, "f'(x) = ")),
    hinweis: T`$(\sinh x)' = \cosh x$, $(\cosh x)' = \sinh x$ (ohne Minus), $(\tanh x)' = \frac{1}{\cosh^2x}$, $(\operatorname{arsinh}x)' = \frac{1}{\sqrt{x^2 + 1}}$.`,
    zw: 'Struktur: Verkettung oder Produkt?', weg: [T`$f'(x) = ${tex(d.ok)}$.`],
    chk: {orakel: 'abl', f: py(d.f), pts: PT}, min: 2});
};
GEN.h_abl = () => { const art = pick(Object.keys(HABL)); return B.habl(art, {a: pick([2, 3, 4])}); };

const HYPB = [
  {f: T`Welche Identit\u00e4t gilt?`, ok: [T`$\cosh^2x - \sinh^2x = 1$`, 'Wie $\\cos^2 + \\sin^2 = 1$, aber mit Minus (Formelblatt).'],
    falsch: [[T`$\cosh^2x + \sinh^2x = 1$`, 'Das gilt f\u00fcr Kreisfunktionen.'], [T`$\sinh(2x) = 2\cosh^2x$`, 'Richtig ist $2\\sinh x\\cosh x$.'], [T`$\cosh(-x) = -\cosh x$`, '$\\cosh$ ist gerade.']], h: 'Formelblatt, Identit\u00e4ten.', z: 'Mit $e^x$ nachrechnen.'},
  {f: T`Wie ist $\cosh x$ definiert?`, ok: [T`$\frac{e^x + e^{-x}}{2}$`, 'Gerader Anteil von $e^x$.'],
    falsch: [[T`$\frac{e^x - e^{-x}}{2}$`, 'Das ist $\\sinh x$.'], [T`$\frac{e^{ix} + e^{-ix}}{2}$`, 'Das ist $\\cos x$.'], [T`$e^x + e^{-x}$`, 'Faktor $\\frac12$ fehlt.']], h: 'Woche 9.', z: '$\\cosh 0 = 1$.'},
  {f: 'Welche Form hat ein frei durchh\u00e4ngendes Kabel?', ok: [T`$y = a\cosh\frac{x}{a}$ (Kettenlinie)`, 'Erg\u00e4nzung Woche 9.'],
    falsch: [['Parabel', 'Nur bei gleichm\u00e4ssig horizontal verteilter Last (H\u00e4ngebr\u00fccke).'], ['Kreisbogen', 'Kein Kreisbogen.'], [T`$y = a\sinh\frac xa$`, 'Ungerade, h\u00e4ngt nicht symmetrisch durch.']], h: 'Erg\u00e4nzung Woche 9.', z: 'Hyperbelfunktion, gerade.'}
];
GEN.h_begriff = () => ausListe('hyp', HYPB);

// ---------- Reihen (Woche 11) ----------
B.rgeo = ({a, qz, qn, k0}) => {
  const q = qz / qn, ok = Math.abs(q) < 1 ? a * q ** k0 / (1 - q) : 'div';
  const o = (w, warum) => (w === 'div' ? {text: 'divergent', wert: 'div', warum} : zo(w, warum));
  const qT = qz < 0 ? T`\left(-\frac{${-qz}}{${qn}}\right)` : qn === 1 ? String(qz) : T`\left(\frac{${qz}}{${qn}}\right)`;
  return sc('reihe', {frage: T`Wie gross ist $\displaystyle\sum_{k=${k0}}^{\infty} ${a === 1 ? '' : a + '\\cdot '}${qT}^{k}$?`,
    ok: o(ok, Math.abs(q) < 1 ? T`Geometrische Reihe: erstes Glied $${zahl(a * q ** k0)}$ geteilt durch $1 - q$.` : '$\\lvert q\\rvert \\ge 1$: Die Summanden gehen nicht gegen null.'),
    falsch: [o(Math.abs(q) < 1 ? a / (1 - q) : a / (1 - q), k0 ? 'Erstes Glied ist $aq^{k_0}$, nicht $a$: Die Summe beginnt nicht bei $k = 0$.' : 'Formel gilt nur f\u00fcr $\\lvert q\\rvert < 1$.'),
      o(Math.abs(q) < 1 ? a / (1 + q) : a * q / (1 - q), 'Vorzeichen im Nenner: $1 - q$.'), o(Math.abs(q) < 1 ? 'div' : a / (1 + q), Math.abs(q) < 1 ? 'F\u00fcr $\\lvert q\\rvert < 1$ konvergiert die geometrische Reihe.' : 'Formel gilt nur f\u00fcr $\\lvert q\\rvert < 1$.'),
      o(a * q ** (k0 + 1) / (1 - q), 'Ein Glied zu wenig: Start bei $k_0$, nicht bei $k_0 + 1$.')],
    hinweis: T`Folie Woche 11: $\sum_{k=0}^\infty q^k = \frac{1}{1 - q}$ f\u00fcr $\lvert q\rvert < 1$. Beginnt die Summe sp\u00e4ter, $q^{k_0}$ ausklammern.`,
    zw: T`$q = ${zahl(q)}$, erstes Glied $${zahl(a * q ** k0)}$`,
    weg: [T`$q = ${zahl(q)}$, ${Math.abs(q) < 1 ? 'konvergent' : 'divergent'}.`, Math.abs(q) < 1 ? T`$S = \frac{${zahl(a * q ** k0)}}{1 - (${zahl(q)})} = ${zahl(ok)}$.` : 'Keine Summe.'],
    chk: {orakel: 'reihe', a, q, k0}, min: 2});
};
GEN.r_geo = () => { const [qz, qn] = pick([[1, 2], [1, 3], [-1, 2], [2, 3], [3, 4], [-1, 3], [3, 2], [-2, 1]]); return B.rgeo({a: pick([1, 2, 3, 5]), qz, qn, k0: pick([0, 1, 2])}); };

const QUOT = {
  potexp: ({m, c}) => ({ak: dv(pw('k', m), pw(c, 'k')), L: 1 / c, py: `k**${m}/${c}**k`}),
  expfak: ({c}) => ({ak: T`\frac{${c}^k}{k!}`, L: 0, py: `${c}**k/factorial(k)`}),
  fakpot: () => ({ak: T`\frac{k!}{k^k}`, L: 1 / Math.E, py: 'factorial(k)/k**k'}),
  potfak: ({c}) => ({ak: T`\frac{k!}{${c}^k}`, L: Infinity, py: `factorial(k)/${c}**k`})
};
B.rquot = (art, par) => {
  const d = QUOT[art](par), urteil = d.L < 1 ? 'konvergent' : d.L > 1 ? 'divergent' : 'keine Aussage';
  const akT = typeof d.ak === 'string' ? d.ak : tex(d.ak);
  const o = (L, u, warum) => ({text: T`$L = ${L === Infinity ? '\\infty' : zahl(L)}$, ${u}`, wert: [L === Infinity ? 'inf' : r6(L), u], warum});
  return sc('reihe', {frage: T`Quotientenkriterium f\u00fcr $\displaystyle\sum_{k=1}^\infty a_k$ mit $a_k = ${akT}$: Wie gross ist $L = \lim\limits_{k\to\infty}\left\lvert\frac{a_{k+1}}{a_k}\right\rvert$, und was folgt?`,
    ok: o(d.L, urteil, '$L < 1$ konvergent, $L > 1$ divergent, $L = 1$ keine Aussage.'),
    falsch: [o(d.L, d.L < 1 ? 'divergent' : 'konvergent', 'Kriterium umgekehrt angewendet.'), o(d.L === Infinity ? 0 : d.L === 0 ? Infinity : 1 / d.L, d.L === Infinity ? 'konvergent' : d.L === 0 ? 'divergent' : (1 / d.L < 1 ? 'konvergent' : 'divergent'), 'Kehrwert: $\\frac{a_{k+1}}{a_k}$, nicht $\\frac{a_k}{a_{k+1}}$.'),
      o(1, 'keine Aussage', 'Der Grenzwert ist nicht 1, der Faktor mit $k$ allein geht zwar gegen 1, der Rest nicht.'), o(d.L, 'konvergent gegen $L$', 'Das Kriterium sagt nur ob, nicht wogegen die Reihe konvergiert.')],
    hinweis: 'Folie Woche 11, Quotientenkriterium: $\\frac{a_{k+1}}{a_k}$ vereinfachen, $k!$ k\u00fcrzt sich zu Faktoren.',
    zw: T`$\frac{a_{k+1}}{a_k}$ aufschreiben und k\u00fcrzen.`,
    weg: [T`$L = ${d.L === Infinity ? '\\infty' : zahl(d.L)}$.`, T`Also ${urteil}.`],
    chk: {orakel: 'quot', a: d.py}, min: 3, pkt: 2});
};
GEN.r_quot = () => { const art = pick(Object.keys(QUOT)); return B.rquot(art, {m: pick([1, 2, 3]), c: pick([2, 3, 5])}); };

// Leibniz (Woche 11): Fehler einer alternierenden Reihe
B.rleib = ({p, n}) => {
  const g = k => 1 / k ** p, ok = g(n + 1);
  const akT = p === 1 ? '\\frac{1}{k}' : T`\frac{1}{k^${p}}`;
  return sc('reihe', {frage: T`Die Reihe $\displaystyle\sum_{k=1}^\infty (-1)^{k+1}${akT}$ wird nach $${n}$ Gliedern abgebrochen. Welche Fehlerschranke liefert das Leibnizkriterium?`,
    ok: zo(ok, 'Bei einer alternierenden Reihe mit fallenden Betr\u00e4gen ist der Fehler h\u00f6chstens das erste weggelassene Glied.', 4),
    falsch: [zo(g(n), 'Das ist das letzte berechnete Glied, nicht das erste weggelassene.', 4), zo(g(n + 2), 'Ein Glied zu weit gez\u00e4hlt.', 4), zo(2 * ok, 'Kein Faktor 2: Die Schranke ist das Glied selbst.', 4)],
    hinweis: 'Folie Woche 11, Leibnizkriterium: $\\lvert s - s_n\\rvert \\le \\lvert a_{n+1}\\rvert$.',
    zw: T`$\lvert a_{${n + 1}}\rvert$`,
    weg: [T`Erstes weggelassenes Glied: $k = ${n + 1}$.`, T`$\lvert a_{${n + 1}}\rvert = \frac{1}{${n + 1}${p === 1 ? '' : '^' + p}} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'leib', a: `1/k**${p}`, n}, min: 2});
};
GEN.r_leib = () => B.rleib({p: pick([1, 2, 3]), n: pick([3, 4, 5, 9, 10])});

const REIHEB = [
  {f: 'Welche Reihe konvergiert?', ok: [T`$\sum\frac{1}{k^2}$`, 'Potenzverhalten $k^{-p}$ mit $p > 1$ (Woche 11).'],
    falsch: [[T`$\sum\frac{1}{k}$`, 'Harmonische Reihe divergiert, obwohl $\\frac1k \\to 0$.'], [T`$\sum\frac{1}{\sqrt k}$`, '$p = \\frac12 \\le 1$: divergent.'], [T`$\sum\frac{k}{k + 1}$`, 'Summanden gehen gegen 1, nicht gegen 0.']], h: 'Folie Woche 11, abfallendes Potenzverhalten.', z: '$p > 1$?'},
  {f: T`Was sagt das Leibnizkriterium?`, ok: [T`Alternierende Reihe mit monoton fallenden $\lvert a_k\rvert \to 0$ konvergiert`, 'Darum konvergiert $\\sum\\frac{(-1)^k}{k}$ (Woche 11).'],
    falsch: [['Jede alternierende Reihe konvergiert', '$\\sum(-1)^k$ divergiert.'], [T`Aus $a_k \to 0$ folgt Konvergenz`, 'Harmonische Reihe als Gegenbeispiel.'], [T`$\sum a_k$ konvergiert, wenn $\frac{a_{k+1}}{a_k} \to 1$`, 'Bei $L = 1$ gibt das Quotientenkriterium keine Aussage.']], h: 'Woche 11, alternierende Reihen.', z: 'Drei Bedingungen.'},
  {f: T`$a_k \to 0$ ist f\u00fcr die Konvergenz von $\sum a_k$?`, ok: ['notwendig, aber nicht hinreichend', 'Nullfolgenkriterium: Gilt es nicht, divergiert die Reihe. Gilt es, ist noch nichts entschieden.'],
    falsch: [['hinreichend', 'Harmonische Reihe.'], ['weder notwendig noch hinreichend', 'Notwendig ist es.'], ['notwendig und hinreichend', 'Harmonische Reihe.']], h: 'Nullfolgenkriterium.', z: '$\\sum\\frac1k$.'}
];
GEN.r_begriff = () => ausListe('reihe', REIHEB);

// ---------- Taylor-Polynome (Woche 13 bis 15) ----------
const TAY = {
  sqrt: ({x0}) => { const w = Math.sqrt(x0); return {f: F('sqrt', X), x0, c: [w, 1 / (2 * w), -1 / (8 * w ** 3)]}; },
  exp: ({a}) => ({f: ex(a), x0: 0, c: [1, a, a * a / 2]}),
  ln: () => ({f: F('ln', X), x0: 1, c: [0, 1, -0.5]}),
  geo: ({a}) => ({f: dv(1, add(1, mul(-a, X))), x0: 0, c: [1, a, a * a]}),
  cos: ({a}) => ({f: cosT(a), x0: 0, c: [1, 0, -a * a / 2]}),
  wurz1: ({a}) => ({f: F('sqrt', add(1, mul(a, X))), x0: 0, c: [1, a / 2, -a * a / 8]})
};
const tPoly = (c, x0) => { const h = x0 ? add(X, -x0) : X; return vereinf(add(r6(c[0]), mul(r6(c[1]), h), mul(r6(c[2]), pw(h, 2)))); };
B.tpoly = (art, par) => {
  const d = TAY[art](par), c = d.c;
  const o = (cc, warum) => ({text: T`$T_2(x) = ${tex(tPoly(cc, d.x0))}$`, wert: cc.map(r6), warum});
  return sc('taylor', {frage: T`Wie lautet das Taylor-Polynom vom Grad 2 von $f(x) = ${tex(d.f)}$ um $x_0 = ${d.x0}$?`,
    ok: o(c, '$T_2(x) = f(x_0) + f\'(x_0)(x - x_0) + \\frac{f\'\'(x_0)}{2!}(x - x_0)^2$.'),
    falsch: [o([c[0], c[1], 2 * c[2]], 'Durch $2!$ teilen vergessen.'), o([c[0], c[1], -c[2]], 'Vorzeichen der zweiten Ableitung.'), o([c[0], -c[1], c[2]], 'Vorzeichen der ersten Ableitung.'), o([c[0], c[1], c[2] / 2], 'Zweimal durch 2 geteilt.')],
    hinweis: T`Folie Woche 13: $T_n(x) = \sum_{k=0}^{n}\frac{f^{(k)}(x_0)}{k!}(x - x_0)^k$.`,
    zw: T`$f(${d.x0}) = ${zahl(c[0])}$, $f'(${d.x0}) = ${zahl(c[1])}$, $f''(${d.x0}) = ${zahl(2 * c[2])}$`,
    weg: [T`$f(${d.x0}) = ${zahl(c[0])}$, $f'(${d.x0}) = ${zahl(c[1])}$, $f''(${d.x0}) = ${zahl(2 * c[2])}$.`, T`$T_2(x) = ${tex(tPoly(c, d.x0))}$.`],
    chk: {orakel: 'taylor', f: py(d.f), x0: d.x0}, min: 3, pkt: 2});
};
GEN.t_poly = () => { const art = pick(Object.keys(TAY)); return B.tpoly(art, {x0: pick([1, 4, 9]), a: pick([2, 3, -1, -2])}); };

B.tnaeh = ({x0, h}) => {
  const c = TAY.sqrt({x0}).c, x1 = x0 + h, ok = c[0] + c[1] * h + c[2] * h * h;
  return sc('taylor', {frage: T`N\u00e4here $\sqrt{${zahl(x1)}}$ mit dem Taylor-Polynom vom Grad 2 von $\sqrt x$ um $x_0 = ${x0}$.`,
    ok: zo(ok, 'Taylor-Polynom an der Stelle einsetzen.', 7),
    falsch: [zo(c[0] + c[1] * h, 'Das ist nur $T_1$, die Tangente.', 7), zo(c[0] + c[1] * h - 2 * c[2] * h * h, 'Vorzeichen des quadratischen Terms und Faktor $2!$ vergessen.', 7), zo(c[0] + c[1] * h + 2 * c[2] * h * h, 'Durch $2!$ teilen vergessen.', 7)],
    hinweis: T`$T_2(x) = \sqrt{x_0} + \frac{1}{2\sqrt{x_0}}(x - x_0) - \frac{1}{8x_0^{3/2}}(x - x_0)^2$.`,
    zw: T`$x - x_0 = ${zahl(h)}$`,
    weg: [T`$T_2(${zahl(x1)}) = ${zahl(c[0])} + ${zahl(c[1], 6)}\cdot${zahl(h)} ${c[2] < 0 ? '-' : '+'} ${zahl(Math.abs(c[2]), 6)}\cdot${zahl(h * h)}$.`, T`$T_2 = ${zahl(ok, 7)}$, exakt $${zahl(Math.sqrt(x1), 7)}$.`],
    chk: {orakel: 'taylorwert', f: 'sqrt(x)', x0, x1}, tol: 1e-6, min: 3, pkt: 2});
};
GEN.t_naeh = () => B.tnaeh({x0: pick([4, 9, 16, 25, 100]), h: pick([0.1, 0.2, -0.1, 0.5, 1])});

B.trest = ({fn, n, x}) => {
  const fak = k => (k <= 1 ? 1 : k * fak(k - 1));
  const ok = x ** (n + 1) / fak(n + 1);
  return sc('taylor', {frage: T`$T_${n}$ ist das Taylor-Polynom von $${'\\' + fn} x$ um $x_0 = 0$. Welche Schranke f\u00fcr $\lvert R_${n}(${x})\rvert$ liefert die Restgliedformel von Lagrange?`,
    ok: zo(ok, T`Alle Ableitungen von $${'\\' + fn}$ sind betragsm\u00e4ssig h\u00f6chstens 1: $\lvert R_n\rvert \le \frac{\lvert x\rvert^{n+1}}{(n+1)!}$.`, 3),
    falsch: [zo(x ** n / fak(n), 'Exponent und Fakult\u00e4t m\u00fcssen $n + 1$ sein.', 3), zo(x ** (n + 1) / (n + 1), 'Fakult\u00e4t vergessen.', 3), zo(x ** (n + 2) / fak(n + 2), 'Eine Ordnung zu hoch.', 3)],
    hinweis: T`Folie Woche 15: $R_n(x) = \frac{f^{(n+1)}(\tilde x)}{(n+1)!}(x - x_0)^{n+1}$ mit $\tilde x$ zwischen $x_0$ und $x$.`,
    zw: T`$\lvert f^{(${n + 1})}(\tilde x)\rvert \le 1$`,
    weg: [T`$\lvert R_${n}(${x})\rvert \le \frac{${x}^{${n + 1}}}{${n + 1}!}$.`, T`$= ${zahl(ok, 3)}$.`],
    chk: {orakel: 'rest', fn, n, x}, min: 2});
};
GEN.t_rest = () => B.trest({fn: pick(['sin', 'cos']), n: pick([2, 3, 4]), x: pick([0.5, 1, 2])});

// Taylorreihe (Woche 14): Konvergenzintervall mit dem Quotientenkriterium
B.tkonv = ({c, x0, m}) => {
  const lo = x0 - c, hi = x0 + c;
  const hT = x0 > 0 ? T`(x - ${x0})` : T`(x + ${-x0})`;
  const akT = T`\frac{${hT}^k}{${m === 0 ? '' : m === 1 ? 'k\\cdot ' : 'k^' + m + '\\cdot '}${c}^k}`;
  const o = (a, b, warum) => ({text: T`$${zahl(a)} < x < ${zahl(b)}$`, wert: [r6(a), r6(b)], warum});
  return sc('taylor', {frage: T`F\u00fcr welche $x$ konvergiert die Reihe $\displaystyle\sum_{k=1}^\infty ${akT}$ sicher (Quotientenkriterium, ohne Randpunkte)?`,
    ok: o(lo, hi, T`$\left\lvert\frac{a_{k+1}}{a_k}\right\rvert \to \frac{\lvert x - x_0\rvert}{${c}} < 1$, also $\lvert x - x_0\rvert < ${c}$.`),
    falsch: [o(x0 - 1 / c, x0 + 1 / c, T`Kehrwert: Der Radius ist $${c}$, nicht $\frac{1}{${c}}$.`), o(-c, c, 'Mittelpunkt vergessen: Das Intervall liegt um $x_0$, nicht um 0.'), o(x0, hi, 'Betrag vergessen: auch links von $x_0$ konvergiert die Reihe.')],
    hinweis: 'Folie Woche 14: Quotientenkriterium auf die Glieder anwenden, der Grenzwert enth\u00e4lt $\\lvert x - x_0\\rvert$; kleiner 1 setzen.',
    zw: T`$\frac{\lvert x - x_0\rvert}{${c}} < 1$`,
    weg: [T`Quotient $\frac{\lvert x - x_0\rvert}{${c}}${m ? T`\cdot\left(\frac{k}{k + 1}\right)^${m === 1 ? '' : m}` : ''} \to \frac{\lvert x - x_0\rvert}{${c}}$.`, T`$\lvert ${hT.slice(1, -1)}\rvert < ${c}$: $${lo} < x < ${hi}$.`],
    chk: {orakel: 'konvint', a: `1/(k**${m}*${c}**k)`, x0}, min: 3, pkt: 2});
};
GEN.t_konv = () => B.tkonv({c: pick([2, 3, 4, 5]), x0: pick([1, 2, 3, -1, -2]), m: pick([0, 1, 2])});

const TAYB = [
  {f: T`Was ist $T_1$, das Taylor-Polynom vom Grad 1?`, ok: ['die Tangente an der Stelle $x_0$', 'Folie Woche 13.'],
    falsch: [['die Sekante durch zwei Punkte', 'Die Sekante braucht zwei Punkte, $T_1$ nur $f(x_0)$ und $f\'(x_0)$.'], ['die Schmiegeparabel', 'Das ist $T_2$.'], ['die Normale', 'Steht senkrecht zur Tangente.']], h: 'Woche 13.', z: 'Gleicher Wert und gleiche Steigung.'},
  {f: T`Taylor-Reihe von $e^x$ um 0?`, ok: [T`$\sum_{k=0}^\infty\frac{x^k}{k!}$`, 'Alle Ableitungen sind $e^0 = 1$.'],
    falsch: [[T`$\sum_{k=0}^\infty x^k$`, 'Das ist $\\frac{1}{1 - x}$.'], [T`$\sum_{k=0}^\infty\frac{(-1)^kx^{2k+1}}{(2k+1)!}$`, 'Das ist $\\sin x$.'], [T`$\sum_{k=1}^\infty\frac{x^k}{k}$`, 'Das ist $-\\ln(1 - x)$.']], h: 'Woche 14.', z: '$f^{(k)}(0) = 1$.'},
  {f: T`Welche Formel verbindet $e^{ix}$ mit $\cos$ und $\sin$?`, ok: [T`$e^{ix} = \cos x + i\sin x$`, 'Formel von Euler, Woche 14, aus den Taylor-Reihen.'],
    falsch: [[T`$e^{ix} = \cos x - i\sin x$`, 'Das ist $e^{-ix}$.'], [T`$e^{ix} = \cosh x + i\sinh x$`, 'Hyperbelfunktionen geh\u00f6ren zu $e^x$.'], [T`$e^{ix} = i\cos x + \sin x$`, 'Real- und Imagin\u00e4rteil vertauscht.']], h: 'Woche 14.', z: 'Gerade Potenzen reell.'}
];
GEN.t_begriff = () => ausListe('taylor', TAYB);

// ======================= AN 3 =======================
// ---------- Fourier-Approximation (Woche 1 bis 4) ----------
// 2pi-periodische Signale; Koeffizienten nach Formelblatt: a0 = 1/(2pi) int v, ak = 1/pi int v cos(kt), bk = 1/pi int v sin(kt)
const odd = k => k % 2 === 1;
const SIG = {
  rechteck: A => ({txt: T`$v(t) = ${A}$ f\u00fcr $0 < t < \pi$, $v(t) = -${A}$ f\u00fcr $\pi < t < 2\pi$`, a0: 0, a: () => 0, b: k => (odd(k) ? 4 * A / (k * PI) : 0), e: 2 * PI * A * A, sym: 'ungerade'}),
  puls: A => ({txt: T`$v(t) = ${A}$ f\u00fcr $\lvert t\rvert < \frac\pi2$, $v(t) = 0$ f\u00fcr $\frac\pi2 < \lvert t\rvert \le \pi$`, a0: A / 2, a: k => 2 * A / (k * PI) * Math.sin(k * PI / 2), b: () => 0, e: PI * A * A, sym: 'gerade'}),
  saege: A => ({txt: T`$v(t) = ${A === 1 ? '' : A}t$ f\u00fcr $0 < t < 2\pi$`, a0: A * PI, a: () => 0, b: k => -2 * A / k, e: 8 * PI ** 3 * A * A / 3, sym: 'keine'}),
  dreieck: A => ({txt: T`$v(t) = ${A === 1 ? '' : A}\lvert t\rvert$ f\u00fcr $-\pi \le t \le \pi$`, a0: A * PI / 2, a: k => (odd(k) ? -4 * A / (PI * k * k) : 0), b: () => 0, e: 2 * PI ** 3 * A * A / 3, sym: 'gerade'}),
  halbsinus: A => ({txt: T`$v(t) = ${A === 1 ? '' : A}\sin t$ f\u00fcr $0 \le t \le \pi$, $v(t) = 0$ f\u00fcr $\pi < t < 2\pi$`, a0: A / PI, a: k => (k === 1 ? 0 : odd(k) ? 0 : -2 * A / (PI * (k * k - 1))), b: k => (k === 1 ? A / 2 : 0), e: PI * A * A / 2, sym: 'keine'})
};
const sigZufall = () => { const art = pick(Object.keys(SIG)); return {art, A: art === 'saege' || art === 'dreieck' || art === 'halbsinus' ? pick([1, 2]) : pick([1, 2, 3, 4])}; };
B.fokoeff = ({art, A, k}, fig) => {
  const s = SIG[art](A), ak = s.a(k), bk = s.b(k);
  const o = (a0, a, b, warum) => ({text: T`$a_0^* = ${zahl(a0)}$, $a_${k}^* = ${zahl(a)}$, $b_${k}^* = ${zahl(b)}$`, wert: [r6(a0), r6(a), r6(b)], warum});
  return sc('four', {fig: fig ? '' : s.txt + ', $2\\pi$-periodisch fortgesetzt.',
    frage: T`Wie gross sind $a_0^*$, $a_${k}^*$ und $b_${k}^*$?`,
    ok: o(s.a0, ak, bk, `Formelblatt mit $T = 2\\pi$. Symmetrie: ${s.sym === 'gerade' ? 'gerade, also alle $b_k^* = 0$' : s.sym === 'ungerade' ? 'ungerade, also $a_0^* = a_k^* = 0$' : 'keine, beide Arten von Koeffizienten rechnen'}.`),
    falsch: [o(2 * s.a0, ak, bk, '$a_0^* = \\frac{1}{2\\pi}\\int v\\,dt$ ist der Mittelwert, nicht $\\frac1\\pi\\int v\\,dt$.'), o(s.a0, bk, ak, '$a_k^*$ geh\u00f6rt zu $\\cos$, $b_k^*$ zu $\\sin$.'),
      o(s.a0, ak / 2, bk / 2, 'Vorfaktor ist $\\frac1\\pi$, nicht $\\frac{1}{2\\pi}$.'), o(s.a0, -ak, -bk, 'Vorzeichenfehler bei der Stammfunktion.'), o(s.a0, ak ? 0 : bk, bk ? 0 : -ak, 'Symmetrie falsch beurteilt.')],
    hinweis: T`Formelblatt: $a_0^* = \frac{1}{T}\int_0^T v\,dt$, $a_k^* = \frac2T\int_0^T v\cos(k\omega_0t)\,dt$, $b_k^* = \frac2T\int_0^T v\sin(k\omega_0t)\,dt$. Zuerst Symmetrie pr\u00fcfen.`,
    zw: T`Symmetrie: ${s.sym}.`,
    weg: [T`$a_0^* = ${zahl(s.a0)}$ (Mittelwert).`, T`$a_${k}^* = ${zahl(ak)}$, $b_${k}^* = ${zahl(bk)}$.`],
    chk: {orakel: 'fourier', sig: art, A, k}, min: 4, pkt: 2});
};
GEN.fo_koeff = () => Object.assign(sigZufall(), {k: pick([1, 2, 3])}) && B.fokoeff(Object.assign(sigZufall(), {k: pick([1, 2, 3])}));

B.foenergie = ({art, A, n}, fig) => {
  const s = SIG[art](A);
  let un2 = 2 * PI * s.a0 * s.a0;
  for (let k = 1; k <= n; k++) un2 += PI * (s.a(k) ** 2 + s.b(k) ** 2);
  const ok = Math.sqrt(s.e - un2);
  return sc('four', {fig: fig ? '' : s.txt + ', $2\\pi$-periodisch fortgesetzt.',
    frage: T`Wie gross ist der Approximationsfehler $\lVert v - u_${n}^*\rVert$ (Norm \u00fcber eine Periode)?`,
    ok: zo(ok, 'Bessel: $\\lVert v - u_n^*\\rVert^2 = \\lVert v\\rVert^2 - \\lVert u_n^*\\rVert^2$, am Schluss die Wurzel.'),
    falsch: [zo(s.e - un2, 'Das ist $\\lVert v - u_n^*\\rVert^2$, die Wurzel fehlt.'),
      zo(Math.sqrt(Math.max(s.e - un2 / 2, 0)), T`$\lVert u_n^*\rVert^2 = T\left((a_0^*)^2 + \sum\frac{(a_k^*)^2 + (b_k^*)^2}{2}\right)$, Faktor falsch.`), zo(Math.sqrt(un2), 'Das ist $\\lVert u_n^*\\rVert$.'), zo(Math.sqrt(s.e), 'Das ist $\\lVert v\\rVert$.')],
    hinweis: T`Formelblatt, Bessel: $\lVert v - u_n^*\rVert^2 = \lVert v\rVert^2 - T\left((a_0^*)^2 + \sum_{k=1}^n\frac{(a_k^*)^2 + (b_k^*)^2}{2}\right)$.`,
    zw: T`$\lVert v\rVert^2 = \int_0^{2\pi}v^2\,dt = ${zahl(s.e)}$, $\lVert u_${n}^*\rVert^2 = ${zahl(un2)}$`,
    weg: [T`$\lVert v\rVert^2 = ${zahl(s.e)}$, $\lVert u_${n}^*\rVert^2 = ${zahl(un2)}$.`, T`$\lVert v - u_${n}^*\rVert = \sqrt{${zahl(s.e - un2)}} = ${zahl(ok)}$.`],
    chk: {orakel: 'bessel', sig: art, A, n}, min: 4, pkt: 2});
};
GEN.fo_energie = () => B.foenergie(Object.assign(sigZufall(), {n: pick([1, 2, 3])}));

B.foampl = ({a, b, k}) => {
  const A = Math.hypot(a, b), phi = Math.atan2(-b, a) * 180 / PI, c = [a / 2, -b / 2];
  const o = (AA, pp, warum) => ({text: T`$A_${k}^* = ${zahl(AA)}$, $\varphi_${k}^* = ${zahl(pp)}^\circ$`, wert: [r6(AA), r6(pp)], warum});
  return sc('four', {frage: T`Ein Signal enth\u00e4lt $${tex(add(mul(a, cosT(k, TT)), mul(b, sinT(k, TT))))}$. Amplitude und Phase in der Darstellung $A_${k}^*\cos(${k}t + \varphi_${k}^*)$?`,
    ok: o(A, phi, T`$A_k^* = \sqrt{(a_k^*)^2 + (b_k^*)^2}$, $\varphi_k^* = \arg(a_k^* - i\,b_k^*) = \arg(c_k^*)$.`),
    falsch: [o(A, -phi, T`$\arg(a_k^* + i\,b_k^*)$ gibt das falsche Vorzeichen: $\cos(x + \varphi) = \cos x\cos\varphi - \sin x\sin\varphi$.`), o(A / 2, phi, T`$A_k^* = 2\lvert c_k^*\rvert$, nicht $\lvert c_k^*\rvert$.`),
      o(Math.abs(a) + Math.abs(b), phi, 'Amplituden addieren sich nicht linear.'), o(A, Math.atan(-b / a) * 180 / PI, 'Arkustangens ohne Quadrantenkorrektur.')],
    hinweis: 'Folie Woche 4, Amplituden- und Phasendarstellung, Umrechnungsformeln auf dem Formelblatt.',
    zw: T`$c_${k}^* = \frac12(a_${k}^* - i\,b_${k}^*) = ${zahl(c[0])} ${c[1] < 0 ? '-' : '+'} ${zahl(Math.abs(c[1]))}i$`,
    weg: [T`$A_${k}^* = \sqrt{${a * a} + ${b * b}} = ${zahl(A)}$.`, T`$\varphi_${k}^* = \arg(${a} ${-b < 0 ? '-' : '+'} ${Math.abs(b)}i) = ${zahl(phi)}^\circ$.`],
    chk: {orakel: 'ampl', a, b, k}, min: 3, pkt: 2});
};
GEN.fo_ampl = () => { const a = pick([1, -1, 2, -3, 3, 0.5]), b = pick([1, -1, 2, -2, 3, 4]); if (Math.abs(a) === Math.abs(b) && a * b > 0) return null; return B.foampl({a, b, k: pick([1, 2, 3, 5])}); };

B.fokompl = ({art, A, k}) => {
  const s = SIG[art](A), ak = s.a(k), bk = s.b(k), re = ak / 2, im = -bk / 2;
  const o = (r, i, warum) => ({text: T`$c_${k}^* = ${Math.abs(r) < 1e-12 ? (i < 0 ? '-' : '') : zahl(r) + (i < 0 ? ' - ' : ' + ')}${Math.abs(i) < 1e-12 ? '' : zahl(Math.abs(i)) + 'i'}$`.replace(/ [-+] \$$/, '$'), wert: [r6(r), r6(i)], warum});
  return sc('four', {fig: s.txt + ', $2\\pi$-periodisch fortgesetzt.', frage: T`Wie gross ist der komplexe Fourier-Koeffizient $c_${k}^*$?`,
    ok: o(re, im, T`$c_k^* = \frac12(a_k^* - i\,b_k^*)$ mit $a_${k}^* = ${zahl(ak)}$, $b_${k}^* = ${zahl(bk)}$.`),
    falsch: [o(re, -im, T`Vorzeichen: $c_k^* = \frac12(a_k^* - i\,b_k^*)$, die Variante mit Plus geh\u00f6rt zu $c_{-k}^*$.`), o(ak, -bk, 'Faktor $\\frac12$ vergessen.'), o(im, re, 'Real- und Imagin\u00e4rteil vertauscht.'), o(-re, im, 'Vorzeichen des Realteils.')],
    hinweis: T`Formelblatt: $c_k^* = \frac1T\int_0^T v\,e^{-ik\omega_0t}\,dt = \frac12(a_k^* - i\,b_k^*)$.`,
    zw: T`$a_${k}^* = ${zahl(ak)}$, $b_${k}^* = ${zahl(bk)}$`,
    weg: [T`$a_${k}^* = ${zahl(ak)}$, $b_${k}^* = ${zahl(bk)}$.`, T`$c_${k}^* = ${zahl(re)} ${im < 0 ? '-' : '+'} ${zahl(Math.abs(im))}i$.`],
    chk: {orakel: 'komplex', sig: art, A, k}, min: 3, pkt: 2});
};
GEN.fo_kompl = () => { const s = sigZufall(), k = pick([1, 2, 3]); const S = SIG[s.art](s.A); if (Math.abs(S.a(k)) + Math.abs(S.b(k)) < 1e-9) return null; return B.fokompl(Object.assign(s, {k})); };

const FOURB = [
  {f: T`$v(t)$ ist gerade. Welche Koeffizienten verschwinden?`, ok: [T`alle $b_k^*$`, '$v\\sin(kt)$ ist ungerade, das Integral \u00fcber eine symmetrische Periode null (Woche 2).'],
    falsch: [[T`alle $a_k^*$`, 'Das gilt f\u00fcr ungerade Funktionen.'], [T`$a_0^*$`, 'Der Mittelwert einer geraden Funktion kann beliebig sein.'], ['keine', 'Gerade Funktionen haben keinen Sinusanteil.']], h: 'Folie Woche 2, gerade und ungerade Signale.', z: 'Gerade mal ungerade ist ungerade.'},
  {f: 'Was beschreibt das Gibbs-Ph\u00e4nomen?', ok: ['rund 9 % \u00dcberschwingen an Spr\u00fcngen, das nicht verschwindet', 'Folie Woche 2: Es wandert n\u00e4her an die Sprungstelle, bleibt aber gleich hoch.'],
    falsch: [['dass die Fourier-Reihe an Sprungstellen divergiert und keinen Wert hat', 'An der Sprungstelle konvergiert sie gegen den Mittelwert von links und rechts.'], ['dass hohe Harmonische die Energie dominieren', 'Die Koeffizienten fallen ab.'], ['dass nur ungerade Harmonische vorkommen', 'Das ist eine Symmetrieeigenschaft.']], h: 'Woche 2, Rechteckschwingung.', z: 'Sprungstelle.'},
  {f: 'Was sagt die Parsevalsche Gleichung?', ok: [T`$\lVert v\rVert^2 = T\left((a_0^*)^2 + \sum\frac{(a_k^*)^2 + (b_k^*)^2}{2}\right)$`, 'Energie im Zeitbereich gleich Energie im Frequenzbereich (Woche 3).'],
    falsch: [[T`$\lVert v\rVert = \sum\lvert c_k^*\rvert$`, 'Es sind Quadrate, und es fehlt der Faktor $T$.'], [T`$a_0^* = \lVert v\rVert$`, '$a_0^*$ ist der Mittelwert.'], [T`$\lVert v - u_n^*\rVert = 0$ f\u00fcr jedes $n$`, 'Nur im Grenzwert $n\\to\\infty$.']], h: 'Woche 3, Pythagoras und Energie.', z: 'Orthogonale Basis.'}
];
GEN.fo_begriff = () => ausListe('four', FOURB);

// ---------- Laplace-Transformation (Woche 4 bis 6) ----------
const PTS = [3, 4, 6];
const LTERM = {
  pot: ({c, n}) => { const fak = [1, 1, 2, 6, 24, 120][n]; return {f: mul(c, pw(TT, n)), F: dv(c * fak, pw(SS, n + 1)), Ff: [[dv(c, pw(SS, n + 1)), T`$n! = ${fak}$ vergessen.`], [dv(c * fak, pw(SS, n)), 'Exponent im Nenner ist $n + 1$.']]}; },
  exp: ({c, a}) => ({f: mul(c, ex(a, TT)), F: dv(c, add(SS, -a)), Ff: [[dv(c, add(SS, a)), T`Vorzeichen: $e^{at}$ geh\u00f6rt zu $\frac{1}{s - a}$.`]]}),
  sin: ({c, w}) => ({f: mul(c, sinT(w, TT)), F: dv(c * w, add(pw(SS, 2), w * w)), Ff: [[dv(mul(c, SS), add(pw(SS, 2), w * w)), '$s$ im Z\u00e4hler geh\u00f6rt zu $\\cos$.'], [dv(c, add(pw(SS, 2), w * w)), T`Faktor $\omega = ${w}$ im Z\u00e4hler vergessen.`]]}),
  cos: ({c, w}) => ({f: mul(c, cosT(w, TT)), F: dv(mul(c, SS), add(pw(SS, 2), w * w)), Ff: [[dv(c * w, add(pw(SS, 2), w * w)), '$\\omega$ im Z\u00e4hler geh\u00f6rt zu $\\sin$.'], [dv(mul(c, SS), add(pw(SS, 2), w)), T`Im Nenner steht $\omega^2 = ${w * w}$.`]]}),
  dcos: ({c, a, w}) => ({f: mul(c, ex(-a, TT), cosT(w, TT)), F: dv(mul(c, add(SS, a)), add(pw(add(SS, a), 2), w * w)), Ff: [[dv(mul(c, add(SS, -a)), add(pw(add(SS, -a), 2), w * w)), T`D\u00e4mpfung $${tex(ex(-a, TT))}$ verschiebt nach $${tex(add(SS, a))}$.`], [dv(mul(c, SS), add(pw(add(SS, a), 2), w * w)), T`Der Z\u00e4hler verschiebt sich mit: $${tex(add(SS, a))}$.`]]})
};
B.lhin = (t1, p1, t2, p2) => {
  const A = LTERM[t1](p1), Bb = LTERM[t2](p2);
  const f = add(A.f, Bb.f), Fok = add(A.F, Bb.F);
  const falsch = [];
  for (const [e, w] of A.Ff) falsch.push(fo(add(e, Bb.F), SS, PTS, w, 'F(s) = '));
  for (const [e, w] of Bb.Ff) falsch.push(fo(add(A.F, e), SS, PTS, w, 'F(s) = '));
  falsch.push(fo(add(A.F, neg(Bb.F)), SS, PTS, 'Linearit\u00e4t: Vorzeichen \u00fcbernehmen.', 'F(s) = '));
  return sc('lap', {frage: T`Wie lautet die Laplace-Transformierte von $f(t) = ${tex(f)}$?`,
    ok: fo(Fok, SS, PTS, 'Linearit\u00e4t und Tabelle (Formelblatt).', 'F(s) = '), falsch,
    hinweis: 'Folie Woche 4: Linearit\u00e4t, dann jeden Term mit der Tabelle auf dem Formelblatt transformieren.',
    zw: T`$\mathcal L(${tex(A.f)}) = ${tex(A.F)}$`,
    weg: [T`$\mathcal L(${tex(A.f)}) = ${tex(A.F)}$, $\mathcal L(${tex(Bb.f)}) = ${tex(Bb.F)}$.`, T`$F(s) = ${tex(Fok)}$.`],
    chk: {orakel: 'laplace', f: py(f), pts: PTS}, min: 2});
};
GEN.l_hin = () => {
  const ks = mischen(Object.keys(LTERM)).slice(0, 2);
  const par = () => ({c: pick([2, 3, -4, 5, 7]), n: pick([1, 2, 3, 5]), a: pick([1, 2, -2]), w: pick([2, 3, 4, 6])});
  return B.lhin(ks[0], par(), ks[1], par());
};

B.lrueck = ({typ, al, be, p, q, a, w}) => {
  let F_, ok, falsch, nen, weg;
  if (typ === 'reell') {
    // (al s + be)/((s+p)(s+q)), p != q
    const A = (-al * p + be) / (q - p), Bk = (-al * q + be) / (p - q);
    nen = poly([p * q, p + q, 1], SS); F_ = dv(add(mul(al, SS), be), nen);
    ok = add(mul(r6(A), ex(-p, TT)), mul(r6(Bk), ex(-q, TT)));
    falsch = [[add(mul(r6(A), ex(p, TT)), mul(r6(Bk), ex(q, TT))), T`Pol bei $s = -${p}$ geh\u00f6rt zu $e^{-${p}t}$.`], [add(mul(r6(Bk), ex(-p, TT)), mul(r6(A), ex(-q, TT))), 'Residuen den falschen Polen zugeordnet.'], [add(mul(al, ex(-p, TT)), mul(be, ex(-q, TT))), 'Ohne Partialbruchzerlegung, Z\u00e4hlerkoeffizienten direkt \u00fcbernommen.']];
    weg = [T`$${tex(nen)} = (s + ${p})(s + ${q})$, PBZ: $\frac{${zahl(A)}}{s + ${p}} + \frac{${zahl(Bk)}}{s + ${q}}$.`, T`$f(t) = ${tex(ok)}$.`];
  } else {
    // (al s + be)/((s+a)^2 + w^2)
    const k2 = (be - al * a) / w;
    nen = poly([a * a + w * w, 2 * a, 1], SS); F_ = dv(add(mul(al, SS), be), nen);
    ok = mul(ex(-a, TT), add(mul(al, cosT(w, TT)), mul(r6(k2), sinT(w, TT))));
    falsch = [[mul(ex(-a, TT), add(mul(al, cosT(w, TT)), mul(r6(be / w), sinT(w, TT)))), T`Z\u00e4hler erst auf $s + ${a}$ umschreiben: $${al}(s + ${a}) + ${zahl(be - al * a)}$.`], [mul(ex(a, TT), add(mul(al, cosT(w, TT)), mul(r6(k2), sinT(w, TT)))), T`$(s + ${a})^2$ geh\u00f6rt zu $e^{-${a}t}$.`], [mul(ex(-a, TT), add(mul(al, cosT(w, TT)), mul(r6(k2 * w), sinT(w, TT)))), T`F\u00fcr $\sin$ fehlt der Faktor $\omega = ${w}$ im Z\u00e4hler, also durch $${w}$ teilen.`]];
    weg = [T`$${tex(nen)} = (s + ${a})^2 + ${w * w}$, Z\u00e4hler $${al}(s + ${a}) + ${zahl(be - al * a)}$.`, T`$f(t) = ${tex(ok)}$.`];
  }
  const PTt = [0.3, 0.8, 1.5];
  return sc('lap', {frage: T`Welche Funktion $f(t)$ hat die Laplace-Transformierte $F(s) = ${tex(F_)}$?`,
    ok: fo(ok, TT, PTt, typ === 'reell' ? 'Partialbruchzerlegung, dann $\\frac{1}{s + a} \\to e^{-at}$.' : 'Quadratisch erg\u00e4nzen, Z\u00e4hler anpassen, dann ged\u00e4mpfter $\\cos$ und $\\sin$.', 'f(t) = '),
    falsch: falsch.map(([e, w]) => fo(e, TT, PTt, w, 'f(t) = ')),
    hinweis: typ === 'reell' ? 'Folie Woche 5, Partialbruchzerlegung: Nenner faktorisieren, Koeffizienten mit der Zuhaltemethode.' : 'Folie Woche 5, quadratischer Term ohne Nullstelle: $(s + a)^2 + \\omega^2$.',
    zw: weg[0], weg,
    chk: {orakel: 'lrueck', z: [be, al], n: typ === 'reell' ? [p * q, p + q, 1] : [a * a + w * w, 2 * a, 1], pts: PTt, shift: 0}, min: 4, pkt: 2});
};
GEN.l_rueck = () => {
  if (zufall() < 0.5) { const p = pick([1, 2, 3, 4]), q = pick([2, 3, 5, 6]); if (p === q) return null; return B.lrueck({typ: 'reell', al: pick([1, 2, 6, 0]), be: pick([1, 4, -3, 8]), p, q}); }
  return B.lrueck({typ: 'komplex', al: pick([1, 3, 7, 0]), be: pick([1, 6, -2, 34]), a: pick([1, 2, 3, 5]), w: pick([2, 3, 4, 5])});
};

B.lversch = ({T0, typ, b, w}) => {
  const G = typ === 'exp' ? dv(1, add(SS, b)) : dv(SS, add(pw(SS, 2), w * w));
  const tS = add(TT, -T0);
  const g = v => (typ === 'exp' ? F('exp', mul(-b, v)) : F('cos', mul(w, v)));
  const ok = mul(F('eps', tS), g(tS));
  const PTt = [T0 - 0.5, T0 + 0.4, T0 + 1.3];
  return sc('lap', {frage: T`Welche Funktion hat die Laplace-Transformierte $F(s) = e^{-${T0 === 1 ? '' : T0}s}\cdot${tex(G)}$?`,
    ok: fo(ok, TT, PTt, T`Verschiebungssatz: $e^{-${T0}s}G(s)$ geh\u00f6rt zu $\varepsilon(t - ${T0})\,g(t - ${T0})$.`, 'f(t) = '),
    falsch: [fo(mul(F('eps', tS), g(TT)), TT, PTt, 'Nur eingeschaltet, aber $g$ nicht verschoben.', 'f(t) = '), fo(g(tS), TT, PTt, 'Ohne Heaviside-Funktion: Vor dem Einschaltzeitpunkt muss $f = 0$ sein.', 'f(t) = '),
      fo(mul(F('exp', mul(-T0, TT)), g(TT)), TT, PTt, T`$e^{-as}$ im Bildbereich ist eine Zeitverschiebung, keine D\u00e4mpfung $e^{-at}$.`, 'f(t) = ')],
    hinweis: T`Folie Woche 6, Verschiebungssatz: $\mathcal L(\varepsilon(t - a)\,g(t - a)) = e^{-as}\,\mathcal L(g)$.`,
    zw: T`$g(t) = ${tex(g(TT))}$`,
    weg: [T`$\mathcal L^{-1}\left(${tex(G)}\right) = ${tex(g(TT))}$.`, T`$f(t) = ${tex(ok)}$.`],
    chk: {orakel: 'lrueck', z: typ === 'exp' ? [1] : [0, 1], n: typ === 'exp' ? [b, 1] : [w * w, 0, 1], pts: PTt, shift: T0}, min: 3, pkt: 2});
};
GEN.l_versch = () => B.lversch({T0: pick([1, 2, 3, 4]), typ: pick(['exp', 'cos']), b: pick([1, 2, 3]), w: pick([2, 3, 5])});

const LAPB = [
  {f: T`Wie ist die Laplace-Transformation definiert?`, ok: [T`$F(s) = \int_0^\infty f(t)\,e^{-st}\,dt$`, 'Folie Woche 4.'],
    falsch: [[T`$F(s) = \int_{-\infty}^\infty f(t)\,e^{-ist}\,dt$`, 'Das ist die Fourier-Transformation.'], [T`$F(s) = \int_0^\infty f(t)\,e^{st}\,dt$`, 'Der Exponent ist negativ, sonst divergiert es.'], [T`$F(s) = \sum_k f(k)s^{-k}$`, 'Das ist die z-Transformation.']], h: 'Woche 4.', z: 'Einseitig, $e^{-st}$.'},
  {f: T`$\mathcal L(y'(t))$ ist?`, ok: [T`$sY(s) - y(0)$`, 'Folie Woche 5: Ableitung im Zeitbereich wird Multiplikation mit $s$, minus Anfangswert.'],
    falsch: [[T`$sY(s)$`, 'Der Anfangswert fehlt.'], [T`$sY(s) + y(0)$`, 'Minus, nicht plus.'], [T`$\frac{Y(s)}{s}$`, 'Das geh\u00f6rt zum Integral.']], h: 'Partielle Integration in der Definition.', z: 'Anfangswert.'},
  {f: 'Was ist die \u00dcbertragungsfunktion eines Systems?', ok: [T`$G(s) = \frac{Y(s)}{U(s)}$ bei Anfangswerten null`, 'Erg\u00e4nzung Woche 6.'],
    falsch: [[T`die Antwort $y(t)$ auf einen Sprung`, 'Das ist die Sprungantwort.'], [T`$\frac{U(s)}{Y(s)}$`, 'Ausgang durch Eingang.'], [T`die Laplace-Transformierte der Anfangswerte`, 'Die Anfangswerte sind dabei null.']], h: 'Woche 6, Erg\u00e4nzung.', z: 'Ausgang durch Eingang.'}
];
GEN.l_begriff = () => ausListe('lap', LAPB);

// ---------- DGL mit Laplace (Woche 5, 6) ----------
B.derst = ({a, b, y0}) => {
  const ok = add(Q(b, a), mul(r6(y0 - b / a), ex(-a, TT)));
  const PTt = [0.2, 0.7, 1.5];
  return sc('dgl', {frage: T`L\u00f6se mit Laplace: $y'(t) + ${a === 1 ? '' : a}y(t) = ${b}$ f\u00fcr $t \ge 0$, $y(0) = ${y0}$.`,
    ok: fo(ok, TT, PTt, 'Endwert $\\frac ba$, Anfangswert stimmt, Zeitkonstante $\\frac1a$.', 'y(t) = '),
    falsch: [fo(add(Q(b, a), mul(r6(y0 - b / a), ex(a, TT))), TT, PTt, T`Pol bei $s = -${a}$: $e^{-${a}t}$, nicht $e^{${a}t}$.`, 'y(t) = '), fo(add(Q(b, a), mul(r6(-b / a), ex(-a, TT))), TT, PTt, 'Anfangswert vergessen: $sY - y(0)$.', 'y(t) = '),
      fo(add(b, mul(r6(y0 - b), ex(-a, TT))), TT, PTt, T`Endwert ist $\frac{${b}}{${a}}$, nicht $${b}$.`, 'y(t) = '), fo(add(Q(b, a), mul(r6(y0 + b / a), ex(-a, TT))), TT, PTt, 'Vorzeichen in der Partialbruchzerlegung.', 'y(t) = ')],
    hinweis: T`$sY - y(0) + ${a}Y = \frac{${b}}{s}$, nach $Y$ aufl\u00f6sen, Partialbr\u00fcche (Folie Woche 5).`,
    zw: T`$Y(s) = \frac{${y0}}{s + ${a}} + \frac{${b}}{s(s + ${a})}$`,
    weg: [T`$Y(s) = \frac{${y0}}{s + ${a}} + \frac{${b}}{s(s + ${a})}$, $\frac{1}{s(s + a)} = \frac1a\left(\frac1s - \frac{1}{s + a}\right)$.`, T`$y(t) = ${tex(ok)}$.`],
    chk: {orakel: 'dgl', a1: a, a0: 0, b, y0, v0: 0, ord: 1, pts: PTt}, min: 3, pkt: 2});
};
GEN.d_erst = () => B.derst({a: pick([1, 2, 4, 5]), b: pick([2, 4, 10, 20]), y0: pick([0, 1, 3, -2])});

// RC-Glied mit Rechteckimpuls (Woche 6): y' + y = c r_{a,b}(t), y(0) = 0, Wert nach dem Ausschalten
B.drecht = ({c, a, b, t1}) => {
  const ok = c * (Math.exp(-(t1 - b)) - Math.exp(-(t1 - a)));
  const yb = c * (1 - Math.exp(-(b - a)));
  return sc('dgl', {frage: T`RC-Glied mit $R = C = 1$: $y'(t) + y(t) = ${c}\,r_{${a},${b}}(t)$, $y(0) = 0$. Der Rechteckimpuls hat H\u00f6he ${c} von $t = ${a}$ bis $t = ${b}$. Wie gross ist $y(${t1})$?`,
    ok: zo(ok, 'Differenz der zwei verschobenen Sprungantworten, beide f\u00fcr $t > b$ aktiv.'),
    falsch: [zo(c * (1 - Math.exp(-(t1 - a))), T`Das Ausschalten bei $t = ${b}$ fehlt: $-\varepsilon(t - ${b})$.`),
      zo(yb, T`Das ist $y(${b})$, der Wert beim Ausschalten.`),
      zo(c * Math.exp(-(t1 - b)), T`Die Entladung beginnt beim erreichten Wert $y(${b})$, nicht bei ${c}.`)],
    hinweis: T`$r_{a,b}(t) = \varepsilon(t - a) - \varepsilon(t - b)$, Sprungantwort $1 - e^{-t}$, Verschiebungssatz (Folie Woche 6).`,
    zw: T`$y(t) = ${c}\big(\varepsilon(t - ${a})(1 - e^{-(t - ${a})}) - \varepsilon(t - ${b})(1 - e^{-(t - ${b})})\big)$`,
    weg: [T`$Y(s) = ${c}\,\frac{e^{-${a}s} - e^{-${b}s}}{s(s + 1)}$, $\frac{1}{s(s + 1)} \leftrightarrow 1 - e^{-t}$.`, T`F\u00fcr $t > ${b}$: $y(t) = ${c}\left(e^{-(t - ${b})} - e^{-(t - ${a})}\right)$, also $y(${t1}) = ${zahl(ok)}$.`],
    chk: {orakel: 'rechteck', c, a, b, t1}, min: 3, pkt: 2});
};
GEN.d_recht = () => { const a = pick([1, 2]), b = a + pick([1, 2, 3]); return B.drecht({c: pick([2, 3, 4, 5]), a, b, t1: b + pick([0.5, 1, 2])}); };

// Uebertragungsfunktion (Woche 6, Ergaenzung): Verstaerkung |H(i w)| fuer y'' + a1 y' + a0 y = x
B.dueber = ({a1, a0, w}) => {
  const ok = 1 / Math.hypot(a0 - w * w, a1 * w);
  return sc('dgl', {frage: T`Ein System gehorcht $y'' + ${a1}y' + ${a0}y = x(t)$. Wie gross ist die Amplitudenverst\u00e4rkung f\u00fcr den Input $x(t) = \cos(${w}t)$ nach dem Einschwingen?`,
    ok: zo(ok, T`$H(s) = \frac{1}{s^2 + ${a1}s + ${a0}}$, $s = ${w}i$ einsetzen, Betrag.`),
    falsch: [zo(1 / (w * w + a1 * w + a0), T`$s = ${w}$ statt $s = ${w}i$ eingesetzt.`),
      zo(1 / a0, 'Das ist die Verst\u00e4rkung f\u00fcr $\\omega = 0$ (Gleichsignal).'),
      zo(1 / Math.abs(a0 - w * w), 'Der D\u00e4mpfungsterm $a_1 i\\omega$ fehlt.')],
    hinweis: T`$\lvert H(i\omega)\rvert$ mit $H = \frac YX$ bei Anfangswerten 0 (Folie Woche 6, Erg\u00e4nzung).`,
    zw: T`$H(${w}i) = \frac{1}{${a0 - w * w} + ${a1 * w}i}$`,
    weg: [T`$H(${w}i) = \frac{1}{${a0} - ${w * w} + ${a1 * w}i}$.`, T`$\lvert H\rvert = \frac{1}{\sqrt{${(a0 - w * w) ** 2} + ${(a1 * w) ** 2}}} = ${zahl(ok)}$.`],
    chk: {orakel: 'hbetrag', a1, a0, w}, min: 3, pkt: 2});
};
GEN.d_ueber = () => { const a1 = pick([1, 2, 3, 4]), a0 = pick([2, 5, 10, 13]), w = pick([1, 2, 3]); if (a0 === w * w) return null; return B.dueber({a1, a0, w}); };

B.dzweit = ({d, w, y0, v0}) => {
  const a1 = 2 * d, a0 = d * d + w * w, k2 = (v0 + d * y0) / w;
  const ok = mul(ex(-d, TT), add(mul(y0, cosT(w, TT)), mul(r6(k2), sinT(w, TT))));
  const PTt = [0.2, 0.5, 1.1];
  return sc('dgl', {frage: T`L\u00f6se mit Laplace: $y'' + ${a1}y' + ${a0}y = 0$, $y(0) = ${y0}$, $y'(0) = ${v0}$.`,
    ok: fo(ok, TT, PTt, T`$s^2 + ${a1}s + ${a0} = (s + ${d})^2 + ${w * w}$: ged\u00e4mpfte Schwingung mit $\omega = ${w}$.`, 'y(t) = '),
    falsch: [fo(mul(ex(-d, TT), add(mul(y0, cosT(w, TT)), mul(r6(v0 / w), sinT(w, TT)))), TT, PTt, T`Der Term $${a1}y(0)$ aus $${a1}(sY - y(0))$ fehlt im Z\u00e4hler.`, 'y(t) = '),
      fo(mul(ex(-d, TT), add(mul(y0, cosT(w, TT)), mul(r6(k2 * w), sinT(w, TT)))), TT, PTt, T`F\u00fcr $\sin$ den Z\u00e4hler durch $\omega = ${w}$ teilen.`, 'y(t) = '),
      fo(mul(ex(d, TT), add(mul(y0, cosT(w, TT)), mul(r6(k2), sinT(w, TT)))), TT, PTt, 'Vorzeichen der D\u00e4mpfung.', 'y(t) = '), fo(mul(ex(-d, TT), add(mul(y0, cosT(a0, TT)), mul(r6(k2), sinT(a0, TT)))), TT, PTt, T`Kreisfrequenz ist $\sqrt{${a0} - ${d * d}} = ${w}$.`, 'y(t) = ')],
    hinweis: T`$s^2Y - s\,y(0) - y'(0) + ${a1}(sY - y(0)) + ${a0}Y = 0$.`,
    zw: T`$Y(s) = \frac{${y0}s + ${v0 + a1 * y0}}{(s + ${d})^2 + ${w * w}}$`,
    weg: [T`$Y(s) = \frac{${y0}s + ${v0 + a1 * y0}}{(s + ${d})^2 + ${w * w}} = ${y0}\frac{s + ${d}}{(s + ${d})^2 + ${w * w}} + \frac{${zahl(v0 + d * y0)}}{${w}}\cdot\frac{${w}}{(s + ${d})^2 + ${w * w}}$.`, T`$y(t) = ${tex(ok)}$.`],
    chk: {orakel: 'dgl', a1, a0, b: 0, y0, v0, ord: 2, pts: PTt}, min: 4, pkt: 2});
};
GEN.d_zweit = () => B.dzweit({d: pick([1, 2, 3]), w: pick([2, 4, 5]), y0: pick([0, 1, 3]), v0: pick([0, 2, -1, 4])}) ;

B.dYs = ({a1, a0, y0, v0}) => {
  const nen = poly([a0, a1, 1], SS), ok = dv(add(mul(y0, SS), v0 + a1 * y0), nen);
  return sc('dgl', {frage: T`$y'' + ${a1}y' + ${a0}y = 0$, $y(0) = ${y0}$, $y'(0) = ${v0}$. Wie lautet $Y(s)$?`,
    ok: fo(ok, SS, PTS, 'Ableitungsregel f\u00fcr beide Ableitungen, Anfangswerte einsetzen, nach $Y$ aufl\u00f6sen.', 'Y(s) = '),
    falsch: [fo(dv(add(mul(y0, SS), v0), nen), SS, PTS, T`Den Term $${a1}y(0)$ aus $\mathcal L(y') = sY - y(0)$ vergessen.`, 'Y(s) = '), fo(dv(add(mul(-y0, SS), -v0 - a1 * y0), nen), SS, PTS, 'Vorzeichen beim Aufl\u00f6sen: Anfangswerte auf die rechte Seite.', 'Y(s) = '),
      fo(dv(add(mul(v0, SS), y0 + a1 * v0), nen), SS, PTS, '$y(0)$ und $y\'(0)$ vertauscht.', 'Y(s) = '), fo(dv(add(mul(y0, SS), v0 + a1 * y0), poly([a0, -a1, 1], SS)), SS, PTS, 'Vorzeichen im Nenner.', 'Y(s) = ')],
    hinweis: T`$\mathcal L(y'') = s^2Y - s\,y(0) - y'(0)$, $\mathcal L(y') = sY - y(0)$.`,
    zw: T`$(s^2 + ${a1}s + ${a0})Y = ${y0}s + ${v0} + ${a1}\cdot${y0}$`,
    weg: [T`$s^2Y - ${y0}s - ${v0} + ${a1}(sY - ${y0}) + ${a0}Y = 0$.`, T`$Y(s) = ${tex(ok)}$.`],
    chk: {orakel: 'dglY', a1, a0, y0, v0, pts: PTS}, min: 2});
};
GEN.d_Ys = () => B.dYs({a1: pick([2, 3, 4, 6]), a0: pick([2, 8, 13, 25]), y0: pick([1, 2, 3]), v0: pick([0, 1, 2, -1])});

const DGLB = [
  {f: 'Warum l\u00f6st man lineare DGL mit Laplace?', ok: ['Ableitungen werden zu $s$, die DGL algebraisch, mit Anfangswerten', 'Folie Woche 5.'],
    falsch: [['weil es auch f\u00fcr nichtlineare DGL funktioniert und immer eine Formel liefert', 'Die Methode braucht Linearit\u00e4t.'], ['weil man keine Anfangswerte braucht', 'Die Anfangswerte stecken in $sY - y(0)$.'], ['weil $Y(s)$ immer ein Polynom ist', '$Y(s)$ ist meist ein Bruch.']], h: 'Woche 5.', z: 'Algebra statt Analysis.'},
  {f: T`Wie l\u00e4dt sich ein Kondensator in der RC-Reihenschaltung bei Sprung $U_0\varepsilon(t)$?`, ok: [T`$u_C(t) = U_0\left(1 - e^{-t/RC}\right)$`, 'Folie Woche 6, Kondensatoraufladung.'],
    falsch: [[T`$u_C(t) = U_0e^{-t/RC}$`, 'Das ist die Entladung.'], [T`$u_C(t) = U_0\frac{t}{RC}$`, 'Nur der Anfang ist n\u00e4herungsweise linear.'], [T`$u_C(t) = U_0\left(1 - e^{-tRC}\right)$`, 'Zeitkonstante ist $RC$, also $t/RC$.']], h: 'Woche 6.', z: 'Endwert $U_0$.'}
];
GEN.d_begriff = () => ausListe('dgl', DGLB);

// ---------- Partielle Ableitungen, Tangentialebene, Gradient (Woche 7, 9) ----------
const Y = 'y';
// f(x, y) = c1 x^n1 + c2 y^m2 + c3 x^p y^q
const f2 = ({c1, n1, c2, m2, c3, p, q}) => vereinf(add(mul(c1, pw(X, n1)), mul(c2, pw(Y, m2)), mul(c3, pw(X, p), pw(Y, q))));
const grad2 = ({c1, n1, c2, m2, c3, p, q}, x, y) => [c1 * n1 * x ** (n1 - 1) + c3 * p * x ** (p - 1) * y ** q, c2 * m2 * y ** (m2 - 1) + c3 * q * x ** p * y ** (q - 1)];
const f2Zufall = () => ({c1: pick([2, 1, -1, 3]), n1: pick([2, 3]), c2: pick([Q(1, 2), 1, -2, 3]), m2: pick([2, 3]), c3: pick([-3, 2, -1, 4]), p: 1, q: pick([1, 2])});
const vek = (a, b) => T`\begin{pmatrix}${zahl(a)}\\${zahl(b)}\end{pmatrix}`;
B.pagrad = (par, x0, y0) => {
  const f = f2(par), [gx, gy] = grad2(par, x0, y0);
  const [hx, hy] = grad2(Object.assign({}, par, {c3: 0}), x0, y0);
  const o = (a, b, warum) => ({text: M('\\nabla f = ' + vek(a, b)), wert: [r6(a), r6(b)], warum});
  return sc('part', {frage: T`Wie lautet der Gradient von $f(x, y) = ${tex(f)}$ im Punkt $(${x0}\,|\,${y0})$?`,
    ok: o(gx, gy, 'Nach $x$ ableiten mit $y$ als Konstante, dann umgekehrt.'),
    falsch: [o(gy, gx, 'Komponenten vertauscht: oben $f_x$, unten $f_y$.'), o(hx, hy, 'Den gemischten Term vergessen: Er h\u00e4ngt von beiden Variablen ab.'),
      o(gx, gy - 2 * (grad2(par, x0, y0)[1] - hy), 'Beim gemischten Term nach $y$ den Exponenten von $y$ nicht ber\u00fccksichtigt.'), o(-gx, -gy, 'Das ist die Richtung des steilsten Abstiegs.')],
    hinweis: T`Folie Woche 7, partielle Ableitung: Die andere Variable wie eine Zahl behandeln.`,
    zw: T`$f_x(${x0}, ${y0})$ und $f_y(${x0}, ${y0})$ getrennt rechnen.`,
    weg: [T`$f_x(${x0}, ${y0}) = ${zahl(gx)}$, $f_y(${x0}, ${y0}) = ${zahl(gy)}$.`, T`$\nabla f = ${vek(gx, gy)}$.`],
    chk: {orakel: 'grad', f: py(f), x0, y0}, min: 2});
};
GEN.pa_grad = () => B.pagrad(f2Zufall(), pick([-1, 1, 2]), pick([-1, 1, 2]));

B.paebene = (par, x0, y0) => {
  const f = f2(par), [gx, gy] = grad2(par, x0, y0), z0 = ev(f, {x: x0, y: y0});
  const e = (a, b, c) => T`$z = ${zahl(a)} ${b < 0 ? '-' : '+'} ${zahl(Math.abs(b))}(x ${x0 < 0 ? '+' : '-'} ${Math.abs(x0)}) ${c < 0 ? '-' : '+'} ${zahl(Math.abs(c))}(y ${y0 < 0 ? '+' : '-'} ${Math.abs(y0)})$`;
  const o = (a, b, c, warum) => ({text: e(a, b, c), wert: [r6(a), r6(b), r6(c)], warum});
  return sc('part', {frage: T`Wie lautet die Tangentialebene an $f(x, y) = ${tex(f)}$ an der Stelle $(${x0}\,|\,${y0})$?`,
    ok: o(z0, gx, gy, '$z = f(x_0, y_0) + f_x\\,(x - x_0) + f_y\\,(y - y_0)$.'),
    falsch: [o(z0, gy, gx, '$f_x$ geh\u00f6rt zu $(x - x_0)$, $f_y$ zu $(y - y_0)$.'), o(ev(f, {x: 0, y: 0}), gx, gy, 'Funktionswert am Ber\u00fchrpunkt nehmen, nicht bei $(0|0)$.'), o(z0, -gx, -gy, 'Vorzeichen der Ableitungen.'), o(gx + gy, gx, gy, 'Der Achsenabschnitt ist $f(x_0, y_0)$.')],
    hinweis: T`Folie Woche 9: $z = T_1(x, y) = f(x_0, y_0) + (x - x_0)f_x(x_0, y_0) + (y - y_0)f_y(x_0, y_0)$.`,
    zw: T`$f(${x0}, ${y0}) = ${zahl(z0)}$`,
    weg: [T`$f(${x0}, ${y0}) = ${zahl(z0)}$, $f_x = ${zahl(gx)}$, $f_y = ${zahl(gy)}$.`, e(z0, gx, gy) + '.'],
    chk: {orakel: 'ebene', f: py(f), x0, y0}, min: 3, pkt: 2});
};
GEN.pa_ebene = () => B.paebene(f2Zufall(), pick([-1, 1, 2]), pick([-1, 1, 2]));

B.parichtung = (par, x0, y0, v1, v2) => {
  const f = f2(par), [gx, gy] = grad2(par, x0, y0), n = Math.hypot(v1, v2), ok = (gx * v1 + gy * v2) / n;
  return sc('part', {frage: T`Wie gross ist die Richtungsableitung von $f(x, y) = ${tex(f)}$ in $(${x0}\,|\,${y0})$ in Richtung $${vek(v1, v2)}$?`,
    ok: zo(ok, 'Richtung zuerst normieren: $\\frac{\\nabla f\\cdot\\vec v}{\\lVert\\vec v\\rVert}$.'),
    falsch: [zo(gx * v1 + gy * v2, 'Nicht normiert: Die Richtungsableitung braucht $\\lVert\\vec v\\rVert = 1$.'), zo(Math.hypot(gx, gy), 'Das ist die maximale Steigung $\\lVert\\nabla f\\rVert$, nicht die in Richtung $\\vec v$.'),
      zo((gx * v2 + gy * v1) / n, 'Komponenten falsch kombiniert: $v_1f_x + v_2f_y$.'), zo(-ok, 'Vorzeichen.')],
    hinweis: T`Folie Woche 9: $\frac{\partial f}{\partial\vec v} = v_1f_x + v_2f_y$ mit $\lVert\vec v\rVert = 1$.`,
    zw: T`$\nabla f = ${vek(gx, gy)}$, $\lVert\vec v\rVert = ${zahl(n)}$`,
    weg: [T`$\nabla f(${x0}, ${y0}) = ${vek(gx, gy)}$, $\lVert\vec v\rVert = \sqrt{${v1 * v1 + v2 * v2}}$.`, T`$\frac{${zahl(gx)}\cdot${v1} + ${zahl(gy)}\cdot${v2}}{${zahl(n)}} = ${zahl(ok)}$.`],
    chk: {orakel: 'richtung', f: py(f), x0, y0, v: [v1, v2]}, min: 3, pkt: 2});
};
GEN.pa_richt = () => { const [v1, v2] = pick([[3, 4], [1, 1], [2, 5], [-1, 2], [1, -3]]); return B.parichtung(f2Zufall(), pick([-1, 1, 2]), pick([1, 2]), v1, v2); };

const PARTB = [
  {f: 'In welche Richtung steigt $f(x, y)$ an der Stelle $(x_0|y_0)$ am st\u00e4rksten?', ok: [T`in Richtung $\nabla f(x_0, y_0)$, mit Steigung $\lVert\nabla f\rVert$`, 'Folie Woche 9: $\\frac{\\partial f}{\\partial\\vec v} = \\cos\\alpha\\,\\lVert\\nabla f\\rVert$ ist maximal bei $\\alpha = 0$.'],
    falsch: [['entlang der H\u00f6henlinie', 'Entlang der H\u00f6henlinie \u00e4ndert sich $f$ nicht.'], [T`in Richtung $-\nabla f$`, 'Das ist der steilste Abstieg.'], ['in $x$-Richtung, wenn $f_x > 0$', 'Nur wenn $f_y = 0$.']], h: 'Woche 9, Gradient.', z: 'Skalarprodukt mit Winkel.'},
  {f: 'Wie steht der Gradient zur H\u00f6henlinie?', ok: ['senkrecht', 'Entlang der H\u00f6henlinie ist die Richtungsableitung null, also $\\nabla f\\cdot\\vec v = 0$.'],
    falsch: [['parallel', 'Dann w\u00e4re die Steigung entlang der H\u00f6henlinie maximal, sie ist aber null.'], ['unter $45^\\circ$', 'Kein fester Winkel ausser $90^\\circ$.'], ['das h\u00e4ngt von $f$ ab', 'Immer senkrecht, wo $\\nabla f \\ne 0$.']], h: 'Richtungsableitung entlang der H\u00f6henlinie.', z: 'Null.'},
  {f: T`Was sagt der Satz von Schwarz?`, ok: [T`$f_{xy} = f_{yx}$, wenn die zweiten Ableitungen stetig sind`, 'Folie Woche 10. Darum ist die Hesse-Matrix symmetrisch.'],
    falsch: [[T`$f_{xx} = f_{yy}$`, 'Gilt nicht allgemein.'], [T`$f_x = f_y$ in station\u00e4ren Punkten`, 'Dort sind beide null, das ist kein Satz.'], [T`$\det H > 0$ bei jedem Extremum`, 'Bei $\\det H = 0$ kann es auch ein Extremum sein.']], h: 'Woche 10.', z: 'Gemischte Ableitungen.'}
];
GEN.pa_begriff = () => ausListe('part', PARTB);

// ---------- Stationaere Punkte, Hesse-Matrix (Woche 10) ----------
const ART = {min: 'lokales Minimum', max: 'lokales Maximum', sattel: 'Sattelpunkt', offen: 'keine Aussage ($\\det H = 0$)'};
B.xquad = ({a, b, c, x0, y0}) => {
  // f = a x^2 + b x y + c y^2 + d x + e y mit Gradient null in (x0, y0)
  const d = -(2 * a * x0 + b * y0), e = -(b * x0 + 2 * c * y0);
  const f = vereinf(add(mul(a, pw(X, 2)), mul(b, X, Y), mul(c, pw(Y, 2)), mul(d, X), mul(e, Y)));
  const det = 4 * a * c - b * b, art = det > 0 ? (a > 0 ? 'min' : 'max') : 'sattel';
  const o = (x, y, t, warum) => ({text: T`$(${zahl(x)}\,|\,${zahl(y)})$, ${ART[t]}`, wert: [r6(x), r6(y), t], warum});
  const andere = art === 'sattel' ? (a > 0 ? 'min' : 'max') : 'sattel';
  return sc('extr', {frage: T`Bestimme den station\u00e4ren Punkt von $f(x, y) = ${tex(f)}$ und seine Art.`,
    ok: o(x0, y0, art, T`$\det H = ${zahl(det)}$${det > 0 ? T`, $f_{xx} = ${2 * a}$` : ''}.`),
    falsch: [o(x0, y0, andere, det > 0 ? T`$\det H > 0$: Extremum, kein Sattel.` : T`$\det H < 0$: indefinit, also kein Extremum.`), o(x0, y0, art === 'min' ? 'max' : art === 'max' ? 'min' : 'offen', T`Vorzeichen von $f_{xx}$: positiv heisst Minimum.`),
      o(-x0, -y0, art, 'Vorzeichenfehler beim L\u00f6sen von $\\nabla f = 0$.'), o(y0, x0, art, '$x$ und $y$ vertauscht.')],
    hinweis: T`Folie Woche 10: $\nabla f = 0$ l\u00f6sen, dann $H = \begin{pmatrix}f_{xx} & f_{xy}\\ f_{xy} & f_{yy}\end{pmatrix}$ pr\u00fcfen.`,
    zw: T`$f_x = ${tex(add(mul(2 * a, X), mul(b, Y), d))}$, $f_y = ${tex(add(mul(b, X), mul(2 * c, Y), e))}$`,
    weg: [T`$f_x = 0$, $f_y = 0$ ergibt $(${x0}\,|\,${y0})$.`, T`$H = \begin{pmatrix}${2 * a} & ${b}\\ ${b} & ${2 * c}\end{pmatrix}$, $\det H = ${zahl(det)}$: ${ART[art]}.`],
    chk: {orakel: 'statpunkt', f: py(f), x0, y0}, min: 4, pkt: 2});
};
GEN.x_quad = () => { const a = pick([1, 2, -1, -2, 3]), b = pick([1, 2, -2, 3, 4]), c = pick([1, 2, -1, 3, -3]); if (4 * a * c === b * b) return null; return B.xquad({a, b, c, x0: pick([-2, -1, 1, 2, 3]), y0: pick([-1, 1, 2, -3])}); };

B.xkub = ({p, s, q, links}) => {
  // f = x^3 - 3 p^2 x + s (y^2 + q y): stationaer bei (+-p, -q/2)
  const f = vereinf(add(pw(X, 3), mul(-3 * p * p, X), mul(s, pw(Y, 2)), mul(s * q, Y)));
  const xs = links ? -p : p, ys = -q / 2, fxx = 6 * xs, fyy = 2 * s, det = fxx * fyy;
  const art = det < 0 ? 'sattel' : fxx > 0 ? 'min' : 'max';
  const o = (t, warum) => ({text: ART[t], wert: t, warum});
  return sc('extr', {frage: T`$f(x, y) = ${tex(f)}$ hat einen station\u00e4ren Punkt bei $(${zahl(xs)}\,|\,${zahl(ys)})$. Welche Art?`,
    ok: o(art, T`$H = \begin{pmatrix}${zahl(fxx)} & 0\\ 0 & ${zahl(fyy)}\end{pmatrix}$, $\det H = ${zahl(det)}$.`),
    falsch: ['min', 'max', 'sattel', 'offen'].filter(t => t !== art).map(t => o(t, t === 'offen' ? '$\\det H \\ne 0$, das Kriterium entscheidet.' : t === 'sattel' ? '$\\det H > 0$: Extremum.' : det < 0 ? '$\\det H < 0$: kein Extremum.' : 'Vorzeichen von $f_{xx}$ beachten.')),
    hinweis: T`Folie Woche 10, Hesse-Kriterium: $\det H > 0$ und $f_{xx} > 0$ Minimum, $f_{xx} < 0$ Maximum, $\det H < 0$ Sattel.`,
    zw: T`$f_{xx} = 6x$, $f_{yy} = ${2 * s}$, $f_{xy} = 0$`,
    weg: [T`$f_{xx}(${zahl(xs)}) = ${zahl(fxx)}$, $f_{yy} = ${zahl(fyy)}$, $f_{xy} = 0$.`, T`$\det H = ${zahl(det)}$: ${ART[art]}.`],
    chk: {orakel: 'statpunkt', f: py(f), x0: xs, y0: ys, nurArt: true}, min: 2});
};
GEN.x_kub = () => B.xkub({p: pick([1, 2, 3]), s: pick([1, -1, 2, -2]), q: pick([0, 2, -4, 6]), links: pick([true, false])});

B.xhesse = (par, x0, y0) => {
  const f = f2(par);
  const {c1, n1, c2, m2, c3, p, q} = par;
  const fxx = c1 * n1 * (n1 - 1) * x0 ** (n1 - 2), fyy = c2 * m2 * (m2 - 1) * y0 ** (m2 - 2) + c3 * q * (q - 1) * x0 ** p * y0 ** (q - 2), fxy = c3 * p * q * x0 ** (p - 1) * y0 ** (q - 1);
  const ok = fxx * fyy - fxy * fxy;
  return sc('extr', {frage: T`Wie gross ist $\det H$ von $f(x, y) = ${tex(vereinf(f))}$ an der Stelle $(${x0}\,|\,${y0})$?`,
    ok: zo(ok, '$\\det H = f_{xx}f_{yy} - f_{xy}^2$.'),
    falsch: [zo(fxx * fyy + fxy * fxy, 'Minus: $f_{xx}f_{yy} - f_{xy}^2$.'), zo(fxx * fyy, 'Die gemischte Ableitung vergessen.'), zo(fxx + fyy, 'Das ist die Spur, nicht die Determinante.'), zo(fxx * fyy - fxy, '$f_{xy}$ muss quadriert werden.')],
    hinweis: T`Folie Woche 10: $H = \begin{pmatrix}f_{xx} & f_{xy}\\ f_{yx} & f_{yy}\end{pmatrix}$, Satz von Schwarz: $f_{xy} = f_{yx}$.`,
    zw: T`$f_{xx} = ${zahl(fxx)}$, $f_{yy} = ${zahl(fyy)}$, $f_{xy} = ${zahl(fxy)}$`,
    weg: [T`$f_{xx} = ${zahl(fxx)}$, $f_{yy} = ${zahl(fyy)}$, $f_{xy} = ${zahl(fxy)}$.`, T`$\det H = ${zahl(fxx * fyy)} - ${zahl(fxy * fxy)} = ${zahl(ok)}$.`],
    chk: {orakel: 'hesse', f: py(f), x0, y0}, min: 2});
};
GEN.x_hesse = () => B.xhesse(f2Zufall(), pick([-1, 1, 2]), pick([-1, 1, 2]));

const EXTRB = [
  {f: T`Was ist ein station\u00e4rer Punkt von $f(x, y)$?`, ok: [T`ein Punkt mit $\nabla f = \vec 0$`, 'Dort ist die Tangentialebene waagrecht (Woche 10).'],
    falsch: [['ein lokales Extremum', 'Station\u00e4r kann auch Sattel sein.'], [T`ein Punkt mit $f = 0$`, 'Das ist eine Nullstelle.'], [T`ein Punkt mit $\det H = 0$`, 'Das ist der unentscheidbare Fall des Kriteriums.']], h: 'Woche 10.', z: 'Waagrechte Tangentialebene.'},
  {f: T`An einem station\u00e4ren Punkt ist $\det H = 0$. Was folgt?`, ok: ['Das Kriterium entscheidet nicht, $f$ muss weiter untersucht werden', 'Folie Woche 10, zum Beispiel l\u00e4ngs Geraden durch den Punkt.'],
    falsch: [['Es ist ein Sattelpunkt', '$x^4 + y^4$ hat bei 0 ein Minimum mit $\\det H = 0$.'], ['Es ist kein Extremum', 'Siehe $x^4 + y^4$.'], ['Es ist ein Minimum', 'Siehe $x^4 - y^4$.']], h: 'Woche 10.', z: 'Gegenbeispiele.'}
];
GEN.x_begriff = () => ausListe('extr', EXTRB);

// ---------- Regression, Approximation (Woche 1, 11) ----------
const datTxt = (xs, ys) => xs.map((x, i) => `(${x}\\,|\\,${ys[i]})`).join(',\\ ');
B.rgerade = ({xs, ys}) => {
  const n = xs.length, sx = xs.reduce((a, b) => a + b, 0), sy = ys.reduce((a, b) => a + b, 0);
  const sxx = xs.reduce((a, x) => a + x * x, 0), sxy = xs.reduce((a, x, i) => a + x * ys[i], 0), syy = ys.reduce((a, y) => a + y * y, 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), c = (sy - m * sx) / n;
  const mi = (n * syy - sy * sy) / (n * sxy - sx * sy), ci = sy / n - mi * sx / n;
  const m2 = (ys[n - 1] - ys[0]) / (xs[n - 1] - xs[0]), c2 = ys[0] - m2 * xs[0];
  const o = (a, b, warum) => ({text: T`$y = ${tex(add(mul(r6(a), X), r6(b)))}$`, wert: [r6(a), r6(b)], warum});
  return sc('reg', {frage: T`Bestimme die Regressionsgerade $y = ax + b$ (kleinste Fehlerquadrate) zu den Punkten $${datTxt(xs, ys)}$.`,
    ok: o(m, c, 'Normalgleichungen $A^TA\\,\\vec p = A^T\\vec y$ mit Spalten $\\vec x$ und $\\vec 1$.'),
    falsch: [o(m2, c2, 'Gerade durch den ersten und letzten Punkt: Die anderen Punkte z\u00e4hlen auch.'), o(1 / mi, ci === 0 ? -sy / n / mi : sy / n - sx / n / mi, '$x$ auf $y$ regressiert: Minimiert werden die vertikalen Abst\u00e4nde.'),
      o(c, m, '$a$ und $b$ vertauscht.'), o(m, sy / n, 'Achsenabschnitt: Die Gerade geht durch $(\\bar x\\,|\\,\\bar y)$, nicht durch $(0\\,|\\,\\bar y)$.')],
    hinweis: T`Folie Woche 11: $\vec y \approx a\vec x + b\vec 1$, Normalgleichungen $\begin{pmatrix}\vec x\cdot\vec x & \vec x\cdot\vec 1\\ \vec 1\cdot\vec x & \vec 1\cdot\vec 1\end{pmatrix}\begin{pmatrix}a\\ b\end{pmatrix} = \begin{pmatrix}\vec x\cdot\vec y\\ \vec 1\cdot\vec y\end{pmatrix}$.`,
    zw: T`$\begin{pmatrix}${sxx} & ${sx}\\ ${sx} & ${n}\end{pmatrix}\begin{pmatrix}a\\ b\end{pmatrix} = \begin{pmatrix}${sxy}\\ ${sy}\end{pmatrix}$`,
    weg: [T`$\begin{pmatrix}${sxx} & ${sx}\\ ${sx} & ${n}\end{pmatrix}\begin{pmatrix}a\\ b\end{pmatrix} = \begin{pmatrix}${sxy}\\ ${sy}\end{pmatrix}$.`, T`$a = ${zahl(m)}$, $b = ${zahl(c)}$.`],
    chk: {orakel: 'regression', xs, ys, basis: ['x', '1']}, min: 4, pkt: 2});
};
GEN.r_gerade = () => { const xs = pick([[1, 2, 4], [0, 1, 2, 3], [1, 3, 5], [-1, 0, 2, 3]]); const ys = xs.map(() => pick([1, 2, 3, 4, 5, 6])); if (new Set(ys).size < 2) return null; return B.rgerade({xs, ys}); };

B.ransatz = ({xs, ys}) => {
  // y = al x + be x^2 (Bsp.-Pruefung 3, Aufgabe 5)
  const s = (f, g) => xs.reduce((a, x, i) => a + f(x, i) * g(x, i), 0);
  const u = x => x, v = x => x * x, yy = (x, i) => ys[i];
  const g11 = s(u, u), g12 = s(u, v), g22 = s(v, v), r1 = s(u, yy), r2 = s(v, yy), D = g11 * g22 - g12 * g12;
  const al = (r1 * g22 - r2 * g12) / D, be = (g11 * r2 - g12 * r1) / D;
  const o = (a, b, warum) => ({text: T`$\alpha = ${zahl(a, 5)}$, $\beta = ${zahl(b, 5)}$`, wert: [r6(a), r6(b)], warum});
  const D2 = g11 * g22 - g12 * g12 * 0;
  return sc('reg', {frage: T`Ansatz $y = \alpha x + \beta x^2$, Datenpunkte $${datTxt(xs, ys)}$. Welche Parameter minimieren die Fehlerquadratsumme?`,
    ok: o(al, be, 'Normalgleichungen mit den Spalten $\\vec x$ und $\\vec x^2$.'),
    falsch: [o(be, al, '$\\alpha$ und $\\beta$ vertauscht.'), o(r1 / g11, r2 / g22, 'Jede Normalgleichung einzeln gel\u00f6st, als w\u00e4ren die Spalten orthogonal.'), o((r1 * g22 + r2 * g12) / (g11 * g22 + g12 * g12), (g11 * r2 + g12 * r1) / (g11 * g22 + g12 * g12), 'Vorzeichenfehler bei der Cramerschen Regel.'), o(al, -be, 'Vorzeichen von $\\beta$.')],
    hinweis: T`Folie Woche 11: $\begin{pmatrix}\vec x\cdot\vec x & \vec x\cdot\vec x^2\\ \vec x^2\cdot\vec x & \vec x^2\cdot\vec x^2\end{pmatrix}\begin{pmatrix}\alpha\\ \beta\end{pmatrix} = \begin{pmatrix}\vec x\cdot\vec y\\ \vec x^2\cdot\vec y\end{pmatrix}$.`,
    zw: T`$\begin{pmatrix}${g11} & ${g12}\\ ${g12} & ${g22}\end{pmatrix}\begin{pmatrix}\alpha\\ \beta\end{pmatrix} = \begin{pmatrix}${r1}\\ ${r2}\end{pmatrix}$`,
    weg: [T`$\begin{pmatrix}${g11} & ${g12}\\ ${g12} & ${g22}\end{pmatrix}\begin{pmatrix}\alpha\\ \beta\end{pmatrix} = \begin{pmatrix}${r1}\\ ${r2}\end{pmatrix}$.`, T`$\alpha = ${zahl(al, 5)}$, $\beta = ${zahl(be, 5)}$.`],
    chk: {orakel: 'regression', xs, ys, basis: ['x', 'x**2']}, min: 4, pkt: 2});
};
GEN.r_ansatz = () => { const xs = pick([[1, 2, 4], [1, 2, 3], [-1, 1, 2], [1, 3, 4]]); return B.ransatz({xs, ys: xs.map(() => pick([1, 2, 3, 4, 5, -1]))}); };

const RFUNK = {
  wurzel: {txt: T`$y = \frac{a}{t} + b$ soll $\sqrt t$ auf $[1, 4]$ approximieren`, g: ['1/x', '1'], f: 'sqrt(x)', lo: 1, hi: 4, nam: ['a', 'b']},
  quadrat: {txt: T`$y = a t + b$ soll $t^2$ auf $[0, 1]$ approximieren`, g: ['x', '1'], f: 'x**2', lo: 0, hi: 1, nam: ['a', 'b']},
  exp: {txt: T`$y = a + b t$ soll $e^t$ auf $[0, 1]$ approximieren`, g: ['1', 'x'], f: 'exp(x)', lo: 0, hi: 1, nam: ['a', 'b']}
};
const RFW = {wurzel: [-1.430195, 2.216442], quadrat: [1, -1 / 6], exp: [4 * Math.E - 10, 18 - 6 * Math.E]};
B.rfunk = art => {
  const d = RFUNK[art], [p1, p2] = RFW[art];
  const o = (a, b, warum) => ({text: T`$${d.nam[0]} = ${zahl(a, 5)}$, $${d.nam[1]} = ${zahl(b, 5)}$`, wert: [r6(a), r6(b)], warum});
  const tay = {wurzel: [-1, 2 - 0], quadrat: [1, 0], exp: [1, 1]}[art];
  return sc('reg', {fig: d.txt + '.', frage: 'Welche Parameter liefern die beste Approximation im Sinne der Norm $\\lVert f\\rVert^2 = \\int f^2\\,dt$?',
    ok: o(p1, p2, 'Projektionsbedingungen: Fehler orthogonal zu beiden Basisfunktionen, Skalarprodukte als Integrale.'),
    falsch: [o(p2, p1, 'Parameter vertauscht.'), o(tay[0], tay[1], 'Das ist eine Taylor- oder Interpolationsn\u00e4herung, nicht die beste in der Norm.'), o(p1 * 1.3, p2 * 0.8, 'Rechenfehler in den Integralen der Gram-Matrix.'), o(-p1, p2, 'Vorzeichen.')],
    hinweis: T`Folie Woche 1, Approximationsproblem f\u00fcr Funktionen: $\langle g_i, g_j\rangle = \int g_ig_j\,dt$ in die Normalgleichungen.`,
    zw: 'Gram-Matrix und rechte Seite als Integrale aufstellen.',
    weg: ['Gram-Matrix $\\langle g_i, g_j\\rangle$, rechte Seite $\\langle g_i, f\\rangle$.', T`$${d.nam[0]} = ${zahl(p1, 5)}$, $${d.nam[1]} = ${zahl(p2, 5)}$.`],
    chk: {orakel: 'approx', f: d.f, g: d.g, lo: d.lo, hi: d.hi}, min: 5, pkt: 3});
};
GEN.r_funk = () => B.rfunk(pick(Object.keys(RFUNK)));

const REGB = [
  {f: 'Was minimiert die Regression mit kleinsten Fehlerquadraten?', ok: [T`die Summe der quadrierten vertikalen Abst\u00e4nde $\sum(y_i - f(x_i))^2$`, 'Folie Woche 11.'],
    falsch: [['die Summe der senkrechten Abst\u00e4nde zur Geraden', 'Das w\u00e4re orthogonale Regression.'], ['die Summe der Betr\u00e4ge der Abweichungen', 'Das w\u00e4re die $L^1$-Regression.'], ['die gr\u00f6sste Abweichung', 'Das w\u00e4re Tschebyscheff-Approximation.']], h: 'Woche 11.', z: 'Quadrate in $y$-Richtung.'},
  {f: T`Welcher Ansatz l\u00e4sst sich mit linearer Regression fitten?`, ok: [T`$y = \alpha e^{x} + \beta\sin x$`, 'Linear in den Parametern, auch wenn die Basisfunktionen nichtlinear sind (Woche 11, Linearit\u00e4t der Fitparameter).'],
    falsch: [[T`$y = \alpha e^{\beta x}$`, 'Nichtlinear in $\\beta$: nichtlineare Regression (Woche 13) oder logarithmieren.'], [T`$y = \sin(\alpha x)$`, 'Nichtlinear in $\\alpha$.'], [T`$y = \frac{1}{\alpha + \beta x}$`, 'Nichtlinear in den Parametern.']], h: 'Linear in den Parametern?', z: 'Parameter als Faktoren.'}
];
GEN.r_begriff = () => ausListe('reg', REGB);

// ---------- Newton- und Gradientenverfahren (Woche 9, 12, 13) ----------
B.nw1 = ({c, x0}) => {
  const f = add(pw(X, 3), -c), x1 = x0 - (x0 ** 3 - c) / (3 * x0 * x0);
  return sc('newton', {frage: T`Newton-Verfahren f\u00fcr $f(x) = ${tex(f)} = 0$ mit Startwert $x_0 = ${x0}$. Wie gross ist $x_1$?`,
    ok: zo(x1, '$x_1 = x_0 - \\frac{f(x_0)}{f\'(x_0)}$.', 6),
    falsch: [zo(x0 + (x0 ** 3 - c) / (3 * x0 * x0), 'Vorzeichen: minus $\\frac{f}{f\'}$.', 6), zo(x0 - (3 * x0 * x0) / (x0 ** 3 - c), 'Bruch umgedreht.', 6), zo(x0 - (x0 ** 3 - c) / (3 * x0), 'Ableitung von $x^3$ ist $3x^2$.', 6), zo(Math.cbrt(c), 'Das ist die exakte Nullstelle, nicht der erste Schritt.', 6)],
    hinweis: 'Folie Woche 12: Tangente in $x_0$, ihre Nullstelle ist $x_1$.',
    zw: T`$f(${x0}) = ${zahl(x0 ** 3 - c)}$, $f'(${x0}) = ${zahl(3 * x0 * x0)}$`,
    weg: [T`$f(${x0}) = ${zahl(x0 ** 3 - c)}$, $f'(${x0}) = ${zahl(3 * x0 * x0)}$.`, T`$x_1 = ${x0} - \frac{${zahl(x0 ** 3 - c)}}{${zahl(3 * x0 * x0)}} = ${zahl(x1, 6)}$.`],
    chk: {orakel: 'newton1', f: py(f), x0}, tol: 0.005, min: 2});
};
GEN.nw_1d = () => { const c = pick([2, 5, 10, 20, 30]), x0 = pick([1, 2, 3]); if (Math.abs(x0 ** 3 - c) < 1) return null; return B.nw1({c, x0}); };

B.nw2 = ({a, b, c, d, x0, y0}) => {
  // F1 = x^2 + a y^2 - b, F2 = x y - c x + d   (Bsp.-Pruefung 3, Aufgabe 6 im Aufbau)
  const F1 = add(pw(X, 2), mul(a, pw(Y, 2)), -b), F2 = add(mul(X, Y), mul(-c, X), d);
  const f1 = ev(F1, {x: x0, y: y0}), f2v = ev(F2, {x: x0, y: y0});
  const J = [[2 * x0, 2 * a * y0], [y0 - c, x0]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
  if (Math.abs(det) < 1e-9) return null;
  const dx = (-f1 * J[1][1] + f2v * J[0][1]) / det, dy = (-f2v * J[0][0] + f1 * J[1][0]) / det;
  const o = (x, y, warum) => ({text: M('X_1 = ' + vek(x, y)), wert: [r6(x), r6(y)], warum});
  return sc('newton', {frage: T`Ein Schritt des Newton-Verfahrens f\u00fcr $F_1 = ${tex(F1)} = 0$, $F_2 = ${tex(F2)} = 0$ ab $X_0 = ${vek(x0, y0)}$. Wie lautet $X_1$?`,
    ok: o(x0 + dx, y0 + dy, '$F\'(X_0)\\,\\Delta X = -F(X_0)$ l\u00f6sen, $X_1 = X_0 + \\Delta X$.'),
    falsch: [o(x0 - dx, y0 - dy, 'Vorzeichen: Rechte Seite ist $-F(X_0)$.'), o(dx, dy, 'Das ist nur $\\Delta X$, $X_0$ fehlt.'), o(x0 - f1 / J[0][0], y0 - f2v / J[1][1], 'Nur die Diagonale der Jacobi-Matrix verwendet.'), o(x0 + dy, y0 + dx, 'Komponenten vertauscht.')],
    hinweis: T`Folie Woche 12: Jacobi-Matrix $F'(X) = \begin{pmatrix}\partial_xF_1 & \partial_yF_1\\ \partial_xF_2 & \partial_yF_2\end{pmatrix}$, dann lineares System.`,
    zw: T`$F(X_0) = ${vek(f1, f2v)}$, $F'(X_0) = \begin{pmatrix}${zahl(J[0][0])} & ${zahl(J[0][1])}\\ ${zahl(J[1][0])} & ${zahl(J[1][1])}\end{pmatrix}$`,
    weg: [T`$F(X_0) = ${vek(f1, f2v)}$, $F'(X_0) = \begin{pmatrix}${zahl(J[0][0])} & ${zahl(J[0][1])}\\ ${zahl(J[1][0])} & ${zahl(J[1][1])}\end{pmatrix}$.`, T`$\Delta X = ${vek(dx, dy)}$, $X_1 = ${vek(x0 + dx, y0 + dy)}$.`],
    chk: {orakel: 'newton2', F1: py(F1), F2: py(F2), x0, y0}, min: 4, pkt: 2});
};
GEN.nw_2d = () => B.nw2({a: pick([1, 2, -1]), b: pick([4, 5, 2]), c: pick([1, 2]), d: pick([1, -1, 3]), x0: pick([1, 2, -1]), y0: pick([1, 0, 2])});

B.grschritt = (par, x0, y0, s, max) => {
  const f = f2(par), [gx, gy] = grad2(par, x0, y0), sg = max ? 1 : -1;
  const o = (x, y, warum) => ({text: M('X_1 = ' + vek(x, y)), wert: [r6(x), r6(y)], warum});
  return sc('newton', {frage: T`Gradientenverfahren zur ${max ? 'Maximumsuche' : 'Minimumsuche'} f\u00fcr $f(x, y) = ${tex(f)}$, Start $X_0 = ${vek(x0, y0)}$, Schrittweite $s = ${s}$. Wie lautet $X_1$?`,
    ok: o(x0 + sg * s * gx, y0 + sg * s * gy, max ? 'Aufw\u00e4rts: $X_1 = X_0 + s\\,\\nabla f(X_0)^T$.' : 'Abw\u00e4rts: $X_1 = X_0 - s\\,\\nabla f(X_0)^T$.'),
    falsch: [o(x0 - sg * s * gx, y0 - sg * s * gy, max ? 'Das ist ein Schritt zum Minimum.' : 'Das ist ein Schritt zum Maximum.'), o(x0 + sg * gx, y0 + sg * gy, 'Schrittweite vergessen.'), o(sg * s * gx, sg * s * gy, 'Startpunkt vergessen.'), o(x0 + sg * s * gy, y0 + sg * s * gx, 'Gradientenkomponenten vertauscht.')],
    hinweis: T`Folie Woche 13: $\vec d_k = ${max ? '' : '-'}\nabla f(X_k)^T$, $X_{k+1} = X_k + s_k\vec d_k$.`,
    zw: T`$\nabla f(X_0) = ${vek(gx, gy)}$`,
    weg: [T`$\nabla f(X_0) = ${vek(gx, gy)}$.`, T`$X_1 = ${vek(x0, y0)} ${max ? '+' : '-'} ${s}\cdot${vek(gx, gy)} = ${vek(x0 + sg * s * gx, y0 + sg * s * gy)}$.`],
    chk: {orakel: 'gradschritt', f: py(f), x0, y0, s: s * sg}, min: 2});
};
GEN.gr_schritt = () => B.grschritt(f2Zufall(), pick([-1, 1, 2]), pick([-1, 1, 2]), pick([0.1, 0.05, 0.2, 0.5]), pick([true, false]));

const NEWTB = [
  {f: 'Wie schnell konvergiert das Newton-Verfahren in der N\u00e4he einer einfachen Nullstelle?', ok: ['quadratisch, die richtigen Stellen verdoppeln sich', 'Folie Woche 12, Konvergenzordnung.'],
    falsch: [['linear', 'Das ist typisch f\u00fcr das Gradientenverfahren oder die Bisektion.'], ['gar nicht, es braucht immer eine D\u00e4mpfung des Schritts', 'Nahe der L\u00f6sung konvergiert es ohne D\u00e4mpfung.'], ['in genau einem Schritt', 'Nur bei linearen Gleichungen.']], h: 'Woche 12.', z: 'Fehler im Quadrat.'},
  {f: 'Wozu dient das ged\u00e4mpfte Newton-Verfahren?', ok: ['Es verkleinert den Schritt, bis $\\lVert F\\rVert$ abnimmt', 'Folie Woche 12, Abbrechen und D\u00e4mpfung.'],
    falsch: [['Es macht die Konvergenz kubisch', 'Es verbessert die Robustheit, nicht die Ordnung.'], ['Es ersetzt die Jacobi-Matrix durch den Gradienten und spart Rechenzeit', 'Das w\u00e4re ein Gradientenverfahren.'], ['Es braucht keinen Startwert', 'Jedes Newton-Verfahren braucht einen.']], h: 'Woche 12.', z: 'Schrittweite halbieren.'},
  {f: 'Warum kann das Gradientenverfahren mit fester Schrittweite um das Optimum herumspringen?', ok: ['Der Schritt w\u00e4chst mit dem Gradienten und schiesst \u00fcbers Ziel', 'Folie Woche 9, Gradientenverfahren zur Maximumsuche: Schrittweite anpassen.'],
    falsch: [['weil der Gradient im Optimum unendlich gross wird und alles sprengt', 'Er wird null.'], ['weil es die Jacobi-Matrix invertiert', 'Das tut Newton.'], ['weil es nur f\u00fcr Polynome funktioniert', 'Es funktioniert f\u00fcr glatte Funktionen.']], h: 'Woche 9 und 13.', z: 'Schrittweite.'}
];
GEN.nw_begriff = () => ausListe('newton', NEWTB);

// ---------- Richtig oder falsch ----------
RF.grenz = [
  [T`$\lim\limits_{n\to\infty}\frac{1}{n} = 0$, obwohl kein Folgenglied 0 ist.`, true, 'Grenzwert heisst beliebig nahe, nicht erreicht.'],
  [T`Eine Folge mit $\lvert a_n\rvert \to \infty$ hat den Grenzwert $\infty$ und konvergiert.`, false, 'Bestimmte Divergenz ist keine Konvergenz.'],
  [T`$\infty - \infty$ ergibt immer 0.`, false, 'Unbestimmt: $\\sqrt{n^2 + n} - n \\to \\frac12$.'],
  [T`Bei gleichem Grad von Z\u00e4hler und Nenner ist der Grenzwert der Quotient der f\u00fchrenden Koeffizienten.`, true, 'Durch die h\u00f6chste Potenz teilen.'],
  [T`$\lim\limits_{n\to\infty} q^n = 0$ f\u00fcr $\lvert q\rvert < 1$.`, true, 'Exponentielles Abfallen, Woche 2.'],
  [T`$(-1)^n$ konvergiert gegen 0, weil sich die Glieder im Mittel aufheben.`, false, 'Zwei H\u00e4ufungspunkte $\\pm1$: divergent.']
];
RF.fkt = [
  [T`Bei $\frac{p(x)}{q(x)} \le 0$ darf man mit $q(x)$ multiplizieren, ohne an das Vorzeichen zu denken.`, false, 'Bei $q < 0$ dreht sich das Ungleichheitszeichen: Vorzeichentabelle.'],
  [T`$f(x - 2)$ verschiebt den Graphen um 2 nach rechts.`, true, 'Woche 3, Transformationen.'],
  [T`Eine stetige Funktion ist \u00fcberall differenzierbar.`, false, '$\\lvert x\\rvert$ hat bei 0 einen Knick.'],
  [T`Stetig bei $x_0$ heisst: linker und rechter Grenzwert gleich dem Funktionswert.`, true, 'Woche 4.'],
  [T`Die Nennernullstelle geh\u00f6rt bei $\le 0$ zur L\u00f6sungsmenge.`, false, 'Dort ist der Bruch nicht definiert.'],
  [T`$y = -f(x)$ spiegelt den Graphen an der $x$-Achse.`, true, 'Der Funktionswert wechselt das Vorzeichen.']
];
RF.abl = [
  [T`$(uv)' = u'v'$`, false, "Produktregel: $u'v + uv'$."],
  [T`$\left(e^{3x}\right)' = 3e^{3x}$`, true, 'Kettenregel, innere Ableitung 3.'],
  [T`$\left(\frac1x\right)' = -\frac{1}{x^2}$`, true, '$x^{-1}$ abgeleitet.'],
  [T`$(\sin 2x)' = \cos 2x$`, false, 'Innere Ableitung: $2\\cos 2x$.'],
  [T`$(\ln x)' = \frac1x$ f\u00fcr $x > 0$.`, true, 'Woche 12.'],
  [T`Die Tangente in $x_0$ ist $y = f(x_0) + f'(x_0)(x - x_0)$.`, true, 'Punkt-Steigungs-Form.']
];
RF.kurv = [
  [T`$f'(x_0) = 0$ und $f''(x_0) > 0$ heisst lokales Minimum.`, true, 'Linksgekr\u00fcmmt, waagrechte Tangente.'],
  [T`Jeder station\u00e4re Punkt ist ein Extremum.`, false, '$x^3$ bei 0: Sattelpunkt.'],
  [T`Das globale Maximum auf $[a, b]$ kann am Rand liegen, auch wenn dort $f' \ne 0$.`, true, 'Randpunkte immer pr\u00fcfen.'],
  [T`$f'' < 0$ heisst linksgekr\u00fcmmt.`, false, '$f\'\' < 0$: rechtsgekr\u00fcmmt (wie ein Maximum).'],
  [T`Ein Wendepunkt braucht einen Vorzeichenwechsel von $f''$.`, true, '$x^4$ hat $f\'\'(0) = 0$, aber keinen Wendepunkt.'],
  [T`Bei der Optimierung setzt man zuerst die Nebenbedingung ein.`, true, 'Dann bleibt eine Variable.']
];
RF.int = [
  [T`$\int_a^b f\,dx$ ist immer die Fl\u00e4che zwischen Graph und $x$-Achse.`, false, 'Das ist die Bilanz, Teile unter der Achse z\u00e4hlen negativ.'],
  [T`$\int x^{-2}dx = -x^{-1} + c$`, true, 'Potenzregel mit $r = -2$.'],
  [T`$\int_a^b f\,dx = -\int_b^a f\,dx$`, true, 'Grenzen tauschen wechselt das Vorzeichen.'],
  [T`$\int_0^1(f\cdot g)\,dx = \int_0^1 f\,dx\cdot\int_0^1 g\,dx$`, false, 'Das Integral ist nur linear, nicht multiplikativ.'],
  [T`Die Fl\u00e4che zwischen zwei Graphen ist $\int(\text{oben} - \text{unten})\,dx$ zwischen den Schnittstellen.`, true, 'Woche 11.'],
  [T`Jede stetige Funktion auf $[a, b]$ ist integrierbar.`, true, 'Woche 11: differenzierbar, stetig, integrierbar.']
];
RF.explog = [
  [T`$\ln(e^x) = x$ f\u00fcr alle $x$.`, true, 'Umkehrfunktionen.'],
  [T`$\ln(a + b) = \ln a + \ln b$`, false, 'Nur f\u00fcr Produkte.'],
  [T`L'H\u00f4pital darf man nur bei $\frac00$ oder $\frac\infty\infty$ anwenden.`, true, 'Sonst falsches Ergebnis.'],
  [T`$\lim\limits_{x\to0}\frac{\sin x}{x} = 1$`, true, 'L\'H\u00f4pital oder Taylor.'],
  [T`Bei L'H\u00f4pital leitet man den Bruch mit der Quotientenregel ab.`, false, 'Z\u00e4hler und Nenner getrennt.'],
  [T`$e^{-t/\tau}$ ist nach $t = \tau$ auf etwa 37 % gefallen.`, true, '$e^{-1} = 0.368$.']
];
RF.umk = [
  [T`$\arcsin(\sin x) = x$ f\u00fcr alle $x$.`, false, 'Nur f\u00fcr $x \\in [-\\frac\\pi2, \\frac\\pi2]$.'],
  [T`$(f^{-1})'(y_0) = \frac{1}{f'(x_0)}$ mit $f(x_0) = y_0$.`, true, 'Woche 1.'],
  [T`$\arctan$ ist auf ganz $\mathbb R$ definiert.`, true, 'Wertebereich $(-\\frac\\pi2, \\frac\\pi2)$.'],
  [T`$(\arccos x)' = \frac{1}{\sqrt{1 - x^2}}$`, false, 'Mit Minus.'],
  [T`$a\cos\omega t + b\sin\omega t = r\cos(\omega t + \varphi_0)$ mit $r = \sqrt{a^2 + b^2}$.`, true, 'Woche 2.'],
  [T`Eine Funktion mit $f'(x) > 0$ auf einem Intervall ist dort umkehrbar.`, true, 'Streng monoton.']
];
RF.vol = [
  [T`Rotation um die $x$-Achse: $V = \pi\int_a^b f(x)^2\,dx$.`, true, 'Kreisscheiben.'],
  [T`Rotation um die $y$-Achse: $V = \pi\int_a^b f(x)^2\,dx$ mit denselben Grenzen.`, false, 'Nach $x$ aufl\u00f6sen und \u00fcber $y$ integrieren.'],
  [T`Der Mittelwert von $\sin$ \u00fcber eine ganze Periode ist 0.`, true, 'Fl\u00e4chen heben sich auf.'],
  [T`Der Mittelwert ist der Mittelwert der Randwerte.`, false, 'Nur bei linearen Funktionen.'],
  [T`Die Kugel mit Radius $R$ entsteht aus $\sqrt{R^2 - x^2}$ und hat $V = \frac43\pi R^3$.`, true, 'Woche 3.'],
  [T`Bei bekanntem Querschnitt $Q(x)$ ist $V = \int Q(x)\,dx$.`, true, 'Woche 3.']
];
RF.subst = [
  [T`Bei der Substitution im bestimmten Integral muss man die Grenzen mitsubstituieren.`, true, 'Oder zur\u00fcck substituieren.'],
  [T`$\int x\,e^x dx = x\,e^x - e^x + c$`, true, 'Partielle Integration.'],
  [T`$\int\frac{1}{x^2 + 1}dx = \ln(x^2 + 1) + c$`, false, 'Das ist $\\arctan x$.'],
  [T`Partielle Integration ist die Umkehrung der Produktregel.`, true, 'Woche 4.'],
  [T`$\int\frac{f'(x)}{f(x)}dx = \ln\lvert f(x)\rvert + c$`, true, 'Spezialfall der Substitution.'],
  [T`$\int\sin^2x\,dx = \frac{\sin^3 x}{3} + c$`, false, 'Mit $\\sin^2 = \\frac12 - \\frac12\\cos 2x$.']
];
RF.uneig = [
  [T`$\int_1^\infty x^{-p}dx$ konvergiert f\u00fcr $p > 1$.`, true, 'Woche 5.'],
  [T`$\int_0^1 x^{-p}dx$ konvergiert f\u00fcr $p > 1$.`, false, 'An der Polstelle umgekehrt: $p < 1$.'],
  [T`Wenn $f(x) \to 0$ f\u00fcr $x\to\infty$, konvergiert $\int_1^\infty f\,dx$.`, false, '$\\frac1x$ als Gegenbeispiel.'],
  [T`Kurvenl\u00e4nge: $L = \int_a^b\sqrt{1 + f'(x)^2}\,dx$.`, true, 'Woche 5.'],
  [T`Mantelfl\u00e4che: $M = 2\pi\int f\,dx$.`, false, 'Der Faktor $\\sqrt{1 + f\'^2}$ fehlt.'],
  [T`$\int_0^\infty e^{-kt}dt = \frac1k$ f\u00fcr $k > 0$.`, true, 'Zeitkonstante.']
];
RF.param = [
  [T`Der Geschwindigkeitsvektor $\vec r\,'(t)$ ist tangential zur Bahn.`, true, 'Woche 6.'],
  [T`Die Bahngeschwindigkeit ist $\dot x + \dot y$.`, false, '$\\sqrt{\\dot x^2 + \\dot y^2}$.'],
  [T`Der Kreis $\vec r(t) = (R\cos t, R\sin t)$ hat \u00fcberall den Kr\u00fcmmungsradius $R$.`, true, 'Woche 7.'],
  [T`Je gr\u00f6sser der Kr\u00fcmmungsradius, desto st\u00e4rker die Kr\u00fcmmung.`, false, 'Umgekehrt.'],
  [T`Die Normalparabel ist im Scheitel am st\u00e4rksten gekr\u00fcmmt.`, true, '$\\rho = 0.5$ bei $x = 0$.'],
  [T`Kurvenl\u00e4nge: $L = \int\sqrt{\dot x^2 + \dot y^2}\,dt$.`, true, 'Woche 6.']
];
RF.hyp = [
  [T`$\cosh^2 x - \sinh^2 x = 1$`, true, 'Formelblatt.'],
  [T`$(\cosh x)' = -\sinh x$`, false, 'Ohne Minus.'],
  [T`$\sinh$ ist ungerade, $\cosh$ ist gerade.`, true, 'Aus der Definition mit $e^{\\pm x}$.'],
  [T`$\operatorname{arsinh}x = \ln\left(x + \sqrt{x^2 + 1}\right)$`, true, 'Formelblatt.'],
  [T`$\tanh x$ liegt immer zwischen $-1$ und $1$.`, true, 'Horizontale Asymptoten.'],
  [T`$\cosh x \ge 1$ f\u00fcr alle $x$.`, true, 'Minimum bei 0.']
];
RF.reihe = [
  [T`$\sum_{k=0}^\infty q^k = \frac{1}{1 - q}$ f\u00fcr $\lvert q\rvert < 1$.`, true, 'Woche 11.'],
  [T`Die harmonische Reihe $\sum\frac1k$ konvergiert.`, false, 'Sie divergiert.'],
  [T`$\sum\frac{(-1)^k}{k}$ konvergiert.`, true, 'Leibnizkriterium.'],
  [T`Ergibt das Quotientenkriterium $L = 1$, divergiert die Reihe.`, false, 'Keine Aussage.'],
  [T`Wenn $a_k \not\to 0$, divergiert $\sum a_k$.`, true, 'Nullfolgenkriterium.'],
  [T`$\sum\frac{1}{k^p}$ konvergiert f\u00fcr $p > 1$.`, true, 'Woche 11.']
];
RF.taylor = [
  [T`$T_n$ stimmt mit $f$ in $x_0$ im Wert und in den ersten $n$ Ableitungen \u00fcberein.`, true, 'Definition, Woche 13.'],
  [T`Der Koeffizient von $(x - x_0)^k$ ist $f^{(k)}(x_0)$.`, false, 'Durch $k!$ teilen.'],
  [T`$\sin x \approx x - \frac{x^3}{6}$ f\u00fcr kleine $x$.`, true, '$T_3$ von $\\sin$.'],
  [T`Im Restglied wird $f^{(n+1)}$ an einer Stelle zwischen $x_0$ und $x$ ausgewertet.`, true, 'Lagrange, Woche 15.'],
  [T`Die Taylor-Reihe jeder Funktion konvergiert gegen die Funktion.`, false, 'Gegenbeispiel: $e^{-1/x^2}$ (mit 0 in $x = 0$) hat $T_n = 0$.'],
  [T`$e^{ix} = \cos x + i\sin x$`, true, 'Euler.']
];
RF.four = [
  [T`F\u00fcr ungerade $v(t)$ sind alle $a_k^* = 0$.`, true, 'Auch $a_0^*$.'],
  [T`$a_0^*$ ist der Mittelwert von $v$ \u00fcber eine Periode.`, true, 'Formelblatt: $\\frac1T\\int v\\,dt$.'],
  [T`Die Fourier-Approximation $u_n^*$ minimiert $\lVert v - u_n\rVert$ unter allen trigonometrischen Polynomen vom Grad $n$.`, true, 'Projektion, Woche 1 und 2.'],
  [T`$\lVert v - u_n^*\rVert$ w\u00e4chst mit $n$.`, false, 'Bessel: Der Fehler nimmt ab.'],
  [T`$c_k^* = \frac12(a_k^* + i\,b_k^*)$`, false, 'Minus: $\\frac12(a_k^* - i\\,b_k^*)$.'],
  [T`Bei Periode $T$ ist $\omega_0 = \frac{2\pi}{T}$.`, true, 'Formelblatt.']
];
RF.lap = [
  [T`$\mathcal L(1) = \frac1s$`, true, 'Tabelle.'],
  [T`$\mathcal L(\sin\omega t) = \frac{s}{s^2 + \omega^2}$`, false, 'Das ist $\\cos$, $\\sin$ hat $\\omega$ im Z\u00e4hler.'],
  [T`$\mathcal L(e^{-at}f(t)) = F(s + a)$`, true, 'D\u00e4mpfungssatz.'],
  [T`$e^{-as}F(s)$ geh\u00f6rt zu $\varepsilon(t - a)f(t - a)$.`, true, 'Verschiebungssatz.'],
  [T`$\mathcal L(f\cdot g) = F\cdot G$`, false, 'Das gilt f\u00fcr die Faltung, nicht f\u00fcr das Produkt.'],
  [T`$\mathcal L(t^n) = \frac{n!}{s^{n+1}}$`, true, 'Tabelle.']
];
RF.dgl = [
  [T`$\mathcal L(y'') = s^2Y - s\,y(0) - y'(0)$`, true, 'Woche 5.'],
  [T`Konjugiert komplexe Pole von $Y(s)$ ergeben Schwingungen.`, true, '$(s + a)^2 + \\omega^2$.'],
  [T`Pole mit positivem Realteil geben abklingende L\u00f6sungen.`, false, 'Sie wachsen.'],
  [T`Bei Laplace muss man die Anfangswerte am Schluss noch einsetzen.`, false, 'Sie stecken schon in $sY - y(0)$.'],
  [T`$y' + ay = b$ mit $a > 0$ strebt gegen $\frac ba$.`, true, 'Station\u00e4rer Wert.'],
  [T`Ein doppelter Pol bei $-a$ gibt $t\,e^{-at}$.`, true, 'Tabelle.']
];
RF.part = [
  [T`Bei $f_x$ wird $y$ wie eine Konstante behandelt.`, true, 'Woche 7.'],
  [T`Die Richtungsableitung in Richtung $\vec v$ ist $\nabla f\cdot\vec v$, egal wie lang $\vec v$ ist.`, false, 'Nur f\u00fcr $\\lVert\\vec v\\rVert = 1$.'],
  [T`Der Gradient steht senkrecht auf der H\u00f6henlinie.`, true, 'Woche 9.'],
  [T`$\lVert\nabla f\rVert$ ist die maximale Steigung.`, true, 'Woche 9.'],
  [T`Die Tangentialebene ist $z = f_x(x - x_0) + f_y(y - y_0)$.`, false, 'Der Term $f(x_0, y_0)$ fehlt.'],
  [T`$\nabla f$ zeigt in Richtung des steilsten Abstiegs.`, false, 'Anstieg.']
];
RF.extr = [
  [T`$\det H > 0$ und $f_{xx} < 0$: lokales Maximum.`, true, 'Woche 10.'],
  [T`$\det H < 0$: Sattelpunkt.`, true, 'Indefinit.'],
  [T`$\det H = 0$: sicher kein Extremum.`, false, 'Keine Aussage.'],
  [T`An einem lokalen Extremum im Innern gilt $\nabla f = \vec 0$.`, true, 'Notwendige Bedingung.'],
  [T`Ist $f_{xx} = 0$, dann ist $\det H \le 0$.`, true, '$\\det H = -f_{xy}^2$.'],
  [T`Die Hesse-Matrix ist bei glatten Funktionen symmetrisch.`, true, 'Satz von Schwarz.']
];
RF.reg = [
  [T`Die Normalgleichungen lauten $A^TA\,\vec p = A^T\vec y$.`, true, 'Woche 11.'],
  [T`Der Residuenvektor steht senkrecht auf allen Spalten von $A$.`, true, 'Projektion.'],
  [T`Die Regressionsgerade geht immer durch den ersten Datenpunkt.`, false, 'Sie geht durch $(\\bar x\\,|\\,\\bar y)$.'],
  [T`$y = \alpha e^{\beta x}$ kann man direkt linear fitten.`, false, 'Nichtlinear in $\\beta$, erst logarithmieren.'],
  [T`Bei der Approximation von Funktionen ersetzen Integrale die Skalarprodukte.`, true, 'Woche 1.'],
  [T`Mehr Basisfunktionen k\u00f6nnen die Fehlerquadratsumme nie erh\u00f6hen.`, true, 'Der alte Fit ist ein Spezialfall.']
];
RF.newton = [
  [T`Newton f\u00fcr Systeme: $F'(X_k)\,\Delta X = -F(X_k)$.`, true, 'Woche 12.'],
  [T`Newton konvergiert von jedem Startwert aus.`, false, 'Nur nahe der L\u00f6sung sicher.'],
  [T`Der Gradientenschritt zum Minimum geht in Richtung $-\nabla f$.`, true, 'Steilster Abstieg.'],
  [T`Das Gradientenverfahren konvergiert quadratisch.`, false, 'Meist linear.'],
  [T`Die Jacobi-Matrix enth\u00e4lt in Zeile $i$ den Gradienten von $F_i$.`, true, 'Woche 12.'],
  [T`Newton f\u00fcr $f(x) = 0$: $x_{k+1} = x_k - \frac{f(x_k)}{f'(x_k)}$.`, true, 'Tangentennullstelle.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.k_grenz = () => kette('grenz', 'Grenzwerte', 'Drei Grenzwerte, je mit anderer Methode.', [GEN.g_rat(), GEN.g_wurzel(), GEN.g_x0()]);
GEN.k_fkt = () => { const p = pick([1, 3, 4]), q = pick([3, 2]), r = pick([2, 1]), s = pick([1, 5]); if (p * r === s * q) return null; return kette('fkt', 'Funktionen st\u00fcckweise', 'Ungleichung, Stetigkeit und \u00dcbergang ohne Knick.', [B.fungl({p, q, r, s, sg: pick([1, -1])}), B.fstetig({a: pick([2, 4]), b: pick([-1, 3]), c: pick([1, -2]), x0: pick([1, 2])}), B.fknick({a: pick([0.5, 2]), x0: pick([2, 3])})]); };
GEN.k_abl = () => kette('abl', 'Ableiten und Tangente', 'Ableitungsregeln, dann Tangente.', [GEN.a_regel(), GEN.a_regel(), GEN.a_tang()]);
GEN.k_kurv = () => { const k = kubZufall(); return kette('kurv', 'Kurvendiskussion', T`$f(x) = ${tex(kubik(k))}$`, [setFrage(B.kextrem(k), 'Wo liegen lokales Maximum und Minimum?'), setFrage(B.kwende(k), 'Wo liegt der Wendepunkt, und wie ist $f$ links davon gekr\u00fcmmt?'), B.atang({c: [k.c, k.k * k.p * k.q, -k.k * (k.p + k.q) / 2, k.k / 3], x0: k.q + 1})]); };
GEN.k_int = () => { const p = pick([-2, -1, 0]), q = p + pick([2, 3]), kk = pick([1, 2]); return kette('int', 'Fl\u00e4chen', 'Fl\u00e4chenbilanz gegen Fl\u00e4che.', [B.izwischen({p, q}), B.iflaeche({k: kk, b: kk + pick([1, 2])}), GEN.i_best()]); };
GEN.k_explog = () => kette('explog', 'Exponential und L\'H\u00f4pital', 'Drei Aufgaben aus Woche 12 bis 15.', [GEN.e_entl(), GEN.e_lhop(), GEN.e_trig()]);
GEN.k_umk = () => kette('umk', 'Umkehrfunktion', '', [GEN.u_ablumk(), GEN.u_arc(), GEN.u_schw()]);
GEN.k_vol = () => kette('vol', 'Volumen und Mittelwert', 'Rotation um beide Achsen, dann Mittelwert.', [GEN.v_rotx(), GEN.v_roty(), GEN.v_mittel()]);
GEN.k_subst = () => kette('subst', 'Integrationstechniken', '', [GEN.s_sub(), GEN.s_part(), GEN.s_arctan()]);
GEN.k_uneig = () => kette('uneig', 'Uneigentlich, L\u00e4nge, Mantel', 'Woche 5 am St\u00fcck.', [GEN.n_pot(), GEN.n_laenge(), GEN.n_mantel()]);
GEN.k_param = () => kette('param', 'Bahnkurve', 'Woche 6 und 7.', [GEN.p_tang(), GEN.p_kr(), GEN.p_laenge()]);
GEN.k_hyp = () => kette('hyp', 'Hyperbelfunktionen', 'Gleichung, Ableitung, Begriff.', [GEN.h_glg(), GEN.h_abl(), GEN.h_begriff()]);
GEN.k_reihe = () => kette('reihe', 'Reihen', 'Geometrische Reihe und Quotientenkriterium.', [GEN.r_geo(), GEN.r_quot(), GEN.r_begriff()]);
GEN.k_taylor = () => { const x0 = pick([4, 9, 16]); return kette('taylor', 'Taylor-Polynom von Wurzel', T`$f(x) = \sqrt x$ um $x_0 = ${x0}$.`, [B.tpoly('sqrt', {x0}), B.tnaeh({x0, h: pick([0.1, 0.5, 1])}), GEN.t_rest()]); };
GEN.k_four = () => { const s = sigZufall(); return kette('four', 'Fourier-Analyse eines Signals', SIG[s.art](s.A).txt + ', $2\\pi$-periodisch fortgesetzt.', [B.fokoeff(Object.assign({}, s, {k: 1}), true), B.fokoeff(Object.assign({}, s, {k: 2}), true), B.foenergie(Object.assign({}, s, {n: pick([1, 3])}), true)]); };
GEN.k_lap = () => kette('lap', 'Laplace hin und zur\u00fcck', '', [GEN.l_hin(), GEN.l_rueck(), GEN.l_versch()]);
GEN.k_dgl = () => { const d = pick([1, 2, 3]), w = pick([2, 4, 5]), y0 = pick([1, 3]), v0 = pick([0, 2]); return kette('dgl', 'Anfangswertproblem mit Laplace', T`$y'' + ${2 * d}y' + ${d * d + w * w}y = 0$, $y(0) = ${y0}$, $y'(0) = ${v0}$.`, [B.dYs({a1: 2 * d, a0: d * d + w * w, y0, v0}), B.dzweit({d, w, y0, v0}), GEN.d_erst()]); };
GEN.k_part = () => { const p = f2Zufall(), x0 = pick([-1, 1, 2]), y0 = pick([1, 2]); return kette('part', 'Funktion zweier Variablen', T`$f(x, y) = ${tex(f2(p))}$, Punkt $(${x0}\,|\,${y0})$.`, [B.pagrad(p, x0, y0), B.paebene(p, x0, y0), B.parichtung(p, x0, y0, 3, 4)]); };
GEN.k_extr = () => kette('extr', 'Extrema in zwei Variablen', 'Station\u00e4re Punkte und Hesse-Kriterium.', [GEN.x_quad(), GEN.x_kub(), GEN.x_hesse()]);
GEN.k_reg = () => kette('reg', 'Regression', '', [GEN.r_gerade(), GEN.r_ansatz(), GEN.r_funk()]);
GEN.k_newton = () => kette('newton', 'Iterationsverfahren', 'Newton und Gradientenverfahren.', [GEN.nw_1d(), GEN.nw_2d(), GEN.gr_schritt()]);

// Vorzeichen glaetten: "a + -b" wird "a - b", "a - -b" wird "a + b", "-1^2" wird "(-1)^2".
function glatt(s) {
  return s.replace(/\+ -(?=[\d\\a-z(])/g, '- ').replace(/- -(?=[\d\\a-z(])/g, '+ ').replace(/\\cdot\s*(-[\d.]+)/g, '\\cdot($1)')
    .replace(/(^|[{ (])(-[\d.]+)\^/g, '$1($2)^').replace(/(^|[^\d.\\])0s \+ /g, '$1');
}
function glaetten(o) {
  if (typeof o === 'string') return glatt(o);
  if (Array.isArray(o)) return o.map(glaetten);
  if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = k === 'chk' || k === 'wert' ? o[k] : glaetten(o[k]); return r; }
  return o;
}
function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return glaetten(q); } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
