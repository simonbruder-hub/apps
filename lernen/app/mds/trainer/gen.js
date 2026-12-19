// Zufallsaufgaben fuer den MDS-Trainer (Modellieren dynamischer Systeme, Skript HS 2025). Bezeichnungen nach Skript.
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
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-12;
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
    optionen: mischen(opts).map(x => ({text: putz(x.text), ok: x.ok, warum: putz(x.warum), wert: x.wert})),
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


// ---------- Hilfen fuer Differentialgleichungen ----------
const fZ = x => zahl(x);
const f4 = x => zahl(x, 4);
// Vorzeichen-Term: vz(3) = '+ 3', vz(-3) = '- 3'
const vz = (x, sig = 3) => (x < 0 ? '- ' + zahl(-x, sig) : '+ ' + zahl(x, sig));
// Summe von Termen [[Koeffizient, Symbol], ...], Koeffizient 1 wird weggelassen, Nullen fallen weg
function summe(terme, sig = 4) {
  let s = '';
  for (const [c, sym] of terme) {
    if (Math.abs(c) < 1e-12) continue;
    const a = Math.abs(c), neg = c < 0;
    const kz = sym && Math.abs(a - 1) < 1e-12 ? '' : zahl(a, sig) + (sym && /^[a-z\\(]/i.test(sym) && !/^\d/.test(sym) ? '\\,' : '');
    const t = kz + (sym || '');
    s += s ? (neg ? ' - ' : ' + ') + t : (neg ? '-' : '') + t;
  }
  return s || '0';
}
const ex = (k, v = 't') => (Math.abs(k - 1) < 1e-12 ? `e^{${v}}` : Math.abs(k + 1) < 1e-12 ? `e^{-${v}}` : `e^{${zahl(k, 4)}${v}}`);
// Nullstellen von a l^2 + b l + c
function wurzeln(a, b, c) {
  const d = b * b - 4 * a * c;
  if (Math.abs(d) < 1e-12) return {typ: 'doppelt', l1: -b / (2 * a), l2: -b / (2 * a)};
  if (d > 0) { const s = Math.sqrt(d); const l1 = (-b - s) / (2 * a), l2 = (-b + s) / (2 * a); return {typ: 'reell', l1: Math.min(l1, l2), l2: Math.max(l1, l2)}; }
  return {typ: 'komplex', rho: -b / (2 * a), om: Math.sqrt(-d) / (2 * a)};
}
const lamText = w => (w.typ === 'komplex' ? T`\lambda_{1,2} = ${f4(w.rho)} \pm ${f4(w.om)}\,i` : T`\lambda_1 = ${f4(w.l1)},\ \lambda_2 = ${f4(w.l2)}`);
const lamWert = w => (w.typ === 'komplex' ? [w.rho, w.om] : [w.l1, w.l2]);
const dg2 = (a, b, c, rechts) => `${summe([[a, "y''(t)"], [b, "y'(t)"], [c, 'y(t)']])} = ${rechts}`;

// ---------- Woche 1: Differentialgleichung, Loesung, Richtungsfeld ----------
const STEIG = {
  logist: {tex: p => T`y' = ${fZ(p.k)}\,y\left(1 - \frac{y}{${fZ(p.m)}}\right)`, f: (t, y, p) => p.k * y * (1 - y / p.m), p: () => ({k: pick([0.5, 1, 2]), m: pick([10, 12, 20])}), t: [0, 1, 2], y: [2, 4, 6, 15]},
  skript: {tex: () => T`y' = y\cdot\frac{1 - 2t}{1 + t}`, f: (t, y) => y * (1 - 2 * t) / (1 + t), p: () => ({}), t: [0, 1, 2, 3], y: [0.5, 1, 1.5, 2]},
  linear: {tex: p => T`y' = t - ${fZ(p.b)}\,y`, f: (t, y, p) => t - p.b * y, p: () => ({b: pick([0.5, 2, 3])}), t: [1, 2, 3], y: [-1, 1, 2, 4]},
  quadrat: {tex: () => T`y' = y^2 - t`, f: (t, y) => y * y - t, p: () => ({}), t: [1, 2, 3], y: [-2, -1, 1, 3]},
  zucker: {tex: () => T`y' = 3 - \frac{0.2\,y}{1 + 0.1\,t}`, f: (t, y) => 3 - 0.2 * y / (1 + 0.1 * t), p: () => ({}), t: [0, 10, 20], y: [4, 10, 30]}
};
B.steig = ({art, p, t0, y0}) => {
  const F = STEIG[art], ok = F.f(t0, y0, p);
  const o = (w, warum) => ({text: M(fZ(w)), wert: w, warum});
  return sc('dg', {
    frage: T`Richtungsfeld von $${F.tex(p)}$. Welche Steigung hat der Richtungspfeil im Punkt $(t_0 \mid y_0) = (${fZ(t0)} \mid ${fZ(y0)})$?`,
    ok: o(ok, T`Steigung $f(t_0, y_0)$: rechte Seite an der Stelle auswerten.`),
    falsch: [o(F.f(y0, t0, p), T`$t$ und $y$ vertauscht eingesetzt.`), o(-ok, 'Vorzeichen verloren.'),
      o(F.f(0, y0, p), T`Die Abh\u00e4ngigkeit von $t$ vergessen und $t = 0$ gesetzt.`), o(y0, T`Das ist der $y$-Wert, nicht die Steigung $y'$.`),
      o(ok * 2, 'Doppelt gerechnet.')],
    hinweis: T`Der Pfeil im Punkt $(t_0 \mid y_0)$ hat die Steigung $f(t_0, y_0)$, Skript S. 23.`,
    zw: T`$f(${fZ(t0)}, ${fZ(y0)}) = \ ?$`,
    weg: [T`$f(t, y)$ ist die rechte Seite der DG.`, T`$f(${fZ(t0)}, ${fZ(y0)}) = ${f4(ok)}$.`],
    chk: {orakel: 'steig', art, p, t0, y0}, min: 1});
};
GEN.d_steig = () => { const art = pick(Object.keys(STEIG)), F = STEIG[art]; return B.steig({art, p: F.p(), t0: pick(F.t), y0: pick(F.y)}); };

B.gg = ({a, b, y0}) => {
  const yi = a / b, dir = y0 < yi ? 1 : -1;
  const wort = d => (d > 0 ? 'steigt' : 'f\u00e4llt');
  const o = (w, warum) => ({text: T`$y(t) \to ${fZ(w[0])}$, $y$ ${wort(w[1])}`, wert: w, warum});
  return sc('dg', {
    frage: T`$y'(t) = ${summe([[a, ''], [-b, 'y(t)']])}$, $y(0) = ${fZ(y0)}$. Gegen welchen Wert strebt die L\u00f6sung, und wie verl\u00e4uft sie?`,
    ok: o([yi, dir], T`Waagrechte Pfeile bei $y' = 0$, also $\bar y = ${f4(yi)}$. Unterhalb ist $y' > 0$, oberhalb $y' < 0$.`),
    falsch: [o([yi, -dir], T`Richtung verkehrt: Unterhalb von $\bar y$ ist $y' > 0$.`), o([a, dir], T`$a$ ist nicht die Ruhelage, erst $y' = 0$ setzen.`),
      o([b / a, dir], 'Kehrwert genommen.'), o([-yi, dir], 'Vorzeichen verloren.')],
    hinweis: T`Wo hat das Richtungsfeld waagrechte Pfeile? Setze $y' = 0$.`,
    zw: T`$0 = ${fZ(a)} - ${fZ(b)}\,\bar y$`,
    weg: [T`$y' = 0 \Leftrightarrow \bar y = \frac{${fZ(a)}}{${fZ(b)}} = ${f4(yi)}$.`, T`$y(0) = ${fZ(y0)}$ liegt ${y0 < yi ? 'darunter, also $y\' > 0$: $y$ steigt' : 'dar\u00fcber, also $y\' < 0$: $y$ f\u00e4llt'} gegen $${f4(yi)}$, wie bei der Zuckerl\u00f6sung $y = 15 - 11e^{-0.2t}$.`],
    chk: {orakel: 'gg', a, b, y0}, min: 1});
};
GEN.d_gg = () => { const b = pick([0.1, 0.2, 0.5, 2]), yi = pick([5, 10, 15, 20]); const y0 = pick([0, 4, 30, 40]); return y0 === yi ? null : B.gg({a: r6(b * yi), b, y0}); };

const DG_BEGRIFF = [
  {f: T`Welche Funktion l\u00f6st $y'(t) = \frac{1}{2y(t)}$?`, ok: [T`$y(t) = \sqrt t$`, T`$y' = \frac{1}{2\sqrt t} = \frac{1}{2y}$, Skript S. 16.`],
    falsch: [[T`$y(t) = \sin(2t)$`, T`Erf\u00fcllt $y'' = -4y$.`], [T`$y(t) = t + \frac1t$`, T`Erf\u00fcllt $y' = \frac{y}{t} - \frac2{t^2}$.`], [T`$y(t) = e^{2t}$`, T`$y' = 2y$.`]],
    h: 'Ableiten und einsetzen.', z: T`$(\sqrt t)' = \frac{1}{2\sqrt t}$`},
  {f: T`Was ist ein Anfangswertproblem?`, ok: ['Eine Differentialgleichung zusammen mit einer Anfangsbedingung', 'Die Anfangsbedingung pickt aus der L\u00f6sungsschar genau eine L\u00f6sung heraus, Skript S. 34.'],
    falsch: [['Eine Differentialgleichung, die nur von $t$ abh\u00e4ngt', 'Das ist nur eine Stammfunktionssuche.'], ['Die allgemeine L\u00f6sung mit Konstante $C$', 'Das ist die L\u00f6sungsschar der DG.'], ['Eine DG mit $y(t) = 0$ als L\u00f6sung', 'Hat damit nichts zu tun.']],
    h: 'Wie viele L\u00f6sungen hat eine DG, wie viele ein AWP?', z: 'DG: unendlich viele, AWP: eine.'},
  {f: T`Warum ist $y'(t) = t + \cos(t)$ keine echte Differentialgleichung?`, ok: [T`Die rechte Seite h\u00e4ngt nicht von $y$ ab, es ist eine Stammfunktionssuche`, T`$y(t) = \int f(t)\,dt$, Skript S. 20.`],
    falsch: [['Weil sie nicht linear ist', 'Sie ist sogar linear.'], ['Weil keine Anfangsbedingung gegeben ist', 'Eine DG braucht keine Anfangsbedingung.'], ['Weil der Cosinus periodisch ist', 'Spielt keine Rolle.']],
    h: 'Wovon h\u00e4ngt die rechte Seite ab?', z: T`$f(t, y) = f(t)$`},
  {f: T`Die Pfeile im Richtungsfeld von $y' = f(y)$ sind waagrecht bei $y = 15$. Was folgt?`, ok: [T`$y(t) = 15$ ist eine konstante L\u00f6sung (Gleichgewicht)`, T`$f(15) = 0$, also $y' = 0$ f\u00fcr alle $t$.`],
    falsch: [['Die L\u00f6sungen erreichen 15 nach endlicher Zeit', 'Sie n\u00e4hern sich nur exponentiell an.'], ['Bei $y = 15$ ist die DG nicht definiert', 'Sie ist definiert, nur ist $f = 0$.'], ['Alle L\u00f6sungen sind konstant', 'Nur die durch $y = 15$.']],
    h: 'Was bedeutet Steigung 0 \u00fcberall auf der Geraden?', z: T`$y' = 0$`},
  {f: T`Wie ist $y'(t) = 3 - 0.2\,y(t)$ zu lesen?`, ok: [T`Die \u00c4nderungsrate h\u00e4ngt nur vom aktuellen Zustand $y$ ab, nicht von $t$`, 'Autonome DG, Skript S. 19.'],
    falsch: [[T`$y'$ h\u00e4ngt wegen $y(t)$ explizit von $t$ ab`, 'Das Argument $t$ in $y(t)$ verwirrt nur.'], ['Es ist eine DG 2. Ordnung', 'Nur die erste Ableitung kommt vor.'], ['Die L\u00f6sung ist linear in $t$', T`$y = 15 - 11e^{-0.2t}$ f\u00fcr $y(0) = 4$.`]],
    h: 'Kommt $t$ auf der rechten Seite vor?', z: T`$f(t, y) = 3 - 0.2y$`}
];
GEN.d_begriff = () => ausListe('dg', DG_BEGRIFF);

// ---------- Woche 2: Trennung der Variablen ----------
B.tdvpot = ({a, n, y0, t1}) => {
  const dn = 1 / y0 - a * Math.pow(t1, n + 1) / (n + 1), ok = 1 / dn;
  const o = (w, warum) => ({text: M(T`y(${fZ(t1)}) = ${f4(w)}`), wert: w, warum});
  return sc('tdv', {
    frage: T`L\u00f6se $y'(t) = ${summe([[a, n === 0 ? 'y^2' : `t${n > 1 ? '^' + n : ''}\\,y^2`]])}$, $y(0) = ${fZ(y0)}$. Wie gross ist $y(${fZ(t1)})$?`,
    ok: o(ok, T`$-\frac1y = ${fZ(a)}\frac{t^{${n + 1}}}{${n + 1}} + C$.`),
    falsch: [o(1 / (1 / y0 + a * Math.pow(t1, n + 1) / (n + 1)), T`Vorzeichen: $\int y^{-2}\,dy = -\frac1y$.`), o(1 / (1 / y0 - a * Math.pow(t1, n + 1)), T`Beim Integrieren von $t^${n}$ den Faktor $\frac{1}{${n + 1}}$ vergessen.`),
      o(1 / (y0 - a * Math.pow(t1, n + 1) / (n + 1)), T`$C$ falsch angepasst: $C = -\frac1{y_0}$, nicht $-y_0$.`), o(y0 + a * Math.pow(t1, n + 1) / (n + 1) * y0 * y0, 'Wie bei Euler mit einem Schritt gerechnet.')],
    hinweis: T`Trennung der Variablen: $\int\frac{1}{y^2}\,dy = \int ${fZ(a)}\,t^{${n}}\,dt$, Skript S. 35.`,
    zw: T`$-\frac1y = ${fZ(a / (n + 1))}\,t^{${n + 1}} + C$, $C = -\frac1{${fZ(y0)}}$`,
    weg: [T`$-\frac{1}{y} = ${f4(a / (n + 1))}\,t^{${n + 1}} + C$, $y(0) = ${fZ(y0)} \Rightarrow C = ${f4(-1 / y0)}$.`,
      T`$y(t) = \frac{1}{${f4(1 / y0)} ${vz(-a / (n + 1), 4)}\,t^{${n + 1}}}$, $y(${fZ(t1)}) = ${f4(ok)}$.`],
    chk: {orakel: 'tdvpot', a, n, y0, t1}, min: 3, pkt: 2});
};
GEN.t_pot = () => { const a = pick([-2, -1, 1, 2, 3]), n = pick([0, 1, 2, 3]), y0 = pick([0.5, 1, 2]), t1 = pick([0.5, 1, 1.5]); const dn = 1 / y0 - a * Math.pow(t1, n + 1) / (n + 1); return dn < 0.15 / y0 ? null : B.tdvpot({a, n, y0, t1}); };

B.tdvwurzel = ({c, y0, t1}) => {
  const C = 2 * Math.sqrt(y0) + c, ok = Math.pow((C - c * Math.exp(-t1)) / 2, 2);
  const o = (w, warum) => ({text: M(T`y(${fZ(t1)}) = ${f4(w)}`), wert: w, warum});
  return sc('tdv', {
    frage: T`L\u00f6se $y'(t) = ${summe([[c, 'e^{-t}']])}\cdot\sqrt{y(t)}$, $y(0) = ${fZ(y0)}$ (Beispielpr\u00fcfung 1, Aufgabe 3). Wie gross ist $y(${fZ(t1)})$?`,
    ok: o(ok, T`$2\sqrt y = -${fZ(c)}e^{-t} + C$, $C = ${f4(C)}$.`),
    falsch: [o(Math.pow((2 * Math.sqrt(y0) - c + c * Math.exp(-t1)) / 2, 2), T`Vorzeichen: $\int e^{-t}\,dt = -e^{-t}$.`),
      o(Math.pow(C - c * Math.exp(-t1), 2), T`$\int y^{-1/2}\,dy = 2\sqrt y$, der Faktor 2 fehlt.`),
      o(Math.pow((Math.sqrt(y0) + c - c * Math.exp(-t1)) / 2, 2), T`$C$ falsch angepasst: links steht $2\sqrt{y_0}$.`),
      o((C - c * Math.exp(-t1)) / 2, 'Am Schluss nicht quadriert.')],
    hinweis: T`$\int\frac{1}{\sqrt y}\,dy = \int ${fZ(c)}e^{-t}\,dt$, dann nach $y$ aufl\u00f6sen.`,
    zw: T`$2\sqrt y = -${fZ(c)}e^{-t} + C$`,
    weg: [T`$2\sqrt{y} = -${fZ(c)}\,e^{-t} + C$, $y(0) = ${fZ(y0)}$: $2\cdot${f4(Math.sqrt(y0))} = -${fZ(c)} + C \Rightarrow C = ${f4(C)}$.`,
      T`$y(t) = \left(\frac{${f4(C)} - ${fZ(c)}e^{-t}}{2}\right)^2$, $y(${fZ(t1)}) = ${f4(ok)}$.`],
    chk: {orakel: 'tdvwurzel', c, y0, t1}, min: 3, pkt: 2});
};
GEN.t_wurzel = () => B.tdvwurzel({c: pick([1, 2, 3, 4]), y0: pick([1, 4, 9, 16]), t1: pick([0.5, 1, 2])});

B.logist = ({k, m, y0, t1}) => {
  const ok = m / (1 + (m / y0 - 1) * Math.exp(-k * t1));
  const o = (w, warum) => ({text: M(T`y(${fZ(t1)}) = ${f4(w)}`), wert: w, warum});
  return sc('tdv', {
    frage: T`Logistisches Wachstum $y' = ${fZ(k)}\,y\left(1 - \frac{y}{${fZ(m)}}\right)$, $y(0) = ${fZ(y0)}$. L\u00f6sung $y(t) = \frac{m}{1 + \left(\frac{m}{y_0} - 1\right)e^{-kt}}$ (aus der Trennung der Variablen mit Partialbr\u00fcchen). Wie gross ist $y(${fZ(t1)})$?`,
    ok: o(ok, 'Einsetzen in die L\u00f6sung aus Skript S. 44.'),
    falsch: [o(y0 * Math.exp(k * t1), T`Rein exponentiell gerechnet, die Bremse $1 - \frac ym$ fehlt.`), o(m / (1 + (m / y0 - 1) * Math.exp(k * t1)), T`Vorzeichen im Exponenten: $e^{-kt}$.`),
      o(m / (1 + (y0 / m - 1) * Math.exp(-k * t1)), T`Bruch $\frac{m}{y_0}$ umgedreht.`), o(m, 'Das ist der Grenzwert f\u00fcr $t \\to \\infty$.')],
    hinweis: T`Gleichgewichte $y = 0$ und $y = m$. Die L\u00f6sung bleibt zwischen beiden und strebt gegen $m$.`,
    zw: T`$\frac{m}{y_0} - 1 = ${f4(m / y0 - 1)}$`,
    weg: [T`$\frac{m}{y_0} - 1 = ${f4(m / y0 - 1)}$, $e^{-${fZ(k)}\cdot${fZ(t1)}} = ${f4(Math.exp(-k * t1))}$.`, T`$y(${fZ(t1)}) = \frac{${fZ(m)}}{1 + ${f4((m / y0 - 1) * Math.exp(-k * t1))}} = ${f4(ok)}$.`],
    chk: {orakel: 'logist', k, m, y0, t1}, min: 2});
};
GEN.t_logist = () => B.logist({k: pick([0.5, 1, 2]), m: pick([10, 12, 100]), y0: pick([1, 2, 5]), t1: pick([1, 2, 3])});

const TDV = [
  {f: 'Welche Differentialgleichung l\u00e4sst sich mit Trennung der Variablen l\u00f6sen?', ok: [T`$y' = t\cdot e^{-y}$`, T`$f(t, y) = g(t)\cdot h(y)$ mit $g = t$, $h = e^{-y}$, Skript S. 36.`],
    falsch: [[T`$y' = t + y^2$`, 'Summe, l\u00e4sst sich nicht als Produkt schreiben.'], [T`$y' = \sin(t\,y) + 1$`, 'Kein Produkt einer reinen $t$- und einer reinen $y$-Funktion.'], [T`$y' = e^{t} + y$`, 'Linear, aber nicht trennbar. Variation der Konstanten.']],
    h: T`Kann man die rechte Seite als $g(t)\cdot h(y)$ schreiben?`, z: T`$e^{t\cdot y}$ ist nicht trennbar, $e^{t + y} = e^te^y$ schon.`},
  {f: T`Ist $y' = e^{t + y}$ trennbar?`, ok: [T`Ja, $e^{t + y} = e^t\cdot e^y$`, 'Potenzgesetz macht das Produkt sichtbar.'],
    falsch: [['Nein, $t$ und $y$ stehen im selben Exponenten', 'Exponent aufteilen.'], ['Nur f\u00fcr $t > 0$', 'Gilt f\u00fcr alle $t$.'], ['Nein, die DG ist nichtlinear', 'Nichtlinear und trennbar schliesst sich nicht aus.']],
    h: 'Potenzgesetze.', z: T`$e^{a + b} = e^a e^b$`},
  {f: T`Bei $\int\frac{dy}{y} = \int g(t)\,dt$ entsteht $\ln\lvert y\rvert$. Wie behandelt man den Betrag?`, ok: [T`$y = \pm e^C e^{G(t)} = \tilde C e^{G(t)}$, das Vorzeichen geht in die Konstante`, 'Die stetige L\u00f6sung wechselt das Vorzeichen nie, Skript S. 38.'],
    falsch: [['Man l\u00e4sst ihn einfach weg, weil $y > 0$ immer gilt', 'Nur wenn das gegeben ist.'], ['Man unterscheidet $t > 0$ und $t < 0$', 'Es geht um $y$, nicht um $t$.'], ['Man rechnet mit komplexen Zahlen weiter', 'Nicht n\u00f6tig.']],
    h: 'Kann eine stetige L\u00f6sung das Vorzeichen wechseln, wenn $|y| = e^{\\dots} > 0$?', z: T`$\tilde C = \pm e^C$`},
  {f: T`Newtons Abk\u00fchlungsgesetz mit $k > 0$ lautet`, ok: [T`$T'(t) = -k\,(T(t) - U)$`, T`Ist $T > U$, muss $T' < 0$ sein, Skript S. 45.`],
    falsch: [[T`$T'(t) = k\,(T(t) - U)$`, 'Dann w\u00fcrde ein heisser K\u00f6rper immer heisser.'], [T`$T'(t) = -k\,T(t)$`, 'Die Umgebungstemperatur fehlt, es k\u00fchlt auf 0 ab.'], [T`$T'(t) = -k\,(U - T(t))$`, 'Vorzeichen doppelt umgedreht.']],
    h: 'Was muss mit einem heissen K\u00f6rper in kalter Umgebung passieren?', z: T`$T > U \Rightarrow T' < 0$`}
];
GEN.t_begriff = () => ausListe('tdv', TDV);

// ---------- Woche 2 und 4: Energiebilanz, Modellierung ----------
const fTs = t => (t >= 120 ? T`${zahl(t, 4)}\,\mathrm s = ${zahl(t / 60, 3)}\,\mathrm{min}` : Q(t, 's', 4));
B.heiz = ({P, al, A, m, c, U, T1}) => {
  const aA = al * A, mc = m * c, tau = mc / aA, Tinf = U + P / aA;
  const ok = -tau * Math.log((Tinf - T1) / (Tinf - U));
  const o = (w, warum) => ({text: M(fTs(w)), wert: w, warum});
  return sc('modell', {
    frage: T`Ein K\u00f6rper ($m = ${fZ(m)}\,\mathrm{kg}$, $c = ${fZ(c)}\,\mathrm{\frac{J}{kg\,K}}$) hat anfangs Umgebungstemperatur $U = ${fZ(U)}\,^\circ\mathrm C$. Er wird mit $${fZ(P)}\,\mathrm W$ geheizt und gibt \u00fcber $A = ${fZ(A)}\,\mathrm{m^2}$ mit $\alpha = ${fZ(al)}\,\mathrm{\frac{J}{s\,m^2K}}$ W\u00e4rme ab. Wann erreicht er $${fZ(T1)}\,^\circ\mathrm C$?`,
    ok: o(ok, T`$T(t) = T_\infty - (T_\infty - U)e^{-t/\tau}$ nach $t$ aufl\u00f6sen.`),
    falsch: [o(mc * (T1 - U) / P, 'Die W\u00e4rmeabgabe vergessen: Das ist die Zeit ohne Verluste, immer zu kurz.'),
      o(-(aA / mc) * Math.log((Tinf - T1) / (Tinf - U)), T`Zeitkonstante umgedreht: $\tau = \frac{mc}{\alpha A}$.`),
      o(-tau * Math.log((T1 - U) / (Tinf - U)), T`Logarithmus vom falschen Bruch: $\frac{T_\infty - T_1}{T_\infty - U}$.`),
      o(-tau * Math.log(1 - (T1 - U) / Tinf), T`Mit der Endtemperatur in Grad Celsius statt mit der Differenz $T_\infty - U$ gerechnet.`)],
    hinweis: T`Energiebilanz $mc\,T' = P - \alpha A\,(T - U)$, Skript S. 46. Endtemperatur aus $T' = 0$.`,
    zw: T`$\tau = \frac{mc}{\alpha A} = ${f4(tau)}\,\mathrm s$, $T_\infty = ${f4(Tinf)}\,^\circ\mathrm C$`,
    weg: [T`$\alpha A = ${f4(aA)}\,\mathrm{W/K}$, $mc = ${f4(mc)}\,\mathrm{J/K}$, $\tau = ${f4(tau)}\,\mathrm s$.`, T`$T' = 0$: $T_\infty = U + \frac{P}{\alpha A} = ${f4(Tinf)}\,^\circ\mathrm C$.`,
      T`$T(t) = ${f4(Tinf)} - ${f4(Tinf - U)}\,e^{-t/${f4(tau)}}$, $t = -\tau\ln\frac{${f4(Tinf - T1)}}{${f4(Tinf - U)}} = ${fTs(ok)}$.`],
    chk: {orakel: 'heiz', P, al, A, m, c, U, T1}, min: 4, pkt: 3});
};
const heizZufall = () => pick([
  {P: 1500, al: 10, A: 0.1, m: 1, c: 4200, U: 20, T1: 98}, {P: 2000, al: 10, A: 0.12, m: 1.5, c: 4200, U: 20, T1: 95},
  {P: 153, al: 30, A: 0.03, m: 0.8, c: 450, U: 20, T1: 150}, {P: 100, al: 25, A: 0.02, m: 0.5, c: 450, U: 20, T1: 120},
  {P: 1200, al: 8, A: 0.15, m: 1.2, c: 4200, U: 18, T1: 90}, {P: 800, al: 12, A: 0.1, m: 0.75, c: 4200, U: 22, T1: 80}]);
GEN.m_heiz = () => B.heiz(heizZufall());

B.heizend = ({P, al, A, m, c, U}) => {
  const aA = al * A, tau = m * c / aA, Tinf = U + P / aA;
  const txt = w => T`$T_\infty = ${fZ(w[0], 4)}\,^\circ\mathrm C$, $\tau = ${fZ(w[1], 4)}\,\mathrm s$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('modell', {
    frage: T`Wie vorher: $P = ${fZ(P)}\,\mathrm W$, $\alpha A = ${f4(aA)}\,\mathrm{W/K}$, $mc = ${f4(m * c)}\,\mathrm{J/K}$, $U = ${fZ(U)}\,^\circ\mathrm C$. Welche Temperatur stellt sich auf Dauer ein, und wie gross ist die Zeitkonstante?`,
    ok: o([Tinf, tau], T`$T' = 0$ und $\tau = \frac{mc}{\alpha A}$.`),
    falsch: [o([P / aA, tau], 'Die Umgebungstemperatur nicht addiert: $\\frac{P}{\\alpha A}$ ist nur die \u00dcbertemperatur.'), o([Tinf, aA / (m * c)], 'Zeitkonstante umgedreht, das ist $\\frac{1}{\\tau}$ in 1/s.'),
      o([U + P / (m * c), tau], 'Mit $mc$ statt $\\alpha A$ geteilt.'), o([U + aA / P, tau], 'Bruch umgedreht.')],
    hinweis: T`$T' = \frac{P - \alpha A(T - U)}{mc}$. Ruhelage: Z\u00e4hler null.`,
    zw: T`$\frac{P}{\alpha A} = ${f4(P / aA)}\,\mathrm K$`,
    weg: [T`$0 = P - \alpha A(T_\infty - U) \Rightarrow T_\infty = ${fZ(U)} + \frac{${fZ(P)}}{${f4(aA)}} = ${f4(Tinf)}\,^\circ\mathrm C$.`, T`$\tau = \frac{${f4(m * c)}}{${f4(aA)}} = ${f4(tau)}\,\mathrm s$.`],
    chk: {orakel: 'heizend', P, al, A, m, c, U}, min: 2});
};
GEN.m_end = () => B.heizend(heizZufall());

