// Rechenkern des Baukastens: Zahlen, Schaltungsnetz (MNA fuer DC, AC und Zeitverlauf), Blockschaltbild (exakt mit Bruechen).
// Laeuft im Browser (window.KERN) und in Node (module.exports).
(function (root) {
'use strict';
const GMIN = 1e-12, GOFF = 1e-9;

// ---------- Zahlen ein- und ausgeben ----------
const PRAEF = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, '\u00b5'], [1e-9, 'n'], [1e-12, 'p']];
const FAKTOR = {G: 1e9, M: 1e6, k: 1e3, K: 1e3, '': 1, m: 1e-3, u: 1e-6, '\u00b5': 1e-6, '\u03bc': 1e-6, n: 1e-9, p: 1e-12};
function zahl(s) {
  if (typeof s === 'number') return s;
  let t = String(s == null ? '' : s).trim().replace(/\s+/g, '').replace(/,/g, '.');
  t = t.replace(/(ohm|\u03a9|hz|v|a|f|h|s|w|var|va|\u00b0)$/i, '');
  const m = t.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([GMkKmu\u00b5\u03bcnp]?)$/);
  if (!m) return NaN;
  return parseFloat(m[1]) * FAKTOR[m[2]];
}
function sig(x, d) {
  if (!isFinite(x)) return String(x);
  let s = Number(x.toPrecision(d)).toString();
  if (/e/.test(s)) s = Number(x.toPrecision(d)).toExponential().replace(/\.?0+e/, 'e');
  return s.replace('.', ',');
}
function si(x, einheit, d) {
  d = d || 3; einheit = einheit || '';
  if (!isFinite(x)) return '\u2013';
  if (x === 0 || Math.abs(x) < 1e-13) return '0 ' + einheit;
  const a = Math.abs(x);
  for (const [f, p] of PRAEF) if (a >= f * 0.9995) return sig(x / f, d) + ' ' + p + einheit;
  return sig(x / 1e-12, d) + ' p' + einheit;
}

// ---------- Lineare Gleichungssysteme ----------
function loeseR(A, b, n) {
  for (let k = 0; k < n; k++) {
    let p = k, m = Math.abs(A[k * n + k]);
    for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > m) { m = v; p = i; } }
    if (m < 1e-20) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const piv = A[k * n + k];
    for (let i = k + 1; i < n; i++) {
      const f = A[i * n + k] / piv; if (f === 0) continue;
      for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j];
      b[i] -= f * b[k];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  return x;
}
function loeseC(Ar, Ai, br, bi, n) {
  for (let k = 0; k < n; k++) {
    let p = k, m = Math.hypot(Ar[k * n + k], Ai[k * n + k]);
    for (let i = k + 1; i < n; i++) { const v = Math.hypot(Ar[i * n + k], Ai[i * n + k]); if (v > m) { m = v; p = i; } }
    if (m < 1e-20) return null;
    if (p !== k) {
      for (let j = 0; j < n; j++) { let t = Ar[k * n + j]; Ar[k * n + j] = Ar[p * n + j]; Ar[p * n + j] = t; t = Ai[k * n + j]; Ai[k * n + j] = Ai[p * n + j]; Ai[p * n + j] = t; }
      let t = br[k]; br[k] = br[p]; br[p] = t; t = bi[k]; bi[k] = bi[p]; bi[p] = t;
    }
    const pr = Ar[k * n + k], pi = Ai[k * n + k], q = pr * pr + pi * pi;
    for (let i = k + 1; i < n; i++) {
      const ar = Ar[i * n + k], ai = Ai[i * n + k];
      if (ar === 0 && ai === 0) continue;
      const fr = (ar * pr + ai * pi) / q, fi = (ai * pr - ar * pi) / q;
      for (let j = k; j < n; j++) {
        const cr = Ar[k * n + j], ci = Ai[k * n + j];
        Ar[i * n + j] -= fr * cr - fi * ci; Ai[i * n + j] -= fr * ci + fi * cr;
      }
      const cr = br[k], ci = bi[k];
      br[i] -= fr * cr - fi * ci; bi[i] -= fr * ci + fi * cr;
    }
  }
  const xr = new Float64Array(n), xi = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sr = br[i], s_i = bi[i];
    for (let j = i + 1; j < n; j++) { const ar = Ar[i * n + j], ai = Ai[i * n + j]; sr -= ar * xr[j] - ai * xi[j]; s_i -= ar * xi[j] + ai * xr[j]; }
    const dr = Ar[i * n + i], di = Ai[i * n + i], q = dr * dr + di * di;
    xr[i] = (sr * dr + s_i * di) / q; xi[i] = (s_i * dr - sr * di) / q;
  }
  return [xr, xi];
}

