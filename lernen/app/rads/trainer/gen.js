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
const dez = x => { x = F(x); return x.d === 1 ? String(x.n) : String(x.n / x.d).replace('.', '{,}'); };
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
    ['Ein Pol bei $+0{,}1$ ist harmlos, weil er so klein ist.', false, 'Jeder Pol rechts gibt einen wachsenden Anteil $e^{0{,}1\\,t}$. Instabil.'],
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
    ['Nullstellen rechts lassen sich durch Polvorgabe nicht entfernen.', true, 'Die Zustandsr\u00fcckf\u00fchrung verschiebt nur Pole.']]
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

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, BLITZ, RF, Fr, F, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