B.abkuehl = ({U, T0, T1, t1, t2}) => {
  const k = -Math.log((T1 - U) / (T0 - U)) / t1, ok = U + (T0 - U) * Math.exp(-k * t2);
  const o = (w, warum) => ({text: M(T`T(${fZ(t2)}\,\mathrm{min}) = ${fZ(w, 4)}\,^\circ\mathrm C`), wert: w, warum});
  const kl = (T0 - T1) / t1;
  return sc('modell', {
    frage: T`Ein Kaffee k\u00fchlt im Raum mit $U = ${fZ(U)}\,^\circ\mathrm C$ nach Newton ab: Anfangs $${fZ(T0)}\,^\circ\mathrm C$, nach $${fZ(t1)}\,\mathrm{min}$ noch $${fZ(T1)}\,^\circ\mathrm C$. Welche Temperatur hat er nach $${fZ(t2)}\,\mathrm{min}$?`,
    ok: o(ok, T`$T(t) = U + (T_0 - U)e^{-kt}$, $k$ aus dem Messpunkt.`),
    falsch: [o(Math.max(T0 - kl * t2, U - 30), 'Linear weitergerechnet. Die Abk\u00fchlung verlangsamt sich exponentiell.'), o(T0 * Math.exp(-(-Math.log(T1 / T0) / t1) * t2), 'Ohne Umgebungstemperatur gerechnet, der Kaffee k\u00fchlt nicht auf 0 Grad ab.'),
      o(U + (T0 - U) * Math.exp(-k * (t2 - t1)), 'Die Zeit ab dem Messpunkt, aber mit dem Startwert. Entweder ab $T_0$ mit $t_2$ oder ab $T_1$ mit $t_2 - t_1$.'), o(U, 'Die Umgebungstemperatur wird erst nach unendlich langer Zeit erreicht.')],
    hinweis: T`$\frac{T(t) - U}{T_0 - U} = e^{-kt}$. Erst $k$ aus dem Messpunkt, dann einsetzen.`,
    zw: T`$k = -\frac{1}{${fZ(t1)}}\ln\frac{${fZ(T1 - U)}}{${fZ(T0 - U)}} = ${f4(k)}\,\mathrm{min^{-1}}$`,
    weg: [T`$k = ${f4(k)}\,\mathrm{min^{-1}}$.`, T`$T(${fZ(t2)}) = ${fZ(U)} + ${fZ(T0 - U)}\,e^{-${f4(k)}\cdot${fZ(t2)}} = ${f4(ok)}\,^\circ\mathrm C$.`],
    chk: {orakel: 'abkuehl', U, T0, T1, t1, t2}, min: 3, pkt: 2});
};
GEN.m_abk = () => B.abkuehl({U: pick([18, 20, 22]), T0: pick([80, 90, 95]), T1: pick([60, 65, 70]), t1: pick([5, 10]), t2: pick([15, 20, 30])});

B.misch = ({V, q, cin, y0, t1}) => {
  const yi = cin * V, tau = V / q, ok = yi + (y0 - yi) * Math.exp(-t1 / tau);
  const o = (w, warum) => ({text: M(T`y(${fZ(t1)}\,\mathrm s) = ${fZ(w, 4)}\,\mathrm g`), wert: w, warum});
  return sc('modell', {
    frage: T`In einer gut ger\u00fchrten Wanne sind $${fZ(V)}\,\mathrm l$ Wasser mit $${fZ(y0)}\,\mathrm g$ Zucker. Es fliessen $${fZ(q)}\,\mathrm{l/s}$ Zuckerwasser mit $${fZ(cin)}\,\mathrm{g/l}$ zu, ebenso viel fliesst ab. Wie viel Zucker ist nach $${fZ(t1)}\,\mathrm s$ in der Wanne?`,
    ok: o(ok, T`$y' = q\,c_{zu} - q\frac{y}{V}$, L\u00f6sung wie bei Newton.`),
    falsch: [o(y0 + q * cin * t1, 'Den Abfluss vergessen: Mit dem Wasser fliesst auch Zucker weg.'), o(yi + (y0 - yi) * Math.exp(-t1 * tau), T`Zeitkonstante umgedreht: $\tau = \frac{V}{q}$.`),
      o(yi, 'Das ist der Endwert, er wird erst f\u00fcr $t \\to \\infty$ erreicht.'), o(y0 * Math.exp(-t1 / tau), 'Den Zufluss vergessen.')],
    hinweis: T`Zuckerbilanz: $y' = \text{Zufluss} - \text{Abfluss}$, Abfluss $= q\cdot\frac{y}{V}$, Skript S. 14.`,
    zw: T`$y' = ${f4(q * cin)} - ${f4(q / V)}\,y$, $\bar y = ${f4(yi)}\,\mathrm g$`,
    weg: [T`$y' = ${f4(q * cin)} - ${f4(q / V)}\,y = -${f4(q / V)}\,(y - ${f4(yi)})$.`, T`$y(t) = ${f4(yi)} ${vz(y0 - yi, 4)}\,e^{-t/${f4(tau)}}$, $y(${fZ(t1)}) = ${f4(ok)}\,\mathrm g$.`],
    chk: {orakel: 'misch', V, q, cin, y0, t1}, min: 3, pkt: 2});
};
GEN.m_misch = () => B.misch({V: pick([1, 2, 5, 10]), q: pick([0.1, 0.2, 0.5]), cin: pick([5, 10, 20]), y0: pick([0, 4, 10]), t1: pick([5, 10, 20])});

B.fluss = ({m, md, c, Tin, al, A, U, T0}) => {
  const a = md * c, b = al * A, Ti = (a * Tin + b * U) / (a + b);
  const o = (w, warum) => ({text: M(T`T_\infty = ${fZ(w, 4)}\,^\circ\mathrm C`), wert: w, warum});
  return sc('modell', {
    frage: T`Eine Wanne enth\u00e4lt $${fZ(m)}\,\mathrm{kg}$ Wasser mit $${fZ(T0)}\,^\circ\mathrm C$. Es fliessen $${fZ(md)}\,\mathrm{kg/s}$ Wasser mit $${fZ(Tin)}\,^\circ\mathrm C$ zu und ebenso viel ab. \u00dcber die Oberfl\u00e4che ($A = ${fZ(A)}\,\mathrm{m^2}$, $\alpha = ${fZ(al)}\,\mathrm{\frac{J}{s\,m^2K}}$) gibt sie W\u00e4rme an Luft mit $${fZ(U)}\,^\circ\mathrm C$ ab, $c = ${fZ(c)}\,\mathrm{\frac{J}{kg\,K}}$. Welche Temperatur stellt sich auf Dauer ein?`,
    ok: o(Ti, T`Gewichtetes Mittel aus $\dot m c$ und $\alpha A$.`),
    falsch: [o(Tin, 'Ohne W\u00e4rmeabgabe \u00fcber die Oberfl\u00e4che.'), o((Tin + U) / 2, 'Ungewichtet gemittelt.'), o((a * Tin - b * U) / (a - b), 'Vorzeichen in der Bilanz verdreht.'), o(T0, 'Die Anfangstemperatur bleibt nicht.')],
    hinweis: T`$mc\,T' = \dot m c\,T_{zu} - \dot m c\,T - \alpha A\,(T - U)$, Skript S. 87. Dann $T' = 0$.`,
    zw: T`$\dot mc = ${f4(a)}\,\mathrm{W/K}$, $\alpha A = ${f4(b)}\,\mathrm{W/K}$`,
    weg: [T`$0 = ${f4(a)}\,(${fZ(Tin)} - T_\infty) - ${f4(b)}\,(T_\infty - ${fZ(U)})$.`, T`$T_\infty = \frac{${f4(a)}\cdot${fZ(Tin)} + ${f4(b)}\cdot${fZ(U)}}{${f4(a + b)}} = ${f4(Ti)}\,^\circ\mathrm C$.`],
    chk: {orakel: 'fluss', m, md, c, Tin, al, A, U, T0}, min: 3, pkt: 2});
};
GEN.m_fluss = () => B.fluss({m: pick([1, 2, 5]), md: pick([0.01, 0.02, 0.05, 0.2]), c: 4200, Tin: pick([60, 80]), al: pick([14, 20, 30]), A: pick([0.3, 0.5, 1]), U: pick([5, 10, 20]), T0: 40});

const MODELL = [
  {f: 'Wann darf man in der Energiebilanz mit Grad Celsius statt Kelvin rechnen?', ok: ['Wenn die Temperatur nur in Differenzen und Ableitungen vorkommt', 'Skript S. 47: Eine Verschiebung um 273.15 K f\u00e4llt dann heraus.'],
    falsch: [['Nie, die Physik verlangt Kelvin', 'Bei Differenzen ist es egal.'], ['Nur bei Abk\u00fchlung', 'Gilt auch beim Heizen.'], ['Wenn Massenstr\u00f6me vorkommen', 'Gerade dann muss man aufpassen, dass Zu- und Abfluss gleich gross sind.']],
    h: 'Was passiert mit $T - U$, wenn beide um 273.15 verschoben werden?', z: '$(T + 273.15) - (U + 273.15) = T - U$'},
  {f: T`Was bedeutet $\alpha$ in $q = \alpha A\,(T - U)$?`, ok: [T`Der W\u00e4rme\u00fcbergangskoeffizient in $\frac{J}{s\,m^2K}$`, 'Leistung pro Fl\u00e4che und Kelvin Temperaturdifferenz.'],
    falsch: [['Die spezifische W\u00e4rmekapazit\u00e4t', 'Das ist $c$ in J/(kg K).'], ['Die Zeitkonstante', T`$\tau = \frac{mc}{\alpha A}$.`], ['Die W\u00e4rmeleitf\u00e4higkeit des Materials', 'Hier geht es um den \u00dcbergang an der Oberfl\u00e4che.']],
    h: 'Einheiten ansehen.', z: T`$[q] = \mathrm W$`},
  {f: 'Wie modelliert man die Beschleunigung eines Autos bis zur H\u00f6chstgeschwindigkeit 4?', ok: [T`$v' = k\,(4 - v)$ mit $k > 0$`, 'Je n\u00e4her an der H\u00f6chstgeschwindigkeit, desto kleiner die Beschleunigung, Skript S. 31.'],
    falsch: [[T`$v' = k\,v$`, 'W\u00e4chst unbeschr\u00e4nkt.'], [T`$v' = k\,(v - 4)$`, 'Abstossend, $v$ entfernt sich von 4.'], [T`$v' = 4k$`, 'Konstante Beschleunigung ohne Grenze.']],
    h: 'Wo sollen die Pfeile waagrecht sein, und wie steil davor?', z: T`$v' = 0$ bei $v = 4$`}
];
GEN.m_begriff = () => ausListe('modell', MODELL);

// ---------- Woche 3: Variation der Konstanten ----------
B.vdkt = ({n, m, y0, t1}) => {
  // y' = (n/t) y + t^m, y(1) = y0. b = n ln t, a' = t^(m-n)
  const e = m - n + 1;
  const a = t => (e === 0 ? Math.log(t) : Math.pow(t, e) / e);
  const C = y0 - a(1), ok = (a(t1) + C) * Math.pow(t1, n);
  const o = (w, warum) => ({text: M(T`y(${fZ(t1)}) = ${f4(w)}`), wert: w, warum});
  const aT = e === 0 ? T`\ln t` : T`\frac{t^{${e}}}{${e}}`;
  const tm = m === 0 ? '1' : m === 1 ? 't' : `t^{${m}}`;
  return sc('vdk', {
    frage: T`L\u00f6se $y'(t) - \frac{${n}\,y(t)}{t} = ${tm}$ f\u00fcr $t > 0$ mit $y(1) = ${fZ(y0)}$. Wie gross ist $y(${fZ(t1)})$?`,
    ok: o(ok, T`$b = ${n}\ln t$, $a = ${aT} + C$, $y = (a + C)\,t^{${n}}$.`),
    falsch: [o(a(t1) * Math.pow(t1, n) + y0, 'Die Konstante nicht mit $e^{b}$ multipliziert.'), o((a(t1) + y0) * Math.pow(t1, n), T`$C = y_0$ gesetzt, ohne $a(1)$ abzuziehen.`),
      o((a(t1) + C) * Math.pow(t1, -n), T`Vorzeichen bei $b$: $g(t) = +\frac{${n}}{t}$.`), o(y0 * Math.pow(t1, n), 'Nur die homogene L\u00f6sung.')],
    hinweis: T`Lineare DG $y' = g(t)\,y + h(t)$, Ansatz $y = a(t)\,e^{b(t)}$ mit $b' = g$, $a' = \frac{h}{e^b}$, Skript S. 53.`,
    zw: T`$e^{b} = t^{${n}}$, $a' = ${tm === '1' ? '' : tm + '\\cdot '}t^{-${n}}$`,
    weg: [T`$g = \frac{${n}}{t}$: $b = ${n}\ln t$, $e^b = t^{${n}}$.`, T`$a' = \frac{${tm}}{t^{${n}}}$, $a = ${aT}$, $y = (${aT} + C)\,t^{${n}}$.`,
      T`$y(1) = ${fZ(y0)} \Rightarrow C = ${f4(C)}$, $y(${fZ(t1)}) = ${f4(ok)}$.`],
    chk: {orakel: 'vdkt', n, m, y0, t1}, min: 4, pkt: 3});
};
GEN.v_t = () => { const n = pick([1, 2, 3]), m = pick([0, 1, 2, 3]); return B.vdkt({n, m, y0: pick([1, 2, 5]), t1: pick([2, 3])}); };

B.vdkexp = ({k, c, mu, y0}) => {
  const A = c / (mu - k), ok = (y0 - A) * Math.exp(k) + A * Math.exp(mu);
  const o = (w, warum) => ({text: M(T`y(1) = ${f4(w)}`), wert: w, warum});
  return sc('vdk', {
    frage: T`L\u00f6se $y' = ${summe([[k, 'y']])} ${vz(c)}\,${ex(mu)}$ mit $y(0) = ${fZ(y0)}$. Wie gross ist $y(1)$?`,
    ok: o(ok, T`$y = \left(\frac{${fZ(c)}}{${f4(mu - k)}}${ex(mu - k)} + C\right)${ex(k)}$.`),
    falsch: [o(y0 * Math.exp(k) + A * Math.exp(mu), T`$C = y_0$ gesetzt. Richtig: $C = y_0 - \frac{c}{\mu - k}$.`), o((y0 - c / (mu + k)) * Math.exp(k) + c / (mu + k) * Math.exp(mu), T`Im Exponenten von $a'$ addiert: $a' = c\,e^{(\mu - k)t}$.`),
      o(y0 * Math.exp(k), 'Nur die homogene L\u00f6sung.'), o((y0 + A) * Math.exp(k) - A * Math.exp(mu), 'Vorzeichen von $a$ verdreht.')],
    hinweis: T`$b = ${fZ(k)}t$, $a' = ${fZ(c)}\,e^{${f4(mu)}t}\cdot e^{${f4(-k)}t}$.`,
    zw: T`$a = \frac{${fZ(c)}}{${f4(mu - k)}}e^{${f4(mu - k)}t} + C$`,
    weg: [T`$a = ${f4(A)}\,e^{${f4(mu - k)}t} + C$, $y = ${f4(A)}\,${ex(mu)} + C\,${ex(k)}$.`, T`$y(0) = ${fZ(y0)} \Rightarrow C = ${f4(y0 - A)}$.`, T`$y(1) = ${f4(y0 - A)}\,e^{${fZ(k)}} + ${f4(A)}\,e^{${fZ(mu)}} = ${f4(ok)}$.`],
    chk: {orakel: 'vdkexp', k, c, mu, y0}, min: 4, pkt: 3});
};
GEN.v_exp = () => { const k = pick([-2, -1, -0.5, 1]), mu = pick([-3, 0.5, 1, 2]); return mu === k ? null : B.vdkexp({k, c: pick([1, 2, 3, 4]), mu, y0: pick([0, 1, 2])}); };

