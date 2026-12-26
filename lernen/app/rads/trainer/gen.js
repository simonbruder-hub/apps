// Zufallsaufgaben fuer den rads-Drill, Kapitel 2 und 3, Bezeichnungen nach Skript.
(function (root) {
'use strict';
const g0 = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const gcd = (a, b) => g0(a, b) || 1;
const gcdv = arr => arr.reduce(g0, 0) || 1;
class Fr {
  constructor(n, d = 1) { if (d === 0) throw new Error('Division durch 0'); if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); this.n = n / g + 0; this.d = d / g; }
  add(o) { o = F(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = F(o); return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = F(o); return new Fr(this.n * o.n, this.d * o.d); }
  div(o) { o = F(o); return new Fr(this.n * o.d, this.d * o.n); }
  neg() { return new Fr(-this.n, this.d); }
  inv() { return new Fr(this.d, this.n); }
  eq(o) { o = F(o); return this.n === o.n && this.d === o.d; }
  get z() { return this.n === 0; }
  get ganz() { return this.d === 1; }
  tex(gross) { return this.d === 1 ? String(this.n) : (this.n < 0 ? '-' : '') + (gross ? '\\dfrac' : '\\frac') + '{' + Math.abs(this.n) + '}{' + this.d + '}'; }
  s() { return this.d === 1 ? String(this.n) : this.n + '/' + this.d; }
}
const F = (n, d) => n instanceof Fr ? n : new Fr(n, d === undefined ? 1 : d);

let zufall = Math.random;
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const pick = arr => arr[Math.floor(zufall() * arr.length)];
const mischen = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

const t = x => F(x).tex(false);
const tg = x => F(x).tex(true);
const M = rows => '\\begin{bmatrix}' + rows.map(r => r.map(e => typeof e === 'string' ? e : t(e)).join(' & ')).join('\\\\ ') + '\\end{bmatrix}';
const col = v => M(v.map(e => [e]));
const row = v => M([v]);
const mat = A => A.map(r => r.map(x => F(x).s()));
const LAM = '\\lambda';
function poly(cs, v) {
  const deg = cs.length - 1; let out = '';
  cs.forEach((c0, i) => {
    const c = F(c0), p = deg - i; if (c.z) return;
    const neg = c.n < 0, a = neg ? c.neg() : c;
    const body = p === 0 ? a.tex(false) : (a.eq(1) ? '' : a.tex(false)) + v + (p > 1 ? '^' + p : '');
    out += out ? (neg ? ' - ' : ' + ') + body : (neg ? '-' : '') + body;
  });
  return out || '0';
}
function lin(terms) {
  let out = '';
  for (const [c0, sym] of terms) {
    const c = F(c0); if (c.z) continue;
    const neg = c.n < 0, a = neg ? c.neg() : c;
    const body = sym ? (a.eq(1) ? '' : a.tex(false)) + sym : a.tex(false);
    out += out ? (neg ? ' - ' : ' + ') + body : (neg ? '-' : '') + body;
  }
  return out || '0';
}
const par = x => (F(x).n < 0 ? '(' + t(x) + ')' : t(x));
const plus = x => (F(x).z ? '' : F(x).n < 0 ? ' - ' + t(F(x).neg()) : ' + ' + t(x));
const dez = x => { x = F(x); return x.d === 1 ? String(x.n) : String(x.n / x.d); };
const normv = v => { const g = gcdv(v); let u = v.map(x => x / g + 0); const s = u.find(x => x !== 0); if (s < 0) u = u.map(x => -x + 0); return u; };
const parallel = (u, v) => u.every((_, i) => u.every((__, j) => u[i] * v[j] - u[j] * v[i] === 0));

// Wunschpole: im Skript (3.2.1) keine doppelten Pole
function wunsch() {
  if (zufall() < 0.67) {
    let p1 = rnd(-8, -1), p2 = rnd(-8, -1); if (p1 === p2) p2 = p1 - 1; if (p1 < p2) [p1, p2] = [p2, p1];
    return {text: `$${p1}$ und $${p2}$`, a1: -(p1 + p2), a2: p1 * p2, prod: `$(${LAM} + ${-p1})(${LAM} + ${-p2})$`, pole: [[p1, 0], [p2, 0]]};
  }
  const s = rnd(1, 4), w = rnd(1, 3);
  return {text: `$-${s} \\pm ${w === 1 ? '' : w}j$`, a1: 2 * s, a2: s * s + w * w, prod: `$(${LAM} + ${s})^2 + ${w * w}$`, pole: [[-s, w], [-s, -w]]};
}

function sc(thema, o) {
  const opts = [Object.assign({ok: true}, o.ok)];
  for (const f of o.falsch) { if (opts.length === 4) break; if (!f || opts.some(x => x.text === f.text)) continue; opts.push(Object.assign({ok: false}, f)); }
  if (opts.length < 4) return null;
  mischen(opts);
  const min = o.min || 1;
  return {thema, typ: 'sc', fig: o.fig || '', frage: o.frage, optionen: opts, hinweis: o.hinweis, zw: o.zw, rechenweg: o.weg, chk: o.chk || null, min, pkt: o.pkt || Math.max(1, Math.round(min))};
}

const GEN = {};

// ---------- Kapitel 2: Modell und G(s) ----------
GEN.modell = () => {
  const typ = pick(['S', 'T', 'mech', 'mech']);
  if (typ === 'mech') return mechA(pick([F(1, 2), F(1), F(2)]), rnd(1, 4), pick([1, 2, 3, 4, 6]));
  const R = pick([1, 2, 4]), Lw = pick([F(1, 2), F(1), F(2)]), Cw = pick([F(1, 4), F(1, 2), F(2)]);
  const iL = F(1).div(Lw), iC = F(1).div(Cw);
  let A, Amal, fig, gl, zw;
  if (typ === 'S') {
    A = [[F(-R).div(Lw), iL.neg()], [iC, F(0)]];
    Amal = [[F(-R).div(Lw), iL.neg()], [Cw, F(0)]];
    fig = `Serieschwingkreis: Quelle $u$, Widerstand $R = ${R}\\,\\Omega$, Spule $L = ${dez(Lw)}\\,\\mathrm{H}$ und Kondensator $C = ${dez(Cw)}\\,\\mathrm{F}$ in Serie. Zust\u00e4nde $x = \\begin{bmatrix}i\\\\ u_C\\end{bmatrix}$, Ausgang $y = u_C$.`;
    gl = ['Physikalisch: Die Spule bekommt die Spannung, die nach $R$ und $C$ \u00fcbrig bleibt. Der Kondensator wird vom Strom $i$ geladen.',
      'Masche: $L\\,\\dot i = u - Ri - u_C$, also $\\dot i = -\\frac{R}{L}\\,i - \\frac1L\\,u_C + \\frac1L\\,u$.',
      'Kondensator: $C\\,\\dot u_C = i$, also $\\dot u_C = \\frac1C\\,i$.'];
    zw = 'Masche: $L\\,\\dot i = u - Ri - u_C$. Kondensator: $C\\,\\dot u_C = i$. Jetzt durch $L$ und $C$ teilen.';
  } else {
    A = [[F(0), iL.neg()], [iC, F(-1).div(Cw.mul(R))]];
    Amal = [[F(0), iL.neg()], [Cw, Cw.neg().div(R)]];
    fig = `RLC-Tiefpass: Quelle $u$, Spule $L = ${dez(Lw)}\\,\\mathrm{H}$ in Serie, danach Kondensator $C = ${dez(Cw)}\\,\\mathrm{F}$ parallel zum Lastwiderstand $R = ${R}\\,\\Omega$. Zust\u00e4nde $x = \\begin{bmatrix}i\\\\ u_C\\end{bmatrix}$, Ausgang $y = u_C$.`;
    gl = ['Physikalisch: Die Spule sieht die Differenz $u - u_C$. Der Kondensator wird vom Spulenstrom geladen, \u00fcber $R$ fliesst ein Teil ab.',
      'Masche: $L\\,\\dot i = u - u_C$, also $\\dot i = -\\frac1L\\,u_C + \\frac1L\\,u$.',
      'Knoten: $C\\,\\dot u_C = i - \\frac{u_C}{R}$, also $\\dot u_C = \\frac1C\\,i - \\frac{1}{RC}\\,u_C$.'];
    zw = 'Masche: $L\\,\\dot i = u - u_C$. Knoten: $C\\,\\dot u_C = i - \\frac{u_C}{R}$. Jetzt durch $L$ und $C$ teilen.';
  }
  const vz = [[A[0][0], A[0][1].neg()], [A[1][0].neg(), A[1][1]]];
  const tausch = [[A[1][1], A[1][0]], [A[0][1], A[0][0]]];
  const o = (X, warum) => ({text: `$A = ${M(X)}$`, warum, wert: mat(X)});
  return sc('modell', {fig, frage: 'Welche Systemmatrix $A$ gilt?',
    ok: o(A, 'Masche und Knoten aufgestellt, durch $L$ und $C$ geteilt, Reihenfolge $i$, $u_C$.'),
    falsch: [o(Amal, `Mit $C$ multipliziert statt durch $C$ geteilt: $\\frac1C = ${t(iC)}$, nicht $${t(Cw)}$.`),
      o(vz, 'Vorzeichen der Kopplung falsch: $u_C$ bremst den Strom ($-\\frac1L$), der Strom l\u00e4dt den Kondensator ($+\\frac1C$).'),
      o(tausch, 'Zustandsreihenfolge vertauscht. Das g\u00e4lte f\u00fcr $x = \\begin{bmatrix}u_C\\\\ i\\end{bmatrix}$.')],
    hinweis: 'Masche \u00fcber die Spule ($L\\,\\dot i = \\dots$) und Gleichung f\u00fcr den Kondensator ($C\\,\\dot u_C = \\dots$). Dann durch $L$ und $C$ teilen und in der Reihenfolge $i$, $u_C$ ordnen.',
    zw, weg: gl.concat([`Mit Zahlen: $A = ${M(A)}$, $B = ${col([iL, 0])}$, $C = ${row([0, 1])}$.`]),
    chk: {orakel: 'modell', typ, R, L: Lw.s(), C: Cw.s()}, min: 2});
};

function mechA(m, c, k, fig) {
  if (c === k) return null;
    const A = [[F(-c).div(m), F(-k).div(m)], [F(1), F(0)]];
    const o = (X, warum) => ({text: `$A = ${M(X)}$`, warum, wert: mat(X)});
    const falsch = [o([[F(0), F(1)], [F(-k).div(m), F(-c).div(m)]], 'Zustandsreihenfolge vertauscht. Das g\u00e4lte f\u00fcr $x = \\begin{bmatrix}p\\\\ \\dot p\\end{bmatrix}$. Im Skript steht die Geschwindigkeit zuerst.'),
      o([[F(-k).div(m), F(-c).div(m)], [F(1), F(0)]], '$c$ und $k$ vertauscht: Der D\u00e4mpfer wirkt auf die Geschwindigkeit $x_1 = \\dot p$, die Feder auf die Position $x_2 = p$.'),
      o([[F(c).div(m), F(k).div(m)], [F(1), F(0)]], 'Vorzeichen: D\u00e4mpfer und Feder bremsen, beide Eintr\u00e4ge sind negativ.')];
    if (!m.eq(1)) falsch.push(o([[F(-c).mul(m), F(-k).mul(m)], [F(1), F(0)]], 'Mit $m$ multipliziert statt durch $m$ geteilt.'));
    return sc('modell', {fig: fig !== undefined ? fig : `Feder-Masse-D\u00e4mpfer wie im Skript: $m\\,\\ddot p + c\\,\\dot p + k\\,p = f$ mit $m = ${dez(m)}$, $c = ${c}$, $k = ${k}$. Eingang $u = f$, Zust\u00e4nde $x = \\begin{bmatrix}\\dot p\\\\ p\\end{bmatrix}$, Ausgang $y = p$.`,
      frage: 'Welche Systemmatrix $A$ gilt?',
      ok: o(A, 'Nach $\\ddot p$ aufgel\u00f6st, Geschwindigkeit zuerst.'), falsch: mischen(falsch),
      hinweis: 'Nach der h\u00f6chsten Ableitung aufl\u00f6sen: $\\ddot p = \\dots$ Dann $x_1 = \\dot p$ und $x_2 = p$ einsetzen. Die zweite Zeile ist $\\dot x_2 = x_1$.',
      zw: '$\\dot x_1 = \\ddot p = \\frac{1}{m}\\,(f - c\\,x_1 - k\\,x_2)$ und $\\dot x_2 = \\dot p = x_1$. Jetzt die Zahlen einsetzen.',
      weg: ['Physikalisch: Die Kraft beschleunigt die Masse, D\u00e4mpfer und Feder bremsen. Die Position ist das Integral der Geschwindigkeit.',
        '$\\dot x_1 = -\\frac{c}{m}\\,x_1 - \\frac{k}{m}\\,x_2 + \\frac1m\\,f$, $\\dot x_2 = x_1$.',
        `Mit Zahlen: $A = ${M(A)}$, $B = ${col([F(1).div(m), 0])}$, $C = ${row([0, 1])}$, $D = 0$.`,
        `Gleich mitgenommen: $K_{DC} = \\frac1k = ${tg(F(1, k))}$ (Skript 2.4.2).`],
      chk: {orakel: 'modell', typ: 'mech', m: m.s(), c, k}, min: 2});
}

GEN.rnf = () => {
  const a1 = rnd(1, 9), a2 = rnd(1, 12), b1 = pick([0, 1, 1, 2]), b2 = rnd(1, 6);
  if (a1 === a2 || b1 === b2) return null;
  const den = [1, a1, a2], num = [b1, b2];
  const Gt = (n, d) => `\\dfrac{${poly(n, 's')}}{${poly(d, 's')}}`;
  const og = (n, d, warum) => ({text: `$G(s) = ${Gt(n, d)}$`, warum, wert: [n.map(String), d.map(String)]});
  const v = rnd(0, 9);
  if (v < 4) {
    return sc('rnf', {frage: `Regelungsnormalform nach Skript: $A = ${M([[-a1, -a2], [1, 0]])}$, $B = ${col([1, 0])}$, $C = ${row([b1, b2])}$, $D = 0$. Welche \u00dcbertragungsfunktion?`,
      ok: og(num, den, 'Nenner aus der ersten Zeile mit Vorzeichenwechsel, Z\u00e4hler aus $C$.'),
      falsch: [og([b2, b1], den, `$C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$: links steht $b_1 = ${b1}$ vor $s$, rechts das konstante Glied $b_2 = ${b2}$.`),
        og(num, [1, -a1, -a2], 'In der ersten Zeile stehen $-a_1$ und $-a_2$. Das Vorzeichen muss gewechselt werden.'),
        og(num, [1, a2, a1], `$-a_1 = ${-a1}$ steht links und geh\u00f6rt zu $s$, $-a_2 = ${-a2}$ steht rechts und ist das konstante Glied.`)],
      hinweis: 'Skript 2.3.3: erste Zeile von $A$ ist $\\begin{bmatrix}-a_1 & -a_2\\end{bmatrix}$, darunter $\\begin{bmatrix}1 & 0\\end{bmatrix}$, $B = \\begin{bmatrix}1\\\\ 0\\end{bmatrix}$, $C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$. Dazu geh\u00f6rt $G(s) = \\frac{b_1s + b_2}{s^2 + a_1s + a_2}$.',
      zw: `Erste Zeile $\\begin{bmatrix}${-a1} & ${-a2}\\end{bmatrix}$: $a_1 = ${a1}$, $a_2 = ${a2}$, Nenner $${poly(den, 's')}$. Jetzt den Z\u00e4hler aus $C$.`,
      weg: [`Nenner $${poly(den, 's')}$, Z\u00e4hler aus $C$: $${poly(num, 's')}$.`,
        `Probe: $(sI - A)^{-1}B = \\frac{1}{${poly(den, 's')}}\\begin{bmatrix}s\\\\ 1\\end{bmatrix}$, mal $C$ gibt $${poly(num, 's')}$.`,
        `Gleich mitgenommen: $K_{DC} = G(0) = ${tg(F(b2, a2))}$.`],
      chk: {form: 'rnf', a1, a2, b1, b2}});
  }
  if (v < 7) {
    const q = zufall() < 0.35 ? pick([2, 3]) : 1;
    const oa = (A, C, warum) => ({text: `$A = ${M(A)}$, $C = ${row(C)}$`, warum, wert: [mat(A), C.map(x => F(x).s())]});
    const falsch = [oa([[0, 1], [-a2, -a1]], [b2, b1], 'Das ist die Form mit den Koeffizienten in der letzten Zeile, wie in manchen Lehrb\u00fcchern. Im Skript stehen sie in der ersten Zeile, passend zu $B = \\begin{bmatrix}1\\\\ 0\\end{bmatrix}$.')]
      .concat(mischen([oa([[a1, a2], [1, 0]], [b1, b2], 'Vorzeichen: In der ersten Zeile stehen $-a_1$ und $-a_2$.'),
        oa([[-a1, -a2], [1, 0]], [b2, b1], '$C$ verkehrt: $b_1$ (vor $s$) steht links, das konstante Glied rechts.'),
        oa([[-a2, -a1], [1, 0]], [b1, b2], 'Koeffizienten vertauscht: $-a_1$ (zu $s$) steht links.')]));
    if (q > 1) falsch.splice(1, 0, oa([[-q * a1, -q * a2], [1, 0]], [q * b1, q * b2], `Nicht normiert: Zuerst durch den f\u00fchrenden Koeffizienten $${q}$ teilen, damit der Nenner mit $s^2$ beginnt.`));
    return sc('rnf', {frage: `$G(s) = ${Gt([q * b1, q * b2], [q, q * a1, q * a2])}$. Welche Regelungsnormalform nach Skript, mit $B = ${col([1, 0])}$ und $D = 0$?`,
      ok: oa([[-a1, -a2], [1, 0]], [b1, b2], 'Erste Zeile $-a_1$, $-a_2$, darunter $1$, $0$. $C$ aus dem Z\u00e4hler.'), falsch,
      hinweis: (q > 1 ? 'Zuerst normieren: Der Nenner muss mit $s^2$ beginnen. ' : '') + 'Erste Zeile von $A$: Nennerkoeffizienten ohne die f\u00fchrende $1$, mit Minus. Zweite Zeile $\\begin{bmatrix}1 & 0\\end{bmatrix}$. $C$: Z\u00e4hlerkoeffizienten von $s$ abw\u00e4rts.',
      zw: `${q > 1 ? `Normiert: $G(s) = ${Gt(num, den)}$. ` : ''}$a_1 = ${a1}$, $a_2 = ${a2}$, $b_1 = ${b1}$, $b_2 = ${b2}$.`,
      weg: [q > 1 ? `Durch $${q}$ teilen: $G(s) = ${Gt(num, den)}$.` : `Der Nenner $${poly(den, 's')}$ ist schon normiert.`,
        `$A = ${M([[-a1, -a2], [1, 0]])}$, $B = ${col([1, 0])}$, $C = ${row([b1, b2])}$, $D = 0$.`,
        'Merkhilfe: $x_2$ ist das Integral von $x_1$. Die ganze Dynamik steht in der ersten Zeile.'],
      chk: {form: 'g2rnf', a1, a2, b1, b2}, min: 2});
  }
  return sc('rnf', {frage: `Beobachtungsnormalform nach Skript: $A = ${M([[-a1, 1], [-a2, 0]])}$, $B = ${col([b1, b2])}$, $C = ${row([1, 0])}$, $D = 0$. Welche \u00dcbertragungsfunktion?`,
    ok: og(num, den, 'Nenner aus der ersten Spalte mit Vorzeichenwechsel, Z\u00e4hler aus $B$.'),
    falsch: [og([b2, b1], den, `$B = \\begin{bmatrix}b_1\\\\ b_2\\end{bmatrix}$: oben steht $b_1 = ${b1}$ vor $s$.`),
      og(num, [1, -a1, -a2], 'In der ersten Spalte stehen $-a_1$ und $-a_2$. Das Vorzeichen muss gewechselt werden.'),
      og(num, [1, a2, a1], '$-a_1$ steht oben und geh\u00f6rt zu $s$, $-a_2$ unten ist das konstante Glied.')],
    hinweis: 'Skript 2.3.4: Die Beobachtungsnormalform ist die transponierte Regelungsnormalform. Erste Spalte $-a_1$, $-a_2$, Z\u00e4hler in $B$, $C = \\begin{bmatrix}1 & 0\\end{bmatrix}$.',
    zw: `Erste Spalte: $a_1 = ${a1}$, $a_2 = ${a2}$. Aus $B$: $b_1 = ${b1}$, $b_2 = ${b2}$.`,
    weg: [`Nenner $${poly(den, 's')}$, Z\u00e4hler $${poly(num, 's')}$.`, 'Gleiche $G(s)$ wie die Regelungsnormalform mit denselben Koeffizienten, nur transponiert: $A \\to A^T$, $B$ und $C^T$ getauscht.'],
    chk: {form: 'bnf', a1, a2, b1, b2}});
};

GEN.kdc = () => {
  const A = [[rnd(-5, 1), rnd(-3, 3)], [rnd(-3, 3), rnd(-5, 1)]], [[a, b], [c, d]] = A, tr = a + d, det = a * d - b * c;
  if (!(tr < 0 && det > 0 && det <= 12)) return null;
  const B = pick([[1, 0], [0, 1], [1, 1]]), C = pick([[1, 0], [0, 1], [1, 1], [1, -1], [2, 1]]), D = pick([0, 0, 0, 1, 2]);
  const adj = [[d, -b], [-c, a]], adjB = [d * B[0] - b * B[1], -c * B[0] + a * B[1]], CadjB = C[0] * adjB[0] + C[1] * adjB[1];
  const CAiB = F(CadjB, det), K = CAiB.neg().add(D);
  if (K.z) return null;
  const AB = [a * B[0] + b * B[1], c * B[0] + d * B[1]], CAB = C[0] * AB[0] + C[1] * AB[1];
  const o = (x, warum) => ({text: `$K_{DC} = ${tg(x)}$`, warum, wert: F(x).s()});
  const falsch = [o(CAiB.add(D), 'Das Minus vergessen: $K_{DC} = -C\\,A^{-1}B + D$.'), o(F(-CAB + D), 'Mit $A$ statt $A^{-1}$ gerechnet.')];
  if (D !== 0) falsch.push(o(CAiB.neg(), `Den Durchgriff $D = ${D}$ vergessen.`));
  if (det !== 1) falsch.push(o(F(-CadjB + D), `Nicht durch $\\det A = ${det}$ geteilt, nur mit der Adjunkte gerechnet.`));
  if (!K.eq(1) && !K.eq(-1)) falsch.push(o(K.inv(), 'Kehrwert genommen. $K_{DC}$ ist $y$ pro $u$, nicht umgekehrt.'));
  mischen(falsch);
  const inv = det === 1 ? M(adj) : `\\frac{1}{${det}}${M(adj)}`;
  return sc('kdc', {frage: `$A = ${M(A)}$, $B = ${col(B)}$, $C = ${row(C)}$, $D = ${D}$. Welche statische Verst\u00e4rkung $K_{DC}$?`,
    ok: o(K, 'Richtig: $K_{DC} = -C\\,A^{-1}B + D$.'), falsch,
    hinweis: 'Skript 2.4.2: $\\dot x = 0$ setzen, dann $x = -A^{-1}B\\,u$ und $K_{DC} = -C\\,A^{-1}B + D$. 2\u00d72-Inverse: Diagonale tauschen, Nebendiagonale Vorzeichen wechseln, durch $\\det A$ teilen.',
    zw: `$\\det A = ${det}$, $A^{-1} = ${inv}$. Jetzt $A^{-1}B$ und dann $C$ davor.`,
    weg: ['Physikalisch: Nach dem Einschwingen \u00e4ndert sich nichts mehr, alle Ableitungen sind null. $K_{DC}$ sagt, wie viel $y$ pro $u$ \u00fcbrig bleibt.',
      `$\\det A = ${det}$, $A^{-1} = ${inv}$.`,
      `$A^{-1}B = ${det === 1 ? col(adjB) : `\\frac{1}{${det}}${col(adjB)}`}$, $C\\,A^{-1}B = ${t(CAiB)}$.`,
      `$K_{DC} = -C\\,A^{-1}B + D = ${t(CAiB.neg())}${plus(D)} = ${t(K)}$.`],
    chk: {A, B, C, D}, min: 2});
};

GEN.lin = () => {
  const fam = pick(['quad', 'wurzel', 'kubisch', 'pendel']);
  const o = (x, warum) => ({text: `$A = ${typeof x === 'string' ? x : t(x)}$`, warum, wert: typeof x === 'string' ? 'sym' : F(x).s()});
  const frage = v => `Welches $A$ gilt f\u00fcr $\\Delta\\dot ${v} \\approx A\\,\\Delta ${v} + B\\,\\Delta u$ im Arbeitspunkt?`;
  const hinweis = 'Skript 2.5: $A = \\frac{\\partial f}{\\partial x}$ im Arbeitspunkt $(x_0, u_0)$. Erst ableiten, dann einsetzen. Das Ergebnis ist eine Zahl.';
  if (fam === 'quad') {
    const k = rnd(1, 3), v0 = rnd(1, 3), A = -2 * k * v0, kv = k === 1 ? '' : k;
    return sc('lin', {fig: `Fahrzeug mit Luftwiderstand, normiert: $\\dot v = -${kv}v^2 + u$. Arbeitspunkt $v_0 = ${v0}$.`, frage: frage('v'),
      ok: o(A, `$\\frac{\\partial f}{\\partial v} = -${2 * k}v$ bei $v_0 = ${v0}$.`),
      falsch: [o(-k * v0 * v0, 'Das ist der Funktionswert $-kv_0^2$, nicht die Ableitung.'), o(`-${2 * k}v`, 'Richtig abgeleitet, aber nicht im Arbeitspunkt ausgewertet.'),
        o(-k * v0, 'Die Ableitung von $v^2$ ist $2v$, der Faktor $2$ fehlt.'), o(2 * k * v0, 'Vorzeichen: Der Luftwiderstand bremst, die Ableitung ist negativ.')],
      hinweis, zw: `$\\frac{\\partial f}{\\partial v} = -${2 * k}v$. Jetzt $v_0 = ${v0}$ einsetzen.`,
      weg: [`Arbeitspunkt: $0 = -${kv}v_0^2 + u_0$, also $u_0 = ${k * v0 * v0}$.`, `$\\frac{\\partial f}{\\partial v} = -${2 * k}v$, bei $v_0 = ${v0}$: $A = ${A}$. $B = \\frac{\\partial f}{\\partial u} = 1$.`,
        `Physikalisch: F\u00e4hrt das Fahrzeug etwas schneller, steigt der Luftwiderstand und bremst zur\u00fcck. Stabil, Pol bei $${A}$.`], chk: {fam, k, x0: v0}});
  }
  if (fam === 'wurzel') {
    const c = pick([1, 2, 4]), r0 = pick([1, 2, 3, 4]), h0 = r0 * r0, A = F(-c, 2 * r0), cv = c === 1 ? '' : c;
    return sc('lin', {fig: `Beh\u00e4lter mit freiem Ausfluss, normiert: $\\dot h = -${cv}\\sqrt h + u$. Arbeitspunkt $h_0 = ${h0}$.`, frage: frage('h'),
      ok: o(A, `$\\frac{\\partial f}{\\partial h} = -\\frac{${c}}{2\\sqrt h}$ bei $h_0 = ${h0}$.`),
      falsch: [o(-c * r0, 'Das ist der Funktionswert $-c\\sqrt{h_0}$, nicht die Ableitung.'), o(`-\\frac{${c}}{2\\sqrt h}`, 'Richtig abgeleitet, aber nicht im Arbeitspunkt ausgewertet.'),
        o(F(-c, r0), 'Die Ableitung von $\\sqrt h$ ist $\\frac{1}{2\\sqrt h}$, der Faktor $\\frac12$ fehlt.'), o(A.neg(), 'Vorzeichen: Mehr Pegel heisst mehr Ausfluss, die Ableitung ist negativ.')],
      hinweis, zw: `$\\frac{\\partial f}{\\partial h} = -\\frac{${c}}{2\\sqrt h}$. Jetzt $h_0 = ${h0}$ einsetzen.`,
      weg: [`Arbeitspunkt: $0 = -${cv}\\sqrt{${h0}} + u_0$, also $u_0 = ${c * r0}$.`, `$\\frac{\\partial f}{\\partial h} = -\\frac{${c}}{2\\sqrt h}$, bei $h_0 = ${h0}$: $A = ${t(A)}$. $B = 1$.`,
        'Physikalisch: Steigt der Pegel etwas, fliesst mehr aus und er sinkt zur\u00fcck. Bei h\u00f6herem Pegel liegt der Pol n\u00e4her bei null.'], chk: {fam, k: c, x0: h0}});
  }
  if (fam === 'kubisch') {
    const x0 = rnd(1, 3), A = -3 * x0 * x0;
    return sc('lin', {fig: `Bauteil mit kubischer Kennlinie, normiert: $\\dot x = -x^3 + u$. Arbeitspunkt $x_0 = ${x0}$.`, frage: frage('x'),
      ok: o(A, `$\\frac{\\partial f}{\\partial x} = -3x^2$ bei $x_0 = ${x0}$.`),
      falsch: [o(-x0 * x0 * x0, 'Das ist der Funktionswert $-x_0^3$, nicht die Ableitung.'), o('-3x^2', 'Richtig abgeleitet, aber nicht im Arbeitspunkt ausgewertet.'),
        o(-x0 * x0, 'Der Faktor $3$ aus der Ableitung fehlt.'), o(-A, 'Vorzeichen: Die Kennlinie wirkt r\u00fcckstellend, die Ableitung ist negativ.')],
      hinweis, zw: `$\\frac{\\partial f}{\\partial x} = -3x^2$. Jetzt $x_0 = ${x0}$ einsetzen.`,
      weg: [`Arbeitspunkt: $0 = -${x0}^3 + u_0$, also $u_0 = ${x0 * x0 * x0}$.`, `$\\frac{\\partial f}{\\partial x} = -3x^2$, bei $x_0 = ${x0}$: $A = ${A}$. $B = 1$.`,
        `Physikalisch: Je weiter weg vom Nullpunkt, desto steiler die Kennlinie. Im Arbeitspunkt $${x0}$ wirkt sie wie ein Pol bei $${A}$.`], chk: {fam, k: 1, x0}});
  }
  const g = pick([2, 4, 9]), oben = zufall() < 0.5, a21 = oben ? g : -g, x1t = oben ? '\\pi' : '0';
  const o2 = (x, warum) => ({text: `$a_{21} = ${typeof x === 'string' ? x : t(x)}$`, warum, wert: typeof x === 'string' ? 'sym' : F(x).s()});
  return sc('lin', {fig: `Pendel, normiert: $\\dot x_1 = x_2$, $\\dot x_2 = -${g}\\sin x_1 - x_2 + u$. Ruhelage ${oben ? '$x_1 = \\pi$ (oben)' : '$x_1 = 0$ (unten)'}, $x_2 = 0$, $u = 0$.`,
    frage: 'Welcher Eintrag $a_{21} = \\frac{\\partial f_2}{\\partial x_1}$ gilt in dieser Ruhelage?',
    ok: o2(a21, `$-${g}\\cos x_1$ bei $x_1 = ${x1t}$, und $\\cos ${oben ? '\\pi = -1' : '0 = 1'}$.`),
    falsch: [o2(0, 'Das ist $-g\\sin x_1$ im Arbeitspunkt, also der Funktionswert, nicht die Ableitung.'), o2(`-${g}\\cos x_1`, 'Richtig abgeleitet, aber nicht im Arbeitspunkt ausgewertet.'),
      o2(-a21, `Das gilt f\u00fcr die ${oben ? 'untere' : 'obere'} Ruhelage. Hier ist $\\cos ${oben ? '\\pi = -1' : '0 = 1'}$.`)],
    hinweis: 'Skript 2.5: Ableitung im Arbeitspunkt. $\\frac{\\partial}{\\partial x_1}(-g\\sin x_1) = -g\\cos x_1$, dann die Ruhelage einsetzen.',
    zw: `$\\frac{\\partial f_2}{\\partial x_1} = -${g}\\cos x_1$. Jetzt $x_1 = ${x1t}$ einsetzen.`,
    weg: [`$\\frac{\\partial f_2}{\\partial x_1} = -${g}\\cos x_1$. Bei $x_1 = ${x1t}$: $a_{21} = ${a21}$.`,
      `$A = ${M([[0, 1], [a21, -1]])}$, $\\det A = ${-a21}$.`,
      oben ? 'Physikalisch: Oben dr\u00fcckt die Schwerkraft das Pendel weiter weg, $\\det A < 0$: instabil.' : 'Physikalisch: Unten zieht die Schwerkraft zur\u00fcck, $\\det A > 0$ und Spur $< 0$: stabil.'],
    chk: {fam, k: g, x0: oben ? 'pi' : '0'}});
};

// ---------- Kapitel 2: Eigenschaften ----------
GEN.stab = () => {
  const kl = pick(['aper', 'schw', 'grenz', 'grenz0', 'instab', 'instab']);
  let T, De, ew;
  const jw = w => (w === 1 ? 'j' : w + 'j');
  if (kl === 'aper') { const l1 = rnd(-6, -1), l2 = rnd(-6, -1); T = l1 + l2; De = l1 * l2; ew = l1 === l2 ? `$${l1}$ doppelt` : `$${l1}$ und $${l2}$`; }
  else if (kl === 'schw') { const s = rnd(1, 3), w = rnd(1, 3); T = -2 * s; De = s * s + w * w; ew = `$-${s} \\pm ${jw(w)}$`; }
  else if (kl === 'grenz') { const w = rnd(1, 3); T = 0; De = w * w; ew = `$\\pm ${jw(w)}$`; }
  else if (kl === 'grenz0') { T = rnd(-6, -1); De = 0; ew = `$0$ und $${T}$`; }
  else if (zufall() < 0.5) { const l1 = rnd(1, 4), l2 = rnd(-5, -1); T = l1 + l2; De = l1 * l2; ew = `$${l1}$ und $${l2}$`; }
  else { const s = rnd(1, 2), w = rnd(1, 3); T = 2 * s; De = s * s + w * w; ew = `$${s} \\pm ${jw(w)}$`; }
  const a = rnd(-5, 5), d = T - a, bc = a * d - De;
  let b, c;
  if (bc === 0) { if (zufall() < 0.5) { b = 0; c = rnd(-3, 3); } else { c = 0; b = rnd(-3, 3); } }
  else { const tl = []; for (let k = 1; k <= Math.abs(bc); k++) if (bc % k === 0) tl.push(k, -k); b = pick(tl); c = bc / b; }
  if ([a, b, c, d].some(x => Math.abs(x) > 9)) return null;
  const disk = T * T - 4 * De, key = kl === 'grenz0' ? 'grenz' : kl;
  const texte = {aper: 'Stabil, aperiodisch', schw: 'Stabil, ged\u00e4mpft schwingend', grenz: 'Grenzstabil', instab: 'Instabil'};
  const warum = {aper: 'Verlangt reelle negative Eigenwerte: Spur $< 0$, $\\det > 0$ und $\\operatorname{Spur}^2 - 4\\det \\ge 0$.', schw: 'Verlangt komplexe Eigenwerte mit negativem Realteil: Spur $< 0$, $\\det > 0$ und $\\operatorname{Spur}^2 - 4\\det < 0$.',
    grenz: 'Verlangt Pole auf der imagin\u00e4ren Achse (inklusive Ursprung), alle anderen links: Spur $= 0$ mit $\\det > 0$, oder $\\det = 0$ mit Spur $< 0$.', instab: 'Verlangt einen Pol rechts: $\\det < 0$ oder Spur $> 0$.'};
  const phys = {aper: 'Physikalisch: Die Auslenkung kriecht ohne \u00dcberschwingen zur\u00fcck.', schw: 'Physikalisch: Die Auslenkung schwingt und klingt ab.', grenz: 'Physikalisch: Die Schwingung bleibt, ohne D\u00e4mpfung. Skript 2.4.3: grenzstabil.',
    grenz0: 'Physikalisch: Ein Pol im Ursprung wirkt wie ein Integrator. Die Auslenkung bleibt stehen, klingt aber nicht ab. Skript 2.4.3: grenzstabil.', instab: 'Physikalisch: Die Auslenkung w\u00e4chst.'};
  const opts = ['aper', 'schw', 'grenz', 'instab'].map(k => ({ok: k === key, text: texte[k], warum: warum[k], wert: k}));
  return {thema: 'stab', typ: 'sc', fig: '', frage: `$A = ${M([[a, b], [c, d]])}$. Wie verh\u00e4lt sich $\\dot x = Ax$ nach einer Auslenkung?`, optionen: opts,
    hinweis: 'Spur und Determinante ausrechnen. Spur $< 0$ und $\\det > 0$: stabil, dann entscheidet $\\operatorname{Spur}^2 - 4\\det$ (negativ heisst schwingend). Pol im Ursprung oder auf der imagin\u00e4ren Achse, Rest links: grenzstabil.',
    zw: `Spur $= ${T}$, $\\det A = ${De}$.`,
    rechenweg: [`Spur $= ${a}${plus(d)} = ${T}$, $\\det A = ${par(a)} \\cdot ${par(d)} - ${par(b)} \\cdot ${par(c)} = ${De}$.`,
      `$\\operatorname{Spur}^2 - 4\\det = ${T * T} - ${par(4 * De)} = ${disk}$: ${disk < 0 ? 'komplexe Pole' : 'reelle Pole'}.`, `Eigenwerte: ${ew}.`, phys[kl]],
    chk: {A: [[a, b], [c, d]], kl: key}, min: 1, pkt: 1};
};

GEN.kalman = () => {
  const st = zufall() < 0.6, v = pick([[1, 0], [0, 1], [1, 1], [1, -1], [1, 2], [2, 1]]), defekt = zufall() < 0.5;
  let A, lam = null;
  if (defekt) {
    lam = rnd(-4, 2); const s = pick([1, -1]), z = [rnd(-2, 2), rnd(-2, 2)], w = [v[1], -v[0]];
    if (w[0] * z[0] + w[1] * z[1] === 0) return null;
    const P = st ? [[z[0] * w[0], z[0] * w[1]], [z[1] * w[0], z[1] * w[1]]] : [[w[0] * z[0], w[0] * z[1]], [w[1] * z[0], w[1] * z[1]]];
    A = [[lam + s * P[0][0], s * P[0][1]], [s * P[1][0], lam + s * P[1][1]]];
  } else A = [[rnd(-4, 3), rnd(-3, 3)], [rnd(-3, 3), rnd(-4, 3)]];
  if (A.flat().some(x => Math.abs(x) > 9)) return null;
  const [[a, b], [c, d]] = A;
  let zweit, Km, dt, dtT, dtP, frage, mtext, wort, Wort, nm, zweitT;
  if (st) {
    zweit = [a * v[0] + b * v[1], c * v[0] + d * v[1]]; const zT = [a * v[0] + c * v[1], b * v[0] + d * v[1]];
    Km = [[v[0], zweit[0]], [v[1], zweit[1]]]; dt = v[0] * zweit[1] - zweit[0] * v[1]; dtT = v[0] * zT[1] - zT[0] * v[1]; dtP = v[0] * zweit[1] + zweit[0] * v[1];
    wort = 'steuerbar'; Wort = 'Steuerbar'; nm = 'B'; mtext = '\\det S_1';
    frage = `$A = ${M(A)}$, $B = ${col(v)}$. Ist $(A, B)$ steuerbar?`; zweitT = `$AB = ${col(zweit)}$, $S_1 = \\begin{bmatrix}B & AB\\end{bmatrix} = ${M(Km)}$`;
  } else {
    zweit = [v[0] * a + v[1] * c, v[0] * b + v[1] * d]; const zT = [v[0] * a + v[1] * b, v[0] * c + v[1] * d];
    Km = [[v[0], v[1]], [zweit[0], zweit[1]]]; dt = v[0] * zweit[1] - v[1] * zweit[0]; dtT = v[0] * zT[1] - v[1] * zT[0]; dtP = v[0] * zweit[1] + v[1] * zweit[0];
    wort = 'beobachtbar'; Wort = 'Beobachtbar'; nm = 'C'; mtext = '\\det S_2';
    frage = `$A = ${M(A)}$, $C = ${row(v)}$. Ist $(A, C)$ beobachtbar?`; zweitT = `$CA = ${row(zweit)}$, $S_2 = \\begin{bmatrix}C\\\\ CA\\end{bmatrix} = ${M(Km)}$`;
  }
  if (defekt !== (dt === 0)) return null;
  const falschDet = [dtT, dtP].filter(x => x !== dt && x !== 0);
  const hatNull = v.includes(0), detA = a * d - b * c;
  const o = (text, warum, wert) => ({text, warum, wert});
  const rech = st ? 'Rechenfehler: $AB$ ist Matrix mal Spalte, Zeile von $A$ mal $B$. Die Determinante ist Hauptdiagonale minus Nebendiagonale.' : 'Rechenfehler: $CA$ ist Zeile mal Matrix, $C$ mal Spalte von $A$. Die Determinante ist Hauptdiagonale minus Nebendiagonale.';
  let ok, falsch;
  if (dt !== 0) {
    ok = o(`${Wort}, $${mtext} = ${dt}$`, 'Die Determinante ist nicht null, voller Rang.', 'ja');
    falsch = [o(`Nicht ${wort}, $${mtext} = 0$`, `Nachrechnen: Die Determinante ist $${dt}$, nicht $0$.`, 'nein'),
      falschDet.length ? o(`${Wort}, $${mtext} = ${falschDet[0]}$`, rech, 'ja-falsch') : null,
      hatNull ? o(`Nicht ${wort}, weil $${nm}$ eine Null enth\u00e4lt`, 'Das Nullmuster entscheidet nicht. \u00dcber die Kopplung in $A$ wird trotzdem alles erreicht.', 'nein')
        : o(`Nicht ${wort}, weil $A$ nicht in Normalform ist`, 'Die Form von $A$ spielt keine Rolle, entscheidend ist der Rang.', 'nein'),
      o(`Nicht ${wort}, weil $A$ ${detA === 0 ? 'nicht invertierbar' : 'invertierbar'} ist`, 'Die Invertierbarkeit von $A$ hat mit dieser Frage nichts zu tun.', 'nein')];
  } else {
    ok = o(`Nicht ${wort}, $${mtext} = 0$`, 'Die beiden Vektoren sind parallel, eine Richtung bleibt unerreichbar.', 'nein');
    falsch = [falschDet.length ? o(`${Wort}, $${mtext} = ${falschDet[0]}$`, rech, 'ja') : null,
      o(`${Wort}, weil $${nm} \\neq 0$ ist`, `$${nm} \\neq 0$ reicht nicht: ${st ? '$AB$ zeigt in dieselbe Richtung wie $B$' : '$CA$ zeigt in dieselbe Richtung wie $C$'}.`, 'ja'),
      o(`${Wort}, weil $A$ ${detA === 0 ? 'nicht invertierbar' : 'invertierbar'} ist`, 'Die Invertierbarkeit von $A$ hat mit dieser Frage nichts zu tun.', 'ja'),
      o(`${Wort}, weil die Eigenwerte von $A$ verschieden sind`, `Verschiedene Eigenwerte garantieren das nicht, es kommt auf das Zusammenspiel mit $${nm}$ an.`, 'ja')];
  }
  const mu = a + d - (lam === null ? 0 : lam);
  const weg = [zweitT + '.', `$${mtext} = ${par(Km[0][0])} \\cdot ${par(Km[1][1])} - ${par(Km[0][1])} \\cdot ${par(Km[1][0])} = ${dt}$.`];
  if (dt === 0) weg.push(st ? `Physikalisch: $AB = ${lam}\\,B$, $B$ ist Eigenvektor von $A$. $u$ regt nur diese Richtung an (Eigenwert $${lam}$). Der andere Eigenwert $${mu}$ ist nicht steuerbar, ${mu < 0 ? 'aber stabil: stabilisierbar' : 'und nicht stabil: nicht stabilisierbar'}.`
    : `Physikalisch: $CA = ${lam}\\,C$. $y$ sieht nur eine Richtung (Eigenwert $${lam}$). Der andere Eigenwert $${mu}$ ist nicht beobachtbar, ${mu < 0 ? 'aber stabil: entdeckbar' : 'und nicht stabil: nicht entdeckbar'}.`);
  else weg.push(st ? 'Physikalisch: $B$ und $AB$ zeigen in verschiedene Richtungen. Zusammen erreichen sie die ganze Ebene.' : 'Physikalisch: $C$ und $CA$ sind verschieden. Aus $y$ und seiner Ableitung lassen sich beide Zust\u00e4nde bestimmen.');
  return sc('kalman', {frage, ok, falsch,
    hinweis: st ? 'Skript 2.4.4: $S_1 = \\begin{bmatrix}B & AB\\end{bmatrix}$, steuerbar genau dann, wenn $\\operatorname{rang} S_1 = 2$, also $\\det S_1 \\neq 0$. $AB$ ist Matrix mal Spalte.' : 'Skript 2.4.5: $S_2 = \\begin{bmatrix}C\\\\ CA\\end{bmatrix}$, beobachtbar genau dann, wenn $\\operatorname{rang} S_2 = 2$, also $\\det S_2 \\neq 0$. $CA$ ist Zeile mal Matrix.',
    zw: zweitT + '. Jetzt die Determinante.', weg, chk: {st, A, v, dt}, min: 2});
};

GEN.modal = () => {
  const l1 = rnd(-6, 2), l2 = rnd(-6, 2);
  if (l1 === l2 || l1 === 0 || l2 === 0) return null;
  const e = () => pick([1, 2, 3, -1]), B = [e(), e()], C = [e(), e()], pos = rnd(0, 4);
  if (pos < 2) B[pos] = 0; else if (pos < 4) C[pos - 2] = 0;
  const lam = [l1, l2];
  const sat = [['nst', 0], ['nst', 1], ['nbe', 0], ['nbe', 1]].map(([art, i]) => ({
    text: `$\\lambda = ${lam[i]}$ ist nicht ${art === 'nst' ? 'steuerbar' : 'beobachtbar'}`,
    ok: art === 'nst' ? B[i] === 0 : C[i] === 0,
    warum: art === 'nst' ? (B[i] === 0 ? `Zeile ${i + 1} von $B$ ist null: $x_${i + 1}$ h\u00e4ngt an keinem Eingang.` : `Zeile ${i + 1} von $B$ ist $${B[i]} \\neq 0$, $x_${i + 1}$ h\u00e4ngt am Eingang.`)
      : (C[i] === 0 ? `Spalte ${i + 1} von $C$ ist null: $x_${i + 1}$ h\u00e4ngt an keinem Ausgang.` : `Spalte ${i + 1} von $C$ ist $${C[i]} \\neq 0$, $x_${i + 1}$ h\u00e4ngt am Ausgang.`),
    wert: art + i}));
  if (pos === 4) { const k = rnd(0, 3); sat[k] = {text: 'Alles steuerbar und beobachtbar', ok: true, warum: 'Keine Null in $B$ und keine in $C$.', wert: 'alles'}; }
  mischen(sat);
  const terme = [0, 1].filter(i => B[i] * C[i] !== 0).map(i => `\\frac{${B[i] * C[i]}}{${poly([1, -lam[i]], 's')}}`);
  const Gt = terme.length ? terme.join(' + ').replace('+ \\frac{-', '- \\frac{') : '0';
  const weg = ['Physikalisch: Zwei entkoppelte Speicher. $B$ sagt, welche $u$ f\u00fcllt, $C$ sagt, welche man am Ausgang sieht.',
    `$B = ${col(B)}$, $C = ${row(C)}$. Null in Zeile $i$ von $B$: $\\lambda_i$ nicht steuerbar. Null in Spalte $i$ von $C$: $\\lambda_i$ nicht beobachtbar.`,
    `$G(s) = ${Gt}$: Nur Eigenwerte, die steuerbar und beobachtbar sind, erscheinen als Pole.`];
  const bad = pos < 4 ? lam[pos % 2] : null;
  if (bad !== null) weg.push(bad > 0 ? `Der betroffene Eigenwert $${bad}$ ist instabil: ${pos < 2 ? 'nicht stabilisierbar' : 'nicht entdeckbar'}.` : `Der betroffene Eigenwert $${bad}$ ist stabil: ${pos < 2 ? 'stabilisierbar' : 'entdeckbar'}.`);
  return {thema: 'modal', typ: 'sc', fig: 'Modalform, die Eigenwerte sind verschieden.', frage: `$A = ${M([[l1, 0], [0, l2]])}$, $B = ${col(B)}$, $C = ${row(C)}$. Welche Aussage stimmt?`,
    optionen: sat, hinweis: 'Skript 2.4.4 und 2.4.5: In der Modalform muss jeder Zustand an einem Eingang h\u00e4ngen (Zeile von $B$ nicht null) und an einem Ausgang (Spalte von $C$ nicht null).',
    zw: `$x_1$ geh\u00f6rt zu $\\lambda_1 = ${l1}$: Zeile 1 von $B$, Spalte 1 von $C$. $x_2$ geh\u00f6rt zu $\\lambda_2 = ${l2}$: Zeile 2 und Spalte 2.`,
    rechenweg: weg, chk: {l: lam, B, C}, min: 1, pkt: 1};
};

GEN.null = () => {
  const A = [[rnd(-4, 2), rnd(-3, 3)], [rnd(-3, 3), rnd(-4, 2)]], [[a, b], [c, d]] = A;
  const B = pick([[1, 0], [0, 1], [1, 1]]), C = pick([[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2]]);
  const s1 = C[0] * B[0] + C[1] * B[1];
  if (s1 === 0) return null;
  const s0 = C[0] * (-d * B[0] + b * B[1]) + C[1] * (c * B[0] - a * B[1]);
  const z = F(-s0, s1);
  if (!z.ganz || Math.abs(z.n) > 8) return null;
  const pz = (z.n - a) * (z.n - d) - b * c;
  if (pz === 0) return null;
  const T = a + d, De = a * d - b * c, disk = T * T - 4 * De;
  let eig = [];
  if (disk >= 0) { const sq = Math.round(Math.sqrt(disk)); if (sq * sq === disk && (T + sq) % 2 === 0) eig = [(T + sq) / 2, (T - sq) / 2]; }
  const s0f = C[0] * (-a * B[0] - b * B[1]) + C[1] * (-c * B[0] - d * B[1]), zf = F(-s0f, s1);
  const o = (x, warum) => ({text: x === null ? 'Keine Nullstelle' : `Nullstelle bei $${t(x)}$`, warum, wert: x === null ? 'keine' : F(x).s()});
  const zp = poly([s1, s0], LAM);
  const falsch = [o(null, `Der Z\u00e4hler $${zp}$ hat Grad 1, weil $CB = ${s1} \\neq 0$ ist. Also gibt es genau eine Nullstelle.`)];
  if (!z.z) falsch.push(o(z.neg(), `Vorzeichen: $${zp} = 0$ gibt $\\lambda = ${t(z)}$.`));
  const e2 = eig.find(x => x !== z.n && x !== -z.n);
  if (e2 !== undefined) falsch.push(o(e2, 'Das ist ein Eigenwert von $A$, also ein Pol, keine Nullstelle.'));
  if (zf.ganz && !zf.eq(z)) falsch.push(o(zf, 'Adjunkte falsch: Diagonale tauschen und Nebendiagonale Vorzeichen wechseln.'));
  const adjL = [[lin([[1, LAM], [-d, '']]), lin([[b, '']])], [lin([[c, '']]), lin([[1, LAM], [-a, '']])]];
  const adjB = [lin([[B[0], LAM], [-d * B[0] + b * B[1], '']]), lin([[B[1], LAM], [c * B[0] - a * B[1], '']])];
  return sc('null', {frage: `$A = ${M(A)}$, $B = ${col(B)}$, $C = ${row(C)}$, $D = 0$. Wo liegt die Nullstelle?`,
    ok: o(z, `Z\u00e4hler $${zp} = 0$.`), falsch: [falsch[0]].concat(mischen(falsch.slice(1))),
    hinweis: 'Skript 2.4.6: Nullstellen sind die $\\lambda$, bei denen die Rosenbrock-Matrix $P(\\lambda) = \\begin{bmatrix}\\lambda I - A & -B\\\\ C & D\\end{bmatrix}$ keinen vollen Rang hat. Bei einem Ein- und Ausgang mit $D = 0$: $\\det P(\\lambda) = C\\,\\operatorname{adj}(\\lambda I - A)\\,B$, also der Z\u00e4hler von $G$.',
    zw: `$\\operatorname{adj}(\\lambda I - A) = ${M(adjL)}$, also $\\det P(\\lambda) = ${zp}$.`,
    weg: ['Physikalisch: Bei einer Nullstelle kommt die Anregung $e^{\\lambda t}$ nicht am Ausgang an. Die Zust\u00e4nde bewegen sich, aber ihre Anteile in $y$ heben sich auf.',
      `$\\operatorname{adj}(\\lambda I - A)\\,B = ${M(adjL)}${col(B)} = ${col(adjB)}$.`,
      `Mal $C$: $${zp} = 0$ gibt $\\lambda = ${t(z)}$.`,
      `Kontrolle: $\\det(${t(z)}\\,I - A) = ${pz} \\neq 0$, die Nullstelle k\u00fcrzt sich nicht mit einem Pol.`],
    chk: {A, B, C}, min: 2});
};

// ---------- Kapitel 3 ----------
GEN.polrnf = () => polrnfItem(rnd(-4, 6), rnd(-6, 10), wunsch());
function polrnfItem(a1, a2, w) {
  const k1 = w.a1 - a1, k2 = w.a2 - a2;
  const o = (x, y, warum) => ({text: `$K_c = ${row([x, y])}$`, warum, wert: [F(x).s(), F(y).s()]});
  const mech = a1 > 0 && a2 > 0;
  return sc('polrnf', {fig: mech ? `Feder-Masse-D\u00e4mpfer mit $m = 1$ in Regelungsnormalform: D\u00e4mpfung $a_1 = ${a1}$, Feder $a_2 = ${a2}$, $x = \\begin{bmatrix}\\dot p\\\\ p\\end{bmatrix}$. Regelgesetz $u = -K_c\\,x$.` : 'Strecke in Regelungsnormalform nach Skript, Regelgesetz $u = -K_c\\,x$.',
    frage: `$A = ${M([[-a1, -a2], [1, 0]])}$, $B = ${col([1, 0])}$. Welches $K_c$ setzt die Pole auf ${w.text}?`,
    ok: o(k1, k2, '$k_1 = \\alpha_1 - a_1$, $k_2 = \\alpha_2 - a_2$.'),
    falsch: mischen([o(w.a1, w.a2, `Die Wunschkoeffizienten direkt genommen. Die Strecke bringt schon $${poly([1, a1, a2], LAM)}$ mit.`),
      o(w.a1 + a1, w.a2 + a2, 'Addiert statt subtrahiert: $k_i = \\alpha_i - a_i$.'),
      o(k2, k1, '$k_1$ und $k_2$ vertauscht. $k_1$ steht in der ersten Zeile neben $a_1$ und geh\u00f6rt zum $\\lambda$-Koeffizienten.'),
      o(-k1, -k2, 'Vorzeichen: mit $A + BK_c$ gerechnet. $u = -K_c\\,x$ gibt $A_{cl} = A - BK_c$.')]),
    hinweis: 'Skript-RNF: $A_{cl} = A - BK_c = \\begin{bmatrix}-a_1 - k_1 & -a_2 - k_2\\\\ 1 & 0\\end{bmatrix}$. Das charakteristische Polynom $\\lambda^2 + (a_1 + k_1)\\lambda + (a_2 + k_2)$ mit dem Wunschpolynom vergleichen.',
    zw: `Strecke: $a_1 = ${a1}$, $a_2 = ${a2}$. Wunsch: ${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$.`,
    weg: [`Strecke: $${poly([1, a1, a2], LAM)}$.`, `Wunsch: ${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$.`,
      `$k_1 = ${w.a1} - ${par(a1)} = ${k1}$, $k_2 = ${w.a2} - ${par(a2)} = ${k2}$.`,
      `Probe: $A_{cl} = ${M([[-w.a1, -w.a2], [1, 0]])}$, Spur $${-w.a1}$, $\\det A_{cl} = ${w.a2}$.`]
      .concat(mech ? [`Physikalisch: $k_1 = ${k1}$ wirkt auf die Geschwindigkeit wie ein zus\u00e4tzlicher D\u00e4mpfer, $k_2 = ${k2}$ auf die Position wie eine zus\u00e4tzliche Feder.`] : []),
    chk: {orakel: 'polrnf', A: [[-a1, -a2], [1, 0]], B: [1, 0], pole: w.pole}, min: 2});
}

GEN.polallg = () => {
  const Bv = pick([[1, 0], [0, 1]]), A = [[rnd(-3, 3), rnd(-3, 3)], [rnd(-3, 3), rnd(-3, 3)]], [[a, b], [c, d]] = A;
  if (Bv[0] === 1 && c === 1 && d === 0) return null;
  const [b1, b2] = Bv, ctr = b1 * (c * b1 + d * b2) - (a * b1 + b * b2) * b2;
  if (ctr === 0) return null;
  const w = wunsch(), t1 = -(a + d), De = a * d - b * c;
  const p = [b1, b2], q = [-d * b1 + b * b2, c * b1 - a * b2], r1 = w.a1 - t1, r2 = w.a2 - De, n2 = p[0] * q[1] - p[1] * q[0];
  const k1 = F(r1 * q[1] - p[1] * r2, n2), k2 = F(p[0] * r2 - q[0] * r1, n2);
  if (!k1.ganz || !k2.ganz || Math.abs(k1.n) > 30 || Math.abs(k2.n) > 30) return null;
  const o = (x, y, warum) => ({text: `$K_c = ${row([x, y])}$`, warum, wert: [F(x).s(), F(y).s()]});
  const qf = b1 ? [-d, -c] : [-b, -a], r2f = w.a2 - (a * d + b * c), nf = p[0] * qf[1] - p[1] * qf[0];
  const falsch = [o(r1, r2, `RNF-Abk\u00fcrzung $k_i = \\alpha_i - a_i$ mit $${poly([1, t1, De], LAM)}$. Sie gilt nur, wenn $A$ und $B$ in Regelungsnormalform sind, hier nicht.`),
    o(k1.neg(), k2.neg(), 'Mit $A + BK_c$ gerechnet. $u = -K_c\\,x$ gibt $A_{cl} = A - BK_c$.')];
  if (nf !== 0) { const f1 = F(r1 * qf[1] - p[1] * r2f, nf), f2 = F(p[0] * r2f - qf[0] * r1, nf); if (f1.ganz && f2.ganz) falsch.push(o(f1, f2, 'Vorzeichenfehler in der Determinante: Hauptdiagonale minus Nebendiagonale.')); }
  falsch.push(o(k2, k1, '$k_1$ und $k_2$ vertauscht: $k_1$ multipliziert $x_1$, $k_2$ multipliziert $x_2$.'));
  falsch.push(o(w.a1, w.a2, 'Die Wunschkoeffizienten direkt genommen, ohne Koeffizientenvergleich.'));
  const e1 = b1 === 1;
  const ks = e1 ? [[lin([[a, ''], [-1, 'k_1']]), lin([[b, ''], [-1, 'k_2']])], [c, d]] : [[a, b], [lin([[c, ''], [-1, 'k_1']]), lin([[d, ''], [-1, 'k_2']])]];
  const lt = e1 ? [[lin([[1, LAM], [-a, ''], [1, 'k_1']]), lin([[-b, ''], [1, 'k_2']])], [-c, lin([[1, LAM], [-d, '']])]]
    : [[lin([[1, LAM], [-a, '']]), -b], [lin([[-c, ''], [1, 'k_1']]), lin([[1, LAM], [-d, ''], [1, 'k_2']])]];
  const Acl = [[a - b1 * k1.n, b - b1 * k2.n], [c - b2 * k1.n, d - b2 * k2.n]];
  const lam1 = lin([[p[0], 'k_1'], [p[1], 'k_2'], [t1, '']]), lam0 = lin([[q[0], 'k_1'], [q[1], 'k_2'], [De, '']]);
  return sc('polallg', {frage: `$A = ${M(A)}$, $B = ${col(Bv)}$. Welches $K_c$ setzt mit $u = -K_c\\,x$ die Pole auf ${w.text}?`,
    ok: o(k1, k2, 'Koeffizientenvergleich mit dem allgemein aufgestellten Polynom.'), falsch,
    hinweis: `Keine Regelungsnormalform, also keine Abk\u00fcrzung. Bei $B = ${col(Bv)}$ \u00e4ndert sich nur die ${e1 ? 'erste' : 'zweite'} Zeile von $A$. $\\det(\\lambda I - A + BK_c)$ allgemein aufstellen und mit dem Wunschpolynom vergleichen. An der Pr\u00fcfung schneller: jede Option einsetzen, Spur von $A_{cl}$ muss $-\\alpha_1$ sein, die Determinante $\\alpha_2$.`,
    zw: `$\\det(\\lambda I - A + BK_c) = \\lambda^2 + (${lam1})\\,\\lambda + (${lam0})$. Wunsch: $${poly([1, w.a1, w.a2], LAM)}$.`,
    weg: [`$A_{cl} = A - BK_c = ${M(ks)}$.`, `$\\det(\\lambda I - A + BK_c) = \\det${M(lt)} = \\lambda^2 + (${lam1})\\,\\lambda + (${lam0})$.`,
      `Wunsch: ${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$. Also $${lin([[p[0], 'k_1'], [p[1], 'k_2']])} = ${r1}$ und $${lin([[q[0], 'k_1'], [q[1], 'k_2']])} = ${r2}$.`,
      `L\u00f6sung: $k_1 = ${t(k1)}$, $k_2 = ${t(k2)}$.`,
      `Probe: $A_{cl} = ${M(Acl)}$, Spur $${Acl[0][0] + Acl[1][1]}$, $\\det A_{cl} = ${Acl[0][0] * Acl[1][1] - Acl[0][1] * Acl[1][0]}$.`,
      'Der Nullraum-Algorithmus aus Skript 3.2.2 liefert dasselbe $K_c$, bei einem Eingang ist es eindeutig.'],
    chk: {A, B: Bv, pole: w.pole}, min: 3});
};

GEN.nullraum = () => (zufall() < 0.5 ? nrKern() : nrWV());
function nrKern(A0, B0, lam0) {
  const A = A0 || [[rnd(-3, 3), rnd(-3, 3)], [rnd(-3, 3), rnd(-3, 3)]], B = B0 || pick([[1, 0], [0, 1], [1, 1]]), lam = lam0 === undefined ? rnd(-6, -1) : lam0;
  const [[a, b], [c, d]] = A;
  const Mm = [[a - lam, b], [c, d - lam]], det = Mm[0][0] * Mm[1][1] - Mm[0][1] * Mm[1][0];
  if (det === 0) return null;
  const adjB = P => [P[1][1] * B[0] - P[0][1] * B[1], -P[1][0] * B[0] + P[0][0] * B[1]];
  const vk = normv([...adjB(Mm), det]);
  if (vk.some(x => Math.abs(x) > 12)) return null;
  const Mp = [[a + lam, b], [c, d + lam]], detp = Mp[0][0] * Mp[1][1] - Mp[0][1] * Mp[1][0];
  const kand = [[normv([...adjB(Mm), -det]), 'Vorzeichen von $B$: Die Matrix ist $\\begin{bmatrix}A - \\lambda_1 I & -B\\end{bmatrix}$, also $(A - \\lambda_1 I)\\,v_1 = B\\,w_1$.'],
    detp !== 0 ? [normv([...adjB(Mp), detp]), 'Mit $A + \\lambda_1 I$ gerechnet. Es heisst $A - \\lambda_1 I$.'] : null,
    [normv([Mm[0][0] * B[0] - Mm[0][1] * B[1], -Mm[1][0] * B[0] + Mm[1][1] * B[1], det]), 'Adjunkte falsch: Diagonale tauschen und Nebendiagonale Vorzeichen wechseln.'],
    [normv([vk[1], vk[0], vk[2]]), 'Die Komponenten von $v_1$ sind vertauscht.'],
    [normv([vk[0], vk[1], -vk[2]]), 'Vorzeichen von $w_1$ falsch.']].filter(k => k && !parallel(k[0], vk));
  const o = (x, warum) => ({text: `$\\begin{bmatrix}v_1\\\\ w_1\\end{bmatrix} = ${col(x)}$`, warum, wert: x.map(String)});
  const Mv = [Mm[0][0] * vk[0] + Mm[0][1] * vk[1], Mm[1][0] * vk[0] + Mm[1][1] * vk[1]], Bw = [B[0] * vk[2], B[1] * vk[2]];
  return sc('nullraum', {fig: 'Nullraum-Algorithmus nach Skript 3.2.2, ein Eingang.',
    frage: `$A = ${M(A)}$, $B = ${col(B)}$, Wunschpol $\\lambda_1 = ${lam}$. Welcher Vektor liegt im Kern von $\\begin{bmatrix}A - \\lambda_1 I & -B\\end{bmatrix}$?`,
    ok: o(vk, 'Erf\u00fcllt $(A - \\lambda_1 I)\\,v_1 - B\\,w_1 = 0$.'), falsch: mischen(kand.map(k => o(k[0], k[1]))),
    hinweis: 'Im Kern heisst: $\\begin{bmatrix}A - \\lambda_1 I & -B\\end{bmatrix}\\begin{bmatrix}v_1\\\\ w_1\\end{bmatrix} = 0$, also $(A - \\lambda_1 I)\\,v_1 = B\\,w_1$. An der Pr\u00fcfung: jede Option einsetzen.',
    zw: `$A - \\lambda_1 I = ${M(Mm)}$. Pr\u00fcfe f\u00fcr jede Option, ob $(A - \\lambda_1 I)\\,v_1 - B\\,w_1 = 0$ ist.`,
    weg: ['Physikalisch: $v_1$ ist die Eigenbewegung, die der geschlossene Kreis zum Pol $\\lambda_1$ haben soll. $w_1 = K_c\\,v_1$ ist der Stelleingriff daf\u00fcr, der Vektor der Eingangsrichtungen.',
      `$A - \\lambda_1 I = ${M(Mm)}$.`,
      `Richtige Option: $(A - \\lambda_1 I)\\,v_1 = ${col(Mv)}$ und $B\\,w_1 = ${col(Bw)}$, die Differenz ist null.`,
      'Jedes Vielfache ist auch ein Kernvektor. Mit allen $v_i$ und $w_i$ folgt $K_c = W\\,V^{-1}$.'],
    chk: {orakel: 'nullraum', art: 'kern', A, B, lam}, min: 2});
}
function nrWV() {
  const A = [[rnd(-3, 3), rnd(-3, 3)], [rnd(-3, 3), rnd(-3, 3)]], B = pick([[1, 0], [0, 1]]), K = [rnd(-5, 6), rnd(-5, 6)];
  const Acl = [[A[0][0] - B[0] * K[0], A[0][1] - B[0] * K[1]], [A[1][0] - B[1] * K[0], A[1][1] - B[1] * K[1]]];
  const T = Acl[0][0] + Acl[1][1], De = Acl[0][0] * Acl[1][1] - Acl[0][1] * Acl[1][0], disk = T * T - 4 * De;
  if (disk <= 0) return null;
  const sq = Math.round(Math.sqrt(disk)); if (sq * sq !== disk || (T + sq) % 2 !== 0) return null;
  const l1 = (T + sq) / 2, l2 = (T - sq) / 2;
  if (l1 >= 0 || l2 < -9) return null;
  const ev = l => { const m = [[Acl[0][0] - l, Acl[0][1]], [Acl[1][0], Acl[1][1] - l]]; const r = (m[0][0] !== 0 || m[0][1] !== 0) ? m[0] : m[1]; return normv([r[1], -r[0]]); };
  const v1 = ev(l1), v2 = ev(l2), V = [[v1[0], v2[0]], [v1[1], v2[1]]], dV = V[0][0] * V[1][1] - V[0][1] * V[1][0];
  if (dV === 0) return null;
  const w1 = K[0] * v1[0] + K[1] * v1[1], w2 = K[0] * v2[0] + K[1] * v2[1], W = [w1, w2];
  if ([v1, v2].flat().some(x => Math.abs(x) > 9) || Math.abs(w1) > 40 || Math.abs(w2) > 40) return null;
  const adjV = [[V[1][1], -V[0][1]], [-V[1][0], V[0][0]]];
  const o = (x, y, warum) => ({text: `$K_c = ${row([x, y])}$`, warum, wert: [F(x).s(), F(y).s()]});
  const WV = [W[0] * V[0][0] + W[1] * V[1][0], W[0] * V[0][1] + W[1] * V[1][1]];
  const ViW = [F(adjV[0][0] * W[0] + adjV[0][1] * W[1], dV), F(adjV[1][0] * W[0] + adjV[1][1] * W[1], dV)];
  const adjF = [[V[1][1], V[0][1]], [V[1][0], V[0][0]]];
  const WadjF = [F(W[0] * adjF[0][0] + W[1] * adjF[1][0], dV), F(W[0] * adjF[0][1] + W[1] * adjF[1][1], dV)];
  const falsch = [o(WV[0], WV[1], 'Mit $V$ statt mit $V^{-1}$ multipliziert.'), o(ViW[0], ViW[1], 'Reihenfolge vertauscht: $V^{-1}\\,W^T$ statt $W\\,V^{-1}$.'),
    o(WadjF[0], WadjF[1], 'Inverse von $V$ falsch: Nebendiagonale Vorzeichen wechseln.')];
  if (Math.abs(dV) !== 1) falsch.push(o(W[0] * adjV[0][0] + W[1] * adjV[1][0], W[0] * adjV[0][1] + W[1] * adjV[1][1], `Nicht durch $\\det V = ${dV}$ geteilt.`));
  const Vi = Math.abs(dV) === 1 ? M(adjV.map(r => r.map(x => x / dV + 0))) : `\\frac{1}{${dV}}${M(adjV)}`;
  return sc('nullraum', {fig: `Nullraum-Algorithmus nach Skript 3.2.2 f\u00fcr die Wunschpole $\\lambda_1 = ${l1}$ und $\\lambda_2 = ${l2}$.`,
    frage: `Der Kern liefert $v_1 = ${col(v1)}$, $w_1 = ${w1}$ und $v_2 = ${col(v2)}$, $w_2 = ${w2}$. Welches $K_c$ folgt daraus?`,
    ok: o(K[0], K[1], '$K_c = W\\,V^{-1}$.'), falsch: mischen(falsch),
    hinweis: 'Aus $w_i = K_c\\,v_i$ folgt $W = K_c\\,V$ mit $V = \\begin{bmatrix}v_1 & v_2\\end{bmatrix}$ und $W = \\begin{bmatrix}w_1 & w_2\\end{bmatrix}$, also $K_c = W\\,V^{-1}$. Schneller: Pr\u00fcfe $K_c\\,v_1 = w_1$ f\u00fcr jede Option.',
    zw: `$V = ${M(V)}$, $W = ${row(W)}$, $V^{-1} = ${Vi}$.`,
    weg: ['Physikalisch: Jede Spalte $v_i$ ist eine Eigenbewegung des geschlossenen Kreises, $w_i$ der Stelleingriff daf\u00fcr. $K_c$ \u00fcbersetzt jede Eigenbewegung in ihren Stelleingriff.',
      `$V = ${M(V)}$, $W = ${row(W)}$, $V^{-1} = ${Vi}$.`,
      `$K_c = W\\,V^{-1} = ${row(K)}$.`,
      `Probe: $K_c\\,v_1 = ${w1}$ und $K_c\\,v_2 = ${w2}$. $V$ muss invertierbar sein, darum d\u00fcrfen die Wunschpole nicht doppelt sein.`],
    chk: {orakel: 'nullraum', art: 'wv', V, W, A, B, l1, l2, v1, v2, w1, w2}, min: 2});
}

GEN.vorverst = () => (zufall() < 0.6 ? vvRnf() : vvAllg());
function vvRnf(P) {
  const {a1, a2, b1, b2, k1, k2} = P || {a1: rnd(0, 5), a2: rnd(-3, 6), b1: pick([0, 0, 1]), b2: rnd(1, 4), k1: rnd(-2, 8), k2: rnd(-2, 12)}, al1 = a1 + k1, al2 = a2 + k2;
  if (al1 <= 0 || al2 <= 0) return null;
  const KDC = F(b2, al2), Kr = KDC.inv(), o = (x, warum) => ({text: `$K_r = ${tg(x)}$`, warum, wert: F(x).s()});
  const falsch = [o(KDC, 'Das ist $K_{DC}$ selbst. Die Vorverst\u00e4rkung ist die Inverse: $K_r = K_{DC}^{-1}$.'), o(Kr.neg(), 'Vorzeichen: $K_{DC} = -C\\,A_{cl}^{-1}B$ ist hier positiv.')];
  if (a2 > 0 && k2 !== 0) falsch.push(o(F(a2, b2), 'Mit der Strecke $A$ statt mit $A_{cl} = A - BK_c$ gerechnet.'));
  if (b2 !== 1) falsch.push(o(F(al2), `Den Z\u00e4hler $b_2 = ${b2}$ vergessen.`));
  if (al1 !== al2) falsch.push(o(F(al1, b2), `Falscher Koeffizient: Statisch z\u00e4hlt das konstante Glied $\\alpha_2 = ${al2}$, nicht $\\alpha_1$.`));
  return sc('vorverst', {fig: 'Regelgesetz mit Vorverst\u00e4rkung nach Skript 3.3.1: $u = K_r\\,r - K_c\\,x$. Ziel: $y = r$ im eingeschwungenen Zustand.',
    frage: `Strecke in Regelungsnormalform: $A = ${M([[-a1, -a2], [1, 0]])}$, $B = ${col([1, 0])}$, $C = ${row([b1, b2])}$, Regler $K_c = ${row([k1, k2])}$. Welche Vorverst\u00e4rkung $K_r$?`,
    ok: o(Kr, `$K_{DC} = ${tg(KDC)}$, invertiert.`), falsch: mischen(falsch),
    hinweis: 'Skript 3.3: $K_{DC} = -C\\,(A - BK_c)^{-1}B$ ist die statische Verst\u00e4rkung des geschlossenen Kreises, $K_r = K_{DC}^{-1}$. In Regelungsnormalform ist $K_{DC} = \\frac{b_2}{\\alpha_2}$.',
    zw: `$A_{cl} = A - BK_c = ${M([[-al1, -al2], [1, 0]])}$, also $\\alpha_2 = ${al2}$.`,
    weg: [`$A_{cl} = ${M([[-al1, -al2], [1, 0]])}$, wieder in Regelungsnormalform.`,
      `Geschlossener Kreis: $\\dfrac{${poly([b1, b2], 's')}}{${poly([1, al1, al2], 's')}}$, der Z\u00e4hler bleibt.`,
      `$K_{DC} = ${tg(KDC)}$, also $K_r = K_{DC}^{-1} = ${tg(Kr)}$.`,
      'Physikalisch: Ohne Vorverst\u00e4rkung bleibt $y_\\infty = K_{DC}\\,r$. $K_r$ skaliert $r$ so, dass $K_{DC}\\,K_r = 1$. Bei St\u00f6rungen mit Mittelwert ungleich null bleibt trotzdem eine Abweichung.'],
    chk: {orakel: 'vorverst', Acl: [[-al1, -al2], [1, 0]], B: [1, 0], C: [b1, b2]}, min: 2});
}
function vvAllg() {
  const A = [[rnd(-6, 2), rnd(-3, 3)], [rnd(-3, 3), rnd(-6, 2)]], [[a, b], [c, d]] = A, det = a * d - b * c;
  if (!(a + d < 0 && det > 0 && det <= 30)) return null;
  const B = pick([[1, 0], [0, 1]]), C = pick([[1, 0], [0, 1]]);
  const adj = [[d, -b], [-c, a]], adjB = [d * B[0] - b * B[1], -c * B[0] + a * B[1]], CadjB = C[0] * adjB[0] + C[1] * adjB[1];
  if (CadjB === 0) return null;
  const KDC = F(-CadjB, det), Kr = KDC.inv(), o = (x, warum) => ({text: `$K_r = ${tg(x)}$`, warum, wert: F(x).s()});
  const falsch = [o(Kr.neg(), 'Das Minus in $K_{DC} = -C\\,A_{cl}^{-1}B$ vergessen.'), o(KDC, 'Das ist $K_{DC}$ selbst. Die Vorverst\u00e4rkung ist die Inverse.')];
  if (det !== 1) falsch.push(o(F(1, -CadjB), `Nicht durch $\\det A_{cl} = ${det}$ geteilt.`));
  falsch.push(o(F(det, 1), 'Nur $\\det A_{cl}$ genommen, als w\u00e4re $C\\,\\operatorname{adj}(A_{cl})\\,B = -1$.'));
  return sc('vorverst', {fig: 'Regelgesetz mit Vorverst\u00e4rkung nach Skript 3.3.1: $u = K_r\\,r - K_c\\,x$. Ziel: $y = r$ im eingeschwungenen Zustand.',
    frage: `Geschlossener Kreis $A_{cl} = A - BK_c = ${M(A)}$, $B = ${col(B)}$, $C = ${row(C)}$. Welche Vorverst\u00e4rkung $K_r$?`,
    ok: o(Kr, '$K_r = K_{DC}^{-1}$ mit $K_{DC} = -C\\,A_{cl}^{-1}B$.'), falsch: mischen(falsch),
    hinweis: 'Skript 3.3: $K_{DC} = -C\\,(A - BK_c)^{-1}B$, dann $K_r = K_{DC}^{-1}$. 2\u00d72-Inverse: Diagonale tauschen, Nebendiagonale Vorzeichen wechseln, durch die Determinante teilen.',
    zw: `$\\det A_{cl} = ${det}$, $A_{cl}^{-1} = \\frac{1}{${det}}${M(adj)}$.`,
    weg: [`$A_{cl}^{-1}B = \\frac{1}{${det}}${col(adjB)}$, $K_{DC} = -C\\,A_{cl}^{-1}B = ${tg(KDC)}$.`,
      `$K_r = K_{DC}^{-1} = ${tg(Kr)}$.`,
      'Physikalisch: $K_r$ misst nichts, es skaliert nur $r$. Es stimmt nur, solange das Modell stimmt und keine St\u00f6rung wirkt.'],
    chk: {Acl: A, B, C}, min: 2});
}

GEN.integr = () => (zufall() < 0.65 ? intK() : intAug());
function intK(a0, b0, w0) {
  const a = a0 === undefined ? rnd(-3, 3) : a0, b = b0 || pick([1, 1, 2, 3]), w = w0 || wunsch();
  if ((w.a1 + a) % b !== 0 || w.a2 % b !== 0) return null;
  const Kp = (w.a1 + a) / b, Kr = -w.a2 / b;
  const o = (x, y, warum) => ({text: `$K_c = ${row([x, y])}$`, warum, wert: [F(x).s(), F(y).s()]});
  const falsch = [o(Kp, -Kr, 'Vorzeichen von $K_r$: Aus $-b\\,K_r = \\alpha_2$ folgt $K_r = -\\alpha_2/b$, also negativ.'), o(F(w.a1 - a, b), Kr, 'Vorzeichen von $a$: Der Koeffizient ist $b\\,K_p - a$.')];
  if (a !== 0) falsch.push(o(F(w.a1, b), Kr, 'Die Strecke $a$ vergessen.'));
  if (b !== 1) falsch.push(o(w.a1 + a, -w.a2, `Den Faktor $b = ${b}$ vergessen.`));
  const bK = b === 1 ? 'K_p' : b + 'K_p', bKr = b === 1 ? 'K_r' : b + 'K_r';
  const Aaug = M([[a, 0], [-1, 0]]), Baug = col([b, 0]);
  return sc('integr', {fig: 'Integratoren nach Skript 3.3.2: $\\dot x_r = e = r - y$, $x_{aug} = \\begin{bmatrix}x_p\\\\ x_r\\end{bmatrix}$, $K_c = \\begin{bmatrix}K_p & K_r\\end{bmatrix}$, $u = -K_p\\,x_p - K_r\\,x_r$.',
    frage: `Strecke $\\dot x_p = ${lin([[a, 'x_p'], [b, 'u']])}$, $y = x_p$. Welches $K_c = \\begin{bmatrix}K_p & K_r\\end{bmatrix}$ setzt die Pole des erweiterten Kreises auf ${w.text}?`,
    ok: o(Kp, Kr, 'Koeffizientenvergleich mit $\\lambda^2 + (bK_p - a)\\lambda - bK_r$.'), falsch: mischen(falsch),
    hinweis: 'Erweitertes System: $A_{aug} = \\begin{bmatrix}A & 0\\\\ -C & 0\\end{bmatrix}$, $B_{aug} = \\begin{bmatrix}B\\\\ 0\\end{bmatrix}$. Dann Polvorgabe f\u00fcr $A_{aug} - B_{aug}K_c$ mit zwei Wunschpolen.',
    zw: `$A_{aug} = ${Aaug}$, $B_{aug} = ${Baug}$, $\\det(\\lambda I - A_{aug} + B_{aug}K_c) = \\lambda^2 + (${bK}${plus(-a)})\\,\\lambda - ${bKr}$.`,
    weg: [`$A_{aug} = ${Aaug}$, $B_{aug} = ${Baug}$.`,
      `$A_{aug} - B_{aug}K_c = ${M([[lin([[a, ''], [-b, 'K_p']]), lin([[-b, 'K_r']])], [-1, 0]])}$, charakteristisches Polynom $\\lambda^2 + (${bK}${plus(-a)})\\,\\lambda - ${bKr}$.`,
      `Wunsch: ${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$.`,
      `$${bK}${plus(-a)} = ${w.a1}$ gibt $K_p = ${Kp}$. $-${bKr} = ${w.a2}$ gibt $K_r = ${Kr}$.`,
      'Physikalisch: $x_r$ summiert den Fehler $e = r - y$. Station\u00e4r ist $\\dot x_r = e = 0$, also $y = r$, auch bei Modellfehlern und konstanten St\u00f6rungen. Mit $u = -K_p\\,x_p - K_r\\,x_r$ kommt $K_r$ negativ heraus.'],
    chk: {orakel: 'integr', art: 'k', a, b, pole: w.pole}, min: 2});
}
function intAug() {
  const A = [[rnd(-4, 2), rnd(-3, 3)], [rnd(-3, 3), rnd(-4, 2)]], B = pick([[1, 0], [0, 1]]), C = pick([[1, 0], [0, 1], [1, 1], [2, 0]]);
  const [[a, b], [c, d]] = A, [c1, c2] = C, ok3 = [[a, b, 0], [c, d, 0], [-c1, -c2, 0]];
  const o = (X, warum) => ({text: `$A_{aug} = ${M(X)}$`, warum, wert: mat(X)});
  return sc('integr', {fig: 'Integratoren nach Skript 3.3.2: $\\dot x_r = e = r - y$, $x_{aug} = \\begin{bmatrix}x_p\\\\ x_r\\end{bmatrix}$ mit $x_p = \\begin{bmatrix}x_1\\\\ x_2\\end{bmatrix}$.',
    frage: `Strecke $A = ${M(A)}$, $B = ${col(B)}$, $C = ${row(C)}$. Welche erweiterte Systemmatrix $A_{aug}$?`,
    ok: o(ok3, 'Unten links $-C$, weil $\\dot x_r = r - C\\,x_p$.'),
    falsch: mischen([o([[a, b, 0], [c, d, 0], [c1, c2, 0]], 'Vorzeichen: $\\dot x_r = r - y = r - C\\,x_p$, also $-C$.'),
      o([[a, b, B[0]], [c, d, B[1]], [-c1, -c2, 0]], '$B$ geh\u00f6rt nicht in $A_{aug}$, sondern in $B_{aug} = \\begin{bmatrix}B\\\\ 0\\end{bmatrix}$.'),
      o([[a, b, -c1], [c, d, -c2], [0, 0, 0]], '$-C$ als Spalte eingesetzt. $\\dot x_r$ h\u00e4ngt von $x_p$ ab, also steht $-C$ in der unteren Zeile.')]),
    hinweis: '$\\dot x_p = A\\,x_p + B\\,u$ und $\\dot x_r = r - C\\,x_p$. Die Koeffizienten von $x_1$, $x_2$, $x_r$ zeilenweise eintragen. $r$ und $u$ geh\u00f6ren nicht in $A_{aug}$.',
    zw: `Untere Zeile: $\\dot x_r = ${lin([[-c1, 'x_1'], [-c2, 'x_2']])} + 0 \\cdot x_r + r$.`,
    weg: [`$A_{aug} = \\begin{bmatrix}A & 0\\\\ -C & 0\\end{bmatrix} = ${M(ok3)}$, $B_{aug} = ${col([B[0], B[1], 0])}$.`,
      'Physikalisch: Der Integrator sieht nur den Fehler. Er h\u00e4ngt \u00fcber $-C$ von $x_p$ ab und nicht von sich selbst, darum unten rechts $0$.',
      'Mit $n = 2$ Streckenzust\u00e4nden und $p = 1$ Ausgang braucht der erweiterte Kreis $n + p = 3$ Wunschpole.'],
    chk: {orakel: 'integr', art: 'aug', A, C}, min: 1});
}

// ---------- Blitzfragen ----------
const BLITZ = {
  blitz2: [
    ['Die Anzahl Zust\u00e4nde ist die Anzahl unabh\u00e4ngiger Energiespeicher.', true, 'Jede Spule bringt einen Strom, jeder Kondensator eine Spannung, jede Masse Geschwindigkeit und Position.'],
    ['Widerst\u00e4nde bringen je einen Zustand ins Modell.', false, 'Widerst\u00e4nde speichern keine Energie, sie bringen keinen Zustand.'],
    ['$D \\neq 0$ heisst: Der Eingang wirkt ohne Verz\u00f6gerung auf den Ausgang.', true, 'Durchgriff: $y = Cx + Du$, $u$ erscheint sofort in $y$.'],
    ['Bei $x = T\\,\\tilde x$ gilt $\\tilde A = T^{-1}AT$.', true, 'Skript 2.3: einsetzen und von links mit $T^{-1}$ multiplizieren.'],
    ['Bei $x = T\\,\\tilde x$ gilt $\\tilde B = B\\,T$.', false, 'Skript 2.3: $\\tilde B = T^{-1}B$ und $\\tilde C = CT$.'],
    ['Eine Transformation $x = T\\,\\tilde x$ \u00e4ndert die Eigenwerte.', false, '$T^{-1}AT$ ist \u00e4hnlich zu $A$, gleiche Eigenwerte.'],
    ['Eine Transformation $x = T\\,\\tilde x$ \u00e4ndert $G(s)$ nicht.', true, '$T$ und $T^{-1}$ k\u00fcrzen sich, das Verhalten von aussen bleibt.'],
    ['F\u00fcr die Modalform nimmt man $T = V$, die Matrix der Eigenvektoren.', true, 'Skript 2.3.1: Dann ist $\\tilde A$ diagonal.'],
    ['In der Regelungsnormalform nach Skript stehen $-a_1$ und $-a_2$ in der ersten Zeile von $A$.', true, 'Skript 2.3.3: dazu $B = \\begin{bmatrix}1\\\\ 0\\end{bmatrix}$, $C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$.'],
    ['In der Beobachtungsnormalform nach Skript ist $C = \\begin{bmatrix}1 & 0\\end{bmatrix}$.', true, 'Skript 2.3.4: Der Z\u00e4hler steht in $B$.'],
    ['Die Pole von $G(s)$ sind immer alle Eigenwerte von $A$.', false, 'Nicht steuerbare oder nicht beobachtbare Eigenwerte k\u00fcrzen sich und fehlen in $G(s)$.'],
    ['$K_{DC} = -C\\,A^{-1}B + D$ existiert nur, wenn $A$ invertierbar ist.', true, 'Skript 2.4.2: Ein Eigenwert $0$ ist ein Integrator, die statische Verst\u00e4rkung ist dann unendlich.'],
    ['$K_{DC}$ eines instabilen Systems ist aussagekr\u00e4ftig.', false, 'Skript 2.4.2: Man kann es ausrechnen, aber es hat keine Aussagekraft. Zuerst die Stabilit\u00e4t pr\u00fcfen.'],
    ['Beim Feder-Masse-D\u00e4mpfer mit $y = p$ ist $K_{DC} = \\frac1k$.', true, 'Station\u00e4r bleibt nur die Feder: $f = k\\,p$.'],
    ['Ein Pol im Ursprung, alle anderen links: grenzstabil.', true, 'Skript 2.4.3: Pole auf der imagin\u00e4ren Achse inklusive Ursprung, Rest links.'],
    ['Zwei Pole im Ursprung (doppelter Integrator) sind grenzstabil.', false, 'Skript 2.4.3: Das ist instabil.'],
    ['Bei 2\u00d72 heisst Spur $< 0$ und $\\det > 0$: stabil.', true, 'Summe negativ und Produkt positiv geht nur, wenn beide Realteile negativ sind.'],
    ['Steuerbar heisst: Es gibt ein $u(t)$, das jeden Anfangszustand in endlicher Zeit nach $x_f = 0$ bringt.', true, 'Skript 2.4.4, Definition.'],
    ['Ein System ist steuerbar, sobald $B$ keine Null enth\u00e4lt.', false, 'Das Nullmuster entscheidet nicht, nur der Rang von $S_1$.'],
    ['Die Steuerbarkeitsmatrix ist $S_1 = \\begin{bmatrix}B & AB & \\cdots & A^{n-1}B\\end{bmatrix}$.', true, 'Skript 2.4.4: steuerbar genau dann, wenn $\\operatorname{rang} S_1 = n$.'],
    ['Die Beobachtbarkeitsmatrix $S_2$ hat $C$, $CA$, ... nebeneinander.', false, 'Skript 2.4.5: untereinander, $S_2 = \\begin{bmatrix}C\\\\ CA\\\\ \\vdots\\end{bmatrix}$.'],
    ['Beobachtbar heisst: Der Anfangszustand l\u00e4sst sich eindeutig aus $y(t)$ in endlicher Zeit bestimmen.', true, 'Skript 2.4.5, Definition. $A$, $C$ und $B\\,u(t)$ gelten als bekannt.'],
    ['Stabilisierbar heisst: Alle Pole sind steuerbar oder stabil.', true, 'Skript 2.4.4: Was man nicht steuern kann, muss von selbst abklingen.'],
    ['Entdeckbar heisst: Alle Pole sind beobachtbar oder stabil.', true, 'Skript 2.4.5: Was man nicht sieht, muss von selbst abklingen.'],
    ['In der Modalform ist ein Zustand ohne Verbindung zu einem Eingang nicht steuerbar.', true, 'Skript 2.4.4: Zeile von $B$ null.'],
    ['Das Ablesen in der Modalform geht auch, wenn $A$ nicht diagonalisierbar ist.', false, 'Skript 2.4.4: Nur in der Modalform. Bei mehrfachen Eigenwerten geht das oft nicht.'],
    ['Nullstellen sind die $\\lambda_i$, bei denen die Rosenbrock-Matrix $P(\\lambda_i)$ keinen vollen Rang hat.', true, 'Skript 2.4.6: $P(\\lambda) = \\begin{bmatrix}\\lambda I - A & -B\\\\ C & D\\end{bmatrix}$.'],
    ['Die Nullstellen \u00e4ndern sich bei einer Zustandstransformation.', false, 'Nullstellen sind invariant, wie die Eigenwerte und $G(s)$.'],
    ['Nach dem Linearisieren enth\u00e4lt $A$ noch die Variable $x$.', false, 'Skript 2.5: Die Ableitungen werden im Arbeitspunkt ausgewertet, $A$ enth\u00e4lt nur Zahlen.'],
    ['$\\Delta x$, $\\Delta u$, $\\Delta y$ sind Abweichungen vom Arbeitspunkt, keine absoluten Werte.', true, 'Skript 2.5.'],
  ],
  blitz3: [
    ['Die Zustandsr\u00fcckf\u00fchrung setzt voraus, dass alle Zust\u00e4nde gemessen werden, also $C = I$.', true, 'Skript 3.1.1: starke Annahme, in der Praxis oft nicht erf\u00fcllt.'],
    ['Die Ausgangsr\u00fcckf\u00fchrung braucht eine beobachtbare Regelstrecke.', true, 'Skript 3.1.2.'],
    ['Methoden f\u00fcr Ausgangsr\u00fcckf\u00fchrung lassen sich auch f\u00fcr Zustandsr\u00fcckf\u00fchrung nutzen, aber nicht umgekehrt.', true, 'Skript 3.1.2.'],
    ['Ein Beobachter sch\u00e4tzt $\\hat x$ aus $u$ und $y$.', true, 'Skript 3.1.3: Er enth\u00e4lt ein Modell der Strecke. Synonym: Sch\u00e4tzer.'],
    ['Beobachter sind normalerweise statisch.', false, 'Skript 3.1.4: Beobachter sind normalerweise dynamisch.'],
    ['Modale Regler und LQ-Regler sind statische Regler.', true, 'Skript 3.1.4: $u = -K_c\\,x$, eine reine Verst\u00e4rkung.'],
    ['$H_2$- und $H_\\infty$-Regler sind statisch.', false, 'Skript 3.1.5: Sie sind dynamisch.'],
    ['Das Minus in $u = -K_c\\,x$ steht f\u00fcr negative R\u00fcckf\u00fchrung.', true, 'Skript 3.2: \u00fcblich in der Regelungstechnik.'],
    ['$K_c$ hat das Format $m \\times n$.', true, 'Skript 3.2: $K_c \\in \\mathbb{R}^{m \\times n}$.'],
    ['Im geschlossenen Kreis gilt $A_{cl} = A + B\\,K_c$.', false, 'Skript 3.2: $A_{cl} = A - B\\,K_c$.'],
    ['Die R\u00fcckf\u00fchrung $u = -K_c\\,x$ verschiebt die Nullstellen.', false, 'Nur die Pole wandern, die Nullstellen bleiben.'],
    ['F\u00fcr freie Polplatzierung muss $(A, B)$ steuerbar sein.', true, 'Nicht steuerbare Eigenwerte erreicht $K_c$ nicht.'],
    ['Bei der modalen Regelung nach Skript d\u00fcrfen Wunschpole doppelt vorkommen.', false, 'Skript 3.2.1: Doppelte Pole sind nicht erlaubt, sonst ist $V$ nicht invertierbar.'],
    ['Sehr nahe beieinander liegende Wunschpole k\u00f6nnen numerische Probleme geben.', true, 'Skript 3.2.2: $V$ wird fast singul\u00e4r.'],
    ['Zu schnelle Wunschpole k\u00f6nnen die Stellglieder \u00fcberfordern.', true, 'Skript 3.2.1: $-\\operatorname{Re}(\\lambda_i) < r_{max}$ oder $|\\lambda_i| < \\omega_{max}$.'],
    ['Zu langsame Wunschpole verschlechtern die Regelg\u00fcte.', true, 'Skript 3.2.1: $-\\operatorname{Re}(\\lambda_i) > r_{min}$ oder $|\\lambda_i| > \\omega_{min}$.'],
    ['Komplexe Wunschpole gibt man als konjugiertes Paar vor.', true, 'Skript 3.2.1, zum Beispiel $-2 \\pm 2j$.'],
    ['Im Nullraum-Algorithmus ist $w_i = K_c\\,v_i$.', true, 'Skript 3.2.2: der Vektor der Eingangsrichtungen, Format $m \\times 1$.'],
    ['Gesucht ist der Kern von $\\begin{bmatrix}A - \\lambda_i I & -B\\end{bmatrix}$.', true, 'Skript 3.2.2: f\u00fcr jeden Wunschpol neu.'],
    ['Der Nullraum-Algorithmus liefert $K_c = V\\,W^{-1}$.', false, 'Skript 3.2.2: $K_c = W\\,V^{-1}$.'],
    ['Mit $u = r - K_c\\,x$ gilt $K_{DC} = -C\\,(A - BK_c)^{-1}B$.', true, 'Skript 3.3: statische Verst\u00e4rkung des geschlossenen Kreises.'],
    ['Eine gr\u00f6ssere Verst\u00e4rkung $K_c$ beseitigt die bleibende Regelabweichung vollst\u00e4ndig.', false, 'Skript 3.3: Sie verkleinert sie nur und macht die Stellglieder aggressiver.'],
    ['Die Vorverst\u00e4rkung ist $K_r = K_{DC}^{-1}$.', true, 'Skript 3.3.1: dann ist $K_{DC}\\,K_r = I$.'],
    ['$K_r = K_{DC}^{-1}$ geht auch, wenn die Strecke mehr Ausg\u00e4nge als Eing\u00e4nge hat.', false, 'Skript 3.3.1: $K_{DC}$ muss quadratisch sein, $p = m$. Die Pseudoinverse hilft nur bei mehr Eing\u00e4ngen als Ausg\u00e4ngen.'],
    ['Die Vorverst\u00e4rkung garantiert $y = r$ auch bei St\u00f6rungen mit Mittelwert ungleich null.', false, 'Skript 3.3.1: Dann ist die Beseitigung nicht garantiert.'],
    ['Die Vorverst\u00e4rkung verschiebt die Pole.', false, '$K_r$ sitzt vor dem Kreis und skaliert nur $r$.'],
    ['Mit Integratoren gilt station\u00e4r $\\dot x_r = e = 0$, also keine bleibende Regelabweichung.', true, 'Skript 3.3.2, solange der Kreis stabil ist.'],
    ['Pro Komponente von $e = r - y$, die verschwinden soll, braucht es einen Integrator.', true, 'Skript 3.3.2.'],
    ['In Skript 3.3.2 heisst der R\u00fcckf\u00fchranteil der Integratorzust\u00e4nde $K_r$.', true, 'Achtung, Namensgleichheit: In 3.3.1 ist $K_r$ die Vorverst\u00e4rkung. In 3.3.2 gilt $K_c = \\begin{bmatrix}K_p & K_r\\end{bmatrix}$.'],
    ['Es gilt $A_{aug} = \\begin{bmatrix}A & 0\\\\ C & 0\\end{bmatrix}$.', false, 'Skript 3.3.2: unten links steht $-C$, weil $\\dot x_r = r - C\\,x_p$.'],
    ['Mit Integratoren braucht es $n + p$ Wunschpole statt $n$.', true, 'Skript 3.3.2: $A_{aug}$ hat mehr Zust\u00e4nde.'],
    ['Integratoren k\u00f6nnen die Schwingungsneigung erh\u00f6hen, besonders bei Modellfehlern.', true, 'Skript 3.3.2: wie beim PID-Regler.'],
  ],
};
const deck = {};
function blitz(id) {
  if (!deck[id] || !deck[id].length) deck[id] = mischen(BLITZ[id].slice());
  const [text, r, warum] = deck[id].pop();
  return {thema: id, typ: 'rf', frage: text, r, warum, min: 0.5, pkt: 1};
}
GEN.blitz2 = () => blitz('blitz2');
GEN.blitz3 = () => blitz('blitz3');

// ================= Stufe 1: Verstehen (kleine Schritte) =================
const mv2 = (P, v) => [P[0][0] * v[0] + P[0][1] * v[1], P[1][0] * v[0] + P[1][1] * v[1]];
const vm2 = (v, P) => [v[0] * P[0][0] + v[1] * P[1][0], v[0] * P[0][1] + v[1] * P[1][1]];
const m2 = () => [[rnd(-3, 3), rnd(-3, 3)], [rnd(-3, 3), rnd(-3, 3)]];
const sortab = v => v.slice().sort((p, q) => q - p);

// ---------- K1 Werkzeuge ----------
GEN.w_matvec = () => {
  const A = m2(), x = [rnd(-3, 3), rnd(-3, 3)];
  if (!x[0] || !x[1] || A.flat().filter(v => v === 0).length > 1) return null;
  const y = mv2(A, x), AT = [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
  const o = (v, warum) => ({text: `$${col(v)}$`, warum, wert: v});
  return sc('w_matvec', {fig: 'Skript 1.5.4. Diesen Schritt braucht ihr f\u00fcr $A\\,x$, f\u00fcr $A\\,B$ in $S_1$ und f\u00fcr $C\\,A$ in $S_2$.',
    frage: `$A = ${M(A)}$, $x = ${col(x)}$. Was ergibt $A\\,x$?`,
    ok: o(y, 'Zeile mal Spalte: Eintrag $i$ ist Zeile $i$ von $A$ mal $x$.'),
    falsch: mischen([o(mv2(AT, x), 'Spalten statt Zeilen genommen. Das w\u00e4re $A^T x$.'),
      o([A[0][0] * x[0], A[1][1] * x[1]], 'Nur die Diagonale gerechnet. Die Nebendiagonale geh\u00f6rt dazu.'),
      o([y[1], y[0]], 'Die beiden Eintr\u00e4ge vertauscht. Zeile 1 von $A$ gibt Eintrag 1.'),
      o([A[0][0] * x[1] + A[0][1] * x[0], A[1][0] * x[1] + A[1][1] * x[0]], 'Die Komponenten von $x$ vertauscht. Spalte 1 von $A$ trifft $x_1$.')]),
    hinweis: 'Zeile mal Spalte: Eintrag $i$ von $A\\,x$ ist $a_{i1}x_1 + a_{i2}x_2$.',
    zw: `Erster Eintrag: $${A[0][0]} \\cdot ${par(x[0])} + ${par(A[0][1])} \\cdot ${par(x[1])}$.`,
    weg: [`Zeile 1: $${A[0][0]} \\cdot ${par(x[0])} + ${par(A[0][1])} \\cdot ${par(x[1])} = ${y[0]}$.`,
      `Zeile 2: $${A[1][0]} \\cdot ${par(x[0])} + ${par(A[1][1])} \\cdot ${par(x[1])} = ${y[1]}$.`],
    chk: {orakel: 'w_matvec', A, x}, min: 1});
};

GEN.w_det = () => {
  const [a, b, c, d] = [rnd(-4, 4), rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)];
  if (!a || !b || !c || !d) return null;
  const sp = a + d, de = a * d - b * c;
  const o = (s, dd, warum) => ({text: `Spur $= ${s}$, $\\det A = ${dd}$`, warum, wert: [s, dd]});
  return sc('w_det', {fig: 'Skript 1.6.6. Spur und Determinante entscheiden bei 2\u00d72 schon \u00fcber die Stabilit\u00e4t.',
    frage: `$A = ${M([[a, b], [c, d]])}$. Spur und Determinante?`,
    ok: o(sp, de, 'Spur: Summe der Hauptdiagonale. $\\det A = a_{11}a_{22} - a_{12}a_{21}$.'),
    falsch: mischen([o(sp, a * d + b * c, 'Plus statt minus: $\\det A = a_{11}a_{22} - a_{12}a_{21}$.'),
      o(sp, b * c - a * d, 'Vorzeichen vertauscht: Hauptdiagonale minus Nebendiagonale.'),
      o(b + c, de, 'Die Spur ist die Summe der Hauptdiagonale, nicht der Nebendiagonale.'),
      o(sp, a * b - c * d, 'Zeilen multipliziert statt \u00fcber Kreuz.')]),
    hinweis: 'Spur: $a_{11} + a_{22}$. Determinante: Hauptdiagonale mal, minus Nebendiagonale mal.',
    zw: `$\\det A = ${par(a)} \\cdot ${par(d)} - ${par(b)} \\cdot ${par(c)}$.`,
    weg: [`Spur $= ${a}${plus(d)} = ${sp}$.`, `$\\det A = ${a * d} - ${par(b * c)} = ${de}$.`,
      'Merke: $\\lambda_1 + \\lambda_2 =$ Spur und $\\lambda_1 \\lambda_2 = \\det A$. Charakteristisches Polynom: $\\lambda^2 - \\operatorname{Spur}\\,\\lambda + \\det A$.'],
    chk: {orakel: 'w_det', A: [[a, b], [c, d]]}, min: 1});
};

GEN.w_inv = () => {
  const a = rnd(-3, 4), b = rnd(-3, 3), c = rnd(-3, 3), d = rnd(-3, 4), de = a * d - b * c;
  if (![1, -1, 2, -2].includes(de) || b === c || !b || !c) return null;
  const mul = (X, f) => X.map(r => r.map(v => F(f).mul(v)));
  const adj = [[d, -b], [-c, a]], ok = mul(adj, F(1, de));
  const o = (X, warum) => ({text: `$${M(X)}$`, warum, wert: mat(X)});
  const vor = de === 1 ? '' : t(F(1, de)) + ' \\cdot ';
  return sc('w_inv', {fig: 'Skript 1.6.7. Die 2\u00d72-Inverse braucht ihr f\u00fcr $K_{DC} = -C\\,A^{-1}B + D$ und f\u00fcr $K_c = W\\,V^{-1}$.',
    frage: `$A = ${M([[a, b], [c, d]])}$. Was ist $A^{-1}$?`,
    ok: o(ok, 'Hauptdiagonale tauschen, Nebendiagonale negieren, durch $\\det A$ teilen.'),
    falsch: mischen([o(mul([[a, -b], [-c, d]], F(1, de)), 'Die Hauptdiagonale nicht getauscht.'),
      o(mul([[d, b], [c, a]], F(1, de)), 'Die Nebendiagonale nicht negiert.'),
      o(mul([[d, -c], [-b, a]], F(1, de)), 'Die Nebendiagonale zus\u00e4tzlich gespiegelt. $a_{12}$ bleibt oben rechts, nur mit anderem Vorzeichen.'),
      o(adj.map(r => r.map(v => F(v))), 'Nicht durch $\\det A$ geteilt.'),
      o(mul(adj, F(-1, de)), 'Vorzeichen der Determinante verloren.')]),
    hinweis: '$\\begin{bmatrix}a & b\\\\ c & d\\end{bmatrix}^{-1} = \\frac{1}{ad - bc}\\begin{bmatrix}d & -b\\\\ -c & a\\end{bmatrix}$.',
    zw: `$\\det A = ${par(a)} \\cdot ${par(d)} - ${par(b)} \\cdot ${par(c)} = ${de}$.`,
    weg: [`$\\det A = ${de}$.`, `$A^{-1} = ${vor}${M(adj)} = ${M(ok)}$.`, 'Probe: $A\\,A^{-1} = I$. Bei $\\det A = 0$ gibt es keine Inverse.'],
    chk: {orakel: 'w_inv', A: [[a, b], [c, d]]}, min: 1});
};

GEN.w_dreieck = () => {
  const n = pick([2, 3]), dg = mischen([-5, -4, -3, -2, -1, 1, 2, 3]).slice(0, n), A = [];
  for (let i = 0; i < n; i++) { A.push([]); for (let j = 0; j < n; j++) A[i].push(i === j ? dg[i] : j > i ? rnd(-4, 4) : 0); }
  const unten = zufall() < 0.4, X = unten ? A[0].map((_, i) => A.map(r => r[i])) : A;
  if (X.flat().filter(v => v === 0).length > (n === 2 ? 1 : 4)) return null;
  const txt = v => sortab(v).map(x => `$${x}$`).join(', ');
  const o = (v, warum) => ({text: txt(v), warum, wert: sortab(v)});
  const falsch = [o(X[0], 'Das ist die erste Zeile. Die Eigenwerte stehen auf der Diagonalen.'),
    o(X.map(r => r[n - 1]), 'Das ist die letzte Spalte. Die Eigenwerte stehen auf der Diagonalen.'),
    o(X.map((r, i) => r[n - 1 - i]), 'Das ist die Nebendiagonale.')];
  if (n === 2) falsch.push(o([dg[0] + dg[1], dg[0] * dg[1]], 'Das sind Spur und Determinante, nicht die Eigenwerte.'));
  return sc('w_dreieck', {fig: 'Skript 1.7.2. Darum liest man die Pole in der Modalform direkt ab.',
    frage: `$A = ${M(X)}$. Welche Eigenwerte hat $A$?`,
    ok: o(dg, 'Bei einer Dreiecksmatrix stehen die Eigenwerte auf der Diagonalen.'), falsch: mischen(falsch),
    hinweis: '$\\det(A - \\lambda I)$ einer Dreiecksmatrix ist das Produkt der Diagonaleintr\u00e4ge $(a_{ii} - \\lambda)$.',
    zw: `$\\det(A - \\lambda I) = ${dg.map(x => `(${x} - \\lambda)`).join('')}$.`,
    weg: [`$A - \\lambda I$ ist wieder eine Dreiecksmatrix, ihre Determinante ist das Produkt der Diagonale: $${dg.map(x => `(${x} - \\lambda)`).join('')} = 0$.`,
      `Eigenwerte: ${txt(dg)}. Die Eintr\u00e4ge ausserhalb der Diagonale spielen keine Rolle.`],
    chk: {orakel: 'w_dreieck', A: X}, min: 1});
};

// Stufe 2 Werkzeuge
function ew2Matrix() {
  let l1 = rnd(-6, 3), l2 = rnd(-6, 3); if (l1 === l2) return null; if (l1 < l2) [l1, l2] = [l2, l1];
  const s = l1 + l2, p = l1 * l2, a = rnd(-5, 4), d = s - a, bc = a * d - p;
  if (bc === 0) return null;
  const tl = []; for (let k = 1; k <= Math.abs(bc); k++) if (bc % k === 0) tl.push(k, -k);
  const b = pick(tl), c = bc / b;
  if ([a, b, c, d].some(x => Math.abs(x) > 9)) return null;
  return {A: [[a, b], [c, d]], l1, l2, s, p};
}
GEN.w_ew2 = () => {
  const E = ew2Matrix(); if (!E) return null;
  const {A, l1, l2, s, p} = E, [[a, b], [c, d]] = A;
  const o = (v, warum) => ({text: `$\\lambda_1 = ${v[0]}$, $\\lambda_2 = ${v[1]}$`, warum, wert: v});
  return sc('w_ew2', {fig: 'Skript 1.7.2: $\\det(A - \\lambda I) = 0$.',
    frage: `$A = ${M(A)}$. Welche Eigenwerte hat $A$?`,
    ok: o([l1, l2], `Nullstellen von $${poly([1, -s, p], LAM)}$.`),
    falsch: mischen([o(sortab([-l1, -l2]), 'Vorzeichen: Das Polynom ist $\\lambda^2 - \\operatorname{Spur}\\,\\lambda + \\det A$, nicht $+\\operatorname{Spur}$.'),
      o(sortab([a, d]), 'Die Diagonale gilt nur bei Dreiecks- oder Diagonalmatrizen. Hier ist die Nebendiagonale voll.'),
      o(sortab([s, p]), 'Das sind Spur und Determinante. Sie sind Summe und Produkt der Eigenwerte.'),
      o(sortab([l1, -l2]), 'Ein Vorzeichen falsch. Probe: Summe muss die Spur sein, Produkt die Determinante.')]),
    hinweis: 'Charakteristisches Polynom bei 2\u00d72: $\\lambda^2 - \\operatorname{Spur}\\,\\lambda + \\det A = 0$.',
    zw: `Spur $= ${s}$, $\\det A = ${par(a)} \\cdot ${par(d)} - ${par(b)} \\cdot ${par(c)} = ${p}$.`,
    weg: [`Spur $= ${s}$, $\\det A = ${p}$.`, `$${poly([1, -s, p], LAM)} = (\\lambda ${plus(-l1)})(\\lambda ${plus(-l2)}) = 0$.`,
      `$\\lambda_1 = ${l1}$, $\\lambda_2 = ${l2}$. Probe: Summe $${s}$, Produkt $${p}$.`],
    chk: {orakel: 'w_ew2', A}, min: 2});
};

GEN.w_evec = () => {
  const E = ew2Matrix(); if (!E) return null;
  const {A, l1, l2} = E, [[a, b]] = A;
  const v = normv([b, l1 - a]);
  if (v.some(x => Math.abs(x) > 9)) return null;
  const kand = [[normv([b, l2 - a]), `Das ist ein Eigenvektor zu $\\lambda_2 = ${l2}$.`],
    [normv([l1 - a, b]), 'Komponenten vertauscht. Aus der ersten Zeile $(a_{11} - \\lambda)v_1 + a_{12}v_2 = 0$ folgt $v = \\begin{bmatrix}a_{12}\\\\ \\lambda - a_{11}\\end{bmatrix}$.'],
    [normv([b, a - l1]), 'Vorzeichen in der zweiten Komponente falsch.'],
    [[1, 1], 'Einsetzen zeigt: $(A - \\lambda_1 I)\\,v \\neq 0$.'], [[1, 0], 'Einsetzen zeigt: $(A - \\lambda_1 I)\\,v \\neq 0$.']]
    .filter(k => !parallel(k[0], v));
  const o = (x, warum) => ({text: `$v = ${col(x)}$`, warum, wert: x});
  const Ml = [[A[0][0] - l1, A[0][1]], [A[1][0], A[1][1] - l1]];
  return sc('w_evec', {fig: 'Skript 1.7.3: $(A - \\lambda_i I)\\,v_i = 0$.',
    frage: `$A = ${M(A)}$ hat den Eigenwert $\\lambda_1 = ${l1}$. Welcher Vektor ist ein Eigenvektor dazu?`,
    ok: o(v, 'Erf\u00fcllt $(A - \\lambda_1 I)\\,v = 0$. Jedes Vielfache w\u00e4re auch richtig.'), falsch: mischen(kand.map(k => o(k[0], k[1]))),
    hinweis: '$A - \\lambda_1 I$ bilden. Eine Zeile reicht, die zweite ist abh\u00e4ngig. Aus $\\begin{bmatrix}p & q\\end{bmatrix}$ folgt $v = \\begin{bmatrix}q\\\\ -p\\end{bmatrix}$.',
    zw: `$A - \\lambda_1 I = ${M(Ml)}$.`,
    weg: [`$A - \\lambda_1 I = ${M(Ml)}$, Rang 1.`, `Erste Zeile: $${lin([[Ml[0][0], 'v_1'], [Ml[0][1], 'v_2']])} = 0$, also $v = ${col(v)}$ (normiert auf ganze Zahlen).`,
      'Schnellprobe an der Pr\u00fcfung: Option einsetzen, $(A - \\lambda_1 I)\\,v$ muss null geben.'],
    chk: {orakel: 'w_evec', A, lam: l1}, min: 2});
};

GEN.w_rang = () => {
  const r = pick([1, 2, 2, 3]), z = () => [rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)];
  const r1 = z(); let r2 = z(), r3, wie = '';
  if (r1.filter(v => v).length < 2) return null;
  if (r === 1) { const k = pick([-2, -1, 2, 3]), m = pick([-1, 2, -3]); r2 = r1.map(v => k * v); r3 = r1.map(v => m * v); wie = `Zeile 2 ist das $${k}$-fache, Zeile 3 das $${m}$-fache von Zeile 1.`; }
  else if (r === 2) { if (parallel(r1, r2) || r2.every(v => !v)) return null; const al = pick([-1, 1, 2]), be = pick([-1, 1, 2]); r3 = r1.map((v, i) => al * v + be * r2[i]); wie = `Zeile 3 $= ${al === 1 ? '' : al === -1 ? '-' : al}\\,$Zeile 1 $${be < 0 ? '-' : '+'} ${Math.abs(be) === 1 ? '' : Math.abs(be)}\\,$Zeile 2.`; }
  else { r3 = z(); }
  const Mm = [r1, r2, r3];
  const det = r1[0] * (r2[1] * r3[2] - r2[2] * r3[1]) - r1[1] * (r2[0] * r3[2] - r2[2] * r3[0]) + r1[2] * (r2[0] * r3[1] - r2[1] * r3[0]);
  if (r === 3 && det === 0) return null;
  if (r === 3) wie = `$\\det M = ${det} \\neq 0$, alle Zeilen unabh\u00e4ngig.`;
  if (Mm.flat().some(v => Math.abs(v) > 9)) return null;
  const o = (rr, dn, warum) => ({text: `$\\operatorname{rang} M = ${rr}$, $\\dim N(M) = ${dn}$`, warum, wert: [rr, dn]});
  const falsch = [1, 2, 3].filter(k => k !== r).map(k => o(k, 3 - k, k > r ? 'Zu hoch: Es gibt abh\u00e4ngige Zeilen.' : 'Zu tief: So viele Zeilen sind nicht abh\u00e4ngig.'));
  falsch.push(o(r, r, 'Rangsatz verletzt: Rang plus Dimension des Nullraums ergibt die Anzahl Spalten, hier 3.'));
  return sc('w_rang', {fig: 'Skript 1.6.4 und 1.6.5, Rangsatz: $\\operatorname{rang} M + \\dim N(M) =$ Anzahl Spalten.',
    frage: `$M = ${M(Mm)}$. Rang und Dimension des Nullraums?`,
    ok: o(r, 3 - r, wie), falsch: mischen(falsch),
    hinweis: 'Suche Zeilen, die Vielfache oder Summen anderer Zeilen sind. Bei 3\u00d73: $\\det M \\neq 0$ heisst Rang 3.',
    zw: r === 3 ? 'Rechne $\\det M$ aus.' : 'Vergleiche Zeile 3 mit Zeile 1 und Zeile 2.',
    weg: [wie, `Rang $${r}$, also $\\dim N(M) = 3 - ${r} = ${3 - r}$.`,
      'Bezug: Steuerbar heisst $\\operatorname{rang} S_1 = n$. Im Nullraum-Algorithmus sucht ihr Vektoren in $N\\left(\\begin{bmatrix}A - \\lambda_i I & -B\\end{bmatrix}\\right)$.'],
    chk: {orakel: 'w_rang', M: Mm}, min: 2});
};

// ---------- K2 Modell ----------
GEN.m_zust = () => {
  const mech = zufall() < 0.3;
  if (mech) {
    const nM = rnd(1, 2), n = 2 * nM;
    const o = (k, warum) => ({text: `$n = ${k}$`, warum, wert: k});
    return sc('m_zust', {fig: 'Skript 2.2: Zust\u00e4nde sind die Gr\u00f6ssen der Energiespeicher.',
      frage: `Ein mechanisches System hat ${nM === 1 ? 'eine Masse' : 'zwei Massen'}, jede mit Feder und D\u00e4mpfer. Wie viele Zust\u00e4nde hat das Modell?`,
      ok: o(n, 'Jede Masse bringt Position (Feder, potentielle Energie) und Geschwindigkeit (kinetische Energie).'),
      falsch: [o(nM, 'Eine Masse speichert Bewegungsenergie, ihre Feder Lageenergie. Das sind zwei Zust\u00e4nde pro Masse.'), o(3 * nM, 'D\u00e4mpfer speichern keine Energie, sie bringen keinen Zustand.'), o(n + 1, 'Der Eingang ist kein Zustand.')],
      hinweis: 'Z\u00e4hlt die Energiespeicher: Masse und Feder. D\u00e4mpfer speichern nichts.',
      zw: 'Pro Masse: Geschwindigkeit $\\dot p$ und Position $p$.',
      weg: [`Pro Masse zwei Zust\u00e4nde, $\\dot p$ und $p$: $n = 2 \\cdot ${nM} = ${n}$.`, 'Im Skript stehen beim Feder-Masse-D\u00e4mpfer die Zust\u00e4nde $x = \\begin{bmatrix}\\dot p\\\\ p\\end{bmatrix}$.'],
      chk: {orakel: 'm_zust', nL: 0, nC: 0, nM}, min: 0.5, pkt: 1});
  }
  const nL = rnd(0, 2), nC = rnd(0, 2), nR = rnd(1, 3), n = nL + nC;
  if (!n) return null;
  const teile = [nL ? `${nL} ${nL === 1 ? 'Spule' : 'Spulen'}` : '', nC ? `${nC} ${nC === 1 ? 'Kondensator' : 'Kondensatoren'}` : '', `${nR} ${nR === 1 ? 'Widerstand' : 'Widerst\u00e4nde'}`].filter(Boolean);
  const o = (k, warum) => ({text: `$n = ${k}$`, warum, wert: k});
  return sc('m_zust', {fig: 'Skript 2.2: Zust\u00e4nde sind die Gr\u00f6ssen der Energiespeicher.',
    frage: `Eine Schaltung enth\u00e4lt ${teile.join(', ')}. Alle Speicher sind unabh\u00e4ngig. Wie viele Zust\u00e4nde hat das Modell?`,
    ok: o(n, `Jede Spule bringt ihren Strom, jeder Kondensator seine Spannung: $n = ${nL} + ${nC} = ${n}$.`),
    falsch: [o(n + nR, 'Widerst\u00e4nde speichern keine Energie und bringen keinen Zustand.'), o(nR, 'Gez\u00e4hlt werden die Speicher, nicht die Widerst\u00e4nde.'), o(2 * n, 'Jeder elektrische Speicher bringt genau einen Zustand.'), o(n + 1, 'Der Eingang $u$ ist kein Zustand.')],
    hinweis: 'Z\u00e4hlt die Energiespeicher. Widerst\u00e4nde speichern nichts.',
    zw: `Speicher: ${nL} Spule(n), ${nC} Kondensator(en).`,
    weg: [`Spulen: Strom $i_L$ als Zustand, ${nL} St\u00fcck. Kondensatoren: Spannung $u_C$ als Zustand, ${nC} St\u00fcck.`, `$n = ${n}$, also $A \\in \\mathbb{R}^{${n} \\times ${n}}$.`],
    chk: {orakel: 'm_zust', nL, nC, nM: 0}, min: 0.5, pkt: 1});
};

GEN.m_dim = () => {
  const [n, m, p] = pick([[3, 1, 2], [3, 2, 1], [4, 1, 2], [4, 2, 1], [4, 3, 1], [4, 1, 3], [3, 2, 4]]);
  const TAB = [['A', 'die Systemmatrix $A$', [n, n], '$\\dot x = A\\,x$: aus $n$ Zust\u00e4nden werden $n$ Ableitungen.', 'Welche L\u00e4nge hat $\\dot x$, welche $x$?'],
    ['B', 'die Eingangsmatrix $B$', [n, m], '$B\\,u$ ist ein Summand von $\\dot x$: $n$ Zeilen. $u$ hat $m$ Eintr\u00e4ge: $m$ Spalten.', '$B\\,u$ wird zu $\\dot x$ addiert.'],
    ['C', 'die Ausgangsmatrix $C$', [p, n], '$y = C\\,x$: $p$ Ausg\u00e4nge aus $n$ Zust\u00e4nden.', '$C\\,x$ ergibt $y$.'],
    ['D', 'der Durchgriff $D$', [p, m], '$D\\,u$ landet in $y$: $p$ Zeilen, $m$ Spalten.', '$D\\,u$ wird zu $y$ addiert.'],
    ['Kc', '$K_c$ in $u = -K_c\\,x$', [m, n], 'Aus $n$ Zust\u00e4nden werden $m$ Stellgr\u00f6ssen.', '$K_c\\,x$ ergibt $u$.'],
    ['S1', 'die Steuerbarkeitsmatrix $S_1$', [n, n * m], '$n$ Bl\u00f6cke $B, AB, \\dots$ mit je $m$ Spalten nebeneinander.', '$S_1 = \\begin{bmatrix}B & AB & \\cdots & A^{n-1}B\\end{bmatrix}$, jeder Block hat das Format von $B$.'],
    ['S2', 'die Beobachtbarkeitsmatrix $S_2$', [n * p, n], '$n$ Bl\u00f6cke $C, CA, \\dots$ mit je $p$ Zeilen untereinander.', '$S_2$ stapelt $C, CA, \\dots$ untereinander, jeder Block hat das Format von $C$.'],
    ['Aaug', '$A_{aug}$ mit Integratoren', [n + p, n + p], '$n$ Streckenzust\u00e4nde plus $p$ Integratorzust\u00e4nde.', 'Pro Ausgang ein Integrator.'],
    ['Kr', 'die Vorverst\u00e4rkung $K_r$ in $u = K_r\\,r - K_c\\,x$', [m, p], '$K_r\\,r$ wird zu $u$: $m$ Zeilen. $r$ hat $p$ Eintr\u00e4ge wie $y$: $p$ Spalten.', '$K_r\\,r$ ergibt $u$, $r$ ist so lang wie $y$.']];
  const e = pick(TAB), f = ([r, c]) => `$${r} \\times ${c}$`;
  const o = (fm, warum) => ({text: f(fm), warum, wert: fm});
  const falsch = [o([e[2][1], e[2][0]], 'Zeilen und Spalten vertauscht.')].concat(mischen(TAB.filter(x => x !== e)).map(x => o(x[2], `Das ist das Format von ${x[1]}.`)));
  return sc('m_dim', {fig: 'Skript 2.1: $\\dot x = A\\,x + B\\,u$, $y = C\\,x + D\\,u$.',
    frage: `System mit $n = ${n}$ Zust\u00e4nden, $m = ${m}$ Eing\u00e4ngen und $p = ${p}$ Ausg\u00e4ngen. Welches Format hat ${e[1]}?`,
    ok: o(e[2], e[3]), falsch,
    hinweis: 'Format so w\u00e4hlen, dass die Gleichung aufgeht: Zeilen = L\u00e4nge des Ergebnisses, Spalten = L\u00e4nge des Vektors, mit dem multipliziert wird.',
    zw: e[4], weg: [e[3], `Also ${f(e[2])}.`],
    chk: {orakel: 'm_dim', key: e[0], n, m, p}, min: 0.5, pkt: 1});
};

GEN.m_rnfpoly = () => {
  const a1 = rnd(-4, 7), a2 = rnd(-6, 12); if (!a1 || !a2 || a1 === a2 || a1 === -a2) return null;
  const A = [[-a1, -a2], [1, 0]];
  const o = (c1, c0, warum) => ({text: `$${poly([1, c1, c0], LAM)}$`, warum, wert: [1, c1, c0]});
  return sc('m_rnfpoly', {fig: 'Skript 2.3.3: Regelungsnormalform mit den Koeffizienten in der ersten Zeile und $B = \\begin{bmatrix}1\\\\ 0\\end{bmatrix}$.',
    frage: `$A = ${M(A)}$. Welches charakteristische Polynom $\\det(\\lambda I - A)$ hat die Strecke?`,
    ok: o(a1, a2, `In der ersten Zeile stehen $-a_1$ und $-a_2$, also $a_1 = ${a1}$, $a_2 = ${a2}$.`),
    falsch: mischen([o(-a1, -a2, 'Die Eintr\u00e4ge direkt \u00fcbernommen. In der ersten Zeile stehen die Koeffizienten mit Minus.'),
      o(a2, a1, 'Vertauscht. So liest man die letzte Zeile der anderen Normalform. Im Skript steht $-a_1$ links.'),
      o(-a1, a2, 'Nur ein Vorzeichen umgedreht. Beide Koeffizienten stehen mit Minus in der ersten Zeile.'),
      o(a1, -a2, 'Nur ein Vorzeichen umgedreht. Beide Koeffizienten stehen mit Minus in der ersten Zeile.')]),
    hinweis: '$\\det(\\lambda I - A)$ mit $\\lambda I - A = \\begin{bmatrix}\\lambda + a_1 & a_2\\\\ -1 & \\lambda\\end{bmatrix}$ ausrechnen.',
    zw: `$\\lambda I - A = ${M([[`\\lambda${plus(a1)}`, a2], [-1, '\\lambda']])}$.`,
    weg: [`$\\det(\\lambda I - A) = (\\lambda${plus(a1)})\\,\\lambda - ${par(a2)} \\cdot (-1) = ${poly([1, a1, a2], LAM)}$.`,
      'Merke: Skript-RNF, erste Zeile $\\begin{bmatrix}-a_1 & -a_2\\end{bmatrix}$, darunter die $1$ auf der Nebendiagonale.'],
    chk: {orakel: 'm_rnfpoly', A}, min: 1});
};

// ---------- K2 G(s) und K_DC ----------
GEN.g_g0 = () => {
  const a1 = rnd(1, 8), a2 = rnd(1, 12), b1 = rnd(0, 3), b2 = rnd(1, 6);
  const k = F(b2, a2), G = `\\frac{${poly([b1, b2], 's')}}{${poly([1, a1, a2], 's')}}`;
  const o = (x, warum) => ({text: `$K_{DC} = ${t(x)}$`, warum, wert: F(x).s()});
  return sc('g_g0', {fig: 'Skript 2.4.2. Physikalisch: Sprung der H\u00f6he 1 auf den Eingang, nach dem Einschwingen $y$ ablesen.',
    frage: `$G(s) = ${G}$. Welche statische Verst\u00e4rkung hat das System?`,
    ok: o(k, '$K_{DC} = G(0)$: Alle Terme mit $s$ fallen weg.'),
    falsch: mischen([o(F(b1, a1), 'Die Koeffizienten bei $s$ genommen. Genau die fallen bei $s = 0$ weg.'), o(F(a2, b2), 'Kehrwert. Der Z\u00e4hler bleibt oben.'),
      o(F(b2), 'Nur den Z\u00e4hler bei $s = 0$ genommen. Der Nenner geh\u00f6rt dazu.'), o(F(b1 + b2, 1 + a1 + a2), 'Bei $s = 1$ ausgewertet. Statisch heisst $s = 0$.')]),
    hinweis: 'Statisch heisst eingeschwungen, also Frequenz null: $s = 0$ einsetzen.',
    zw: `$G(0) = \\frac{${b2}}{${a2}}$.`,
    weg: [`$G(0) = \\frac{${b2}}{${a2}} = ${t(k)}$.`, `Bedeutung: Ein Eingangssprung der H\u00f6he 1 ergibt nach dem Einschwingen $y = ${t(k)}$. Das System ist stabil, sonst w\u00e4re $K_{DC}$ bedeutungslos.`],
    chk: {orakel: 'g_g0', a1, a2, b1, b2}, min: 0.5, pkt: 1});
};

GEN.g_kdc1 = () => {
  const a = rnd(-5, -1), b = pick([1, 2, 3, -1]), c = pick([1, 2, 3, 4]), d = pick([0, 0, 0, 1]);
  const k = F(-c * b, a).add(d), xu = F(-b, a);
  const o = (x, warum) => ({text: `$K_{DC} = ${t(x)}$`, warum, wert: F(x).s()});
  return sc('g_kdc1', {fig: 'Skript 2.4.2: $K_{DC} = -C\\,A^{-1}B + D$. Mit einem Zustand sind alle Matrizen Zahlen.',
    frage: `$\\dot x = ${lin([[a, 'x'], [b, 'u']])}$, $y = ${lin([[c, 'x'], [d, 'u']])}$. Welche statische Verst\u00e4rkung $K_{DC}$?`,
    ok: o(k, 'Station\u00e4r $\\dot x = 0$, nach $x$ aufl\u00f6sen, in $y$ einsetzen.'),
    falsch: mischen([o(F(c * b, a).add(d), 'Minus vergessen: $K_{DC} = -C\\,A^{-1}B + D$.'),
      d ? o(F(-c * b, a), 'Durchgriff $D$ vergessen.') : o(F(c * b), '$A^{-1}$ vergessen.'),
      o(F(-a, c * b).add(d), 'Kehrwert genommen: $A^{-1} = \\frac{1}{a}$.'),
      o(F(-c * b * a).add(d), 'Mit $A$ statt mit $A^{-1}$ multipliziert.')]),
    hinweis: 'Station\u00e4r gilt $\\dot x = 0$. Nach $x$ aufl\u00f6sen und in $y$ einsetzen.',
    zw: `$0 = ${lin([[a, 'x'], [b, 'u']])}$ gibt $x = ${t(xu)}\\,u$.`,
    weg: [`$\\dot x = 0$: $x = ${t(xu)}\\,u$.`, `$y = ${c} \\cdot ${par(xu)}\\,u${d ? ' + u' : ''} = ${t(k)}\\,u$.`,
      `Formel: $K_{DC} = -C\\,A^{-1}B + D = -${c} \\cdot ${par(F(1, a))} \\cdot ${par(b)} + ${d} = ${t(k)}$.`],
    chk: {orakel: 'kdc', A: [[a]], B: [b], C: [c], D: d}, min: 1});
};

// ---------- K2 Linearisierung ----------
function linFam(ohnePendel) {
  const fam = pick(ohnePendel ? ['quad', 'wurzel', 'kubisch'] : ['quad', 'wurzel', 'kubisch', 'pendel']);
  let k = 1, x0, f0, d0, d00 = null, ftex, dtex;
  if (fam === 'quad') { k = rnd(1, 3); x0 = rnd(1, 4) * pick([1, -1]); f0 = -k * x0 * x0; d0 = -2 * k * x0; d00 = 0; ftex = `-${k === 1 ? '' : k}x^2`; dtex = `-${2 * k}x`; }
  else if (fam === 'wurzel') { k = pick([2, 4, 6]); x0 = pick([1, 4, 9]); const r = Math.sqrt(x0); f0 = -k * r; d0 = F(-k, 2 * r); ftex = `-${k}\\sqrt{x}`; dtex = `-\\frac{${k}}{2\\sqrt{x}}`; }
  else if (fam === 'kubisch') { x0 = rnd(1, 3) * pick([1, -1]); f0 = -(x0 ** 3); d0 = -3 * x0 * x0; d00 = 0; ftex = '-x^3'; dtex = '-3x^2'; }
  else { k = rnd(1, 9); x0 = pick([0, 'pi']); f0 = 0; d0 = x0 === 0 ? -k : k; ftex = `-${k === 1 ? '' : k}\\sin x`; dtex = `-${k === 1 ? '' : k}\\cos x`; }
  return {fam, k, x0, f0: F(f0), d0: F(d0), d00, ftex, dtex, x0tex: x0 === 'pi' ? '\\pi' : String(x0)};
}
GEN.l_abl = () => lAbl(linFam());
function lAbl(L) {
  const o = (x, warum) => ({text: x === 'sym' ? `$A = ${L.dtex}$` : `$A = ${t(x)}$`, warum, wert: x === 'sym' ? 'sym' : F(x).s()});
  const falsch = [o(L.f0, 'Das ist der Funktionswert $f(x_0)$, nicht die Ableitung.'), o('sym', 'Die Ableitung stimmt, aber $x_0$ fehlt. $A$ ist eine Zahl, kein Ausdruck in $x$.'), o(L.d0.neg(), 'Vorzeichen verloren. Das Minus von $f$ bleibt in der Ableitung.')];
  if (L.d00 !== null) falsch.push(o(F(L.d00), 'Bei $x = 0$ ausgewertet statt am Arbeitspunkt $x_0$.'));
  const lage = L.d0.n < 0 ? 'Negativ: Kleine Abweichungen klingen ab, der Arbeitspunkt ist stabil.' : L.d0.n > 0 ? 'Positiv: Kleine Abweichungen wachsen, der Arbeitspunkt ist instabil.' : '$A = 0$: In erster N\u00e4herung grenzstabil.';
  return sc('l_abl', {fig: 'Skript 2.5: $\\Delta\\dot x \\approx A\\,\\Delta x + B\\,\\Delta u$ mit $A = \\frac{\\partial f}{\\partial x}$ am Arbeitspunkt.',
    frage: `$\\dot x = ${L.ftex} + u$, Arbeitspunkt $x_0 = ${L.x0tex}$. Welches $A$ hat das linearisierte Modell?`,
    ok: o(L.d0, 'Ableitung nach $x$, dann $x_0$ einsetzen.'), falsch: mischen(falsch),
    hinweis: '$A = \\frac{\\partial f}{\\partial x}$, ausgewertet am Arbeitspunkt. Erst ableiten, dann einsetzen.',
    zw: `$\\frac{\\partial f}{\\partial x} = ${L.dtex}$.`,
    weg: [`$f(x) = ${L.ftex}$, $\\frac{\\partial f}{\\partial x} = ${L.dtex}$.`, `Bei $x_0 = ${L.x0tex}$: $A = ${t(L.d0)}$.`, lage],
    chk: {orakel: 'lin', fam: L.fam, k: L.k, x0: L.x0}, min: 1});
}

GEN.l_ruhe = () => lRuhe(linFam(true));
function lRuhe(L) {
  const o = (x, warum) => ({text: `$u_0 = ${t(x)}$`, warum, wert: F(x).s()});
  return sc('l_ruhe', {fig: 'Skript 2.5: Der Arbeitspunkt ist eine Ruhelage, dort gilt $\\dot x = f(x_0) + u_0 = 0$.',
    frage: `$\\dot x = ${L.ftex} + u$. Welcher konstante Eingang $u_0$ h\u00e4lt das System in $x_0 = ${L.x0tex}$?`,
    ok: o(L.f0.neg(), 'Ruhelage: $0 = f(x_0) + u_0$, also $u_0 = -f(x_0)$.'),
    falsch: mischen([o(L.f0, 'Vorzeichen: $0 = f(x_0) + u_0$ gibt $u_0 = -f(x_0)$.'), o(0, 'Ruhelage heisst $\\dot x = 0$, nicht $u = 0$.'),
      o(L.d0, 'Das ist die Ableitung. Gebraucht wird der Funktionswert.'), o(L.d0.neg(), 'Das ist die negative Ableitung. Gebraucht wird der Funktionswert.')]),
    hinweis: 'In der Ruhelage \u00e4ndert sich nichts: $\\dot x = 0$ setzen und nach $u$ aufl\u00f6sen.',
    zw: `$f(x_0) = ${t(L.f0)}$.`,
    weg: [`$0 = f(x_0) + u_0$ mit $f(x_0) = ${t(L.f0)}$.`, `$u_0 = ${t(L.f0.neg())}$.`, 'Danach linearisiert man um $(x_0, u_0)$ und rechnet mit den Abweichungen $\\Delta x$, $\\Delta u$.'],
    chk: {orakel: 'l_ruhe', fam: L.fam, k: L.k, x0: L.x0}, min: 1});
}

// ---------- K2 Stabilitaet ----------
const KL_TEXT = {aper: 'Stabil, aperiodisch', schw: 'Stabil, ged\u00e4mpft schwingend', grenz: 'Grenzstabil', instab: 'Instabil'};
const KL_WARUM = {aper: 'Verlangt reelle, negative Pole.', schw: 'Verlangt komplexe Pole mit negativem Realteil.',
  grenz: 'Verlangt Pole auf der imagin\u00e4ren Achse (Ursprung eingeschlossen) und alle anderen links, aber nicht zwei Pole im Ursprung.',
  instab: 'Verlangt mindestens einen Pol rechts oder zwei Pole im Ursprung.'};
function klasseEw(ew) {
  if (ew.some(([r]) => r > 0)) return 'instab';
  if (ew.filter(([r, i]) => r === 0 && i === 0).length >= 2) return 'instab';
  if (ew.some(([r]) => r === 0)) return 'grenz';
  return ew.every(([, i]) => i === 0) ? 'aper' : 'schw';
}
function stabOptionen(kl, richtig) { return ['aper', 'schw', 'grenz', 'instab'].map(k => ({ok: k === kl, text: KL_TEXT[k], warum: k === kl ? richtig : KL_WARUM[k], wert: k})); }
GEN.s_ew = () => {
  const fall = pick(['aper', 'schw', 'jw', 'null1', 'null2', 'rechts', 'rechtsk']), jw = w => (w === 1 ? 'j' : w + 'j');
  let ew, txt;
  if (fall === 'aper') { const p = rnd(-6, -1); let q = rnd(-6, -1); if (q === p) q = p - 1; ew = [[p, 0], [q, 0]]; txt = `$${p}$ und $${q}$`; }
  else if (fall === 'schw') { const s = rnd(1, 4), w = rnd(1, 4); ew = [[-s, w], [-s, -w]]; txt = `$-${s} \\pm ${jw(w)}$`; }
  else if (fall === 'jw') { const w = rnd(1, 4); ew = [[0, w], [0, -w]]; txt = `$\\pm ${jw(w)}$`; }
  else if (fall === 'null1') { const p = rnd(-6, -1); ew = [[0, 0], [p, 0]]; txt = `$0$ und $${p}$`; }
  else if (fall === 'null2') { ew = [[0, 0], [0, 0]]; txt = '$0$ und $0$'; }
  else if (fall === 'rechts') { const p = rnd(1, 3), q = rnd(-6, -1); ew = [[p, 0], [q, 0]]; txt = `$${p}$ und $${q}$`; }
  else { const s = rnd(1, 2), w = rnd(1, 3); ew = [[s, w], [s, -w]]; txt = `$${s} \\pm ${jw(w)}$`; }
  const kl = klasseEw(ew);
  const richtig = {aper: 'Beide Pole reell und links: Die Auslenkung kriecht ohne \u00dcberschwingen zur\u00fcck.', schw: 'Komplexes Paar mit negativem Realteil: Die Auslenkung schwingt und klingt ab.',
    jw: 'Paar auf der imagin\u00e4ren Achse: Dauerschwingung ohne D\u00e4mpfung. Skript 2.4.3: grenzstabil.', null1: 'Ein Pol im Ursprung wirkt wie ein Integrator, der andere ist links. Skript 2.4.3: grenzstabil.',
    null2: 'Skript 2.4.3: Zwei Pole im Ursprung (doppelter Integrator) sind instabil. Eine Anfangsgeschwindigkeit l\u00e4sst die Position linear wegdriften.',
    rechts: 'Ein Pol rechts: Dieser Anteil w\u00e4chst exponentiell.', rechtsk: 'Positiver Realteil: Die Schwingung w\u00e4chst.'}[fall];
  return {thema: 's_ew', typ: 'sc', fig: 'Skript 2.4.3: Die Pole sind die Eigenwerte von $A$.', frage: `Die Pole eines Systems liegen bei ${txt}. Wie verh\u00e4lt es sich?`,
    optionen: mischen(stabOptionen(kl, richtig)),
    hinweis: 'Zuerst die Realteile: einer positiv heisst instabil. Realteil null (auch der Ursprung) und Rest links: grenzstabil, ausser zwei Pole im Ursprung. Alle links: stabil, komplex heisst schwingend.',
    zw: `Realteile: ${ew.map(([r]) => `$${r}$`).join(' und ')}. Imagin\u00e4rteile: ${ew.map(([, i]) => `$${i}$`).join(' und ')}.`,
    rechenweg: [richtig, 'Merke: Realteil bestimmt Abklingen oder Wachsen, Imagin\u00e4rteil die Schwingung.'],
    chk: {orakel: 's_ew', ew, kl}, min: 0.5, pkt: 1};
};

// ---------- K2 Steuerbarkeit und Beobachtbarkeit ----------
GEN.k_s1 = () => {
  const A = m2(), beob = zufall() < 0.4, v = pick([[1, 0], [0, 1], [1, 1], [1, -1], [2, 1]]);
  if (A.flat().filter(x => !x).length > 1) return null;
  const o = (X, warum) => ({text: `$${beob ? 'S_2' : 'S_1'} = ${M(X)}$`, warum, wert: X});
  let S, falsch, frage, hinweis, zw, prod;
  if (!beob) {
    prod = mv2(A, v); const ATB = vm2(v, A);
    S = [[v[0], prod[0]], [v[1], prod[1]]];
    falsch = [o([[prod[0], v[0]], [prod[1], v[1]]], 'Reihenfolge vertauscht: Im Skript steht $B$ zuerst, dann $A\\,B$.'),
      o([[v[0], ATB[0]], [v[1], ATB[1]]], 'Mit $A^T B$ gerechnet. Zeile mal Spalte: $A\\,B$.'),
      o([[v[0], v[1]], [prod[0], prod[1]]], 'Untereinander statt nebeneinander. $S_1$ hat die Bl\u00f6cke als Spalten.')];
    frage = `$A = ${M(A)}$, $B = ${col(v)}$. Wie sieht die Steuerbarkeitsmatrix $S_1$ aus?`;
    hinweis = '$S_1 = \\begin{bmatrix}B & AB\\end{bmatrix}$: $B$ als erste Spalte, $A\\,B$ als zweite.';
    zw = `$A\\,B = ${col(prod)}$.`;
  } else {
    prod = vm2(v, A); const AC = mv2(A, v);
    S = [[v[0], v[1]], [prod[0], prod[1]]];
    falsch = [o([[prod[0], prod[1]], [v[0], v[1]]], 'Reihenfolge vertauscht: Im Skript steht $C$ oben, darunter $C\\,A$.'),
      o([[v[0], v[1]], [AC[0], AC[1]]], 'Mit $A\\,C^T$ gerechnet statt $C\\,A$. Zeile mal Matrix: Eintrag $j$ ist $C$ mal Spalte $j$ von $A$.'),
      o([[v[0], prod[0]], [v[1], prod[1]]], 'Nebeneinander statt untereinander. $S_2$ stapelt die Bl\u00f6cke.')];
    frage = `$A = ${M(A)}$, $C = ${row(v)}$. Wie sieht die Beobachtbarkeitsmatrix $S_2$ aus?`;
    hinweis = '$S_2 = \\begin{bmatrix}C\\\\ CA\\end{bmatrix}$: $C$ als erste Zeile, $C\\,A$ darunter.';
    zw = `$C\\,A = ${row(prod)}$.`;
  }
  const det = S[0][0] * S[1][1] - S[0][1] * S[1][0], wort = beob ? 'beobachtbar' : 'steuerbar';
  return sc('k_s1', {fig: beob ? 'Skript 2.4.5: Beobachtbarkeitsmatrix.' : 'Skript 2.4.4: Steuerbarkeitsmatrix.', frage,
    ok: o(S, beob ? '$C$ oben, $C\\,A$ darunter.' : '$B$ links, $A\\,B$ rechts.'), falsch: mischen(falsch), hinweis, zw,
    weg: [zw, `$${beob ? 'S_2' : 'S_1'} = ${M(S)}$, $\\det = ${det}$: ${det ? 'voller Rang, ' + wort : 'Rang kleiner 2, nicht ' + wort}.`],
    chk: {orakel: 'k_s1', A, v, beob}, min: 1});
};

// ---------- K2 Nullstellen ----------
GEN.n_rnf = () => {
  const a1 = rnd(1, 7), a2 = rnd(1, 12), b1 = pick([1, 1, 2, 3]), b2 = rnd(-6, 8);
  if (!b2) return null;
  const z = F(-b2, b1);
  if (z.mul(z).add(z.mul(a1)).add(a2).z) return null;
  const A = [[-a1, -a2], [1, 0]];
  const o = (x, warum) => ({text: x === 'keine' ? 'Keine Nullstelle' : `$s = ${t(x)}$`, warum, wert: x === 'keine' ? 'keine' : F(x).s()});
  return sc('n_rnf', {fig: 'Skript 2.3.3: In der Regelungsnormalform steht der Z\u00e4hler von $G(s)$ in $C$.',
    frage: `$A = ${M(A)}$, $B = ${col([1, 0])}$, $C = ${row([b1, b2])}$, $D = 0$. Wo liegt die Nullstelle?`,
    ok: o(z, 'Z\u00e4hler $b_1 s + b_2 = 0$ gibt $s = -\\frac{b_2}{b_1}$.'),
    falsch: mischen([o(z.neg(), 'Vorzeichen: $b_1 s + b_2 = 0$ gibt $s = -\\frac{b_2}{b_1}$.'), o(F(-b1, b2), 'Kehrwert: aufgel\u00f6st wird nach $s$.'),
      o('keine', 'Der Z\u00e4hler $b_1 s + b_2$ hat mit $b_1 \\neq 0$ genau eine Nullstelle.'), o(F(-a2, a1), 'Das kommt aus dem Nenner. Nullstellen stehen im Z\u00e4hler.')]),
    hinweis: 'Skript-RNF: $G(s) = \\frac{b_1 s + b_2}{s^2 + a_1 s + a_2}$ mit $C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$.',
    zw: `Z\u00e4hler: $${poly([b1, b2], 's')}$.`,
    weg: [`$G(s) = \\frac{${poly([b1, b2], 's')}}{${poly([1, a1, a2], 's')}}$.`, `$${poly([b1, b2], 's')} = 0$ gibt $s = ${t(z)}$.`,
      'Allgemein (Skript 2.4.6): Nullstellen sind die $\\lambda$, bei denen die Rosenbrock-Matrix $P(\\lambda) = \\begin{bmatrix}\\lambda I - A & -B\\\\ C & D\\end{bmatrix}$ an Rang verliert.'],
    chk: {orakel: 'null', A, B: [1, 0], C: [b1, b2]}, min: 1});
};

// ---------- K3 Polvorgabe ----------
GEN.p_wunsch = () => {
  const w = wunsch(), kompl = w.pole[0][1] !== 0;
  const o = (c1, c0, warum) => ({text: `$${poly([1, c1, c0], LAM)}$`, warum, wert: [1, c1, c0]});
  const s = -w.pole[0][0], om = w.pole[0][1];
  const falsch = [o(-w.a1, w.a2, 'Faktoren $(\\lambda + p_i)$ statt $(\\lambda - p_i)$: Das Vorzeichen beim $\\lambda$-Term kippt.'),
    o(w.a2, w.a1, 'Koeffizienten vertauscht.'), o(-w.a1, -w.a2, 'Beide Vorzeichen falsch.')];
  falsch.push(kompl ? o(w.a1, s * s - om * om, '$j^2 = -1$ vergessen: $(\\lambda + \\sigma)^2 + \\omega^2$, nicht minus.') : o(w.a1, -w.a2, 'Produkt mit falschem Vorzeichen: $(-p_1)(-p_2) = p_1 p_2$.'));
  return sc('p_wunsch', {fig: 'Skript 3.2.1: Die Wunschpole legen das Polynom von $A_{cl}$ fest.',
    frage: `Wunschpole ${w.text}. Welches Wunschpolynom geh\u00f6rt dazu?`,
    ok: o(w.a1, w.a2, 'Jeder Pol $p_i$ gibt einen Faktor $(\\lambda - p_i)$.'), falsch: mischen(falsch),
    hinweis: kompl ? 'Konjugiertes Paar $-\\sigma \\pm j\\omega$: $(\\lambda + \\sigma)^2 + \\omega^2$.' : 'Jeder Pol $p_i$ gibt einen Faktor $(\\lambda - p_i)$. Bei negativen Polen steht im Faktor ein Plus.',
    zw: `${w.prod}.`,
    weg: [`${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$.`, 'Probe: Der $\\lambda$-Koeffizient ist minus die Summe der Pole, die Konstante ihr Produkt.'],
    chk: {orakel: 'p_wunsch', pole: w.pole}, min: 1});
};

GEN.p_acl = () => {
  const A = m2(), Bv = pick([[0, 1], [1, 0]]), K = [rnd(-4, 6), rnd(-4, 6)];
  if (!K[0] || !K[1] || K[0] === K[1]) return null;
  const BK = [[Bv[0] * K[0], Bv[0] * K[1]], [Bv[1] * K[0], Bv[1] * K[1]]];
  const sub = (P, Q, s = 1) => P.map((r, i) => r.map((v, j) => v - s * Q[i][j]));
  const ok = sub(A, BK), zl = Bv[0] ? 0 : 1;
  const o = (X, warum) => ({text: `$A_{cl} = ${M(X)}$`, warum, wert: X});
  return sc('p_acl', {fig: 'Skript 3.2: $u = -K_c\\,x$ in $\\dot x = A\\,x + B\\,u$ gibt $\\dot x = (A - BK_c)\\,x$.',
    frage: `$A = ${M(A)}$, $B = ${col(Bv)}$, $K_c = ${row(K)}$. Was ist $A_{cl}$ f\u00fcr $u = -K_c\\,x$?`,
    ok: o(ok, `$A - B\\,K_c$: Nur Zeile ${zl + 1} \u00e4ndert sich, dort wo $B$ die 1 hat.`),
    falsch: mischen([o(sub(A, BK, -1), 'Vorzeichen: $u = -K_c\\,x$ gibt $A - B\\,K_c$, nicht $A + B\\,K_c$.'),
      o(sub(A, zl ? [[K[0], K[1]], [0, 0]] : [[0, 0], [K[0], K[1]]]), `Falsche Zeile. $B$ hat die 1 in Zeile ${zl + 1}.`),
      o(sub(A, zl ? [[0, K[0]], [0, K[1]]] : [[K[0], 0], [K[1], 0]]), '$K_c$ als Spalte abgezogen. $B\\,K_c$ ist Spalte mal Zeile: $K_c$ landet als Zeile.')]),
    hinweis: '$A_{cl} = A - B\\,K_c$. $B\\,K_c$ ist Spalte mal Zeile, also eine 2\u00d72-Matrix.',
    zw: `$B\\,K_c = ${M(BK)}$.`,
    weg: [`$B\\,K_c = ${col(Bv)}${row(K)} = ${M(BK)}$.`, `$A_{cl} = A - B\\,K_c = ${M(ok)}$.`, `Physikalisch: Der Eingang wirkt nur auf Zeile ${zl + 1}, darum kann der Regler nur dort eingreifen.`],
    chk: {orakel: 'p_acl', A, B: Bv, K}, min: 1});
};

GEN.p_koeff = () => {
  const a1 = rnd(-3, 6), a2 = rnd(-4, 9), w = wunsch(), k1 = w.a1 - a1, k2 = w.a2 - a2;
  if (k1 === k2) return null;
  const o = (x, y, warum) => ({text: `$K_c = ${row([x, y])}$`, warum, wert: [F(x).s(), F(y).s()]});
  return sc('p_koeff', {fig: 'Skript-RNF: $A_{cl} = A - BK_c = \\begin{bmatrix}-a_1 - k_1 & -a_2 - k_2\\\\ 1 & 0\\end{bmatrix}$ hat das Polynom $\\lambda^2 + (a_1 + k_1)\\lambda + (a_2 + k_2)$.',
    frage: `Strecke in Skript-RNF mit $${poly([1, a1, a2], LAM)}$. Wunsch: $${poly([1, w.a1, w.a2], LAM)}$. Welches $K_c = \\begin{bmatrix}k_1 & k_2\\end{bmatrix}$?`,
    ok: o(k1, k2, '$k_1 = \\alpha_1 - a_1$, $k_2 = \\alpha_2 - a_2$.'),
    falsch: mischen([o(w.a1, w.a2, 'Wunschkoeffizienten direkt genommen. Die Strecke bringt schon $a_1$ und $a_2$ mit.'), o(w.a1 + a1, w.a2 + a2, 'Addiert statt subtrahiert.'),
      o(k2, k1, 'Vertauscht: $k_1$ geh\u00f6rt zum $\\lambda$-Term.'), o(-k1, -k2, 'Vorzeichen: $k_i = \\alpha_i - a_i$.')]),
    hinweis: 'Koeffizient f\u00fcr Koeffizient vergleichen: $a_1 + k_1 = \\alpha_1$ und $a_2 + k_2 = \\alpha_2$.',
    zw: `$${a1} + k_1 = ${w.a1}$ und $${a2} + k_2 = ${w.a2}$.`,
    weg: [`$k_1 = ${w.a1} - ${par(a1)} = ${k1}$.`, `$k_2 = ${w.a2} - ${par(a2)} = ${k2}$.`],
    chk: {orakel: 'polrnf', A: [[-a1, -a2], [1, 0]], B: [1, 0], pole: w.pole}, min: 1});
};

// ---------- K3 Nullraum ----------
function nrMatrix(A0, B0, l0) {
  const A = A0 || m2(), Bv = B0 || pick([[0, 1], [1, 0], [1, 1]]), l = l0 === undefined ? rnd(-5, -1) : l0;
  const blk = (P, b) => [[P[0][0], P[0][1], b[0]], [P[1][0], P[1][1], b[1]]];
  const AmL = [[A[0][0] - l, A[0][1]], [A[1][0], A[1][1] - l]], ApL = [[A[0][0] + l, A[0][1]], [A[1][0], A[1][1] + l]], mB = Bv.map(v => -v);
  const o = (X, warum) => ({text: `$${M(X)}$`, warum, wert: X});
  return sc('nr_matrix', {fig: 'Skript 3.2.2: $\\begin{bmatrix}A - \\lambda_i I & -B\\end{bmatrix}\\begin{bmatrix}v_i\\\\ w_i\\end{bmatrix} = 0$.',
    frage: `$A = ${M(A)}$, $B = ${col(Bv)}$, Wunschpol $\\lambda_1 = ${l}$. Wie lautet $\\begin{bmatrix}A - \\lambda_1 I & -B\\end{bmatrix}$?`,
    ok: o(blk(AmL, mB), `Diagonale minus $(${l})$, also plus $${-l}$. Daneben $-B$ als dritte Spalte.`),
    falsch: mischen([o(blk(ApL, mB), '$\\lambda_1$ addiert statt subtrahiert. Bei negativem $\\lambda_1$ wird die Diagonale gr\u00f6sser.'),
      o(blk(AmL, Bv), 'Vorzeichen bei $B$: Im Skript steht $-B$.'),
      o(blk(A.map(r => r.map(v => v - l)), mB), '$\\lambda_1$ von allen Eintr\u00e4gen abgezogen. $\\lambda_1 I$ wirkt nur auf die Diagonale.'),
      o(blk(AmL.map(r => r.map(v => -v)), mB), '$\\lambda_1 I - A$ statt $A - \\lambda_1 I$.')]),
    hinweis: '$\\lambda_1 I$ hat $\\lambda_1$ nur auf der Diagonale. Bei negativem $\\lambda_1$ wird die Diagonale also gr\u00f6sser. Die dritte Spalte ist $-B$.',
    zw: `$A - \\lambda_1 I = ${M(AmL)}$.`,
    weg: [`$A - (${l})\\,I = ${M(AmL)}$.`, `Mit $-B = ${col(mB)}$ daneben: $${M(blk(AmL, mB))}$.`, 'Der Kern dieser Matrix liefert $v_1$ und $w_1 = K_c\\,v_1$.'],
    chk: {orakel: 'nr_matrix', A, B: Bv, lam: l}, min: 1});
}
GEN.nr_matrix = () => nrMatrix();

// ---------- K3 Vorverstaerkung ----------
const KDC_WAHL = [F(1, 2), F(1, 4), F(2, 5), F(4, 5), F(1, 5), F(2), F(5, 4), F(3, 4), F(2, 3)];
GEN.v_kr = () => {
  const r = pick([1, 2, 4, 5, 10]), kdc = pick(KDC_WAHL), y = kdc.mul(r);
  const o = (x, warum) => ({text: `$K_r = ${t(x)}$`, warum, wert: F(x).s()});
  return sc('v_kr', {fig: 'Skript 3.3.1: Mit $u = r - K_c\\,x$ bleibt eine Regelabweichung. Die Vorverst\u00e4rkung in $u = K_r\\,r - K_c\\,x$ korrigiert sie.',
    frage: `Mit $u = r - K_c\\,x$ und konstantem $r = ${r}$ stellt sich $y_\\infty = ${t(y)}$ ein. Welche Vorverst\u00e4rkung macht $y_\\infty = r$?`,
    ok: o(kdc.inv(), '$K_{DC} = \\frac{y_\\infty}{r_\\infty}$ und $K_r = K_{DC}^{-1}$.'),
    falsch: mischen([o(kdc, 'Das ist $K_{DC}$ selbst. Gebraucht wird der Kehrwert.'), o(kdc.inv().neg(), 'Vorzeichen: $K_r$ ist positiv, wenn $K_{DC}$ positiv ist.'),
      o(F(1).sub(kdc), 'Das ist die relative Regelabweichung, nicht der Korrekturfaktor.'), o(y, 'Das ist $y_\\infty$, nicht $K_r$.'), o(F(r).sub(y), 'Das ist die Regelabweichung $e_\\infty$.')]),
    hinweis: 'Zuerst $K_{DC} = \\frac{y_\\infty}{r_\\infty}$. Dann $K_r = K_{DC}^{-1}$, damit $K_{DC,neu} = K_{DC}\\,K_r = 1$.',
    zw: `$K_{DC} = \\frac{${t(y)}}{${r}} = ${t(kdc)}$.`,
    weg: [`$K_{DC} = ${t(kdc)}$.`, `$K_r = K_{DC}^{-1} = ${t(kdc.inv())}$.`, `Probe: $y_\\infty = K_{DC}\\,K_r\\,r = ${r}$. Die Pole bleiben, $K_r$ skaliert nur den Sollwert.`],
    chk: {orakel: 'v_kr', r, y: y.s()}, min: 1});
};

GEN.v_ystat = () => {
  const r = pick([1, 2, 3, 4, 5, 10]), kdc = pick(KDC_WAHL), y = kdc.mul(r), e = F(r).sub(y);
  const o = (yy, ee, warum) => ({text: `$y_\\infty = ${t(yy)}$, $e_\\infty = ${t(ee)}$`, warum, wert: [F(yy).s(), F(ee).s()]});
  return sc('v_ystat', {fig: 'Skript 3.3: $e = r - y$ und $y_\\infty = K_{DC}\\,r_\\infty$.',
    frage: `Geschlossener Kreis mit $u = r - K_c\\,x$, $K_{DC} = ${t(kdc)}$, Sollwert $r = ${r}$ konstant. Was gilt im eingeschwungenen Zustand?`,
    ok: o(y, e, '$y_\\infty = K_{DC}\\,r_\\infty$ und $e_\\infty = r_\\infty - y_\\infty$.'),
    falsch: mischen([o(F(r), 0, 'Ohne Vorverst\u00e4rkung oder Integrator gilt $y = r$ nicht automatisch.'), o(F(r).div(kdc), F(r).sub(F(r).div(kdc)), 'Durch $K_{DC}$ geteilt statt multipliziert.'),
      o(y, y.sub(r), 'Vorzeichen: $e = r - y$.'), o(kdc, F(1).sub(kdc), 'Das gilt nur f\u00fcr $r = 1$.')]),
    hinweis: '$y_\\infty = K_{DC}\\,r_\\infty$, dann $e_\\infty = r_\\infty - y_\\infty$.',
    zw: `$y_\\infty = ${t(kdc)} \\cdot ${r}$.`,
    weg: [`$y_\\infty = ${t(kdc)} \\cdot ${r} = ${t(y)}$.`, `$e_\\infty = ${r} - ${par(y)} = ${t(e)}$.`, 'Eine gr\u00f6ssere Verst\u00e4rkung $K_c$ verkleinert $e_\\infty$, beseitigt sie aber nicht. Daf\u00fcr gibt es $K_r$ oder Integratoren.'],
    chk: {orakel: 'v_ystat', r, kdc: kdc.s()}, min: 1});
};

// ---------- K3 Integratoren ----------
GEN.i_dim = () => {
  const [n, m, p] = pick([[2, 1, 1], [3, 1, 1], [3, 2, 1], [4, 2, 1], [3, 2, 2], [4, 2, 2], [4, 3, 2]]);
  const o = (np, kz, ks, warum) => ({text: `${np} Wunschpole, $K_c \\in \\mathbb{R}^{${kz} \\times ${ks}}$`, warum, wert: [np, kz, ks]});
  return sc('i_dim', {fig: 'Skript 3.3.2: pro Komponente von $e = r - y$ ein Integrator, $K_c = \\begin{bmatrix}K_p & K_r\\end{bmatrix}$.',
    frage: `Strecke mit $n = ${n}$ Zust\u00e4nden, $m = ${m}$ ${m === 1 ? 'Eingang' : 'Eing\u00e4ngen'} und $p = ${p}$ ${p === 1 ? 'Ausgang' : 'Ausg\u00e4ngen'}. Alle Ausg\u00e4nge bekommen einen Integrator. Wie viele Wunschpole, welches Format hat $K_c$?`,
    ok: o(n + p, m, n + p, `$n + p = ${n + p}$ Zust\u00e4nde im erweiterten Kreis. $K_c$ macht daraus $m$ Stellgr\u00f6ssen.`),
    falsch: mischen([o(n, m, n, 'Die Integratoren sind zus\u00e4tzliche Zust\u00e4nde. Sie brauchen auch Pole.'), o(n + p, n + p, m, 'Format vertauscht: $u = -K_c\\,x_{aug}$, also $m$ Zeilen.'),
      o(n + m, m, n + m, 'Integratoren gibt es pro Ausgang, nicht pro Eingang.'), o(n * p, m, n * p, 'Die Integratoren kommen dazu, sie multiplizieren nicht.')]),
    hinweis: 'Z\u00e4hlt die Zust\u00e4nde von $x_{aug} = \\begin{bmatrix}x_p\\\\ x_r\\end{bmatrix}$. Jeder Zustand braucht einen Pol.',
    zw: `$x_p$ hat $${n}$, $x_r$ hat $${p}$ Eintr\u00e4ge.`,
    weg: [`$x_{aug}$ hat $${n} + ${p} = ${n + p}$ Zust\u00e4nde, also $${n + p}$ Wunschpole.`, `$K_c = \\begin{bmatrix}K_p & K_r\\end{bmatrix}$ mit $K_p \\in \\mathbb{R}^{${m} \\times ${n}}$ und $K_r \\in \\mathbb{R}^{${m} \\times ${p}}$.`],
    chk: {orakel: 'i_dim', n, m, p}, min: 0.5, pkt: 1});
};

function iAug1(a0, b0, c0) {
  const a = a0 === undefined ? rnd(-4, 3) : a0, b = b0 || pick([1, 2, 3]), c = c0 || pick([1, 1, 2]);
  const o = (X, warum) => ({text: `$A_{aug} = ${M(X)}$`, warum, wert: X});
  const ytex = `${c === 1 ? '' : c}x_p`;
  return sc('i_aug1', {fig: 'Skript 3.3.2: $\\dot x_r = e = r - y$, $x_{aug} = \\begin{bmatrix}x_p\\\\ x_r\\end{bmatrix}$.',
    frage: `Strecke $\\dot x_p = ${lin([[a, 'x_p'], [b, 'u']])}$, $y = ${ytex}$, ein Integrator auf $e = r - y$. Welche Matrix $A_{aug}$?`,
    ok: o([[a, 0], [-c, 0]], 'Oben die Strecke, unten $\\dot x_r = -c\\,x_p + r$.'),
    falsch: mischen([o([[a, 0], [c, 0]], `Vorzeichen: $\\dot x_r = r - y = r - ${ytex}$.`), o([[a, -c], [0, 0]], '$-C$ in der falschen Ecke: $x_p$ wirkt auf $\\dot x_r$, nicht $x_r$ auf $\\dot x_p$.'),
      o([[a, 0], [-c, 1]], 'Der Integrator h\u00e4ngt nicht von sich selbst ab: unten rechts $0$.'), o([[a, b], [-c, 0]], '$B$ geh\u00f6rt nicht in $A_{aug}$, sondern in $B_{aug}$.')]),
    hinweis: 'Zwei Gleichungen untereinander: $\\dot x_p = a\\,x_p + b\\,u$ und $\\dot x_r = r - c\\,x_p$. Nur die Koeffizienten von $x_p$ und $x_r$ kommen in $A_{aug}$.',
    zw: `$\\dot x_r = r - ${ytex} + 0 \\cdot x_r$.`,
    weg: [`$A_{aug} = \\begin{bmatrix}A & 0\\\\ -C & 0\\end{bmatrix} = ${M([[a, 0], [-c, 0]])}$, $B_{aug} = ${col([b, 0])}$.`, 'Der Integrator sieht nur den Fehler. Ist er eingeschwungen, gilt $\\dot x_r = 0$, also $y = r$.'],
    chk: {orakel: 'i_aug1', a, c}, min: 1});
}
GEN.i_aug1 = () => iAug1();

// ---------- K3 Architekturen ----------
const ARCH = {zr: 'Zustandsr\u00fcckf\u00fchrung', ar: 'Statische Ausgangsr\u00fcckf\u00fchrung', zb: 'Zustandsr\u00fcckf\u00fchrung mit Beobachter', dyn: 'Dynamische R\u00fcckf\u00fchrung'};
const ARCH_WARUM = {zr: 'Setzt voraus, dass alle Zust\u00e4nde gemessen werden ($C = I$).', ar: 'F\u00fchrt nur $y$ \u00fcber eine konstante Matrix zur\u00fcck, ohne Sch\u00e4tzer und ohne eigene Dynamik.',
  zb: 'Braucht einen Beobachter, der $\\hat x$ aus $u$ und $y$ sch\u00e4tzt.', dyn: 'Der Regler hat eigene Zust\u00e4nde, wie die $H_2$- und $H_\\infty$-Regler.'};
const ARCH_FAELLE = [
  ['Alle Zust\u00e4nde werden gemessen ($C = I$), der Regler rechnet $u = -K_c\\,x$.', 'zr', 'Skript 3.1.1: Der ganze Zustandsvektor ist bekannt und wird zur\u00fcckgef\u00fchrt.'],
  ['Gemessen wird nur $y$. Der Regler rechnet $u = -K_{c,y}\\,y$ mit einer konstanten Matrix.', 'ar', 'Skript 3.1.2 und 3.1.4: Ausgangsr\u00fcckf\u00fchrung mit konstanter Matrix ist statisch.'],
  ['Gemessen wird nur $y$. Ein Sch\u00e4tzer bildet $\\hat x$ aus $u$ und $y$, der Regler rechnet $u = -K_c\\,\\hat x$.', 'zb', 'Skript 3.1.3: Der Beobachter liefert $\\hat x$, der Zustandsregler f\u00fchrt die Sch\u00e4tzung zur\u00fcck.'],
  ['Der Regler hat eigene innere Zust\u00e4nde und wurde als $H_\\infty$-Regler entworfen.', 'dyn', 'Skript 3.1.5: $H_2$- und $H_\\infty$-Regler sind dynamische R\u00fcckf\u00fchrungen.'],
  ['F\u00fcr einen LQ-Regler sind alle Zust\u00e4nde messbar und werden mit einer konstanten Matrix zur\u00fcckgef\u00fchrt.', 'zr', 'Skript 3.1.1: LQ und MPC brauchen die Zustandsr\u00fcckf\u00fchrung. LQ-Regler sind statisch.'],
  ['Die modale Regelung aus Kapitel 3.2 soll eingesetzt werden, es sind aber nur zwei von vier Zust\u00e4nden messbar.', 'zb', 'Skript 3.1.3: Die modale Regelung aus 3.2 braucht den ganzen Zustand. Fehlen Messungen, sch\u00e4tzt ein Beobachter $\\hat x$.']];
GEN.a_wahl = () => {
  const [txt, key, richtig] = pick(ARCH_FAELLE);
  return {thema: 'a_wahl', typ: 'sc', fig: 'Skript 3.1: Typen von Regelkreisarchitekturen.', frage: `${txt} Welche Architektur ist das?`,
    optionen: mischen(Object.keys(ARCH).map(k => ({ok: k === key, text: ARCH[k], warum: k === key ? richtig : ARCH_WARUM[k] + ' Das passt hier nicht.', wert: k}))),
    hinweis: 'Fragt: Was wird gemessen ($x$ oder nur $y$)? Wird gesch\u00e4tzt? Hat der Regler eigene Zust\u00e4nde?',
    zw: 'Statisch heisst: $u$ ist eine konstante Matrix mal das Messsignal. Dynamisch heisst: Der Regler hat eigene Zust\u00e4nde.',
    rechenweg: [richtig, 'Statisch: modale Regler und LQ-Regler. Dynamisch: Beobachter in der Regel, $H_2$ und $H_\\infty$.'],
    chk: null, min: 0.5, pkt: 1};
};

// ================= Richtig/Falsch pro Thema =================
// ================= Teil 1: Antrieb, Abtastung, Totzeit (Kapitel 4, 6 und 7) =================
// Text mit LaTeX, ohne jeden Backslash zu verdoppeln
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const PI = Math.PI, GRAD = 180 / PI;
// Zahl mit st g\u00fcltigen Stellen, ab f\u00fcnf Stellen mit schmalem Abstand
function zz(x, st = 3) {
  if (Math.abs(x) < 1e-12) return '0';
  const a = Math.abs(x), dec = Math.min(Math.max(0, st - 1 - Math.floor(Math.log10(a))), 8);
  let s = a.toFixed(dec);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  let [g, k] = s.split('.');
  if (g.length > 4) g = g.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  return (x < 0 ? '-' : '') + g + (k ? '.' + k : '');
}
const E = {V: T`\mathrm{V}`, A: T`\mathrm{A}`, ms: T`\mathrm{ms}`, us: T`\mu\mathrm{s}`, s: T`\mathrm{s}`, Hz: T`\mathrm{Hz}`, kHz: T`\mathrm{kHz}`,
  rads: T`\mathrm{rad/s}`, rads2: T`\mathrm{rad/s^2}`, Nm: T`\mathrm{Nm}`, proA: T`\mathrm{A^{-1}}`, As: T`\mathrm{A\,s}`, Ks: T`\mathrm{s^{-1}}`,
  Vrad: T`\mathrm{V/rad}`, Nms: T`\mathrm{Nm\,s}`, grad: T`^\circ`};
const mitE = (x, u, st) => zz(x, st) + (!u ? '' : u === 'grad' ? E.grad : '\\,' + E[u]);
// Rechenfrage: Antworten sind Zahlen mit Einheit. Falsche Werte, die fast gleich gross sind wie der richtige, fallen weg
function zs(thema, o) {
  const opt = ([w, warum, text]) => ({w, warum, wert: w, text: text || T`$${mitE(w, o.u, o.st)}$`});
  const nah = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 0.04 * Math.max(Math.abs(a), Math.abs(b));
  const ok = opt(o.ok), da = [ok.w], falsch = [];
  for (const f of mischen(o.falsch.filter(Boolean))) {
    const x = opt(f);
    if ((typeof x.w === 'number' && !isFinite(x.w)) || da.some(y => nah(x.w, y))) continue;
    da.push(x.w); falsch.push({text: x.text, warum: x.warum, wert: x.wert});
  }
  return sc(thema, Object.assign({}, o, {ok: {text: ok.text, warum: ok.warum, wert: ok.wert}, falsch, chk: Object.assign({orakel: 't1'}, o.chk)}));
}
// Wahl zwischen S\u00e4tzen: ok und falsch als [Kennwort, Satz, Begr\u00fcndung]
const ws = (thema, o) => sc(thema, Object.assign({}, o, {ok: {text: o.ok[1], warum: o.ok[2], wert: o.ok[0]},
  falsch: mischen(o.falsch.map(([w, text, warum]) => ({text, warum, wert: w}))), chk: Object.assign({orakel: 't1'}, o.chk)}));

// Gleichstrommaschine in der Gr\u00f6ssenordnung von Kapitel 4: L in mH, Zeitkonstanten in ms
function maschine() {
  for (;;) {
    const R = pick([0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.2, 2]), L = pick([2, 3, 4, 5, 6, 8, 10, 12, 20]), psi = pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2]);
    const J = pick([0.01, 0.02, 0.04, 0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4]), Ud = pick([100, 200, 350, 400, 560]);
    const TA = L / R, Tme = R * J / (psi * psi) * 1000;
    if (TA < 4 || TA > 40 || Tme < 12 || Tme > 600 || Math.abs(Tme / TA - 4) < 0.6) continue;
    return {R, L, psi, J, Ud, TA, Tme, text: T`$R_A = ${zz(R)}\,\Omega$, $L_A = ${zz(L)}\,\mathrm{mH}$, $\Psi = ${zz(psi)}\,\mathrm{Vs}$, $J = ${zz(J)}\,\mathrm{kgm^2}$`};
  }
}
// Frequenz, bei der zwei Verz\u00f6gerungen (in ms) zusammen w Grad kosten
function phasenFrequenz(a, b, w) {
  let u = 0, o = 1e6;
  for (let i = 0; i < 80; i++) { const m = (u + o) / 2; if ((Math.atan(m * a / 1000) + Math.atan(m * b / 1000)) * GRAD < w) u = m; else o = m; }
  return (u + o) / 2;
}

// ---------- H-Br\u00fccke und Messfilter ----------
GEN.hb_ua = () => {
  const Ud = pick([48, 100, 200, 350, 400, 560, 600]), m = pick([-0.8, -0.6, -0.45, -0.3, 0.2, 0.3, 0.45, 0.6, 0.7, 0.8]);
  return zs('hb_ua', {u: 'V', st: 4, frage: T`Eine H-Br\u00fccke h\u00e4ngt an $U_d = ${Ud}\,\mathrm{V}$, der Aussteuergrad ist $m = ${m}$. Wie gross ist die Ankerspannung im Mittel?`,
    ok: [m * Ud, T`$U_A = m\,U_d$, das Vorzeichen kommt mit.`],
    falsch: [[(1 + m) / 2 * Ud, T`$\frac{1 + m}{2}$ ist die Einschaltdauer eines Schalters, nicht der Aussteuergrad.`],
      [-m * Ud, T`Vorzeichen: Negatives $m$ gibt negative Spannung, positives $m$ positive.`],
      [(1 - Math.abs(m)) * Ud * Math.sign(m), T`$1 - \lvert m\rvert$ ist die Reserve bis zur vollen Aussteuerung.`], [Ud, T`Das w\u00e4re volle Aussteuerung, $m = 1$.`]],
    hinweis: 'Im Mittel ist die H-Br\u00fccke ein Verst\u00e4rker. Wie gross ist seine Verst\u00e4rkung?', zw: T`$G_A = \frac{U_A}{m}$ ist station\u00e4r gleich $U_d$.`,
    weg: [T`$U_A = m\,U_d = ${m}\cdot ${Ud}\,\mathrm{V} = ${mitE(m * Ud, 'V', 4)}$.`, T`Grenze ist $\lvert m\rvert = 1$, also $\pm ${Ud}\,\mathrm{V}$.`], chk: {f: 'ua', Ud, m}, min: 1});
};
GEN.hb_tau = () => {
  const f = pick([1, 2, 4, 5, 8, 10, 16, 20]);
  return zs('hb_tau', {u: 'us', frage: T`Eine H-Br\u00fccke schaltet mit $f_{PWM} = ${f}\,\mathrm{kHz}$. Welche Zeitkonstante bekommt sie im Modell?`,
    ok: [250 / f, T`Ein neuer Wert von $m$ wartet im Mittel eine Viertel PWM-Periode.`],
    falsch: [[1000 / f, T`Das ist die ganze Periode $T_{PWM}$. So lange wartet ein neuer Wert nur im schlechtesten Fall.`],
      [500 / f, T`Die halbe Periode geh\u00f6rt zum Abtasten und Halten ($T_S/2$), nicht zur H-Br\u00fccke.`],
      [1000 / (2 * PI * f), T`$\frac{1}{2\pi f}$ w\u00e4re die Zeitkonstante eines Filters mit der Grenzfrequenz $f_{PWM}$.`]],
    hinweis: T`Zuerst $T_{PWM} = \frac{1}{f_{PWM}}$, dann der Bruchteil aus Skript 1.3.`, zw: T`$T_{PWM} = ${mitE(1000 / f, 'us')}$.`,
    weg: [T`$T_{PWM} = \frac{1}{${f}\,\mathrm{kHz}} = ${mitE(1000 / f, 'us')}$.`, T`$G_A = \frac{U_d}{1 + s\,T_{PWM}/4}$ mit $\frac{T_{PWM}}{4} = ${mitE(250 / f, 'us')}$.`], chk: {f: 'tau', fk: f}, min: 1});
};
GEN.hb_filter = () => {
  const f = pick([1, 2, 4, 5, 8, 10, 16]);
  return zs('hb_filter', {u: 'us', frage: T`Eine H-Br\u00fccke schaltet mit $${f}\,\mathrm{kHz}$. Ein LP1 soll die Welligkeit des gemessenen Ankerstroms um den Faktor 10 d\u00e4mpfen. Welche Zeitkonstante braucht er nach der Faustregel?`,
    ok: [1e4 / (4 * PI * f), T`Welligkeit bei $2f_{PWM}$, ein LP1 d\u00e4mpft dort etwa um $\omega T$.`],
    falsch: [[1e4 / (2 * PI * f), T`Mit $f_{PWM}$ gerechnet. Am Motor liegt die Welligkeit bei der doppelten Schaltfrequenz.`],
      [1e4 / (2 * f), T`Mit $f$ statt mit $\omega = 2\pi f$ gerechnet.`], [1e3 / (4 * PI * f), T`$T = \frac1\omega$ legt die Grenzfrequenz auf die Welligkeit: Dort d\u00e4mpft der LP1 nur um $\sqrt2$.`]],
    hinweis: T`Bei welcher Frequenz liegt die Welligkeit am Motor? Weit \u00fcber der Grenzfrequenz d\u00e4mpft ein LP1 etwa um $\omega T$.`, zw: T`$\omega = 2\pi\cdot ${2 * f}\,\mathrm{kHz} = ${mitE(4000 * PI * f, 'rads')}$.`,
    weg: [T`Welligkeit bei $2 f_{PWM} = ${2 * f}\,\mathrm{kHz}$, also $\omega = ${mitE(4000 * PI * f, 'rads')}$.`, T`$\omega T = 10$, also $T = \frac{10}{\omega} = ${mitE(1e4 / (4 * PI * f), 'us')}$.`,
      'Nicht gr\u00f6sser w\u00e4hlen als n\u00f6tig: Das Filter kostet im Stromkreis Phase.'], chk: {f: 'filter', fk: f}, min: 2});
};
GEN.hb_phase = () => {
  const f = pick([1, 2, 4]), w = pick([200, 300, 400, 500, 800, 1000, 1500, 2000]), x = w / (4000 * f);
  if (x < 0.04) return null;
  return zs('hb_phase', {u: 'grad', frage: T`Wie viel Phase kostet eine H-Br\u00fccke mit $f_{PWM} = ${f}\,\mathrm{kHz}$ bei $\omega = ${zz(w, 4)}\,\mathrm{rad/s}$?`,
    ok: [Math.atan(x) * GRAD, T`LP1 mit $T_{PWM}/4$: $\arctan(\omega\,T_{PWM}/4)$.`],
    falsch: [[Math.atan(4 * x) * GRAD, T`Mit der ganzen Periode $T_{PWM}$ statt mit einem Viertel.`], [Math.atan(2 * x) * GRAD, T`Mit der halben Periode. Das Modell der H-Br\u00fccke hat $T_{PWM}/4$.`],
      [x, 'Der Winkel ist im Bogenmass. In Grad noch mal 57.3.']],
    hinweis: T`Die H-Br\u00fccke ist ein LP1. Phase eines LP1: $-\arctan(\omega T)$.`, zw: T`$\frac{T_{PWM}}{4} = ${mitE(250 / f, 'us')}$, $\omega\,\frac{T_{PWM}}{4} = ${zz(x)}$.`,
    weg: [T`$\frac{T_{PWM}}{4} = ${mitE(250 / f, 'us')}$.`, T`$\arctan(${zz(w, 4)}\cdot ${zz(0.00025 / f, 3)}) = \arctan(${zz(x)}) = ${mitE(Math.atan(x) * GRAD, 'grad')}$.`], chk: {f: 'hbphase', fk: f, w}, min: 2});
};
GEN.hb_daempf = () => {
  const f = pick([1, 2, 4, 5]), TM = pick([0.2, 0.25, 0.4, 0.5, 0.8, 1]), x = 4 * PI * f * TM;
  return zs('hb_daempf', {st: 3, frage: T`PWM mit $${f}\,\mathrm{kHz}$, das Messfilter f\u00fcr den Ankerstrom ist ein LP1 mit $T = ${TM}\,\mathrm{ms}$. Um welchen Faktor d\u00e4mpft es die Welligkeit?`,
    ok: [Math.sqrt(1 + x * x), T`$\sqrt{1 + (\omega T)^2}$ bei $\omega = 2\pi\cdot 2f_{PWM}$.`],
    falsch: [[Math.sqrt(1 + x * x / 4), T`Mit $f_{PWM}$ statt mit der doppelten Schaltfrequenz.`], [Math.sqrt(1 + (2 * f * TM) ** 2), T`Mit $f$ statt mit $\omega = 2\pi f$.`],
      [1 + x * x, 'Die Wurzel fehlt.'], [x * 10, 'Eine Zehnerpotenz daneben: ms und kHz heben sich genau auf.']],
    hinweis: T`Betrag eines LP1: $\frac{1}{\sqrt{1 + (\omega T)^2}}$. Welche Frequenz hat die Welligkeit?`, zw: T`$\omega T = 2\pi\cdot ${2 * f}\,\mathrm{kHz}\cdot ${TM}\,\mathrm{ms} = ${zz(x)}$.`,
    weg: [T`$\omega T = 2\pi\cdot ${2 * f}\cdot 10^3\cdot ${TM}\cdot 10^{-3} = ${zz(x)}$.`, T`D\u00e4mpfung $\sqrt{1 + ${zz(x)}^2} = ${zz(Math.sqrt(1 + x * x))}$, fast gleich $\omega T$.`], chk: {f: 'daempf', fk: f, TM}, min: 2});
};

// ---------- Modell der Gleichstrommaschine ----------
GEN.dc_e = () => {
  const psi = pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.38, 1.5, 2]), n = pick([500, 800, 1000, 1200, 1500, 1800, 2000, 2400, 3000]), w = 2 * PI * n / 60;
  return zs('dc_e', {u: 'V', frage: T`Eine Gleichstrommaschine mit $\Psi = ${psi}\,\mathrm{Vs}$ dreht mit $n = ${n}\,\mathrm{min^{-1}}$. Wie gross ist die induzierte Spannung?`,
    ok: [psi * w, T`$E = \Psi\,\Omega$ mit $\Omega$ in rad/s.`],
    falsch: [[psi * n, 'Drehzahl in 1/min statt in rad/s eingesetzt.'], [psi * n / 60, T`Umdrehungen pro Sekunde: Der Faktor $2\pi$ fehlt.`], [w / psi, T`Durch $\Psi$ geteilt. So findest du die Drehzahl zu einer Spannung.`],
      [psi * n / (2 * PI), T`Durch $2\pi$ geteilt statt mal $\frac{2\pi}{60}$.`]],
    hinweis: T`Zuerst die Drehzahl in rad/s: $\Omega = \frac{2\pi n}{60}$.`, zw: T`$\Omega = \frac{2\pi\cdot ${n}}{60} = ${mitE(w, 'rads')}$.`,
    weg: [T`$\Omega = \frac{2\pi\cdot ${n}}{60} = ${mitE(w, 'rads')}$.`, T`$E = \Psi\,\Omega = ${psi}\cdot ${zz(w)} = ${mitE(psi * w, 'V')}$.`], chk: {f: 'e', psi, n}, min: 1});
};
GEN.dc_m = () => {
  const psi = pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2]), I = pick([5, 8, 10, 15, 20, 25, 30, 40]);
  if (zufall() < 0.5) return zs('dc_m', {u: 'Nm', frage: T`Eine Gleichstrommaschine mit $\Psi = ${psi}\,\mathrm{Vs}$ f\u00fchrt $I_A = ${I}\,\mathrm{A}$. Welches Drehmoment entsteht?`,
    ok: [psi * I, T`$M_{el} = \Psi\,I_A$.`], falsch: [[I / psi, T`Durch $\Psi$ geteilt.`], [psi * psi * I, T`$\Psi^2$ steht in $T_{me}$, nicht im Drehmoment.`], [I, T`Ohne $\Psi$ gerechnet.`], [2 * PI * psi * I, T`$2\pi$ hat hier nichts verloren: $\Psi$ gilt pro rad.`]],
    hinweis: T`Dasselbe $\Psi$ steht in $E = \Psi\,\Omega$ und im Drehmoment.`, zw: T`$M_{el} = \Psi\,I_A$.`, weg: [T`$M_{el} = \Psi\,I_A = ${psi}\cdot ${I} = ${mitE(psi * I, 'Nm')}$.`, T`Einheit: $\mathrm{Vs\cdot A = Ws = Nm}$.`], chk: {f: 'm', psi, I}, min: 1});
  const Mo = psi * I;
  return zs('dc_m', {u: 'A', frage: T`Eine Gleichstrommaschine mit $\Psi = ${psi}\,\mathrm{Vs}$ soll $${mitE(Mo, 'Nm')}$ liefern. Welcher Ankerstrom ist n\u00f6tig?`,
    ok: [I, T`$I_A = \frac{M_{el}}{\Psi}$.`], falsch: [[Mo * psi, T`Mit $\Psi$ multipliziert statt geteilt.`], [Mo / (psi * psi), T`Durch $\Psi^2$ geteilt.`], [Mo, T`Ohne $\Psi$ gerechnet.`], [Mo / (2 * PI * psi), T`$2\pi$ hat hier nichts verloren.`]],
    hinweis: T`$M_{el} = \Psi\,I_A$ nach dem Strom aufl\u00f6sen.`, zw: T`$I_A = \frac{M_{el}}{\Psi}$.`, weg: [T`$I_A = \frac{M_{el}}{\Psi} = \frac{${zz(Mo)}}{${psi}} = ${mitE(I, 'A')}$.`], chk: {f: 'i', psi, Mo}, min: 1});
};
GEN.dc_ta = () => {
  const m = maschine();
  return zs('dc_ta', {u: 'ms', frage: T`Maschine mit ${m.text}. Wie gross ist die elektrische Zeitkonstante $T_A$?`,
    ok: [m.TA, T`$T_A = \frac{L_A}{R_A}$.`], falsch: [[m.L * m.R, T`$L_A\,R_A$ hat nicht die Einheit Sekunde.`], [m.Tme, T`Das ist die mechanische Zeitkonstante $T_{me} = \frac{R_A J}{\Psi^2}$.`],
      [m.R / m.L * 1000, T`Kehrwert: $\frac{R_A}{L_A}$ hat die Einheit $\frac1{\mathrm s}$.`], [m.TA / 2, 'Ein Faktor 2 geh\u00f6rt nicht hinein.']],
    hinweis: 'Welche zwei Bauteile speichern und verbrauchen im Ankerkreis Energie?', zw: T`$T_A = \frac{L_A}{R_A}$, $L_A$ in mH gibt ms.`,
    weg: [T`$T_A = \frac{L_A}{R_A} = \frac{${zz(m.L)}\,\mathrm{mH}}{${zz(m.R)}\,\Omega} = ${mitE(m.TA, 'ms')}$.`, T`$\Psi$ und $J$ braucht es erst f\u00fcr $T_{me}$.`], chk: {f: 'ta', R: m.R, L: m.L}, min: 1});
};
GEN.dc_tme = () => {
  const m = maschine();
  return zs('dc_tme', {u: 'ms', frage: T`Maschine mit ${m.text}. Wie gross ist die mechanische Zeitkonstante $T_{me}$?`,
    ok: [m.Tme, T`$T_{me} = \frac{R_A J}{\Psi^2}$.`], falsch: [[m.R * m.J / m.psi * 1000, T`$\Psi$ geh\u00f6rt ins Quadrat: einmal aus $E = \Psi\,\Omega$, einmal aus $M = \Psi\,I$.`], [m.TA, T`Das ist die elektrische Zeitkonstante $\frac{L_A}{R_A}$.`],
      [m.J / (m.R * m.psi * m.psi) * 1000, T`$R_A$ geh\u00f6rt in den Z\u00e4hler: Ein grosser Widerstand macht die Maschine weich und langsam.`], [m.J * m.psi * m.psi / m.R * 1000, 'Bruch verdreht, die Einheit geht nicht auf.']],
    hinweis: T`Aus $J\,\dot\Omega = \Psi\,I_A$ und $I_A = \frac{U_A - \Psi\,\Omega}{R_A}$ (ohne $L_A$). Welche Zeitkonstante hat diese Gleichung?`, zw: T`$\frac{R_A J}{\Psi^2}\,\dot\Omega + \Omega = \frac{U_A}{\Psi}$.`,
    weg: [T`$T_{me} = \frac{R_A J}{\Psi^2} = \frac{${zz(m.R)}\cdot ${zz(m.J)}}{${zz(m.psi)}^2}\,\mathrm{s} = ${mitE(m.Tme, 'ms')}$.`, T`Verh\u00e4ltnis $\frac{T_{me}}{T_A} = ${zz(m.Tme / m.TA)}$.`], chk: {f: 'tme', R: m.R, J: m.J, psi: m.psi}, min: 2});
};
GEN.dc_stat = () => {
  const m = maschine(), I = pick([5, 10, 15, 20, 30]), Mo = m.psi * I, U = pick([48, 60, 80, 100, 120, 150, 200, 250, 300]), w = (U - m.R * I) / m.psi;
  if (m.R * I < 0.08 * U || m.R * I > 0.5 * U || w > 400) return null;
  return zs('dc_stat', {u: 'rads', frage: T`Maschine mit $R_A = ${zz(m.R)}\,\Omega$ und $\Psi = ${zz(m.psi)}\,\mathrm{Vs}$ an $U_A = ${U}\,\mathrm{V}$, belastet mit $M_{load} = ${mitE(Mo, 'Nm')}$. Welche Drehzahl stellt sich station\u00e4r ein?`,
    ok: [w, T`Der Laststrom kostet Spannung an $R_A$, der Rest ist $E = \Psi\,\Omega$.`],
    falsch: [[U / m.psi, T`Das ist die Leerlaufdrehzahl. Der Spannungsabfall $R_A I_A$ fehlt.`], [(U + m.R * I) / m.psi, 'Vorzeichen: Die Last bremst.'], [(U - m.R * Mo) / m.psi, T`Drehmoment statt Strom eingesetzt. Zuerst $I_A = \frac{M_{load}}{\Psi}$.`], [(U - m.R * I) * m.psi, T`Mit $\Psi$ multipliziert statt geteilt.`]],
    hinweis: T`Station\u00e4r ist $M_{el} = M_{load}$. Daraus der Strom, dann die Masche im Ankerkreis.`, zw: T`$I_A = \frac{M_{load}}{\Psi} = ${mitE(I, 'A')}$, $R_A I_A = ${mitE(m.R * I, 'V')}$.`,
    weg: [T`$I_A = \frac{${zz(Mo)}}{${zz(m.psi)}} = ${mitE(I, 'A')}$.`, T`$E = U_A - R_A I_A = ${U} - ${zz(m.R * I)} = ${mitE(U - m.R * I, 'V', 4)}$.`, T`$\Omega = \frac{E}{\Psi} = ${mitE(w, 'rads')}$.`], chk: {f: 'stat', R: m.R, psi: m.psi, U, Mo}, min: 3});
};
GEN.dc_feld = () => {
  const kf = pick([0.4, 0.5, 0.6, 0.7, 0.8]), Tm = pick([40, 50, 60, 75, 80, 100, 120]);
  return zs('dc_feld', {u: 'ms', frage: T`Eine Maschine hat $T_{me} = ${Tm}\,\mathrm{ms}$. Das Feld wird auf $k_f = ${kf}$ geschw\u00e4cht. Wie gross ist die mechanische Zeitkonstante jetzt?`,
    ok: [Tm / kf ** 2, T`$T_{me,f} = \frac{T_{me}}{k_f^2}$, weil $\Psi^2$ im Nenner steht.`], falsch: [[Tm / kf, T`$\Psi$ steht im Quadrat, also $k_f^2$.`], [Tm * kf ** 2, 'Falsche Richtung: Mit weniger Feld zieht die Maschine schw\u00e4cher, sie wird langsamer.'], [Tm * kf, 'Falsche Richtung und ohne Quadrat.'], [Tm, T`$T_{me}$ h\u00e4ngt von $\Psi$ ab, sie bleibt nicht gleich.`]],
    hinweis: T`In $T_{me} = \frac{R_A J}{\Psi^2}$ das neue $\Psi_f = k_f\,\Psi$ einsetzen.`, zw: T`$T_{me,f} = \frac{R_A J}{(k_f\Psi)^2}$.`,
    weg: [T`$T_{me,f} = \frac{T_{me}}{k_f^2} = \frac{${Tm}\,\mathrm{ms}}{${kf}^2} = ${mitE(Tm / kf ** 2, 'ms')}$.`, T`Die station\u00e4re Drehzahl pro Volt steigt dabei auf das $\frac{1}{k_f} = ${zz(1 / kf)}$-fache.`], chk: {f: 'feld', kf, Tm}, min: 1});
};
GEN.dc_gf = () => {
  const m = maschine(), K = 1 / m.psi, a = zz(m.Tme), b = zz(m.TA);
  const g = (z, l, q) => T`$\dfrac{${z}}{1 + s\cdot ${l}\,\mathrm{ms} + s^2\cdot ${q}\,\mathrm{ms^2}}$`, q = zz(m.Tme * m.TA, 4);
  const o = (z, l, wz, wl, warum) => ({text: g(z, l, q), warum, wert: [wz, wl]});
  return sc('dc_gf', {frage: T`Maschine mit $T_A = ${b}\,\mathrm{ms}$, $T_{me} = ${a}\,\mathrm{ms}$ und $\Psi = ${zz(m.psi)}\,\mathrm{Vs}$. Welche \u00dcbertragungsfunktion $\frac{\Omega}{U_A}$ hat sie (in rad/s pro Volt)?`,
    ok: o(zz(K), a, K, m.Tme, T`$G_F = \frac{1}{\Psi}\,\frac{1}{1 + sT_{me} + s^2T_{me}T_A}$.`),
    falsch: [o(zz(m.psi), a, m.psi, m.Tme, T`Station\u00e4r ist $\Omega = \frac{U_A}{\Psi}$, die Verst\u00e4rkung ist also $\frac1\Psi$.`), o(zz(K), b, K, m.TA, T`Im linearen Glied steht $T_{me}$, nicht $T_A$.`),
      {text: g(T`s\cdot ${a}\,\mathrm{ms}`, a, q), warum: T`Ein $s$ im Z\u00e4hler heisst: station\u00e4r null. So sieht der Strom im Leerlauf aus, $\frac{I_A}{U_A}$.`, wert: 'leerlauf'}],
    hinweis: T`Setz $s = 0$: Welche Drehzahl pro Volt muss herauskommen?`, zw: T`Station\u00e4r $\frac{\Omega}{U_A} = \frac1\Psi = ${zz(K)}$.`,
    weg: [T`$G_F = \frac{1}{\Psi}\,\frac{1}{1 + sT_{me} + s^2T_{me}T_A}$ (Skript 2.4.1).`, T`$\frac1\Psi = ${zz(K)}$, $T_{me}T_A = ${q}\,\mathrm{ms^2}$.`], chk: {orakel: 't1', f: 'gf', psi: m.psi, Tme: m.Tme}, min: 2});
};

// ---------- Stromregler ----------
GEN.st_tn = () => {
  const m = maschine(), f = pick([1, 2, 4, 5, 10]), TM = pick([0.2, 0.5, 1]);
  return zs('st_tn', {u: 'ms', frage: T`Du legst den Stromregler (PI) aus. Bekannt sind $T_A = ${mitE(m.TA, 'ms')}$, $T_{me} = ${mitE(m.Tme, 'ms')}$, $f_{PWM} = ${f}\,\mathrm{kHz}$ und das Messfilter $T_{M,I} = ${TM}\,\mathrm{ms}$. Welche Nachstellzeit $T_N$?`,
    ok: [m.TA, T`$T_N = T_A$ kompensiert den Pol der Strecke am blockierten Rotor.`],
    falsch: [[m.Tme, T`$T_{me}$ kommt am blockierten Rotor nicht vor. Sie geh\u00f6rt zum einzelnen Drehzahlregelkreis (3.1).`], [TM, T`Die kleinen Zeitkonstanten bleiben im Kreis und bestimmen $\omega_D$.`], [0.25 / f, T`$T_{PWM}/4$ ist eine kleine Zeitkonstante, sie bleibt im Kreis.`], [m.TA + m.Tme, 'Eine Summe braucht es nur f\u00fcr die kleinen Zeitkonstanten.']],
    hinweis: 'Wie heisst die gr\u00f6sste Zeitkonstante der Strecke, wenn der Rotor blockiert ist?', zw: T`$G_{S,I} = \frac{1/R_A}{1 + sT_A}$.`,
    weg: [T`Ausgelegt wird am blockierten Rotor: $G_{S,I} = \frac{1/R_A}{1 + sT_A}$.`, T`$T_N = T_A = ${mitE(m.TA, 'ms')}$, \u00fcbrig bleiben Integrator, H-Br\u00fccke und Messfilter.`], chk: {f: 'tn', R: m.R, L: m.L}, min: 1});
};
GEN.st_strecke = () => {
  const m = maschine(), g = zz(1 / m.R), a = zz(m.TA), b = zz(m.Tme);
  const o = (k, text, warum) => [k, text, warum];
  return ws('st_strecke', {frage: T`Maschine mit $R_A = ${zz(m.R)}\,\Omega$, $T_A = ${a}\,\mathrm{ms}$, $T_{me} = ${b}\,\mathrm{ms}$. Mit welcher Strecke $\frac{I_A}{U_A}$ legst du den Stromregler aus?`,
    ok: o('blockiert', T`$\dfrac{${g}\,\mathrm{A/V}}{1 + s\cdot ${a}\,\mathrm{ms}}$`, 'Blockierter Rotor: Der Anker ist nur noch ein Widerstand mit Spule.'),
    falsch: [o('kehrwert', T`$\dfrac{${zz(m.R)}\,\mathrm{A/V}}{1 + s\cdot ${a}\,\mathrm{ms}}$`, T`Station\u00e4r fliesst $I_A = \frac{U_A}{R_A}$, die Verst\u00e4rkung ist also $\frac{1}{R_A}$.`), o('mech', T`$\dfrac{${g}\,\mathrm{A/V}}{1 + s\cdot ${b}\,\mathrm{ms}}$`, T`$T_{me}$ geh\u00f6rt zur Mechanik. Blockiert bewegt sich nichts.`),
      o('leerlauf', T`$\dfrac{${g}\,\mathrm{A/V}\cdot s\cdot ${b}\,\mathrm{ms}}{1 + s\cdot ${b}\,\mathrm{ms} + s^2\cdot ${zz(m.Tme * m.TA, 4)}\,\mathrm{ms^2}}$`, 'Das ist der Leerlauf. Er gilt auch, aber bei der Durchtrittsfrequenz sehen beide gleich aus, und blockiert ist einfacher.')],
    hinweis: 'Der Regler muss blockiert und im Leerlauf funktionieren. Ausgelegt wird mit dem einfacheren Fall.', zw: T`$E$ ist konstant, es bleibt $U_A = R_A I_A + sL_A I_A$.`,
    weg: [T`$U_A = (R_A + sL_A)\,I_A$, also $\frac{I_A}{U_A} = \frac{1/R_A}{1 + sT_A}$.`, T`$\frac{1}{R_A} = ${g}\,\mathrm{A/V}$.`], chk: {f: 'wort', w: 'blockiert'}, min: 1});
};
GEN.st_wd = () => {
  const f = pick([1, 2, 4, 5, 8, 10]), TM = pick([0.1, 0.2, 0.25, 0.4, 0.5, 0.8, 1]), a = 0.25 / f, ts = a + TM;
  return zs('st_wd', {u: 'rads', frage: T`Stromkreis mit $T_N = T_A$. \u00dcbrig bleiben die H-Br\u00fccke mit $f_{PWM} = ${f}\,\mathrm{kHz}$ und ein Messfilter mit $T_{M,I} = ${TM}\,\mathrm{ms}$. Welches $\omega_D$ gibt rund $60^\circ$ Phasenreserve? Rechne mit der Summe der kleinen Zeitkonstanten.`,
    ok: [Math.tan(PI / 6) / ts * 1000, T`Die kleinen Zeitkonstanten d\u00fcrfen $30^\circ$ kosten: $\omega_D \approx \frac{\tan 30^\circ}{T_\sigma}$.`],
    falsch: [[1000 / ts, T`$\omega_D = \frac{1}{T_\sigma}$ kostet $45^\circ$, es bleiben nur $45^\circ$ Reserve.`], [Math.tan(PI / 3) / ts * 1000, T`$60^\circ$ ist die Reserve. Kosten d\u00fcrfen die Verz\u00f6gerungen nur $30^\circ$.`],
      [Math.tan(PI / 6) / (1 / f + TM) * 1000, T`Die H-Br\u00fccke z\u00e4hlt mit $T_{PWM}/4$, nicht mit der ganzen Periode.`], [Math.tan(PI / 6) / TM * 1000, 'Die H-Br\u00fccke fehlt in der Summe.']],
    hinweis: T`Der Integrator des Reglers kostet $90^\circ$. Bis $-120^\circ$ bleiben wie viel Grad f\u00fcr den Rest?`, zw: T`$T_\sigma = \frac{T_{PWM}}{4} + T_{M,I} = ${mitE(ts, 'ms')}$.`,
    weg: [T`$T_\sigma = ${zz(a)}\,\mathrm{ms} + ${TM}\,\mathrm{ms} = ${mitE(ts, 'ms')}$.`, T`$\omega_D \approx \frac{\tan 30^\circ}{T_\sigma} = \frac{0.577}{${mitE(ts, 'ms')}} = ${mitE(Math.tan(PI / 6) / ts * 1000, 'rads')}$.`,
      T`Genau, mit $\arctan(\omega T_{PWM}/4) + \arctan(\omega T_{M,I}) = 30^\circ$, sind es $${mitE(phasenFrequenz(a, TM, 30), 'rads')}$.`], chk: {f: 'wd', fk: f, TM}, min: 2});
};
function kpStrom(m, f, TM, wd, frage) {
  const a = Math.sqrt(1 + (wd * 0.00025 / f) ** 2), b = Math.sqrt(1 + (wd * TM / 1000) ** 2), k = wd * m.TA / 1000 * m.R / m.Ud * a * b;
  return zs('st_kp', {u: 'proA', frage, ok: [k, T`$k_P = \frac{\omega_D T_N R_A}{U_d}\,a\,b$, bei $\omega_D$ ist der Betrag des offenen Kreises 1.`],
    falsch: [[k * m.Ud, T`$U_d$ fehlt: Die H-Br\u00fccke verst\u00e4rkt mit $${m.Ud}\,\mathrm{V}$.`], [k / m.R / m.R, T`$R_A$ geh\u00f6rt in den Z\u00e4hler, die Strecke verst\u00e4rkt mit $\frac{1}{R_A}$.`], [1 / k, 'Kehrwert: Das ist die Verst\u00e4rkung der restlichen Kette.'],
      [k / (wd * m.TA / 1000), T`$\omega_D T_N$ fehlt, der Betrag des Integrators.`]],
    hinweis: T`Offener Kreis mit $T_N = T_A$: $F_0 = \frac{k_P}{sT_N}\cdot\frac{U_d}{1 + sT_{PWM}/4}\cdot\frac{1}{R_A}\cdot\frac{1}{1 + sT_{M,I}}$. Bei $\omega_D$ ist der Betrag 1.`,
    zw: T`$a = ${zz(a, 4)}$ (H-Br\u00fccke), $b = ${zz(b, 4)}$ (Messfilter), $\omega_D T_N = ${zz(wd * m.TA / 1000)}$.`,
    weg: [T`$k_P = \frac{\omega_D T_N R_A}{U_d}\,a\,b = \frac{${zz(wd)}\cdot ${zz(m.TA / 1000)}\cdot ${zz(m.R)}}{${m.Ud}}\cdot ${zz(a, 4)}\cdot ${zz(b, 4)}$.`, T`$k_P = ${zz(k)}\,\mathrm{A^{-1}} = \frac{1}{${zz(1 / k)}}\,\mathrm{A^{-1}}$.`, T`Der Regler macht aus Ampere einen Aussteuergrad, darum die Einheit.`],
    chk: {f: 'kp', fk: f, TM, wd, TA: m.TA, R: m.R, Ud: m.Ud}, min: 3});
}
GEN.st_kp = () => {
  const m = maschine(), f = pick([1, 2, 4, 5]), TM = pick([0.2, 0.25, 0.5, 1]), wd = +phasenFrequenz(0.25 / f, TM, 30).toPrecision(3);
  if (m.R > 0.9 && m.R < 1.1) return null;
  return kpStrom(m, f, TM, wd, T`Stromkreis: $U_d = ${m.Ud}\,\mathrm{V}$, $f_{PWM} = ${f}\,\mathrm{kHz}$, $R_A = ${zz(m.R)}\,\Omega$, $T_N = T_A = ${mitE(m.TA, 'ms')}$, Messfilter $T_{M,I} = ${TM}\,\mathrm{ms}$. Die Phase ist bei $\omega_D = ${zz(wd)}\,\mathrm{rad/s}$ gerade $-120^\circ$. Welches $k_P$?`);
};
GEN.st_zeit = () => {
  const wd = pick([200, 300, 400, 440, 500, 600, 800, 1000]), TA = pick([8, 10, 12, 15, 20]);
  return zs('st_zeit', {u: 'ms', frage: T`Der Stromkreis ist mit $\omega_D = ${wd}\,\mathrm{rad/s}$ ausgelegt, die Maschine hat $T_A = ${TA}\,\mathrm{ms}$. Nach welcher Zeit hat der Strom einen kleinen Sollwertsprung zu 95 % erreicht (LP1-N\u00e4herung)?`,
    ok: [3000 / wd, T`$G_I \approx \frac{1}{1 + s/\omega_D}$, 95 % nach drei Zeitkonstanten.`], falsch: [[1000 / wd, 'Nach einer Zeitkonstante sind es erst 63 %.'], [3 * TA, T`$T_A$ gilt ohne Regler. Geschlossen z\u00e4hlt $\frac{1}{\omega_D}$.`], [2000 * PI / wd, T`$\frac{2\pi}{\omega_D}$ ist die Dauer einer Schwingung.`], [TA, 'Das ist die Zeitkonstante der Strecke ohne Regler.']],
    hinweis: T`Der geschlossene Stromkreis ist fast ein LP1. Welche Zeitkonstante hat er?`, zw: T`$\frac{1}{\omega_D} = ${mitE(1000 / wd, 'ms')}$.`, weg: [T`$T = \frac{1}{\omega_D} = ${mitE(1000 / wd, 'ms')}$.`, T`95 % nach $3T = ${mitE(3000 / wd, 'ms')}$. Ein grosser Sprung l\u00e4uft in die Spannungsgrenze und dauert l\u00e4nger.`], chk: {f: 'zeit', wd}, min: 1});
};

// ---------- Drehzahlregler ----------
GEN.dz_k = () => {
  const psi = pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.38, 1.5, 2]), J = pick([0.02, 0.04, 0.05, 0.08, 0.1, 0.15, 0.25, 0.286, 0.4]);
  return zs('dz_k', {st: 3, frage: T`Die Drehzahlstrecke ist $\frac{\Omega}{I_A} = \frac{K}{s}$. Wie gross ist $K$ (in rad/s\u00b2 pro Ampere) bei $\Psi = ${psi}\,\mathrm{Vs}$ und $J = ${J}\,\mathrm{kgm^2}$?`,
    ok: [psi / J, T`$\frac{\Psi}{sJ}$: Der Strom macht Drehmoment, die Tr\u00e4gheit integriert.`], falsch: [[J / psi, T`Kehrwert. Grosse Tr\u00e4gheit heisst kleine Beschleunigung, $J$ geh\u00f6rt in den Nenner.`], [psi * J, T`$J$ geh\u00f6rt in den Nenner.`], [1 / J, T`Das ist die Beschleunigung pro Newtonmeter, $\Psi$ fehlt.`], [1 / (psi * J), T`$\Psi$ geh\u00f6rt in den Z\u00e4hler: mehr Feld, mehr Moment.`]],
    hinweis: T`$M_{el} = \Psi\,I_A$ und $J\,\dot\Omega = M_{el}$.`, zw: T`$\dot\Omega = \frac{\Psi}{J}\,I_A$.`, weg: [T`$K = \frac{\Psi}{J} = \frac{${psi}}{${J}} = ${zz(psi / J)}$.`, T`$R_A$ und $L_A$ spielen keine Rolle mehr, darum lohnt sich der Stromkreis innen.`], chk: {f: 'k', psi, J}, min: 1});
};
GEN.dz_rampe = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), I = pick([10, 15, 20, 25, 30, 40]), J = pick([0.05, 0.08, 0.1, 0.2, 0.25, 0.4]), Mm = psi * I, Mo = +(Mm * pick([0.2, 0.25, 0.4, 0.5])).toPrecision(2);
  return zs('dz_rampe', {u: 'rads2', frage: T`Beim Hochlauf steht der Stromsollwert an der Grenze $I_{max} = ${I}\,\mathrm{A}$. $\Psi = ${psi}\,\mathrm{Vs}$, $J = ${J}\,\mathrm{kgm^2}$, $M_{load} = ${mitE(Mo, 'Nm')}$. Wie schnell steigt die Drehzahl?`,
    ok: [(Mm - Mo) / J, T`$\frac{d\Omega}{dt} = \frac{\Psi I_{max} - M_{load}}{J}$.`], falsch: [[Mm / J, 'Ohne Last gerechnet.'], [(Mm + Mo) / J, 'Vorzeichen: Die Last bremst.'], [(I - Mo) / J, T`Strom und Drehmoment gemischt: Zuerst $M_{el} = \Psi\,I_{max}$.`], [(Mm - Mo) * J, T`Mit $J$ multipliziert statt geteilt.`]],
    hinweis: 'Momentenbilanz: Was treibt an, was bremst?', zw: T`$M_{el} = \Psi\,I_{max} = ${mitE(Mm, 'Nm')}$.`, weg: [T`$M_{el} = ${psi}\cdot ${I} = ${mitE(Mm, 'Nm')}$.`, T`$\frac{d\Omega}{dt} = \frac{${zz(Mm)} - ${zz(Mo)}}{${J}} = ${mitE((Mm - Mo) / J, 'rads2')}$.`, 'Bei konstantem Strom ist der Hochlauf eine Rampe.'], chk: {f: 'rampe', psi, I, J, Mo}, min: 2});
};
function kpDrehzahl(psi, J, wi, frage) {
  const wd = wi * Math.tan(PI / 6), k = wd * J / psi / Math.cos(PI / 6);
  return zs('dz_kp', {u: 'As', frage, ok: [k, T`$k_P = \frac{\omega_D J}{\Psi\,\lvert G_I\rvert}$ bei $\omega_D = \omega_{D,I}\tan 30^\circ$.`],
    falsch: [[wd * J / psi, T`Der Betrag des Stromkreises fehlt: $\lvert G_I\rvert = \cos 30^\circ = 0.866$.`], [wi * Math.tan(PI / 3) * J / psi / Math.cos(PI / 3), T`Der Stromkreis darf $30^\circ$ kosten, nicht $60^\circ$.`], [wi * J / psi * Math.SQRT2, T`Bei $\omega_{D,I}$ kostet der Stromkreis $45^\circ$, die Reserve w\u00e4re nur $45^\circ$.`], [psi / (wd * J), 'Kehrwert.']],
    hinweis: T`Der Integrator der Strecke kostet $90^\circ$. Bei welcher Frequenz kostet $G_I = \frac{1}{1 + s/\omega_{D,I}}$ noch $30^\circ$?`, zw: T`$\omega_D = \omega_{D,I}\tan 30^\circ = ${mitE(wd, 'rads')}$, dort ist $\lvert G_I\rvert = 0.866$.`,
    weg: [T`$\arctan\frac{\omega_D}{\omega_{D,I}} = 30^\circ$, also $\omega_D = 0.577\cdot ${zz(wi)} = ${mitE(wd, 'rads')}$.`, T`$\lvert G_I\rvert = \cos 30^\circ = 0.866$.`, T`$k_P = \frac{\omega_D J}{\Psi\,\lvert G_I\rvert} = \frac{${zz(wd)}\cdot ${zz(J)}}{${zz(psi)}\cdot 0.866} = ${mitE(k, 'As')}$, also Ampere pro rad/s.`], chk: {f: 'kpw', psi, J, wi}, min: 3});
}
GEN.dz_kp = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), J = pick([0.05, 0.08, 0.1, 0.2, 0.25, 0.4]), wi = pick([200, 250, 300, 400, 440, 500, 600]);
  return kpDrehzahl(psi, J, wi, T`Kaskade: Der Stromkreis ist $G_I \approx \frac{1}{1 + s/\omega_{D,I}}$ mit $\omega_{D,I} = ${wi}\,\mathrm{rad/s}$, dazu $\Psi = ${psi}\,\mathrm{Vs}$, $J = ${J}\,\mathrm{kgm^2}$. Die Drehzahlmessung ist schnell. Welches $k_P$ gibt dem P-Drehzahlregler $60^\circ$ Phasenreserve?`);
};
GEN.dz_abw = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), kp = pick([2, 4, 5, 8, 10, 20, 25, 40]), I = pick([5, 10, 15, 20, 30]), Mo = psi * I;
  return zs('dz_abw', {u: 'rads', frage: T`Ein P-Drehzahlregler hat $k_P = ${kp}\,\mathrm{A\,s}$, die Maschine $\Psi = ${psi}\,\mathrm{Vs}$. Sie wird mit $M_{load} = ${mitE(Mo, 'Nm')}$ belastet. Um wie viel bleibt die Drehzahl unter dem Sollwert?`,
    ok: [I / kp, T`Der Regler muss den Laststrom liefern: $k_P\,\Delta\Omega = \frac{M_{load}}{\Psi}$.`], falsch: [[0, 'Der Integrator der Strecke hilft nur ohne Last. Die Last greift vor ihm an, der Regler muss dauernd Strom verlangen.'], [Mo / kp, T`Drehmoment statt Strom: Zuerst durch $\Psi$ teilen.`], [I * kp, T`Mit $k_P$ multipliziert statt geteilt.`], [kp / I, 'Kehrwert.']],
    hinweis: T`Station\u00e4r braucht die Maschine den Laststrom. Woher kommt er bei einem P-Regler?`, zw: T`$I_{Last} = \frac{M_{load}}{\Psi} = ${mitE(I, 'A')}$.`, weg: [T`$I_{Last} = \frac{${zz(Mo)}}{${psi}} = ${mitE(I, 'A')}$.`, T`$\Delta\Omega = \frac{I_{Last}}{k_P} = \frac{${I}}{${kp}} = ${mitE(I / kp, 'rads')}$.`, 'Ein PI-Regler nach symmetrischem Optimum bringt sie zum Verschwinden.'], chk: {f: 'abw', psi, kp, Mo}, min: 2});
};
GEN.dz_hoch = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), I = pick([15, 20, 25, 30, 40]), J = pick([0.05, 0.08, 0.1, 0.2, 0.25, 0.3]), n = pick([1000, 1200, 1500, 1800, 2000, 2400, 3000]), Mm = psi * I, Mo = +(Mm * pick([0.2, 0.25, 0.4])).toPrecision(2), w = 2 * PI * n / 60;
  return zs('dz_hoch', {u: 's', frage: T`Eine Maschine ($\Psi = ${psi}\,\mathrm{Vs}$, $J = ${J}\,\mathrm{kgm^2}$) l\u00e4uft mit $I_{max} = ${I}\,\mathrm{A}$ gegen $M_{load} = ${mitE(Mo, 'Nm')}$ hoch. Wie lange dauert es bis $${n}\,\mathrm{min^{-1}}$?`,
    ok: [J * w / (Mm - Mo), T`$t = \frac{J\,\Delta\Omega}{\Psi I_{max} - M_{load}}$.`], falsch: [[J * w / Mm, 'Ohne Last gerechnet.'], [J * n / (Mm - Mo), 'Drehzahl in 1/min statt in rad/s.'], [J * w / (Mm + Mo), 'Vorzeichen: Die Last bremst.'], [J * n / 60 / (Mm - Mo), T`Umdrehungen pro Sekunde: Der Faktor $2\pi$ fehlt.`]],
    hinweis: 'Der Strom bleibt an der Grenze, die Beschleunigung ist konstant.', zw: T`$\Delta\Omega = ${mitE(w, 'rads')}$, $M_{el} - M_{load} = ${mitE(Mm - Mo, 'Nm')}$.`,
    weg: [T`$\Delta\Omega = \frac{2\pi\cdot ${n}}{60} = ${mitE(w, 'rads')}$.`, T`$\frac{d\Omega}{dt} = \frac{${zz(Mm)} - ${zz(Mo)}}{${J}} = ${mitE((Mm - Mo) / J, 'rads2')}$.`, T`$t = ${mitE(J * w / (Mm - Mo), 's')}$.`], chk: {f: 'hoch', psi, I, J, Mo, n}, min: 3});
};
GEN.dz_so = () => {
  const w1 = pick([80, 100, 120, 150, 200, 250, 300, 400, 500]);
  return zs('dz_so', {u: 'ms', frage: T`PI-Drehzahlregler nach symmetrischem Optimum: Im Bode der Strecke wechselt die Steigung bei $\omega_1 = ${w1}\,\mathrm{rad/s}$ von $-1$ auf $-2$. Welche Nachstellzeit?`,
    ok: [1e4 / w1, T`$\frac{1}{T_N} = \frac{\omega_1}{10}$, eine Dekade unter dem Knick.`], falsch: [[1e3 / w1, 'Regler und Strecke h\u00e4tten den Knick am selben Ort, es bliebe kein St\u00fcck mit Steigung $-1$.'], [100 / w1, 'Eine Dekade \u00fcber dem Knick, also in die falsche Richtung.'], [2000 * PI / w1, T`$\omega_1$ ist schon eine Kreisfrequenz, $2\pi$ braucht es nicht.`], [2e4 / w1, 'Das w\u00e4re ein Abstand vom Faktor 20.']],
    hinweis: T`Der Knick $\frac{1}{T_N}$ liegt eine Dekade vor $\omega_1$, damit dazwischen Platz f\u00fcr die Steigung $-1$ bleibt.`, zw: T`$\frac{1}{T_N} = \frac{\omega_1}{10} = ${mitE(w1 / 10, 'rads')}$.`,
    weg: [T`$\frac{1}{T_N} = \frac{${w1}}{10} = ${mitE(w1 / 10, 'rads')}$, also $T_N = ${mitE(1e4 / w1, 'ms')}$.`, T`$k_P$ dann so, dass das St\u00fcck mit Steigung $-1$ in seiner Mitte durch 1 geht.`], chk: {f: 'so', w1}, min: 1});
};
GEN.dz_wmax = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), I = pick([10, 15, 20, 25, 30]), k = pick([0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.4]), w = psi * I / k;
  if (w > 600) return null;
  return zs('dz_wmax', {u: 'rads', frage: T`Eine Last braucht $M = k\,\Omega$ mit $k = ${k}\,\mathrm{Nm\,s}$. Die Maschine hat $\Psi = ${psi}\,\mathrm{Vs}$, der Strom ist auf $${I}\,\mathrm{A}$ begrenzt. Welche Drehzahl ist h\u00f6chstens erreichbar (genug Spannung vorausgesetzt)?`,
    ok: [w, T`Station\u00e4r $\Psi\,I_{max} = k\,\Omega_{max}$.`], falsch: [[I / k, T`$\Psi$ fehlt: Der Strom macht erst mit $\Psi$ ein Drehmoment.`], [psi * I * k, T`Mit $k$ multipliziert statt geteilt.`], [psi * I, T`Das ist das Drehmoment in Nm, nicht die Drehzahl.`], [I / (psi * k), T`$\Psi$ geh\u00f6rt in den Z\u00e4hler.`]],
    hinweis: 'Bei der h\u00f6chsten Drehzahl beschleunigt nichts mehr: Antriebsmoment gleich Lastmoment.', zw: T`$M_{max} = \Psi\,I_{max} = ${mitE(psi * I, 'Nm')}$.`, weg: [T`$M_{max} = ${psi}\cdot ${I} = ${mitE(psi * I, 'Nm')}$.`, T`$\Omega_{max} = \frac{M_{max}}{k} = ${mitE(w, 'rads')}$. Ein h\u00f6herer Sollwert wird nie erreicht, der Regler bleibt an der Grenze.`], chk: {f: 'wmax', psi, I, k}, min: 2});
};

// ---------- Abtasten, Halten, Aliasing ----------
GEN.ab_ws = () => {
  const TS = pick([0.1, 0.2, 0.25, 0.5, 1, 2, 4, 5, 10]);
  return zs('ab_ws', {u: 'rads', st: 4, frage: T`Ein Regler rechnet alle $T_S = ${TS}\,\mathrm{ms}$. Wie gross ist die Abtastkreisfrequenz $\omega_S$?`,
    ok: [2000 * PI / TS, T`$\omega_S = \frac{2\pi}{T_S}$.`], falsch: [[1000 / TS, T`Das ist $f_S$ in Hz.`], [1000 * PI / TS, T`$\frac{\pi}{T_S} = \frac{\omega_S}{2}$ ist die Grenze nach Shannon.`], [2 * PI * TS, T`Mit $T_S$ multipliziert statt geteilt.`], [4000 * PI / TS, 'Doppelt so gross.']],
    hinweis: T`Zuerst $f_S = \frac{1}{T_S}$, dann in rad/s.`, zw: T`$f_S = ${mitE(1000 / TS, 'Hz', 4)}$.`, weg: [T`$f_S = \frac{1}{${TS}\,\mathrm{ms}} = ${mitE(1000 / TS, 'Hz', 4)}$.`, T`$\omega_S = 2\pi f_S = ${mitE(2000 * PI / TS, 'rads', 4)}$.`], chk: {f: 'ws', TS}, min: 1});
};
GEN.ab_halt = () => {
  const TS = pick([0.1, 0.2, 0.25, 0.5, 1, 2]), wd = pick([100, 200, 300, 400, 440, 500, 800, 1000]), p = wd * TS / 2000 * GRAD;
  if (p < 2 || p > 40) return null;
  return zs('ab_halt', {u: 'grad', frage: T`Ein Kreis hat $\omega_D = ${wd}\,\mathrm{rad/s}$, abgetastet wird mit $T_S = ${TS}\,\mathrm{ms}$. Wie viel Phase kostet das Abtasten und Halten allein, ohne Rechenzeit?`,
    ok: [p, T`Die Treppe liegt im Mittel $\frac{T_S}{2}$ hinter dem Signal: $\omega_D\frac{T_S}{2}$.`], falsch: [[2 * p, T`Mit $T_S$ gerechnet. Das gilt mit Rechenzeit.`], [p / GRAD, 'Im Bogenmass stehen geblieben, noch mal 57.3.'], [p / 2, T`Ein Viertel der Periode geh\u00f6rt zur H-Br\u00fccke, nicht zum Halteglied.`], [Math.atan(wd * TS / 1000) * GRAD, T`$\arctan$ geh\u00f6rt zu einem LP1. Eine Totzeit dreht linear mit der Frequenz.`]],
    hinweis: T`Halten heisst: Totzeit von einer halben Abtastzeit.`, zw: T`$\frac{T_S}{2} = ${mitE(TS / 2, 'ms')}$.`, weg: [T`$\omega_D\,\frac{T_S}{2} = ${wd}\cdot ${zz(TS / 2000, 3)} = ${zz(p / GRAD)}\,\mathrm{rad}$.`, T`Mal $57.3^\circ$ gibt $${mitE(p, 'grad')}$.`], chk: {f: 'halt', TS, wd}, min: 1});
};
GEN.ab_tsmax = () => {
  const wd = pick([20, 30, 40, 50, 80, 100, 150, 200, 250, 300, 400, 440, 500, 800]);
  return zs('ab_tsmax', {u: 'ms', frage: T`Ein Regelkreis soll $\omega_D = ${wd}\,\mathrm{rad/s}$ haben. Wie gross darf die Abtastzeit nach der Mindestanforderung h\u00f6chstens sein?`,
    ok: [200 * PI / wd, T`$\omega_S \ge 10\,\omega_D$, also $T_S \le \frac{2\pi}{10\,\omega_D}$.`], falsch: [[100 / wd, T`$2\pi$ vergessen: $T_S = \frac{2\pi}{\omega_S}$, nicht $\frac{1}{\omega_S}$.`], [2000 * PI / wd, 'Der Faktor 10 fehlt.'], [100 * PI / wd, 'Das w\u00e4re ein Faktor 20.'], [1000 / wd, T`Das ist $\frac{1}{\omega_D}$, die Zeitkonstante des geschlossenen Kreises.`]],
    hinweis: T`Mindestens zehnmal so schnell abtasten wie die Durchtrittsfrequenz.`, zw: T`$\omega_S \ge ${mitE(10 * wd, 'rads', 4)}$.`, weg: [T`$\omega_S \ge 10\cdot ${wd} = ${mitE(10 * wd, 'rads', 4)}$.`, T`$T_S \le \frac{2\pi}{${zz(10 * wd, 4)}} = ${mitE(200 * PI / wd, 'ms')}$.`, T`An dieser Grenze kostet das Halten schon $18^\circ$.`], chk: {f: 'tsmax', wd}, min: 1});
};
GEN.ab_alias = () => {
  const fs = pick([1, 2, 4, 5, 8, 10]), n = pick([1, 1, 2, 3]), d = pick([0.05, 0.08, 0.1, 0.15, 0.2, 0.3, 0.4]) * fs, v = pick([-1, 1]), fx = +(n * fs + v * d).toFixed(4);
  return zs('ab_alias', {u: 'Hz', st: 4, frage: T`Abgetastet wird mit $f_S = ${fs}\,\mathrm{kHz}$. Im Signal steckt eine St\u00f6rung bei $${zz(fx, 5)}\,\mathrm{kHz}$, ein Filter fehlt. Welche Frequenz sieht der Regler?`,
    ok: [d * 1000, T`Abstand zum n\u00e4chsten Vielfachen von $f_S$: $\lvert f_x - n f_S\rvert$.`],
    falsch: [[fx * 1000, T`\u00dcber $\frac{f_S}{2}$ sieht der Regler nie die echte Frequenz.`], [(fs - d) * 1000, T`Das ist der Abstand zum \u00fcbern\u00e4chsten Vielfachen. Sichtbar ist, was unter $\frac{f_S}{2}$ liegt.`], [Math.abs(fs / 2 - d) * 1000, T`Gespiegelt wird an $n f_S$, nicht der Abstand zu $\frac{f_S}{2}$.`], [fs * 500, T`$\frac{f_S}{2}$ ist die Grenze nach Shannon, nicht das Ergebnis.`], n > 1 && [(fx - fs) * 1000, T`Das n\u00e4chste Vielfache ist hier $${n}\cdot f_S$, nicht $f_S$.`]],
    hinweis: T`Suche das Vielfache von $f_S$, das am n\u00e4chsten bei der St\u00f6rung liegt.`, zw: T`N\u00e4chstes Vielfaches: $${n}\cdot ${fs}\,\mathrm{kHz} = ${zz(n * fs)}\,\mathrm{kHz}$.`, weg: [T`$\lvert ${zz(fx, 5)} - ${zz(n * fs)}\rvert\,\mathrm{kHz} = ${mitE(d * 1000, 'Hz', 4)}$.`, T`Das liegt unter $\frac{f_S}{2} = ${zz(fs * 500, 4)}\,\mathrm{Hz}$. Der Regler h\u00e4lt es f\u00fcr echt und regelt darauf.`], chk: {f: 'alias', fs, fx}, min: 2});
};
GEN.ab_filter = () => {
  const fs = pick([1, 2, 4, 5, 8, 10, 16, 20]), A = pick([3, 5, 8, 10, 20]), w = PI * fs;
  return zs('ab_filter', {u: 'us', frage: T`Abtastung mit $f_S = ${fs}\,\mathrm{kHz}$. Ein LP1 vor dem AD-Wandler soll bei $\frac{f_S}{2}$ um den Faktor ${A} d\u00e4mpfen. Welche Zeitkonstante $T_{AA}$?`,
    ok: [Math.sqrt(A * A - 1) / w * 1000, T`$T_{AA} = \frac{\sqrt{A^2 - 1}}{\omega_{St}}$ mit $\omega_{St} = \pi f_S$.`], falsch: [[1000 / w, T`$T = \frac{1}{\omega_{St}}$ d\u00e4mpft dort nur um $\sqrt2$.`], [Math.sqrt(A * A - 1) / (2 * w) * 1000, T`Mit $f_S$ statt mit $\frac{f_S}{2}$ gerechnet.`], [(A * A - 1) / w * 1000, 'Die Wurzel fehlt.'], [Math.sqrt(A * A - 1) / (fs / 2) * 1000, T`Mit $f$ statt mit $\omega = 2\pi f$ gerechnet.`]],
    hinweis: T`Aus $\sqrt{1 + (\omega T)^2} = A$ nach $T$ aufl\u00f6sen.`, zw: T`$\omega_{St} = 2\pi\cdot ${zz(fs / 2)}\,\mathrm{kHz} = ${mitE(w * 1000, 'rads', 4)}$.`, weg: [T`$\omega_{St} = 2\pi\cdot \frac{f_S}{2} = ${mitE(w * 1000, 'rads', 4)}$.`, T`$T_{AA} = \frac{\sqrt{${A}^2 - 1}}{${zz(w * 1000, 4)}} = ${mitE(Math.sqrt(A * A - 1) / w * 1000, 'us')}$.`, 'Das Filter geh\u00f6rt in den offenen Kreis, es kostet Phase.'], chk: {f: 'aa', fs, A}, min: 2});
};
GEN.ab_reserve = () => {
  const TS = pick([0.1, 0.2, 0.25, 0.4, 0.5, 1]), wd = pick([200, 300, 400, 440, 500, 600, 800]), p0 = pick([55, 60, 65, 70]), p = wd * TS / 1000 * GRAD;
  if (p < 5 || p > 40) return null;
  return zs('ab_reserve', {u: 'grad', frage: T`Ein kontinuierlich ausgelegter Kreis hat $\varphi_R = ${p0}^\circ$ bei $\omega_D = ${wd}\,\mathrm{rad/s}$. Er l\u00e4uft neu auf einem Prozessor mit $T_S = ${TS}\,\mathrm{ms}$, der einen Takt zum Rechnen braucht. $k_P$ bleibt. Welche Phasenreserve ist \u00fcbrig?`,
    ok: [p0 - p, T`Mit Rechenzeit gilt $t_d = T_S$, der Verlust ist $\omega_D T_S\cdot 57.3^\circ$.`], falsch: [[p0 - p / 2, T`Nur das Halten gez\u00e4hlt ($\frac{T_S}{2}$). Mit Rechenzeit ist es ein ganzer Takt.`], [p, 'Das ist der Verlust, nicht der Rest.'], [p0 - p / GRAD, 'Der Verlust ist im Bogenmass stehen geblieben.'], [p0 + p, 'Totzeit kostet Phase, sie bringt keine.']],
    hinweis: T`Totzeit \u00e4ndert den Betrag nicht, $\omega_D$ bleibt also gleich. Wie gross ist $t_d$ mit Rechenzeit?`, zw: T`$\omega_D t_d = ${wd}\cdot ${zz(TS / 1000)} = ${zz(p / GRAD)}\,\mathrm{rad}$.`, weg: [T`$t_d = T_S = ${TS}\,\mathrm{ms}$ (halten und rechnen).`, T`Verlust $${zz(p / GRAD)}\cdot 57.3^\circ = ${mitE(p, 'grad')}$.`, T`Es bleiben $${p0}^\circ - ${mitE(p, 'grad')} = ${mitE(p0 - p, 'grad')}$.`], chk: {f: 'reserve', td: TS, wd, p0}, min: 2});
};

// ---------- Zeitdiskreter PI und Pol in der z-Ebene ----------
GEN.dp_gain = () => {
  const TS = pick([0.1, 0.2, 0.25, 0.5, 1, 2, 4, 5]), TN = pick([5, 8, 10, 15, 20, 25, 40, 50, 75]), g = TS / (2 * TN);
  if (g < 0.002 || g > 0.25) return null;
  return zs('dp_gain', {st: 3, frage: T`Ein PI-Regler hat $T_N = ${TN}\,\mathrm{ms}$ und l\u00e4uft als Trapez-PI mit $T_S = ${TS}\,\mathrm{ms}$. Mit welchem Faktor (neben $k_P$) wird die Summe $e_k + e_{k-1}$ aufaddiert?`,
    ok: [g, T`$\frac{T_S}{2T_N}$: Breite $T_S$, mittlere H\u00f6he $\frac{e_k + e_{k-1}}{2}$.`], falsch: [[2 * g, T`$\frac{T_S}{T_N}$ geh\u00f6rt zu Euler. Beim Trapez werden zwei Werte addiert, darum die 2 im Nenner.`], [4 * g, 'Die 2 steht im Nenner, nicht im Z\u00e4hler.'], [1 / g, 'Kehrwert.'], [TS * TN / 2, T`$T_N$ steht im Nenner: Ein grosses $T_N$ heisst langsamer I-Anteil.`]],
    hinweis: T`Fl\u00e4che eines Trapezes: Breite mal mittlere H\u00f6he. Dann noch durch $T_N$.`, zw: T`Fl\u00e4che $= T_S\cdot\frac{e_k + e_{k-1}}{2}$.`, weg: [T`$u_{I,k} = u_{I,k-1} + k_P\,\frac{T_S}{2T_N}\,(e_k + e_{k-1})$.`, T`$\frac{T_S}{2T_N} = \frac{${TS}}{2\cdot ${TN}} = ${zz(g)}$.`], chk: {f: 'gain', TS, TN}, min: 1});
};
GEN.dp_art = () => {
  const k = pick(['glatt', 'springt', 'takt', 'instabil']), z = k === 'glatt' ? pick([0.2, 0.35, 0.5, 0.7, 0.9]) : k === 'springt' ? pick([-0.2, -0.4, -0.6, -0.8]) : k === 'takt' ? 0 : pick([-1.2, -1.5, 1.1, 1.3]);
  const SATZ = {glatt: ['Er n\u00e4hert sich ohne \u00dcberschwingen dem Endwert', T`Verlangt $0 < z < 1$: Der Fehler wird jeden Takt kleiner und beh\u00e4lt das Vorzeichen.`], springt: ['Er springt bei jedem Takt \u00fcber den Sollwert, wird aber ruhig', T`Verlangt $-1 < z < 0$: Der Fehler wechselt jeden Takt das Vorzeichen und wird kleiner.`],
    takt: ['Er ist nach einem Takt am Ziel', T`Verlangt $z = 0$: Der Fehler ist nach einem Takt weg.`], instabil: ['Er ist instabil', T`Verlangt $\lvert z\rvert > 1$: Der Fehler w\u00e4chst mit jedem Takt.`]};
  return ws('dp_art', {frage: T`Ein diskreter Regelkreis hat einen einzigen Pol bei $z = ${z}$. Was macht er nach einem Sollwertsprung?`,
    ok: [k, SATZ[k][0], T`Der Fehler wird jeden Takt mit $z = ${z}$ multipliziert.`], falsch: Object.keys(SATZ).filter(x => x !== k).map(x => [x, ...SATZ[x]]),
    hinweis: T`Der Fehler nach $k$ Takten ist $z^k$ mal der Fehler am Anfang.`, zw: T`$z^1, z^2, z^3$: $${[1, 2, 3].map(i => zz(z ** i, 3)).join(',\\ ')}$.`, weg: [T`$e_k = z^k\,e_0$ mit $z = ${z}$.`, SATZ[k][1]], chk: {f: 'art', z}, min: 1});
};
GEN.dp_takt = () => {
  const kP = pick([1, 2, 4, 5]), TS = pick([1, 2, 4]), TN = pick([10, 20, 40]), e0 = 1, e1 = pick([0.8, 0.6, 0.5, 0.4]), g = kP * TS / (2 * TN);
  if (g < 0.04) return null;
  const u0 = g * e0, u1 = u0 + g * (e1 + e0), u = kP * e1 + u1;
  return zs('dp_takt', {st: 4, frage: T`Trapez-PI mit $k_P = ${kP}$, $T_N = ${TN}\,\mathrm{ms}$, $T_S = ${TS}\,\mathrm{ms}$. Der Speicher ist leer, vorher war $e = 0$. Es kommen $e_0 = 1$ und $e_1 = ${e1}$. Wie gross ist $u_1$?`,
    ok: [u, T`$u_1 = k_P e_1 + u_{I,1}$, der Speicher sammelt beide Takte.`], falsch: [[kP * e1, 'Nur der P-Anteil, der Speicher fehlt.'], [kP * e1 + g * (e1 + e0), T`Der Speicher aus dem Takt 0 fehlt: $u_{I,1} = u_{I,0} + \dots$`], [kP * e1 + 2 * g * (e0 + e1), T`Das ist Euler r\u00fcckw\u00e4rts mit $\frac{T_S}{T_N}$.`], [kP * e0 + u1, T`Der P-Anteil nimmt den neuen Wert $e_1$, nicht $e_0$.`], [u1, 'Das ist nur der I-Anteil.']],
    hinweis: T`Zuerst den Faktor $k_P\frac{T_S}{2T_N}$, dann Takt f\u00fcr Takt den Speicher.`, zw: T`$k_P\frac{T_S}{2T_N} = ${zz(g)}$, $u_{I,0} = ${zz(u0)}$.`, weg: [T`Faktor $k_P\frac{T_S}{2T_N} = ${zz(g)}$.`, T`$u_{I,0} = ${zz(g)}\cdot(1 + 0) = ${zz(u0)}$.`, T`$u_{I,1} = ${zz(u0)} + ${zz(g)}\cdot(${e1} + 1) = ${zz(u1, 4)}$.`, T`$u_1 = ${kP}\cdot ${e1} + ${zz(u1, 4)} = ${zz(u, 4)}$.`], chk: {f: 'takt', kP, TS, TN, e1}, min: 3});
};
function polZ(K, TS, kP, frage) {
  const x = kP * K * TS / 1000;
  return zs('dp_pol', {st: 3, frage, ok: [1 - x, T`Das Halteglied macht aus $\frac{K}{s}$ genau $\frac{K T_S}{z - 1}$, geschlossen $z = 1 - k_P K T_S$.`],
    falsch: [[1 + x, 'Vorzeichen: Die R\u00fcckf\u00fchrung zieht ab.'], [x, T`$k_P K T_S$ ist der Weg vom Pol bis zur Eins.`], [Math.exp(-x), T`$e^{-k_P K T_S}$ w\u00e4re der Pol, wenn der Kreis kontinuierlich geregelt und nur abgetastet w\u00fcrde.`], [x - 1, 'Vorzeichen verdreht.']],
    hinweis: T`In einem Takt wandert der Ausgang um $K\,T_S\,u$. Mit $u = k_P\,e$: Wie viel vom Fehler bleibt?`, zw: T`$k_P K T_S = ${zz(kP)}\cdot ${zz(K)}\cdot ${zz(TS / 1000)} = ${zz(x)}$.`, weg: [T`$z = 1 - k_P K T_S = 1 - ${zz(x)} = ${zz(1 - x)}$.`, Math.abs(1 - x) < 1 ? T`$\lvert z\rvert < 1$, der Kreis ist stabil${1 - x < 0 ? ', springt aber bei jedem Takt \u00fcber den Sollwert' : ''}.` : T`$\lvert z\rvert > 1$, der Kreis ist instabil.`], chk: {f: 'pol', K, TS, kP}, min: 2});
}
GEN.dp_pol = () => {
  const K = pick([2, 4, 5, 10, 20, 50, 100]), TS = pick([1, 2, 4, 5, 10, 20]), x = pick([0.2, 0.3, 0.4, 0.6, 0.7, 1.4, 1.6, 2.4]), kP = +(x * 1000 / (K * TS)).toPrecision(3);
  if (kP > 500) return null;
  return polZ(K, TS, kP, T`Strecke $\frac{${K}}{s}$ mit Halteglied, $T_S = ${TS}\,\mathrm{ms}$ und P-Regler $k_P = ${zz(kP)}$. Wo liegt der Pol des geschlossenen Kreises?`);
};
function grenzeZ(K, TS, frage) {
  const g = 2000 / (K * TS);
  return zs('dp_grenze', {st: 3, frage, ok: [g, T`Bei $k_P K T_S = 2$ liegt der Pol auf $z = -1$.`],
    falsch: [['inf', 'Kontinuierlich stimmt das: Ein Integrator mit P-Regler bleibt immer stabil. Das Abtasten setzt eine Grenze.', 'Es gibt keine Grenze'], [g / 2, T`Dort liegt der Pol auf $z = 0$: nach einem Takt am Ziel, noch lange stabil.`], [2 / K, T`$T_S$ vergessen.`], [2 * g, T`$z = -3$ liegt weit ausserhalb des Einheitskreises.`]],
    hinweis: T`$z = 1 - k_P K T_S$ muss im Einheitskreis bleiben. Auf welcher Seite tritt der Pol aus?`, zw: T`Grenze: $1 - k_P K T_S = -1$.`, weg: [T`$k_P K T_S = 2$.`, T`$k_P = \frac{2}{${zz(K)}\cdot ${zz(TS / 1000)}} = ${zz(g)}$.`, T`Doppelte Abtastzeit heisst halbe Grenze.`], chk: {f: 'grenze', K, TS}, min: 2});
}
GEN.dp_grenze = () => { const K = pick([2, 4, 5, 8, 10, 20, 25, 50]), TS = pick([1, 2, 4, 5, 10, 20]); return grenzeZ(K, TS, T`Strecke $\frac{${K}}{s}$ mit Halteglied und $T_S = ${TS}\,\mathrm{ms}$. Ab welchem $k_P$ ist der Kreis mit P-Regler instabil?`); };
GEN.dp_wunsch = () => {
  const K = pick([2, 4, 5, 10, 20, 25, 50]), TS = pick([1, 2, 4, 5, 10, 20]), z0 = pick([0, 0.2, 0.3, 0.5, 0.6, 0.8]), k = (1 - z0) * 1000 / (K * TS);
  return zs('dp_wunsch', {st: 3, frage: T`Strecke $\frac{${K}}{s}$ mit Halteglied, $T_S = ${TS}\,\mathrm{ms}$, P-Regler. Welches $k_P$ legt den Pol auf $z = ${z0}$?`,
    ok: [k, T`$k_P = \frac{1 - z}{K T_S}$.`], falsch: [[(1 + z0) * 1000 / (K * TS), T`Vorzeichen: $z = 1 - k_P K T_S$ nach $k_P$ aufl\u00f6sen.`], z0 && [z0 * 1000 / (K * TS), T`$z = k_P K T_S$ gesetzt, die 1 fehlt.`], [(1 - z0) / K, T`$T_S$ vergessen.`], [2000 / (K * TS), T`Das ist die Stabilit\u00e4tsgrenze $z = -1$.`], [k / 2, 'Halb so gross: Der Pol liegt dann n\u00e4her bei 1.']],
    hinweis: T`$z = 1 - k_P K T_S$.`, zw: T`$k_P K T_S = 1 - ${z0} = ${zz(1 - z0)}$, $K T_S = ${zz(K * TS / 1000)}$.`, weg: [T`$k_P = \frac{1 - z}{K T_S} = \frac{${zz(1 - z0)}}{${zz(K * TS / 1000)}} = ${zz(k)}$.`, z0 ? T`Bei $z = 0$ w\u00e4re der Kreis nach einem Takt am Ziel.` : 'Der Kreis ist nach einem Takt am Ziel, das Stellglied muss daf\u00fcr kr\u00e4ftig sein.'], chk: {f: 'wunschz', K, TS, z0}, min: 2});
};
GEN.dp_takthalb = () => {
  const halb = zufall() < 0.5;
  return ws('dp_takthalb', {frage: T`Du ${halb ? 'halbierst' : 'verdoppelst'} die Abtastzeit im Code und l\u00e4sst den Faktor $\frac{T_S}{2T_N}$ des Trapez-PI stehen. Was passiert mit dem I-Anteil?`,
    ok: [halb ? 'schneller' : 'langsamer', halb ? T`Er l\u00e4uft doppelt so schnell, wie mit halbem $T_N$` : T`Er l\u00e4uft halb so schnell, wie mit doppeltem $T_N$`, halb ? 'Der Speicher bekommt doppelt so oft denselben Zuwachs.' : 'Der Speicher bekommt nur noch halb so oft denselben Zuwachs.'],
    falsch: [[halb ? 'langsamer' : 'schneller', halb ? T`Er l\u00e4uft halb so schnell, wie mit doppeltem $T_N$` : T`Er l\u00e4uft doppelt so schnell, wie mit halbem $T_N$`, 'Falsche Richtung: Z\u00e4hl die Zuw\u00e4chse pro Sekunde.'], ['gleich', T`Nichts, $T_N$ ist eine Zeit in ms`, T`Im Code steht nur der Faktor. Wie oft er pro Sekunde wirkt, h\u00e4ngt von $T_S$ ab.`], ['p', T`Nur $k_P$ \u00e4ndert sich`, T`Der P-Anteil $k_P\,e_k$ enth\u00e4lt $T_S$ gar nicht.`]],
    hinweis: 'Wie oft pro Sekunde kommt der gleiche Zuwachs in den Speicher?', zw: T`Zuw\u00e4chse pro Sekunde: $\frac{1}{T_S}$, also ${halb ? 'doppelt' : 'halb'} so viele.`, weg: [T`Der Zuwachs pro Takt bleibt, die Zahl der Takte pro Sekunde ${halb ? 'verdoppelt' : 'halbiert'} sich.`, halb ? 'Der Kreis verliert Phasenreserve. Den Faktor immer mit anpassen.' : 'Der Sollwert wird langsamer erreicht. Den Faktor immer mit anpassen.'], chk: {f: 'wort', w: halb ? 'schneller' : 'langsamer'}, min: 1});
};

// ---------- Totzeit ----------
GEN.to_band = () => {
  const v = pick([0.2, 0.25, 0.4, 0.5, 0.8, 1.2, 1.5, 2.5]), td = pick([0.5, 1.5, 2, 3, 4, 5, 6]), s = +(v * td).toFixed(3);
  return zs('to_band', {u: 's', frage: T`Ein F\u00f6rderband l\u00e4uft mit $${v}\,\mathrm{m/s}$, der Sensor sitzt $${zz(s, 4)}\,\mathrm{m}$ hinter dem Dosierer. Wie gross ist die Totzeit?`,
    ok: [td, T`$t_d = \frac{\text{Weg}}{\text{Geschwindigkeit}}$.`], falsch: [[v / s, 'Kehrwert.'], [v * s, 'Multipliziert statt geteilt.'], [td / 2, T`Die H\u00e4lfte geh\u00f6rt zum Halteglied ($\frac{T_S}{2}$), nicht zum Transport.`], [td * 2, 'Doppelt so lang: Das Material f\u00e4hrt nur einmal hin.']],
    hinweis: 'Wie lange ist das Material unterwegs, bis der Sensor es sieht?', zw: T`$t_d = \frac{s}{v}$.`, weg: [T`$t_d = \frac{${zz(s, 4)}\,\mathrm{m}}{${v}\,\mathrm{m/s}} = ${mitE(td, 's')}$.`], chk: {f: 'band', v, s}, min: 1});
};
GEN.to_phase = () => {
  const w = pick([100, 200, 300, 400, 440, 500, 800]), td = pick([0.25, 0.5, 0.8, 1, 1.5, 2]), p = w * td / 1000 * GRAD;
  if (p < 4 || p > 70) return null;
  return zs('to_phase', {u: 'grad', frage: T`Wie viel Phase kostet eine Totzeit von $${td}\,\mathrm{ms}$ bei $\omega = ${w}\,\mathrm{rad/s}$?`,
    ok: [p, T`$\omega t_d$ im Bogenmass, mal $57.3^\circ$.`], falsch: [[p / GRAD, 'Im Bogenmass stehen geblieben.'], [Math.atan(w * td / 1000) * GRAD, T`$\arctan(\omega t_d)$ geh\u00f6rt zu einem LP1.`], [p / 2, T`$\frac{t_d}{2}$ ist das $T$ im Allpass, nicht die Totzeit.`], [2 * p, 'Doppelt gez\u00e4hlt.']],
    hinweis: T`$e^{-j\omega t_d}$ hat den Betrag 1 und den Winkel $-\omega t_d$.`, zw: T`$\omega t_d = ${w}\cdot ${zz(td / 1000)} = ${zz(p / GRAD)}\,\mathrm{rad}$.`, weg: [T`$\omega t_d = ${zz(p / GRAD)}\,\mathrm{rad}$.`, T`$${zz(p / GRAD)}\cdot 57.3^\circ = ${mitE(p, 'grad')}$, der Betrag bleibt 1.`], chk: {f: 'phase', w, td}, min: 1});
};
GEN.to_faust = () => {
  const td = pick([0.5, 0.8, 1, 2, 4, 5, 10, 20, 50, 100, 200]);
  return zs('to_faust', {u: 'rads', frage: T`Eine Strecke hat die Totzeit $t_d = ${td}\,\mathrm{ms}$. Wie schnell darf der Kreis nach der Faustregel h\u00f6chstens werden ($\omega_D$)?`,
    ok: [500 / td, T`$\omega_D t_d \le 0.5$, das sind rund $29^\circ$.`], falsch: [[1000 / td, T`$\omega_D t_d = 1$ kostet schon $57^\circ$.`], [500 * PI / td, T`Bei $\omega t_d = \frac\pi2$ kostet die Totzeit $90^\circ$.`], [50 / td, 'Eine Zehnerpotenz zu vorsichtig.'], [0.5 * td, 'Multipliziert statt geteilt.']],
    hinweis: T`Wie gross darf $\omega_D t_d$ h\u00f6chstens sein?`, zw: T`$\omega_D \le \frac{0.5}{t_d}$.`, weg: [T`$\omega_D \le \frac{0.5}{${zz(td / 1000)}\,\mathrm{s}} = ${mitE(500 / td, 'rads')}$.`, T`Kosten: $0.5\cdot 57.3^\circ = 29^\circ$, ziemlich genau das, was bei $60^\circ$ Reserve neben einem Integrator \u00fcbrig ist.`], chk: {f: 'faust', td}, min: 1});
};
GEN.to_reserve = () => {
  const td = pick([0.3, 0.4, 0.5, 0.8, 1, 1.2]), wd = pick([200, 300, 400, 440, 500, 600]), p0 = pick([55, 60, 65, 70]), p = wd * td / 1000 * GRAD;
  if (p < 6 || p > 42) return null;
  return zs('to_reserve', {u: 'grad', frage: T`Ein Kreis hat ohne Totzeit $\varphi_R = ${p0}^\circ$ bei $\omega_D = ${wd}\,\mathrm{rad/s}$. Neu kommt eine Totzeit von $${td}\,\mathrm{ms}$ dazu, $k_P$ bleibt. Welche Phasenreserve ist \u00fcbrig?`,
    ok: [p0 - p, T`$\omega_D$ bleibt, weil sich der Betrag nicht \u00e4ndert. Verlust $\omega_D t_d\cdot 57.3^\circ$.`], falsch: [[p, 'Das ist der Verlust, nicht der Rest.'], [p0 - p / GRAD, 'Verlust im Bogenmass abgezogen.'], [p0 - p / 2, 'Nur die halbe Totzeit gerechnet.'], [p0, 'Der Betrag bleibt gleich, die Phase nicht.']],
    hinweis: T`\u00c4ndert eine Totzeit den Betrag? Was heisst das f\u00fcr $\omega_D$?`, zw: T`$\omega_D t_d = ${zz(p / GRAD)}\,\mathrm{rad} = ${mitE(p, 'grad')}$.`, weg: [T`Verlust $${wd}\cdot ${zz(td / 1000)}\cdot 57.3^\circ = ${mitE(p, 'grad')}$.`, T`$\varphi_R = ${p0}^\circ - ${mitE(p, 'grad')} = ${mitE(p0 - p, 'grad')}$.${p0 - p < 59 ? T` F\u00fcr $60^\circ$ m\u00fcsste $k_P$ kleiner werden, $T_N$ bleibt.` : ''}`], chk: {f: 'reserve', td, wd, p0}, min: 2});
};
function kpTot(K, td, frage) {
  const w = PI / 6 / td;
  return zs('to_kp', {st: 3, frage, ok: [w / K, T`Die Totzeit darf $30^\circ$ kosten: $\omega_D = \frac{\pi}{6\,t_d}$, dann $k_P = \frac{\omega_D}{K}$.`],
    falsch: [[2 * w / K, T`Die Totzeit darf $30^\circ$ kosten, nicht $60^\circ$. Der Integrator braucht schon $90^\circ$.`], [3 * w / K, T`Das ist die Stabilit\u00e4tsgrenze: $90^\circ$ von der Totzeit, $90^\circ$ vom Integrator.`], [w, T`Das ist $\omega_D$. Noch durch $K$ teilen.`], [w * K, T`Mit $K$ multipliziert statt geteilt.`]],
    hinweis: T`Phase bei $\omega_D$: Integrator $-90^\circ$, Totzeit $-\omega_D t_d$. Zusammen sollen es $-120^\circ$ sein.`, zw: T`$\omega_D t_d = \frac{\pi}{6}$, also $\omega_D = ${mitE(w, 'rads')}$.`, weg: [T`$\omega_D = \frac{\pi/6}{${zz(td)}\,\mathrm{s}} = ${mitE(w, 'rads')}$.`, T`Betrag 1 bei $\omega_D$: $\frac{k_P K}{\omega_D} = 1$, also $k_P = \frac{${zz(w)}}{${zz(K)}} = ${zz(w / K)}$.`], chk: {f: 'totkp', K, td}, min: 3});
}
GEN.to_kp = () => { const K = pick([0.5, 2, 4, 5, 8, 10, 20]), td = pick([0.02, 0.05, 0.1, 0.2, 0.5, 2]); return kpTot(K, td, T`Strecke $\frac{${K}}{s}\,e^{-s\cdot ${zz(td)}\,\mathrm{s}}$ mit P-Regler. Welches $k_P$ gibt $\varphi_R = 60^\circ$?`); };
GEN.to_grenze = () => {
  const K = pick([0.5, 2, 4, 5, 8, 10, 20]), td = pick([0.02, 0.05, 0.1, 0.2, 0.5, 2]), g = PI / 2 / td / K;
  return zs('to_grenze', {st: 3, frage: T`Strecke $\frac{${K}}{s}\,e^{-s\cdot ${zz(td)}\,\mathrm{s}}$ mit P-Regler. Ab welchem $k_P$ ist der Kreis instabil?`,
    ok: [g, T`$-180^\circ$ bei $\omega_\pi t_d = \frac\pi2$, dort muss der Betrag unter 1 sein.`], falsch: [['inf', 'Das gilt ohne Totzeit: Die Phase bliebe bei $-90^\\circ$.', 'Es gibt keine Grenze'], [2 * g, T`Der Integrator bringt schon $90^\circ$, der Totzeit bleiben $90^\circ$, nicht $180^\circ$.`], [g / 3, T`Das gibt $60^\circ$ Phasenreserve.`], [g * K, T`Das ist $\omega_\pi$. Noch durch $K$ teilen.`]],
    hinweis: T`Bei welcher Frequenz erreicht die Phase $-180^\circ$?`, zw: T`$\omega_\pi = \frac{\pi}{2\,t_d} = ${mitE(PI / 2 / td, 'rads')}$.`, weg: [T`$90^\circ + \omega_\pi t_d = 180^\circ$, also $\omega_\pi = \frac{\pi/2}{${zz(td)}} = ${mitE(PI / 2 / td, 'rads')}$.`, T`$\frac{k_P K}{\omega_\pi} = 1$, also $k_P = ${zz(g)}$. Gegen\u00fcber $\varphi_R = 60^\circ$ ist das der Faktor 3.`], chk: {f: 'totgrenze', K, td}, min: 2});
};
GEN.to_allpass = () => {
  const td = pick([0.5, 1, 2, 4, 5, 10]), ph = pick([75, 90, 100, 120]), x = ph / GRAD, Tm = td / x * Math.tan(x / 2);
  return zs('to_allpass', {u: 'ms', frage: T`Eine Totzeit von $${td}\,\mathrm{ms}$ soll als Allpass $\frac{1 - sT}{1 + sT}$ genau beim Winkel $\phi = ${ph}^\circ$ stimmen. Welches $T$?`,
    ok: [Tm, T`$T = \frac{t_d}{\phi}\tan\frac{\phi}{2}$ mit $\phi$ in rad.`], falsch: [[td / 2, T`Das ist Pad\u00e9: gut bis etwa $45^\circ$, bei $${ph}^\circ$ schon ${zz(ph - 2 * Math.atan(x / 2) * GRAD, 2)}\u00b0 daneben.`], [td / ph * Math.tan(x / 2), T`$\phi$ in Grad eingesetzt. Vor der Klammer braucht es rad.`], [td / x * Math.tan(x / 2) * 2, 'Ein Faktor 2 zu viel.'], [td / x * Math.sin(x / 2), T`$\sin$ statt $\tan$.`], [td, T`$T$ ist rund die halbe Totzeit: Z\u00e4hler und Nenner drehen beide.`]],
    hinweis: T`Der Allpass dreht $2\arctan(\omega T)$. Das soll bei $\omega t_d = \phi$ gerade $\phi$ sein.`, zw: T`$\phi = ${zz(x)}\,\mathrm{rad}$, $\tan\frac{\phi}{2} = ${zz(Math.tan(x / 2))}$.`, weg: [T`$2\arctan(\omega T) = \phi$, also $\omega T = \tan\frac{\phi}{2}$ und $\omega = \frac{\phi}{t_d}$.`, T`$T = \frac{${td}\,\mathrm{ms}}{${zz(x)}}\cdot ${zz(Math.tan(x / 2))} = ${mitE(Tm, 'ms')}$. Pad\u00e9 n\u00e4hme $${mitE(td / 2, 'ms')}$.`], chk: {f: 'allpass', td, ph}, min: 3});
};

// ---------- Vorsteuerung ----------
const spannung = () => { const U0 = pick([48, 100, 200, 350, 400, 560, 600]), p = pick([-0.25, -0.2, -0.15, -0.1, 0.1, 0.15, 0.2]); return {U0, U1: Math.round(U0 * (1 + p)), m0: pick([0.3, 0.4, 0.45, 0.5, 0.6, 0.7])}; };
GEN.vo_ohne = () => {
  const {U0, U1, m0} = spannung(), d = U1 - U0;
  return zs('vo_ohne', {u: 'V', frage: T`Eine H-Br\u00fccke l\u00e4uft mit $m_0 = ${m0}$ an $U_d = ${U0}\,\mathrm{V}$. $U_d$ springt auf $${U1}\,\mathrm{V}$, es gibt keine Vorsteuerung. Um wie viel \u00e4ndert sich $U_A$ im ersten Moment?`,
    ok: [m0 * d, T`$\Delta U_A = m_0\,\Delta U_d$, der Regler hat noch nichts gemerkt.`], falsch: [[d, T`Nur der Anteil $m_0$ von $U_d$ liegt am Motor.`], [-m0 * d, T`Vorzeichen: ${d < 0 ? 'Weniger' : 'Mehr'} $U_d$ gibt ${d < 0 ? 'weniger' : 'mehr'} $U_A$.`], [d / m0, T`Durch $m_0$ geteilt statt multipliziert.`], [(1 - m0) * d, T`Der Anteil am Motor ist $m_0$, nicht $1 - m_0$.`]],
    hinweis: T`$U_A = m\,U_d$, und $m$ bleibt im ersten Moment stehen.`, zw: T`$\Delta U_d = ${zz(d, 4)}\,\mathrm{V}$.`, weg: [T`$\Delta U_A = m_0\,\Delta U_d = ${m0}\cdot(${zz(d, 4)}\,\mathrm{V}) = ${mitE(m0 * d, 'V')}$.`, 'Der Strom weicht ab, und erst dieser Fehler bringt den PI-Regler zum Arbeiten.'], chk: {f: 'ohne', U0, U1, m0}, min: 1});
};
function vorDm(U0, U1, m0, frage) {
  const d = U1 - U0;
  return zs('vo_dm', {st: 3, frage, ok: [-m0 * d / U0, T`$\Delta m = -\frac{m_0}{U_{d,0}}\,\Delta U_d$.`],
    falsch: [[m0 * d / U0, T`Vorzeichen: ${d < 0 ? 'Sinkt' : 'Steigt'} $U_d$, muss $m$ ${d < 0 ? 'steigen' : 'sinken'}, damit $U_A$ bleibt.`], [-d / U0, T`$m_0$ fehlt: Ausgeglichen wird der Anteil am Motor.`], [-m0 * d / U1, T`Das ist der genaue Wert $m_0\left(\frac{U_{d,0}}{U_d} - 1\right)$. Die lineare Vorsteuerung teilt durch $U_{d,0}$.`], [m0 * U0 / U1, T`Das ist das neue $m$, gefragt ist die \u00c4nderung.`]],
    hinweis: T`$U_A = m\,U_d$ linearisieren: $U_{d,0}\,\Delta m + m_0\,\Delta U_d = 0$.`, zw: T`$\Delta U_d = ${zz(d, 4)}\,\mathrm{V}$, $\frac{\Delta U_d}{U_{d,0}} = ${zz(d / U0)}$.`, weg: [T`$\Delta m = -\frac{${zz(m0)}}{${U0}}\cdot(${zz(d, 4)}) = ${zz(-m0 * d / U0)}$.`, Math.abs(m0 * d / U0) > 0.1 ? T`Mit der Begrenzung $\pm 0.1$ k\u00e4me davon nur $${-d > 0 ? '' : '-'}0.1$ durch.` : T`Die Begrenzung $\pm 0.1$ greift hier nicht.`], chk: {f: 'dm', U0, U1, m0}, min: 2});
}
GEN.vo_dm = () => { const {U0, U1, m0} = spannung(); return vorDm(U0, U1, m0, T`$U_d$ springt von $${U0}$ auf $${U1}\,\mathrm{V}$, der Regler steht bei $m_0 = ${m0}$. Welches $\Delta m$ gibt die lineare Vorsteuerung dazu (ohne Begrenzung)?`); };
function vorRest(U0, U1, m0, frage) {
  const d = U1 - U0, r = -m0 * d * d / U0;
  return zs('vo_rest', {u: 'V', frage, ok: [r, T`Es bleibt das weggelassene Produkt $\Delta m\,\Delta U_d$.`],
    falsch: [[0, 'Die lineare Vorsteuerung ist nur f\u00fcr kleine Spr\u00fcnge genau.'], [m0 * d, 'So gross w\u00e4re der Fehler ganz ohne Vorsteuerung.'], [-r, T`Vorzeichen: $\Delta m$ und $\Delta U_d$ haben immer verschiedene Vorzeichen, das Produkt ist negativ.`], [r / m0, T`$m_0$ fehlt.`]],
    hinweis: T`Rechne $U_A = (m_0 + \Delta m)\,U_d$ aus und vergleiche mit vorher. Oder: Welches Produkt fiel beim Linearisieren weg?`, zw: T`$\Delta m = ${zz(-m0 * d / U0, 4)}$, $\Delta U_d = ${zz(d, 4)}\,\mathrm{V}$.`, weg: [T`Vorher $U_A = ${zz(m0)}\cdot ${U0} = ${zz(m0 * U0, 5)}\,\mathrm{V}$.`, T`Nachher $U_A = (${zz(m0)} ${-d > 0 ? '+' : '-'} ${zz(Math.abs(m0 * d / U0), 4)})\cdot ${U1} = ${zz((m0 - m0 * d / U0) * U1, 5)}\,\mathrm{V}$.`, T`Rest $\Delta m\,\Delta U_d = ${mitE(r, 'V')}$ statt $${mitE(m0 * d, 'V')}$ ohne Vorsteuerung.`], chk: {f: 'rest', U0, U1, m0}, min: 3});
}
GEN.vo_rest = () => { const {U0, U1, m0} = spannung(); return vorRest(U0, U1, m0, T`$U_d$ springt von $${U0}$ auf $${U1}\,\mathrm{V}$, $m_0 = ${m0}$. Die lineare Vorsteuerung $\Delta m = -\frac{m_0}{U_{d,0}}\,\Delta U_d$ wirkt. Welcher Fehler in $U_A$ bleibt?`); };
GEN.vo_exakt = () => {
  const {U0, U1, m0} = spannung(), d = U1 - U0;
  return zs('vo_exakt', {st: 4, frage: T`$U_d$ springt von $${U0}$ auf $${U1}\,\mathrm{V}$, vorher war $m_0 = ${m0}$. Welcher Aussteuergrad h\u00e4lt $U_A$ genau konstant?`,
    ok: [m0 * U0 / U1, T`$m\,U_d$ muss gleich bleiben.`], falsch: [[m0 * U1 / U0, T`Verkehrt herum: ${d < 0 ? 'Bei weniger' : 'Bei mehr'} $U_d$ muss $m$ ${d < 0 ? 'steigen' : 'sinken'}.`], [m0, T`Dann \u00e4ndert sich $U_A$ mit $U_d$.`], [m0 * (U0 / U1 - 1), T`Das ist die \u00c4nderung $\Delta m$, gefragt ist das neue $m$.`], [m0 * (U0 / U1) ** 2, 'Kein Quadrat, das Produkt ist linear in beiden.']],
    hinweis: T`$m\,U_d = m_0\,U_{d,0}$.`, zw: T`$U_A = ${m0}\cdot ${U0} = ${zz(m0 * U0, 4)}\,\mathrm{V}$ soll bleiben.`, weg: [T`$m = m_0\,\frac{U_{d,0}}{U_d} = ${m0}\cdot\frac{${U0}}{${U1}} = ${zz(m0 * U0 / U1, 4)}$.`, T`Die lineare Vorsteuerung k\u00e4me auf $${zz(m0 - m0 * d / U0, 4)}$.`], chk: {f: 'exakt', U0, U1, m0}, min: 2});
};
GEN.vo_gegen = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.38, 1.5, 2]), w = pick([50, 80, 100, 120, 150, 200]), Ud = pick([200, 350, 400, 560]), m = psi * w / Ud;
  if (m > 0.85 || m < 0.1) return null;
  return zs('vo_gegen', {st: 3, frage: T`Eine Maschine mit $\Psi = ${psi}\,\mathrm{Vs}$ dreht mit $${w}\,\mathrm{rad/s}$ an $U_d = ${Ud}\,\mathrm{V}$. Welchen Aussteuergrad \u00fcbernimmt die Vorsteuerung der Gegenspannung?`,
    ok: [m, T`$\Delta m = \frac{\Psi\,\Omega}{U_d}$.`], falsch: [[psi * w, T`Das ist die Gegenspannung in Volt. Der Aussteuergrad ist sie geteilt durch $U_d$.`], [w / Ud, T`$\Psi$ fehlt.`], [1 / m, 'Kehrwert.'], [1 - m, T`Das w\u00e4re die Reserve bis $m = 1$.`]],
    hinweis: T`Welche Spannung muss die H-Br\u00fccke liefern, nur um $E$ auszugleichen?`, zw: T`$E = \Psi\,\Omega = ${mitE(psi * w, 'V')}$.`, weg: [T`$E = ${psi}\cdot ${w} = ${mitE(psi * w, 'V')}$.`, T`$\Delta m = \frac{${zz(psi * w)}}{${Ud}} = ${zz(m)}$. Der PI-Regler liefert nur noch den Rest f\u00fcr $R_A$ und $L_A$.`], chk: {f: 'gegen', psi, w, Ud}, min: 1});
};
GEN.vo_filter = () => {
  const wd = pick([40, 80, 100, 200, 300, 400, 440, 500, 800]);
  return zs('vo_filter', {u: 'ms', frage: T`Die Vorsteuerung merkt sich $U_{d,0}$ mit einem LP1. Der Stromkreis hat $\omega_D = ${wd}\,\mathrm{rad/s}$. Wie lange braucht der PI-Regler etwa, um zu \u00fcbernehmen? Das Filter muss viel langsamer sein.`,
    ok: [4000 / wd, T`Nach $\frac{4}{\omega_D}$ ist der Kreis eingeschwungen, darum $\tau_f \gg \frac{4}{\omega_D}$.`], falsch: [[1000 / wd, T`Nach $\frac{1}{\omega_D}$ sind erst 63 % ausgeregelt.`], [4 * wd / 1000, 'Multipliziert statt geteilt.'], [400 / wd, 'Eine Zehnerpotenz zu kurz.'], [2000 * PI / wd * 2, T`$2\pi$ braucht es nicht, $\omega_D$ ist schon in rad/s.`]],
    hinweis: 'Ein LP1 ist nach etwa vier Zeitkonstanten eingeschwungen.', zw: T`$\frac{1}{\omega_D} = ${mitE(1000 / wd, 'ms')}$.`, weg: [T`$\frac{4}{\omega_D} = \frac{4}{${wd}}\,\mathrm{s} = ${mitE(4000 / wd, 'ms')}$.`, T`$\tau_f$ also rund zehnmal gr\u00f6sser, etwa $${mitE(40000 / wd, 'ms', 2)}$. Sonst verschwindet $\Delta U_d$, bevor der PI-Regler \u00fcbernommen hat.`], chk: {f: 'filterzeit', wd}, min: 1});
};

// ---------- Adaptive Regelung und Linearisieren ----------
function kpUd(U0, U1, k0, frage) {
  return zs('ad_ud', {u: 'proA', frage, ok: [k0 * U0 / U1, T`$k_P\,U_d$ bleibt konstant.`],
    falsch: [[k0 * U1 / U0, T`Verkehrt herum: ${U1 < U0 ? 'Weniger' : 'Mehr'} $U_d$ heisst ${U1 < U0 ? 'weniger' : 'mehr'} Streckenverst\u00e4rkung, $k_P$ gleicht das aus.`], [k0, T`Dann \u00e4ndert sich $\omega_D$ mit $U_d$.`], [k0 * (U0 / U1) ** 2, T`$U_d$ steht nur einmal in der Strecke.`], [k0 * (1 + (U1 - U0) / U0) ** 2, 'Quadrat und Richtung stimmen nicht.']],
    hinweis: T`$U_d$ ist ein Faktor in der Strecke. Was muss mit $k_P$ passieren, damit der offene Kreis gleich bleibt?`, zw: T`$k_P\,U_d = ${zz(k0 * U0, 3)}\,\mathrm{V/A}$ bleibt.`, weg: [T`$k_P = k_{P0}\,\frac{U_{d0}}{U_d} = ${zz(k0)}\cdot\frac{${U0}}{${U1}} = ${mitE(k0 * U0 / U1, 'proA')}$.`, T`$T_N$ bleibt, denn an den Zeitkonstanten \u00e4ndert $U_d$ nichts.`], chk: {f: 'kpud', U0, U1, k0}, min: 1});
}
GEN.ad_ud = () => { const {U0} = spannung(), U1 = Math.round(U0 * pick([0.7, 0.75, 0.8, 0.85, 1.15, 1.2, 1.25])), k0 = pick([0.005, 0.008, 0.01, 0.012, 0.02, 0.025]); return kpUd(U0, U1, k0, T`Ein Stromregler ist bei $U_d = ${U0}\,\mathrm{V}$ mit $k_P = ${k0}\,\mathrm{A^{-1}}$ ausgelegt. Jetzt liegen $${U1}\,\mathrm{V}$ an. Welches $k_P$ h\u00e4lt $\omega_D$ gleich?`); };
const AD_FAELLE = [
  ['nurkp', T`$U_d$ sinkt um 20 %, betrachtet wird der Stromregler`, T`$U_d$ ist nur ein Faktor der Strecke, die Zeitkonstanten bleiben.`],
  ['nurkp', T`Das Feld wird geschw\u00e4cht, betrachtet wird der P-Drehzahlregler in der Kaskade`, T`Die Strecke $\frac{k_f\Psi}{sJ}$ verst\u00e4rkt weniger, eine Zeitkonstante hat sie nicht.`],
  ['nurtn', T`Die Wicklung wird warm, $R_A$ steigt, betrachtet wird der Stromregler`, T`$T_A = \frac{L_A}{R_A}$ sinkt. In $k_P = \frac{\omega_D T_N R_A}{U_d}$ steht $T_N R_A = L_A$, das bleibt.`],
  ['beide', T`Das Tr\u00e4gheitsmoment verdoppelt sich, betrachtet wird der Einzelkreis (3.1) mit $T_N = T_{me}$`, T`$T_{me} = \frac{R_A J}{\Psi^2}$ verdoppelt sich, und mit $T_N$ muss auch $k_P$ mit.`]];
GEN.ad_was = () => {
  const [k, fall, warum] = pick(AD_FAELLE), S = {nurkp: T`Nur $k_P$`, nurtn: T`Nur $T_N$`, beide: T`$k_P$ und $T_N$`, nichts: 'Nichts, der Regler gleicht das selbst aus'};
  const W = {nurkp: 'Nur richtig, wenn sich allein die Verst\u00e4rkung der Strecke \u00e4ndert.', nurtn: 'Nur richtig, wenn sich allein eine Zeitkonstante \u00e4ndert.', beide: 'Nur richtig, wenn sich Verst\u00e4rkung und Zeitkonstante \u00e4ndern.', nichts: 'Station\u00e4r vielleicht, aber Reserve und Tempo \u00e4ndern sich.'};
  return ws('ad_was', {frage: fall + '. Was muss eine adaptive Regelung nachf\u00fchren?', ok: [k, S[k], warum], falsch: Object.keys(S).filter(x => x !== k).map(x => [x, S[x], W[x]]),
    hinweis: '\u00c4ndert sich die Verst\u00e4rkung der Strecke, eine Zeitkonstante oder beides?', zw: k === 'nurkp' ? 'Hier \u00e4ndert sich nur die Verst\u00e4rkung der Strecke.' : k === 'nurtn' ? T`$T_A = \frac{L_A}{R_A}$, dazu $T_N R_A = L_A$.` : T`$T_{me} = \frac{R_A J}{\Psi^2}$.`,
    weg: [warum, T`Allgemein: Verst\u00e4rkung ge\u00e4ndert heisst $k_P$, Zeitkonstante ge\u00e4ndert heisst auch $T_N$ pr\u00fcfen.`], chk: {f: 'wort', w: k}, min: 1});
};
function kpFeld(kf, k0, frage) {
  return zs('ad_feld', {u: 'As', frage, ok: [k0 / kf, T`$k_P \propto \frac{1}{k_f}$, denn die Strecke ist $\frac{k_f\Psi}{sJ}$.`],
    falsch: [[k0 * kf, 'Verkehrt herum: Mit weniger Feld macht ein Ampere weniger Moment, der Regler muss mehr Strom verlangen.'], [k0, T`Dann wird $\omega_D$ um den Faktor $k_f$ kleiner.`], [k0 / kf ** 2, T`Das Quadrat geh\u00f6rt zu $T_{me}$. In der Kaskade steht $\Psi$ nur einmal in der Strecke.`], [k0 * (1 + kf), T`Es gilt $\frac{1}{k_f}$, nicht $1 + k_f$.`]],
    hinweis: T`Drehzahlstrecke in der Kaskade: $\frac{k_f\Psi}{sJ}$.`, zw: T`$k_P\,k_f$ muss gleich bleiben.`, weg: [T`$k_P = \frac{k_{P0}}{k_f} = \frac{${zz(k0)}}{${kf}} = ${mitE(k0 / kf, 'As')}$.`], chk: {f: 'kpfeld', kf, k0}, min: 1});
}
GEN.ad_feld = () => { const kf = pick([0.4, 0.5, 0.6, 0.7, 0.8]), k0 = pick([2, 4, 5, 8, 10, 20, 40]); return kpFeld(kf, k0, T`Der P-Drehzahlregler einer Kaskade hat bei vollem Feld $k_P = ${k0}\,\mathrm{A\,s}$. Das Feld wird auf $k_f = ${kf}$ geschw\u00e4cht. Welches $k_P$ h\u00e4lt $\omega_D$?`); };
GEN.ad_lin = () => {
  const k = pick([0.0005, 0.001, 0.002, 0.004, 0.005]), w0 = pick([50, 60, 80, 100, 120, 150]), s = 2 * k * w0;
  return zs('ad_lin', {u: 'Nms', frage: T`Ein L\u00fcfter braucht $M = k\,\Omega^2$ mit $k = ${k}\,\mathrm{Nm\,s^2}$. Wie gross ist die Steigung $\frac{\Delta M}{\Delta\Omega}$ im Arbeitspunkt $\Omega_0 = ${w0}\,\mathrm{rad/s}$?`,
    ok: [s, T`Ableitung $2k\,\Omega_0$.`], falsch: [[k * w0, T`$\frac{M_0}{\Omega_0}$ ist die Sehne durch den Ursprung, nicht die Tangente.`], [k * w0 * w0, T`Das ist das Moment $M_0$ im Arbeitspunkt.`], [2 * k, T`$\Omega_0$ fehlt: Die Steigung h\u00e4ngt vom Arbeitspunkt ab.`], [2 * k * w0 * w0, T`Ein $\Omega_0$ zu viel.`]],
    hinweis: T`Linearisieren heisst: Tangente im Arbeitspunkt.`, zw: T`$\frac{dM}{d\Omega} = 2k\,\Omega$.`, weg: [T`$\frac{dM}{d\Omega}\Big|_{\Omega_0} = 2k\,\Omega_0 = 2\cdot ${k}\cdot ${w0} = ${mitE(s, 'Nms')}$.`, T`$M_0 = ${mitE(k * w0 * w0, 'Nm')}$, bei $\Delta\Omega = 10\,\mathrm{rad/s}$ also rund $${mitE(10 * s, 'Nm')}$ mehr.`], chk: {f: 'lin', k, w0}, min: 1});
};
GEN.ad_prod = () => {
  const a = pick([4, 5, 6, 8, 10, 12]), b = pick([2, 3, 5, 7, 9, 15]), da = pick([0.2, 0.4, 0.5, -0.2, -0.4]), db = pick([0.1, 0.3, 0.6, -0.1, -0.3]), r = b * da + a * db;
  if (a === b || Math.abs(r) < 0.3) return null;
  return zs('ad_prod', {st: 4, frage: T`$y = x_1 x_2$ wird im Arbeitspunkt $x_{10} = ${a}$, $x_{20} = ${b}$ linearisiert. Wie gross ist $\Delta y$ f\u00fcr $\Delta x_1 = ${da}$ und $\Delta x_2 = ${db}$?`,
    ok: [r, T`$\Delta y \approx x_{20}\,\Delta x_1 + x_{10}\,\Delta x_2$.`], falsch: [[a * da + b * db, 'Arbeitspunkte vertauscht: Vor jeder \u00c4nderung steht der Wert der anderen Gr\u00f6sse.'], [da * db, 'Genau dieses kleine Produkt l\u00e4sst man beim Linearisieren weg.'], [b * da - a * db, 'Beide Anteile werden addiert.'], [(a + b) * (da + db), T`Partiell ableiten, nicht die Summen multiplizieren.`]],
    hinweis: T`$\frac{\partial y}{\partial x_1} = x_2$ und $\frac{\partial y}{\partial x_2} = x_1$, beide im Arbeitspunkt.`, zw: T`$\frac{\partial y}{\partial x_1} = ${b}$, $\frac{\partial y}{\partial x_2} = ${a}$.`, weg: [T`$\Delta y \approx ${b}\cdot(${da}) + ${a}\cdot(${db}) = ${zz(r, 4)}$.`, T`Genau w\u00e4ren es $${zz((a + da) * (b + db) - a * b, 4)}$, der Unterschied ist $\Delta x_1\Delta x_2 = ${zz(da * db)}$.`], chk: {f: 'prod', a, b, da, db}, min: 2});
};
GEN.ad_thyr = () => {
  const U = pick([200, 270, 300, 400, 513, 540]), al = pick([20, 30, 40, 45, 60, 70]), x = al / GRAD;
  return zs('ad_thyr', {u: 'Vrad', frage: T`Eine Thyristorbr\u00fccke liefert $U_d = U_{di0}\cos\alpha$ mit $U_{di0} = ${U}\,\mathrm{V}$. Wie gross ist ihre Verst\u00e4rkung $\frac{\Delta U_d}{\Delta\alpha}$ bei $\alpha = ${al}^\circ$?`,
    ok: [-U * Math.sin(x), T`Ableitung $-U_{di0}\sin\alpha$.`], falsch: [[U * Math.cos(x), T`Das ist $U_d$ im Arbeitspunkt, nicht die Ableitung.`], [U * Math.sin(x), T`Vorzeichen: Ein gr\u00f6sserer Z\u00fcndwinkel gibt weniger Spannung.`], [-U * Math.cos(x), T`Die Ableitung von $\cos$ ist $-\sin$.`], [-U, T`So gross ist sie nur bei $90^\circ$.`]],
    hinweis: T`Nach $\alpha$ ableiten und den Arbeitspunkt einsetzen.`, zw: T`$\frac{dU_d}{d\alpha} = -U_{di0}\sin\alpha$.`, weg: [T`$-${U}\cdot\sin ${al}^\circ = ${mitE(-U * Math.sin(x), 'Vrad')}$.`, T`Die Verst\u00e4rkung h\u00e4ngt vom Arbeitspunkt ab. Mit $\alpha = \arccos(x)$ vor der Br\u00fccke wird sie \u00fcberall gleich.`], chk: {f: 'thyr', U, al}, min: 2});
};
GEN.ad_beide = () => {
  const {U0} = spannung(), U1 = Math.round(U0 * pick([0.8, 0.85, 1.2])), j = pick([1.5, 2, 2.5, 3]), k0 = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]);
  return zs('ad_beide', {st: 3, frage: T`Ein einzelner Drehzahlkreis (3.1) ist bei $U_d = ${U0}\,\mathrm{V}$ und $J_0$ mit $k_P = ${k0}$ ausgelegt. Jetzt gelten $U_d = ${U1}\,\mathrm{V}$ und $J = ${j}\,J_0$. Auf welches $k_P$ f\u00fchrt die adaptive Regelung nach?`,
    ok: [k0 * U0 / U1 * j, T`$k_P = k_{P0}\,\frac{U_{d0}}{U_d}\cdot\frac{J}{J_0}$.`], falsch: [[k0 * U1 / U0 * j, T`$U_d$ geh\u00f6rt in den Nenner.`], [k0 * U0 / U1 / j, T`Mehr Tr\u00e4gheit braucht mehr Verst\u00e4rkung, $J$ geh\u00f6rt in den Z\u00e4hler.`], [k0 * U0 / U1, T`$J$ vergessen.`], [k0 * j, T`$U_d$ vergessen.`]],
    hinweis: T`Was macht die Strecke schw\u00e4cher, was st\u00e4rker? $k_P$ gleicht beides aus.`, zw: T`$\frac{U_{d0}}{U_d} = ${zz(U0 / U1)}$, $\frac{J}{J_0} = ${j}$.`, weg: [T`$k_P = ${k0}\cdot ${zz(U0 / U1)}\cdot ${j} = ${zz(k0 * U0 / U1 * j)}$.`, T`Dazu $T_N = T_{N0}\cdot ${j}$, weil $T_{me}$ mit $J$ w\u00e4chst.`], chk: {f: 'beide', U0, U1, j, k0}, min: 2});
};

const RF_IDX = {modell: [[2, 0, 9]], gs: [[2, 10, 13]], stab: [[2, 14, 16]], kalman: [[2, 17, 25]], null: [[2, 26, 27], [3, 10, 10]], lin: [[2, 28, 29]],
  arch: [[3, 0, 6]], pol: [[3, 7, 9], [3, 11, 16]], nullraum: [[3, 17, 19]], vorverst: [[3, 20, 25]], integr: [[3, 26, 31]]};
const RF_EXTRA = {
  werkzeuge: [
    ['$(A\\,B)^T = B^T A^T$.', true, 'Skript 1.5.8: Beim Transponieren eines Produkts dreht sich die Reihenfolge um.'],
    ['$A\\,B = B\\,A$ gilt f\u00fcr alle quadratischen Matrizen.', false, 'Die Matrixmultiplikation ist im Allgemeinen nicht kommutativ.'],
    ['Eine Matrix mit $\\det A = 0$ hat keine Inverse.', true, 'Skript 1.6.7: Die Inverse verlangt $\\det A \\neq 0$.'],
    ['Die Eigenwerte einer Dreiecksmatrix stehen auf der Diagonalen.', true, '$\\det(A - \\lambda I)$ ist dann das Produkt der $(a_{ii} - \\lambda)$.'],
    ['Die Summe der Eigenwerte ist die Spur, ihr Produkt die Determinante.', true, 'Folgt aus $\\det(\\lambda I - A) = (\\lambda - \\lambda_1)\\cdots(\\lambda - \\lambda_n)$.'],
    ['Ein Eigenvektor darf der Nullvektor sein.', false, 'Eigenvektoren sind ungleich null. $v = 0$ erf\u00fcllt $A\\,v = \\lambda\\,v$ f\u00fcr jedes $\\lambda$.'],
    ['Rang plus Dimension des Nullraums ergibt die Anzahl Spalten.', true, 'Rangsatz, Skript 1.6.5.'],
    ['Eine $2 \\times 3$-Matrix kann Rang 3 haben.', false, 'Der Rang ist h\u00f6chstens $\\min(p, m) = 2$.'],
    ['Jedes Vielfache $c\\,v$ ($c \\neq 0$) eines Eigenvektors ist wieder ein Eigenvektor zum selben Eigenwert.', true, '$A(c\\,v) = c\\,A\\,v = \\lambda\\,(c\\,v)$.'],
    ['Eine Matrix mit lauter verschiedenen Eigenwerten ist diagonalisierbar.', true, 'Verschiedene Eigenwerte geben unabh\u00e4ngige Eigenvektoren, $V$ ist invertierbar.'],
    ['Die \u00c4hnlichkeitstransformation $T^{-1}AT$ \u00e4ndert die Eigenwerte.', false, '\u00c4hnliche Matrizen haben dasselbe charakteristische Polynom.'],
    ['Bei $\\det(A - \\lambda I) = 0$ hat $A - \\lambda I$ einen nichttrivialen Nullraum.', true, 'Genau dann gibt es $v \\neq 0$ mit $(A - \\lambda I)\\,v = 0$: einen Eigenvektor.']],
  gs: [
    ['$G(s) = C\\,(sI - A)^{-1}B + D$.', true, 'Skript 2.4.1, aus der Laplace-Transformation mit $x(0) = 0$.'],
    ['$K_{DC}$ ist $G(s)$ an der Stelle $s = 0$.', true, '$G(0) = C\\,(-A)^{-1}B + D = -C\\,A^{-1}B + D$.'],
    ['F\u00fcr $K_{DC}$ setzt man $\\dot x = 0$ und l\u00f6st nach $x$ auf.', true, 'Station\u00e4r: $0 = A\\,x + B\\,u$, also $x = -A^{-1}B\\,u$ und $y = (-C\\,A^{-1}B + D)\\,u$.'],
    ['Hat $A$ einen Eigenwert $0$, existiert $K_{DC}$ trotzdem.', false, 'Dann ist $\\det A = 0$ und $A^{-1}$ existiert nicht. Ein Integrator hat keine endliche statische Verst\u00e4rkung.']],
  stab: [
    ['Die Pole sind die Eigenwerte von $A$.', true, 'Skript 2.4.3: aus $\\det(A - \\lambda I) = 0$.'],
    ['Ein Polpaar $\\pm 3j$, alle anderen Pole links: grenzstabil.', true, 'Pole auf der imagin\u00e4ren Achse geben eine Dauerschwingung.'],
    ['Ein Pol bei $+0.1$ ist harmlos, weil er so klein ist.', false, 'Jeder Pol rechts gibt einen wachsenden Anteil $e^{0.1\\,t}$. Instabil.'],
    ['Komplexe Pole mit negativem Realteil geben eine ged\u00e4mpfte Schwingung.', true, 'Der Realteil l\u00e4sst abklingen, der Imagin\u00e4rteil schwingen.'],
    ['Bei 2\u00d72 mit $\\det A < 0$ ist das System instabil.', true, '$\\det A$ ist das Produkt der Eigenwerte. Negativ heisst: ein Eigenwert positiv.']],
  lin: [
    ['Linearisieren heisst: $A = \\frac{\\partial f}{\\partial x}$ am Arbeitspunkt auswerten.', true, 'Skript 2.5: Taylorreihe nach dem linearen Glied abgebrochen.'],
    ['In einer Ruhelage gilt $f(x_0, u_0) = 0$.', true, 'Ruhelage heisst $\\dot x = 0$.'],
    ['Das linearisierte Modell gilt auch f\u00fcr grosse Auslenkungen.', false, 'Nur in der N\u00e4he des Arbeitspunkts. Die Taylorreihe ist abgebrochen.'],
    ['$B = \\frac{\\partial f}{\\partial u}$ am Arbeitspunkt.', true, 'Skript 2.5.'],
    ['Ein Pendel hat oben und unten dieselbe linearisierte Matrix $A$.', false, '$\\frac{\\partial}{\\partial x}(-\\sin x) = -\\cos x$: unten $-1$, oben $+1$. Oben instabil.']],
  null: [
    ['In der Skript-RNF stehen die Z\u00e4hlerkoeffizienten von $G(s)$ in $C$.', true, '$C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$ gibt den Z\u00e4hler $b_1 s + b_2$.'],
    ['Skript-RNF mit $C = \\begin{bmatrix}0 & 1\\end{bmatrix}$: Das System hat eine Nullstelle.', false, 'Der Z\u00e4hler ist $1$, konstant: keine Nullstelle.'],
    ['Nullstellen rechts lassen sich durch Polvorgabe nicht entfernen.', true, 'Die Zustandsr\u00fcckf\u00fchrung verschiebt nur Pole.']],
  hbruecke: [
    [T`Die H-Br\u00fccke kann am Motor positive und negative Spannung erzeugen.`, true, T`$m$ liegt zwischen $-1$ und $1$, also $U_A$ zwischen $-U_d$ und $U_d$.`],
    [T`Ein Buck-Wandler liefert Spannungen mit beiden Vorzeichen.`, false, T`Beim Buck gilt $0 \le m \le 1$, er liefert nur eine Polarit\u00e4t.`],
    [T`Im Modell hat die H-Br\u00fccke die Zeitkonstante $T_{PWM}$.`, false, T`Ein neuer Wert wartet im Mittel nur $\frac{T_{PWM}}{4}$.`],
    [T`Eine h\u00f6here Schaltfrequenz verkleinert die Verz\u00f6gerung der H-Br\u00fccke.`, true, T`$\frac{T_{PWM}}{4} = \frac{1}{4\,f_{PWM}}$.`],
    [T`Die Stromwelligkeit am Motor liegt bei der doppelten Schaltfrequenz.`, true, T`Die beiden Halbbr\u00fccken schalten versetzt, am Motor kommen die Pulse doppelt so oft.`],
    [T`Ein LP1 d\u00e4mpft weit \u00fcber seiner Grenzfrequenz etwa um den Faktor $\omega T$.`, true, T`Genau $\sqrt{1 + (\omega T)^2}$.`],
    [T`Ein gr\u00f6sseres Messfilter macht den Stromkreis schneller.`, false, T`Es kostet Phase, $\omega_D$ sinkt.`],
    [T`F\u00e4llt $U_d$, f\u00e4llt bei gleichem $m$ auch der Betrag von $U_A$.`, true, T`$U_A = m\,U_d$. Darum gibt es die Vorsteuerung.`],
    [T`Bei $m = 0$ h\u00e4ngt die mittlere Ankerspannung noch von $U_d$ ab.`, false, T`$U_A = m\,U_d = 0$, egal wie gross $U_d$ ist.`],
    [T`Solange $\lvert m\rvert \le 1$ gilt, darf der Strom beliebig gross werden.`, false, T`Halbleiter und Maschine haben eine eigene Grenze, $\lvert i_A\rvert \le i_{A,max}$.`]],
  maschine: [
    [T`Dasselbe $\Psi$ steht in $E = \Psi\,\Omega$ und in $M_{el} = \Psi\,I_A$.`, true, T`Das folgt aus der Leistungsbilanz $e\,i_A = M_{el}\,\omega$.`],
    [T`Im Leerlauf ohne Reibung fliesst station\u00e4r kein Ankerstrom.`, true, T`Ohne Lastmoment braucht es kein $M_{el}$, also $I_A = 0$ und $E = U_A$.`],
    [T`$T_{me}$ h\u00e4ngt nur vom Tr\u00e4gheitsmoment ab.`, false, T`$T_{me} = \frac{R_A J}{\Psi^2}$: Auch $R_A$ und $\Psi$ z\u00e4hlen.`],
    [T`Mit geschw\u00e4chtem Feld dreht die Maschine im Leerlauf bei gleichem $U_A$ schneller.`, true, T`$\Omega = \frac{U_A}{k_f\,\Psi}$ mit $k_f < 1$.`],
    [T`Mit geschw\u00e4chtem Feld macht ein Ampere gleich viel Drehmoment.`, false, T`$M_{el} = k_f\,\Psi\,I_A$ sinkt mit dem Feld.`],
    [T`Bei einer Maschine mit Permanentmagneten schw\u00e4cht man das Feld \u00fcber den Erregerstrom.`, false, T`Sie hat keine Erregerwicklung. Nach Skript ist Feldschw\u00e4chung dort nicht m\u00f6glich.`],
    [T`F\u00fcr $T_{me} > 4\,T_A$ hat $G_F$ zwei reelle Pole.`, true, T`Die Diskriminante $T_{me}^2 - 4\,T_{me}T_A$ ist dann positiv.`],
    [T`Bei Stromspeisung spielt $R_A$ f\u00fcr die Drehzahl keine Rolle mehr.`, true, T`$\frac{\Omega}{I_A} = \frac{\Psi}{sJ}$, ein reiner Integrator.`],
    [T`Eine Last senkt bei fester Ankerspannung die station\u00e4re Drehzahl.`, true, T`Der Laststrom kostet $R_A I_A$, f\u00fcr $E$ bleibt weniger \u00fcbrig.`],
    [T`Legt man die volle Spannung an die stehende Maschine, bleibt der Strom klein.`, false, T`Im Stillstand ist $E = 0$. Der Strom l\u00e4uft auf $\frac{U_A}{R_A}$ zu, ein Vielfaches des Nennstroms.`],
    [T`$1500\,\mathrm{min^{-1}}$ sind rund $157\,\mathrm{rad/s}$.`, true, T`$\frac{2\pi\cdot 1500}{60} = 157$.`]],
  strom: [
    [T`Der Stromregler wird am blockierten Rotor ausgelegt.`, true, T`$E$ ist dann konstant, es bleibt $\frac{1/R_A}{1 + sT_A}$.`],
    [T`Bei der Durchtrittsfrequenz verhalten sich blockierte und leer laufende Maschine praktisch gleich.`, true, T`Dort z\u00e4hlt fast nur noch $sL_A$, die Drehzahl kommt nicht mehr nach.`],
    [T`$T_N = T_{me}$ ist die richtige Wahl f\u00fcr den Stromregler.`, false, T`Am blockierten Rotor ist $T_A$ die gr\u00f6sste Zeitkonstante. $T_{me}$ geh\u00f6rt zum einzelnen Drehzahlkreis (3.1).`],
    [T`Mit $T_N = T_A$ k\u00fcrzt sich $R_A$ aus $k_P$ heraus.`, true, T`$T_N R_A = L_A$, also $k_P = \frac{\omega_D L_A}{U_d}\,a\,b$.`],
    [T`Das $k_P$ des Stromreglers hat keine Einheit.`, false, T`Aus Ampere wird ein Aussteuergrad, also $\mathrm{A^{-1}}$.`],
    [T`Der geschlossene Stromkreis verh\u00e4lt sich etwa wie ein LP1 mit der Zeitkonstante $\frac{1}{\omega_D}$.`, true, T`Darum setzt man ihn im Drehzahlkreis als $G_I \approx \frac{1}{1 + s/\omega_D}$ ein.`],
    [T`Ein doppelt so grosses $U_d$ verlangt ein halb so grosses $k_P$.`, true, T`$k_P\,U_d$ muss f\u00fcr dasselbe $\omega_D$ gleich bleiben.`],
    [T`Bei $60^\circ$ Phasenreserve schwingt der Strom nach einem Sollwertsprung \u00fcberhaupt nicht \u00fcber.`, false, T`Rund 10 % \u00fcber dem Sollwert sind normal.`],
    [T`Das Skript nimmt f\u00fcr den Stromregler einen D-Anteil dazu.`, false, T`Es verzichtet darauf: Ein D-Anteil verst\u00e4rkt Messrauschen und PWM.`],
    [T`Ein gr\u00f6sseres Messfilter verkleinert $\omega_D$.`, true, T`Die $30^\circ$ f\u00fcr die kleinen Zeitkonstanten sind fr\u00fcher verbraucht.`]],
  drehzahl: [
    [T`Ein P-Drehzahlregler erreicht den Sollwert ohne Last genau.`, true, T`Die Strecke $\frac{\Psi}{sJ}$ enth\u00e4lt schon einen Integrator.`],
    [T`Mit Last bleibt beim P-Drehzahlregler eine Abweichung.`, true, T`Er muss den Laststrom dauernd verlangen, dazu braucht er $\Delta\Omega = \frac{I_{Last}}{k_P}$.`],
    [T`Die Stromgrenze setzt man auf den Istwert des Stroms.`, false, T`Begrenzt wird der Ausgang des Drehzahlreglers, also der Stromsollwert.`],
    [T`An der Stromgrenze steigt die Drehzahl bei konstanter Last als Rampe.`, true, T`Konstanter Strom gibt ein konstantes Moment und damit eine konstante Beschleunigung.`],
    [T`Regler und H-Br\u00fccke des Stromkreises rechnet man im Drehzahlkreis noch einmal mit.`, false, T`Der geschlossene Stromkreis $G_I$ enth\u00e4lt sie schon.`],
    [T`L\u00e4uft der Regler in die Begrenzung, integriert der I-Anteil ohne Gegenmassnahme weiter.`, true, T`Das ist Windup. Er muss sich erst wieder abbauen, die Drehzahl schwingt \u00fcber.`],
    [T`Halbiert die Feldschw\u00e4chung $\Psi$, muss auch $k_P$ des Drehzahlreglers halbiert werden.`, false, T`Umgekehrt: Die Strecke verst\u00e4rkt halb so stark, $k_P$ verdoppelt sich.`],
    [T`Die Kaskade wird von aussen nach innen ausgelegt.`, false, T`Zuerst der Stromkreis, dann der Drehzahlkreis.`],
    [T`Beim symmetrischen Optimum liegt $\frac{1}{T_N}$ eine Dekade unter dem Knick $\omega_1$.`, true, T`$\frac{1}{T_N} = \frac{\omega_1}{10}$.`],
    [T`Ein doppelt so grosses Tr\u00e4gheitsmoment braucht f\u00fcr dasselbe $\omega_D$ das doppelte $k_P$.`, true, T`$k_P = \frac{\omega_D J}{\Psi\,\lvert G_I\rvert}$.`],
    [T`Die Kaskade kommt mit weniger Messungen aus als der einzelne Regelkreis.`, false, T`Sie misst den Strom zus\u00e4tzlich. Daf\u00fcr bleibt er im Rahmen.`]],
  abtasten: [
    [T`Das Halteglied kostet vor allem Phase, kaum Betrag.`, true, T`Die Treppe ist gleich hoch wie das Signal, kommt aber im Mittel $\frac{T_S}{2}$ zu sp\u00e4t.`],
    [T`Ein digitales Filter nach dem AD-Wandler verhindert Aliasing.`, false, T`Der Fehler ist dann schon im Messwert. Das Filter geh\u00f6rt vor den AD-Wandler.`],
    [T`Nach Shannon muss $f_S$ mehr als doppelt so gross sein wie die h\u00f6chste Frequenz im Signal.`, true, T`$f_S > 2\,f_{max}$.`],
    [T`Bei $\omega_S = 10\,\omega_D$ kostet das Halten $18^\circ$.`, true, T`$\pi\,\frac{\omega_D}{\omega_S} = \frac{\pi}{10}$.`],
    [T`Rechnet der Prozessor unendlich schnell, verschwindet die Totzeit der Abtastung.`, false, T`Das Halten bleibt: $\frac{T_S}{2}$.`],
    [T`Eine St\u00f6rung genau bei $f_S$ erscheint im Messwert als konstanter Wert.`, true, T`Der Abstand zum n\u00e4chsten Vielfachen von $f_S$ ist null. Jeder Takt trifft dieselbe Stelle der Schwingung.`],
    [T`\u00dcbernimmst du $k_P$ unver\u00e4ndert aus dem kontinuierlichen Entwurf, sinkt das \u00dcberschwingen.`, false, T`Es steigt, denn die Abtastung kostet Phase. Bei der Maschine aus Kapitel 4 von 11 % auf 27 %.`],
    [T`Das Anti-Aliasing-Filter geh\u00f6rt in den offenen Kreis.`, true, T`Es kostet oft mehr Phase als die Abtastung selbst.`],
    [T`Verschiebt sich eine gemessene Schwingung mit der Abtastfrequenz, ist sie nicht echt.`, true, T`Die Frequenz von Aliasing ist $\lvert f_x - n f_S\rvert$, sie h\u00e4ngt von $f_S$ ab.`],
    [T`Doppelt so schnelles Abtasten halbiert den Phasenverlust des Haltens.`, true, T`$\omega_D\,\frac{T_S}{2}$ ist proportional zu $T_S$.`],
    [T`Die Totzeit eines digitalen Reglers liegt zwischen $T_S$ und $2\,T_S$.`, false, T`Sie liegt zwischen $\frac{T_S}{2}$ (nur Halten) und $T_S$ (mit Rechenzeit).`]],
  diskret: [
    [T`Ein diskreter Kreis ist stabil, wenn alle Pole im Einheitskreis liegen.`, true, T`$\lvert z_i\rvert < 1$: Jeder Anteil wird von Takt zu Takt kleiner.`],
    [T`Ein Pol bei $z = -0.5$ macht den Kreis instabil, weil er negativ ist.`, false, T`Es z\u00e4hlt der Betrag. Der Kreis springt \u00fcber den Sollwert, wird aber ruhig.`],
    [T`Liegt der einzige Pol bei $z = 0$, ist der Kreis nach einem Takt am Ziel.`, true, T`Der Fehler wird mit $z = 0$ multipliziert.`],
    [T`Die Trapezregel ist dasselbe wie die Tustin-Regel.`, true, T`$s \to \frac{2}{T_S}\,\frac{z - 1}{z + 1}$.`],
    [T`Beim Trapez-PI steht im I-Anteil der Faktor $\frac{T_S}{T_N}$.`, false, T`$\frac{T_S}{2T_N}$, weil zwei Werte addiert werden.`],
    [T`Ein P-Regler an $\frac{K}{s}$ mit Halteglied ist f\u00fcr jedes $k_P > 0$ stabil.`, false, T`Nur bis $k_P K T_S = 2$. Ohne Abtastung w\u00e4re er es.`],
    [T`Strecke $\frac{K}{s}$ mit Halteglied und P-Regler: Doppelte Abtastzeit halbiert die Grenze f\u00fcr $k_P$.`, true, T`$k_P < \frac{2}{K T_S}$.`],
    [T`$z^{-1}$ bedeutet einen Takt zur\u00fcck.`, true, T`$z^{-1}e_k = e_{k-1}$.`],
    [T`Euler r\u00fcckw\u00e4rts nimmt f\u00fcr den Zuwachs den alten Fehler $e_{k-1}$.`, false, T`Das ist Euler vorw\u00e4rts. R\u00fcckw\u00e4rts nimmt $e_k$.`],
    [T`Der Pol des Integrators $\frac1s$ liegt in der z-Ebene bei $z = 1$.`, true, T`Der Speicher beh\u00e4lt ohne Eingang seinen Wert: $x_k = x_{k-1}$.`]],
  totzeit: [
    [T`Eine Totzeit ver\u00e4ndert den Betrag des Frequenzgangs nicht.`, true, T`$\lvert e^{-j\omega t_d}\rvert = 1$.`],
    [T`Kommt eine Totzeit dazu, muss man $T_N$ neu w\u00e4hlen.`, false, T`Die Zeitkonstanten der Strecke sind dieselben, $T_N$ bleibt. $k_P$ sinkt.`],
    [T`Ein guter Regler kann eine Totzeit wegregeln.`, false, T`Bis $t_d$ vorbei ist, sieht er gar nichts. Er br\u00e4uchte einen Blick in die Zukunft.`],
    [T`$\frac{K}{s}$ mit Totzeit und P-Regler ist nur bis zu einem bestimmten $k_P$ stabil.`, true, T`Die Phase erreicht jetzt $-180^\circ$, bei $\omega_\pi t_d = \frac\pi2$.`],
    [T`Der Allpass $\frac{1 - sT}{1 + sT}$ hat bei allen Frequenzen den Betrag 1.`, true, T`Z\u00e4hler und Nenner sind gleich gross, sie drehen nur.`],
    [T`Der Allpass l\u00e4uft nach einem Sprung zuerst in die falsche Richtung.`, true, T`Seine Nullstelle liegt in der rechten Halbebene.`],
    [T`Die Phase einer Totzeit n\u00e4hert sich bei hohen Frequenzen $-90^\circ$.`, false, T`Das macht ein LP1. Eine Totzeit dreht ohne Grenze weiter, $-\omega t_d$.`],
    [T`Bei gleichem $k_P$ bleibt $\omega_D$ gleich, wenn eine Totzeit dazukommt.`, true, T`Der Betrag \u00e4ndert sich nicht, also auch nicht der Durchtritt.`],
    [T`F\u00fcr die Stabilit\u00e4t ist es egal, wo im Kreis die Totzeit sitzt.`, true, T`Im offenen Kreis wird alles multipliziert.`],
    [T`F\u00fcr die Pad\u00e9-N\u00e4herung nimmt man $T = t_d$.`, false, T`$T = \frac{t_d}{2}$: Z\u00e4hler und Nenner drehen beide.`],
    [T`$\omega_D t_d = 0.5$ kostet rund $29^\circ$.`, true, T`$0.5\cdot 57.3^\circ = 28.6^\circ$.`]],
  vorsteuerung: [
    [T`Eine Vorsteuerung wartet, bis ein Regelfehler da ist.`, false, T`Sie misst die St\u00f6rung und greift sofort ein. Warten muss nur die R\u00fcckkopplung.`],
    [T`H\u00e4ngt die gemessene St\u00f6rung nicht vom eigenen Ausgang ab, \u00e4ndert die Vorsteuerung die Stabilit\u00e4t nicht.`, true, T`Sie schliesst keinen neuen Kreis, Pole und Reserven bleiben.`],
    [T`Ohne \u00c4nderung von $U_d$ sieht man in der Simulation keinen Unterschied mit und ohne Vorsteuerung.`, true, T`Dann ist $\Delta m = 0$. Immer mit St\u00f6rung testen.`],
    [T`Das Filter, das sich $U_{d,0}$ merkt, soll viel schneller sein als der Stromkreis.`, false, T`Viel langsamer, $\tau_f \gg \frac{4}{\omega_D}$. Sonst ist $\Delta U_d$ weg, bevor der PI-Regler \u00fcbernommen hat.`],
    [T`Die lineare Vorsteuerung gleicht auch grosse Einbr\u00fcche genau aus.`, false, T`Es bleibt das weggelassene Produkt $\Delta m\,\Delta U_d$.`],
    [T`Die Begrenzung auf $\pm 0.1$ f\u00e4ngt beim Start die Division durch null ab.`, true, T`Beim Einschalten ist $U_{d,0} = 0$, der Quotient w\u00fcrde beliebig gross.`],
    [T`Misst der Sensor f\u00fcr $U_d$ immer 5 % zu viel, stimmt die Vorsteuerung nicht mehr.`, false, T`Im Quotienten $\frac{\Delta U_d}{U_{d,0}}$ k\u00fcrzt sich der Faktor. Ein Offset st\u00f6rt dagegen.`],
    [T`Sinkt $U_d$ bei positivem $m_0$, vergr\u00f6ssert die Vorsteuerung $m$.`, true, T`$\Delta m = -\frac{m_0}{U_{d,0}}\,\Delta U_d$ mit $\Delta U_d < 0$.`],
    [T`Auch die Gegenspannung $\Psi\,\Omega$ l\u00e4sst sich vorsteuern.`, true, T`Die Drehzahl wird ohnehin gemessen: $\Delta m = \frac{\Psi\,\Omega}{U_d}$.`],
    [T`Mit Vorsteuerung braucht es keinen PI-Regler mehr.`, false, T`Er regelt den Rest aus, den die Vorsteuerung nicht trifft.`]],
  adaptiv: [
    [T`\u00c4ndert sich nur die Verst\u00e4rkung der Strecke, reicht es, $k_P$ nachzuf\u00fchren.`, true, T`$T_N$ geh\u00f6rt zu den Zeitkonstanten, und die sind gleich geblieben.`],
    [T`Sinkt $U_d$, muss auch $k_P$ des Stromreglers sinken.`, false, T`Es muss steigen: $k_P\,U_d$ bleibt konstant.`],
    [T`Einen festen Regler legt man f\u00fcr den Fall mit der gr\u00f6ssten Streckenverst\u00e4rkung aus.`, true, T`Dort ist die Reserve am kleinsten. In allen anderen F\u00e4llen ist der Kreis nur langsamer.`],
    [T`Linearisieren heisst, die Kurve im Arbeitspunkt durch ihre Tangente zu ersetzen.`, true, T`Taylor, nur das lineare Glied.`],
    [T`Beim Linearisieren von $x_1 x_2$ steht vor $\Delta x_1$ der Wert $x_{10}$.`, false, T`Dort steht $x_{20}$, der Wert der anderen Gr\u00f6sse.`],
    [T`Die Verst\u00e4rkung einer Thyristorbr\u00fccke h\u00e4ngt vom Z\u00fcndwinkel ab.`, true, T`$\frac{dU_d}{d\alpha} = -U_{di0}\sin\alpha$.`],
    [T`Verdoppelt sich $J$, verdoppelt sich auch $T_{me}$.`, true, T`$T_{me} = \frac{R_A J}{\Psi^2}$.`],
    [T`Reserven aus dem Bode-Diagramm gelten auch bei starken Nichtlinearit\u00e4ten streng.`, false, T`Linear auslegen, nichtlinear simulieren.`],
    [T`Spiel im Getriebe kann einen Drehzahlkreis um die Drehzahl null zum Ruckeln bringen.`, true, T`Bei jedem Richtungswechsel dreht die Welle ein St\u00fcck leer.`],
    [T`Vorausschauende Regelung heisst, die aktuelle St\u00f6rung zu messen.`, false, T`Das ist die Vorsteuerung. Vorausschauend heisst, k\u00fcnftige St\u00f6rungen vorherzusagen.`],
    [T`F\u00fcr den Drehzahlregler der Kaskade gilt im Feldschw\u00e4chbereich $k_P \propto \frac{1}{k_f}$.`, true, T`Die Strecke ist $\frac{k_f\,\Psi}{sJ}$.`]]
};
const RF = {};
for (const th of Object.keys(RF_IDX)) RF[th] = RF_IDX[th].flatMap(([k, a, b]) => BLITZ['blitz' + k].slice(a, b + 1));
for (const th of Object.keys(RF_EXTRA)) RF[th] = (RF[th] || []).concat(RF_EXTRA[th]);
const rfDeck = {};
function rf(th) {
  if (!rfDeck[th] || !rfDeck[th].length) rfDeck[th] = mischen(RF[th].slice());
  const [text, r, warum] = rfDeck[th].pop();
  return {thema: 'rf_' + th, typ: 'rf', frage: text, r, warum, min: 0.5, pkt: 1};
}
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ================= Stufe 3: Pruefungsketten =================
function kette(thema, titel, fig, teile) {
  if (teile.some(p => !p)) return null;
  teile.forEach(p => { p.fig = ''; });
  return {thema, typ: 'kette', titel, fig, teile, min: teile.reduce((a, p) => a + p.min, 0), pkt: teile.reduce((a, p) => a + p.pkt, 0)};
}
function wunschTeil(w, frage) {
  const o1 = (c1, c0, warum) => ({text: `$${poly([1, c1, c0], LAM)}$`, warum, wert: [1, c1, c0]});
  const s = -w.pole[0][0], om = w.pole[0][1];
  return sc('p_wunsch', {frage, ok: o1(w.a1, w.a2, 'Jeder Pol $p_i$ gibt einen Faktor $(\\lambda - p_i)$.'),
    falsch: mischen([o1(-w.a1, w.a2, 'Faktoren $(\\lambda + p_i)$ statt $(\\lambda - p_i)$.'), o1(w.a2, w.a1, 'Koeffizienten vertauscht.'), o1(-w.a1, -w.a2, 'Beide Vorzeichen falsch.'),
      om ? o1(w.a1, s * s - om * om, '$j^2 = -1$ vergessen: $(\\lambda + \\sigma)^2 + \\omega^2$.') : o1(w.a1, -w.a2, 'Produkt mit falschem Vorzeichen.')]),
    hinweis: 'Jeder Pol $p_i$ gibt einen Faktor $(\\lambda - p_i)$.', zw: `${w.prod}.`, weg: [`${w.prod} $= ${poly([1, w.a1, w.a2], LAM)}$.`],
    chk: {orakel: 'p_wunsch', pole: w.pole}, min: 1});
}
function stabTeil(Am, a1, a2, kontext) {
  const disk = F(a1).mul(a1).sub(F(a2).mul(4));
  if (disk.z || F(a2).n <= 0 || F(a1).n <= 0) return null;
  const kl = disk.n > 0 ? 'aper' : 'schw';
  const richtig = kl === 'aper' ? 'Spur $< 0$, $\\det > 0$ und $\\operatorname{Spur}^2 - 4\\det > 0$: zwei reelle Pole links.' : 'Spur $< 0$, $\\det > 0$ und $\\operatorname{Spur}^2 - 4\\det < 0$: komplexes Paar links.';
  return {thema: 'stab', typ: 'sc', fig: '', frage: `${kontext} Wie verh\u00e4lt sich das System nach einer Auslenkung ($u = 0$)?`, optionen: mischen(stabOptionen(kl, richtig)),
    hinweis: 'Charakteristisches Polynom $\\lambda^2 + a_1\\lambda + a_2$: Beide Koeffizienten positiv heisst stabil. Dann entscheidet $a_1^2 - 4a_2$.',
    zw: `$\\det(\\lambda I - A) = ${poly([1, a1, a2], LAM)}$.`,
    rechenweg: [`$\\det(\\lambda I - A) = ${poly([1, a1, a2], LAM)}$.`, `$a_1^2 - 4a_2 = ${t(disk)}$: ${kl === 'aper' ? 'reelle Pole, kein \u00dcberschwingen' : 'komplexe Pole, ged\u00e4mpfte Schwingung'}.`],
    chk: {orakel: 'stab', A: mat(Am), kl}, min: 1, pkt: 1};
}
function kdcTeil(Am, Bm, Cm, frage, extra) {
  const A = Am.map(r => r.map(x => F(x))), B = Bm.map(x => F(x)), C = Cm.map(x => F(x));
  const det = A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]));
  if (det.z) return null;
  const Ai = [[A[1][1].div(det), A[0][1].neg().div(det)], [A[1][0].neg().div(det), A[0][0].div(det)]];
  const AiB = [Ai[0][0].mul(B[0]).add(Ai[0][1].mul(B[1])), Ai[1][0].mul(B[0]).add(Ai[1][1].mul(B[1]))];
  const k = C[0].mul(AiB[0]).add(C[1].mul(AiB[1])).neg();
  if (k.z) return null;
  const o = (x, warum) => ({text: `$K_{DC} = ${t(x)}$`, warum, wert: F(x).s()});
  return sc('kdc', {frage, ok: o(k, '$K_{DC} = -C\\,A^{-1}B$.'),
    falsch: mischen([o(k.neg(), 'Minus vergessen: $K_{DC} = -C\\,A^{-1}B + D$.'), o(k.inv(), 'Kehrwert. $K_{DC}$ ist $y_\\infty$ pro Eingangseinheit.')].concat(extra || [])),
    hinweis: 'Station\u00e4r $\\dot x = 0$: $x_\\infty = -A^{-1}B\\,u$, dann $y_\\infty = C\\,x_\\infty$.',
    zw: `$A^{-1} = ${M(Ai)}$.`,
    weg: [`$A^{-1}B = ${col(AiB)}$.`, `$K_{DC} = -C\\,A^{-1}B = ${t(k)}$.`],
    chk: {orakel: 'kdc', A: mat(A), B: B.map(x => x.s()), C: C.map(x => x.s()), D: 0}, min: 1});
}

GEN.k_mech = () => {
  const m = pick([F(1), F(1), F(2), F(1, 2)]), c = rnd(1, 6), k = pick([1, 2, 3, 4, 6, 8]);
  if (c === k) return null;
  const A = [[F(-c).div(m), F(-k).div(m)], [F(1), F(0)]], B = [F(1).div(m), F(0)];
  const p1 = mechA(m, c, k, '');
  const p2 = stabTeil(A, F(c).div(m), F(k).div(m), `Mit dieser Matrix $A$ aus Teil a.`);
  const p3 = kdcTeil(A, B, [0, 1], `Mit $B = ${col(B)}$, $C = ${row([0, 1])}$ (Ausgang $y = p$), $D = 0$: Welche statische Verst\u00e4rkung?`,
    [{text: `$K_{DC} = ${t(F(k))}$`, warum: 'Kehrwert. Im Gleichgewicht gilt $k\\,p = F$, also $p = \\frac{F}{k}$.', wert: F(k).s()}, {text: `$K_{DC} = ${t(F(1).div(m))}$`, warum: 'Das ist $\\frac1m$. Station\u00e4r z\u00e4hlt nur die Feder.', wert: F(1).div(m).s()}]);
  if (p3) p3.rechenweg.push('Physikalisch: Im Gleichgewicht h\u00e4lt nur die Feder die Kraft, $k\\,p = u$. Masse und D\u00e4mpfer spielen keine Rolle.');
  const AB = [A[0][0].mul(B[0]), A[1][0].mul(B[0])], S = [[B[0], AB[0]], [B[1], AB[1]]], dS = S[0][0].mul(S[1][1]).sub(S[0][1].mul(S[1][0]));
  const o4 = (d, warum) => ({text: `$\\det S_1 = ${t(d)}$, ${d.z ? 'nicht steuerbar' : 'steuerbar'}`, warum, wert: d.s()});
  const p4 = sc('kalman', {frage: 'Ist das System steuerbar?',
    ok: o4(dS, `$S_1 = \\begin{bmatrix}B & AB\\end{bmatrix} = ${M(S)}$, $\\det S_1 = ${t(dS)} \\neq 0$.`),
    falsch: mischen([o4(F(0), 'Dass $B$ eine Null enth\u00e4lt, heisst nicht, dass $\\det S_1 = 0$ ist. Die Kraft wirkt \u00fcber die Geschwindigkeit auch auf die Position.'),
      o4(dS.neg(), 'Vorzeichen: $\\det S_1 = s_{11}s_{22} - s_{12}s_{21}$.'), o4(F(1).div(m), 'Das ist nur ein Eintrag, nicht die Determinante.'), o4(F(c).div(m.mul(m)), 'Das ist der Eintrag oben rechts.')]),
    hinweis: '$S_1 = \\begin{bmatrix}B & AB\\end{bmatrix}$ bilden und $\\det S_1 \\neq 0$ pr\u00fcfen.',
    zw: `$A\\,B = ${col(AB)}$.`,
    weg: [`$A\\,B = ${col(AB)}$, $S_1 = ${M(S)}$.`, `$\\det S_1 = ${t(dS)} \\neq 0$: steuerbar.`, 'Physikalisch: Die Kraft beschleunigt die Masse, die Geschwindigkeit verschiebt die Position. Beide Zust\u00e4nde sind erreichbar.'],
    chk: {orakel: 'k_det', A: mat(A), B: B.map(x => x.s())}, min: 1});
  return kette('k_mech', 'Feder-Masse-D\u00e4mpfer', `Feder-Masse-D\u00e4mpfer nach Skript: Masse $m = ${dez(m)}\\,\\mathrm{kg}$, D\u00e4mpfer $c = ${c}\\,\\mathrm{Ns/m}$, Feder $k = ${k}\\,\\mathrm{N/m}$, Kraft $u$. Zust\u00e4nde $x = \\begin{bmatrix}\\dot p\\\\ p\\end{bmatrix}$.`, [p1, p2, p3, p4]);
};

GEN.k_rnf = () => {
  const a1 = rnd(2, 8), a2 = rnd(1, 12), b1 = pick([1, 2]), b2 = rnd(-4, 8);
  if (!b2 || a1 * a1 === 4 * a2) return null;
  const z = F(-b2, b1); if (z.mul(z).add(z.mul(a1)).add(a2).z) return null;
  const A = [[-a1, -a2], [1, 0]], G = `\\frac{${poly([b1, b2], 's')}}{${poly([1, a1, a2], 's')}}`;
  const oa = (X, Cv, warum) => ({text: `$A = ${M(X)}$, $C = ${row(Cv)}$`, warum, wert: [mat(X), Cv.map(x => F(x).s())]});
  const p1 = sc('rnf', {frage: 'Welche Regelungsnormalform nach Skript geh\u00f6rt dazu, mit $B = \\begin{bmatrix}1\\\\ 0\\end{bmatrix}$?',
    ok: oa(A, [b1, b2], 'Erste Zeile $-a_1$, $-a_2$, darunter die $1$. Der Z\u00e4hler steht in $C$.'),
    falsch: mischen([oa([[0, 1], [-a2, -a1]], [b2, b1], 'Das ist die Form mit den Koeffizienten in der letzten Zeile und $B = \\begin{bmatrix}0\\\\ 1\\end{bmatrix}$. Im Skript stehen sie in der ersten Zeile.'),
      oa([[a1, a2], [1, 0]], [b1, b2], 'Vorzeichen: In der ersten Zeile stehen $-a_1$ und $-a_2$.'), oa(A, [b2, b1], '$C$ vertauscht: $b_1$ geh\u00f6rt zu $s$ und steht links.'),
      oa([[-a2, -a1], [1, 0]], [b1, b2], '$a_1$ und $a_2$ vertauscht: $-a_1$ steht links.')]),
    hinweis: 'Skript 2.3.3: $A = \\begin{bmatrix}-a_1 & -a_2\\\\ 1 & 0\\end{bmatrix}$, $C = \\begin{bmatrix}b_1 & b_2\\end{bmatrix}$ f\u00fcr $G(s) = \\frac{b_1 s + b_2}{s^2 + a_1 s + a_2}$.',
    zw: `$a_1 = ${a1}$, $a_2 = ${a2}$, $b_1 = ${b1}$, $b_2 = ${b2}$.`,
    weg: [`$a_1 = ${a1}$, $a_2 = ${a2}$, $b_1 = ${b1}$, $b_2 = ${b2}$.`, `$A = ${M(A)}$, $C = ${row([b1, b2])}$.`],
    chk: {orakel: 'rnf', form: 'g2rnf', a1, a2, b1, b2}, min: 1});
  const p2 = stabTeil(A, a1, a2, 'Mit diesem $A$.');
  const p3 = GEN_n_rnf_teil(A, a1, a2, b1, b2);
  const p4 = kdcTeil(A, [1, 0], [b1, b2], 'Welche statische Verst\u00e4rkung hat das System?',
    [{text: `$K_{DC} = ${t(F(b1, a1))}$`, warum: 'Die Koeffizienten bei $s$ fallen bei $s = 0$ weg.', wert: F(b1, a1).s()}]);
  if (p4) p4.rechenweg.push(`Schneller: $K_{DC} = G(0) = \\frac{${b2}}{${a2}}$.`);
  return kette('k_rnf', 'Von G(s) zur Regelungsnormalform', `Strecke $G(s) = ${G}$.`, [p1, p2, p3, p4]);
};
function GEN_n_rnf_teil(A, a1, a2, b1, b2) {
  const z = F(-b2, b1);
  const o = (x, warum) => ({text: x === 'keine' ? 'Keine Nullstelle' : `$s = ${t(x)}$`, warum, wert: x === 'keine' ? 'keine' : F(x).s()});
  return sc('null', {frage: 'Wo liegt die Nullstelle?', ok: o(z, 'Z\u00e4hler $= 0$.'),
    falsch: mischen([o(z.neg(), 'Vorzeichen: $b_1 s + b_2 = 0$ gibt $s = -\\frac{b_2}{b_1}$.'), o(F(-b1, b2), 'Kehrwert: aufgel\u00f6st wird nach $s$.'), o('keine', 'Der Z\u00e4hler hat mit $b_1 \\neq 0$ eine Nullstelle.')]),
    hinweis: 'Nullstellen sind Nullstellen des Z\u00e4hlers. In der Skript-RNF steht er in $C$.', zw: `Z\u00e4hler $${poly([b1, b2], 's')}$.`,
    weg: [`$${poly([b1, b2], 's')} = 0$ gibt $s = ${t(z)}$.`, 'Die Zustandsr\u00fcckf\u00fchrung kann diese Nullstelle nicht verschieben.'],
    chk: {orakel: 'null', A, B: [1, 0], C: [b1, b2]}, min: 1});
}

GEN.k_regler = () => {
  const a1 = rnd(-3, 5), a2 = rnd(-4, 8), b1 = pick([0, 0, 1]), b2 = rnd(1, 4), w = wunsch();
  const A = [[-a1, -a2], [1, 0]], Acl = [[-w.a1, -w.a2], [1, 0]];
  const p1 = wunschTeil(w, `Die Pole sollen auf ${w.text}. Welches Wunschpolynom?`);
  const p2 = polrnfItem(a1, a2, w);
  const k1 = w.a1 - a1, k2 = w.a2 - a2;
  const kdc = F(b2, w.a2);
  const o3 = (x, warum) => ({text: `$K_{DC} = ${t(x)}$`, warum, wert: F(x).s()});
  const f3 = [o3(F(w.a2, b2), 'Kehrwert.'), o3(F(1), 'Die R\u00fcckf\u00fchrung allein sorgt nicht f\u00fcr $y = r$.'), o3(kdc.neg(), 'Vorzeichen: $K_{DC} = -C\\,A_{cl}^{-1}B$.')];
  if (a2) f3.push(o3(F(b2, a2), 'Das ist die Strecke ohne Regler. Gefragt ist der geschlossene Kreis.'));
  const p3 = sc('kdc', {frage: `Mit $C = ${row([b1, b2])}$ und $u = r - K_c\\,x$: Welche statische Verst\u00e4rkung hat der geschlossene Kreis?`,
    ok: o3(kdc, '$A_{cl}$ hat wieder Skript-RNF-Form, also $K_{DC} = \\frac{b_2}{\\alpha_2}$.'), falsch: mischen(f3),
    hinweis: 'Der geschlossene Kreis ist wieder in Skript-RNF: $A_{cl} = \\begin{bmatrix}-\\alpha_1 & -\\alpha_2\\\\ 1 & 0\\end{bmatrix}$. Also $G_{cl}(0) = \\frac{b_2}{\\alpha_2}$.',
    zw: `$A_{cl} = ${M(Acl)}$.`,
    weg: [`$A_{cl} = ${M(Acl)}$, $G_{cl}(s) = \\frac{${poly([b1, b2], 's')}}{${poly([1, w.a1, w.a2], 's')}}$.`, `$K_{DC} = \\frac{${b2}}{${w.a2}} = ${t(kdc)}$.`, 'Skript 3.3: Mit $u = r - K_c\\,x$ bleibt eine Regelabweichung.'],
    chk: {orakel: 'kdc', A: Acl, B: [1, 0], C: [b1, b2], D: 0}, min: 1});
  const p4 = vvRnf({a1, a2, b1, b2, k1, k2});
  if (p4) p4.fig = '';
  return kette('k_regler', 'Zustandsregler mit Vorverst\u00e4rkung', `Strecke in Skript-RNF: $A = ${M(A)}$, $B = ${col([1, 0])}$, $C = ${row([b1, b2])}$, $D = 0$. Regelgesetz $u = K_r\\,r - K_c\\,x$.`, [p1, p2, p3, p4]);
};

GEN.k_int = () => {
  const a = rnd(-3, 3), b = pick([1, 1, 2]), w = wunsch();
  const p1 = iAug1(a, b, 1);
  const p2 = wunschTeil(w, 'Der erweiterte Kreis hat zwei Zust\u00e4nde, also zwei Wunschpole. Welches Wunschpolynom?');
  const p3 = intK(a, b, w);
  const o4 = (txt, ok, warum) => ({text: txt, ok, warum, wert: ok ? 'ok' : 'f'});
  const p4 = {thema: 'integr', typ: 'sc', fig: '', frage: '$r$ ist konstant, der geschlossene Kreis ist stabil. Was gilt im eingeschwungenen Zustand?',
    optionen: mischen([o4('$\\dot x_r = 0$, also $e = 0$ und $y = r$', true, 'Der Integrator steht nur still, wenn sein Eingang $e$ null ist.'),
      o4('$x_r = 0$, also wirkt nur noch $K_p$', false, 'Station\u00e4r ist $\\dot x_r = 0$, nicht $x_r = 0$. $x_r$ h\u00e4lt genau den Wert, der die Abweichung ausgleicht.'),
      o4('$e$ wird kleiner, bleibt aber ungleich null', false, 'Das gilt ohne Integrator. Mit Integrator w\u00e4re $\\dot x_r = e \\neq 0$, er w\u00fcrde weiterlaufen.'),
      o4(`$y = K_{DC}\\,r$ mit $K_{DC} = ${t(F(b, w.a2))}$`, false, 'Mit Integrator ist $K_{DC} = 1$, unabh\u00e4ngig von den Zahlen.')]),
    hinweis: 'Was muss f\u00fcr $\\dot x_r$ gelten, wenn alles eingeschwungen ist?', zw: '$\\dot x_r = e = r - y$.',
    rechenweg: ['Eingeschwungen: alle Ableitungen null, also $\\dot x_r = e = r - y = 0$.', 'Darum beseitigt der Integrator die bleibende Regelabweichung, auch bei konstanten St\u00f6rungen. Preis: mehr Schwingneigung, Skript 3.3.2.'],
    chk: null, min: 1, pkt: 1};
  return kette('k_int', 'Integrator-Regelung', `Strecke $\\dot x_p = ${lin([[a, 'x_p'], [b, 'u']])}$, $y = x_p$. Ein Integrator $\\dot x_r = r - y$, Regelgesetz $u = -K_p\\,x_p - K_r\\,x_r$. Wunschpole ${w.text}.`, [p1, p2, p3, p4]);
};

GEN.k_lin = () => {
  const L = linFam(true), A0 = L.d0;
  if (A0.z) return null;
  const p1 = lRuhe(L), p2 = lAbl(L);
  const st = A0.n < 0;
  const o3 = (k, warum) => ({ok: k === (st ? 'ab' : 'wachs'), text: {ab: 'Sie klingt ab, der Arbeitspunkt ist stabil', wachs: 'Sie w\u00e4chst, der Arbeitspunkt ist instabil', bleibt: 'Sie bleibt konstant, grenzstabil', u: 'Das h\u00e4ngt von $u_0$ ab'}[k], warum, wert: k});
  const p3 = {thema: 'lin', typ: 'sc', fig: '', frage: 'Was passiert mit einer kleinen Abweichung $\\Delta x$ vom Arbeitspunkt, wenn $\\Delta u = 0$ bleibt?',
    optionen: mischen([o3('ab', st ? `$A = ${t(A0)} < 0$: $\\Delta x(t) = e^{A t}\\,\\Delta x(0)$ klingt ab.` : `Verlangt $A < 0$. Hier ist $A = ${t(A0)}$.`),
      o3('wachs', st ? `Verlangt $A > 0$. Hier ist $A = ${t(A0)}$.` : `$A = ${t(A0)} > 0$: $e^{A t}$ w\u00e4chst.`),
      o3('bleibt', 'Verlangt $A = 0$.'), o3('u', 'Bei $\\Delta u = 0$ entscheidet nur $A$. $u_0$ hat nur den Arbeitspunkt festgelegt.')]),
    hinweis: 'Linearisiert gilt $\\Delta\\dot x = A\\,\\Delta x$. Der Pol ist $A$ selbst.', zw: `$A = ${t(A0)}$.`,
    rechenweg: [`Pol des linearisierten Modells: $\\lambda = A = ${t(A0)}$.`, st ? 'Links, also stabil: Das System zieht kleine Abweichungen zur\u00fcck.' : 'Rechts, also instabil: Kleine Abweichungen wachsen, solange das lineare Modell gilt.'],
    chk: {orakel: 'l_stab', fam: L.fam, k: L.k, x0: L.x0}, min: 1, pkt: 1};
  const kd = A0.inv().neg();
  const o4 = (x, warum) => ({text: x === 'sinnlos' ? 'Nicht aussagekr\u00e4ftig, das System ist instabil' : `$K_{DC} = ${t(x)}$`, warum, wert: x === 'sinnlos' ? 'sinnlos' : F(x).s()});
  const p4 = sc('lin', {frage: 'Welche statische Verst\u00e4rkung $\\frac{\\Delta y}{\\Delta u}$ hat das linearisierte Modell mit $y = x$?',
    ok: st ? o4(kd, '$K_{DC} = -C\\,A^{-1}B = -\\frac{1}{A}$.') : o4('sinnlos', 'Skript 2.4.2: Bei einem instabilen System ist $K_{DC}$ bedeutungslos, es schwingt nie ein.'),
    falsch: mischen([st ? o4('sinnlos', 'Das System ist stabil, $K_{DC}$ ist aussagekr\u00e4ftig.') : o4(kd, 'Rechnerisch $-\\frac{1}{A}$, aber das System schwingt nie ein. Skript 2.4.2: bedeutungslos.'),
      o4(kd.neg(), 'Vorzeichen: $K_{DC} = -C\\,A^{-1}B$.'), o4(A0, 'Das ist $A$, nicht $-\\frac{B}{A}$.'), o4(L.f0.neg(), 'Das ist $u_0$, der Arbeitspunkt. $K_{DC}$ gilt f\u00fcr die Abweichungen.')]),
    hinweis: 'Linearisiertes Modell: $\\Delta\\dot x = A\\,\\Delta x + 1 \\cdot \\Delta u$, $\\Delta y = \\Delta x$. Erst Stabilit\u00e4t pr\u00fcfen.',
    zw: `$A = ${t(A0)}$, $B = 1$, $C = 1$.`,
    weg: [`$-C\\,A^{-1}B = -\\frac{1}{${t(A0)}} = ${t(kd)}$.`, st ? 'Stabil, also aussagekr\u00e4ftig.' : 'Instabil: Der Wert ist rechnerisch da, aber bedeutungslos.'],
    chk: {orakel: 'l_kdc', fam: L.fam, k: L.k, x0: L.x0}, min: 1});
  return kette('k_lin', 'Linearisieren und beurteilen', `Nichtlineares System $\\dot x = ${L.ftex} + u$, Ausgang $y = x$. Arbeitspunkt $x_0 = ${L.x0tex}$.`, [p1, p2, p3, p4]);
};

GEN.k_nullraum = () => {
  const a11 = rnd(-3, 3), a12 = pick([1, 2, -1]), a21 = rnd(-3, 3), a22 = rnd(-3, 3), A = [[a11, a12], [a21, a22]], B = [0, 1];
  let l1 = rnd(-5, -1), l2 = rnd(-6, -1); if (l1 === l2) return null; if (l1 < l2) [l1, l2] = [l2, l1];
  const vv = l => { const v = [a12, l - a11]; return [v, a21 * v[0] + (a22 - l) * v[1]]; };
  const [v1, w1] = vv(l1), [v2, w2] = vv(l2);
  const V = [[v1[0], v2[0]], [v1[1], v2[1]]], dV = V[0][0] * V[1][1] - V[0][1] * V[1][0];
  if (!dV || [w1, w2].some(x => Math.abs(x) > 40)) return null;
  const adjV = [[V[1][1], -V[0][1]], [-V[1][0], V[0][0]]];
  const K = [F(w1 * adjV[0][0] + w2 * adjV[1][0], dV), F(w1 * adjV[0][1] + w2 * adjV[1][1], dV)];
  const p1 = nrMatrix(A, B, l1);
  const p2 = nrKern(A, B, l1);
  const o = (x, warum) => ({text: `$K_c = ${row(x)}$`, warum, wert: x.map(y => F(y).s())});
  const WV = [w1 * V[0][0] + w2 * V[1][0], w1 * V[0][1] + w2 * V[1][1]];
  const p3 = sc('nullraum', {frage: `F\u00fcr $\\lambda_1 = ${l1}$ liefert der Kern $v_1 = ${col(v1)}$, $w_1 = ${w1}$, f\u00fcr $\\lambda_2 = ${l2}$ entsprechend $v_2 = ${col(v2)}$, $w_2 = ${w2}$. Welches $K_c$?`,
    ok: o(K, '$K_c = W\\,V^{-1}$, Probe $K_c\\,v_i = w_i$.'),
    falsch: mischen([o(WV, 'Mit $V$ statt mit $V^{-1}$ multipliziert.'), o([K[1], K[0]], 'Eintr\u00e4ge vertauscht. Probe $K_c\\,v_1 = w_1$ geht nicht auf.'), o(K.map(x => x.neg()), 'Vorzeichen. Probe $K_c\\,v_1 = w_1$ geht nicht auf.')]),
    hinweis: '$W = K_c\\,V$ mit $V = \\begin{bmatrix}v_1 & v_2\\end{bmatrix}$, $W = \\begin{bmatrix}w_1 & w_2\\end{bmatrix}$. Schneller: Pr\u00fcft $K_c\\,v_1 = w_1$ f\u00fcr jede Option.',
    zw: `$V = ${M(V)}$, $W = ${row([w1, w2])}$.`,
    weg: [`$V = ${M(V)}$, $\\det V = ${dV}$, $V^{-1} = \\frac{1}{${dV}}${M(adjV)}$.`, `$K_c = W\\,V^{-1} = ${row(K)}$.`, `Probe: $K_c\\,v_1 = ${w1}$, $K_c\\,v_2 = ${w2}$.`],
    chk: {orakel: 'polrnf', A, B, pole: [[l1, 0], [l2, 0]]}, min: 2});
  return kette('k_nullraum', 'Nullraum-Algorithmus', `Strecke $A = ${M(A)}$, $B = ${col(B)}$, Wunschpole $\\lambda_1 = ${l1}$ und $\\lambda_2 = ${l2}$, Regelgesetz $u = -K_c\\,x$.`, [p1, p2, p3]);
};

// ================= Stufe 3 zu Teil 1: Ketten an einem Antrieb =================
GEN.dc_pole = () => {
  const m = maschine();
  return poleTeil(m, 'dc_pole', T`Maschine mit $T_A = ${mitE(m.TA, 'ms')}$ und $T_{me} = ${mitE(m.Tme, 'ms')}$ an fester Spannung. Wie l\u00e4uft die Drehzahl nach einem Spannungssprung ein?`);
};
function poleTeil(m, thema, frage) {
  const reell = m.Tme > 4 * m.TA, v = zz(m.Tme / m.TA);
  return ws(thema, {frage, ok: reell ? ['reell', 'Ohne \u00dcberschwingen, zwei reelle Pole', T`$T_{me} > 4\,T_A$: Der Nenner zerf\u00e4llt in zwei reelle Faktoren.`] : ['komplex', 'Mit \u00dcberschwingen, zwei komplexe Pole', T`$T_{me} < 4\,T_A$: Die Diskriminante ist negativ.`],
    falsch: [reell ? ['komplex', 'Mit \u00dcberschwingen, zwei komplexe Pole', T`Verlangt $T_{me} < 4\,T_A$. Hier ist $\frac{T_{me}}{T_A} = ${v}$.`] : ['reell', 'Ohne \u00dcberschwingen, zwei reelle Pole', T`Verlangt $T_{me} > 4\,T_A$. Hier ist $\frac{T_{me}}{T_A} = ${v}$.`],
      ['rechts', 'Gar nicht, ein Pol liegt rechts', T`Alle Koeffizienten von $1 + sT_{me} + s^2T_{me}T_A$ sind positiv, die Pole liegen links.`], ['integrator', 'Gar nicht, sie steigt immer weiter', T`Das gilt bei Stromspeisung, $\frac{\Psi}{sJ}$. An fester Spannung bremst die Gegenspannung.`]],
    hinweis: T`Nenner $1 + sT_{me} + s^2T_{me}T_A$: Wann ist die Diskriminante negativ?`, zw: T`Grenze ist $T_{me} = 4\,T_A$. Hier $\frac{T_{me}}{T_A} = ${v}$.`,
    weg: [T`Diskriminante $T_{me}^2 - 4\,T_{me}T_A$ ist genau dann positiv, wenn $T_{me} > 4\,T_A$.`, T`$\frac{T_{me}}{T_A} = ${v}$, also ${reell ? 'zwei reelle Pole und kein \u00dcberschwingen' : 'ein komplexes Polpaar und \u00dcberschwingen'}.`], chk: {f: 'pole', TA: m.TA, Tme: m.Tme}, min: 1});
}
GEN.k_maschine = () => {
  const m = maschine(), I = pick([5, 10, 15, 20, 30]), Mo = m.psi * I, U = pick([48, 60, 80, 100, 120, 150, 200, 250, 300]), w = (U - m.R * I) / m.psi;
  if (m.R * I < 0.08 * U || m.R * I > 0.5 * U || w > 400) return null;
  const p1 = zs('k_maschine', {u: 'ms', frage: T`Wie gross ist die mechanische Zeitkonstante $T_{me}$?`,
    ok: [m.Tme, T`$T_{me} = \frac{R_A J}{\Psi^2}$.`], falsch: [[m.R * m.J / m.psi * 1000, T`$\Psi$ geh\u00f6rt ins Quadrat.`], [m.TA, T`Das ist $T_A = \frac{L_A}{R_A}$.`], [m.J / (m.R * m.psi * m.psi) * 1000, T`$R_A$ geh\u00f6rt in den Z\u00e4hler.`], [m.J * m.psi * m.psi / m.R * 1000, 'Bruch verdreht.']],
    hinweis: T`Einmal $\Psi$ aus $E = \Psi\,\Omega$, einmal aus $M = \Psi\,I_A$.`, zw: T`$T_{me} = \frac{R_A J}{\Psi^2}$.`, weg: [T`$T_{me} = \frac{${zz(m.R)}\cdot ${zz(m.J)}}{${zz(m.psi)}^2}\,\mathrm{s} = ${mitE(m.Tme, 'ms')}$, dazu $T_A = \frac{L_A}{R_A} = ${mitE(m.TA, 'ms')}$.`], chk: {f: 'tme', R: m.R, J: m.J, psi: m.psi}, min: 2});
  const p2 = poleTeil(m, 'k_maschine', T`Gerechnet hast du $T_{me} = ${mitE(m.Tme, 'ms')}$, dazu geh\u00f6rt $T_A = ${mitE(m.TA, 'ms')}$. Wie l\u00e4uft die Drehzahl nach einem Spannungssprung ein?`);
  const p3 = zs('k_maschine', {u: 'rads', frage: T`Die Maschine liegt an $U_A = ${U}\,\mathrm{V}$ und treibt $M_{load} = ${mitE(Mo, 'Nm')}$ an. Welche Drehzahl stellt sich station\u00e4r ein?`,
    ok: [w, T`$\Omega = \frac{U_A - R_A I_A}{\Psi}$ mit $I_A = \frac{M_{load}}{\Psi}$.`], falsch: [[U / m.psi, 'Das ist die Leerlaufdrehzahl.'], [(U + m.R * I) / m.psi, 'Vorzeichen: Die Last bremst.'], [(U - m.R * Mo) / m.psi, 'Drehmoment statt Strom eingesetzt.'], [(U - m.R * I) * m.psi, T`Mit $\Psi$ multipliziert statt geteilt.`]],
    hinweis: 'Zuerst der Laststrom, dann die Masche.', zw: T`$I_A = ${mitE(I, 'A')}$, $R_A I_A = ${mitE(m.R * I, 'V')}$.`, weg: [T`$I_A = \frac{${zz(Mo)}}{${zz(m.psi)}} = ${mitE(I, 'A')}$.`, T`$\Omega = \frac{${U} - ${zz(m.R * I)}}{${zz(m.psi)}} = ${mitE(w, 'rads')}$.`], chk: {f: 'stat', R: m.R, psi: m.psi, U, Mo}, min: 3});
  const kf = pick([0.4, 0.5, 0.6, 0.7, 0.8]);
  const p4 = zs('k_maschine', {u: 'ms', frage: T`Das Feld wird auf $k_f = ${kf}$ geschw\u00e4cht. Wie gross ist $T_{me}$ jetzt?`, ok: [m.Tme / kf ** 2, T`$T_{me,f} = \frac{T_{me}}{k_f^2}$.`],
    falsch: [[m.Tme / kf, T`$\Psi$ steht im Quadrat, also $k_f^2$.`], [m.Tme * kf ** 2, 'Falsche Richtung: Mit weniger Feld wird die Maschine langsamer.'], [m.Tme, T`$T_{me}$ h\u00e4ngt von $\Psi$ ab.`], [m.Tme * kf, 'Falsche Richtung und ohne Quadrat.']],
    hinweis: T`$\Psi_f = k_f\,\Psi$ in $T_{me}$ einsetzen.`, zw: T`$T_{me,f} = \frac{R_A J}{(k_f\Psi)^2}$.`, weg: [T`$T_{me,f} = \frac{${zz(m.Tme)}\,\mathrm{ms}}{${kf}^2} = ${mitE(m.Tme / kf ** 2, 'ms')}$.`], chk: {f: 'feld', kf, Tm: m.Tme}, min: 1});
  return kette('k_maschine', 'Gleichstrommaschine von Grund auf', T`Maschine mit ${m.text}.`, [p1, p2, p3, p4]);
};
GEN.k_strom = () => {
  const m = maschine(), f = pick([1, 2, 4, 5]), TM = pick([0.2, 0.25, 0.5, 1]), a = 0.25 / f, ts = a + TM, wd = +phasenFrequenz(a, TM, 30).toPrecision(3);
  if (m.R > 0.9 && m.R < 1.1) return null;
  const p1 = zs('k_strom', {u: 'ms', frage: T`Welche Nachstellzeit bekommt der PI-Stromregler?`, ok: [m.TA, T`$T_N = T_A$ kompensiert den Pol am blockierten Rotor.`],
    falsch: [[m.Tme, T`$T_{me}$ kommt am blockierten Rotor nicht vor.`], [TM, T`Das Messfilter bleibt im Kreis und bestimmt $\omega_D$.`], [a, 'Die H-Br\u00fccke ist eine kleine Zeitkonstante, sie bleibt im Kreis.'], [m.L * m.R, T`$T_A = \frac{L_A}{R_A}$, nicht $L_A R_A$.`]],
    hinweis: 'Ausgelegt wird am blockierten Rotor. Welche Zeitkonstante hat der Ankerkreis dann?', zw: T`$G_{S,I} = \frac{1/R_A}{1 + sT_A}$.`, weg: [T`$T_N = T_A = \frac{${zz(m.L)}\,\mathrm{mH}}{${zz(m.R)}\,\Omega} = ${mitE(m.TA, 'ms')}$.`], chk: {f: 'tn', R: m.R, L: m.L}, min: 1});
  const p2 = zs('k_strom', {u: 'rads', frage: T`Sch\u00e4tze $\omega_D$ f\u00fcr $\varphi_R = 60^\circ$ mit der Summe der kleinen Zeitkonstanten.`, ok: [Math.tan(PI / 6) / ts * 1000, T`$\omega_D \approx \frac{\tan 30^\circ}{T_\sigma}$.`],
    falsch: [[1000 / ts, T`$\frac{1}{T_\sigma}$ kostet $45^\circ$.`], [Math.tan(PI / 3) / ts * 1000, T`Kosten d\u00fcrfen die Verz\u00f6gerungen $30^\circ$, nicht $60^\circ$.`], [Math.tan(PI / 6) / (1 / f + TM) * 1000, T`Die H-Br\u00fccke z\u00e4hlt mit $T_{PWM}/4$.`], [Math.tan(PI / 6) / TM * 1000, 'Die H-Br\u00fccke fehlt in der Summe.']],
    hinweis: T`Der Integrator kostet $90^\circ$. Wie viel bleibt bis $-120^\circ$?`, zw: T`$T_\sigma = ${zz(a)}\,\mathrm{ms} + ${TM}\,\mathrm{ms} = ${mitE(ts, 'ms')}$.`, weg: [T`$\omega_D \approx \frac{0.577}{${mitE(ts, 'ms')}} = ${mitE(Math.tan(PI / 6) / ts * 1000, 'rads')}$.`, T`Genau gerechnet sind es $${mitE(wd, 'rads')}$.`], chk: {f: 'wd', fk: f, TM}, min: 2});
  const p3 = kpStrom(m, f, TM, wd, T`Genau gerechnet ist die Phase bei $\omega_D = ${zz(wd)}\,\mathrm{rad/s}$ gerade $-120^\circ$. Welches $k_P$ geh\u00f6rt dazu?`);
  const p4 = zs('k_strom', {u: 'ms', frage: T`Der Kreis ist geschlossen. Nach welcher Zeit hat der Strom einen kleinen Sollwertsprung zu 95 % erreicht (LP1-N\u00e4herung)?`, ok: [3000 / wd, T`$G_I \approx \frac{1}{1 + s/\omega_D}$, 95 % nach $\frac{3}{\omega_D}$.`],
    falsch: [[1000 / wd, 'Nach einer Zeitkonstante sind es 63 %.'], [3 * m.TA, T`$T_A$ gilt ohne Regler.`], [2000 * PI / wd, 'Das ist die Dauer einer Schwingung.'], [m.TA, 'Das ist die Zeitkonstante der Strecke.']],
    hinweis: T`Welche Zeitkonstante hat der geschlossene Kreis?`, zw: T`$\frac{1}{\omega_D} = ${mitE(1000 / wd, 'ms')}$.`, weg: [T`$\frac{3}{\omega_D} = \frac{3}{${zz(wd)}}\,\mathrm{s} = ${mitE(3000 / wd, 'ms')}$.`], chk: {f: 'zeit', wd}, min: 1});
  return kette('k_strom', 'Stromregler auslegen', T`Maschine mit ${m.text}, gespeist von einer H-Br\u00fccke mit $U_d = ${m.Ud}\,\mathrm{V}$ und $f_{PWM} = ${f}\,\mathrm{kHz}$. Der Strom l\u00e4uft \u00fcber ein Messfilter mit $T_{M,I} = ${TM}\,\mathrm{ms}$.`, [p1, p2, p3, p4]);
};
GEN.k_drehzahl = () => {
  const psi = pick([0.5, 0.8, 1.2, 1.5, 2]), J = pick([0.05, 0.08, 0.1, 0.2, 0.25, 0.4]), wi = pick([200, 250, 300, 400, 440, 500, 600]), I = pick([15, 20, 25, 30, 40]), Mm = psi * I, Mo = +(Mm * pick([0.2, 0.25, 0.4, 0.5])).toPrecision(2);
  const wd = wi * Math.tan(PI / 6), kP = +(wd * J / psi / Math.cos(PI / 6)).toPrecision(3);
  const p1 = zs('k_drehzahl', {st: 3, frage: T`Die Strecke von $I_A$ zur Drehzahl ist $\frac{K}{s}$. Wie gross ist $K$ (in rad/s\u00b2 pro Ampere)?`, ok: [psi / J, T`$\frac{\Omega}{I_A} = \frac{\Psi}{sJ}$.`],
    falsch: [[J / psi, 'Kehrwert.'], [psi * J, T`$J$ geh\u00f6rt in den Nenner.`], [1 / J, T`$\Psi$ fehlt.`], [1 / (psi * J), T`$\Psi$ geh\u00f6rt in den Z\u00e4hler.`]], hinweis: T`$J\,\dot\Omega = \Psi\,I_A$.`, zw: T`$K = \frac{\Psi}{J}$.`, weg: [T`$K = \frac{${psi}}{${J}} = ${zz(psi / J)}$.`], chk: {f: 'k', psi, J}, min: 1});
  const p2 = kpDrehzahl(psi, J, wi, T`Welches $k_P$ gibt dem P-Drehzahlregler $60^\circ$ Phasenreserve? Die Drehzahlmessung ist schnell.`);
  const p3 = zs('k_drehzahl', {u: 'rads2', frage: T`Beim Hochlauf steht der Stromsollwert an der Grenze. Wie schnell steigt die Drehzahl?`, ok: [(Mm - Mo) / J, T`$\frac{d\Omega}{dt} = \frac{\Psi I_{max} - M_{load}}{J}$.`],
    falsch: [[Mm / J, 'Ohne Last gerechnet.'], [(Mm + Mo) / J, 'Vorzeichen: Die Last bremst.'], [(I - Mo) / J, 'Strom und Drehmoment gemischt.'], [(Mm - Mo) * J, T`Mit $J$ multipliziert statt geteilt.`]], hinweis: 'Was treibt an, was bremst?', zw: T`$\Psi\,I_{max} = ${mitE(Mm, 'Nm')}$.`,
    weg: [T`$\frac{d\Omega}{dt} = \frac{${zz(Mm)} - ${zz(Mo)}}{${J}} = ${mitE((Mm - Mo) / J, 'rads2')}$.`], chk: {f: 'rampe', psi, I, J, Mo}, min: 2});
  const p4 = zs('k_drehzahl', {u: 'rads', frage: T`Die Drehzahl ist angekommen, die Last bleibt. Um wie viel liegt die Drehzahl mit $k_P = ${zz(kP)}\,\mathrm{A\,s}$ unter dem Sollwert?`, ok: [Mo / psi / kP, T`$\Delta\Omega = \frac{I_{Last}}{k_P}$ mit $I_{Last} = \frac{M_{load}}{\Psi}$.`],
    falsch: [[0, 'Das gilt nur ohne Last. Der P-Regler muss den Laststrom dauernd verlangen.'], [Mo / kP, 'Drehmoment statt Strom eingesetzt.'], [Mo / psi * kP, T`Mit $k_P$ multipliziert statt geteilt.`], [I / kP, T`Station\u00e4r fliesst nicht $I_{max}$, sondern nur der Laststrom.`]],
    hinweis: 'Welchen Strom braucht die Last? Woher nimmt ihn ein P-Regler?', zw: T`$I_{Last} = \frac{${zz(Mo)}}{${psi}} = ${mitE(Mo / psi, 'A')}$.`, weg: [T`$\Delta\Omega = \frac{${zz(Mo / psi)}}{${zz(kP)}} = ${mitE(Mo / psi / kP, 'rads')}$.`, 'Ein PI-Regler nach symmetrischem Optimum regelt das aus.'], chk: {f: 'abw', psi, kp: kP, Mo}, min: 2});
  return kette('k_drehzahl', 'Drehzahlregler in der Kaskade', T`Gleichstrommaschine mit $\Psi = ${psi}\,\mathrm{Vs}$ und $J = ${J}\,\mathrm{kgm^2}$, Last $M_{load} = ${mitE(Mo, 'Nm')}$. Der Stromkreis ist $G_I \approx \frac{1}{1 + s/\omega_{D,I}}$ mit $\omega_{D,I} = ${wi}\,\mathrm{rad/s}$, der Stromsollwert ist auf $I_{max} = ${I}\,\mathrm{A}$ begrenzt.`, [p1, p2, p3, p4]);
};
GEN.k_prozessor = () => {
  const TS = pick([0.1, 0.2, 0.25, 0.5, 1]), wd = pick([200, 300, 400, 500, 600, 800, 1000]), TN = pick([8, 10, 15, 20, 25]), p0 = 60, p = wd * TS / 1000 * GRAD, v = 2000 * PI / TS / wd, wh = PI / TS * 1000;
  if (p < 5 || p > 40 || v < 11) return null;
  const p1 = zs('k_prozessor', {st: 3, frage: T`Wievielmal schneller als $\omega_D$ wird abgetastet ($\frac{\omega_S}{\omega_D}$)?`, ok: [v, T`$\omega_S = \frac{2\pi}{T_S}$, verlangt ist mindestens der Faktor 10.`],
    falsch: [[1000 / TS / wd, T`Mit $f_S$ statt $\omega_S$ gerechnet, $2\pi$ fehlt.`], [v / 2, T`Mit $\frac{\omega_S}{2}$ gerechnet.`], [v * 2, 'Doppelt so gross.'], [wd * TS / 1000, T`Das ist $\omega_D T_S$, der Winkel in rad.`]], hinweis: T`Zuerst $\omega_S = \frac{2\pi}{T_S}$.`, zw: T`$\omega_S = ${mitE(2000 * PI / TS, 'rads', 4)}$.`,
    weg: [T`$\frac{\omega_S}{\omega_D} = \frac{${zz(2000 * PI / TS, 4)}}{${wd}} = ${zz(v)}$, die Mindestanforderung 10 ist erf\u00fcllt.`], chk: {f: 'verh', TS, wd}, min: 1});
  const p2 = zs('k_prozessor', {u: 'grad', frage: T`Der Prozessor braucht einen ganzen Takt zum Rechnen. $k_P$ bleibt wie im kontinuierlichen Entwurf. Welche Phasenreserve ist \u00fcbrig?`, ok: [p0 - p, T`$t_d = T_S$, Verlust $\omega_D T_S\cdot 57.3^\circ$.`],
    falsch: [[p0 - p / 2, 'Nur das Halten gez\u00e4hlt, die Rechenzeit fehlt.'], [p, 'Das ist der Verlust, nicht der Rest.'], [p0 - p / GRAD, 'Der Verlust ist im Bogenmass stehen geblieben.'], [p0 + p, 'Totzeit kostet Phase.']], hinweis: T`Halten kostet $\frac{T_S}{2}$. Wie viel mit Rechenzeit?`, zw: T`$\omega_D t_d = ${zz(p / GRAD)}\,\mathrm{rad} = ${mitE(p, 'grad')}$.`,
    weg: [T`$\varphi_R = 60^\circ - ${wd}\cdot ${zz(TS / 1000)}\cdot 57.3^\circ = ${mitE(p0 - p, 'grad')}$.`, T`F\u00fcr $60^\circ$ muss $k_P$ kleiner werden, $T_N$ bleibt.`], chk: {f: 'reserve', td: TS, wd, p0}, min: 2});
  const p3 = zs('k_prozessor', {st: 3, frage: T`Der Regler wird als Trapez-PI programmiert. Mit welchem Faktor (neben $k_P$) wird $e_k + e_{k-1}$ aufaddiert?`, ok: [TS / (2 * TN), T`$\frac{T_S}{2T_N}$.`],
    falsch: [[TS / TN, 'Das ist Euler. Beim Trapez werden zwei Werte addiert.'], [2 * TS / TN, 'Die 2 steht im Nenner.'], [2 * TN / TS, 'Kehrwert.'], [TS * TN / 2, T`$T_N$ steht im Nenner.`]], hinweis: 'Fl\u00e4che eines Trapezes: Breite mal mittlere H\u00f6he.', zw: T`$T_S\cdot\frac{e_k + e_{k-1}}{2}\cdot\frac{1}{T_N}$.`,
    weg: [T`$\frac{T_S}{2T_N} = \frac{${TS}}{2\cdot ${TN}} = ${zz(TS / (2 * TN))}$.`], chk: {f: 'gain', TS, TN}, min: 1});
  const p4 = zs('k_prozessor', {u: 'ms', frage: T`Vor dem AD-Wandler soll ein LP1 bei $\frac{f_S}{2}$ um den Faktor 10 d\u00e4mpfen ($-20\,\mathrm{dB}$). Welche Zeitkonstante?`, ok: [Math.sqrt(99) / wh * 1000, T`$T_{AA} = \frac{\sqrt{A^2 - 1}}{\omega_{St}}$, das sind $3.2\,T_S$.`],
    falsch: [[1000 / wh, T`$T = \frac{1}{\omega_{St}}$ d\u00e4mpft nur um $\sqrt2$.`], [Math.sqrt(99) / (2 * wh) * 1000, T`Mit $f_S$ statt mit $\frac{f_S}{2}$ gerechnet.`], [99 / wh * 1000, 'Die Wurzel fehlt.'], [TS / 2, T`Das ist die Totzeit des Haltens.`]], hinweis: T`$\omega_{St} = \frac{\omega_S}{2} = \frac{\pi}{T_S}$.`, zw: T`$\omega_{St} = ${mitE(wh, 'rads', 4)}$, $\sqrt{10^2 - 1} = 9.95$.`,
    weg: [T`$T_{AA} = \frac{9.95}{${zz(wh, 4)}\,\mathrm{rad/s}} = ${mitE(Math.sqrt(99) / wh * 1000, 'ms')}$.`, T`Bei $\omega_D$ kostet das $${mitE(Math.atan(wd * Math.sqrt(99) / wh) * GRAD, 'grad')}$: lieber schneller abtasten als st\u00e4rker filtern.`], chk: {f: 'aa', fs: 1 / TS, A: 10, ms: 1}, min: 2});
  return kette('k_prozessor', 'Vom kontinuierlichen Entwurf auf den Prozessor', T`Ein PI-Regler ist kontinuierlich ausgelegt: $\omega_D = ${wd}\,\mathrm{rad/s}$, $\varphi_R = 60^\circ$, $T_N = ${TN}\,\mathrm{ms}$. Er soll mit $T_S = ${TS}\,\mathrm{ms}$ auf einem Prozessor laufen.`, [p1, p2, p3, p4]);
};
GEN.k_zpol = () => {
  const K = pick([2, 4, 5, 10, 20, 50, 100]), TS = pick([1, 2, 4, 5, 10, 20]), x = pick([0.2, 0.3, 0.4, 0.6, 0.7, 1.4, 1.6, 2.4]), kP = +(x * 1000 / (K * TS)).toPrecision(3), z = 1 - kP * K * TS / 1000, z0 = pick([0, 0.5, 0.6, 0.8]), k = (1 - z0) * 1000 / (K * TS);
  if (kP > 500) return null;
  const art = Math.abs(z) > 1 ? 'instabil' : z < 0 ? 'springt' : 'glatt';
  const SATZ = {glatt: ['Ohne \u00dcberschwingen, der Fehler wird jeden Takt kleiner', T`Verlangt $0 < z < 1$.`], springt: ['Er springt bei jedem Takt \u00fcber den Sollwert, wird aber ruhig', T`Verlangt $-1 < z < 0$.`], takt: ['Er ist nach einem Takt am Ziel', T`Verlangt $z = 0$.`], instabil: ['Er schaukelt sich auf', T`Verlangt $\lvert z\rvert > 1$.`]};
  const p1 = polZ(K, TS, kP, T`Wo liegt der Pol des geschlossenen Kreises?`);
  const p2 = ws('k_zpol', {frage: T`Der Pol liegt bei $z = ${zz(z)}$. Wie antwortet der Kreis auf einen Sollwertsprung?`, ok: [art, SATZ[art][0], T`Der Fehler wird jeden Takt mit $z = ${zz(z)}$ multipliziert.`], falsch: Object.keys(SATZ).filter(q => q !== art).map(q => [q, ...SATZ[q]]),
    hinweis: T`Der Fehler nach $k$ Takten ist $z^k$ mal der Fehler am Anfang.`, zw: T`$z^2 = ${zz(z * z)}$, $z^3 = ${zz(z ** 3)}$.`, weg: [T`$e_k = z^k\,e_0$ mit $z = ${zz(z)}$.`, SATZ[art][1]], chk: {f: 'art', z}, min: 1});
  const p3 = grenzeZ(K, TS, T`Ab welchem $k_P$ ist der Kreis instabil?`);
  const p4 = zs('k_zpol', {st: 3, frage: T`Welches $k_P$ legt den Pol auf $z = ${z0}$?`, ok: [k, T`$k_P = \frac{1 - z}{K T_S}$.`], falsch: [[(1 + z0) * 1000 / (K * TS), T`Vorzeichen: $z = 1 - k_P K T_S$ aufl\u00f6sen.`], z0 && [z0 * 1000 / (K * TS), T`Die 1 fehlt.`], [(1 - z0) / K, T`$T_S$ vergessen.`], [2000 / (K * TS), 'Das ist die Stabilit\u00e4tsgrenze.'], [k / 2, 'Halb so gross: Der Pol liegt dann n\u00e4her bei 1.']],
    hinweis: T`$z = 1 - k_P K T_S$.`, zw: T`$K T_S = ${zz(K * TS / 1000)}$.`, weg: [T`$k_P = \frac{${zz(1 - z0)}}{${zz(K * TS / 1000)}} = ${zz(k)}$.`], chk: {f: 'wunschz', K, TS, z0}, min: 2});
  return kette('k_zpol', 'P-Regler im Takt', T`Strecke $\frac{${K}}{s}$ mit Halteglied, Abtastzeit $T_S = ${TS}\,\mathrm{ms}$, P-Regler mit $k_P = ${zz(kP)}$.`, [p1, p2, p3, p4]);
};
GEN.k_totzeit = () => {
  const K = pick([0.5, 2, 4, 5, 8, 10, 20]), td = pick([0.02, 0.05, 0.1, 0.2, 0.5, 2]), w = PI / 6 / td, f = pick([1.5, 2, 2.5]), rest = 90 - 30 * f;
  const p1 = zs('k_totzeit', {u: 'rads', frage: T`Bei welcher Frequenz $\omega_D$ ist die Phase des offenen Kreises $-120^\circ$?`, ok: [w, T`Integrator $-90^\circ$, der Totzeit bleiben $30^\circ = \frac{\pi}{6}$.`],
    falsch: [[2 * w, T`$60^\circ$ ist die Reserve, der Totzeit bleiben nur $30^\circ$.`], [3 * w, T`Dort ist die Phase schon $-180^\circ$.`], [30 / td, T`$30^\circ$ in Grad eingesetzt, es braucht rad.`], [1 / td, T`$\omega t_d = 1$ kostet $57^\circ$.`]], hinweis: 'Wie viel Phase nimmt der Integrator, wie viel bleibt f\u00fcr die Totzeit?', zw: T`$\omega_D t_d = \frac{\pi}{6} = 0.524$.`,
    weg: [T`$\omega_D = \frac{0.524}{${zz(td)}\,\mathrm{s}} = ${mitE(w, 'rads')}$.`], chk: {f: 'totw', td}, min: 2});
  const p2 = kpTot(K, td, T`Welches $k_P$ gibt $\varphi_R = 60^\circ$?`);
  const p3 = zs('k_totzeit', {st: 3, frage: T`Ab welchem $k_P$ wird der Kreis instabil?`, ok: [3 * w / K, T`$-180^\circ$ bei $\omega_\pi t_d = \frac\pi2$, der Faktor 3 gegen\u00fcber $\varphi_R = 60^\circ$.`],
    falsch: [['inf', 'Das gilt nur ohne Totzeit.', 'Es gibt keine Grenze'], [6 * w / K, T`Der Integrator bringt schon $90^\circ$, der Totzeit bleiben $90^\circ$.`], [3 * w, T`Das ist $\omega_\pi$. Noch durch $K$ teilen.`], [2 * w / K, T`Dort ist die Phasenreserve noch $30^\circ$.`]], hinweis: T`Wo erreicht die Phase $-180^\circ$?`, zw: T`$\omega_\pi = \frac{\pi/2}{t_d} = ${mitE(3 * w, 'rads')}$.`,
    weg: [T`$k_P = \frac{\omega_\pi}{K} = \frac{${zz(3 * w)}}{${zz(K)}} = ${zz(3 * w / K)}$.`], chk: {f: 'totgrenze', K, td}, min: 2});
  const p4 = zs('k_totzeit', {u: 'grad', frage: T`$k_P$ bleibt auf dem Wert f\u00fcr $60^\circ$, aber die Totzeit w\u00e4chst auf das ${zz(f)}-fache. Welche Phasenreserve bleibt?`, ok: [rest, T`$\omega_D$ bleibt, die Totzeit kostet jetzt $${zz(30 * f)}^\circ$.`],
    falsch: [[60, 'Der Betrag bleibt, die Phase nicht.'], [60 / f, 'Die Reserve teilt sich nicht, abgezogen wird der Winkel der Totzeit.'], [30 * f, 'Das ist der Winkel der Totzeit, nicht der Rest.'], [180 - 90 - 60 * f > 0 ? 180 - 90 - 60 * f : 0, T`Die alte Totzeit kostete $30^\circ$, nicht $60^\circ$.`], [90, 'Das w\u00e4re die Reserve ohne Totzeit.']],
    hinweis: T`\u00c4ndert die Totzeit $\omega_D$? Wie viel kostet sie dort jetzt?`, zw: T`Vorher $30^\circ$, jetzt $${zz(f)}\cdot 30^\circ = ${zz(30 * f)}^\circ$.`, weg: [T`$\varphi_R = 180^\circ - 90^\circ - ${zz(30 * f)}^\circ = ${zz(rest)}^\circ$.`], chk: {f: 'totrest', x: f}, min: 2});
  return kette('k_totzeit', 'Strecke mit Totzeit', T`Strecke $\frac{${K}}{s}\,e^{-s\cdot ${zz(td)}\,\mathrm{s}}$ mit P-Regler $k_P$.`, [p1, p2, p3, p4]);
};
GEN.k_vorst = () => {
  const {U0, U1, m0} = spannung(), d = U1 - U0, k0 = pick([0.005, 0.008, 0.01, 0.012, 0.02, 0.025]);
  const p1 = zs('k_vorst', {u: 'V', frage: T`Zuerst ohne Vorsteuerung: Um wie viel \u00e4ndert sich $U_A$ im ersten Moment?`, ok: [m0 * d, T`$\Delta U_A = m_0\,\Delta U_d$.`],
    falsch: [[d, T`Nur der Anteil $m_0$ liegt am Motor.`], [-m0 * d, 'Vorzeichen verdreht.'], [d / m0, T`Durch $m_0$ geteilt statt multipliziert.`], [(1 - m0) * d, T`Der Anteil am Motor ist $m_0$.`]], hinweis: T`$m$ bleibt im ersten Moment stehen.`, zw: T`$\Delta U_d = ${zz(d, 4)}\,\mathrm{V}$.`,
    weg: [T`$\Delta U_A = ${m0}\cdot(${zz(d, 4)}\,\mathrm{V}) = ${mitE(m0 * d, 'V')}$.`], chk: {f: 'ohne', U0, U1, m0}, min: 1});
  const p2 = vorDm(U0, U1, m0, T`Welches $\Delta m$ gibt die lineare Vorsteuerung dazu (ohne Begrenzung)?`);
  const p3 = vorRest(U0, U1, m0, T`Welcher Fehler in $U_A$ bleibt mit dieser Vorsteuerung?`);
  const p4 = kpUd(U0, U1, k0, T`Bleibt $U_d$ auf dem neuen Wert, soll auch der Stromregler folgen. Bei $${U0}\,\mathrm{V}$ war $k_P = ${k0}\,\mathrm{A^{-1}}$. Welches $k_P$ h\u00e4lt $\omega_D$?`);
  return kette('k_vorst', T`Sprung in der Zwischenkreisspannung`, T`Eine H-Br\u00fccke l\u00e4uft mit $m_0 = ${m0}$ an $U_d = ${U0}\,\mathrm{V}$. Dann springt $U_d$ auf $${U1}\,\mathrm{V}$.`, [p1, p2, p3, p4]);
};

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, BLITZ, RF, Fr, F, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
