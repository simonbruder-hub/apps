// Zufallsaufgaben fuer den AET-Trainer: AET 1 (Gleichstrom, Zeitbereich) und AET 2 (Wechselstrom).
// Bezeichnungen nach den Skripten aet1 und aet2. Jede Rechenaufgabe hat einen
// Python-Weg mit der aet-Bibliothek (Feld py), den aet/python/aet_pruefen.py ausfuehrt und vergleicht.
(function (root) {
'use strict';
// ---------- Kern: Zufall, Zahlen, Einheiten, Aufgabenformen ----------
let zufall = Math.random;
// String.raw, danach \uXXXX in echte Zeichen, damit der Quellcode ASCII bleibt
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const r6 = x => +(+x).toPrecision(6);
const PI = Math.PI, S2 = Math.SQRT2, S3 = Math.sqrt(3);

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
  mOhm: T`\mathrm{m\Omega}`, Ohm: T`\Omega`, kOhm: T`\mathrm{k\Omega}`, MOhm: T`\mathrm{M\Omega}`, uH: T`\mu\mathrm{H}`, us: T`\mu\mathrm{s}`, uJ: T`\mu\mathrm{J}`,
  uF: T`\mu\mathrm{F}`, uA: T`\mu\mathrm{A}`, degC: T`^\circ\mathrm{C}`, '%': T`\%`, deg: T`^\circ`, mm2: T`\mathrm{mm^2}`, rads: T`\mathrm{s^{-1}}`,
  Ohmmm: T`\frac{\Omega\,\mathrm{mm^2}}{\mathrm m}`, perK: T`\mathrm{K^{-1}}`, dB: T`\mathrm{dB}`
};
const einh = u => EINH[u] || T`\mathrm{${u}}`;
const Q = (x, u, sig = 3) => (u === 'deg' ? `${zahl(x, sig)}${einh(u)}` : `${zahl(x, sig)}\\,${einh(u)}`);
const pc = (x, sig = 3) => `${zahl(x * 100, sig)}\\,\\%`;
const M = s => '$' + s + '$';
// Zahl als Python-Literal fuer den Labor-Code
const pz = x => String(r6(x));

function nahe(a, b, rel) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => nahe(x, b[i], rel));
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
}
const gueltig = w => (Array.isArray(w) ? w.every(gueltig) : typeof w !== 'number' || isFinite(w));

// Einfachauswahl: ok = {text, warum, wert}, falsch = [{text, warum, wert}, ...], py = Zeilen Python mit aet, Ergebnis in erg
function sc(thema, o) {
  if (!o.ok || !gueltig(o.ok.wert)) return null;
  const opts = [Object.assign({}, o.ok, {ok: true})], texte = new Set([o.ok.text]);
  for (const f of mischen(o.falsch.filter(Boolean))) {
    if (opts.length === 4) break;
    if (texte.has(f.text)) continue;
    if (f.wert !== undefined && (!gueltig(f.wert) || (o.ok.wert !== undefined && nahe(f.wert, o.ok.wert, 0.02)))) continue;
    texte.add(f.text);
    opts.push(Object.assign({}, f, {ok: false}));
  }
  if (opts.length < 4) return null;
  return {thema, typ: 'sc', fig: o.fig || '', frage: o.frage,
    optionen: mischen(opts).map(x => ({text: x.text, ok: x.ok, warum: x.warum, wert: x.wert})),
    hinweis: o.hinweis, zw: o.zw, rechenweg: o.weg, py: o.py || null, regel: o.regel || '', chk: o.chk || null, min: o.min || 2, pkt: o.pkt || 1};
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

// Formate, LaTeX ohne Dollar
const mit = (x, grenzen) => { for (const [g, f, u] of grenzen) if (Math.abs(x) >= g) return Q(x / f, u); const l = grenzen[grenzen.length - 1]; return Q(x / l[1], l[2]); };
const fV = u => mit(u, [[1e3, 1e3, 'kV'], [1, 1, 'V'], [0, 1e-3, 'mV']]);
const fA = i => mit(i, [[1, 1, 'A'], [1e-3, 1e-3, 'mA'], [0, 1e-6, 'uA']]);
const fW = p => mit(p, [[1e3, 1e3, 'kW'], [1, 1, 'W'], [0, 1e-3, 'mW']]);
const fVA = p => mit(p, [[1e3, 1e3, 'kVA'], [0, 1, 'VA']]);
const fvar = p => mit(p, [[1e3, 1e3, 'kvar'], [0, 1, 'var']]);
const fR = r => mit(r, [[1e6, 1e6, 'MOhm'], [1e3, 1e3, 'kOhm'], [1, 1, 'Ohm'], [0, 1e-3, 'mOhm']]);
const fS = g => mit(g, [[1, 1, 'S'], [1e-3, 1e-3, 'mS'], [0, 1e-6, T`\mu S`]]);
const fHz = f => mit(f, [[1e6, 1e6, 'MHz'], [1e3, 1e3, 'kHz'], [0, 1, 'Hz']]);
const fH = l => mit(l, [[1, 1, 'H'], [1e-3, 1e-3, 'mH'], [0, 1e-6, 'uH']]);
const fC = c => mit(c, [[1e-6, 1e-6, 'uF'], [1e-9, 1e-9, 'nF'], [0, 1e-12, 'pF']]);
const fT = t => mit(t, [[1, 1, 's'], [1e-3, 1e-3, 'ms'], [1e-6, 1e-6, 'us'], [0, 1e-9, 'ns']]);
const fJ = e => mit(e, [[1, 1, 'J'], [1e-3, 1e-3, 'mJ'], [0, 1e-6, 'uJ']]);
const fG = g => Q(g, 'deg');
const fZ = (x, s = 3) => zahl(x, s);
const deg = rad => rad * 180 / PI;
const rad = d => d * PI / 180;
// Winkel auf (-180, 180]
const wink = d => { let x = ((d % 360) + 360) % 360; if (x > 180) x -= 360; return Math.abs(x) < 1e-9 ? 0 : x; };
// Komplexe Zahlen als [re, im]
const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; },
  inv: a => C.div([1, 0], a), conj: a => [a[0], -a[1]], abs: a => Math.hypot(a[0], a[1]), arg: a => deg(Math.atan2(a[1], a[0])),
  pol: (r, d) => [r * Math.cos(rad(d)), r * Math.sin(rad(d))], par: (a, b) => C.div(C.mul(a, b), C.add(a, b))
};
// Zeiger in Polarform als LaTeX
const fPol = (z, f) => T`${f(C.abs(z))}\angle{${fZ(wink(C.arg(z)))}^\circ}`;
const fKart = (z, f) => (z[1] < 0 ? T`(${fZ(z[0])} - j\,${fZ(-z[1])})\,${f}` : T`(${fZ(z[0])} + j\,${fZ(z[1])})\,${f}`);

// =====================================================================
// AET 1: Gleichstrom, Netzwerkanalyse, Zeitbereich (Folien aet1 Kap. 2 bis 13)
// =====================================================================

// ---------- Kap. 2 und 3: Widerstand, Z\u00e4hlpfeile, Leistung ----------
B.leiter = ({mat, l, A}) => {
  const rho = {Kupfer: 0.0178, Aluminium: 0.0286}[mat], ok = rho * 2 * l / A;
  const o = (w, warum) => ({text: M(fR(w)), wert: w, warum});
  return sc('gs', {
    frage: T`Eine Zweidrahtleitung aus ${mat} ($\rho = ${fZ(rho)}\,${einh('Ohmmm')}$) ist $l = ${fZ(l)}\,\mathrm m$ lang, Querschnitt $A = ${fZ(A)}\,\mathrm{mm^2}$. Wie gross ist der Leitungswiderstand (Hin- und R\u00fcckleiter)?`,
    ok: o(ok, 'Strom fliesst hin und zur\u00fcck: doppelte L\u00e4nge.'),
    falsch: [o(rho * l / A, 'Nur der Hinleiter. Bei einer Zweidrahtleitung fliesst der Strom durch beide Adern.'),
      o(rho * 2 * l / A * 1e-6 * 1e3, 'Einheiten vermischt: mit $\\rho$ in $\\Omega\\,\\mathrm{mm^2/m}$ bleibt $A$ in $\\mathrm{mm^2}$.'),
      o(2 * l / (rho * A), 'Kehrwert von $\\rho$: $\\frac{l}{\\kappa A}$ gilt mit der Leitf\u00e4higkeit $\\kappa = \\frac1\\rho$.'),
      o(rho * A / (2 * l), 'L\u00e4nge und Querschnitt vertauscht. Lange d\u00fcnne Leiter haben mehr Widerstand.')],
    hinweis: T`$R = \rho\frac{l}{A}$, L\u00e4nge der ganzen Strombahn.`,
    zw: T`$l_{ges} = 2 \cdot ${fZ(l)}\,\mathrm m = ${fZ(2 * l)}\,\mathrm m$`,
    weg: [T`$R = ${fZ(rho)} \cdot \frac{${fZ(2 * l)}}{${fZ(A)}}\,\Omega = ${fR(ok)}$.`],
    py: [`rho = ${pz(rho)}  # Ohm mm^2/m`, `l = ${pz(l)}; A = ${pz(A)}`, 'erg = rho*2*l/A'],
    chk: {orakel: 'leiter', rho, l, A}, min: 2});
};
GEN.g_leiter = () => B.leiter({mat: pick(['Kupfer', 'Aluminium']), l: pick([10, 20, 25, 50, 100, 200]), A: pick([0.75, 1, 1.5, 2.5, 4, 6, 10])});

B.temp = ({R20, alpha, th}) => {
  const ok = R20 * (1 + alpha * (th - 20));
  const o = (w, warum) => ({text: M(fR(w)), wert: w, warum});
  return sc('gs', {
    frage: T`Eine Kupferwicklung hat bei $20^\circ\mathrm C$ den Widerstand $R_{20} = ${fR(R20)}$, $\alpha_{20} = ${fZ(alpha, 4)}\,\mathrm{K^{-1}}$. Wie gross ist der Widerstand bei $${fZ(th)}^\circ\mathrm C$?`,
    ok: o(ok, 'Linearer Ansatz mit der Temperaturdifferenz zu 20 \u00b0C.'),
    falsch: [o(R20 * (1 + alpha * th), 'Mit der absoluten Temperatur statt mit der Differenz zu 20 \u00b0C gerechnet.'),
      o(R20 * alpha * (th - 20), 'Das ist nur die \u00c4nderung $\\Delta R$, nicht der neue Widerstand.'),
      o(R20 / (1 + alpha * (th - 20)), 'Geteilt statt multipliziert. Metalle werden warm hochohmiger.'),
      o(R20 * (1 - alpha * (th - 20)), 'Vorzeichen falsch: Kupfer hat einen positiven Temperaturkoeffizienten.')],
    hinweis: T`$R_\vartheta = R_{20}\,(1 + \alpha_{20}\,\Delta\vartheta)$ mit $\Delta\vartheta = \vartheta - 20^\circ\mathrm C$.`,
    zw: T`$\Delta\vartheta = ${fZ(th - 20)}\,\mathrm K$`,
    weg: [T`$R = ${fZ(R20)} \cdot (1 + ${fZ(alpha, 4)} \cdot ${fZ(th - 20)})\,\Omega = ${fR(ok)}$.`],
    py: [`R_20 = ${pz(R20)}; alpha = ${pz(alpha)}; theta = ${pz(th)}`, 'erg = R_20*(1 + alpha*(theta - 20))'],
    chk: {orakel: 'temp', R20, alpha, th}, min: 2});
};
GEN.g_temp = () => B.temp({R20: pick([2, 5, 10, 12, 50, 100]), alpha: 0.0039, th: pick([-20, 0, 60, 80, 100, 120])});

B.vz = ({U, I, sys}) => {
  const p = sys === 'V' ? U * I : -U * I;
  const txt = w => (w >= 0 ? `nimmt $${fW(Math.abs(w))}$ auf (Verbraucher)` : `gibt $${fW(Math.abs(w))}$ ab (Erzeuger)`);
  const o = (w, warum) => ({text: txt(w), wert: [w], warum});
  const name = sys === 'V' ? 'Verbraucherz\u00e4hlpfeilsystem (Pfeile f\u00fcr $U$ und $I$ gleich gerichtet)' : 'Erzeugerz\u00e4hlpfeilsystem (Pfeile f\u00fcr $U$ und $I$ entgegengesetzt)';
  return sc('gs', {
    frage: T`An einem Zweipol sind die Bezugspfeile im ${name} eingetragen. Gemessen: $U = ${fV(U)}$, $I = ${fA(I)}$. Was macht der Zweipol?`,
    ok: o(p, sys === 'V' ? 'VZS: $P = UI$ ist die aufgenommene Leistung. Positiv heisst Verbraucher.' : 'EZS: $P = UI$ ist die abgegebene Leistung, die aufgenommene ist $-UI$.'),
    falsch: [o(-p, 'Z\u00e4hlpfeilsystem verwechselt: Das Vorzeichen kehrt sich um.'),
      o(Math.abs(U * I) * 2 * Math.sign(p || 1), 'Leistung ist $U \\cdot I$, ohne Faktor 2.'),
      o(-Math.abs(U * I) * 2 * Math.sign(p || 1), 'Faktor 2 und Vorzeichen falsch.')],
    hinweis: 'Im VZS ist $P = UI$ die aufgenommene Leistung, im EZS die abgegebene.',
    zw: T`$U \cdot I = ${fZ(U * I)}\,\mathrm W$`,
    weg: [T`$U \cdot I = ${fV(U)} \cdot (${fA(I)}) = ${fZ(U * I)}\,\mathrm W$.`, sys === 'V' ? 'VZS: aufgenommen ' + M(fZ(p) + T`\,\mathrm W`) + '.' : 'EZS: abgegeben ' + M(fZ(U * I) + T`\,\mathrm W`) + ', aufgenommen ' + M(fZ(p) + T`\,\mathrm W`) + '.'],
    chk: {orakel: 'vz', U, I, sys}, min: 1});
};
GEN.g_vz = () => B.vz({U: pick([5, 12, 24, 48, -12, -24]), I: pick([0.5, 2, 3, -2, -0.5, -4]), sys: pick(['V', 'E'])});

B.kirch = ({i1, i2, i3}) => {
  const ok = i1 + i2 - i3;
  const o = (w, warum) => ({text: M(T`I_4 = ${fA(w)}`), wert: w, warum});
  return sc('gs', {
    frage: T`In einen Knoten fliessen $I_1 = ${fA(i1)}$ und $I_2 = ${fA(i2)}$ hinein, $I_3 = ${fA(i3)}$ fliesst hinaus. Wie gross ist der Strom $I_4$, dessen Bezugspfeil aus dem Knoten zeigt?`,
    ok: o(ok, 'Knotensatz: Summe hinein = Summe hinaus.'),
    falsch: [o(i1 + i2 + i3, 'Alle Str\u00f6me addiert, ohne Richtung.'), o(-ok, 'Vorzeichen: Der Pfeil von $I_4$ zeigt hinaus.'), o(i1 - i2 - i3, 'Richtung von $I_2$ falsch gelesen.')],
    hinweis: T`$\sum I_{hinein} = \sum I_{hinaus}$, Bezugspfeile beachten.`,
    zw: T`$I_1 + I_2 = I_3 + I_4$`,
    weg: [T`$I_4 = I_1 + I_2 - I_3 = ${fA(ok)}$. Ein negatives Ergebnis heisst: Der Strom fliesst gegen den Bezugspfeil.`],
    py: [`I_1 = ${pz(i1)}; I_2 = ${pz(i2)}; I_3 = ${pz(i3)}`, 'erg = I_1 + I_2 - I_3'],
    chk: {orakel: 'kirch', i1, i2, i3}, min: 1});
};
GEN.g_kirch = () => B.kirch({i1: pick([1, 2, 3, 5]), i2: pick([0.5, 1.5, 2, 4]), i3: pick([1, 2.5, 6, 8, 10])});

const GS = [
  {f: 'Was ist der Unterschied zwischen Bezugspfeil und Richtungssinn?', ok: ['Der Bezugspfeil ist frei, das Vorzeichen sagt, ob der Richtungssinn passt', 'Ein negativer Strom fliesst gegen seinen Bezugspfeil.'],
    falsch: [['Beides ist dasselbe', 'Den Pfeil w\u00e4hlt man, die physikalische Richtung ergibt die Rechnung.'], ['Der Bezugspfeil zeigt immer von Plus nach Minus, wie der technische Strom', 'Er ist frei w\u00e4hlbar, nur einmal festgelegt muss er bleiben.'], ['Der Richtungssinn gilt nur f\u00fcr Spannungen', 'Strom und Spannung haben beide einen Richtungssinn.']],
    h: 'Was bedeutet ein negatives Ergebnis?', z: 'Strom fliesst gegen den Pfeil.'},
  {f: 'Wie viele unabh\u00e4ngige Maschengleichungen hat ein Netzwerk mit $z$ Zweigen und $k$ Knoten?', ok: ['$z - k + 1$', 'Dazu $k - 1$ unabh\u00e4ngige Knotengleichungen, zusammen $z$ Gleichungen f\u00fcr $z$ Str\u00f6me.'],
    falsch: [['$z - k$ plus eins', 'Eine Masche zu wenig.'], ['$k - 1$', 'So viele Knotengleichungen sind unabh\u00e4ngig.'], ['$z$', 'So viele Gleichungen braucht man insgesamt.']],
    h: 'Knoten- plus Maschengleichungen ergeben die Zahl der unbekannten Zweigstr\u00f6me.', z: '$(k - 1) + m = z$.'},
  {f: 'Welche Aussage \u00fcber eine ideale Spannungsquelle stimmt?', ok: ['Ihre Spannung h\u00e4ngt nicht vom Strom ab, $R_i = 0$', 'Kurzschliessen ist darum verboten: unendlicher Strom.'],
    falsch: [['Ihr Strom ist unabh\u00e4ngig von der Last', 'Das ist die ideale Stromquelle.'], ['Man darf sie im Leerlauf nicht betreiben, sonst steigt die Spannung', 'Das gilt f\u00fcr die ideale Stromquelle.'], ['Ihr Innenwiderstand ist unendlich', 'Unendlich ist der Innenwiderstand der idealen Stromquelle.']],
    h: 'Was passiert bei Belastung?', z: 'Keine Spannung f\u00e4llt innen ab.'},
  {f: 'Was ist eine Gr\u00f6ssengleichung?', ok: ['Gr\u00f6ssen als Zahlenwert mal Einheit, g\u00fcltig in jedem Einheitensystem', 'Zahlenwertgleichungen gelten nur f\u00fcr vorgeschriebene Einheiten.'],
    falsch: [['Eine Gleichung nur mit Zahlenwerten, die Einheiten stehen separat in Klammern', 'Das ist die Zahlenwertgleichung.'], ['Eine Gleichung ohne Einheiten', 'Gerade die Einheiten machen sie aus.'], ['Eine Gleichung mit Vektoren', 'Skalar oder Vektor spielt keine Rolle.']],
    h: 'Kap. 1: SI-Einheiten.', z: '$U = R \\cdot I$ gilt mit jeder Einheit.'}
];
GEN.g_begriff = () => ausListe('gs', GS);