const VDK = [
  {f: T`Welche DG ist linear im Sinne des Skripts, $y' = h(t) + g(t)\,y$?`, ok: [T`$y' = t^2\,y + \sin t$`, T`$g = t^2$, $h = \sin t$.`],
    falsch: [[T`$y' = y^2 + t$`, T`$y^2$ ist nicht linear in $y$.`], [T`$y' = \sin(y) + t$`, 'Nichtlinear in $y$.'], [T`$y' = e^{y}\,t$`, 'Nichtlinear, aber trennbar.']],
    h: 'Kommt $y$ nur in der ersten Potenz vor?', z: T`$f(t, y) = h(t) + g(t)\,y$`},
  {f: T`Bei der Variation der Konstanten: Was passiert mit der Integrationskonstante von $b(t)$?`, ok: ['Sie ist irrelevant und wird weggelassen, nur $a(t)$ bekommt ein $C$', 'Skript S. 54: $y = (a(t) + C)\\,e^{b(t)}$.'],
    falsch: [['Sie wird an den Anfangswert angepasst', 'Nur die von $a$.'], ['Beide Konstanten werden gleich gesetzt', 'Unn\u00f6tig.'], ['Man braucht sie f\u00fcr den homogenen Teil', 'Der homogene Teil steckt in $C\\,e^b$.']],
    h: 'Was passiert mit $e^{b + c}$?', z: T`$e^{b + c} = e^c e^b$, das $e^c$ geht in $C$ auf.`},
  {f: T`$y' = -2y + 4e^{5t}$. Welches $a'(t)$ ergibt der Ansatz $y = a\,e^{b}$?`, ok: [T`$a' = 4e^{7t}$`, T`$b = -2t$, $a' = \frac{4e^{5t}}{e^{-2t}} = 4e^{7t}$.`],
    falsch: [[T`$a' = 4e^{3t}$`, T`Durch $e^{+2t}$ statt $e^{-2t}$ geteilt.`], [T`$a' = 4e^{5t}$`, T`Nicht durch $e^b$ geteilt.`], [T`$a' = -2$`, T`Das ist $b'$.`]],
    h: T`$b' = g(t)$, $a' = \frac{h(t)}{e^{b(t)}}$.`, z: T`$e^{-b} = e^{2t}$`},
  {f: T`Die Zuckerl\u00f6sung $y' = 3 - \frac{0.2y}{1 + 0.1t}$, $y(0) = 4$. Was ist $e^{b(t)}$?`, ok: [T`$(1 + 0.1t)^{-2}$`, T`$b = \int\frac{-0.2}{1 + 0.1t}dt = -2\ln(1 + 0.1t)$, Skript S. 57.`],
    falsch: [[T`$(1 + 0.1t)^{2}$`, 'Vorzeichen.'], [T`$e^{-0.2t}$`, 'Den Nenner vergessen.'], [T`$(1 + 0.1t)^{-0.2}$`, 'Den Faktor $\\frac{1}{0.1}$ aus der Substitution vergessen.']],
    h: T`$\int\frac{1}{1 + 0.1t}dt = 10\ln(1 + 0.1t)$`, z: T`$-0.2\cdot10 = -2$`}
];
GEN.v_begriff = () => ausListe('vdk', VDK);

// ---------- Woche 3: elektrische Schaltungen ----------
const fsec = t => (t < 1e-3 ? Q(t * 1e6, 'us') : t < 1 ? Q(t * 1e3, 'ms') : Q(t, 's'));
const fF = c => (c < 1e-6 ? Q(c * 1e9, 'nF') : c < 1e-3 ? Q(c * 1e6, 'uF') : Q(c * 1e3, 'mF'));
B.rc = ({R, C, U0, x}) => {
  const tau = R * C, t1 = x * tau, ok = U0 * (1 - Math.exp(-x));
  const o = (w, warum) => ({text: M(T`u_C = ${fZ(w)}\,\mathrm V`), wert: w, warum});
  return sc('rc', {
    frage: T`RC-Reihenschaltung, $R = ${fZ(R)}\,\Omega$, $C = ${fF(C)}$, Kondensator leer. Bei $t = 0$ wird $U_0 = ${fZ(U0)}\,\mathrm V$ angelegt. Wie gross ist $u_C$ nach $${fsec(t1)}$?`,
    ok: o(ok, T`$Q = U_0C\,(1 - e^{-t/(RC)})$, $u_C = \frac QC$.`),
    falsch: [o(U0 * Math.exp(-x), T`Das ist die Entladung, oder die Spannung am Widerstand.`), o(U0 * (1 - Math.exp(-t1 * R / C)), T`$\tau = \frac RC$ statt $RC$.`),
      o(U0 * x, 'Linear gerechnet, als ob der Anfangsstrom bliebe.'), o(U0, 'Voll geladen erst nach einigen $\\tau$.')],
    hinweis: T`Kirchhoff: $R\,Q' + \frac1C Q = U_0$, Skript S. 62.`,
    zw: T`$\tau = RC = ${fsec(tau)}$, $\frac t\tau = ${fZ(x)}$`,
    weg: [T`$\tau = ${fZ(R)}\cdot${fF(C)} = ${fsec(tau)}$.`, T`$u_C = ${fZ(U0)}\,\mathrm V\cdot(1 - e^{-${fZ(x)}}) = ${f4(ok)}\,\mathrm V$.`],
    chk: {orakel: 'rc', R, C, U0, x}, min: 2});
};
GEN.r_rc = () => B.rc({R: pick([100, 1000, 4700, 10000]), C: pick([1e-6, 4.7e-6, 10e-6, 100e-6]), U0: pick([5, 10, 12, 24]), x: pick([0.5, 1, 2, 3])});

B.rl = ({U0, R, L, t1}) => {
  const ok = U0 / R * (1 - Math.exp(-R * t1 / L));
  const o = (w, warum) => ({text: M(T`I(${fsec(t1)}) = ${fZ(w)}\,\mathrm A`), wert: w, warum});
  return sc('rc', {
    frage: T`Einschalten einer RL-Reihenschaltung: $U_0 = ${fZ(U0)}\,\mathrm V$, $R = ${fZ(R)}\,\Omega$, $L = ${fZ(L)}\,\mathrm H$, $I(0) = 0$. Wie gross ist der Strom nach $${fsec(t1)}$?`,
    ok: o(ok, T`$L\,I' + R\,I = U_0$, $I = \frac{U_0}{R}(1 - e^{-Rt/L})$.`),
    falsch: [o(U0 / R * (1 - Math.exp(-L * t1 / R)), T`Zeitkonstante umgedreht: $\tau = \frac LR$.`), o(U0 / R * Math.exp(-R * t1 / L), 'Abklingend statt ansteigend.'),
      o(U0 / L * t1, T`Nur $I' = \frac{U_0}{L}$, der Widerstand fehlt.`), o(U0 / R, 'Endwert, erst nach einigen $\\tau$.')],
    hinweis: T`$I' = \frac{U_0}{L} - \frac RL I$, Skript S. 67.`,
    zw: T`$\frac RL = ${fZ(R / L)}\,\mathrm{s^{-1}}$`,
    weg: [T`$I' = ${fZ(U0 / L)} - ${fZ(R / L)}\,I$, Endwert $\frac{U_0}{R} = ${fZ(U0 / R)}\,\mathrm A$.`, T`$I = ${fZ(U0 / R)}\,(1 - e^{-${fZ(R / L)}t})$, $I(${fsec(t1)}) = ${f4(ok)}\,\mathrm A$.`],
    chk: {orakel: 'rl', U0, R, L, t1}, min: 2});
};
GEN.r_rl = () => B.rl({U0: pick([12, 24, 60]), R: pick([6, 12, 20]), L: pick([1, 2, 4]), t1: pick([0.1, 0.2, 0.5])});

B.rlac = ({U, w, R, L}) => {
  const Z = Math.sqrt(R * R + w * w * L * L), I = U / Z, ph = Math.atan(w * L / R) * 180 / PI;
  const txt = v => T`$\hat I = ${fZ(v[0])}\,\mathrm A$, nacheilend um $${fZ(v[1])}^\circ$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('rc', {
    frage: T`An einer RL-Reihenschaltung ($R = ${fZ(R)}\,\Omega$, $L = ${fZ(L)}\,\mathrm H$) liegt $U(t) = ${fZ(U)}\,\mathrm V\cdot\sin(${fZ(w)}t)$. Wie gross ist die Amplitude des station\u00e4ren Stroms und seine Phasenverschiebung gegen\u00fcber der Spannung?`,
    ok: o([I, ph], T`Der Einschwinganteil klingt ab, \u00fcbrig bleibt die Zeigerl\u00f6sung mit $Z = R + i\omega L$.`),
    falsch: [o([U / R, ph], 'Nur den Widerstand gerechnet.'), o([U / (R + w * L), ph], 'Betr\u00e4ge linear addiert, sie stehen senkrecht.'),
      o([I, Math.atan(R / (w * L)) * 180 / PI], T`Winkel mit $\frac{R}{\omega L}$ statt $\frac{\omega L}{R}$.`), o([U / (w * L), 90], 'Nur die Induktivit\u00e4t.')],
    hinweis: T`$\hat I = \frac{\hat U}{\sqrt{R^2 + (\omega L)^2}}$, $\varphi = \arctan\frac{\omega L}{R}$, Skript S. 68.`,
    zw: T`$\omega L = ${fZ(w * L)}\,\Omega$, $Z = ${f4(Z)}\,\Omega$`,
    weg: [T`$\lvert Z\rvert = \sqrt{${fZ(R)}^2 + ${fZ(w * L)}^2} = ${f4(Z)}\,\Omega$.`, T`$\hat I = \frac{${fZ(U)}}{${f4(Z)}} = ${f4(I)}\,\mathrm A$, $\varphi = ${f4(ph)}^\circ$.`],
    chk: {orakel: 'rlac', U, w, R, L}, min: 3, pkt: 2});
};
GEN.r_ac = () => B.rlac({U: pick([10, 60, 100]), w: pick([10, 30, 50]), R: pick([5, 12, 20]), L: pick([0.1, 0.4, 1, 4])});

const RC = [
  {f: 'Was ist der transiente Anteil der L\u00f6sung bei Wechselspannung?', ok: ['Der abklingende Teil, der vom Anfangswert zum station\u00e4ren Strom \u00fcberleitet', 'Skript S. 66.'],
    falsch: [['Der Teil, den man mit Zeigern berechnet', 'Das ist der station\u00e4re Anteil.'], ['Der Gleichanteil', 'Er klingt exponentiell ab.'], ['Die Wechselspannung selbst', 'Nein.']],
    h: 'Was bleibt nach langer Zeit \u00fcbrig?', z: T`$I = I_{stat} + I_{trans}$`},
  {f: 'Warum kann die Zeigerrechnung den Anfangswert nicht ber\u00fccksichtigen?', ok: ['Sie liefert nur die station\u00e4re L\u00f6sung, den Einschwingvorgang nicht', 'Der Anfangswert steckt im transienten Teil.'],
    falsch: [['Weil Zeiger komplex sind', 'Hat damit nichts zu tun.'], ['Weil der Anfangswert immer null ist', 'Er kann beliebig sein.'], ['Sie kann es, mit einem zus\u00e4tzlichen Zeiger', 'Nein.']],
    h: 'Welcher Teil h\u00e4ngt vom Anfangswert ab?', z: 'Nur der transiente.'},
  {f: T`Entladung $R\,Q' + \frac1C Q = 0$, $Q(0) = Q_0$. L\u00f6sung?`, ok: [T`$Q(t) = Q_0\,e^{-t/(RC)}$`, 'Trennung der Variablen, Skript S. 61.'],
    falsch: [[T`$Q(t) = Q_0\,(1 - e^{-t/(RC)})$`, 'Das ist die Aufladung.'], [T`$Q(t) = Q_0\,e^{-RC\,t}$`, 'Zeitkonstante umgedreht.'], [T`$Q(t) = Q_0\,e^{t/(RC)}$`, 'W\u00fcrde wachsen.']],
    h: T`$Q' = -\frac{1}{RC}Q$`, z: T`$y' = ky \Rightarrow y = y_0e^{kt}$`}
];
GEN.r_begriff = () => ausListe('rc', RC);

// ---------- Woche 4: Euler- und Runge-Verfahren ----------
const FN = {
  quot: {tex: T`-\frac{y}{t}`, f: (t, y) => -y / t, t0: 1, y0: [10, 4, 2]},
  logi: {tex: T`y - t\,y^2`, f: (t, y) => y - t * y * y, t0: 0, y0: [1, 2]},
  cosq: {tex: T`y^2\cos(t)`, f: (t, y) => y * y * Math.cos(t), t0: 0, y0: [0.5, 1]},
  lin: {tex: T`t - y`, f: (t, y) => t - y, t0: 0, y0: [1, 2, 0]},
  gauss: {tex: T`-2t\,y`, f: (t, y) => -2 * t * y, t0: 0, y0: [1, 2]},
  exp: {tex: T`3t^2e^{-y}`, f: (t, y) => 3 * t * t * Math.exp(-y), t0: 1, y0: [0, 1]}
};
const euler = (f, t, y, h, n) => { for (let i = 0; i < n; i++) { y += h * f(t, y); t += h; } return y; };
const runge = (f, t, y, h, n) => { for (let i = 0; i < n; i++) { const ym = y + h / 2 * f(t, y); y += h * f(t + h / 2, ym); t += h; } return y; };
const rk4 = (f, t, y, h, n) => { for (let i = 0; i < n; i++) { const k1 = f(t, y), k2 = f(t + h / 2, y + h / 2 * k1), k3 = f(t + h / 2, y + h / 2 * k2), k4 = f(t + h, y + h * k3); y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; t += h; } return y; };
const awpText = (art, y0) => T`$y'(t) = ${FN[art].tex}$, $y(${fZ(FN[art].t0)}) = ${fZ(y0)}$`;

B.euler = ({art, y0, h, n}, fig) => {
  const F = FN[art], t0 = F.t0, ok = euler(F.f, t0, y0, h, n);
  const o = (w, warum) => ({text: M(T`y^{(${n})} = ${zahl(w, 5)}`), wert: w, warum});
  const schritte = []; let t = t0, y = y0;
  for (let i = 0; i < n; i++) { const s = F.f(t, y); schritte.push(T`$y^{(${i + 1})} = ${f4(y)} + ${fZ(h)}\cdot f(${fZ(t)}, ${f4(y)}) = ${f4(y)} + ${fZ(h)}\cdot(${f4(s)}) = ${f4(y + h * s)}$.`); y += h * s; t += h; }
  return sc('num', {
    frage: T`${fig ? '' : awpText(art, y0) + '. '}F\u00fchre ${n === 1 ? 'einen Schritt' : 'zwei Schritte'} des Euler-Verfahrens mit $h = ${fZ(h)}$ durch. Welcher Wert ergibt sich f\u00fcr $y(${fZ(t0 + n * h)})$?`,
    ok: o(ok, T`$y^{(k+1)} = y^{(k)} + h\,f(t_k, y^{(k)})$.`),
    falsch: [o(runge(F.f, t0, y0, h, n), 'Das ist das Runge-Verfahren.'), o(euler((tt, yy) => F.f(tt + h, yy), t0, y0, h, n), T`Steigung am Ende des Schritts ($t_{k+1}$) genommen.`),
      o(euler(F.f, t0, y0, h / 2, n), T`Mit $\frac h2$ gerechnet.`), o(y0 + n * h * F.f(t0, y0), 'Die Anfangssteigung f\u00fcr alle Schritte verwendet.'), o(euler(F.f, t0, y0, h, n) - 2 * h * F.f(t0, y0), 'Vorzeichenfehler.')],
    hinweis: T`Euler folgt \u00fcber den ganzen Schritt dem Pfeil am Anfang, Skript S. 70.`,
    zw: T`$f(${fZ(t0)}, ${fZ(y0)}) = ${f4(F.f(t0, y0))}$`,
    weg: schritte, chk: {orakel: 'euler', art, y0, h, n, tol: 0.002}, tol: 0.002, min: n + 1, pkt: n});
};
GEN.n_euler = () => { const art = pick(Object.keys(FN)); return B.euler({art, y0: pick(FN[art].y0), h: pick([0.1, 0.2, 0.5]), n: pick([1, 2])}); };

B.runge = ({art, y0, h, n}, fig) => {
  const F = FN[art], t0 = F.t0, ok = runge(F.f, t0, y0, h, n);
  const o = (w, warum) => ({text: M(T`y^{(${n})} = ${zahl(w, 5)}`), wert: w, warum});
  const schritte = []; let t = t0, y = y0;
  for (let i = 0; i < n; i++) { const ym = y + h / 2 * F.f(t, y), yn = y + h * F.f(t + h / 2, ym); schritte.push(T`$y^* = ${f4(y)} + ${fZ(h / 2)}\cdot f(${fZ(t)}, ${f4(y)}) = ${f4(ym)}$, $y^{(${i + 1})} = ${f4(y)} + ${fZ(h)}\cdot f(${fZ(t + h / 2)}, ${f4(ym)}) = ${f4(yn)}$.`); y = yn; t += h; }
  return sc('num', {
    frage: T`${fig ? '' : awpText(art, y0) + '. '}F\u00fchre ${n === 1 ? 'einen Schritt' : 'zwei Schritte'} des Runge-Verfahrens (modifiziertes Euler) mit $h = ${fZ(h)}$ durch. Ergebnis f\u00fcr $y(${fZ(t0 + n * h)})$?`,
    ok: o(ok, 'Halber Euler-Schritt zur Mitte, dann der ganze Schritt mit der Mittensteigung.'),
    falsch: [o(euler(F.f, t0, y0, h, n), 'Das ist das Euler-Verfahren.'),
      o((() => { let yy = y0, tt = t0; for (let i = 0; i < n; i++) { const ym = yy + h * F.f(tt, yy); yy += h * F.f(tt + h / 2, ym); tt += h; } return yy; })(), T`Zur Mitte mit $h$ statt $\frac h2$ gegangen.`),
      o((() => { let yy = y0, tt = t0; for (let i = 0; i < n; i++) { const ym = yy + h / 2 * F.f(tt, yy); yy += h * F.f(tt, ym); tt += h; } return yy; })(), T`Mittensteigung bei $t_k$ statt $t_k + \frac h2$ ausgewertet.`),
      o((() => { let yy = y0, tt = t0; for (let i = 0; i < n; i++) { const ym = yy + h / 2 * F.f(tt, yy); yy = ym + h * F.f(tt + h / 2, ym); tt += h; } return yy; })(), T`Am Schluss von $y^*$ statt von $y^{(k)}$ aus gerechnet.`)],
    hinweis: T`$y^{(k+1)} = y^{(k)} + h\,f\!\left(t_k + \frac h2,\ y^{(k)} + \frac h2 f(t_k, y^{(k)})\right)$, Skript S. 75.`,
    zw: T`$y^* = ${f4(y0)} + ${fZ(h / 2)}\cdot${f4(F.f(t0, y0))} = ${f4(y0 + h / 2 * F.f(t0, y0))}$`,
    weg: schritte, chk: {orakel: 'runge', art, y0, h, n, tol: 0.002}, tol: 0.002, min: 2 * n + 1, pkt: n + 1});
};
GEN.n_runge = () => { const art = pick(Object.keys(FN)); return B.runge({art, y0: pick(FN[art].y0), h: pick([0.1, 0.2, 0.5]), n: pick([1, 1, 2])}); };

const VERF = {Euler: 1, Runge: 2, Heun: 3, 'klassischen Runge-Kutta': 4};
B.ordnung = ({v, e1, q}) => {
  const p = VERF[v], ok = e1 / Math.pow(q, p);
  const o = (w, warum) => ({text: M(T`e_h \approx ${zahl(w, 3)}`), wert: w, warum});
  return sc('num', {
    frage: T`Mit dem ${v}-Verfahren betr\u00e4gt der Fehler bei $t = 4$ mit Schrittweite $h$ etwa $${zahl(e1, 3)}$. Wie gross ist er ungef\u00e4hr mit $\frac{h}{${q}}$?`,
    ok: o(ok, T`Ordnung $p = ${p}$: $e_h \approx c\,h^{${p}}$.`),
    falsch: [1, 2, 3, 4].filter(x => x !== p).map(x => o(e1 / Math.pow(q, x), `Das w\u00e4re Ordnung ${x}.`)).concat([o(e1 / q / 2, 'Geraten.')]),
    hinweis: 'Euler Ordnung 1, Runge 2, Heun 3, klassisches RK 4, Skript S. 123.',
    zw: T`Faktor $${q}^{${p}} = ${Math.pow(q, p)}$`,
    weg: [T`$e_{h/${q}} \approx \frac{e_h}{${q}^{${p}}} = \frac{${zahl(e1, 3)}}{${Math.pow(q, p)}} = ${zahl(ok, 3)}$.`],
    chk: {orakel: 'ordnung', p, e1, q}, min: 1});
};
GEN.n_ord = () => B.ordnung({v: pick(Object.keys(VERF)), e1: pick([0.08, 0.1, 0.0851, 0.2]), q: pick([2, 10])});