// ---------- Schaltung ----------
// Element: {t, a:[x,y], b:[x,y], name, ...}. Typen:
// W Draht, R (R), L (L), C (C), U Gleichspannung (U, a = Plus), UAC Wechselspannung (U eff, phi Grad, a = Plus),
// I Gleichstrom (I, fliesst bei a aus der Quelle), IAC (I eff, phi), D Diode (Uf, Ron, a = Anode),
// S Schalter (modus zu|offen|pwm, f, D), VM Voltmeter (u_a - u_b), AM Amperemeter (Strom von a nach b).
const ZWEIG = {U: 1, UAC: 1, AM: 1};
const k2 = p => p[0] + ',' + p[1];
function netz(sch) {
  const el = sch.el || [], par = {}, pts = {};
  const find = k => { while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; } return k; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  const add = p => { const k = k2(p); if (!(k in par)) { par[k] = k; pts[k] = p; } return k; };
  el.forEach(e => { add(e.a); add(e.b); });
  if (sch.gnd) add(sch.gnd);
  for (const e of el) {
    if (e.t !== 'W') continue;
    uni(k2(e.a), k2(e.b));
    const [x1, y1] = e.a, [x2, y2] = e.b;
    for (const k in pts) {
      const [x, y] = pts[k];
      const zw = (x1 === x2 && x === x1 && y > Math.min(y1, y2) && y < Math.max(y1, y2)) || (y1 === y2 && y === y1 && x > Math.min(x1, x2) && x < Math.max(x1, x2));
      if (zw) uni(k, k2(e.a));
    }
  }
  const idx = {}; let n = 0;
  const knoten = {};
  for (const k in par) { const r = find(k); if (!(r in idx)) idx[r] = n++; knoten[k] = idx[r]; }
  const hinweise = [];
  let g = -1;
  if (sch.gnd) {
    g = knoten[k2(sch.gnd)];
    if (!el.some(e => knoten[k2(e.a)] === g || knoten[k2(e.b)] === g)) hinweise.push('Die Masse h\u00e4ngt an keinem Element.');
  }
  if (g < 0) {
    const q = el.find(e => /^(U|UAC|I|IAC)$/.test(e.t)) || el.find(e => e.t !== 'W');
    g = q ? knoten[k2(q.b)] : 0;
    if (el.length) hinweise.push('Keine Masse gesetzt: Bezugsknoten ist der Minuspol der ersten Quelle.');
  }
  const els = el.filter(e => e.t !== 'W').map(e => Object.assign({}, e, {na: knoten[k2(e.a)], nb: knoten[k2(e.b)]}));
  return {n, g, el: els, knoten, hinweise};
}

function wQuelle(e, modus, w, t) {
  // Wert einer Quelle: [re, im]
  const ac = e.t === 'UAC' || e.t === 'IAC', v = zahl(e.t[0] === 'U' ? e.U : e.I);
  if (modus === 'dc') return ac ? [0, 0] : [v, 0];
  if (modus === 'ac') { if (!ac) return [0, 0]; const ph = (zahl(e.phi) || 0) * Math.PI / 180; return [v * Math.cos(ph), v * Math.sin(ph)]; }
  if (!ac) return [v, 0];
  return [Math.SQRT2 * v * Math.cos(w * t + (zahl(e.phi) || 0) * Math.PI / 180), 0];
}
function schalterZu(e, modus, t) {
  const m = e.modus || 'pwm';
  if (m === 'zu') return true;
  if (m === 'offen') return false;
  if (modus !== 'tr') return false;
  const f = zahl(e.f), D = zahl(e.D);
  if (!(f > 0)) return false;
  const ph = t * f - Math.floor(t * f + 1e-9);
  return ph < D - 1e-9;
}

// Ein Loesungsschritt. st: {modus, w, t, dt, iL:{}, uC:{}, dz:{}} -> Knotenspannungen und Zweigstroeme
function schritt(nz, st) {
  const N = nz.n - 1, row = k => (k === nz.g ? -1 : k < nz.g ? k : k - 1);
  const br = {}; let m = 0;
  for (const e of nz.el) if (ZWEIG[e.t] || (e.t === 'L' && st.modus === 'dc')) br[e.name] = N + m++;
  const n = N + m, ac = st.modus === 'ac';
  const Ar = new Float64Array(n * n), Ai = ac ? new Float64Array(n * n) : null;
  const zr = new Float64Array(n), zi = ac ? new Float64Array(n) : null;
  const A = (r, c, vr, vi) => { if (r < 0 || c < 0) return; Ar[r * n + c] += vr; if (ac) Ai[r * n + c] += vi || 0; };
  const Z = (r, vr, vi) => { if (r < 0) return; zr[r] += vr; if (ac) zi[r] += vi || 0; };
  const G = (a, b, gr, gi) => { const ra = row(a), rb = row(b); A(ra, ra, gr, gi); A(rb, rb, gr, gi); A(ra, rb, -gr, -(gi || 0)); A(rb, ra, -gr, -(gi || 0)); };
  const J = (a, b, jr, ji) => { Z(row(a), -jr, -(ji || 0)); Z(row(b), jr, ji || 0); };
  const V = (k, a, b, vr, vi) => { const ra = row(a), rb = row(b); A(ra, k, 1); A(rb, k, -1); A(k, ra, 1); A(k, rb, -1); Z(k, vr, vi); };
  for (let i = 0; i < N; i++) A(i, i, GMIN);
  const w = st.w;
  for (const e of nz.el) {
    const a = e.na, b = e.nb;
    switch (e.t) {
      case 'R': G(a, b, 1 / zahl(e.R)); break;
      case 'L':
        if (st.modus === 'dc') V(br[e.name], a, b, 0, 0);
        else if (ac) G(a, b, 0, -1 / (w * zahl(e.L)));
        else { const g = st.dt / zahl(e.L); G(a, b, g); J(a, b, st.iL[e.name] || 0); }
        break;
      case 'C':
        if (ac) G(a, b, 0, w * zahl(e.C));
        else if (st.modus === 'tr') { const g = zahl(e.C) / st.dt; G(a, b, g); J(a, b, -g * (st.uC[e.name] || 0)); }
        break;
      case 'U': case 'UAC': { const q = wQuelle(e, st.modus, w, st.t); V(br[e.name], a, b, q[0], q[1]); break; }
      case 'AM': V(br[e.name], a, b, 0, 0); break;
      case 'I': case 'IAC': { const q = wQuelle(e, st.modus, w, st.t); J(a, b, -q[0], -q[1]); break; }
      case 'D':
        if (st.dz[e.name]) { const ron = zahl(e.Ron), uf = zahl(e.Uf) || 0; G(a, b, 1 / ron); J(a, b, -uf / ron); }
        else G(a, b, GOFF);
        break;
      case 'S': G(a, b, schalterZu(e, st.modus, st.t) ? 1 / 1e-3 : GOFF); break;
      default: break;
    }
  }
  let x;
  if (ac) { const r = loeseC(Ar, Ai, zr, zi, n); if (!r) return null; x = r; }
  else { const r = loeseR(Ar, zr, n); if (!r) return null; x = [r, new Float64Array(n)]; }
  const v = k => (k === nz.g ? [0, 0] : [x[0][row(k)], x[1][row(k)]]);
  return {v, br, x};
}