// ---------- Kap. 4: Serie, Parallel, Teiler ----------
B.belastet = ({U, R1, R2, RL}) => {
  const rp = R2 * RL / (R2 + RL), ok = U * rp / (R1 + rp);
  const o = (w, warum) => ({text: M(T`U_2 = ${fV(w)}`), wert: w, warum});
  return sc('teiler', {
    frage: T`Spannungsteiler an $U = ${fV(U)}$: $R_1 = ${fR(R1)}$ oben, $R_2 = ${fR(R2)}$ unten. Parallel zu $R_2$ h\u00e4ngt die Last $R_L = ${fR(RL)}$. Wie gross ist $U_2$ an der Last?`,
    ok: o(ok, 'Erst $R_2 \\parallel R_L$, dann der Teiler.'),
    falsch: [o(U * R2 / (R1 + R2), 'Das ist der unbelastete Teiler. Die Last zieht die Spannung herunter.'),
      o(U * RL / (R1 + RL), '$R_2$ vergessen.'),
      o(U * R1 / (R1 + rp), 'Spannung an $R_1$ statt an der Last.'),
      o(U * (R2 + RL) / (R1 + R2 + RL), 'Last in Serie statt parallel gerechnet.')],
    hinweis: T`Teilerformel gilt nur f\u00fcr Serie: $U_2 = U\,\frac{R_{2}\parallel R_L}{R_1 + R_{2}\parallel R_L}$.`,
    zw: T`$R_2 \parallel R_L = ${fR(rp)}$`,
    weg: [T`$R_2 \parallel R_L = \frac{${fZ(R2)} \cdot ${fZ(RL)}}{${fZ(R2)} + ${fZ(RL)}} = ${fR(rp)}$.`, T`$U_2 = ${fV(U)} \cdot \frac{${fZ(rp)}}{${fZ(R1)} + ${fZ(rp)}} = ${fV(ok)}$.`],
    py: [`U = ${pz(U)}; R_1 = ${pz(R1)}; R_2 = ${pz(R2)}; R_L = ${pz(RL)}`, 'R_p = par(R_2, R_L)', 'erg = U*voltdiv(R_p, R_1)  # erstes Argument: wo die Spannung gesucht ist'],
    regel: 'voltdiv(R_a, R_b, ...) gibt R_a / (R_a + R_b + ...) zur\u00fcck. Das gesuchte Element kommt zuerst, und nur Elemente in Serie geh\u00f6ren hinein.',
    chk: {orakel: 'belastet', U, R1, R2, RL}, min: 2});
};
GEN.t_belastet = () => B.belastet({U: pick([10, 12, 24, 230]), R1: pick([100, 220, 470, 1000]), R2: pick([100, 330, 470, 1000]), RL: pick([100, 220, 1000, 4700])});

B.strom = ({I, R1, R2}) => {
  const ok = I * R2 / (R1 + R2);
  const o = (w, warum) => ({text: M(T`I_1 = ${fA(w)}`), wert: w, warum});
  return sc('teiler', {
    frage: T`Der Strom $I = ${fA(I)}$ teilt sich auf $R_1 = ${fR(R1)}$ und $R_2 = ${fR(R2)}$ parallel auf. Wie gross ist $I_1$ durch $R_1$?`,
    ok: o(ok, 'Stromteiler: der Gegenwiderstand steht im Z\u00e4hler.'),
    falsch: [o(I * R1 / (R1 + R2), 'Den eigenen Widerstand in den Z\u00e4hler gesetzt. Der Strom nimmt den leichteren Weg.'),
      o(I / 2, 'Gleichm\u00e4ssig aufgeteilt. Das gilt nur bei gleichen Widerst\u00e4nden.'),
      o(I * (R1 + R2) / R1, 'Kehrwert der Teilerformel: gr\u00f6sser als der Gesamtstrom ist unm\u00f6glich.')],
    hinweis: T`$I_1 = I\,\frac{G_1}{G_1 + G_2} = I\,\frac{R_2}{R_1 + R_2}$.`,
    zw: T`$\frac{R_2}{R_1 + R_2} = ${fZ(R2 / (R1 + R2))}$`,
    weg: [T`$I_1 = ${fA(I)} \cdot \frac{${fZ(R2)}}{${fZ(R1)} + ${fZ(R2)}} = ${fA(ok)}$.`],
    py: [`I = ${pz(I)}; R_1 = ${pz(R1)}; R_2 = ${pz(R2)}`, 'erg = I*currdiv(R_1, R_2)  # Strom durch das erste Argument'],
    regel: 'currdiv(R_a, R_b, ...) gibt den Anteil des Stroms durch R_a. Man \u00fcbergibt Widerst\u00e4nde, die Funktion rechnet selbst mit Leitwerten.',
    chk: {orakel: 'strom', I, R1, R2}, min: 2});
};
GEN.t_strom = () => { const R1 = pick([10, 20, 47, 100, 220]), R2 = pick([30, 68, 100, 150, 330]); return R1 === R2 ? null : B.strom({I: pick([0.5, 1, 2, 3, 5]), R1, R2}); };

B.par3 = ({R1, R2, R3}) => {
  const ok = 1 / (1 / R1 + 1 / R2 + 1 / R3);
  const o = (w, warum) => ({text: M(fR(w)), wert: w, warum});
  return sc('teiler', {
    frage: T`Drei Widerst\u00e4nde parallel: $${fR(R1)}$, $${fR(R2)}$, $${fR(R3)}$. Gesamtwiderstand?`,
    ok: o(ok, 'Leitwerte addieren, dann Kehrwert.'),
    falsch: [o(R1 + R2 + R3, 'Das ist die Serieschaltung.'), o(1 / R1 + 1 / R2 + 1 / R3, 'Das ist der Gesamtleitwert in S, Kehrwert vergessen.'),
      o(R1 * R2 * R3 / (R1 + R2 + R3), 'Produkt durch Summe gilt nur f\u00fcr zwei Widerst\u00e4nde.'), o((R1 + R2 + R3) / 3, 'Mittelwert. Parallel ist immer kleiner als der kleinste Einzelwiderstand.')],
    hinweis: 'Der Gesamtwiderstand ist kleiner als der kleinste Einzelwiderstand.',
    zw: T`$G = ${fZ(1 / R1 + 1 / R2 + 1 / R3, 4)}\,\mathrm S$`,
    weg: [T`$G = \frac{1}{${fZ(R1)}} + \frac{1}{${fZ(R2)}} + \frac{1}{${fZ(R3)}} = ${fZ(1 / ok, 4)}\,\mathrm S$, $R = ${fR(ok)}$.`],
    py: [`erg = par(${pz(R1)}, ${pz(R2)}, ${pz(R3)})`],
    regel: 'par(...) nimmt beliebig viele Widerst\u00e4nde oder Impedanzen. Ein Widerstand 0 (Kurzschluss) f\u00fchrt zu ZeroDivisionError.',
    chk: {orakel: 'par', R: [R1, R2, R3]}, min: 1});
};
GEN.t_par = () => B.par3({R1: pick([10, 20, 30, 60]), R2: pick([15, 40, 100, 120]), R3: pick([12, 50, 80, 200])});

const TEILER = [
  {f: 'Wann darf man die Spannungsteilerformel $U_2 = U\\frac{R_2}{R_1 + R_2}$ verwenden?', ok: ['Wenn durch $R_1$ und $R_2$ derselbe Strom fliesst', 'Sonst zuerst die Last mit $R_2$ parallel zusammenfassen.'],
    falsch: [['Immer, wenn zwei Widerst\u00e4nde in der Schaltung vorkommen', 'Belastet stimmt sie nicht mehr.'], ['Nur bei gleichen Widerst\u00e4nden', 'Die Formel gilt f\u00fcr beliebige Werte in Serie.'], ['Nur bei Wechselspannung', 'Sie gilt f\u00fcr Gleich- und Wechselgr\u00f6ssen, im Zeigerbereich mit Impedanzen.']],
    h: 'Gleicher Strom heisst Serie.', z: 'Last parallel zu $R_2$ \u00e4ndert alles.'},
  {f: 'Ein Widerstand $R$ liegt parallel zu einem Kurzschluss. Was gilt?', ok: ['Der Gesamtwiderstand ist null, durch $R$ fliesst nichts', 'Die ganze Strombahn l\u00e4uft \u00fcber den Kurzschluss.'],
    falsch: [['Der Gesamtwiderstand ist $R$', 'Parallel zu null bleibt null.'], ['Der Gesamtwiderstand ist $R/2$', 'Das w\u00e4re $R \\parallel R$.'], ['Es fliesst der halbe Strom durch $R$, der Rest durch den Draht', 'Der Strom nimmt vollst\u00e4ndig den widerstandslosen Weg.']],
    h: 'Leitwerte addieren: unendlich plus etwas.', z: 'In Python: par(R, 0) gibt ZeroDivisionError, also den Kurzschluss von Hand wegstreichen.'}
];
GEN.t_begriff = () => ausListe('teiler', TEILER);

// ---------- Kap. 5: Ersatzquelle, Leistungsanpassung ----------
B.thev = ({U0, Ik, RL}) => {
  const Rq = U0 / Ik, ok = U0 * RL / (Rq + RL);
  const o = (w, warum) => ({text: M(T`U = ${fV(w)}`), wert: w, warum});
  return sc('quelle', {
    frage: T`Eine lineare Quelle hat die Leerlaufspannung $U_0 = ${fV(U0)}$ und den Kurzschlussstrom $I_K = ${fA(Ik)}$. Welche Klemmenspannung stellt sich mit $R_L = ${fR(RL)}$ ein?`,
    ok: o(ok, '$R_q = \\frac{U_0}{I_K}$, dann Teiler zwischen $R_q$ und $R_L$.'),
    falsch: [o(U0, 'Die Leerlaufspannung gilt nur ohne Last.'), o(U0 * Rq / (Rq + RL), 'Spannung am Innenwiderstand statt an der Last.'),
      o(Ik * RL, 'Kurzschlussstrom fliesst nur im Kurzschluss.'), o(U0 * RL / (Ik + RL), 'Strom statt Innenwiderstand in den Teiler gesetzt.')],
    hinweis: T`Ersatzquelle: $R_q = \frac{U_0}{I_K}$, danach unbelasteter Teiler $R_q$ und $R_L$.`,
    zw: T`$R_q = ${fR(Rq)}$`,
    weg: [T`$R_q = \frac{${fV(U0)}}{${fA(Ik)}} = ${fR(Rq)}$.`, T`$U = ${fV(U0)} \cdot \frac{${fZ(RL)}}{${fZ(Rq)} + ${fZ(RL)}} = ${fV(ok)}$.`],
    py: [`U_0 = ${pz(U0)}; I_K = ${pz(Ik)}; R_L = ${pz(RL)}`, 'R_q = U_0/I_K', 'U_q, R_q = nor2the(I_K, R_q)  # Kontrolle: U_q = U_0', 'erg = U_q*voltdiv(R_L, R_q)'],
    regel: 'the2nor(U_q, R_q) gibt (I_q, R_q), nor2the(I_q, R_q) gibt (U_q, R_q). Immer zwei Werte zur\u00fcck, also zwei Namen links.',
    chk: {orakel: 'thev', U0, Ik, RL}, min: 2});
};
GEN.q_thev = () => B.thev({U0: pick([5, 9, 12, 24, 48]), Ik: pick([0.5, 1, 2, 4, 6]), RL: pick([2, 5, 10, 20, 50])});

B.anpass = ({Uq, Rq, RL}) => {
  const Pav = Uq * Uq / (4 * Rq), PL = Uq * Uq * RL / (Rq + RL) ** 2;
  const o = (w, warum) => ({text: T`$P_L = ${fW(w[0])}$, $\frac{P_L}{P_{AV}} = ${pc(w[1])}$`, wert: w, warum});
  return sc('quelle', {
    frage: T`Quelle $U_q = ${fV(Uq)}$, $R_q = ${fR(Rq)}$, Last $R_L = ${fR(RL)}$. Wie gross sind die Lastleistung und ihr Anteil an der verf\u00fcgbaren Leistung?`,
    ok: o([PL, PL / Pav], '$P_L = \\frac{U_q^2 R_L}{(R_q + R_L)^2}$, $P_{AV} = \\frac{U_q^2}{4R_q}$.'),
    falsch: [o([Uq * Uq / RL, Uq * Uq / RL / Pav], 'Die ganze Quellenspannung an $R_L$ gelegt, der Innenwiderstand fehlt.'),
      o([PL, RL / Rq], 'Verh\u00e4ltnis $\\frac{R_L}{R_q}$ ist kein Leistungsverh\u00e4ltnis.'),
      o([Uq * Uq / (4 * RL), Rq / RL], '$P_{AV}$ mit $R_L$ gerechnet. Die verf\u00fcgbare Leistung h\u00e4ngt nur von der Quelle ab.'),
      o([PL, PL / (Uq * Uq / (Rq + RL))], 'Bezug auf die Gesamtleistung, nicht auf $P_{AV}$.')],
    hinweis: T`$\frac{P_L}{P_{AV}} = \frac{4}{2 + x + \frac1x}$ mit $x = \frac{R_L}{R_q}$.`,
    zw: T`$P_{AV} = ${fW(Pav)}$, $x = ${fZ(RL / Rq)}$`,
    weg: [T`$I = \frac{${fV(Uq)}}{${fZ(Rq + RL)}\,\Omega} = ${fA(Uq / (Rq + RL))}$, $P_L = I^2 R_L = ${fW(PL)}$.`, T`$P_{AV} = \frac{U_q^2}{4R_q} = ${fW(Pav)}$, Anteil $${pc(PL / Pav)}$.`],
    py: [`U_q = ${pz(Uq)}; R_q = ${pz(Rq)}; R_L = ${pz(RL)}`, 'I = U_q/ser(R_q, R_L)', 'P_L = I**2*R_L', 'P_AV = U_q**2/(4*R_q)', 'erg = [P_L, P_L/P_AV]'],
    chk: {orakel: 'anpass', Uq, Rq, RL}, min: 3, pkt: 2});
};
GEN.q_anpass = () => { const Rq = pick([2, 5, 10, 50]), x = pick([0.25, 0.5, 2, 3, 4]); return B.anpass({Uq: pick([10, 12, 24, 100]), Rq, RL: r6(Rq * x)}); };

B.eta = ({Rq, RL}) => {
  const ok = RL / (Rq + RL);
  const o = (w, warum) => ({text: M(T`\eta = ${pc(w)}`), wert: w, warum});
  return sc('quelle', {
    frage: T`Eine Quelle mit $R_q = ${fR(Rq)}$ speist $R_L = ${fR(RL)}$. Wie gross ist der Wirkungsgrad?`,
    ok: o(ok, '$\\eta = \\frac{P_L}{P_q} = \\frac{R_L}{R_q + R_L}$, gleicher Strom in beiden.'),
    falsch: [o(0.5, '50 % gilt nur bei Anpassung $R_L = R_q$.'), o(Rq / (Rq + RL), 'Anteil am Innenwiderstand, das ist der Verlust.'),
      o(4 * Rq * RL / (Rq + RL) ** 2, 'Das ist $\\frac{P_L}{P_{AV}}$, nicht der Wirkungsgrad.')],
    hinweis: 'Gleicher Strom durch $R_q$ und $R_L$: Leistungen verhalten sich wie die Widerst\u00e4nde.',
    zw: T`$\eta = \frac{R_L}{R_q + R_L}$`,
    weg: [T`$\eta = \frac{${fZ(RL)}}{${fZ(Rq)} + ${fZ(RL)}} = ${pc(ok)}$. Bei Anpassung nur 50 %, darum betreibt man Energieversorgungen weit weg von der Anpassung.`],
    py: [`R_q = ${pz(Rq)}; R_L = ${pz(RL)}`, 'erg = voltdiv(R_L, R_q)'],
    chk: {orakel: 'eta', Rq, RL}, min: 1});
};
GEN.q_eta = () => { const Rq = pick([0.1, 0.5, 1, 2, 5]), RL = pick([0.2, 1, 3, 10, 20]); return RL === Rq ? null : B.eta({Rq, RL}); };

const QUELLE = [
  {f: 'Wie bestimmt man den Innenwiderstand einer Ersatzquelle direkt am Netzwerk?', ok: ['Quellen tot setzen (U kurz, I offen), Widerstand an den Klemmen rechnen', 'Alternativ $R_q = \\frac{U_0}{I_K}$ aus Leerlauf und Kurzschluss.'],
    falsch: [['Alle Quellen offen lassen und messen', 'Spannungsquellen werden kurzgeschlossen, nicht ge\u00f6ffnet.'], ['Spannungsquellen offen, Stromquellen kurz, dann den Widerstand an den Klemmen rechnen', 'Genau umgekehrt.'], ['Als Summe aller Widerst\u00e4nde', 'Die Anordnung z\u00e4hlt, nicht die Summe.']],
    h: 'Was ist der Innenwiderstand einer idealen Spannungsquelle?', z: 'Null, also Kurzschluss.'},
  {f: 'Bei welcher Last gibt eine Quelle die gr\u00f6sste Leistung ab?', ok: ['Bei $R_L = R_q$, dann $P_L = \\frac{U_q^2}{4R_q}$', 'Der Wirkungsgrad ist dabei nur 50 %.'],
    falsch: [['Bei $R_L = 0$', 'Dann ist die Spannung an der Last null.'], ['Bei $R_L \\to \\infty$', 'Dann fliesst kein Strom.'], ['Bei $R_L = 2R_q$, dann $P_L = \\frac{U_q^2}{2R_q}$', 'Das gibt $\\frac{P_L}{P_{AV}} = \\frac{8}{9}$.']],
    h: 'Kurve $\\frac{P_L}{P_{AV}}$ \u00fcber $\\frac{R_L}{R_q}$.', z: 'Maximum 1 bei $x = 1$.'}
];
GEN.q_begriff = () => ausListe('quelle', QUELLE);

// ---------- Kap. 6 bis 8: Netzwerkanalyse ----------
B.dw = ({R12, R23, R31, wo}) => {
  const s = R12 + R23 + R31, R = {1: R12 * R31 / s, 2: R23 * R12 / s, 3: R31 * R23 / s};
  const o = (w, warum) => ({text: M(fR(w)), wert: w, warum});
  const falsch = [1, 2, 3].filter(k => k !== wo).map(k => o(R[k], `Das ist $R_${k}$ am Knoten ${k}. Am Knoten ${wo} stehen die beiden Dreieckswiderst\u00e4nde, die dort anschliessen, im Z\u00e4hler.`));
  falsch.push(o(s / 3, 'Mittelwert. Die Umwandlung braucht das Produkt der anliegenden Widerst\u00e4nde.'), o((wo === 1 ? R12 + R31 : wo === 2 ? R23 + R12 : R31 + R23) / 2, 'Halbe Summe statt Produkt durch Summe.'));
  return sc('netz', {
    frage: T`Ein Dreieck mit $R_{12} = ${fR(R12)}$, $R_{23} = ${fR(R23)}$, $R_{31} = ${fR(R31)}$ wird in einen Stern umgewandelt. Wie gross ist $R_${wo}$ am Knoten ${wo}?`,
    ok: o(R[wo], 'Produkt der zwei am Knoten anliegenden Dreieckswiderst\u00e4nde durch die Summe aller drei.'),
    falsch,
    hinweis: T`$R_1 = \frac{R_{12}R_{31}}{R_{12} + R_{23} + R_{31}}$, die anderen zyklisch.`,
    zw: T`$R_{12} + R_{23} + R_{31} = ${fR(s)}$`,
    weg: [T`Summe $${fR(s)}$. $R_1 = ${fR(R[1])}$, $R_2 = ${fR(R[2])}$, $R_3 = ${fR(R[3])}$.`],
    py: [`R_12 = ${pz(R12)}; R_23 = ${pz(R23)}; R_31 = ${pz(R31)}`, 'R_3, R_1, R_2 = deltawye(R_12, R_23, R_31)  # Reihenfolge!', `erg = R_${wo}`],
    regel: 'deltawye(R_12, R_23, R_31) gibt (R_3, R_1, R_2) zur\u00fcck: zu jedem Dreieckswiderstand den gegen\u00fcberliegenden Sternwiderstand. Wer R_1, R_2, R_3 = deltawye(...) schreibt, vertauscht alle drei.',
    chk: {orakel: 'dw', R12, R23, R31, wo}, min: 2});
};
GEN.n_dw = () => { const R12 = pick([10, 20, 30, 60]), R23 = pick([15, 40, 90]), R31 = pick([25, 50, 120]); return B.dw({R12, R23, R31, wo: pick([1, 2, 3])}); };