// ---------- Woche 5: DG-Systeme und hoehere Ordnung ----------
const SYS = {
  skript: {tex: T`y_1' = y_2 - 2y_1,\quad y_2' = y_1 - 0.5\,y_1y_2`, f: (a, b) => [b - 2 * a, a - 0.5 * a * b], y: [[2, 1], [1, 2]]},
  pendel: {tex: T`y_1' = y_2,\quad y_2' = -\sin(y_1)`, f: (a, b) => [b, -Math.sin(a)], y: [[1, 0], [0.5, 0.2]]},
  feder: {tex: T`y_1' = y_2,\quad y_2' = -4y_1 - 0.5\,y_2`, f: (a, b) => [b, -4 * a - 0.5 * b], y: [[1, 0], [0, 2]]},
  rauber: {tex: T`y_1' = y_1 - y_1y_2,\quad y_2' = -y_2 + y_1y_2`, f: (a, b) => [a - a * b, -b + a * b], y: [[2, 1], [0.5, 2]]}
};
B.syseuler = ({art, y1, y2, h}) => {
  const S = SYS[art], d = S.f(y1, y2), ok = [y1 + h * d[0], y2 + h * d[1]];
  const gs = (() => { const a = y1 + h * d[0]; return [a, y2 + h * S.f(a, y2)[1]]; })();
  const o = (w, warum) => ({text: T`$y^{(1)} = (${f4(w[0])},\ ${f4(w[1])})$`, wert: w, warum});
  return sc('sys', {
    frage: T`System $${S.tex}$, $y(0) = (${fZ(y1)}, ${fZ(y2)})$. Ein Euler-Schritt mit $h = ${fZ(h)}$ ergibt`,
    ok: o(ok, 'Jede Komponente mit den alten Werten beider Komponenten.'),
    falsch: [o(gs, T`F\u00fcr $y_2$ schon das neue $y_1$ eingesetzt. Beide Komponenten mit $y^{(0)}$ rechnen.`), o([y1 + h * d[1], y2 + h * d[0]], 'Komponenten vertauscht.'),
      o([y1 + d[0], y2 + d[1]], T`Das $h$ vergessen.`), o([h * d[0], h * d[1]], T`Nur $h\,f$ ohne $y^{(0)}$.`)],
    hinweis: T`$y^{(k+1)} = y^{(k)} + h\,f(t_k, y^{(k)})$ in Vektorform, Skript S. 96.`,
    zw: T`$f(y^{(0)}) = (${f4(d[0])},\ ${f4(d[1])})$`,
    weg: [T`$f(${fZ(y1)}, ${fZ(y2)}) = (${f4(d[0])},\ ${f4(d[1])})$.`, T`$y^{(1)} = (${fZ(y1)}, ${fZ(y2)}) + ${fZ(h)}\cdot(${f4(d[0])}, ${f4(d[1])}) = (${f4(ok[0])},\ ${f4(ok[1])})$.`],
    chk: {orakel: 'syseuler', art, y1, y2, h}, min: 2});
};
GEN.s_euler = () => { const art = pick(Object.keys(SYS)), y = pick(SYS[art].y); return B.syseuler({art, y1: y[0], y2: y[1], h: pick([0.1, 0.2, 0.5])}); };

const GT = [['e^{-t}', 'e^{-t}'], ['\\cos(t)', '\\cos(t)'], ['t', 't'], ['0', '']];
B.trafo = ({a, b, c, gi}) => {
  const g = GT[gi][1];
  const rhs = (aa, bb, cc, gg) => { const s = summe([[-bb / aa, 'z_2'], [-cc / aa, 'z_1']]); return gg ? `${s} ${aa === 1 ? '+ ' + gg : '+ \\frac{' + gg + '}{' + fZ(aa) + '}'}` : s; };
  const o = (s, warum) => ({text: T`$z_1' = z_2$, $z_2' = ${s}$`, warum});
  const falsch = [o(rhs(a, -b, -c, g), 'Beim Umstellen nach $y\'\'$ die Vorzeichen nicht gewechselt.'), o(rhs(1, b, c, g), T`Nicht durch $${fZ(a)}$ geteilt.`),
    o(rhs(a, c, b, g), T`$z_1 = y$ und $z_2 = y'$ vertauscht.`)];
  if (a !== 1) falsch.push(o(summe([[-b / a, 'z_2'], [-c / a, 'z_1']]) + (g ? ' + ' + g : ''), 'Die Inhomogenit\u00e4t nicht durch $a$ geteilt.'));
  else falsch.push(o(summe([[-b, 'z_1'], [-c, 'z_2']]) + (g ? ' + ' + g : ''), 'Koeffizienten den falschen Unbekannten zugeordnet.'));
  return sc('sys', {
    frage: T`Schreibe $${dg2(a, b, c, GT[gi][0])}$ als System 1. Ordnung mit $z_1 = y$, $z_2 = y'$.`,
    ok: o(rhs(a, b, c, g), 'Nach $y\'\'$ aufl\u00f6sen und $y\'\' = z_2\'$ setzen.'), falsch,
    hinweis: T`$z_1' = y' = z_2$, $z_2' = y''$, Skript S. 102.`,
    zw: T`$y'' = \frac{1}{${fZ(a)}}\left(${GT[gi][0]} ${vz(-b)}\,y' ${vz(-c)}\,y\right)$`,
    weg: [T`Nach $y''$ aufl\u00f6sen: $y'' = ${rhs(a, b, c, g).replace(/z_2/g, "y'").replace(/z_1/g, 'y')}$.`, T`Mit $z_1 = y$, $z_2 = y'$: $z_1' = z_2$, $z_2' = ${rhs(a, b, c, g)}$.`], min: 2});
};
GEN.s_trafo = () => { const a = pick([1, 1, 2, 5]), b = pick([-3, -1, 1, 2, 3]), c = pick([-2, 1, 4, 8]); return b === c ? null : B.trafo({a, b, c, gi: pick([0, 1, 2, 3])}); };

const SYSB = [
  {f: T`Wie viele neue Unbekannte braucht $y''' = 2y' + \ln(y'') + y\cos t$ als System?`, ok: ['Drei: $z_1 = y$, $z_2 = y\'$, $z_3 = y\'\'$', 'Ordnung $n$ ergibt $n$ Komponenten, Skript S. 102.'],
    falsch: [['Zwei', 'Dann fehlt $y\'\'$.'], ['Vier', 'Die h\u00f6chste Ableitung wird keine Unbekannte, sie wird zur Ableitung von $z_3$.'], ['Eine', 'Nur bei Ordnung 1.']],
    h: 'Welche Ableitungen kommen auf der rechten Seite vor?', z: T`$y, y', y''$`},
  {f: 'Welche Anfangswerte braucht das Pendel als System?', ok: [T`Anfangsauslenkung $\varphi(0)$ und Anfangswinkelgeschwindigkeit $\varphi'(0)$`, 'Jede Komponente braucht ihren Anfangswert, Skript S. 100.'],
    falsch: [[T`Nur $\varphi(0)$`, 'Die zweite Komponente braucht auch einen.'], ['Die Pendell\u00e4nge und die Masse', 'Das sind Parameter.'], [T`$\varphi(0)$ und $\varphi''(0)$`, T`$\varphi''$ folgt aus der DG.`]],
    h: 'Eine Ordnung, ein Anfangswert.', z: T`$y_1(0), y_2(0)$`},
  {f: T`Wann ist das lineare Pendel $\varphi'' = -\frac ga\varphi$ eine gute N\u00e4herung?`, ok: ['F\u00fcr kleine Auslenkungen, weil dann $\\sin\\varphi \\approx \\varphi$', 'Tangente im Nullpunkt, Skript S. 101.'],
    falsch: [['F\u00fcr grosse Auslenkungen nahe $\\pi$', 'Dort weicht der Sinus stark ab.'], ['Immer, wenn keine Reibung vorliegt', 'Die Reibung hat damit nichts zu tun.'], ['F\u00fcr lange Pendel', 'Die L\u00e4nge \u00e4ndert die Frequenz, nicht die G\u00fcte der N\u00e4herung.']],
    h: 'Wo ist $\\sin\\varphi \\approx \\varphi$?', z: 'Taylor im Nullpunkt.'}
];
GEN.s_begriff = () => ausListe('sys', SYSB);

// ---------- Woche 5: Widerstandskraft ----------
const G = 9.81;
B.grenz = ({m, cw, rho, A}) => {
  const ok = Math.sqrt(2 * m * G / (rho * cw * A));
  const o = (w, warum) => ({text: M(T`v = ${fZ(w)}\,\mathrm{m/s}`), wert: w, warum});
  return sc('wid', {
    frage: T`Ein K\u00f6rper ($m = ${fZ(m)}\,\mathrm{kg}$) f\u00e4llt mit wirbelbehafteter Umstr\u00f6mung, $c_W = ${fZ(cw)}$, $A = ${fZ(A)}\,\mathrm{m^2}$, $\rho_{Luft} = ${fZ(rho)}\,\mathrm{kg/m^3}$. Welche Grenzgeschwindigkeit erreicht er?`,
    ok: o(ok, T`$v' = 0$: $mg = \frac12c_W\rho Av^2$.`),
    falsch: [o(ok / Math.SQRT2, T`Den Faktor $\frac12$ in $F_W$ vergessen.`), o(ok * ok, 'Die Wurzel vergessen.'), o(m * G / (0.5 * cw * rho * A), T`Lineares Widerstandsgesetz $F_W = \mu v$ verwendet.`), o(ok / Math.sqrt(G), T`$g$ vergessen.`)],
    hinweis: T`$m\,v' = -mg - \mu\lvert v\rvert v$, $\mu = \frac12c_W\rho A$, Skript S. 108.`,
    zw: T`$\mu = ${f4(0.5 * cw * rho * A)}\,\mathrm{kg/m}$`,
    weg: [T`$\mu = \frac12\cdot${fZ(cw)}\cdot${fZ(rho)}\cdot${fZ(A)} = ${f4(0.5 * cw * rho * A)}\,\mathrm{kg/m}$.`, T`$v = \sqrt{\frac{mg}{\mu}} = ${f4(ok)}\,\mathrm{m/s}$ (nach unten).`],
    chk: {orakel: 'grenz', m, cw, rho, A}, min: 2});
};
GEN.w_grenz = () => pick([() => B.grenz({m: 95, cw: pick([0.8, 1.3]), rho: 1.2, A: pick([0.5, 30])}), () => B.grenz({m: pick([60, 80, 100]), cw: pick([0.7, 1.0, 1.3]), rho: 1.2, A: pick([0.4, 0.7, 25, 40])})])();

B.kugel = ({rs, d, cw, rl}) => {
  const r = d / 2, V = 4 / 3 * PI * r ** 3, m = rs * V, A = PI * r * r, k = 0.5 * cw * rl * A / m;
  const txt = w => T`$m = ${fZ(w[0], 4)}\,\mathrm{kg}$, $y'' = -9.81 - ${zahl(w[1], 3)}\,\lvert y'\rvert y' + \dots$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const Vf = PI * d ** 3 * 4 / 3;
  return sc('wid', {
    frage: T`Ein kugelf\u00f6rmiger Sandsack (Dichte $${fZ(rs)}\,\mathrm{kg/m^3}$, Durchmesser $${fZ(d)}\,\mathrm m$) f\u00e4llt in Luft ($${fZ(rl)}\,\mathrm{kg/m^3}$, $c_W = ${fZ(cw)}$), wie im Bungee-Beispiel der Beispielpr\u00fcfung 2. Masse und Reibungskoeffizient nach Division durch $m$?`,
    ok: o([m, k], T`$V = \frac43\pi r^3$, $A = \pi r^2$, $\frac{\mu}{m} = \frac{c_W\rho A}{2m}$.`),
    falsch: [o([rs * Vf, 0.5 * cw * rl * PI * d * d / (rs * Vf)], 'Mit dem Durchmesser statt dem Radius gerechnet.'), o([m, cw * rl * A / m], T`Den Faktor $\frac12$ vergessen.`),
      o([m, 0.5 * cw * rl * A], T`Nicht durch $m$ geteilt.`), o([m, 0.5 * cw * rl * 4 * PI * r * r / m], 'Mit der Kugeloberfl\u00e4che statt der Stirnfl\u00e4che gerechnet.')],
    hinweis: T`Stirnfl\u00e4che ist der Kreis $\pi r^2$, nicht die Oberfl\u00e4che.`,
    zw: T`$r = ${fZ(r)}\,\mathrm m$, $A = ${f4(A)}\,\mathrm{m^2}$`,
    weg: [T`$m = ${fZ(rs)}\cdot\frac43\pi\cdot${fZ(r)}^3 = ${f4(m)}\,\mathrm{kg}$.`, T`$\frac{\mu}{m} = \frac{0.5\cdot${fZ(cw)}\cdot${fZ(rl)}\cdot${f4(A)}}{${f4(m)}} = ${zahl(k, 3)}\,\mathrm{1/m}$.`],
    chk: {orakel: 'kugel', rs, d, cw, rl}, min: 3, pkt: 2});
};
GEN.w_kugel = () => B.kugel({rs: pick([1400, 1600, 2000]), d: pick([0.3, 0.4, 0.5]), cw: 0.47, rl: 1.2});

const WID = [
  {f: 'Warum schreibt man den Luftwiderstand beim senkrechten Wurf als $-\\mu\\lvert v\\rvert v$?', ok: ['Damit die Kraft beim Steigen und beim Fallen der Bewegung entgegen wirkt', 'Eine Gleichung f\u00fcr beide Richtungen, Skript S. 108.'],
    falsch: [['Damit die Kraft immer nach unten zeigt', 'Beim Fallen zeigt sie nach oben.'], ['Weil $v^2$ negativ werden kann', '$v^2 \\ge 0$.'], ['Weil der Betrag die DG linear macht', 'Sie bleibt nichtlinear.']],
    h: 'Vorzeichen von $\\lvert v\\rvert v$ f\u00fcr $v > 0$ und $v < 0$?', z: '$\\lvert v\\rvert v$ hat das Vorzeichen von $v$.'},
  {f: 'Wann gilt das lineare Widerstandsgesetz $F_W = \\mu v$?', ok: ['Bei wirbelfreier Umstr\u00f6mung, kleiner Reynolds-Zahl (Stokes, $6\\pi\\eta rv$ f\u00fcr die Kugel)', 'Skript S. 106 und 116.'],
    falsch: [['Bei hoher Geschwindigkeit in Luft', 'Dann wirbelbehaftet, $F_W \\sim v^2$.'], ['Immer bei Kugeln', 'Nur f\u00fcr $Re \\lesssim 1$.'], ['Bei trockener Reibung', 'Gleitreibung $\\mu_GF_N$ ist unabh\u00e4ngig von $v$.']],
    h: 'Reynolds-Zahl $Re = \\frac{\\rho vL}{\\eta}$.', z: 'Klein: Stokes. $10^3$ bis $10^5$: $c_W = 0.47$.'},
  {f: 'Welche Gr\u00f6sse ist f\u00fcr $F_W = \\frac12c_W\\rho Av^2$ die Fl\u00e4che $A$?', ok: ['Die Stirnfl\u00e4che, also die Projektion in Bewegungsrichtung', 'Bei der Kugel $\\pi r^2$.'],
    falsch: [['Die gesamte Oberfl\u00e4che', 'Bei der Kugel w\u00e4re das $4\\pi r^2$.'], ['Die Querschnittsfl\u00e4che quer zur Bewegung durch den Schwerpunkt', 'F\u00fcr die Kugel zuf\u00e4llig gleich, allgemein nicht gemeint.'], ['Die Fl\u00e4che des Fallschirms nur nach dem \u00d6ffnen', 'Vorher die K\u00f6rperstirnfl\u00e4che.']],
    h: 'Was sieht die anstr\u00f6mende Luft?', z: 'Projektion.'}
];
GEN.w_begriff = () => ausListe('wid', WID);

// ---------- Woche 7: Runge-Kutta, ode45 ----------
B.rk4 = ({art, y0, h}) => {
  const F = FN[art], t = F.t0, k1 = F.f(t, y0), k2 = F.f(t + h / 2, y0 + h / 2 * k1), k3 = F.f(t + h / 2, y0 + h / 2 * k2), k4 = F.f(t + h, y0 + h * k3);
  const ok = y0 + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
  const o = (w, warum) => ({text: M(T`y^{(1)} = ${zahl(w, 5)}`), wert: w, warum});
  return sc('rk', {
    frage: T`${awpText(art, y0)}. Ein Schritt des klassischen Runge-Kutta-Verfahrens mit $h = ${fZ(h)}$ ergibt`,
    ok: o(ok, 'Gewichte $\\frac16, \\frac26, \\frac26, \\frac16$ (Simpson).'),
    falsch: [o(y0 + h * (k1 + k2 + k3 + k4) / 4, 'Alle vier $k$-Werte gleich gewichtet.'), o(y0 + h * k2, 'Das ist das Runge-Verfahren.'), o(y0 + h * k1, 'Das ist Euler.'),
      o(y0 + h * (k1 + 2 * k2 + 2 * k3 + k4) / 4, 'Durch 4 statt durch 6 geteilt.')],
    hinweis: T`$k_1 = f(t_k, y)$, $k_2 = f(t_k + \frac h2, y + \frac h2k_1)$, $k_3 = f(t_k + \frac h2, y + \frac h2k_2)$, $k_4 = f(t_k + h, y + hk_3)$, Skript S. 121.`,
    zw: T`$k_1 = ${f4(k1)}$, $k_2 = ${f4(k2)}$`,
    weg: [T`$k_1 = ${f4(k1)}$, $k_2 = ${f4(k2)}$, $k_3 = ${f4(k3)}$, $k_4 = ${f4(k4)}$.`, T`$y^{(1)} = ${fZ(y0)} + \frac{${fZ(h)}}{6}(${f4(k1)} + 2\cdot${f4(k2)} + 2\cdot${f4(k3)} + ${f4(k4)}) = ${zahl(ok, 5)}$.`],
    chk: {orakel: 'rk4', art, y0, h, tol: 0.002}, tol: 0.002, min: 4, pkt: 2});
};
GEN.k_rk4 = () => { const art = pick(Object.keys(FN)); return B.rk4({art, y0: pick(FN[art].y0), h: pick([0.1, 0.2, 0.5])}); };

const RKB = [
  {f: 'Was ist ein explizites Runge-Kutta-Verfahren?', ok: ['Jeder $k$-Wert wird nur aus bereits bekannten $k$-Werten berechnet', 'Skript S. 123.'],
    falsch: [['Ein Verfahren, das ein Gleichungssystem pro Schritt l\u00f6st', 'Das w\u00e4re implizit.'], ['Ein Verfahren mit fester Ordnung 4', 'Euler und Runge sind auch explizite RK-Verfahren.'], ['Ein Verfahren mit Schrittweitensteuerung', 'Das kommt bei ode45 dazu.']],
    h: 'Woraus wird $k_j$ berechnet?', z: 'Nur aus $k_1, \\dots, k_{j-1}$.'},
  {f: 'Warum vergleicht man Euler mit $h$ gegen Runge mit $2h$?', ok: ['Gleich viele $f$-Auswertungen, also gleicher Rechenaufwand', 'Effizienzvergleich, Skript S. 78.'],
    falsch: [['Damit beide gleich genau sind', 'Gerade das will man vergleichen.'], ['Weil Runge nur gerade Schrittzahlen kann', 'Nein.'], ['Weil Euler sonst instabil wird', 'Nicht der Grund.']],
    h: 'Wie viele $f$-Auswertungen pro Schritt?', z: 'Euler 1, Runge 2.'},
  {f: 'Was macht ode45 anders als ein fester RK4-Schritt?', ok: ['Es sch\u00e4tzt den Fehler mit zwei eingebetteten Verfahren (Dormand-Prince, Ordnung 4 und 5) und passt die Schrittweite an', 'Skript S. 125.'],
    falsch: [['Es rechnet exakt', 'Immer noch N\u00e4herung, mit Toleranz.'], ['Es verwendet Euler mit sehr kleinem $h$', 'Nein.'], ['Es braucht die DG zweiter Ordnung direkt', 'Auch ode45 braucht ein System 1. Ordnung.']],
    h: 'Wozu dienen die Toleranzen RelTol und AbsTol?', z: 'Schrittweitensteuerung.'},
  {f: T`Ein Verfahren hat den Fehler $e_h \approx c\,h^3$. Wie zeigt sich das im doppelt-logarithmischen Plot?`, ok: ['Gerade mit Steigung 3', T`$\log e_h = \log c + 3\log h$, Skript S. 73.`],
    falsch: [['Gerade mit Steigung $\\frac13$', 'Umgekehrt.'], ['Parabel', 'Im log-log-Plot wird die Potenz zur Geraden.'], ['Gerade mit Steigung $-3$', '$e_h$ w\u00e4chst mit $h$.']],
    h: 'Logarithmus auf beide Seiten.', z: '$\\log(ch^p) = \\log c + p\\log h$'}
];
GEN.k_begriff = () => ausListe('rk', RKB);

// ---------- Woche 7 und 8: Masse-Feder-Systeme ----------
B.omega = ({m, k}) => {
  const w = Math.sqrt(k / m), Tp = 2 * PI / w;
  const txt = v => T`$\omega = ${fZ(v[0])}\,\mathrm{s^{-1}}$, $T = ${fZ(v[1])}\,\mathrm s$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('feder', {
    frage: T`Wagen ($m = ${fZ(m)}\,\mathrm{kg}$) an Feder ($k = ${fZ(k)}\,\mathrm{N/m}$) ohne Reibung: $m\,x'' = -k\,x$. Kreisfrequenz und Periodendauer?`,
    ok: o([w, Tp], T`$\omega = \sqrt{\frac km}$, $T = \frac{2\pi}{\omega}$.`),
    falsch: [o([Math.sqrt(m / k), 2 * PI * Math.sqrt(k / m)], 'Bruch umgedreht.'), o([w, 1 / w], T`$T = \frac{1}{\omega}$ statt $\frac{2\pi}{\omega}$.`),
      o([k / m, 2 * PI * m / k], 'Die Wurzel vergessen.'), o([w, w / (2 * PI)], 'Das ist die Frequenz $f$, nicht $T$.')],
    hinweis: T`Ansatz $x = x_0\cos(\omega t)$ in $m x'' = -kx$: $m\omega^2 = k$, Skript S. 142.`,
    zw: T`$\frac km = ${f4(k / m)}\,\mathrm{s^{-2}}$`,
    weg: [T`$\omega = \sqrt{${f4(k / m)}} = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$T = \frac{2\pi}{\omega} = ${f4(Tp)}\,\mathrm s$, $f = ${f4(1 / Tp)}\,\mathrm{Hz}$.`],
    chk: {orakel: 'omega', m, k}, min: 1});
};
GEN.f_omega = () => B.omega({m: pick([0.5, 1, 2, 10]), k: pick([50, 65, 100, 200])});