function stroeme(nz, st, s) {
  // Spannung u = v(a) - v(b) und Strom i von a nach b durch das Element
  const out = {};
  for (const e of nz.el) {
    const va = s.v(e.na), vb = s.v(e.nb), u = [va[0] - vb[0], va[1] - vb[1]];
    let i = [0, 0];
    switch (e.t) {
      case 'R': i = [u[0] / zahl(e.R), u[1] / zahl(e.R)]; break;
      case 'L':
        if (st.modus === 'dc') i = [s.x[0][s.br[e.name]], 0];
        else if (st.modus === 'ac') { const y = 1 / (st.w * zahl(e.L)); i = [u[1] * y, -u[0] * y]; }
        else i = [(st.iL[e.name] || 0) + st.dt / zahl(e.L) * u[0], 0];
        break;
      case 'C':
        if (st.modus === 'ac') { const y = st.w * zahl(e.C); i = [-u[1] * y, u[0] * y]; }
        else if (st.modus === 'tr') i = [zahl(e.C) / st.dt * (u[0] - (st.uC[e.name] || 0)), 0];
        else i = [u[0] * GMIN, 0];
        break;
      case 'U': case 'UAC': case 'AM': { const k = s.br[e.name]; i = [s.x[0][k], s.x[1][k]]; break; }
      case 'I': case 'IAC': { const q = wQuelle(e, st.modus, st.w, st.t); i = [-q[0], -q[1]]; break; }
      case 'D':
        if (st.dz[e.name]) { const ron = zahl(e.Ron), uf = zahl(e.Uf) || 0; i = [(u[0] - uf) / ron, 0]; }
        else i = [u[0] * GOFF, 0];
        break;
      case 'S': { const g = schalterZu(e, st.modus, st.t) ? 1e3 : GOFF; i = [u[0] * g, u[1] * g]; break; }
      default: break;
    }
    out[e.name] = {u, i};
  }
  return out;
}

function loeseMitDioden(nz, st) {
  const dioden = nz.el.filter(e => e.t === 'D');
  for (let it = 0; it < 40; it++) {
    const s = schritt(nz, st);
    if (!s) return null;
    const r = stroeme(nz, st, s);
    let wechsel = false;
    for (const e of dioden) {
      const ein = !!st.dz[e.name], x = r[e.name];
      if (ein && x.i[0] < -1e-9) { st.dz[e.name] = false; wechsel = true; }
      else if (!ein && x.u[0] > (zahl(e.Uf) || 0) + 1e-9) { st.dz[e.name] = true; wechsel = true; }
    }
    if (!wechsel) return {s, r};
  }
  const s = schritt(nz, st);
  return s ? {s, r: stroeme(nz, st, s)} : null;
}

function pruefeNetz(sch) {
  const f = [];
  const namen = {};
  for (const e of sch.el || []) {
    if (e.t === 'W') continue;
    if (namen[e.name]) f.push('Name doppelt: ' + e.name); namen[e.name] = 1;
    const need = {R: ['R'], L: ['L'], C: ['C'], U: ['U'], UAC: ['U'], I: ['I'], IAC: ['I'], D: ['Uf', 'Ron']}[e.t] || [];
    for (const p of need) { const v = zahl(e[p]); if (!isFinite(v)) f.push(`${e.name}: Wert ${p} unlesbar`); else if (p !== 'Uf' && p !== 'U' && p !== 'I' && !(v > 0)) f.push(`${e.name}: ${p} muss gr\u00f6sser als 0 sein`); }
    if (e.t === 'S' && (e.modus || 'pwm') === 'pwm') { if (!(zahl(e.f) > 0)) f.push(`${e.name}: Frequenz fehlt`); const D = zahl(e.D); if (!(D >= 0 && D <= 1)) f.push(`${e.name}: Tastgrad zwischen 0 und 1`); }
  }
  return f;
}

