// Aufgabengeneratoren fuer den Trainer Mathematik Einstieg (Niveau Berufsmatura Technik)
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
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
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
// ---------- Mathematik Einstieg: Hilfen ----------
const ganz = x => Math.abs(x - Math.round(x)) < 1e-9;
const pz = x => (x < 0 ? '(' + zahl(x) + ')' : zahl(x));
const Y = 'y', Z = 'z';
const PTB = [0.5, 1.3, 3.7];
const VORS = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, '\\mu '], [1e-9, 'n'], [1e-12, 'p']];
function si(x, u, sig = 3) {
  const a = Math.abs(x);
  for (const [f, p] of VORS) if (a >= f * 0.9995 || f === 1e-12) return zahl(x / f, sig) + '\\,\\mathrm{' + p + u + '}';
  return zahl(x, sig);
}
// Loesungsmenge als Text, Wert sortiert
function loes(xs, warum, sig = 4) {
  const s = xs.slice().sort((a, b) => a - b);
  const text = !s.length ? 'keine L\u00f6sung' : s.length === 1 ? M('x = ' + zn(s[0], sig)) : s.map((x, i) => M('x_' + (i + 1) + ' = ' + zn(x, sig))).join(', ');
  return {text, wert: s.map(r6), warum};
}
const apot = (e, v = 'a') => (e === 0 ? '1' : e === 1 ? v : v + '^{' + zn(e) + '}');
const mono = (c, e, v = 'a') => { const p = apot(e, v); return c === 1 ? p : p === '1' ? String(c) : c + p; };
const det3 = A => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);

// ---------- 1 Terme und Bruchterme ----------
B.tbinom = ({a, b, art}) => {
  const u = mul(a, X);
  const orig = art === 'plus' ? pw(add(u, b), 2) : art === 'minus' ? pw(add(u, -b), 2) : mul(add(u, b), add(u, -b));
  const s = art === 'plus' ? 1 : -1;
  const ok = poly(art === 'pm' ? [-b * b, 0, a * a] : [b * b, 2 * s * a * b, a * a]);
  const f = (c, w) => fo(poly(c), X, PT, w);
  const falsch = art === 'pm' ? [
    f([b * b, 0, a * a], T`$${b} \cdot (-${b}) = -${b * b}$: Das letzte Glied ist negativ.`),
    f([-b * b, -2 * a * b, a * a], 'Die Mischglieder heben sich auf: $+abx - abx = 0$.'),
    f([b * b, -2 * a * b, a * a], T`Das w\u00e4re $(${a}x - ${b})^2$.`),
    f([-b * b, 0, a], T`Auch der Faktor vor $x$ wird quadriert: $(${a}x)^2 = ${a * a}x^2$.`),
    f([-b, 0, a * a], T`Auch $${b}$ wird quadriert.`)
  ] : [
    f([b * b, 0, a * a], 'Das Mischglied $2uv$ fehlt: $(u \\pm v)^2 \\ne u^2 \\pm v^2$.'),
    f([b * b, s * a * b, a * a], 'Das Mischglied ist $2uv$: Der Faktor 2 fehlt.'),
    f([b * b, 2 * s * a * b, a], T`Auch der Faktor vor $x$ wird quadriert: $(${a}x)^2 = ${a * a}x^2$.`),
    f([b * b, -2 * s * a * b, a * a], s > 0 ? 'Vorzeichen: Bei $(u + v)^2$ ist das Mischglied positiv.' : 'Vorzeichen: Bei $(u - v)^2$ ist das Mischglied negativ.'),
    f([-b * b, 2 * s * a * b, a * a], 'Das letzte Glied $v^2$ ist immer positiv.')
  ];
  return sc('terme', {frage: T`Multipliziere aus: $${tex(orig)}$`,
    ok: fo(ok, X, PT, art === 'pm' ? 'Dritte binomische Formel: $(u + v)(u - v) = u^2 - v^2$.' : (s > 0 ? 'Erste' : 'Zweite') + ' binomische Formel.'),
    falsch, hinweis: 'Binomische Formeln: $(u \\pm v)^2 = u^2 \\pm 2uv + v^2$ und $(u + v)(u - v) = u^2 - v^2$.',
    zw: T`$u = ${a}x$, $v = ${b}$`,
    weg: art === 'pm' ? [T`$u^2 = ${a * a}x^2$, $v^2 = ${b * b}$.`, T`$${tex(orig)} = ${tex(ok)}$.`]
      : [T`$u^2 = ${a * a}x^2$, $2uv = ${2 * a * b}x$, $v^2 = ${b * b}$.`, T`$${tex(orig)} = ${tex(ok)}$.`],
    chk: {orakel: 'werte', f: py(orig), pts: PT}, min: 1});
};
GEN.t_binom = () => B.tbinom({a: pick([2, 3, 4, 5]), b: pick([1, 2, 3, 5, 7]), art: pick(['plus', 'minus', 'pm'])});

B.tfaktor = (art, p) => {
  const f = (e, w) => fo(e, X, PT, w);
  let orig, ok, falsch, zw, weg, hinweis;
  if (art === 'aus') {
    const {k, m} = p;
    orig = poly([0, k * m, k]);
    ok = mul(k, X, add(X, m));
    falsch = [f(mul(X, add(mul(k, X), m)), T`Auch aus $${tex(mul(k * m, X))}$ den Faktor $${k}$ herausnehmen.`),
      f(mul(k, X, add(X, -m)), 'Vorzeichen in der Klammer: Ausmultipliziert muss wieder der Term entstehen.'),
      f(mul(k, X, add(mul(k, X), m)), T`Der Faktor $${k}$ steht schon vor der Klammer.`),
      f(mul(k, X, add(X, k * m)), T`$${tex(mul(k * m, X))} : ${k}x = ${m}$, nicht $${k * m}$.`)];
    hinweis = 'Den gr\u00f6ssten gemeinsamen Faktor ausklammern, auch Potenzen von $x$.';
    zw = T`Gemeinsamer Faktor: $${k}x$`;
    weg = [T`$${tex(orig)} = ${k}x \cdot x + ${k}x \cdot ${pz(m)}$.`, T`$= ${tex(ok)}$.`];
  } else if (art === 'binom') {
    const {a, b, s} = p;
    orig = poly([b * b, 2 * s * a * b, a * a]);
    ok = pw(add(mul(a, X), s * b), 2);
    falsch = [f(pw(add(mul(a, X), -s * b), 2), 'Vorzeichen: Das Mischglied zeigt, ob $+$ oder $-$ in die Klammer geh\u00f6rt.'),
      f(mul(add(mul(a, X), b), add(mul(a, X), -b)), 'Das ergibt $u^2 - v^2$ ohne Mischglied.'),
      f(pw(add(mul(a, X), s * b * b), 2), T`$v$ ist die Wurzel aus $${b * b}$.`),
      f(pw(add(mul(a * a, X), s * b), 2), T`$u$ ist die Wurzel aus $${a * a}x^2$.`)];
    hinweis = 'Binomische Formel r\u00fcckw\u00e4rts: zwei Quadrate erkennen, dann das Mischglied $2uv$ pr\u00fcfen.';
    zw = T`$u^2 = ${tex(pw(mul(a, X), 2))}$, $v^2 = ${b * b}$, Mischglied $2uv = ${2 * a * b}x$`;
    weg = [T`$u = ${tex(mul(a, X))}$, $v = ${b}$, $2uv = ${2 * a * b}x$ passt.`, T`$${tex(orig)} = ${tex(ok)}$.`];
  } else {
    const {r1, r2} = p;
    orig = poly([r1 * r2, -(r1 + r2), 1]);
    ok = mul(add(X, -r1), add(X, -r2));
    falsch = [f(mul(add(X, r1), add(X, r2)), 'Vorzeichen: $(x - x_1)(x - x_2)$ hat die Nullstellen $x_1$ und $x_2$.'),
      f(mul(add(X, -r1), add(X, r2)), 'Probe: Ausmultipliziert gibt das ein anderes Glied mit $x$.'),
      f(mul(add(X, r1), add(X, -r2)), 'Probe: Ausmultipliziert gibt das ein anderes Glied mit $x$.'),
      f(mul(add(X, -(r1 * r2)), add(X, -1)), T`Das Produkt stimmt, aber die Summe der Zahlen muss $${r1 + r2}$ sein.`)];
    hinweis = 'Vieta: zwei Zahlen suchen, deren Produkt $q$ und deren Summe $-p$ ist.';
    zw = T`Produkt $${r1 * r2}$, Summe $${r1 + r2}$`;
    weg = [T`$${r1} \cdot ${pz(r2)} = ${r1 * r2}$ und $${r1} + ${pz(r2)} = ${r1 + r2}$.`, T`$${tex(orig)} = ${tex(ok)}$.`];
  }
  return sc('terme', {frage: T`Zerlege in Faktoren: $${tex(orig)}$`, ok: f(ok, 'Ausmultipliziert gibt das wieder den Term.'), falsch,
    hinweis, zw, weg, chk: {orakel: 'werte', f: py(orig), pts: PT}, min: 2});
};
GEN.t_faktor = () => {
  const art = pick(['aus', 'binom', 'tri']);
  if (art === 'aus') { const m = rnd(-7, 7); if (!m) return null; return B.tfaktor(art, {k: pick([2, 3, 4, 5, 6]), m}); }
  if (art === 'binom') return B.tfaktor(art, {a: pick([1, 2, 3, 4, 5]), b: pick([1, 2, 3, 4, 5, 6]), s: pick([1, -1])});
  const r1 = rnd(-7, 7), r2 = rnd(-7, 7);
  if (!r1 || !r2 || r1 === r2) return null;
  return B.tfaktor(art, {r1, r2});
};

B.tbruch = (art, p) => {
  const f = (e, w) => fo(e, X, PTB, w);
  let orig, ok, falsch, zw, weg, frage = 'K\u00fcrze so weit wie m\u00f6glich: ';
  if (art === 'k1') {
    const {a} = p;
    orig = dv(add(pw(X, 2), -a * a), add(pw(X, 2), mul(a, X)));
    ok = dv(add(X, -a), X);
    falsch = [f(dv(-a, X), 'Nur Faktoren k\u00fcrzen, nie einzelne Summanden wie $x^2$.'),
      f(dv(add(X, a), X), T`$x^2 - ${a * a} = (x + ${a})(x - ${a})$: Gek\u00fcrzt wird $(x + ${a})$, \u00fcbrig bleibt $x - ${a}$.`),
      f(dv(add(X, -a), add(X, a)), T`Im Nenner $x$ ausklammern: $x^2 + ${a}x = x(x + ${a})$.`),
      f(add(X, -a), 'Der Nenner $x$ bleibt stehen.')];
    zw = T`$x^2 - ${a * a} = (x + ${a})(x - ${a})$, $x^2 + ${a}x = x(x + ${a})$`;
    weg = [T`Z\u00e4hler $(x + ${a})(x - ${a})$, Nenner $x(x + ${a})$.`, T`$(x + ${a})$ k\u00fcrzen: $${tex(ok)}$ f\u00fcr $x \ne 0$ und $x \ne -${a}$.`];
  } else if (art === 'k2') {
    const {a, q} = p;
    orig = dv(poly([a * q, a + q, 1]), poly([-a * a, 0, 1]));
    ok = dv(add(X, q), add(X, -a));
    falsch = [f(dv(add(X, q), add(X, a)), T`$x^2 - ${a * a} = (x + ${a})(x - ${a})$: Gek\u00fcrzt wird $(x + ${a})$.`),
      f(dv(add(X, -q), add(X, -a)), 'Vorzeichen im Z\u00e4hler: Zur Probe ausmultiplizieren.'),
      f(dv(poly([a * q, a + q]), -a * a), 'Aus Summen k\u00fcrzt man nicht: $x^2$ ist kein Faktor.'),
      f(dv(add(X, a), add(X, -a)), T`Nach dem K\u00fcrzen von $(x + ${a})$ bleibt im Z\u00e4hler $${tex(add(X, q))}$.`)];
    zw = T`Z\u00e4hler $(x + ${a})${tex(mul(1, add(X, q)), '*')}$, Nenner $(x + ${a})(x - ${a})$`;
    weg = [T`Z\u00e4hler $(x + ${a})\left(${tex(add(X, q))}\right)$, Nenner $(x + ${a})(x - ${a})$.`, T`$(x + ${a})$ k\u00fcrzen: $${tex(ok)}$.`];
  } else {
    const {a, b, c} = p;
    orig = add(dv(a, X), neg(dv(b, add(X, c))));
    ok = dv(add(mul(a - b, X), a * c), mul(X, add(X, c)));
    frage = 'Fasse zu einem Bruch zusammen: ';
    falsch = [f(dv(a - b, add(mul(2, X), c)), T`Nenner werden nie addiert: Hauptnenner $x(x + ${c})$.`),
      f(dv(a - b, mul(X, add(X, c))), 'Beim Erweitern auch die Z\u00e4hler mit dem fehlenden Faktor multiplizieren.'),
      f(dv(add(mul(a + b, X), a * c), mul(X, add(X, c))), 'Das Minus gilt f\u00fcr den ganzen zweiten Z\u00e4hler.'),
      f(dv(add(mul(a - b, X), c), mul(X, add(X, c))), T`Ausmultiplizieren: $${tex(mul(a, add(X, c)))} = ${tex(add(mul(a, X), a * c))}$.`)];
    zw = T`Hauptnenner $x(x + ${c})$`;
    weg = [T`Erweitern: $\frac{${tex(mul(a, add(X, c)))}}{x(x + ${c})} - \frac{${tex(mul(b, X))}}{x(x + ${c})}$.`, T`Z\u00e4hler: $${tex(add(mul(a, X), a * c))} - ${tex(mul(b, X))} = ${tex(add(mul(a - b, X), a * c))}$.`];
  }
  return sc('terme', {frage: frage + M(tex(orig)), ok: f(ok, 'Faktorisieren, dann nur gemeinsame Faktoren k\u00fcrzen.'), falsch,
    hinweis: 'Bruchterme: Z\u00e4hler und Nenner faktorisieren, nur Faktoren k\u00fcrzen. Addieren \u00fcber den Hauptnenner.',
    zw, weg, chk: {orakel: 'werte', f: py(orig), pts: PTB}, min: 2});
};
GEN.t_bruch = () => {
  const art = pick(['k1', 'k2', 'add']);
  if (art === 'k1') return B.tbruch(art, {a: pick([2, 3, 4, 5])});
  if (art === 'k2') { const a = pick([2, 3, 4, 5]), q = rnd(-5, 5); if (!q || q === a || q === -a) return null; return B.tbruch(art, {a, q}); }
  const a = pick([1, 2, 3, 5]), b = pick([1, 2, 3, 4]);
  if (a === b) return null;
  return B.tbruch(art, {a, b, c: pick([1, 2, 3, 4])});
};

// ---------- 2 Potenzen, Wurzeln, Logarithmen ----------
B.pgesetz = (art, p) => {
  const o = (e, warum, c) => ({text: M(c === undefined ? apot(e) : mono(c, e)), wert: c === undefined ? r6(e) : [r6(c), r6(e)], warum});
  if (art === 'quot') {
    const {m, n, k} = p, e = m - n + k;
    return sc('potenz', {frage: T`Vereinfache: $\frac{a^{${m}} \cdot a^{-${n}}}{a^{-${k}}}$ (mit $a \ne 0$)`,
      ok: o(e, 'Multiplizieren heisst Exponenten addieren, Dividieren heisst subtrahieren.'),
      falsch: [o(m - n - k, T`Durch $a^{-${k}}$ teilen: $-(-${k}) = +${k}$.`), o(m + n + k, T`Der Exponent $-${n}$ ist negativ.`),
        o(-m * n + k, 'Beim Multiplizieren werden Exponenten addiert, nicht multipliziert.'), o(m - n, T`Der Nenner $a^{-${k}}$ fehlt.`)],
      hinweis: 'Potenzgesetze: $a^m \\cdot a^n = a^{m + n}$ und $\\frac{a^m}{a^n} = a^{m - n}$.',
      zw: T`Z\u00e4hler: $a^{${m} - ${n}} = ${apot(m - n)}$`,
      weg: [T`Z\u00e4hler: $a^{${m} - ${n}} = ${apot(m - n)}$.`, T`Durch $a^{-${k}}$ teilen: $a^{${m - n} + ${k}} = ${apot(e)}$.`],
      chk: {orakel: 'potenz', f: `a**(${m})*a**(${-n})/a**(${-k})`, var: 'a'}, min: 1});
  }
  if (art === 'pot') {
    const {m, n, k} = p, e = m * n + k;
    return sc('potenz', {frage: T`Vereinfache: $\left(a^{${m}}\right)^{${n}} \cdot ${apot(k)}$`,
      ok: o(e, 'Potenz einer Potenz: Exponenten multiplizieren, dann addieren.'),
      falsch: [o(m + n + k, 'Bei $(a^m)^n$ werden die Exponenten multipliziert.'), o(Math.pow(m, n) + k, T`$(a^m)^n = a^{m \cdot n}$, nicht $a^{m^n}$.`),
        o(m * n * k, 'Beim Multiplizieren von Potenzen werden die Exponenten addiert.'), o(m * n, T`Den Faktor $${apot(k)}$ nicht vergessen.`)],
      hinweis: 'Potenzgesetze: $(a^m)^n = a^{m \\cdot n}$ und $a^m \\cdot a^n = a^{m + n}$.',
      zw: T`$\left(a^{${m}}\right)^{${n}} = ${apot(m * n)}$`,
      weg: [T`$\left(a^{${m}}\right)^{${n}} = a^{${m} \cdot ${n}} = ${apot(m * n)}$.`, T`$${apot(m * n)} \cdot ${apot(k)} = a^{${m * n} + ${k}} = ${apot(e)}$.`],
      chk: {orakel: 'potenz', f: `(a**(${m}))**(${n})*a**(${k})`, var: 'a'}, min: 1});
  }
  const {c, m, n} = p, e = 2 * m + n;
  return sc('potenz', {frage: T`Vereinfache: $\left(${c}${apot(m)}\right)^2 \cdot ${apot(n)}$`,
    ok: o(e, 'Jeder Faktor in der Klammer wird quadriert.', c * c),
    falsch: [o(e, T`Auch der Faktor $${c}$ wird quadriert: $${c}^2 = ${c * c}$.`, c), o(e, 'Quadrieren heisst mal sich selbst, nicht mal 2.', 2 * c),
      o(m * m + n, T`$\left(${apot(m)}\right)^2 = ${apot(2 * m)}$, nicht $${apot(m * m)}$.`, c * c), o(2 * m * n, 'Beim Multiplizieren werden die Exponenten addiert.', c * c)],
    hinweis: 'Potenz eines Produkts: $(ca^m)^2 = c^2 a^{2m}$.',
    zw: T`$\left(${c}${apot(m)}\right)^2 = ${mono(c * c, 2 * m)}$`,
    weg: [T`$\left(${c}${apot(m)}\right)^2 = ${c * c}a^{${2 * m}}$.`, T`$${mono(c * c, 2 * m)} \cdot ${apot(n)} = ${mono(c * c, e)}$.`],
    chk: {orakel: 'potenz', f: `(${c}*a**(${m}))**2*a**(${n})`, var: 'a', koef: true}, min: 1});
};
GEN.p_gesetz = () => {
  const art = pick(['quot', 'pot', 'koef']);
  if (art === 'quot') { const p = {m: rnd(2, 7), n: rnd(1, 6), k: rnd(1, 5)}; const e = p.m - p.n + p.k; if (e === 0 || e === 1) return null; return B.pgesetz(art, p); }
  if (art === 'pot') { const p = {m: pick([2, 3, 4, -2, -3]), n: pick([2, 3]), k: pick([-5, -3, -2, -1, 1, 2, 3, 4])}; const e = p.m * p.n + p.k; if (e === 0 || e === 1) return null; return B.pgesetz(art, p); }
  const p = {c: pick([2, 3, 4, 5]), m: pick([2, 3, 4, -1]), n: pick([-5, -3, -2, -1, 1, 2, 3])};
  const e = 2 * p.m + p.n;
  if (e === 0 || e === 1 || p.n === 1) return null;
  return B.pgesetz(art, p);
};

B.pwurzel = ({n, m, k}) => {
  const e = m / n + k;
  const wz = n === 2 ? T`\sqrt{${apot(m, 'x')}}` : T`\sqrt[${n}]{${apot(m, 'x')}}`;
  const xk = apot(k, 'x');
  const o = (w, warum) => ({text: M(apot(w, 'x')), wert: r6(w), warum});
  return sc('potenz', {frage: T`Schreibe als eine Potenz von $x$: $${wz} \cdot ${xk}$ (mit $x > 0$)`,
    ok: o(e, T`$${wz} = x^{${zn(m / n)}}$, dann die Exponenten addieren.`),
    falsch: [o(n / m + k, 'Der Wurzelexponent kommt in den Nenner: $\\sqrt[n]{x^m} = x^{\\frac mn}$.'), o(m * n + k, 'Wurzel heisst Exponent teilen, nicht multiplizieren.'),
      o(m / n * k, 'Beim Multiplizieren werden die Exponenten addiert.'), o((m + k) / n, T`$${xk}$ steht nicht unter der Wurzel.`)],
    hinweis: 'Wurzel als Potenz: $\\sqrt[n]{x^m} = x^{\\frac mn}$, dann Potenzgesetze.',
    zw: T`$${wz} = x^{${zn(m / n)}}$`,
    weg: [T`$${wz} = x^{${zn(m / n)}}$.`, T`$x^{${zn(m / n)}} \cdot ${xk} = x^{${zn(m / n)} + ${k}} = ${apot(e, 'x')}$.`],
    chk: {orakel: 'potenz', f: `(x**(${m}))**(1/${n})*x**(${k})`, var: 'x'}, min: 2});
};
GEN.p_wurzel = () => { const n = pick([2, 3, 4]), m = pick([1, 2, 3, 5, 7]); if (m % n === 0) return null; return B.pwurzel({n, m, k: pick([-2, -1, 1, 2, 3])}); };

B.plogdef = ({b, k}) => {
  const arg = Math.pow(b, k);
  const argT = k >= 0 || b === 10 ? zahl(arg) : T`\frac{1}{${zahl(Math.pow(b, -k))}}`;
  const lg = b === 10 ? '\\lg' : T`\log_{${b}}`;
  return sc('potenz', {frage: T`Berechne ohne Rechner: $${lg}\left(${argT}\right)$`,
    ok: zo(k, T`$${b}^{${k}} = ${argT}$.`),
    falsch: [zo(arg / b, 'Der Logarithmus fragt nach dem Exponenten, nicht nach einem Quotienten.'), zo(-k, T`Vorzeichen: $${b}^{${-k}} = ${zahl(Math.pow(b, -k))}$.`),
      zo(k + 1, T`Exponent nachz\u00e4hlen: $${b}^{${k}} = ${argT}$.`), zo(k - 1, T`Exponent nachz\u00e4hlen: $${b}^{${k}} = ${argT}$.`)],
    hinweis: T`$${lg}(y) = x$ heisst $${b}^x = y$.`,
    zw: T`$${b}^{x} = ${argT}$`,
    weg: [T`$${b}^{${k}} = ${argT}$.`, T`Also $${lg}\left(${argT}\right) = ${k}$.`],
    chk: {orakel: 'wert', f: `log(${arg}, ${b})`}, min: 1});
};
const LGPAAR = [[4, 25], [2, 50], [5, 20], [8, 125], [20, 50], [25, 40], [5, 200]];
const LDPAAR = [[24, 3], [40, 5], [12, 3], [48, 3], [80, 5], [96, 3], [56, 7]];
B.plogsatz = (art, u, v) => {
  const z = (x, warum) => ({text: M(zahl(x, 4)), wert: r6(x), warum});
  if (art === 'summe') {
    const w = Math.log10(u * v);
    return sc('potenz', {frage: T`Berechne ohne Rechner: $\lg ${u} + \lg ${v}$`,
      ok: zo(w, T`$\lg ${u} + \lg ${v} = \lg(${u} \cdot ${v}) = \lg ${u * v}$.`),
      falsch: [z(Math.log10(u + v), '$\\lg u + \\lg v = \\lg(uv)$, nicht $\\lg(u + v)$.'), z(Math.log10(u) * Math.log10(v), 'Logarithmen addieren heisst Argumente multiplizieren.'),
        zo(u * v, T`$${u * v}$ ist das Argument, gesucht ist $\lg ${u * v}$.`), zo(w + 1, T`Nullen z\u00e4hlen: $${u * v} = 10^{${w}}$.`)],
      hinweis: 'Logarithmengesetz: $\\lg u + \\lg v = \\lg(u \\cdot v)$.',
      zw: T`$\lg(${u} \cdot ${v}) = \lg ${u * v}$`,
      weg: [T`$\lg ${u} + \lg ${v} = \lg ${u * v}$.`, T`$${u * v} = 10^{${w}}$, also $${w}$.`],
      chk: {orakel: 'wert', f: `log10(${u})+log10(${v})`}, min: 1});
  }
  const w = Math.log2(u / v);
  return sc('potenz', {frage: T`Berechne ohne Rechner: $\log_2 ${u} - \log_2 ${v}$`,
    ok: zo(w, T`$\log_2 \frac{${u}}{${v}} = \log_2 ${u / v}$.`),
    falsch: [z(Math.log2(u - v), '$\\log u - \\log v = \\log\\frac uv$, nicht $\\log(u - v)$.'), z(Math.log2(u) / Math.log2(v), 'Logarithmen subtrahieren heisst Argumente dividieren.'),
      zo(u / v, T`$${u / v}$ ist das Argument, gesucht ist $\log_2 ${u / v}$.`), zo(w - 1, T`Exponent nachz\u00e4hlen: $2^{${w}} = ${u / v}$.`)],
    hinweis: 'Logarithmengesetz: $\\log_b u - \\log_b v = \\log_b\\frac uv$.',
    zw: T`$\log_2\frac{${u}}{${v}} = \log_2 ${u / v}$`,
    weg: [T`$\log_2 ${u} - \log_2 ${v} = \log_2 ${u / v}$.`, T`$2^{${w}} = ${u / v}$, also $${w}$.`],
    chk: {orakel: 'wert', f: `log(${u},2)-log(${v},2)`}, min: 1});
};
GEN.p_log = () => {
  const art = pick(['def', 'def', 'summe', 'differenz']);
  if (art === 'summe') { const [u, v] = pick(LGPAAR); return B.plogsatz(art, u, v); }
  if (art === 'differenz') { const [u, v] = pick(LDPAAR); return B.plogsatz(art, u, v); }
  const b = pick([2, 3, 5, 10]);
  const k = {2: rnd(-3, 6), 3: rnd(-2, 4), 5: rnd(-2, 3), 10: rnd(-3, 4)}[b];
  if (k === 0 || k === 1) return null;
  return B.plogdef({b, k});
};

B.pdb = (art, p) => {
  const o = (x, warum) => ({text: M(zahl(x, 3) + '\\,\\mathrm{dB}'), wert: r6(x), warum});
  if (art === 'u') {
    const {u1, r} = p, u2 = u1 * r, L = 20 * Math.log10(r);
    const falsch = [o(10 * Math.log10(r), 'F\u00fcr Spannungen gilt der Faktor 20, weil $P \\sim U^2$.'), o(20 * Math.log(r), 'Pegel rechnet man mit $\\lg$ (Basis 10), nicht mit $\\ln$.'),
      o(-L, 'Verh\u00e4ltnis Ausgang durch Eingang: $\\frac{U_2}{U_1}$.')];
    if (u1 < 1 && u2 >= 1) falsch.push(o(L - 60, 'Einheiten angleichen: Millivolt und Volt.'));
    return sc('potenz', {frage: T`Ein Vierpol macht aus $U_1 = ${si(u1, 'V')}$ die Spannung $U_2 = ${si(u2, 'V')}$. Wie gross ist die Spannungsverst\u00e4rkung in dB?`,
      ok: o(L, T`$20\lg\frac{U_2}{U_1} = 20\lg ${zahl(r)}$.`), falsch,
      hinweis: 'Spannungspegel: $L = 20\\lg\\frac{U_2}{U_1}$, Leistungspegel: $L = 10\\lg\\frac{P_2}{P_1}$.',
      zw: T`$\frac{U_2}{U_1} = ${zahl(r)}$`,
      weg: [T`$\frac{U_2}{U_1} = \frac{${si(u2, 'V')}}{${si(u1, 'V')}} = ${zahl(r)}$.`, T`$L = 20\lg ${zahl(r)} = ${zahl(L, 3)}\,\mathrm{dB}$.`],
      chk: {orakel: 'wert', f: `20*log10(${u2}/${u1})`}, min: 2});
  }
  if (art === 'p') {
    const {p1, r} = p, p2 = p1 * r, L = 10 * Math.log10(r);
    return sc('potenz', {frage: T`Die Leistung steigt von $P_1 = ${si(p1, 'W')}$ auf $P_2 = ${si(p2, 'W')}$. Wie gross ist der Leistungspegel in dB?`,
      ok: o(L, T`$10\lg\frac{P_2}{P_1} = 10\lg ${zahl(r)}$.`),
      falsch: [o(20 * Math.log10(r), 'F\u00fcr Leistungen gilt der Faktor 10.'), o(10 * Math.log(r), 'Pegel rechnet man mit $\\lg$ (Basis 10), nicht mit $\\ln$.'),
        o(-L, 'Verh\u00e4ltnis $\\frac{P_2}{P_1}$, nicht umgekehrt.'), o(Math.log10(r), 'Faktor 10 vergessen: $L = 10\\lg\\frac{P_2}{P_1}$.')],
      hinweis: 'Leistungspegel: $L = 10\\lg\\frac{P_2}{P_1}$.',
      zw: T`$\frac{P_2}{P_1} = ${zahl(r)}$`,
      weg: [T`$\frac{P_2}{P_1} = ${zahl(r)}$.`, T`$L = 10\lg ${zahl(r)} = ${zahl(L, 3)}\,\mathrm{dB}$.`],
      chk: {orakel: 'wert', f: `10*log10(${p2}/${p1})`}, min: 2});
  }
  const {L} = p, r = Math.pow(10, L / 20);
  const z = (x, warum) => ({text: M(zahl(x, 3)), wert: [r6(x)], warum});
  return sc('potenz', {frage: T`Der Spannungspegel ist $L = ${L}\,\mathrm{dB}$. Wie gross ist das Verh\u00e4ltnis $\frac{U_2}{U_1}$?`,
    ok: z(r, T`$\frac{U_2}{U_1} = 10^{L/20} = 10^{${zn(L / 20)}}$.`),
    falsch: [z(Math.pow(10, L / 10), 'F\u00fcr Spannungen gilt $L = 20\\lg r$, also $r = 10^{L/20}$.'), z(L / 20, 'Umkehren mit der Zehnerpotenz: $r = 10^{L/20}$.'),
      z(Math.pow(10, -L / 20), 'Vorzeichen des Exponenten.'), z(Math.exp(L / 20), '$\\lg$ ist der Zehnerlogarithmus: Umkehrung mit $10^x$, nicht $e^x$.')],
    hinweis: 'Umkehrung von $L = 20\\lg r$: $r = 10^{L/20}$.',
    zw: T`$\lg r = \frac{${L}}{20} = ${zahl(L / 20)}$`,
    weg: [T`$\lg r = \frac{${L}}{20} = ${zahl(L / 20)}$.`, T`$r = 10^{${zahl(L / 20)}} = ${zahl(r, 3)}$.`],
    chk: {orakel: 'loesungen', f: `20*log10(x)-(${L})`, lo: 1e-4, hi: 1e4}, min: 2});
};
GEN.p_db = () => {
  const art = pick(['u', 'p', 'zurueck']);
  if (art === 'u') return B.pdb(art, {u1: pick([0.01, 0.02, 0.05, 1, 2, 5]), r: pick([10, 20, 50, 100, 1000, 0.1, 0.5, 0.01])});
  if (art === 'p') return B.pdb(art, {p1: pick([0.001, 0.01, 0.1, 1]), r: pick([2, 10, 100, 1000, 0.5, 0.01])});
  return B.pdb(art, {L: pick([6, 20, 40, 60, -6, -20, 3, 26])});
};

// Zahl mit Zehnerpotenz in Dreierschritten: 4.7 \cdot 10^{-9}
function zp(x) { const e = Math.floor(Math.log10(Math.abs(x)) / 3 + 1e-9) * 3; return e === 0 ? zahl(x) : zahl(x / Math.pow(10, e)) + ' \\cdot 10^{' + e + '}'; }
B.psi = (art, p) => {
  const o = (x, u, warum) => ({text: M(si(x, u)), wert: r6(x), warum});
  const vors = 'Vorsilben: $\\mathrm{k} = 10^3$, $\\mathrm{m} = 10^{-3}$, $\\mu = 10^{-6}$, $\\mathrm{n} = 10^{-9}$.';
  if (art === 'tau') {
    const {R, C} = p, t = R * C;
    return sc('potenz', {frage: T`Wie gross ist die Zeitkonstante $\tau = RC$ f\u00fcr $R = ${si(R, '\\Omega')}$ und $C = ${si(C, 'F')}$?`,
      ok: o(t, 's', 'Vorsilben als Zehnerpotenzen einsetzen, dann multiplizieren.'),
      falsch: [o(t * 1000, 's', 'Ein Faktor $10^3$ zu viel: ' + vors), o(t / 1000, 's', 'Ein Faktor $10^{-3}$ zu viel: ' + vors), o(t * 1e6, 's', vors), o(t / 1e6, 's', vors)],
      hinweis: vors, zw: T`$R = ${zp(R)}\,\Omega$, $C = ${zp(C)}\,\mathrm{F}$`,
      weg: [T`$\tau = ${zp(R)}\,\Omega \cdot ${zp(C)}\,\mathrm{F}$.`, T`$\tau = ${si(t, 's')}$.`],
      chk: {orakel: 'wert', f: `${R}*${C}`}, min: 1});
  }
  if (art === 'fg') {
    const {R, C} = p, f = 1 / (2 * PI * R * C);
    return sc('potenz', {frage: T`Wie gross ist die Grenzfrequenz $f_g = \frac{1}{2\pi RC}$ f\u00fcr $R = ${si(R, '\\Omega')}$ und $C = ${si(C, 'F')}$?`,
      ok: o(f, 'Hz', 'Vorsilben einsetzen, dann ausrechnen.'),
      falsch: [o(1 / (R * C), 'Hz', 'Faktor $2\\pi$ vergessen: Das w\u00e4re $\\omega_g$ in $\\mathrm{s^{-1}}$.'), o(f * 1000, 'Hz', 'Ein Faktor $10^3$ zu viel: ' + vors), o(f / 1000, 'Hz', 'Ein Faktor $10^{-3}$ zu viel: ' + vors),
        o(2 * PI / (R * C), 'Hz', '$2\\pi$ geh\u00f6rt in den Nenner.')],
      hinweis: vors, zw: T`$RC = ${si(R * C, 's')}$`,
      weg: [T`$RC = ${si(R * C, 's')}$.`, T`$f_g = \frac{1}{2\pi \cdot ${si(R * C, 's')}} = ${si(f, 'Hz')}$.`],
      chk: {orakel: 'wert', f: `1/(2*pi*${R}*${C})`}, min: 2});
  }
  const {C, U} = p, W = C * U * U / 2;
  return sc('potenz', {frage: T`Welche Energie $W = \frac12 CU^2$ speichert ein Kondensator mit $C = ${si(C, 'F')}$ bei $U = ${U}\,\mathrm{V}$?`,
    ok: o(W, 'J', 'Vorsilbe einsetzen, $U$ quadrieren, halbieren.'),
    falsch: [o(2 * W, 'J', 'Faktor $\\frac12$ vergessen.'), o(C * U / 2, 'J', 'Die Spannung wird quadriert.'), o(W * 1000, 'J', 'Ein Faktor $10^3$ zu viel: ' + vors), o(W / 1000, 'J', 'Ein Faktor $10^{-3}$ zu viel: ' + vors)],
    hinweis: vors, zw: T`$U^2 = ${zahl(U * U)}\,\mathrm{V^2}$`,
    weg: [T`$U^2 = ${zahl(U * U)}\,\mathrm{V^2}$.`, T`$W = \frac12 \cdot ${si(C, 'F')} \cdot ${zahl(U * U)}\,\mathrm{V^2} = ${si(W, 'J')}$.`],
    chk: {orakel: 'wert', f: `0.5*${C}*${U}**2`}, min: 1});
};
GEN.p_si = () => {
  const art = pick(['tau', 'fg', 'energie']);
  if (art === 'energie') return B.psi(art, {C: pick([100e-6, 470e-6, 1e-3, 2.2e-3, 4.7e-3]), U: pick([5, 12, 24, 48, 230, 400])});
  return B.psi(art, {R: pick([100, 220, 470, 1e3, 2.2e3, 4.7e3, 10e3, 47e3, 100e3]), C: pick([1e-9, 2.2e-9, 10e-9, 47e-9, 100e-9, 1e-6, 2.2e-6, 10e-6, 47e-6])});
};

// ---------- 3 Gleichungen ----------
B.glinear = ({a, b, c, s}) => {
  const d = a * (s - b) - c * s;
  const lsg = (x, w) => ({text: M('x = ' + zn(x)), wert: [r6(x)], warum: w});
  const links = mul(a, add(X, -b)), rechts = add(mul(c, X), d), aus = add(mul(a, X), -a * b);
  return sc('glg', {frage: T`L\u00f6se nach $x$ auf: $${tex(links)} = ${tex(rechts)}$`,
    ok: lsg(s, 'Klammer aufl\u00f6sen, $x$-Terme sammeln, durch den Faktor vor $x$ teilen.'),
    falsch: [lsg((d + b) / (a - c), T`Klammer: $${tex(links)} = ${tex(aus)}$, jeder Summand mal $${a}$.`),
      lsg((d + a * b) / (a + c), T`$${tex(mul(c, X))}$ auf die andere Seite bringen heisst $${tex(mul(-c, X))}$ rechnen.`),
      lsg((d - a * b) / (a - c), T`Vorzeichen: $${-a * b}$ auf die andere Seite gebracht gibt $${a * b}$.`),
      lsg((a - c) / (d + a * b), 'Am Schluss durch den Faktor vor $x$ teilen, nicht umgekehrt.')],
    hinweis: 'Klammern aufl\u00f6sen, alle $x$ auf eine Seite, Zahlen auf die andere, dann durch den Faktor vor $x$ teilen.',
    zw: T`$${tex(aus)} = ${tex(rechts)}$`,
    weg: [T`$${tex(aus)} = ${tex(rechts)}$.`, T`$${tex(mul(a - c, X))} = ${d + a * b}$, also $x = ${zn(s)}$.`],
    chk: {orakel: 'loesungen', f: `(${a})*(x-(${b}))-((${c})*x+(${d}))`, lo: -100, hi: 100}, min: 1});
};
GEN.g_linear = () => {
  const a = pick([2, 3, 4, 5, -2, -3]), c = pick([-3, -2, -1, 1, 2, 3]), b = rnd(-4, 4);
  if (a === c || !b) return null;
  return B.glinear({a, b, c, s: rnd(-6, 6)});
};

B.gquadr = ({a, r1, r2}) => {
  const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
  const kb = -a * (r1 + r2), kc = a * r1 * r2, D = kb * kb - 4 * a * kc, w = Math.sqrt(D);
  const f = poly([kc, kb, a]);
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $${tex(f)} = 0$`,
    ok: loes([lo, hi], T`$D = ${D} > 0$: zwei L\u00f6sungen.`),
    falsch: [loes([-hi, -lo], 'Vorzeichen: In der L\u00f6sungsformel steht $-b$.'), loes([2 * a * lo, 2 * a * hi], T`Am Schluss durch $2a = ${2 * a}$ teilen.`),
      {text: T`nur $x = ${lo}$`, wert: [lo], warum: 'Bei $D > 0$ gibt es zwei L\u00f6sungen.'}, {text: 'keine reelle L\u00f6sung', wert: [], warum: T`$D = ${D} > 0$.`}],
    hinweis: 'L\u00f6sungsformel: $x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. Mit ganzen L\u00f6sungen geht auch Faktorisieren.',
    zw: T`$a = ${a}$, $b = ${kb}$, $c = ${kc}$, $D = ${D}$`,
    weg: [T`$D = ${pz(kb)}^2 - 4 \cdot ${pz(a)} \cdot ${pz(kc)} = ${D}$, $\sqrt{D} = ${w}$.`, T`$x_{1,2} = \frac{${-kb} \pm ${w}}{${2 * a}}$: $x_1 = ${lo}$, $x_2 = ${hi}$.`],
    chk: {orakel: 'loesungen', f: py(f), lo: -100, hi: 100}, min: 2});
};
GEN.g_quadr = () => { const r1 = rnd(-7, 7), r2 = rnd(-7, 7), a = pick([1, 1, 2, -1, 3]); if (r1 === r2 || Math.abs(a * r1 * r2) > 60) return null; return B.gquadr({a, r1, r2}); };

B.gwurzel = ({b, d}) => {
  const x1 = b + d, x2 = b + 1 - d, a = d * d - d - b;
  const links = F('sqrt', add(X, a)), rechts = add(X, -b);
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $${tex(links)} = ${tex(rechts)}$`,
    ok: loes([x1], T`Nur $x = ${x1}$ besteht die Probe.`),
    falsch: [loes([x1, x2], T`Quadrieren kann Scheinl\u00f6sungen erzeugen: Bei $x = ${x2}$ ist die rechte Seite $${x2 - b} < 0$.`),
      loes([x2], T`Probe: Bei $x = ${x2}$ ist die rechte Seite negativ, eine Wurzel nie.`),
      {text: 'keine L\u00f6sung', wert: [], warum: T`$x = ${x1}$ erf\u00fcllt die Gleichung.`}, loes([-x1], 'Vorzeichenfehler beim L\u00f6sen der quadratischen Gleichung.')],
    hinweis: 'Wurzel allein auf eine Seite, quadrieren, quadratische Gleichung l\u00f6sen, dann zwingend die Probe.',
    zw: T`Quadriert: $${tex(add(X, a))} = ${tex(pw(add(X, -b), 2))}$`,
    weg: [T`$${tex(add(X, a))} = ${tex(poly([b * b, -2 * b, 1]))}$, also $${tex(poly([b * b - a, -(2 * b + 1), 1]))} = 0$ mit $x_1 = ${x1}$ und $x_2 = ${x2}$.`,
      T`Probe: $x = ${x1}$ gibt $${d} = ${d}$, $x = ${x2}$ gibt $${d - 1} \ne ${x2 - b}$.`],
    chk: {orakel: 'loesungen', f: `sqrt(x+(${a}))-(x-(${b}))`, lo: -a, hi: 100}, min: 3});
};
GEN.g_wurzel = () => B.gwurzel({b: rnd(-2, 4), d: pick([2, 3, 4])});

B.gbruch = ({a, b, c, e}) => {
  const s = (a * e - c * b) / (a - c);
  if (!ganz(s) || s === b || s === e) return null;
  const links = dv(a, add(X, -b)), rechts = dv(c, add(X, -e));
  const ka = mul(a, add(X, -e)), kc = mul(c, add(X, -b));
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $${tex(links)} = ${tex(rechts)}$`,
    ok: loes([s], T`$x = ${s}$ liegt in der Definitionsmenge.`),
    falsch: [loes([(a * b - c * e) / (a - c)], T`\u00dcber Kreuz: $${tex(ka)} = ${tex(kc)}$, jeder Z\u00e4hler mal den anderen Nenner.`),
      loes([(e - b) / (a - c)], T`Klammer aufl\u00f6sen: $${tex(ka)} = ${tex(add(mul(a, X), -a * e))}$.`),
      loes([b], T`$x = ${b}$ ist ausgeschlossen: Dort w\u00e4re ein Nenner null.`), loes([-s], 'Vorzeichenfehler beim Sammeln der $x$-Terme.')],
    hinweis: 'Definitionsmenge notieren, \u00fcber Kreuz multiplizieren, l\u00f6sen, L\u00f6sung mit der Definitionsmenge vergleichen.',
    zw: T`$\mathbb{D} = \mathbb{R} \setminus \{${Math.min(b, e)};\,${Math.max(b, e)}\}$, \u00fcber Kreuz: $${tex(ka)} = ${tex(kc)}$`,
    weg: [T`\u00dcber Kreuz: $${tex(add(mul(a, X), -a * e))} = ${tex(add(mul(c, X), -c * b))}$.`, T`$${tex(mul(a - c, X))} = ${a * e - c * b}$, $x = ${s}$, und $${s}$ ist nicht ausgeschlossen.`],
    chk: {orakel: 'loesungen', f: `(${a})/(x-(${b}))-(${c})/(x-(${e}))`, lo: -100, hi: 100}, min: 2});
};
GEN.g_bruch = () => { const a = rnd(1, 6), c = rnd(1, 6), b = rnd(-4, 4), e = rnd(-4, 4); if (a === c || b === e) return null; return B.gbruch({a, b, c, e}); };

const EXPPAAR = [[2, 10], [2, 5], [3, 20], [1.05, 2], [10, 50], [5, 30], [2, 100], [1.5, 4]];
B.gexp = (art, p) => {
  if (art === 'basis') {
    const {b, r, k} = p, x = Math.log(r) / Math.log(b);
    const o = (w, warum) => ({text: M('x = ' + zahl(w, 4)), wert: [r6(w)], warum});
    return sc('glg', {frage: T`L\u00f6se die Gleichung: $${k} \cdot ${zahl(b)}^{x} = ${zahl(k * r)}$`,
      ok: o(x, 'Durch den Faktor teilen, dann logarithmieren.'),
      falsch: [o(r / b, 'Eine Exponentialgleichung l\u00f6st man durch Logarithmieren, nicht durch Teilen.'),
        o(Math.log(r / b), T`$\ln ${zahl(r)} - \ln ${zahl(b)}$ ist nicht $\frac{\ln ${zahl(r)}}{\ln ${zahl(b)}}$.`),
        o(Math.log(b) / Math.log(r), 'Bruch umgekehrt: $x = \\frac{\\ln r}{\\ln b}$.'), o(Math.log(k * r) / Math.log(b), T`Zuerst durch $${k}$ teilen.`)],
      hinweis: 'Exponentialgleichung $b^x = r$: beide Seiten logarithmieren, $x = \\frac{\\ln r}{\\ln b}$.',
      zw: T`$${zahl(b)}^{x} = ${zahl(r)}$`,
      weg: [T`Durch $${k}$ teilen: $${zahl(b)}^{x} = ${zahl(r)}$.`, T`$x = \frac{\ln ${zahl(r)}}{\ln ${zahl(b)}} = ${zahl(x, 4)}$.`],
      chk: {orakel: 'loesungen', f: `(${k})*(${b})**x-(${k * r})`, lo: -20, hi: 200}, min: 2});
  }
  const {u0, tau, q} = p, t = tau * Math.log(1 / q), u = q * u0;
  const o = (w, warum) => ({text: M('t = ' + zahl(w, 3) + '\\,\\mathrm{ms}'), wert: [r6(w)], warum});
  return sc('glg', {frage: T`Ein Kondensator entl\u00e4dt sich nach $u(t) = ${u0}\,\mathrm{V} \cdot e^{-t/\tau}$ mit $\tau = ${tau}\,\mathrm{ms}$. Wann ist $u = ${zahl(u)}\,\mathrm{V}$?`,
    ok: o(t, T`$e^{-t/\tau} = ${zahl(q)}$, also $t = \tau \ln\frac{1}{${zahl(q)}}$.`),
    falsch: [o(tau * Math.log(q), 'Vorzeichen: Der Logarithmus einer Zahl unter 1 ist negativ, die Zeit nicht.'), o(tau / q, 'Die $e$-Funktion muss man logarithmieren.'),
      o(tau * Math.log10(1 / q), 'Zur $e$-Funktion geh\u00f6rt $\\ln$, nicht $\\lg$.'), o(tau / Math.log(1 / q), 'Nach $t$ aufl\u00f6sen: mit $\\tau$ multiplizieren, nicht teilen.')],
    hinweis: 'Durch $U_0$ teilen, logarithmieren: $-\\frac{t}{\\tau} = \\ln\\frac{u}{U_0}$.',
    zw: T`$\frac{u}{U_0} = ${zahl(q)}$`,
    weg: [T`$e^{-t/\tau} = \frac{${zahl(u)}}{${u0}} = ${zahl(q)}$, also $-\frac{t}{\tau} = \ln ${zahl(q)}$.`, T`$t = -${tau}\,\mathrm{ms} \cdot \ln ${zahl(q)} = ${zahl(t, 3)}\,\mathrm{ms}$.`],
    chk: {orakel: 'loesungen', f: `${u0}*exp(-x/${tau})-(${u})`, lo: 0, hi: 100 * tau}, min: 3});
};
GEN.g_exp = () => {
  if (zufall() < 0.5) { const [b, r] = pick(EXPPAAR); return B.gexp('basis', {b, r, k: pick([2, 3, 5])}); }
  return B.gexp('entladen', {u0: pick([10, 12, 24]), tau: pick([2, 5, 10, 47]), q: pick([0.5, 0.2, 0.1, 0.05, 0.01])});
};

// Formeln umstellen: Wert jeder Option bei festen Beispielwerten w
const FORMELN = [
  {gl: 'P = \\frac{U^2}{R}', vt: 'R', v: 'R', rel: 'P - U**2/R', w: {P: 60, U: 230},
    ok: ['\\frac{U^2}{P}', w => w.U * w.U / w.P],
    falsch: [['\\frac{P}{U^2}', w => w.P / (w.U * w.U), 'Kehrwert: $R$ steht im Nenner, also $R = \\frac{U^2}{P}$.'], ['P\\,U^2', w => w.P * w.U * w.U, 'Mit $R$ multiplizieren, dann durch $P$ teilen.'],
      ['\\frac{U}{P}', w => w.U / w.P, '$U$ ist quadriert.']],
    zw: 'Mit $R$ multiplizieren: $PR = U^2$', weg: ['Mit $R$ multiplizieren: $PR = U^2$.', 'Durch $P$ teilen: $R = \\frac{U^2}{P}$.']},
  {gl: 'X_C = \\frac{1}{2\\pi f C}', vt: 'f', v: 'f', rel: 'X - 1/(2*pi*f*C)', w: {X: 50, C: 2.2e-6},
    ok: ['\\frac{1}{2\\pi X_C C}', w => 1 / (2 * PI * w.X * w.C)],
    falsch: [['2\\pi X_C C', w => 2 * PI * w.X * w.C, 'Kehrwert vergessen: $f$ steht im Nenner.'], ['\\frac{1}{X_C C}', w => 1 / (w.X * w.C), 'Der Faktor $2\\pi$ fehlt.'],
      ['\\frac{2\\pi C}{X_C}', w => 2 * PI * w.C / w.X, 'Kehrwert falsch gebildet: $f = \\frac{1}{2\\pi X_C C}$.']],
    zw: 'Mit $f$ multiplizieren: $X_C\\,f = \\frac{1}{2\\pi C}$', weg: ['Mit $f$ multiplizieren: $X_C\\,f = \\frac{1}{2\\pi C}$.', 'Durch $X_C$ teilen: $f = \\frac{1}{2\\pi X_C C}$.']},
  {gl: 'f = \\frac{1}{2\\pi\\sqrt{LC}}', vt: 'L', v: 'L', rel: 'f - 1/(2*pi*sqrt(L*C))', w: {f: 1000, C: 1e-6},
    ok: ['\\frac{1}{4\\pi^2 f^2 C}', w => 1 / (4 * PI * PI * w.f * w.f * w.C)],
    falsch: [['\\frac{1}{2\\pi f^2 C}', w => 1 / (2 * PI * w.f * w.f * w.C), 'Beim Quadrieren wird auch $2\\pi$ quadriert: $4\\pi^2$.'], ['\\frac{1}{4\\pi^2 f C}', w => 1 / (4 * PI * PI * w.f * w.C), 'Auch $f$ wird quadriert.'],
      ['4\\pi^2 f^2 C', w => 4 * PI * PI * w.f * w.f * w.C, 'Kehrwert vergessen: $L$ steht unter dem Bruchstrich.']],
    zw: 'Quadrieren: $f^2 = \\frac{1}{4\\pi^2 LC}$', weg: ['Quadrieren: $f^2 = \\frac{1}{4\\pi^2 LC}$.', 'Mit $L$ multiplizieren, durch $f^2$ teilen: $L = \\frac{1}{4\\pi^2 f^2 C}$.']},
  {gl: 'R = \\frac{\\rho\\,l}{A}', vt: 'A', v: 'A', rel: 'R - rho*l/A', w: {R: 0.5, rho: 0.0175, l: 50},
    ok: ['\\frac{\\rho\\,l}{R}', w => w.rho * w.l / w.R],
    falsch: [['\\frac{R}{\\rho\\,l}', w => w.R / (w.rho * w.l), 'Kehrwert: $A$ steht im Nenner.'], ['\\rho\\,l\\,R', w => w.rho * w.l * w.R, 'Durch $R$ teilen, nicht multiplizieren.'],
      ['\\frac{R\\,l}{\\rho}', w => w.R * w.l / w.rho, '$\\rho$ und $R$ vertauscht.']],
    zw: 'Mit $A$ multiplizieren: $RA = \\rho\\,l$', weg: ['Mit $A$ multiplizieren: $RA = \\rho\\,l$.', 'Durch $R$ teilen: $A = \\frac{\\rho\\,l}{R}$.']},
  {gl: 'W = \\frac12 C U^2', vt: 'U', v: 'U', rel: 'W - 0.5*C*U**2', w: {W: 2, C: 1e-3},
    ok: ['\\sqrt{\\frac{2W}{C}}', w => Math.sqrt(2 * w.W / w.C)],
    falsch: [['\\frac{2W}{C}', w => 2 * w.W / w.C, 'Das ist $U^2$: noch die Wurzel ziehen.'], ['\\sqrt{\\frac{W}{2C}}', w => Math.sqrt(w.W / (2 * w.C)), 'Den Faktor $\\frac12$ wegschaffen heisst mal 2.'],
      ['\\sqrt{2WC}', w => Math.sqrt(2 * w.W * w.C), '$C$ geh\u00f6rt in den Nenner.']],
    zw: 'Nach $U^2$ aufl\u00f6sen: $U^2 = \\frac{2W}{C}$', weg: ['Mal 2, durch $C$: $U^2 = \\frac{2W}{C}$.', 'Wurzel ziehen: $U = \\sqrt{\\frac{2W}{C}}$.']},
  {gl: 'U_2 = U\\,\\frac{R_2}{R_1 + R_2}', vt: 'R_1', v: 'R1', rel: 'U2 - U*R2/(R1+R2)', w: {U: 24, U2: 5, R2: 1000},
    ok: ['\\frac{R_2\\,(U - U_2)}{U_2}', w => w.R2 * (w.U - w.U2) / w.U2],
    falsch: [['\\frac{R_2\\,U}{U_2}', w => w.R2 * w.U / w.U2, 'Noch $R_2$ abziehen: $R_1 = \\frac{R_2 U}{U_2} - R_2$.'], ['\\frac{R_2\\,U_2}{U - U_2}', w => w.R2 * w.U2 / (w.U - w.U2), 'Bruch umgekehrt.'],
      ['\\frac{R_2\\,(U_2 - U)}{U_2}', w => w.R2 * (w.U2 - w.U) / w.U2, 'Vorzeichen: $R_1$ muss positiv sein.']],
    zw: 'Mit $(R_1 + R_2)$ multiplizieren: $U_2 (R_1 + R_2) = U R_2$', weg: ['$U_2 R_1 + U_2 R_2 = U R_2$, also $U_2 R_1 = R_2\\,(U - U_2)$.', 'Durch $U_2$ teilen: $R_1 = \\frac{R_2\\,(U - U_2)}{U_2}$.']},
  {gl: 'P = I^2 R', vt: 'I', v: 'I', rel: 'P - I**2*R', w: {P: 100, R: 4},
    ok: ['\\sqrt{\\frac{P}{R}}', w => Math.sqrt(w.P / w.R)],
    falsch: [['\\frac{P}{R}', w => w.P / w.R, 'Das ist $I^2$: noch die Wurzel ziehen.'], ['\\sqrt{P R}', w => Math.sqrt(w.P * w.R), 'Durch $R$ teilen, nicht multiplizieren.'],
      ['\\frac{\\sqrt{P}}{R}', w => Math.sqrt(w.P) / w.R, 'Die Wurzel gilt f\u00fcr den ganzen Bruch.']],
    zw: 'Durch $R$ teilen: $I^2 = \\frac{P}{R}$', weg: ['Durch $R$ teilen: $I^2 = \\frac{P}{R}$.', 'Wurzel ziehen: $I = \\sqrt{\\frac{P}{R}}$.']}
];
B.gformel = i => {
  const d = FORMELN[i];
  const o = (t, fn, warum) => ({text: M(d.vt + ' = ' + t), wert: r6(fn(d.w)), warum});
  return sc('glg', {frage: T`Stelle $${d.gl}$ nach $${d.vt}$ um.`,
    ok: o(d.ok[0], d.ok[1], 'Schritt f\u00fcr Schritt: Nenner wegmultiplizieren, isolieren, Wurzel oder Kehrwert zuletzt.'),
    falsch: d.falsch.map(([t, fn, warum]) => o(t, fn, warum)),
    hinweis: 'Umstellen heisst auf beiden Seiten dasselbe tun, bis die gesuchte Gr\u00f6sse allein steht.',
    zw: d.zw, weg: d.weg, chk: {orakel: 'umstellen', rel: d.rel, var: d.v, werte: d.w}, min: 2});
};
GEN.g_formel = () => B.gformel(rnd(0, FORMELN.length - 1));

// ---------- 4 Gleichungssysteme und Ungleichungen ----------
B.llgs2 = ({a, b, c, d, x0, y0}) => {
  const e = a * x0 + b * y0, f = c * x0 + d * y0, det = a * d - b * c;
  if (!det) return null;
  const gl = (p, q, r) => T`$${tex(add(mul(p, X), mul(q, Y)))} = ${r}$`;
  const o = (x, y, warum) => ({text: T`$x = ${zn(x)}$, $y = ${zn(y)}$`, wert: [r6(x), r6(y)], warum});
  const dx = e * d - b * f, dy = a * f - e * c;
  return sc('lgs', {frage: T`L\u00f6se das Gleichungssystem: ${gl(a, b, e)} und ${gl(c, d, f)}`,
    ok: o(x0, y0, 'Die Probe stimmt in beiden Gleichungen.'),
    falsch: [o(y0, x0, '$x$ und $y$ vertauscht: Probe machen.'), o(-x0, y0, 'Vorzeichenfehler beim Eliminieren.'), o(x0, -y0, 'Vorzeichenfehler beim Einsetzen.'),
      o(-x0, -y0, 'Die Determinante ist $ad - bc$, nicht $bc - ad$.')],
    hinweis: 'Eine Unbekannte eliminieren (Additionsverfahren) oder aufl\u00f6sen und einsetzen. Mit Determinanten: $x = \\frac{D_x}{D}$, $y = \\frac{D_y}{D}$.',
    zw: T`$D = ${pz(a)} \cdot ${pz(d)} - ${pz(b)} \cdot ${pz(c)} = ${det}$`,
    weg: [T`$D = ${det}$, $D_x = ${dx}$, $D_y = ${dy}$.`, T`$x = \frac{${dx}}{${det}} = ${zn(x0)}$, $y = \frac{${dy}}{${det}} = ${zn(y0)}$.`],
    chk: {orakel: 'lgs', A: [[a, b], [c, d]], b: [e, f]}, min: 3});
};
GEN.l_lgs2 = () => {
  const w = () => pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
  const x0 = w(), y0 = w();
  if (x0 === y0 || x0 === -y0) return null;
  return B.llgs2({a: w(), b: w(), c: w(), d: w(), x0, y0});
};

B.llgs3 = ({A, v}) => {
  const det = det3(A);
  if (!det) return null;
  const bb = A.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const gl = (r, s) => T`$${tex(add(mul(r[0], X), mul(r[1], Y), mul(r[2], Z)))} = ${s}$`;
  const o = (w, warum) => ({text: T`$x = ${w[0]}$, $y = ${w[1]}$, $z = ${w[2]}$`, wert: w.map(r6), warum});
  return sc('lgs', {frage: T`L\u00f6se das Gleichungssystem: ${gl(A[0], bb[0])}, ${gl(A[1], bb[1])} und ${gl(A[2], bb[2])}`,
    ok: o(v, 'Die Probe stimmt in allen drei Gleichungen.'),
    falsch: [o([v[1], v[0], v[2]], '$x$ und $y$ vertauscht: Probe machen.'), o([v[0], v[2], v[1]], '$y$ und $z$ vertauscht: Probe machen.'),
      o([v[0], v[1], -v[2]], 'Vorzeichenfehler beim Eliminieren.'), o([-v[0], v[1], v[2]], 'Vorzeichenfehler beim R\u00fcckw\u00e4rtseinsetzen.')],
    hinweis: 'Gauss: Mit einer Gleichung $x$ aus den beiden anderen eliminieren, dann $y$; zuletzt von unten her einsetzen.',
    zw: T`Nach dem Eliminieren: $z = ${v[2]}$`,
    weg: [T`Elimination von $x$ und $y$ ergibt $z = ${v[2]}$.`, T`Einsetzen: $y = ${v[1]}$, dann $x = ${v[0]}$.`],
    chk: {orakel: 'lgs', A, b: bb}, min: 5, pkt: 2});
};
GEN.l_lgs3 = () => {
  const r = () => [rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)];
  const A = [[1, rnd(-2, 2), rnd(-2, 2)], r(), r()];
  const v = [rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)];
  if (!v[0] || !v[2] || v[0] === v[1] || v[1] === v[2]) return null;
  if (A.some(z => z.every(k => !k))) return null;
  return B.llgs3({A, v});
};

const RELT = {'<': '<', '>': '>', '<=': '\\le', '>=': '\\ge'};
const istIn = (r, l, rr) => (r === '<' ? l < rr : r === '>' ? l > rr : r === '<=' ? l <= rr : l >= rr);
B.lungl = ({c, dl, k, b, rel}) => {
  const a = c + dl, d = b + dl * k;
  const pts = [k - 2, k - 0.5, k, k + 0.5, k + 2];
  const mem = g => pts.map(x => (g(x) ? 1 : 0));
  const ist = mem(x => istIn(rel, a * x + b, c * x + d));
  const alle = ['<', '>', '<=', '>='];
  const richtig = alle.find(r => nahe(mem(x => istIn(r, x, k)), ist, 0.001));
  const dreh = dl < 0;
  const o = (r, warum) => ({text: T`$x ${RELT[r]} ${zn(k)}$`, wert: mem(x => istIn(r, x, k)), warum});
  const rand = 'Bei $<$ und $>$ geh\u00f6rt der Rand nicht dazu, bei $\\le$ und $\\ge$ schon.';
  return sc('lgs', {frage: T`L\u00f6se die Ungleichung: $${tex(add(mul(a, X), b))} ${RELT[rel]} ${tex(add(mul(c, X), d))}$`,
    ok: o(richtig, dreh ? T`Durch $${dl}$ geteilt: Das Zeichen dreht sich.` : 'Wie eine Gleichung umformen, das Zeichen bleibt.'),
    falsch: alle.filter(r => r !== richtig).map(r => o(r, r[0] !== richtig[0]
      ? (dreh ? 'Beim Teilen durch eine negative Zahl dreht sich das Zeichen.' : 'Das Zeichen dreht sich nur beim Teilen durch eine negative Zahl.') : rand)),
    hinweis: 'Wie eine Gleichung l\u00f6sen. Beim Multiplizieren oder Teilen mit einer negativen Zahl dreht sich das Ungleichheitszeichen.',
    zw: T`$${tex(mul(dl, X))} ${RELT[rel]} ${zahl(dl * k)}$`,
    weg: [T`$x$-Terme links, Zahlen rechts: $${tex(mul(dl, X))} ${RELT[rel]} ${zahl(dl * k)}$.`, T`Durch $${dl}$ teilen${dreh ? ' und das Zeichen drehen' : ''}: $x ${RELT[richtig]} ${zn(k)}$.`],
    chk: {orakel: 'menge', f: `(${a})*x+(${b}) ${rel} (${c})*x+(${d})`, pts}, min: 2});
};
GEN.l_ungl = () => B.lungl({c: rnd(-3, 3), dl: pick([-4, -3, -2, 2, 3, 4]), k: rnd(-4, 4), b: rnd(-5, 5), rel: pick(['<', '>', '<=', '>='])});

B.lbetrag = ({m, r, rel}) => {
  const lo = m - r, hi = m + r, streng = rel.length === 1, innen = rel[0] === '<';
  const pts = [...new Set([lo - 1, lo, lo + 0.5, m, hi - 0.5, hi, hi + 1, -m - r, -m + r, -m])].sort((p, q) => p - q);
  const mem = g => pts.map(x => (g(x) ? 1 : 0));
  const lt = s => (s ? '<' : '\\le'), gt = s => (s ? '>' : '\\ge');
  const zw2 = (l, h, s) => ({text: T`$${zn(l)} ${lt(s)} x ${lt(s)} ${zn(h)}$`, g: x => (s ? l < x && x < h : l <= x && x <= h)});
  const aus = (l, h, s) => ({text: T`$x ${lt(s)} ${zn(l)}$ oder $x ${gt(s)} ${zn(h)}$`, g: x => (s ? x < l || x > h : x <= l || x >= h)});
  const o = (v, warum) => ({text: v.text, wert: mem(v.g), warum});
  const art = innen ? zw2 : aus, anders = innen ? aus : zw2;
  const einseitig = innen ? {text: T`$x ${lt(streng)} ${zn(hi)}$`, g: x => (streng ? x < hi : x <= hi)} : {text: T`$x ${gt(streng)} ${zn(hi)}$`, g: x => (streng ? x > hi : x >= hi)};
  const ax = tex(add(X, -m));
  return sc('lgs', {frage: T`L\u00f6se die Ungleichung: $\left\lvert ${ax} \right\rvert ${RELT[rel]} ${r}$`,
    ok: o(art(lo, hi, streng), T`Abstand von $x$ zu $${m}$ ${innen ? 'kleiner' : 'gr\u00f6sser'} als ${streng ? '' : 'oder gleich '}$${r}$.`),
    falsch: [o(anders(lo, hi, streng), innen ? 'Abstand kleiner als $r$ heisst: zwischen den R\u00e4ndern.' : 'Abstand gr\u00f6sser als $r$ heisst: ausserhalb der R\u00e4nder.'),
      o(art(lo, hi, !streng), 'Bei $<$ und $>$ geh\u00f6rt der Rand nicht dazu, bei $\\le$ und $\\ge$ schon.'),
      o(art(-m - r, -m + r, streng), T`$\lvert x - m\rvert$ ist der Abstand zu $m = ${m}$, nicht zu $${-m}$.`),
      o(einseitig, innen ? 'Betrag: Es gilt $-r < x - m < r$, beide Seiten.' : 'Betrag: Auch $x - m < -r$ erf\u00fcllt die Ungleichung.')],
    hinweis: '$\\lvert x - m\\rvert$ ist der Abstand von $x$ zu $m$: $\\lvert x - m\\rvert < r$ heisst $m - r < x < m + r$.',
    zw: T`Abstand von $x$ zu $${m}$ ${innen ? 'kleiner' : 'gr\u00f6sser'} als ${streng ? '' : 'oder gleich '}$${r}$`,
    weg: innen ? [T`$-${r} ${lt(streng)} ${ax} ${lt(streng)} ${r}$.`, T`Plus $${m}$: $${zn(lo)} ${lt(streng)} x ${lt(streng)} ${zn(hi)}$.`]
      : [T`$${ax} ${lt(streng)} -${r}$ oder $${ax} ${gt(streng)} ${r}$.`, T`Plus $${m}$: $x ${lt(streng)} ${zn(lo)}$ oder $x ${gt(streng)} ${zn(hi)}$.`],
    chk: {orakel: 'menge', f: `abs(x-(${m})) ${rel} ${r}`, pts}, min: 2});
};
GEN.l_betrag = () => B.lbetrag({m: rnd(-4, 4), r: rnd(1, 5), rel: pick(['<', '>', '<=', '>='])});

// ---------- 5 Lineare und quadratische Funktionen ----------
const pkt = (x, y) => T`(${zn(x)}\,|\,${zn(y)})`;
const gerT = (m, q, v = X) => tex(poly([q, m], v));
B.fgerade = ({x1, y1, x2, y2}) => {
  const m = (y2 - y1) / (x2 - x1), q = y1 - m * x1;
  const o = (mm, qq, warum) => ({text: M('y = ' + gerT(mm, qq)), wert: [r6(mm), r6(qq)], warum});
  return sc('linq', {frage: T`Welche Gerade geht durch $P_1${pkt(x1, y1)}$ und $P_2${pkt(x2, y2)}$?`,
    ok: o(m, q, 'Steigung aus den zwei Punkten, dann einen Punkt einsetzen und nach $q$ aufl\u00f6sen.'),
    falsch: [o(1 / m, y1 - x1 / m, T`Kehrwert: $\Delta y$ geh\u00f6rt in den Z\u00e4hler, $\Delta x$ in den Nenner.`),
      o(m, y1 + m * x1, T`Beim Aufl\u00f6sen: $q = y_1 - m x_1$, mit Minus.`),
      o(-m, y1 + m * x1, 'Vorzeichen der Steigung: oben und unten in derselben Reihenfolge subtrahieren.'),
      o(m, y1, T`$q$ ist der Wert bei $x = 0$, nicht der $y$-Wert von $P_1$.`),
      o(m, -q, T`Vorzeichen von $q$: Probe mit $P_1$ machen.`)],
    hinweis: T`$m = \frac{y_2 - y_1}{x_2 - x_1}$, dann $q = y_1 - m x_1$.`,
    zw: T`$m = ${zn(m)}$`,
    weg: [T`$m = \frac{${pz(y2)} - ${pz(y1)}}{${pz(x2)} - ${pz(x1)}} = ${zn(m)}$.`, T`$q = ${pz(y1)} - ${pz(m)} \cdot ${pz(x1)} = ${zn(q)}$, also $y = ${gerT(m, q)}$.`],
    chk: {orakel: 'gerade', pkt: [[x1, y1], [x2, y2]]}, min: 2});
};
GEN.f_gerade = () => {
  const m = pick([-3, -2, -1, -0.5, 0.5, 1, 2, 3]), q = rnd(-6, 6), x1 = rnd(-3, 2), x2 = x1 + pick([2, 4]);
  if (!ganz(m * x1)) return null;
  return B.fgerade({x1, y1: m * x1 + q, x2, y2: m * x2 + q});
};

B.fschnitt = ({m1, m2, xs, ys}) => {
  const q1 = ys - m1 * xs, q2 = ys - m2 * xs;
  const o = (x, y, warum) => ({text: M(pkt(x, y)), wert: [r6(x), r6(y)], warum});
  const xf = (q1 - q2) / (m1 + m2);
  return sc('linq', {frage: T`Wo schneiden sich die Geraden $y = ${gerT(m1, q1)}$ und $y = ${gerT(m2, q2)}$?`,
    ok: o(xs, ys, 'Gleichsetzen, nach $x$ aufl\u00f6sen, $x$ in eine der Geraden einsetzen.'),
    falsch: [o(ys, xs, T`$x$ und $y$ vertauscht.`), o(-xs, m1 * -xs + q1, 'Vorzeichen beim Aufl\u00f6sen nach $x$.'),
      o(xs, q1, T`Der $y$-Wert kommt aus der Geraden bei $x = ${zn(xs)}$, nicht aus $q$.`),
      o(xf, m1 * xf + q1, T`Beim Gleichsetzen $${m2}x$ auf die andere Seite bringen: Das gibt ein Minus.`)],
    hinweis: T`Gleichsetzen: $m_1 x + q_1 = m_2 x + q_2$, also $x = \frac{q_2 - q_1}{m_1 - m_2}$.`,
    zw: T`$x = ${zn(xs)}$`,
    weg: [T`$${gerT(m1, q1)} = ${gerT(m2, q2)}$ gibt $${zn(m1 - m2)}x = ${zn(q2 - q1)}$, also $x = ${zn(xs)}$.`, T`$y = ${pz(m1)} \cdot ${pz(xs)} + ${pz(q1)} = ${zn(ys)}$.`],
    chk: {orakel: 'schnitt', f: `${m1}*x+(${q1})`, g: `${m2}*x+(${q2})`, lo: -50, hi: 50}, min: 2});
};
GEN.f_schnitt = () => {
  const m1 = rnd(-3, 3), m2 = rnd(-3, 3), xs = rnd(-4, 4), ys = rnd(-5, 5);
  if (m1 === m2 || m1 + m2 === 0 || !xs || xs === ys) return null;
  return B.fschnitt({m1, m2, xs, ys});
};

// Parabel y = a x^2 + b x + c mit Scheitel (xs | ys); v ist die Variable (x oder I)
B.fscheitel = ({a, xs, ys, v = X, fig, frage}) => {
  const b = -2 * a * xs, c = a * xs * xs + ys, f = poly([c, b, a], v);
  const o = (x, y, warum) => ({text: M(pkt(x, y)), wert: [r6(x), r6(y)], warum});
  const art = a > 0 ? 'Minimum, nach oben offen' : 'Maximum, nach unten offen';
  return sc('linq', {fig, frage: frage || T`Wo liegt der Scheitel der Parabel $y = ${tex(f)}$?`,
    ok: o(xs, ys, T`Quadratisch erg\u00e4nzen oder $x_S = -\frac{b}{2a}$, dann einsetzen.`),
    falsch: [o(-xs, ys, T`In der Scheitelform $a(${v} - x_S)^2$ steht $x_S$ mit Minus: Vorzeichen pr\u00fcfen.`),
      o(xs, c, T`$${zn(c)}$ ist der Schnittpunkt mit der $y$-Achse, nicht der Scheitelwert.`),
      o(-b / 2, a * b * b / 4 + b * (-b / 2) + c, T`$x_S = -\frac{b}{2a}$: Durch $2a$ teilen, nicht nur durch 2.`),
      o(2 * xs, ev(f, {[v]: 2 * xs}), T`$x_S = -\frac{b}{2a}$, nicht $-\frac{b}{a}$.`)],
    hinweis: T`Scheitel bei $x_S = -\frac{b}{2a}$, $y_S = f(x_S)$. Hier ein ${art}.`,
    zw: T`$x_S = ${zn(xs)}$`,
    weg: [T`$x_S = -\frac{${pz(b)}}{2 \cdot ${pz(a)}} = ${zn(xs)}$.`, T`$y_S = f(${zn(xs)}) = ${zn(ys)}$. Scheitelform: $y = ${tex(add(mul(a, pw(add(v, -xs), 2)), ys))}$.`],
    chk: {orakel: 'scheitel', f: py(f).split(v).join('x'), max: a < 0, lo: xs - 30, hi: xs + 30}, min: 2});
};
GEN.f_scheitel = () => {
  const a = pick([1, 1, -1, 2, -2, 3]), xs = rnd(-4, 4), ys = rnd(-8, 8);
  if (!xs || xs === ys) return null;
  return B.fscheitel({a, xs, ys});
};

GEN.f_leistung = () => {
  const U0 = pick([6, 12, 24, 36]), Ri = pick([1, 2, 3]), xs = U0 / (2 * Ri);
  if (!ganz(xs)) return null;
  return B.fscheitel({a: -Ri, xs, ys: U0 * U0 / (4 * Ri), v: 'I',
    fig: T`Eine Quelle mit $U_0 = ${U0}\,\mathrm V$ und $R_i = ${Ri}\,\Omega$ gibt an die Last die Leistung $P(I) = U_0 I - R_i I^2$ ab ($I$ in A, $P$ in W).`,
    frage: T`Bei welchem Strom ist die Leistung am gr\u00f6ssten, und wie gross ist sie? Gesucht ist der Scheitel $(I_S\,|\,P_S)$.`});
};
B.fanzahl = ({m, n, art, r1, r2, k}) => {
  // Differenz Parabel minus Gerade: (x - r1)(x - r2) oder (x - r1)^2 + k
  const d = art === 'keiner' ? [r1 * r1 + k, -2 * r1, 1] : [r1 * r2, -(r1 + r2), 1];
  const p = poly([d[0] + n, d[1] + m, 1]), g = gerT(m, n);
  const zahlT = {2: 'zwei Schnittpunkte', 1: 'ein Ber\u00fchrpunkt (die Gerade ist Tangente)', 0: 'kein Schnittpunkt', 9: 'unendlich viele Schnittpunkte'};
  const soll = art === 'zwei' ? 2 : art === 'eins' ? 1 : 0;
  const D = d[1] * d[1] - 4 * d[0];
  const o = (z, warum) => ({text: zahlT[z], wert: z, warum});
  const warumD = z => (z === 2 ? 'Zwei Schnittpunkte br\u00e4uchten $D > 0$.' : z === 1 ? 'Ein Ber\u00fchrpunkt hiesse $D = 0$.' : z === 0 ? 'Keinen Schnittpunkt g\u00e4be es nur bei $D < 0$.' : 'Eine Gerade und eine Parabel sind nie deckungsgleich.');
  return sc('linq', {frage: T`Wie viele gemeinsame Punkte haben die Parabel $y = ${tex(p)}$ und die Gerade $y = ${g}$?`,
    ok: o(soll, T`Gleichsetzen gibt $${tex(poly(d))} = 0$ mit $D = ${zahl(D)}$.`),
    falsch: [0, 1, 2, 9].filter(z => z !== soll).map(z => o(z, warumD(z))),
    hinweis: T`Gleichsetzen, alles auf eine Seite, Diskriminante $D = b^2 - 4ac$ ansehen.`,
    zw: T`$${tex(poly(d))} = 0$`,
    weg: [T`$${tex(p)} = ${g}$ gibt $${tex(poly(d))} = 0$.`, T`$D = ${pz(d[1])}^2 - 4 \cdot ${pz(d[0])} = ${zahl(D)}$: ${zahlT[soll]}.`],
    chk: {orakel: 'anzahl', f: py(poly(d)), lo: -40, hi: 40}, min: 2});
};
GEN.f_anzahl = () => {
  const art = pick(['zwei', 'eins', 'keiner']), m = rnd(-3, 3), n = rnd(-4, 4), r1 = rnd(-4, 4);
  const r2 = art === 'eins' ? r1 : r1 + pick([1, 2, 3, 4]);
  return B.fanzahl({m, n, art, r1, r2, k: pick([1, 2, 3, 5])});
};

B.fquelle = ({U0, Ri, R}) => {
  const I = U0 / (Ri + R), U = R * I;
  const o = (i, u, warum) => ({text: T`$I = ${si(i, 'A')}$, $U = ${u ? si(u, 'V') : '0\\,\\mathrm V'}$`, wert: [r6(i), r6(u)], warum});
  return sc('linq', {fig: T`Eine Quelle mit $U_0 = ${U0}\,\mathrm V$ und $R_i = ${Ri}\,\Omega$ speist einen Widerstand $R = ${R}\,\Omega$.`,
    frage: 'Wo liegt der Arbeitspunkt (Strom und Spannung an der Last)?',
    ok: o(I, U, T`Schnitt von $U = U_0 - R_i I$ und $U = R\,I$.`),
    falsch: [o(U0 / R, U0, 'Der Innenwiderstand fehlt: Er liegt in Reihe zur Last.'), o(U0 / Ri, 0, T`Das ist der Kurzschluss, $R = 0$.`),
      o(I, Ri * I, 'Das ist die Spannung am Innenwiderstand, nicht an der Last.'), o(U0 / (R - Ri), R * U0 / (R - Ri), T`Gleichsetzen: $U_0 - R_i I = R\,I$ gibt $R_i + R$ im Nenner.`)],
    hinweis: T`Quelle: fallende Gerade $U = U_0 - R_i I$. Last: $U = R\,I$. Gleichsetzen.`,
    zw: T`$${U0} - ${Ri}\,I = ${R}\,I$`,
    weg: [T`$${U0} - ${Ri}\,I = ${R}\,I$ gibt $I = \frac{${U0}}{${Ri + R}} = ${si(I, 'A')}$.`, T`$U = ${R}\,\Omega \cdot ${si(I, 'A')} = ${si(U, 'V')}$.`],
    chk: {orakel: 'schnitt', f: `${U0}-${Ri}*x`, g: `${R}*x`, lo: 0, hi: 100}, min: 2});
};
GEN.f_quelle = () => {
  const U0 = pick([6, 9, 12, 24]), Ri = pick([1, 2, 3, 4]), R = pick([2, 3, 5, 6, 8, 10]);
  if (R === Ri) return null;
  if (!ganz((U0 / (Ri + R)) * 100)) return null;
  return B.fquelle({U0, Ri, R});
};

// ---------- 6 Potenz-, Exponential- und Logarithmusfunktionen ----------
B.ehalb = ({U0, T: TH, n, art}) => {
  const t = n * TH, u = U0 / Math.pow(2, n);
  const wo = art === 'C' ? T`Beim Entladen halbiert sich die Spannung an einem Kondensator alle $${TH}\,\mathrm{ms}$. Zu Beginn sind es $${U0}\,\mathrm V$.` : T`Die Aktivit\u00e4t einer Probe halbiert sich alle $${TH}\,\mathrm{ms}$. Zu Beginn misst man $${U0}\,\mathrm{kBq}$.`;
  const e = art === 'C' ? '\\,\\mathrm V' : '\\,\\mathrm{kBq}';
  const o = (x, warum) => ({text: M(zahl(x) + e), wert: r6(x), warum});
  return sc('expfn', {fig: wo, frage: T`Wie gross ist der Wert nach $${t}\,\mathrm{ms}$?`,
    ok: o(u, T`$${t}\,\mathrm{ms}$ sind ${n} Halbwertszeiten: ${n}-mal halbieren.`),
    falsch: [o(U0 / Math.pow(2, n - 1), 'Einmal zu wenig halbiert.'), o(U0 / Math.pow(2, n + 1), 'Einmal zu viel halbiert.'),
      o(U0 / (2 * n), T`Halbieren ist kein Teilen durch $2 \cdot ${n}$: pro Halbwertszeit ein Faktor $\frac12$.`), o(U0 / t, 'Linear gerechnet: Der Wert sinkt pro Zeitschritt um einen Faktor, nicht um einen Betrag.')],
    hinweis: T`$N(t) = N_0 \cdot \left(\frac12\right)^{\frac{t}{T_H}}$.`,
    zw: T`$\frac{t}{T_H} = ${n}$`,
    weg: [T`$\frac{t}{T_H} = \frac{${t}}{${TH}} = ${n}$.`, T`$${U0} \cdot \left(\frac12\right)^{${n}} = ${zahl(u)}$.`],
    chk: {orakel: 'wert', f: `${U0}*exp(-log(2)*${t}/${TH})`}, min: 1});
};
GEN.e_halb = () => {
  const n = pick([2, 3, 4]), U0 = pick([16, 32, 40, 48, 64, 80]);
  return B.ehalb({U0, T: pick([1, 2, 3, 5]), n, art: pick(['C', 'A'])});
};

B.ezwei = ({a, b, x2}) => {
  const y2 = a * Math.pow(b, x2);
  const o = (aa, bb, warum) => ({text: T`$f(x) = ${zahl(aa)} \cdot ${bb < 1 ? '\\left(' + zn(bb) + '\\right)' : zahl(bb)}^x$`, wert: [r6(aa), r6(bb)], warum});
  return sc('expfn', {frage: T`Eine Exponentialfunktion $f(x) = a \cdot b^x$ geht durch $${pkt(0, a)}$ und $${pkt(x2, y2)}$. Wie lautet sie?`,
    ok: o(a, b, T`$a = f(0)$, dann $b^{${x2}} = \frac{${zahl(y2)}}{${a}}$.`),
    falsch: [o(a, Math.pow(b, x2), T`$b^{${x2}} = ${zahl(Math.pow(b, x2))}$: Daraus noch die ${x2 === 2 ? 'Quadratwurzel' : 'dritte Wurzel'} ziehen.`),
      o(y2, b, T`$a$ ist der Wert bei $x = 0$, also $${a}$.`), o(a, (y2 - a) / x2, 'Das ist die Steigung einer Geraden, nicht der Faktor einer Exponentialfunktion.'),
      o(b, a, T`$a$ und $b$ vertauscht.`)],
    hinweis: T`$a$ aus dem Punkt bei $x = 0$, dann $b = \sqrt[x_2]{\frac{y_2}{a}}$.`,
    zw: T`$a = ${a}$`,
    weg: [T`$f(0) = a = ${a}$.`, T`$${a} \cdot b^{${x2}} = ${zahl(y2)}$ gibt $b^{${x2}} = ${zahl(Math.pow(b, x2))}$, also $b = ${zn(b)}$.`],
    chk: {orakel: 'expfit', pkt: [[0, a], [x2, y2]]}, min: 2});
};
GEN.e_zwei = () => {
  const b = pick([2, 3, 4, 5, 0.5]), x2 = b === 5 || b === 4 ? 2 : pick([2, 3]);
  return B.ezwei({a: pick([2, 3, 5, 10]), b, x2});
};

const DEFPT = [-7, -6, -5, -4.5, -4, -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7];
B.edef = ({a, b, art}) => {
  const c = -b / a, inner = poly([b, a]);
  const f = art === 'ln' ? F('ln', inner) : F('sqrt', inner);
  const gr = art === 'ln' ? (a > 0 ? '>' : '<') : (a > 0 ? '\\ge' : '\\le');
  const tst = {'>': x => x > c, '<': x => x < c, '\\ge': x => x >= c, '\\le': x => x <= c};
  const o = (rel, wo, warum) => ({text: M('x ' + rel + ' ' + zn(wo)), wert: DEFPT.map(x => (tst[rel](x - wo + c) ? 1 : 0)), warum});
  const anders = {'>': '\\ge', '<': '\\le', '\\ge': '>', '\\le': '<'}, kehr = {'>': '<', '<': '>', '\\ge': '\\le', '\\le': '\\ge'};
  return sc('expfn', {frage: T`F\u00fcr welche $x$ ist $f(x) = ${tex(f)}$ definiert?`,
    ok: o(gr, c, art === 'ln' ? 'Der Logarithmus braucht ein positives Argument.' : 'Unter der Wurzel darf nichts Negatives stehen, null ist erlaubt.'),
    falsch: [o(anders[gr], c, art === 'ln' ? T`$\ln 0$ gibt es nicht: Die Grenze geh\u00f6rt nicht dazu.` : T`$\sqrt0 = 0$: Die Grenze geh\u00f6rt dazu.`),
      o(kehr[gr], c, a < 0 ? 'Beim Teilen durch eine negative Zahl dreht das Zeichen.' : 'Das Zeichen dreht nur beim Teilen durch eine negative Zahl.'),
      o(gr, -c, T`Vorzeichen: $${tex(inner)} = 0$ bei $x = ${zn(c)}$.`), o(gr, b, T`Die Grenze ist die Nullstelle des Arguments, nicht die Zahl $${b}$.`)],
    hinweis: T`$\ln(u)$ braucht $u > 0$, $\sqrt{u}$ braucht $u \ge 0$.`,
    zw: T`$${tex(inner)} ${art === 'ln' ? '>' : '\\ge'} 0$`,
    weg: [T`$${tex(inner)} ${art === 'ln' ? '>' : '\\ge'} 0$.`, T`Nach $x$ aufl\u00f6sen${a < 0 ? ' (durch eine negative Zahl teilen dreht das Zeichen)' : ''}: $x ${gr} ${zn(c)}$.`],
    chk: {orakel: 'defb', f: py(f), pts: DEFPT}, min: 1});
};
GEN.e_def = () => {
  const a = pick([1, 2, -1, -2, 3]), c = pick([-3, -2, -1, 1, 2, 3, 0.5, -1.5]), b = -a * c;
  if (!ganz(b) || b === c || b === -c) return null;
  return B.edef({a, b, art: pick(['ln', 'ln', 'sqrt'])});
};

B.erc = ({R, C, p}) => {
  const tau = R * C, t = tau * Math.log(1 / (1 - p));
  const o = (x, warum) => ({text: M(si(x, 's')), wert: r6(x), warum});
  const proz = zahl(p * 100);
  return sc('expfn', {fig: T`Ein Kondensator mit $C = ${si(C, 'F')}$ wird \u00fcber $R = ${si(R, '\\Omega')}$ geladen: $u(t) = U_0\left(1 - e^{-\frac{t}{\tau}}\right)$.`,
    frage: T`Nach welcher Zeit hat er ${proz} % von $U_0$ erreicht?`,
    ok: o(t, T`$e^{-\frac t\tau} = ${zahl(1 - p)}$, logarithmieren.`),
    falsch: [o(p * tau, T`Linear gerechnet: Die Spannung steigt nicht gleichm\u00e4ssig.`), o(tau * Math.log(1 / p), T`Das w\u00e4re die Zeit, bis beim Entladen noch ${proz} % \u00fcbrig sind.`),
      o(5 * tau, T`Nach $5\tau$ ist der Kondensator praktisch voll, nicht bei ${proz} %.`), o(tau, T`Nach $\tau$ sind es 63 %.`)],
    hinweis: T`$\tau = RC$. Aus $1 - e^{-\frac t\tau} = \frac{u}{U_0}$ folgt $t = \tau\ln\frac{1}{1 - \frac{u}{U_0}}$.`,
    zw: T`$\tau = ${si(tau, 's')}$`,
    weg: [T`$\tau = RC = ${si(R, '\\Omega')} \cdot ${si(C, 'F')} = ${si(tau, 's')}$.`, T`$e^{-\frac t\tau} = ${zahl(1 - p)}$, also $t = \tau\ln${zn(1 / (1 - p))} = ${si(t, 's')}$.`],
    chk: {orakel: 'nullstelle', f: `(1-exp(-x/${tau}))-${p}`, lo: 0, hi: 20 * tau}, min: 2});
};
GEN.e_rc = () => {
  const R = pick([1e3, 2.2e3, 4.7e3, 10e3, 100e3]), C = pick([1e-6, 10e-6, 47e-6, 100e-6]);
  return B.erc({R, C, p: pick([0.5, 0.75, 0.875, 0.9, 0.95])});
};

// ---------- 7 Verschieben, Strecken, Umkehrfunktion ----------
const BASIS = {
  q: {t: 'x^2', f: e => pw(e, 2), p: s => `(${s})**2`},
  k: {t: 'x^3', f: e => pw(e, 3), p: s => `(${s})**3`},
  h: {t: '\\frac1x', f: e => dv(1, e), p: s => `1/(${s})`},
  w: {t: '2^x', f: e => pw(2, e), p: s => `2**(${s})`}
};
B.vtrafo = ({bs, a, c, d}) => {
  const f = BASIS[bs], g = (aa, cc, dd) => add(mul(aa, f.f(add(X, -cc))), dd);
  const pts = PT.map(x => x + c + 1);
  const o = (e, warum) => ({text: M('g(x) = ' + tex(e)), wert: werte(e, X, pts), warum});
  const rl = c > 0 ? T`um ${c} nach rechts` : T`um ${-c} nach links`, ou = d > 0 ? T`um ${d} nach oben` : T`um ${-d} nach unten`;
  return sc('trafo', {frage: T`Der Graph von $f(x) = ${f.t}$ wird ${rl} verschoben, in $y$-Richtung mit dem Faktor $${zn(a)}$ gestreckt und ${ou} verschoben. Wie heisst die neue Funktion?`,
    ok: o(g(a, c, d), 'Innen $x - c$ verschiebt nach rechts, aussen der Faktor und $+d$.'),
    falsch: [o(g(a, -c, d), T`$(x ${c > 0 ? '+' : '-'} ${Math.abs(c)})$ verschiebt in die andere Richtung: Innen wirkt umgekehrt.`),
      o(g(a, c, -d), 'Vorzeichen der Verschiebung in $y$-Richtung.'),
      o(add(f.f(mul(a, add(X, -c))), d), 'Der Faktor geh\u00f6rt vor die Funktion, nicht in ihr Argument.'),
      o(add(mul(a, f.f(add(X, -c))), mul(a, d)), T`Auch $${d}$ mit ${a} multipliziert: Verschieben kommt nach dem Strecken.`)],
    hinweis: T`$g(x) = a\,f(x - c) + d$: $c$ nach rechts, $d$ nach oben, $a$ streckt in $y$.`,
    zw: T`$a = ${a}$, $c = ${c}$, $d = ${d}$`,
    weg: [T`Nach rechts um $c$ heisst $x - c$; Strecken mit $a$; dann $+d$.`, T`$g(x) = ${tex(g(a, c, d))}$.`],
    chk: {orakel: 'werte', f: `${a}*${f.p(`x-(${c})`)}+(${d})`, pts}, min: 2});
};
GEN.v_trafo = () => {
  const a = pick([2, 3, -1, -2, 0.5]), c = pick([-3, -2, -1, 1, 2, 3]), d = pick([-4, -2, -1, 1, 2, 5]);
  if (Math.abs(a * d - d) < 1e-9) return null;
  return B.vtrafo({bs: pick(Object.keys(BASIS)), a, c, d});
};

B.vumkehr = (art, p) => {
  let f, inv, falsch, weg, fp, lo, hi, pts, bed = '';
  const o = (e, warum) => ({text: M('f^{-1}(x) = ' + tex(e)), wert: werte(e, X, pts), warum});
  if (art === 'lin') {
    const {m, q} = p;
    f = poly([q, m]); pts = [-2.5, 0.5, 3]; lo = -1000; hi = 1000;
    inv = add(mul(Q(1, m), X), Q(-q, m));
    falsch = [o(dv(1, f), T`Das ist der Kehrwert $\frac{1}{f(x)}$, nicht die Umkehrfunktion.`), o(add(mul(Q(1, m), X), Q(q, m)), T`Vorzeichen: $${zn(q)}$ wechselt die Seite.`),
      o(add(mul(Q(1, m), X), -q), T`Zuerst $${zn(q)}$ auf die andere Seite, dann durch $${m}$ teilen: Auch $${zn(q)}$ wird geteilt.`), o(poly([-q, -m]), 'Spiegeln an der $x$-Achse ist nicht Umkehren.')];
    weg = [T`$y = ${tex(f)}$ nach $x$: $x = \frac{y ${q > 0 ? '-' : '+'} ${Math.abs(q)}}{${m}}$.`, T`$x$ und $y$ tauschen: $f^{-1}(x) = ${tex(inv)}$.`];
    fp = py(f);
  } else if (art === 'exp') {
    const {a, k} = p;
    f = mul(a, ex(k)); pts = [0.7 * a, 1.5 * a, 4 * a]; lo = -50; hi = 50; bed = ' f\u00fcr $x > 0$';
    inv = mul(Q(1, k), F('ln', dv(X, a)));
    falsch = [o(dv(1, f), T`Das ist der Kehrwert $\frac{1}{f(x)}$, nicht die Umkehrfunktion.`), o(mul(k, F('ln', dv(X, a))), T`Durch $${k}$ teilen, nicht mit $${k}$ multiplizieren.`),
      o(mul(Q(1, k), F('ln', mul(a, X))), T`$${a}$ wird geteilt: $e^{${k}x} = \frac{x}{${a}}$.`), o(dv(F('ln', X), mul(a, k)), T`$\ln$ von $\frac{x}{${a}}$, nicht $\frac{\ln x}{${a}}$.`)];
    weg = [T`$y = ${tex(f)}$: $e^{${k}x} = \frac{y}{${a}}$, also $x = \frac{1}{${k}}\ln\frac{y}{${a}}$.`, T`Tauschen: $f^{-1}(x) = ${tex(inv)}$${bed}.`];
    fp = py(f);
  } else {
    const {c, d} = p;
    f = add(F('sqrt', add(X, -c)), d); pts = [d + 0.5, d + 1.2, d + 3]; lo = c; hi = c + 1000; bed = T` f\u00fcr $x \ge ${d}$`;
    inv = add(pw(add(X, -d), 2), c);
    falsch = [o(dv(1, f), T`Das ist der Kehrwert $\frac{1}{f(x)}$, nicht die Umkehrfunktion.`), o(add(pw(add(X, d), 2), c), T`Vorzeichen: Zuerst $${zn(d)}$ abziehen.`),
      o(add(pw(add(X, -d), 2), -c), T`Vorzeichen: Am Schluss $${zn(c)}$ addieren.`), o(add(pw(X, 2), c - d), 'Erst $d$ abziehen, dann quadrieren: Die Klammer fehlt.')];
    weg = [T`$y = ${tex(f)}$: $\sqrt{x ${c > 0 ? '-' : '+'} ${Math.abs(c)}} = y ${d > 0 ? '-' : '+'} ${Math.abs(d)}$, quadrieren.`, T`Tauschen: $f^{-1}(x) = ${tex(inv)}$${bed}.`];
    fp = py(f);
  }
  return sc('trafo', {frage: T`Wie lautet die Umkehrfunktion von $f(x) = ${tex(f)}$?`,
    ok: o(inv, 'Nach $x$ aufl\u00f6sen, dann $x$ und $y$ tauschen.'), falsch,
    hinweis: T`$y = f(x)$ nach $x$ aufl\u00f6sen, $x$ und $y$ tauschen. Probe: $f^{-1}(f(x)) = x$.`,
    zw: weg[0], weg, chk: {orakel: 'umkehr', f: fp, pts, lo, hi}, min: 2});
};
GEN.v_umkehr = () => {
  const art = pick(['lin', 'lin', 'exp', 'wurzel']);
  if (art === 'lin') { const m = pick([2, 3, 4, -2, 5]), q = rnd(-8, 8); if (!q) return null; return B.vumkehr(art, {m, q}); }
  if (art === 'exp') return B.vumkehr(art, {a: pick([2, 3, 5]), k: pick([1, 2, 3])});
  const c = rnd(-3, 4), d = rnd(-3, 4); if (!c || !d || c === d) return null;
  return B.vumkehr(art, {c, d});
};

B.vverkett = ({p, a, b, wer}) => {
  const f = poly([p, 0, 1]), g = poly([b, a]);
  const fg = poly([b * b + p, 2 * a * b, a * a]), gf = poly([a * p + b, 0, a]);
  const ok = wer === 'fg' ? fg : gf, anders = wer === 'fg' ? gf : fg;
  const o = (e, warum) => fo(e, X, PT, warum);
  const name = wer === 'fg' ? 'f(g(x))' : 'g(f(x))';
  return sc('trafo', {frage: T`Gegeben sind $f(x) = ${tex(f)}$ und $g(x) = ${tex(g)}$. Wie lautet $${name}$?`,
    ok: o(ok, wer === 'fg' ? T`$g(x)$ in $f$ einsetzen.` : T`$f(x)$ in $g$ einsetzen.`),
    falsch: [o(anders, 'Reihenfolge vertauscht: Die innere Funktion wird zuerst gerechnet.'), o(mul(f, g), 'Verketten ist nicht Multiplizieren.'),
      o(add(f, g), 'Verketten ist nicht Addieren.'), o(wer === 'fg' ? poly([b * b + p, 0, a * a]) : poly([p + b, 0, a]), wer === 'fg' ? T`$(${tex(g)})^2$ mit der binomischen Formel: Das Mischglied fehlt.` : T`Auch $${p}$ wird mit $${a}$ multipliziert.`)],
    hinweis: T`$f(g(x))$: zuerst $g(x)$ rechnen, das Ergebnis in $f$ einsetzen.`,
    zw: wer === 'fg' ? T`$f(g(x)) = (${tex(g)})^2 + ${pz(p)}$` : T`$g(f(x)) = ${a}(${tex(f)}) + ${pz(b)}$`,
    weg: [wer === 'fg' ? T`$f(g(x)) = (${tex(g)})^2 + ${pz(p)}$.` : T`$g(f(x)) = ${a}(${tex(f)}) + ${pz(b)}$.`, T`$= ${tex(ok)}$.`],
    chk: {orakel: 'verkett', f: wer === 'fg' ? py(f) : py(g), g: wer === 'fg' ? py(g) : py(f), pts: PT}, min: 2});
};
GEN.v_verkett = () => {
  const p = rnd(-4, 4), a = pick([2, 3, -1, -2]), b = rnd(-3, 3);
  if (!p || !b) return null;
  return B.vverkett({p, a, b, wer: pick(['fg', 'gf'])});
};

const SYMM = [
  ['gerade', () => poly([rnd(-5, 5), 0, pick([-3, -2, 1, 2]), 0, pick([0, 1, -1])])],
  ['ungerade', () => poly([0, rnd(-5, 5) || 1, 0, pick([-2, 1, 2, 3])])],
  ['weder', () => poly([rnd(1, 5), pick([-2, 1, 3]), pick([1, 2, -1])])],
  ['weder', () => poly([pick([-2, 1, 3]), 0, 0, pick([1, 2, -1])])],
  ['gerade', () => add(F('abs', X), rnd(-3, 3))],
  ['ungerade', () => dv(pick([1, 2, 4]), X)],
  ['gerade', () => mul(pick([2, 3, -1]), F('cos', X))],
  ['ungerade', () => add(F('sin', X), X)]
];
B.vsymm = i => {
  const [art, mach] = SYMM[i], f = mach();
  const T2 = {gerade: 'gerade: achsensymmetrisch zur $y$-Achse', ungerade: 'ungerade: punktsymmetrisch zum Ursprung', weder: 'weder gerade noch ungerade', beides: 'gerade und ungerade zugleich'};
  const W = {gerade: T`$f(-x) = f(x)$ gilt f\u00fcr jedes $x$.`, ungerade: T`$f(-x) = -f(x)$ gilt f\u00fcr jedes $x$.`, weder: 'Die Funktion mischt gerade und ungerade Teile.', beides: 'Das gilt nur f\u00fcr $f(x) = 0$.'};
  const N = {gerade: T`Gerade hiesse $f(-x) = f(x)$: Das stimmt hier nicht.`, ungerade: T`Ungerade hiesse $f(-x) = -f(x)$: Das stimmt hier nicht.`, weder: 'Pr\u00fcfe $f(-x)$: Eine Symmetrie liegt vor.', beides: 'Gerade und ungerade zugleich ist nur die Nullfunktion.'};
  return sc('trafo', {frage: T`Welche Symmetrie hat $f(x) = ${tex(f)}$?`,
    ok: {text: T2[art], wert: art, warum: W[art]},
    falsch: ['gerade', 'ungerade', 'weder', 'beides'].filter(z => z !== art).map(z => ({text: T2[z], wert: z, warum: N[z]})),
    hinweis: T`$-x$ einsetzen und mit $f(x)$ vergleichen. Gerade Potenzen und $\cos$ sind gerade, ungerade Potenzen und $\sin$ ungerade.`,
    zw: T`$f(-x) = ${tex(vereinfMinus(f))}$`,
    weg: [T`$f(-x) = ${tex(vereinfMinus(f))}$.`, T`Vergleich mit $f(x)$: ${T2[art]}.`],
    chk: {orakel: 'symm', f: py(f)}, min: 1});
};
// f(-x) als Baum: x durch (-x) ersetzen
function vereinfMinus(e) {
  if (e === X) return mul(-1, X);
  if (!Array.isArray(e) || e[0] === 'q') return e;
  if (e[0] === 'f') return ['f', e[1], vereinfMinus(e[2])];
  return [e[0], ...e.slice(1).map(vereinfMinus)];
}
GEN.v_symm = () => B.vsymm(rnd(0, SYMM.length - 1));

B.vsensor = ({R0, T: TC}) => {
  const al = 3.85e-3, R = R0 * (1 + al * TC);
  const o = (x, warum) => ({text: M(zahl(x) + '\\,\u00b0\\mathrm C'), wert: r6(x), warum});
  return sc('trafo', {fig: T`Ein Temperaturf\u00fchler Pt${R0} hat $R(T) = ${R0}\,\Omega \cdot (1 + \alpha T)$ mit $\alpha = 3.85 \cdot 10^{-3}\,\mathrm{K^{-1}}$ und $T$ in \u00b0C.`,
    frage: T`Er zeigt $${zahl(R, 5)}\,\Omega$. Wie warm ist es?`,
    ok: o(TC, T`Umkehrfunktion: $T = \frac{1}{\alpha}\left(\frac{R}{R_0} - 1\right)$.`),
    falsch: [o(R / (R0 * al), 'Die 1 in der Klammer fehlt.'), o((R / R0 + 1) / al, 'Vorzeichen: Die 1 wechselt die Seite.'),
      o((R - R0) * al, T`Durch $\alpha$ teilen, nicht mit $\alpha$ multiplizieren.`), o((R - R0) / al, T`Zuerst durch $R_0$ teilen.`)],
    hinweis: T`$R = R_0(1 + \alpha T)$ nach $T$ aufl\u00f6sen.`,
    zw: T`$\frac{R}{R_0} = ${zahl(R / R0, 5)}$`,
    weg: [T`$\frac{R}{R_0} = \frac{${zahl(R, 5)}}{${R0}} = ${zahl(R / R0, 5)}$, also $\alpha T = ${zahl(R / R0 - 1, 4)}$.`, T`$T = \frac{${zahl(R / R0 - 1, 4)}}{3.85 \cdot 10^{-3}} = ${zahl(TC)}\,\u00b0\mathrm C$.`],
    chk: {orakel: 'nullstelle', f: `${R0}*(1+${al}*x)-${R}`, lo: -200, hi: 1000}, min: 2});
};
GEN.v_sensor = () => B.vsensor({R0: pick([100, 1000]), T: pick([-20, 20, 25, 40, 50, 80, 100, 150, 200])});

// ---------- 8 Dreiecke und Trigonometrie ----------
const RAD = PI / 180;
const gr = (x, sig = 3) => zahl(x, sig) + '{}^\\circ';
const lg = (x, e) => zahl(x, 3) + (e ? '\\,\\mathrm{' + e + '}' : '');
B.drecht = ({c, al, was}) => {
  const s = Math.sin(al * RAD), k = Math.cos(al * RAD), ok = was === 'a' ? c * s : c * k;
  const o = (x, warum) => ({text: M(lg(x, 'cm')), wert: r6(x), warum});
  const name = was === 'a' ? 'die Gegenkathete $a$' : 'die Ankathete $b$';
  return sc('drei', {frage: T`Ein rechtwinkliges Dreieck hat die Hypotenuse $c = ${c}\,\mathrm{cm}$ und den Winkel $\alpha = ${gr(al)}$. Wie lang ist ${name}?`,
    ok: o(ok, was === 'a' ? T`Gegenkathete: $c \sin\alpha$.` : T`Ankathete: $c \cos\alpha$.`),
    falsch: [o(was === 'a' ? c * k : c * s, 'Sinus und Kosinus verwechselt: vom Winkel aus Gegen- und Ankathete benennen.'),
      o(c * Math.tan(al * RAD), 'Der Tangens verbindet die zwei Katheten, nicht Kathete und Hypotenuse.'),
      o(was === 'a' ? c / s : c / k, 'Falsch aufgel\u00f6st: Eine Kathete ist k\u00fcrzer als die Hypotenuse.'),
      o(c * Math.abs(was === 'a' ? Math.sin(al) : Math.cos(al)), 'Taschenrechner im Bogenmass: Der Winkel ist in Grad gegeben.')],
    hinweis: T`$\sin\alpha = \frac{\text{Gegenkathete}}{\text{Hypotenuse}}$, $\cos\alpha = \frac{\text{Ankathete}}{\text{Hypotenuse}}$.`,
    zw: was === 'a' ? T`$a = c \sin\alpha$` : T`$b = c \cos\alpha$`,
    weg: [was === 'a' ? T`$\sin\alpha = \frac{a}{c}$, also $a = c\sin\alpha$.` : T`$\cos\alpha = \frac{b}{c}$, also $b = c\cos\alpha$.`,
      T`$${c} \cdot ${was === 'a' ? '\\sin' : '\\cos'} ${gr(al)} = ${lg(ok, 'cm')}$.`],
    chk: {orakel: 'rw', c, al, was}, min: 2});
};
GEN.d_recht = () => B.drecht({c: pick([4, 5, 6, 8, 10, 12, 20]), al: pick([20, 25, 30, 35, 40, 50, 55, 60, 70]), was: pick(['a', 'b'])});

B.dleistung = ({P, Q}) => {
  const S = Math.hypot(P, Q);
  const o = (s, c, warum) => ({text: T`$S = ${zahl(s, 3)}\,\mathrm{kVA}$, $\cos\varphi = ${zahl(c, 2)}$`, wert: [r6(s), r6(c)], warum});
  return sc('drei', {fig: T`Ein Motor nimmt die Wirkleistung $P = ${P}\,\mathrm{kW}$ und die Blindleistung $Q = ${Q}\,\mathrm{kvar}$ auf.`,
    frage: 'Wie gross sind Scheinleistung und Leistungsfaktor?',
    ok: o(S, P / S, T`$S = \sqrt{P^2 + Q^2}$, $\cos\varphi = \frac{P}{S}$.`),
    falsch: [o(P + Q, P / (P + Q), T`$P$ und $Q$ stehen senkrecht aufeinander: Pythagoras statt Summe.`),
      o(S, Q / S, T`$\frac{Q}{S}$ ist $\sin\varphi$.`), o(S, P / Q, T`$\frac{P}{Q}$ ist $\frac{1}{\tan\varphi}$.`),
      o(Math.abs(Q * Q - P * P) ** 0.5, P / S, 'Die Scheinleistung ist die Hypotenuse, die gr\u00f6sste Seite.')],
    hinweis: T`Leistungsdreieck: $P$ und $Q$ sind die Katheten, $S$ die Hypotenuse.`,
    zw: T`$S = \sqrt{${P}^2 + ${Q}^2}$`,
    weg: [T`$S = \sqrt{${P * P} + ${Q * Q}}\,\mathrm{kVA} = ${zahl(S, 3)}\,\mathrm{kVA}$.`, T`$\cos\varphi = \frac{${P}}{${zahl(S, 3)}} = ${zahl(P / S, 2)}$.`],
    chk: {orakel: 'pq', P, Q}, tol: 0.01, min: 2});
};
GEN.d_leistung = () => { const [p, q] = pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [9, 12], [8, 15]]); const f = pick([1, 1, 2, 10]); return B.dleistung({P: p * f, Q: q * f}); };

B.dkos = ({a, b, g}) => {
  const cs = Math.cos(g * RAD), c = Math.sqrt(a * a + b * b - 2 * a * b * cs);
  const o = (x, warum) => ({text: M('c = ' + zahl(x, 3)), wert: r6(x), warum});
  return sc('drei', {frage: T`Im Dreieck sind $a = ${a}$, $b = ${b}$ und $\gamma = ${gr(g)}$. Wie lang ist $c$?`,
    ok: o(c, T`Zwei Seiten mit dem Winkel dazwischen: Kosinussatz.`),
    falsch: [o(Math.sqrt(a * a + b * b + 2 * a * b * cs), T`Im Kosinussatz steht ein Minus: $- 2ab\cos\gamma$.`),
      o(Math.sqrt(a * a + b * b), T`Pythagoras gilt nur bei $\gamma = 90^\circ$.`),
      o(Math.sqrt(a * a + b * b - a * b * cs), T`Der Faktor 2 fehlt: $2ab\cos\gamma$.`),
      o(Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(g))), 'Taschenrechner im Bogenmass.'),
      o(a * a + b * b - 2 * a * b * cs, T`Das ist $c^2$, noch die Wurzel ziehen.`)],
    hinweis: T`SWS: $c^2 = a^2 + b^2 - 2ab\cos\gamma$.`,
    zw: T`$c^2 = ${zahl(c * c, 4)}$`,
    weg: [T`$c^2 = ${a}^2 + ${b}^2 - 2 \cdot ${a} \cdot ${b} \cdot \cos ${gr(g)} = ${zahl(c * c, 4)}$.`, T`$c = \sqrt{${zahl(c * c, 4)}} = ${zahl(c, 3)}$.`],
    chk: {orakel: 'sws', a, b, g, was: 'c'}, min: 2});
};
GEN.d_kos = () => { const a = rnd(3, 9), b = rnd(3, 9); if (a === b) return null; return B.dkos({a, b, g: pick([30, 45, 60, 75, 100, 120, 135])}); };

B.dsin = ({a, al, b}) => {
  const sb = b * Math.sin(al * RAD) / a, be = Math.asin(sb) / RAD;
  const o = (x, warum) => ({text: M('\\beta = ' + gr(x)), wert: r6(x), warum});
  return sc('drei', {frage: T`Im Dreieck sind $a = ${a}$, $b = ${b}$ und $\alpha = ${gr(al)}$. Wie gross ist $\beta$?`,
    ok: o(be, T`Sinussatz: $\sin\beta = \frac{b \sin\alpha}{a}$. Weil $a > b$, ist $\beta < \alpha$ und es gibt nur diese L\u00f6sung.`),
    falsch: [o(180 - be, T`$180^\circ - \beta$ passt hier nicht: Gegen\u00fcber der kleineren Seite $b$ liegt der kleinere Winkel.`),
      o(Math.asin(Math.min(1, a * Math.sin(al * RAD) / b)) / RAD, 'Sinussatz falsch aufgel\u00f6st: $a$ und $b$ vertauscht.'),
      o(al * b / a, 'Winkel sind nicht proportional zu den Seiten, die Sinuswerte sind es.'),
      o(Math.asin(b * Math.sin(al) / a) / RAD, 'Taschenrechner im Bogenmass.'),
      o(90 - be, T`Das ist der Komplementwinkel, $\arccos$ statt $\arcsin$.`)],
    hinweis: T`Winkel und Gegenseite bekannt: $\frac{a}{\sin\alpha} = \frac{b}{\sin\beta}$.`,
    zw: T`$\sin\beta = ${zahl(sb, 4)}$`,
    weg: [T`$\sin\beta = \frac{${b} \cdot \sin ${gr(al)}}{${a}} = ${zahl(sb, 4)}$.`, T`$\beta = \arcsin ${zahl(sb, 4)} = ${gr(be)}$; die zweite L\u00f6sung $${gr(180 - be)}$ gibt mit $\alpha$ mehr als $180^\circ$.`],
    chk: {orakel: 'ssw', a, b, al}, min: 2});
};
GEN.d_sin = () => { const a = rnd(5, 12), b = rnd(3, a - 1), al = pick([30, 40, 45, 50, 60, 70, 80]); if (b * Math.sin(al * RAD) / a > 0.97) return null; return B.dsin({a, al, b}); };

B.dflaeche = ({a, b, g}) => {
  const A = 0.5 * a * b * Math.sin(g * RAD);
  const o = (x, warum) => ({text: M('A = ' + lg(x, 'cm^2')), wert: r6(x), warum});
  return sc('drei', {frage: T`Ein Dreieck hat die Seiten $a = ${a}\,\mathrm{cm}$ und $b = ${b}\,\mathrm{cm}$, der Winkel dazwischen ist $\gamma = ${gr(g)}$. Wie gross ist die Fl\u00e4che?`,
    ok: o(A, T`$A = \frac12 ab\sin\gamma$.`),
    falsch: [o(2 * A, T`Der Faktor $\frac12$ fehlt.`), o(0.5 * a * b * Math.abs(Math.cos(g * RAD)), T`Kosinus statt Sinus: Die H\u00f6he ist $b\sin\gamma$.`),
      o(0.5 * a * b, T`Das gilt nur bei $\gamma = 90^\circ$.`), o(0.5 * a * b * Math.abs(Math.sin(g)), 'Taschenrechner im Bogenmass.')],
    hinweis: T`Fl\u00e4che aus zwei Seiten und dem Winkel dazwischen: $A = \frac12 ab\sin\gamma$.`,
    zw: T`$\sin ${gr(g)} = ${zahl(Math.sin(g * RAD), 4)}$`,
    weg: [T`H\u00f6he auf $a$: $h = b\sin\gamma = ${zahl(b * Math.sin(g * RAD), 4)}\,\mathrm{cm}$.`, T`$A = \frac12 \cdot ${a} \cdot ${zahl(b * Math.sin(g * RAD), 4)} = ${lg(A, 'cm^2')}$.`],
    chk: {orakel: 'flaeche', a, b, g}, min: 2});
};
GEN.d_flaeche = () => B.dflaeche({a: rnd(3, 12), b: rnd(3, 12), g: pick([30, 45, 60, 120, 135, 150, 40, 70])});

// ---------- 9 Bogenmass und Sinusfunktion ----------
function piT(x) {
  const k = Math.round(x * 12 / PI);
  if (!k) return '0';
  const g = ggt(Math.abs(k), 12), p = k / g, q = 12 / g, ap = Math.abs(p);
  const z = (ap === 1 ? '' : ap) + '\\pi';
  return (p < 0 ? '-' : '') + (q === 1 ? z : '\\frac{' + z + '}{' + q + '}');
}
B.sbogen = al => {
  const x = al * RAD;
  const o = (v, warum) => ({text: M(piT(v)), wert: r6(v), warum});
  return sc('sinus', {frage: T`Wie viel sind $${gr(al)}$ im Bogenmass?`,
    ok: o(x, T`$${al} \cdot \frac{\pi}{180}$, dann k\u00fcrzen.`),
    falsch: [o(al * PI / 360, T`Durch $360^\circ$ statt $180^\circ$ geteilt.`), o(al * PI / 90, T`Durch $90^\circ$ geteilt: $90^\circ$ ist $\frac{\pi}{2}$, nicht $\pi$.`),
      o(PI * PI / x, 'Bruch umgedreht.'), o(2 * PI - x, T`Das ist $360^\circ - ${gr(al)}$.`), o(PI - x, T`Das ist $180^\circ - ${gr(al)}$.`)],
    hinweis: T`$180^\circ = \pi$, also $x = \alpha \cdot \frac{\pi}{180^\circ}$.`,
    zw: T`$\frac{${al}}{180}\pi$`,
    weg: [T`$x = ${al} \cdot \frac{\pi}{180} = \frac{${al}}{180}\pi$.`, T`Gek\u00fcrzt: $${piT(x)}$.`],
    chk: {orakel: 'bogen', al}, min: 1});
};
GEN.s_bogen = () => B.sbogen(pick([30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330]));

B.squad = ({s, q}) => {
  const c = Math.sqrt(1 - s * s) * (q === 2 || q === 3 ? -1 : 1);
  const o = (v, warum) => ({text: M('\\cos\\alpha = ' + zahl(v, 3)), wert: r6(v), warum});
  const qn = ['', 'ersten', 'zweiten', 'dritten', 'vierten'][q];
  return sc('sinus', {frage: T`Es ist $\sin\alpha = ${zahl(s, 3)}$, und $\alpha$ liegt im ${qn} Quadranten. Wie gross ist $\cos\alpha$?`,
    ok: o(c, T`$\cos\alpha = \pm\sqrt{1 - \sin^2\alpha}$, im ${qn} Quadranten ${c < 0 ? 'negativ' : 'positiv'}.`),
    falsch: [o(-c, 'Vorzeichen: Der Quadrant bestimmt es.'), o(1 - Math.abs(s), T`$\sin + \cos = 1$ gilt nicht, sondern $\sin^2 + \cos^2 = 1$.`),
      o(1 - s * s, T`Das ist $\cos^2\alpha$, noch die Wurzel ziehen.`), o(s, 'Sinus und Kosinus sind nur bei 45 Grad gleich.')],
    hinweis: T`$\sin^2\alpha + \cos^2\alpha = 1$; Vorzeichen am Einheitskreis ablesen.`,
    zw: T`$\cos^2\alpha = ${zahl(1 - s * s, 4)}$`,
    weg: [T`$\cos^2\alpha = 1 - ${pz(s)}^2 = ${zahl(1 - s * s, 4)}$, also $\lvert\cos\alpha\rvert = ${zahl(Math.abs(c), 3)}$.`, T`Im ${qn} Quadranten ist der Kosinus ${c < 0 ? 'negativ' : 'positiv'}: $\cos\alpha = ${zahl(c, 3)}$.`],
    chk: {orakel: 'quadrant', s, q}, min: 2});
};
GEN.s_quad = () => { const q = rnd(1, 4), s = pick([0.6, 0.8, 0.28, 0.96]) * (q >= 3 ? -1 : 1); return B.squad({s, q}); };

B.ssinus = ({uh, f}) => {
  const U = uh / Math.SQRT2, w = 2 * f;
  const o = (ff, u, warum) => ({text: T`$f = ${zahl(ff, 3)}\,\mathrm{Hz}$, $U = ${zahl(u, 3)}\,\mathrm V$`, wert: [r6(ff), r6(u)], warum});
  return sc('sinus', {fig: T`Eine Spannung ist $u(t) = ${uh}\,\mathrm V \cdot \sin(${w}\pi\,\mathrm{s^{-1}} \cdot t)$.`,
    frage: 'Wie gross sind Frequenz und Effektivwert?',
    ok: o(f, U, T`$\omega = 2\pi f$ und $U = \frac{\hat u}{\sqrt2}$.`),
    falsch: [o(w * PI, uh, T`$${w}\pi\,\mathrm{s^{-1}}$ ist die Kreisfrequenz, und $${uh}\,\mathrm V$ ist der Scheitelwert.`),
      o(f, uh * Math.SQRT2, T`Mit $\sqrt2$ multipliziert statt geteilt.`), o(w, U, T`Durch $\pi$ statt durch $2\pi$ geteilt.`),
      o(f, uh / 2, T`Der Effektivwert ist $\frac{\hat u}{\sqrt2}$, nicht die halbe Amplitude.`)],
    hinweis: T`$u(t) = \hat u \sin(\omega t)$ mit $\omega = 2\pi f$.`,
    zw: T`$\omega = ${w}\pi\,\mathrm{s^{-1}}$`,
    weg: [T`$f = \frac{\omega}{2\pi} = \frac{${w}\pi}{2\pi}\,\mathrm{Hz} = ${f}\,\mathrm{Hz}$.`, T`$U = \frac{${uh}\,\mathrm V}{\sqrt2} = ${zahl(U, 3)}\,\mathrm V$.`],
    chk: {orakel: 'sinus', f: `${uh}*sin(${w}*pi*x)`}, tol: 0.01, min: 2});
};
GEN.s_sinus = () => B.ssinus({uh: pick([10, 12, 24, 100, 311, 325, 400]), f: pick([50, 60, 100, 400, 1000])});

B.speriode = ({A, b}) => {
  const T0 = 2 * PI / b;
  const o = (v, warum) => ({text: M('T = ' + piT(v)), wert: r6(v), warum});
  return sc('sinus', {frage: T`Welche Periode hat $y = ${A}\sin(${b}x)$?`,
    ok: o(T0, T`$\sin(bx)$ wiederholt sich, wenn $bx$ um $2\pi$ w\u00e4chst: $T = \frac{2\pi}{b}$.`),
    falsch: [o(2 * PI * b, T`$b$ staucht, die Periode wird k\u00fcrzer: $\frac{2\pi}{b}$, nicht $2\pi b$.`), o(2 * PI, T`Die Periode h\u00e4ngt von $b$ ab.`),
      o(2 * PI / A, 'Die Amplitude \u00e4ndert die H\u00f6he, nicht die Periode.'), o(PI / b, T`Nach $\frac{\pi}{b}$ ist erst eine halbe Schwingung vorbei.`)],
    hinweis: T`Periode von $\sin(bx)$: $\frac{2\pi}{b}$.`,
    zw: T`$T = \frac{2\pi}{${b}}$`,
    weg: [T`$${b} \cdot T = 2\pi$.`, T`$T = \frac{2\pi}{${b}} = ${piT(T0)}$.`],
    chk: {orakel: 'periode', f: `${A}*sin(${b}*x)`}, min: 1});
};
GEN.s_periode = () => { const A = pick([2, 3, 4, 5]), b = pick([2, 3, 4, 6]); if (A === b) return null; return B.speriode({A, b}); };

const SWERT = [[0.5, '\\frac12'], [-0.5, '-\\frac12'], [Math.SQRT1_2, '\\frac{\\sqrt2}{2}'], [-Math.SQRT1_2, '-\\frac{\\sqrt2}{2}'], [Math.sqrt(3) / 2, '\\frac{\\sqrt3}{2}'], [-Math.sqrt(3) / 2, '-\\frac{\\sqrt3}{2}']];
B.sglg = ({fn, i}) => {
  const [c, ct] = SWERT[i];
  const m = x => ((x % (2 * PI)) + 2 * PI) % (2 * PI);
  const x1 = fn === 'sin' ? Math.asin(c) : Math.acos(c);
  const ok = fn === 'sin' ? [m(x1), m(PI - x1)] : [x1, 2 * PI - x1];
  const o = (xs, warum) => { const s = xs.slice().sort((a, b) => a - b); return {text: s.map((x, k) => M('x_' + (k + 1) + ' = ' + piT(x))).join(', '), wert: s.map(r6), warum}; };
  const T1 = {text: M('x = ' + piT(x1)), wert: [r6(x1)], warum: T`Das gibt der Taschenrechner. Pro Periode gibt es zwei L\u00f6sungen.`};
  return sc('sinus', {frage: T`Welche L\u00f6sungen hat $${'\\' + fn} x = ${ct}$ im Intervall $[0, 2\pi)$?`,
    ok: o(ok, fn === 'sin' ? T`$x_2 = \pi - x_1$: gleiche H\u00f6he auf der anderen Seite des Einheitskreises.` : T`$x_2 = 2\pi - x_1$: gleiche Breite unterhalb der $x$-Achse.`),
    falsch: [T1, o(fn === 'sin' ? [m(x1), m(2 * PI - x1)] : [x1, m(PI - x1)], fn === 'sin' ? T`$2\pi - x_1$ ist die Regel f\u00fcr den Kosinus.` : T`$\pi - x_1$ ist die Regel f\u00fcr den Sinus.`),
      o([m(x1), m(x1 + PI)], T`$x_1 + \pi$ ist die Regel f\u00fcr den Tangens.`), o(ok.map(x => m(x + PI)), 'Vorzeichen: Diese Stellen geben den Wert mit umgekehrtem Vorzeichen.')],
    hinweis: T`$x_1 = \arc${fn} c$, die zweite L\u00f6sung am Einheitskreis suchen.`,
    zw: T`$x_1 = \arc${fn}\left(${ct}\right) = ${piT(x1)}$`,
    weg: [T`$x_1 = ${piT(x1)}$${x1 < 0 ? T`, plus $2\pi$: $${piT(m(x1))}$` : ''}.`, T`${fn === 'sin' ? T`$x_2 = \pi - x_1$` : T`$x_2 = 2\pi - x_1$`}: L\u00f6sungen $${piT(Math.min(...ok))}$ und $${piT(Math.max(...ok))}$.`],
    chk: {orakel: 'loesungen', f: `${fn}(x)-(${c})`, lo: 0, hi: 2 * PI - 1e-9}, min: 2});
};
GEN.s_glg = () => B.sglg({fn: pick(['sin', 'cos']), i: rnd(0, SWERT.length - 1)});

// ---------- 10 Flaechen und Koerper ----------
B.kpquer = ({d, A, art}) => {
  if (art === 'A') {
    const v = PI * d * d / 4;
    const o = (x, warum) => ({text: M(lg(x, 'mm^2')), wert: r6(x), warum});
    return sc('koerper', {frage: T`Welchen Querschnitt hat ein Draht mit dem Durchmesser $d = ${zahl(d)}\,\mathrm{mm}$?`,
      ok: o(v, T`$A = \frac{\pi d^2}{4}$.`),
      falsch: [o(PI * d * d, T`$\pi d^2$: Der Durchmesser wurde als Radius verwendet.`), o(PI * d, T`$\pi d$ ist der Umfang, keine Fl\u00e4che.`),
        o(d * d, T`$d^2$ ist ein Quadrat mit der Seite $d$.`), o(PI * d * d / 2, T`Durch 4 teilen, nicht durch 2: $r^2 = \frac{d^2}{4}$.`)],
      hinweis: T`Kreisfl\u00e4che $\pi r^2$ mit $r = \frac d2$.`, zw: T`$r = ${zahl(d / 2)}\,\mathrm{mm}$`,
      weg: [T`$r = \frac{d}{2} = ${zahl(d / 2)}\,\mathrm{mm}$.`, T`$A = \pi r^2 = ${lg(v, 'mm^2')}$.`],
      chk: {orakel: 'kreisfl', d}, min: 1});
  }
  const dd = Math.sqrt(4 * A / PI);
  const o = (x, warum) => ({text: M('d = ' + lg(x, 'mm')), wert: r6(x), warum});
  return sc('koerper', {frage: T`Ein Kabel hat Adern mit $A = ${zahl(A)}\,\mathrm{mm^2}$. Welchen Durchmesser hat eine Ader (ein runder Draht)?`,
    ok: o(dd, T`$d = \sqrt{\frac{4A}{\pi}}$.`),
    falsch: [o(Math.sqrt(A / PI), T`Das ist der Radius, nicht der Durchmesser.`), o(Math.sqrt(A), T`$\sqrt A$ w\u00e4re die Seite eines Quadrats.`),
      o(4 * A / PI, 'Die Wurzel fehlt.'), o(A / PI, T`Das w\u00e4re $d$ aus dem Umfang $\pi d$.`)],
    hinweis: T`$A = \frac{\pi d^2}{4}$ nach $d$ aufl\u00f6sen.`, zw: T`$d^2 = \frac{4A}{\pi} = ${zahl(4 * A / PI, 4)}\,\mathrm{mm^2}$`,
    weg: [T`$d^2 = \frac{4 \cdot ${zahl(A)}}{\pi} = ${zahl(4 * A / PI, 4)}\,\mathrm{mm^2}$.`, T`$d = ${lg(dd, 'mm')}$.`],
    chk: {orakel: 'kreisd', A}, min: 2});
};
GEN.kp_quer = () => (zufall() < 0.5 ? B.kpquer({d: pick([0.5, 0.8, 1, 1.38, 1.6, 2, 2.5, 3]), art: 'A'}) : B.kpquer({A: pick([0.75, 1.5, 2.5, 4, 6, 10, 16]), art: 'd'}));

const RHO = {Kupfer: 0.0175, Aluminium: 0.028};
B.kpwid = ({mat, l, A, hin}) => {
  const rho = RHO[mat], L = hin ? 2 * l : l, R = rho * L / A;
  const o = (x, warum) => ({text: M(si(x, '\\Omega')), wert: r6(x), warum});
  return sc('koerper', {fig: T`${mat}: $\rho = ${rho}\,\Omega\,\mathrm{mm^2/m}$.`,
    frage: hin ? T`Eine Zuleitung ist $${l}\,\mathrm m$ lang (Hin- und R\u00fcckleiter, je $A = ${zahl(A)}\,\mathrm{mm^2}$). Wie gross ist der Widerstand der ganzen Leitung?` : T`Ein Draht ist $${l}\,\mathrm m$ lang und hat $A = ${zahl(A)}\,\mathrm{mm^2}$. Wie gross ist sein Widerstand?`,
    ok: o(R, hin ? 'Der Strom fliesst hin und zur\u00fcck: doppelte L\u00e4nge.' : T`$R = \rho\frac{l}{A}$.`),
    falsch: [o(hin ? rho * l / A : 2 * rho * l / A, hin ? 'Der R\u00fcckleiter fehlt: Der Strom fliesst durch beide Adern.' : 'Hin- und R\u00fcckleiter gerechnet, gefragt ist der eine Draht.'),
      o(rho * L * A, T`Mit $A$ multipliziert: Ein dickerer Draht leitet besser, $A$ geh\u00f6rt in den Nenner.`),
      o(rho * A / L, T`L\u00e4nge und Querschnitt vertauscht.`), o(R * 10, 'Um eine Zehnerpotenz verrechnet.')],
    hinweis: T`$R = \rho\frac{l}{A}$ mit $l$ in m und $A$ in $\mathrm{mm^2}$.`,
    zw: T`$l = ${L}\,\mathrm m$`,
    weg: [hin ? T`Leiterl\u00e4nge $2 \cdot ${l}\,\mathrm m = ${L}\,\mathrm m$.` : T`$l = ${L}\,\mathrm m$, $A = ${zahl(A)}\,\mathrm{mm^2}$.`, T`$R = ${rho} \cdot \frac{${L}}{${zahl(A)}}\,\Omega = ${si(R, '\\Omega')}$.`],
    chk: {orakel: 'wert', f: `${rho}*${L}/${A}`}, min: 2});
};
GEN.kp_wid = () => B.kpwid({mat: pick(['Kupfer', 'Kupfer', 'Aluminium']), l: pick([10, 20, 25, 50, 100, 200]), A: pick([0.75, 1.5, 2.5, 4, 6, 10]), hin: zufall() < 0.4});

const FORMEN = {
  zyl: {n: 'Zylinder', v: (r, h) => PI * r * r * h, t: (r, h) => T`$V = \pi r^2 h = \pi \cdot ${r}^2 \cdot ${h}$`},
  kegel: {n: 'Kegel', v: (r, h) => PI * r * r * h / 3, t: (r, h) => T`$V = \frac13 \pi r^2 h = \frac13 \pi \cdot ${r}^2 \cdot ${h}$`},
  kugel: {n: 'Kugel', v: r => 4 / 3 * PI * r ** 3, t: r => T`$V = \frac43 \pi r^3 = \frac43 \pi \cdot ${r}^3$`}
};
B.kpvol = ({form, r, h}) => {
  const F0 = FORMEN[form], V = F0.v(r, h);
  const o = (x, warum) => ({text: M(lg(x, 'cm^3')), wert: r6(x), warum});
  const masse = form === 'kugel' ? T`mit dem Radius $r = ${r}\,\mathrm{cm}$` : T`mit $r = ${r}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$`;
  const falsch = form === 'kugel' ? [o(4 * PI * r * r, T`$4\pi r^2$ ist die Oberfl\u00e4che.`), o(4 / 3 * PI * r * r, T`$r^3$, nicht $r^2$.`), o(4 / 3 * PI * (2 * r) ** 3, 'Durchmesser statt Radius.'), o(PI * r ** 3, T`Der Faktor $\frac43$ fehlt.`)]
    : [o(form === 'zyl' ? V / 3 : 3 * V, form === 'zyl' ? T`$\frac13$ gilt f\u00fcr Kegel und Pyramide.` : T`Der Faktor $\frac13$ fehlt.`), o(F0.v(2 * r, h), 'Durchmesser statt Radius.'),
      o(F0.v(r, h) / r, T`$r^2$, nicht $r$.`), o(2 * PI * r * h * (form === 'zyl' ? 1 : 1 / 3), T`$2\pi r h$ ist eine Mantelfl\u00e4che.`)];
  return sc('koerper', {frage: T`Wie gross ist das Volumen einer ${F0.n === 'Kugel' ? 'Kugel' : F0.n === 'Kegel' ? 'Kegels' : 'Zylinders'} ${masse}?`.replace('einer Kegels', 'eines Kegels').replace('einer Zylinders', 'eines Zylinders'),
    ok: o(V, form === 'kugel' ? T`$V = \frac43\pi r^3$.` : form === 'kegel' ? T`$V = \frac13 G h$.` : T`$V = G h$.`), falsch,
    hinweis: T`Grundfl\u00e4che $G = \pi r^2$. Spitze K\u00f6rper haben $\frac13$.`,
    zw: F0.t(r, h),
    weg: [F0.t(r, h) + '.', T`$V = ${lg(V, 'cm^3')}$.`],
    chk: {orakel: 'volumen', form, r, h: h || 0}, min: 2});
};
GEN.kp_vol = () => { const form = pick(['zyl', 'kegel', 'kugel']); return B.kpvol({form, r: rnd(2, 6), h: form === 'kugel' ? 0 : rnd(3, 12)}); };

B.kpmass = ({k, art, w}) => {
  const p = {L: 1, A: 2, V: 3}[art], e = {L: 'cm', A: 'cm^2', V: 'cm^3'}[art], wn = {L: 'eine L\u00e4nge', A: 'eine Fl\u00e4che', V: 'ein Volumen'}[art];
  const o = (x, warum) => ({text: M(lg(x, e)), wert: r6(x), warum});
  return sc('koerper', {frage: T`Ein Modell ist $${k}$-mal so gross wie das Original (jede L\u00e4nge mal ${k}). Am Original misst ${wn} $${w}\,\mathrm{${e}}$. Wie viel ist es am Modell?`,
    ok: o(w * k ** p, art === 'L' ? T`L\u00e4ngen mal $k$.` : art === 'A' ? T`Fl\u00e4chen mal $k^2$.` : T`Volumen mal $k^3$.`),
    falsch: [1, 2, 3].filter(q => q !== p).map(q => o(w * k ** q, q === 1 ? 'Nur L\u00e4ngen wachsen mit $k$.' : q === 2 ? T`$k^2$ gilt f\u00fcr Fl\u00e4chen.` : T`$k^3$ gilt f\u00fcr Volumen.`))
      .concat([o(w * k * p, T`Nicht $${p} \cdot k$, sondern $k^${p}$.`), o(w / k ** p, 'Das Modell ist gr\u00f6sser: multiplizieren, nicht teilen.')]),
    hinweis: T`Massstab $k$: L\u00e4nge $k$, Fl\u00e4che $k^2$, Volumen $k^3$.`,
    zw: p === 1 ? T`Faktor $${k}$` : T`Faktor $${k}^${p} = ${k ** p}$`,
    weg: [T`${art === 'L' ? 'Eine L\u00e4nge' : art === 'A' ? 'Eine Fl\u00e4che' : 'Ein Volumen'} w\u00e4chst mit $${p === 1 ? 'k' : 'k^' + p} = ${k ** p}$.`, T`$${w} \cdot ${k ** p} = ${lg(w * k ** p, e)}$.`],
    chk: {orakel: 'massstab', k, p, w}, min: 1});
};
GEN.kp_mass = () => { const art = pick(['A', 'V', 'V', 'A', 'L']), k = pick([2, 3, 4, 5, 10]); return B.kpmass({k, art, w: pick([2, 3, 5, 8, 12])}); };

B.kpmasse = ({l, A}) => {
  const V = A * l, m = 8.9 * V;
  const o = (x, warum) => ({text: M(si(x, 'g')), wert: r6(x), warum});
  return sc('koerper', {fig: T`Eine Wicklung besteht aus $${l}\,\mathrm m$ Kupferdraht mit $A = ${zahl(A)}\,\mathrm{mm^2}$. Kupfer hat die Dichte $8.9\,\mathrm{g/cm^3}$.`,
    frage: 'Wie schwer ist der Draht?',
    ok: o(m, T`$V = A\,l$ in $\mathrm{cm^3}$, mal Dichte.`),
    falsch: [o(m * 10, T`Einheiten: $1\,\mathrm{mm^2} \cdot 1\,\mathrm m = 1\,\mathrm{cm^3}$, nicht $10\,\mathrm{cm^3}$.`), o(m / 1000, T`Einheiten: $\mathrm{mm^2} \cdot \mathrm m$ gibt $\mathrm{cm^3}$, nicht $\mathrm{mm^3}$.`),
      o(V / 8.9, 'Durch die Dichte geteilt statt multipliziert.'), o(m * 1000, 'Um den Faktor 1000 verrechnet.')],
    hinweis: T`$1\,\mathrm{mm^2} \cdot 1\,\mathrm m = 10^{-6}\,\mathrm{m^2} \cdot 1\,\mathrm m = 10^{-6}\,\mathrm{m^3} = 1\,\mathrm{cm^3}$.`,
    zw: T`$V = ${zahl(V)}\,\mathrm{cm^3}$`,
    weg: [T`$V = ${zahl(A)}\,\mathrm{mm^2} \cdot ${l}\,\mathrm m = ${zahl(V)}\,\mathrm{cm^3}$.`, T`$m = 8.9\,\mathrm{g/cm^3} \cdot ${zahl(V)}\,\mathrm{cm^3} = ${si(m, 'g')}$.`],
    chk: {orakel: 'drahtmasse', l, A}, min: 2});
};
GEN.kp_masse = () => B.kpmasse({l: pick([20, 50, 100, 200, 500]), A: pick([0.25, 0.5, 0.75, 1, 1.5])});

// ---------- 11 Vektoren ----------
const vT = v => '\\left(' + v.map(x => zahl(x, 3)).join('\\,;\\,') + '\\right)';
const vnorm = v => Math.hypot(...v);
const vdot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const VBET = [[3, 4], [6, 8], [5, 12], [8, 6], [1, 2, 2], [2, 3, 6], [4, 4, 2], [2, 6, 9], [12, 5], [2, 1, 2]];
B.vkbetrag = v => {
  const n = vnorm(v), e = v.map(x => x / n);
  const o = (b, ev, warum) => ({text: T`$\lvert\vec a\rvert = ${zahl(b, 3)}$, $\vec e = ${vT(ev)}$`, wert: [r6(b), ...ev.map(r6)], warum});
  const s = v.reduce((a, x) => a + x, 0);
  return sc('vektor', {frage: T`Wie gross sind Betrag und Einheitsvektor von $\vec a = ${vT(v)}$?`,
    ok: o(n, e, T`Betrag mit Pythagoras, dann jede Komponente durch den Betrag.`),
    falsch: [o(s, v.map(x => x / s), 'Komponenten addiert statt Pythagoras.'), o(n, e.slice().reverse(), 'Komponenten vertauscht: Das zeigt in eine andere Richtung.'),
      o(n * n, v.map(x => x / (n * n)), T`Wurzel vergessen: $${zahl(n * n)}$ ist das Quadrat des Betrags.`), o(n, v.map(x => x * n), 'Mit dem Betrag multipliziert statt geteilt.')],
    hinweis: T`$\lvert\vec a\rvert = \sqrt{a_x^2 + a_y^2${v.length === 3 ? ' + a_z^2' : ''}}$, $\vec e = \frac{\vec a}{\lvert\vec a\rvert}$.`,
    zw: T`$\lvert\vec a\rvert^2 = ${zahl(n * n)}$`,
    weg: [T`$\lvert\vec a\rvert = \sqrt{${v.map(x => x * x).join(' + ')}} = ${zahl(n, 3)}$.`, T`$\vec e = \frac{1}{${zahl(n, 3)}}${vT(v)} = ${vT(e)}$.`],
    chk: {orakel: 'vbetrag', v}, min: 2});
};
GEN.vk_betrag = () => { const v = pick(VBET).map(x => x * pick([1, -1])); return B.vkbetrag(v); };

B.vkwinkel = (a, b) => {
  const d = vdot(a, b), na = vnorm(a), nb = vnorm(b), c = d / (na * nb), phi = Math.acos(c) / RAD;
  const o = (x, warum) => ({text: M('\\varphi = ' + gr(x)), wert: r6(x), warum});
  return sc('vektor', {frage: T`Welchen Winkel schliessen $\vec a = ${vT(a)}$ und $\vec b = ${vT(b)}$ ein?`,
    ok: o(phi, T`$\cos\varphi = \frac{\vec a \cdot \vec b}{\lvert\vec a\rvert\,\lvert\vec b\rvert}$.`),
    falsch: [o(180 - phi, 'Vorzeichen des Skalarprodukts verloren.'), o(90 - phi, T`$\arcsin$ statt $\arccos$.`),
      o(Math.acos(Math.max(-1, Math.min(1, d / (na * na)))) / RAD, T`Durch $\lvert\vec a\rvert^2$ statt $\lvert\vec a\rvert\,\lvert\vec b\rvert$ geteilt.`),
      o(90, 'Senkrecht nur bei Skalarprodukt null.'), o(Math.acos(Math.max(-1, Math.min(1, d / (na * na + nb * nb)))) / RAD, 'Die Betr\u00e4ge werden multipliziert, nicht addiert.')],
    hinweis: 'Skalarprodukt, beide Betr\u00e4ge, dann $\\arccos$.',
    zw: T`$\vec a \cdot \vec b = ${zahl(d)}$`,
    weg: [T`$\vec a \cdot \vec b = ${a.map((x, i) => pz(x) + ' \\cdot ' + pz(b[i])).join(' + ')} = ${zahl(d)}$; $\lvert\vec a\rvert = ${zahl(na, 4)}$, $\lvert\vec b\rvert = ${zahl(nb, 4)}$.`,
      T`$\cos\varphi = \frac{${zahl(d)}}{${zahl(na * nb, 4)}} = ${zahl(c, 4)}$, $\varphi = ${gr(phi)}$.`],
    chk: {orakel: 'vwinkel', a, b}, min: 2});
};
GEN.vk_winkel = () => {
  const n = pick([2, 3]), a = Array.from({length: n}, () => rnd(-4, 4)), b = Array.from({length: n}, () => rnd(-4, 4));
  if (!vnorm(a) || !vnorm(b) || vdot(a, b) === 0 || Math.abs(Math.abs(vdot(a, b)) - vnorm(a) * vnorm(b)) < 1e-9) return null;
  return B.vkwinkel(a, b);
};

B.vksenk = ({a1, a3, b}) => {
  const k = -(a1 * b[0] + a3 * b[2]) / b[1];
  const o = (x, warum) => ({text: M('k = ' + zn(x)), wert: r6(x), warum});
  return sc('vektor', {frage: T`F\u00fcr welches $k$ stehen $\vec a = \left(${a1}\,;\,k\,;\,${a3}\right)$ und $\vec b = ${vT(b)}$ senkrecht aufeinander?`,
    ok: o(k, 'Skalarprodukt null setzen und nach $k$ aufl\u00f6sen.'),
    falsch: [o(-k, 'Vorzeichen beim Aufl\u00f6sen.'), o(-(a1 * b[0] + a3 * b[2]), T`Noch durch $${b[1]}$ teilen.`),
      o(-(a1 * b[0] - a3 * b[2]) / b[1], 'Vorzeichen einer Komponente verloren.'), o(0, 'Senkrecht heisst Skalarprodukt null, nicht $k = 0$.')],
    hinweis: T`Senkrecht: $\vec a \cdot \vec b = 0$.`,
    zw: T`$${pz(a1)} \cdot ${pz(b[0])} + ${pz(b[1])}\,k + ${pz(a3)} \cdot ${pz(b[2])} = 0$`,
    weg: [T`$${zahl(a1 * b[0] + a3 * b[2])} + ${pz(b[1])}\,k = 0$.`, T`$k = ${zn(k)}$.`],
    chk: {orakel: 'nullstelle', f: `${a1}*${b[0]}+x*(${b[1]})+${a3}*${b[2]}`, lo: -100, hi: 100}, min: 2});
};
GEN.vk_senk = () => { const a1 = rnd(-4, 5), a3 = rnd(-4, 5), b = [rnd(-4, 4), pick([-2, -1, 1, 2, 3]), rnd(-4, 4)]; const s = a1 * b[0] + a3 * b[2]; if (!s || !a1 || !a3) return null; return B.vksenk({a1, a3, b}); };

B.vkgerade = ({A, Bp, t}) => {
  const v = Bp.map((x, i) => x - A[i]), P = A.map((x, i) => x + t * v[i]);
  const o = (p, warum) => ({text: M(vT(p)), wert: p.map(r6), warum});
  return sc('vektor', {frage: T`Die Gerade geht durch $A${vT(A)}$ und $B${vT(Bp)}$: $\vec r(t) = A + t\,(B - A)$. Welcher Punkt geh\u00f6rt zu $t = ${t}$?`,
    ok: o(P, T`Richtung $B - A$, dann $A + ${t}\,(B - A)$.`),
    falsch: [o(A.map((x, i) => x + t * Bp[i]), T`Richtung ist $B - A$, nicht $B$.`), o(A.map((x, i) => x - t * v[i]), T`$A - B$ zeigt in die Gegenrichtung.`),
      o(Bp.map((x, i) => x + t * v[i]), T`Start in $A$, nicht in $B$.`), o(v.map(x => t * x), T`Der Aufpunkt $A$ fehlt.`)],
    hinweis: T`$\vec v = B - A$, Punkt $= A + t\,\vec v$.`,
    zw: T`$\vec v = ${vT(v)}$`,
    weg: [T`$\vec v = B - A = ${vT(v)}$.`, T`$A + ${t}\,\vec v = ${vT(P)}$.`],
    chk: {orakel: 'punkt', A, B: Bp, t}, min: 1});
};
GEN.vk_gerade = () => { const n = pick([2, 3]), A = Array.from({length: n}, () => rnd(-3, 4)), Bp = Array.from({length: n}, () => rnd(-3, 5)); if (A.every((x, i) => x === Bp[i])) return null; return B.vkgerade({A, Bp, t: pick([2, 3, -1, -2, 0.5])}); };

B.vkzeiger = ({x, y}) => {
  const m = w => ((w % 360) + 360) % 360, phi = m(Math.atan2(y, x) / RAD), at = Math.atan(y / x) / RAD;
  const o = (w, warum) => ({text: M(gr(w)), wert: r6(w), warum});
  return sc('vektor', {frage: T`Ein Zeiger hat die Komponenten $x = ${x}$ und $y = ${y}$. Welchen Winkel hat er zur positiven $x$-Achse (zwischen $0^\circ$ und $360^\circ$)?`,
    ok: o(phi, x < 0 ? T`$x < 0$: zu $\arctan\frac yx$ noch $180^\circ$ addieren.` : y < 0 ? T`Vierter Quadrant: $360^\circ$ addieren.` : 'Erster Quadrant: $\\arctan\\frac yx$ stimmt.'),
    falsch: [o(at, 'Das liefert der Taschenrechner direkt, ohne Quadrant.'), o(m(at + 180), x < 0 ? 'Vorzeichen falsch gelesen.' : T`$180^\circ$ nur bei $x < 0$ addieren.`),
      o(m(Math.atan2(x, y) / RAD), T`$\arctan\frac xy$ statt $\arctan\frac yx$.`), o(m(Math.abs(at)), 'Vorzeichen der Komponenten \u00fcbersehen.'), o(m(-phi), T`An der $x$-Achse gespiegelt: Vorzeichen von $y$.`)],
    hinweis: 'Zuerst den Quadranten bestimmen, dann $\\arctan\\frac{y}{x}$ anpassen.',
    zw: T`$\arctan\frac{${y}}{${x}} = ${gr(at)}$`,
    weg: [T`$\arctan\frac{${y}}{${x}} = ${gr(at)}$.`, T`Quadrant aus den Vorzeichen: $\varphi = ${gr(phi)}$.`],
    chk: {orakel: 'zeiger', x, y}, min: 2});
};
GEN.vk_zeiger = () => { const [a, b] = pick([[3, 4], [4, 3], [1, 1], [5, 12], [1, 2], [2, 1], [1, 3]]); const x = a * pick([1, -1]), y = b * pick([1, -1]); return B.vkzeiger({x, y}); };

B.vkkraft = ({Bf, I, l, phi}) => {
  const F = Bf * I * l * Math.sin(phi * RAD);
  const o = (x, warum) => ({text: M(si(x, 'N')), wert: r6(x), warum});
  return sc('vektor', {fig: T`Ein Leiter von $l = ${zahl(l)}\,\mathrm m$ f\u00fchrt $I = ${I}\,\mathrm A$ in einem Magnetfeld $B = ${zahl(Bf)}\,\mathrm T$. Strom und Feld schliessen $\varphi = ${gr(phi)}$ ein.`,
    frage: 'Wie gross ist die Kraft auf den Leiter?',
    ok: o(F, T`$F = B\,I\,l\sin\varphi$, der Betrag des Vektorprodukts.`),
    falsch: [o(Bf * I * l * Math.cos(phi * RAD), T`Kosinus statt Sinus: Bei $\varphi = 0^\circ$ (Strom parallel zum Feld) ist die Kraft null.`), o(Bf * I * l, T`Das gilt nur bei $\varphi = 90^\circ$.`),
      o(Bf * I * l * Math.abs(Math.sin(phi)), 'Taschenrechner im Bogenmass.'), o(Bf * I / l * Math.sin(phi * RAD), T`Mit $l$ multiplizieren, nicht teilen.`)],
    hinweis: T`$F = B\,I\,l\sin\varphi$ mit $\varphi$ zwischen Strom und Feld.`,
    zw: T`$\sin ${gr(phi)} = ${zahl(Math.sin(phi * RAD), 4)}$`,
    weg: [T`$B\,I\,l = ${zahl(Bf)} \cdot ${I} \cdot ${zahl(l)} = ${zahl(Bf * I * l, 4)}\,\mathrm N$.`, T`$F = ${zahl(Bf * I * l, 4)}\,\mathrm N \cdot \sin ${gr(phi)} = ${si(F, 'N')}$.`],
    chk: {orakel: 'kraft', B: Bf, I, l, phi}, min: 2});
};
GEN.vk_kraft = () => B.vkkraft({Bf: pick([0.1, 0.2, 0.5, 0.8, 1.2]), I: pick([2, 5, 10, 20]), l: pick([0.1, 0.2, 0.5, 1]), phi: pick([30, 45, 60, 20, 75])});

// ---------- 12 Grenzwert und Ableitung ----------
B.asek = ({c, x1, x2}) => {
  const f = poly(c), y1 = ev(f, {x: x1}), y2 = ev(f, {x: x2}), dx = x2 - x1, dy = y2 - y1, m = dy / dx;
  const abl = x => c[1] + 2 * c[2] * x + 3 * (c[3] || 0) * x * x;
  return sc('grenz', {frage: T`Wie gross ist die mittlere \u00c4nderungsrate (Sekantensteigung) von $f(x) = ${tex(f)}$ zwischen $x_1 = ${x1}$ und $x_2 = ${x2}$?`,
    ok: zo(m, 'Differenz der Funktionswerte durch Differenz der Stellen.'),
    falsch: [zo(dy, T`Noch durch $\Delta x = ${dx}$ teilen.`), zo(-m, 'Reihenfolge oben und unten gleich: $\\frac{f(x_2) - f(x_1)}{x_2 - x_1}$.'),
      zo(abl(x1), T`Das ist die Tangentensteigung $f'(${x1})$, nicht die Sekante.`), zo(abl(x2), T`Das ist die Tangentensteigung $f'(${x2})$, nicht die Sekante.`),
      zo(dx / dy, 'Kehrwert: $\\Delta y$ geh\u00f6rt in den Z\u00e4hler.')],
    hinweis: 'Mittlere \u00c4nderungsrate: $m = \\frac{f(x_2) - f(x_1)}{x_2 - x_1}$.',
    zw: T`$f(${x1}) = ${zahl(y1)}$, $f(${x2}) = ${zahl(y2)}$`,
    weg: [T`$f(${x1}) = ${zahl(y1)}$, $f(${x2}) = ${zahl(y2)}$.`, T`$m = \frac{${zahl(y2)} - ${pz(y1)}}{${x2} - ${pz(x1)}} = ${zn(m)}$.`],
    chk: {orakel: 'sekante', f: py(f), x1, x2}, min: 2});
};
GEN.a_sekante = () => { const x1 = rnd(-2, 2); return B.asek({c: [rnd(-3, 3), rnd(-4, 4), pick([1, 2, -1, 3, 0.5]), pick([0, 0, 0, 1])], x1, x2: x1 + pick([1, 2, 3])}); };

B.alim = (art, p) => {
  const nicht = {text: 'Der Grenzwert existiert nicht.', warum: 'Nach dem K\u00fcrzen l\u00e4sst sich der Wert einsetzen.'};
  if (art === 'eins') {
    const {x0, u} = p, L = x0 + u;
    const f = dv(poly([-u * x0, u - x0, 1]), add(X, -x0));
    return sc('grenz', {frage: T`Berechne $\lim\limits_{x \to ${x0}} ${tex(f)}$.`,
      ok: zo(L, T`Z\u00e4hler $= (${tex(add(X, -x0))})(${tex(add(X, u))})$, k\u00fcrzen, dann $x = ${x0}$ einsetzen.`),
      falsch: [zo(0, 'Einsetzen gibt $\\frac00$: unbestimmt, nicht 0.'), nicht, zo(u, T`Nach dem K\u00fcrzen noch $x = ${x0}$ einsetzen.`), zo(-L, 'Vorzeichenfehler beim Faktorisieren.'), zo(x0 - u, 'Vorzeichenfehler beim Faktorisieren.')],
      hinweis: 'Einsetzen gibt $\\frac00$: Z\u00e4hler faktorisieren, den gemeinsamen Faktor k\u00fcrzen, dann einsetzen.',
      zw: T`Z\u00e4hler: $(${tex(add(X, -x0))})(${tex(add(X, u))})$`,
      weg: [T`$${tex(poly([-u * x0, u - x0, 1]))} = (${tex(add(X, -x0))})(${tex(add(X, u))})$.`, T`Gek\u00fcrzt bleibt $${tex(add(X, u))}$, bei $x = ${x0}$: $${zn(L)}$.`],
      chk: {orakel: 'lim_x', f: py(f), x0}, min: 2});
  }
  const {x0, s} = p, L = 2 * x0 / (x0 - s);
  const f = dv(poly([-x0 * x0, 0, 1]), poly([x0 * s, -(x0 + s), 1]));
  return sc('grenz', {frage: T`Berechne $\lim\limits_{x \to ${x0}} ${tex(f)}$.`,
    ok: zo(L, 'Z\u00e4hler und Nenner faktorisieren, $(x - x_0)$ k\u00fcrzen, einsetzen.'),
    falsch: [zo(0, 'Einsetzen gibt $\\frac00$: unbestimmt, nicht 0.'), nicht, zo(x0 / (x0 - s), T`Nach dem K\u00fcrzen bleibt im Z\u00e4hler $${tex(add(X, x0))}$, das gibt $${2 * x0}$.`),
      zo(2 * x0 / (x0 + s), T`Vorzeichen: Im Nenner bleibt $${tex(add(X, -s))}$.`), zo(-L, 'Vorzeichenfehler beim Faktorisieren.')],
    hinweis: 'Einsetzen gibt $\\frac00$: Z\u00e4hler und Nenner faktorisieren, den gemeinsamen Faktor k\u00fcrzen, dann einsetzen.',
    zw: T`Z\u00e4hler $(${tex(add(X, -x0))})(${tex(add(X, x0))})$, Nenner $(${tex(add(X, -x0))})(${tex(add(X, -s))})$`,
    weg: [T`Z\u00e4hler $(${tex(add(X, -x0))})(${tex(add(X, x0))})$, Nenner $(${tex(add(X, -x0))})(${tex(add(X, -s))})$.`, T`Gek\u00fcrzt: $\frac{${tex(add(X, x0))}}{${tex(add(X, -s))}}$, bei $x = ${x0}$: $\frac{${2 * x0}}{${x0 - s}} = ${zn(L)}$.`],
    chk: {orakel: 'lim_x', f: py(f), x0}, min: 3});
};
GEN.a_lim = () => {
  if (zufall() < 0.5) { const x0 = pick([-3, -2, -1, 1, 2, 3, 4]), u = rnd(-5, 5); if (x0 + u === 0 || !u) return null; return B.alim('eins', {x0, u}); }
  const x0 = pick([1, 2, 3, -1, -2]), s = rnd(-3, 4);
  if (s === x0 || s === -x0 || !s) return null;
  return B.alim('zwei', {x0, s});
};

B.arate = (art, p) => {
  const o = (x, u, warum) => ({text: M(si(x, u)), wert: r6(x), warum});
  if (art === 'C') {
    const {C, s} = p, i = C * s * 1000;
    return sc('grenz', {frage: T`An einem Kondensator mit $C = ${si(C, 'F')}$ steigt die Spannung gleichm\u00e4ssig um $${zahl(s)}\,\mathrm{V}$ pro Millisekunde. Wie gross ist der Strom?`,
      ok: o(i, 'A', '$i = C\\,\\frac{du}{dt}$ mit $\\frac{du}{dt}$ in V/s.'),
      falsch: [o(i / 1000, 'A', 'Pro Millisekunde heisst 1000-mal so viel pro Sekunde.'), o(i * 1000, 'A', 'Ein Faktor 1000 zu viel: Vorsilben pr\u00fcfen.'), o(C / (s * 1000), 'A', '$i = C\\,\\frac{du}{dt}$: multiplizieren, nicht teilen.')],
      hinweis: 'Kondensator: $i = C\\,\\frac{du}{dt}$, die \u00c4nderungsrate der Spannung in V/s.',
      zw: T`$\frac{du}{dt} = ${zahl(s * 1000)}\,\mathrm{V/s}$`,
      weg: [T`$\frac{du}{dt} = ${zahl(s)}\,\mathrm{V/ms} = ${zahl(s * 1000)}\,\mathrm{V/s}$.`, T`$i = ${si(C, 'F')} \cdot ${zahl(s * 1000)}\,\mathrm{V/s} = ${si(i, 'A')}$.`],
      chk: {orakel: 'wert', f: `${C}*${s}/1e-3`}, min: 2});
  }
  if (art === 'L') {
    const {L, s} = p, u = L * s * 1000;
    return sc('grenz', {frage: T`Durch eine Spule mit $L = ${si(L, 'H')}$ steigt der Strom gleichm\u00e4ssig um $${zahl(s)}\,\mathrm{A}$ pro Millisekunde. Wie gross ist die Spannung an der Spule?`,
      ok: o(u, 'V', '$u = L\\,\\frac{di}{dt}$ mit $\\frac{di}{dt}$ in A/s.'),
      falsch: [o(u / 1000, 'V', 'Pro Millisekunde heisst 1000-mal so viel pro Sekunde.'), o(u * 1000, 'V', 'Ein Faktor 1000 zu viel: Vorsilben pr\u00fcfen.'), o(L / (s * 1000), 'V', '$u = L\\,\\frac{di}{dt}$: multiplizieren, nicht teilen.')],
      hinweis: 'Spule: $u = L\\,\\frac{di}{dt}$, die \u00c4nderungsrate des Stroms in A/s.',
      zw: T`$\frac{di}{dt} = ${zahl(s * 1000)}\,\mathrm{A/s}$`,
      weg: [T`$\frac{di}{dt} = ${zahl(s)}\,\mathrm{A/ms} = ${zahl(s * 1000)}\,\mathrm{A/s}$.`, T`$u = ${si(L, 'H')} \cdot ${zahl(s * 1000)}\,\mathrm{A/s} = ${si(u, 'V')}$.`],
      chk: {orakel: 'wert', f: `${L}*${s}/1e-3`}, min: 2});
  }
  const {a, b, t0} = p, q = poly([0, b, a], TT), i = 2 * a * t0 + b;
  const z = (x, warum) => ({text: M(zahl(x) + '\\,\\mathrm{mA}'), wert: [r6(x)], warum});
  return sc('grenz', {frage: T`Die Ladung ist $q(t) = ${tex(q)}$ (in mC, $t$ in s). Wie gross ist der Strom $i = \dot q$ bei $t_0 = ${t0}\,\mathrm{s}$?`,
    ok: z(i, T`$\dot q(t) = ${tex(poly([b, 2 * a], TT))}$ bei $t_0$ einsetzen.`),
    falsch: [z(a * t0 + b, 'Das ist der mittlere Strom von 0 bis $t_0$, nicht der Momentanwert.'), z(a * t0 * t0 + b * t0, 'Das ist die Ladung $q(t_0)$, nicht der Strom.'),
      z(2 * a * t0, T`Auch $${tex(mul(b, TT))}$ wird abgeleitet: Es gibt $${b}$.`), z(2 * a + b, T`Die Ableitung bei $t_0 = ${t0}$ auswerten.`)],
    hinweis: 'Strom ist die \u00c4nderungsrate der Ladung: $i = \\dot q = \\frac{dq}{dt}$.',
    zw: T`$\dot q(t) = ${tex(poly([b, 2 * a], TT))}$`,
    weg: [T`$\dot q(t) = ${tex(poly([b, 2 * a], TT))}$.`, T`$i(${t0}) = ${zahl(i)}\,\mathrm{mA}$.`],
    chk: {orakel: 'abl', f: py(q), pts: [t0], var: 't'}, min: 2});
};
GEN.a_rate = () => {
  const art = pick(['C', 'L', 'q']);
  if (art === 'C') return B.arate(art, {C: pick([1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6]), s: pick([0.5, 1, 2, 5, 10])});
  if (art === 'L') return B.arate(art, {L: pick([1e-3, 2.2e-3, 10e-3, 47e-3, 0.1]), s: pick([0.1, 0.5, 2, 10])});
  return B.arate(art, {a: pick([1, 2, 3, 5]), b: rnd(-2, 4), t0: pick([2, 3, 4])});
};

// ---------- 13 Ableitungsregeln ----------
const GRUND = {
  pot: ({k, n}) => ({f: mul(k, pw(X, n)), p: mul(k, pw(X, n)), d: mul(k * n, pw(X, n - 1)),
    err: [[mul(k * n, pw(X, n)), 'Der Exponent sinkt beim Ableiten um 1.'], [mul(k, pw(X, n - 1)), 'Der Exponent kommt als Faktor herunter.']]}),
  kehr: ({k, n}) => ({f: dv(k, pw(X, n)), p: mul(k, pw(X, -n)), d: dv(-k * n, pw(X, n + 1)),
    err: [[dv(k * n, pw(X, n + 1)), T`Vorzeichen: $x^{-${n}}$ abgeleitet gibt $-${n}\,x^{-${n + 1}}$.`], [dv(-k * n, pw(X, n - 1)), T`Exponent: $-${n} - 1 = -${n + 1}$.`]]}),
  wurzel: ({k}) => ({f: mul(k, F('sqrt', X)), p: mul(k, pw(X, Q(1, 2))), d: dv(k, mul(2, F('sqrt', X))),
    err: [[dv(k, F('sqrt', X)), "Der Faktor $\\frac12$ fehlt: $(\\sqrt x)' = \\frac{1}{2\\sqrt x}$."], [mul(Q(k, 2), F('sqrt', X)), 'Der Exponent sinkt: $x^{\\frac12}$ wird zu $x^{-\\frac12}$.']]}),
  konst: ({c}) => ({f: c, p: c, d: 0, err: [[c, 'Eine Konstante f\u00e4llt beim Ableiten weg.']]}),
  lin: ({k}) => ({f: mul(k, X), p: mul(k, X), d: k, err: [[0, T`$(${k}x)' = ${k}$: die Steigung der Geraden.`]]})
};
B.rgrund = teile => {
  const tt = teile.map(([art, par]) => GRUND[art](par));
  const f = add(...tt.map(t => t.f)), ok = add(...tt.map(t => t.d)), pf = add(...tt.map(t => t.p));
  const falsch = [];
  tt.forEach((t, i) => t.err.forEach(([e, w]) => falsch.push(fo(add(...tt.map((u, j) => (j === i ? e : u.d))), X, PT, w, "f'(x) = "))));
  return sc('regeln', {frage: T`Leite ab: $f(x) = ${tex(f)}$`,
    ok: fo(ok, X, PT, 'Summandenweise mit der Potenzregel.', "f'(x) = "), falsch,
    hinweis: "Potenzregel $(x^n)' = n\\,x^{n-1}$ f\u00fcr jeden Summanden, auch f\u00fcr $\\frac{1}{x^n} = x^{-n}$ und $\\sqrt x = x^{\\frac12}$.",
    zw: T`Als Potenzen: $${tex(pf)}$`,
    weg: [T`Als Potenzen: $${tex(pf)}$.`, T`$f'(x) = ${tex(ok)}$.`],
    chk: {orakel: 'abl', f: py(f), pts: PT}, min: 2});
};
GEN.r_grund = () => {
  const par = {kehr: {k: pick([1, 2, 3, 4, -2]), n: pick([1, 2, 3])}, wurzel: {k: pick([2, 4, 6, -2, 3])}, konst: {c: pick([3, 5, -7, 12])}, lin: {k: pick([2, -3, 5, 7])}};
  const arten = mischen(['kehr', 'wurzel', 'konst', 'lin']).slice(0, 2);
  return B.rgrund([['pot', {k: pick([2, 3, 4, 5, -1, -2]), n: pick([2, 3, 4, 5])}], ...arten.map(a => [a, par[a]])]);
};

const ABL = {
  prod: ({n, c, k}) => { const g = add(pw(X, n), c), f = mul(g, ex(k)); return {f, ok: mul(add(mul(n, pw(X, n - 1)), mul(k, pw(X, n)), k * c), ex(k)),
    falsch: [[mul(n, k, pw(X, n - 1), ex(k)), "Produktregel ist $u'v + uv'$, nicht $u'v'$."], [mul(k, g, ex(k)), "Den Term $u'v$ vergessen."],
      [mul(add(mul(n, pw(X, n - 1)), pw(X, n), c), ex(k)), T`Innere Ableitung von $e^{${k}x}$ vergessen.`], [mul(add(mul(n, pw(X, n - 1)), mul(-k, pw(X, n)), -k * c), ex(k)), 'Vorzeichenfehler: In der Produktregel wird addiert.']],
    regel: 'Produktregel und Kettenregel'}; },
  kette: ({a, b}) => { const in_ = add(mul(a, pw(X, 2)), b), f = F('sqrt', in_); return {f, ok: dv(mul(a, X), F('sqrt', in_)),
    falsch: [[dv(1, mul(2, F('sqrt', in_))), 'Innere Ableitung vergessen.'], [dv(mul(2 * a, X), F('sqrt', in_)), T`Faktor $\frac12$ aus $\left(\sqrt u\right)' = \frac{1}{2\sqrt u}$ vergessen.`],
      [mul(a, X, F('sqrt', in_)), 'Die Wurzel geh\u00f6rt nach dem Ableiten in den Nenner.'], [dv(mul(a, X), in_), "Wurzel vergessen: $(u^{1/2})' = \\frac12 u^{-1/2}$."]], regel: 'Kettenregel'}; },
  quot: ({c}) => { const f = dv(X, add(pw(X, 2), c)); return {f, ok: dv(add(c, neg(pw(X, 2))), pw(add(pw(X, 2), c), 2)),
    falsch: [[dv(add(pw(X, 2), -c), pw(add(pw(X, 2), c), 2)), "Vorzeichen: Der Z\u00e4hler ist $u'v - uv'$."], [dv(add(c, neg(pw(X, 2))), add(pw(X, 2), c)), 'Der Nenner muss quadriert werden.'],
      [dv(1, mul(2, X)), 'Z\u00e4hler und Nenner einzeln abgeleitet: Das ist keine Regel.'], [dv(add(mul(3, pw(X, 2)), c), pw(add(pw(X, 2), c), 2)), 'Plus statt Minus im Z\u00e4hler der Quotientenregel.']], regel: 'Quotientenregel'}; },
  sinprod: ({n, k}) => { const f = mul(pw(X, n), sinT(k)); return {f, ok: add(mul(n, pw(X, n - 1), sinT(k)), mul(k, pw(X, n), cosT(k))),
    falsch: [[mul(n * k, pw(X, n - 1), cosT(k)), "Produktregel ist $u'v + uv'$, nicht $u'v'$."], [add(mul(n, pw(X, n - 1), sinT(k)), mul(pw(X, n), cosT(k))), T`Innere Ableitung $${k}$ vergessen.`],
      [add(mul(n, pw(X, n - 1), sinT(k)), mul(-k, pw(X, n), cosT(k))), 'Die Ableitung von $\\sin$ ist $+\\cos$.'], [mul(k, pw(X, n), cosT(k)), "Den Term $u'v$ vergessen."]], regel: 'Produktregel und Kettenregel'}; },
  ln: ({a, b}) => { const in_ = add(mul(a, pw(X, 2)), b), f = F('ln', in_); return {f, ok: dv(mul(2 * a, X), in_),
    falsch: [[dv(1, in_), 'Innere Ableitung vergessen.'], [dv(mul(2 * a, X), pw(in_, 2)), 'Die Ableitung von $\\ln u$ ist $\\frac{1}{u}$, nicht $\\frac{1}{u^2}$.'],
      [mul(2 * a, X, F('ln', in_)), 'Kettenregel: \u00e4ussere Ableitung $\\frac1u$, nicht $\\ln u$ stehen lassen.'], [dv(mul(a, X), in_), 'Die innere Ableitung von $ax^2$ ist $2ax$.']], regel: 'Kettenregel mit $\\ln$'}; },
  potenz: ({c, n}) => { const f = dv(c, pw(X, n)); return {f, ok: dv(-c * n, pw(X, n + 1)),
    falsch: [[dv(c * n, pw(X, n + 1)), 'Vorzeichen: Der Exponent $-n$ kommt als Faktor herunter.'], [dv(-c * n, pw(X, n - 1)), T`Exponent: $x^{-${n}}$ abgeleitet gibt $x^{-${n + 1}}$.`],
      [dv(-c, mul(n, pw(X, n + 1))), 'Der Exponent wird Faktor, nicht Teiler.'], [dv(c, mul(n, pw(X, n - 1))), 'Wie den Nenner einzeln abgeleitet.']], regel: 'Potenzregel mit negativem Exponenten'}; }
};
B.rregel = (art, par) => {
  const d = ABL[art](par);
  return sc('regeln', {frage: T`Wie lautet die Ableitung von $f(x) = ${tex(d.f)}$?`,
    ok: fo(d.ok, X, PT, d.regel + ' richtig angewendet.', "f'(x) = "),
    falsch: d.falsch.map(([e, w]) => fo(e, X, PT, w, "f'(x) = ")),
    hinweis: T`${d.regel}. Zuerst die Struktur erkennen: Produkt, Quotient oder Verkettung?`,
    zw: "Regeln: $(uv)' = u'v + uv'$, $\\left(\\frac uv\\right)' = \\frac{u'v - uv'}{v^2}$, $(g(h(x)))' = g'(h(x))\\,h'(x)$.",
    weg: [T`${d.regel}.`, T`$f'(x) = ${tex(d.ok)}$.`],
    chk: {orakel: 'abl', f: py(d.f), pts: PT}, min: 2});
};
GEN.r_regel = () => {
  const art = pick(Object.keys(ABL));
  const par = {prod: {n: pick([2, 3]), c: pick([1, -2, 4]), k: pick([2, -1, 3, -2])}, kette: {a: pick([1, 2, 3, 4]), b: pick([1, 4, 5, 9])}, quot: {c: pick([1, 2, 4, 9])},
    sinprod: {n: pick([2, 3]), k: pick([2, 3, 4])}, ln: {a: pick([1, 2, 3]), b: pick([1, 2, 5])}, potenz: {c: pick([2, 3, 5]), n: pick([2, 3, 4, 6])}}[art];
  return B.rregel(art, par);
};

B.atang = ({c, x0}, thema = 'regeln') => {
  const f = poly(c), fx = ev(f, {x: x0}), m = c[1] + 2 * c[2] * x0 + 3 * (c[3] || 0) * x0 * x0, b0 = fx - m * x0;
  const o = (mm, bb, warum) => ({text: T`$y = ${tex(add(mul(r6(mm), X), r6(bb)))}$`, wert: [r6(mm), r6(bb)], warum});
  return sc(thema, {frage: T`Wie lautet die Tangente an $f(x) = ${tex(f)}$ im Punkt mit $x_0 = ${x0}$?`,
    ok: o(m, b0, T`$m = f'(x_0)$, und die Tangente geht durch $(x_0\,|\,f(x_0))$.`),
    falsch: [o(m, fx, T`$y = mx + f(x_0)$ geht durch $(0\,|\,f(x_0))$, nicht durch den Ber\u00fchrpunkt.`), o(fx, b0, "Die Steigung ist $f'(x_0)$, nicht $f(x_0)$."),
      o(m, fx + m * x0, T`Vorzeichen: $y = f(x_0) + m(x - x_0)$, also Achsenabschnitt $f(x_0) - mx_0$.`), Number.isInteger(100 / m) ? o(-1 / m, fx + x0 / m, 'Das ist die Normale, nicht die Tangente.') : null],
    hinweis: T`Tangentengleichung: $y = f(x_0) + f'(x_0)\,(x - x_0)$.`,
    zw: T`$f(${x0}) = ${zahl(fx)}$, $f'(${x0}) = ${zahl(m)}$`,
    weg: [T`$f'(x) = ${tex(poly([c[1], 2 * c[2], 3 * (c[3] || 0)]))}$, $f'(${x0}) = ${zahl(m)}$, $f(${x0}) = ${zahl(fx)}$.`,
      T`$y = ${zahl(fx)} + ${pz(m)}\left(${tex(add(X, -x0))}\right) = ${tex(add(mul(r6(m), X), r6(b0)))}$.`],
    chk: {orakel: 'tangente', f: py(f), x0}, min: 2});
};
GEN.r_tang = () => {
  const c = [rnd(-3, 4), pick([-1, 2, -3, 4]), pick([1, -1, 2, 0.5]), pick([0, 0, 1, -1])], x0 = pick([-1, 1, 2, 3]);
  const m = c[1] + 2 * c[2] * x0 + 3 * c[3] * x0 * x0;
  if (Math.abs(m) < 0.05) return null;
  return B.atang({c, x0});
};

// ---------- 14 Kurvendiskussion und Optimieren ----------
const kubik = ({k, p, q, c}) => vereinf(add(mul(Q(k, 3), pw(X, 3)), mul(Q(-k * (p + q), 2), pw(X, 2)), mul(k * p * q, X), c));
// ganze Koeffizienten: k durch 3 teilbar, k (p + q) gerade
const kubZufall = () => {
  const k = pick([3, -3, 6, -6]), p = pick([-3, -2, -1, 0, 1]);
  const q = p + (Math.abs(k) === 3 ? pick([2, 4]) : pick([2, 3, 4, 5]));
  return {k, p, q, c: pick([0, 1, 2, -4])};
};
B.kextrem = ({k, p, q, c}) => {
  const f = kubik({k, p, q, c}), xmax = k > 0 ? p : q, xmin = k > 0 ? q : p, xw = (p + q) / 2;
  const o = (a, b, warum) => ({text: T`Maximum bei $x = ${zn(a)}$, Minimum bei $x = ${zn(b)}$`, wert: [r6(a), r6(b)], warum});
  const d1 = poly([k * p * q, -k * (p + q), k]), d2 = poly([-k * (p + q), 2 * k]);
  return sc('kurv', {frage: T`Wo hat $f(x) = ${tex(f)}$ ihr lokales Maximum und ihr lokales Minimum?`,
    ok: o(xmax, xmin, T`$f'(x) = ${tex(mul(k, add(X, -p), add(X, -q)))}$, und $f''$ entscheidet: negativ heisst Maximum.`),
    falsch: [o(xmin, xmax, "Maximum und Minimum vertauscht: $f''(x_0) < 0$ heisst Maximum."), o(xw, xmin, T`Bei $x = ${zn(xw)}$ liegt der Wendepunkt, kein Extremum.`),
      o(-xmax, -xmin, T`Vorzeichen der Nullstellen: $f'(x) = 0$ bei $x = ${p}$ und $x = ${q}$.`), o(xmax, xw, T`Bei $x = ${zn(xw)}$ ist $f'' = 0$: Wendepunkt.`)],
    hinweis: "Kandidaten aus $f'(x) = 0$. Art mit $f''$: $f''(x_0) < 0$ Maximum, $f''(x_0) > 0$ Minimum.",
    zw: T`$f'(x) = ${tex(d1)}$`,
    weg: [T`$f'(x) = ${tex(d1)} = ${tex(mul(k, add(X, -p), add(X, -q)))}$, Nullstellen ${p} und ${q}.`,
      T`$f''(x) = ${tex(d2)}$: $f''(${xmax}) = ${zahl(k * (2 * xmax - p - q))} < 0$ Maximum, $f''(${xmin}) = ${zahl(k * (2 * xmin - p - q))} > 0$ Minimum.`],
    chk: {orakel: 'extrema', f: py(f), lo: Math.min(p, q) - 3, hi: Math.max(p, q) + 3}, min: 3, pkt: 2});
};
GEN.k_extrem = () => B.kextrem(kubZufall());

B.kwende = ({k, p, q, c}) => {
  const f = kubik({k, p, q, c}), xw = (p + q) / 2, d2 = poly([-k * (p + q), 2 * k]);
  const links = k > 0 ? 'rechtsgekr\u00fcmmt' : 'linksgekr\u00fcmmt', anders = k > 0 ? 'linksgekr\u00fcmmt' : 'rechtsgekr\u00fcmmt';
  const o = (x, l, warum) => ({text: T`$x_W = ${zn(x)}$, links davon ${l}`, wert: [r6(x), l], warum});
  return sc('kurv', {frage: T`Wo hat $f(x) = ${tex(f)}$ ihren Wendepunkt, und wie ist der Graph links davon gekr\u00fcmmt?`,
    ok: o(xw, links, T`$f''(x) = ${tex(d2)}$ wechselt bei $x = ${zn(xw)}$ das Vorzeichen.`),
    falsch: [o(xw, anders, T`Links von $x_W$ hat $f''$ das Vorzeichen von $${-k}$: $f'' < 0$ heisst rechtsgekr\u00fcmmt.`), o(p, links, T`Bei $x = ${p}$ ist $f' = 0$: Extremum, kein Wendepunkt.`),
      o(-xw, links, "Vorzeichenfehler beim Aufl\u00f6sen von $f''(x) = 0$."), o(q, links, T`Bei $x = ${q}$ ist $f' = 0$: Extremum, kein Wendepunkt.`)],
    hinweis: "Wendepunkt: $f'' = 0$ mit Vorzeichenwechsel. $f'' > 0$ linksgekr\u00fcmmt (wie ein Becher), $f'' < 0$ rechtsgekr\u00fcmmt.",
    zw: T`$f''(x) = ${tex(d2)}$`,
    weg: [T`$f''(x) = ${tex(d2)} = 0$, also $x_W = ${zn(xw)}$.`, T`Links davon, bei $x_W - 1$: $f'' = ${zahl(-2 * k)}$, also ${links}.`],
    chk: {orakel: 'wende', f: py(f), lo: Math.min(p, q) - 3, hi: Math.max(p, q) + 3}, min: 2});
};
GEN.k_wende = () => B.kwende(kubZufall());

const OPT = {
  schachtel: ({a}) => ({fig: T`Aus einem quadratischen Blech mit Seitenl\u00e4nge $${a}\,\mathrm{cm}$ werden an den Ecken Quadrate der Seite $x$ ausgeschnitten und die R\u00e4nder hochgebogen.`,
    frage: 'F\u00fcr welches $x$ wird das Volumen der offenen Schachtel maximal?', ok: a / 6, ziel: `x*(${a}-2*x)**2`, lo: 0, hi: a / 2, max: true, einh: '\\,\\mathrm{cm}',
    falsch: [[a / 2, 'Bei $x = \\frac a2$ ist die Grundfl\u00e4che null.'], [a / 4, T`$V'(x) = (a - 2x)(a - 6x)$: Nullstelle $\frac a6$, nicht $\frac a4$.`], [a / 3, 'Rechenfehler beim Ableiten von $x(a - 2x)^2$.'], [a / 8, 'Produktregel unvollst\u00e4ndig angewendet.']],
    weg: [T`$V(x) = x(${a} - 2x)^2$, $V'(x) = (${a} - 2x)(${a} - 6x)$.`, T`$V'(x) = 0$: $x = ${zn(a / 6)}\,\mathrm{cm}$ (die L\u00f6sung $x = ${zn(a / 2)}$ gibt $V = 0$).`]}),
  mauer: ({L}) => ({fig: T`Mit $${L}\,\mathrm m$ Zaun wird an einer Mauer ein rechteckiges Feld eingez\u00e4unt. Die Mauer bildet eine Seite, der Zaun die drei anderen.`,
    frage: 'Wie lang m\u00fcssen die beiden Seiten senkrecht zur Mauer sein, damit die Fl\u00e4che maximal wird?', ok: L / 4, ziel: `x*(${L}-2*x)`, lo: 0, hi: L / 2, max: true, einh: '\\,\\mathrm m',
    falsch: [[L / 2, 'Dann bleibt f\u00fcr die Seite parallel zur Mauer nichts \u00fcbrig.'], [L / 3, 'Drei gleich lange Seiten sind nicht optimal: $A\'(x) = L - 4x$.'], [L / 6, 'Faktor 2 doppelt gez\u00e4hlt.'], [L / 8, 'Ableitung falsch: $(2x^2)\' = 4x$.']],
    weg: [T`Seite parallel zur Mauer: $${L} - 2x$, also $A(x) = x(${L} - 2x) = ${L}x - 2x^2$.`, T`$A'(x) = ${L} - 4x = 0$: $x = ${zn(L / 4)}\,\mathrm m$.`]}),
  dose: ({V}) => { const r = Math.cbrt(V / (2 * PI)); return {fig: T`Eine geschlossene zylindrische Dose soll $${V}\,\mathrm{cm^3}$ fassen.`,
    frage: 'F\u00fcr welchen Radius $r$ braucht die Dose am wenigsten Blech (minimale Oberfl\u00e4che)?', ok: r, ziel: `2*pi*x**2+2*${V}/x`, lo: 0.01, hi: 100, max: false, einh: '\\,\\mathrm{cm}',
    falsch: [[Math.cbrt(V / PI), 'Boden und Deckel sind zwei Kreise: $2\\pi r^2$.'], [Math.sqrt(V / (2 * PI)), 'Aus $4\\pi r = \\frac{2V}{r^2}$ folgt $r^3$, nicht $r^2$.'], [Math.cbrt(V / (4 * PI)), 'Faktor 2 doppelt gez\u00e4hlt.'], [Math.cbrt(2 * V / PI), 'Beim Aufl\u00f6sen nach $r^3$ verrechnet.']],
    weg: [T`$h = \frac{${V}}{\pi r^2}$, $O(r) = 2\pi r^2 + 2\pi r h = 2\pi r^2 + \frac{${2 * V}}{r}$.`, T`$O'(r) = 4\pi r - \frac{${2 * V}}{r^2} = 0$, also $r = \sqrt[3]{\frac{${V}}{2\pi}} = ${zahl(r)}\,\mathrm{cm}$.`]}; },
  leistung: ({U0, Ri}) => ({fig: T`Eine Quelle mit $U_0 = ${U0}\,\mathrm V$ und Innenwiderstand $R_i = ${Ri}\,\Omega$ speist einen Lastwiderstand $R_L$.`,
    frage: 'Bei welchem $R_L$ ist die Leistung am Lastwiderstand maximal?', ok: Ri, ziel: `${U0}**2*x/(${Ri}+x)**2`, lo: 0, hi: 20 * Ri, max: true, einh: '\\,\\Omega',
    falsch: [[2 * Ri, 'Quotientenregel: Der Z\u00e4hler $R_i - R_L$ wird null bei $R_L = R_i$.'], [Ri / 2, 'Quotientenregel: Der Z\u00e4hler $R_i - R_L$ wird null bei $R_L = R_i$.'], [4 * Ri, 'Faktor aus $(R_i + R_L)^2$ falsch abgeleitet.'], [Ri * Ri, 'Einheit pr\u00fcfen: Das Ergebnis muss ein Widerstand sein.']],
    weg: [T`$P(R_L) = \frac{${U0 * U0}\,R_L}{(${Ri} + R_L)^2}$, Quotientenregel: $P'(R_L) = ${U0 * U0} \cdot \frac{${Ri} - R_L}{(${Ri} + R_L)^3}$.`, T`$P'(R_L) = 0$: $R_L = R_i = ${Ri}\,\Omega$ (Leistungsanpassung).`]})
};
B.kopt = (art, par) => {
  const d = OPT[art](par);
  return sc('kurv', {fig: d.fig, frage: d.frage, ok: {text: M(zahl(d.ok) + d.einh), wert: r6(d.ok), warum: 'Zielfunktion in einer Variablen, Ableitung null setzen.'},
    falsch: d.falsch.map(([w, warum]) => ({text: M(zahl(w) + d.einh), wert: r6(w), warum})),
    hinweis: 'Zielgr\u00f6sse aufschreiben, die Nebenbedingung einsetzen, dann die Funktion einer Variablen ableiten und null setzen.',
    zw: d.weg[0], weg: d.weg, chk: {orakel: 'opt', f: d.ziel, lo: d.lo, hi: d.hi, max: d.max}, min: 4, pkt: 2});
};
GEN.k_opt = () => {
  const art = pick(Object.keys(OPT));
  return B.kopt(art, {a: pick([12, 18, 24, 30, 60]), L: pick([20, 40, 60, 100]), V: pick([250, 330, 500, 1000]), U0: pick([6, 9, 12, 24]), Ri: pick([2, 4, 5, 10, 50])});
};

// ---------- 15 Stammfunktion ----------
// Option einer Stammfunktion: Wert F(p) - F(1) an den Teststellen, die Konstante faellt weg
const foS = (e, warum) => ({text: M('F(x) = ' + tex(e) + ' + C'), wert: PT.map(p => r6(ev(e, {x: p}) - ev(e, {x: 1}))), warum});
const pe = n => (Number.isInteger(n) ? n : Q(n * 2, 2));
const mon = (k, n) => (n === 0 ? k : n === 0.5 ? mul(k, F('sqrt', X)) : mul(k, n === 1 ? X : pw(X, pe(n))));
const kq = (k, m) => Q(k * 2, m * 2);
B.stgrund = terme => {
  const f = vereinf(add(...terme.map(([k, n]) => mon(k, n))));
  const F = vereinf(add(...terme.map(([k, n]) => (n === -1 ? mul(k, F_LN) : mon(kq(k, n + 1), n + 1)))));
  const Fnicht = vereinf(add(...terme.map(([k, n]) => (n === -1 ? mul(k, F_LN) : mon(k, n + 1)))));
  const Fabl = vereinf(add(...terme.map(([k, n]) => (n === 0 ? 0 : mon(k * n, n - 1)))));
  const Falt = vereinf(add(...terme.map(([k, n]) => (n === -1 ? mon(k, 0) : mon(kq(k, n === 0 ? 1 : n), n + 1)))));
  return sc('stamm', {frage: T`Welche Funktion ist eine Stammfunktion von $f(x) = ${tex(f)}$?`,
    ok: foS(F, 'Gliedweise: Exponent plus eins, durch den neuen Exponenten teilen.'),
    falsch: [foS(Fnicht, 'Exponent erh\u00f6ht, aber nicht durch den neuen Exponenten geteilt.'), foS(Fabl, 'Das ist die Ableitung, nicht die Stammfunktion.'),
      foS(Falt, 'Durch den alten Exponenten geteilt statt durch den neuen.')],
    hinweis: T`$\int x^n\,\mathrm dx = \frac{x^{n + 1}}{n + 1}$, Faktoren bleiben stehen. Probe durch Ableiten.`,
    zw: T`$F(x) = ${tex(F)} + C$`,
    weg: [T`Jedes Glied einzeln: ${terme.map(([k, n]) => (n === -1 ? T`$\int \frac{${k}}{x} = ${k === 1 ? '' : k}\ln x$` : T`$\int ${tex(mon(k, n))} = ${tex(mon(kq(k, n + 1), n + 1))}$`)).join(', ')}.`,
      T`Probe: Ableiten von $${tex(F)}$ gibt $${tex(f)}$.`],
    chk: {orakel: 'stamm', f: py(f), pts: PT}, min: 2});
};
const F_LN = F('ln', X);
GEN.st_grund = () => {
  const ns = mischen([3, 2, 1, 0, -2, -1, 0.5]).slice(0, pick([2, 3])).sort((a, b) => b - a);
  const terme = ns.map(n => [pick([1, 2, 3, 4, 5, 6, -2, -3]) * (n === 2 ? 3 : n === 1 ? 2 : 1), n]);
  if (terme.some(([k, n]) => n === 0.5) && terme.some(([k, n]) => n === -1)) return null;
  return B.stgrund(terme);
};

const LINF = {
  exp: {f: (a, b) => F('exp', add(mul(a, X), b)), F: (a, b) => mul(Q(1, a), F('exp', add(mul(a, X), b))), n: 'e'},
  sin: {f: (a, b) => F('sin', add(mul(a, X), b)), F: (a, b) => mul(Q(-1, a), F('cos', add(mul(a, X), b))), n: 'sin'},
  cos: {f: (a, b) => F('cos', add(mul(a, X), b)), F: (a, b) => mul(Q(1, a), F('sin', add(mul(a, X), b))), n: 'cos'},
  pot: {f: (a, b) => pw(add(mul(a, X), b), 3), F: (a, b) => mul(Q(1, 4 * a), pw(add(mul(a, X), b), 4)), n: 'pot'}
};
B.stlin = ({art, a, b}) => {
  const L0 = LINF[art], f = L0.f(a, b), F0 = L0.F(a, b);
  const mal = e => vereinf(mul(a * a, e));
  const falsch = [foS(mal(F0), T`Mit $${a}$ multipliziert statt durch $${a}$ geteilt.`), foS(vereinf(mul(a, F0)), T`Ohne den Faktor $\frac{1}{${a}}$: Ableiten g\u00e4be $${a}$-mal zu viel.`)];
  if (art === 'sin') falsch.push(foS(vereinf(mul(-1, F0)), T`Vorzeichen: $\int \sin = -\cos$.`));
  if (art === 'cos') falsch.push(foS(mul(Q(-1, a), F('sin', add(mul(a, X), b))), T`Vorzeichen: $\int \cos = +\sin$.`));
  if (art === 'exp') falsch.push(foS(vereinf(mul(add(mul(a, X), b), F('exp', add(mul(a, X), b)))), 'Die Variable steht im Exponenten: Die Potenzregel gilt hier nicht.'));
  if (art === 'pot') falsch.push(foS(mul(Q(1, 4), pw(add(mul(a, X), b), 4)), T`Durch die innere Ableitung $${a}$ teilen fehlt.`));
  return sc('stamm', {frage: T`Welche Funktion ist eine Stammfunktion von $f(x) = ${tex(f)}$?`,
    ok: foS(F0, T`Innen steht $${tex(add(mul(a, X), b))}$: Stammfunktion der \u00e4usseren Funktion, durch $${a}$ teilen.`), falsch,
    hinweis: T`$\int f(ax + b)\,\mathrm dx = \frac1a F(ax + b) + C$.`,
    zw: T`innere Ableitung $${a}$`,
    weg: [T`Die innere Funktion $${tex(add(mul(a, X), b))}$ hat die Ableitung $${a}$.`, T`$F(x) = ${tex(F0)} + C$. Probe: Ableiten gibt $${tex(f)}$.`],
    chk: {orakel: 'stamm', f: py(f), pts: PT}, min: 2});
};
GEN.st_lin = () => { const a = pick([2, 3, 4, -2, 5]), b = pick([0, 0, 1, -1, 2]); return B.stlin({art: pick(['exp', 'sin', 'cos', 'pot']), a, b}); };

B.stpunkt = ({k2, k1, x0, y0}) => {
  const f = poly([k1, k2]), Fo = poly([0, k1, Q(k2, 2)]), C0 = y0 - ev(Fo, {x: x0}), F0 = vereinf(add(Fo, C0));
  const o = (e, warum) => fo(e, X, PT, warum, 'F(x) = ');
  return sc('stamm', {frage: T`Gesucht ist $F$ mit $F'(x) = ${tex(f)}$ und $F(${x0}) = ${y0}$.`,
    ok: o(F0, T`Allgemein $F(x) = ${tex(Fo)} + C$, dann $C$ aus dem Punkt.`),
    falsch: [o(vereinf(add(Fo, y0)), T`$C$ ist nicht $${y0}$: Erst $x = ${x0}$ einsetzen, dann aufl\u00f6sen.`), o(vereinf(add(Fo, -C0)), 'Vorzeichen beim Aufl\u00f6sen nach $C$.'),
      o(vereinf(add(poly([0, 0, Q(k2, 2)]), y0 - k2 * x0 * x0 / 2)), T`Die Stammfunktion von $${k1}$ ist $${k1}x$, sie fehlt.`), o(vereinf(add(poly([0, k1, k2]), y0 - k1 * x0 - k2 * x0 * x0)), T`$\int ${k2}x = \frac{${k2}}{2}x^2$, nicht $${k2}x^2$.`)],
    hinweis: T`Allgemeine Stammfunktion, Punkt einsetzen, nach $C$ aufl\u00f6sen.`,
    zw: T`$F(x) = ${tex(Fo)} + C$`,
    weg: [T`$F(x) = ${tex(Fo)} + C$.`, T`$F(${x0}) = ${zahl(ev(Fo, {x: x0}))} + C = ${y0}$, also $C = ${zahl(C0)}$.`],
    chk: {orakel: 'stamm_pkt', f: py(f), x0, y0, pts: PT}, min: 2});
};
GEN.st_punkt = () => { const k2 = pick([2, 4, 6, -2]), k1 = rnd(-4, 5), x0 = pick([1, 2, -1, 0]), y0 = rnd(-5, 8); if (!k1) return null; return B.stpunkt({k2, k1, x0, y0}); };

B.stladung = ({art, I0, k, t}) => {
  const q = art === 'konst' ? I0 * t : k * t * t / 2;
  const o = (x, warum) => ({text: M(si(x, 'C')), wert: r6(x), warum});
  const fig = art === 'konst' ? T`Ein Akku wird mit konstant $${si(I0, 'A')}$ geladen.` : T`Der Ladestrom steigt gleichm\u00e4ssig: $i(t) = ${si(k, 'A/s')} \cdot t$.`;
  return sc('stamm', {fig, frage: T`Wie viel Ladung fliesst in den ersten $${zahl(t)}\,\mathrm s$?`,
    ok: o(q, T`$q = \int_0^t i\,\mathrm d\tau$.`),
    falsch: art === 'konst' ? [o(I0 / t, 'Geteilt statt multipliziert.'), o(I0 * t * t / 2, 'Der Strom ist konstant: Rechteck, nicht Dreieck.'), o(q * 3600, T`$\mathrm{A \cdot s}$ ist schon Coulomb, nicht noch mal 3600.`), o(I0, 'Die Zeit fehlt.')]
      : [o(k * t * t, T`Der Faktor $\frac12$ fehlt: $\int \tau\,\mathrm d\tau = \frac{t^2}{2}$.`), o(k * t, T`Das ist der Strom am Ende, keine Ladung.`), o(k * t * t * t / 3, 'Zu oft integriert.'), o(k * t / 2, 'Die Zeit fehlt einmal.')],
    hinweis: 'Ladung ist das Integral des Stroms, die Fl\u00e4che unter $i(t)$.',
    zw: art === 'konst' ? T`$q = I\,t$` : T`$q = ${si(k, 'A/s')} \cdot \frac{t^2}{2}$`,
    weg: [art === 'konst' ? T`$q = ${si(I0, 'A')} \cdot ${zahl(t)}\,\mathrm s$.` : T`$q = \int_0^{${zahl(t)}} ${zahl(k)}\,\tau\,\mathrm d\tau = ${zahl(k)} \cdot \frac{${zahl(t)}^2}{2}$.`, T`$q = ${si(q, 'C')}$.`],
    chk: {orakel: 'integral', f: art === 'konst' ? `${I0}+0*x` : `${k}*x`, a: 0, b: t}, min: 2});
};
GEN.st_ladung = () => (zufall() < 0.5 ? B.stladung({art: 'konst', I0: pick([0.002, 0.5, 1.5, 2, 10]), t: pick([5, 10, 20, 60])}) : B.stladung({art: 'lin', k: pick([0.1, 0.2, 0.5, 2]), t: pick([2, 4, 5, 10])}));

B.stspule = ({L, U, t, i0}) => {
  const i = i0 + U * t / L;
  const o = (x, warum) => ({text: M(si(x, 'A')), wert: r6(x), warum});
  return sc('stamm', {fig: T`An einer Spule mit $L = ${si(L, 'H')}$ liegt konstant $u_L = ${U}\,\mathrm V$. ` + (i0 ? T`Zu Beginn fliessen $${si(i0, 'A')}$.` : 'Zu Beginn fliesst kein Strom.'),
    frage: T`Wie gross ist der Strom nach $${si(t, 's')}$?`,
    ok: o(i, T`$i_L(t) = i_L(0) + \frac{u_L}{L}\,t$.`),
    falsch: [o(U * t / L, i0 ? 'Der Anfangswert fehlt.' : 'Vorzeichen.'), o(i0 + U * t * L, T`Mit $L$ multipliziert statt geteilt.`), o(i0 + U / L, T`$\frac{u_L}{L}$ ist die Steigung in A/s, die Zeit fehlt.`),
      o(i0 + U * t * 1000 / L, 'Millisekunden als Sekunden gerechnet.')],
    hinweis: T`$u_L = L\frac{\mathrm di}{\mathrm dt}$, also $i_L(t) = i_L(0) + \frac1L\int_0^t u_L\,\mathrm d\tau$.`,
    zw: T`$\frac{u_L}{L} = ${si(U / L, 'A/s')}$`,
    weg: [T`$\frac{u_L}{L} = \frac{${U}\,\mathrm V}{${si(L, 'H')}} = ${si(U / L, 'A/s')}$.`, T`$i = ${i0 ? si(i0, 'A') + ' + ' : ''}${si(U / L, 'A/s')} \cdot ${si(t, 's')} = ${si(i, 'A')}$.`],
    chk: {orakel: 'integral0', f: `${U}/${L}+0*x`, a: 0, b: t, y0: i0}, min: 2});
};
GEN.st_spule = () => B.stspule({L: pick([1e-3, 10e-3, 50e-3, 0.1]), U: pick([2, 5, 10, 12]), t: pick([1e-3, 2e-3, 5e-3]), i0: pick([0, 0, 0.5, 1])});

const PROBE = [
  {f: mul(X, F('exp', X)), ok: mul(add(X, -1), F('exp', X)), falsch: [[mul(Q(1, 2), pw(X, 2), F('exp', X)), 'Ableiten gibt zu viel: Produktregel.'], [mul(X, F('exp', X)), T`$(x e^x)' = e^x + x e^x$.`], [mul(add(X, 1), F('exp', X)), T`$((x + 1)e^x)' = (x + 2)e^x$.`]]},
  {f: mul(X, F('cos', X)), ok: add(mul(X, F('sin', X)), F('cos', X)), falsch: [[mul(X, F('sin', X)), T`$(x\sin x)' = \sin x + x\cos x$, ein $\sin x$ zu viel.`], [mul(Q(1, 2), pw(X, 2), F('sin', X)), 'Produkte integriert man nicht faktorweise.'], [add(mul(X, F('sin', X)), mul(-1, F('cos', X))), 'Vorzeichen: $(\\cos x)\' = -\\sin x$.']]},
  {f: F('ln', X), ok: add(mul(X, F('ln', X)), mul(-1, X)), falsch: [[dv(1, X), T`Das ist die Ableitung von $\ln x$.`], [mul(X, F('ln', X)), T`$(x\ln x)' = \ln x + 1$, eine 1 zu viel.`], [mul(Q(1, 2), pw(F('ln', X), 2)), T`$\left(\frac12\ln^2 x\right)' = \frac{\ln x}{x}$.`]]},
  {f: mul(2, X, F('exp', pw(X, 2))), ok: F('exp', pw(X, 2)), falsch: [[mul(pw(X, 2), F('exp', pw(X, 2))), T`Ableiten gibt $2x e^{x^2} + 2x^3 e^{x^2}$.`], [mul(2, F('exp', pw(X, 2))), T`$(2e^{x^2})' = 4x e^{x^2}$.`], [mul(Q(1, 2), F('exp', pw(X, 2))), 'Kettenregel: innere Ableitung $2x$ beachten.']]},
  {f: mul(2, X, F('cos', pw(X, 2))), ok: F('sin', pw(X, 2)), falsch: [[mul(-1, F('sin', pw(X, 2))), 'Vorzeichen: $(\\sin u)\' = \\cos u \\cdot u\'$.'], [mul(pw(X, 2), F('sin', pw(X, 2))), 'Produktregel gibt zu viel.'], [F('cos', pw(X, 2)), T`$(\cos x^2)' = -2x\sin x^2$.`]]}
];
B.stprobe = i => {
  const P0 = PROBE[i];
  return sc('stamm', {frage: T`Welche Funktion ist eine Stammfunktion von $f(x) = ${tex(P0.f)}$? Pr\u00fcfe durch Ableiten.`,
    ok: foS(P0.ok, T`Ableiten gibt genau $${tex(P0.f)}$.`), falsch: P0.falsch.map(([e, w]) => foS(e, w)),
    hinweis: 'Jede Antwort ableiten (Produkt- und Kettenregel aus Kapitel 4) und mit $f$ vergleichen.',
    zw: T`Probe: $F' = f$?`,
    weg: [T`$\left(${tex(P0.ok)}\right)'$ mit Produkt- oder Kettenregel ableiten.`, T`Ergebnis $${tex(P0.f)}$: Das ist $f$.`],
    chk: {orakel: 'stamm', f: py(P0.f), pts: PT}, min: 2});
};
GEN.st_probe = () => B.stprobe(rnd(0, PROBE.length - 1));

// ---------- 16 Bestimmtes Integral und Flaechen ----------
const Fpoly = c => poly([0, ...c.map((k, i) => Q(k, i + 1))]);
const evp = (c, x) => c.reduce((s, k, i) => s + k * x ** i, 0);
B.inhs = ({c, a, b}) => {
  const f = poly(c), Fp = Fpoly(c), Fb = ev(Fp, {x: b}), Fa = ev(Fp, {x: a}), I = Fb - Fa;
  const o = (x, warum) => zo(x, warum);
  const fs = poly(c.map((k, i) => k * i).slice(1));
  return sc('integral', {frage: T`Was ist $\int_{${a}}^{${b}} \left(${tex(f)}\right)\mathrm dx$?`,
    ok: o(I, 'Stammfunktion, dann $F(b) - F(a)$.'),
    falsch: [o(Fa - Fb, T`$F(a) - F(b)$: Vorzeichen falsch.`), o(Fb, a ? T`$F(${a})$ fehlt.` : 'Hier ist $F(0) = 0$, das ist kein Fehler.'), o(evp(c, b) - evp(c, a), T`$f(b) - f(a)$: Funktionswerte statt Stammfunktion.`),
      o(ev(fs, {x: b}) - ev(fs, {x: a}), 'Abgeleitet statt integriert.'), o((b - a) * evp(c, b), 'Rechteck mit der H\u00f6he am rechten Rand, nur eine Sch\u00e4tzung.')],
    hinweis: T`$\int_a^b f\,\mathrm dx = F(b) - F(a)$.`,
    zw: T`$F(x) = ${tex(Fp)}$`,
    weg: [T`$F(x) = ${tex(Fp)}$.`, T`$F(${b}) - F(${a}) = ${zn(Fb)} - ${Fa < 0 ? '\\left(' + zn(Fa) + '\\right)' : zn(Fa)} = ${zn(I)}$.`],
    chk: {orakel: 'integral', f: py(f), a, b}, min: 2});
};
GEN.in_hs = () => { const c = [rnd(-3, 4), rnd(-4, 4), pick([3, -3, 6, 1, 2])]; const a = pick([0, 0, 1, -1]), b = a + pick([1, 2, 3]); return B.inhs({c, a, b}); };

B.inflaeche = ({p, q, a, b}) => {
  // f(x) = (x - p)(x - q) auf [a, b], genau eine Nullstelle p liegt innen
  const c = [p * q, -(p + q), 1], f = poly(c), Fp = Fpoly(c), Fv = x => ev(Fp, {x});
  const I1 = Fv(p) - Fv(a), I2 = Fv(b) - Fv(p), A = Math.abs(I1) + Math.abs(I2), I = I1 + I2;
  const o = (x, warum) => zo(x, warum);
  return sc('integral', {frage: T`Wie gross ist die Fl\u00e4che zwischen dem Graphen von $f(x) = ${tex(f)}$ und der $x$-Achse auf $[${a}, ${b}]$?`,
    ok: o(A, T`Bei $x = ${p}$ wechselt das Vorzeichen: zwei Teile, Betr\u00e4ge addieren.`),
    falsch: [o(I, 'Das ist das Integral: Die Teile unter der Achse z\u00e4hlen negativ.'), o(Math.abs(I), 'Betrag erst am Schluss: Die Teile heben sich trotzdem auf.'),
      o(Math.abs(I1), T`Nur der Teil bis $x = ${p}$.`), o(Math.abs(I2), T`Nur der Teil ab $x = ${p}$.`)],
    hinweis: 'Nullstellen im Intervall zuerst, dann jedes St\u00fcck einzeln integrieren.',
    zw: T`Nullstelle bei $x = ${p}$`,
    weg: [T`$\int_{${a}}^{${p}} f\,\mathrm dx = ${zn(I1)}$ und $\int_{${p}}^{${b}} f\,\mathrm dx = ${zn(I2)}$.`, T`Fl\u00e4che $${zn(Math.abs(I1))} + ${zn(Math.abs(I2))} = ${zn(A)}$.`],
    chk: {orakel: 'flaeche_abs', f: py(f), a, b}, min: 3});
};
GEN.in_flaeche = () => { const p = rnd(-1, 3), a = p - pick([1, 2, 3]), b = p + pick([1, 2, 3]); const q = zufall() < 0.5 ? a - rnd(0, 2) : b + rnd(0, 2); return B.inflaeche({p, q, a, b}); };

B.inzwischen = ({r1, r2, k}) => {
  // Gerade g und Parabel f = k x^2 schneiden sich bei r1 < r2; g - f = k (x - r1)(r2 - x)
  const g = poly([-k * r1 * r2, k * (r1 + r2)]), f = poly([0, 0, k]);
  const A = k * (r2 - r1) ** 3 / 6, Ig = ev(Fpoly([-k * r1 * r2, k * (r1 + r2)]), {x: r2}) - ev(Fpoly([-k * r1 * r2, k * (r1 + r2)]), {x: r1}), If = k * (r2 ** 3 - r1 ** 3) / 3;
  const o = (x, warum) => zo(x, warum);
  return sc('integral', {frage: T`Wie gross ist die Fl\u00e4che zwischen $y = ${tex(g)}$ und $y = ${tex(f)}$?`,
    ok: o(A, T`Schnittpunkte $x = ${r1}$ und $x = ${r2}$, dazwischen liegt die Gerade oben.`),
    falsch: [o(Ig, 'Nur die Fl\u00e4che unter der Geraden.'), o(If, 'Nur die Fl\u00e4che unter der Parabel.'), o(Ig + If, 'Addiert statt subtrahiert.'), o(-A, 'Untere minus obere Funktion: negativ, eine Fl\u00e4che ist positiv.')],
    hinweis: T`Gleichsetzen gibt die Grenzen, dann $\int (\text{oben} - \text{unten})\,\mathrm dx$.`,
    zw: T`Grenzen $${r1}$ und $${r2}$`,
    weg: [T`$${tex(g)} = ${tex(f)}$ bei $x = ${r1}$ und $x = ${r2}$.`, T`$\int_{${r1}}^{${r2}} \left(${tex(vereinf(add(g, mul(-1, f))))}\right)\mathrm dx = ${zn(A)}$.`],
    chk: {orakel: 'zwischen', f: py(g), g: py(f), lo: -20, hi: 20}, min: 3});
};
GEN.in_zwischen = () => { const r1 = rnd(-2, 1), r2 = r1 + pick([1, 2, 3]); return B.inzwischen({r1, r2, k: pick([1, 1, 2, 3])}); };

B.inmittel = ({c, a, b}) => {
  const f = poly(c), I = ev(Fpoly(c), {x: b}) - ev(Fpoly(c), {x: a}), m = I / (b - a);
  const o = (x, warum) => zo(x, warum);
  return sc('integral', {frage: T`Wie gross ist der Mittelwert von $f(x) = ${tex(f)}$ auf $[${a}, ${b}]$?`,
    ok: o(m, T`$\bar f = \frac{1}{b - a}\int_a^b f\,\mathrm dx$.`),
    falsch: [o(I, T`Noch durch die Intervallbreite $${b - a}$ teilen.`), o((evp(c, a) + evp(c, b)) / 2, 'Mittel der Randwerte: Das stimmt nur bei Geraden.'),
      o(I * (b - a), 'Multipliziert statt geteilt.'), o(evp(c, (a + b) / 2), 'Wert in der Mitte: nur bei Geraden gleich dem Mittelwert.')],
    hinweis: 'Integral durch die Breite des Intervalls.',
    zw: T`$\int_{${a}}^{${b}} f\,\mathrm dx = ${zn(I)}$`,
    weg: [T`$\int_{${a}}^{${b}} f\,\mathrm dx = ${zn(I)}$.`, T`$\bar f = \frac{${zn(I)}}{${b - a}} = ${zn(m)}$.`],
    chk: {orakel: 'mittel', f: py(f), a, b}, min: 2});
};
GEN.in_mittel = () => { const c = [rnd(-3, 4), rnd(-3, 3), pick([3, -3, 6, 1, 2])]; const a = pick([0, 0, 1]), b = a + pick([2, 3]); return B.inmittel({c, a, b}); };

B.indreh = ({art, k, b}) => {
  const fx = art === 'kegel' ? mul(k, X) : F('sqrt', mul(k, X));
  const V = art === 'kegel' ? PI * k * k * b ** 3 / 3 : PI * k * b * b / 2;
  const ohneQ = art === 'kegel' ? PI * k * b * b / 2 : PI * Math.sqrt(k) * 2 / 3 * b ** 1.5;
  const o = (x, warum) => ({text: M(zahl(x / PI, 4) === '1' ? '\\pi' : zn(x / PI) + '\\pi'), wert: r6(x), warum});
  return sc('integral', {frage: T`Der Graph von $f(x) = ${tex(fx)}$ zwischen $x = 0$ und $x = ${b}$ dreht sich um die $x$-Achse. Wie gross ist das Volumen?`,
    ok: o(V, T`$V = \pi\int_0^{${b}} f(x)^2\,\mathrm dx$.`),
    falsch: [o(ohneQ, T`Das Quadrat fehlt: Die Scheiben haben die Fl\u00e4che $\pi f^2$.`), o(V / PI * 2 * PI, T`Mit $2\pi$ statt $\pi$: Kreisfl\u00e4che ist $\pi r^2$.`), {text: M(zn(V / PI)), wert: r6(V / PI), warum: T`Der Faktor $\pi$ fehlt.`}, o(PI * b, 'Nur die L\u00e4nge mal $\\pi$.')],
    hinweis: T`Scheiben mit Radius $f(x)$: $V = \pi\int f^2\,\mathrm dx$.`,
    zw: T`$f(x)^2 = ${tex(art === 'kegel' ? mul(k * k, pw(X, 2)) : mul(k, X))}$`,
    weg: [T`$f(x)^2 = ${tex(art === 'kegel' ? mul(k * k, pw(X, 2)) : mul(k, X))}$.`, T`$V = \pi\int_0^{${b}} ${tex(art === 'kegel' ? mul(k * k, pw(X, 2)) : mul(k, X))}\,\mathrm dx = ${o(V).text.slice(1, -1)}$.`],
    chk: {orakel: 'dreh', f: py(fx), a: 0, b}, min: 2});
};
GEN.in_dreh = () => (zufall() < 0.5 ? B.indreh({art: 'kegel', k: pick([1, 2, 3]), b: pick([1, 2, 3])}) : B.indreh({art: 'wurzel', k: pick([1, 2, 4]), b: pick([2, 3, 4, 6])}));

B.inenergie = ({art, P, t}) => {
  const W = art === 'konst' ? P * t : P * t / 2;
  const o = (x, warum) => ({text: M(si(x, 'J')), wert: r6(x), warum});
  const fig = art === 'konst' ? T`Ein Ger\u00e4t nimmt $${t}\,\mathrm s$ lang konstant $${si(P, 'W')}$ auf.` : T`Die Leistung eines Heizelements steigt in $${t}\,\mathrm s$ gleichm\u00e4ssig von $0$ auf $${si(P, 'W')}$.`;
  return sc('integral', {fig, frage: 'Wie viel Energie nimmt es in dieser Zeit auf?',
    ok: o(W, art === 'konst' ? T`$W = P\,t$, ein Rechteck.` : T`$W = \int_0^t p\,\mathrm d\tau$, ein Dreieck: $\frac12 P t$.`),
    falsch: art === 'konst' ? [o(P / t, 'Geteilt statt multipliziert.'), o(P * t / 2, 'Die Leistung ist konstant: Rechteck, kein Dreieck.'), o(P * t / 3600, T`Das w\u00e4re die Energie in Wh, gefragt sind Joule.`), o(P * t * 1000, 'Um den Faktor 1000 verrechnet.')]
      : [o(P * t, 'Mit der Endleistung gerechnet, als w\u00e4re sie die ganze Zeit da.'), o(P, 'Die Zeit fehlt.'), o(P * t / 4, T`Dreieck: Faktor $\frac12$, nicht $\frac14$.`), o(P * t * t / 2, 'Zweimal mit der Zeit multipliziert.')],
    hinweis: 'Energie ist die Fl\u00e4che unter der Leistungskurve.',
    zw: art === 'konst' ? T`$W = ${si(P, 'W')} \cdot ${t}\,\mathrm s$` : T`$p(t) = \frac{${si(P, 'W')}}{${t}\,\mathrm s}\,t$`,
    weg: [art === 'konst' ? T`$W = ${si(P, 'W')} \cdot ${t}\,\mathrm s$.` : T`$W = \int_0^{${t}} p\,\mathrm d\tau = \frac12 \cdot ${si(P, 'W')} \cdot ${t}\,\mathrm s$.`, T`$W = ${si(W, 'J')}$.`],
    chk: {orakel: 'integral', f: art === 'konst' ? `${P}+0*x` : `${P}/${t}*x`, a: 0, b: t}, min: 2});
};
GEN.in_energie = () => B.inenergie({art: pick(['konst', 'rampe', 'rampe']), P: pick([500, 1000, 2000, 60, 100]), t: pick([10, 20, 30, 60])});

B.ineff = ({art, U, D}) => {
  const isS = art === 'sinus';
  const m = isS ? 2 * U / PI : D * U, e = isS ? U / Math.SQRT2 : Math.sqrt(D) * U;
  const o = (a, b, warum) => ({text: T`${isS ? 'Gleichrichtwert' : 'Mittelwert'} $${zahl(a, 3)}\,\mathrm V$, Effektivwert $${zahl(b, 3)}\,\mathrm V$`, wert: [r6(a), r6(b)], warum});
  const fig = isS ? T`Eine Sinusspannung hat den Scheitelwert $\hat u = ${U}\,\mathrm V$.` : T`Eine Rechteckspannung springt zwischen $0$ und $${U}\,\mathrm V$, Tastgrad $D = ${zahl(D * 100)}\,\%$.`;
  return sc('integral', {fig, frage: isS ? T`Wie gross sind Gleichrichtwert (Mittel von $\lvert u\rvert$) und Effektivwert?` : 'Wie gross sind Mittelwert und Effektivwert?',
    ok: o(m, e, isS ? T`$\frac2\pi\hat u$ und $\frac{\hat u}{\sqrt2}$.` : T`$D\,\hat u$ und $\sqrt D\,\hat u$.`),
    falsch: isS ? [o(0, e, T`$0$ ist der Mittelwert von $u$, gefragt ist das Mittel von $\lvert u\rvert$.`), o(m, U / 2, T`Effektivwert $\frac{\hat u}{\sqrt2}$, nicht $\frac{\hat u}{2}$.`), o(U / Math.SQRT2, 2 * U / PI, 'Die beiden Werte vertauscht.'), o(U / 2, U / Math.SQRT2, T`Der Gleichrichtwert ist $\frac2\pi\hat u$, nicht die halbe Amplitude.`)]
      : [o(m, m, 'Der Effektivwert quadriert vor dem Mitteln: $\\sqrt D$, nicht $D$.'), o(m, D * D * U, T`$D^2$ statt $\sqrt D$.`), o(e, m, 'Die beiden Werte vertauscht.'), o(U / 2, U / Math.SQRT2, 'Das sind Werte f\u00fcr den Sinus.')],
    hinweis: T`Effektivwert $\sqrt{\frac1T\int_0^T u^2\,\mathrm dt}$.`,
    zw: isS ? T`$\frac{1}{T}\int_0^T u^2\,\mathrm dt = \frac{\hat u^2}{2}$` : T`$\frac1T\int_0^T u^2\,\mathrm dt = D\,\hat u^2$`,
    weg: isS ? [T`Gleichrichtwert $\frac{2}{\pi} \cdot ${U}\,\mathrm V = ${zahl(m, 3)}\,\mathrm V$.`, T`Effektivwert $\frac{${U}\,\mathrm V}{\sqrt2} = ${zahl(e, 3)}\,\mathrm V$.`]
      : [T`Mittelwert $${zahl(D)} \cdot ${U}\,\mathrm V = ${zahl(m, 3)}\,\mathrm V$.`, T`Effektivwert $\sqrt{${zahl(D)}} \cdot ${U}\,\mathrm V = ${zahl(e, 3)}\,\mathrm V$.`],
    chk: {orakel: 'mitteleff', f: isS ? `${U}*sin(2*pi*x)` : `${U}*((x%1)<${D})`, betrag: isS}, tol: 0.01, min: 2});
};
GEN.in_eff = () => (zufall() < 0.4 ? B.ineff({art: 'sinus', U: pick([10, 12, 100, 325])}) : B.ineff({art: 'rechteck', U: pick([5, 10, 12, 24]), D: pick([0.25, 0.5, 0.36, 0.64, 0.16, 0.81])}));

// ---------- Begriffe ----------
const TBEG = [
  {f: T`Wann darf man in $\frac{x^2 - 9}{x^2 + 3x}$ k\u00fcrzen?`, ok: ['nach dem Faktorisieren, durch einen gemeinsamen Faktor', 'Zuerst $\\frac{(x - 3)(x + 3)}{x(x + 3)}$, dann $(x + 3)$ k\u00fcrzen.'],
    falsch: [['sofort, $x^2$ oben und unten streichen', 'Summanden darf man nicht k\u00fcrzen, nur Faktoren.'], ['immer, wenn oben und unten derselbe Buchstabe steht', 'Ein Buchstabe in einer Summe ist kein Faktor.'], ['nie, Bruchterme k\u00fcrzt man nicht', 'Gemeinsame Faktoren darf man k\u00fcrzen, solange sie nicht null sind.']],
    h: 'K\u00fcrzen heisst: Z\u00e4hler und Nenner durch denselben Faktor teilen.', z: 'Faktorisieren vor dem K\u00fcrzen.'},
  {f: T`F\u00fcr welche $x$ ist $\frac{2}{x} - \frac{1}{x + 1}$ definiert?`, ok: ['f\u00fcr alle $x$ ausser $0$ und $-1$', 'Kein Nenner darf null werden: $x \\ne 0$ und $x + 1 \\ne 0$.'],
    falsch: [['f\u00fcr alle $x \\ne 0$', 'Auch $x + 1$ steht im Nenner.'], ['f\u00fcr alle $x \\ne 1$', 'Der Nenner $x + 1$ wird null bei $x = -1$, nicht bei $1$.'], ['f\u00fcr alle reellen $x$', 'Durch null teilen ist nicht erlaubt.']],
    h: 'Definitionsmenge: Alle Nullstellen der Nenner ausschliessen.', z: 'Nenner null setzen.'},
  {f: T`Was ist der Hauptnenner von $\frac{1}{x^2 - 4}$ und $\frac{1}{x + 2}$?`, ok: ['$x^2 - 4$', '$x^2 - 4 = (x + 2)(x - 2)$ enth\u00e4lt $x + 2$ schon.'],
    falsch: [['$(x^2 - 4)(x + 2)$', 'Ein gemeinsamer Nenner, aber nicht der kleinste: $x + 2$ steckt schon in $x^2 - 4$.'], ['$x + 2$', '$x + 2$ ist kein Vielfaches von $x^2 - 4$.'], ['$x^2 + x - 2$', 'Nenner werden nicht addiert.']],
    h: 'Hauptnenner: Nenner faktorisieren, jeden Faktor so oft nehmen, wie er h\u00f6chstens vorkommt.', z: 'Dritte binomische Formel.'},
  {f: 'Was bedeutet Faktorisieren?', ok: ['eine Summe als Produkt schreiben', 'Zum Beispiel $x^2 - 5x + 6 = (x - 2)(x - 3)$.'],
    falsch: [['ein Produkt ausmultiplizieren', 'Das ist der umgekehrte Weg.'], ['alle gleichen Faktoren im Bruch streichen', 'Streichen (K\u00fcrzen) geht erst nach dem Faktorisieren.'], ['einen gemeinsamen Nenner suchen', 'Das braucht man beim Addieren von Br\u00fcchen.']],
    h: 'Werkzeuge: ausklammern, binomische Formeln, Vieta.', z: 'Produkt statt Summe.'}
];
const PBEG = [
  {f: T`Was ist $a^0$ f\u00fcr $a \ne 0$?`, ok: ['$1$', 'Aus $\\frac{a^n}{a^n} = a^{n - n} = a^0$ und $\\frac{a^n}{a^n} = 1$.'],
    falsch: [['$0$', 'Dann w\u00e4re $\\frac{a^n}{a^n} = 0$.'], ['$a$', 'Das ist $a^1$.'], ['nicht definiert', 'F\u00fcr $a \\ne 0$ gilt $a^0 = 1$.']], h: 'Potenzgesetz $\\frac{a^m}{a^n} = a^{m - n}$ mit $m = n$.', z: 'Gleiches durch Gleiches.'},
  {f: T`Was bedeutet $a^{-n}$?`, ok: ['$\\frac{1}{a^n}$', 'Ein negativer Exponent heisst Kehrwert.'],
    falsch: [['$-a^n$', 'Das Minus im Exponenten macht die Zahl nicht negativ.'], ['$a^{\\frac1n}$', 'Das ist die $n$-te Wurzel.'], ['$(-a)^n$', 'Die Basis beh\u00e4lt ihr Vorzeichen.']], h: 'Potenzgesetz: $a^{-n} \\cdot a^n = a^0 = 1$.', z: 'Kehrwert.'},
  {f: T`Was ist $\log_b(x)$?`, ok: ['der Exponent, mit dem man $b$ potenzieren muss, um $x$ zu erhalten', '$\\log_b(x) = y$ heisst $b^y = x$.'],
    falsch: [['$x$ geteilt durch $b$', 'Das ist ein Quotient, kein Logarithmus.'], ['die $b$-te Wurzel aus $x$', 'Die Wurzel sucht die Basis, der Logarithmus den Exponenten.'], ['$b^x$', 'Das ist die Umkehrung, die Exponentialfunktion.']], h: 'Logarithmus heisst Exponent.', z: '$\\log_2(8) = 3$, weil $2^3 = 8$.'},
  {f: 'Wie viele Dezibel sind ein Faktor 10 in der Spannung?', ok: ['$20\\,\\mathrm{dB}$', 'Spannungsverh\u00e4ltnis: $20 \\lg(10) = 20$.'],
    falsch: [['$10\\,\\mathrm{dB}$', 'Das gilt f\u00fcr ein Leistungsverh\u00e4ltnis 10.'], ['$1\\,\\mathrm{dB}$', 'Bel und Dezibel verwechselt.'], ['$6\\,\\mathrm{dB}$', 'Das ist etwa ein Faktor 2 in der Spannung.']],
    h: 'Spannung: $20 \\lg\\frac{U_2}{U_1}$, Leistung: $10 \\lg\\frac{P_2}{P_1}$.', z: 'Die Leistung geht mit $U^2$.'}
];
const GBEG = [
  {f: 'Warum braucht eine Wurzelgleichung eine Probe?', ok: ['Quadrieren kann Scheinl\u00f6sungen erzeugen', 'Aus $a = b$ folgt $a^2 = b^2$, aber nicht umgekehrt.'],
    falsch: [['weil man sich leicht verrechnet', 'Auch ohne Rechenfehler k\u00f6nnen Scheinl\u00f6sungen entstehen.'], ['weil die Wurzel negativ sein kann und wegf\u00e4llt', 'Die Wurzel ist nie negativ, gerade darum fallen L\u00f6sungen weg.'], ['sie braucht keine Probe', '$\\sqrt{x} = x - 2$ gibt nach dem Quadrieren $x = 1$ und $x = 4$, nur $4$ stimmt.']],
    h: 'Quadrieren ist keine \u00c4quivalenzumformung.', z: 'In die urspr\u00fcngliche Gleichung einsetzen.'},
  {f: T`Was sagt die Diskriminante $D = b^2 - 4ac$ bei $ax^2 + bx + c = 0$?`, ok: ['wie viele reelle L\u00f6sungen es gibt', '$D > 0$ zwei, $D = 0$ eine, $D < 0$ keine reelle L\u00f6sung.'],
    falsch: [['ob die Parabel nach oben ge\u00f6ffnet ist', 'Das zeigt das Vorzeichen von $a$.'], ['wo der Scheitel liegt', 'Der Scheitel liegt bei $x = -\\frac{b}{2a}$.'], ['wie gross die L\u00f6sungen sind', 'Daf\u00fcr braucht es die ganze L\u00f6sungsformel.']],
    h: 'Unter der Wurzel der L\u00f6sungsformel steht $D$.', z: 'Wurzel aus einer negativen Zahl.'},
  {f: T`Was ist falsch an \u00ab$x^2 = 4x$, durch $x$ teilen, also $x = 4$\u00bb?`, ok: ['Die L\u00f6sung $x = 0$ geht verloren', '$x^2 - 4x = x(x - 4) = 0$, also $x = 0$ oder $x = 4$.'],
    falsch: [['nichts, $x = 4$ ist die einzige L\u00f6sung', 'Auch $x = 0$ erf\u00fcllt die Gleichung.'], ['man muss durch $4$ teilen', 'Ausklammern hilft, teilen nicht.'], ['man darf nie durch eine Variable teilen', 'Man darf, wenn sie nicht null sein kann. Hier kann sie null sein.']],
    h: 'Nullproduktsatz: Ein Produkt ist null, wenn ein Faktor null ist.', z: 'Ausklammern statt teilen.'},
  {f: T`Wie l\u00f6st man $3 \cdot 2^x = 48$?`, ok: ['durch 3 teilen, dann logarithmieren', '$2^x = 16$, also $x = \\log_2 16 = 4$.'],
    falsch: [['$6^x = 48$ setzen', 'Die 3 geh\u00f6rt nicht zur Basis: Potenz vor Punkt.'], ['$x = 48 : 6 = 8$', 'Der Exponent ist kein Faktor.'], ['beide Seiten quadrieren', 'Quadrieren hilft bei Wurzeln, nicht bei Exponenten.']],
    h: 'Zuerst die Potenz allein stellen, dann logarithmieren.', z: 'Potenz vor Punkt.'}
];
const LBEG = [
  {f: 'Ein Gleichungssystem mit zwei Unbekannten hat die Determinante $D = 0$. Was gilt?', ok: ['keine oder unendlich viele L\u00f6sungen', 'Die Geraden sind parallel (keine) oder identisch (unendlich viele).'],
    falsch: [['genau eine L\u00f6sung, n\u00e4mlich $x = 0$, $y = 0$', '$D = 0$ heisst nicht, dass die L\u00f6sung null ist.'], ['genau eine L\u00f6sung', 'Genau eine gibt es bei $D \\ne 0$.'], ['zwei L\u00f6sungen', 'Zwei verschiedene Geraden schneiden sich h\u00f6chstens einmal.']],
    h: 'Geometrisch: zwei Geraden in der Ebene.', z: 'Parallele Geraden.'},
  {f: 'Wann dreht sich das Zeichen einer Ungleichung?', ok: ['beim Multiplizieren oder Teilen mit negativer Zahl', 'Aus $-2x < 6$ wird $x > -3$.'],
    falsch: [['bei jeder Umformung', 'Addieren und Subtrahieren \u00e4ndern das Zeichen nicht.'], ['beim Addieren oder Subtrahieren einer negativen Zahl', 'Addieren \u00e4ndert das Zeichen nie.'], ['nur beim Quadrieren', 'Es dreht sich beim Teilen durch eine negative Zahl.']],
    h: 'Test mit Zahlen: $-1 < 2$, mal $(-1)$ gibt $1 > -2$.', z: 'Negative Zahl.'},
  {f: T`Was bedeutet $\lvert x - 2\rvert < 3$?`, ok: ['$x$ liegt weniger als 3 von 2 entfernt: $-1 < x < 5$', 'Der Betrag ist ein Abstand.'],
    falsch: [['$x < 5$', 'Auch die linke Grenze gilt: $x > -1$.'], ['$x < -1$ oder $x > 5$', 'Das w\u00e4re $\\lvert x - 2\\rvert > 3$.'], ['$-5 < x < 1$', 'Abstand zu $2$, nicht zu $-2$.']],
    h: '$\\lvert x - m\\rvert < r$ heisst $m - r < x < m + r$.', z: 'Abstand auf dem Zahlenstrahl.'},
  {f: 'Was macht das Gauss-Verfahren?', ok: ['Unbekannte schrittweise eliminieren bis zur Dreiecksform', 'Dann von unten nach oben einsetzen.'],
    falsch: [['alle Gleichungen addieren', 'Das eliminiert meist nichts.'], ['jede Gleichung nach $x$ aufl\u00f6sen und alle gleichsetzen', 'Das geh\u00f6rt zum Einsetzverfahren.'], ['die Gleichungen zeichnen', 'Gauss rechnet algebraisch.']],
    h: 'Vielfache einer Gleichung zu einer anderen addieren.', z: 'Dreiecksform.'}
];
const ABEG = [
  {f: T`Was ist die Ableitung $f'(x_0)$ geometrisch?`, ok: ['die Steigung der Tangente in $x_0$', 'Grenzwert der Sekantensteigungen f\u00fcr $h \\to 0$.'],
    falsch: [['der Funktionswert an der Stelle $x_0$', 'Das ist $f(x_0)$.'], ['die Fl\u00e4che unter der Kurve', 'Das ist das Integral.'], ['die Steigung der Sekante durch zwei feste Punkte', 'Das ist die mittlere \u00c4nderungsrate.']],
    h: 'Differenzenquotient $\\frac{f(x_0 + h) - f(x_0)}{h}$ mit $h \\to 0$.', z: 'Tangente.'},
  {f: T`Einsetzen in $\lim\limits_{x \to 2} \frac{x^2 - 4}{x - 2}$ gibt $\frac00$. Was heisst das?`, ok: ['unbestimmt: umformen, k\u00fcrzen, dann einsetzen', 'Hier $\\frac{(x - 2)(x + 2)}{x - 2} = x + 2$, also 4.'],
    falsch: [['der Grenzwert ist 0', '$\\frac00$ ist kein Wert.'], ['der Grenzwert existiert nicht', 'Er existiert: Er ist 4.'], ['der Grenzwert ist 1', 'Null durch null ist nicht eins.']],
    h: '$\\frac00$ deutet auf einen gemeinsamen Faktor.', z: 'Faktorisieren.'},
  {f: T`Was bedeutet $i = \dot q$?`, ok: ['Der Strom ist die \u00c4nderungsrate der Ladung', 'So viel Ladung fliesst pro Zeit durch den Leiter.'],
    falsch: [['Der Strom ist die gespeicherte Ladung', 'Ladung in As, Strom in A.'], ['Der Strom ist Ladung mal Zeit', 'Dann w\u00e4re die Einheit $\\mathrm{As^2}$.'], ['Die Ladung ist die Ableitung des Stroms', 'Umgekehrt: Die Ladung ist das Integral des Stroms.']],
    h: 'Ein Punkt \u00fcber dem Buchstaben heisst Ableitung nach der Zeit.', z: 'Einheiten: $1\\,\\mathrm A = 1\\,\\mathrm{C/s}$.'}
];
const RBEG = [
  {f: 'Wann braucht man die Kettenregel?', ok: ['bei verketteten Funktionen wie $\\sin(3x)$', '\u00c4ussere Ableitung mal innere Ableitung.'],
    falsch: [['bei jedem Produkt von zwei Funktionen', 'Daf\u00fcr gibt es die Produktregel.'], ['nur bei Polynomen', 'Polynome leitet man mit der Potenzregel ab.'], ['bei Summen', 'Summen leitet man summandenweise ab.']],
    h: 'Steckt eine Funktion in einer anderen?', z: 'Innen und aussen.'},
  {f: T`Was ist die Ableitung von $e^x$?`, ok: ['$e^x$', 'Die e-Funktion ist ihre eigene Ableitung.'],
    falsch: [['$x \\cdot e^{x - 1}$', 'Die Potenzregel gilt nur, wenn $x$ in der Basis steht.'], ['$e$', 'Der Exponent bleibt stehen.'], ['$\\ln x$', 'Das ist die Umkehrfunktion.']],
    h: "$(e^x)' = e^x$ und $(e^{kx})' = k\\,e^{kx}$.", z: 'Besondere Basis.'},
  {f: 'Wie lautet die Produktregel?', ok: ["$(uv)' = u'v + uv'$", 'Jeder Faktor wird einmal abgeleitet.'],
    falsch: [["$(uv)' = u'v'$", "Gegenbeispiel: $(x \\cdot x)' = 2x$, aber $1 \\cdot 1 = 1$."], ["$(uv)' = u'v - uv'$", 'Das Minus geh\u00f6rt zur Quotientenregel.'], ["$(uv)' = \\frac{u'}{v'}$", 'Das ist keine Regel.']],
    h: 'Test mit $x \\cdot x = x^2$.', z: 'Plus, nicht mal.'},
  {f: T`Was sind $(\sin x)'$ und $(\cos x)'$?`, ok: ['$\\cos x$ und $-\\sin x$', 'Kreislauf: $\\sin \\to \\cos \\to -\\sin \\to -\\cos \\to \\sin$.'],
    falsch: [['$\\cos x$ und $\\sin x$', 'Bei $\\cos$ kommt ein Minus dazu.'], ['$-\\cos x$ und $\\sin x$', 'Vorzeichen vertauscht.'], ['$-\\cos x$ und $-\\sin x$', 'Die Ableitung von $\\sin$ ist $+\\cos$.']],
    h: 'Der Sinus steigt bei 0 mit Steigung 1, und $\\cos 0 = 1$.', z: 'Vier Schritte im Kreis.'}
];
const KBEG = [
  {f: T`Es gilt $f'(x_0) = 0$. Was folgt daraus sicher?`, ok: ['Die Tangente bei $x_0$ ist waagrecht', "Ob Maximum, Minimum oder Sattelpunkt, entscheidet erst $f''$ oder der Vorzeichenwechsel."],
    falsch: [['Bei $x_0$ liegt ein Maximum oder Minimum', 'Bei $x^3$ ist $x_0 = 0$ ein Sattelpunkt.'], ['Bei $x_0$ liegt ein Wendepunkt', "Wendepunkt heisst $f'' = 0$ mit Vorzeichenwechsel."], ['$f(x_0) = 0$', 'Die Steigung ist null, nicht der Funktionswert.']],
    h: 'Notwendig, aber nicht hinreichend.', z: 'Denk an $x^3$.'},
  {f: T`Was bedeutet $f''(x) > 0$ in einem Intervall?`, ok: ['Der Graph ist linksgekr\u00fcmmt (wie ein Becher, der Wasser h\u00e4lt)', 'Die Steigung nimmt zu.'],
    falsch: [['Der Graph steigt', "Steigen heisst $f' > 0$."], ['Der Graph ist rechtsgekr\u00fcmmt', "Rechtsgekr\u00fcmmt heisst $f'' < 0$."], ['Der Graph liegt \u00fcber der $x$-Achse', 'Das heisst $f > 0$.']],
    h: 'Die zweite Ableitung beschreibt, wie sich die Steigung \u00e4ndert.', z: 'Die Steigung nimmt zu.'},
  {f: 'Wie viele Wendepunkte hat ein Polynom 3. Grades?', ok: ['genau einen', "$f''$ ist linear, mit genau einer Nullstelle und Vorzeichenwechsel."],
    falsch: [['h\u00f6chstens zwei', 'Das gilt f\u00fcr die Extrema.'], ['keinen oder einen', "$f''(x) = 6ax + 2b$ mit $a \\ne 0$ hat immer eine Nullstelle."], ['drei', 'H\u00f6chstens drei Nullstellen hat $f$ selbst.']],
    h: "Grad von $f''$.", z: "$f''(x) = 6ax + 2b$."},
  {f: 'Optimieren: Was ist der erste Schritt?', ok: ['die Gr\u00f6sse, die extrem werden soll, aufschreiben', 'Dann die Nebenbedingung einsetzen, bis nur eine Variable bleibt.'],
    falsch: [['sofort ableiten', 'Zuerst braucht es die Zielfunktion in einer Variablen.'], ['eine Wertetabelle mit allen M\u00f6glichkeiten anlegen', 'Das gibt h\u00f6chstens eine Sch\u00e4tzung.'], ['die Nebenbedingung null setzen', 'Die Nebenbedingung wird eingesetzt, nicht null gesetzt.']],
    h: 'Zielfunktion, Nebenbedingung, einsetzen, ableiten, null setzen, pr\u00fcfen.', z: 'Was soll gross oder klein werden?'}
];
GEN.t_begriff = () => ausListe('terme', TBEG);
GEN.p_begriff = () => ausListe('potenz', PBEG);
GEN.g_begriff = () => ausListe('glg', GBEG);
GEN.l_begriff = () => ausListe('lgs', LBEG);
GEN.a_begriff = () => ausListe('grenz', ABEG);
GEN.r_begriff = () => ausListe('regeln', RBEG);
GEN.k_begriff = () => ausListe('kurv', KBEG);

const LQBEG = [
  {f: T`Was gibt $q$ in $y = mx + q$ an?`, ok: [T`den $y$-Achsenabschnitt, den Wert bei $x = 0$`, T`Bei $x = 0$ bleibt $y = q$.`],
    falsch: [[T`die Nullstelle`, T`Die Nullstelle ist $x = -\frac{q}{m}$.`], ['die Steigung', T`Die Steigung ist $m$.`], [T`den Wert bei $x = 1$`, T`Bei $x = 1$ ist $y = m + q$.`]],
    h: T`Setze $x = 0$ ein.`, z: T`$y(0) = q$.`},
  {f: T`Was sagt die Diskriminante $D = b^2 - 4ac$ \u00fcber die Parabel $y = ax^2 + bx + c$?`, ok: ['wie viele Nullstellen sie hat', T`$D > 0$: zwei, $D = 0$: eine, $D < 0$: keine.`],
    falsch: [['wo der Scheitel liegt', T`Der Scheitel liegt bei $x_S = -\frac{b}{2a}$.`], ['ob sie nach oben offen ist', T`Das sagt das Vorzeichen von $a$.`], ['wie steil sie ist', T`Die \u00d6ffnung h\u00e4ngt von $a$ ab.`]],
    h: 'Die Diskriminante steht unter der Wurzel der L\u00f6sungsformel.', z: 'Unter der Wurzel.'},
  {f: 'Wann ist eine Gerade Tangente an eine Parabel?', ok: [T`wenn Gleichsetzen genau eine L\u00f6sung gibt, $D = 0$`, 'Die Gerade ber\u00fchrt die Parabel in einem Punkt.'],
    falsch: [['wenn sie durch den Scheitel geht', 'Durch den Scheitel gehen auch Geraden, die die Parabel zweimal schneiden.'], ['wenn sie parallel zur $x$-Achse ist', 'Waagrecht ist sie nur am Scheitel Tangente.'], [T`wenn $D > 0$ ist`, T`$D > 0$ heisst zwei Schnittpunkte.`]],
    h: 'Gleichsetzen, auf null bringen, Diskriminante.', z: T`$D = 0$.`},
  {f: T`Eine Quelle hat die Kennlinie $U = U_0 - R_i I$. Was ist $\frac{U_0}{R_i}$?`, ok: ['der Kurzschlussstrom', T`Bei $U = 0$ ist $I = \frac{U_0}{R_i}$: die Nullstelle der Geraden.`],
    falsch: [['die Leerlaufspannung', T`Die Leerlaufspannung ist $U_0$, bei $I = 0$.`], ['der Innenwiderstand', T`$R_i$ ist der Betrag der Steigung.`], ['die gr\u00f6sste Leistung', T`Die gr\u00f6sste Leistung ist $\frac{U_0^2}{4R_i}$.`]],
    h: T`Setze $U = 0$.`, z: 'Nullstelle der Kennlinie.'}
];
const EBEG = [
  {f: 'Was ist die Halbwertszeit?', ok: ['die Zeit, nach der nur noch die H\u00e4lfte da ist', 'Sie ist gleich lang, egal wie viel am Anfang da war.'],
    falsch: [['die H\u00e4lfte der Zeit bis zum vollst\u00e4ndigen Zerfall', 'Exponentieller Zerfall endet nie ganz.'], [T`die Zeitkonstante $\tau$`, T`$T_H = \tau \ln 2 \approx 0.69\,\tau$.`], ['die Zeit, nach der der Wert um 50 Einheiten gesunken ist', 'Es geht um einen Faktor, nicht um einen Betrag.']],
    h: T`Pro $T_H$ ein Faktor $\frac12$.`, z: T`$N(T_H) = \frac{N_0}{2}$.`},
  {f: T`Wie viel Prozent hat ein Kondensator nach $t = \tau$ beim Laden erreicht?`, ok: ['etwa 63 %', T`$1 - e^{-1} \approx 0.632$.`],
    falsch: [['50 %', T`50 % erreicht er nach $\tau \ln 2 \approx 0.69\,\tau$.`], ['37 %', T`37 % bleiben beim Entladen \u00fcbrig.`], ['99 %', T`Das ist er nach etwa $5\tau$.`]],
    h: T`$u(\tau) = U_0(1 - e^{-1})$.`, z: T`$e^{-1} \approx 0.368$.`},
  {f: T`Was haben $y = 2^x$ und $y = \log_2 x$ miteinander zu tun?`, ok: ['Sie sind Umkehrfunktionen: Graphen gespiegelt an $y = x$', T`$\log_2(2^x) = x$.`],
    falsch: [['Sie sind gleich', T`Bei $x = 4$: $2^4 = 16$, $\log_2 4 = 2$.`], [T`$\log_2 x = \frac{1}{2^x}$`, 'Umkehrfunktion ist nicht Kehrwert.'], [T`$\log_2 x = -2^x$`, 'Spiegeln an der $x$-Achse ist nicht Umkehren.']],
    h: 'Logarithmus heisst: Welcher Exponent gibt $x$?', z: T`$2^y = x$.`},
  {f: T`Wo ist $y = \ln x$ definiert?`, ok: [T`f\u00fcr $x > 0$`, 'Eine Potenz von $e$ ist immer positiv.'],
    falsch: [[T`f\u00fcr $x \ge 0$`, T`$\ln 0$ gibt es nicht, der Graph geht gegen $-\infty$.`], ['f\u00fcr alle reellen $x$', T`$e^y = -1$ hat keine L\u00f6sung.`], [T`f\u00fcr $x \ge 1$`, T`Zwischen 0 und 1 ist $\ln x$ negativ, aber definiert.`]],
    h: T`$\ln x = y$ heisst $e^y = x$.`, z: T`$e^y > 0$.`}
];
const VBEG = [
  {f: T`Was macht $f(x - 3)$ mit dem Graphen von $f$?`, ok: ['verschiebt ihn um 3 nach rechts', T`Den Wert, den $f$ bei $0$ hatte, hat $f(x - 3)$ bei $x = 3$.`],
    falsch: [['verschiebt ihn um 3 nach links', 'Innen wirkt umgekehrt.'], ['verschiebt ihn um 3 nach unten', T`Das macht $f(x) - 3$.`], ['staucht ihn um den Faktor 3', T`Das macht $f(3x)$.`]],
    h: T`Wo hat $f(x - 3)$ den Wert $f(0)$?`, z: T`bei $x = 3$`},
  {f: 'Was heisst: Eine Funktion ist gerade?', ok: [T`$f(-x) = f(x)$, der Graph ist achsensymmetrisch zur $y$-Achse`, T`Zum Beispiel $x^2$ und $\cos x$.`],
    falsch: [[T`$f(-x) = -f(x)$`, 'Das ist ungerade.'], ['der Graph ist eine Gerade', 'Gerade heisst hier symmetrisch, nicht linear.'], [T`$f(x) = 0$ f\u00fcr gerade Zahlen $x$`, 'Gemeint ist die Symmetrie des Graphen.']],
    h: T`$-x$ einsetzen.`, z: 'Spiegeln an der $y$-Achse.'},
  {f: 'Wann hat eine Funktion eine Umkehrfunktion?', ok: ['wenn jeder $y$-Wert h\u00f6chstens einmal vorkommt', 'Zum Beispiel, wenn sie streng monoton ist.'],
    falsch: [['immer', T`$x^2$ nimmt den Wert 4 bei $2$ und bei $-2$ an.`], ['nur bei Geraden', T`Auch $e^x$ und $\sqrt x$ haben eine.`], ['wenn sie gerade ist', 'Gerade Funktionen haben nie eine Umkehrfunktion auf ganz $\\mathbb R$.']],
    h: 'Waagrechte Linie: Schneidet sie den Graphen h\u00f6chstens einmal?', z: 'eindeutig zur\u00fcck'},
  {f: T`Was bedeutet $f(g(x))$?`, ok: [T`zuerst $g$ rechnen, das Ergebnis in $f$ einsetzen`, T`$g$ ist die innere, $f$ die \u00e4ussere Funktion.`],
    falsch: [[T`$f(x) \cdot g(x)$`, 'Verketten ist nicht Multiplizieren.'], [T`zuerst $f$, dann $g$`, T`Das w\u00e4re $g(f(x))$.`], [T`$f(x) + g(x)$`, 'Verketten ist nicht Addieren.']],
    h: 'Von innen nach aussen.', z: T`innen $g$`}
];
GEN.f_begriff = () => ausListe('linq', LQBEG);
GEN.e_begriff = () => ausListe('expfn', EBEG);
GEN.v_begriff = () => ausListe('trafo', VBEG);
const DBEG = [
  {f: 'Was ist die Hypotenuse?', ok: ['die Seite gegen\u00fcber dem rechten Winkel', 'Sie ist die l\u00e4ngste Seite im rechtwinkligen Dreieck.'],
    falsch: [['die Seite neben dem gesuchten Winkel', 'Das ist die Ankathete.'], ['die Seite gegen\u00fcber dem gesuchten Winkel', 'Das ist die Gegenkathete.'], ['die k\u00fcrzeste Seite', 'Die Hypotenuse ist die l\u00e4ngste.']],
    h: 'Sie liegt dem $90^\\circ$-Winkel gegen\u00fcber.', z: 'gegen\u00fcber von $90^\\circ$'},
  {f: 'Du kennst drei Seiten eines Dreiecks und suchst einen Winkel. Was nimmst du?', ok: ['den Kosinussatz', T`Nach $\cos\gamma = \frac{a^2 + b^2 - c^2}{2ab}$ aufl\u00f6sen.`],
    falsch: [['den Sinussatz', 'Daf\u00fcr fehlt ein bekannter Winkel.'], ['den Pythagoras', 'Der gilt nur im rechtwinkligen Dreieck.'], ['die Winkelsumme', 'Die braucht schon zwei Winkel.']],
    h: 'SSS und SWS: Kosinussatz.', z: 'kein Winkel bekannt'},
  {f: 'Warum kann der Sinussatz zwei Dreiecke liefern?', ok: [T`weil $\beta$ und $180^\circ - \beta$ denselben Sinus haben`, T`Beide Winkel sind m\u00f6glich, wenn $\alpha + (180^\circ - \beta) < 180^\circ$.`],
    falsch: [['weil der Sinus negativ sein kann', T`In einem Dreieck liegen alle Winkel zwischen $0^\circ$ und $180^\circ$, dort ist der Sinus positiv.`], ['weil man zweimal teilen muss', 'Das Rechnen ist eindeutig, nur der Winkel nicht.'], ['das kann er nie', T`Mit $a = 6$, $b = 8$, $\alpha = 30^\circ$ gibt es zwei Dreiecke.`]],
    h: 'Einheitskreis: Zu einer H\u00f6he geh\u00f6ren zwei Winkel.', z: T`$\sin\beta = \sin(180^\circ - \beta)$`},
  {f: T`Was gibt $\cos\varphi$ im Leistungsdreieck an?`, ok: [T`den Leistungsfaktor $\frac{P}{S}$`, 'Wirkleistung durch Scheinleistung.'],
    falsch: [[T`$\frac{Q}{S}$`, T`Das ist $\sin\varphi$.`], [T`$\frac{Q}{P}$`, T`Das ist $\tan\varphi$.`], ['die Blindleistung', T`$Q$ ist eine Seite, kein Verh\u00e4ltnis.`]],
    h: T`$P$ ist die Ankathete von $\varphi$.`, z: 'Ankathete durch Hypotenuse'}
];
const SBEG = [
  {f: T`Wie viel Grad ist $1$ im Bogenmass?`, ok: [T`etwa $57.3^\circ$`, T`$\frac{180^\circ}{\pi} \approx 57.3^\circ$.`],
    falsch: [[T`$1^\circ$`, 'Bogenmass und Grad sind verschiedene Einheiten.'], [T`$180^\circ$`, T`$180^\circ$ sind $\pi$, nicht $1$.`], [T`$3.14^\circ$`, T`$\pi$ ist der Wert von $180^\circ$ im Bogenmass.`]],
    h: T`$x = 1$: $\alpha = 1 \cdot \frac{180^\circ}{\pi}$.`, z: T`$\frac{180}{\pi}$`},
  {f: T`Was gibt $\omega$ in $u(t) = \hat u\sin(\omega t)$ an?`, ok: ['die Kreisfrequenz, $2\\pi f$', T`Bei $50\,\mathrm{Hz}$ ist $\omega \approx 314\,\mathrm{s^{-1}}$.`],
    falsch: [['die Frequenz', T`$f = \frac{\omega}{2\pi}$.`], ['die Periode', T`$T = \frac{2\pi}{\omega}$.`], ['die Amplitude', T`Das ist $\hat u$.`]],
    h: T`$\omega t$ w\u00e4chst pro Periode um $2\pi$.`, z: T`$\omega = 2\pi f$`},
  {f: 'Wie viele L\u00f6sungen hat $\\sin x = 0.3$ im Intervall $[0, 2\\pi)$?', ok: ['zwei', T`$x_1 = \arcsin 0.3$ und $x_2 = \pi - x_1$.`],
    falsch: [['eine', 'Der Taschenrechner zeigt nur eine.'], ['keine', T`$0.3$ liegt zwischen $-1$ und $1$.`], ['unendlich viele', T`Im Intervall $[0, 2\pi)$ nur zwei, unendlich viele erst auf ganz $\mathbb R$.`]],
    h: 'Waagrechte Linie auf H\u00f6he 0.3 im Einheitskreis.', z: 'zwei Schnittpunkte mit dem Kreis'},
  {f: 'Was ist der Effektivwert einer Sinusspannung?', ok: [T`$\frac{\hat u}{\sqrt2}$, die Gleichspannung mit derselben Leistung`, T`Bei $\hat u = 325\,\mathrm V$ sind es $230\,\mathrm V$.`],
    falsch: [['der Mittelwert', 'Der Mittelwert \u00fcber eine Periode ist null.'], [T`$\frac{\hat u}{2}$`, 'Der Faktor ist $\\sqrt2$, nicht 2.'], ['der Scheitelwert', T`$\hat u$ ist gr\u00f6sser als der Effektivwert.`]],
    h: 'Gleiche W\u00e4rme in einem Widerstand.', z: T`$\sqrt2$`}
];
const KPBEG = [
  {f: T`Wie viele $\mathrm{mm^2}$ sind $1\,\mathrm{m^2}$?`, ok: [T`$10^6\,\mathrm{mm^2}$`, T`$1\,\mathrm m = 10^3\,\mathrm{mm}$, im Quadrat $10^6$.`],
    falsch: [[T`$10^3\,\mathrm{mm^2}$`, 'Bei Fl\u00e4chen wird der Faktor quadriert.'], [T`$10^2\,\mathrm{mm^2}$`, T`$100$ ist der Faktor von $\mathrm{cm}$ zu $\mathrm m$ als L\u00e4nge.`], [T`$10^9\,\mathrm{mm^2}$`, T`$10^9$ gilt f\u00fcr Volumen.`]],
    h: 'Fl\u00e4chen: Faktor der L\u00e4nge im Quadrat.', z: T`$(10^3)^2$`},
  {f: 'Welcher K\u00f6rper hat ein Drittel des Zylindervolumens (gleiche Grundfl\u00e4che, gleiche H\u00f6he)?', ok: ['der Kegel', T`$V = \frac13 \pi r^2 h$.`],
    falsch: [['die Kugel', T`Die Kugel mit $h = 2r$ hat zwei Drittel des Zylinders.`], ['das Prisma', 'Das Prisma ist der eckige Zylinder, $V = Gh$.'], ['der halbe Zylinder', 'Das ist die H\u00e4lfte.']],
    h: 'Spitze K\u00f6rper haben den Faktor $\\frac13$.', z: T`$\frac13 Gh$`},
  {f: 'Ein Draht hat den doppelten Durchmesser. Wie \u00e4ndert sich sein Widerstand bei gleicher L\u00e4nge?', ok: ['Er wird ein Viertel so gross', T`$A \sim d^2$ wird viermal so gross, $R \sim \frac{1}{A}$.`],
    falsch: [['Er halbiert sich', 'Der Querschnitt w\u00e4chst mit dem Quadrat.'], ['Er verdoppelt sich', T`Ein dickerer Draht leitet besser.`], ['Er bleibt gleich', T`$R = \rho\frac{l}{A}$ h\u00e4ngt von $A$ ab.`]],
    h: T`$A = \frac{\pi d^2}{4}$, $R = \rho\frac lA$.`, z: T`$A$ mal 4`},
  {f: 'Was ist ein Kreissektor?', ok: ['ein Tortenst\u00fcck aus dem Kreis, begrenzt von zwei Radien und einem Bogen', T`Fl\u00e4che $\frac{\alpha}{360^\circ}\pi r^2$.`],
    falsch: [['ein Ring zwischen zwei Kreisen', 'Das ist ein Kreisring.'], ['die Fl\u00e4che zwischen Sehne und Bogen', 'Das ist ein Kreisabschnitt (Segment).'], ['der halbe Umfang', 'Das ist eine L\u00e4nge, keine Fl\u00e4che.']],
    h: 'Zwei Radien und ein Bogen.', z: 'Anteil $\\frac{\\alpha}{360^\\circ}$'}
];
const VKBEG = [
  {f: 'Was ist das Ergebnis eines Skalarprodukts?', ok: ['eine Zahl', T`$\vec a \cdot \vec b = a_x b_x + a_y b_y + a_z b_z$.`],
    falsch: [['ein Vektor', 'Ein Vektor kommt beim Vektorprodukt heraus.'], ['ein Winkel', 'Den Winkel rechnet man erst daraus.'], ['eine Matrix', 'Zwei Vektoren geben hier eine Zahl.']],
    h: 'Komponenten multiplizieren und addieren.', z: 'Summe von Produkten'},
  {f: T`Was bedeutet $\vec a \cdot \vec b = 0$ (beide nicht null)?`, ok: ['Die Vektoren stehen senkrecht aufeinander', T`$\cos 90^\circ = 0$.`],
    falsch: [['Die Vektoren sind parallel', T`Parallel heisst $\cos\varphi = \pm 1$.`], ['Ein Vektor ist null', 'Das ist ausgeschlossen.'], ['Die Vektoren sind gleich lang', 'Die L\u00e4nge sagt das Skalarprodukt nicht.']],
    h: T`$\vec a \cdot \vec b = \lvert\vec a\rvert\,\lvert\vec b\rvert\cos\varphi$.`, z: T`$\cos\varphi = 0$`},
  {f: T`Wie bekommst du den Vektor von $A$ nach $B$?`, ok: [T`$B - A$, Spitze minus Fuss`, T`$A(1\,;\,2)$, $B(4\,;\,6)$: $(3\,;\,4)$.`],
    falsch: [[T`$A - B$`, 'Das zeigt von $B$ nach $A$.'], [T`$A + B$`, 'Die Summe ist keine Verbindung.'], [T`$\frac{A + B}{2}$`, 'Das ist der Mittelpunkt.']],
    h: 'Wohin minus woher.', z: 'Spitze minus Fuss'},
  {f: 'Was ist ein Einheitsvektor?', ok: ['ein Vektor der L\u00e4nge 1', T`$\vec e = \frac{\vec a}{\lvert\vec a\rvert}$ zeigt in Richtung $\vec a$.`],
    falsch: [['ein Vektor mit lauter Einsen', T`$(1\,;\,1)$ hat die L\u00e4nge $\sqrt2$.`], ['ein Vektor in Richtung $x$-Achse', 'Er kann in jede Richtung zeigen.'], ['der Nullvektor', 'Der hat L\u00e4nge 0 und keine Richtung.']],
    h: 'Durch den Betrag teilen.', z: 'L\u00e4nge 1'}
];
GEN.d_begriff = () => ausListe('drei', DBEG);
GEN.s_begriff = () => ausListe('sinus', SBEG);
GEN.kp_begriff = () => ausListe('koerper', KPBEG);
GEN.vk_begriff = () => ausListe('vektor', VKBEG);
const STBEG = [
  {f: 'Warum steht bei einer Stammfunktion $+ C$?', ok: ['Konstanten fallen beim Ableiten weg, also passt jede Konstante', T`$x^2 + 1$ und $x^2 - 7$ haben beide die Ableitung $2x$.`],
    falsch: [['$C$ ist immer null', 'Erst ein Anfangswert legt $C$ fest.'], ['$C$ ist die Ableitung an der Stelle 0', 'Mit der Ableitung hat $C$ nichts zu tun.'], ['$C$ steht nur bei Polynomen', 'Jede Stammfunktion hat eine Konstante.']],
    h: 'Leite $F(x) + 5$ ab.', z: T`$(F + C)' = F'$`},
  {f: T`Was ist $\int \frac1x\,\mathrm dx$?`, ok: [T`$\ln\lvert x\rvert + C$`, T`$(\ln x)' = \frac1x$; die Potenzregel geht hier nicht, sie g\u00e4be $\frac{x^0}{0}$.`],
    falsch: [[T`$\frac{x^0}{0} + C$`, 'Durch null teilen geht nicht.'], [T`$-\frac{1}{x^2} + C$`, 'Das ist die Ableitung von $\\frac1x$.'], [T`$x + C$`, T`$x' = 1$, nicht $\frac1x$.`]],
    h: T`Welche Funktion hat die Ableitung $\frac1x$?`, z: 'Logarithmus'},
  {f: 'Wie pr\u00fcfst du eine Stammfunktion?', ok: ['ableiten und mit $f$ vergleichen', 'Kommt genau $f$ heraus, stimmt sie.'],
    falsch: [['nochmals integrieren', 'Das gibt eine andere Funktion.'], ['$x = 0$ einsetzen', 'Ein Wert sagt nichts \u00fcber die ganze Funktion.'], ['mit dem Graphen von $f$ vergleichen', T`$F$ und $f$ haben verschiedene Graphen.`]],
    h: T`$F' = f$.`, z: 'Ableiten'},
  {f: 'Wie h\u00e4ngen Strom und Ladung zusammen?', ok: ['Die Ladung ist das Integral des Stroms', T`$i = \frac{\mathrm dq}{\mathrm dt}$, also $q = \int i\,\mathrm dt$.`],
    falsch: [['Der Strom ist das Integral der Ladung', 'Umgekehrt: Der Strom ist die Ableitung.'], [T`$q = \frac{i}{t}$`, T`Bei konstantem Strom gilt $q = i\,t$.`], ['gar nicht', 'Strom ist fliessende Ladung.']],
    h: 'Strom heisst Ladung pro Zeit.', z: T`$i = \dot q$`}
];
const INBEG = [
  {f: 'Was sagt der Hauptsatz?', ok: [T`$\int_a^b f\,\mathrm dx = F(b) - F(a)$ mit einer Stammfunktion $F$`, 'Das Fl\u00e4chenproblem wird zum Einsetzen.'],
    falsch: [[T`$\int_a^b f\,\mathrm dx = f(b) - f(a)$`, 'Das sind Funktionswerte, nicht die Stammfunktion.'], [T`$\int_a^b f\,\mathrm dx = F(a) - F(b)$`, 'Reihenfolge: obere minus untere Grenze.'], [T`$\int_a^b f\,\mathrm dx = (b - a)\,f(b)$`, 'Das ist ein einziges Rechteck.']],
    h: 'Obere Grenze minus untere Grenze, in die Stammfunktion.', z: T`$F(b) - F(a)$`},
  {f: 'Wann ist ein bestimmtes Integral negativ?', ok: ['wenn mehr Fl\u00e4che unter der $x$-Achse liegt', 'Teile unter der Achse z\u00e4hlen negativ.'],
    falsch: [['nie, Fl\u00e4chen und Integrale sind immer positiv', 'Das Integral ist keine Fl\u00e4che, sondern eine Bilanz.'], ['wenn $a > 0$', 'Die Lage der Grenzen allein entscheidet nicht.'], ['wenn $f$ f\u00e4llt', 'Fallend und negativ ist nicht dasselbe.']],
    h: 'Vorzeichen von $f$ ansehen.', z: 'Bilanz'},
  {f: 'Was ist der Effektivwert einer Spannung?', ok: ['die Gleichspannung, die in einem Widerstand dieselbe Leistung bringt', T`$U = \sqrt{\frac1T\int_0^T u^2\,\mathrm dt}$.`],
    falsch: [['der Mittelwert', 'Bei Sinus ist der Mittelwert null, der Effektivwert nicht.'], ['der gr\u00f6sste Wert', 'Das ist der Scheitelwert.'], ['die halbe Amplitude', T`Beim Sinus ist er $\frac{\hat u}{\sqrt2}$.`]],
    h: 'Leistung geht mit $u^2$.', z: 'quadratisch mitteln'},
  {f: 'Wie rechnest du die Fl\u00e4che zwischen zwei Graphen?', ok: ['Schnittpunkte als Grenzen, dann obere minus untere Funktion integrieren', T`$\int_a^b (f - g)\,\mathrm dx$.`],
    falsch: [['beide Integrale addieren', 'Dann z\u00e4hlt die Fl\u00e4che unter dem unteren Graphen mit.'], ['die Funktionen multiplizieren', 'Das ergibt keine Fl\u00e4che.'], ['nur die obere Funktion integrieren', 'Die Fl\u00e4che unter der unteren muss weg.']],
    h: 'Gleichsetzen gibt die Grenzen.', z: 'oben minus unten'}
];
GEN.st_begriff = () => ausListe('stamm', STBEG);
GEN.in_begriff = () => ausListe('integral', INBEG);
// ---------- Richtig oder falsch ----------
RF.terme = [
  [T`$(a + b)^2 = a^2 + b^2$`, false, 'Es fehlt das Mischglied: $(a + b)^2 = a^2 + 2ab + b^2$.'],
  [T`$(a - b)(a + b) = a^2 - b^2$`, true, 'Dritte binomische Formel: Die Mischglieder heben sich auf.'],
  [T`$\frac{x + 3}{x} = 3$ f\u00fcr alle $x \ne 0$`, false, 'Summanden darf man nicht k\u00fcrzen: $\\frac{x + 3}{x} = 1 + \\frac3x$.'],
  [T`$x^2 - 6x + 9 = (x - 3)^2$`, true, 'Zweite binomische Formel mit $u = x$ und $v = 3$.'],
  [T`$\frac{1}{a} + \frac{1}{b} = \frac{2}{a + b}$`, false, 'Hauptnenner $ab$: $\\frac{1}{a} + \\frac{1}{b} = \\frac{a + b}{ab}$.'],
  [T`$-(x - 4) = -x + 4$`, true, 'Ein Minus vor der Klammer dreht jedes Vorzeichen in der Klammer.']
];
RF.potenz = [
  [T`$a^3 \cdot a^4 = a^{12}$`, false, 'Gleiche Basis: Exponenten addieren, also $a^7$.'],
  [T`$(a^3)^4 = a^{12}$`, true, 'Potenz einer Potenz: Exponenten multiplizieren.'],
  [T`$\sqrt{a^2 + b^2} = a + b$`, false, 'Die Wurzel einer Summe l\u00e4sst sich nicht aufteilen: $\\sqrt{9 + 16} = 5$, nicht 7.'],
  [T`$\lg(1000) = 3$`, true, '$10^3 = 1000$.'],
  [T`$\ln(a \cdot b) = \ln a \cdot \ln b$`, false, 'Der Logarithmus eines Produkts ist eine Summe: $\\ln a + \\ln b$.'],
  [T`$2^{-3} = -8$`, false, 'Ein negativer Exponent heisst Kehrwert: $2^{-3} = \\frac18$.'],
  [T`$\sqrt[3]{x} = x^{\frac13}$`, true, 'Die $n$-te Wurzel ist die Potenz mit Exponent $\\frac1n$.']
];
RF.glg = [
  ['Eine quadratische Gleichung hat immer zwei reelle L\u00f6sungen.', false, 'Je nach Diskriminante zwei, eine oder keine.'],
  [T`Aus $x^2 = 9$ folgt $x = 3$ oder $x = -3$.`, true, 'Beide Zahlen ergeben quadriert 9.'],
  ['Beim Quadrieren einer Gleichung k\u00f6nnen Scheinl\u00f6sungen entstehen.', true, 'Darum bei Wurzelgleichungen immer die Probe.'],
  [T`Aus $x(x - 5) = 0$ folgt nur $x = 5$.`, false, 'Nullproduktsatz: auch $x = 0$.'],
  [T`$2^x = 32$ hat die L\u00f6sung $x = 5$.`, true, '$2^5 = 32$.'],
  [T`$\frac{x}{x - 1} = \frac{1}{x - 1}$ hat die L\u00f6sung $x = 1$.`, false, 'Bei $x = 1$ ist der Nenner null. Die Gleichung hat keine L\u00f6sung.']
];
RF.lgs = [
  ['Ein Gleichungssystem mit zwei Gleichungen und zwei Unbekannten hat immer genau eine L\u00f6sung.', false, 'Parallele Geraden: keine, identische: unendlich viele.'],
  [T`Aus $-3x > 12$ folgt $x < -4$.`, true, 'Durch $-3$ teilen dreht das Zeichen.'],
  [T`$\lvert x \rvert < 2$ heisst $-2 < x < 2$.`, true, 'Abstand zu 0 kleiner als 2.'],
  [T`Aus $x^2 > 4$ folgt $x > 2$.`, false, 'Auch $x < -2$ erf\u00fcllt die Ungleichung.'],
  ['Beim Additionsverfahren darf man eine Gleichung mit einer Zahl ungleich null multiplizieren.', true, 'Das \u00e4ndert die L\u00f6sungsmenge nicht.'],
  [T`Aus $\frac{1}{x} < 1$ folgt $x > 1$.`, false, 'Auch jedes negative $x$ erf\u00fcllt die Ungleichung.']
];
RF.grenz = [
  ['Die Ableitung an einer Stelle ist die Steigung der Tangente.', true, 'Grenzwert der Sekantensteigungen.'],
  [T`$\frac00 = 0$`, false, 'Unbestimmt: Der Grenzwert h\u00e4ngt vom Term ab.'],
  [T`Die mittlere \u00c4nderungsrate zwischen $x_1$ und $x_2$ ist die Steigung der Sekante.`, true, '$\\frac{f(x_2) - f(x_1)}{x_2 - x_1}$.'],
  [T`An einem Kondensator gilt $i = C\,\frac{du}{dt}$.`, true, 'Der Strom ist proportional zur \u00c4nderungsrate der Spannung.'],
  [T`Ist $f(x_0)$ gross, ist auch $f'(x_0)$ gross.`, false, "Wert und Steigung h\u00e4ngen nicht zusammen: Am Maximum ist $f'(x_0) = 0$."],
  [T`An einer Spule gilt $u = L\,\frac{di}{dt}$.`, true, 'Die Spannung ist proportional zur \u00c4nderungsrate des Stroms.']
];
RF.regeln = [
  [T`$(x^5)' = 5x^4$`, true, 'Potenzregel.'],
  [T`$(\sqrt x)' = \frac{1}{2\sqrt x}$`, true, '$x^{\\frac12}$ abgeleitet gibt $\\frac12 x^{-\\frac12}$.'],
  [T`$(\sin 2x)' = \cos 2x$`, false, 'Kettenregel: $2\\cos 2x$.'],
  [T`$(uv)' = u'v'$`, false, "Produktregel: $u'v + uv'$."],
  [T`$(\ln x)' = \frac1x$`, true, 'Gilt f\u00fcr $x > 0$.'],
  [T`$(e^{3x})' = e^{3x}$`, false, 'Innere Ableitung: $3e^{3x}$.'],
  ['Eine Konstante f\u00e4llt beim Ableiten weg.', true, 'Eine waagrechte Gerade hat Steigung null.']
];
RF.kurv = [
  [T`An einem lokalen Maximum einer differenzierbaren Funktion ist $f' = 0$.`, true, 'Die Tangente ist dort waagrecht.'],
  [T`Aus $f'(x_0) = 0$ folgt immer ein Extremum.`, false, 'Bei $x^3$ ist $x_0 = 0$ ein Sattelpunkt.'],
  [T`$f'(x_0) = 0$ und $f''(x_0) < 0$ heisst Maximum.`, true, 'Rechtsgekr\u00fcmmt mit waagrechter Tangente.'],
  [T`Ein Wendepunkt ist eine Stelle mit $f(x) = 0$.`, false, "Wendepunkt: $f'' = 0$ mit Vorzeichenwechsel."],
  ['Ein globales Maximum kann am Rand des Intervalls liegen.', true, 'Darum die Randwerte immer mitpr\u00fcfen.'],
  ['Ein Polynom 3. Grades hat genau einen Wendepunkt.', true, "$f''$ ist linear."]
];
RF.linq = [
  [T`Die Gerade $y = -2x + 4$ f\u00e4llt.`, true, T`Die Steigung $m = -2$ ist negativ.`],
  [T`Zwei Geraden mit derselben Steigung schneiden sich immer.`, false, 'Sie sind parallel (oder gleich).'],
  [T`Die Parabel $y = -x^2 + 3$ ist nach unten offen.`, true, T`$a = -1 < 0$.`],
  [T`$y = (x - 2)^2 + 1$ hat den Scheitel $(-2\,|\,1)$.`, false, T`Der Scheitel ist $(2\,|\,1)$: $x - 2 = 0$ bei $x = 2$.`],
  [T`Eine Gerade und eine Parabel haben h\u00f6chstens zwei gemeinsame Punkte.`, true, 'Gleichsetzen gibt eine quadratische Gleichung.'],
  [T`Die Leistung $P = U_0 I - R_i I^2$ ist bei $I = \frac{U_0}{R_i}$ am gr\u00f6ssten.`, false, T`Das ist eine Nullstelle; der Scheitel liegt bei $I = \frac{U_0}{2R_i}$.`]
  ];
RF.expfn = [
  [T`$2^x$ ist f\u00fcr alle $x$ positiv.`, true, 'Eine Potenz mit positiver Basis ist nie null oder negativ.'],
  [T`$\left(\frac12\right)^x$ w\u00e4chst mit $x$.`, false, 'Basis kleiner als 1: Die Funktion f\u00e4llt.'],
  [T`$\ln x$ ist f\u00fcr $0 < x < 1$ negativ.`, true, T`Zum Beispiel $\ln 0.5 \approx -0.69$.`],
  [T`Nach drei Halbwertszeiten ist nichts mehr \u00fcbrig.`, false, T`Es bleibt $\frac18$.`],
  [T`Exponentielles Wachstum heisst: in gleichen Zeiten derselbe Faktor.`, true, 'Linear w\u00e4re derselbe Betrag.'],
  [T`$x^3$ ist eine Exponentialfunktion.`, false, 'Bei $x^3$ steht die Variable in der Basis: eine Potenzfunktion.'],
  [T`Eine Gerade senkrecht zu $y = 2x + 1$ hat die Steigung $-\frac12$.`, true, T`Senkrecht heisst $m_1 m_2 = -1$.`]
];
RF.trafo = [
  [T`$f(x) + 2$ verschiebt den Graphen um 2 nach oben.`, true, 'Aussen wirkt, wie es dasteht.'],
  [T`$f(x + 2)$ verschiebt den Graphen um 2 nach rechts.`, false, 'Innen wirkt umgekehrt: um 2 nach links.'],
  [T`$x^3$ ist ungerade.`, true, T`$(-x)^3 = -x^3$.`],
  [T`$f^{-1}(x) = \frac{1}{f(x)}$.`, false, 'Umkehrfunktion ist nicht Kehrwert.'],
  [T`Der Graph von $f^{-1}$ ist der Graph von $f$, gespiegelt an $y = x$.`, true, T`Umkehren tauscht $x$ und $y$.`],
  [T`$f(g(x)) = g(f(x))$ f\u00fcr alle Funktionen.`, false, T`Mit $f(x) = x^2$ und $g(x) = x + 1$: $(x + 1)^2 \ne x^2 + 1$.`]
];
RF.drei = [
  [T`Im rechtwinkligen Dreieck ist $\sin\alpha = \frac{\text{Ankathete}}{\text{Hypotenuse}}$.`, false, 'Das ist der Kosinus. Der Sinus geh\u00f6rt zur Gegenkathete.'],
  [T`Mit $\gamma = 90^\circ$ wird der Kosinussatz zum Pythagoras.`, true, T`$\cos 90^\circ = 0$.`],
  ['Gegen\u00fcber der l\u00e4ngsten Seite liegt der gr\u00f6sste Winkel.', true, 'Das folgt aus dem Sinussatz.'],
  [T`Ein Dreieck kann zwei Winkel von $100^\circ$ haben.`, false, T`Die Summe aller drei Winkel ist $180^\circ$.`],
  [T`Die Fl\u00e4che $\frac12 ab\sin\gamma$ braucht den Winkel zwischen $a$ und $b$.`, true, 'Die H\u00f6he auf $a$ ist $b\\sin\\gamma$.'],
  [T`$S = P + Q$ im Leistungsdreieck.`, false, T`$P$ und $Q$ stehen senkrecht: $S = \sqrt{P^2 + Q^2}$.`]
];
RF.sinus = [
  [T`$\pi$ im Bogenmass sind $180^\circ$.`, true, 'Halber Kreis.'],
  [T`$\sin 30^\circ = \frac12$.`, true, 'Halbes gleichseitiges Dreieck.'],
  [T`Im dritten Quadranten ist $\cos x > 0$.`, false, 'Im dritten Quadranten sind Sinus und Kosinus negativ.'],
  [T`$y = \sin(2x)$ hat die Periode $\pi$.`, true, T`$\frac{2\pi}{2} = \pi$.`],
  [T`Der Effektivwert von $325\,\mathrm V$ Scheitelwert ist $460\,\mathrm V$.`, false, T`Teilen durch $\sqrt2$: etwa $230\,\mathrm V$.`],
  [T`Im Drehstrom sind die Phasen um $90^\circ$ verschoben.`, false, T`Um $120^\circ$, ein Drittel der Periode.`]
];
RF.koerper = [
  [T`Doppelter Radius gibt die vierfache Kreisfl\u00e4che.`, true, T`$A \sim r^2$.`],
  [T`$1\,\mathrm L = 1\,\mathrm{dm^3}$.`, true, T`$1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$.`],
  [T`Der Querschnitt eines Drahts ist $\pi d^2$.`, false, T`$\frac{\pi d^2}{4}$, mit dem Radius $\frac d2$.`],
  ['Ein Kegel hat die H\u00e4lfte des Volumens eines Zylinders mit gleicher Grundfl\u00e4che und H\u00f6he.', false, 'Ein Drittel.'],
  [T`Die Kugeloberfl\u00e4che ist $4\pi r^2$.`, true, 'Viermal die Fl\u00e4che des Grosskreises.'],
  ['Ein doppelt so langer Draht hat den doppelten Widerstand.', true, T`$R \sim l$.`]
];
RF.vektor = [
  [T`$\lvert(3\,;\,4)\rvert = 7$.`, false, T`$\sqrt{9 + 16} = 5$.`],
  [T`$(1\,;\,2) \cdot (2\,;\,-1) = 0$.`, true, T`$2 - 2 = 0$: senkrecht.`],
  ['Das Skalarprodukt zweier Vektoren ist ein Vektor.', false, 'Es ist eine Zahl.'],
  [T`$\arctan\frac yx$ gibt f\u00fcr jeden Zeiger den richtigen Winkel.`, false, T`F\u00fcr $x < 0$ fehlen $180^\circ$.`],
  [T`Ein Leiter parallel zum Magnetfeld erf\u00e4hrt keine Kraft.`, true, T`$\sin 0^\circ = 0$.`],
  [T`$\vec r(t) = A + t\,(B - A)$ gibt bei $t = 1$ den Punkt $B$.`, true, T`$A + B - A = B$.`]
];
RF.stamm = [
  [T`$\int 2x\,\mathrm dx = x^2 + C$.`, true, T`Probe: $(x^2)' = 2x$.`],
  [T`$\int \sin x\,\mathrm dx = \cos x + C$.`, false, T`$(\cos x)' = -\sin x$; richtig ist $-\cos x + C$.`],
  [T`$\int e^{3x}\,\mathrm dx = 3e^{3x} + C$.`, false, T`Durch 3 teilen: $\frac13 e^{3x} + C$.`],
  [T`$\int \sqrt x\,\mathrm dx = \frac23 x^{\frac32} + C$.`, true, T`$\sqrt x = x^{\frac12}$, Exponent plus eins gibt $\frac32$.`],
  ['Eine Funktion hat genau eine Stammfunktion.', false, 'Unendlich viele, sie unterscheiden sich um eine Konstante.'],
  [T`Konstante Spannung an einer Spule gibt einen linear steigenden Strom.`, true, T`$i = \frac{u}{L}\,t + i(0)$.`]
];
RF.integral = [
  [T`$\int_0^1 x\,\mathrm dx = \frac12$.`, true, 'Dreieck mit Grundseite 1 und H\u00f6he 1.'],
  [T`$\int_{-1}^{1} x^3\,\mathrm dx = 0$.`, true, 'Ungerade Funktion: Die Teile heben sich auf.'],
  [T`Das Integral ist immer gleich der Fl\u00e4che zwischen Graph und Achse.`, false, 'Teile unter der Achse z\u00e4hlen negativ.'],
  [T`$\int_b^a f\,\mathrm dx = \int_a^b f\,\mathrm dx$.`, false, 'Grenzen tauschen dreht das Vorzeichen.'],
  [T`Der Effektivwert eines Rechtecks mit Tastgrad $D$ ist $D\,\hat u$.`, false, T`Das ist der Mittelwert; der Effektivwert ist $\sqrt D\,\hat u$.`],
  [T`Energie ist das Integral der Leistung \u00fcber die Zeit.`, true, T`$W = \int p\,\mathrm dt$.`]
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten ----------
GEN.kette_terme = () => kette('terme', 'Terme umformen', 'Ausmultiplizieren, faktorisieren, Br\u00fcche vereinfachen.', [GEN.t_binom(), GEN.t_faktor(), GEN.t_bruch()]);
GEN.kette_potenz = () => kette('potenz', 'Potenzen und Logarithmen', 'Potenzgesetze, Logarithmen, Dezibel.', [GEN.p_gesetz(), GEN.p_log(), GEN.p_db()]);
GEN.kette_glg = () => kette('glg', 'Gleichungen', 'Quadratisch, mit Wurzel, mit Exponent.', [GEN.g_quadr(), GEN.g_wurzel(), GEN.g_exp()]);
GEN.kette_lgs = () => kette('lgs', 'Systeme und Ungleichungen', 'Ein Gleichungssystem, dann zwei Ungleichungen.', [GEN.l_lgs2(), GEN.l_ungl(), GEN.l_betrag()]);
GEN.kette_linq = () => kette('linq', 'Geraden und Parabeln', 'Gerade durch zwei Punkte, Arbeitspunkt, gr\u00f6sste Leistung.', [GEN.f_gerade(), GEN.f_quelle(), GEN.f_leistung()]);
GEN.kette_expfn = () => kette('expfn', 'Wachstum und Zerfall', 'Exponentialfunktion bestimmen, Halbwertszeit, Kondensator laden.', [GEN.e_zwei(), GEN.e_halb(), GEN.e_rc()]);
GEN.kette_trafo = () => kette('trafo', 'Graphen ver\u00e4ndern', 'Verschieben und strecken, verketten, umkehren.', [GEN.v_trafo(), GEN.v_verkett(), GEN.v_umkehr()]);
GEN.kette_drei = () => kette('drei', 'Dreiecke berechnen', 'Rechtwinklig, Kosinussatz, Fl\u00e4che.', [GEN.d_recht(), GEN.d_kos(), GEN.d_flaeche()]);
GEN.kette_sinus = () => kette('sinus', 'Winkel und Schwingungen', 'Bogenmass, Wechselspannung, Gleichung.', [GEN.s_bogen(), GEN.s_sinus(), GEN.s_glg()]);
GEN.kette_koerper = () => kette('koerper', 'Vom Draht zur Wicklung', 'Querschnitt, Widerstand, Masse.', [GEN.kp_quer(), GEN.kp_wid(), GEN.kp_masse()]);
GEN.kette_vektor = () => kette('vektor', 'Vektoren und Zeiger', 'Betrag, Winkel, Zeigerwinkel, Kraft.', [GEN.vk_betrag(), GEN.vk_winkel(), GEN.vk_zeiger(), GEN.vk_kraft()]);
GEN.kette_grenz = () => kette('grenz', 'Von der Sekante zur Ableitung', 'Grenzwert, Sekante, \u00c4nderungsrate.', [GEN.a_lim(), GEN.a_sekante(), GEN.a_rate()]);
GEN.kette_regeln = () => kette('regeln', 'Ableiten', 'Grundregeln, zusammengesetzte Funktionen, Tangente.', [GEN.r_grund(), GEN.r_regel(), GEN.r_tang()]);
GEN.kette_stamm = () => kette('stamm', 'Stammfunktionen', 'Grundintegrale, innere lineare Funktion, Anfangswert.', [GEN.st_grund(), GEN.st_lin(), GEN.st_punkt()]);
GEN.kette_integral = () => kette('integral', 'Integrale in der Technik', 'Hauptsatz, Fl\u00e4che, Energie, Effektivwert.', [GEN.in_hs(), GEN.in_flaeche(), GEN.in_energie(), GEN.in_eff()]);
GEN.kette_kurv = () => {
  const k = kubZufall();
  return kette('kurv', 'Kurvendiskussion', T`$f(x) = ${tex(kubik(k))}$`, [setFrage(B.kextrem(k), 'Wo liegen lokales Maximum und Minimum?'),
    setFrage(B.kwende(k), 'Wo liegt der Wendepunkt, und wie ist $f$ links davon gekr\u00fcmmt?'),
    B.atang({c: [k.c, k.k * k.p * k.q, -k.k * (k.p + k.q) / 2, k.k / 3], x0: k.q + 1}, 'kurv')]);
};

// ---------- 21 Sachaufgaben ----------
const om = (v, e, warum) => ({text: M(zahl(v, 3) + (e ? '\\,\\mathrm{' + e + '}' : '')), wert: [r6(v)], warum});
B.samisch = ({V, p1, p2, z}) => {
  const x = (p2 - p1) * V / (z - p2), rein = z ? 'reinen Stoff (100 %)' : 'Wasser (0 %)';
  return sc('sach', {frage: T`${V} L einer L\u00f6sung enthalten ${zahl(p1 * 100)} % Stoff. Wie viel ${rein} muss man zugeben, damit es ${zahl(p2 * 100)} % werden?`,
    ok: om(x, 'L', 'Die Menge des reinen Stoffs gleichsetzen, mit der neuen Gesamtmenge.'),
    falsch: [om(Math.abs(p2 - p1) * V, 'L', 'Mit der alten Menge statt der neuen Gesamtmenge gerechnet.'), om(V + x, 'L', 'Das ist die neue Gesamtmenge, nicht die Zugabe.'),
      om(p2 * V, 'L', 'Das ist der Stoff in der alten Menge bei der neuen Konzentration.'), om(z ? (p2 - p1) * V / p2 : (p1 - p2) * V / p1, 'L', 'Durch den falschen Anteil geteilt.')],
    hinweis: T`$p_1 V + ${z} \cdot x = p_2\,(V + x)$.`, zw: T`Stoff vorher $${zahl(p1 * V)}\,\mathrm L$`,
    weg: [T`$${zahl(p1)} \cdot ${V} + ${z} \cdot x = ${zahl(p2)}\,(${V} + x)$.`, T`$x = ${zahl(x, 3)}\,\mathrm L$. Probe: $\frac{${zahl(p1 * V)} + ${zahl(z * x, 3)}}{${zahl(V + x, 4)}} = ${zahl(p2)}$.`],
    chk: {orakel: 'loesungen', f: `${p1}*${V}+${z}*x-${p2}*(${V}+x)`, lo: 0, hi: 10000}, min: 3});
};
GEN.sa_misch = () => {
  const z = pick([0, 1]), V = pick([5, 8, 10, 12, 20, 40]), p1 = pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const p2 = z ? p1 + pick([0.05, 0.1, 0.15]) : p1 - pick([0.05, 0.1]);
  if (p2 <= 0 || p2 >= 1) return null;
  return B.samisch({V, p1: r6(p1), p2: r6(p2), z});
};

B.sabeweg = ({art, s, v1, v2, d}) => {
  if (art === 'gegen') {
    const t = s / (v1 + v2), w = v1 * t;
    return sc('sach', {frage: T`Zwei starten gleichzeitig an den Enden einer ${s} km langen Strecke und fahren aufeinander zu, mit $${v1}\,\mathrm{km/h}$ und $${v2}\,\mathrm{km/h}$. Wie weit vom Start des ersten treffen sie sich?`,
      ok: om(w, 'km', 'Die Wege ergeben zusammen die Strecke.'),
      falsch: [om(s / 2, 'km', 'Die Mitte gilt nur bei gleichen Geschwindigkeiten.'), om(v2 * t, 'km', 'Das ist der Weg des zweiten.'), om(s / (v2 - v1 || 1) * v1, 'km', 'Mit der Differenz der Geschwindigkeiten: Das gilt beim Einholen.'), om(s * v2 / v1, 'km', 'Verh\u00e4ltnis umgekehrt.')],
      hinweis: T`$v_1 t + v_2 t = s$.`, zw: T`$t = ${zahl(t, 3)}\,\mathrm h$`,
      weg: [T`$${v1}t + ${v2}t = ${s}$, also $t = \frac{${s}}{${v1 + v2}} = ${zahl(t, 3)}\,\mathrm h$.`, T`Weg des ersten $${v1} \cdot ${zahl(t, 3)} = ${zahl(w, 3)}\,\mathrm{km}$.`],
      chk: {orakel: 'loesungen', f: `x/${v1}-(${s}-x)/${v2}`, lo: 0, hi: s}, min: 3});
  }
  const t = v1 * d / (v2 - v1);
  return sc('sach', {frage: T`Ein Velo f\u00e4hrt mit $${v1}\,\mathrm{km/h}$ los. ${zahl(d * 60)} Minuten sp\u00e4ter folgt ein Auto auf derselben Strecke mit $${v2}\,\mathrm{km/h}$. Nach wie vielen Minuten Fahrt holt das Auto das Velo ein?`,
    ok: om(t * 60, 'min', 'Vorsprung durch die Differenz der Geschwindigkeiten.'),
    falsch: [om(v1 * d / (v1 + v2) * 60, 'min', 'Geschwindigkeiten addiert: Das gilt beim Gegenverkehr.'), om((t + d) * 60, 'min', 'Ab dem Start des Velos gez\u00e4hlt.'),
      om(v1 * d / v2 * 60, 'min', 'Vorsprung durch die Geschwindigkeit des Autos statt durch die Differenz.'), om(d * 60, 'min', 'Der Zeitvorsprung ist nicht die Aufholzeit.')],
    hinweis: T`Gleicher Weg: $v_1 (t + ${zahl(d)}) = v_2 t$.`, zw: T`Vorsprung $${zahl(v1 * d)}\,\mathrm{km}$`,
    weg: [T`Vorsprung $${v1} \cdot ${zahl(d)} = ${zahl(v1 * d)}\,\mathrm{km}$, Aufholen mit $${v2 - v1}\,\mathrm{km/h}$.`, T`$t = \frac{${zahl(v1 * d)}}{${v2 - v1}}\,\mathrm h = ${zahl(t * 60, 3)}\,\mathrm{min}$.`],
    chk: {orakel: 'loesungen', f: `(${v1}*(x/60+${d})-${v2}*x/60)`, lo: 0, hi: 100000}, min: 3});
};
GEN.sa_beweg = () => (zufall() < 0.5
  ? (() => { const v1 = pick([12, 15, 18, 20, 24]), v2 = pick([8, 10, 16, 30]); if (v1 === v2) return null; return B.sabeweg({art: 'gegen', s: pick([30, 36, 42, 45, 54, 60]), v1, v2}); })()
  : B.sabeweg({art: 'ein', v1: pick([12, 15, 18, 20]), v2: pick([45, 50, 60, 80]), d: pick([0.25, 0.5, 0.75, 1])}));

B.saarbeit = ({a, b, e}) => {
  const T0 = a * b / (a + b);
  return sc('sach', {frage: T`Maschine A schafft einen Auftrag allein in ${a} ${e}, Maschine B in ${b} ${e}. Wie lange brauchen beide zusammen?`,
    ok: om(T0, e === 'h' ? 'h' : 'min', 'Anteile pro Zeit addieren, dann den Kehrwert.'),
    falsch: [om((a + b) / 2, e === 'h' ? 'h' : 'min', 'Das Mittel; zusammen geht es schneller als mit der schnelleren allein.'), om(a + b, e === 'h' ? 'h' : 'min', 'Die Zeiten addiert.'),
      om(Math.min(a, b) / 2, e === 'h' ? 'h' : 'min', 'Halbe Zeit gilt nur bei zwei gleich schnellen.'), om(Math.abs(a - b) || 1, e === 'h' ? 'h' : 'min', 'Die Differenz hat keine Bedeutung.')],
    hinweis: T`$\frac1T = \frac1a + \frac1b$.`, zw: T`$\frac1{${a}} + \frac1{${b}} = ${zahl(1 / a + 1 / b, 4)}$`,
    weg: [T`Pro ${e === 'h' ? 'Stunde' : 'Minute'}: $\frac1{${a}} + \frac1{${b}} = ${zahl(1 / a + 1 / b, 4)}$.`, T`$T = ${zahl(T0, 3)}$ ${e}.`],
    chk: {orakel: 'loesungen', f: `x/${a}+x/${b}-1`, lo: 0, hi: 10000}, min: 2});
};
GEN.sa_arbeit = () => { const a = rnd(2, 12), b = rnd(2, 12); if (a === b) return null; return B.saarbeit({a, b, e: pick(['h', 'min'])}); };

B.saprozent = ({art, P, p, q}) => {
  if (art === 'rueck') {
    const G = P / (1 + p), wort = p > 0 ? T`mit ${zahl(p * 100)} % Zuschlag` : T`nach ${zahl(-p * 100)} % Rabatt`;
    return sc('sach', {frage: T`Ein Preis ${wort} betr\u00e4gt ${zahl(P)} Fr. Wie hoch war der Preis vorher?`,
      ok: om(G, 'Fr.', 'Durch den Faktor teilen.'),
      falsch: [om(P * (1 - p), 'Fr.', 'Den Prozentsatz vom neuen Preis genommen; er bezieht sich auf den alten.'), om(P / (1 - p), 'Fr.', 'Mit dem umgekehrten Faktor geteilt.'),
        om(P * (1 + p), 'Fr.', 'Nochmals angewendet statt zur\u00fcckgerechnet.'), om(P - p * 100, 'Fr.', 'Prozent und Franken vermischt.')],
      hinweis: T`$G \cdot (1 + p) = P$.`, zw: T`Faktor $${zahl(1 + p, 4)}$`,
      weg: [T`$G \cdot ${zahl(1 + p, 4)} = ${zahl(P)}$.`, T`$G = \frac{${zahl(P)}}{${zahl(1 + p, 4)}} = ${zahl(G, 4)}\,\mathrm{Fr.}$`],
      chk: {orakel: 'loesungen', f: `x*(1+${p})-${P}`, lo: 0, hi: 1e6}, min: 2});
  }
  const f = (1 + p) * (1 + q), d = (f - 1) * 100;
  const pr = v => ({text: M((v > 0 ? '+' : '') + zahl(v, 3) + '\\,\\%'), wert: [r6(v)], warum: ''});
  const o = (v, warum) => Object.assign(pr(v), {warum});
  return sc('sach', {frage: T`Ein Preis \u00e4ndert sich zuerst um ${p > 0 ? '+' : ''}${zahl(p * 100)} % und danach um ${q > 0 ? '+' : ''}${zahl(q * 100)} %. Um wie viel Prozent hat er sich insgesamt ver\u00e4ndert?`,
    ok: o(d, 'Faktoren multiplizieren.'),
    falsch: [o((p + q) * 100, 'Prozente addiert.'), o(p * q * 100, 'Nur das Produkt der Prozente.'), o((f) * 100, 'Den Faktor als Prozent gelesen.'), o(-d, 'Vorzeichen.')],
    hinweis: T`Faktoren $(1 + p)(1 + q)$.`, zw: T`Faktor $${zahl(f, 4)}$`,
    weg: [T`$${zahl(1 + p, 4)} \cdot ${zahl(1 + q, 4)} = ${zahl(f, 4)}$.`, T`Ver\u00e4nderung $${zahl(d, 3)}\,\%$.`],
    chk: {orakel: 'prozentkette', p, q}, min: 2});
};
GEN.sa_prozent = () => (zufall() < 0.5
  ? B.saprozent({art: 'rueck', P: pick([54.05, 81.08, 120, 96, 150, 270, 63, 108]), p: pick([0.081, 0.2, 0.25, -0.2, -0.25, -0.1, 0.1, -0.3])})
  : (() => { const p = pick([0.1, 0.2, 0.25, -0.1, -0.2, 0.05, 0.3]), q = pick([0.1, -0.1, 0.2, -0.2, -0.25, 0.15]); if (Math.abs((1 + p) * (1 + q) - 1) < 1e-9) return null; return B.saprozent({art: 'kette', p, q}); })());

B.sazins = ({K, p, n, art}) => {
  if (art === 'dopp') {
    const N = Math.log(2) / Math.log(1 + p);
    const o = (v, warum) => ({text: M(zahl(v, 3) + '\\text{ Jahre}'), wert: [r6(v)], warum});
    return sc('sach', {frage: T`Nach wie vielen Jahren hat sich ein Betrag bei ${zahl(p * 100)} % Zinseszins verdoppelt?`,
      ok: o(N, T`$(1 + p)^n = 2$ mit dem Logarithmus l\u00f6sen.`),
      falsch: [o(1 / p, 'Einfacher Zins ohne Zinseszins.'), o(2 / p, 'Mit 2 statt 1 multipliziert.'), o(Math.log(2) / p / 100, 'Durch den Prozentsatz statt durch den Logarithmus des Faktors.'), o(Math.log(1 + p) / Math.log(2), 'Bruch umgekehrt.')],
      hinweis: T`$n = \frac{\ln 2}{\ln(1 + p)}$.`, zw: T`$\ln ${zahl(1 + p, 4)} = ${zahl(Math.log(1 + p), 4)}$`,
      weg: [T`$${zahl(1 + p, 4)}^n = 2$.`, T`$n = \frac{\ln 2}{\ln ${zahl(1 + p, 4)}} = ${zahl(N, 3)}$ Jahre.`],
      chk: {orakel: 'loesungen', f: `(1+${p})**x-2`, lo: 0, hi: 1000}, min: 2});
  }
  const Kn = K * Math.pow(1 + p, n);
  return sc('sach', {frage: T`$${zahl(K)}$ Fr. liegen ${n} Jahre zu ${zahl(p * 100)} % Zinseszins auf einem Konto. Wie viel sind es am Ende?`,
    ok: om(Kn, 'Fr.', T`$K_0\,(1 + p)^n$.`),
    falsch: [om(K * (1 + p * n), 'Fr.', 'Einfacher Zins.'), om(K * Math.pow(1 + 10 * p, n), 'Fr.', T`Prozent falsch umgerechnet, $${zahl(p * 100)}\,\% = ${zahl(p)}$.`), om(K * (1 + p), 'Fr.', 'Nur ein Jahr verzinst.'), om(K * Math.pow(p, n) + K, 'Fr.', T`$p^n$ statt $(1 + p)^n$.`)],
    hinweis: T`$K_n = K_0\,(1 + p)^n$.`, zw: T`Faktor $${zahl(Math.pow(1 + p, n), 5)}$`,
    weg: [T`$${zahl(1 + p, 4)}^{${n}} = ${zahl(Math.pow(1 + p, n), 5)}$.`, T`$${zahl(K)} \cdot ${zahl(Math.pow(1 + p, n), 5)} = ${zahl(Kn, 6)}\,\mathrm{Fr.}$`],
    chk: {orakel: 'zins', K, p, n}, min: 2});
};
GEN.sa_zins = () => B.sazins({K: pick([1000, 2000, 2500, 5000, 8000, 10000]), p: pick([0.01, 0.015, 0.02, 0.025, 0.03, 0.04]), n: rnd(3, 15), art: pick(['end', 'end', 'dopp'])});

B.saopt = ({L, art}) => {
  const mauer = art === 'mauer', x = mauer ? L / 4 : L / 4, A = mauer ? L * L / 8 : L * L / 16;
  const o = (v, warum) => ({text: M(zahl(v, 4) + '\\,\\mathrm{m^2}'), wert: [r6(v)], warum});
  return sc('sach', {frage: mauer ? T`Mit ${L} m Zaun entsteht eine rechteckige Weide an einer Mauer, die eine Seite ersetzt. Wie gross kann die Weide h\u00f6chstens werden?`
      : T`Ein Rechteck hat den Umfang ${L} m. Wie gross kann seine Fl\u00e4che h\u00f6chstens werden?`,
    ok: o(A, 'Scheitel der Parabel.'),
    falsch: mauer ? [o(L * L / 16, 'Das Quadrat ohne Mauer; die Mauer spart eine Seite.'), o(L * L / 4, T`Mit $x = \frac L2$, dann bleibt keine L\u00e4nge \u00fcbrig.`), o(L * L / 9, 'Drei gleich lange Seiten sind nicht optimal.'), o(L * L / 32, 'Halbe Breite gew\u00e4hlt.')]
      : [o(L * L / 4, 'Mit dem halben Umfang als Seite.'), o(L * L / 8, 'Die Formel f\u00fcr eine Weide an der Mauer.'), o(L * L / 18, 'Seiten im Verh\u00e4ltnis 1 zu 2.'), o(L * L / 16 * 2, 'Doppelte Fl\u00e4che.')],
    hinweis: mauer ? T`$A(x) = x\,(${L} - 2x)$, Scheitel bei $x_S = -\frac{b}{2a}$.` : T`$A(x) = x\,(${zahl(L / 2)} - x)$, Scheitel in der Mitte der Nullstellen.`, zw: T`$x = ${zahl(x)}\,\mathrm m$`,
    weg: [mauer ? T`$A(x) = -2x^2 + ${L}x$, $x_S = \frac{${L}}{4} = ${zahl(x)}\,\mathrm m$.` : T`$A(x) = -x^2 + ${zahl(L / 2)}x$, $x_S = ${zahl(x)}\,\mathrm m$: ein Quadrat.`,
      T`$A = ${zahl(A, 4)}\,\mathrm{m^2}$.`],
    chk: {orakel: 'maxfn', f: mauer ? `x*(${L}-2*x)` : `x*(${L}/2-x)`, lo: 0, hi: mauer ? L / 2 : L / 2}, min: 3});
};
GEN.sa_opt = () => B.saopt({L: pick([20, 24, 32, 36, 40, 48, 60, 80]), art: pick(['mauer', 'rechteck'])});

const SABEG = [
  {f: 'Was ist der erste Schritt bei einer Sachaufgabe?', ok: ['lesen, skizzieren, Gr\u00f6ssen mit Einheit notieren', 'Erst danach die Unbekannte festlegen.'],
    falsch: [['sofort eine Formel suchen', 'Ohne \u00dcberblick passt die Formel oft nicht.'], ['die Zahlen sofort im Rechner verrechnen und runden', 'Ohne Gleichung ist das Raten.'], ['die Antwort sch\u00e4tzen', 'Sch\u00e4tzen hilft erst bei der Probe.']],
    h: 'Gegeben und gesucht.', z: 'Skizze'},
  {f: 'Welche Gr\u00f6sse bleibt beim Mischen erhalten?', ok: ['die Menge des reinen Stoffs', 'Anteil mal Menge vorher plus Zugabe gleich Anteil mal Menge nachher.'],
    falsch: [['der Prozentsatz', 'Der \u00e4ndert sich ja gerade.'], ['das Volumen', 'Die Zugabe erh\u00f6ht das Volumen.'], ['die Differenz der Prozents\u00e4tze', 'Sie allein gibt keine Gleichung.']],
    h: 'Stoffbilanz.', z: 'reiner Stoff'},
  {f: 'Wie rechnet man eine Durchschnittsgeschwindigkeit?', ok: ['Gesamtweg durch Gesamtzeit', 'Nicht das Mittel der Geschwindigkeiten.'],
    falsch: [['Mittel der Geschwindigkeiten', 'Das stimmt nur bei gleichen Zeiten.'], ['gr\u00f6sste Geschwindigkeit durch zwei', 'Das hat keine Bedeutung.'], ['Summe der Geschwindigkeiten', 'Das gilt f\u00fcr das Aufeinanderzufahren.']],
    h: T`$\bar v = \frac{s}{t}$.`, z: 'Gesamtzeit'},
  {f: 'Warum darf man Prozente nacheinander nicht addieren?', ok: ['weil die zweite \u00c4nderung vom neuen Wert ausgeht', T`$1.1 \cdot 1.1 = 1.21$, nicht $1.2$.`],
    falsch: [['man darf es immer', 'Es gibt einen Fehler von $p \\cdot q$.'], ['weil Prozente keine Zahlen sind', 'Prozente sind Hundertstel.'], ['weil die Reihenfolge eine Rolle spielt', 'Die Reihenfolge spielt beim Multiplizieren keine Rolle.']],
    h: 'Faktoren multiplizieren.', z: 'neuer Grundwert'},
  {f: 'Wie findet man das Maximum einer quadratischen Zielgr\u00f6sse ohne Ableitung?', ok: ['im Scheitel der Parabel', T`$x_S = -\frac{b}{2a}$ oder Mitte der Nullstellen.`],
    falsch: [['an einer Nullstelle', 'Dort ist die Gr\u00f6sse null.'], ['am Rand des Bereichs', 'Nur, wenn der Scheitel ausserhalb liegt.'], ['gar nicht', 'Die Scheitelform liefert es direkt.']],
    h: 'Scheitel.', z: 'Mitte der Nullstellen'}
];
GEN.sa_begriff = () => ausListe('sach', SABEG);
RF.sach = [
  ['Zwei Pumpen mit 3 h und 6 h brauchen zusammen 2 h.', true, T`$\frac13 + \frac16 = \frac12$ pro Stunde.`],
  ['Plus 50 % und dann minus 50 % ergibt den alten Wert.', false, T`$1.5 \cdot 0.5 = 0.75$.`],
  ['Beim Einholen z\u00e4hlt die Differenz der Geschwindigkeiten.', true, 'Der Abstand schrumpft nur um den Unterschied.'],
  [T`Ein Preis mit 8.1 % Mehrwertsteuer ist netto Brutto mal $0.919$.`, false, T`Durch $1.081$ teilen.`],
  ['Die Probe einer Sachaufgabe macht man im Text, nicht nur in der Gleichung.', true, 'Sonst bleibt ein Fehler beim Aufstellen unentdeckt.'],
  ['Bei gegebenem Umfang hat das Quadrat die gr\u00f6sste Fl\u00e4che aller Rechtecke.', true, T`$A = x(\frac U2 - x)$ hat den Scheitel bei $x = \frac U4$.`]
];
GEN.rf_sach = () => rf('sach');
GEN.kette_sach = () => kette('sach', 'Sachaufgaben im Alltag', 'Mischung, Bewegung, Arbeit, Zins.', [GEN.sa_misch(), GEN.sa_beweg(), GEN.sa_arbeit(), GEN.sa_zins()]);

// ---------- 17 Datenanalyse ----------
const liste = a => '$' + a.map(x => zahl(x)).join(',\\ ') + '$';
const sortiert = a => a.slice().sort((x, y) => x - y);
const median = a => { const r = sortiert(a), n = r.length; return n % 2 ? r[(n - 1) / 2] : (r[n / 2 - 1] + r[n / 2]) / 2; };
const mittel = a => a.reduce((s, x) => s + x, 0) / a.length;
const quart = a => { const r = sortiert(a), h = Math.floor(r.length / 2); return [median(r.slice(0, h)), median(r.slice(r.length - h))]; };
B.damedian = (a) => {
  const n = a.length, med = median(a), r = sortiert(a);
  const o = (v, warum) => ({text: M(zahl(v, 4)), wert: r6(v), warum});
  const mitte = a[Math.floor(n / 2)];
  return sc('daten', {frage: T`Messwerte in der Reihenfolge der Messung: ${liste(a)}. Wie gross ist der Median?`,
    ok: o(med, 'Zuerst ordnen, dann die Mitte.'),
    falsch: [o(mitte, 'Die Mitte der Urliste: Vorher muss man ordnen.'), o(mittel(a), 'Das ist der Mittelwert.'),
      o(n % 2 ? r[(n + 1) / 2] : r[n / 2], n % 2 ? 'Einen Platz zu weit gez\u00e4hlt.' : 'Bei gerader Anzahl geh\u00f6ren beide mittleren Werte dazu.'),
      o(n % 2 ? r[(n - 3) / 2] : r[n / 2 - 1], n % 2 ? 'Einen Platz zu wenig gez\u00e4hlt.' : 'Bei gerader Anzahl geh\u00f6ren beide mittleren Werte dazu.')],
    hinweis: 'Rangliste bilden. Gerade Anzahl: Mittel der zwei mittleren Werte.', zw: T`Rangliste ${liste(r)}`,
    weg: [T`Rangliste ${liste(r)}.`, n % 2 ? T`Der ${(n + 1) / 2}. Wert ist der Median: $${zahl(med)}$.` : T`Mittel des ${n / 2}. und ${n / 2 + 1}. Werts: $\frac{${zahl(r[n / 2 - 1])} + ${zahl(r[n / 2])}}{2} = ${zahl(med)}$.`],
    chk: {orakel: 'median', a}, min: 2});
};
GEN.da_median = () => { const n = rnd(7, 10), a = Array.from({length: n}, () => rnd(1, 30)); if (new Set(a).size < n - 1) return null; return B.damedian(a); };

B.damittel = ({w, k, was}) => {
  const n = k.reduce((s, x) => s + x, 0), sum = w.reduce((s, x, i) => s + x * k[i], 0), m = sum / n;
  const o = (v, warum) => ({text: M(zahl(v, 4)), wert: r6(v), warum});
  const modus = w[k.indexOf(Math.max(...k))];
  const tab = T`$\begin{array}{l|${'c'.repeat(w.length)}}\text{${was}} & ${w.map(x => zahl(x)).join(' & ')}\\\hline \text{Anzahl} & ${k.join(' & ')}\end{array}$`;
  return sc('daten', {fig: tab, frage: T`In einer H\u00e4ufigkeitstabelle steht, wie oft jeder Wert vorkommt. Wie gross ist der Mittelwert?`,
    ok: o(m, 'Mit den Anzahlen gewichten, durch die Gesamtzahl teilen.'),
    falsch: [o(mittel(w), 'Mittel der Werte ohne Gewichte.'), o(sum / w.length, 'Durch die Anzahl Spalten statt durch die Anzahl Werte geteilt.'),
      o(modus, 'Das ist der Modus, der h\u00e4ufigste Wert.'), o(n / w.length, 'Mittel der Anzahlen, nicht der Werte.')],
    hinweis: T`$\bar x = \frac{\sum k_i x_i}{n}$.`, zw: T`$n = ${n}$`,
    weg: [T`Summe $${w.map((x, i) => k[i] + ' \\cdot ' + x).join(' + ')} = ${zahl(sum)}$, $n = ${n}$.`, T`$\bar x = \frac{${zahl(sum)}}{${n}} = ${zahl(m, 4)}$.`],
    chk: {orakel: 'gewichtet', w, k}, min: 2});
};
GEN.da_mittel = () => {
  const [was, w] = pick([['Note', [4, 4.5, 5, 5.5, 6]], ['Velos', [0, 1, 2, 3]], ['Kinder', [0, 1, 2, 3, 4]], ['Fehler', [0, 1, 2, 3]], ['Punkte', [1, 2, 3, 4, 5, 6]]]);
  const k = w.map(() => rnd(0, 9)); if (k.filter(x => x).length < 3 || new Set(k).size < 3) return null;
  return B.damittel({w, k, was});
};

B.daquart = (a) => {
  const [q1, q3] = quart(a), r = sortiert(a), n = r.length, med = median(a), h = Math.ceil(n / 2);
  const mit = [median(r.slice(0, h)), median(r.slice(n - h))];
  const o = (v, warum) => ({text: M(zahl(v, 4)), wert: r6(v), warum});
  return sc('daten', {frage: T`Rangliste: ${liste(r)}. Wie gross ist der Quartilsabstand $Q_3 - Q_1$ (Median bei ungerader Anzahl in keiner H\u00e4lfte)?`,
    ok: o(q3 - q1, 'Mediane der unteren und der oberen H\u00e4lfte.'),
    falsch: [o(mit[1] - mit[0], 'Den Median in beide H\u00e4lften genommen.'), o(r[n - 1] - r[0], 'Das ist die Spannweite.'), o(q3 - med, 'Nur die obere H\u00e4lfte der Box.'), o(q1, T`Das ist nur $Q_1$.`), o(q3, T`Das ist nur $Q_3$.`)],
    hinweis: 'Median, dann die zwei H\u00e4lften, dann deren Mediane.', zw: T`Median $${zahl(med)}$`,
    weg: [T`Median $${zahl(med)}$. Untere H\u00e4lfte ${liste(r.slice(0, Math.floor(n / 2)))}, obere ${liste(r.slice(n - Math.floor(n / 2)))}.`, T`$Q_1 = ${zahl(q1)}$, $Q_3 = ${zahl(q3)}$, Abstand $${zahl(q3 - q1)}$.`],
    chk: {orakel: 'quartil', a}, min: 3});
};
GEN.da_quart = () => { const n = rnd(9, 13), a = Array.from({length: n}, () => rnd(1, 40)); if (new Set(a).size < n) return null; return B.daquart(a); };

B.dastd = ({a, art}) => {
  const n = a.length, m = mittel(a), q = a.reduce((s, x) => s + (x - m) ** 2, 0), sig = Math.sqrt(q / n), s = Math.sqrt(q / (n - 1));
  const ok = art === 's' ? s : sig;
  const o = (v, warum) => ({text: M(zahl(v, 4)), wert: r6(v), warum});
  const kopf = Number.isInteger(r6(ok)) ? 'Ohne Rechner: ' : ''; // nur, wenn die Wurzel aufgeht
  return sc('daten', {frage: T`${kopf}Wie gross ist die Standardabweichung $${art === 's' ? 's' : '\\sigma'}$ ${art === 's' ? 'der Stichprobe (geteilt durch $n - 1$)' : '(geteilt durch $n$)'} von ${liste(a)}?`,
    ok: o(ok, 'Abweichungen quadrieren, mitteln, Wurzel ziehen.'),
    falsch: [o(art === 's' ? q / (n - 1) : q / n, 'Das ist die Varianz, die Wurzel fehlt.'), o(art === 's' ? sig : s, art === 's' ? T`Durch $n$ statt $n - 1$ geteilt.` : T`Durch $n - 1$ statt $n$ geteilt.`),
      o(a.reduce((t, x) => t + Math.abs(x - m), 0) / n, 'Mittel der Betr\u00e4ge der Abweichungen, ohne Quadrat.'), o(Math.sqrt(q), T`Nicht durch $n$ geteilt.`)],
    hinweis: T`$\sigma = \sqrt{\frac1n\sum(x_i - \bar x)^2}$, $s$ mit $n - 1$.`, zw: T`$\bar x = ${zahl(m)}$`,
    weg: [T`$\bar x = ${zahl(m)}$, Abweichungen ${liste(a.map(x => x - m))}, Quadratsumme $${zahl(q)}$.`, T`$${art === 's' ? 's' : '\\sigma'} = \sqrt{\frac{${zahl(q)}}{${art === 's' ? n - 1 : n}}} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'std', a, ddof: art === 's' ? 1 : 0}, min: 3});
};
GEN.da_std = () => {
  const n = rnd(4, 6), m = rnd(3, 9), d = Array.from({length: n - 1}, () => rnd(-4, 4)), a = [...d, -d.reduce((s, x) => s + x, 0)].map(x => m + x);
  if (a.some(x => x < 0) || new Set(a).size < 3) return null;
  return B.dastd({a: sortiert(a), art: pick(['sigma', 'sigma', 's'])});
};

B.dakreis = ({k, n}) => {
  const w = k / n * 360;
  const o = (v, warum) => ({text: M(gr(v, 4)), wert: r6(v), warum});
  return sc('daten', {frage: T`${k} von ${n} Befragten w\u00e4hlen dieselbe Antwort. Welchen Winkel bekommt sie im Kreisdiagramm?`,
    ok: o(w, T`Relative H\u00e4ufigkeit mal $360^\circ$.`),
    falsch: [o(k / n * 100, 'Das ist der Anteil in Prozent.'), o(k * 3.6, T`$k \cdot 3.6^\circ$ gilt nur bei 100 Befragten.`), o((n - k) / n * 360, 'Das ist der Winkel f\u00fcr alle anderen Antworten.'), o(k / n * 180, T`Mit $180^\circ$ statt $360^\circ$.`)],
    hinweis: T`$h \cdot 360^\circ$.`, zw: T`$h = ${zahl(k / n, 4)}$`,
    weg: [T`$h = \frac{${k}}{${n}} = ${zahl(k / n, 4)}$.`, T`$${zahl(k / n, 4)} \cdot 360^\circ = ${gr(w, 4)}$.`],
    chk: {orakel: 'kreiswinkel', k, n}, min: 1});
};
GEN.da_kreis = () => { const n = pick([20, 24, 30, 36, 40, 48, 50, 60, 72, 80]), k = rnd(1, n - 1); if (k * 3.6 === k / n * 360) return null; return B.dakreis({k, n}); };

B.daachse = ({a, b, c}) => {
  const echt = (b / a - 1) * 100, schein = (b - c) / (a - c);
  const o = (v, warum) => ({text: M(zahl(v, 3) + '\\,\\%'), wert: r6(v), warum});
  return sc('daten', {frage: T`Zwei S\u00e4ulen zeigen ${a} und ${b}, die Achse beginnt bei ${c}. Um wie viel Prozent ist der zweite Wert wirklich gr\u00f6sser?`,
    ok: o(echt, T`Echte Werte vergleichen: $\frac{${b}}{${a}}$.`),
    falsch: [o((schein - 1) * 100, 'Das ist der Unterschied der sichtbaren H\u00f6hen bei abgeschnittener Achse.'), o((b - a) / b * 100, 'Auf den gr\u00f6sseren Wert bezogen statt auf den Ausgangswert.'),
      o(b - a, 'Das ist der Unterschied in der Einheit, nicht in Prozent.'), o(schein * 100, 'Das sichtbare Verh\u00e4ltnis als Prozent.')],
    hinweis: 'Prozent immer vom Ausgangswert, die Achse t\u00e4uscht.', zw: T`sichtbar $${zahl(schein, 3)}$-mal so hoch`,
    weg: [T`Sichtbare H\u00f6hen $${a - c}$ und $${b - c}$: wirkt $${zahl(schein, 3)}$-mal so hoch.`, T`Echt: $\frac{${b}}{${a}} = ${zahl(b / a, 4)}$, also $${zahl(echt, 3)}\,\%$ mehr.`],
    chk: {orakel: 'achse', a, b}, min: 2});
};
GEN.da_achse = () => { const c = pick([100, 200, 500, 1000]), a = c + rnd(2, 10) * c / 50, b = a + rnd(1, 8) * c / 50; return B.daachse({a, b, c}); };

const DABEG = [
  {f: 'Was ist der Unterschied zwischen Urliste und Rangliste?', ok: ['Die Rangliste ist der Gr\u00f6sse nach geordnet', 'Median und Quartile liest man nur aus der Rangliste.'],
    falsch: [['Die Rangliste enth\u00e4lt nur die besten Werte', 'Sie enth\u00e4lt alle Werte.'], ['Die Urliste ist schon gerundet', 'Sie ist nur ungeordnet.'], ['Es gibt keinen Unterschied', 'Die Reihenfolge ist verschieden.']],
    h: 'Ordnen.', z: 'geordnet'},
  {f: 'Welche Kennzahl \u00e4ndert sich kaum, wenn ein einzelner Wert extrem gross wird?', ok: ['der Median', 'Er h\u00e4ngt nur von der Lage in der Mitte ab.'],
    falsch: [['der Mittelwert', 'Er z\u00e4hlt jeden Wert mit, auch den Ausreisser.'], ['die Spannweite', 'Sie h\u00e4ngt direkt vom gr\u00f6ssten Wert ab.'], ['die Standardabweichung', 'Ein Ausreisser macht sie gross.']],
    h: 'Robust gegen Ausreisser.', z: 'Mitte der Rangliste'},
  {f: 'Was zeigt die Box im Boxplot?', ok: [T`den Bereich von $Q_1$ bis $Q_3$, die mittlere H\u00e4lfte der Werte`, 'Der Strich darin ist der Median.'],
    falsch: [['alle Werte ohne Ausreisser', 'Das zeigen die Antennen mit der Box.'], ['den Mittelwert plus minus die Standardabweichung', 'Der Boxplot zeigt Quartile, nicht Mittelwert und Streuung.'], ['die h\u00e4ufigsten Werte', 'Das w\u00e4re der Modus.']],
    h: 'F\u00fcnf Zahlen.', z: T`$Q_1$ bis $Q_3$`},
  {f: T`Wann nimmt man $s$ (geteilt durch $n - 1$) statt $\sigma$?`, ok: ['wenn die Daten eine Stichprobe aus einer gr\u00f6sseren Gesamtheit sind', T`$s$ sch\u00e4tzt die Streuung der Gesamtheit besser.`],
    falsch: [['wenn es weniger als zehn Werte sind', 'Die Anzahl entscheidet nicht.'], ['immer, wenn es Ausreisser gibt', 'Ausreisser haben damit nichts zu tun.'], ['nie, beide sind gleich', T`$s$ ist immer etwas gr\u00f6sser.`]],
    h: 'Stichprobe oder ganze Gesamtheit.', z: T`$n - 1$`},
  {f: 'Wof\u00fcr eignet sich ein Kreisdiagramm?', ok: ['f\u00fcr Anteile an einem Ganzen', 'Alle Teile zusammen ergeben 100 %.'],
    falsch: [['f\u00fcr Zeitverl\u00e4ufe', 'Daf\u00fcr nimmt man ein Liniendiagramm.'], ['f\u00fcr den Zusammenhang zweier Messgr\u00f6ssen', 'Daf\u00fcr nimmt man ein Streudiagramm.'], ['f\u00fcr Messwerte mit Klassen', 'Daf\u00fcr nimmt man ein Histogramm.']],
    h: 'Ein Ganzes, aufgeteilt.', z: '100 %'}
];
GEN.da_begriff = () => ausListe('daten', DABEG);
RF.daten = [
  [T`Der Median von $1, 2, 3, 100$ ist $2.5$.`, true, T`Mittel von 2 und 3; der Ausreisser st\u00f6rt nicht.`],
  [T`Der Mittelwert von $1, 2, 3, 100$ ist $2.5$.`, false, T`$\frac{106}{4} = 26.5$.`],
  ['Die Summe der Abweichungen vom Mittelwert ist immer 0.', true, 'Darum quadriert man sie f\u00fcr die Standardabweichung.'],
  [T`Werden alle Werte verdoppelt, verdoppelt sich auch die Standardabweichung.`, true, 'Alle Abst\u00e4nde werden doppelt so gross.'],
  ['Eine Achse, die nicht bei 0 beginnt, macht Unterschiede kleiner.', false, 'Sie l\u00e4sst sie gr\u00f6sser wirken.'],
  ['Ein Zusammenhang im Streudiagramm beweist eine Ursache.', false, 'Beide Gr\u00f6ssen k\u00f6nnen von einer dritten abh\u00e4ngen.']
];
GEN.rf_daten = () => rf('daten');
GEN.kette_daten = () => kette('daten', 'Eine Messreihe auswerten', 'Median, Quartile, Standardabweichung, Mittelwert aus der Tabelle.', [GEN.da_median(), GEN.da_quart(), GEN.da_std(), GEN.da_mittel()]);

// ---------- 18 \u00c4hnlichkeit, Kreis und Vielecke ----------
B.aestrahl = ({sa, sa2, ab}) => {
  const x = ab * sa2 / sa, aa = sa2 - sa;
  const o = (v, warum) => ({text: M(lg(v, 'cm')), wert: r6(v), warum});
  return sc('aehnl', {fig: T`Zwei Strahlen aus $S$, zwei Parallelen: $SA = ${zahl(sa)}\,\mathrm{cm}$, $SA' = ${zahl(sa2)}\,\mathrm{cm}$, die kurze Parallele $AB = ${zahl(ab)}\,\mathrm{cm}$.`,
    frage: T`Wie lang ist die lange Parallele $A'B'$?`,
    ok: o(x, T`Zweiter Strahlensatz: $\frac{A'B'}{AB} = \frac{SA'}{SA}$.`),
    falsch: [o(ab * aa / sa, T`Mit dem St\u00fcck $AA' = ${zahl(aa)}\,\mathrm{cm}$ statt $SA'$: Strecken ab $S$ messen.`), o(ab * sa / sa2, 'Verh\u00e4ltnis umgekehrt: Die fernere Parallele ist l\u00e4nger.'),
      o(ab + aa, 'Addiert statt im Verh\u00e4ltnis gerechnet.'), o(ab * sa2 / aa, T`Durch $AA'$ geteilt statt durch $SA$.`)],
    hinweis: T`Alle Strecken ab dem Scheitel $S$.`, zw: T`$k = \frac{SA'}{SA} = ${zahl(sa2 / sa, 4)}$`,
    weg: [T`$k = \frac{${zahl(sa2)}}{${zahl(sa)}} = ${zahl(sa2 / sa, 4)}$.`, T`$A'B' = ${zahl(ab)} \cdot ${zahl(sa2 / sa, 4)} = ${lg(x, 'cm')}$.`],
    chk: {orakel: 'strahl', sa, sa2, ab}, min: 2});
};
GEN.ae_strahl = () => { const sa = rnd(2, 8), sa2 = sa + rnd(2, 9), ab = rnd(2, 7); return B.aestrahl({sa, sa2, ab}); };

B.aehoehe = ({p, q, was}) => {
  const c = p + q, h = Math.sqrt(p * q), a = Math.sqrt(c * p), b = Math.sqrt(c * q);
  const ok = {h, a, b}[was];
  const o = (v, warum) => ({text: M(was + ' = ' + zahl(v, 4)), wert: r6(v), warum});
  const satz = was === 'h' ? T`H\u00f6hensatz $h^2 = pq$.` : was === 'a' ? T`Kathetensatz $a^2 = c\,p$.` : T`Kathetensatz $b^2 = c\,q$.`;
  const falsch = [o(h, T`Das ist die H\u00f6he $\sqrt{pq}$.`), o(a, T`Das ist die Kathete $a = \sqrt{cp}$.`), o(b, T`Das ist die Kathete $b = \sqrt{cq}$.`),
    o(ok * ok, 'Die Wurzel fehlt.'), o((p + q) / 2, 'Der Mittelwert ist kein Satz im Dreieck.')].filter(f => Math.abs(f.wert - ok) > 1e-9);
  return sc('aehnl', {fig: T`Im rechtwinkligen Dreieck teilt die H\u00f6he die Hypotenuse in $p = ${zahl(p)}$ (unter $a$) und $q = ${zahl(q)}$ (unter $b$).`,
    frage: was === 'h' ? 'Wie lang ist die H\u00f6he $h$?' : T`Wie lang ist die Kathete $${was}$?`,
    ok: o(ok, satz), falsch,
    hinweis: T`$h^2 = pq$, $a^2 = cp$, $b^2 = cq$ mit $c = p + q$.`, zw: T`$c = ${zahl(c)}$`,
    weg: [T`$c = p + q = ${zahl(c)}$.`, was === 'h' ? T`$h = \sqrt{${zahl(p)} \cdot ${zahl(q)}} = ${zahl(h, 4)}$.` : T`$${was} = \sqrt{${zahl(c)} \cdot ${zahl(was === 'a' ? p : q)}} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'hoehe', p, q, was}, min: 2});
};
GEN.ae_hoehe = () => { const [p, q] = pick([[4, 9], [9, 16], [1, 4], [2, 8], [3, 12], [1.8, 3.2], [3.6, 6.4], [5, 20], [2, 6], [4, 5]]); return B.aehoehe({p, q, was: pick(['h', 'a', 'b'])}); };

B.aetang = ({r, d}) => {
  const t = Math.sqrt(d * d - r * r);
  const o = (v, warum) => ({text: M(lg(v, 'cm')), wert: r6(v), warum});
  return sc('aehnl', {frage: T`Ein Punkt liegt $${zahl(d)}\,\mathrm{cm}$ vom Mittelpunkt eines Kreises mit $r = ${zahl(r)}\,\mathrm{cm}$ entfernt. Wie lang ist der Tangentenabschnitt vom Punkt zum Ber\u00fchrpunkt?`,
    ok: o(t, T`Radius und Tangente stehen senkrecht, $d$ ist die Hypotenuse.`),
    falsch: [o(d - r, T`$d - r$ ist der Weg bis zum Kreis Richtung Mittelpunkt.`), o(Math.sqrt(d * d + r * r), T`$d$ ist die Hypotenuse, nicht eine Kathete.`),
      o(d + r, 'Summe hat mit der Tangente nichts zu tun.'), o(d * d - r * r, 'Die Wurzel fehlt.')],
    hinweis: T`Rechter Winkel am Ber\u00fchrpunkt.`, zw: T`$t^2 = ${zahl(d * d - r * r)}\,\mathrm{cm^2}$`,
    weg: [T`$t^2 = d^2 - r^2 = ${zahl(d * d)} - ${zahl(r * r)} = ${zahl(d * d - r * r)}$.`, T`$t = ${lg(t, 'cm')}$.`],
    chk: {orakel: 'tangente_kreis', r, d}, min: 2});
};
GEN.ae_tang = () => { const r = rnd(2, 9), d = r + rnd(1, 10); return B.aetang({r, d}); };

B.aesegment = ({r, al, was}) => {
  const x = al * RAD, sek = al / 360 * PI * r * r, dr = 0.5 * r * r * Math.sin(x), seg = sek - dr, s = 2 * r * Math.sin(x / 2), bog = al / 360 * 2 * PI * r;
  if (was === 'seg') {
    const o = (v, warum) => ({text: M(lg(v, 'cm^2')), wert: r6(v), warum});
    return sc('aehnl', {frage: T`Wie gross ist das Kreissegment zum Mittelpunktswinkel $\alpha = ${gr(al)}$ im Kreis mit $r = ${zahl(r)}\,\mathrm{cm}$?`,
      ok: o(seg, 'Sektor minus Dreieck.'),
      falsch: [o(sek, 'Das ist der ganze Sektor, das Dreieck muss weg.'), o(dr, 'Das ist das Dreieck.'), o(sek + dr, 'Dreieck addiert statt abgezogen.'), o(al / 360 * PI * r * r - r * r * Math.sin(x), T`Das Dreieck hat $\frac12 r^2\sin\alpha$, nicht $r^2\sin\alpha$.`)],
      hinweis: T`Segment $= \frac{\alpha}{360^\circ}\pi r^2 - \frac12 r^2\sin\alpha$.`, zw: T`Sektor $${lg(sek, 'cm^2')}$`,
      weg: [T`Sektor $\frac{${zahl(al)}}{360}\pi \cdot ${zahl(r * r)} = ${lg(sek, 'cm^2')}$, Dreieck $\frac12 \cdot ${zahl(r * r)} \cdot \sin ${gr(al)} = ${lg(dr, 'cm^2')}$.`, T`Segment $${lg(seg, 'cm^2')}$.`],
      chk: {orakel: 'segment', r, al, was}, min: 2});
  }
  const o = (v, warum) => ({text: M('s = ' + lg(v, 'cm')), wert: r6(v), warum});
  return sc('aehnl', {frage: T`Wie lang ist die Sehne zum Mittelpunktswinkel $\alpha = ${gr(al)}$ im Kreis mit $r = ${zahl(r)}\,\mathrm{cm}$?`,
    ok: o(s, T`$s = 2r\sin\frac{\alpha}{2}$.`),
    falsch: [o(bog, 'Das ist der Bogen, nicht die gerade Sehne.'), o(2 * r * Math.sin(x), T`Mit $\alpha$ statt $\frac{\alpha}{2}$.`), o(r * Math.sin(x / 2), 'Der Faktor 2 fehlt.'), o(2 * r * Math.cos(x / 2), 'Kosinus statt Sinus.')],
    hinweis: 'Die Sehne teilt sich in zwei rechtwinklige Dreiecke mit dem halben Winkel.', zw: T`$\frac{\alpha}{2} = ${gr(al / 2)}$`,
    weg: [T`$\sin ${gr(al / 2)} = ${zahl(Math.sin(x / 2), 4)}$.`, T`$s = 2 \cdot ${zahl(r)} \cdot ${zahl(Math.sin(x / 2), 4)} = ${lg(s, 'cm')}$.`],
    chk: {orakel: 'segment', r, al, was}, min: 2});
};
GEN.ae_segment = () => B.aesegment({r: rnd(3, 12), al: pick([40, 60, 72, 90, 100, 120, 135, 150]), was: pick(['seg', 'sehne'])});

B.aevieleck = ({n, r, was}) => {
  const A = n / 2 * r * r * Math.sin(2 * PI / n), w = (n - 2) * 180 / n, s = 2 * r * Math.sin(PI / n);
  if (was === 'w') {
    const o = (v, warum) => ({text: M(gr(v)), wert: r6(v), warum});
    return sc('aehnl', {frage: T`Wie gross ist ein Innenwinkel im regul\u00e4ren ${n}-Eck?`,
      ok: o(w, T`Winkelsumme $(n - 2) \cdot 180^\circ$, durch $n$ geteilt.`),
      falsch: [o(360 / n, 'Das ist der Mittelpunktswinkel.'), o((n - 2) * 180, 'Das ist die Summe aller Innenwinkel.'), o(180 - 360 / n * 2, T`Mit $\frac{720^\circ}{n}$ statt $\frac{360^\circ}{n}$ gerechnet.`), o(n * 180 / (n - 2), 'Bruch umgekehrt.')],
      hinweis: T`$\frac{(n - 2) \cdot 180^\circ}{n}$.`, zw: T`Summe $${(n - 2) * 180}^\circ$`,
      weg: [T`Winkelsumme $(${n} - 2) \cdot 180^\circ = ${(n - 2) * 180}^\circ$.`, T`Ein Winkel $${gr(w)}$.`],
      chk: {orakel: 'vieleck', n, r, was}, min: 1});
  }
  const o = (v, warum) => ({text: M(lg(v, 'cm^2')), wert: r6(v), warum});
  return sc('aehnl', {frage: T`Ein regul\u00e4res ${n}-Eck hat den Umkreisradius $r = ${zahl(r)}\,\mathrm{cm}$. Wie gross ist seine Fl\u00e4che?`,
    ok: o(A, T`$n$ gleichschenklige Dreiecke mit Spitze im Mittelpunkt: $\frac n2 r^2\sin\frac{360^\circ}{n}$.`),
    falsch: [o(PI * r * r, 'Das ist der Umkreis, das Vieleck ist kleiner.'), o(n * r * r * Math.sin(2 * PI / n), T`Der Faktor $\frac12$ im Dreieck fehlt.`), o(n / 2 * r * r * Math.sin(PI / n), T`Mit dem halben Mittelpunktswinkel.`), o(n * s * s / 4, 'Seite mal Seite ist keine Dreiecksfl\u00e4che hier.')],
    hinweis: 'Zerlege das Vieleck in Dreiecke um den Mittelpunkt.', zw: T`Mittelpunktswinkel $${gr(360 / n)}$`,
    weg: [T`Ein Dreieck: $\frac12 \cdot ${zahl(r * r)} \cdot \sin ${gr(360 / n)} = ${lg(A / n, 'cm^2')}$.`, T`Mal ${n}: $${lg(A, 'cm^2')}$.`],
    chk: {orakel: 'vieleck', n, r, was}, min: 2});
};
GEN.ae_vieleck = () => B.aevieleck({n: pick([5, 6, 8, 10, 12]), r: rnd(2, 10), was: pick(['A', 'A', 'w'])});

// ---------- 19 K\u00f6rper im Detail ----------
B.kdkegel = ({r, h, was}) => {
  const s = Math.hypot(r, h), M0 = PI * r * s, O = M0 + PI * r * r;
  const ok = was === 'M' ? M0 : O;
  const o = (v, warum) => ({text: M(lg(v, 'cm^2')), wert: r6(v), warum});
  return sc('koerper2', {frage: T`Ein Kegel hat $r = ${r}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$. Wie gross ist ${was === 'M' ? 'sein Mantel' : 'seine Oberfl\u00e4che'}?`,
    ok: o(ok, was === 'M' ? T`$M = \pi r s$ mit der Mantellinie $s$.` : T`$O = \pi r^2 + \pi r s$.`),
    falsch: [o(was === 'M' ? PI * r * h : PI * r * h + PI * r * r, 'Mit der H\u00f6he statt der Mantellinie.'), o(was === 'M' ? O : M0, was === 'M' ? 'Das ist die Oberfl\u00e4che mit dem Boden.' : 'Der Boden fehlt.'),
      o(was === 'M' ? 2 * PI * r * s : 2 * PI * r * s + PI * r * r, T`$2\pi r s$ w\u00e4re ein Zylindermantel.`), o(PI * r * r * h / 3, 'Das ist das Volumen.')],
    hinweis: T`$s = \sqrt{r^2 + h^2}$.`, zw: T`$s = ${zahl(s, 4)}\,\mathrm{cm}$`,
    weg: [T`$s = \sqrt{${r * r} + ${h * h}} = ${zahl(s, 4)}\,\mathrm{cm}$.`, was === 'M' ? T`$M = \pi \cdot ${r} \cdot ${zahl(s, 4)} = ${lg(M0, 'cm^2')}$.` : T`$O = \pi \cdot ${r * r} + \pi \cdot ${r} \cdot ${zahl(s, 4)} = ${lg(O, 'cm^2')}$.`],
    chk: {orakel: 'kegelfl', r, h, was}, min: 2});
};
GEN.kd_kegel = () => { const [r, h] = pick([[3, 4], [6, 8], [5, 12], [8, 6], [2, 5], [4, 7], [9, 12], [3, 10]]); return B.kdkegel({r, h, was: pick(['M', 'O'])}); };

B.kdpyr = ({a, h, was}) => {
  const hs = Math.hypot(h, a / 2), O = a * a + 2 * a * hs, V = a * a * h / 3;
  if (was === 'V') {
    const o = (v, warum) => ({text: M(lg(v, 'cm^3')), wert: r6(v), warum});
    return sc('koerper2', {frage: T`Eine quadratische Pyramide hat $a = ${a}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$. Wie gross ist ihr Volumen?`,
      ok: o(V, T`$V = \frac13 a^2 h$.`),
      falsch: [o(a * a * h, T`Der Faktor $\frac13$ fehlt.`), o(a * a * h / 2, T`$\frac12$ statt $\frac13$.`), o(a * a * hs / 3, 'Mit der Seitenh\u00f6he statt der K\u00f6rperh\u00f6he.'), o(a * h / 3, T`Grundfl\u00e4che ist $a^2$, nicht $a$.`)],
      hinweis: T`Spitze K\u00f6rper: $\frac13 G h$.`, zw: T`$G = ${a * a}\,\mathrm{cm^2}$`,
      weg: [T`$G = a^2 = ${a * a}\,\mathrm{cm^2}$.`, T`$V = \frac13 \cdot ${a * a} \cdot ${h} = ${lg(V, 'cm^3')}$.`],
      chk: {orakel: 'pyramide', a, h, was}, min: 1});
  }
  const o = (v, warum) => ({text: M(lg(v, 'cm^2')), wert: r6(v), warum});
  return sc('koerper2', {frage: T`Eine quadratische Pyramide hat $a = ${a}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$. Wie gross ist ihre Oberfl\u00e4che?`,
    ok: o(O, T`$O = a^2 + 2 a h_s$ mit der Seitenh\u00f6he $h_s$.`),
    falsch: [o(a * a + 2 * a * h, 'Mit der K\u00f6rperh\u00f6he statt der Seitenh\u00f6he.'), o(2 * a * hs, 'Nur der Mantel, der Boden fehlt.'), o(a * a + 4 * a * hs, T`Ein Dreieck hat $\frac12 a h_s$: vier davon sind $2 a h_s$.`), o(a * a + 2 * a * Math.hypot(h, a), T`Mit $a$ statt $\frac a2$ im Pythagoras.`)],
    hinweis: T`$h_s = \sqrt{h^2 + \left(\frac a2\right)^2}$.`, zw: T`$h_s = ${zahl(hs, 4)}\,\mathrm{cm}$`,
    weg: [T`$h_s = \sqrt{${h * h} + ${zahl(a * a / 4)}} = ${zahl(hs, 4)}\,\mathrm{cm}$.`, T`$O = ${a * a} + 2 \cdot ${a} \cdot ${zahl(hs, 4)} = ${lg(O, 'cm^2')}$.`],
    chk: {orakel: 'pyramide', a, h, was}, min: 2});
};
GEN.kd_pyr = () => B.kdpyr({a: pick([4, 6, 8, 10, 12]), h: rnd(3, 12), was: pick(['O', 'O', 'V'])});

B.kdstumpf = ({R, r, h}) => {
  const V = PI * h / 3 * (R * R + R * r + r * r);
  const o = (v, warum) => ({text: M(lg(v, 'cm^3')), wert: r6(v), warum});
  return sc('koerper2', {frage: T`Ein Kegelstumpf hat $R = ${R}\,\mathrm{cm}$, $r = ${r}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$. Wie gross ist sein Volumen?`,
    ok: o(V, T`$V = \frac{\pi h}{3}(R^2 + Rr + r^2)$.`),
    falsch: [o(PI * h / 3 * (R * R + r * r), T`Der Term $Rr$ fehlt.`), o(PI * h * (R * R + R * r + r * r), T`Ohne $\frac13$.`), o(PI * h * ((R + r) / 2) ** 2, 'Zylinder mit mittlerem Radius, nur eine N\u00e4herung.'),
      o(PI * h / 3 * (R * R - r * r), T`Differenz der Quadrate statt $R^2 + Rr + r^2$.`)],
    hinweis: T`Probe: $r = 0$ gibt den Kegel $\frac13\pi R^2 h$.`, zw: T`$R^2 + Rr + r^2 = ${R * R + R * r + r * r}$`,
    weg: [T`$R^2 + Rr + r^2 = ${R * R} + ${R * r} + ${r * r} = ${R * R + R * r + r * r}$.`, T`$V = \frac{\pi \cdot ${h}}{3} \cdot ${R * R + R * r + r * r} = ${lg(V, 'cm^3')}$.`],
    chk: {orakel: 'dreh', f: `${r}+(${R}-${r})*x/${h}`, a: 0, b: h}, min: 2});
};
GEN.kd_stumpf = () => { const R = rnd(3, 9), r = rnd(1, R - 1); return B.kdstumpf({R, r, h: rnd(2, 10)}); };

B.kdkappe = ({r, h}) => {
  const V = PI * h * h / 3 * (3 * r - h);
  const o = (v, warum) => ({text: M(lg(v, 'cm^3')), wert: r6(v), warum});
  return sc('koerper2', {frage: T`Von einer Kugel mit $r = ${r}\,\mathrm{cm}$ wird eine Kappe der H\u00f6he $h = ${h}\,\mathrm{cm}$ abgeschnitten. Wie gross ist ihr Volumen?`,
    ok: o(V, T`$V = \frac{\pi h^2}{3}(3r - h)$.`),
    falsch: [o(2 * PI * r * h, T`$2\pi r h$ ist die gew\u00f6lbte Fl\u00e4che.`), o(2 / 3 * PI * r * r * h, 'Das ist der Kugelsektor mit dem Kegel.'), o(PI * h * h * (3 * r - h), T`Ohne $\frac13$.`), o(PI * h / 3 * (3 * r - h) ** 2, 'Quadrat an der falschen Stelle.')],
    hinweis: T`Kappe: $\frac{\pi h^2}{3}(3r - h)$, mit dem Kugelradius $r$.`, zw: T`$3r - h = ${3 * r - h}\,\mathrm{cm}$`,
    weg: [T`$h^2 = ${h * h}$, $3r - h = ${3 * r - h}$.`, T`$V = \frac{\pi \cdot ${h * h}}{3} \cdot ${3 * r - h} = ${lg(V, 'cm^3')}$.`],
    chk: {orakel: 'dreh', f: `sqrt(${r}**2-x**2)`, a: r - h, b: r}, min: 2});
};
GEN.kd_kappe = () => { const r = rnd(3, 12), h = rnd(1, r - 1); return B.kdkappe({r, h}); };

B.kdzus = ({r, h, art}) => {
  if (art === 'rohr') {
    const R = r + h / 10, V = PI * (R * R - r * r) * 50;
    const o = (v, warum) => ({text: M(lg(v, 'cm^3')), wert: r6(v), warum});
    return sc('koerper2', {frage: T`Ein Rohr ist $50\,\mathrm{cm}$ lang, innen $r = ${zahl(r)}\,\mathrm{cm}$, aussen $R = ${zahl(R)}\,\mathrm{cm}$. Wie viel Material steckt darin?`,
      ok: o(V, T`Kreisring mal L\u00e4nge: $\pi(R^2 - r^2)\,l$.`),
      falsch: [o(PI * (R - r) ** 2 * 50, T`$\pi(R - r)^2$ ist keine Ringfl\u00e4che.`), o(PI * R * R * 50, 'Voller Zylinder, das Loch fehlt.'), o(PI * (R * R + r * r) * 50, 'Addiert statt abgezogen.'), o(PI * (R * R - r * r) * 50 / 3, T`$\frac13$ gilt nur f\u00fcr spitze K\u00f6rper.`)],
      hinweis: 'Aussen minus innen.', zw: T`$R^2 - r^2 = ${zahl(R * R - r * r, 4)}\,\mathrm{cm^2}$`,
      weg: [T`$R^2 - r^2 = ${zahl(R * R, 4)} - ${zahl(r * r, 4)} = ${zahl(R * R - r * r, 4)}$.`, T`$V = \pi \cdot ${zahl(R * R - r * r, 4)} \cdot 50 = ${lg(V, 'cm^3')}$.`],
      chk: {orakel: 'rohr', R, r, l: 50}, min: 2});
  }
  const V = PI * r * r * h + 2 / 3 * PI * r ** 3;
  const o = (v, warum) => ({text: M(lg(v, 'cm^3')), wert: r6(v), warum});
  return sc('koerper2', {frage: T`Ein Zylinder mit $r = ${r}\,\mathrm{cm}$ und $h = ${h}\,\mathrm{cm}$ tr\u00e4gt oben eine Halbkugel mit demselben Radius. Wie gross ist das Volumen?`,
    ok: o(V, 'Zylinder plus Halbkugel.'),
    falsch: [o(PI * r * r * h + 4 / 3 * PI * r ** 3, 'Eine ganze Kugel statt einer halben.'), o(PI * r * r * h, 'Die Halbkugel fehlt.'), o(PI * r * r * (h + r), 'Zylinder bis zur Spitze der Kuppel.'), o(PI * r * r * h + 1 / 3 * PI * r ** 3, T`Halbkugel ist $\frac23\pi r^3$, nicht $\frac13$.`)],
    hinweis: T`Halbkugel $\frac23\pi r^3$.`, zw: T`Zylinder $${lg(PI * r * r * h, 'cm^3')}$`,
    weg: [T`Zylinder $\pi \cdot ${r * r} \cdot ${h} = ${lg(PI * r * r * h, 'cm^3')}$, Halbkugel $\frac23\pi \cdot ${r ** 3} = ${lg(2 / 3 * PI * r ** 3, 'cm^3')}$.`, T`Zusammen $${lg(V, 'cm^3')}$.`],
    chk: {orakel: 'dreh', f: `${r} if x<${h} else sqrt(max(0,${r}**2-(x-${h})**2))`, a: 0, b: h + r}, min: 2});
};
GEN.kd_zus = () => (zufall() < 0.5 ? B.kdzus({r: rnd(1, 5), h: rnd(3, 12), art: 'zus'}) : B.kdzus({r: pick([1, 1.5, 2, 2.5, 3]), h: pick([2, 3, 4, 5]), art: 'rohr'}));

// ---------- 20 Geraden und Ebenen im Raum ----------
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const v3 = () => [rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)];
const vT3 = v => '\\left(' + v.map(x => zahl(x, 4)).join('\\,;\\,') + '\\right)';
B.rakreuz = (a, b) => {
  const c = kreuz(a, b);
  const o = (v, warum) => ({text: M(vT3(v)), wert: v.map(r6), warum});
  return sc('raum', {frage: T`Wie lautet das Vektorprodukt $${vT3(a)} \times ${vT3(b)}$?`,
    ok: o(c, 'Die Formel f\u00fcr jede Komponente, Probe mit dem Skalarprodukt.'),
    falsch: [o(c.map(x => -x), T`Das ist $\vec b \times \vec a$: Die Reihenfolge dreht das Vorzeichen.`), o([c[0], -c[1], c[2]], T`Mittlere Komponente: $a_z b_x - a_x b_z$.`),
      o(a.map((x, i) => x * b[i]), 'Komponentenweise multipliziert, das ist kein Vektorprodukt.'), o([c[2], c[1], c[0]], 'Komponenten in falscher Reihenfolge.')],
    hinweis: T`$\left(a_y b_z - a_z b_y\,;\,a_z b_x - a_x b_z\,;\,a_x b_y - a_y b_x\right)$.`, zw: T`erste Komponente $${zahl(c[0])}$`,
    weg: [T`$\left(${pz(a[1])} \cdot ${pz(b[2])} - ${pz(a[2])} \cdot ${pz(b[1])}\,;\,${pz(a[2])} \cdot ${pz(b[0])} - ${pz(a[0])} \cdot ${pz(b[2])}\,;\,${pz(a[0])} \cdot ${pz(b[1])} - ${pz(a[1])} \cdot ${pz(b[0])}\right) = ${vT3(c)}$.`,
      T`Probe: $\vec a \cdot (\vec a \times \vec b) = ${zahl(vdot(a, c))}$.`],
    chk: {orakel: 'kreuz', a, b}, min: 2});
};
GEN.ra_kreuz = () => { const a = v3(), b = v3(), c = kreuz(a, b); if (c.every(x => x === 0) || c[1] === 0 || (c[0] === c[2])) return null; return B.rakreuz(a, b); };

const ggT3 = v => v.reduce((g, x) => ggt(g, Math.abs(x)), 0) || 1;
B.raebene = ({A, Bp, C}) => {
  const n0 = kreuz(Bp.map((x, i) => x - A[i]), C.map((x, i) => x - A[i])), g = ggT3(n0) * (n0.find(x => x !== 0) < 0 ? -1 : 1), n = n0.map(x => x / g), d = vdot(n, A);
  const txt = (m, dd) => { let s = ''; ['x', 'y', 'z'].forEach((v, i) => { const c = m[i]; if (!c) return; s += (s ? (c < 0 ? ' - ' : ' + ') : (c < 0 ? '-' : '')) + (Math.abs(c) === 1 ? '' : Math.abs(c)) + v; }); return M(s + ' = ' + zahl(dd)); };
  const o = (m, dd, warum) => ({text: txt(m, dd), wert: [...m, dd].map(r6), warum});
  return sc('raum', {frage: T`Welche Ebene geht durch $A${vT3(A)}$, $B${vT3(Bp)}$ und $C${vT3(C)}$?`,
    ok: o(n, d, T`$\vec n = \overrightarrow{AB} \times \overrightarrow{AC}$, $d = \vec n \cdot A$.`),
    falsch: [o(n, d + pick([1, -1, 2]) * (n[0] || 1), 'Normalenvektor stimmt, $d$ nicht: Probe mit $A$.'), o(n, -d, T`Vorzeichen von $d$.`),
      o([n[0], -n[1], n[2]], d, T`Vorzeichen der mittleren Komponente im Vektorprodukt.`), o([n[1], n[0], n[2]], d, 'Komponenten vertauscht.')],
    hinweis: 'Zwei Richtungen aus den Punkten, Vektorprodukt, dann einen Punkt einsetzen.', zw: T`$\vec n = ${vT3(n)}$`,
    weg: [T`$\overrightarrow{AB} = ${vT3(Bp.map((x, i) => x - A[i]))}$, $\overrightarrow{AC} = ${vT3(C.map((x, i) => x - A[i]))}$, $\vec n = ${vT3(n0)}$${g !== 1 ? T`, gek\u00fcrzt $${vT3(n)}$` : ''}.`,
      T`$d = \vec n \cdot A = ${zahl(d)}$.`],
    chk: {orakel: 'ebene3', A, B: Bp, C}, min: 3});
};
GEN.ra_ebene = () => {
  const A = v3(), Bp = v3(), C = v3(), n = kreuz(Bp.map((x, i) => x - A[i]), C.map((x, i) => x - A[i]));
  if (n.filter(x => x !== 0).length < 3 || n[0] === n[1] || Math.abs(n[0]) === Math.abs(n[1])) return null;
  return B.raebene({A, Bp, C});
};

B.raschnitt = ({P, v, n, d}) => {
  const nv = vdot(n, v), t = (d - vdot(n, P)) / nv, S = P.map((x, i) => x + t * v[i]);
  const o = (p, warum) => ({text: M(vT3(p)), wert: p.map(r6), warum});
  const ebene = (() => { let s = ''; ['x', 'y', 'z'].forEach((w, i) => { const c = n[i]; if (!c) return; s += (s ? (c < 0 ? ' - ' : ' + ') : (c < 0 ? '-' : '')) + (Math.abs(c) === 1 ? '' : Math.abs(c)) + w; }); return s + ' = ' + d; })();
  return sc('raum', {frage: T`Wo schneidet die Gerade $${vT3(P)} + t\,${vT3(v)}$ die Ebene $${ebene}$?`,
    ok: o(S, 'Einsetzen, nach $t$ aufl\u00f6sen, $t$ in die Gerade.'),
    falsch: [o(v.map(x => t * x), 'Der Aufpunkt fehlt.'), o(P.map((x, i) => x - t * v[i]), T`Vorzeichen von $t$.`), o(P.map((x, i) => x + (d / nv) * v[i]), T`Den Aufpunkt beim Einsetzen vergessen: $t = \frac{d}{\vec n \cdot \vec v}$.`), o(P, 'Der Aufpunkt liegt nicht in der Ebene.')],
    hinweis: T`$\vec n \cdot (P + t\vec v) = d$.`, zw: T`$t = ${zahl(t, 4)}$`,
    weg: [T`$${zahl(vdot(n, P))} + ${pz(nv)}\,t = ${d}$, also $t = ${zahl(t, 4)}$.`, T`Schnittpunkt $${vT3(S)}$.`],
    chk: {orakel: 'schnitt_ge', P, v, n, d}, min: 2});
};
GEN.ra_schnitt = () => {
  const P = v3(), v = v3(), n = v3(), t = pick([-2, -1, 1, 2, 3, 0.5]);
  if (vdot(n, v) === 0 || n.filter(x => x).length < 2) return null;
  const S = P.map((x, i) => x + t * v[i]);
  return B.raschnitt({P, v, n, d: vdot(n, S)});
};

B.raabstand = ({Q, n, d}) => {
  const nn = vnorm(n), w = vdot(n, Q) - d, D = Math.abs(w) / nn;
  const o = (x, warum) => ({text: M(zahl(x, 4)), wert: r6(x), warum});
  const ebene = (() => { let s = ''; ['x', 'y', 'z'].forEach((q, i) => { const c = n[i]; if (!c) return; s += (s ? (c < 0 ? ' - ' : ' + ') : (c < 0 ? '-' : '')) + (Math.abs(c) === 1 ? '' : Math.abs(c)) + q; }); return s + ' = ' + d; })();
  return sc('raum', {frage: T`Wie weit ist $Q${vT3(Q)}$ von der Ebene $${ebene}$ entfernt?`,
    ok: o(D, 'Einsetzen, Betrag, durch die L\u00e4nge des Normalenvektors.'),
    falsch: [o(Math.abs(w), T`Nicht durch $\lvert\vec n\rvert$ geteilt.`), o(Math.abs(w) / (nn * nn), T`Durch $\lvert\vec n\rvert^2$ geteilt.`), o(Math.abs(vdot(n, Q) + d) / nn, T`$d$ addiert statt abgezogen.`), o(vnorm(Q), 'Abstand zum Ursprung, nicht zur Ebene.')],
    hinweis: T`$\frac{\lvert a q_x + b q_y + c q_z - d\rvert}{\sqrt{a^2 + b^2 + c^2}}$.`, zw: T`$\lvert\vec n\rvert = ${zahl(nn, 4)}$`,
    weg: [T`Einsetzen: $${zahl(vdot(n, Q))} - ${pz(d)} = ${zahl(w)}$.`, T`$\frac{${zahl(Math.abs(w))}}{${zahl(nn, 4)}} = ${zahl(D, 4)}$.`],
    chk: {orakel: 'abstand_pe', Q, n, d}, min: 2});
};
GEN.ra_abstand = () => { const n = pick([[1, 2, 2], [2, -1, 2], [2, 3, 6], [1, -2, 2], [4, 4, 2], [0, 3, 4], [1, 1, 1], [2, 1, 2]]), Q = v3(), d = rnd(-6, 9); if (vdot(n, Q) === d || Math.abs(vdot(n, Q) - d) === Math.abs(vdot(n, Q) + d)) return null; return B.raabstand({Q, n, d}); };

const LAGEN = ['identisch', 'parallel', 'schneidend', 'windschief'];
B.ralage = ({P1, v1, P2, v2}) => {
  const par = kreuz(v1, v2).every(x => x === 0), w = P2.map((x, i) => x - P1[i]);
  const lage = par ? (kreuz(w, v1).every(x => x === 0) ? 0 : 1) : (vdot(w, kreuz(v1, v2)) === 0 ? 2 : 3);
  const grund = ['Gleiche Richtung und ein gemeinsamer Punkt.', 'Gleiche Richtung, aber der Aufpunkt der einen liegt nicht auf der anderen.', 'Verschiedene Richtungen, das System hat eine L\u00f6sung.', 'Verschiedene Richtungen und kein gemeinsamer Punkt.'];
  const falschGr = ['Dann m\u00fcsste der Aufpunkt der einen Geraden auf der anderen liegen.', 'Parallel heisst gleiche Richtung ohne gemeinsamen Punkt.', 'Schneidend braucht verschiedene Richtungen und eine L\u00f6sung f\u00fcr alle drei Zeilen.', 'Windschief sind nur Geraden mit verschiedenen Richtungen ohne Schnittpunkt.'];
  return sc('raum', {frage: T`Wie liegen $g: ${vT3(P1)} + s\,${vT3(v1)}$ und $h: ${vT3(P2)} + t\,${vT3(v2)}$ zueinander?`,
    ok: {text: LAGEN[lage], wert: LAGEN[lage], warum: grund[lage]},
    falsch: LAGEN.map((l, i) => (i === lage ? null : {text: l, wert: l, warum: falschGr[i]})),
    hinweis: 'Zuerst die Richtungen vergleichen, dann einen gemeinsamen Punkt suchen.', zw: par ? 'Richtungen sind Vielfache' : 'Richtungen sind keine Vielfachen',
    weg: [par ? T`$${vT3(v2)}$ ist ein Vielfaches von $${vT3(v1)}$.` : 'Die Richtungen sind keine Vielfachen.', grund[lage]],
    chk: {orakel: 'lage', P1, v1, P2, v2}, min: 3});
};
GEN.ra_lage = () => {
  const art = rnd(0, 3), P1 = v3(), v1 = v3();
  if (v1.every(x => x === 0)) return null;
  let P2, v2;
  if (art === 0) { v2 = v1.map(x => x * pick([2, -1, 3])); P2 = P1.map((x, i) => x + pick([1, -2, 2]) * v1[i]); }
  else if (art === 1) { v2 = v1.map(x => x * pick([2, -1, -2])); P2 = P1.map(x => x + rnd(-3, 3)); }
  else if (art === 2) { v2 = v3(); const s = rnd(-2, 2), t = rnd(-2, 2); P2 = P1.map((x, i) => x + s * v1[i] - t * v2[i]); }
  else { v2 = v3(); P2 = P1.map(x => x + rnd(-3, 3)); }
  if (v2.every(x => x === 0)) return null;
  return B.ralage({P1, v1, P2, v2});
};

B.rawinkel = ({v, n}) => {
  const s = Math.abs(vdot(v, n)) / (vnorm(v) * vnorm(n)), phi = Math.asin(s) / RAD;
  const o = (x, warum) => ({text: M('\\varphi = ' + gr(x)), wert: r6(x), warum});
  return sc('raum', {frage: T`Unter welchem Winkel schneidet eine Gerade mit Richtung $${vT3(v)}$ eine Ebene mit dem Normalenvektor $${vT3(n)}$?`,
    ok: o(phi, T`$\sin\varphi = \frac{\lvert\vec v \cdot \vec n\rvert}{\lvert\vec v\rvert\,\lvert\vec n\rvert}$.`),
    falsch: [o(90 - phi, 'Mit dem Kosinus: Das ist der Winkel zum Normalenvektor.'), o(Math.asin(Math.min(1, s * s)) / RAD, 'Quadriert statt Betrag.'), o(90, 'Senkrecht nur, wenn die Gerade die Richtung von $\\vec n$ hat.'), o(Math.atan(s) / RAD, T`$\arctan$ statt $\arcsin$.`)],
    hinweis: T`Gerade und Ebene: Sinus, weil $\vec n$ senkrecht auf der Ebene steht.`, zw: T`$\vec v \cdot \vec n = ${zahl(vdot(v, n))}$`,
    weg: [T`$\vec v \cdot \vec n = ${zahl(vdot(v, n))}$, $\lvert\vec v\rvert = ${zahl(vnorm(v), 4)}$, $\lvert\vec n\rvert = ${zahl(vnorm(n), 4)}$.`, T`$\sin\varphi = ${zahl(s, 4)}$, $\varphi = ${gr(phi)}$.`],
    chk: {orakel: 'winkel_ge', v, n}, min: 2});
};
GEN.ra_winkel = () => { const v = v3(), n = v3(); const p = vdot(v, n); if (!vnorm(v) || !vnorm(n) || p === 0 || Math.abs(Math.abs(p) - vnorm(v) * vnorm(n)) < 1e-9 || Math.abs(Math.asin(Math.abs(p) / vnorm(v) / vnorm(n)) / RAD - 45) < 2) return null; return B.rawinkel({v, n}); };

// ---------- Begriffe 18 bis 20 ----------
const AEBEG = [
  {f: 'Wann sind zwei Dreiecke \u00e4hnlich?', ok: ['wenn sie in zwei Winkeln \u00fcbereinstimmen', 'Der dritte Winkel folgt aus der Winkelsumme, alle Seiten stehen dann im selben Verh\u00e4ltnis.'],
    falsch: [['wenn sie die gleiche Fl\u00e4che haben', 'Gleiche Fl\u00e4che sagt nichts \u00fcber die Form.'], ['wenn eine Seite und der Umfang gleich sind', 'Eine Seite und der Umfang legen die Form nicht fest.'], ['wenn beide rechtwinklig sind', 'Dazu braucht es noch einen zweiten gleichen Winkel.']],
    h: 'Gleiche Form, andere Gr\u00f6sse.', z: 'zwei Winkel'},
  {f: T`Ein Plan im Massstab $1:50$ zeigt eine Fl\u00e4che. Mit welchem Faktor rechnest du die echte Fl\u00e4che?`, ok: [T`$50^2 = 2500$`, T`Fl\u00e4chen wachsen mit $k^2$.`],
    falsch: [[T`$50$`, 'Das gilt nur f\u00fcr L\u00e4ngen.'], [T`$50^3$`, 'Das gilt f\u00fcr Volumen.'], [T`$100$`, 'Verdoppelt statt quadriert.']],
    h: T`L\u00e4ngen $k$, Fl\u00e4chen $k^2$, Volumen $k^3$.`, z: T`$k = 50$`},
  {f: 'Welchen Winkel bildet eine Tangente mit dem Radius zum Ber\u00fchrpunkt?', ok: [T`$90^\circ$`, 'Darum hilft fast immer der Pythagoras.'],
    falsch: [[T`$45^\circ$`, 'Kein Sonderfall, immer senkrecht.'], [T`$180^\circ$`, 'Dann l\u00e4ge die Tangente auf dem Radius.'], ['je nach Kreis verschieden', 'Der rechte Winkel gilt in jedem Kreis.']],
    h: 'Tangente ber\u00fchrt, sie schneidet nicht.', z: 'rechter Winkel'},
  {f: T`Ein Peripheriewinkel steht \u00fcber demselben Bogen wie ein Zentriwinkel von $100^\circ$. Wie gross ist er?`, ok: [T`$50^\circ$`, 'Peripheriewinkel sind halb so gross wie der Zentriwinkel.'],
    falsch: [[T`$100^\circ$`, 'Gleich gross sind nur Peripheriewinkel untereinander.'], [T`$200^\circ$`, 'Verdoppelt statt halbiert.'], [T`$80^\circ$`, 'Das w\u00e4re die Erg\u00e4nzung auf $180^\\circ$.']],
    h: 'Zentriwinkel = 2 mal Peripheriewinkel.', z: 'halbieren'},
  {f: 'Was ist ein Kreissegment?', ok: ['die Fl\u00e4che zwischen Sehne und Bogen', 'Sektor minus Dreieck.'],
    falsch: [['ein Tortenst\u00fcck zwischen zwei Radien und dem Bogen', 'Das ist der Sektor.'], ['der Ring zwischen zwei Kreisen', 'Das ist der Kreisring.'], ['die Sehne selbst', 'Die Sehne ist eine Strecke, keine Fl\u00e4che.']],
    h: 'Sehne und Bogen begrenzen es.', z: 'Sektor minus Dreieck'}
];
const KDBEG = [
  {f: 'Was ist die Mantellinie eines Kegels?', ok: ['die Strecke von der Spitze zum Rand der Grundfl\u00e4che', T`$s = \sqrt{r^2 + h^2}$.`],
    falsch: [['die H\u00f6he', 'Die H\u00f6he steht senkrecht auf der Grundfl\u00e4che, $s$ ist schr\u00e4g.'], ['der Umfang der Grundfl\u00e4che', 'Das ist $2\\pi r$.'], ['der Radius', T`$r$ liegt in der Grundfl\u00e4che.`]],
    h: 'Schr\u00e4ge Kante des Kegels.', z: 'Pythagoras mit r und h'},
  {f: 'Ein K\u00f6rper wird mit dem Faktor 2 gestreckt. Wie \u00e4ndert sich das Volumen?', ok: ['achtmal so gross', T`Volumen $k^3 = 8$.`],
    falsch: [['doppelt so gross', 'Das gilt f\u00fcr L\u00e4ngen.'], ['viermal so gross', 'Das gilt f\u00fcr Fl\u00e4chen.'], ['sechsmal so gross', T`$2 \cdot 3$ statt $2^3$.`]],
    h: T`L\u00e4ngen $k$, Fl\u00e4chen $k^2$, Volumen $k^3$.`, z: T`$k = 2$`},
  {f: 'Was ist ein Stumpf?', ok: ['ein Kegel oder eine Pyramide mit parallel abgeschnittener Spitze', 'Gross minus klein.'],
    falsch: [['ein halber Zylinder', 'Der hat keine Deckfl\u00e4che parallel zum Boden.'], ['eine Kugelkappe', 'Die ist gew\u00f6lbt.'], ['ein Prisma mit schiefer, nicht paralleler Deckfl\u00e4che \u00fcber dem Boden', 'Ein Stumpf hat eine parallele, kleinere Deckfl\u00e4che.']],
    h: 'Zwei parallele, \u00e4hnliche Fl\u00e4chen.', z: 'abgeschnittene Spitze'},
  {f: 'Was hat ein Prisma mit einem Zylinder gemeinsam?', ok: [T`$V = G\,h$`, 'Gleiche Grund- und Deckfl\u00e4che, gerade dar\u00fcber.'],
    falsch: [[T`$V = \frac13 G h$`, 'Das gilt f\u00fcr spitze K\u00f6rper.'], ['beide haben eine Spitze', 'Pyramide und Kegel haben eine Spitze.'], ['beide haben eine Mantellinie', 'Die Mantellinie geh\u00f6rt zum Kegel.']],
    h: 'Grundfl\u00e4che mal H\u00f6he.', z: T`$V = Gh$`},
  {f: 'Wie gross ist die gew\u00f6lbte Fl\u00e4che einer Kugelkappe der H\u00f6he h?', ok: [T`$2\pi r h$`, 'Genau so gross wie der Zylindermantel derselben H\u00f6he.'],
    falsch: [[T`$\pi r h$`, T`Faktor 2 fehlt.`], [T`$4\pi r^2$`, 'Das ist die ganze Kugel.'], [T`$\pi h^2$`, 'Das ist keine Kappenformel.']],
    h: 'Archimedes: Kugel und Zylinder.', z: T`$2\pi r h$`}
];
const RABEG = [
  {f: 'Was ergibt das Vektorprodukt zweier Vektoren?', ok: ['einen Vektor senkrecht zu beiden', T`Seine L\u00e4nge ist die Fl\u00e4che des Parallelogramms.`],
    falsch: [['eine Zahl', 'Das ist das Skalarprodukt.'], ['einen Vektor parallel zum ersten', 'Er steht senkrecht.'], ['den Winkel zwischen den Vektoren', 'Den Winkel rechnet man mit dem Skalarprodukt.']],
    h: T`$\vec a \times \vec b \perp \vec a$ und $\perp \vec b$.`, z: 'senkrecht'},
  {f: 'Was heisst windschief?', ok: ['zwei Geraden, nicht parallel und ohne Schnittpunkt', 'Das gibt es nur im Raum, nicht in der Ebene.'],
    falsch: [['zwei parallele Geraden', 'Parallel ist eine eigene Lage.'], ['zwei Geraden, die sich unter einem schiefen Winkel schneiden', 'Windschiefe schneiden sich nicht.'], ['eine Gerade, die die Ebene schief trifft', 'Windschief betrifft zwei Geraden.']],
    h: 'Richtungen verschieden, kein gemeinsamer Punkt.', z: 'nur im Raum'},
  {f: T`Was liest du aus $2x - y + 3z = 6$ direkt ab?`, ok: [T`den Normalenvektor $(2\,;\,-1\,;\,3)$`, 'Die Koeffizienten von x, y und z.'],
    falsch: [[T`den Richtungsvektor $(2\,;\,-1\,;\,3)$`, 'Die Koeffizienten stehen senkrecht auf der Ebene.'], [T`den Punkt $(2\,;\,-1\,;\,3)$`, T`Einsetzen gibt $4 + 1 + 9 = 14 \ne 6$.`], ['den Abstand 6 zum Ursprung', T`Dazu durch $\lvert\vec n\rvert$ teilen.`]],
    h: 'Koordinatenform: Koeffizienten bilden den Normalenvektor.', z: T`$\vec n$`},
  {f: 'Wie viele Punkte legen eine Ebene fest?', ok: ['drei, nicht auf einer Geraden', 'Zwei Richtungen von einem Aufpunkt aus.'],
    falsch: [['zwei', 'Durch zwei Punkte geht nur eine Gerade sicher.'], ['vier', 'Drei reichen.'], ['drei beliebige Punkte im Raum', 'Liegen sie auf einer Geraden, gibt es unendlich viele Ebenen.']],
    h: 'Aufpunkt und zwei Richtungen.', z: 'drei Punkte'},
  {f: 'Warum nimmt man beim Winkel zwischen Gerade und Ebene den Sinus?', ok: [T`weil $\vec n$ senkrecht auf der Ebene steht`, T`Der Winkel zu $\vec n$ ist $90^\circ - \varphi$, und $\cos(90^\circ - \varphi) = \sin\varphi$.`],
    falsch: [['weil der Kosinus nur in der Ebene gilt', 'Der Kosinus gilt auch im Raum.'], ['weil die Gerade k\u00fcrzer ist', 'Die L\u00e4nge spielt keine Rolle.'], ['das ist nur eine Konvention', 'Es folgt aus dem rechten Winkel.']],
    h: 'Normalenvektor statt Ebene.', z: T`$90^\circ - \varphi$`}
];
GEN.ae_begriff = () => ausListe('aehnl', AEBEG);
GEN.kd_begriff = () => ausListe('koerper2', KDBEG);
GEN.ra_begriff = () => ausListe('raum', RABEG);
RF.aehnl = [
  [T`Strecken in den Strahlens\u00e4tzen misst man ab dem Scheitel.`, true, T`Der erste Satz erlaubt auch Abschnitte, der zweite braucht $SA$ und $SA'$.`],
  [T`Im rechtwinkligen Dreieck gilt $h^2 = p\,q$.`, true, 'H\u00f6hensatz.'],
  ['Alle Rechtecke sind zueinander \u00e4hnlich.', false, 'Das Seitenverh\u00e4ltnis kann verschieden sein.'],
  ['Der Peripheriewinkel \u00fcber dem Durchmesser ist ein rechter Winkel.', true, T`Satz des Thales: halber Zentriwinkel $180^\circ$.`],
  [T`Das regul\u00e4re Sechseck mit Seite $s$ hat den Umkreisradius $s$.`, true, 'Es besteht aus sechs gleichseitigen Dreiecken.'],
  [T`Ein Kreisring mit $R$ und $r$ hat die Fl\u00e4che $\pi(R - r)^2$.`, false, T`$\pi(R^2 - r^2)$.`]
];
RF.koerper2 = [
  [T`Kegel: $M = \pi r s$ mit der Mantellinie $s$.`, true, 'Abgewickelt ist der Mantel ein Kreissektor.'],
  ['Eine Pyramide hat ein Drittel des Volumens des Prismas mit gleicher Grundfl\u00e4che und H\u00f6he.', true, T`$V = \frac13 Gh$.`],
  [T`Ein Kegelstumpf hat $V = \frac{\pi h}{3}(R^2 + r^2)$.`, false, T`Es fehlt $Rr$: $\frac{\pi h}{3}(R^2 + Rr + r^2)$.`],
  ['Doppelter Radius gibt bei der Kugel das doppelte Volumen.', false, T`Volumen $\sim r^3$: achtmal.`],
  [T`Die Halbkugel hat das Volumen $\frac23 \pi r^3$.`, true, T`Die H\u00e4lfte von $\frac43 \pi r^3$.`],
  [T`Bei der quadratischen Pyramide ist die Seitenh\u00f6he $h_s = \sqrt{h^2 + \left(\frac a2\right)^2}$.`, true, 'Pythagoras im Schnitt durch die Mitte.']
];
RF.raum = [
  [T`$\vec a \times \vec b = \vec b \times \vec a$.`, false, T`Die Reihenfolge dreht das Vorzeichen.`],
  ['Zwei Geraden mit verschiedenen Richtungen schneiden sich im Raum immer.', false, 'Sie k\u00f6nnen windschief sein.'],
  [T`Die Ebene $x + y + z = 3$ geht durch $(1\,;\,1\,;\,1)$.`, true, T`$1 + 1 + 1 = 3$.`],
  [T`Ist $\vec n \cdot \vec v = 0$, ist die Gerade parallel zur Ebene oder liegt in ihr.`, true, T`Die Richtung steht senkrecht zu $\vec n$.`],
  [T`Der Abstand eines Punkts zur Ebene $ax + by + cz = d$ ist $\lvert a q_x + b q_y + c q_z - d\rvert$.`, false, T`Noch durch $\sqrt{a^2 + b^2 + c^2}$ teilen.`],
  [T`$\lvert\vec a \times \vec b\rvert$ ist die Fl\u00e4che des Parallelogramms aus $\vec a$ und $\vec b$.`, true, T`$\lvert\vec a\rvert\,\lvert\vec b\rvert\sin\varphi$.`]
];
GEN.rf_aehnl = () => rf('aehnl');
GEN.rf_koerper2 = () => rf('koerper2');
GEN.rf_raum = () => rf('raum');
GEN.kette_aehnl = () => kette('aehnl', 'Vom Schatten zum Vieleck', 'Strahlensatz, H\u00f6he im Dreieck, Kreissegment, Sechseck.', [GEN.ae_strahl(), GEN.ae_hoehe(), GEN.ae_segment(), GEN.ae_vieleck()]);
GEN.kette_koerper2 = () => kette('koerper2', 'K\u00f6rper berechnen', 'Kegel, Pyramide, Stumpf, Kappe.', [GEN.kd_kegel(), GEN.kd_pyr(), GEN.kd_stumpf(), GEN.kd_kappe()]);
GEN.kette_raum = () => kette('raum', 'Ebene und Gerade', 'Ebene aus drei Punkten, Schnittpunkt, Abstand, Winkel.', [GEN.ra_ebene(), GEN.ra_schnitt(), GEN.ra_abstand(), GEN.ra_winkel()]);

// ---------- Erg\u00e4nzungen nach dem Lehrplan der Berufsmatura (Themen 1, 3 bis 6, 8, 11 und 20) ----------
const mem = (pts, g) => pts.map(x => (g(x) ? 1 : 0));
const LM = xs => T`$L = \{${xs.map(x => zn(x)).join(T`,\,`)}\}$`;
const lmO = (xs, warum) => { const s = xs.slice().sort((p, q) => p - q); return {text: s.length ? LM(s) : 'keine L\u00f6sung', wert: s.map(r6), warum}; };
const zahlO = (x, warum, e = '') => ({text: M(zahl(x) + (e ? T`\,\mathrm{${e}}` : '')), wert: r6(x), warum});
const linT = (n, vs = ['x', 'y', 'z']) => { let s = ''; vs.forEach((v, i) => { const c = n[i]; if (!c) return; s += (s ? (c < 0 ? ' - ' : ' + ') : (c < 0 ? '-' : '')) + (Math.abs(c) === 1 ? '' : zahl(Math.abs(c))) + v; }); return s || '0'; };

// 1: Intervalle und Toleranzen
const interv = (l, lo, h, ho) => ({text: T`$${lo ? '[' : '('}${l},\,${h}${ho ? ']' : ')'}$`, g: x => (lo ? x >= l : x > l) && (ho ? x <= h : x < h)});
B.tintervall = ({a, b, c, d, r, op}) => { // A von a bis c, B von b bis d mit a < b < c < d; r: geh\u00f6ren die vier R\u00e4nder dazu?
  const A = interv(a, r[0], c, r[1]), C = interv(b, r[2], d, r[3]);
  const pts = [a - 1, a, (a + b) / 2, b, (b + c) / 2, c, (c + d) / 2, d, d + 1];
  const E = {
    cup: [interv(a, r[0], d, r[3]), T`A \cup B`, 'alles, was in mindestens einer der beiden Mengen liegt'],
    cap: [interv(b, r[2], c, r[1]), T`A \cap B`, 'nur, was in beiden Mengen liegt'],
    ohne: [interv(a, r[0], b, !r[2]), T`A \setminus B`, 'alles aus $A$, was nicht in $B$ liegt'],
    um: [interv(c, !r[1], d, r[3]), T`B \setminus A`, 'alles aus $B$, was nicht in $A$ liegt']
  };
  const o = (m, warum) => ({text: m.text, wert: mem(pts, m.g), warum});
  const rand = {cup: interv(a, !r[0], d, r[3]), cap: interv(b, r[2], c, !r[1]), ohne: interv(a, r[0], b, r[2]), um: interv(c, r[1], d, r[3])}[op];
  const randW = {cup: T`Rand $${a}$ pr\u00fcfen: Er geh\u00f6rt ${r[0] ? '' : 'nicht '}zu $A$.`, cap: T`Rand $${c}$ pr\u00fcfen: Er geh\u00f6rt ${r[1] ? '' : 'nicht '}zu $A$.`,
    ohne: T`Rand $${b}$ pr\u00fcfen: Er geh\u00f6rt ${r[2] ? '' : 'nicht '}zu $B$, also ${r[2] ? 'nicht ' : ''}zu $A \setminus B$.`, um: T`Rand $${c}$ pr\u00fcfen: Er geh\u00f6rt ${r[1] ? '' : 'nicht '}zu $A$, also ${r[1] ? 'nicht ' : ''}zu $B \setminus A$.`}[op];
  const pA = `(${a}) ${r[0] ? '<=' : '<'} x ${r[1] ? '<=' : '<'} (${c})`, pB = `(${b}) ${r[2] ? '<=' : '<'} x ${r[3] ? '<=' : '<'} (${d})`;
  const f = {cup: `(${pA}) or (${pB})`, cap: `(${pA}) and (${pB})`, ohne: `(${pA}) and not (${pB})`, um: `(${pB}) and not (${pA})`}[op];
  return sc('terme', {frage: T`Gegeben sind $A = ${A.text.slice(1, -1)}$ und $B = ${C.text.slice(1, -1)}$. Was ist $${E[op][1]}$?`,
    ok: o(E[op][0], T`$${E[op][1]}$ heisst: ${E[op][2]}.`),
    falsch: [o(rand, randW), ...Object.keys(E).filter(k => k !== op).map(k => o(E[k][0], T`Das ist $${E[k][1]}$: ${E[k][2]}.`))],
    hinweis: T`$\cup$ heisst \u00aboder\u00bb, $\cap$ heisst \u00abund\u00bb, $\setminus$ heisst \u00abohne\u00bb. Eine eckige Klammer nimmt den Rand mit, eine runde nicht.`,
    zw: T`Gesucht: ${E[op][2]}`,
    weg: ['Beide Intervalle auf derselben Zahlengeraden zeichnen.', T`${E[op][2][0].toUpperCase() + E[op][2].slice(1)}: ${E[op][0].text}.`],
    chk: {orakel: 'menge', f, pts}, min: 1});
};
GEN.t_intervall = () => { const a = rnd(-6, 0), b = a + rnd(1, 4), c = b + rnd(1, 4), d = c + rnd(1, 4); return B.tintervall({a, b, c, d, r: [0, 0, 0, 0].map(() => zufall() < 0.5), op: pick(['cup', 'cap', 'ohne', 'um'])}); };

B.ttoleranz = ({N: S0, p, e}) => {
  const d = S0 * p / 100, gT = (m, r, rel = T`\le`) => T`\lvert x - ${zahl(m)}\rvert ${rel} ${zahl(r)}`;
  const pts = [-S0, 0, S0 - 1.1 * d, S0 - 0.9 * d, S0, S0 + 0.9 * d, S0 + 1.1 * d, S0 + (p + d) / 2, 2 * S0];
  const o = (t, g, warum) => ({text: M(t), wert: mem(pts, g), warum});
  return sc('terme', {frage: T`Ein Wert soll $${zahl(S0)}\,\mathrm{${e}}$ betragen und darf um $${p}\,\%$ abweichen. Welche Bedingung beschreibt die erlaubten Werte $x$ (in $\mathrm{${e}}$)?`,
    ok: o(gT(S0, d), x => Math.abs(x - S0) <= d, T`Der Abstand zum Sollwert darf h\u00f6chstens $${zahl(d)}$ sein.`),
    falsch: [o(gT(d, S0), x => Math.abs(x - d) <= S0, 'Sollwert und Abweichung sind vertauscht.'), o(T`\lvert x\rvert \le ${zahl(S0 + d)}`, x => Math.abs(x) <= S0 + d, 'Das ist der Abstand zur Null: Auch viel zu kleine Werte w\u00e4ren erlaubt.'),
      o(gT(S0, p), x => Math.abs(x - S0) <= p, T`$${p}$ sind Prozent. Die Abweichung ist $${p}\,\%$ von $${zahl(S0)}$, also $${zahl(d)}$.`),
      o(gT(S0, d, T`\ge`), x => Math.abs(x - S0) >= d, 'Das sind die verbotenen Werte.')],
    hinweis: T`$\lvert x - x_0\rvert$ ist der Abstand zum Sollwert $x_0$.`, zw: T`$${p}\,\%$ von $${zahl(S0)}$ sind $${zahl(d)}$`,
    weg: [T`Gr\u00f6sste Abweichung: $${zahl(S0)} \cdot ${zahl(p / 100)} = ${zahl(d)}$.`, T`Also $${gT(S0, d)}$, das heisst $${zahl(S0 - d)} \le x \le ${zahl(S0 + d)}$.`],
    chk: {orakel: 'menge', f: `${S0}*(1-${p}/100) <= x <= ${S0}*(1+${p}/100)`, pts}, min: 1});
};
GEN.t_toleranz = () => { const [n, e] = pick([[230, 'V'], [400, 'V'], [470, T`\Omega`], [50, 'Hz'], [100, 'mm'], [24, 'V'], [330, T`\Omega`], [12, 'V'], [600, 'mm']]), p = pick([1, 2, 5, 10, 20]); return B.ttoleranz({N: n, p, e}); };

// 3: Parameter, Substitution, verschiedene Basen, Logarithmen mit Probe
B.gparam = ({c, b, d}) => {
  const o = (k, warum) => ({text: M('k = ' + zahl(k)), wert: [r6(k)], warum}), r = d - b;
  const links = 'kx' + (b < 0 ? ' - ' : ' + ') + Math.abs(b), rechts = tex(add(mul(c, X), d));
  return sc('glg', {frage: T`F\u00fcr welches $k$ hat die Gleichung $${links} = ${rechts}$ keine L\u00f6sung?`,
    ok: o(c, T`Dann f\u00e4llt $x$ weg und es bleibt $${b} = ${d}$: nie wahr.`),
    falsch: [o(-c, T`Beim Sammeln entsteht $(k ${c < 0 ? '+' : '-'} ${Math.abs(c)})\,x$. Der Faktor ist null bei $k = ${c}$.`), o(0, T`Mit $k = 0$ bleibt $${b} = ${rechts}$, das hat eine L\u00f6sung.`),
      o(r, T`$${r}$ ist die rechte Seite nach dem Sammeln, nicht der Faktor vor $x$.`), {text: 'f\u00fcr kein $k$', wert: [], warum: T`Bei $k = ${c}$ bleibt $${b} = ${d}$ \u00fcbrig.`}],
    hinweis: T`Alle Glieder mit $x$ auf eine Seite, $x$ ausklammern. Wann ist der Faktor null?`, zw: T`$(k ${c < 0 ? '+' : '-'} ${Math.abs(c)})\,x = ${r}$`,
    weg: [T`$(k ${c < 0 ? '+' : '-'} ${Math.abs(c)})\,x = ${r}$.`, T`F\u00fcr $k = ${c}$ steht $0 = ${r}$: keine L\u00f6sung. F\u00fcr jedes andere $k$ darf man teilen.`],
    chk: {orakel: 'param_leer', c, b, d}, min: 2});
};
GEN.g_param = () => { const c = pick([-5, -4, -3, -2, 2, 3, 4, 5]), b = rnd(-6, 6), d = rnd(-6, 6); if (!b || !d || b === d) return null; return B.gparam({c, b, d}); };

const ANZL = {2: 'zwei verschiedene reelle L\u00f6sungen', 1: 'genau eine reelle L\u00f6sung', 0: 'keine reelle L\u00f6sung'};
B.gdiskr = ({h, soll}) => {
  const p = 2 * h, K = h * h, D = 4 * K, pts = [-K, K - 2, K - 0.5, K, K + 0.5, K + 2, D - 1, D, D + 1].filter((x, i, a) => a.indexOf(x) === i);
  const g = {2: x => x < K, 1: x => x === K, 0: x => x > K}, t = {2: '<', 1: '=', 0: '>'};
  const o = (z, w, warum) => ({text: M('k ' + t[z] + ' ' + w), wert: mem(pts, w === K ? g[z] : x => (z === 2 ? x < w : z === 1 ? x === w : x > w)), warum});
  return sc('glg', {frage: T`F\u00fcr welche $k$ hat $${tex(add(pw(X, 2), mul(p, X)))} + k = 0$ ${ANZL[soll]}?`,
    ok: o(soll, K, T`$D = ${D} - 4k$: ${soll === 2 ? 'positiv' : soll === 1 ? 'null' : 'negativ'} f\u00fcr $k ${t[soll]} ${K}$.`),
    falsch: [...[0, 1, 2].filter(z => z !== soll).map(z => o(z, K, T`Dann ist $D ${z === 2 ? '>' : z === 1 ? '=' : '<'} 0$: ${ANZL[z]}.`)), o(soll, D, T`In $D = b^2 - 4ac$ steht $4k$, nicht $k$.`)],
    hinweis: T`Diskriminante $D = b^2 - 4ac$ aufschreiben und mit null vergleichen.`, zw: T`$D = ${D} - 4k$`,
    weg: [T`$D = ${pz(p)}^2 - 4 \cdot 1 \cdot k = ${D} - 4k$.`, T`${ANZL[soll][0].toUpperCase() + ANZL[soll].slice(1)}: $D ${soll === 2 ? '>' : soll === 1 ? '=' : '<'} 0$, also $k ${t[soll]} ${K}$.`],
    chk: {orakel: 'param_diskr', p, soll, pts}, min: 2});
};
GEN.g_diskr = () => B.gdiskr({h: pick([-5, -4, -3, -2, 2, 3, 4, 5]), soll: pick([0, 1, 2])});

B.gsubst = (art, {m, n}) => {
  if (art === 'bi4' || art === 'bi2') { // x^4 + p x^2 + q mit z = m^2 und z = n^2 oder z = -n
    const z1 = m * m, z2 = art === 'bi4' ? n * n : -n, p = -(z1 + z2), q = z1 * z2, f = poly([q, 0, p, 0, 1]);
    return sc('glg', {frage: T`L\u00f6se die Gleichung: $${tex(f)} = 0$`,
      ok: art === 'bi4' ? lmO([m, -m, n, -n], 'Beide $z$ sind positiv, jedes gibt zwei L\u00f6sungen.') : lmO([m, -m], T`Nur $z = ${z1}$ gibt L\u00f6sungen, $x^2 = ${z2}$ hat keine reelle.`),
      falsch: [lmO([z1, z2], T`Das sind die Werte von $z = x^2$. Gesucht ist $x$.`), art === 'bi4' ? lmO([m, n], T`Auch die negativen Zahlen z\u00e4hlen: $x^2 = ${z1}$ hat $x = \pm ${m}$.`) : lmO([m], T`$x^2 = ${z1}$ hat zwei L\u00f6sungen, $\pm ${m}$.`),
        art === 'bi4' ? lmO([m, -m], T`Auch $z = ${z2}$ ist positiv und gibt zwei L\u00f6sungen.`) : lmO([z1], T`Von $z$ noch zu $x$ zur\u00fcckrechnen.`), lmO([], T`$z = ${z1}$ ist positiv, also gibt es L\u00f6sungen.`)],
      hinweis: T`Setze $z = x^2$: Das gibt eine quadratische Gleichung in $z$.`, zw: T`$z_1 = ${z1}$, $z_2 = ${z2}$`,
      weg: [T`$z = x^2$: $${tex(poly([q, p, 1], 'z'))} = 0$ mit $z_1 = ${z1}$ und $z_2 = ${z2}$.`, art === 'bi4' ? T`$x^2 = ${z1}$ gibt $x = \pm ${m}$, $x^2 = ${z2}$ gibt $x = \pm ${n}$.` : T`$x^2 = ${z1}$ gibt $x = \pm ${m}$, $x^2 = ${z2}$ geht nicht.`],
      chk: {orakel: 'loesungen', f: py(f), lo: -40, hi: 40}, min: 3});
  }
  if (art === 'wurz') { // x - p sqrt(x) - q mit sqrt(x) = m oder -n
    const p = m - n, q = m * n, pT = Math.abs(p) === 1 ? '' : Math.abs(p);
    return sc('glg', {frage: T`L\u00f6se die Gleichung: $x ${p < 0 ? '+' : '-'} ${pT}\sqrt x - ${q} = 0$`,
      ok: lmO([m * m], T`$\sqrt x = ${m}$ gibt $x = ${m * m}$, $\sqrt x = ${-n}$ geht nicht.`),
      falsch: [lmO([m * m, n * n], T`$\sqrt x = ${-n}$ hat keine L\u00f6sung: Eine Wurzel ist nie negativ.`), lmO([m], T`Das ist $z = \sqrt x$. Gesucht ist $x$.`), lmO([m, -n], T`Das sind die Werte von $z = \sqrt x$.`), lmO([], T`$\sqrt x = ${m}$ ist m\u00f6glich.`)],
      hinweis: T`Setze $z = \sqrt x$, dann ist $x = z^2$. Am Schluss die Probe.`, zw: T`$z_1 = ${m}$, $z_2 = ${-n}$`,
      weg: [T`$z = \sqrt x$: $${tex(poly([-q, -p, 1], 'z'))} = 0$ mit $z_1 = ${m}$ und $z_2 = ${-n}$.`, T`Nur $\sqrt x = ${m}$ ist m\u00f6glich: $x = ${m * m}$.`],
      chk: {orakel: 'loesungen', f: `x-(${p})*sqrt(x)-${q}`, lo: 0, hi: 200}, min: 3});
  }
  // e^(2x) + p e^x + q mit e^x = m und e^x = n (exp2) oder e^x = -n (exp1)
  const zwei = art === 'exp2', z2 = zwei ? n : -n, p = -(m + z2), q = m * z2, lnT = k => (k === 1 ? '0' : T`\ln ${k}`);
  const pT = (p < 0 ? ' - ' : ' + ') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + 'e^x', qT = (q < 0 ? ' - ' : ' + ') + Math.abs(q);
  const L = (ts, w, warum) => ({text: ts.map(s => M('x = ' + s)).join(' und '), wert: w, warum}), so = xs => xs.map(r6).sort((a, b) => a - b);
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $e^{2x}${pT}${qT} = 0$`,
    ok: zwei ? L([lnT(m), lnT(n)], so([Math.log(m), Math.log(n)]), 'Beide $z$ sind positiv, jedes gibt eine L\u00f6sung.') : L([lnT(m)], so([Math.log(m)]), T`$e^x = ${-n}$ hat keine L\u00f6sung, $e^x$ ist immer positiv.`),
    falsch: [zwei ? L([m, n], so([m, n]), T`Das sind die Werte von $z = e^x$. Gesucht ist $x$.`) : L([lnT(m), T`-${lnT(n)}`], so([Math.log(m), -Math.log(n)]), T`$e^x = ${-n}$ ist unm\u00f6glich, der Logarithmus einer negativen Zahl ist nicht definiert.`),
      zwei ? L([lnT(m)], so([Math.log(m)]), T`Auch $e^x = ${n}$ hat eine L\u00f6sung.`) : L([m], so([m]), T`Das ist $z = e^x$. Gesucht ist $x$.`), L([T`\ln ${zwei ? m * n : m + n}`], so([Math.log(zwei ? m * n : m + n)]), 'Jedes $z$ einzeln zu $x$ zur\u00fcckrechnen.'),
      {text: 'keine L\u00f6sung', wert: [], warum: T`$e^x = ${m}$ hat eine L\u00f6sung.`}],
    hinweis: T`Setze $z = e^x$, dann ist $e^{2x} = z^2$.`, zw: T`$z_1 = ${m}$, $z_2 = ${z2}$`,
    weg: [T`$z = e^x$: $${tex(poly([q, p, 1], 'z'))} = 0$ mit $z_1 = ${m}$ und $z_2 = ${z2}$.`, zwei ? T`$x = ${lnT(m)}$ oder $x = ${lnT(n)}$.` : T`Nur $e^x = ${m}$ ist m\u00f6glich: $x = ${lnT(m)}$.`],
    chk: {orakel: 'loesungen', f: `exp(2*x)+(${p})*exp(x)+(${q})`, lo: -5, hi: 5}, min: 3});
};
GEN.g_subst = () => {
  const art = pick(['bi4', 'bi2', 'wurz', 'exp2', 'exp1']), m = rnd(art === 'exp1' ? 2 : 1, art.slice(0, 2) === 'bi' ? 4 : 7), n = rnd(art === 'exp1' ? 2 : 1, art === 'bi4' ? 5 : 7);
  if (m === n || (art === 'bi2' && m === 1)) return null;
  return B.gsubst(art, {m, n});
};

B.gbasen = ({a, b, c}) => {
  const la = Math.log(a), lb = Math.log(b), x = c * la / (lb - la), exT = add(X, c), o = (y, warum) => ({text: T`$x \approx ${zahl(y)}$`, wert: [r6(y)], warum});
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $${a}^{${tex(exT)}} = ${b}^x$`,
    ok: o(x, 'Beide Seiten logarithmieren, $x$ ausklammern, teilen.'),
    falsch: [o(c * la / lb, T`Das $x$ auf der linken Seite ist verloren gegangen.`), o(c * a / (b - a), T`Basen sind keine Faktoren: Zuerst logarithmieren.`), o(-x, T`Vorzeichen beim Ausklammern: $x\,(\ln ${b} - \ln ${a})$.`),
      o(c * la / (lb + la), T`$x \ln ${a}$ auf die andere Seite gebracht gibt ein Minus.`)],
    hinweis: T`$\ln$ auf beiden Seiten: Der Exponent wird zum Faktor.`, zw: T`$(${tex(exT)})\ln ${a} = x \ln ${b}$`,
    weg: [T`$(${tex(exT)})\ln ${a} = x\ln ${b}$, also $x\,(\ln ${b} - \ln ${a}) = ${c === 1 ? '' : c === -1 ? '-' : c + T`\,`}\ln ${a}$.`, T`$x = \frac{${zahl(c * la)}}{${zahl(lb - la)}} \approx ${zahl(x)}$.`],
    chk: {orakel: 'loesungen', f: `${a}**(x+(${c}))/${b}**x-1`, lo: -20, hi: 20}, min: 3});
};
GEN.g_basen = () => { const a = pick([2, 3, 4, 5, 7]), b = pick([2, 3, 5, 6, 10]), c = pick([1, 1, 2, 3, -1]); if (a >= b || Math.abs(c * Math.log(a) / Math.log(b / a)) > 15) return null; return B.gbasen({a, b, c}); };

const LOGSUM = [[2, 8, 4], [2, 4, 2], [2, 8, 2], [2, 4, 1], [2, 16, 2], [2, 8, 1], [3, 9, 3], [3, 3, 1], [3, 9, 1], [3, 27, 3], [10, 5, 2], [10, 10, 1], [10, 20, 5], [10, 25, 4], [10, 50, 2]];
B.glogsum = ([b, u, v]) => {
  const d = u - v, P = u * v, n = Math.round(Math.log(P) / Math.log(b)), lgT = b === 10 ? T`\lg` : T`\log_{${b}}`;
  return sc('glg', {frage: T`L\u00f6se die Gleichung: $${lgT} x + ${lgT}(x - ${d}) = ${n}$`,
    ok: lmO([u], T`Nur $x = ${u}$ macht beide Argumente positiv.`),
    falsch: [lmO([-v, u], T`$x = ${-v}$ liegt nicht in der Definitionsmenge $x > ${d}$.`), lmO([(P + d) / 2], 'Eine Summe von Logarithmen ist der Logarithmus des Produkts, nicht der Summe.'),
      lmO([(n + d) / 2], 'Die Logarithmen lassen sich nicht einfach weglassen.'), lmO([], T`Die Probe mit $x = ${u}$ stimmt.`)],
    hinweis: T`Definitionsmenge notieren, dann $\log u + \log v = \log(uv)$.`, zw: T`$x(x - ${d}) = ${b}^{${n}} = ${zahl(P)}$`,
    weg: [T`$x > ${d}$ und $x(x - ${d}) = ${zahl(P)}$.`, T`$${tex(poly([-P, -d, 1]))} = 0$ hat $x = ${u}$ und $x = ${-v}$. Nur $${u}$ ist erlaubt.`],
    chk: {orakel: 'loesungen', f: `log(x)/log(${b})+log(x-${d})/log(${b})-${n}`, lo: d + 1e-6, hi: 200}, min: 3});
};
GEN.g_logsum = () => B.glogsum(pick(LOGSUM));

// 4: Bruchungleichung, Halbebenen, Gebiet
B.lbruch = ({a, b, c, rel}) => { // ((c + 1) x - (c b + a)) / (x - b) rel c, gleichwertig mit (x - a)/(x - b) rel 0
  const lo = Math.min(a, b), hi = Math.max(a, b), gl = rel.length === 2, gr = rel[0] === '>';
  const pts = [lo - 2, lo - 0.5, lo, (lo + hi) / 2, hi, hi + 0.5, hi + 2];
  const dazu = x => gl && x === a, kl = z => (z ? T`\le` : '<'), gz = z => (z ? T`\ge` : '>');
  const innen = (p, q) => ({text: T`$${lo} ${kl(p)} x ${kl(q)} ${hi}$`, g: x => (p ? x >= lo : x > lo) && (q ? x <= hi : x < hi)});
  const aussen = (p, q) => ({text: T`$x ${kl(p)} ${lo}$ oder $x ${gz(q)} ${hi}$`, g: x => (p ? x <= lo : x < lo) || (q ? x >= hi : x > hi)});
  const F1 = gr ? aussen : innen, F2 = gr ? innen : aussen, o = (m, warum) => ({text: m.text, wert: mem(pts, m.g), warum});
  const oben = tex(poly([-(c * b + a), c + 1])), unten = tex(add(X, -b)), kurz = T`\frac{${tex(add(X, -a))}}{${unten}}`;
  return sc('lgs', {frage: T`L\u00f6se die Ungleichung: $\frac{${oben}}{${unten}} ${RELT[rel]} ${c}$`,
    ok: o(F1(dazu(lo), dazu(hi)), T`Vorzeichentabelle: Der Bruch wechselt das Vorzeichen bei $${lo}$ und bei $${hi}$.`),
    falsch: [o(F2(dazu(lo), dazu(hi)), T`Zwischen $${lo}$ und $${hi}$ haben Z\u00e4hler und Nenner verschiedene Vorzeichen: Der Bruch ist dort negativ.`),
      gl ? o(F1(true, true), T`$x = ${b}$ macht den Nenner null und geh\u00f6rt nie dazu.`) : o(F1(lo === a, hi === a), T`Bei $${RELT[rel]}$ geh\u00f6rt die Nullstelle des Z\u00e4hlers nicht dazu.`),
      o({text: T`$x ${RELT[rel]} ${a}$`, g: x => istIn(rel, x, a)}, T`Mit $${unten}$ multipliziert, ohne das Vorzeichen zu kennen.`),
      o(gr ? {text: T`$x > ${hi}$`, g: x => x > hi} : {text: T`$x < ${lo}$`, g: x => x < lo}, 'Alle Bereiche der Vorzeichentabelle pr\u00fcfen.')],
    hinweis: T`Alles auf eine Seite und auf einen Bruchstrich, dann Vorzeichentabelle. Nicht mit $${unten}$ multiplizieren.`, zw: T`$${kurz} ${RELT[rel]} 0$`,
    weg: [c ? T`$\frac{${oben}}{${unten}} - ${c} = ${kurz}$, also $${kurz} ${RELT[rel]} 0$.` : T`Z\u00e4hler null bei $${a}$, Nenner null bei $${b}$.`,
      T`Vorzeichen des Bruchs: plus f\u00fcr $x < ${lo}$, minus dazwischen, plus f\u00fcr $x > ${hi}$. L\u00f6sung: ${F1(dazu(lo), dazu(hi)).text}.`],
    chk: {orakel: 'menge', f: `x != ${b} and ((${c + 1})*x-(${c * b + a}))/(x-(${b})) ${rel} ${c}`, pts}, min: 3});
};
GEN.l_bruch = () => { const a = rnd(-5, 5), b = rnd(-5, 5); if (Math.abs(a - b) < 2) return null; return B.lbruch({a, b, c: pick([0, 0, 1, 2]), rel: pick(['<', '>', '<=', '>='])}); };

B.lpunkt = ({m, q, a, b, s, r1, r2, P}) => { // P: vier Punkte, genau einer erf\u00fcllt beide Ungleichungen
  const g1 = ([x, y]) => istIn(r1, y, m * x + q), g2 = ([x, y]) => istIn(r2, a * x + b * y, s), gut = P.filter(p => g1(p) && g2(p));
  if (gut.length !== 1) return null;
  const e1 = T`y ${RELT[r1]} ${gerT(m, q)}`, e2 = T`${linT([a, b])} ${RELT[r2]} ${s}`, wo = p => M(pkt(p[0], p[1]));
  const warum = p => { const erste = !g1(p), l = erste ? p[1] : a * p[0] + b * p[1], r = erste ? m * p[0] + q : s; return T`${erste ? 'Erste' : 'Zweite'} Ungleichung: $${zahl(l)} ${RELT[erste ? r1 : r2]} ${zahl(r)}$ ist falsch.${l === r ? ' Der Rand geh\u00f6rt hier nicht dazu.' : ''}`; };
  return sc('lgs', {frage: T`Welcher Punkt erf\u00fcllt beide Ungleichungen, $${e1}$ und $${e2}$?`,
    ok: {text: wo(gut[0]), wert: gut[0], warum: T`Eingesetzt: $${zahl(gut[0][1])} ${RELT[r1]} ${zahl(m * gut[0][0] + q)}$ und $${zahl(a * gut[0][0] + b * gut[0][1])} ${RELT[r2]} ${s}$, beides stimmt.`},
    falsch: P.filter(p => p !== gut[0]).map(p => ({text: wo(p), wert: p, warum: warum(p)})),
    hinweis: 'Jeden Punkt in beide Ungleichungen einsetzen. Er muss beide erf\u00fcllen.', zw: T`Rand: $y = ${gerT(m, q)}$ und $${linT([a, b])} = ${s}$`,
    weg: [T`${wo(gut[0])} in die erste: $${zahl(gut[0][1])} ${RELT[r1]} ${zahl(m * gut[0][0] + q)}$, stimmt.`, T`In die zweite: $${zahl(a * gut[0][0] + b * gut[0][1])} ${RELT[r2]} ${s}$, stimmt.`],
    chk: {orakel: 'punkt_in', f: [`y ${r1} (${m})*x+(${q})`, `(${a})*x+(${b})*y ${r2} ${s}`], pts: P}, min: 2});
};
GEN.l_punkt = () => {
  const p = () => [rnd(-3, 5), rnd(-3, 5)], P = [p(), p(), p(), p()];
  if (new Set(P.map(String)).size < 4) return null;
  return B.lpunkt({m: pick([-2, -1, 1, 2, 3]), q: rnd(-3, 3), a: pick([1, 1, 2, 3]), b: pick([1, 1, 2]), s: rnd(2, 8), r1: pick(['<', '>', '<=', '>=']), r2: pick(['<', '<=', '>', '>=']), P});
};

B.lgebiet = ({a1, b1, a2, b2, xs, ys, p, q}) => { // Gerade 1 flacher als Gerade 2, Schnitt in (xs | ys)
  const c1 = a1 * xs + b1 * ys, c2 = a2 * xs + b2 * ys, G = (x, y) => p * x + q * y;
  const E = [[0, 0], [c2 / a2, 0], [xs, ys], [0, c1 / b1]], w = E.map(e => G(...e)), max = Math.max(...w), i = w.indexOf(max);
  if (w.filter(x => x > max - 1).length > 1) return null;
  const o = (x, y, warum) => ({text: T`$G = ${zahl(G(x, y))}$ bei $${pkt(x, y)}$`, wert: [r6(G(x, y)), r6(x), r6(y)], warum});
  const g1 = linT([a1, b1]), g2 = linT([a2, b2]);
  return sc('lgs', {fig: T`Erlaubt sind alle Punkte mit $x \ge 0$, $y \ge 0$, $${g1} \le ${c1}$ und $${g2} \le ${c2}$.`, frage: T`Wo wird $G = ${linT([p, q])}$ am gr\u00f6ssten?`,
    ok: o(...E[i], 'Von allen Ecken gibt diese den gr\u00f6ssten Wert.'),
    falsch: [...E.slice(1).filter(e => e !== E[i]).map(e => o(...e, T`Eine Ecke des Gebiets, aber $${pkt(...E[i])}$ gibt mehr.`)),
      o(c1 / a1, 0, T`Der Punkt verletzt $${g2} \le ${c2}$.`), o(0, c2 / b2, T`Der Punkt verletzt $${g1} \le ${c1}$.`)],
    hinweis: 'Eine lineare Zielgr\u00f6sse ist immer in einer Ecke am gr\u00f6ssten. Ecken ausrechnen, Werte vergleichen.', zw: T`Schnitt der Randgeraden: $${pkt(xs, ys)}$`,
    weg: [T`Ecken: ${E.map(e => M(pkt(...e))).join(', ')}.`, T`Werte von $G$: ${w.map(x => M(zahl(x))).join(', ')}. Am gr\u00f6ssten ist $${zahl(max)}$.`],
    chk: {orakel: 'lp', A: [[a1, b1], [a2, b2]], b: [c1, c2], z: [p, q]}, min: 5, pkt: 2});
};
GEN.l_gebiet = () => {
  const [a1, b1] = pick([[1, 2], [1, 3], [1, 1], [2, 3], [1, 4]]), [a2, b2] = pick([[2, 1], [3, 1], [3, 2], [4, 1], [1, 1]]), xs = rnd(1, 5), ys = rnd(1, 5);
  if (a1 * b2 >= a2 * b1 || (a2 * xs + b2 * ys) % a2 * 2 % a2 || (a1 * xs + b1 * ys) % b1 * 2 % b1) return null;
  return B.lgebiet({a1, b1, a2, b2, xs, ys, p: rnd(1, 5), q: rnd(1, 5)});
};

// 5: Winkel zwischen Geraden, Betragsfunktion, Abschnitte
B.fwinkel = ({m1, m2, q1, q2}) => {
  const w1 = Math.atan(m1) / RAD, w2 = Math.atan(m2) / RAD, d = Math.abs(w1 - w2), s = d > 90 ? 180 - d : d;
  const o = (x, warum) => ({text: M(gr(x)), wert: r6(x), warum});
  return sc('linq', {frage: T`Unter welchem Winkel schneiden sich $y = ${gerT(m1, q1)}$ und $y = ${gerT(m2, q2)}$?`,
    ok: o(s, 'Steigungswinkel subtrahieren, der Schnittwinkel ist h\u00f6chstens ein rechter.'),
    falsch: [o(180 - s, T`Der Schnittwinkel ist der kleinere der beiden Winkel.`), o(Math.atan(Math.abs(m1 - m2)) / RAD, T`Steigungen darf man nicht subtrahieren, nur Winkel.`),
      o(Math.abs(Math.abs(w1) - Math.abs(w2)), 'Vorzeichen der Steigungswinkel beachten.'), o(Math.abs(w1) + Math.abs(w2) > 90 ? 180 - Math.abs(w1) - Math.abs(w2) : Math.abs(w1) + Math.abs(w2), 'Die Winkel subtrahieren, nicht addieren.')],
    hinweis: T`$\tan\alpha = m$ f\u00fcr jede Gerade, dann die Winkel voneinander abziehen.`, zw: T`$\alpha_1 = ${gr(w1)}$, $\alpha_2 = ${gr(w2)}$`,
    weg: [T`$\alpha_1 = \arctan(${zn(m1)}) = ${gr(w1)}$, $\alpha_2 = \arctan(${zn(m2)}) = ${gr(w2)}$.`, T`Differenz $${gr(d)}$${d > 90 ? T`, also $180^\circ - ${gr(d)} = ${gr(s)}$` : ''}.`],
    chk: {orakel: 'winkel_geraden', m1, m2}, min: 2});
};
GEN.f_winkel = () => { const S = [-4, -3, -2, -1, -0.5, 0.5, 1, 2, 3, 4], m1 = pick(S), m2 = pick(S); if (m1 === m2 || Math.abs(m1 * m2 + 1) < 1e-9) return null; return B.fwinkel({m1, m2, q1: rnd(-4, 4), q2: rnd(-4, 4)}); };

const betrT = (a, d, e) => T`${a === 1 ? '' : a === -1 ? '-' : zahl(a)}\lvert ${tex(add(X, -d))}\rvert${e ? (e < 0 ? ' - ' : ' + ') + zahl(Math.abs(e)) : ''}`;
B.fbetrag = (art, {a, d, w}) => {
  const e = -a * w, fT = betrT(a, d, e), f = `(${a})*abs(x-(${d}))+(${e})`;
  if (art === 'null') return sc('linq', {frage: T`Welche Nullstellen hat $y = ${fT}$?`,
    ok: loes([d - w, d + w], T`Der Abstand zu $${d}$ muss $${zahl(w)}$ sein.`),
    falsch: [loes([-d - w, -d + w], T`Die Mitte liegt bei $x = ${d}$, dort wird der Betrag null.`), {text: T`nur $x = ${d + w}$`, wert: [d + w], warum: 'Ein Betrag hat zwei \u00c4ste: Auch links gibt es eine Nullstelle.'},
      loes([d - Math.abs(e), d + Math.abs(e)], T`Zuerst durch $${zahl(Math.abs(a))}$ teilen: $\lvert ${tex(add(X, -d))}\rvert = ${zahl(w)}$.`), {text: 'keine', wert: [], warum: T`$\lvert ${tex(add(X, -d))}\rvert = ${zahl(w)}$ hat zwei L\u00f6sungen.`}],
    hinweis: T`Den Betrag allein stellen. $\lvert x - d\rvert = w$ heisst $x = d \pm w$.`, zw: T`$\lvert ${tex(add(X, -d))}\rvert = ${zahl(w)}$`,
    weg: [T`$${fT} = 0$ gibt $\lvert ${tex(add(X, -d))}\rvert = ${zahl(w)}$.`, T`$x = ${d} \pm ${zahl(w)}$: $x_1 = ${d - w}$ und $x_2 = ${d + w}$.`],
    chk: {orakel: 'loesungen', f, lo: -40, hi: 40}, min: 2});
  if (art === 'spitze') {
    const o = (x, y, warum) => ({text: M(pkt(x, y)), wert: [r6(x), r6(y)], warum});
    return sc('linq', {frage: T`Wo liegt die Spitze von $y = ${fT}$?`,
      ok: o(d, e, T`Der Betrag ist null bei $x = ${d}$, dort bleibt $y = ${zahl(e)}$.`),
      falsch: [o(-d, e, T`In $x - d$ steht $d$ mit Minus: Vorzeichen pr\u00fcfen.`), o(a, e, T`$${zahl(a)}$ ist die Steigung des rechten Astes, nicht die Stelle.`), o(d, -e, T`Vorzeichen: Der Summand verschiebt um $${zahl(e)}$.`), o(d, 0, T`Nur der Betrag ist dort null, der Summand $${zahl(e)}$ bleibt.`)],
      hinweis: T`$y = a\,\lvert x - d\rvert + e$ hat die Spitze $(d\,|\,e)$.`, zw: T`Betrag null bei $x = ${d}$`,
      weg: [T`$${tex(add(X, -d))} = 0$ gibt $x = ${d}$.`, T`Dort ist $y = ${zahl(e)}$. Die Spitze zeigt nach ${a > 0 ? 'unten' : 'oben'}.`],
      chk: {orakel: 'scheitel', f, max: a < 0, lo: d - 20, hi: d + 20}, min: 1});
  }
  const pts = [d - 0.5, d - 2, d - 3.5], g = (m, q) => ({text: M('y = ' + gerT(m, q)), wert: pts.map(x => r6(m * x + q))}), o = (m, q, warum) => Object.assign(g(m, q), {warum});
  return sc('linq', {frage: T`Welche Formel ohne Betrag gilt f\u00fcr $y = ${fT}$ im Bereich $x < ${d}$?`,
    ok: o(-a, a * d + e, T`Links von $${d}$ ist $${tex(add(X, -d))}$ negativ, der Betrag dreht das Vorzeichen.`),
    falsch: [o(a, -a * d + e, T`Das ist der rechte Ast, f\u00fcr $x \ge ${d}$.`), o(-a, -a * d + e, T`Das Minus gilt f\u00fcr die ganze Klammer: $-(${tex(add(X, -d))}) = ${tex(add(mul(-1, X), d))}$.`), o(-a, a * d - e, T`Der Summand $${zahl(e)}$ steht nicht im Betrag und beh\u00e4lt sein Vorzeichen.`), o(a, a * d + e, T`Auch der Faktor vor $x$ wechselt das Vorzeichen.`)],
    hinweis: T`F\u00fcr $x < ${d}$ ist $\lvert ${tex(add(X, -d))}\rvert = -(${tex(add(X, -d))})$.`, zw: T`$\lvert ${tex(add(X, -d))}\rvert = ${tex(add(mul(-1, X), d))}$`,
    weg: [T`$y = ${pz(a)} \cdot (${tex(add(mul(-1, X), d))})${e ? (e < 0 ? ' - ' : ' + ') + zahl(Math.abs(e)) : ''}$.`, T`$y = ${gerT(-a, a * d + e)}$.`],
    chk: {orakel: 'werte', f, pts}, min: 2});
};
GEN.f_betrag = () => { const d = rnd(-5, 5); if (!d) return null; return B.fbetrag(pick(['null', 'spitze', 'ast']), {a: pick([-3, -2, -1, 1, 2, 3]), d, w: rnd(1, 5)}); };

B.fstueck = ({m, q, r, s, c, x0}) => {
  const li = m * x0 + q, re = r * x0 * x0 + s, wahl = x0 < c ? li : re, andere = x0 < c ? re : li;
  const o = (x, warum) => zahlO(x, warum), lT = gerT(m, q), rT = tex(poly([s, 0, r]));
  return sc('linq', {frage: T`$f(x) = \begin{cases} ${lT} & \text{f\u00fcr } x < ${c} \\ ${rT} & \text{f\u00fcr } x \ge ${c} \end{cases}$ Wie gross ist $f(${x0})$?`,
    ok: o(wahl, T`$${x0} ${x0 < c ? '<' : T`\ge`} ${c}$: Es gilt die ${x0 < c ? 'erste' : 'zweite'} Formel.`),
    falsch: [o(andere, T`Das ist die ${x0 < c ? 'zweite' : 'erste'} Formel. Zuerst pr\u00fcfen, in welchem Bereich $${x0}$ liegt.`), o(li + re, 'An jeder Stelle gilt genau eine Formel, man addiert sie nicht.'),
      {text: 'nicht definiert', wert: 'nicht', warum: T`$${x0}$ geh\u00f6rt zu genau einem Bereich.`}, o(x0 < c ? -wahl : r * x0 + s, x0 < c ? 'Vorzeichen beim Einsetzen.' : T`$x$ wird quadriert.`), o(wahl + 1, 'Nochmals einsetzen und ausrechnen.')],
    hinweis: T`Zuerst den Bereich bestimmen, dann nur dessen Formel verwenden.`, zw: T`$${x0} ${x0 < c ? '<' : T`\ge`} ${c}$`,
    weg: [T`$${x0} ${x0 < c ? '<' : T`\ge`} ${c}$, also gilt $f(x) = ${x0 < c ? lT : rT}$.`, T`$f(${x0}) = ${zahl(wahl)}$.`],
    chk: {orakel: 'wert', f: `((${m})*(${x0})+(${q}) if (${x0})<(${c}) else (${r})*(${x0})**2+(${s}))`}, min: 1});
};
GEN.f_stueck = () => { const c = rnd(-2, 3), x0 = c + pick([0, 0, -1, 1, -2]), m = pick([-3, -2, 2, 3]), q = rnd(-4, 5), r = pick([1, -1, 2]), s = rnd(-3, 4); if (m * x0 + q === r * x0 * x0 + s) return null; return B.fstueck({m, q, r, s, c, x0}); };

// 6: Gebrochenrationale Funktionen, Messwerte
B.erational = (art, p) => {
  if (art === 'pol') { // (A x + B0) / (C x + D) mit Nullstelle n, Pol p.p, Asymptote p.y
    const {C, y, n} = p, A = y * C, zT = tex(poly([-A * n, A])), nT = tex(poly([-C * p.p, C]));
    const o = (a, b, warum) => ({text: T`Pol bei $x = ${zn(a)}$, Asymptote $y = ${zn(b)}$`, wert: [r6(a), r6(b)], warum});
    return sc('expfn', {frage: T`Wo hat $f(x) = \frac{${zT}}{${nT}}$ einen Pol, und wie heisst die waagrechte Asymptote?`,
      ok: o(p.p, y, 'Pol aus dem Nenner, Asymptote aus den Zahlen vor den h\u00f6chsten Potenzen.'),
      falsch: [o(-p.p, y, T`Vorzeichen: $${nT} = 0$ gibt $x = ${p.p}$.`), o(p.p, 0, T`$y = 0$ gilt nur, wenn der Z\u00e4hler den kleineren Grad hat.`), o(n, y, T`$x = ${zn(n)}$ ist die Nullstelle, dort wird der Z\u00e4hler null.`), o(p.p, A * n / (C * p.p), T`Das ist $f(0)$, nicht der Verlauf weit aussen.`)],
      hinweis: T`Nenner null gibt den Pol. F\u00fcr grosse $\lvert x\rvert$ z\u00e4hlen nur die h\u00f6chsten Potenzen.`, zw: T`$${nT} = 0$ bei $x = ${p.p}$`,
      weg: [T`$${nT} = 0$ gibt $x = ${p.p}$; der Z\u00e4hler ist dort $${zahl(A * p.p - A * n)} \ne 0$.`, T`Gleicher Grad: $y = \frac{${A}}{${C}} = ${y}$.`],
      chk: {orakel: 'rational', Z: [A, -A * n], N: [C, -C * p.p]}, min: 2});
  }
  if (art === 'loch') { // (x - r)(x - s) / (x - r)
    const {r, s} = p, zT = tex(poly([r * s, -(r + s), 1])), nT = tex(add(X, -r));
    const o = (w, t, warum) => ({text: t, wert: w, warum});
    return sc('expfn', {frage: T`Was passiert bei $f(x) = \frac{${zT}}{${nT}}$ an der Stelle $x = ${r}$?`,
      ok: o(['loch', r, r - s], T`ein Loch bei $${pkt(r, r - s)}$`, T`Gek\u00fcrzt ist $f(x) = ${tex(add(X, -s))}$, nur $x = ${r}$ fehlt.`),
      falsch: [o(['pol', r, 0], 'ein Pol', 'Auch der Z\u00e4hler wird null. Nach dem K\u00fcrzen bleibt kein Nenner.'), o(['loch', r, 0], T`ein Loch bei $${pkt(r, 0)}$`, T`Die H\u00f6he kommt aus der gek\u00fcrzten Form: $${r} ${s < 0 ? '+' : '-'} ${Math.abs(s)} = ${r - s}$.`),
        o(['null', r, 0], 'eine Nullstelle', T`An dieser Stelle ist die Funktion nicht definiert. Die Nullstelle ist $x = ${s}$.`), o(['loch', r, r + s], T`ein Loch bei $${pkt(r, r + s)}$`, T`Vorzeichen: Gek\u00fcrzt bleibt $${tex(add(X, -s))}$.`)],
      hinweis: 'Z\u00e4hler faktorisieren und k\u00fcrzen, dann entscheiden: L\u00fccke oder Pol.', zw: T`$${zT} = (${tex(add(X, -r))})(${tex(add(X, -s))})$`,
      weg: [T`$\frac{(${tex(add(X, -r))})(${tex(add(X, -s))})}{${nT}} = ${tex(add(X, -s))}$ f\u00fcr $x \ne ${r}$.`, T`Bei $x = ${r}$ fehlt der Punkt mit der H\u00f6he $${r - s}$.`],
      chk: {orakel: 'stelle', Z: [1, -(r + s), r * s], N: [1, -r], x0: r}, min: 2});
  }
  const {b, c, r} = p, R = c + r * (b + r), zT = tex(poly([c, b, 1])), nT = tex(add(X, -r)); // (x^2 + b x + c) / (x - r)
  const o = (m, q, warum) => ({text: M('y = ' + (m ? gerT(m, q) : zahl(q))), wert: [m, r6(q)], warum});
  return sc('expfn', {frage: T`Wie heisst die schiefe Asymptote von $f(x) = \frac{${zT}}{${nT}}$?`,
    ok: o(1, b + r, 'Polynomdivision, der Rest verschwindet weit aussen.'),
    falsch: [o(1, b, T`Nur gliedweise durch $x$ geteilt. Die Division ber\u00fccksichtigt auch das $${zahl(-r)}$ im Nenner.`), o(1, b - r, T`Vorzeichen bei der Division: $${b} + ${pz(r)}$.`), o(1, 0, 'Das ist nur der erste Schritt der Division.'), o(0, R, 'Das ist der Rest der Division.')],
    hinweis: T`Polynomdivision: Der Teil ohne Bruch ist die Asymptote.`, zw: T`$f(x) = ${tex(add(X, b + r))} + \frac{${R}}{${nT}}$`,
    weg: [T`$${zT} = (${nT})(${tex(add(X, b + r))}) ${R < 0 ? '-' : '+'} ${Math.abs(R)}$.`, T`F\u00fcr grosse $\lvert x\rvert$ geht $\frac{${R}}{${nT}}$ gegen null, es bleibt $y = ${tex(add(X, b + r))}$.`],
    chk: {orakel: 'schief', Z: [1, b, c], N: [1, -r]}, min: 3});
};
GEN.e_pol = () => { const q = rnd(-5, 5), n = rnd(-5, 5); if (!q || !n || q === n || q === -n) return null; return B.erational('pol', {p: q, n, C: pick([1, 1, 2]), y: pick([-3, -2, 2, 3, 4])}); };
GEN.e_loch = () => { const r = rnd(-5, 5), s = rnd(-5, 5); if (!r || !s || Math.abs(r) === Math.abs(s)) return null; return B.erational('loch', {r, s}); };
GEN.e_schief = () => { const b = rnd(-5, 5), r = rnd(-4, 4), c = rnd(-6, 6); if (!r || !b || b + r === 0 || c + r * (b + r) === 0) return null; return B.erational('schief', {b, c, r}); };

B.emess = ({a, b, s}) => {
  const y = [a, a * b ** s, a * b ** (2 * s)], bT = b < 1 ? T`\left(${zn(b)}\right)` : zahl(b), B2 = b ** s, m = (y[1] - y[0]) / s;
  return sc('expfn', {frage: T`Messwerte: bei $x = 0$, $${s}$ und $${2 * s}$ sind es $y = ${zahl(y[0])}$, $${zahl(y[1])}$ und $${zahl(y[2])}$. Welche Funktion passt?`,
    ok: {text: T`$y = ${zahl(a)} \cdot ${bT}^x$`, wert: [r6(a), r6(b)], warum: T`Gleicher Faktor $${zn(B2)}$ in gleichen Schritten: exponentiell.`},
    falsch: [{text: T`$y = ${zahl(a)} \cdot ${B2 < 1 ? T`\left(${zn(B2)}\right)` : zahl(B2)}^x$`, wert: [r6(a), r6(B2)], warum: T`Der Faktor $${zn(B2)}$ gilt f\u00fcr einen Schritt von $${s}$. Pro Einheit ist es $${zn(b)}$.`},
      {text: M('y = ' + gerT(m, a)), wert: ['lin', r6(m), a], warum: T`Die Gerade stimmt bei den ersten zwei Werten, bei $x = ${2 * s}$ gibt sie $${zahl(m * 2 * s + a)}$.`},
      {text: T`$y = ${bT} \cdot ${zahl(a)}^x$`, wert: [r6(b), r6(a)], warum: T`Bei $x = 0$ g\u00e4be das $${zn(b)}$ statt $${zahl(a)}$.`},
      {text: T`$y = ${zahl(a)}x^{${s}}$`, wert: ['pot', a, s], warum: T`Bei $x = 0$ g\u00e4be das $0$ statt $${zahl(a)}$.`}],
    hinweis: 'Werte vergleichen: gleiche Differenz heisst linear, gleicher Faktor heisst exponentiell.', zw: T`Faktor pro Schritt: $${zn(B2)}$`,
    weg: [T`$\frac{${zahl(y[1])}}{${zahl(y[0])}} = \frac{${zahl(y[2])}}{${zahl(y[1])}} = ${zn(B2)}$ bei einem Schritt von $${s}$.`, T`$b^{${s}} = ${zn(B2)}$ gibt $b = ${zn(b)}$, und bei $x = 0$ steht $a = ${zahl(a)}$.`],
    chk: {orakel: 'messreihe', x: [0, s, 2 * s], y: y.map(r6)}, min: 2});
};
GEN.e_mess = () => { const b = pick([2, 3, 0.5]), s = b === 3 ? 2 : pick([2, 3]), a = b < 1 ? pick([64, 320, 640]) : pick([3, 4, 5, 10]); return B.emess({a, b, s}); };

// 8: Inkreis, Umkreis, Heron
const DREIECKE = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [13, 14, 15], [5, 5, 6], [5, 5, 8], [10, 13, 13], [9, 10, 17], [10, 17, 21], [7, 15, 20], [13, 20, 21], [4, 13, 15], [5, 6, 7], [7, 8, 9], [4, 6, 8]];
B.dradius = ({s: [a, b, c], was}) => {
  const u = a + b + c, h = u / 2, A = Math.sqrt(h * (h - a) * (h - b) * (h - c)), r = 2 * A / u, R = a * b * c / (4 * A), recht = a * a + b * b === c * c;
  const o = (x, warum, e = 'cm') => zahlO(x, warum, e), Q2 = 'cm^2';
  const D = {
    A: [A, 'die Fl\u00e4che', [o(A * A, 'Die Wurzel fehlt.', Q2), o(Math.sqrt(u * Math.abs((u - a) * (u - b) * (u - c))), T`$s$ ist der halbe Umfang, nicht der ganze.`, Q2), recht ? null : o(a * b / 2, T`$\frac12 ab$ gilt nur bei einem rechten Winkel zwischen $a$ und $b$.`, Q2), o(u, 'Das ist der Umfang.', Q2), o(A / 2, 'Heron gibt schon die ganze Fl\u00e4che, nicht noch halbieren.', Q2)],
      T`Heron: $A = \sqrt{${zahl(h)} \cdot ${zahl(h - a)} \cdot ${zahl(h - b)} \cdot ${zahl(h - c)}} = ${zahl(A)}\,\mathrm{cm^2}$.`, T`Heron: $A = \sqrt{s(s - a)(s - b)(s - c)}$ mit dem halben Umfang $s$.`],
    r: [r, 'der Radius des Inkreises', [o(r / 2, T`Der Faktor 2 fehlt: $r = \frac{2A}{a + b + c}$.`), o(R, 'Das ist der Radius des Umkreises.'), o(2 * r, 'Das ist der Durchmesser.'), o(a / 2, 'Der Inkreis ber\u00fchrt alle drei Seiten, eine halbe Seite ist kein Abstand.')],
      T`$r = \frac{2A}{a + b + c} = \frac{${zahl(2 * A)}}{${u}} = ${zahl(r)}\,\mathrm{cm}$.`, T`$r = \frac{2A}{a + b + c}$, die Fl\u00e4che mit Heron.`],
    R: [R, 'der Radius des Umkreises', [o(2 * R, 'Das ist der Durchmesser.'), o(r, 'Das ist der Radius des Inkreises.'), recht ? o(b / 2, 'Im rechtwinkligen Dreieck z\u00e4hlt die Hypotenuse.') : o(c / 2, T`$\frac c2$ gilt nur im rechtwinkligen Dreieck.`), o(a * b * c / A, T`$R = \frac{abc}{4A}$: Der Faktor 4 fehlt.`)],
      T`$R = \frac{abc}{4A} = \frac{${zahl(a * b * c)}}{${zahl(4 * A)}} = ${zahl(R)}\,\mathrm{cm}$.`, T`$R = \frac{abc}{4A}$, die Fl\u00e4che mit Heron.`]
  }[was];
  return sc('drei', {frage: T`Ein Dreieck hat die Seiten $${a}\,\mathrm{cm}$, $${b}\,\mathrm{cm}$ und $${c}\,\mathrm{cm}$. Wie gross ist ${D[1]}?`,
    ok: o(D[0], recht && was === 'R' ? 'Rechtwinklig: der halbe Durchmesser des Thaleskreises, also die halbe Hypotenuse.' : was === 'A' ? 'Heron braucht nur die drei Seiten.' : 'Zuerst die Fl\u00e4che aus den drei Seiten.', was === 'A' ? Q2 : 'cm'), falsch: D[2],
    hinweis: D[4], zw: was === 'A' ? T`$s = ${zahl(h)}\,\mathrm{cm}$` : T`$A = ${zahl(A)}\,\mathrm{cm^2}$`,
    weg: was === 'A' ? [T`Halber Umfang $s = \frac{${u}}{2} = ${zahl(h)}$.`, D[3]] : [T`Heron mit $s = ${zahl(h)}$: $A = ${zahl(A)}\,\mathrm{cm^2}$.`, D[3]],
    chk: {orakel: 'dreieck', s: [a, b, c], was}, min: 3});
};
GEN.d_radius = () => B.dradius({s: pick(DREIECKE), was: pick(['A', 'r', 'R'])});

// 11: Linearkombination, kollinear, Achsen, Schwerpunkt, Winkelhalbierende
B.vkkombi = ({a, b, s, t}) => {
  const c = [0, 1].map(i => s * a[i] + t * b[i]), o = (p, q, warum) => ({text: T`$s = ${zn(p)}$, $t = ${zn(q)}$`, wert: [r6(p), r6(q)], warum});
  const pr = (p, q) => T`Probe: $${zahl(p)}\,\vec a ${q < 0 ? '-' : '+'} ${zahl(Math.abs(q))}\,\vec b = ${vT([0, 1].map(i => p * a[i] + q * b[i]))}$.`;
  return sc('vektor', {frage: T`$\vec a = ${vT(a)}$, $\vec b = ${vT(b)}$: F\u00fcr welche Zahlen gilt $s\,\vec a + t\,\vec b = ${vT(c)}$?`,
    ok: o(s, t, 'Beide Komponenten stimmen.'),
    falsch: [o(t, s, pr(t, s)), o(-s, t, pr(-s, t)), o(s, -t, pr(s, -t)), o(s + 1, t - 1, pr(s + 1, t - 1))],
    hinweis: 'Komponentenweise gleichsetzen: Das gibt zwei Gleichungen f\u00fcr $s$ und $t$.', zw: T`$${linT([a[0], b[0]], ['s', 't'])} = ${zahl(c[0])}$ und $${linT([a[1], b[1]], ['s', 't'])} = ${zahl(c[1])}$`,
    weg: [T`$${linT([a[0], b[0]], ['s', 't'])} = ${zahl(c[0])}$ und $${linT([a[1], b[1]], ['s', 't'])} = ${zahl(c[1])}$.`, T`Aufl\u00f6sen: $s = ${s}$ und $t = ${t}$.`],
    chk: {orakel: 'lgs', A: [[a[0], b[0]], [a[1], b[1]]], b: c}, min: 3});
};
GEN.vk_kombi = () => { const w = () => pick([-3, -2, -1, 1, 2, 3, 4]), a = [w(), w()], b = [w(), w()], s = pick([-3, -2, -1, 1, 2, 3]), t = pick([-3, -2, -1, 1, 2, 3]); if (a[0] * b[1] === a[1] * b[0] || s === t) return null; return B.vkkombi({a, b, s, t}); };

B.vkkoll = ({a, f, i}) => {
  const b = a.map(x => x * f), o = (k, warum) => ({text: M('k = ' + zn(k)), wert: r6(k), warum}), aT = T`\left(${a.map((x, j) => (j === i ? 'k' : zahl(x))).join(T`\,;\,`)}\right)`;
  const rest = a.reduce((s, x, j) => (j === i ? s : s + x * b[j]), 0), j = i === 0 ? 1 : 0;
  return sc('vektor', {frage: T`F\u00fcr welches $k$ sind $\vec a = ${aT}$ und $\vec b = ${vT(b)}$ kollinear (parallel)?`,
    ok: o(a[i], T`$\vec b = ${zahl(f)}\,\vec a$ gilt dann in jeder Komponente.`),
    falsch: [o(-a[i], 'Vorzeichen des Faktors pr\u00fcfen.'), o(b[i] * f, T`In die falsche Richtung gerechnet: Es gilt $\vec a = ${zn(1 / f)}\,\vec b$.`), o(-rest / b[i], 'Dann ist das Skalarprodukt null: Die Vektoren stehen senkrecht.'), o(b[i], 'Komponente ohne den Faktor \u00fcbernommen.')],
    hinweis: 'Aus einer bekannten Komponente den Faktor bestimmen, dann auf $k$ anwenden.', zw: T`Faktor $\frac{${zahl(b[j])}}{${zahl(a[j])}} = ${zahl(f)}$`,
    weg: [T`Faktor: $\frac{${zahl(b[j])}}{${zahl(a[j])}} = ${zahl(f)}$.`, T`$${zahl(f)} \cdot k = ${zahl(b[i])}$, also $k = ${zahl(a[i])}$.`],
    chk: {orakel: 'kollinear', a: a.map((x, q) => (q === i ? 0 : x)), b, i}, min: 2});
};
GEN.vk_koll = () => { const w = () => pick([-5, -4, -3, -2, 2, 3, 4, 5]); return B.vkkoll({a: [w(), w(), w()], f: pick([-3, -2, 2, 3, -1.5, 0.5]), i: rnd(0, 2)}); };

B.vkachse = ({v, i}) => {
  const n = vnorm(v), al = Math.acos(v[i] / n) / RAD, o = (x, warum) => ({text: M(gr(x)), wert: r6(x), warum}), ach = 'xyz'[i], j = (i + 1) % 3;
  return sc('vektor', {frage: T`Welchen Winkel schliesst $\vec a = ${vT(v)}$ mit der $${ach}$-Achse ein?`,
    ok: o(al, T`$\cos\alpha_${ach} = \frac{a_${ach}}{\lvert\vec a\rvert}$.`),
    falsch: [o(Math.asin(v[i] / n) / RAD, 'Sinus statt Kosinus: Das ist der Winkel zur Ebene der beiden anderen Achsen.'), o(Math.acos(v[j] / n) / RAD, T`Das ist der Winkel mit der $${'xyz'[j]}$-Achse.`),
      o(Math.atan(v[i] / n) / RAD, 'Die L\u00e4nge des Vektors ist die Hypotenuse, darum der Kosinus.'), o(180 - al, 'Vorzeichen der Komponente beachten.')],
    hinweis: T`Skalarprodukt mit dem Einheitsvektor der Achse: Es bleibt $a_${ach}$ \u00fcbrig.`, zw: T`$\lvert\vec a\rvert = ${zahl(n)}$`,
    weg: [T`$\lvert\vec a\rvert = ${zahl(n)}$.`, T`$\alpha_${ach} = \arccos\frac{${zahl(v[i])}}{${zahl(n)}} \approx ${gr(al)}$.`],
    chk: {orakel: 'vwinkel', a: v, b: [0, 1, 2].map(k => (k === i ? 1 : 0))}, min: 2});
};
GEN.vk_achse = () => { const v = mischen(pick([[1, 2, 2], [2, 3, 6], [4, 4, 2], [2, 6, 9], [1, 4, 8], [6, 6, 7]])).map(x => x * pick([1, 1, -1])); return B.vkachse({v, i: rnd(0, 2)}); };

B.vkschwer = ({P}) => {
  const n = P[0].length, S = Array.from({length: n}, (_, k) => (P[0][k] + P[1][k] + P[2][k]) / 3), o = (v, warum) => ({text: M(vT3(v)), wert: v.map(r6), warum});
  return sc('vektor', {frage: T`Wo liegt der Schwerpunkt des Dreiecks mit $A${vT3(P[0])}$, $B${vT3(P[1])}$ und $C${vT3(P[2])}$?`,
    ok: o(S, 'Mittelwert der drei Ecken, Komponente f\u00fcr Komponente.'),
    falsch: [o(S.map(x => x * 1.5), 'Durch drei teilen, nicht durch zwei.'), o(P[0].map((x, k) => (x + P[1][k]) / 2), T`Das ist die Mitte von $AB$.`), o(S.map(x => x * 3), 'Noch durch drei teilen.'), o(P[1].map((x, k) => (x + P[2][k]) / 2), T`Das ist die Mitte von $BC$.`)],
    hinweis: T`$S = \frac{A + B + C}{3}$.`, zw: T`Summe $${vT3(S.map(x => x * 3))}$`,
    weg: [T`$A + B + C = ${vT3(S.map(x => x * 3))}$.`, T`Durch 3: $S${vT3(S)}$.`],
    chk: {orakel: 'schwerpunkt', P}, min: 1});
};
GEN.vk_schwer = () => { const n = pick([2, 3]), q = () => Array.from({length: n}, () => rnd(-4, 6)), P = [q(), q(), q()]; if ([...Array(n).keys()].some(k => (P[0][k] + P[1][k] + P[2][k]) % 3) || (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) === (P[1][1] - P[0][1]) * (P[2][0] - P[0][0])) return null; return B.vkschwer({P}); };

const kurzV = v => { const g = ggT3(v); return v.map(x => x / g); }, einh = v => v.map(x => r6(x / vnorm(v)));
B.vkhalb = ({a, b}) => {
  const na = vnorm(a), nb = vnorm(b), w = kurzV(a.map((x, i) => x * nb + b[i] * na)), o = (v, warum) => ({text: M(vT(kurzV(v))), wert: einh(v), warum});
  if (!vnorm(w)) return null;
  return sc('vektor', {frage: T`Welche Richtung hat die Winkelhalbierende zwischen $\vec a = ${vT(a)}$ und $\vec b = ${vT(b)}$?`,
    ok: o(w, 'Summe der Einheitsvektoren, auf ganze Zahlen gebracht.'),
    falsch: [o(a.map((x, i) => x + b[i]), T`$\vec a + \vec b$ liegt n\u00e4her beim l\u00e4ngeren Vektor.`), o(a.map((x, i) => x - b[i]), T`$\vec a - \vec b$ verbindet die Spitzen.`), o([w[1], w[0]], 'Komponenten vertauscht.'), o([-w[1], w[0]], 'Das ist die Senkrechte dazu.')],
    hinweis: 'Zuerst beide Vektoren auf die L\u00e4nge 1 bringen, dann addieren.', zw: T`$\lvert\vec a\rvert = ${zahl(na)}$, $\lvert\vec b\rvert = ${zahl(nb)}$`,
    weg: [T`$\frac{\vec a}{${zahl(na)}} + \frac{\vec b}{${zahl(nb)}} = ${vT(a.map((x, i) => x / na + b[i] / nb))}$.`, T`Gleiche Richtung mit ganzen Zahlen: $${vT(w)}$.`],
    chk: {orakel: 'halbierende', a, b}, min: 2});
};
GEN.vk_halb = () => { const V = [[3, 4], [4, 3], [5, 12], [12, 5], [8, 6], [6, 8], [2, 0], [0, 3], [5, 0], [0, 1], [-3, 4], [-4, 3], [4, -3]], a = pick(V), b = pick(V); if (a === b || vnorm(a) === vnorm(b) || Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-9) return null; return B.vkhalb({a, b}); };

// 20: Zwei Ebenen, Lotfusspunkt, Spurpunkte
const ebT = (n, d) => linT(n) + ' = ' + zahl(d);
B.raebenen = ({n, d1, k, d2, m}) => { // m: anderer Normalenvektor, wenn sich die Ebenen schneiden
  const nn = vnorm(n), D = Math.abs(d1 - d2) / nn, n2 = m || n.map(x => k * x), e2 = m ? d2 : k * d2;
  const T4 = {id: 'Sie sind identisch.', ger: 'Sie schneiden sich in einer Geraden.', pkt: 'Sie schneiden sich in einem Punkt.'};
  const par = (x, warum) => ({text: T`parallel, Abstand $${zahl(x)}$`, wert: ['par', r6(x)], warum}), o = (w, warum) => ({text: T4[w], wert: [w, 0], warum});
  const ok = m ? o('ger', 'Die Normalenvektoren sind keine Vielfachen.') : d1 === d2 ? o('id', 'Die zweite Gleichung ist ein Vielfaches der ersten.') : par(D, T`Gleiches $\vec n$, verschiedene rechte Seite.`);
  return sc('raum', {frage: T`Wie liegen die Ebenen $${ebT(n, d1)}$ und $${ebT(n2, e2)}$ zueinander?`, ok,
    falsch: [m ? par(Math.abs(d1 - e2) / nn, 'Parallel sind Ebenen nur, wenn die Normalenvektoren Vielfache sind.') : d1 === d2 ? par(Math.abs(d1 - e2) / nn, T`Zuerst die zweite Gleichung durch $${k}$ teilen.`) : par(Math.abs(d1 - e2) / nn, T`Zuerst die zweite Gleichung durch $${k}$ teilen, erst dann die rechten Seiten vergleichen.`),
      m || d1 !== d2 ? o('id', m ? 'Dann m\u00fcsste die eine Gleichung ein Vielfaches der anderen sein.' : T`Durch $${k}$ geteilt steht rechts $${zahl(d2)}$, nicht $${d1}$.`) : null, m ? null : o('ger', 'Die Normalenvektoren sind Vielfache, also gibt es keine Schnittgerade.'), o('pkt', 'Zwei Ebenen haben nie genau einen gemeinsamen Punkt.'),
      !m && d1 !== d2 ? par(Math.abs(d1 - d2), T`Noch durch $\lvert\vec n\rvert = ${zahl(nn)}$ teilen.`) : null],
    hinweis: T`Zuerst die Normalenvektoren vergleichen. Sind sie Vielfache, beide Gleichungen auf dasselbe $\vec n$ bringen.`, zw: m ? 'Normalenvektoren keine Vielfachen' : T`Zweite Gleichung durch $${k}$: $${ebT(n, d2)}$`,
    weg: m ? [T`$${vT3(n)}$ und $${vT3(n2)}$ sind keine Vielfachen.`, 'Die Ebenen schneiden sich in einer Geraden.'] : [T`Durch $${k}$ geteilt: $${ebT(n, d2)}$.`, d1 === d2 ? 'Das ist dieselbe Gleichung: identisch.' : T`Abstand $\frac{\lvert ${d1} - ${pz(d2)}\rvert}{${zahl(nn)}} = ${zahl(D)}$.`],
    chk: {orakel: 'ebenen', n1: n, d1, n2, d2: e2}, min: 3});
};
const NORM3 = [[1, 2, 2], [2, -1, 2], [2, 1, -2], [1, -2, 2], [2, 3, 6], [6, -2, 3], [4, 4, 2], [0, 3, 4]];
GEN.ra_ebenen = () => {
  const n = pick(NORM3), nn = vnorm(n), d1 = rnd(-5, 9), k = pick([-3, -2, 2, 3]), art = pick(['par', 'par', 'par', 'id', 'ger']);
  if (art === 'ger') { const m = n.map(x => x * k); m[rnd(0, 2)] += pick([-1, 1, 2]); if (kreuz(n, m).every(x => !x)) return null; return B.raebenen({n, d1, k, d2: rnd(-9, 9), m}); }
  return B.raebenen({n, d1, k, d2: art === 'id' ? d1 : d1 + pick([-1, 1]) * nn * rnd(1, 3)});
};

B.raschnittg = ({n1, n2, d1, d2}) => {
  const c = kreuz(n1, n2), v = kurzV(c), o = (w, warum) => { const s = w.find(x => x) < 0 ? -1 : 1; return {text: M(vT3(kurzV(w))), wert: einh(w).map(x => r6(s * x)), warum}; };
  return sc('raum', {frage: T`Welche Richtung hat die Schnittgerade der Ebenen $${ebT(n1, d1)}$ und $${ebT(n2, d2)}$?`,
    ok: o(c, T`$\vec n_1 \times \vec n_2$ steht senkrecht auf beiden Normalenvektoren.`),
    falsch: [o(n1.map((x, i) => x + n2[i]), 'Normalenvektoren addiert. Gesucht ist ein Vektor senkrecht zu beiden.'), o([c[0], -c[1], c[2]], T`Mittlere Komponente: $a_z b_x - a_x b_z$.`), o(n1.map((x, i) => x * n2[i]), 'Komponentenweise multipliziert, das ist kein Vektorprodukt.'), o(n1, 'Das ist ein Normalenvektor, er steht senkrecht zur Geraden.')],
    hinweis: T`Die Gerade liegt in beiden Ebenen, steht also senkrecht auf $\vec n_1$ und auf $\vec n_2$.`, zw: T`$\vec v = \vec n_1 \times \vec n_2$`,
    weg: [T`$${vT3(n1)} \times ${vT3(n2)} = ${vT3(c)}$${ggT3(c) > 1 ? T`, gek\u00fcrzt $${vT3(v)}$` : ''}.`, T`Probe: $\vec n_1 \cdot \vec v = ${zahl(vdot(n1, v))}$ und $\vec n_2 \cdot \vec v = ${zahl(vdot(n2, v))}$.`],
    chk: {orakel: 'schnittrichtung', n1, n2}, min: 3});
};
GEN.ra_schnittg = () => { const w = () => rnd(-3, 3), n1 = [w(), w(), w()], n2 = [w(), w(), w()], c = kreuz(n1, n2); if (c.filter(x => x).length < 3 || n1.map((x, i) => x * n2[i]).every(x => !x) || n1.map((x, i) => x + n2[i]).every(x => !x)) return null; return B.raschnittg({n1, n2, d1: rnd(-5, 9), d2: rnd(-5, 9)}); };

B.ralot = ({n, F: Fp, t}) => { // Q = F + t n
  const Qp = Fp.map((x, i) => x + t * n[i]), d = vdot(n, Fp), q = vdot(n, n), o = (v, warum) => ({text: M(vT3(v)), wert: v.map(r6), warum});
  return sc('raum', {frage: T`Welcher Punkt der Ebene $${ebT(n, d)}$ liegt am n\u00e4chsten bei $Q${vT3(Qp)}$?`,
    ok: o(Fp, 'Lotgerade durch $Q$ mit der Ebene geschnitten.'),
    falsch: [o(Qp.map((x, i) => x + t * n[i]), T`Vorzeichen des Parameters: in die falsche Richtung gegangen.`), o(Qp.map((x, i) => x - 2 * t * n[i]), 'Das ist der Spiegelpunkt mit dem doppelten Parameter.'), o(n.map(x => -t * x), T`Der Aufpunkt $Q$ fehlt.`), o(Qp.map((x, i) => x - n[i] * t / 2), 'Erst der halbe Weg: Dieser Punkt liegt nicht in der Ebene.')],
    hinweis: T`Gerade $Q + t\,\vec n$ in die Ebene einsetzen und nach $t$ aufl\u00f6sen.`, zw: T`$t = ${zahl(-t)}$`,
    weg: [T`$\vec n \cdot Q + t\,\lvert\vec n\rvert^2 = d$: $${zahl(vdot(n, Qp))} + ${zahl(q)}\,t = ${zahl(d)}$, also $t = ${zahl(-t)}$.`, T`$F = Q ${t > 0 ? '-' : '+'} ${Math.abs(t) === 1 ? '' : zahl(Math.abs(t)) + T`\,`}\vec n = ${vT3(Fp)}$.`],
    chk: {orakel: 'fuss', n, d, Q: Qp}, min: 4, pkt: 2});
};
GEN.ra_lot = () => B.ralot({n: pick([[1, 2, 2], [2, -1, 2], [2, 1, -2], [1, -2, 2], [1, 1, 1], [1, -1, 2], [2, 3, 1], [0, 1, 2]]), F: v3(), t: pick([-2, -1, 1, 2])});

B.raspur = ({P, v, k}) => {
  const tq = -P[k] / v[k], bei = t => P.map((x, i) => x + t * v[i]), o = (p, warum) => ({text: M(vT3(p)), wert: p.map(r6), warum}), EB = ['yz', 'xz', 'xy'], and = [0, 1, 2].filter(j => j !== k && v[j]);
  return sc('raum', {frage: T`Wo durchst\u00f6sst die Gerade $${vT3(P)} + t\,${vT3(v)}$ die $${EB[k]}$-Ebene?`,
    ok: o(bei(tq), T`In der $${EB[k]}$-Ebene ist $${'xyz'[k]} = 0$.`),
    falsch: [o(P.map((x, i) => (i === k ? 0 : x)), T`Nur $${'xyz'[k]}$ auf null gesetzt: Der Punkt liegt nicht auf der Geraden.`), o(bei(-tq), T`Vorzeichen von $t$.`), ...and.map(j => o(bei(-P[j] / v[j]), T`Hier ist $${'xyz'[j]} = 0$: Das ist der Punkt in der $${EB[j]}$-Ebene.`))],
    hinweis: T`$${EB[k]}$-Ebene heisst $${'xyz'[k]} = 0$: Daraus $t$ bestimmen.`, zw: T`$t = ${zahl(tq)}$`,
    weg: [T`$${zahl(P[k])} ${v[k] < 0 ? '-' : '+'} ${Math.abs(v[k]) === 1 ? '' : zahl(Math.abs(v[k]))}t = 0$, also $t = ${zahl(tq)}$.`, T`Einsetzen: $${vT3(bei(tq))}$.`],
    chk: {orakel: 'spur', P, v, k}, min: 2});
};
GEN.ra_spur = () => { const P = v3(), v = v3(), k = rnd(0, 2); if (!v[k] || !P[k] || P[k] % v[k]) return null; return B.raspur({P, v, k}); };

TBEG.push(
  {f: T`Was ist $\sqrt{x^2}$ f\u00fcr jede reelle Zahl $x$?`, ok: [T`$\lvert x\rvert$`, T`Eine Wurzel ist nie negativ: $\sqrt{(-3)^2} = 3 = \lvert -3\rvert$.`],
    falsch: [[T`$x$`, T`F\u00fcr $x = -3$ g\u00e4be das $-3$, die Wurzel ist aber $3$.`], [T`$\pm x$`, 'Eine Wurzel hat genau einen Wert.'], [T`$-x$`, T`Das stimmt nur f\u00fcr negative $x$.`]], h: T`Setze $x = -3$ ein.`, z: T`$\sqrt9 = 3$`},
  {f: 'Zu welcher Menge geh\u00f6rt $0.333\\ldots$?', ok: [T`zu $\mathbb Q$`, T`Periodische Dezimalzahlen sind Br\u00fcche, hier $\frac13$.`],
    falsch: [[T`zu $\mathbb Z$`, 'Ganze Zahlen haben keine Nachkommastellen.'], ['zu den irrationalen Zahlen', 'Irrational heisst: weder abbrechend noch periodisch.'], ['zu keiner, die Zahl h\u00f6rt nie auf', 'Auch unendlich viele Stellen geben eine genaue Zahl.']], h: 'L\u00e4sst sie sich als Bruch schreiben?', z: T`$\frac13$`});
GBEG.push(
  {f: T`Wann hilft bei einer Gleichung die Substitution?`, ok: ['wenn ein Baustein und sein Quadrat vorkommen', T`Zum Beispiel $x^2$ und $x^4$ oder $e^x$ und $e^{2x}$.`],
    falsch: [['bei jeder Gleichung mit einer Klammer', 'Eine Klammer allein reicht nicht.'], [T`nur wenn $x$ im Nenner steht`, 'Dort multipliziert man mit dem Hauptnenner.'], ['wenn es zwei Unbekannte gibt', 'Das ist ein Gleichungssystem.']], h: T`$z$ und $z^2$`, z: T`$z = x^2$`},
  {f: T`$e^{-x} = x$ l\u00e4sst sich nicht nach $x$ aufl\u00f6sen. Was tust du?`, ok: ['N\u00e4herung: Intervall mit Vorzeichenwechsel suchen und halbieren', 'Oder mit dem L\u00f6ser des Taschenrechners, Startwert aus der Skizze.'],
    falsch: [['Es gibt keine L\u00f6sung.', T`Die Graphen von $e^{-x}$ und $x$ schneiden sich bei etwa $0.567$.`], ['beide Seiten logarithmieren', T`Das gibt $-x = \ln x$, das ist gleich schwierig.`], ['beide Seiten quadrieren', T`Dann steht $e^{-2x} = x^2$, das hilft nicht.`]], h: 'Skizziere beide Seiten als Graphen.', z: T`$f(x) = e^{-x} - x$`});
LBEG.push(
  {f: T`Wie findest du heraus, auf welcher Seite der Randgeraden die L\u00f6sungen von $x + 2y \le 8$ liegen?`, ok: ['einen Testpunkt einsetzen, zum Beispiel den Ursprung', T`$0 \le 8$ stimmt, also geh\u00f6rt die Seite mit $(0\,|\,0)$ dazu.`],
    falsch: [[T`Bei $\le$ ist es immer die untere Seite.`, T`Das stimmt nur, wenn der Faktor vor $y$ positiv ist.`], ['Es ist immer die Seite mit dem Ursprung.', T`Bei $x + 2y \ge 8$ ist es die andere Seite.`], ['Die L\u00f6sungen liegen nur auf der Geraden.', 'Auf der Geraden gilt das Gleichheitszeichen.']], h: 'Ein einziger Punkt entscheidet.', z: T`$(0\,|\,0)$`},
  {f: 'Warum darf man eine Bruchungleichung nicht einfach mit dem Nenner multiplizieren?', ok: ['weil das Vorzeichen des Nenners unbekannt ist', 'Ist er negativ, dreht sich das Zeichen.'],
    falsch: [['weil Br\u00fcche keine Zahlen sind', 'Br\u00fcche sind ganz normale Zahlen.'], ['weil dabei L\u00f6sungen verdoppelt werden', 'Es geht um das Vorzeichen.'], ['Man darf es immer.', T`$\frac1x < 1$ g\u00e4be $x > 1$, aber auch jedes negative $x$ erf\u00fcllt sie.`]], h: 'Was passiert beim Multiplizieren mit einer negativen Zahl?', z: 'Vorzeichentabelle'});
LQBEG.push(
  {f: T`Was macht $\lvert f(x)\rvert$ mit dem Graphen von $f$?`, ok: [T`Alles unter der $x$-Achse wird nach oben geklappt.`, 'So arbeitet ein Br\u00fcckengleichrichter.'],
    falsch: [[T`Der ganze Graph wird an der $x$-Achse gespiegelt.`, T`Das macht $-f(x)$.`], [T`Alles links der $y$-Achse wird nach rechts geklappt.`, T`Der Betrag wirkt auf $f(x)$, nicht auf $x$.`], ['Der Graph wird nach oben verschoben.', T`Das macht $f(x) + d$.`]], h: T`Werte \u00fcber null bleiben gleich.`, z: 'nach oben klappen'},
  {f: T`Eine Gerade hat die Steigung $m = 1$. Wie gross ist ihr Steigungswinkel?`, ok: [T`$45^\circ$`, T`$\tan 45^\circ = 1$.`],
    falsch: [[T`$1^\circ$`, 'Die Steigung ist der Tangens des Winkels.'], [T`$90^\circ$`, 'Eine senkrechte Gerade hat keine Steigung.'], [T`$100^\circ$`, 'Eine Steigung von 100 % ist nicht $100^\\circ$.']], h: T`$\tan\alpha = m$`, z: T`$\arctan 1$`});
EBEG.push(
  {f: T`Nenner null an einer Stelle: Pol oder L\u00fccke?`, ok: ['erst k\u00fcrzen, dann entscheiden', 'F\u00e4llt der Faktor im Nenner weg, ist es eine L\u00fccke, sonst ein Pol.'],
    falsch: [['immer ein Pol', T`$\frac{x^2 - 4}{x - 2}$ hat bei $2$ nur ein Loch.`], ['immer eine L\u00fccke', T`$\frac1x$ hat bei $0$ einen Pol.`], ['Das h\u00e4ngt vom Taschenrechner ab.', 'Es h\u00e4ngt vom Z\u00e4hler ab.']], h: 'Wird auch der Z\u00e4hler null?', z: 'k\u00fcrzen'},
  {f: T`Welche Funktion wird zur Geraden, wenn nur die $y$-Achse logarithmisch ist?`, ok: [T`$y = a \cdot b^x$`, T`$\lg y = \lg a + x \lg b$ ist linear in $x$.`],
    falsch: [[T`$y = a \cdot x^n$`, 'Daf\u00fcr m\u00fcssen beide Achsen logarithmisch sein.'], [T`$y = mx + q$`, 'Eine Gerade wird dabei krumm.'], [T`$y = \sin x$`, 'Der Logarithmus negativer Werte ist nicht definiert.']], h: 'Logarithmiere die Gleichung.', z: T`$\lg y$`},
  {f: T`Z\u00e4hler und Nenner haben denselben Grad. Wie heisst die waagrechte Asymptote?`, ok: ['Quotient der Zahlen vor den h\u00f6chsten Potenzen', T`$\frac{4x - 2}{2x + 6}$ n\u00e4hert sich $\frac42 = 2$.`],
    falsch: [[T`$y = 0$`, 'Das gilt, wenn der Z\u00e4hler den kleineren Grad hat.'], ['Es gibt keine.', 'Keine waagrechte gibt es, wenn der Z\u00e4hler den gr\u00f6sseren Grad hat.'], [T`$y = f(0)$`, T`$f(0)$ ist der Wert auf der $y$-Achse.`]], h: T`Was bleibt f\u00fcr sehr grosse $x$ \u00fcbrig?`, z: 'Leitzahlen teilen'});
DBEG.push(
  {f: 'Welche Linien schneiden sich im Mittelpunkt des Umkreises?', ok: ['die Mittelsenkrechten der Seiten', 'Jeder Punkt darauf ist von zwei Ecken gleich weit entfernt.'],
    falsch: [['die Winkelhalbierenden der drei Innenwinkel', 'Sie geben den Mittelpunkt des Inkreises.'], ['die Seitenhalbierenden', 'Sie geben den Schwerpunkt.'], ['die H\u00f6hen', 'Sie geben den H\u00f6henschnittpunkt.']], h: 'Gleich weit von allen Ecken.', z: 'Mittelsenkrechte'},
  {f: 'In welchem Verh\u00e4ltnis teilt der Schwerpunkt eine Seitenhalbierende?', ok: [T`$2 : 1$, das l\u00e4ngere St\u00fcck bei der Ecke`, 'Er liegt bei zwei Dritteln ab der Ecke.'],
    falsch: [[T`$1 : 1$`, 'Er liegt nicht in der Mitte.'], [T`$3 : 1$`, 'Drei Teile sind es insgesamt.'], [T`$2 : 1$, das l\u00e4ngere St\u00fcck bei der Seite`, 'Umgekehrt: n\u00e4her bei der Seite.']], h: T`$S = \frac{A + B + C}{3}$`, z: 'zwei Drittel'});
VKBEG.push(
  {f: 'Wann sind drei Vektoren im Raum linear abh\u00e4ngig?', ok: ['wenn sie in einer Ebene liegen', 'Dann ist einer eine Linearkombination der beiden anderen.'],
    falsch: [['wenn sie gleich lang sind', 'Die L\u00e4nge spielt keine Rolle.'], ['wenn sie paarweise senkrecht stehen', 'Dann sind sie gerade unabh\u00e4ngig.'], ['immer', T`$(1\,;\,0\,;\,0)$, $(0\,;\,1\,;\,0)$ und $(0\,;\,0\,;\,1)$ sind unabh\u00e4ngig.`]], h: 'komplanar', z: 'in einer Ebene'},
  {f: T`Warum gibt $\vec a + \vec b$ im Allgemeinen nicht die Winkelhalbierende?`, ok: ['weil die Summe n\u00e4her beim l\u00e4ngeren Vektor liegt', 'Erst mit Einheitsvektoren stimmt die Richtung.'],
    falsch: [['weil man Vektoren nicht addieren darf', 'Addieren ist erlaubt, komponentenweise.'], ['weil die Summe senkrecht dazu steht', 'Senkrecht dazu steht sie nie.'], ['Sie gibt immer die Winkelhalbierende.', T`Bei $(3\,;\,4)$ und $(2\,;\,0)$ stimmt es nicht.`]], h: 'Zeichne einen langen und einen kurzen Vektor.', z: 'Einheitsvektoren'});
RABEG.push(
  {f: 'Wie k\u00f6nnen zwei verschiedene Ebenen im Raum liegen?', ok: ['parallel oder mit einer Schnittgeraden', 'Einen einzelnen gemeinsamen Punkt gibt es nicht.'],
    falsch: [['windschief', 'Windschief k\u00f6nnen nur Geraden sein.'], ['mit genau einem gemeinsamen Punkt im Raum', 'Haben sie einen Punkt gemeinsam, dann eine ganze Gerade.'], ['nur parallel', 'Nicht parallele Ebenen schneiden sich.']], h: 'Denk an zwei W\u00e4nde.', z: T`$\vec n_1$ und $\vec n_2$ vergleichen`},
  {f: T`Wie findest du den Punkt einer Ebene, der am n\u00e4chsten bei $Q$ liegt?`, ok: [T`Gerade durch $Q$ in Richtung $\vec n$ mit der Ebene schneiden`, 'Der k\u00fcrzeste Weg steht senkrecht auf der Ebene.'],
    falsch: [[T`die Koordinate $z$ von $Q$ auf null setzen`, T`Das gibt die Projektion auf die $xy$-Ebene.`], [T`$Q$ durch $\lvert\vec n\rvert$ teilen`, 'Das hat keine geometrische Bedeutung.'], [T`einen Punkt der Ebene von $Q$ abziehen`, 'Das ist nur ein Verbindungsvektor.']], h: 'Lot f\u00e4llen.', z: T`$Q + t\,\vec n$`});
RF.terme.push([T`$\lvert a + b\rvert = \lvert a\rvert + \lvert b\rvert$ gilt immer.`, false, T`$\lvert -2 + 5\rvert = 3$, aber $2 + 5 = 7$.`], [T`$A \cap B$ enth\u00e4lt alles, was in $A$ und in $B$ liegt.`, true, T`$\cap$ heisst \u00abund\u00bb, $\cup$ heisst \u00aboder\u00bb.`]);
RF.glg.push([T`$ax = 0$ hat f\u00fcr $a = 0$ unendlich viele L\u00f6sungen.`, true, T`$0 \cdot x = 0$ stimmt f\u00fcr jedes $x$.`], [T`$x^4 = 16$ hat vier reelle L\u00f6sungen.`, false, T`$x^2 = 4$ oder $x^2 = -4$: nur $x = \pm 2$.`]);
RF.lgs.push([T`$\lvert x\rvert > 2$ heisst $x < -2$ oder $x > 2$.`, true, 'Abstand zur Null gr\u00f6sser als 2.'], ['Eine lineare Zielgr\u00f6sse hat ihr Maximum \u00fcber einem Vieleck immer in einer Ecke.', true, 'Darum reicht es, die Ecken zu pr\u00fcfen.']);
RF.linq.push([T`$y = \lvert x - 3\rvert$ hat den Knick bei $x = 3$.`, true, 'Dort ist der Betrag null.'], [T`Eine Strasse mit 100 % Steigung ist senkrecht.`, false, T`$m = 1$, also $45^\circ$.`]);
RF.expfn.push([T`$\frac{x + 1}{x^2 + 1}$ hat keinen Pol.`, true, T`$x^2 + 1$ wird nie null.`], [T`$\frac{3x + 1}{x - 2}$ n\u00e4hert sich f\u00fcr grosse $x$ dem Wert $3$.`, true, 'Gleicher Grad: Quotient der Leitzahlen.']);
RF.drei.push(['Der Mittelpunkt des Inkreises ist von allen drei Seiten gleich weit entfernt.', true, 'Er liegt auf allen Winkelhalbierenden.'], ['Im rechtwinkligen Dreieck liegt der Mittelpunkt des Umkreises im rechten Winkel.', false, 'Er liegt in der Mitte der Hypotenuse (Thales).']);
RF.vektor.push([T`$(2\,;\,-4)$ und $(-3\,;\,6)$ sind kollinear.`, true, T`Der zweite ist $-1.5$ mal der erste.`], ['Zwei Vektoren in der Ebene, die nicht parallel sind, erzeugen jeden Vektor der Ebene.', true, T`$\vec c = s\,\vec a + t\,\vec b$ hat dann genau eine L\u00f6sung.`]);
RF.raum.push([T`$x + y = 3$ und $2x + 2y = 6$ beschreiben dieselbe Ebene.`, true, 'Die zweite Gleichung ist das Doppelte der ersten.'], ['Zwei Ebenen k\u00f6nnen sich in genau einem Punkt schneiden.', false, 'Sie sind parallel, identisch oder schneiden sich in einer Geraden.']);
GEN.kette_glg2 = () => kette('glg', 'Versteckt quadratisch', 'Parameter, Substitution, verschiedene Basen, Logarithmen.', [GEN.g_diskr(), GEN.g_subst(), GEN.g_basen(), GEN.g_logsum()]);
GEN.kette_lgs2 = () => kette('lgs', 'Bereiche und Gebiete', 'Bruchungleichung, Punkt pr\u00fcfen, gr\u00f6sster Wert im Gebiet.', [GEN.l_bruch(), GEN.l_punkt(), GEN.l_gebiet()]);
GEN.kette_expfn2 = () => kette('expfn', 'Gebrochenrationale Funktionen', 'Pol, L\u00fccke, Asymptoten.', [GEN.e_pol(), GEN.e_loch(), GEN.e_schief()]);
GEN.kette_vektor2 = () => kette('vektor', 'Vektoren zusammensetzen', 'Linearkombination, parallel, Schwerpunkt, Winkel mit den Achsen.', [GEN.vk_kombi(), GEN.vk_koll(), GEN.vk_schwer(), GEN.vk_achse()]);
GEN.kette_raum2 = () => kette('raum', 'Zwei Ebenen', 'Lage, Schnittgerade, Lotfusspunkt, Spurpunkt.', [GEN.ra_ebenen(), GEN.ra_schnittg(), GEN.ra_lot(), GEN.ra_spur()]);

// ---------- 22 Kombinatorik ----------
const fak = n => (n <= 1 ? 1 : n * fak(n - 1));
const tief = (n, k) => { let b = 1; for (let i = 1; i <= k; i++) b = b * (n - k + i) / i; return Math.round(b); };
const fallend = (n, k) => (k ? n * fallend(n - 1, k - 1) : 1);
const abwaerts = (n, k) => Array.from({length: k}, (_, i) => n - i).join(' \\cdot ');
const binT = (n, k) => T`\binom{${n}}{${k}}`;
const zg = (v, warum) => ({text: M(zahl(v, 10)), wert: v, warum}); // Anzahlen ohne Rundung
const KBPROD = [
  (a, b, c) => `Ein Velo gibt es in ${a} Farben, ${b} Rahmengr\u00f6ssen und mit ${c} verschiedenen Lenkern.`,
  (a, b, c) => `Ein Men\u00fc besteht aus einer von ${a} Vorspeisen, einem von ${b} Hauptg\u00e4ngen und einem von ${c} Desserts.`,
  (a, b, c) => `Einen Leitungsschutzschalter gibt es mit ${a} Nennstr\u00f6men, ${b} Ausl\u00f6sekennlinien und ${c} Polzahlen.`];
B.kbprod = ({a, was}) => {
  const [x, y, z] = a, p = x * y * z;
  return sc('komb', {frage: KBPROD[was](x, y, z) + ' Wie viele Varianten sind m\u00f6glich?',
    ok: zg(p, 'Die Entscheidungen folgen aufeinander, also malnehmen.'),
    falsch: [zg(x + y + z, 'Zusammengez\u00e4hlt. Das gilt nur bei \u00abentweder oder\u00bb.'), zg(x * y, 'Die dritte Entscheidung fehlt.'),
      zg(x * y + z, 'Die dritte Entscheidung dazugez\u00e4hlt statt malgenommen.'), zg(x * (y + z), 'Die letzten zwei zusammengez\u00e4hlt statt malgenommen.')],
    hinweis: 'Und danach: malnehmen.', zw: T`$${x} \cdot ${y} \cdot ${z}$`,
    weg: [T`Jede Wahl l\u00e4sst sich mit jeder anderen verbinden: $${x} \cdot ${y} \cdot ${z} = ${zahl(p, 10)}$.`],
    chk: {orakel: 'kb_prod', a}, min: 1});
};
GEN.kb_prod = () => B.kbprod({a: [rnd(3, 9), rnd(2, 6), rnd(2, 5)], was: rnd(0, 2)});

const KBWORT = ['DIODE', 'MOTOR', 'SENSOR', 'LEITER', 'TASSE', 'WASSER', 'MAMMUT', 'BANANE', 'KOMMA', 'PAPPEL', 'TENNIS', 'KAKAO', 'RENNEN', 'TATORT', 'NENNER', 'SOMMER'];
B.kbwort = ({w}) => {
  const z = {}; for (const b of w) z[b] = (z[b] || 0) + 1;
  const g = Object.entries(z).filter(e => e[1] > 1), n = w.length, teiler = g.reduce((s, e) => s * fak(e[1]), 1), ok = fak(n) / teiler;
  const text = g.map(([b, k]) => `${b} ${['', '', 'zweimal', 'dreimal', 'viermal'][k]}`).join(', ');
  return sc('komb', {frage: `Wie viele verschiedene W\u00f6rter, auch sinnlose, gibt es aus allen Buchstaben von ${w}?`,
    ok: zg(ok, 'Durch die Fakult\u00e4t jeder Gruppe gleicher Buchstaben geteilt.'),
    falsch: [zg(fak(n), 'Vertauschte gleiche Buchstaben als neue W\u00f6rter gez\u00e4hlt.'),
      g.length > 1 ? zg(fak(n) / fak(g[0][1]), 'Nur eine Gruppe gleicher Buchstaben ber\u00fccksichtigt.') : null,
      teiler !== g.reduce((s, e) => s * e[1], 1) ? zg(fak(n) / g.reduce((s, e) => s * e[1], 1), 'Durch die Anzahl statt durch ihre Fakult\u00e4t geteilt.') : null,
      zg(n * (n - 1), 'Nur die ersten zwei Pl\u00e4tze gez\u00e4hlt.'), zg(tief(n, 2), 'Das sind Paare von Buchstaben, keine W\u00f6rter.')],
    hinweis: T`$n!$ geteilt durch die Fakult\u00e4t jeder Gruppe.`, zw: `${n} Buchstaben, ${text}`,
    weg: [`${n} Buchstaben, ${text}.`, T`$\frac{${n}!}{${g.map(e => e[1] + '!').join(' \\cdot ')}} = \frac{${zahl(fak(n), 10)}}{${teiler}} = ${zahl(ok, 10)}$.`],
    chk: {orakel: 'kb_wort', w}, min: 2});
};
GEN.kb_wort = () => B.kbwort({w: pick(KBWORT)});

B.kbausw = ({n, k, art}) => {
  const w = {team: tief(n, k), rang: fallend(n, k), code: n ** k};
  const warum = {
    team: {rang: 'Mit Reihenfolge gez\u00e4hlt, aber in einer Gruppe ist sie egal.', code: 'Mit Reihenfolge und Wiederholung gez\u00e4hlt.'},
    rang: {team: 'Ohne Reihenfolge gez\u00e4hlt, aber der erste Platz ist nicht der letzte.', code: 'So k\u00f6nnte dieselbe Person mehrere Pl\u00e4tze belegen.'},
    code: {rang: 'Ohne Wiederholung gez\u00e4hlt, hier darf ein Zeichen mehrmals vorkommen.', team: 'Ohne Reihenfolge und ohne Wiederholung gez\u00e4hlt.'}}[art];
  const frage = {team: `Aus ${n} Personen wird eine Gruppe von ${k} gebildet. Wie viele Gruppen sind m\u00f6glich?`,
    rang: `${n} Personen laufen um die Wette. Auf wie viele Arten lassen sich die ersten ${k} Pl\u00e4tze besetzen?`,
    code: `Ein Code hat ${k} Stellen, an jeder steht eines von ${n} Zeichen. Zeichen d\u00fcrfen mehrmals vorkommen. Wie viele Codes gibt es?`}[art];
  const weg = {team: [T`Reihenfolge egal, niemand doppelt: $${binT(n, k)} = \frac{${abwaerts(n, k)}}{${abwaerts(k, k)}} = ${zahl(w.team, 10)}$.`],
    rang: [T`Reihenfolge z\u00e4hlt, niemand doppelt: $${abwaerts(n, k)} = ${zahl(w.rang, 10)}$.`],
    code: [T`Reihenfolge z\u00e4hlt, Wiederholung erlaubt: $${n}^${k} = ${zahl(w.code, 10)}$.`]}[art];
  return sc('komb', {frage, ok: zg(w[art], {team: 'Reihenfolge egal, keine Wiederholung.', rang: 'Reihenfolge z\u00e4hlt, keine Wiederholung.', code: 'Reihenfolge z\u00e4hlt, Wiederholung erlaubt.'}[art]),
    falsch: [...Object.keys(warum).map(x => zg(w[x], warum[x])), zg(n * k, 'Die beiden Zahlen nur malgenommen.'), art === 'code' ? zg(k ** n, 'Basis und Exponent vertauscht.') : zg(fak(k), T`Das sind nur die Reihenfolgen der $${k}$ Gew\u00e4hlten.`)],
    hinweis: 'Z\u00e4hlt die Reihenfolge? Darf etwas mehrmals vorkommen?', zw: {team: 'Reihenfolge egal', rang: 'Reihenfolge z\u00e4hlt', code: 'Reihenfolge z\u00e4hlt, Wiederholung erlaubt'}[art], weg,
    chk: {orakel: 'kb_ausw', n, k, art}, min: 2});
};
GEN.kb_ausw = () => { const art = pick(['team', 'team', 'rang', 'code']), k = rnd(2, 4); return B.kbausw({n: art === 'code' ? rnd(3, 10) : rnd(6, 12), k, art}); };

B.kbgruppe = ({a, b, k, l}) => {
  const x = tief(a, k), y = tief(b, l);
  return sc('komb', {frage: `Ein Team besteht aus ${k} Personen vom Bau und ${l} aus der Planung. Zur Wahl stehen ${a} vom Bau und ${b} aus der Planung. Wie viele Teams sind m\u00f6glich?`,
    ok: zg(x * y, 'Jede Gruppe einzeln gez\u00e4hlt, dann malgenommen.'),
    falsch: [zg(x + y, 'Zusammengez\u00e4hlt, aber jede Auswahl vom Bau passt zu jeder aus der Planung.'), zg(tief(a + b, k + l), 'Alle Teams dieser Gr\u00f6sse, egal aus welcher Gruppe.'),
      zg(fallend(a, k) * fallend(b, l), 'Mit Reihenfolge gez\u00e4hlt.'), zg(a * b, 'Nur je eine Person gew\u00e4hlt.')],
    hinweis: T`$\binom{a}{k} \cdot \binom{b}{l}$.`, zw: T`$${binT(a, k)} = ${x}$`,
    weg: [T`Bau: $${binT(a, k)} = ${x}$. Planung: $${binT(b, l)} = ${y}$.`, T`$${x} \cdot ${y} = ${zahl(x * y, 10)}$.`],
    chk: {orakel: 'kb_gruppe', a, b, k, l}, min: 2});
};
GEN.kb_gruppe = () => B.kbgruppe({a: rnd(4, 8), b: rnd(4, 6), k: rnd(2, 3), l: 2});

B.kbmind = ({a, b, k}) => {
  const alle = tief(a + b, k), ohne = tief(a, k);
  return sc('komb', {frage: `Aus ${a} Personen vom Bau und ${b} aus der Planung werden ${k} gew\u00e4hlt. Wie viele Gruppen enthalten mindestens eine Person aus der Planung?`,
    ok: zg(alle - ohne, 'Alle Gruppen minus die ohne Planung.'),
    falsch: [zg(alle, 'Das sind alle Gruppen, auch solche ohne Planung.'), zg(ohne, 'Das sind die Gruppen ohne Planung.'), zg(b * tief(a, k - 1), 'Das ist genau eine Person aus der Planung.'),
      zg(b * tief(a + b - 1, k - 1), 'Zuerst eine Person gesetzt, dann aufgef\u00fcllt: Gruppen mit mehreren aus der Planung z\u00e4hlen so mehrfach.')],
    hinweis: 'Alle minus keine.', zw: T`alle: $${binT(a + b, k)} = ${zahl(alle, 10)}$`,
    weg: [T`Alle: $${binT(a + b, k)} = ${zahl(alle, 10)}$. Ohne Planung: $${binT(a, k)} = ${zahl(ohne, 10)}$.`, T`$${zahl(alle, 10)} - ${zahl(ohne, 10)} = ${zahl(alle - ohne, 10)}$.`],
    chk: {orakel: 'kb_mind', a, b, k}, min: 2});
};
GEN.kb_mind = () => B.kbmind({a: rnd(4, 8), b: rnd(2, 5), k: rnd(3, 4)});

const KBBEG = [
  {f: 'Wann nimmst du Anzahlen mal?', ok: ['wenn Entscheidungen aufeinander folgen', 'Jede M\u00f6glichkeit passt zu jeder folgenden.'],
    falsch: [['wenn sich die F\u00e4lle ausschliessen', 'Dann z\u00e4hlt man zusammen.'], ['wenn die Reihenfolge egal ist', 'Dann teilt man durch die Reihenfolgen.'], ['immer, wenn zwei Zahlen gegeben sind und man sie verkn\u00fcpft', 'Es kommt auf \u00abund danach\u00bb oder \u00abentweder oder\u00bb an.']],
    h: 'Und danach.', z: 'nacheinander'},
  {f: 'Bei welcher Auswahl ist die Reihenfolge egal?', ok: ['bei den Zahlen im Lotto', 'Gezogen ist gezogen, die Reihenfolge \u00e4ndert den Tipp nicht.'],
    falsch: [['bei einem PIN', '1234 ist ein anderer PIN als 4321.'], ['bei den Pl\u00e4tzen eines Rennens', 'Der erste Platz ist nicht der letzte.'], ['bei einer Telefonnummer', 'Vertauschte Ziffern sind eine andere Nummer.']],
    h: 'Vertauschen und schauen, ob sich etwas \u00e4ndert.', z: 'vertauschen'},
  {f: T`Warum teilt man bei $\binom nk$ durch $k!$?`, ok: [T`weil jede Gruppe in $k!$ Reihenfolgen gez\u00e4hlt wurde`, 'So bleibt jede Gruppe genau einmal \u00fcbrig.'],
    falsch: [['weil nichts doppelt vorkommen darf', T`Das steckt schon in $n\,(n - 1) \cdots$.`], [T`weil $k$ Dinge \u00fcbrig bleiben`, T`\u00dcbrig bleiben $n - k$.`], ['damit eine ganze Zahl herauskommt', 'Das stimmt, ist aber nicht der Grund.']],
    h: 'Wie oft kommt dieselbe Gruppe vor?', z: 'gleiche Gruppen'},
  {f: T`Was ist $0!$?`, ok: ['$1$', 'So festgelegt: Es gibt genau eine Art, nichts anzuordnen.'],
    falsch: [['$0$', T`Dann w\u00e4re $\binom nn$ nicht berechenbar.`], ['nicht definiert', T`Es ist festgelegt, sonst g\u00e4be es $\binom n0$ nicht.`], [T`$\infty$`, 'Fakult\u00e4ten sind immer endlich.']],
    h: T`$\binom nn = 1$.`, z: 'festgelegt'},
  {f: T`Welche Zahl ist gleich gross wie $\binom{10}{3}$?`, ok: [T`$\binom{10}{7}$`, 'Wer 3 ausw\u00e4hlt, l\u00e4sst genau 7 zur\u00fcck.'],
    falsch: [[T`$\binom{7}{3}$`, 'Die obere Zahl muss gleich bleiben.'], [T`$\binom{10}{6}$`, T`$10 - 3 = 7$, nicht $6$.`], [T`$\binom{3}{10}$`, 'Aus 3 kann man keine 10 w\u00e4hlen, das ist 0.']],
    h: T`$\binom nk = \binom n{n - k}$.`, z: 'was \u00fcbrig bleibt'}
];
GEN.kb_begriff = () => ausListe('komb', KBBEG);
RF.komb = [
  [T`$\binom 52 = 10$`, true, T`$\frac{5 \cdot 4}{2 \cdot 1} = 10$.`],
  [T`$5! = 5 \cdot 4!$`, true, T`$5! = 5 \cdot 4 \cdot 3 \cdot 2 \cdot 1$.`],
  ['Aus 10 Personen gibt es mehr Dreiergruppen als Siebenergruppen.', false, 'Gleich viele: Jede Dreiergruppe l\u00e4sst eine Siebenergruppe \u00fcbrig.'],
  [T`Ein Code aus vier Ziffern hat $4^{10}$ M\u00f6glichkeiten.`, false, T`Vier Stellen mit je zehn Ziffern: $10^4$.`],
  [T`$(2 + 3)! = 2! + 3!$`, false, T`$120$ gegen $8$.`],
  ['Drei verschiedene Bilder lassen sich auf 6 Arten nebeneinander aufh\u00e4ngen.', true, T`$3! = 6$.`]
];
GEN.rf_komb = () => rf('komb');
GEN.kette_komb = () => kette('komb', 'Z\u00e4hlen mit System', 'Und danach, Auswahl, zwei Gruppen, mindestens eine.', [GEN.kb_prod(), GEN.kb_ausw(), GEN.kb_gruppe(), GEN.kb_mind()]);

// ---------- 23 Wahrscheinlichkeit ----------
const wk = (v, warum) => (v > 5e-5 && v < 0.99995 ? {text: M(zahl(v, 4)), wert: r6(v), warum} : null);
B.waurne = ({r, b, art, zur}) => {
  const n = r + b, w = d => { const gg = r / n * (r - d) / (n - d), g1 = r / n * b / (n - d); return {gg, ver: 2 * g1, mind: 1 - gg, g1}; };
  const d = zur ? 0 : 1, x = w(d), y = w(1 - d);
  const frage = {gg: 'Wie wahrscheinlich sind beide gut?', ver: 'Wie wahrscheinlich ist genau eine defekt?', mind: 'Wie wahrscheinlich ist mindestens eine defekt?'}[art];
  const pfad = T`\frac{${r}}{${n}} \cdot \frac{${r - d}}{${n - d}}`;
  const weg = {gg: [T`Entlang des Pfads malnehmen: $${pfad} = ${zahl(x.gg, 4)}$.`],
    ver: [T`Zwei Pfade: $\frac{${r}}{${n}} \cdot \frac{${b}}{${n - d}} + \frac{${b}}{${n}} \cdot \frac{${r}}{${n - d}} = ${zahl(x.ver, 4)}$.`],
    mind: [T`Beide gut: $${pfad} = ${zahl(x.gg, 4)}$.`, T`Mindestens eine defekt: $1 - ${zahl(x.gg, 4)} = ${zahl(x.mind, 4)}$.`]}[art];
  const mehr = {gg: [wk(1 - x.gg, 'Das ist mindestens eine defekte.'), wk(r / n, 'Das ist nur der erste Zug.'), wk(2 * r / n, 'Zusammengez\u00e4hlt statt malgenommen.')],
    ver: [wk(x.g1, 'Nur eine Reihenfolge gez\u00e4hlt, es gibt zwei.'), wk(x.gg, 'Das sind zwei gute.'), wk(x.mind, 'Das ist mindestens eine defekte.')],
    mind: [wk(x.gg, 'Das ist keine defekte.'), wk(x.ver, 'Das ist genau eine defekte.'), wk(2 * b / n, 'Zusammengez\u00e4hlt: Beide defekt z\u00e4hlt so doppelt.')]}[art];
  return sc('wahr', {frage: `In einer Schachtel liegen ${r} gute und ${b} defekte Sicherungen. ${zur ? 'Du nimmst eine heraus, legst sie zur\u00fcck und nimmst noch eine.' : 'Du nimmst nacheinander zwei heraus, ohne sie zur\u00fcckzulegen.'} ${frage}`,
    ok: wk(x[art], {gg: 'Entlang des Pfads malgenommen.', ver: 'Beide passenden Pfade zusammengez\u00e4hlt.', mind: '1 minus keine defekte.'}[art]),
    falsch: [wk(y[art], zur ? 'Ohne Zur\u00fccklegen gerechnet.' : 'Mit Zur\u00fccklegen gerechnet, die Br\u00fcche \u00e4ndern sich aber.'), ...mehr],
    hinweis: 'Baumdiagramm: entlang malnehmen, passende Pfade zusammenz\u00e4hlen.', zw: T`erster Zug $\frac{${r}}{${n}}$`, weg, chk: {orakel: 'wa_urne', r, b, art, zur}, min: 2});
};
GEN.wa_urne = () => B.waurne({r: rnd(3, 9), b: rnd(2, 6), art: pick(['gg', 'ver', 'mind']), zur: rnd(0, 2) === 0});

B.wamind = ({p, n}) => {
  const q = p / 100, kein = (1 - q) ** n;
  return sc('wahr', {frage: `Jede von ${n} Lampen f\u00e4llt im ersten Jahr mit ${p} % aus, alle unabh\u00e4ngig voneinander. Wie wahrscheinlich f\u00e4llt mindestens eine aus?`,
    ok: wk(1 - kein, '1 minus \u00abkeine f\u00e4llt aus\u00bb.'),
    falsch: [wk(kein, 'Das ist die Wahrscheinlichkeit, dass keine ausf\u00e4llt.'), wk(n * q, 'Zusammengez\u00e4hlt: Mehrere Ausf\u00e4lle z\u00e4hlen so doppelt.'), wk(n * q * (1 - q) ** (n - 1), 'Das ist genau eine.'),
      wk(q, 'Das ist eine einzelne Lampe.'), wk(1 - q, 'Eine einzelne Lampe h\u00e4lt so.')],
    hinweis: T`$1 - (1 - p)^n$.`, zw: T`keine: $${zahl(1 - q)}^{${n}} = ${zahl(kein, 4)}$`,
    weg: [T`Keine f\u00e4llt aus: $${zahl(1 - q)}^{${n}} = ${zahl(kein, 4)}$.`, T`Mindestens eine: $1 - ${zahl(kein, 4)} = ${zahl(1 - kein, 4)}$.`],
    chk: {orakel: 'wa_mind', p: q, n}, min: 2});
};
GEN.wa_mind = () => B.wamind({p: pick([1, 2, 3, 4, 5, 8, 10]), n: rnd(4, 20)});

B.waanz = ({p, pT, ziel, was}) => {
  const n = Math.ceil(Math.log(1 - ziel) / Math.log(1 - p) - 1e-9), z = Math.round(ziel * 100);
  return sc('wahr', {frage: T`${was} Die Wahrscheinlichkeit pro Versuch ist $${pT}$. Wie viele Versuche braucht es, damit mit mindestens ${z} % mindestens einer gelingt?`,
    ok: zg(n, T`$1 - (1 - p)^n \ge ${zahl(ziel)}$ nach $n$ aufgel\u00f6st und aufgerundet.`),
    falsch: [zg(Math.ceil(ziel / p - 1e-9), 'Anteil durch Wahrscheinlichkeit geteilt, aber Versuche lassen sich nicht einfach zusammenz\u00e4hlen.'), zg(n - 1, 'Abgerundet: Das Ziel wird knapp verfehlt.'),
      zg(Math.ceil(1 / p - 1e-9), 'So viele braucht es im Schnitt f\u00fcr einen Erfolg, nicht f\u00fcr diese Sicherheit.'), zg(2 * n, 'Doppelt so viele wie n\u00f6tig.')],
    hinweis: T`$(1 - p)^n \le 1 - ${zahl(ziel)}$, dann logarithmieren.`, zw: T`$(1 - p)^n \le ${zahl(1 - ziel)}$`,
    weg: [T`Keiner gelingt: $\left(1 - ${pT}\right)^n \le ${zahl(1 - ziel)}$.`, T`$n \ge \frac{\ln ${zahl(1 - ziel)}}{\ln\left(1 - ${pT}\right)} = ${zahl(Math.log(1 - ziel) / Math.log(1 - p), 4)}$, also $${n}$ Versuche.`],
    chk: {orakel: 'wa_anz', p, ziel}, min: 3});
};
GEN.wa_anz = () => { const [p, pT, was] = pick([[1 / 6, T`\frac16`, 'Du w\u00fcrfelst, bis eine Sechs kommt.'], [0.1, '0.1', 'Ein Los gewinnt selten.'], [0.2, '0.2', 'Eine Funkverbindung kommt nicht immer zustande.'], [0.25, '0.25', 'Du r\u00e4tst bei Fragen mit vier Antworten.'], [0.3, '0.3', 'Ein Wurf auf den Korb trifft nicht immer.'], [0.05, '0.05', 'Ein seltener Fehler soll beim Testen einmal auftreten.']]); return B.waanz({p, pT, was, ziel: pick([0.9, 0.95, 0.99])}); };

B.wabayes = ({a, s, f}) => {
  const [x, y, z] = [a / 100, s / 100, f / 100], ja = x * y, fehl = (1 - x) * z, ok = ja / (ja + fehl), N = 10000;
  return sc('wahr', {frage: `${a} % aller Ger\u00e4te sind defekt. Ein Pr\u00fcfstand meldet ${s} % der defekten, aber auch ${f} % der guten. Ein Ger\u00e4t wird gemeldet. Wie wahrscheinlich ist es wirklich defekt?`,
    ok: wk(ok, 'Defekte unter allen gemeldeten.'),
    falsch: [wk(y, 'Das ist die umgekehrte Bedingung: gemeldet unter den defekten.'), wk(ja, 'Defekt und gemeldet, aber bezogen auf alle Ger\u00e4te.'), wk(y / (y + z), 'Vergisst, dass es viel mehr gute als defekte Ger\u00e4te gibt.'),
      wk(fehl / (ja + fehl), 'Das ist der Anteil der Fehlalarme.'), wk(x, 'Das ist der Anteil vor der Pr\u00fcfung.')],
    hinweis: 'Mit 10 000 Ger\u00e4ten rechnen.', zw: T`richtig gemeldet: $${zahl(ja * N, 6)}$`,
    weg: [T`Von 10 000 Ger\u00e4ten sind $${zahl(x * N, 6)}$ defekt, davon $${zahl(ja * N, 6)}$ gemeldet. Von den $${zahl((1 - x) * N, 6)}$ guten sind es $${zahl(fehl * N, 6)}$.`, T`$\frac{${zahl(ja * N, 6)}}{${zahl(ja * N, 6)} + ${zahl(fehl * N, 6)}} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'wa_bayes', a: x, s: y, f: z}, min: 3});
};
GEN.wa_bayes = () => B.wabayes({a: pick([1, 2, 3, 4, 5, 8, 10]), s: pick([80, 85, 90, 95, 98, 99]), f: pick([1, 2, 3, 4, 5, 8, 10])});

B.waoder = ({n, a, b, ab}) => sc('wahr', {frage: `Von ${n} Personen sprechen ${a} Franz\u00f6sisch, ${b} Englisch und ${ab} beides. Wie wahrscheinlich spricht eine zuf\u00e4llig gew\u00e4hlte Person mindestens eine der beiden Sprachen?`,
  ok: wk((a + b - ab) / n, 'Die \u00dcberschneidung einmal abgezogen.'),
  falsch: [wk((a + b) / n, 'Wer beides spricht, ist doppelt gez\u00e4hlt.'), wk((a + b - 2 * ab) / n, 'Das ist genau eine der beiden Sprachen.'), wk(ab / n, 'Das sind nur die mit beiden Sprachen.'), wk((n - a - b + ab) / n, 'Das sind die ohne beide Sprachen.')],
  hinweis: T`$P(A \cup B) = P(A) + P(B) - P(A \cap B)$.`, zw: T`$${a} + ${b} - ${ab}$`,
  weg: [T`Mindestens eine Sprache: $${a} + ${b} - ${ab} = ${a + b - ab}$ Personen.`, T`$\frac{${a + b - ab}}{${n}} = ${zahl((a + b - ab) / n, 4)}$.`],
  chk: {orakel: 'wa_oder', n, a, b, ab}, min: 2});
GEN.wa_oder = () => { const n = pick([20, 25, 30, 40, 50, 60, 80]), ab = rnd(3, Math.floor(n / 4)), a = ab + rnd(2, Math.floor(n / 3)), b = ab + rnd(2, Math.floor(n / 3)); return a + b - ab < n ? B.waoder({n, a, b, ab}) : null; };

B.wared = ({p, q}) => {
  const [x, y] = [p / 100, q / 100], res = 1 - (1 - y) ** 2, ok = x * res;
  return sc('wahr', {frage: `Eine Anlage l\u00e4uft, wenn die Steuerung l\u00e4uft (${p} %) und mindestens eine von zwei Pumpen (je ${q} %). Alle Ausf\u00e4lle sind unabh\u00e4ngig. Wie wahrscheinlich l\u00e4uft die Anlage?`,
    ok: wk(ok, 'Steuerung mal \u00abmindestens eine Pumpe\u00bb.'),
    falsch: [wk(x * y * y, 'So m\u00fcssten beide Pumpen laufen.'), wk(x * y, 'Nur mit einer Pumpe gerechnet.'), wk(1 - (1 - x) * (1 - y) ** 2, 'Auch die Steuerung als Reserve behandelt.'), wk(res, 'Die Steuerung ist vergessen.')],
    hinweis: 'Reserve: Ausf\u00e4lle malnehmen. Alles n\u00f6tig: Wahrscheinlichkeiten malnehmen.', tol: 0.002, zw: T`beide Pumpen aus: $${zahl((1 - y) ** 2, 4)}$`,
    weg: [T`Mindestens eine Pumpe: $1 - ${zahl(1 - y)}^2 = ${zahl(res, 5)}$.`, T`Mit der Steuerung: $${zahl(x)} \cdot ${zahl(res, 5)} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'wa_red', p: x, q: y}, min: 3});
};
GEN.wa_red = () => B.wared({p: pick([90, 92, 95, 96, 97, 98]), q: pick([70, 75, 80, 85, 90])});

const WABEG = [
  {f: 'Wann darfst du g\u00fcnstige durch m\u00f6gliche F\u00e4lle teilen?', ok: ['wenn alle F\u00e4lle gleich wahrscheinlich sind', 'Das ist die Bedingung von Laplace.'],
    falsch: [['immer, wenn man die m\u00f6glichen F\u00e4lle abz\u00e4hlen kann', 'Bei zwei W\u00fcrfeln sind die elf Summen nicht gleich wahrscheinlich.'], ['nur bei W\u00fcrfeln und Karten', 'Es geht \u00fcberall, wo die F\u00e4lle gleich wahrscheinlich sind.'], ['wenn es weniger als 100 F\u00e4lle sind', 'Die Anzahl spielt keine Rolle.']],
    h: 'Laplace.', z: 'gleich wahrscheinlich'},
  {f: 'Was machst du entlang eines Pfads im Baumdiagramm?', ok: ['malnehmen', 'Jeder Schritt nimmt einen Teil vom vorherigen.'],
    falsch: [['zusammenz\u00e4hlen', 'Das macht man mit verschiedenen Pfaden.'], ['den kleinsten Wert nehmen', 'Der Pfad ist noch unwahrscheinlicher als sein kleinster Ast.'], ['das Mittel bilden', 'Ein Mittel hat hier keine Bedeutung.']],
    h: 'Und danach.', z: 'ein Teil vom Teil'},
  {f: T`Was bedeutet $P(A \mid B)$?`, ok: [T`die Wahrscheinlichkeit von $A$, wenn $B$ schon eingetreten ist`, T`Man schaut nur noch auf die F\u00e4lle mit $B$.`],
    falsch: [[T`die Wahrscheinlichkeit, dass $A$ und $B$ eintreten`, T`Das ist $P(A \cap B)$.`], [T`die Wahrscheinlichkeit, dass $A$ oder $B$ eintritt`, T`Das ist $P(A \cup B)$.`], [T`$P(A)$ geteilt durch $P(B)$`, T`Oben steht $P(A \cap B)$, nicht $P(A)$.`]],
    h: 'Der Strich heisst \u00abwenn\u00bb.', z: T`$B$ ist bekannt`},
  {f: 'Was heisst \u00abunabh\u00e4ngig\u00bb?', ok: ['Das eine Ereignis \u00e4ndert die Wahrscheinlichkeit des anderen nicht.', T`$P(A \mid B) = P(A)$.`],
    falsch: [['Beide k\u00f6nnen nicht zusammen eintreten.', 'Das heisst unvereinbar.'], ['Beide sind gleich wahrscheinlich.', 'Das hat damit nichts zu tun.'], ['Beide zusammen ergeben 1.', 'Das gilt f\u00fcr ein Ereignis und sein Gegenereignis.']],
    h: 'Verr\u00e4t das eine etwas \u00fcber das andere?', z: '\u00e4ndert nichts'},
  {f: 'Eine M\u00fcnze zeigt f\u00fcnfmal hintereinander Kopf. Wie wahrscheinlich ist beim n\u00e4chsten Wurf Zahl?', ok: [T`$\frac12$`, 'Die M\u00fcnze hat kein Ged\u00e4chtnis, die W\u00fcrfe sind unabh\u00e4ngig.'],
    falsch: [[T`mehr als $\frac12$, Zahl ist jetzt f\u00e4llig`, 'Das ist der Irrtum vieler Gl\u00fccksspieler.'], [T`weniger als $\frac12$, Kopf hat einen Lauf`, 'Fr\u00fchere W\u00fcrfe \u00e4ndern nichts.'], [T`$\frac{1}{64}$`, 'So wahrscheinlich ist sechsmal hintereinander Kopf.']],
    h: 'Unabh\u00e4ngige W\u00fcrfe.', z: 'kein Ged\u00e4chtnis'}
];
GEN.wa_begriff = () => ausListe('wahr', WABEG);
RF.wahr = [
  ['Alle \u00c4ste aus einem Punkt im Baumdiagramm geben zusammen 1.', true, 'Irgendetwas passiert immer.'],
  [T`Aus $P(A) = 0.3$ folgt $P(\bar A) = 0.7$.`, true, T`$P(\bar A) = 1 - P(A)$.`],
  [T`$P(A \cup B) = P(A) + P(B)$ gilt immer.`, false, 'Nur wenn beide nicht zusammen eintreten k\u00f6nnen, sonst z\u00e4hlt die \u00dcberschneidung doppelt.'],
  ['Zwei W\u00fcrfel zeigen die Summen 7 und 12 gleich oft.', false, 'F\u00fcr 7 gibt es sechs Paare, f\u00fcr 12 nur eines.'],
  ['Unvereinbare Ereignisse sind immer unabh\u00e4ngig.', false, 'Tritt das eine ein, ist das andere ausgeschlossen. Das verr\u00e4t sehr viel.'],
  ['Ein Ereignis mit der Wahrscheinlichkeit 0.001 kann trotzdem eintreten.', true, 'Im Schnitt einmal in 1000 Versuchen.']
];
GEN.rf_wahr = () => rf('wahr');
GEN.kette_wahr = () => kette('wahr', 'Sicherungen, Lampen und ein Pr\u00fcfstand', 'Zwei Z\u00fcge, mindestens eine, Fehlalarm, Reserve.', [GEN.wa_urne(), GEN.wa_mind(), GEN.wa_bayes(), GEN.wa_red()]);

// ---------- 24 Zufallsgroessen und Verteilungen ----------
const pmf = (n, p, k) => tief(n, k) * p ** k * (1 - p) ** (n - k);
const cdf = (n, p, k) => { let s = 0; for (let i = 0; i <= k; i++) s += pmf(n, p, i); return s; };
// Flaeche links von z unter der Glockenkurve: Simpson von 0 bis z
const PHI = z => { const n = 400, h = z / n, g = x => Math.exp(-x * x / 2) / Math.sqrt(2 * PI); let s = g(0) + g(z); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * g(i * h); return 0.5 + s * h / 3; };
B.veerw = ({w, p, e}) => {
  const E = w[0] * p[0] + w[1] * p[1], ok = E - e;
  const o = (v, warum) => ({text: M((v > 0 ? '+' : '') + zahl(v, 4)) + ' Franken', wert: r6(v), warum});
  return sc('vert', {frage: `Ein Spiel zahlt ${w[0]} Franken mit der Wahrscheinlichkeit ${p[0]}, ${w[1]} Franken mit ${p[1]} und sonst nichts. Der Einsatz ist ${e} Franken. Welcher Gewinn ist pro Spiel zu erwarten?`,
    ok: o(ok, 'Erwartete Auszahlung minus Einsatz.'),
    falsch: [o(E, 'Der Einsatz ist vergessen.'), o((w[0] + w[1]) / 3 - e, 'Auszahlungen ohne ihre Wahrscheinlichkeiten gemittelt.'), o(w[0] * p[0] - e, 'Die zweite Auszahlung fehlt.'), o(-ok, 'Vorzeichen: So viel gewinnt die andere Seite.')],
    hinweis: T`$\sum x_i\,p_i$ minus Einsatz.`, zw: T`Auszahlung im Schnitt $${zahl(E)}$`,
    weg: [T`$${w[0]} \cdot ${p[0]} + ${w[1]} \cdot ${p[1]} = ${zahl(E)}$ Franken Auszahlung im Schnitt.`, T`$${zahl(E)} - ${e} = ${zahl(ok)}$ Franken.`],
    chk: {orakel: 've_erw', w, p, e}, min: 2});
};
GEN.ve_erw = () => { const w = [pick([10, 20, 50]), pick([2, 4, 5])], p = [pick([0.05, 0.1]), pick([0.2, 0.25, 0.3])], e = pick([1, 2, 3, 5]); return Math.abs(w[0] * p[0] + w[1] * p[1] - e) < 0.05 ? null : B.veerw({w, p, e}); };

B.vesig = ({w, p}) => {
  const m = w.reduce((s, x, i) => s + x * p[i], 0), q = w.reduce((s, x, i) => s + x * x * p[i], 0), v = q - m * m, ok = Math.sqrt(v);
  const o = (z, warum) => ({text: M(zahl(z, 4)), wert: r6(z), warum}), g = w.reduce((s, x) => s + x, 0) / w.length;
  return sc('vert', {fig: T`$\begin{array}{l|${'c'.repeat(w.length)}}x_i & ${w.join(' & ')}\\\hline p_i & ${p.join(' & ')}\end{array}$`, frage: 'Wie gross ist die Standardabweichung dieser Zufallsgr\u00f6sse?',
    ok: o(ok, T`$\sqrt{\sum x_i^2\,p_i - \mu^2}$.`),
    falsch: [o(v, 'Das ist die Varianz, die Wurzel fehlt.'), o(Math.sqrt(q), T`$\mu^2$ ist nicht abgezogen.`), o(w.reduce((s, x, i) => s + Math.abs(x - m) * p[i], 0), 'Betr\u00e4ge der Abweichungen statt Quadrate.'),
      o(Math.sqrt(w.reduce((s, x) => s + (x - g) ** 2, 0) / w.length), 'Ohne die Wahrscheinlichkeiten gerechnet.'), o(m, 'Das ist der Erwartungswert.')],
    hinweis: T`Zuerst $\mu$, dann $\sum x_i^2\,p_i$.`, zw: T`$\mu = ${zahl(m)}$`,
    weg: [T`$\mu = ${w.map((x, i) => x + ' \\cdot ' + p[i]).join(' + ')} = ${zahl(m)}$.`, T`$\sum x_i^2\,p_i = ${zahl(q)}$, also $\sigma = \sqrt{${zahl(q)} - ${zahl(m)}^2} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 've_sig', w, p}, min: 3});
};
GEN.ve_sig = () => { const a = rnd(0, 3), b = a + rnd(1, 4); return B.vesig({w: [a, b, b + rnd(1, 6)], p: pick([[0.1, 0.2, 0.7], [0.2, 0.5, 0.3], [0.25, 0.5, 0.25], [0.4, 0.4, 0.2], [0.1, 0.6, 0.3], [0.5, 0.3, 0.2], [0.7, 0.2, 0.1]])}); };

B.vebin = ({n, q, k, art}) => {
  const p = q / 100, g = pmf(n, p, k), h = cdf(n, p, k), u = cdf(n, p, k - 1), wort = {genau: 'genau', hoch: 'h\u00f6chstens', mind: 'mindestens'}[art];
  const ok = {genau: g, hoch: h, mind: 1 - u}[art];
  const falsch = {genau: [wk(g / tief(n, k), T`$\binom nk$ fehlt, das ist nur ein einzelner Pfad.`), wk(h, T`Das ist h\u00f6chstens $${k}$.`), wk(1 - u, T`Das ist mindestens $${k}$.`), wk(tief(n, k) * p ** (n - k) * (1 - p) ** k, T`$p$ und $1 - p$ vertauscht.`)],
    hoch: [wk(g, T`Das ist genau $${k}$.`), wk(u, T`Das ist weniger als $${k}$, die $${k}$ geh\u00f6rt aber dazu.`), wk(1 - h, T`Das ist mehr als $${k}$.`), wk(1 - u, T`Das ist mindestens $${k}$.`)],
    mind: [wk(1 - h, T`Das ist mehr als $${k}$, die $${k}$ geh\u00f6rt aber dazu.`), wk(g, T`Das ist genau $${k}$.`), wk(h, T`Das ist h\u00f6chstens $${k}$.`), wk(u, T`Das ist weniger als $${k}$.`)]}[art];
  const summe = (a, b) => (a === b ? T`P(X = ${a})` : T`P(X = ${a}) + \dots + P(X = ${b})`);
  const weg = {genau: [T`$${binT(n, k)} \cdot ${zahl(p)}^{${k}} \cdot ${zahl(1 - p)}^{${n - k}} = ${zahl(g, 4)}$.`],
    hoch: [T`$P(X \le ${k}) = ${summe(0, k)} = ${zahl(h, 4)}$.`],
    mind: [T`Gegenteil: $P(X \le ${k - 1}) = ${zahl(u, 4)}$.`, T`$P(X \ge ${k}) = 1 - ${zahl(u, 4)} = ${zahl(1 - u, 4)}$.`]}[art];
  return sc('vert', {frage: `${q} % der LED eines grossen Postens sind defekt. Du nimmst ${n}. Wie wahrscheinlich sind ${wort} ${k} defekt?`,
    ok: wk(ok, {genau: 'Binomialformel mit allen drei Teilen.', hoch: T`Alles von $0$ bis $${k}$ zusammengez\u00e4hlt.`, mind: T`$1 - P(X \le ${k - 1})$.`}[art]), falsch,
    hinweis: {genau: T`$\binom nk\,p^k\,(1 - p)^{n - k}$.`, hoch: 'Alle Werte von 0 bis zur Grenze.', mind: T`$1 - P(X \le k - 1)$.`}[art], zw: T`$n = ${n}$, $p = ${zahl(p)}$, $k = ${k}$`, weg,
    chk: {orakel: 've_bin', n, p, k, art}, min: 3});
};
GEN.ve_bin = () => { const n = rnd(5, 20), q = pick([5, 10, 20, 25, 30, 40]), mu = n * q / 100, k = Math.max(2, rnd(Math.floor(mu) - 1, Math.ceil(mu) + 1)); return k < n ? B.vebin({n, q, k, art: pick(['genau', 'hoch', 'mind'])}) : null; };

B.vekenn = ({n, q}) => {
  const p = q / 100, v = n * p * (1 - p), ok = Math.sqrt(v), o = (z, warum) => ({text: M(zahl(z, 4)), wert: r6(z), warum});
  return sc('vert', {frage: T`$X$ ist binomialverteilt mit $n = ${n}$ und $p = ${zahl(p)}$. Wie gross ist die Standardabweichung?`,
    ok: o(ok, T`$\sqrt{np(1 - p)}$.`), falsch: [o(v, 'Das ist die Varianz, die Wurzel fehlt.'), o(n * p, 'Das ist der Erwartungswert.'), o(Math.sqrt(n * p), T`Der Faktor $1 - p$ fehlt.`), o(Math.sqrt(n) * p * (1 - p), T`Die Wurzel gilt f\u00fcr alles, nicht nur f\u00fcr $n$.`)],
    hinweis: T`$\sigma = \sqrt{np(1 - p)}$.`, zw: T`$np = ${zahl(n * p)}$`, weg: [T`$\sigma = \sqrt{${n} \cdot ${zahl(p)} \cdot ${zahl(1 - p)}} = \sqrt{${zahl(v)}} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 've_kenn', n, p}, min: 1});
};
GEN.ve_kenn = () => B.vekenn({n: pick([20, 25, 36, 50, 64, 80, 100, 150, 200, 400]), q: pick([5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 90])});

const VNORM = [[100, 5, '\\Omega', 'Der Widerstandswert eines Postens'], [10, 0.5, '\\mathrm{h}', 'Die Laufzeit eines Akkus'], [250, 20, '\\mathrm{ms}', 'Die Reaktionszeit einer Person'], [50, 4, '\\mathrm{mm}', 'Die L\u00e4nge eines zugeschnittenen St\u00fccks'], [230, 6, '\\mathrm{V}', 'Die Spannung an einer Steckdose'], [70, 8, '\\mathrm{kg}', 'Das Gewicht der S\u00e4cke auf einer Palette']];
B.venorm = ({m, s, e, was, z1, z2, art}) => {
  const a = m + z1 * s, b = m + z2 * s, gr = x => T`${zahl(x)}\,${e}`;
  const ok = {unter: PHI(z1), ueber: 1 - PHI(z1), zwischen: PHI(z2) - PHI(z1)}[art];
  const frage = {unter: T`Welcher Anteil liegt unter $${gr(a)}$?`, ueber: T`Welcher Anteil liegt \u00fcber $${gr(a)}$?`, zwischen: T`Welcher Anteil liegt zwischen $${gr(a)}$ und $${gr(b)}$?`}[art];
  const falsch = art === 'zwischen' ? [wk(PHI(z2), T`Der Teil unter $${gr(a)}$ ist nicht abgezogen.`), wk(1 - ok, 'Das ist der Anteil ausserhalb.'), wk(PHI(z1), T`Das ist der Anteil unter $${gr(a)}$.`), wk(PHI(z2 / s) - PHI(z1 / s), 'Durch die Varianz statt durch die Standardabweichung geteilt.')]
    : [wk(1 - ok, 'Das ist die andere Seite.'), wk(Math.abs(0.5 - ok), 'Das ist nur die Fl\u00e4che bis zur Mitte.'), wk(art === 'unter' ? PHI(z1 / s) : 1 - PHI(z1 / s), 'Durch die Varianz statt durch die Standardabweichung geteilt.'), wk(2 * Math.min(ok, 1 - ok), 'Beide Seiten zusammengez\u00e4hlt.')];
  const phiT = z => T`\Phi(${zahl(z)}) = ${zahl(PHI(z), 4)}`;
  const weg = {unter: [T`$z = \frac{${zahl(a)} - ${m}}{${s}} = ${zahl(z1)}$.`, T`$${phiT(z1)}$.`], ueber: [T`$z = \frac{${zahl(a)} - ${m}}{${s}} = ${zahl(z1)}$.`, T`$1 - ${phiT(z1).split(' = ')[0]} = 1 - ${zahl(PHI(z1), 4)} = ${zahl(ok, 4)}$.`],
    zwischen: [T`$z_1 = ${zahl(z1)}$ und $z_2 = ${zahl(z2)}$.`, T`$\Phi(${zahl(z2)}) - \Phi(${zahl(z1)}) = ${zahl(PHI(z2), 4)} - ${zahl(PHI(z1), 4)} = ${zahl(ok, 4)}$.`]}[art];
  return sc('vert', {frage: T`${was} ist normalverteilt mit $\mu = ${gr(m)}$ und $\sigma = ${gr(s)}$. ${frage}`, ok: wk(ok, 'Standardisiert und die richtige Fl\u00e4che genommen.'), falsch,
    hinweis: T`$z = \frac{x - \mu}{\sigma}$, dann $\Phi(z)$.`, zw: T`$z = ${zahl(z1)}$`, weg, chk: {orakel: 've_norm', m, s, a, b, art}, min: 3});
};
GEN.ve_norm = () => {
  const [m, s, e, was] = pick(VNORM), art = pick(['unter', 'ueber', 'zwischen']), Z = [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5], i = rnd(0, 7);
  return B.venorm({m, s, e, was, art, z1: art === 'zwischen' ? Z[i] : pick(Z), z2: Z[rnd(i + 1, 9)]});
};

B.vequant = ({m, s, e, was, z, q, oben}) => {
  const v = oben ? 1 : -1, ok = m + v * z * s, ander = z > 1.8 ? 1.645 : 1.96;
  const o = (x, warum) => ({text: M(T`${zahl(x, 4)}\,${e}`), wert: r6(x), warum});
  return sc('vert', {frage: T`${was} ist normalverteilt mit $\mu = ${zahl(m)}\,${e}$ und $\sigma = ${zahl(s)}\,${e}$. Welchen Wert ${oben ? '\u00fcbertreffen' : 'unterschreiten'} nur ${q} %?`,
    ok: o(ok, T`$\mu ${oben ? '+' : '-'} ${z} \cdot \sigma$.`),
    falsch: [o(m - v * z * s, 'Auf der falschen Seite der Mitte.'), o(m + v * ander * s, T`$z = ${ander}$ geh\u00f6rt zu ${z > 1.8 ? '5' : '2.5'} %.`), o(m + v * (1 - q / 100) * s, 'Den Anteil statt des passenden z eingesetzt.'), o(m * (1 + v * q / 100), 'Einfach so viele Prozent vom Mittelwert genommen.')],
    hinweis: T`$x = \mu + z\,\sigma$ mit $\Phi(1.282) = 0.9$, $\Phi(1.645) = 0.95$ und $\Phi(1.96) = 0.975$.`, zw: T`$\lvert z\rvert = ${z}$`, tol: 0.005,
    weg: [T`Auf dieser Seite bleiben ${q} %, also $z = ${v * z}$.`, T`$x = ${zahl(m)} ${oben ? '+' : '-'} ${z} \cdot ${zahl(s)} = ${zahl(ok, 4)}$, in $${e}$.`],
    chk: {orakel: 've_quant', m, s, q: q / 100, oben}, min: 3});
};
GEN.ve_quant = () => { const [m, s, e, was] = pick(VNORM), [z, q] = pick([[1.645, 5], [1.96, 2.5], [1.282, 10]]); return B.vequant({m, s, e, was, z, q, oben: rnd(0, 2) > 0}); };

const VEBEG = [
  {f: 'Was sagt der Erwartungswert?', ok: ['den Mittelwert bei vielen Wiederholungen', 'Er gewichtet jeden Wert mit seiner Wahrscheinlichkeit.'],
    falsch: [['das h\u00e4ufigste Ergebnis', 'Das ist der Modus. Beim W\u00fcrfel ist der Erwartungswert 3.5 und kommt nie vor.'], ['das Ergebnis des n\u00e4chsten Versuchs im Voraus', 'Das kann niemand sagen.'], ['den gr\u00f6ssten m\u00f6glichen Wert', 'Er liegt zwischen dem kleinsten und dem gr\u00f6ssten.']],
    h: 'Auf lange Sicht.', z: 'im Schnitt'},
  {f: 'Welche Gr\u00f6sse ist binomialverteilt?', ok: ['die Anzahl Sechsen in 20 W\u00fcrfen', 'Feste Anzahl, zwei Ausg\u00e4nge, immer dieselbe Wahrscheinlichkeit.'],
    falsch: [['die Augenzahl bei einem Wurf', 'Alle sechs Werte sind gleich wahrscheinlich.'], ['die Anzahl W\u00fcrfe bis zur ersten Sechs', 'Die Anzahl Versuche steht nicht fest.'], ['die Anzahl Asse bei f\u00fcnf Karten ohne Zur\u00fccklegen', 'Die Wahrscheinlichkeit \u00e4ndert sich bei jeder Karte.']],
    h: 'Treffer z\u00e4hlen in gleichen Versuchen.', z: T`festes $n$ und $p$`},
  {f: T`Wof\u00fcr steht $\binom nk$ in der Binomialformel?`, ok: [T`f\u00fcr die Anzahl Pfade mit genau $k$ Treffern`, 'Jeder dieser Pfade ist gleich wahrscheinlich.'],
    falsch: [[T`f\u00fcr die Wahrscheinlichkeit von $k$ Treffern`, T`Daf\u00fcr braucht es noch $p^k\,(1 - p)^{n - k}$.`], ['f\u00fcr die Anzahl aller m\u00f6glichen Pfade', T`Das sind $2^n$.`], ['f\u00fcr die Reihenfolge der Treffer', 'Die Reihenfolge ist gerade egal.']],
    h: 'Auf wie viele Arten?', z: 'Pfade z\u00e4hlen'},
  {f: T`Was macht ein gr\u00f6sseres $\sigma$ mit der Glockenkurve?`, ok: ['Sie wird breiter und flacher.', 'Die Fl\u00e4che bleibt 1.'],
    falsch: [['Sie r\u00fcckt nach rechts.', T`Das macht ein gr\u00f6sseres $\mu$.`], ['Sie wird schmaler und h\u00f6her.', T`Das macht ein kleineres $\sigma$.`], ['Die Fl\u00e4che darunter wird gr\u00f6sser.', 'Die Fl\u00e4che ist immer 1.']],
    h: 'Mehr Streuung.', z: 'Breite'},
  {f: T`Was bedeutet $z = -2$?`, ok: ['Der Wert liegt zwei Standardabweichungen unter dem Mittelwert.', T`$z = \frac{x - \mu}{\sigma}$.`],
    falsch: [['Der Wert ist um 2 kleiner als der Mittelwert.', 'Gemessen wird in Standardabweichungen.'], ['Die Wahrscheinlichkeit ist negativ.', 'Negativ ist nur der Abstand zur Mitte.'], ['Der Wert liegt 2 % unter dem Mittelwert.', T`$z$ ist kein Prozentsatz.`]],
    h: 'Abstand zur Mitte.', z: T`in Vielfachen von $\sigma$`},
  {f: 'Ein Binomialtest gibt 0.02, das Signifikanzniveau ist 5 %. Was folgt?', ok: ['Die Nullhypothese wird verworfen.', 'So ein Ergebnis w\u00e4re unter der Annahme zu selten.'],
    falsch: [['Die Nullhypothese ist bewiesen.', 'Ein Test beweist nie etwas, und hier spricht er dagegen.'], ['Die Nullhypothese stimmt mit 2 %.', 'Die 2 % gelten f\u00fcr das Ergebnis, wenn die Annahme stimmt.'], ['Das Niveau muss auf 2 % sinken.', 'Das Niveau legt man vor dem Test fest.']],
    h: 'Kleiner als 5 %.', z: T`$0.02 < 0.05$`}
];
GEN.ve_begriff = () => ausListe('vert', VEBEG);
RF.vert = [
  [T`Bei der Normalverteilung liegen rund 95 % der Werte in $\mu \pm 2\sigma$.`, true, 'Genauer 95.4 %.'],
  [T`F\u00fcr $n = 50$ und $p = 0.1$ ist der Erwartungswert $5$.`, true, T`$\mu = np$.`],
  [T`Bei ganzen Zahlen gilt $P(X \ge 3) = 1 - P(X \le 3)$.`, false, T`Die 3 geh\u00f6rt dazu: $1 - P(X \le 2)$.`],
  ['Der Erwartungswert ist immer ein m\u00f6glicher Wert.', false, 'Beim W\u00fcrfel ist er 3.5.'],
  [T`$\Phi(-1) = 1 - \Phi(1)$`, true, 'Die Glockenkurve ist symmetrisch.'],
  ['Bei der Normalverteilung hat jeder einzelne exakte Wert die Wahrscheinlichkeit 0.', true, 'Nur ein Bereich hat eine Fl\u00e4che.']
];
GEN.rf_vert = () => rf('vert');
GEN.kette_vert = () => kette('vert', 'Vom Gl\u00fccksspiel zur Glockenkurve', 'Erwartungswert, Binomialverteilung, Streuung, Normalverteilung.', [GEN.ve_erw(), GEN.ve_bin(), GEN.ve_kenn(), GEN.ve_norm()]);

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