B.fpendel = ({m, k, l0}) => {
  const ok = -l0 - m * G / k;
  const o = (w, warum) => ({text: M(T`\bar y = ${f4(w)}\,\mathrm m`), wert: w, warum});
  return sc('feder', {
    frage: T`Federpendel an der Decke ($y = 0$, $y$ nach oben positiv): $m = ${fZ(m)}\,\mathrm{kg}$, $k = ${fZ(k)}\,\mathrm{N/m}$, entspannte L\u00e4nge $l_0 = ${fZ(l0)}\,\mathrm m$. $m\,y'' = -k(y + l_0) - mg$. Wo liegt die Gleichgewichtslage?`,
    ok: o(ok, T`$\bar y = \frac dk$ mit $d = -kl_0 - mg$.`),
    falsch: [o(-l0 + m * G / k, 'Vorzeichen der Gewichtskraft.'), o(-l0, 'Gewichtskraft vergessen.'), o(-m * G / k, T`$l_0$ vergessen.`), o(l0 + m * G / k, 'Vorzeichen: Die Masse h\u00e4ngt unter der Decke.')],
    hinweis: T`Gleichgewicht: alle Ableitungen null, Skript S. 157.`,
    zw: T`$\frac{mg}{k} = ${f4(m * G / k)}\,\mathrm m$`,
    weg: [T`$0 = -k(\bar y + l_0) - mg \Rightarrow \bar y = -l_0 - \frac{mg}{k}$.`, T`$\bar y = -${fZ(l0)} - ${f4(m * G / k)} = ${f4(ok)}\,\mathrm m$.`],
    chk: {orakel: 'fpendel', m, k, l0}, min: 2});
};
GEN.f_pendel = () => B.fpendel({m: pick([0.1, 0.2, 0.5, 1]), k: pick([10, 20, 50]), l0: pick([0.2, 0.3, 0.5])});

const FED = [
  {f: 'Feder links an beweglicher Wand $x_0(t)$, Wagen der Breite $a$ bei $x_1(t)$, entspannte L\u00e4nge $l_1$. Bewegungsgleichung?', ok: [T`$m_1x_1'' = -k_1(x_1 - a - x_0 - l_1)$`, 'Federverl\u00e4ngerung = aktuelle L\u00e4nge minus entspannte L\u00e4nge, Skript S. 129.'],
    falsch: [[T`$m_1x_1'' = -k_1x_1$`, 'Wand, Breite und Federl\u00e4nge fehlen.'], [T`$m_1x_1'' = k_1(x_1 - a - x_0 - l_1)$`, 'Vorzeichen: R\u00fcckstellkraft.'], [T`$m_1x_1'' = -k_1(x_1 - x_0)$`, 'Breite und entspannte L\u00e4nge fehlen.']],
    h: 'Wie lang ist die Feder gerade?', z: T`L\u00e4nge $= x_1 - a - x_0$`},
  {f: 'Was ist die Analogie der LCR-Reihenschaltung zum Feder-Masse-System?', ok: [T`$L \leftrightarrow m$, $R \leftrightarrow \mu$, $\frac1C \leftrightarrow k$, $U_0 \leftrightarrow d$`, 'Skript S. 160.'],
    falsch: [[T`$C \leftrightarrow k$`, 'Der Kehrwert.'], [T`$R \leftrightarrow m$`, 'R d\u00e4mpft.'], [T`$L \leftrightarrow k$`, 'L ist die Tr\u00e4gheit.']],
    h: T`$L\,Q'' + R\,Q' + \frac1C Q = U_0$`, z: T`$m\,x'' + \mu x' + kx = d$`},
  {f: 'Wozu dient ein Schwingungstilger (Taipei 101)?', ok: ['Eine zus\u00e4tzliche Masse an Federn schwingt gegenphasig und nimmt die Energie der Hauptschwingung auf', 'Skript S. 133.'],
    falsch: [['Er macht das Geb\u00e4ude steifer', 'Er ist eine bewegliche Masse.'], ['Er erh\u00f6ht die Eigenfrequenz \u00fcber die Anregung', 'Nein.'], ['Er bremst nur mit Reibung', 'Der Hauptmechanismus ist die abgestimmte Gegenbewegung.']],
    h: 'Zwei gekoppelte Massen.', z: 'Abgestimmte Eigenfrequenz.'}
];
GEN.f_begriff = () => ausListe('feder', FED);

// ---------- Woche 8 und 9: lineare Schwingungsgleichung ----------
const fallName = {stark: 'starke D\u00e4mpfung', schwach: 'schwache D\u00e4mpfung', keine: 'keine D\u00e4mpfung'};
B.fall = ({a, b, c}) => {
  const D = Math.sqrt(b * b / (4 * a * c)), f = b === 0 ? 'keine' : D > 1 ? 'stark' : 'schwach';
  const o = (w, warum) => ({text: T`${fallName[w[0]]}, $D = ${fZ(w[1])}$`, wert: w, warum});
  const andere = Object.keys(fallName).filter(x => x !== f);
  return sc('schw', {
    frage: T`$${dg2(a, b, c, '0')}$. Welcher Fall liegt vor, und wie gross ist der D\u00e4mpfungsgrad?`,
    ok: o([f, D], T`$D = \sqrt{\frac{b^2}{4ac}}$, $D > 1$ stark, $D < 1$ schwach.`),
    falsch: [o([andere[0], D], 'Fall verwechselt: Diskriminante $b^2 - 4ac$ ansehen.'), o([andere[1], D], 'Fall verwechselt.'), o([f, D * D], 'Die Wurzel vergessen.'), o([f, b / (4 * a * c)], T`$b$ nicht quadriert.`)],
    hinweis: T`Charakteristische Gleichung $a\lambda^2 + b\lambda + c = 0$, Skript S. 153 und 193.`,
    zw: T`$b^2 - 4ac = ${fZ(b * b - 4 * a * c)}$`,
    weg: [T`$b^2 - 4ac = ${fZ(b * b)} - ${fZ(4 * a * c)} = ${fZ(b * b - 4 * a * c)}$: ${fallName[f]}.`, T`$D = \sqrt{\frac{${fZ(b * b)}}{${fZ(4 * a * c)}}} = ${f4(D)}$.`],
    chk: {orakel: 'fall', a, b, c}, min: 1});
};
GEN.o_fall = () => { const a = pick([1, 2, 3, 10]), c = pick([1, 4, 5, 65, 29]), b = pick([0, 1, 2, 4, 8, 10, 20]); return b * b === 4 * a * c ? null : B.fall({a, b, c}); };

B.lam = ({a, b, c}) => {
  const w = wurzeln(a, b, c);
  const o = (ww, warum) => ({text: M(lamText(ww)), wert: lamWert(ww), warum});
  return sc('schw', {
    frage: T`$${dg2(a, b, c, '0')}$. L\u00f6sungen der charakteristischen Gleichung?`,
    ok: o(w, T`$\lambda = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.`),
    falsch: [o(wurzeln(a, -b, c), 'Vorzeichen von $b$: $-b$ im Z\u00e4hler.'), o(wurzeln(1, b, c * a), 'Nicht durch $2a$ geteilt, nur durch 2.'),
      o(wurzeln(a, b, -c), 'Vorzeichen von $c$.'), o(w.typ === 'komplex' ? {typ: 'komplex', rho: w.rho, om: w.om * w.om} : {typ: 'reell', l1: 2 * w.l1, l2: 2 * w.l2}, 'Faktor oder Wurzel vergessen.')],
    hinweis: T`Ansatz $y = e^{\lambda t}$: $a\lambda^2 + b\lambda + c = 0$.`,
    zw: T`$b^2 - 4ac = ${fZ(b * b - 4 * a * c)}$`,
    weg: [T`$\lambda = \frac{${fZ(-b)} \pm \sqrt{${fZ(b * b - 4 * a * c)}}}{${fZ(2 * a)}}$.`, T`$${lamText(w)}$.`],
    chk: {orakel: 'lam', a, b, c}, min: 2});
};
GEN.o_lam = () => { const a = pick([1, 2, 3, 5, 10]), b = pick([-2, 1, 2, 3, 5, 10, 20]), c = pick([-8, 1, 4, 6, 65, 500]); const d = b * b - 4 * a * c; return Math.abs(d) < 1e-9 ? null : B.lam({a, b, c}); };

B.awp2 = ({a, b, c, x0, v0}) => {
  const w = wurzeln(a, b, c);
  let ok, f1, f2, basis;
  if (w.typ === 'komplex') {
    ok = [x0, (v0 - w.rho * x0) / w.om]; f1 = [x0, v0 / w.om]; f2 = [x0, (v0 + w.rho * x0) / w.om];
    basis = T`y = a_1e^{${f4(w.rho)}t}\cos(${f4(w.om)}t) + a_2e^{${f4(w.rho)}t}\sin(${f4(w.om)}t)`;
  } else {
    const a2 = (v0 - w.l1 * x0) / (w.l2 - w.l1); ok = [x0 - a2, a2]; f1 = [a2, x0 - a2]; f2 = [x0, v0];
    basis = T`y = a_1e^{${f4(w.l1)}t} + a_2e^{${f4(w.l2)}t}`;
  }
  const o = (v, warum) => ({text: T`$a_1 = ${f4(v[0])}$, $a_2 = ${f4(v[1])}$`, wert: v, warum});
  return sc('schw', {
    frage: T`$${dg2(a, b, c, '0')}$, $y(0) = ${fZ(x0)}$, $y'(0) = ${fZ(v0)}$. Mit $${lamText(w)}$ ist $${basis}$. Bestimme $a_1$ und $a_2$.`,
    ok: o(ok, 'Beide Anfangsbedingungen einsetzen, auch die Ableitung der Exponentialfaktoren.'),
    falsch: [o(f1, w.typ === 'komplex' ? T`Beim Ableiten den Faktor $e^{\rho t}$ vergessen: $y'(0) = \rho a_1 + \omega a_2$.` : 'Koeffizienten vertauscht.'), o(f2, w.typ === 'komplex' ? 'Vorzeichen von $\\rho$.' : 'Anfangswerte direkt als Koeffizienten genommen.'),
      o([-ok[0], ok[1]], 'Vorzeichenfehler.'), o([ok[0], -ok[1]], 'Vorzeichenfehler.')],
    hinweis: w.typ === 'komplex' ? T`$y(0) = a_1$, $y'(0) = \rho a_1 + \omega a_2$, Skript S. 151.` : T`$y(0) = a_1 + a_2$, $y'(0) = \lambda_1a_1 + \lambda_2a_2$.`,
    zw: w.typ === 'komplex' ? T`$a_1 = ${fZ(x0)}$` : T`$a_1 + a_2 = ${fZ(x0)}$`,
    weg: [w.typ === 'komplex' ? T`$a_1 = y(0) = ${fZ(x0)}$, $${fZ(v0)} = ${f4(w.rho)}\cdot${fZ(x0)} + ${f4(w.om)}\,a_2$.` : T`$a_1 + a_2 = ${fZ(x0)}$, $${f4(w.l1)}a_1 + ${f4(w.l2)}a_2 = ${fZ(v0)}$.`,
      T`$a_1 = ${f4(ok[0])}$, $a_2 = ${f4(ok[1])}$.`],
    chk: {orakel: 'awp2', a, b, c, x0, v0}, min: 4, pkt: 3});
};
GEN.o_awp = () => pick([() => B.awp2({a: 10, b: 10, c: 65, x0: pick([0, 1, 2]), v0: pick([0, 5, -1])}), () => B.awp2({a: 1, b: pick([2, 4, 6]), c: pick([10, 13, 25]), x0: pick([1, 2]), v0: pick([0, 3])}),
  () => B.awp2({a: 1, b: pick([5, 6]), c: pick([4, 6, 8]), x0: pick([1, 2]), v0: pick([0, -1, 3])})])();

const SCHW = [
  {f: 'Starke D\u00e4mpfung: Wie bewegt sich der Wagen?', ok: ['Kriechbewegung zur Ruhelage ohne Schwingung, beide $\\lambda$ reell und negativ', 'Skript S. 153.'],
    falsch: [['Ged\u00e4mpfte Schwingung', 'Das ist schwache D\u00e4mpfung.'], ['Er bleibt stehen', 'Er kriecht zur Ruhelage.'], ['Er schwingt mit wachsender Amplitude', 'Nur bei negativer D\u00e4mpfung.']],
    h: 'Wo liegen die $\\lambda$?', z: T`$\mu^2 > 4mk$`},
  {f: T`$\lambda_{1,2} = -0.5 \pm 2.5\,i$. Wie lautet die reelle allgemeine L\u00f6sung?`, ok: [T`$y = a_1e^{-0.5t}\cos(2.5t) + a_2e^{-0.5t}\sin(2.5t)$`, 'Realteil im Exponenten, Imagin\u00e4rteil als Kreisfrequenz.'],
    falsch: [[T`$y = a_1e^{2.5t}\cos(-0.5t) + a_2e^{2.5t}\sin(-0.5t)$`, 'Real- und Imagin\u00e4rteil vertauscht.'], [T`$y = a_1e^{-0.5t} + a_2e^{2.5t}$`, 'So nur bei reellen $\\lambda$.'], [T`$y = e^{-0.5t}\cos(2.5t)$`, 'Ohne Konstanten nur eine spezielle L\u00f6sung.']],
    h: T`$\lambda = \rho \pm i\omega$`, z: T`$e^{\rho t}\cos(\omega t)$, $e^{\rho t}\sin(\omega t)$`},
  {f: 'Was passiert, wenn in $ay\'\' + by\' + cy = 0$ der Koeffizient $b < 0$ ist (Woche 12)?', ok: ['Die L\u00f6sungen wachsen exponentiell bzw. schwingen mit wachsender Amplitude', 'Realteile werden positiv, Skript S. 165.'],
    falsch: [['Nichts, die D\u00e4mpfung wirkt immer', 'Negative D\u00e4mpfung f\u00fchrt Energie zu.'], ['Die L\u00f6sung wird konstant', 'Nein.'], ['Die DG wird nichtlinear', 'Sie bleibt linear.']],
    h: 'Vorzeichen von $\\rho = -\\frac{b}{2a}$?', z: '$b < 0 \\Rightarrow \\rho > 0$'},
  {f: 'Federpendel mit konstanter Anregung $d$: Wie sieht die L\u00f6sung aus?', ok: [T`$y = a_1v_1(t) + a_2v_2(t) + \frac dk$`, 'Homogener Teil plus Gleichgewichtslage, Skript S. 158.'],
    falsch: [[T`$y = a_1v_1(t) + a_2v_2(t) + d$`, 'Durch $k$ teilen.'], [T`$y = \frac dk\,(a_1v_1 + a_2v_2)$`, 'Nicht multiplikativ.'], [T`$y = a_1v_1(t) + a_2v_2(t)$`, 'Die Anregung verschiebt die Ruhelage.']],
    h: 'Konstante L\u00f6sung: alle Ableitungen null.', z: T`$k\bar y = d$`}
];
GEN.o_begriff = () => ausListe('schw', SCHW);

// ---------- Woche 9: inhomogene lineare DG 2. Ordnung ----------
B.poly = ({a, b, c, p, q}) => {
  const A = p / c, Bk = (q - b * A) / c;
  const o = (w, warum) => ({text: M(T`y_p = ${summe([[w[0], 't'], [w[1], '']])}`), wert: w, warum});
  return sc('inh', {
    frage: T`$${dg2(a, b, c, summe([[p, 't'], [q, '']]))}$. Bestimme die partikul\u00e4re L\u00f6sung mit dem Ansatz $y_p = At + B$.`,
    ok: o([A, Bk], 'Einsetzen und Koeffizienten vergleichen.'),
    falsch: [o([A, q / c], T`$y_p' = A$ vergessen: Der Term $${fZ(b)}A$ fehlt in der Konstanten.`), o([p / b, Bk], T`$A$ mit $b$ statt mit $c$ bestimmt.`),
      o([A, (q + b * A) / c], 'Vorzeichenfehler beim Aufl\u00f6sen nach $B$.'), o([c / p, Bk], 'Bruch umgedreht.')],
    hinweis: T`$y_p'' = 0$, $y_p' = A$: $${fZ(b)}A + ${fZ(c)}(At + B) = ${summe([[p, 't'], [q, '']])}$, Skript S. 172.`,
    zw: T`$${fZ(c)}A = ${fZ(p)}$, $${fZ(b)}A + ${fZ(c)}B = ${fZ(q)}$`,
    weg: [T`$t$: $${fZ(c)}A = ${fZ(p)} \Rightarrow A = ${f4(A)}$.`, T`Konstante: $${fZ(b)}\cdot${f4(A)} + ${fZ(c)}B = ${fZ(q)} \Rightarrow B = ${f4(Bk)}$.`],
    chk: {orakel: 'poly', a, b, c, p, q}, min: 2});
};
GEN.i_poly = () => { const c = pick([-8, -2, 2, 4, 5]); return B.poly({a: pick([1, 2]), b: pick([-2, 1, 3]), c, p: pick([-4, 2, 3, 6]), q: pick([1, -1, 4])}); };

B.expo = ({a, b, c, al, mu}) => {
  const P = a * mu * mu + b * mu + c, res = Math.abs(P) < 1e-9;
  const A = res ? al / (2 * a * mu + b) : al / P;
  const txt = w => (w[0] ? T`$y_p = ${f4(w[1])}\,t\,${ex(mu)}$` : T`$y_p = ${f4(w[1])}\,${ex(mu)}$`);
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const falsch = res
    ? [o([0, al / (2 * a * mu + b)], T`$\mu = ${fZ(mu)}$ l\u00f6st die charakteristische Gleichung, $A\,${ex(mu)}$ ist homogen. Ansatz mit $t$.`), o([1, al / (2 * a * mu)], T`Den Term $b$ in $2a\mu + b$ vergessen.`),
      o([1, -al / (2 * a * mu + b)], 'Vorzeichenfehler.'), o([1, al / (a * mu + b)], T`Ableitung von $t\,e^{\mu t}$ falsch: $2a\mu + b$.`)]
    : [o([0, al / c], T`Nur durch $c$ geteilt. Der Ansatz gibt $a\mu^2 + b\mu + c$.`), o([1, al / (2 * a * mu + b)], T`Resonanzansatz mit $t$, obwohl $\mu$ keine Nullstelle ist.`),
      o([0, al / (a * mu * mu - b * mu + c)], 'Vorzeichen bei $b\\mu$.'), o([0, al / (a * mu + b + c)], T`$\mu$ nicht quadriert.`)];
  return sc('inh', {
    frage: T`$${dg2(a, b, c, summe([[al, ex(mu)]]))}$. Welche partikul\u00e4re L\u00f6sung?`,
    ok: o([res ? 1 : 0, A], res ? T`$\mu$ ist Nullstelle: $y_p = A\,t\,e^{\mu t}$, $A = \frac{\alpha}{2a\mu + b}$.` : T`$A = \frac{\alpha}{a\mu^2 + b\mu + c}$.`), falsch,
    hinweis: T`Zuerst pr\u00fcfen, ob $\mu = ${fZ(mu)}$ die charakteristische Gleichung l\u00f6st, Skript S. 175 und 176.`,
    zw: T`$a\mu^2 + b\mu + c = ${fZ(P)}$`,
    weg: [T`$${fZ(a)}\cdot(${fZ(mu)})^2 ${vz(b)}\cdot(${fZ(mu)}) ${vz(c)} = ${fZ(P)}$${res ? ': Resonanzfall.' : '.'}`,
      res ? T`$A = \frac{${fZ(al)}}{2\cdot${fZ(a)}\cdot(${fZ(mu)}) ${vz(b)}} = ${f4(A)}$, $y_p = ${f4(A)}\,t\,${ex(mu)}$.` : T`$A = \frac{${fZ(al)}}{${fZ(P)}} = ${f4(A)}$.`],
    chk: {orakel: 'expo', a, b, c, al, mu}, min: 3, pkt: 2});
};
GEN.i_exp = () => {
  if (zufall() < 0.5) { const l1 = pick([-1, -2, 1]), l2 = pick([-0.5, -3, 2, 4]); if (l1 === l2) return null; const a = pick([1, 2]); return B.expo({a, b: r6(-a * (l1 + l2)), c: r6(a * l1 * l2), al: pick([1, 2, 3]), mu: pick([l1, l2])}); }
  return B.expo({a: pick([1, 2]), b: pick([1, 3, 4]), c: pick([2, 5, 8]), al: pick([1, 2, 5]), mu: pick([-3, 0.5, 1, 2, 5])});
};

B.awpinh = ({l1, l2, p, q, y0, v0}) => {
  const b = -(l1 + l2), c = l1 * l2, A = p / c, Bk = (q - b * A) / c;
  const sol = (s, d) => { const a2 = (d - l1 * s) / (l2 - l1); return [s - a2, a2]; };
  const ok = sol(y0 - Bk, v0 - A);
  const o = (w, warum) => ({text: T`$a_1 = ${f4(w[0])}$, $a_2 = ${f4(w[1])}$`, wert: w, warum});
  return sc('inh', {
    frage: T`$${dg2(1, b, c, summe([[p, 't'], [q, '']]))}$, $y(0) = ${fZ(y0)}$, $y'(0) = ${fZ(v0)}$ (wie Beispielpr\u00fcfung 2, Aufgabe 1). Mit $y = a_1e^{${fZ(l1)}t} + a_2e^{${fZ(l2)}t} + y_p$: Bestimme $a_1$, $a_2$.`,
    ok: o(ok, 'Anfangswerte erst an die volle L\u00f6sung $y_h + y_p$ anpassen.'),
    falsch: [o(sol(y0, v0), T`Die Anfangswerte nur an $y_h$ angepasst, $y_p$ vergessen.`), o(sol(y0 - Bk, v0), T`Bei $y'(0)$ den Beitrag $y_p' = A$ vergessen.`),
      o([ok[1], ok[0]], T`$\lambda_1$ und $\lambda_2$ vertauscht.`), o(sol(y0 + Bk, v0 + A), 'Vorzeichen von $y_p$.')],
    hinweis: T`Erst $y_p = At + B$, dann $y(0) = a_1 + a_2 + B$, $y'(0) = \lambda_1a_1 + \lambda_2a_2 + A$.`,
    zw: T`$y_p = ${summe([[A, 't'], [Bk, '']])}$`,
    weg: [T`$y_p = ${summe([[A, 't'], [Bk, '']])}$.`, T`$a_1 + a_2 = ${f4(y0 - Bk)}$, $${fZ(l1)}a_1 ${vz(l2)}a_2 = ${f4(v0 - A)}$.`, T`$a_1 = ${f4(ok[0])}$, $a_2 = ${f4(ok[1])}$.`],
    chk: {orakel: 'awpinh', l1, l2, p, q, y0, v0}, min: 6, pkt: 4});
};
GEN.i_awp = () => { const l1 = pick([4, 3, 1]), l2 = pick([-2, -1, -3]); return B.awpinh({l1, l2, p: pick([-4, 2, 6]), q: pick([1, 0, -2]), y0: pick([2, 0, 1]), v0: pick([0, 1])}); };