// Gleich- oder Wechselstromanalyse
function analyse(sch, modus) {
  const fehler = pruefeNetz(sch);
  if (fehler.length) return {fehler};
  const nz = netz(sch);
  if (!nz.el.length) return {fehler: ['Die Schaltung ist leer.']};
  const f = zahl(sch.f) || 50;
  if (modus === 'ac' && !nz.el.some(e => e.t === 'UAC' || e.t === 'IAC')) return {fehler: ['F\u00fcr die Wechselstromanalyse braucht es eine Wechselquelle.']};
  const st = {modus, w: 2 * Math.PI * f, t: 0, dt: 0, iL: {}, uC: {}, dz: {}};
  const hinweise = nz.hinweise.slice();
  if (modus === 'ac' && nz.el.some(e => e.t === 'D')) hinweise.push('Dioden sind in der Wechselstromanalyse nicht linear: hier als offen gerechnet. F\u00fcr Gleichrichter den Zeitverlauf nehmen.');
  if (nz.el.some(e => e.t === 'S' && (e.modus || 'pwm') === 'pwm')) hinweise.push('Takt-Schalter sind hier offen gerechnet. Ihre Wirkung zeigt der Zeitverlauf.');
  let erg;
  if (modus === 'ac') { const s = schritt(nz, st); erg = s && {s, r: stroeme(nz, st, s)}; }
  else erg = loeseMitDioden(nz, st);
  if (!erg) return {fehler: ['Die Schaltung ist so nicht l\u00f6sbar. H\u00e4ufige Ursachen: Spannungsquellen parallel oder in einer Masche ohne Widerstand, Stromquelle ohne geschlossenen Kreis.']};
  const knoten = {};
  for (const k in nz.knoten) { const v = erg.s.v(nz.knoten[k]); knoten[k] = v; }
  return {modus, f, nz, werte: erg.r, knoten, hinweise};
}

// Zeitverlauf mit Rueckwaerts-Euler, Start mit leeren Speichern
function zeitPerioden(sch, nz) {
  let tp = 0;
  for (const e of nz.el) {
    if (e.t === 'S' && (e.modus || 'pwm') === 'pwm' && zahl(e.f) > 0) tp = Math.max(tp, 1 / zahl(e.f));
    if (e.t === 'UAC' || e.t === 'IAC') tp = Math.max(tp, 1 / (zahl(sch.f) || 50));
  }
  return tp;
}
function zeit(sch, opt) {
  opt = opt || {};
  const fehler = pruefeNetz(sch);
  if (fehler.length) return {fehler};
  const nz = netz(sch);
  if (!nz.el.length) return {fehler: ['Die Schaltung ist leer.']};
  const T = zahl(opt.T || sch.T) || 0.01;
  let dtS = Infinity;
  for (const e of nz.el) if (e.t === 'S' && (e.modus || 'pwm') === 'pwm' && zahl(e.f) > 0) dtS = Math.min(dtS, 1 / zahl(e.f) / 200);
  if (nz.el.some(e => e.t === 'UAC' || e.t === 'IAC')) dtS = Math.min(dtS, 1 / (zahl(sch.f) || 50) / 400);
  let dt = zahl(opt.dt) || Math.min(dtS, T / 4000);
  let N = Math.ceil(T / dt - 1e-9);
  const MAX = opt.max || 200000;
  const hinweise = nz.hinweise.slice();
  if (N > MAX) { N = MAX; dt = T / N; hinweise.push('Zeitschritt vergr\u00f6ssert, damit die Rechnung schnell bleibt. K\u00fcrzere Simulationszeit w\u00e4hlen f\u00fcr feinere Aufl\u00f6sung.'); }
  const st = {modus: 'tr', w: 2 * Math.PI * (zahl(sch.f) || 50), t: 0, dt, iL: {}, uC: {}, dz: {}};
  const spuren = [];
  for (const e of nz.el) {
    if (e.t === 'VM') spuren.push({name: e.name, g: 'u', el: e.name});
    if (e.t === 'AM') spuren.push({name: e.name, g: 'i', el: e.name});
  }
  for (const e of nz.el) {
    if (e.t === 'L') spuren.push({name: 'i_' + e.name, g: 'i', el: e.name});
    if (e.t === 'C') spuren.push({name: 'u_' + e.name, g: 'u', el: e.name});
  }
  const t = new Float64Array(N + 1);
  spuren.forEach(s => { s.w = new Float64Array(N + 1); });
  for (let k = 1; k <= N; k++) {
    st.t = k * dt;
    const erg = loeseMitDioden(nz, st);
    if (!erg) return {fehler: [`Die Schaltung ist bei t = ${si(st.t, 's')} nicht l\u00f6sbar. H\u00e4ufige Ursachen: Spannungsquellen parallel, Spule mit offenem Kreis beim Ausschalten (Freilaufdiode fehlt?).`]};
    for (const e of nz.el) {
      if (e.t === 'L') st.iL[e.name] = erg.r[e.name].i[0];
      if (e.t === 'C') st.uC[e.name] = erg.r[e.name].u[0];
    }
    t[k] = st.t;
    for (const s of spuren) s.w[k] = s.g === 'u' ? erg.r[s.el].u[0] : erg.r[s.el].i[0];
  }
  const tp = zeitPerioden(sch, nz);
  const fenster = tp > 0 && tp < T ? [T - tp, T] : null;
  return {t, spuren, dt, T, fenster, hinweise, nz};
}