B.wd = ({R1, R2, R3}) => {
  const ok = R1 + R2 + R1 * R2 / R3;
  const o = (w, warum) => ({text: M(fR(w)), wert: w, warum});
  return sc('netz', {
    frage: T`Ein Stern mit $R_1 = ${fR(R1)}$, $R_2 = ${fR(R2)}$, $R_3 = ${fR(R3)}$ wird in ein Dreieck umgewandelt. Wie gross ist $R_{12}$?`,
    ok: o(ok, '$R_{12} = R_1 + R_2 + \\frac{R_1R_2}{R_3}$.'),
    falsch: [o(R1 + R2, 'Nur der Weg \u00fcber den Sternpunkt, der dritte Ast fehlt.'), o(R1 * R2 / R3, 'Der Summand $R_1 + R_2$ fehlt.'),
      o(R2 + R3 + R2 * R3 / R1, 'Das ist $R_{23}$.'), o(R1 * R2 / (R1 + R2 + R3), 'Das ist die Dreieck-Stern-Formel.')],
    hinweis: T`$R_{12} = R_1 + R_2 + \frac{R_1 R_2}{R_3}$, gegen\u00fcberliegender Sternwiderstand im Nenner.`,
    zw: T`$\frac{R_1R_2}{R_3} = ${fR(R1 * R2 / R3)}$`,
    weg: [T`$R_{12} = ${fZ(R1)} + ${fZ(R2)} + ${fZ(R1 * R2 / R3)} = ${fR(ok)}$.`],
    py: [`R_1 = ${pz(R1)}; R_2 = ${pz(R2)}; R_3 = ${pz(R3)}`, 'R_23, R_31, R_12 = wyedelta(R_1, R_2, R_3)  # Reihenfolge!', 'erg = R_12'],
    regel: 'wyedelta(R_1, R_2, R_3) gibt (R_23, R_31, R_12) zur\u00fcck, wieder der gegen\u00fcberliegende Widerstand zuerst.',
    chk: {orakel: 'wd', R1, R2, R3}, min: 2});
};
GEN.n_wd = () => B.wd({R1: pick([5, 10, 20, 30]), R2: pick([10, 15, 40]), R3: pick([5, 20, 25, 60])});

B.ueber = ({U1, U2, R1, R2, R3}) => {
  const Uk = (U1 / R1 + U2 / R2) / (1 / R1 + 1 / R2 + 1 / R3), ok = Uk / R3;
  const o = (w, warum) => ({text: M(T`I_3 = ${fA(w)}`), wert: w, warum});
  const a = U1 * (R2 * R3 / (R2 + R3)) / (R1 + R2 * R3 / (R2 + R3)) / R3;
  return sc('netz', {
    fig: T`Zwei Quellen speisen einen gemeinsamen Knoten K: links $U_1 = ${fV(U1)}$ \u00fcber $R_1 = ${fR(R1)}$, rechts $U_2 = ${fV(U2)}$ \u00fcber $R_2 = ${fR(R2)}$. Von K nach Masse liegt $R_3 = ${fR(R3)}$. Beide Quellen haben Plus oben.`,
    frage: T`Wie gross ist der Strom $I_3$ durch $R_3$ (von K nach Masse)?`,
    ok: o(ok, '\u00dcberlagerung oder Knotenpotential geben dasselbe.'),
    falsch: [o(a, 'Nur der Beitrag von $U_1$. Bei der \u00dcberlagerung kommen alle Teilergebnisse dazu.'),
      o(U1 / (R1 + R3) + U2 / (R2 + R3), 'Teilstr\u00f6me ohne Parallelschaltung des anderen Asts gerechnet.'),
      o((U1 / R1 - U2 / R2) / (1 / R1 + 1 / R2 + 1 / R3) / R3, 'Vorzeichen von $U_2$ falsch, beide dr\u00fccken Strom in den Knoten.'),
      o((U1 + U2) / (R1 + R2 + R3), 'Alles in eine Masche gelegt.')],
    hinweis: T`Knotenpotential: $U_K = \frac{\frac{U_1}{R_1} + \frac{U_2}{R_2}}{\frac1{R_1} + \frac1{R_2} + \frac1{R_3}}$.`,
    zw: T`$U_K = ${fV(Uk)}$`,
    weg: [T`$U_K = \frac{${fZ(U1 / R1, 4)} + ${fZ(U2 / R2, 4)}}{${fZ(1 / R1 + 1 / R2 + 1 / R3, 4)}}\,\mathrm V = ${fV(Uk)}$.`, T`$I_3 = \frac{U_K}{R_3} = ${fA(ok)}$.`],
    py: [`U_1 = ${pz(U1)}; U_2 = ${pz(U2)}; R_1 = ${pz(R1)}; R_2 = ${pz(R2)}; R_3 = ${pz(R3)}`, '# \u00dcberlagerung: je eine Quelle, die andere kurzgeschlossen', 'U_a = U_1*voltdiv(par(R_2, R_3), R_1)', 'U_b = U_2*voltdiv(par(R_1, R_3), R_2)', 'erg = (U_a + U_b)/R_3'],
    regel: '\u00dcberlagerung mit aet: pro Quelle ein Teiler mit par(...) f\u00fcr den Rest. Tote Spannungsquelle heisst Kurzschluss, also f\u00e4llt ihr Widerstand nicht weg, nur die Quelle.',
    chk: {orakel: 'ueber', U1, U2, R1, R2, R3}, min: 3, pkt: 2});
};
GEN.n_ueber = () => B.ueber({U1: pick([10, 12, 24]), U2: pick([5, 6, 9, 15]), R1: pick([2, 4, 10]), R2: pick([3, 5, 6, 20]), R3: pick([4, 8, 12, 30])});

const NETZ = [
  {f: 'Was setzt man bei der \u00dcberlagerung f\u00fcr die gerade nicht betrachteten Quellen ein?', ok: ['Spannungsquellen kurz, Stromquellen offen', 'Ihre Innenwiderst\u00e4nde bleiben im Netzwerk.'],
    falsch: [['Alle Quellen durch Unterbruch', 'Spannungsquellen werden kurzgeschlossen.'], ['Alle Quellen durch Kurzschluss', 'Stromquellen werden ge\u00f6ffnet.'], ['Man l\u00e4sst sie stehen und halbiert ihren Wert', 'Jede Quelle wirkt genau einmal.']],
    h: 'Eine Spannungsquelle mit 0 V ist...', z: '...ein Kurzschluss.'},
  {f: 'Was pr\u00fcft man an der Knotenleitwertmatrix (UAM)?', ok: ['Symmetrisch, Diagonale positiv, Koppelleitwerte negativ', 'Folie Knotenpotentialverfahren, Schritt 5: Kontrolle.'],
    falsch: [['Dass die Determinante null ist', 'Dann w\u00e4re das System nicht l\u00f6sbar.'], ['Dass alle Eintr\u00e4ge positiv sind', 'Die Koppelleitwerte sind negativ.'], ['Dass jede Zeile die Summe null hat und die Matrix singul\u00e4r ist', 'Das gilt nur vor dem Streichen des Bezugsknotens.']],
    h: 'Wie sieht $G_{12}$ im Vergleich zu $G_{21}$ aus?', z: 'Gleich, also symmetrisch.'},
  {f: 'Dualit\u00e4t: Welches Paar ist dual?', ok: ['U und I, R und G, Serie und Parallel, Masche und Knoten', 'Aus einer Formel wird durch Tausch die duale Formel.'],
    falsch: [['Spannung und Leistung', 'Dual zur Spannung ist der Strom.'], ['Widerstand und Kapazit\u00e4t, Spannung und Leistung, Serie und Masche', 'Dual zum Widerstand ist der Leitwert, dual zur Induktivit\u00e4t die Kapazit\u00e4t.'], ['Serie und Serie', 'Serie ist dual zu Parallel.']],
    h: 'Spannungsteiler und Stromteiler sind dual.', z: 'U zu I, R zu G.'}
];
GEN.n_begriff = () => ausListe('netz', NETZ);

// ---------- Kap. 9 und 10: Spule und Kondensator im Zeitbereich ----------
B.spule = ({L, di, dt}) => {
  const ok = L * di / dt;
  const o = (w, warum) => ({text: M(T`u_L = ${fV(w)}`), wert: w, warum});
  return sc('zeit', {
    frage: T`Der Strom in einer Spule $L = ${fH(L)}$ steigt linear in $${fT(dt)}$ um $${fA(di)}$. Wie gross ist die Spannung an der Spule w\u00e4hrend dieser Zeit?`,
    ok: o(ok, '$u_L = L\\frac{di}{dt}$, bei linearer \u00c4nderung konstant.'),
    falsch: [o(L * di * dt, 'Mit $dt$ multipliziert statt geteilt.'), o(di / (L * dt), 'Formel umgekehrt.'), o(L * di, 'Die Zeit vergessen, Einheit Vs ist keine Spannung.')],
    hinweis: T`$u_L = L\,\frac{\Delta i}{\Delta t}$.`,
    zw: T`$\frac{\Delta i}{\Delta t} = ${fZ(di / dt)}\,\frac{\mathrm A}{\mathrm s}$`,
    weg: [T`$u_L = ${fH(L)} \cdot \frac{${fA(di)}}{${fT(dt)}} = ${fV(ok)}$.`],
    py: [`L = ${pz(L)}; di = ${pz(di)}; dt = ${pz(dt)}`, 'erg = L*di/dt'],
    chk: {orakel: 'spule', L, di, dt}, min: 1});
};
GEN.z_spule = () => B.spule({L: pick([1e-3, 2.2e-3, 10e-3, 0.1, 0.5]), di: pick([0.1, 0.5, 1, 2, 5]), dt: pick([1e-6, 10e-6, 1e-3, 5e-3, 0.1])});

B.kond = ({C, du, dt}) => {
  const ok = C * du / dt;
  const o = (w, warum) => ({text: M(T`i_C = ${fA(w)}`), wert: w, warum});
  return sc('zeit', {
    frage: T`Die Spannung an einem Kondensator $C = ${fC(C)}$ steigt linear in $${fT(dt)}$ um $${fV(du)}$. Welcher Strom fliesst?`,
    ok: o(ok, '$i_C = C\\frac{du}{dt}$.'),
    falsch: [o(C * du, 'Das ist die Ladungs\u00e4nderung in As.'), o(du / (C * dt), 'Formel umgekehrt.'), o(C * du * dt, 'Mit $dt$ multipliziert.')],
    hinweis: T`$i_C = C\,\frac{\Delta u}{\Delta t}$, dual zur Spule.`,
    zw: T`$\Delta Q = C\,\Delta u = ${fZ(C * du)}\,\mathrm{As}$`,
    weg: [T`$i_C = ${fC(C)} \cdot \frac{${fV(du)}}{${fT(dt)}} = ${fA(ok)}$.`],
    py: [`C = ${pz(C)}; du = ${pz(du)}; dt = ${pz(dt)}`, 'erg = C*du/dt'],
    chk: {orakel: 'kond', C, du, dt}, min: 1});
};
GEN.z_kond = () => B.kond({C: pick([1e-9, 100e-9, 1e-6, 10e-6, 470e-6]), du: pick([1, 5, 10, 50, 100]), dt: pick([1e-6, 100e-6, 1e-3, 10e-3])});

B.energie = ({art, w1, w2}) => {
  const ok = 0.5 * w1 * w2 * w2;
  const s = art === 'L' ? {n: 'Spule', a: T`L = ${fH(w1)}`, b: T`I = ${fA(w2)}`, f: T`W = \frac12 L I^2`} : {n: 'Kondensator', a: T`C = ${fC(w1)}`, b: T`U = ${fV(w2)}`, f: T`W = \frac12 C U^2`};
  const o = (w, warum) => ({text: M(fJ(w)), wert: w, warum});
  return sc('zeit', {
    frage: T`Wie viel Energie ist in der ${s.n} gespeichert, $${s.a}$, $${s.b}$?`,
    ok: o(ok, `$${s.f}$.`),
    falsch: [o(w1 * w2 * w2, 'Faktor $\\frac12$ vergessen.'), o(0.5 * w1 * w2, 'Nicht quadriert.'), o(0.5 * w1 * w1 * w2, 'Falsche Gr\u00f6sse quadriert.')],
    hinweis: `$${s.f}$, Momentanwert einsetzen.`,
    zw: T`$${fZ(w2)}^2 = ${fZ(w2 * w2)}$`,
    weg: [T`$W = \frac12 \cdot ${fZ(w1)} \cdot ${fZ(w2 * w2)} = ${fJ(ok)}$.`],
    py: [`${art === 'L' ? 'L' : 'C'} = ${pz(w1)}; ${art === 'L' ? 'I' : 'U'} = ${pz(w2)}`, `erg = 0.5*${art === 'L' ? 'L*I**2' : 'C*U**2'}`],
    chk: {orakel: 'energie', w1, w2}, min: 1});
};
GEN.z_energie = () => (zufall() < 0.5 ? B.energie({art: 'L', w1: pick([1e-3, 10e-3, 0.1, 0.5]), w2: pick([0.5, 2, 3, 10])}) : B.energie({art: 'C', w1: pick([1e-6, 47e-6, 470e-6, 1e-3]), w2: pick([5, 12, 48, 400])}));

const ZEIT = [
  {f: 'Welche Gr\u00f6sse kann an einer Spule nicht springen?', ok: ['Der Strom, sonst w\u00fcrde die Spannung unendlich', '$u_L = L\\frac{di}{dt}$, $W = \\frac12 Li^2$.'],
    falsch: [['Die Spannung', 'Die Spannung an der Spule darf springen, etwa beim Einschalten.'], ['Weder Strom noch Spannung, beide d\u00fcrfen beim Schalten springen', 'Der Strom ist stetig.'], ['Die Leistung', 'Die Leistung $u \\cdot i$ springt mit der Spannung.']],
    h: 'Energie in der Spule.', z: '$W = \\frac12 Li^2$ ist stetig.'},
  {f: 'Welche Gr\u00f6sse kann an einem Kondensator nicht springen?', ok: ['Die Spannung, die Ladung bleibt stetig', '$i_C = C\\frac{du}{dt}$.'],
    falsch: [['Der Strom, weil die Ladung sonst verloren geht', 'Der Strom springt beim Einschalten auf $\\frac{U}{R}$.'], ['Beide', 'Der Strom darf springen.'], ['Keine', 'Die Spannung ist stetig.']],
    h: 'Dual zur Spule.', z: '$W = \\frac12 Cu^2$.'}
];
GEN.z_begriff = () => ausListe('zeit', ZEIT);