const INH = [
  {f: 'Wie ist die L\u00f6sungsmenge einer inhomogenen linearen DG aufgebaut?', ok: [T`$y = y_h + y_p$: allgemeine homogene L\u00f6sung plus eine partikul\u00e4re L\u00f6sung`, 'Wie beim LGS $Ax = b$, Skript S. 170.'],
    falsch: [[T`$y = y_h\cdot y_p$`, 'Superposition ist additiv.'], ['Nur die partikul\u00e4re L\u00f6sung', 'Dann fehlen die Konstanten f\u00fcr die Anfangswerte.'], [T`$y = y_p - y_h$`, 'Das Vorzeichen geht in die Konstanten, aber die Form ist $y_h + y_p$.']],
    h: 'Linearit\u00e4t von $L(y)$.', z: T`$L(y_h + y_p) = 0 + f$`},
  {f: T`Welcher Ansatz f\u00fcr $y'' + 3y' + 2y = t^2 + t + 1$?`, ok: [T`$y_p = At^2 + Bt + C$`, 'Polynom gleichen Grades, Skript S. 172.'],
    falsch: [[T`$y_p = At^2$`, 'Die niedrigeren Potenzen fehlen.'], [T`$y_p = At^3 + Bt^2 + Ct$`, 'Nur n\u00f6tig, wenn $c = 0$ w\u00e4re.'], [T`$y_p = Ae^{t}$`, 'Die Inhomogenit\u00e4t ist ein Polynom.']],
    h: 'Was macht $L$ aus einem Polynom vom Grad $n$?', z: 'Wieder ein Polynom vom Grad $n$.'},
  {f: T`Wann braucht man bei $\alpha e^{\mu t}$ den Ansatz $A\,t\,e^{\mu t}$?`, ok: [T`Wenn $\mu$ eine einfache Nullstelle der charakteristischen Gleichung ist`, 'Sonst w\u00e4re der Ansatz homogen, Skript S. 176.'],
    falsch: [[T`Wenn $\mu < 0$`, 'Das Vorzeichen spielt keine Rolle.'], ['Immer', T`Nur im Resonanzfall.`], [T`Wenn $\alpha = 1$`, 'Spielt keine Rolle.']],
    h: 'Was ergibt $L(Ae^{\\mu t})$, wenn $a\\mu^2 + b\\mu + c = 0$?', z: 'Null.'}
];
GEN.i_begriff = () => ausListe('inh', INH);

// ---------- Woche 10: trigonometrische Inhomogenitaet ----------
const trigLoes = (a, b, c, al, be, w) => { const p = c - a * w * w, q = b * w, d = p * p + q * q; return [(p * al - q * be) / d, (q * al + p * be) / d]; };
const anr = (al, be, w) => summe([[al, `\\cos(${fZ(w)}t)`], [be, `\\sin(${fZ(w)}t)`]]);
B.trigab = ({a, b, c, al, be, w}) => {
  const ok = trigLoes(a, b, c, al, be, w), p = c - a * w * w;
  const o = (v, warum) => ({text: T`$A = ${f4(v[0])}$, $B = ${f4(v[1])}$`, wert: v, warum});
  return sc('trig', {
    frage: T`$${dg2(a, b, c, anr(al, be, w))}$. Bestimme die station\u00e4re L\u00f6sung $y_p = A\cos(${fZ(w)}t) + B\sin(${fZ(w)}t)$.`,
    ok: o(ok, 'LGS aus dem Koeffizientenvergleich von Cosinus und Sinus.'),
    falsch: [o([ok[1], ok[0]], '$A$ und $B$ vertauscht.'), o(trigLoes(a, -b, c, al, be, w), T`Vorzeichen von $b\omega$ im LGS verdreht.`),
      o(Math.abs(p) > 1e-9 ? [al / p, be / p] : [0, al / (b * w)], 'Den D\u00e4mpfungsterm $b\\omega$ ignoriert.'), o([ok[0], -ok[1]], 'Vorzeichen von $B$.')],
    hinweis: T`$\begin{pmatrix} c - a\omega^2 & b\omega \\ -b\omega & c - a\omega^2 \end{pmatrix}\begin{pmatrix}A\\B\end{pmatrix} = \begin{pmatrix}\alpha\\\beta\end{pmatrix}$, Skript S. 183.`,
    zw: T`$c - a\omega^2 = ${f4(p)}$, $b\omega = ${f4(b * w)}$`,
    weg: [T`$${f4(p)}A ${vz(b * w, 4)}B = ${fZ(al)}$, $${f4(-b * w)}A ${vz(p, 4)}B = ${fZ(be)}$.`, T`$A = ${f4(ok[0])}$, $B = ${f4(ok[1])}$.`],
    chk: {orakel: 'trigab', a, b, c, al, be, w}, min: 4, pkt: 3});
};
const trigZufall = () => pick([{a: 5, b: 2, c: 1, al: 4, be: 0, w: 0.5}, {a: 1, b: 4, c: 29, al: 0, be: 12, w: 5}, {a: 1, b: 8, c: 4, al: 8, be: 4, w: 2},
  {a: 25, b: 1, c: 1, al: 3, be: 0, w: pick([0.1, 0.5])}, {a: 1, b: pick([1, 2]), c: pick([4, 9]), al: pick([2, 5]), be: 0, w: pick([1, 3])}, {a: 2, b: 3, c: 1, al: 1, be: pick([0, 2]), w: 1}]);
GEN.g_ab = () => B.trigab(trigZufall());

B.trigamp = ({a, b, c, al, be, w}) => {
  const p = c - a * w * w, q = b * w, ok = Math.sqrt((al * al + be * be) / (p * p + q * q));
  const o = (v, warum) => ({text: M(T`A_p = ${f4(v)}`), wert: v, warum});
  return sc('trig', {
    frage: T`$${dg2(a, b, c, anr(al, be, w))}$. Wie gross ist die Amplitude der station\u00e4ren L\u00f6sung?`,
    ok: o(ok, T`$A_p = \sqrt{A^2 + B^2} = \frac{\sqrt{\alpha^2 + \beta^2}}{\sqrt{(c - a\omega^2)^2 + (b\omega)^2}}$.`),
    falsch: [o(Math.sqrt(al * al + be * be) / Math.abs(p || 1e-9), 'D\u00e4mpfung vergessen.'), o(Math.sqrt(al * al + be * be) / c, 'Station\u00e4re Auslenkung wie bei konstanter Anregung.'),
      o((Math.abs(al) + Math.abs(be)) / Math.sqrt(p * p + q * q), T`$\alpha$ und $\beta$ linear addiert.`), o(Math.sqrt(al * al + be * be) / (Math.abs(p) + Math.abs(q)), 'Nenner linear statt quadratisch addiert.')],
    hinweis: T`Zuerst $A$ und $B$ aus dem LGS, dann $A_p = \sqrt{A^2 + B^2}$, Skript S. 193.`,
    zw: T`$(c - a\omega^2)^2 + (b\omega)^2 = ${f4(p * p + q * q)}$`,
    weg: [T`$A_p = \frac{\sqrt{${fZ(al * al + be * be)}}}{\sqrt{${f4(p * p)} + ${f4(q * q)}}} = ${f4(ok)}$.`],
    chk: {orakel: 'trigamp', a, b, c, al, be, w}, min: 3, pkt: 2});
};
GEN.g_amp = () => B.trigamp(trigZufall());

const TRIG = [
  {f: 'Warum braucht man bei D\u00e4mpfung den Ansatz $A\\cos + B\\sin$ statt nur $A\\cos(\\omega t)$?', ok: ['Der D\u00e4mpfungsterm $by\'$ macht aus dem Cosinus einen Sinus', 'Skript S. 183.'],
    falsch: [['Weil die Anregung einen Sinus enth\u00e4lt', 'Auch bei reiner Cosinus-Anregung.'], ['Nur wegen der Anfangswerte', 'Die partikul\u00e4re L\u00f6sung h\u00e4ngt nicht von ihnen ab.'], ['Weil $A$ sonst null w\u00e4re', 'Nein.']],
    h: 'Ableitung von $\\cos$?', z: T`$(\cos\omega t)' = -\omega\sin\omega t$`},
  {f: 'Wann ist das LGS f\u00fcr $A$ und $B$ nicht eindeutig l\u00f6sbar?', ok: [T`Nur wenn $b = 0$ und $\omega = \omega_0$ (Resonanz ohne D\u00e4mpfung)`, 'Determinante $(c - a\\omega^2)^2 + (b\\omega)^2 = 0$, Skript S. 188.'],
    falsch: [[T`Wenn $\omega = \omega_0$, auch mit D\u00e4mpfung`, 'Mit $b > 0$ bleibt $(b\\omega)^2 > 0$.'], ['Bei starker D\u00e4mpfung', 'Dann gibt es eine eindeutige L\u00f6sung.'], [T`Wenn $\alpha = 0$`, 'Dann eben nur Sinus-Anregung.']],
    h: 'Determinante ausrechnen.', z: T`$\det = (c - a\omega^2)^2 + (b\omega)^2$`},
  {f: 'Was heisst station\u00e4re L\u00f6sung bei D\u00e4mpfung?', ok: ['Der partikul\u00e4re Anteil, der \u00fcbrig bleibt, wenn der homogene Einschwinganteil abgeklungen ist', 'Unabh\u00e4ngig von den Anfangswerten, Skript S. 192.'],
    falsch: [['Die L\u00f6sung bei $\\omega = 0$', 'Nein.'], ['Die homogene L\u00f6sung', 'Sie klingt ab.'], ['Die Gleichgewichtslage', 'Nur bei konstanter Anregung.']],
    h: 'Was passiert mit $e^{\\rho t}$, $\\rho < 0$?', z: 'Klingt ab.'}
];
GEN.g_begriff = () => ausListe('trig', TRIG);

// ---------- Woche 10: Resonanz ----------
B.wstern = ({a, b, c, al}) => {
  const w0 = Math.sqrt(c / a), D = Math.sqrt(b * b / (4 * a * c)), ws = w0 * Math.sqrt(1 - 2 * D * D);
  const amp = w => al / Math.sqrt((c - a * w * w) ** 2 + (b * w) ** 2);
  const o = (v, warum) => ({text: T`$\omega^* = ${f4(v[0])}$, $A_p^* = ${f4(v[1])}$`, wert: v, warum});
  const wd = w0 * Math.sqrt(1 - D * D);
  return sc('res', {
    frage: T`$${dg2(a, b, c, summe([[al, '\\cos(\\omega t)']]))}$. Bei welcher Anregekreisfrequenz wird die station\u00e4re Amplitude maximal, und wie gross ist sie?`,
    ok: o([ws, amp(ws)], T`$\omega^* = \omega_0\sqrt{1 - 2D^2}$, dann $A_p$ dort ausrechnen.`),
    falsch: [o([w0, amp(w0)], T`Bei $\omega_0$ ist das Maximum nur ohne D\u00e4mpfung.`), o([wd, amp(wd)], T`$\omega_0\sqrt{1 - D^2}$ ist die Eigenkreisfrequenz der ged\u00e4mpften Schwingung, nicht das Maximum.`),
      o([ws, al / c], 'Statische Auslenkung statt Amplitude bei $\\omega^*$.'), o([w0 * (1 - 2 * D * D), amp(w0 * (1 - 2 * D * D))], 'Die Wurzel vergessen.')],
    hinweis: T`$\omega_0 = \sqrt{\frac ca}$, $D = \sqrt{\frac{b^2}{4ac}}$, Skript S. 194.`,
    zw: T`$\omega_0 = ${f4(w0)}$, $D = ${f4(D)}$`,
    weg: [T`$\omega_0 = ${f4(w0)}$, $D^2 = ${f4(D * D)}$.`, T`$\omega^* = ${f4(w0)}\sqrt{1 - ${f4(2 * D * D)}} = ${f4(ws)}$.`,
      T`$A_p^* = \frac{${fZ(al)}}{\sqrt{(${fZ(c)} - ${fZ(a)}\cdot${f4(ws * ws)})^2 + (${fZ(b)}\cdot${f4(ws)})^2}} = ${f4(amp(ws))}$.`],
    chk: {orakel: 'wstern', a, b, c, al}, min: 4, pkt: 3});
};
GEN.e_wstern = () => pick([() => B.wstern({a: 1, b: 2, c: 50, al: 10}), () => B.wstern({a: 5, b: 2, c: 1, al: 4}), () => B.wstern({a: pick([1, 2]), b: pick([1, 2, 3]), c: pick([10, 20, 40]), al: pick([1, 5, 10])})])();

B.resohne = ({a, c, al}) => {
  const w0 = Math.sqrt(c / a), ok = al / (2 * a * w0);
  const o = (v, warum) => ({text: M(T`y_p = ${f4(v)}\,t\sin(${f4(w0)}t)`), wert: v, warum});
  return sc('res', {
    frage: T`$${dg2(a, 0, c, summe([[al, `\\cos(${f4(w0)}t)`]]))}$, die Anregung trifft genau die Eigenkreisfrequenz. Welche partikul\u00e4re L\u00f6sung?`,
    ok: o(ok, T`$B = \frac{\alpha}{2a\omega_0}$, Skript S. 189.`),
    falsch: [o(al / (a * w0), 'Faktor 2 aus der Produktregel vergessen.'), o(al / (2 * w0), T`Nicht durch $a$ geteilt.`), o(al / (2 * a * w0 * w0), T`Durch $\omega^2$ statt $\omega$ geteilt.`), o(al / c, 'Statischer Wert, keine Resonanzl\u00f6sung.')],
    hinweis: T`Ansatz $y_p = B\,t\sin(\omega t)$, $y_p'' = B(2\omega\cos\omega t - \omega^2t\sin\omega t)$.`,
    zw: T`$2aB\omega = \alpha$`,
    weg: [T`Einsetzen: $2aB\omega\cos(\omega t) = \alpha\cos(\omega t)$, der Sinusterm f\u00e4llt weg.`, T`$B = \frac{${fZ(al)}}{2\cdot${fZ(a)}\cdot${f4(w0)}} = ${f4(ok)}$: Die Amplitude w\u00e4chst linear mit $t$.`],
    chk: {orakel: 'resohne', a, c, al}, min: 3, pkt: 2});
};
GEN.e_ohne = () => B.resohne({a: pick([1, 2, 4]), c: pick([4, 9, 16, 36]), al: pick([1, 2, 3, 6])});

B.lcr = ({L, C, R, U}) => {
  const w0 = 1 / Math.sqrt(L * C), D = Math.sqrt(C * R * R / (4 * L));
  const o = (v, warum) => ({text: T`$\omega = ${f4(v[0])}\,\mathrm{s^{-1}}$, $\hat I = ${f4(v[1])}\,\mathrm A$`, wert: v, warum});
  const wq = w0 * Math.sqrt(Math.max(1 - 2 * D * D, 0.01));
  return sc('res', {
    frage: T`LCR-Reihenschaltung $L = ${fZ(L)}\,\mathrm H$, $C = ${fZ(C * 1000)}\,\mathrm{mF}$, $R = ${fZ(R)}\,\Omega$ an $U(t) = ${fZ(U)}\,\mathrm V\cdot\sin(\omega t)$. Bei welcher Kreisfrequenz wird die Stromamplitude maximal, und wie gross ist sie?`,
    ok: o([w0, U / R], T`Beim Strom liegt das Maximum immer bei $\omega_0 = \frac{1}{\sqrt{LC}}$, dort $\hat I = \frac{\hat U}{R}$.`),
    falsch: [o([wq, U / R], T`$\omega_0\sqrt{1 - 2D^2}$ gilt f\u00fcr die Ladung, nicht f\u00fcr den Strom.`), o([Math.sqrt(L * C), U / R], 'Kehrwert vergessen.'),
      o([w0, U / Math.sqrt(R * R + L * L)], 'Den Blindwiderstand bei $\\omega_0$ nicht null gesetzt.'), o([1 / (L * C), U / R], 'Die Wurzel vergessen.')],
    hinweis: T`$\hat I = \frac{\hat U}{\sqrt{R^2 + (\omega L - \frac{1}{\omega C})^2}}$, Skript S. 201.`,
    zw: T`$LC = ${zahl(L * C, 3)}\,\mathrm{s^2}$`,
    weg: [T`Die Klammer verschwindet bei $\omega_0 = \frac{1}{\sqrt{${zahl(L * C, 3)}}} = ${f4(w0)}\,\mathrm{s^{-1}}$.`, T`Dort $\hat I = \frac{${fZ(U)}}{${fZ(R)}} = ${f4(U / R)}\,\mathrm A$, unabh\u00e4ngig von $D = ${f4(D)}$.`],
    chk: {orakel: 'lcr', L, C, R, U}, min: 2});
};
GEN.e_lcr = () => B.lcr({L: pick([0.5, 1, 2]), C: pick([0.002, 0.001, 0.005]), R: pick([5, 10, 20]), U: pick([12, 24, 100])});

const RES = [
  {f: 'Resonanz ohne D\u00e4mpfung bei $\\omega = \\omega_0$: Wie verh\u00e4lt sich die Amplitude?', ok: ['Sie w\u00e4chst linear und unbeschr\u00e4nkt mit $t$', T`$y_p = \frac{\alpha}{2a\omega_0}t\sin(\omega_0 t)$, Skript S. 190.`],
    falsch: [['Sie w\u00e4chst exponentiell', 'Linear, Faktor $t$.'], ['Sie bleibt beschr\u00e4nkt, aber gross', 'Das ist die Situation knapp neben der Resonanz.'], ['Sie schwebt zwischen null und einem Maximum', 'Schwebung gibt es nur bei $\\omega \\ne \\omega_0$.']],
    h: 'Welcher Faktor steht vor dem Sinus?', z: '$t$'},
  {f: 'Was ist der D\u00e4mpfungsgrad $D$?', ok: [T`$D = \sqrt{\frac{b^2}{4ac}}$, $D < 1$ schwach, $D > 1$ stark ged\u00e4mpft`, 'Dimensionslos, Skript S. 193.'],
    falsch: [[T`$D = \frac{b}{a}$`, 'Nicht dimensionslos.'], [T`$D = \frac{b^2}{4ac}$`, 'Die Wurzel fehlt.'], [T`$D = \frac{b}{2\omega_0}$`, 'Das ist $-\\rho$, nicht $D$.']],
    h: 'Grenzfall $b^2 = 4ac$ soll $D = 1$ geben.', z: T`$D = 1 \Leftrightarrow b^2 = 4ac$`},
  {f: T`Bei schwacher D\u00e4mpfung: Welche Reihenfolge stimmt?`, ok: [T`$\omega^* = \omega_0\sqrt{1 - 2D^2} < \omega_d = \omega_0\sqrt{1 - D^2} < \omega_0$`, 'Skript S. 194.'],
    falsch: [[T`$\omega_0 < \omega_d < \omega^*$`, 'Umgekehrt.'], [T`$\omega^* = \omega_0$`, 'Nur ohne D\u00e4mpfung.'], [T`$\omega_d < \omega^*$`, '$1 - 2D^2 < 1 - D^2$.']],
    h: 'Vergleiche $1 - 2D^2$ und $1 - D^2$.', z: 'Je mehr D\u00e4mpfung, desto tiefer.'}
];
GEN.e_begriff = () => ausListe('res', RES);

// ---------- Woche 11: Gleichgewichte und Linearisierung 1. Ordnung ----------
const LIN1 = {
  quad: {tex: p => T`y' = ${summe([[p.k, `(y ${vz(-p.p)})(y ${vz(-p.q)})`]])}`, f: (y, p) => p.k * (y - p.p) * (y - p.q), d: (y, p) => p.k * (2 * y - p.p - p.q), gg: p => [p.p, p.q],
    par: () => { const pp = pick([-1, 1, 2]), q = pick([3, 4, 5]); return {k: pick([-2, -1, 0.5, 1, 3]), p: pp, q}; }},
  lnf: {tex: p => T`y' = (y - ${fZ(p.p)})\ln(y)`, f: (y, p) => (y - p.p) * Math.log(y), d: (y, p) => Math.log(y) + (y - p.p) / y, gg: p => [1, p.p], par: () => ({p: pick([2, 3, 4, 5])})},
  fisch: {tex: p => T`y' = y\left(1 - \frac{y}{12}\right) - ${zahl(p.h, 4)}`, f: (y, p) => y * (1 - y / 12) - p.h, d: y => 1 - y / 6, gg: p => [p.r, 12 - p.r],
    par: () => { const r = pick([2, 3, 4]); return {r, h: r * (12 - r) / 12}; }},
  sinus: {tex: () => T`y' = \sin(y) - \frac{2}{\pi}y`, f: y => Math.sin(y) - 2 / PI * y, d: y => Math.cos(y) - 2 / PI, gg: () => [-PI / 2, 0, PI / 2], par: () => ({})}
};
const yMinus = yb => (Math.abs(yb) < 1e-12 ? 'y' : `(y ${vz(-yb, 4)})`);
const ggName = yb => (Math.abs(Math.abs(yb) - PI / 2) < 1e-9 ? (yb < 0 ? '-\\frac{\\pi}{2}' : '\\frac{\\pi}{2}') : f4(yb));
B.gg1 = ({art, p}) => {
  const F = LIN1[art], gg = F.gg(p).slice().sort((x, y) => x - y);
  const st = gg.map(y => (F.d(y, p) < 0 ? -1 : 1));
  const wert = s => gg.flatMap((y, i) => [y, s[i]]);
  const txt = s => gg.map((y, i) => T`$\bar y = ${ggName(y)}$ ${s[i] < 0 ? 'stabil' : 'labil'}`).join(', ');
  const o = (s, warum) => ({text: txt(s), wert: wert(s), warum});
  const falsch = [o(st.map(x => -x), T`Kriterium verkehrt: $f'(\bar y) < 0$ heisst stabil.`)];
  gg.forEach((_, i) => falsch.push(o(st.map((x, j) => (j === i ? -x : x)), `Bei $\\bar y = ${ggName(gg[i])}$ Vorzeichen von $f'$ falsch bestimmt.`)));
  falsch.push(o(st.map(() => -1), 'Alle als stabil eingestuft.'), o(st.map(() => 1), 'Alle als labil eingestuft.'));
  return sc('lin1', {
    frage: T`$${F.tex(p)}$. Gleichgewichtszust\u00e4nde und ihre Stabilit\u00e4t?`,
    ok: o(st, T`$f(\bar y) = 0$, dann Vorzeichen von $f'(\bar y)$.`), falsch,
    hinweis: T`Satz S. 206: $f'(\bar y) > 0$ labil, $f'(\bar y) < 0$ stabil.`,
    zw: T`${gg.map(y => `$f'(${ggName(y)}) = ${f4(F.d(y, p))}$`).join(', ')}`,
    weg: [T`$f(y) = 0$: $\bar y = ${gg.map(ggName).join(',\\ ')}$.`, ...gg.map(y => T`$f'(${ggName(y)}) = ${f4(F.d(y, p))}$: ${F.d(y, p) < 0 ? 'stabil' : 'labil'}.`)],
    chk: {orakel: 'gg1', art, p}, min: 4, pkt: 3});
};
GEN.l_gg = () => { const art = pick(Object.keys(LIN1)); return B.gg1({art, p: LIN1[art].par()}); };