function kennwerte(t, w, t0, t1) {
  let i0 = 0; while (i0 < t.length - 1 && t[i0] < t0 - 1e-15) i0++;
  let i1 = t.length - 1; while (i1 > 0 && t[i1] > t1 + 1e-15) i1--;
  let s = 0, q = 0, mn = Infinity, mx = -Infinity, tmx = t[i0];
  for (let k = i0; k <= i1; k++) { if (w[k] > mx) { mx = w[k]; tmx = t[k]; } if (w[k] < mn) mn = w[k]; }
  for (let k = i0 + 1; k <= i1; k++) { const h = t[k] - t[k - 1]; s += h * w[k]; q += h * w[k] * w[k]; }
  // Rueckwaerts-Euler: Wert gilt fuer das ganze Intervall davor (stimmt fuer Rechteckpulse exakt)
  const d = t[i1] - t[i0];
  return {mittel: d > 0 ? s / d : w[i1], eff: d > 0 ? Math.sqrt(q / d) : Math.abs(w[i1]), min: mn, max: mx, pp: mx - mn, tmax: tmx, end: w[t.length - 1]};
}
function wertBei(t, w, tz) {
  if (tz <= t[0]) return w[0];
  for (let k = 1; k < t.length; k++) if (t[k] >= tz) { const a = (tz - t[k - 1]) / (t[k] - t[k - 1]); return w[k - 1] + a * (w[k] - w[k - 1]); }
  return w[t.length - 1];
}

// Einheitliche Messung fuer Aufgaben und Pruefungen
function messen(sch, spec, cache) {
  cache = cache || {};
  if (spec.an === 'tf' || spec.an === 'sp') return messenBsb(sch, spec, cache);
  if (spec.an === 'tr') {
    const key = 'tr' + (spec.T || '');
    const z = cache[key] || (cache[key] = zeit(sch, {T: spec.T}));
    if (z.fehler) return NaN;
    const s = z.spuren.find(x => x.name === spec.el);
    if (!s) return NaN;
    if (spec.g === 'wert') return wertBei(z.t, s.w, spec.t);
    const fw = spec.ganz || !z.fenster ? [0, z.T] : z.fenster;
    return kennwerte(z.t, s.w, fw[0], fw[1])[spec.g];
  }
  const a = cache[spec.an] || (cache[spec.an] = analyse(sch, spec.an));
  if (a.fehler) return NaN;
  const x = a.werte[spec.el];
  if (!x) return NaN;
  const e = a.nz.el.find(q => q.name === spec.el);
  const quelle = /^(U|UAC|I|IAC)$/.test(e.t);
  const iab = [-x.i[0], -x.i[1]];
  const haupt = e.t === 'AM' ? x.i : x.u;
  switch (spec.g) {
    case 'u': return x.u[0];
    case 'i': return x.i[0];
    case 'iab': return iab[0];
    case 'p': return quelle ? x.u[0] * iab[0] + x.u[1] * iab[1] : x.u[0] * x.i[0] + x.u[1] * x.i[1];
    case 'q': return quelle ? x.u[1] * iab[0] - x.u[0] * iab[1] : x.u[1] * x.i[0] - x.u[0] * x.i[1];
    case 'lambda': { const P = x.u[0] * iab[0] + x.u[1] * iab[1], S = Math.hypot(...x.u) * Math.hypot(...iab); return S > 0 ? P / S : NaN; }
    case 'betrag': return Math.hypot(haupt[0], haupt[1]);
    case 'phase': return Math.atan2(haupt[1], haupt[0]) * 180 / Math.PI;
    case 'ibetrag': return Math.hypot(...(quelle ? iab : x.i));
    case 'iphase': { const q = quelle ? iab : x.i; return Math.atan2(q[1], q[0]) * 180 / Math.PI; }
    default: return NaN;
  }
}

// ---------- Exakte Brueche mit BigInt ----------
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };
function Q(n, d) {
  if (d === undefined) d = 1n;
  if (d < 0n) { n = -n; d = -d; }
  const g = bgcd(n, d) || 1n;
  return {n: n / g, d: d / g};
}
function qZahl(x) {
  if (typeof x === 'object') return x;
  if (!isFinite(x)) throw new Error('Zahl');
  if (x === 0) return Q(0n);
  const s = x.toPrecision(12);
  const m = s.match(/^(-?)(\d+)(?:\.(\d+))?(?:e([-+]\d+))?$/);
  let ziff = m[2] + (m[3] || ''), ex = (m[4] ? parseInt(m[4], 10) : 0) - (m[3] || '').length;
  let n = BigInt(ziff); if (m[1]) n = -n;
  return ex >= 0 ? Q(n * 10n ** BigInt(ex)) : Q(n, 10n ** BigInt(-ex));
}
const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
const qdiv = (a, b) => Q(a.n * b.d, a.d * b.n);
const qnull = a => a.n === 0n;
const qf = a => {
  // BigInt-Bruch genau genug in Float
  const sn = a.n < 0n ? -1 : 1, n = a.n < 0n ? -a.n : a.n;
  const ln = n.toString().length, ld = a.d.toString().length;
  const sh = Math.max(0, Math.max(ln, ld) - 300);
  if (sh) return sn * Number(n / 10n ** BigInt(sh)) / Number(a.d / 10n ** BigInt(sh));
  return sn * Number(n) / Number(a.d);
};