// ---------- Kap. 11: Periodische Gr\u00f6ssen ----------
const WELLEN = {
  sinus: {name: 'Sinus', av: 2 / PI, eff: 1 / S2, avT: T`\frac{2\hat U}{\pi}`, effT: T`\frac{\hat U}{\sqrt2}`},
  dreieck: {name: 'Dreieck symmetrisch um null', av: 0.5, eff: 1 / S3, avT: T`\frac{\hat U}{2}`, effT: T`\frac{\hat U}{\sqrt3}`},
  rechteck: {name: T`Rechteck $\pm\hat U$`, av: 1, eff: 1, avT: T`\hat U`, effT: T`\hat U`},
  einweg: {name: 'Einweg-gleichgerichteter Sinus', av: 1 / PI, eff: 0.5, avT: T`\frac{\hat U}{\pi}`, effT: T`\frac{\hat U}{2}`}
};
B.welle = ({art, uh}) => {
  const W = WELLEN[art];
  const txt = w => T`$\overline{|u|} = ${fV(w[0])}$, $U = ${fV(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const falsch = Object.keys(WELLEN).filter(k => k !== art).map(k => o([WELLEN[k].av * uh, WELLEN[k].eff * uh], `Das sind die Werte f\u00fcr: ${WELLEN[k].name}.`));
  falsch.push(o([0, W.eff * uh], art === 'einweg' ? 'Der Gleichrichtwert ist nie null.' : 'Null ist der lineare Mittelwert. Der Gleichrichtwert mittelt den Betrag.'));
  return sc('periodisch', {frage: T`${W.name} mit Scheitelwert $\hat U = ${fV(uh)}$. Wie gross sind Gleichrichtwert (Betragsmittelwert) und Effektivwert?`,
    ok: o([W.av * uh, W.eff * uh], `${W.name}: $\\overline{|u|} = ${W.avT}$, $U = ${W.effT}$.`), falsch,
    hinweis: T`$\overline{|x|} = \frac1T\int|x|\,dt$, $X = \sqrt{\frac1T\int x^2\,dt}$.`,
    zw: T`$U = ${W.effT}$`,
    weg: [T`$\overline{|u|} = ${W.avT} = ${fV(W.av * uh)}$, $U = ${W.effT} = ${fV(W.eff * uh)}$.`, T`Formfaktor $F = ${fZ(W.eff / W.av)}$, Scheitelfaktor $${fZ(1 / W.eff)}$.`],
    chk: {orakel: 'welle', art, uh}, min: 1});
};
GEN.p_welle = () => B.welle({art: pick(Object.keys(WELLEN)), uh: pick([10, 12, 100, 325])});

B.puls = ({x1, a}) => {
  const o = (w, warum) => ({text: T`$\bar i = ${fA(w[0])}$, $I = ${fA(w[1])}$`, wert: w, warum});
  return sc('periodisch', {
    frage: T`Ein Rechteckpuls springt zwischen $0$ und $${fA(x1)}$, Tastgrad $${pc(a)}$. Mittelwert und Effektivwert?`,
    ok: o([a * x1, Math.sqrt(a) * x1], 'Mittelwert linear gewichtet, Effektivwert mit Wurzel aus dem Tastgrad.'),
    falsch: [o([a * x1, a * x1], 'Effektivwert gleich Mittelwert gilt nur f\u00fcr Gleichstrom.'), o([a * x1, x1 / S2], '$\\frac{\\hat I}{\\sqrt2}$ gilt nur f\u00fcr Sinus.'),
      o([x1 / 2, Math.sqrt(a) * x1], 'Tastgrad beim Mittelwert vergessen.'), o([a * x1, a * x1 * x1], 'Wurzel vergessen, das ist $I^2$.')],
    hinweis: T`$I^2 = \frac{t_{ein}}{T}\,\hat I^2$.`,
    zw: T`$\sqrt{${fZ(a)}} = ${fZ(Math.sqrt(a))}$`,
    weg: [T`$\bar i = ${fZ(a)} \cdot ${fA(x1)} = ${fA(a * x1)}$, $I = \sqrt{${fZ(a)}} \cdot ${fA(x1)} = ${fA(Math.sqrt(a) * x1)}$.`],
    py: [`I_hat = ${pz(x1)}; a = ${pz(a)}`, 'erg = [a*I_hat, sqrt(a)*I_hat]'],
    chk: {orakel: 'puls', x1, a}, min: 2});
};
GEN.p_puls = () => B.puls({x1: pick([2, 5, 10, 20]), a: pick([0.1, 0.2, 0.25, 0.4, 0.6, 0.75])});

B.dcac = ({U0, uh}) => {
  const ok = Math.sqrt(U0 * U0 + uh * uh / 2);
  const o = (w, warum) => ({text: M(T`U = ${fV(w)}`), wert: w, warum});
  return sc('periodisch', {
    frage: T`$u(t) = ${fV(U0)} + ${fV(uh)}\cdot\cos(\omega t)$. Effektivwert?`,
    ok: o(ok, 'Gleichanteil und Effektivwert des Wechselanteils quadratisch addieren.'),
    falsch: [o(U0 + uh / S2, 'Linear addiert.'), o(Math.sqrt(U0 * U0 + uh * uh), 'Amplitude statt Effektivwert des Wechselanteils.'), o(uh / S2, 'Gleichanteil vergessen.')],
    hinweis: T`$U = \sqrt{U_0^2 + \left(\frac{\hat U}{\sqrt2}\right)^2}$.`,
    zw: T`$U^2 = ${fZ(U0 * U0)} + ${fZ(uh * uh / 2)}$`,
    weg: [T`$U = \sqrt{${fZ(U0 * U0)} + ${fZ(uh * uh / 2)}}\,\mathrm V = ${fV(ok)}$.`],
    py: [`U_0 = ${pz(U0)}; U_hat = ${pz(uh)}`, 'erg = sqrt(U_0**2 + (U_hat/s2)**2)'],
    regel: 's2 ist in aet schon definiert: s2 = sqrt(2), s3 = sqrt(3).',
    chk: {orakel: 'dcac', U0, uh}, min: 2});
};
GEN.p_dcac = () => B.dcac({U0: pick([2, 5, 10, 12]), uh: pick([4, 6, 10, 20])});

// ---------- Kap. 12 und 13: Ein- und Ausschalten ----------
B.rcwert = ({U, R, C, k}) => {
  const tau = R * C, t = k * tau, ok = U * (1 - Math.exp(-k));
  const o = (w, warum) => ({text: M(T`u_C = ${fV(w)}`), wert: w, warum});
  return sc('trans', {
    frage: T`Ein ungeladener Kondensator $C = ${fC(C)}$ wird \u00fcber $R = ${fR(R)}$ an $U = ${fV(U)}$ geschaltet. Spannung am Kondensator nach $t = ${fT(t)}$?`,
    ok: o(ok, '$u_C = U(1 - e^{-t/\\tau})$, $\\tau = RC$.'),
    falsch: [o(U * Math.exp(-k), 'Das ist die Spannung am Widerstand oder die Entladung.'), o(U * k > U ? U * 0.5 : U * k, 'Linear angenommen. Die Ladung verl\u00e4uft exponentiell.'),
      o(U * (1 - Math.exp(-t / (R / C))), '$\\tau = \\frac RC$ ist falsch, richtig ist $\\tau = RC$.'), o(U * 0.632, '63.2 % gilt nur genau bei $t = \\tau$.')],
    hinweis: T`$\tau = RC = ${fT(tau)}$, also $\frac t\tau = ${fZ(k)}$.`,
    zw: T`$e^{-${fZ(k)}} = ${fZ(Math.exp(-k))}$`,
    weg: [T`$\tau = ${fZ(R)}\,\Omega \cdot ${fC(C)} = ${fT(tau)}$.`, T`$u_C = ${fV(U)} \cdot (1 - e^{-${fZ(k)}}) = ${fV(ok)}$.`],
    py: [`U = ${pz(U)}; R = ${pz(R)}; C = ${pz(C)}; t = ${pz(t)}`, 'tau = R*C', 'erg = U*(1 - exp(-t/tau))'],
    chk: {orakel: 'rcwert', U, R, C, t}, min: 2});
};
GEN.tr_rc = () => { const k = pick([0.5, 2, 3, 0.2, 1.5]); return B.rcwert({U: pick([5, 10, 12, 24]), R: pick([1e3, 4.7e3, 10e3, 100e3]), C: pick([1e-6, 10e-6, 100e-9, 47e-6]), k}); };

B.rczeit = ({p, tau}) => {
  const ok = -tau * Math.log(1 - p);
  const o = (w, warum) => ({text: M(fT(w)), wert: w, warum});
  return sc('trans', {
    frage: T`Ein RC-Glied mit $\tau = ${fT(tau)}$ l\u00e4dt von null auf. Nach welcher Zeit hat $u_C$ $${pc(p)}$ des Endwerts erreicht?`,
    ok: o(ok, '$t = -\\tau\\ln(1 - p)$.'),
    falsch: [o(-tau * Math.log(p), '$\\ln p$ statt $\\ln(1 - p)$: Das ist die Zeit f\u00fcr die Entladung auf $p$.'), o(p * tau, 'Linear angenommen.'), o(5 * tau, '$5\\tau$ heisst praktisch fertig (99.3 %), nicht jeder Prozentwert.')],
    hinweis: T`$p = 1 - e^{-t/\tau}$ nach $t$ aufl\u00f6sen.`,
    zw: T`$\ln(1 - ${fZ(p)}) = ${fZ(Math.log(1 - p))}$`,
    weg: [T`$t = -${fT(tau)} \cdot \ln(${fZ(1 - p)}) = ${fT(ok)}$, also $${fZ(ok / tau)}\,\tau$.`],
    py: [`tau = ${pz(tau)}; p = ${pz(p)}`, 'erg = -tau*ln(1 - p)'],
    regel: 'In aet ist ln = log = nat\u00fcrlicher Logarithmus, log10 der Zehnerlogarithmus.',
    chk: {orakel: 'rczeit', p, tau}, min: 2});
};
GEN.tr_zeit = () => B.rczeit({p: pick([0.5, 0.8, 0.9, 0.95, 0.99]), tau: pick([1e-3, 4.7e-3, 0.1, 0.47, 2])});

B.rl = ({U, R, L, k}) => {
  const tau = L / R, t = k * tau, ok = U / R * (1 - Math.exp(-k));
  const o = (w, warum) => ({text: M(T`i_L = ${fA(w)}`), wert: w, warum});
  return sc('trans', {
    frage: T`Eine Spule $L = ${fH(L)}$ in Serie mit $R = ${fR(R)}$ wird an $U = ${fV(U)}$ geschaltet. Strom nach $t = ${fT(t)}$?`,
    ok: o(ok, '$i_L = \\frac UR(1 - e^{-t/\\tau})$, $\\tau = \\frac LR$.'),
    falsch: [o(U / R * (1 - Math.exp(-t / (R * L))), '$\\tau = RL$ ist falsch, beim RL-Glied gilt $\\tau = \\frac LR$.'), o(U / R * Math.exp(-k), 'Abklingen statt Ansteigen.'), o(U / R, 'Endwert, erst nach etwa $5\\tau$ erreicht.')],
    hinweis: T`$\tau = \frac LR = ${fT(tau)}$, Endwert $\frac UR = ${fA(U / R)}$.`,
    zw: T`$\frac t\tau = ${fZ(k)}$`,
    weg: [T`$i_L = ${fA(U / R)} \cdot (1 - e^{-${fZ(k)}}) = ${fA(ok)}$.`],
    py: [`U = ${pz(U)}; R = ${pz(R)}; L = ${pz(L)}; t = ${pz(t)}`, 'tau = L/R', 'erg = U/R*(1 - exp(-t/tau))'],
    chk: {orakel: 'rl', U, R, L, t}, min: 2});
};
GEN.tr_rl = () => B.rl({U: pick([10, 12, 24]), R: pick([5, 10, 20, 100]), L: pick([10e-3, 50e-3, 0.1, 0.5]), k: pick([0.5, 1, 2, 3])});

const TRANS = [
  {f: 'Nach wie vielen Zeitkonstanten gilt ein Ladevorgang praktisch als abgeschlossen?', ok: ['Nach etwa $5\\tau$, rund 99.3 %', 'Nach $\\tau$ sind es 63.2 %.'],
    falsch: [['Nach $\\tau$', 'Dann sind erst 63.2 % erreicht.'], ['Nach $2\\tau$', 'Erst 86.5 %.'], ['Nie, darum rechnet man immer mit $t \\to \\infty$', 'Technisch gilt $5\\tau$ als fertig.']],
    h: '$1 - e^{-5}$.', z: '$e^{-5} = 0.0067$.'},
  {f: 'Welche Rolle spielt die Tangente an die Ladekurve im Zeitpunkt null?', ok: ['Sie schneidet den Endwert nach einer Zeitkonstante', 'Daran liest man $\\tau$ aus einem Oszillogramm ab.'],
    falsch: [['Sie schneidet den Endwert erst nach $5\\tau$, wenn alles abgeklungen ist', 'Nach $\\tau$.'], ['Sie ist waagrecht', 'Die Steigung ist am Anfang maximal.'], ['Sie gibt den Effektivwert', 'Mit Effektivwerten hat das nichts zu tun.']],
    h: 'Steigung am Anfang: $\\frac{U}{\\tau}$.', z: 'Endwert $U$ nach $\\tau$.'}
];
GEN.tr_begriff = () => ausListe('trans', TRANS);

// =====================================================================
// AET 2: Wechselstrom (Skript aet2, Kap. 1 bis 12). cos-Basis, Zeigerl\u00e4nge = Effektivwert.
// =====================================================================

// ---------- Kap. 1 und 2: Sinusgr\u00f6ssen und Zeiger ----------
B.zeiger = ({uh, phi, fn}) => {
  const ang = fn === 'sin' ? wink(phi - 90) : wink(phi), U = uh / S2, fnT = fn === 'sin' ? T`\sin` : T`\cos`;
  const o = (w, warum) => ({text: M(T`\underline U = ${fV(w[0])}\angle{${fZ(w[1])}^\circ}`), wert: w, warum});
  const falsch = [o([uh, ang], 'Amplitude statt Effektivwert. Im Skript ist die Zeigerl\u00e4nge der Effektivwert.')];
  if (fn === 'sin') falsch.push(o([U, wink(phi)], 'Den Sinus nicht in Cosinus umgerechnet: $\\sin x = \\cos(x - 90^\\circ)$.'), o([U, wink(phi + 90)], 'Falsche Richtung: $\\sin x = \\cos(x - 90^\\circ)$, nicht $+90^\\circ$.'));
  else falsch.push(o([U, wink(phi - 90)], 'Der Cosinus ist schon die Bezugsfunktion, keine $90^\\circ$ abziehen.'), o([U, wink(-phi)], 'Vorzeichen der Phase vertauscht.'));
  falsch.push(o([uh, wink(phi)], 'Amplitude und nicht umgerechnete Phase.'));
  return sc('sinus', {
    frage: T`$u(t) = ${fV(uh)}\cdot${fnT}(\omega t ${phi < 0 ? '-' : '+'} ${fZ(Math.abs(phi))}^\circ)$. Wie lautet der Zeiger $\underline U$?`,
    ok: o([U, ang], fn === 'sin' ? 'In cos-Form bringen, dann Effektivwert und Nullphase.' : 'Effektivwert und Nullphase der cos-Funktion.'),
    falsch,
    hinweis: T`Bezug ist der Cosinus: $x(t) = \sqrt2\,X\cos(\omega t + \varphi) \leftrightarrow \underline X = X\angle\varphi$.`,
    zw: fn === 'sin' ? T`$\sin(\omega t ${phi < 0 ? '-' : '+'} ${fZ(Math.abs(phi))}^\circ) = \cos(\omega t ${ang < 0 ? '-' : '+'} ${fZ(Math.abs(ang))}^\circ)$` : T`$U = \frac{${fZ(uh)}}{\sqrt2}\,\mathrm V$`,
    weg: [T`$U = \frac{${fV(uh)}}{\sqrt2} = ${fV(U)}$, Phase $${fG(ang)}$.`],
    py: [`u_hat = ${pz(uh)}; phi = ${pz(phi)}`, fn === 'sin' ? 'U = pold2c(u_hat/s2, phi - 90)  # sin -> cos' : 'U = pold2c(u_hat/s2, phi)', 'erg = [abs(U), phased(U)]'],
    regel: 'pold2c(r, Winkel in Grad), pol2c(r, Winkel in rad). Den Effektivwert selbst durch s2 teilen, die Bibliothek weiss nicht, ob du Amplitude oder Effektivwert meinst.',
    chk: {orakel: 'zeiger', uh, phi, fn}, min: 1});
};
GEN.s_zeiger = () => B.zeiger({uh: pick([10, 100, 141.4, 325, 566]), phi: pick([-60, -45, -30, 0, 20, 30, 45, 120]), fn: pick(['sin', 'cos'])});

B.summe = ({a1, p1, a2, p2}) => {
  const z = C.add(C.pol(a1, p1), C.pol(a2, p2)), ah = C.abs(z), ph = wink(C.arg(z));
  const o = (w, warum) => ({text: M(T`\hat u = ${fV(w[0])},\ \varphi = ${fZ(w[1])}^\circ`), wert: w, warum});
  return sc('sinus', {
    frage: T`$u_1 = ${fV(a1)}\cos(\omega t ${p1 < 0 ? '-' : '+'} ${fZ(Math.abs(p1))}^\circ)$ und $u_2 = ${fV(a2)}\cos(\omega t ${p2 < 0 ? '-' : '+'} ${fZ(Math.abs(p2))}^\circ)$ liegen in Serie. Amplitude und Nullphase von $u = u_1 + u_2$?`,
    ok: o([ah, ph], 'Zeiger addieren, dann zur\u00fcck in den Zeitbereich.'),
    falsch: [o([a1 + a2, ph], 'Amplituden addiert. Das stimmt nur bei gleicher Phase.'), o([ah, (p1 + p2) / 2], 'Phasen gemittelt, das gilt nur bei gleichen Amplituden.'),
      o([a1 + a2, (p1 + p2) / 2], 'Beides linear gemittelt oder addiert.'), o([ah / S2, ph], 'Das ist der Effektivwert, gefragt ist die Amplitude.')],
    hinweis: 'Addieren in kartesischer Form, multiplizieren in Polarform.',
    zw: T`Summe kartesisch: $${fZ(z[0])} + j\,${fZ(z[1])}$`,
    weg: [T`$${fZ(a1)}\angle{${fZ(p1)}^\circ} + ${fZ(a2)}\angle{${fZ(p2)}^\circ} = ${fZ(z[0])} + j\,${fZ(z[1])} = ${fZ(ah)}\angle{${fZ(ph)}^\circ}$.`, T`$u(t) = ${fV(ah)}\cos(\omega t ${ph < 0 ? '-' : '+'} ${fZ(Math.abs(ph))}^\circ)$.`],
    py: [`U_1 = pold2c(${pz(a1)}/s2, ${pz(p1)})`, `U_2 = pold2c(${pz(a2)}/s2, ${pz(p2)})`, 'U = U_1 + U_2', 'erg = [s2*abs(U), phased(U)]'],
    chk: {orakel: 'summe', a1, p1, a2, p2}, min: 3, pkt: 2});
};
GEN.s_summe = () => { const p1 = pick([0, 30, 60, -30]), p2 = pick([90, -90, 120, -45]); return B.summe({a1: pick([5, 10, 20]), p1, a2: pick([4, 8, 15]), p2}); };

const SINUS = [
  {f: 'Was ist im Skript aet2 die L\u00e4nge eines Zeigers?', ok: ['Der Effektivwert', 'Darum steht beim Zur\u00fcckrechnen $\\hat X = \\sqrt2\\,X$.'],
    falsch: [['Die Amplitude', 'In vielen B\u00fcchern ja, im Skript aet2 nicht.'], ['Der Mittelwert', 'Der ist bei Sinusgr\u00f6ssen null.'], ['Die Kreisfrequenz', 'Die steckt nicht im Zeiger.']],
    h: 'Schau auf $u(t) = \\sqrt2\\,\\mathrm{Re}\\{\\underline U e^{j\\omega t}\\}$.', z: '$\\sqrt2$ vorne heisst: Zeiger ist Effektivwert.'},
  {f: 'Am Kondensator gilt f\u00fcr die Phasenlage:', ok: ['Der Strom eilt der Spannung um $90^\\circ$ voraus', 'An der Spule eilt die Spannung voraus.'],
    falsch: [['Die Spannung eilt dem Strom um $90^\\circ$ voraus', 'Das ist die Spule.'], ['Strom und Spannung sind in Phase', 'Das ist der Widerstand.'], ['Der Strom eilt um $180^\\circ$ voraus', 'Ideale Elemente liegen zwischen $-90^\\circ$ und $+90^\\circ$.']],
    h: '$i_C = C\\frac{du}{dt}$: Ableitung von cos ist minus sin.', z: '$-\\sin x = \\cos(x + 90^\\circ)$.'},
  {f: 'Warum verschwindet $\\omega$ im Zeiger?', ok: ['Alle drehen mit derselben Frequenz, $e^{j\\omega t}$ k\u00fcrzt sich', 'Beim Zur\u00fcckrechnen nimmt man $\\omega$ aus der Aufgabe.'],
    falsch: [['Weil $\\omega$ immer 1 ist', 'Nein, nur gemeinsam.'], ['Weil der Zeiger nur Gleichgr\u00f6ssen darstellt und keine Zeit enth\u00e4lt', 'Er stellt harmonische Gr\u00f6ssen dar.'], ['Weil man ihn in die Phase einrechnet', 'Die Phase ist die Nullphase bei $t = 0$.']],
    h: 'Festzeiger und Drehzeiger.', z: 'Drehzeiger $= \\underline X\\,e^{j\\omega t}$.'}
];
GEN.s_begriff = () => ausListe('sinus', SINUS);

// ---------- Kap. 1.2: Momentanleistung ----------
B.pmm = ({U, I, dphi}) => {
  const S = U * I, P = S * Math.cos(rad(dphi));
  const o = (w, warum) => ({text: T`$p_{max} = ${fW(w[0])}$, $p_{min} = ${fW(w[1])}$`, wert: w, warum});
  return sc('momleist', {
    frage: T`An einem Zweipol liegt $U = ${fV(U)}$ (Effektivwert), es fliesst $I = ${fA(I)}$, Phasenverschiebung $\Delta\varphi = ${fG(dphi)}$. Maximum und Minimum der Momentanleistung?`,
    ok: o([P + S, P - S], '$p(t)$ pendelt mit $2\\omega$ um $P$, Amplitude $S$.'),
    falsch: [o([S, -S], 'Ohne Mittelwert $P$: das gilt nur f\u00fcr $\\Delta\\varphi = 90^\\circ$.'), o([2 * S, 0], 'Das gilt nur f\u00fcr den Widerstand, $\\Delta\\varphi = 0$.'),
      o([2 * P + 2 * S, 2 * P - 2 * S], 'Mit Amplituden gerechnet: $\\hat U\\hat I = 2UI$.'), o([P, -P], '$P$ ist der Mittelwert, nicht die Amplitude der Schwankung.')],
    hinweis: T`$p(t) = P + S\cos(2\omega t + \varphi_u + \varphi_i)$, $P = UI\cos\Delta\varphi$.`,
    zw: T`$S = ${fVA(S)}$, $P = ${fW(P)}$`,
    weg: [T`$S = UI = ${fVA(S)}$, $P = S\cos(${fZ(dphi)}^\circ) = ${fW(P)}$.`, T`$p_{max} = P + S = ${fW(P + S)}$, $p_{min} = P - S = ${fW(P - S)}$.`],
    py: [`U = ${pz(U)}; I = ${pz(I)}; dphi = ${pz(dphi)}`, 'S = U*I', 'P = S*cos(dphi*pi/180)  # cos aus aet rechnet in rad', 'erg = [P + S, P - S]'],
    regel: 'cos, sin und exp aus aet sind die numpy-Funktionen und rechnen in Radiant. Grad selbst umrechnen.',
    chk: {orakel: 'pmm', U, I, dphi}, min: 2});
};
GEN.m_pmm = () => B.pmm({U: pick([10, 100, 230]), I: pick([0.5, 2, 5, 10]), dphi: pick([-60, -30, 30, 45, 60, 75])});

B.prueck = ({pmax, pmin}) => {
  const P = (pmax + pmin) / 2, lam = (pmax + pmin) / (pmax - pmin), Qb = Math.sqrt(-pmax * pmin);
  const o = (w, warum) => ({text: T`$P = ${fW(w[0])}$, $\cos\Delta\varphi = ${fZ(w[1])}$, $|Q| = ${fvar(w[2])}$`, wert: w, warum});
  return sc('momleist', {
    frage: T`Am Oszilloskop: Die Momentanleistung pendelt zwischen $p_{max} = ${fW(pmax)}$ und $p_{min} = ${fW(pmin)}$. Wirkleistung, Leistungsfaktor und Blindleistung?`,
    ok: o([P, lam, Qb], '$P = \\frac{p_{max} + p_{min}}{2}$, $S = \\frac{p_{max} - p_{min}}{2}$.'),
    falsch: [o([(pmax - pmin) / 2, lam, Qb], 'Das ist $S$, nicht $P$.'), o([P, P / pmax, Qb], '$\\cos\\Delta\\varphi = \\frac{P}{S}$, nicht $\\frac{P}{p_{max}}$.'),
      o([P, lam, pmax - P], 'Blindleistung ist nicht $p_{max} - P$ (das ist $S$).'), o([pmax, pmax / (pmax - pmin), -pmin], 'Maximum als Wirkleistung gelesen.')],
    hinweis: T`$p_{max} = P + S$, $p_{min} = P - S$, $|Q| = \sqrt{S^2 - P^2}$.`,
    zw: T`$S = \frac{${fZ(pmax)} - (${fZ(pmin)})}{2}\,\mathrm{VA} = ${fVA((pmax - pmin) / 2)}$`,
    weg: [T`$P = ${fW(P)}$, $S = ${fVA((pmax - pmin) / 2)}$, $\cos\Delta\varphi = ${fZ(lam)}$.`, T`$|Q| = \sqrt{-p_{max}p_{min}} = ${fvar(Qb)}$.`],
    py: [`p_max = ${pz(pmax)}; p_min = ${pz(pmin)}`, 'P = (p_max + p_min)/2; S = (p_max - p_min)/2', 'erg = [P, P/S, sqrt(S**2 - P**2)]'],
    chk: {orakel: 'prueck', pmax, pmin}, min: 2, pkt: 2});
};
GEN.m_rueck = () => { const S = pick([100, 200, 500, 1000]), lam = pick([0.2, 0.4, 0.5, 0.6, 0.8]); return B.prueck({pmax: r6(S * (1 + lam)), pmin: r6(S * (lam - 1))}); };

// ---------- Kap. 3: Impedanz und Admittanz ----------
B.rlc = ({R, L, Cc, f}) => {
  const w = 2 * PI * f, X = w * L - 1 / (w * Cc), z = [R, X];
  const o = (v, warum) => ({text: M(T`\underline Z = ${fR(v[0])}\angle{${fZ(v[1])}^\circ}`), wert: v, warum});
  const zf = [R, f * L - 1 / (f * Cc)], zs = [R, w * L + 1 / (w * Cc)];
  return sc('impedanz', {
    frage: T`Serieschaltung $R = ${fR(R)}$, $L = ${fH(L)}$, $C = ${fC(Cc)}$ bei $f = ${fHz(f)}$. Impedanz in Polarform?`,
    ok: o([C.abs(z), C.arg(z)], '$X = \\omega L - \\frac{1}{\\omega C}$.'),
    falsch: [o([C.abs(zf), C.arg(zf)], 'Mit $f$ statt $\\omega = 2\\pi f$ gerechnet.'), o([C.abs(zs), C.arg(zs)], 'Reaktanzen addiert: $X_C = -\\frac{1}{\\omega C}$ ist negativ.'),
      o([R + Math.abs(X), C.arg(z)], 'Betr\u00e4ge addiert. Real- und Imagin\u00e4rteil stehen senkrecht.'), o([C.abs(z), -C.arg(z)], 'Vorzeichen des Winkels vertauscht.')],
    hinweis: T`$\underline Z = R + j\left(\omega L - \frac{1}{\omega C}\right)$. Pr\u00e4fix-Falle: $\omega L$ und $\frac{1}{\omega C}$ zuerst einzeln ausrechnen.`,
    zw: T`$\omega L = ${fR(w * L)}$, $\frac{1}{\omega C} = ${fR(1 / (w * Cc))}$`,
    weg: [T`$\omega = ${fZ(w)}\,\mathrm{s^{-1}}$, $X = ${fZ(w * L)} - ${fZ(1 / (w * Cc))} = ${fZ(X)}\,\Omega$.`, T`$\underline Z = ${fZ(R)} + j\,(${fZ(X)})\,\Omega = ${fPol(z, fR)}$.`],
    py: [`R = ${pz(R)}; L = ${pz(L)}; C = ${pz(Cc)}; f = ${pz(f)}`, 'w = pi2*f', 'Z = ser(R, j*w*L, 1/(j*w*C))', "ausgeben(Z, 'Ohm', 'p', 'Z')", 'erg = [abs(Z), phased(Z)]'],
    regel: "ausgeben(Z, 'Ohm', 'p') zeigt Polarform in Grad, 'r' kartesisch. Ohne Angabe gibt es kartesisch mit Warnung. j ist in aet schon 1j.",
    chk: {orakel: 'rlc', R, L, C: Cc, f}, min: 3, pkt: 2});
};
GEN.i_rlc = () => B.rlc({R: pick([10, 22, 47, 100]), L: pick([10e-3, 47e-3, 0.1, 0.22]), Cc: pick([10e-6, 47e-6, 100e-6, 220e-6]), f: pick([50, 100, 200, 500])});

B.leitwert = ({R, X}) => {
  const y = C.inv([R, X]);
  const o = (v, warum) => ({text: T`$G = ${fS(v[0])}$, $B = ${fS(v[1])}$`, wert: v, warum});
  return sc('impedanz', {
    frage: T`$\underline Z = (${fZ(R)} ${X < 0 ? '-' : '+'} j\,${fZ(Math.abs(X))})\,\Omega$. Konduktanz $G$ und Suszeptanz $B$ von $\underline Y = \frac{1}{\underline Z}$?`,
    ok: o(y, 'Die ganze komplexe Zahl invertieren: konjugiert erweitern.'),
    falsch: [o([1 / R, -1 / X], 'Teile einzeln invertiert: $G \\ne \\frac1R$ und $B \\ne -\\frac1X$, sobald beide Teile da sind.'), o([1 / R, 1 / X], 'Teile einzeln invertiert und das Vorzeichen vergessen.'),
      o([y[0], -y[1]], 'Vorzeichen von $B$ vertauscht. Induktive Last hat $B < 0$.'), o([R / (R * R + X * X) * 2, y[1]], 'Nenner falsch: $R^2 + X^2$.')],
    hinweis: T`$\frac{1}{R + jX} = \frac{R - jX}{R^2 + X^2}$.`,
    zw: T`$R^2 + X^2 = ${fZ(R * R + X * X)}\,\Omega^2$`,
    weg: [T`$G = \frac{${fZ(R)}}{${fZ(R * R + X * X)}}\,\mathrm S = ${fS(y[0])}$, $B = \frac{${fZ(-X)}}{${fZ(R * R + X * X)}}\,\mathrm S = ${fS(y[1])}$.`],
    py: [`Z = ${pz(R)} + j*${pz(X)}`, 'Y = cond(Z)', 'erg = [real(Y), imag(Y)]'],
    regel: 'cond(Z) ist der Kehrwert 1/Z, auch f\u00fcr komplexe Zahlen. Mit mehreren Argumenten gibt es ein Tupel zur\u00fcck.',
    chk: {orakel: 'leitwert', R, X}, min: 2});
};
GEN.i_y = () => B.leitwert({R: pick([3, 6, 8, 10, 20]), X: pick([4, -8, 6, -10, 15, -20])});

B.rlpar = ({R, L, f}) => {
  const w = 2 * PI * f, z = C.par([R, 0], [0, w * L]);
  const o = (v, warum) => ({text: M(T`\underline Z = ${fR(v[0])}\angle{${fZ(v[1])}^\circ}`), wert: v, warum});
  const zs = [R, w * L];
  return sc('impedanz', {
    frage: T`$R = ${fR(R)}$ parallel zu $L = ${fH(L)}$ bei $f = ${fHz(f)}$. Impedanz?`,
    ok: o([C.abs(z), C.arg(z)], 'Produkt durch Summe, komplex.'),
    falsch: [o([C.abs(zs), C.arg(zs)], 'Das ist die Serieschaltung.'), o([R * w * L / (R + w * L), C.arg(z)], 'Betr\u00e4ge statt komplexer Werte in Produkt durch Summe.'),
      o([C.abs(z), 90 - C.arg(z)], 'Winkel falsch, die Parallelschaltung bleibt im 1. Quadranten mit kleinerem Winkel als die Serie.')],
    hinweis: T`$\underline Z = \frac{R \cdot j\omega L}{R + j\omega L}$, $X_L = ${fR(w * L)}$.`,
    zw: T`$\underline Y = \frac1R - j\frac{1}{\omega L} = ${fZ(1 / R, 4)} - j\,${fZ(1 / (w * L), 4)}\,\mathrm S$`,
    weg: [T`$\omega L = ${fR(w * L)}$, $\underline Z = ${fPol(z, fR)}$.`],
    py: [`R = ${pz(R)}; L = ${pz(L)}; w = pi2*${pz(f)}`, 'Z = par(R, j*w*L)', 'erg = [abs(Z), phased(Z)]'],
    chk: {orakel: 'rlpar', R, L, f}, min: 2});
};
GEN.i_rlpar = () => B.rlpar({R: pick([10, 50, 100, 220]), L: pick([10e-3, 47e-3, 0.1, 0.3]), f: pick([50, 200, 1000])});

const IMP = [
  {f: 'Welches Vorzeichen hat die Reaktanz eines Kondensators?', ok: ['Negativ: $X_C = -\\frac{1}{\\omega C}$', 'Die Suszeptanz $B_C = \\omega C$ ist positiv.'],
    falsch: [['Positiv: $X_C = \\frac{1}{\\omega C}$', 'Das ist der Betrag. Im Imagin\u00e4rteil steht ein Minus.'], ['Null, weil er keine Wirkleistung aufnimmt', 'Null ist sein Realteil.'], ['Positiv wie die Spule', 'Spule und Kondensator haben entgegengesetzte Vorzeichen.']],
    h: '$\\frac{1}{j\\omega C} = -j\\frac{1}{\\omega C}$.', z: '$\\frac1j = -j$.'},
  {f: 'Wo liegt die Impedanz eines passiven Zweipols in der komplexen Ebene?', ok: ['Rechte Halbebene, $-90^\\circ \\le \\varphi \\le 90^\\circ$', 'Ein negativer Realteil hiesse, der Zweipol gibt Wirkleistung ab.'],
    falsch: [['\u00dcberall', 'Passive Zweipole haben $\\mathrm{Re}\\{\\underline Z\\} \\ge 0$.'], ['Nur im 1. Quadranten', 'Kapazitive Lasten liegen im 4. Quadranten.'], ['Nur auf der positiven reellen Achse, sonst w\u00e4re er nicht passiv', 'Das gilt nur f\u00fcr reine Widerst\u00e4nde.']],
    h: 'Vorzeichen von $P = \\mathrm{Re}\\{\\underline Z\\}I^2$.', z: '$P \\ge 0$ f\u00fcr Verbraucher.'}
];
GEN.i_begriff = () => ausListe('impedanz', IMP);

// ---------- Kap. 4: Leistung im Frequenzbereich ----------
B.sui = ({U, pu, I, pi_}) => {
  const s = C.mul(C.pol(U, pu), C.conj(C.pol(I, pi_))), sf = C.mul(C.pol(U, pu), C.pol(I, pi_));
  const o = (v, warum) => ({text: T`$P = ${fW(v[0])}$, $Q = ${fvar(v[1])}$`, wert: v, warum});
  return sc('leistung', {
    frage: T`$\underline U = ${fV(U)}\angle{${fZ(pu)}^\circ}$, $\underline I = ${fA(I)}\angle{${fZ(pi_)}^\circ}$ (Verbraucherz\u00e4hlpfeile). Wirk- und Blindleistung?`,
    ok: o(s, '$\\underline S = \\underline U \\cdot \\underline I^*$.'),
    falsch: [o(sf, 'Ohne konjugieren: $\\underline U \\cdot \\underline I$ hat keine physikalische Bedeutung.'), o([U * I, 0], '$UI$ ist die Scheinleistung.'),
      o([s[0], -s[1]], 'Vorzeichen von $Q$ vertauscht: Spannung eilt vor heisst induktiv, $Q > 0$.'), o([2 * s[0], 2 * s[1]], 'Mit Amplituden gerechnet. Die Zeiger sind schon Effektivwerte.')],
    hinweis: T`$\Delta\varphi = \varphi_u - \varphi_i$, $P = UI\cos\Delta\varphi$, $Q = UI\sin\Delta\varphi$.`,
    zw: T`$\Delta\varphi = ${fG(pu - pi_)}$, $S = ${fVA(U * I)}$`,
    weg: [T`$\underline S = ${fZ(U * I)}\angle{${fZ(wink(pu - pi_))}^\circ}\,\mathrm{VA} = ${fKart(s, T`\mathrm{VA}`)}$.`],
    py: [`U = pold2c(${pz(U)}, ${pz(pu)})`, `I = pold2c(${pz(I)}, ${pz(pi_)})`, 'S = U*conj(I)', "ausgeben(S, 'VA', 's', 'S')", 'erg = [real(S), imag(S)]'],
    regel: 'S = U*conj(I), nie U*I. ausgeben mit Modus s schreibt (P + jQ) VA.',
    chk: {orakel: 'sui', U, pu, I, pi: pi_}, min: 2});
};
GEN.l_sui = () => B.sui({U: pick([10, 100, 230]), pu: pick([0, 30, 45, -20]), I: pick([0.5, 2, 5, 10]), pi_: pick([-60, -30, 0, 15, 60])});

B.py = ({U, R, X}) => {
  const y = C.inv([R, X]), P = y[0] * U * U, Qv = -y[1] * U * U;
  const o = (v, warum) => ({text: T`$P = ${fW(v[0])}$, $Q = ${fvar(v[1])}$`, wert: v, warum});
  return sc('leistung', {
    frage: T`An $\underline Z = (${fZ(R)} ${X < 0 ? '-' : '+'} j\,${fZ(Math.abs(X))})\,\Omega$ liegt $U = ${fV(U)}$. Wirk- und Blindleistung?`,
    ok: o([P, Qv], '$\\underline S = \\underline Y^* U^2$, also $P = G\\,U^2$, $Q = -B\\,U^2$.'),
    falsch: [o([U * U / R, U * U / X], '$P = \\frac{U^2}{R}$ gilt nicht, wenn $R$ nur der Realteil von $\\underline Z$ ist.'), o([P, -Qv], 'Minus bei $Q = -B U^2$ vergessen.'),
      o([U * U * R / Math.hypot(R, X), U * U * X / Math.hypot(R, X)], 'Durch $|Z|$ statt $|Z|^2$ geteilt.')],
    hinweis: T`$I = \frac{U}{|\underline Z|}$, dann $P = R\,I^2$ und $Q = X\,I^2$.`,
    zw: T`$I = ${fA(U / Math.hypot(R, X))}$`,
    weg: [T`$|\underline Z| = ${fR(Math.hypot(R, X))}$, $I = ${fA(U / Math.hypot(R, X))}$.`, T`$P = ${fZ(R)} \cdot I^2 = ${fW(P)}$, $Q = ${fZ(X)} \cdot I^2 = ${fvar(Qv)}$.`],
    py: [`U = ${pz(U)}; Z = ${pz(R)} + j*${pz(X)}`, 'S = conj(cond(Z))*U**2', 'erg = [real(S), imag(S)]'],
    chk: {orakel: 'py', U, R, X}, min: 2});
};
GEN.l_py = () => B.py({U: pick([12, 100, 230]), R: pick([3, 8, 10, 20, 40]), X: pick([4, 6, -15, 30, -30])});

B.komp = ({P, l1, l2, U, f}) => {
  const Qc = P * (Math.tan(Math.acos(l1)) - Math.tan(Math.acos(l2))), w = 2 * PI * f, ok = Qc / (w * U * U);
  const o = (v, warum) => ({text: M(T`C = ${fC(v)}`), wert: v, warum});
  return sc('leistung', {
    frage: T`Eine induktive Last nimmt $P = ${fW(P)}$ bei $\cos\varphi_1 = ${fZ(l1)}$ auf, $U = ${fV(U)}$, $f = ${fHz(f)}$. Welcher Kondensator parallel verbessert auf $\cos\varphi_2 = ${fZ(l2)}$ (induktiv)?`,
    ok: o(ok, '$Q_C = P(\\tan\\varphi_1 - \\tan\\varphi_2)$, $C = \\frac{Q_C}{\\omega U^2}$.'),
    falsch: [o(Qc / (f * U * U), 'Mit $f$ statt $\\omega$.'), o(P * Math.tan(Math.acos(l1)) / (w * U * U), 'Auf $\\cos\\varphi = 1$ kompensiert, das ist zu viel.'),
      o(P * (1 / l1 - 1 / l2) / (w * U * U), 'Scheinleistungen statt Blindleistungen subtrahiert.')],
    hinweis: 'Die Wirkleistung bleibt gleich, nur $Q$ wird kleiner.',
    zw: T`$Q_C = ${fvar(Qc)}$`,
    weg: [T`$\tan\varphi_1 = ${fZ(Math.tan(Math.acos(l1)))}$, $\tan\varphi_2 = ${fZ(Math.tan(Math.acos(l2)))}$, $Q_C = ${fvar(Qc)}$.`, T`$C = \frac{${fZ(Qc)}}{${fZ(w)} \cdot ${fZ(U)}^2}\,\mathrm F = ${fC(ok)}$.`],
    py: [`P = ${pz(P)}; U = ${pz(U)}; w = pi2*${pz(f)}`, `Q_C = P*(np.tan(np.arccos(${pz(l1)})) - np.tan(np.arccos(${pz(l2)})))`, 'erg = Q_C/(w*U**2)'],
    regel: 'tan und arccos sind nicht in aet, daf\u00fcr import numpy as np. Mit from aet import * ist np nicht automatisch da.',
    chk: {orakel: 'komp', P, l1, l2, U, f}, min: 3, pkt: 2});
};
GEN.l_komp = () => B.komp({P: pick([1000, 2000, 5000, 10000]), l1: pick([0.6, 0.7, 0.75]), l2: pick([0.9, 0.95]), U: 230, f: 50});

B.ers = ({P, Qv, I, f}) => {
  const z = [P / (I * I), Qv / (I * I)], y = C.inv(z), w = 2 * PI * f, Rp = 1 / y[0], Lp = 1 / (w * -y[1]);
  const o = (v, warum) => ({text: T`$R_p = ${fR(v[0])}$, $L_p = ${fH(v[1])}$`, wert: v, warum});
  return sc('leistung', {
    frage: T`Ein Netzwerk nimmt $\underline S = (${fZ(P)} + j\,${fZ(Qv)})\,\mathrm{VA}$ auf, dabei fliesst $I = ${fA(I)}$. Elemente der Parallel-Ersatzschaltung bei $${fHz(f)}$?`,
    ok: o([Rp, Lp], '$\\underline Z = \\frac{\\underline S}{I^2}$, invertieren, dann $R_p = \\frac1G$, $L_p = \\frac{1}{\\omega|B|}$.'),
    falsch: [o([z[0], z[1] / w], 'Das ist die Serie-Ersatzschaltung.'), o([1 / z[0], 1 / (w * (1 / z[1]))], 'Real- und Imagin\u00e4rteil einzeln invertiert.'),
      o([Rp, Lp * w / f], 'Mit $f$ statt $\\omega$.')],
    hinweis: 'Serie: aus $\\underline Z$ ablesen. Parallel: aus $\\underline Y$ ablesen.',
    zw: T`$\underline Z = (${fZ(z[0])} + j\,${fZ(z[1])})\,\Omega$`,
    weg: [T`$\underline Y = ${fZ(y[0], 4)} - j\,${fZ(-y[1], 4)}\,\mathrm S$.`, T`$R_p = ${fR(Rp)}$, $L_p = ${fH(Lp)}$.`],
    py: [`S = ${pz(P)} + j*${pz(Qv)}; I = ${pz(I)}; w = pi2*${pz(f)}`, 'Z = S/I**2', 'Y = cond(Z)', 'erg = [1/real(Y), 1/(w*(-imag(Y)))]'],
    chk: {orakel: 'ers', P, Q: Qv, I, f}, min: 3, pkt: 2});
};
GEN.l_ers = () => B.ers({P: pick([10, 20, 50, 100]), Qv: pick([20, 30, 40, 80]), I: pick([0.5, 0.8, 1, 2]), f: 50});

const LEIST = [
  {f: 'Was zeigt ein Wattmeter an?', ok: ['Die Wirkleistung $P = \\mathrm{Re}\\{\\underline U\\underline I^*\\}$', 'Bei $\\Delta\\varphi = 90^\\circ$ zeigt es null, obwohl Strom fliesst.'],
    falsch: [['Die Scheinleistung $S = UI$ in VA', 'Das w\u00e4re Volt- mal Amperemeter.'], ['Die Blindleistung', 'Daf\u00fcr braucht es eine 90\u00b0-Schaltung.'], ['Den Betrag von $\\underline U\\underline I$', 'Ohne konjugieren ist das bedeutungslos.']],
    h: 'Kap. 9.', z: 'Mittelwert der Momentanleistung.'},
  {f: 'Eine Last hat $Q < 0$. Was bedeutet das?', ok: ['Kapazitiv, der Strom eilt vor', 'Induktiv: $Q > 0$.'],
    falsch: [['Sie gibt Wirkleistung an das Netz ab', 'Das w\u00e4re $P < 0$.'], ['Sie ist induktiv', 'Induktiv ist $Q > 0$.'], ['Sie ist rein ohmsch', 'Dann w\u00e4re $Q = 0$.']],
    h: '$Q = UI\\sin\\Delta\\varphi$.', z: '$\\Delta\\varphi < 0$.'}
];
GEN.l_begriff = () => ausListe('leistung', LEIST);

// ---------- Kap. 5 bis 7: \u00dcbertragungsfunktion, Ortskurve, Bode ----------
B.tp = ({R, Cc, f}) => {
  const w = 2 * PI * f, x = w * R * Cc, db = -10 * Math.log10(1 + x * x), ph = -deg(Math.atan(x));
  const o = (v, warum) => ({text: T`$|\underline H| = ${fZ(v[0])}\,\mathrm{dB}$, $\varphi = ${fG(v[1])}$`, wert: v, warum});
  const xf = f * R * Cc;
  return sc('uef', {
    frage: T`RC-Tiefpass $R = ${fR(R)}$, $C = ${fC(Cc)}$, unbelastet. Betrag in dB und Phase von $\underline H = \frac{\underline U_2}{\underline U_1}$ bei $f = ${fHz(f)}$?`,
    ok: o([db, ph], '$\\underline H = \\frac{1}{1 + j\\omega RC}$.'),
    falsch: [o([-10 * Math.log10(1 + xf * xf), -deg(Math.atan(xf))], 'Mit $f$ statt $\\omega$.'), o([-5 * Math.log10(1 + x * x), ph], '$10\\log$ f\u00fcr ein Spannungsverh\u00e4ltnis: richtig ist $20\\log|\\underline H|$.'),
      o([db, -ph], 'Phase positiv: Der Tiefpass dreht nach $-90^\\circ$.'), o([20 * Math.log10(1 / (1 + x)), ph], 'Betrag falsch: $|1 + jx| = \\sqrt{1 + x^2}$, nicht $1 + x$.')],
    hinweis: T`$|\underline H|_{dB} = -10\log(1 + (\omega RC)^2)$, $\varphi = -\arctan(\omega RC)$.`,
    zw: T`$\omega RC = ${fZ(x)}$`,
    weg: [T`$\omega RC = ${fZ(x)}$, $|\underline H| = ${fZ(1 / Math.sqrt(1 + x * x))} = ${fZ(db)}\,\mathrm{dB}$, $\varphi = ${fG(ph)}$.`],
    py: [`R = ${pz(R)}; C = ${pz(Cc)}; w = pi2*${pz(f)}`, 'H = cond(1 + j*w*R*C)', 'erg = [num2dB(abs(H)), phased(H)]'],
    regel: 'num2dB(x) rechnet 20*log10(x): richtig f\u00fcr Spannungs- und Stromverh\u00e4ltnisse, f\u00fcr Leistungsverh\u00e4ltnisse 10*log10 von Hand.',
    chk: {orakel: 'tp', R, C: Cc, f}, min: 2});
};
GEN.u_tp = () => B.tp({R: pick([1e3, 4.7e3, 10e3]), Cc: pick([10e-9, 100e-9, 1e-6]), f: pick([50, 100, 500, 1000, 5000])});

B.fg = ({R, Cc}) => {
  const ok = 1 / (2 * PI * R * Cc);
  const o = (v, warum) => ({text: M(T`f_g = ${fHz(v)}`), wert: v, warum});
  return sc('uef', {
    frage: T`Grenzfrequenz eines RC-Glieds mit $R = ${fR(R)}$, $C = ${fC(Cc)}$?`,
    ok: o(ok, '$\\omega_g = \\frac1{RC}$, $f_g = \\frac{\\omega_g}{2\\pi}$.'),
    falsch: [o(1 / (R * Cc), 'Das ist $\\omega_g$ in $\\mathrm{s^{-1}}$, nicht $f_g$ in Hz.'), o(2 * PI * R * Cc, 'Kehrwert vergessen.'), o(1 / (2 * PI * Math.sqrt(R * Cc)), 'Wurzel geh\u00f6rt zum Schwingkreis $\\frac1{\\sqrt{LC}}$.')],
    hinweis: 'Bei $f_g$: $-3\\,\\mathrm{dB}$ und $-45^\\circ$.',
    zw: T`$\tau = RC = ${fT(R * Cc)}$`,
    weg: [T`$f_g = \frac{1}{2\pi \cdot ${fT(R * Cc)}} = ${fHz(ok)}$.`],
    py: [`R = ${pz(R)}; C = ${pz(Cc)}`, 'erg = 1/(pi2*R*C)'],
    chk: {orakel: 'fg', R, C: Cc}, min: 1});
};
GEN.u_fg = () => B.fg({R: pick([100, 1e3, 2.2e3, 10e3, 47e3]), Cc: pick([1e-9, 10e-9, 100e-9, 1e-6])});

B.db = ({x, art}) => {
  const ok = art === 'U' ? 20 * Math.log10(x) : 10 * Math.log10(x);
  const o = (v, warum) => ({text: M(T`${fZ(v)}\,\mathrm{dB}`), wert: v, warum});
  return sc('uef', {
    frage: art === 'U' ? T`Ein Verst\u00e4rker hat das Spannungsverh\u00e4ltnis $\frac{U_2}{U_1} = ${fZ(x)}$. Wie viel dB?` : T`Ein Verst\u00e4rker hat das Leistungsverh\u00e4ltnis $\frac{P_2}{P_1} = ${fZ(x)}$. Wie viel dB?`,
    ok: o(ok, art === 'U' ? 'Spannung: $20\\log$.' : 'Leistung: $10\\log$.'),
    falsch: [o(art === 'U' ? 10 * Math.log10(x) : 20 * Math.log10(x), art === 'U' ? '$10\\log$ gilt f\u00fcr Leistungen.' : '$20\\log$ gilt f\u00fcr Spannungen und Str\u00f6me. num2dB(x) rechnet 20 log, hier also falsch.'),
      o(Math.log10(x), 'Faktor vergessen.'), o(20 * Math.log(x), 'Nat\u00fcrlicher statt Zehnerlogarithmus.')],
    hinweis: T`$P \propto U^2$, darum $20\log\frac{U_2}{U_1} = 10\log\frac{P_2}{P_1}$.`,
    zw: T`$\log_{10}(${fZ(x)}) = ${fZ(Math.log10(x))}$`,
    weg: [T`$${art === 'U' ? 20 : 10}\cdot\log_{10}(${fZ(x)}) = ${fZ(ok)}\,\mathrm{dB}$.`],
    py: [`x = ${pz(x)}`, art === 'U' ? 'erg = num2dB(x)  # 20*log10' : 'erg = 10*log10(x)  # num2dB w\u00e4re hier falsch'],
    regel: 'num2dB und dB2num arbeiten mit 20 log, also f\u00fcr Spannungs- und Stromverh\u00e4ltnisse.',
    chk: {orakel: 'db', x, art}, min: 1});
};
GEN.u_db = () => B.db({x: pick([0.1, 0.5, 0.707, 2, 4, 10, 50, 1000]), art: pick(['U', 'P'])});

const UEF = [
  {f: 'Was ergibt die Inversion einer Geraden, die nicht durch den Nullpunkt geht?', ok: ['Einen Kreis durch den Nullpunkt', 'Etwa $\\underline Z = R + j\\omega L$ (Halbgerade) gibt f\u00fcr $\\underline Y$ einen Halbkreis.'],
    falsch: [['Wieder eine Gerade', 'Nur Geraden durch den Nullpunkt bleiben Geraden.'], ['Einen Kreis nicht durch den Nullpunkt', 'Das ergibt die Inversion eines Kreises nicht durch null.'], ['Einen Punkt', 'Die Inversion ist umkehrbar, aus einer Kurve wird eine Kurve.']],
    h: 'Kreisverwandtschaft der Inversion.', z: 'Gerade nicht durch 0 und Kreis durch 0 geh\u00f6ren zusammen.'},
  {f: 'Wie steil f\u00e4llt der Betrag eines Tiefpasses 1. Ordnung weit \u00fcber der Grenzfrequenz?', ok: ['Mit $-20\\,\\mathrm{dB}$ pro Dekade', 'Die Phase geht gegen $-90^\\circ$.'],
    falsch: [['Mit $-6\\,\\mathrm{dB}$ pro Dekade', '$-6\\,\\mathrm{dB}$ sind pro Oktave.'], ['Mit $-40\\,\\mathrm{dB}$ pro Dekade', 'Das ist 2. Ordnung.'], ['Mit $-3\\,\\mathrm{dB}$ pro Dekade', '$-3\\,\\mathrm{dB}$ gilt nur genau bei $f_g$.']],
    h: '$|\\underline H| \\approx \\frac{1}{\\omega RC}$.', z: 'Faktor 10 in $f$ gibt Faktor 10 in $|H|$.'},
  {f: 'Wie lautet die \u00dcbertragungsfunktion eines unbelasteten Spannungsteilers $\\underline Z_1$ (oben), $\\underline Z_2$ (unten)?', ok: ['$\\underline H = \\frac{\\underline U_2}{\\underline U_1} = \\frac{\\underline Z_2}{\\underline Z_1 + \\underline Z_2}$', 'Wirkung durch Ursache, die Quelle im Nenner.'],
    falsch: [['$\\frac{\\underline Z_1}{\\underline Z_1 + \\underline Z_2}$ wie beim Teiler oben', 'Das ist der Anteil an $\\underline Z_1$.'], ['$\\frac{\\underline Z_1 + \\underline Z_2}{\\underline Z_2}$', 'Kehrwert: Ursache durch Wirkung.'], ['$\\frac{\\underline Z_2}{\\underline Z_1}$', 'Nur das Verh\u00e4ltnis der Impedanzen.']],
    h: 'In Python: voltdiv(Z_2, Z_1).', z: 'Erstes Argument: wo die Spannung abgegriffen wird.'}
];
GEN.u_begriff = () => ausListe('uef', UEF);

// ---------- Kap. 8 und 9: Drehstrom, Leistungsmessung ----------
B.stern = ({U, R, X}) => {
  const Z = Math.hypot(R, X), I = U / Z, P = 3 * I * I * R;
  const o = (v, warum) => ({text: T`$I = ${fA(v[0])}$, $P = ${fW(v[1])}$`, wert: v, warum});
  return sc('dreh', {
    frage: T`Symmetrische Sternlast mit Neutralleiter, je Strang $\underline Z = (${fZ(R)} ${X < 0 ? '-' : '+'} j\,${fZ(Math.abs(X))})\,\Omega$, am Netz $${fV(U)}$ / $${fV(U * S3)}$. Leiterstrom und gesamte Wirkleistung?`,
    ok: o([I, P], 'Jeder Strang liegt an der Phasenspannung $U$.'),
    falsch: [o([U * S3 / Z, 3 * (U * S3 / Z) ** 2 * R], 'Verkettete Spannung an den Strang gelegt. Beim Stern liegt die Phasenspannung an.'),
      o([I, 3 * U * I], 'Scheinleistung statt Wirkleistung.'), o([I, I * I * R], 'Nur ein Strang.'), o([I * S3, P], '$\\sqrt3$ beim Strom gilt f\u00fcr das Dreieck.')],
    hinweis: T`Stern: $I_{Leiter} = I_{Strang} = \frac{U}{|\underline Z|}$, $P = 3RI^2$.`,
    zw: T`$|\underline Z| = ${fR(Z)}$`,
    weg: [T`$I = \frac{${fV(U)}}{${fR(Z)}} = ${fA(I)}$, $P = 3 \cdot ${fZ(R)} \cdot ${fZ(I)}^2\,\mathrm W = ${fW(P)}$.`],
    py: [`U = ${pz(U)}; Z = ${pz(R)} + j*${pz(X)}`, 'I = U/abs(Z)', 'S = 3*Z*I**2', 'erg = [I, real(S)]'],
    chk: {orakel: 'stern', U, R, X}, min: 2});
};
GEN.d_stern = () => B.stern({U: 230, R: pick([10, 20, 30, 46]), X: pick([10, 15, -20, 40])});

B.dreieck = ({U, R, X}) => {
  const Uv = U * S3, Z = Math.hypot(R, X), Is = Uv / Z, P = 3 * Is * Is * R;
  const o = (v, warum) => ({text: T`$I_{Leiter} = ${fA(v[0])}$, $P = ${fW(v[1])}$`, wert: v, warum});
  return sc('dreh', {
    frage: T`Symmetrische Dreieckslast, je Strang $\underline Z = (${fZ(R)} ${X < 0 ? '-' : '+'} j\,${fZ(Math.abs(X))})\,\Omega$, am Netz $${fV(U)}$ / $${fV(Uv)}$. Leiterstrom und Wirkleistung?`,
    ok: o([Is * S3, P], 'Strang an der verketteten Spannung, Leiterstrom $\\sqrt3$ mal Strangstrom.'),
    falsch: [o([Is, P], 'Das ist der Strangstrom.'), o([U / Z, 3 * (U / Z) ** 2 * R], 'Phasenspannung an den Strang gelegt. Im Dreieck liegt die verkettete Spannung an.'),
      o([Is * 3, P], 'Faktor 3 statt $\\sqrt3$.'), o([Is * S3, 3 * Uv * Is], 'Scheinleistung statt Wirkleistung.')],
    hinweis: T`Dreieck: $I_{Strang} = \frac{U_{12}}{|\underline Z|}$, $I_{Leiter} = \sqrt3\,I_{Strang}$.`,
    zw: T`$I_{Strang} = ${fA(Is)}$`,
    weg: [T`$I_{Strang} = \frac{${fV(Uv)}}{${fR(Z)}} = ${fA(Is)}$, $I_{Leiter} = ${fA(Is * S3)}$.`, T`$P = 3 \cdot ${fZ(R)} \cdot ${fZ(Is)}^2\,\mathrm W = ${fW(P)}$. Dreimal so viel wie im Stern.`],
    py: [`U_12 = ${pz(Uv)}; Z = ${pz(R)} + j*${pz(X)}`, 'I_str = U_12/abs(Z)', 'erg = [s3*I_str, 3*real(Z)*I_str**2]'],
    chk: {orakel: 'dreieck', U, R, X}, min: 2});
};
GEN.d_dreieck = () => B.dreieck({U: 230, R: pick([20, 30, 40, 69]), X: pick([20, 30, -40, 60])});

B.schief = ({R1, R2, R3}) => {
  const U = 230, u = [C.pol(U, 0), C.pol(U, -120), C.pol(U, -240)], y = [1 / R1, 1 / R2, 1 / R3];
  const num = u.reduce((a, z, k) => C.add(a, [z[0] * y[k], z[1] * y[k]]), [0, 0]), sy = y[0] + y[1] + y[2];
  const umm = [-num[0] / sy, -num[1] / sy], u1 = C.add(u[0], umm), I1 = C.abs(u1) / R1;
  const o = (v, warum) => ({text: T`$U_{MM'} = ${fV(v[0])}$, $I_1 = ${fA(v[1])}$`, wert: v, warum});
  return sc('dreh', {
    frage: T`Sternlast ohne Neutralleiter an $230\,\mathrm V$ / $400\,\mathrm V$: $R_1 = ${fR(R1)}$, $R_2 = ${fR(R2)}$, $R_3 = ${fR(R3)}$. Sternpunktverschiebung und Strom in Leiter 1?`,
    ok: o([C.abs(umm), I1], 'Schl\u00fcsselformel f\u00fcr $\\underline U_{MM\'}$, dann $\\underline U_{1M\'} = \\underline U_1^M + \\underline U_{MM\'}$.'),
    falsch: [o([0, U / R1], 'Als ob der Neutralleiter da w\u00e4re. Bei Schieflast verschiebt sich der Sternpunkt.'), o([C.abs(umm), C.abs(C.sub(u[0], umm)) / R1], 'Vorzeichen von $\\underline U_{MM\'}$ falsch eingesetzt.'),
      o([C.abs(umm) * S3, I1], 'Mit $\\sqrt3$ multipliziert, das geh\u00f6rt nicht dazu.'), o([C.abs(umm), 400 / (R1 + R2)], 'Leiter 1 und 2 als Serie an 400 V: Leiter 3 fehlt.')],
    hinweis: T`$\underline U_{MM'} = -\frac{\sum \underline Y_k\underline U_k^M}{\sum \underline Y_k}$.`,
    zw: T`$\underline U_{MM'} = ${fPol(umm, fV)}$`,
    weg: [T`$\underline U_{MM'} = ${fPol(umm, fV)}$.`, T`$\underline U_{1M'} = ${fPol(u1, fV)}$, $I_1 = \frac{U_{1M'}}{R_1} = ${fA(I1)}$.`],
    py: [`R_1 = ${pz(R1)}; R_2 = ${pz(R2)}; R_3 = ${pz(R3)}`, 'U_1 = pold2c(230, 0); U_2 = pold2c(230, -120); U_3 = pold2c(230, -240)', 'Y_1, Y_2, Y_3 = cond(R_1, R_2, R_3)', 'U_MMs = -(Y_1*U_1 + Y_2*U_2 + Y_3*U_3)/ser(Y_1, Y_2, Y_3)', 'I_1 = (U_1 + U_MMs)*Y_1', 'erg = [abs(U_MMs), abs(I_1)]'],
    regel: 'cond(R_1, R_2, R_3) gibt drei Leitwerte als Tupel. ser(...) addiert beliebige Gr\u00f6ssen, also auch Leitwerte. Kontrolle: I_1 + I_2 + I_3 = 0.',
    chk: {orakel: 'schief', R1, R2, R3}, min: 4, pkt: 2});
};
GEN.d_schief = () => { const R1 = pick([10, 20, 46]), R2 = pick([23, 40, 100]), R3 = pick([15, 50, 115]); return R1 === R2 && R2 === R3 ? null : B.schief({R1, R2, R3}); };

B.verk = ({U, k}) => {
  const ang = {12: 30, 23: -90, 31: 150}[k];
  const o = (v, warum) => ({text: M(T`\underline U_{${k}} = ${fV(v[0])}\angle{${fZ(v[1])}^\circ}`), wert: v, warum});
  const fal = Object.entries({12: 30, 23: -90, 31: 150}).filter(([kk]) => +kk !== k).map(([kk, a]) => o([U * S3, a], `Das ist $\\underline U_{${kk}}$.`));
  return sc('dreh', {
    frage: T`Symmetrisches Netz, $\underline U_1^M = ${fV(U)}\angle{0^\circ}$, Phasenfolge 1, 2, 3 ($\underline U_2^M$ bei $-120^\circ$). Wie lautet $\underline U_{${k}}$?`,
    ok: o([U * S3, ang], `$\\underline U_{${k}} = \\underline U_{${String(k)[0]}}^M - \\underline U_{${String(k)[1]}}^M$.`),
    falsch: fal.concat([o([U, ang], 'Betrag: verkettet ist $\\sqrt3$ mal gr\u00f6sser.'), o([U * 2, ang], 'Faktor 2 statt $\\sqrt3$.')]),
    hinweis: 'Differenz der zwei Phasenspannungen, Zeiger von Leiter zu Leiter.',
    zw: T`$\sqrt3 \cdot ${fZ(U)} = ${fZ(U * S3)}$`,
    weg: [T`$\underline U_{12} = \sqrt3\,U\angle{30^\circ}$, $\underline U_{23} = \sqrt3\,U\angle{-90^\circ}$, $\underline U_{31} = \sqrt3\,U\angle{150^\circ}$.`],
    py: [`U = ${pz(U)}`, 'U_M = {1: pold2c(U, 0), 2: pold2c(U, -120), 3: pold2c(U, -240)}', `U_v = U_M[${String(k)[0]}] - U_M[${String(k)[1]}]`, 'erg = [abs(U_v), phased(U_v)]'],
    chk: {orakel: 'verk', U, k}, min: 1});
};
GEN.d_verk = () => B.verk({U: pick([230, 100, 400 / S3]), k: pick([12, 23, 31])});

B.aron = ({U, I, phi}) => {
  const Uv = U * S3, w1 = Uv * I * Math.cos(rad(30 + phi)), w2 = Uv * I * Math.cos(rad(30 - phi)), P = w1 + w2;
  const o = (v, warum) => ({text: T`$P = ${fW(v[0])}$`, wert: v, warum});
  return sc('dreh', {
    frage: T`Aronschaltung an einer symmetrischen Last: Wattmeter I zeigt $${fW(w1)}$, Wattmeter II $${fW(w2)}$. Gesamte Wirkleistung?`,
    ok: o([P], 'Zwei Wattmeter reichen bei drei Leitern: $P = P_{WI} + P_{WII}$.'),
    falsch: [o([3 * w1], 'Ein Wattmeter mal drei gilt nur mit Neutralleiter und symmetrischer Last an der Phasenspannung.'), o([w2 - w1], 'Differenz: die gibt die Blindleistung bis auf $\\sqrt3$.'),
      o([(w1 + w2) * S3], 'Faktor $\\sqrt3$ geh\u00f6rt nicht dazu.'), o([(w1 + w2) * 1.5], 'Die zwei Anzeigen einfach summieren, ohne Faktor.')],
    hinweis: 'Aron: $n$ Leiter brauchen $n - 1$ Wattmeter. Eine Anzeige darf negativ sein.',
    zw: T`$P_{WI} + P_{WII}$`,
    weg: [T`$P = ${fZ(w1)} + ${fZ(w2)}\,\mathrm W = ${fW(P)}$.`],
    py: [`P_WI = ${pz(w1)}; P_WII = ${pz(w2)}`, 'erg = [P_WI + P_WII]'],
    chk: {orakel: 'aron', w1, w2}, min: 1});
};
GEN.d_aron = () => B.aron({U: 230, I: pick([2, 5, 10]), phi: pick([20, 40, 60, 70])});

const DREH = [
  {f: 'Was passiert bei einer unsymmetrischen Sternlast, wenn der Neutralleiter unterbrochen wird?', ok: ['Der Sternpunkt verschiebt sich, die Strangspannungen \u00e4ndern sich', 'Gef\u00e4hrlich: Ein schwach belasteter Strang kann bis gegen 400 V bekommen.'],
    falsch: [['Nichts, jeder Strang bleibt an 230 V, nur die Str\u00f6me sind verschieden', 'Das gilt nur mit Neutralleiter oder bei symmetrischer Last.'], ['Alle Str\u00f6me werden null', 'Die Leiter schliessen den Kreis untereinander.'], ['Nur die Leistung halbiert sich', 'Die Str\u00f6me verteilen sich neu, nicht einfach halbiert.']],
    h: 'Schl\u00fcsselformel $\\underline U_{MM\'}$.', z: 'Ohne N-Leiter ist $\\sum\\underline I = 0$ erzwungen.'},
  {f: 'Wie gross ist bei symmetrischer Last der Strom im Neutralleiter?', ok: ['Null', 'Drei gleich grosse Str\u00f6me, je $120^\\circ$ versetzt, ergeben null.'],
    falsch: [['Dreimal der Leiterstrom', 'Die Zeiger heben sich auf.'], ['Gleich wie ein Leiterstrom', 'Nur bei Ausfall von zwei Str\u00e4ngen.'], ['$\\sqrt3$ mal der Leiterstrom', 'Der Faktor geh\u00f6rt zu Spannungen und Dreieckstr\u00f6men.']],
    h: 'Summe von drei Zeigern im 120\u00b0-Stern.', z: '$1 + e^{-j120^\\circ} + e^{-j240^\\circ} = 0$.'}
];
GEN.d_begriff = () => ausListe('dreh', DREH);

// ---------- Kap. 10 bis 11: Schwingkreise ----------
B.f0 = ({L, Cc}) => {
  const ok = 1 / (2 * PI * Math.sqrt(L * Cc));
  const o = (v, warum) => ({text: M(T`f_0 = ${fHz(v)}`), wert: v, warum});
  return sc('schwing', {
    frage: T`Schwingkreis mit $L = ${fH(L)}$ und $C = ${fC(Cc)}$. Resonanzfrequenz?`,
    ok: o(ok, '$\\omega_0 = \\frac{1}{\\sqrt{LC}}$, $f_0 = \\frac{\\omega_0}{2\\pi}$.'),
    falsch: [o(1 / Math.sqrt(L * Cc), 'Das ist $\\omega_0$.'), o(1 / (2 * PI * L * Cc), 'Wurzel vergessen.'), o(2 * PI * Math.sqrt(L * Cc), 'Kehrwert vergessen.')],
    hinweis: 'Bei Resonanz ist $\\omega_0 L = \\frac{1}{\\omega_0 C}$.',
    zw: T`$\sqrt{LC} = ${fZ(Math.sqrt(L * Cc))}\,\mathrm s$`,
    weg: [T`$f_0 = \frac{1}{2\pi\sqrt{${fZ(L * Cc)}}}\,\mathrm{Hz} = ${fHz(ok)}$.`],
    py: [`L = ${pz(L)}; C = ${pz(Cc)}`, 'erg = 1/(pi2*sqrt(L*C))'],
    chk: {orakel: 'f0', L, C: Cc}, min: 1});
};
GEN.w_f0 = () => B.f0({L: pick([10e-6, 100e-6, 1e-3, 10e-3, 0.1]), Cc: pick([100e-12, 1e-9, 10e-9, 100e-9, 1e-6])});

B.serieQ = ({R, L, Cc}) => {
  const f0 = 1 / (2 * PI * Math.sqrt(L * Cc)), Qf = Math.sqrt(L / Cc) / R, Bw = f0 / Qf;
  const o = (v, warum) => ({text: T`$Q = ${fZ(v[0])}$, $B = ${fHz(v[1])}$`, wert: v, warum});
  return sc('schwing', {
    frage: T`Serieschwingkreis $R = ${fR(R)}$, $L = ${fH(L)}$, $C = ${fC(Cc)}$. G\u00fcte und Bandbreite?`,
    ok: o([Qf, Bw], '$Q = \\frac{1}{R}\\sqrt{\\frac LC}$, $B = \\frac{f_0}{Q}$.'),
    falsch: [o([R * Math.sqrt(Cc / L), f0 * R * Math.sqrt(Cc / L)], 'Formel des Parallelkreises $R_p\\sqrt{\\frac CL}$, gilt nicht f\u00fcr den Serienkreis.'),
      o([Qf, 2 * PI * Bw], 'Das ist $\\Delta\\omega$ in $\\mathrm{s^{-1}}$, nicht $B$ in Hz.'), o([Qf, f0 * Qf], 'Mal statt durch $Q$: Hohe G\u00fcte heisst schmal.')],
    hinweis: T`Kennwiderstand $Z_0 = \sqrt{\frac LC} = ${fR(Math.sqrt(L / Cc))}$, $Q = \frac{Z_0}{R}$.`,
    zw: T`$f_0 = ${fHz(f0)}$, $Z_0 = ${fR(Math.sqrt(L / Cc))}$`,
    weg: [T`$Q = \frac{${fZ(Math.sqrt(L / Cc))}}{${fZ(R)}} = ${fZ(Qf)}$, $B = \frac{${fHz(f0)}}{${fZ(Qf)}} = ${fHz(Bw)}$.`],
    py: [`R = ${pz(R)}; L = ${pz(L)}; C = ${pz(Cc)}`, 'f_0 = 1/(pi2*sqrt(L*C))', 'Q = sqrt(L/C)/R', 'erg = [Q, f_0/Q]'],
    chk: {orakel: 'serieQ', R, L, C: Cc}, min: 2, pkt: 2});
};
GEN.w_q = () => { const L = pick([1e-3, 10e-3, 0.1]), Cc = pick([10e-9, 100e-9, 1e-6]), Z0 = Math.sqrt(L / Cc); const R = r6(Z0 / pick([5, 10, 20, 50])); return B.serieQ({R, L, Cc}); };

B.ueberh = ({U, R, L, Cc}) => {
  const Qf = Math.sqrt(L / Cc) / R, ok = Qf * U;
  const o = (v, warum) => ({text: M(T`U_C = ${fV(v)}`), wert: v, warum});
  return sc('schwing', {
    frage: T`Serieschwingkreis $R = ${fR(R)}$, $L = ${fH(L)}$, $C = ${fC(Cc)}$ an $U = ${fV(U)}$ bei Resonanz. Spannung am Kondensator?`,
    ok: o(ok, 'Spannungs\u00fcberh\u00f6hung: $U_C = U_L = Q\\,U$.'),
    falsch: [o(U, 'Bei Resonanz liegt die ganze Spannung an $R$, an $C$ aber $Q$-mal mehr.'), o(U / Qf, 'Durch statt mal $Q$.'), o(U / 2, 'Keine Aufteilung: $L$ und $C$ heben sich gegenseitig auf.')],
    hinweis: T`$I = \frac UR$ bei Resonanz, $U_C = \frac{I}{\omega_0 C} = Q U$.`,
    zw: T`$Q = ${fZ(Qf)}$`,
    weg: [T`$Q = \frac1R\sqrt{\frac LC} = ${fZ(Qf)}$, $U_C = ${fZ(Qf)} \cdot ${fV(U)} = ${fV(ok)}$.`],
    py: [`U = ${pz(U)}; R = ${pz(R)}; L = ${pz(L)}; C = ${pz(Cc)}`, 'w_0 = 1/sqrt(L*C)', 'I = U/R  # Z(w_0) = R', 'U_C = I/(j*w_0*C)', 'erg = abs(U_C)'],
    chk: {orakel: 'ueberh', U, R, L, C: Cc}, min: 2});
};
GEN.w_ueberh = () => B.ueberh({U: pick([1, 5, 10]), R: pick([5, 10, 20]), L: pick([10e-3, 0.1]), Cc: pick([100e-9, 1e-6, 10e-6])});

B.sp = ({Rs, L, f}) => {
  const w = 2 * PI * f, Qf = w * L / Rs, Rp = Rs * (1 + Qf * Qf), Lp = L * (1 + 1 / (Qf * Qf));
  const o = (v, warum) => ({text: T`$R_p = ${fR(v[0])}$, $L_p = ${fH(v[1])}$`, wert: v, warum});
  return sc('schwing', {
    frage: T`Spule $L_s = ${fH(L)}$ mit Serieverlust $R_s = ${fR(Rs)}$, bei $f = ${fHz(f)}$ in eine Parallelschaltung umrechnen. $R_p$ und $L_p$?`,
    ok: o([Rp, Lp], 'Exakt: $R_p = R_s(1 + Q^2)$, $L_p = L_s(1 + \\frac1{Q^2})$.'),
    falsch: [o([Rs, L], 'Serie- und Parallelwerte sind nicht gleich.'), o([Rs * Qf * Qf, L], 'N\u00e4herung f\u00fcr $Q > 10$, hier ist $Q$ klein.'),
      o([Rs / (1 + Qf * Qf), L / (1 + 1 / (Qf * Qf))], 'Umgekehrte Richtung gerechnet. Parallel ist der Verlustwiderstand gross.')],
    hinweis: T`$Q = \frac{\omega L_s}{R_s}$, gilt nur bei dieser einen Frequenz.`,
    zw: T`$Q = ${fZ(Qf)}$`,
    weg: [T`$Q = \frac{${fZ(w * L)}}{${fZ(Rs)}} = ${fZ(Qf)}$.`, T`$R_p = ${fR(Rp)}$, $L_p = ${fH(Lp)}$.`],
    py: [`R_s = ${pz(Rs)}; L_s = ${pz(L)}; w = pi2*${pz(f)}`, 'Y = cond(R_s + j*w*L_s)', 'erg = [1/real(Y), 1/(w*(-imag(Y)))]'],
    regel: 'Ohne Formel: Serie als komplexe Zahl, mit cond invertieren und Parallelwerte aus Real- und Imagin\u00e4rteil ablesen.',
    chk: {orakel: 'sp', Rs, L, f}, min: 2, pkt: 2});
};
GEN.w_sp = () => { const f = pick([1e3, 10e3]), L = pick([1e-3, 2.2e-3, 10e-3]), Qf = pick([1.5, 2, 3, 4]); return B.sp({Rs: r6(2 * PI * f * L / Qf), L, f}); };

B.qtot = ({QL, QC, Z0}) => {
  const Qt = 1 / (1 / QL + 1 / QC);
  const o = (v, warum) => ({text: T`$Q = ${fZ(v[0])}$, $Z_{res} = ${fR(v[1])}$`, wert: v, warum});
  return sc('schwing', {
    frage: T`Parallelschwingkreis mit Spuleng\u00fcte $Q_L = ${fZ(QL)}$ und Kondensatorg\u00fcte $Q_C = ${fZ(QC)}$, Kennwiderstand $Z_0 = ${fR(Z0)}$. Gesamtg\u00fcte und Resonanzwiderstand?`,
    ok: o([Qt, Qt * Z0], '$\\frac1Q = \\frac1{Q_L} + \\frac1{Q_C}$, $Z_{res} = Q\\,Z_0$.'),
    falsch: [o([QL + QC, (QL + QC) * Z0], 'G\u00fcten addiert. Verluste addieren sich, also die Kehrwerte.'), o([Qt, QL * Z0], '$Z = Q_L^2 R_s$ gilt nur bei einem einzigen Verlust.'),
      o([(QL + QC) / 2, (QL + QC) / 2 * Z0], 'Mittelwert der G\u00fcten.'), o([Math.min(QL, QC), Math.min(QL, QC) * Z0], 'Nur die schlechtere G\u00fcte. Die Gesamtg\u00fcte ist noch kleiner.')],
    hinweis: 'Jeder Verlust wird zu einem Ersatz-$R_p = Q_k Z_0$, alle parallel.',
    zw: T`$R_{p,L} = ${fR(QL * Z0)}$, $R_{p,C} = ${fR(QC * Z0)}$`,
    weg: [T`$Q = \frac{1}{\frac1{${fZ(QL)}} + \frac1{${fZ(QC)}}} = ${fZ(Qt)}$, $Z_{res} = ${fZ(Qt)} \cdot ${fR(Z0)} = ${fR(Qt * Z0)}$.`],
    py: [`Q_L = ${pz(QL)}; Q_C = ${pz(QC)}; Z_0 = ${pz(Z0)}`, 'Q = par(Q_L, Q_C)  # gleiche Formel wie parallele Widerst\u00e4nde', 'erg = [Q, Q*Z_0]'],
    regel: 'par() rechnet einfach 1/(1/a + 1/b): passt auch f\u00fcr Gesamtg\u00fcten und Serienkapazit\u00e4ten.',
    chk: {orakel: 'qtot', QL, QC, Z0}, min: 2});
};
GEN.w_qtot = () => B.qtot({QL: pick([50, 80, 100, 150]), QC: pick([200, 300, 500, 1000]), Z0: pick([100, 200, 500, 1000])});

const SCHWING = [
  {f: 'Wie verh\u00e4lt sich ein Parallelschwingkreis bei Resonanz?', ok: ['Hochohmig und reell, $\\underline Z(\\omega_0) = R_p$', 'Der Serienkreis ist bei Resonanz niederohmig, $\\underline Z = R_s$.'],
    falsch: [['Niederohmig wie ein Kurzschluss, der Strom wird maximal', 'Das ist der Serienkreis.'], ['Rein induktiv', 'Bei Resonanz ist er reell.'], ['Der Strom in $L$ und $C$ ist null', 'In $L$ und $C$ pendelt ein $Q$-mal gr\u00f6sserer Strom.']],
    h: 'Dualit\u00e4t zum Serienkreis.', z: 'Strom\u00fcberh\u00f6hung im Parallelkreis.'},
  {f: 'Was bedeutet eine hohe G\u00fcte f\u00fcr die Bandbreite?', ok: ['Kleine Bandbreite: $B = \\frac{f_0}{Q}$', 'Schmalbandig, steile Phase bei $f_0$.'],
    falsch: [['Grosse Bandbreite, weil die G\u00fcte hoch ist', 'Umgekehrt.'], ['Keine Auswirkung', 'Bandbreite und G\u00fcte h\u00e4ngen direkt zusammen.'], ['$B = Q\\,f_0$', 'Durch, nicht mal.']],
    h: 'Grenzfrequenzen bei $\\pm45^\\circ$.', z: '$\\Delta\\omega = \\frac{\\omega_0}{Q}$.'}
];
GEN.w_begriff = () => ausListe('schwing', SCHWING);

// ---------- Kap. 12: Leistungsanpassung ----------
B.pav = ({Uq, R, X, RL}) => {
  const Pav = Uq * Uq / (4 * R), I = Uq / Math.hypot(R + RL, X), PL = I * I * RL;
  const o = (v, warum) => ({text: T`$P_{AV} = ${fW(v[0])}$, $P_L = ${fW(v[1])}$`, wert: v, warum});
  return sc('anpass', {
    frage: T`Quelle $U_q = ${fV(Uq)}$, $\underline Z_q = (${fZ(R)} + j\,${fZ(X)})\,\Omega$. Verf\u00fcgbare Leistung, und welche Leistung erh\u00e4lt $R_L = ${fR(RL)}$ direkt angeschlossen?`,
    ok: o([Pav, PL], '$P_{AV} = \\frac{U_q^2}{4\\,\\mathrm{Re}\\{\\underline Z_q\\}}$, direkt: Strom \u00fcber die Serie aus $\\underline Z_q$ und $R_L$.'),
    falsch: [o([Uq * Uq / (4 * Math.hypot(R, X)), PL], '$P_{AV}$ mit $|\\underline Z_q|$ statt mit dem Realteil.'), o([Pav, Uq * Uq / (4 * RL)], 'Angenommen, $R_L$ sei angepasst.'),
      o([Pav, (Uq / (R + RL + X)) ** 2 * RL], 'Real- und Imagin\u00e4rteil im Nenner einfach addiert.'), o([Uq * Uq / R, PL], 'Faktor 4 vergessen.')],
    hinweis: T`$I = \frac{U_q}{|\underline Z_q + R_L|}$, $P_L = R_L I^2$.`,
    zw: T`$|\underline Z_q + R_L| = ${fR(Math.hypot(R + RL, X))}$`,
    weg: [T`$P_{AV} = \frac{${fZ(Uq)}^2}{4 \cdot ${fZ(R)}}\,\mathrm W = ${fW(Pav)}$.`, T`$I = ${fA(I)}$, $P_L = ${fW(PL)}$, also $${pc(PL / Pav)}$ von $P_{AV}$.`],
    py: [`U_q = ${pz(Uq)}; Z_q = ${pz(R)} + j*${pz(X)}; R_L = ${pz(RL)}`, 'P_AV = U_q**2/(4*real(Z_q))', 'I = U_q/ser(Z_q, R_L)', 'erg = [P_AV, R_L*abs(I)**2]'],
    chk: {orakel: 'pav', Uq, R, X, RL}, min: 2, pkt: 2});
};
GEN.a_pav = () => B.pav({Uq: pick([5, 10, 12]), R: pick([50, 75, 120]), X: pick([20, 30, 50]), RL: pick([10, 25, 50])});

B.apnw = ({Rq, RL, f}) => {
  const w = 2 * PI * f, Qf = Math.sqrt(Rq / RL - 1), Ls = Qf * RL / w, Cp = Qf / (w * Rq);
  const o = (v, warum) => ({text: T`$L = ${fH(v[0])}$ in Serie zu $R_L$, $C = ${fC(v[1])}$ parallel zu $R_q$`, wert: v, warum});
  return sc('anpass', {
    frage: T`Quelle mit $R_q = ${fR(Rq)}$, Last $R_L = ${fR(RL)}$, $f = ${fHz(f)}$. Anpassnetzwerk mit Spule in Serie zur Last und Kondensator parallel auf der Quellenseite (Tiefpass)?`,
    ok: o([Ls, Cp], '$Q = \\sqrt{\\frac{R_q}{R_L} - 1}$, $X_s = Q R_L$ an der niederohmigen Seite, $X_p = \\frac{R_q}{Q}$ an der hochohmigen.'),
    falsch: [o([Qf * Rq / w, Qf / (w * RL)], 'Seiten vertauscht: Die Serienreaktanz geh\u00f6rt an die niederohmige Seite.'), o([Qf * RL / f, Qf / (f * Rq)], 'Mit $f$ statt $\\omega$.'),
      o([(Rq / RL) * RL / w, (Rq / RL) / (w * Rq)], '$Q = \\frac{R_q}{R_L}$ statt $\\sqrt{\\frac{R_q}{R_L} - 1}$.')],
    hinweis: 'Merkregel: niederohmige Seite beginnt mit Serie-Reaktanz, hochohmige mit Parallel-Reaktanz.',
    zw: T`$Q = ${fZ(Qf)}$, $X_s = ${fR(Qf * RL)}$, $X_p = ${fR(Rq / Qf)}$`,
    weg: [T`$Q = \sqrt{\frac{${fZ(Rq)}}{${fZ(RL)}} - 1} = ${fZ(Qf)}$.`, T`$L = \frac{X_s}{\omega} = ${fH(Ls)}$, $C = \frac{1}{\omega X_p} = ${fC(Cp)}$.`, 'Kontrolle: $\\left(R_L + jX_s\\right) \\parallel \\frac{1}{j\\omega C}$ muss $R_q$ ergeben.'],
    py: [`R_q = ${pz(Rq)}; R_L = ${pz(RL)}; w = pi2*${pz(f)}`, 'Q = sqrt(R_q/R_L - 1)', 'L = Q*R_L/w; C = Q/(w*R_q)', 'Z_1 = par(1/(j*w*C), ser(j*w*L, R_L))', "ausgeben(Z_1, 'Ohm', 'r', 'Z_1')  # Kontrolle: R_q + j0", 'erg = [L, C]'],
    regel: 'Kontrolle immer mit par und ser nachrechnen: Die Eingangsimpedanz muss gleich R_q (konjugiert komplex zu Z_q) sein.',
    chk: {orakel: 'apnw', Rq, RL, f}, min: 4, pkt: 2});
};
GEN.a_apnw = () => { const RL = pick([10, 25, 50]), k = pick([2, 3, 4, 5, 10]); return B.apnw({Rq: RL * k, RL, f: pick([1e3, 5e3, 100e3, 1e6])}); };

const ANPASS = [
  {f: 'Wann nimmt eine Last die gr\u00f6sste Wirkleistung aus einer Quelle mit $\\underline Z_q = R_q + jX_q$ auf?', ok: ['Bei $\\underline Z_L = \\underline Z_q^*$', 'Leistungsanpassung, dann ist $P_L = P_{AV}$.'],
    falsch: [['Bei $\\underline Z_L = \\underline Z_q$, also gleicher Impedanz', 'Die Blindanteile m\u00fcssen sich aufheben, also konjugiert.'], ['Bei $R_L = |\\underline Z_q|$', 'Das ist das Optimum, wenn nur reelle Lasten erlaubt sind.'], ['Bei $\\underline Z_L = 0$', 'Kurzschluss gibt keine Leistung in der Last.']],
    h: 'Der Blindanteil muss weg.', z: 'Konjugiert komplex.'},
  {f: 'Warum braucht ein Anpassnetzwerk nur Spulen und Kondensatoren?', ok: ['Es soll verlustlos sein, sonst ginge Leistung verloren', 'Zwei Reaktanzen reichen f\u00fcr eine Frequenz.'],
    falsch: [['Weil Widerst\u00e4nde nicht frequenzabh\u00e4ngig sind und nichts anpassen', 'Sie w\u00fcrden Leistung verbrauchen.'], ['Weil es nur bei Gleichstrom wirkt', 'Es wirkt genau bei einer Frequenz.'], ['Weil die Norm es vorschreibt', 'Physik, nicht Norm.']],
    h: 'Wo landet $P_{AV}$?', z: 'Ganz in $R_L$, wenn das Netzwerk verlustlos ist.'}
];
GEN.a_begriff = () => ausListe('anpass', ANPASS);

// ---------- Richtig oder falsch ----------
RF.gs = [
  ['Im Verbraucherz\u00e4hlpfeilsystem bedeutet $P = UI < 0$, dass der Zweipol Leistung abgibt.', true, 'Negative aufgenommene Leistung ist abgegebene Leistung.'],
  ['Der Widerstand eines Kupferdrahts sinkt mit steigender Temperatur.', false, 'Metalle haben einen positiven Temperaturkoeffizienten.'],
  ['Der Bezugspfeil eines Stroms darf frei gew\u00e4hlt werden.', true, 'Das Vorzeichen des Ergebnisses zeigt den Richtungssinn.'],
  ['Ein Netz mit 6 Zweigen und 4 Knoten hat 3 unabh\u00e4ngige Maschen.', true, '$z - k + 1 = 3$.'],
  ['Die Summe aller Spannungen in einer Masche ist null.', true, 'Maschensatz, Umlaufspannung null.']
];
RF.teiler = [
  ['Der Gesamtwiderstand einer Parallelschaltung ist kleiner als der kleinste Einzelwiderstand.', true, 'Jeder weitere Pfad erh\u00f6ht den Leitwert.'],
  ['Beim Stromteiler steht der eigene Widerstand im Z\u00e4hler.', false, 'Der Gegenwiderstand steht oben: $I_1 = I\\frac{R_2}{R_1 + R_2}$.'],
  ['Eine Last am Spannungsteiler senkt die Ausgangsspannung.', true, '$R_2 \\parallel R_L < R_2$.'],
  ['voltdiv(R_2, R_1) gibt R_2/(R_1 + R_2).', true, 'Erstes Argument ist das Element, an dem die Spannung gesucht ist.'],
  ['par(R, 0) gibt in Python sauber 0 zur\u00fcck.', false, 'cond(0) teilt durch null: ZeroDivisionError. Kurzschl\u00fcsse von Hand vereinfachen.']
];
RF.quelle = [
  ['Bei Leistungsanpassung ist der Wirkungsgrad 50 %.', true, 'Gleiche Leistung in $R_q$ und $R_L$.'],
  ['Die verf\u00fcgbare Leistung h\u00e4ngt vom Lastwiderstand ab.', false, '$P_{AV} = \\frac{U_q^2}{4R_q}$ ist eine Eigenschaft der Quelle.'],
  ['Th\u00e9venin- und Norton-Quelle mit gleichem $R_q$ und $U_q = R_qI_q$ sind an den Klemmen gleichwertig.', true, '\u00c4quivalent, innen aber verschieden: Die Verluste innen sind nicht gleich.'],
  ['the2nor(U_q, R_q) gibt nur den Kurzschlussstrom zur\u00fcck.', false, 'Es gibt das Paar (I_q, R_q) zur\u00fcck.']
];
RF.netz = [
  ['deltawye(R_12, R_23, R_31) gibt (R_1, R_2, R_3) zur\u00fcck.', false, 'Es gibt (R_3, R_1, R_2) zur\u00fcck: zu jedem Dreieckswiderstand der gegen\u00fcberliegende Sternwiderstand.'],
  ['Bei drei gleichen Widerst\u00e4nden gilt $R_Y = \\frac{R_\\Delta}{3}$.', true, '$\\frac{R^2}{3R}$.'],
  ['Die \u00dcberlagerung gilt auch f\u00fcr Leistungen.', false, 'Leistung ist quadratisch. Erst Str\u00f6me \u00fcberlagern, dann Leistung rechnen.'],
  ['Beim Knotenpotentialverfahren wird ein Bezugsknoten auf null gesetzt.', true, 'Seine Zeile und Spalte werden gestrichen.'],
  ['Stromquellen setzt man bei der \u00dcberlagerung als Kurzschluss ein.', false, 'Als Unterbruch.']
];
RF.zeit = [
  ['Die Spannung an einer Spule ist proportional zur Strom\u00e4nderung.', true, '$u_L = L\\frac{di}{dt}$.'],
  ['Ein Kondensator wirkt bei Gleichstrom im eingeschwungenen Zustand wie ein Kurzschluss.', false, 'Wie ein Unterbruch, $i_C = 0$.'],
  ['Die gespeicherte Energie einer Spule h\u00e4ngt vom Quadrat des Stroms ab.', true, '$W = \\frac12 Li^2$.'],
  ['Eine ideale Spule nimmt im Mittel keine Leistung auf.', true, 'Sie speichert und gibt zur\u00fcck.']
];
RF.periodisch = [
  ['Der Formfaktor eines Sinus ist 1.11.', true, '$\\frac{\\pi}{2\\sqrt2}$.'],
  ['Der Scheitelfaktor eines Rechtecks $\\pm\\hat U$ ist 1.', true, 'Effektivwert gleich Scheitelwert.'],
  ['Der lineare Mittelwert eines Sinus \u00fcber eine Periode ist $\\frac{2\\hat U}{\\pi}$.', false, 'Der lineare Mittelwert ist null, $\\frac{2\\hat U}{\\pi}$ ist der Gleichrichtwert.'],
  ['F\u00fcr jedes periodische Signal gilt $\\hat X = \\sqrt2\\,X$.', false, 'Nur f\u00fcr harmonische Signale.']
];
RF.trans = [
  ['Beim RC-Glied ist $\\tau = RC$.', true, 'Einheit $\\Omega \\cdot \\mathrm F = \\mathrm s$.'],
  ['Beim RL-Glied ist $\\tau = RL$.', false, '$\\tau = \\frac LR$.'],
  ['Nach einer Zeitkonstante sind 63.2 % des Endwerts erreicht.', true, '$1 - e^{-1}$.'],
  ['Beim Einschalten springt die Kondensatorspannung auf den Endwert.', false, 'Die Kondensatorspannung ist stetig.']
];
RF.sinus = [
  ['$\\sin(\\omega t) = \\cos(\\omega t - 90^\\circ)$.', true, 'So bringt man Sinusfunktionen in die cos-Form.'],
  ['Der Zeiger von $u(t) = 325\\,\\mathrm V\\cos\\omega t$ hat die L\u00e4nge 325 V.', false, 'L\u00e4nge ist der Effektivwert, 230 V.'],
  ['Zeiger darf man nur addieren, wenn sie dieselbe Frequenz haben.', true, 'Sonst drehen sie verschieden schnell.'],
  ['pold2c(230, -120) erwartet den Winkel in Grad.', true, 'pold2c: Grad, pol2c: Radiant.'],
  ['cisd(np.array([0, 30])) funktioniert in der aet-Bibliothek.', false, 'cis und cisd pr\u00fcfen mit if auf Spezialwinkel und brechen mit Arrays ab. F\u00fcr Arrays exp(1j*np.deg2rad(...)).']
];
RF.momleist = [
  ['Die Momentanleistung pendelt mit der doppelten Frequenz.', true, '$\\cos(2\\omega t + \\dots)$.'],
  ['An einem idealen Kondensator ist die Momentanleistung immer positiv.', false, 'Sie pendelt symmetrisch um null.'],
  ['$|Q| = \\sqrt{-p_{max}\\,p_{min}}$.', true, '$(S + P)(S - P) = S^2 - P^2$.']
];
RF.impedanz = [
  ['$\\underline Y = G + jB$ mit $G = \\frac1R$, auch wenn $\\underline Z = R + jX$ einen Imagin\u00e4rteil hat.', false, 'Die ganze komplexe Zahl invertieren.'],
  ['Die Admittanz eines Kondensators ist $j\\omega C$.', true, 'Kehrwert von $\\frac{1}{j\\omega C}$.'],
  ['In der aet-Bibliothek ist phase(z) in Grad.', false, 'phase gibt Radiant, phased gibt Grad.'],
  ['ser() und par() funktionieren auch mit komplexen Impedanzen.', true, 'Und mit numpy-Arrays, etwa f\u00fcr Frequenzg\u00e4nge.']
];
RF.leistung = [
  ['$\\underline S = \\underline U \\cdot \\underline I^*$.', true, 'Konjugierter Strom.'],
  ['Blindleistungen von Spule und Kondensator k\u00f6nnen sich kompensieren.', true, '$Q_L > 0$, $Q_C < 0$.'],
  ['Kompensation \u00e4ndert die Wirkleistung der Last.', false, 'Nur $Q$ und $S$ \u00e4ndern sich.'],
  ['$P = \\frac{U^2}{\\mathrm{Re}\\{\\underline Z\\}}$.', false, 'Richtig ist $P = \\mathrm{Re}\\{\\underline Y\\}\\,U^2$.']
];
RF.uef = [
  ['Bei der Grenzfrequenz eines RC-Tiefpasses ist der Betrag $-3\\,\\mathrm{dB}$ und die Phase $-45^\\circ$.', true, '$|H| = \\frac1{\\sqrt2}$.'],
  ['num2dB(2) gibt etwa 3 dB.', false, 'num2dB rechnet $20\\log$: 6.02 dB.'],
  ['Die Ortskurve von $\\underline Z = R + j\\omega L$ ist eine Halbgerade.', true, 'Ab $R$ senkrecht nach oben.'],
  ['Die \u00dcbertragungsfunktion eines Spannungsteilers \u00e4ndert sich nicht, wenn man ihn belastet.', false, 'Die Last liegt parallel zu $\\underline Z_2$.']
];
RF.dreh = [
  ['Die verkettete Spannung ist $\\sqrt3$-mal die Phasenspannung.', true, '400 V gegen 230 V.'],
  ['Im Dreieck ist der Leiterstrom gleich dem Strangstrom.', false, 'Das gilt im Stern. Im Dreieck $\\sqrt3$-fach bei Symmetrie.'],
  ['Die Aronschaltung braucht zwei Wattmeter f\u00fcr drei Leiter.', true, '$n - 1$ Wattmeter.'],
  ['Ohne Neutralleiter ist die Summe der Leiterstr\u00f6me null.', true, 'Knotensatz am Sternpunkt.']
];
RF.schwing = [
  ['Der Serienschwingkreis ist bei Resonanz niederohmig.', true, '$\\underline Z = R_s$.'],
  ['Die Bandbreite ist $Q \\cdot f_0$.', false, '$B = \\frac{f_0}{Q}$.'],
  ['Bei Resonanz kann die Spannung am Kondensator gr\u00f6sser sein als die Quellenspannung.', true, '$Q$-fach.'],
  ['Die Serie-Parallel-Umformung gilt f\u00fcr alle Frequenzen.', false, 'Nur bei der Frequenz, f\u00fcr die gerechnet wurde.']
];
RF.anpass = [
  ['Ein verlustloses Anpassnetzwerk mit zwei Reaktanzen passt nur bei einer Frequenz exakt an.', true, 'Breitbandig braucht mehr Elemente.'],
  ['Bei reellem $R_q > R_L$ kommt die Serienreaktanz an die Seite von $R_L$.', true, 'Niederohmige Seite: Serie.'],
  ['$P_{AV} = \\frac{U_q^2}{4|\\underline Z_q|}$.', false, 'Mit dem Realteil: $\\frac{U_q^2}{4R_q}$.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.k_quelle = () => {
  const U0 = pick([12, 24]), Ik = pick([2, 4]), Rq = U0 / Ik, RL = r6(Rq * pick([0.5, 2, 3]));
  return kette('quelle', 'Akku an einer Last', T`Ein Akku hat $U_0 = ${fV(U0)}$ im Leerlauf und $I_K = ${fA(Ik)}$ im Kurzschluss. Last $R_L = ${fR(RL)}$.`,
    [B.thev({U0, Ik, RL}), B.anpass({Uq: U0, Rq, RL}), B.eta({Rq, RL})]);
};
GEN.k_teiler = () => {
  const U = pick([12, 24]), R1 = pick([100, 220]), R2 = pick([330, 470]), RL = pick([220, 1000]);
  return kette('teiler', 'Belasteter Spannungsteiler', T`Teiler $R_1 = ${fR(R1)}$, $R_2 = ${fR(R2)}$ an $${fV(U)}$, Last $R_L = ${fR(RL)}$ an $R_2$.`,
    [setFrage(B.strom({I: r6(U / (R1 + R2 * RL / (R2 + RL))), R1: R2, R2: RL}), T`Der Gesamtstrom teilt sich auf $R_2$ und $R_L$ auf. Wie gross ist der Strom durch $R_2$?`), B.belastet({U, R1, R2, RL})]);
};
GEN.k_netz = () => {
  const R12 = pick([30, 60]), R23 = pick([30, 90]), R31 = pick([60, 120]);
  return kette('netz', 'Dreieck umwandeln', T`Dreieck $R_{12} = ${fR(R12)}$, $R_{23} = ${fR(R23)}$, $R_{31} = ${fR(R31)}$.`, [B.dw({R12, R23, R31, wo: 1}), B.dw({R12, R23, R31, wo: 3}), GEN.n_begriff()]);
};
GEN.k_trans = () => {
  const U = pick([10, 12]), R = pick([1e3, 10e3]), Cc = pick([10e-6, 100e-6]);
  return kette('trans', 'Kondensator laden', T`$C = ${fC(Cc)}$ \u00fcber $R = ${fR(R)}$ an $U = ${fV(U)}$, zu Beginn ungeladen.`,
    [B.rcwert({U, R, C: Cc, k: pick([0.5, 2])}), B.rczeit({p: pick([0.9, 0.95]), tau: R * Cc}), B.energie({art: 'C', w1: Cc, w2: U})]);
};
GEN.k_periodisch = () => { const uh = pick([10, 325]); return kette('periodisch', 'Kurvenformen vergleichen', T`Drei Signale mit gleichem Scheitelwert $${fV(uh)}$.`, [B.welle({art: 'sinus', uh}), B.welle({art: 'dreieck', uh}), B.dcac({U0: uh / 2, uh: uh / 2})]); };
GEN.k_impedanz = () => {
  const R = pick([10, 22]), L = pick([47e-3, 0.1]), Cc = pick([47e-6, 100e-6]), f = 50, U = 230;
  const w = 2 * PI * f, X = r6(w * L - 1 / (w * Cc));
  return kette('impedanz', 'RLC am Netz', T`$R = ${fR(R)}$, $L = ${fH(L)}$, $C = ${fC(Cc)}$ in Serie an $${fV(U)}$, $${fHz(f)}$.`,
    [B.rlc({R, L, Cc, f}), B.leitwert({R, X}), B.py({U, R, X})]);
};
GEN.k_leistung = () => { const P = pick([2000, 5000]); return kette('leistung', 'Motor kompensieren', T`Motor $P = ${fW(P)}$ an $230\,\mathrm V$, $50\,\mathrm{Hz}$, $\cos\varphi = 0.7$.`, [B.komp({P, l1: 0.7, l2: 0.95, U: 230, f: 50}), GEN.l_begriff()]); };
GEN.k_dreh = () => {
  const R = pick([20, 30]), X = pick([15, 40]);
  return kette('dreh', 'Gleiche Last in Stern und Dreieck', T`Drei gleiche Impedanzen $(${fZ(R)} + j\,${fZ(X)})\,\Omega$ an $230\,\mathrm V$ / $400\,\mathrm V$.`, [B.stern({U: 230, R, X}), B.dreieck({U: 230, R, X}), GEN.d_begriff()]);
};
GEN.k_schwing = () => {
  const L = pick([10e-3, 0.1]), Cc = pick([100e-9, 1e-6]), R = r6(Math.sqrt(L / Cc) / pick([10, 20]));
  return kette('schwing', 'Serienschwingkreis', T`$R = ${fR(R)}$, $L = ${fH(L)}$, $C = ${fC(Cc)}$ in Serie.`, [B.f0({L, Cc}), B.serieQ({R, L, Cc}), B.ueberh({U: pick([1, 5]), R, L, Cc})]);
};
GEN.k_anpass = () => {
  const Rq = pick([100, 150, 200]), RL = 50, f = pick([5e3, 1e6]);
  return kette('anpass', 'Antenne anpassen', T`Last $${fR(RL)}$, $f = ${fHz(f)}$. Teil a: Quelle mit Blindanteil. Teil b: rein reelle Quelle $R_q = ${fR(Rq)}$.`, [B.pav({Uq: 10, R: Rq, X: pick([20, 30]), RL}), B.apnw({Rq, RL, f}), GEN.a_begriff()]);
};

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