B.lin1 = ({art, p, i}) => {
  const F = LIN1[art], yb = F.gg(p).slice().sort((x, y) => x - y)[i], d = F.d(yb, p);
  const o = (v, warum) => ({text: M(T`y' = ${f4(v)}\,${yMinus(yb)}`), wert: v, warum});
  return sc('lin1', {
    frage: T`$${F.tex(p)}$. Wie lautet die bei $\bar y = ${ggName(yb)}$ linearisierte DG?`,
    ok: o(d, T`$y' = f'(\bar y)\,(y - \bar y)$, Skript S. 205.`),
    falsch: [o(-d, 'Vorzeichen der Ableitung.'), o(F.f(yb + 1, p), T`$f(\bar y + 1)$ statt $f'(\bar y)$.`), o(art === 'lnf' ? Math.log(yb) : d + 1, art === 'lnf' ? 'Produktregel: Den zweiten Term $\\frac{y - p}{y}$ vergessen.' : 'Ableitung falsch.'), o(d / 2, 'Faktor verloren.')],
    hinweis: T`Tangente: $f(y) \approx f(\bar y) + f'(\bar y)(y - \bar y)$, mit $f(\bar y) = 0$.`,
    zw: T`$f'(${ggName(yb)}) = ${f4(d)}$`,
    weg: [T`$f'(${ggName(yb)}) = ${f4(d)}$, also $y' = ${f4(d)}\,${yMinus(yb)}$: ${d < 0 ? 'stabil' : 'labil'}.`],
    chk: {orakel: 'lin1', art, p, i}, min: 2});
};
GEN.l_lin = () => { const art = pick(Object.keys(LIN1)), p = LIN1[art].par(); return B.lin1({art, p, i: Math.floor(zufall() * LIN1[art].gg(p).length)}); };

// ---------- Woche 12: Gleichgewichte und Linearisierung 2. Ordnung ----------
const LIN2 = {
  quad: {tex: p => `${summe([[p.k, `(y ${vz(-p.p)})(y ${vz(-p.q)})`]])}`, d: (y, p) => p.k * (2 * y - p.p - p.q), gg: p => [p.p, p.q], par: () => ({k: pick([1, 3]), p: 1, q: pick([3, 4])})},
  expo: {tex: p => T`1 - e^{y - ${p.p}}`, d: (y, p) => -Math.exp(y - p.p), gg: p => [p.p], par: () => ({p: pick([1, 2])})},
  pendel: {tex: p => T`-${fZ(p.s)}\sin(y)`, d: (y, p) => -p.s * Math.cos(y), gg: () => [0, PI], par: () => ({s: pick([1, 9.81, 4])})},
  kubik: {tex: () => T`y - y^3`, d: y => 1 - 3 * y * y, gg: () => [-1, 0, 1], par: () => ({})}
};
const ggName2 = y => (Math.abs(y - PI) < 1e-9 ? '\\pi' : f4(y));
B.lin2 = ({art, p, m, mu, i}) => {
  const F = LIN2[art], yb = F.gg(p)[i], d = F.d(yb, p), w = wurzeln(m, mu, -d), stab = d < 0 ? -1 : 1;
  const o = (ww, s, warum) => ({text: T`$${lamText(ww)}$, ${s < 0 ? 'stabil' : 'labil'}`, wert: lamWert(ww).concat([s]), warum});
  return sc('lin2', {
    frage: T`$${fZ(m)}\,y'' = -${fZ(mu)}\,y' + ${F.tex(p)}$. Linearisiere bei $\bar y = ${ggName2(yb)}$: Wie lauten die $\lambda$ der linearisierten DG, und ist das Gleichgewicht stabil?`,
    ok: o(w, stab, T`$m\lambda^2 + \mu\lambda - f'(\bar y) = 0$, Skript S. 221.`),
    falsch: [o(wurzeln(m, mu, d), -stab, T`Vorzeichen: Die linearisierte DG ist $my'' + \mu y' - f'(\bar y)\,y = \dots$.`), o(w, -stab, 'Stabilit\u00e4t verkehrt.'),
      o(wurzeln(m, 0.001, -d), stab, 'Die D\u00e4mpfung $\\mu$ vergessen.'), o(wurzeln(m, -mu, -d), -stab, 'Vorzeichen von $\\mu$.')],
    hinweis: T`$f(y) \approx f'(\bar y)(y - \bar y)$. $f'(\bar y) < 0$ stabil, $> 0$ labil.`,
    zw: T`$f'(${ggName2(yb)}) = ${f4(d)}$`,
    weg: [T`$f'(${ggName2(yb)}) = ${f4(d)}$: $${fZ(m)}\,y'' + ${fZ(mu)}\,y' ${vz(-d, 4)}\,${yMinus(yb)} = 0$.`, T`$${fZ(m)}\lambda^2 + ${fZ(mu)}\lambda ${vz(-d, 4)} = 0$: $${lamText(w)}$, ${stab < 0 ? 'stabil' : 'labil'}.`],
    chk: {orakel: 'lin2', art, p, m, mu, i}, min: 4, pkt: 3});
};
GEN.l2_lin = () => { const art = pick(Object.keys(LIN2)), p = LIN2[art].par(); return B.lin2({art, p, m: pick([1, 3]), mu: pick([0.5, 0.8, 1]), i: Math.floor(zufall() * LIN2[art].gg(p).length)}); };

const LINB = [
  {f: 'Was ist ein Gleichgewichtszustand?', ok: [T`Eine konstante L\u00f6sung, $f(\bar y) = 0$`, 'Alle Ableitungen sind null, Skript S. 203.'],
    falsch: [['Ein Punkt, an dem $f\'(\\bar y) = 0$', 'Die Ableitung entscheidet \u00fcber die Stabilit\u00e4t, nicht \u00fcber das Gleichgewicht.'], ['Das Maximum der L\u00f6sung', 'Nein.'], ['Der Anfangswert', 'Nur wenn er zuf\u00e4llig ein Gleichgewicht ist.']],
    h: 'Was heisst $y\' = 0$ f\u00fcr alle $t$?', z: T`$y(t) = \bar y$`},
  {f: T`Was sagt die Linearisierung bei $f'(\bar y) = 0$?`, ok: ['Nichts, die Stabilit\u00e4t muss anders untersucht werden', 'Der Satz braucht $f\'(\\bar y) \\ne 0$.'],
    falsch: [['Stabil', 'Nicht entscheidbar.'], ['Labil', 'Nicht entscheidbar.'], ['Kein Gleichgewicht', 'Es ist eins, wenn $f(\\bar y) = 0$.']],
    h: 'Was steht im Satz S. 206?', z: T`$f'(\bar y) > 0$ oder $< 0$`},
  {f: 'Pendel mit Reibung: Welche Gleichgewichte?', ok: [T`$\varphi = 0$ stabil, $\varphi = \pi$ labil`, T`$f'(\varphi) = -mg\cos\varphi$, Skript S. 225.`],
    falsch: [[T`$\varphi = 0$ labil, $\varphi = \pi$ stabil`, 'Umgekehrt.'], ['Beide stabil', 'Oben kippt es weg.'], [T`Nur $\varphi = 0$`, 'Oben senkrecht ist auch ein Gleichgewicht.']],
    h: 'Wo kippt das Pendel weg?', z: T`$\cos\pi = -1$`},
  {f: T`Van-der-Pol $y'' = \varepsilon(1 - y^2)y' - y$: Wie linearisiert man bei $(0, 0)$?`, ok: [T`$y'' = -y + \varepsilon y'$, also negative D\u00e4mpfung, labil`, 'Tangentialebene in $(y, y\') = (0, 0)$, Skript S. 226.'],
    falsch: [[T`$y'' = -y$, harmonisch`, 'Der Term $\\varepsilon y\'$ bleibt.'], [T`$y'' = -y - \varepsilon y'$, stabil`, 'Vorzeichen.'], ['Gar nicht, weil $y\'$ vorkommt', 'Mit zwei Variablen geht es.']],
    h: 'Partielle Ableitungen nach $y$ und $z = y\'$.', z: T`$f_y(0, 0) = -1$, $f_z(0, 0) = \varepsilon$`}
];
GEN.l_begriff = () => ausListe('lin1', LINB.slice(0, 2));
GEN.l2_begriff = () => ausListe('lin2', LINB.slice(2));

// ---------- Teil 2 der Pruefung: Programmieren und Simulieren ----------
B.rk3 = ({art, y0, h}) => {
  const F = FN[art], t = F.t0, k1 = F.f(t, y0), k2 = F.f(t + h / 2, y0 + h / 2 * k1), k3 = F.f(t + 0.75 * h, y0 + 0.75 * h * k2);
  const ok = y0 + h * (2 / 9 * k1 + 1 / 3 * k2 + 4 / 9 * k3);
  const o = (w, warum) => ({text: M(T`y^{(1)} = ${zahl(w, 5)}`), wert: w, warum});
  const k3f = F.f(t + 0.75 * h, y0 + 0.75 * h * k1);
  return sc('code', {
    frage: T`Dein Programm f\u00fcr das Verfahren aus Beispielpr\u00fcfung 2, Aufgabe 6 ($k_2$ bei $t_k + \frac h2$, $k_3$ bei $t_k + \frac34h$ mit $y + \frac34hk_2$, Gewichte $\frac29, \frac13, \frac49$) soll f\u00fcr ${awpText(art, y0)} mit $h = ${fZ(h)}$ getestet werden. Welchen Wert muss der erste Schritt liefern?`,
    ok: o(ok, 'Die drei $k$-Werte nacheinander, dann gewichtet summieren.'),
    falsch: [o(y0 + h * (2 / 9 * k1 + 1 / 3 * k2 + 4 / 9 * k3f), T`In $k_3$ mit $k_1$ statt $k_2$ gerechnet.`), o(y0 + h * (k1 + k2 + k3) / 3, 'Gleich gewichtet.'),
      o(y0 + h * k2, 'Nur das Runge-Verfahren.'), o(y0 + (2 / 9 * k1 + 1 / 3 * k2 + 4 / 9 * k3), T`Das $h$ vor der Klammer vergessen.`)],
    hinweis: T`$k_1 = f(t_k, y)$, $k_2 = f(t_k + \frac12h, y + \frac12hk_1)$, $k_3 = f(t_k + \frac34h, y + \frac34hk_2)$.`,
    zw: T`$k_1 = ${f4(k1)}$, $k_2 = ${f4(k2)}$, $k_3 = ${f4(k3)}$`,
    weg: [T`$k_1 = ${f4(k1)}$, $k_2 = ${f4(k2)}$, $k_3 = ${f4(k3)}$.`, T`$y^{(1)} = ${fZ(y0)} + ${fZ(h)}\left(\frac29\cdot${f4(k1)} + \frac13\cdot${f4(k2)} + \frac49\cdot${f4(k3)}\right) = ${zahl(ok, 5)}$. Gleiche Zahl im Programm ist der beste Test.`],
    chk: {orakel: 'rk3', art, y0, h, tol: 0.002}, tol: 0.002, min: 4, pkt: 2});
};
GEN.c_rk3 = () => { const art = pick(Object.keys(FN)); return B.rk3({art, y0: pick(FN[art].y0), h: pick([0.1, 0.2, 0.5])}); };

B.schritte = ({t1, h}) => {
  const n = Math.round(t1 / h);
  const o = (w, warum) => ({text: `${w} Schritte, ${w + 1} Werte im Array`, wert: w, warum});
  return sc('code', {
    frage: T`Ein Programm l\u00f6st ein AWP auf $0 \le t \le ${fZ(t1)}$ mit fester Schrittweite $h = ${fZ(h)}$. Wie viele Schritte, und wie lang muss das Array f\u00fcr $y$ sein?`,
    ok: o(n, 'Der Anfangswert ist der erste Eintrag, dazu kommt pro Schritt ein Wert.'),
    falsch: [o(n - 1, 'Einen Schritt zu wenig: Dann endet die Rechnung vor $t_{end}$.'), o(Math.round(t1 / h / 10), 'Durch $10h$ geteilt.'), o(Math.round(t1 * h * 1000) || 3, 'Multipliziert statt geteilt.'), o(n + 10, 'Geraten.')],
    hinweis: T`$N = \frac{t_{end} - t_0}{h}$, Werte $y^{(0)}, \dots, y^{(N)}$.`,
    zw: T`$N = \frac{${fZ(t1)}}{${fZ(h)}}$`,
    weg: [T`$N = \frac{${fZ(t1)}}{${fZ(h)}} = ${n}$ Schritte, also ${n + 1} Werte. In Python: \u00abt = np.linspace(0, ${fZ(t1)}, ${n + 1})\u00bb.`],
    chk: {orakel: 'schritte', t1, h}, min: 1});
};
GEN.c_schritte = () => B.schritte({t1: pick([1, 2, 10, 30]), h: pick([0.1, 0.01, 0.05, 0.5])});

const CODE = [
  {f: 'Welche Python-Zeile ist ein Euler-Schritt (y und t sind numpy-Arrays)?', ok: ['y[k+1] = y[k] + h*f(t[k], y[k])', 'Steigung am Anfang des Schritts.'],
    falsch: [['y[k+1] = y[k] + f(t[k], y[k])', 'Das h fehlt.'], ['y[k+1] = y[k] + h*f(t[k+1], y[k])', 'Zeit am Schrittende.'], ['y[k] = y[k] + h*f(t[k], y[k])', 'Schreibt den alten Wert \u00fcber, das Array wird nie gef\u00fcllt.']],
    h: T`$y^{(k+1)} = y^{(k)} + h\,f(t_k, y^{(k)})$`, z: 'Index k rechts, k+1 links.'},
  {f: 'Welche Python-Zeilen sind ein Runge-Schritt?', ok: ['ym = y[k] + h/2*f(t[k], y[k]); y[k+1] = y[k] + h*f(t[k] + h/2, ym)', 'Halber Euler-Schritt zur Mitte, ganzer Schritt mit der Mittensteigung.'],
    falsch: [['ym = y[k] + h*f(t[k], y[k]); y[k+1] = y[k] + h/2*f(t[k] + h/2, ym)', 'h und h/2 vertauscht.'], ['ym = y[k] + h/2*f(t[k], y[k]); y[k+1] = ym + h*f(t[k] + h/2, ym)', 'Vom Mittelwert statt von y[k] aus.'], ['y[k+1] = y[k] + h/2*(f(t[k], y[k]) + f(t[k+1], y[k]))', 'Mittelwert zweier Steigungen mit altem y, kein Runge.']],
    h: 'Skript S. 120 als RK-Verfahren.', z: T`$k_2 = f(t_k + \frac h2, y + \frac h2k_1)$`},
  {f: 'MATLAB: [t, y] = ode45(@f, [0 30], [1; 1; 2]). Wo steht die N\u00e4herung von y1(t)?', ok: ['y(:,1), die erste Spalte', 'Jede Zeile ist ein Zeitpunkt, jede Spalte eine Komponente.'],
    falsch: [['y(1,:), die erste Zeile', 'Das ist der Zustand zum ersten Zeitpunkt.'], ['y(1)', 'Nur ein einzelner Wert.'], ['t(:,1)', 'Das sind die Zeiten.']],
    h: 'Zeilen sind Zeitpunkte.', z: 'plot(t, y(:,1))'},
  {f: 'Python: sol = solve_ivp(f, (0, 30), [1, 1, 2], max_step=0.1). Wo steht y1(t)?', ok: ['sol.y[0]', 'sol.y hat eine Zeile pro Komponente, Spalten sind Zeitpunkte (umgekehrt zu MATLAB).'],
    falsch: [['sol.y[:, 0]', 'Das ist der Anfangszustand aller Komponenten.'], ['sol.y[1]', 'Index beginnt bei 0, das ist y2.'], ['sol.t[0]', 'Das ist die Startzeit.']],
    h: 'Form von sol.y?', z: '(Anzahl Komponenten, Anzahl Zeitpunkte)'},
  {f: 'In welcher Reihenfolge erwartet solve_ivp die Argumente der rechten Seite?', ok: ['f(t, y)', 'Wie ode45. Nur das alte odeint verlangt f(y, t).'],
    falsch: [['f(y, t)', 'Das ist odeint.'], ['f(y)', 'Auch wenn t nicht vorkommt, muss es im Kopf stehen.'], ['f(t, y, h)', 'Die Schrittweite w\u00e4hlt der L\u00f6ser.']],
    h: 'Gleich wie in MATLAB.', z: '@(t, y) ...'},
  {f: 'MATLAB: f = @(t, y) [y(2), -sin(y(1))]; ode45 bricht ab. Warum?', ok: ['Die rechte Seite muss einen Spaltenvektor liefern: [y(2); -sin(y(1))]', 'Komma macht eine Zeile, Strichpunkt eine Spalte.'],
    falsch: [['sin braucht Grad', 'MATLAB rechnet im Bogenmass.'], ['t wird nicht verwendet', 'Das ist erlaubt.'], ['y(2) gibt es nicht', 'Bei zwei Anfangswerten schon.']],
    h: 'Komma oder Strichpunkt?', z: '[a; b]'},
  {f: T`Simulink: $y'' = -0.5y' - 4y + u(t)$. Wie baut man das auf?`, ok: [T`Zwei Integratoren hintereinander: Summe ergibt $y''$, erster Integrator $y'$, zweiter $y$, zur\u00fcckgef\u00fchrt mit Gain $-0.5$ und $-4$`, 'Gleiche Idee wie die Transformation zum System 1. Ordnung.'],
    falsch: [['Ein Integrator mit Gain 2', 'Jede Ordnung braucht einen Integrator.'], ['Ein Derivative-Block f\u00fcr jede Ableitung', 'Ableiten ist numerisch heikel, man integriert.'], ['Ein Transfer-Fcn-Block ist n\u00f6tig', 'Geht auch, aber Anfangswerte lassen sich so nicht setzen.']],
    h: 'Welches Signal steht am Eingang des ersten Integrators?', z: T`$y''$`},
  {f: T`Simulink, zwei Integratoren f\u00fcr $y''$: Wo setzt man $y(0)$ und $y'(0)$?`, ok: [T`$y'(0)$ im ersten Integrator (Ausgang $y'$), $y(0)$ im zweiten (Ausgang $y$)`, 'Initial condition des Blocks, dessen Ausgang die Gr\u00f6sse ist.'],
    falsch: [['Beide im ersten Integrator', 'Jeder Integrator hat seinen eigenen Anfangswert.'], [T`$y(0)$ im ersten, $y'(0)$ im zweiten`, 'Vertauscht.'], ['In einem Constant-Block vor der Summe', 'Das w\u00e4re eine konstante Anregung.']],
    h: 'Welcher Block gibt $y$ aus?', z: 'Der zweite Integrator.'},
  {f: 'Bungee: Die Seilkraft wirkt nur bei y < -40. Wie programmiert man das in f?', ok: ['Mit einer Fallunterscheidung: F = 150*(y + 40)**2 if y < -40 else 0', 'St\u00fcckweise rechte Seite, Beispielpr\u00fcfung 2, Aufgabe 5.'],
    falsch: [['F = 150*(y + 40)**2 immer', 'Dann zieht das Seil auch oben.'], ['Mit zwei getrennten Simulationen ohne \u00dcbergabe', 'Umst\u00e4ndlich und fehleranf\u00e4llig.'], ['F = 150*abs(y + 40)', 'Linear statt quadratisch.']],
    h: 'Wann ist das Seil gespannt?', z: 'Erst ab 40 m Fall.'},
  {f: 'Fallschirmspringer: Wie findet man Flugdauer und Aufprallgeschwindigkeit aus der Simulation?', ok: ['Schleife abbrechen, sobald die H\u00f6he y1 negativ wird, dann t und y2 ausgeben', 'Skript S. 110.'],
    falsch: [['Immer bis t = 1000 s rechnen und den letzten Wert nehmen', 'Dann liegt der Springer unter dem Boden.'], ['Die maximale Geschwindigkeit nehmen', 'Die wird vor dem \u00d6ffnen des Schirms erreicht.'], ['Mit der Grenzgeschwindigkeit, ohne Simulation', 'Nur eine Kontrolle, gefragt ist die Simulation.']],
    h: 'Wann ist der Sprung vorbei?', z: 'while y1 > 0'}
];
GEN.c_begriff = () => ausListe('code', CODE);