// Polynome mit Bruechen, Koeffizienten aufsteigend [a0, a1, ...]
const ptrim = p => { const q = p.slice(); while (q.length > 1 && qnull(q[q.length - 1])) q.pop(); return q.length ? q : [Q(0n)]; };
const pnull = p => ptrim(p).length === 1 && qnull(ptrim(p)[0]);
const pgrad = p => ptrim(p).length - 1;
function padd(a, b) { const n = Math.max(a.length, b.length), r = []; for (let i = 0; i < n; i++) r.push(qadd(a[i] || Q(0n), b[i] || Q(0n))); return ptrim(r); }
function psub(a, b) { const n = Math.max(a.length, b.length), r = []; for (let i = 0; i < n; i++) r.push(qsub(a[i] || Q(0n), b[i] || Q(0n))); return ptrim(r); }
function pmul(a, b) { const r = new Array(a.length + b.length - 1).fill(null).map(() => Q(0n)); a.forEach((x, i) => { if (qnull(x)) return; b.forEach((y, j) => { r[i + j] = qadd(r[i + j], qmul(x, y)); }); }); return ptrim(r); }
function pdivmod(a, b) {
  a = ptrim(a); b = ptrim(b);
  const db = b.length - 1, lb = b[db];
  let r = a.slice();
  if (r.length - 1 < db) return [[Q(0n)], r];
  const q = new Array(r.length - db).fill(null).map(() => Q(0n));
  for (let k = r.length - 1 - db; k >= 0; k--) {
    const c = qdiv(r[k + db], lb); q[k] = c;
    if (qnull(c)) continue;
    for (let j = 0; j <= db; j++) r[k + j] = qsub(r[k + j], qmul(c, b[j]));
  }
  r = ptrim(r.slice(0, Math.max(db, 1)));
  return [ptrim(q), r];
}
function pgcd(a, b) {
  a = ptrim(a); b = ptrim(b);
  while (!pnull(b)) { const r = pdivmod(a, b)[1]; a = b; b = r; }
  const l = a[a.length - 1];
  return a.map(x => qdiv(x, l));
}

function pdet(M) {
  // Bareiss, exakt
  const n = M.length; M = M.map(r => r.map(p => p.slice()));
  let vz = 1, prev = [Q(1n)];
  for (let k = 0; k < n; k++) {
    let p = -1;
    for (let i = k; i < n; i++) if (!pnull(M[i][k])) { p = i; break; }
    if (p < 0) return [Q(0n)];
    if (p !== k) { [M[k], M[p]] = [M[p], M[k]]; vz = -vz; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) {
      M[i][j] = pdivmod(psub(pmul(M[i][j], M[k][k]), pmul(M[i][k], M[k][j])), prev)[0];
    }
    prev = M[k][k];
  }
  const d = M[n - 1][n - 1];
  return vz < 0 ? d.map(x => Q(-x.n, x.d)) : d;
}

// ---------- Blockschaltbild ----------
// Block: {id, t, x, y, ...}. t: ein (Eingang, signal sprung|rampe, h), aus, k (K), int (K), pt1 (K, T), tf (zaehler, nenner: Koeffizienten absteigend, z.B. "1 2 1"), sum (vz: z.B. "+-")
// Verbindung: {von: id, nach: id, port: 0..}
function koeff(str) {
  const t = String(str == null ? '' : str).trim().replace(/;/g, ' ').replace(/,(?=\d)/g, '.').split(/\s+/).filter(Boolean).map(zahl);
  if (!t.length || t.some(x => !isFinite(x))) return null;
  return t;
}
function blockTF(b) {
  // [Zaehler, Nenner] als Float-Listen aufsteigend
  switch (b.t) {
    case 'k': return [[zahl(b.K)], [1]];
    case 'int': return [[zahl(b.K)], [0, 1]];
    case 'pt1': return [[zahl(b.K)], [1, zahl(b.T)]];
    case 'tf': { const z = koeff(b.zaehler), n = koeff(b.nenner); if (!z || !n) return null; return [z.slice().reverse(), n.slice().reverse()]; }
    default: return null;
  }
}
const PORTS = b => (b.t === 'sum' ? String(b.vz || '+-').length : b.t === 'ein' ? 0 : 1);
function pruefeBsb(sys) {
  const f = [];
  const bl = sys.bl || [];
  if (bl.filter(b => b.t === 'ein').length !== 1) f.push('Es braucht genau einen Eingang.');
  if (bl.filter(b => b.t === 'aus').length !== 1) f.push('Es braucht genau einen Ausgang.');
  for (const b of bl) {
    if (/^(k|int|pt1|tf)$/.test(b.t)) {
      const tf = blockTF(b);
      if (!tf || tf.flat().some(x => !isFinite(x))) f.push(`Block ${b.id}: Wert unlesbar.`);
      else if (b.t === 'tf' && tf[1].every(x => x === 0)) f.push(`Block ${b.id}: Nenner ist null.`);
      else if (b.t === 'pt1' && !(tf[1][1] > 0)) f.push(`Block ${b.id}: Zeitkonstante muss positiv sein.`);
    }
    if (b.t === 'sum' && !/^[+-]{1,3}$/.test(String(b.vz || ''))) f.push(`Summierer ${b.id}: Vorzeichen als +- oder ++- angeben.`);
  }
  return f;
}
function bsb(sys) {
  const fehler = pruefeBsb(sys);
  if (fehler.length) return {fehler};
  const bl = sys.bl, ln = sys.ln || [];
  const aus = bl.find(b => b.t === 'aus');
  const zuAus = ln.find(l => l.nach === aus.id);
  if (!zuAus) return {fehler: ['Der Ausgang ist nicht verbunden.']};
  const unb = bl.filter(b => b.t !== 'aus');
  const ix = {}; unb.forEach((b, i) => { ix[b.id] = i; });
  const n = unb.length, hinweise = [];
  const M = [], rhs = [];
  const P = x => [qZahl(x)];
  unb.forEach((b, i) => {
    const row = new Array(n).fill(null).map(() => [Q(0n)]);
    let r = [Q(0n)];
    const ein = (gain) => {
      for (let p = 0; p < PORTS(b); p++) {
        const l = ln.find(q => q.nach === b.id && (q.port || 0) === p);
        if (!l) { hinweise.push(`Eingang ${p + 1} von ${b.id} ist offen und z\u00e4hlt als 0.`); continue; }
        if (!(l.von in ix)) continue;
        const vz = b.t === 'sum' && String(b.vz)[p] === '-' ? -1 : 1;
        row[ix[l.von]] = psub(row[ix[l.von]], gain.map(c => qmul(c, qZahl(vz))));
      }
    };
    if (b.t === 'ein') { row[i] = P(1); r = P(1); }
    else if (b.t === 'sum') { row[i] = padd(row[i], P(1)); ein(P(1)); }
    else {
      const [z, nn] = blockTF(b);
      row[i] = padd(row[i], nn.map(qZahl));
      ein(z.map(qZahl));
    }
    M.push(row); rhs.push(r);
  });
  const det = pdet(M);
  if (pnull(det)) return {fehler: ['Das Blockschaltbild hat keine eindeutige L\u00f6sung (algebraische Schleife mit Kreisverst\u00e4rkung 1?).']};
  if (!(zuAus.von in ix)) return {fehler: ['Der Ausgang ist nicht verbunden.']};
  const k = ix[zuAus.von];
  const Mk = M.map((row, i) => row.map((p, j) => (j === k ? rhs[i] : p)));
  let num = pdet(Mk), den = det;
  if (pnull(num)) return {num: [0], den: [1], pole: [], nullst: [], hinweise};
  const g = pgcd(num, den);
  num = pdivmod(num, g)[0]; den = pdivmod(den, g)[0];
  const l = den[den.length - 1];
  num = num.map(x => qdiv(x, l)); den = den.map(x => qdiv(x, l));
  const nf = num.map(qf), df = den.map(qf);
  return {num: nf, den: df, pole: wurzeln(df), nullst: wurzeln(nf), hinweise: [...new Set(hinweise)]};
}