// ---------- Richtig-Falsch-Aussagen ----------
RF.dg = [
  [T`Eine DG beschreibt eine Beziehung zwischen $y'(t)$ und $y(t)$.`, true, 'Skript S. 15.'],
  [T`Eine DG hat genau eine L\u00f6sung.`, false, 'Unendlich viele, erst das AWP pickt eine heraus.'],
  [T`$y = 5e^t$ l\u00f6st das AWP $y' = y$, $y(0) = 5$.`, true, 'Ableiten und einsetzen.'],
  [T`Der Richtungspfeil im Punkt $(t_0 \mid y_0)$ hat die Steigung $f(t_0, y_0)$.`, true, 'Skript S. 23.'],
  [T`L\u00f6sungskurven k\u00f6nnen die Richtungspfeile schneiden.`, false, 'Sie verlaufen \u00fcberall tangential.'],
  [T`Bei $y' = 3 - 0.2y$ strebt jede L\u00f6sung gegen 15.`, true, 'Waagrechte Pfeile bei $y = 15$, Skript S. 26.']
];
RF.tdv = [
  [T`$y' = t\,e^{-y}$ l\u00e4sst sich mit Trennung der Variablen l\u00f6sen.`, true, '$g(t) = t$, $h(y) = e^{-y}$.'],
  [T`$y' = t + y$ l\u00e4sst sich mit Trennung der Variablen l\u00f6sen.`, false, 'Summe, nicht trennbar. Linear, also Variation der Konstanten.'],
  [T`Beim logistischen Wachstum bleibt die L\u00f6sung f\u00fcr $0 < y_0 < m$ zwischen 0 und $m$.`, true, 'Skript S. 44.'],
  [T`Bei $y' = y(1 - \frac{y}{12}) - \frac53$ stirbt die Population f\u00fcr $y_0 < 2$ aus.`, true, '$y\' < 0$ unterhalb von 2, Skript S. 42.'],
  [T`Die Konstante $C$ passt man erst nach dem Aufl\u00f6sen nach $y$ an.`, false, 'Man kann sie auch vorher anpassen, oft ist das sogar einfacher.'],
  [T`$\int\frac{1}{y^2}\,dy = -\frac1y + C$.`, true, 'Potenzregel mit $n = -2$.']
];
RF.modell = [
  [T`In $mc\,T' = P - \alpha A(T - U)$ ist $\frac{mc}{\alpha A}$ die Zeitkonstante.`, true, 'Einheit Sekunden.'],
  [T`Der Wasserkocher (1500 W, 1 Liter) braucht ohne W\u00e4rmeverlust k\u00fcrzer als mit.`, true, 'Verluste verlangsamen das Aufheizen.'],
  [T`Die Endtemperatur beim Heizen h\u00e4ngt von der Masse ab.`, false, T`$T_\infty = U + \frac{P}{\alpha A}$, die Masse bestimmt nur, wie schnell.`],
  [T`Bei Zu- und Abfluss gleicher Menge bleibt die Masse im Beh\u00e4lter konstant.`, true, 'Dann ist nur die Temperatur oder Konzentration gesucht.'],
  [T`Newton: Je gr\u00f6sser die Temperaturdifferenz, desto schneller k\u00fchlt der K\u00f6rper.`, true, 'Proportional zur Differenz.'],
  [T`Beim Brunnen mit linear steigender Lufttemperatur ist die DG nicht mehr linear.`, false, T`Sie ist linear mit $h(t) = 5.7 + 0.15t$, Skript S. 91.`]
];
RF.vdk = [
  [T`$y' = h(t) + g(t)\,y$ heisst homogen, wenn $h = 0$.`, true, 'Skript S. 51.'],
  [T`Der Ansatz der Variation der Konstanten ist $y = a(t)\,e^{b(t)}$.`, true, 'Skript S. 53.'],
  [T`Bei der Variation der Konstanten gilt $a' = h\,e^{b}$.`, false, T`$a' = \frac{h}{e^{b}} = h\,e^{-b}$.`],
  [T`Die Integrationskonstante von $b$ ist irrelevant.`, true, 'Skript S. 54.'],
  [T`Eine homogene lineare DG kann man auch mit Trennung der Variablen l\u00f6sen.`, true, T`$y' = g(t)\,y$ ist trennbar.`],
  [T`Die L\u00f6sung von $y' = -y + 1$, $y(0) = 2$ ist $y = 1 + e^{-t}$.`, true, 'Skript S. 57 a).']
];
RF.rc = [
  [T`Beim Aufladen des Kondensators ist $Q(t) = U_0C(1 - e^{-t/(RC)})$.`, true, 'Skript S. 63.'],
  [T`Die Zeitkonstante der RL-Schaltung ist $RL$.`, false, T`$\tau = \frac LR$.`],
  [T`Der station\u00e4re Strom bei Wechselspannung l\u00e4sst sich mit Zeigern berechnen.`, true, 'Skript S. 66.'],
  [T`Der station\u00e4re Strom erf\u00fcllt die Anfangsbedingung $I(0) = 0$.`, false, 'Daf\u00fcr ist der transiente Anteil da.'],
  [T`Nach $t = 5\tau$ ist ein Kondensator zu \u00fcber 99 % geladen.`, true, T`$1 - e^{-5} = 0.993$.`],
  [T`In der RL-Schaltung eilt der Strom der Spannung nach.`, true, T`$\varphi = \arctan\frac{\omega L}{R} > 0$.`]
];
RF.num = [
  [T`Euler folgt \u00fcber den ganzen Schritt dem Richtungspfeil am Anfang.`, true, 'Skript S. 75.'],
  [T`Das Runge-Verfahren braucht pro Schritt zwei $f$-Auswertungen.`, true, 'Doppelt so viele wie Euler.'],
  [T`Halbiert man $h$, halbiert sich der Fehler beim Runge-Verfahren.`, false, 'Ordnung 2: Er wird geviertelt.'],
  [T`Euler hat Konvergenzordnung 1.`, true, '$e_h \\approx ch$.'],
  [T`Mit gleichem Rechenaufwand ist Runge effizienter als Euler.`, true, 'Skript S. 78.'],
  [T`Das Runge-Verfahren heisst in der Literatur meist modifiziertes Euler-Verfahren.`, true, 'Skript S. 75.']
];
RF.sys = [
  [T`Eine DG $n$-ter Ordnung wird ein System mit $n$ Komponenten.`, true, 'Skript S. 102.'],
  [T`Beim Euler-Verfahren f\u00fcr Systeme rechnet man jede Komponente mit den alten Werten aller Komponenten.`, true, 'Vektorform.'],
  [T`Das lineare Pendel ist auch bei $\varphi(0) = 0.95\pi$ eine gute N\u00e4herung.`, false, 'Nur f\u00fcr kleine Winkel, Skript S. 101.'],
  [T`Der W\u00e4rmetauscher f\u00fchrt auf ein DG-System.`, true, 'Zwei gekoppelte Temperaturen, Skript S. 94.'],
  [T`Die h\u00f6chste Ableitung wird bei der Transformation eine eigene Unbekannte.`, false, 'Sie wird zur Ableitung der letzten Unbekannten.'],
  [T`Jede Komponente des Systems braucht einen Anfangswert.`, true, 'Skript S. 100.']
];
RF.wid = [
  [T`Bei verwirbelter Umstr\u00f6mung ist $F_W = \frac12c_W\rho Av^2$.`, true, 'Skript S. 107.'],
  [T`Gleitreibung h\u00e4ngt von der Geschwindigkeit ab.`, false, '$F_G = \\mu_GF_N$.'],
  [T`Die Grenzgeschwindigkeit folgt aus $v' = 0$.`, true, 'Gleichgewicht von Gewicht und Widerstand.'],
  [T`Das Stokes-Gesetz $F_W = 6\pi\eta rv$ gilt bei grossen Reynolds-Zahlen.`, false, 'Bei $Re \\lesssim 1$.'],
  [T`F\u00fcr eine Kugel ist $c_W \approx 0.47$ zwischen $Re = 10^3$ und $10^5$.`, true, 'Skript S. 116.'],
  [T`Der Fallschirmspringer landet mit etwa 6.3 m/s.`, true, T`$\sqrt{\frac{2\cdot9.81\cdot95}{1.2\cdot1.3\cdot30}}$, Skript S. 110.`]
];
RF.rk = [
  [T`Das klassische RK-Verfahren hat Ordnung 4.`, true, 'Skript S. 121.'],
  [T`Das klassische RK-Verfahren entsteht aus der Simpson-Regel.`, true, 'Gewichte $\\frac16, \\frac46, \\frac16$, der Mittelwert aufgeteilt auf $k_2$ und $k_3$.'],
  [T`Euler ist ein Runge-Kutta-Verfahren mit einem $k$-Wert.`, true, 'Skript S. 120.'],
  [T`ode45 arbeitet mit fester Schrittweite.`, false, 'Schrittweitensteuerung.'],
  [T`Das Heun-Verfahren braucht drei $f$-Auswertungen und hat Ordnung 3.`, true, 'Skript S. 123.'],
  [T`Ein Verfahren der Ordnung 4 wird bei $\frac h{10}$ etwa $10^4$ mal genauer.`, true, '$c\\,h^4$.']
];
RF.feder = [
  [T`Ohne Reibung schwingt der Wagen mit $\omega = \sqrt{\frac km}$.`, true, 'Skript S. 142.'],
  [T`Eine steifere Feder verl\u00e4ngert die Periodendauer.`, false, T`$T = 2\pi\sqrt{\frac mk}$ wird k\u00fcrzer.`],
  [T`Konstante Anregung verschiebt nur die Gleichgewichtslage.`, true, T`$\bar y = \frac dk$.`],
  [T`$1/C$ entspricht in der LCR-Schaltung der Federkonstante.`, true, 'Skript S. 160.'],
  [T`Die Masse h\u00e4ngt beim Federpendel genau bei der entspannten L\u00e4nge im Gleichgewicht.`, false, T`Tiefer, um $\frac{mg}{k}$.`],
  [T`Bei der Wagen-Feder-Kette mit periodischer Anregung kann ein Wagen nahezu stillstehen.`, true, 'Schwingungstilgung, Skript S. 134.']
];
RF.schw = [
  [T`Bei $\mu^2 > 4mk$ schwingt der Wagen nicht.`, true, 'Starke D\u00e4mpfung, Kriechbewegung.'],
  [T`Bei schwacher D\u00e4mpfung ist $\rho = -\frac{\mu}{2m}$.`, true, 'Skript S. 150.'],
  [T`Bei schwacher D\u00e4mpfung schwingt der Wagen mit $\sqrt{\frac km}$.`, false, T`Mit $\omega = \frac{\sqrt{4mk - \mu^2}}{2m}$, etwas langsamer.`],
  [T`Jede Linearkombination zweier L\u00f6sungen der homogenen DG ist wieder eine L\u00f6sung.`, true, 'Linearit\u00e4t, Skript S. 148.'],
  [T`Der aperiodische Grenzfall hat die L\u00f6sung $a_1e^{\lambda t} + a_2te^{\lambda t}$.`, true, 'Skript S. 153.'],
  [T`$y'' - y' + 4y = 0$ hat abklingende L\u00f6sungen.`, false, T`$\rho = +\frac12$, sie wachsen.`]
];
RF.inh = [
  [T`Die partikul\u00e4re L\u00f6sung bei konstanter Anregung ist die Gleichgewichtslage.`, true, T`$y_p = \frac dc$.`],
  [T`Bei $f(t) = t^2$ und $c \ne 0$ reicht der Ansatz $At^2$.`, false, T`$At^2 + Bt + C$.`],
  [T`$y'' + 3y' + 2y = e^{-t}$ braucht den Ansatz $At\,e^{-t}$.`, true, T`$\lambda = -1$ l\u00f6st $\lambda^2 + 3\lambda + 2 = 0$.`],
  [T`Die Anfangswerte passt man an $y_h$ allein an.`, false, 'An $y_h + y_p$.'],
  [T`Eine partikul\u00e4re L\u00f6sung kann nicht gleichzeitig homogene L\u00f6sung sein.`, true, 'Dann w\u00e4re $L(y_p) = 0 \\ne f$.'],
  [T`$L(y) = ay'' + by' + cy$ ist eine lineare Abbildung.`, true, 'Skript S. 167.']
];
RF.trig = [
  [T`Der Ansatz bei $\alpha\cos(\omega t)$ ist $A\cos(\omega t) + B\sin(\omega t)$.`, true, 'Skript S. 183.'],
  [T`Die station\u00e4re L\u00f6sung h\u00e4ngt von den Anfangswerten ab.`, false, 'Nur der Einschwinganteil.'],
  [T`$A_p = \sqrt{A^2 + B^2}$.`, true, 'Skript S. 193.'],
  [T`Die station\u00e4re L\u00f6sung schwingt mit der Eigenfrequenz.`, false, 'Mit der Anregefrequenz.'],
  [T`Mit D\u00e4mpfung ist das LGS f\u00fcr $A$, $B$ immer eindeutig l\u00f6sbar.`, true, T`$\det = (c - a\omega^2)^2 + (b\omega)^2 > 0$.`],
  [T`Die Zeigerrechnung der Elektrotechnik liefert die station\u00e4re L\u00f6sung.`, true, 'Skript S. 192.']
];
RF.res = [
  [T`Ohne D\u00e4mpfung w\u00e4chst die Amplitude bei $\omega = \omega_0$ linear an.`, true, 'Skript S. 190.'],
  [T`Mit D\u00e4mpfung liegt das Amplitudenmaximum der Auslenkung bei $\omega_0$.`, false, T`Bei $\omega_0\sqrt{1 - 2D^2}$.`],
  [T`Beim Strom der LCR-Schaltung liegt das Maximum immer bei $\omega_0 = \frac{1}{\sqrt{LC}}$.`, true, 'Skript S. 200.'],
  [T`F\u00fcr $D > \frac{1}{\sqrt2}$ gibt es kein Resonanzmaximum der Auslenkung.`, true, T`$1 - 2D^2 < 0$.`],
  [T`Knapp neben der Resonanz ohne D\u00e4mpfung entsteht eine Schwebung.`, true, 'Skript S. 190.'],
  [T`Die Tacoma Narrows Bridge brach wegen Resonanz ein.`, true, 'Einstiegsbeispiel im Skript, S. 6.']
];
RF.lin1 = [
  [T`$f'(\bar y) < 0$ heisst stabiles Gleichgewicht.`, true, 'Satz S. 206.'],
  [T`Eine lineare DG $y' = ky + c$ hat genau ein Gleichgewicht.`, true, T`$\bar y = -\frac ck$, Skript S. 203.`],
  [T`Beim logistischen Wachstum ist $y = 0$ stabil.`, false, 'Labil, $f\'(0) = 1 > 0$.'],
  [T`Die linearisierte DG bei einem Gleichgewicht ist $y' = f'(\bar y)(y - \bar y)$.`, true, 'Skript S. 205.'],
  [T`Ein stabiles Gleichgewicht einer nichtlinearen DG zieht alle L\u00f6sungen an.`, false, 'Nur die in seiner N\u00e4he.'],
  [T`$y' = (y - 4)\ln y$: $\bar y = 1$ ist stabil.`, true, T`$f'(1) = -3$, Beispielpr\u00fcfung 2.`]
];
RF.lin2 = [
  [T`F\u00fcr $my'' = -\mu y' + f(y)$ entscheidet das Vorzeichen von $f'(\bar y)$ \u00fcber die Stabilit\u00e4t.`, true, 'Satz S. 221.'],
  [T`Das Pendel oben bei $\varphi = \pi$ ist stabil.`, false, T`$f'(\pi) = mg > 0$, labil.`],
  [T`Die linearisierte DG ist eine lineare Schwingungsgleichung mit konstanter Anregung.`, true, 'Skript S. 216.'],
  [T`Bei $f'(\bar y) > 0$ hat die charakteristische Gleichung eine positive Nullstelle.`, true, T`$\lambda_1 < 0 < \lambda_2$.`],
  [T`Der Wagen mit schr\u00e4ger Feder hat drei Gleichgewichte.`, true, T`$x = 0$ labil, $x = \pm1$ stabil, Skript S. 219.`],
  [T`Linearisieren geht nur, wenn die rechte Seite nicht von $y'$ abh\u00e4ngt.`, false, 'Mit Tangentialebene geht es auch, Van-der-Pol.']
];
RF.code = [
  [T`solve_ivp erwartet die rechte Seite als f(t, y).`, true, 'Wie ode45.'],
  [T`In MATLAB liefert ode45 die Komponenten als Zeilen von y.`, false, 'Als Spalten: y(:,1).'],
  [T`In Python liefert solve_ivp die Komponenten als Zeilen von sol.y.`, true, 'sol.y[0] ist die erste Komponente.'],
  [T`F\u00fcr eine DG 2. Ordnung braucht Simulink zwei Integratoren.`, true, 'Einer pro Ordnung.'],
  [T`An der Pr\u00fcfung d\u00fcrfen die im Semester geschriebenen Programme verwendet werden.`, true, 'Teil 2, etwa die letzten 15 Minuten, Skript S. 214.'],
  [T`Mit fester Schrittweite h = 0.1 von 0 bis 30 entstehen 300 Werte.`, false, '300 Schritte, aber 301 Werte inklusive Anfangswert.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.x_feld = () => { const b = pick([0.2, 0.5]), yi = pick([10, 15]); return kette('dg', 'Richtungsfeld lesen', T`Zuckerl\u00f6sung und Verwandte, Woche 1.`, [B.steig({art: 'zucker', p: {}, t0: pick([0, 10]), y0: pick([4, 30])}), B.gg({a: r6(b * yi), b, y0: 4}), GEN.d_begriff()]); };
GEN.x_tdv = () => kette('tdv', 'Drei AWP wie in Beispielpr\u00fcfung 1', 'Aufgaben 2 und 3 der Beispielpr\u00fcfung 1 mit neuen Zahlen.', [GEN.t_pot(), GEN.t_wurzel(), GEN.t_logist()]);
GEN.x_heiz = () => { const z = heizZufall(); return kette('modell', 'Wasserkocher wie Beispielpr\u00fcfung 1, Aufgabe 6', T`Heizen mit Verlusten, Energiebilanz $mc\,T' = P - \alpha A(T - U)$.`, [B.heizend(z), B.heiz(z), GEN.m_abk()]); };
GEN.x_vdk = () => kette('vdk', 'Lineare DG 1. Ordnung', 'Variation der Konstanten wie Beispielpr\u00fcfung 1, Aufgabe 1.', [B.vdkt({n: 3, m: 2, y0: pick([2, 5]), t1: 2}), GEN.v_exp(), GEN.v_begriff()]);
GEN.x_rc = () => kette('rc', 'Schaltungen 1. Ordnung', 'RC und RL, Woche 3.', [GEN.r_rc(), GEN.r_rl(), GEN.r_ac()]);
GEN.x_num = () => { const art = pick(Object.keys(FN)), y0 = pick(FN[art].y0), h = pick([0.2, 0.5]); return kette('num', 'Euler gegen Runge', T`${awpText(art, y0)}, $h = ${fZ(h)}$.`, [B.euler({art, y0, h, n: 2}, true), B.runge({art, y0, h, n: 2}, true), GEN.n_ord()]); };
GEN.x_sys = () => kette('sys', 'Vom Pendel zum System', 'Transformation und ein Euler-Schritt.', [GEN.s_trafo(), GEN.s_euler(), GEN.s_begriff()]);
GEN.x_wid = () => kette('wid', 'Bungee und Fallschirm', 'Beispielpr\u00fcfung 2, Aufgabe 5, und Skript S. 110.', [GEN.w_kugel(), GEN.w_grenz(), GEN.w_begriff()]);
GEN.x_rk = () => { const art = pick(Object.keys(FN)), y0 = pick(FN[art].y0), h = pick([0.1, 0.2]); return kette('rk', 'Runge-Kutta von Hand', T`${awpText(art, y0)}, $h = ${fZ(h)}$.`, [B.runge({art, y0, h, n: 1}, true), B.rk4({art, y0, h}), GEN.n_ord()]); };
GEN.x_feder = () => kette('feder', 'Masse und Feder', 'Woche 7 und 8.', [GEN.f_omega(), GEN.f_pendel(), GEN.f_begriff()]);
GEN.x_schw = () => { const z = pick([{a: 10, b: 10, c: 65}, {a: 1, b: 4, c: 13}, {a: 1, b: 5, c: 6}, {a: 1, b: 20, c: 500}]); return kette('schw', 'Schwingungsgleichung l\u00f6sen', T`$${dg2(z.a, z.b, z.c, '0')}$`, [B.fall(z), B.lam(z), B.awp2(Object.assign({x0: pick([1, 2]), v0: pick([0, 5])}, z))]); };
GEN.x_inh = () => { const l1 = pick([4, 3]), l2 = pick([-2, -1]); const z = {a: 1, b: -(l1 + l2), c: l1 * l2}, p = pick([-4, 6]), q = pick([1, -2]);
  return kette('inh', 'AWP wie Beispielpr\u00fcfung 2, Aufgabe 1', T`$${dg2(1, z.b, z.c, summe([[p, 't'], [q, '']]))}$`, [B.lam(z), B.poly(Object.assign({p, q}, z)), B.awpinh({l1, l2, p, q, y0: 2, v0: 0})]); };
GEN.x_trig = () => kette('trig', 'Erzwungene Schwingung wie Beispielpr\u00fcfung 2, Aufgabe 2', T`$5y'' + 2y' + y = 4\cos(\omega t)$ und Verwandte.`, [B.lam({a: 5, b: 2, c: 1}), B.trigab({a: 5, b: 2, c: 1, al: 4, be: 0, w: pick([0.5, 0.2, 1])}), B.wstern({a: 5, b: 2, c: 1, al: 4})]);
GEN.x_res = () => kette('res', 'Resonanz', 'Mit und ohne D\u00e4mpfung, LCR.', [GEN.e_wstern(), GEN.e_ohne(), GEN.e_lcr()]);
GEN.x_lin1 = () => { const art = pick(Object.keys(LIN1)), p = LIN1[art].par(); return kette('lin1', 'Gleichgewichte wie Beispielpr\u00fcfung 2, Aufgabe 4', T`$${LIN1[art].tex(p)}$`, [B.gg1({art, p}), B.lin1({art, p, i: 0}), B.lin1({art, p, i: LIN1[art].gg(p).length - 1})]); };
GEN.x_lin2 = () => { const art = pick(['quad', 'pendel', 'kubik']), p = LIN2[art].par(), m = 1, mu = pick([0.5, 1]); return kette('lin2', 'Nichtlineare Schwingung linearisieren', T`$y'' = -${fZ(mu)}y' + ${LIN2[art].tex(p)}$`, [B.lin2({art, p, m, mu, i: 0}), B.lin2({art, p, m, mu, i: 1}), GEN.l2_begriff()]); };
GEN.x_code = () => kette('code', 'Teil 2 vorbereiten', 'Programm pr\u00fcfen wie in Beispielpr\u00fcfung 2, Aufgabe 6.', [GEN.c_rk3(), GEN.c_schritte(), GEN.c_begriff()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