// Nullstellen (Durand-Kerner), Polynom aufsteigend
function wurzeln(p) {
  p = p.slice(); while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-300) p.pop();
  const n = p.length - 1;
  if (n < 1) return [];
  const a = p.map(x => x / p[n]);
  if (n === 1) return [[-a[0], 0]];
  if (n === 2) {
    const b = a[1], c = a[0], D = b * b / 4 - c;
    if (D >= 0) { const s = Math.sqrt(D); const r1 = -b / 2 - Math.sign(b || 1) * s; const r2 = r1 !== 0 ? c / r1 : -b - r1; return [[r1, 0], [r2, 0]].sort((x, y) => y[0] - x[0]); }
    return [[-b / 2, Math.sqrt(-D)], [-b / 2, -Math.sqrt(-D)]];
  }
  let R = 1 + Math.max(...a.slice(0, n).map(Math.abs));
  let z = []; for (let k = 0; k < n; k++) z.push([R * 0.9 * Math.cos(2 * Math.PI * k / n + 0.4), R * 0.9 * Math.sin(2 * Math.PI * k / n + 0.4)]);
  const ev = s => { let r = [1, 0]; for (let k = n - 1; k >= 0; k--) r = [r[0] * s[0] - r[1] * s[1] + a[k], r[0] * s[1] + r[1] * s[0]]; return r; };
  for (let it = 0; it < 800; it++) {
    let mx = 0;
    z = z.map((zi, i) => {
      let d = [1, 0];
      z.forEach((zj, j) => { if (i !== j) { const w = [zi[0] - zj[0], zi[1] - zj[1]]; d = [d[0] * w[0] - d[1] * w[1], d[0] * w[1] + d[1] * w[0]]; } });
      const f = ev(zi), q = d[0] * d[0] + d[1] * d[1] || 1e-300;
      const st = [(f[0] * d[0] + f[1] * d[1]) / q, (f[1] * d[0] - f[0] * d[1]) / q];
      mx = Math.max(mx, Math.hypot(st[0], st[1]) / (1 + Math.hypot(zi[0], zi[1])));
      return [zi[0] - st[0], zi[1] - st[1]];
    });
    if (mx < 1e-15) break;
  }
  return z.map(x => [x[0], Math.abs(x[1]) < 1e-9 * (1 + Math.abs(x[0])) ? 0 : x[1]]).sort((x, y) => y[0] - x[0] || y[1] - x[1]);
}

function tfWert(num, den, s) {
  const ev = p => { let r = [0, 0]; for (let k = p.length - 1; k >= 0; k--) r = [r[0] * s[0] - r[1] * s[1] + p[k], r[0] * s[1] + r[1] * s[0]]; return r; };
  const a = ev(num), b = ev(den), q = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q];
}
function tfGleich(n1, d1, n2, d2, tol) {
  tol = tol || 1e-3;
  for (const s of [[0.37, 0.11], [1.3, -0.7], [-0.21, 2.3], [5.1, 3.3], [0.05, 0.9], [23, 7]]) {
    const a = tfWert(n1, d1, s), b = tfWert(n2, d2, s);
    const m = Math.max(Math.hypot(...a), Math.hypot(...b), 1e-12);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > tol * m) return false;
  }
  return true;
}

// Sprung- oder Rampenantwort aus G = num/den (den normiert), RK4 auf Regelungsnormalform
function antwort(num, den, opt) {
  opt = opt || {};
  const n = den.length - 1, h = zahl(opt.h) || 1, rampe = opt.signal === 'rampe';
  const pole = wurzeln(den);
  let T = zahl(opt.T);
  if (!(T > 0)) {
    const st = pole.filter(p => p[0] < -1e-9).map(p => -p[0]);
    const lang = st.length ? Math.min(...st) : 1;
    T = Math.min(Math.max(8 / lang, 1e-6), 1e6);
    if (pole.some(p => p[0] > -1e-9)) T = Math.min(T, 10);
  }
  const t = [], y = [];
  if (n === 0) { const k = num[0] / den[0]; for (let i = 0; i <= 400; i++) { const ti = T * i / 400; t.push(ti); y.push(k * (rampe ? h * ti : h)); } return {t, y, T}; }
  if (num.length - 1 > n) return {fehler: 'Z\u00e4hlergrad gr\u00f6sser als Nennergrad: keine Sprungantwort.'};
  const a = den.map(x => x / den[n]), b = num.map(x => x / den[n]);
  const bn = b[n] || 0, c = []; for (let k = 0; k < n; k++) c.push((b[k] || 0) - bn * a[k]);
  const schnell = Math.max(1e-12, ...pole.map(p => Math.hypot(p[0], p[1])));
  let N = Math.max(2000, Math.ceil(T * schnell / 0.2)); N = Math.min(N, 400000);
  const dt = T / N, u = ti => (rampe ? h * ti : h);
  const f = (x, ti) => { const d = new Array(n); for (let k = 0; k < n - 1; k++) d[k] = x[k + 1]; let s = u(ti); for (let k = 0; k < n; k++) s -= a[k] * x[k]; d[n - 1] = s; return d; };
  let x = new Array(n).fill(0);
  const aus = (x, ti) => { let s = bn * u(ti); for (let k = 0; k < n; k++) s += c[k] * x[k]; return s; };
  const jede = Math.max(1, Math.floor(N / 1500));
  t.push(0); y.push(aus(x, 0));
  for (let i = 0; i < N; i++) {
    const ti = i * dt;
    const k1 = f(x, ti), x2 = x.map((v, j) => v + dt / 2 * k1[j]);
    const k2_ = f(x2, ti + dt / 2), x3 = x.map((v, j) => v + dt / 2 * k2_[j]);
    const k3 = f(x3, ti + dt / 2), x4 = x.map((v, j) => v + dt * k3[j]);
    const k4 = f(x4, ti + dt);
    x = x.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2_[j] + 2 * k3[j] + k4[j]));
    if ((i + 1) % jede === 0 || i === N - 1) { t.push(ti + dt); y.push(aus(x, ti + dt)); }
    if (!isFinite(x[0]) || Math.abs(x[0]) > 1e30) break;
  }
  return {t, y, T};
}

function messenBsb(sys, spec, cache) {
  const r = cache.tf || (cache.tf = bsb(sys));
  if (r.fehler) return NaN;
  const p = r.pole;
  switch (spec.g) {
    case 'k0': { const d = r.den[0]; return d === 0 ? NaN : r.num[0] / d; }
    case 'grad': return r.den.length - 1;
    case 'pol': return p[spec.i || 0] ? p[spec.i || 0][spec.im ? 1 : 0] : NaN;
    case 'null': return r.nullst.length ? r.nullst[spec.i || 0][0] : NaN;
    case 'w0': return p.length ? Math.hypot(p[0][0], p[0][1]) : NaN;
    case 'tau': return p.length && p[0][0] < 0 ? -1 / p[0][0] : NaN;
    case 'd': return p.length ? -p[0][0] / Math.hypot(p[0][0], p[0][1]) : NaN;
    case 'koeff': { const arr = spec.von === 'num' ? r.num : r.den; return arr[spec.i] || 0; }
    case 'gleich': return tfGleich(r.num, r.den, spec.num.slice().reverse(), spec.den.slice().reverse()) ? 1 : 0;
    case 'max': case 'tmax': case 'end': case 'anf': {
      const a = cache.sp || (cache.sp = antwort(r.num, r.den, {T: spec.T}));
      if (a.fehler) return NaN;
      if (spec.g === 'end') return a.y[a.y.length - 1];
      if (spec.g === 'anf') return a.y[0];
      let m = -Infinity, tm = 0; a.y.forEach((v, i) => { if (v > m) { m = v; tm = a.t[i]; } });
      return spec.g === 'max' ? m : tm;
    }
    default: return NaN;
  }
}

// TF als LaTeX
function polyTex(p, v) {
  v = v || 's';
  const teile = [];
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k];
    if (Math.abs(c) < 1e-12 * Math.max(...p.map(Math.abs))) continue;
    const betrag = Math.abs(c), vz = c < 0 ? '-' : '+';
    let z = (betrag === 1 && k > 0) ? '' : sig(betrag, 4).replace(',', '{,}').replace(/e([-+]?\d+)/, '\\cdot 10^{$1}');
    const pot = k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`;
    teile.push([vz, z + (z && pot ? '\\,' : '') + pot]);
  }
  if (!teile.length) return '0';
  return teile.map(([vz, t], i) => (i === 0 ? (vz === '-' ? '-' : '') + t : ` ${vz} ${t}`)).join('');
}
function tfTex(num, den) {
  if (den.length === 1) return polyTex(num.map(x => x / den[0]));
  return `\\frac{${polyTex(num)}}{${polyTex(den)}}`;
}

const api = {zahl, si, sig, netz, analyse, zeit, kennwerte, wertBei, messen, bsb, blockTF, koeff, wurzeln, tfWert, tfGleich, antwort, polyTex, tfTex, PORTS, schalterZu};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KERN = api;
})(typeof window !== 'undefined' ? window : globalThis);
