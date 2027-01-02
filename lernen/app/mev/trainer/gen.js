// Zufallsaufgaben fuer den MEV-Trainer (Moderne Energieversorgung HS26). Bezeichnungen nach Folien und Uebungen.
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
  mOhm: T`\mathrm{m\Omega}`, Ohm: T`\Omega`, kOhm: T`\mathrm{k\Omega}`, uS: T`\mu\mathrm{S}`, uF: T`\mu\mathrm{F}`, degC: T`^\circ\mathrm{C}`,
  '%': T`\%`, deg: T`^\circ`, mm2: T`\mathrm{mm^2}`, m2: T`\mathrm{m^2}`, Wm2: T`\mathrm{W/m^2}`, kWhm2: T`\mathrm{kWh/m^2}`,
  OhmKm: T`\Omega/\mathrm{km}`, mOhmKm: T`\mathrm{m\Omega/km}`, mHkm: T`\mathrm{mH/km}`, nFkm: T`\mathrm{nF/km}`, pu: T`\mathrm{p.u.}`,
  Rpk: T`\mathrm{Rp/kWh}`, kWhkWp: T`\mathrm{kWh/kWp}`, kWp: T`\mathrm{kWp}`, kmh: T`\mathrm{km/h}`, ms: T`\mathrm{m/s}`, rpm: T`\mathrm{min^{-1}}`,
  kvarkm: T`\mathrm{kvar/km}`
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

// Einfachauswahl: ok = {text, warum, wert}, falsch = [{text, warum, wert}, ...]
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
    hinweis: o.hinweis, zw: o.zw, rechenweg: o.weg, chk: o.chk || null, min: o.min || 2, pkt: o.pkt || 1};
}
function kette(thema, titel, fig, teile) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig, teile,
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

// Formate, LaTeX ohne Dollar
const fV = u => (Math.abs(u) >= 1e4 ? Q(u / 1000, 'kV') : Q(u, 'V'));
const fA = i => (Math.abs(i) >= 1e4 ? Q(i / 1000, 'kA') : Math.abs(i) < 1 ? Q(i * 1000, 'mA') : Q(i, 'A'));
const fW = p => (Math.abs(p) >= 1e6 ? Q(p / 1e6, 'MW') : Math.abs(p) >= 1e4 ? Q(p / 1000, 'kW') : Q(p, 'W'));
const fVA = p => (Math.abs(p) >= 1e6 ? Q(p / 1e6, 'MVA') : Math.abs(p) >= 1e4 ? Q(p / 1000, 'kVA') : Q(p, 'VA'));
const fvar = p => (Math.abs(p) >= 1e6 ? Q(p / 1e6, 'Mvar') : Math.abs(p) >= 1e4 ? Q(p / 1000, 'kvar') : Q(p, 'var'));
const fR = r => (Math.abs(r) >= 1e4 ? Q(r / 1000, 'kOhm') : Math.abs(r) < 1 ? Q(r * 1000, 'mOhm') : Q(r, 'Ohm'));
const fZ = x => zahl(x);
const fG = g => Q(g, 'deg');
const fPU = x => Q(x, 'pu');
const deg = rad => rad * 180 / PI;
const rad = g => g * PI / 180;
const W3 = Math.sqrt(3);
const MU0 = 4e-7 * PI, EPS0 = 8.854e-12;

// Komplexe Zahlen
const cx = (re, im = 0) => ({re, im});
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cabs = a => Math.hypot(a.re, a.im);
const carg = a => deg(Math.atan2(a.im, a.re));
const cpol = (r, g) => cx(r * Math.cos(rad(g)), r * Math.sin(rad(g)));
const ckon = a => cx(a.re, -a.im);
const cskal = (a, k) => cx(a.re * k, a.im * k);
// kartesisch (a + jb) und polar
const fK = (z, sig = 3) => `${zahl(z.re, sig)} ${z.im < 0 ? '-' : '+'} j${zahl(Math.abs(z.im), sig)}`;
const fPol = (z, u = '', sig = 3) => `${zahl(cabs(z), sig)}${u ? '\\,' + einh(u) : ''}\\angle ${zahl(carg(z), sig)}^\\circ`;

// ---------- 1 Energiestrategie und Wirtschaftlichkeit (Quaschning Kap. 1) ----------
// Barwert: k0 = A0 + A_i q^-i + A_B (q^n - 1)/(q^n (q - 1)), Annuitaet a = q^n (q - 1)/(q^n - 1)
const annu = (p, n) => (p === 0 ? 1 / n : Math.pow(1 + p, n) * p / (Math.pow(1 + p, n) - 1));
const barF = (p, n) => (p === 0 ? n : (Math.pow(1 + p, n) - 1) / (Math.pow(1 + p, n) * p));
const keWerte = ({P, c, b, ai, ji, n, Y, p}) => {
  const A0 = c * P, AB = b * A0, E = Y * P;
  const k0 = A0 + ai * Math.pow(1 + p, -ji) + AB * barF(p, n);
  return {A0, AB, E, k0, ke: p === 0 ? (A0 + ai + n * AB) / (n * E) : k0 * annu(p, n) / E};
};
const keText = d => T`PV-Anlage $P = ${zahl(d.P)}\,\mathrm{kWp}$, Investition $${zahl(d.c)}\,\mathrm{CHF/kWp}$, Betriebskosten $${pc(d.b)}$ der Investition pro Jahr` +
  (d.ai ? T`, Wechselrichtertausch im Jahr ${d.ji} f\u00fcr $${zahl(d.ai)}\,\mathrm{CHF}$` : '') +
  T`, Nutzungsdauer $${d.n}$ Jahre, spezifischer Ertrag $${zahl(d.Y)}\,\mathrm{kWh/kWp}$ pro Jahr.`;
const keZufall = () => {
  const gross = zufall() < 0.5;
  return gross ? {P: pick([1000, 5000, 20000]), c: pick([500, 600, 800]), b: pick([0.015, 0.02, 0.024]), ai: 0, ji: 10, n: pick([20, 25, 30]), Y: pick([950, 1000, 1100, 1800, 2000])}
    : {P: pick([5, 8, 10, 12]), c: pick([1500, 1800, 2000, 2500]), b: pick([0.01, 0.015, 0.02]), ai: pick([1500, 2000, 3000]), ji: pick([10, 12, 15]), n: pick([20, 25]), Y: pick([900, 950, 1000, 1100])};
};
B.ke0 = (d, fig) => {
  const w = keWerte(Object.assign({}, d, {p: 0}));
  const o = (x, warum) => ({text: M(Q(x * 100, 'Rpk')), wert: x, warum});
  return sc('wirt', {
    fig: fig ? '' : keText(d),
    frage: 'Wie gross sind die Stromgestehungskosten $k_E$ ohne Kapitalverzinsung?',
    ok: o(w.ke, 'Alle Kosten \u00fcber die Nutzungsdauer summieren und durch die gesamte erzeugte Energie teilen.'),
    falsch: [o(w.A0 / (d.n * w.E), 'Nur die Investition. Betriebskosten und Ersatzinvestition fehlen.'),
      o((w.A0 + d.ai + w.AB) / (d.n * w.E), 'Die Betriebskosten nur einmal statt jedes Jahr gerechnet.'),
      o((w.A0 + d.ai + d.n * w.AB) / w.E, 'Durch die Jahresenergie statt durch die Energie \u00fcber alle Jahre geteilt.'),
      o((w.A0 + d.ai + d.n * w.AB) / (d.n * w.E) * 0.5, 'Halbiert: Kosten und Energie geh\u00f6ren zum selben Zeitraum.')],
    hinweis: T`Ohne Zins: $k_E = \frac{A_0 + \sum A_i + n\,A_B}{n\,E}$ (Quaschning).`,
    zw: T`$A_0 = ${zahl(w.A0)}\,\mathrm{CHF}$, $A_B = ${zahl(w.AB)}\,\mathrm{CHF/a}$, $E = ${zahl(w.E)}\,\mathrm{kWh/a}$`,
    weg: [T`Gesamtkosten $${zahl(w.A0)} + ${zahl(d.ai)} + ${d.n}\cdot${zahl(w.AB)} = ${zahl(w.A0 + d.ai + d.n * w.AB, 4)}\,\mathrm{CHF}$.`,
      T`$k_E = \frac{${zahl(w.A0 + d.ai + d.n * w.AB, 4)}}{${d.n}\cdot${zahl(w.E)}} = ${Q(w.ke * 100, 'Rpk')}$.`],
    chk: {orakel: 'ke', P: d.P, c: d.c, b: d.b, ai: d.ai, ji: d.ji, n: d.n, Y: d.Y, p: 0}, min: 3});
};
GEN.w_ohne = () => B.ke0(keZufall());

B.ke1 = (d, fig) => {
  const p = d.p, q = 1 + p, w = keWerte(d), a = annu(p, d.n);
  const o = (x, warum) => ({text: M(Q(x * 100, 'Rpk')), wert: x, warum});
  const ohneAb = (w.A0 + d.ai + d.n * w.AB) * a / w.E;
  return sc('wirt', {
    fig: fig ? '' : keText(d),
    frage: T`Wie gross sind die Stromgestehungskosten $k_E$ mit Zinssatz $p = ${pc(p)}$?`,
    ok: o(w.ke, 'Alle Zahlungen auf das Jahr null abzinsen, mit der Annuit\u00e4t auf gleiche Jahresraten verteilen, durch die Jahresenergie teilen.'),
    falsch: [o(ohneAb, 'Ersatzinvestition und Betriebskosten nicht abgezinst, aber trotzdem mit der Annuit\u00e4t verteilt. Das z\u00e4hlt sie doppelt.'),
      o(keWerte(Object.assign({}, d, {p: 0})).ke, 'Das ist der Wert ohne Kapitalverzinsung.'),
      o(w.k0 / (d.n * w.E), 'Barwert durch $nE$ geteilt. Mit Zins verteilt die Annuit\u00e4t $a$ den Barwert, nicht $\\frac1n$.'),
      o((w.A0 + d.ai * Math.pow(q, d.ji) + w.AB * barF(p, d.n)) * a / w.E, 'Die Ersatzinvestition aufgezinst ($q^{+i}$). Sp\u00e4tere Zahlungen werden mit $q^{-i}$ abgezinst.')],
    hinweis: T`$k_0 = A_0 + A_i q^{-i} + A_B\frac{q^n - 1}{q^n(q - 1)}$, $a = \frac{q^n(q - 1)}{q^n - 1}$, $k_E = \frac{k_0\,a}{E}$.`,
    zw: T`$q = ${zahl(q, 4)}$, $a = ${zahl(a, 4)}$, $k_0 = ${zahl(w.k0, 4)}\,\mathrm{CHF}$`,
    weg: [T`Barwert $k_0 = ${zahl(w.A0)} + ${zahl(d.ai)}\cdot${zahl(q, 4)}^{-${d.ji}} + ${zahl(w.AB)}\cdot${zahl(barF(p, d.n), 4)} = ${zahl(w.k0, 4)}\,\mathrm{CHF}$.`,
      T`Annuit\u00e4t $a = ${zahl(a, 4)}$, Jahresrate $Z = k_0 a = ${zahl(w.k0 * a, 4)}\,\mathrm{CHF/a}$.`,
      T`$k_E = \frac{${zahl(w.k0 * a, 4)}}{${zahl(w.E)}} = ${Q(w.ke * 100, 'Rpk')}$.`],
    chk: {orakel: 'ke', P: d.P, c: d.c, b: d.b, ai: d.ai, ji: d.ji, n: d.n, Y: d.Y, p}, min: 4});
};
GEN.w_mit = () => B.ke1(Object.assign(keZufall(), {p: pick([0.02, 0.03, 0.04, 0.05, 0.06])}));

B.annu = ({p, n}) => {
  const ok = annu(p, n);
  const o = (x, warum) => ({text: M(zahl(x, 4)), wert: x, warum});
  return sc('wirt', {
    frage: T`Wie gross ist der Annuit\u00e4tsfaktor $a$ f\u00fcr $p = ${pc(p)}$ und $n = ${n}$ Jahre?`,
    ok: o(ok, 'Der Faktor, der einen Barwert in $n$ gleiche Jahresraten inklusive Zins umrechnet.'),
    falsch: [o(1 / n, 'Das ist der Fall ohne Zins. Mit Zins ist $a$ gr\u00f6sser als $\\frac1n$.'),
      o(1 / n + p, 'N\u00e4herung: Tilgung plus voller Zins auf das Anfangskapital. Zu gross, weil die Restschuld sinkt.'),
      o(1 / barF(p, n) / Math.pow(1 + p, n), 'Den Faktor $q^n$ im Z\u00e4hler vergessen.'),
      o(Math.pow(1 + p, n) / n, 'Aufgezinst und durch $n$ geteilt. Das ist keine Annuit\u00e4t.')],
    hinweis: T`$a = \frac{q^n(q - 1)}{q^n - 1}$ mit $q = 1 + p$.`,
    zw: T`$q^n = ${zahl(1 + p, 4)}^{${n}} = ${zahl(Math.pow(1 + p, n), 4)}$`,
    weg: [T`$a = \frac{${zahl(Math.pow(1 + p, n), 4)}\cdot${zahl(p, 3)}}{${zahl(Math.pow(1 + p, n), 4)} - 1} = ${zahl(ok, 4)}$.`],
    chk: {orakel: 'annu', p, n}, min: 2});
};
GEN.w_annu = () => B.annu({p: pick([0.02, 0.03, 0.04, 0.05, 0.06, 0.08]), n: pick([10, 15, 20, 25, 30])});

const WIRT = [
  {f: 'Was ist Prim\u00e4renergie?', ok: ['Energie in der urspr\u00fcnglichen Form, etwa Wind, Sonne, Erd\u00f6l', 'Definition aus Woche 1.'],
    falsch: [['Energie beim Verbraucher, etwa Strom aus der Steckdose oder W\u00e4rme im Haus', 'Das ist Endenergie.'], ['Energie nach dem Kraftwerk, etwa Strom am Generator', 'Das ist Sekund\u00e4renergie.'], ['Nur fossile Energietr\u00e4ger wie Kohle, Erd\u00f6l und Gas', 'Erneuerbare geh\u00f6ren auch dazu.']],
    h: 'Prim\u00e4r, Sekund\u00e4r, End-, Nutzenergie: die Kette vom Rohstoff bis zum Nutzen.', z: 'Unterscheide nach dem Ort in der Umwandlungskette.'},
  {f: 'Welche mittlere Temperatur h\u00e4tte die Erde ohne Treibhauseffekt?', ok: ['Etwa minus 18 Grad statt plus 15 Grad', 'Woche 1, Aufgabe 2.'],
    falsch: [['Etwa 0 Grad statt plus 15 Grad', 'Zu warm.'], ['Etwa plus 5 Grad statt plus 15 Grad', 'Zu warm.'], ['Etwa minus 50 Grad statt plus 15 Grad', 'Zu kalt.']],
    h: 'Der nat\u00fcrliche Treibhauseffekt macht etwa 33 Kelvin aus.', z: 'Heute rund plus 15 Grad.'},
  {f: 'Was sagen die Energieperspektiven 2050+ zum Strombedarf der Schweiz?', ok: ['Er steigt, weil W\u00e4rme und Mobilit\u00e4t elektrisch werden', 'W\u00e4rmepumpen und Elektroautos ersetzen fossile Energietr\u00e4ger.'],
    falsch: [['Er sinkt, weil alle Ger\u00e4te effizienter werden', 'Effizienz wirkt, aber die Elektrifizierung \u00fcberwiegt.'], ['Er bleibt gleich, Mehrbedarf und Sparen heben sich auf', 'Gegenteil der Szenarien.'], ['Er sinkt wegen des Ausstiegs aus der Kernenergie', 'Der Ausstieg betrifft die Erzeugung, nicht den Bedarf.']],
    h: 'Sektorkopplung: Was fr\u00fcher \u00d6l und Gas war, wird Strom.', z: 'Denk an W\u00e4rmepumpe und E-Auto.'},
  {f: 'Welche drei Kraftwerksarten dominieren laut Energieperspektiven 2050+ das Schweizer Stromsystem?', ok: ['Wasserkraft, Photovoltaik, Windkraft', 'Woche 1, Aufgabe 5.'],
    falsch: [['Wasserkraft, Kernkraft, Gas', 'Kernkraft l\u00e4uft aus.'], ['Photovoltaik, Gas, Biomasse und Holz', 'Wasserkraft bleibt das R\u00fcckgrat.'], ['Wasserkraft, Geothermie, Kohle', 'Kohle spielt keine Rolle.']],
    h: 'Bestehendes R\u00fcckgrat plus die zwei stark wachsenden Erneuerbaren.', z: 'PV soll die zweitwichtigste Quelle werden.'},
  {f: 'Was beschreibt die Energier\u00fccklaufzeit (EPBT)?', ok: ['Bis die Anlage die Energie f\u00fcr Herstellung, Bau und R\u00fcckbau erzeugt hat', '$EPBT = \\frac{E_{input}}{E_{saved}}$.'],
    falsch: [['Bis die Investition \u00fcber den Verkauf des Stroms vollst\u00e4ndig amortisiert ist', 'Das ist die finanzielle Amortisationszeit.'], ['Die Lebensdauer der Module bis zum Ersatz', 'Die ist viel l\u00e4nger.'], ['Die Zeit vom Baubeginn bis zur ersten Einspeisung', 'Hat mit Energiebilanz nichts zu tun.']],
    h: 'Energie rein gegen Energie raus pro Jahr.', z: 'Bei PV einige Jahre, bei Wind wenige Monate.'}
];
GEN.w_begriff = () => ausListe('wirt', WIRT);

// ---------- 2 Photovoltaik: Strahlung und Solarzelle (Mertens Kap. 2 bis 4) ----------
const PSONNE = 3.845e26, HPL = 6.626e-34, CLICHT = 2.998e8, QE = 1.602e-19;
B.es = ({r}) => {
  const ok = PSONNE / (4 * PI * Math.pow(r * 1e9, 2));
  const o = (x, warum) => ({text: M(Q(x, 'Wm2')), wert: x, warum});
  return sc('pvstr', {
    frage: T`Die Sonne strahlt $P = 3.845\cdot10^{26}\,\mathrm W$ ab. Wie gross ist die Bestrahlungsst\u00e4rke im Abstand $r = ${zahl(r)}\cdot10^{6}\,\mathrm{km}$?`,
    ok: o(ok, 'Die Leistung verteilt sich auf die Kugeloberfl\u00e4che $4\\pi r^2$.'),
    falsch: [o(ok * 4, 'Kreisfl\u00e4che $\\pi r^2$ statt Kugeloberfl\u00e4che $4\\pi r^2$.'),
      o(ok * 2, 'Halbkugel $2\\pi r^2$ statt ganzer Kugel.'),
      o(ok * 1e6, 'Den Abstand in km statt in m eingesetzt.')],
    hinweis: T`$E_S = \frac{P_{Sonne}}{4\pi r^2}$, Abstand in Metern.`,
    zw: T`$4\pi r^2 = 4\pi\cdot(${zahl(r)}\cdot10^{9}\,\mathrm m)^2 = ${zahl(4 * PI * Math.pow(r * 1e9, 2) / 1e22, 4)}\cdot10^{22}\,\mathrm{m^2}$`,
    weg: [T`$E_S = \frac{3.845\cdot10^{26}}{${zahl(4 * PI * Math.pow(r * 1e9, 2) / 1e22, 4)}\cdot10^{22}} = ${Q(ok, 'Wm2', 4)}$.`, 'Erde im Mittel (149.6 Mio. km): 1367 W/m\u00b2.'],
    chk: {orakel: 'es', r}, min: 2});
};
GEN.p_es = () => B.es({r: pick([58, 108, 147, 149.6, 152, 228])});

B.am = ({gs}) => {
  const ok = 1 / Math.sin(rad(gs));
  const o = (x, warum) => ({text: M('AM\\,' + zahl(x, 3)), wert: x, warum});
  return sc('pvstr', {
    frage: T`Die Sonne steht $\gamma_S = ${fG(gs)}$ \u00fcber dem Horizont. Wie gross ist die Air Mass?`,
    ok: o(ok, 'Der Weg durch die Atmosph\u00e4re relativ zum senkrechten Weg: $\\frac{1}{\\sin\\gamma_S}$.'),
    falsch: [o(1 / Math.cos(rad(gs)), 'Kosinus statt Sinus. $\\gamma_S$ ist die H\u00f6he \u00fcber dem Horizont, nicht der Zenitwinkel.'),
      o(Math.sin(rad(gs)), 'Kehrwert vergessen. AM ist immer mindestens 1.'),
      o(90 / gs, 'Winkelverh\u00e4ltnis statt Sinus.')],
    hinweis: T`$AM = \frac{1}{\sin\gamma_S}$. AM 1.5 entspricht $\gamma_S \approx 41.8^\circ$ (STC).`,
    zw: T`$\sin ${fG(gs)} = ${zahl(Math.sin(rad(gs)), 4)}$`,
    weg: [T`$AM = \frac{1}{${zahl(Math.sin(rad(gs)), 4)}} = ${zahl(ok, 3)}$.`],
    chk: {orakel: 'am', gs}, min: 1});
};
GEN.p_am = () => B.am({gs: pick([15, 20, 25, 30, 41.8, 50, 60, 65])});

B.egen = ({gs, beta, edir, ediff}, fig) => {
  const d = edir * Math.sin(rad(gs + beta)) / Math.sin(rad(gs)), f = ediff * (1 + Math.cos(rad(beta))) / 2, ok = d + f;
  const o = (x, warum) => ({text: M(Q(x, 'Wm2')), wert: x, warum});
  return sc('pvstr', {
    fig: fig ? '' : T`Horizontal: direkt $E_{dir,H} = ${Q(edir, 'Wm2')}$, diffus $E_{diff,H} = ${Q(ediff, 'Wm2')}$. Sonnenh\u00f6he $\gamma_S = ${fG(gs)}$. Reflexion vernachl\u00e4ssigt.`,
    frage: T`Welche Bestrahlungsst\u00e4rke $E_{Gen}$ erh\u00e4lt ein Modul mit Neigung $\beta = ${fG(beta)}$ (Richtung Sonne)?`,
    ok: o(ok, 'Direktanteil mit $\\frac{\\sin(\\gamma_S + \\beta)}{\\sin\\gamma_S}$ umrechnen, Diffusanteil isotrop mit $\\frac{1 + \\cos\\beta}{2}$.'),
    falsch: [o(d + ediff, 'Diffusanteil voll \u00fcbernommen. Die geneigte Fl\u00e4che sieht nur einen Teil des Himmels.'),
      o(edir + f, 'Direktanteil nicht auf die Modulebene umgerechnet.'),
      o(edir * Math.cos(rad(gs + beta)) / Math.cos(rad(gs)) + f, 'Kosinus statt Sinus. Mit der Sonnenh\u00f6he \u00fcber dem Horizont gilt der Sinus.'),
      o(d + ediff * (1 - Math.cos(rad(beta))) / 2, '$\\frac{1 - \\cos\\beta}{2}$ ist der Faktor f\u00fcr die Bodenreflexion, nicht f\u00fcr den Himmel.')],
    hinweis: T`$E_{dir,Gen} = E_{dir,H}\frac{\sin(\gamma_S + \beta)}{\sin\gamma_S}$, $E_{diff,Gen} = E_{diff,H}\frac{1 + \cos\beta}{2}$.`,
    zw: T`$E_{dir,Gen} = ${Q(d, 'Wm2', 4)}$`,
    weg: [T`$E_{dir,Gen} = ${zahl(edir)}\cdot\frac{\sin ${fG(gs + beta)}}{\sin ${fG(gs)}} = ${Q(d, 'Wm2', 4)}$.`,
      T`$E_{diff,Gen} = ${zahl(ediff)}\cdot\frac{1 + \cos ${fG(beta)}}{2} = ${Q(f, 'Wm2', 4)}$.`, T`$E_{Gen} = ${Q(ok, 'Wm2')}$.`],
    chk: {orakel: 'egen', gs, beta, edir, ediff}, min: 3});
};
GEN.p_egen = () => B.egen({gs: pick([15, 20, 25, 30, 40, 50, 60]), beta: pick([15, 20, 30, 35, 45, 60]), edir: pick([200, 300, 500, 600, 700, 850]), ediff: pick([0, 100, 150, 200, 300])});

B.eopt = ({gs, eh}) => {
  const ok = [90 - gs, eh / Math.sin(rad(gs))];
  const t = w => T`$\beta = ${fG(w[0])}$, $E_{Gen} = ${Q(w[1], 'Wm2')}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('pvstr', {
    frage: T`Nur Direktstrahlung, $E_{G,H} = ${Q(eh, 'Wm2')}$ horizontal gemessen, Sonnenh\u00f6he $\gamma_S = ${fG(gs)}$. Welche Neigung ist optimal, und welche Bestrahlungsst\u00e4rke ergibt sich dort?`,
    ok: o(ok, 'Modul senkrecht zu den Strahlen: $\\beta = 90^\\circ - \\gamma_S$, dann $E = \\frac{E_H}{\\sin\\gamma_S}$.'),
    falsch: [o([gs, eh / Math.sin(rad(gs))], 'Neigung gleich Sonnenh\u00f6he. Senkrecht zu den Strahlen heisst $90^\\circ - \\gamma_S$.'),
      o([90 - gs, eh * Math.sin(rad(gs))], 'Mit $\\sin\\gamma_S$ multipliziert statt geteilt. Die geneigte Fl\u00e4che bekommt mehr als die horizontale.'),
      o([90 - gs, eh], 'Wert der horizontalen Fl\u00e4che \u00fcbernommen.'),
      o([gs, eh / Math.cos(rad(gs))], 'Winkel und Funktion verwechselt.')],
    hinweis: 'Woche 2, Aufgabe 3: Optimum, wenn die Strahlen senkrecht auf das Modul treffen.',
    zw: T`$\sin ${fG(gs)} = ${zahl(Math.sin(rad(gs)), 4)}$`,
    weg: [T`$\beta = 90^\circ - ${fG(gs)} = ${fG(90 - gs)}$.`, T`$E_{Gen} = \frac{${zahl(eh)}}{${zahl(Math.sin(rad(gs)), 4)}} = ${Q(ok[1], 'Wm2')}$.`],
    chk: {orakel: 'eopt', gs, eh}, min: 2});
};
GEN.p_eopt = () => B.eopt({gs: pick([20, 25, 30, 40, 50, 60]), eh: pick([300, 500, 650, 850])});

B.photon = ({lam, wg}) => {
  const e = HPL * CLICHT / (lam * 1e-9) / QE, ja = e >= wg ? 'ja' : 'nein';
  const t = (x, j) => T`$W_{Ph} = ${Q(x, 'eV')}$, ${j}`;
  const o = (x, j, warum) => ({text: t(x, j), wert: [x, j], warum});
  const nj = ja === 'ja' ? 'nein' : 'ja';
  return sc('pvstr', {
    frage: T`Reicht ein Photon mit $\lambda = ${zahl(lam)}\,\mathrm{nm}$, um bei einer Zelle mit Bandl\u00fccke $\Delta W_G = ${Q(wg, 'eV')}$ ein Elektron ins Leitungsband zu heben?`,
    ok: o(e, ja, 'Photonenenergie $\\frac{hc}{\\lambda}$ mit der Bandl\u00fccke vergleichen.'),
    falsch: [o(e, nj, 'Richtige Energie, falscher Schluss.'),
      o(e / (2 * PI), e / (2 * PI) >= wg ? 'ja' : 'nein', '$\\hbar$ statt $h$ eingesetzt.'),
      o(e * 1e-3, 'nein', 'Wellenl\u00e4nge in \u00b5m statt nm umgerechnet: Faktor 1000 daneben.'),
      o(e * QE * 1e19, e * QE * 1e19 >= wg ? 'ja' : 'nein', 'Joule nicht in eV umgerechnet, nur die Zehnerpotenz weggelassen.')],
    hinweis: T`$W_{Ph} = \frac{hc}{\lambda}$, in eV durch $q = 1.602\cdot10^{-19}\,\mathrm{As}$ teilen. Faustformel $\frac{1240}{\lambda/\mathrm{nm}}\,\mathrm{eV}$.`,
    zw: T`$W_{Ph} = \frac{6.626\cdot10^{-34}\cdot2.998\cdot10^{8}}{${zahl(lam)}\cdot10^{-9}}\,\mathrm J = ${zahl(e * QE * 1e19, 4)}\cdot10^{-19}\,\mathrm J$`,
    weg: [T`$W_{Ph} = ${zahl(e * QE * 1e19, 4)}\cdot10^{-19}\,\mathrm J = ${Q(e, 'eV')}$.`, T`Vergleich mit $${Q(wg, 'eV')}$: ${ja}. Der \u00dcberschuss geht als W\u00e4rme verloren (Thermalisierung).`],
    chk: {orakel: 'photon', lam, wg}, min: 2});
};
GEN.p_photon = () => B.photon({lam: pick([300, 400, 550, 700, 900, 1000, 1200, 1300]), wg: pick([1.12, 1.12, 1.42, 1.7])});

const PVSTR = [
  {f: 'Was bedeutet AM 1.5?', ok: ['Der Lichtweg ist 1.5-mal so lang wie bei senkrechter Sonne', '$AM = \\frac{1}{\\sin\\gamma_S}$.'],
    falsch: [['Die Bestrahlungsst\u00e4rke betr\u00e4gt 1.5 kW/m\u00b2 am Boden', 'AM ist ein Wegl\u00e4ngenverh\u00e4ltnis.'], ['Das Spektrum ausserhalb der Atmosph\u00e4re, ohne Absorption und Streuung', 'Das ist AM 0.'], ['Die Sonne steht 1.5 Grad \u00fcber dem Horizont', 'Dann w\u00e4re AM etwa 38.']],
    h: 'AM 0 ausserhalb, AM 1 senkrecht durch die Atmosph\u00e4re.', z: 'Kehrwert des Sinus der Sonnenh\u00f6he.'},
  {f: 'Was sind die Standard-Testbedingungen (STC)?', ok: ['1000 W/m\u00b2, Zelltemperatur 25 Grad, AM 1.5', 'Bezug f\u00fcr die Nennleistung in Wp.'],
    falsch: [['1367 W/m\u00b2, Zelltemperatur 25 Grad, AM 0', 'Das ist die Solarkonstante ausserhalb der Atmosph\u00e4re.'], ['1000 W/m\u00b2, Umgebung 20 Grad, AM 1', 'Zelltemperatur 25 Grad und AM 1.5.'], ['800 W/m\u00b2, Zelltemperatur 45 Grad, AM 1.5 bei Wind', 'Das sind eher NOCT-Bedingungen.']],
    h: 'Drei Gr\u00f6ssen: Einstrahlung, Temperatur, Spektrum.', z: 'Wp heisst Leistung bei STC.'},
  {f: 'Warum ist der spektrale Wirkungsgrad einer Solarzelle kleiner als 100 %?', ok: ['Photonen unter der Bandl\u00fccke gehen durch, dar\u00fcber wird der \u00dcberschuss W\u00e4rme', 'Woche 2, Aufgabe 5.'],
    falsch: [['Der Serienwiderstand der Zelle frisst den Grossteil der Leistung', 'Das ist ein elektrischer Verlust, kein spektraler.'], ['Die Oberfl\u00e4che reflektiert den Grossteil des einfallenden Lichts, trotz Antireflexschicht', 'Optischer Verlust, nicht spektral.'], ['Der F\u00fcllfaktor ist kleiner als 1 und begrenzt die Leistung', 'Das kommt erst beim theoretischen Wirkungsgrad dazu.']],
    h: 'Zu wenig Energie oder zu viel Energie pro Photon.', z: 'Zwei Effekte, beide h\u00e4ngen an der Bandl\u00fccke.'},
  {f: 'Wie entsteht die Raumladungszone am pn-\u00dcbergang?', ok: ['Ladungen diffundieren, die zur\u00fcckbleibenden Ionen bilden ein Gegenfeld', 'Gleichgewicht von Diffusions- und Feldstrom.'],
    falsch: [['Das Licht erzeugt Ladungen, die sich an der Grenze sammeln', 'Die RLZ existiert auch im Dunkeln.'], ['Eine von aussen angelegte Spannung trennt die Gebiete', 'Sie entsteht ohne \u00e4ussere Spannung.'], ['Rekombination an den Kontakten l\u00e4dt die Grenzschicht auf, bis der Strom stoppt', 'Die RLZ liegt am \u00dcbergang, nicht an den Kontakten.']],
    h: 'Konzentrationsgef\u00e4lle treibt Diffusion, Raumladung erzeugt ein Gegenfeld.', z: 'Ortsfeste Donator- und Akzeptorionen.'},
  {f: 'Wie \u00e4ndert sich eine Si-Zelle bei steigender Temperatur?', ok: ['Leerlaufspannung und Leistung sinken, der Strom steigt leicht', 'Etwa minus 0.4 % Leistung pro Kelvin.'],
    falsch: [['Alles steigt, weil bei W\u00e4rme mehr Ladungstr\u00e4ger frei werden und leiten', 'Die Spannung sinkt deutlich.'], ['Nur der Kurzschlussstrom sinkt, die Spannung bleibt', 'Der Strom steigt leicht, die Spannung sinkt.'], ['Nichts, Silizium ist \u00fcber den Bereich temperaturstabil', 'Die Bandl\u00fccke schrumpft mit der Temperatur.']],
    h: 'Die Bandl\u00fccke wird mit der Temperatur kleiner.', z: 'Darum z\u00e4hlt bei der Strangl\u00e4nge der kalte Wintertag.'}
];
GEN.p_begriff = () => ausListe('pvstr', PVSTR);

// ---------- 3 Photovoltaik: Modul, Generator, Ertrag (Mertens Kap. 6, 7, 10) ----------
B.ffeta = ({ul, ik, umpp, impp, a}) => {
  const pm = umpp * impp, ff = pm / (ul * ik), eta = pm / (1000 * a), ok = [ff, eta];
  const t = w => T`$FF = ${zahl(w[0], 3)}$, $\eta = ${pc(w[1])}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('pvanl', {
    frage: T`Modul bei STC: $U_L = ${fV(ul)}$, $I_K = ${fA(ik)}$, $U_{MPP} = ${fV(umpp)}$, $I_{MPP} = ${fA(impp)}$, Fl\u00e4che $${Q(a, 'm2')}$. Wie gross sind F\u00fcllfaktor und Wirkungsgrad?`,
    ok: o(ok, '$FF = \\frac{U_{MPP}I_{MPP}}{U_LI_K}$, $\\eta = \\frac{P_{MPP}}{E\\,A}$ mit $E = 1000\\,\\mathrm{W/m^2}$.'),
    falsch: [o([ff, ul * ik / (1000 * a)], 'Wirkungsgrad mit $U_LI_K$ statt mit $P_{MPP}$. Diese Leistung erreicht das Modul nie.'),
      o([umpp / ul, eta], 'F\u00fcllfaktor nur aus den Spannungen. Er ist ein Fl\u00e4chenverh\u00e4ltnis von Leistungen.'),
      o([1 / ff, eta], 'Kehrwert. Der F\u00fcllfaktor ist immer kleiner als 1.'),
      o([ff, pm / (1367 * a)], 'Mit der Solarkonstante statt mit 1000 W/m\u00b2 gerechnet.')],
    hinweis: 'F\u00fcllfaktor typisch 0.7 bis 0.8 f\u00fcr Silizium.',
    zw: T`$P_{MPP} = ${fW(pm)}$`,
    weg: [T`$FF = \frac{${fW(pm)}}{${zahl(ul)}\cdot${zahl(ik)}\,\mathrm W} = ${zahl(ff, 3)}$.`, T`$\eta = \frac{${fW(pm)}}{1000\cdot${zahl(a)}\,\mathrm W} = ${pc(eta)}$.`],
    chk: {orakel: 'ffeta', ul, ik, umpp, impp, a}, min: 2});
};
GEN.a_ff = () => { const ul = pick([37.5, 40.2, 41.5, 45.6]), ik = pick([9.1, 9.8, 10.5, 11.2]); const umpp = r6(+(ul * pick([0.8, 0.82, 0.84])).toFixed(1)), impp = r6(+(ik * pick([0.92, 0.94, 0.95])).toFixed(2)); return B.ffeta({ul, ik, umpp, impp, a: pick([1.6, 1.7, 1.8, 1.95, 2.0])}); };

B.ertrag = ({e, yf, eta}, fig) => {
  const p = e / yf, a = p / eta, ok = [p, a];
  const t = w => T`$P_{n} = ${Q(w[0], 'kWp')}$, $A = ${Q(w[1], 'm2')}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('pvanl', {
    fig: fig ? '' : T`Ein Haushalt braucht $${zahl(e)}\,\mathrm{kWh}$ pro Jahr. Spezifischer Ertrag $Y_F = ${Q(yf, 'kWhkWp')}$, Modulwirkungsgrad $${pc(eta)}$.`,
    frage: 'Welche Nennleistung deckt den Bedarf bilanziell, und welche Modulfl\u00e4che braucht es?',
    ok: o(ok, '$P_n = \\frac{E}{Y_F}$, die Fl\u00e4che aus $P_n = \\eta A\\cdot1\\,\\mathrm{kW/m^2}$.'),
    falsch: [o([p, p * eta], 'Mit dem Wirkungsgrad multipliziert statt geteilt.'),
      o([p, p / eta * 1000], 'Bei der Fl\u00e4che mit 1 W/m\u00b2 statt 1 kW/m\u00b2 gerechnet.'),
      o([e / yf / eta, e / yf / eta / eta], 'Den Wirkungsgrad schon in die Leistung genommen. $Y_F$ bezieht sich auf Wp.'),
      o([e / 8760, e / 8760 / eta], 'Durch 8760 h geteilt: Das w\u00e4re Dauerbetrieb mit Nennleistung.')],
    hinweis: T`$Y_F = \frac{E_{real}}{P_{n,PV}}$ in kWh/kWp entspricht den Volllaststunden.`,
    zw: T`$P_n = \frac{${zahl(e)}}{${zahl(yf)}}\,\mathrm{kWp}$`,
    weg: [T`$P_n = ${Q(p, 'kWp')}$.`, T`$A = \frac{P_n}{\eta\cdot1\,\mathrm{kW/m^2}} = \frac{${zahl(p, 3)}}{${zahl(eta)}}\,\mathrm{m^2} = ${Q(a, 'm2')}$.`],
    chk: {orakel: 'ertrag', e, yf, eta}, min: 2});
};
GEN.a_ertrag = () => B.ertrag({e: pick([3500, 4500, 5000, 8000]), yf: pick([900, 950, 1000, 1100, 1200]), eta: pick([0.15, 0.18, 0.2, 0.21])});

B.pr = ({pn, hgen, ereal}) => {
  const ei = pn * hgen, ok = [ereal / ei, ereal / pn];
  const t = w => T`$PR = ${pc(w[0])}$, $Y_F = ${Q(w[1], 'kWhkWp')}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('pvanl', {
    frage: T`Eine $${Q(pn, 'kWp')}$-Anlage erh\u00e4lt in Modulebene $H_{G,Gen} = ${Q(hgen, 'kWhm2')}$ pro Jahr und liefert $${zahl(ereal)}\,\mathrm{kWh}$. Wie gross sind Performance Ratio und spezifischer Ertrag?`,
    ok: o(ok, '$E_{ideal} = P_n\\frac{H_{G,Gen}}{1\\,\\mathrm{kW/m^2}}$, $PR = \\frac{E_{real}}{E_{ideal}}$, $Y_F = \\frac{E_{real}}{P_n}$.'),
    falsch: [o([ereal / (pn * hgen * 1.15), ereal / pn], 'Mit der horizontalen statt der Modulebene gerechnet oder einen Strahlungsgewinn doppelt gez\u00e4hlt.'),
      o([pn * hgen / ereal, ereal / pn], 'Kehrwert. PR ist real durch ideal und bleibt unter 1.'),
      o([ereal / ei, hgen], 'Spezifischer Ertrag mit der Einstrahlung verwechselt.'),
      o([ereal / ei * 0.18 / 0.18 * 0.9, ereal / pn * 0.9], 'Zus\u00e4tzlich mit 90 % Wechselrichter gerechnet. Der steckt schon in $E_{real}$.')],
    hinweis: 'Bei STC liefert jede kWh/m\u00b2 Einstrahlung pro kWp genau 1 kWh. Darum $E_{ideal} = P_n\\cdot H_{G,Gen}$ (Zahlenwerte).',
    zw: T`$E_{ideal} = ${zahl(pn)}\cdot${zahl(hgen)} = ${zahl(ei)}\,\mathrm{kWh}$`,
    weg: [T`$PR = \frac{${zahl(ereal)}}{${zahl(ei)}} = ${pc(ok[0])}$.`, T`$Y_F = \frac{${zahl(ereal)}}{${zahl(pn)}} = ${Q(ok[1], 'kWhkWp')}$.`],
    chk: {orakel: 'pr', pn, hgen, ereal}, min: 2});
};
GEN.a_pr = () => { const pn = pick([5, 9, 10, 12, 30]), hgen = pick([1150, 1300, 1464, 1600]); return B.pr({pn, hgen, ereal: Math.round(pn * hgen * pick([0.72, 0.75, 0.78, 0.81, 0.84]) / 10) * 10}); };

const nmodWerte = ({uwrmax, umppmin, ul, umpp, tk, tmin, tmax}) => {
  const ulk = ul * (1 + tk * (tmin - 25)), umw = umpp * (1 + tk * (tmax - 25));
  return {ulk, umw, nmax: Math.floor(uwrmax / ulk + 1e-9), nmin: Math.ceil(umppmin / umw - 1e-9)};
};
B.nmod = (d, fig) => {
  const w = nmodWerte(d), ok = [w.nmin, w.nmax];
  const t = x => `$n_{min} = ${x[0]}$, $n_{max} = ${x[1]}$`;
  const o = (x, warum) => ({text: t(x), wert: x, warum});
  const stc = [Math.ceil(d.umppmin / d.umpp), Math.floor(d.uwrmax / d.ul)];
  const tausch = [Math.ceil(d.umppmin / (d.umpp * (1 + d.tk * (d.tmin - 25)))), Math.floor(d.uwrmax / (d.ul * (1 + d.tk * (d.tmax - 25))))];
  return sc('pvanl', {
    fig: fig ? '' : T`Wechselrichter: $U_{WR,max} = ${fV(d.uwrmax)}$, MPP-Bereich ab $U_{MPP,WR,min} = ${fV(d.umppmin)}$. Modul bei STC: $U_L = ${fV(d.ul)}$, $U_{MPP} = ${fV(d.umpp)}$, Temperaturkoeffizient der Spannung $${zahl(d.tk * 100)}\,\%/\mathrm K$. Zelltemperatur $${Q(d.tmin, 'degC')}$ bis $${Q(d.tmax, 'degC')}$.`,
    frage: 'Wie viele Module d\u00fcrfen h\u00f6chstens und m\u00fcssen mindestens in Serie geschaltet werden?',
    ok: o(ok, 'Maximum aus der Leerlaufspannung am kalten Tag (abrunden), Minimum aus der MPP-Spannung am heissen Tag (aufrunden).'),
    falsch: [o(stc, 'Bei STC gerechnet. Die Spannung h\u00e4ngt stark von der Temperatur ab.'),
      o(tausch, 'Temperaturen vertauscht: Die h\u00f6chste Spannung tritt bei K\u00e4lte auf.'),
      o([w.nmin, Math.ceil(d.uwrmax / w.ulk)], 'Beim Maximum aufgerundet. Dann \u00fcberschreitet der Strang die zul\u00e4ssige Spannung.'),
      o([Math.ceil(d.umppmin / w.ulk), Math.floor(d.uwrmax / w.umw)], 'Leerlauf- und MPP-Spannung vertauscht.')],
    hinweis: T`$n_{max} = \frac{U_{WR,max}}{U_L(\vartheta_{min})}$ abrunden, $n_{min} = \frac{U_{MPP,WR,min}}{U_{MPP}(\vartheta_{max})}$ aufrunden, $U(\vartheta) = U_{STC}(1 + TK(\vartheta - 25^\circ\mathrm C))$.`,
    zw: T`$U_L(${zahl(d.tmin)}^\circ\mathrm C) = ${fV(w.ulk)}$, $U_{MPP}(${zahl(d.tmax)}^\circ\mathrm C) = ${fV(w.umw)}$`,
    weg: [T`$n_{max} = \frac{${zahl(d.uwrmax)}}{${zahl(w.ulk, 4)}} = ${zahl(d.uwrmax / w.ulk, 4)}$, abgerundet $${w.nmax}$.`,
      T`$n_{min} = \frac{${zahl(d.umppmin)}}{${zahl(w.umw, 4)}} = ${zahl(d.umppmin / w.umw, 4)}$, aufgerundet $${w.nmin}$.`],
    chk: {orakel: 'nmod', uwrmax: d.uwrmax, umppmin: d.umppmin, ul: d.ul, umpp: d.umpp, tk: d.tk, tmin: d.tmin, tmax: d.tmax}, min: 4});
};
const nmodZufall = () => ({uwrmax: pick([600, 800, 1000]), umppmin: pick([150, 200, 250, 320]), ul: pick([37.5, 40.2, 41.5, 45.6]), umpp: pick([31.2, 33.0, 34.1, 37.8]), tk: pick([-0.003, -0.0035, -0.004]), tmin: -10, tmax: pick([60, 70, 75])});
GEN.a_nmod = () => { const d = nmodZufall(); if (d.umpp >= d.ul) return null; const w = nmodWerte(d); return w.nmin < w.nmax ? B.nmod(d) : null; };

B.nstr = ({iwr, impp}) => {
  const ok = Math.floor(iwr / (1.25 * impp) + 1e-9);
  const o = (x, warum) => ({text: M(String(x)), wert: x, warum});
  return sc('pvanl', {
    frage: T`Der Wechselrichter darf am DC-Eingang h\u00f6chstens $${fA(iwr)}$ f\u00fchren. Pro Strang $I_{MPP} = ${fA(impp)}$. Wie viele Str\u00e4nge sind h\u00f6chstens zul\u00e4ssig?`,
    ok: o(ok, '$I_{Strang,max} = 1.25\\,I_{MPP}$, dann abrunden.'),
    falsch: [o(Math.floor(iwr / impp + 1e-9), 'Ohne Sicherheitsfaktor 1.25 f\u00fcr hohe Einstrahlung und Temperatur.'),
      o(Math.ceil(iwr / (1.25 * impp) - 1e-9), 'Aufgerundet. Dann wird der Maximalstrom \u00fcberschritten.'),
      o(Math.floor(1.25 * iwr / impp + 1e-9), 'Den Faktor 1.25 auf die falsche Seite gesetzt.'),
      o(ok + 1, 'Einen Strang zu viel: Das Ergebnis aufgerundet statt abgerundet.'), o(Math.max(ok - 1, 0), 'Einen Strang zu wenig: Abrunden reicht, keine zus\u00e4tzliche Reserve.'), o(2 * ok, 'Verdoppelt.')],
    hinweis: T`$n_{Strang} \le \frac{I_{WR,max}}{1.25\,I_{MPP}}$ (Folie Stromdimensionierung).`,
    zw: T`$1.25\cdot${zahl(impp)} = ${fA(1.25 * impp)}$`,
    weg: [T`$\frac{${zahl(iwr)}}{${zahl(1.25 * impp, 4)}} = ${zahl(iwr / (1.25 * impp), 4)}$, abgerundet $${ok}$.`],
    chk: {orakel: 'nstr', iwr, impp}, min: 1});
};
GEN.a_nstr = () => B.nstr({iwr: pick([20, 25, 30, 34, 40, 60, 80, 120]), impp: pick([8.5, 9.0, 9.4, 10.2, 11])});

B.schatten = ({n, m, u0, umpp}) => {
  const ush = n * umpp - (n - 1) * u0, ok = [ush, 1 / m];
  const t = w => T`$U_{versch} = ${fV(w[0])}$, Leistung $-${pc(w[1])}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('pvanl', {
    frage: T`Generator aus ${m} parallelen Str\u00e4ngen mit je ${n} Modulen ($U_0 = ${fV(u0)}$, $U_{MPP} = ${fV(umpp)}$), keine Bypassdioden. Ein Modul wird ganz verschattet. Welche Spannung liegt am verschatteten Modul, und um wie viel sinkt die Leistung?`,
    ok: o(ok, 'Der Strang mit dem verschatteten Modul liefert keinen Strom. Seine \u00fcbrigen Module stehen im Leerlauf, die Strangspannung ist durch die parallelen Str\u00e4nge vorgegeben.'),
    falsch: [o([0, 1 / m], 'Null angenommen. Das Modul sperrt, an ihm liegt die Differenz zur Strangspannung, negativ.'),
      o([-umpp, 1 / (m * n)], 'Nur das eine Modul fehlt? Ohne Bypassdiode f\u00e4llt der ganze Strang aus.'),
      o([ush, 1 / (m * n)], 'Spannung stimmt, aber ohne Bypassdiode f\u00e4llt der ganze Strang aus, nicht nur ein Modul.'),
      o([(n - 1) * umpp - n * umpp, 1 / m], 'Die \u00fcbrigen Module mit MPP-Spannung gerechnet. Ohne Strom stehen sie im Leerlauf.')],
    hinweis: 'Woche 3, Aufgabe 1: Masche \u00fcber den verschatteten Strang, parallel zu den gesunden Str\u00e4ngen.',
    zw: T`gesunder Strang: $${n}\cdot${zahl(umpp)} = ${fV(n * umpp)}$`,
    weg: [T`$${n - 1}\cdot${zahl(u0)} + U_{versch} = ${fV(n * umpp)}$ \u21d2 $U_{versch} = ${fV(ush)}$.`, T`Ein Strang von ${m} f\u00e4llt aus: $-${pc(1 / m)}$. Abhilfe: Bypassdioden, Multi-String-Wechselrichter.`],
    chk: {orakel: 'schatten', n, m, u0, umpp}, min: 3});
};
GEN.a_schatten = () => {
  const d = {n: pick([8, 10, 12, 14]), m: pick([2, 3, 4]), u0: pick([38, 40, 42, 45]), umpp: pick([31, 33, 34, 36])};
  // nur Zahlen, bei denen das verschattete Modul wirklich sperrt (negative Spannung)
  return d.n * d.umpp < (d.n - 1) * d.u0 ? B.schatten(d) : null;
};

const PVANL = [
  {f: 'Wozu dienen Bypassdioden im Modul?', ok: ['Sie \u00fcberbr\u00fccken eine verschattete Zellgruppe und verhindern Hot Spots', 'Bei 60 Zellen typisch 3 Dioden.'],
    falsch: [['Sie verhindern R\u00fcckstr\u00f6me aus dem Netz in die Module', 'Das macht der Wechselrichter.'], ['Sie erh\u00f6hen die Leerlaufspannung des ganzen Strangs bei schwachem Licht am Morgen', 'Sie sind im Normalbetrieb gesperrt.'], ['Sie ersetzen den MPP-Tracker bei Teilverschattung', 'Der Tracker sucht den Arbeitspunkt.']],
    h: 'Eine verschattete Zelle in Serie wird in Sperrrichtung betrieben.', z: 'Denk an den Strom, der durch alle Zellen gleich sein muss.'},
  {f: 'Was beschreibt die Performance Ratio?', ok: ['Realer durch idealen Ertrag, also alle Verluste der Anlage', 'Gute Anlagen \u00fcber 0.8.'],
    falsch: [['Den Modulwirkungsgrad unter Standard-Testbedingungen', 'PR ist unabh\u00e4ngig vom Modulwirkungsgrad.'], ['Den Jahresertrag pro installiertes kWp', 'Das ist der spezifische Ertrag $Y_F$.'], ['Den Anteil der Direktstrahlung an der gesamten Globalstrahlung am Standort', 'Hat mit Verlusten nichts zu tun.']],
    h: 'Real durch ideal.', z: 'Kaum abh\u00e4ngig vom Standort, darum gut als Qualit\u00e4tsmass.'},
  {f: 'Was sagt der Auslegungsfaktor $SR_{AC} = \\frac{P_{STC}}{P_{AC,N}}$?', ok: ['PV-Leistung zu Wechselrichterleistung, leicht \u00fcber 1 ist oft g\u00fcnstig', 'Mertens Kap. 7.'],
    falsch: [['Den Wirkungsgrad des Wechselrichters bei Nennlast', 'Das ist ein Gr\u00f6ssenverh\u00e4ltnis.'], ['Die Anzahl Module pro Strang im Verh\u00e4ltnis zur Spannung', 'Das ist die Spannungsdimensionierung.'], ['Ein Verh\u00e4ltnis, das genau 1 sein muss, sonst droht dem Wechselrichter \u00dcberlast', 'Die Folie zeigt ein Optimum um 1, aber kein Muss.']],
    h: 'Leistungsdimensionierung, Schritt 1.', z: 'Generator gegen Wechselrichter.'},
  {f: 'Warum braucht eine PV-Anlage einen MPP-Tracker?', ok: ['Der MPP wandert mit Einstrahlung und Temperatur, der Tracker folgt', 'DC/DC-Wandler oder Wechselrichter-Eingang.'],
    falsch: [['Er h\u00e4lt die Netzfrequenz trotz schwankender Einstrahlung auf genau 50 Hz konstant', 'Das macht der Wechselrichter-Ausgang.'], ['Er f\u00fchrt die Module dem Sonnenstand nach', 'Das ist ein mechanischer Tracker.'], ['Er schaltet die Bypassdioden bei Verschattung', 'Die schalten selbst.']],
    h: 'Ein fester Widerstand trifft nur bei einer Einstrahlung den MPP.', z: 'Folie Anschluss einer Last.'}
];
GEN.a_begriff = () => ausListe('pvanl', PVANL);

// ---------- 4 Windkraft (Quaschning Kap. 6) ----------
B.pwind = ({d, v, rho, eta}, fig) => {
  const a = PI * d * d / 4, pz = 0.5 * rho * a * v * v * v, ok = pz * eta;
  const o = (x, warum) => ({text: M(fW(x)), wert: x, warum});
  return sc('wind', {
    fig: fig ? '' : T`Windrad mit Rotordurchmesser $${Q(d, 'm')}$, Wirkungsgrad $${pc(eta)}$, Luftdichte $${zahl(rho)}\,\mathrm{kg/m^3}$.`,
    frage: T`Welche elektrische Leistung liefert es bei $v = ${Q(v, 'ms')}$?`,
    ok: o(ok, '$P = \\eta\\cdot\\frac12\\rho A v^3$ mit der Rotorfl\u00e4che $A = \\frac{\\pi d^2}{4}$.'),
    falsch: [o(pz, 'Das ist die zugef\u00fchrte Windleistung. Der Wirkungsgrad fehlt.'),
      o(0.5 * rho * PI * d * d * v * v * v * eta, 'Den Durchmesser als Radius eingesetzt: Fl\u00e4che 4-mal zu gross.'),
      o(0.5 * rho * a * v * v * eta, 'Nur $v^2$ wie bei der kinetischen Energie. Der Massenstrom bringt das dritte $v$.'),
      o(rho * a * v * v * v * eta, 'Den Faktor $\\frac12$ vergessen.')],
    hinweis: T`$P_{zu} = \frac12\rho A v^3$: kinetische Energie $\frac12 m v^2$ mal Massenstrom $\rho A v$.`,
    zw: T`$A = ${Q(a, 'm2', 4)}$, $P_{zu} = ${fW(pz)}$`,
    weg: [T`$P_{zu} = \frac12\cdot${zahl(rho)}\cdot${zahl(a, 4)}\cdot${zahl(v)}^3 = ${fW(pz)}$.`, T`$P = ${zahl(eta)}\cdot P_{zu} = ${fW(ok)}$.`],
    chk: {orakel: 'pwind', d, v, rho, eta}, min: 2});
};
GEN.n_p = () => B.pwind({d: pick([40, 60, 82, 101, 126, 164]), v: pick([5, 6, 7, 8, 10, 11, 12]), rho: pick([1.2, 1.225, 1.29]), eta: pick([0.35, 0.39, 0.4, 0.45])});

B.vlog = ({v1, h1, h2, z0}) => {
  const ok = v1 * Math.log(h2 / z0) / Math.log(h1 / z0);
  const o = (x, warum) => ({text: M(Q(x, 'ms')), wert: x, warum});
  return sc('wind', {
    frage: T`In $h_1 = ${Q(h1, 'm')}$ wird $v_1 = ${Q(v1, 'ms')}$ gemessen. Rauigkeitsl\u00e4nge $z_0 = ${Q(z0, 'm')}$. Wie gross ist die Windgeschwindigkeit auf Nabenh\u00f6he $h_2 = ${Q(h2, 'm')}$?`,
    ok: o(ok, 'Logarithmisches Windprofil: $v_2 = v_1\\frac{\\ln(h_2/z_0)}{\\ln(h_1/z_0)}$.'),
    falsch: [o(v1 * h2 / h1, 'Linear mit der H\u00f6he skaliert. Das Profil ist logarithmisch.'),
      o(v1 * Math.log(h2 / h1), '$\\ln\\frac{h_2}{h_1}$ ist nicht das Verh\u00e4ltnis zweier Logarithmen.'),
      o(v1 * Math.log(h1 / z0) / Math.log(h2 / z0), 'Bruch umgekehrt: Oben weht es st\u00e4rker, nicht schw\u00e4cher.'),
      o(v1 * Math.pow(h2 / h1, 1 / 3), 'Exponent 1/3 geraten. In der Vorlesung gilt das logarithmische Profil.')],
    hinweis: T`$v_2 = v_1\frac{\ln\frac{h_2}{z_0}}{\ln\frac{h_1}{z_0}}$, $z_0$ klein \u00fcber Wasser, gross \u00fcber Wald und Stadt.`,
    zw: T`$\ln\frac{${zahl(h2)}}{${zahl(z0)}} = ${zahl(Math.log(h2 / z0), 4)}$, $\ln\frac{${zahl(h1)}}{${zahl(z0)}} = ${zahl(Math.log(h1 / z0), 4)}$`,
    weg: [T`$v_2 = ${zahl(v1)}\cdot\frac{${zahl(Math.log(h2 / z0), 4)}}{${zahl(Math.log(h1 / z0), 4)}} = ${Q(ok, 'ms')}$.`, T`Leistung steigt mit $v^3$: Faktor $${zahl(Math.pow(ok / v1, 3), 3)}$.`],
    chk: {orakel: 'vlog', v1, h1, h2, z0}, min: 2});
};
GEN.n_log = () => B.vlog({v1: pick([3, 4, 4.5, 5, 6]), h1: 10, h2: pick([50, 80, 100, 120, 140]), z0: pick([0.005, 0.01, 0.03, 0.1, 0.4, 1])});

B.cp = ({x}) => {
  const ok = 0.5 * (1 + x) * (1 - x * x);
  const o = (w, warum) => ({text: M('c_p = ' + zahl(w, 3)), wert: w, warum});
  return sc('wind', {
    frage: T`Der Rotor bremst den Wind auf $v_3 = ${zahl(x, 3)}\,v_1$ ab. Wie gross ist der Leistungsbeiwert $c_p$?`,
    ok: o(ok, '$c_p = \\frac12\\left(1 + \\frac{v_3}{v_1}\\right)\\left(1 - \\frac{v_3^2}{v_1^2}\\right)$. Maximum 0.593 bei $\\frac{v_3}{v_1} = \\frac13$.'),
    falsch: [o(1 - x * x, 'Den Faktor $\\frac12(1 + \\frac{v_3}{v_1})$ f\u00fcr die Geschwindigkeit am Rotor vergessen.'),
      o(0.5 * (1 + x) * (1 - x), 'Die Klammer nicht quadriert.'),
      o(1 - x, 'Lineare Abnahme. Leistung h\u00e4ngt quadratisch und \u00fcber den Massenstrom ab.'),
      o(16 / 27, 'Das ist das Betz-Maximum, gilt nur bei $\\frac{v_3}{v_1} = \\frac13$.')],
    hinweis: T`Am Rotor $v_2 = \frac{v_1 + v_3}{2}$, Massenstrom $\rho A v_2$, entnommene Leistung $\frac12\dot m(v_1^2 - v_3^2)$.`,
    zw: T`$1 + ${zahl(x, 3)} = ${zahl(1 + x, 4)}$, $1 - ${zahl(x, 3)}^2 = ${zahl(1 - x * x, 4)}$`,
    weg: [T`$c_p = \frac12\cdot${zahl(1 + x, 4)}\cdot${zahl(1 - x * x, 4)} = ${zahl(ok, 3)}$.`],
    chk: {orakel: 'cp', x}, min: 2});
};
GEN.n_cp = () => B.cp({x: pick([0.2, 0.25, 1 / 3, 0.4, 0.5, 0.6, 0.7])});

B.tip = ({n, d}) => {
  const v = 2 * PI * n / 60 * d / 2, ok = [v, v * 3.6];
  const t = w => T`$${Q(w[0], 'ms')} = ${Q(w[1], 'kmh')}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('wind', {
    frage: T`Rotordurchmesser $${Q(d, 'm')}$, Drehzahl $${Q(n, 'rpm')}$. Wie schnell sind die Blattspitzen?`,
    ok: o(ok, '$v = \\omega r = 2\\pi\\frac{n}{60}\\frac d2$.'),
    falsch: [o([2 * v, 7.2 * v], 'Mit dem Durchmesser statt dem Radius gerechnet.'),
      o([v * 60, v * 216], 'Drehzahl pro Minute nicht in pro Sekunde umgerechnet.'),
      o([v / (2 * PI), v / (2 * PI) * 3.6], '$2\\pi$ vergessen: $n$ ist keine Winkelgeschwindigkeit.'),
      o([v, v / 3.6], 'Falsch in km/h umgerechnet: mal 3.6, nicht durch.')],
    hinweis: 'Woche 4, Aufgabe 3c: Vestas V164 bei 12.1 U/min, etwa 104 m/s.',
    zw: T`$\omega = 2\pi\frac{${zahl(n)}}{60} = ${zahl(2 * PI * n / 60, 4)}\,\mathrm{s^{-1}}$`,
    weg: [T`$v = ${zahl(2 * PI * n / 60, 4)}\cdot${zahl(d / 2)} = ${Q(v, 'ms')} = ${Q(v * 3.6, 'kmh')}$.`],
    chk: {orakel: 'tip', n, d}, min: 1});
};
GEN.n_tip = () => B.tip({n: pick([10, 12.1, 14, 16, 20, 25]), d: pick([60, 82, 101, 126, 164])});

B.vls = ({pn, e, capex, n}) => {
  const h = e * 1e3 / pn, ke = capex * pn / (n * e * 1e3), ok = [h, ke];
  const t = w => T`$${zahl(w[0])}\,\mathrm h$, $k_E = ${Q(w[1] * 100, 'Rpk')}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('wind', {
    frage: T`Eine $${fW(pn * 1000)}$-Anlage erzeugt $${zahl(e)}\,\mathrm{MWh}$ pro Jahr. Investition $${zahl(capex)}\,\mathrm{CHF/kW}$, $${n}$ Jahre, ohne Zins und Betriebskosten. Volllaststunden und Stromgestehungskosten?`,
    ok: o(ok, 'Volllaststunden $= \\frac{E}{P_N}$, $k_E = \\frac{\\text{Investition}}{n\\,E}$.'),
    falsch: [o([h / 8760, ke], 'Das ist der Kapazit\u00e4tsfaktor, keine Stundenzahl.'),
      o([h, ke * n], 'Investition durch die Jahresenergie statt durch die Energie \u00fcber die Lebensdauer.'),
      o([8760 - h, ke], 'Die Stunden ohne Volllast gez\u00e4hlt.'),
      o([h, capex / (n * e)], 'kW und kWh nicht konsistent: Investition pro kW durch MWh geteilt.')],
    hinweis: 'Gute Windstandorte in der Schweiz: rund 2000 Volllaststunden, etwa doppelt so viel wie PV im Mittelland.',
    zw: T`$E = ${zahl(e * 1000)}\,\mathrm{kWh}$, Investition $${zahl(capex * pn)}\,\mathrm{CHF}$`,
    weg: [T`$\frac{${zahl(e * 1000)}\,\mathrm{kWh}}{${zahl(pn)}\,\mathrm{kW}} = ${zahl(h)}\,\mathrm h$.`, T`$k_E = \frac{${zahl(capex * pn)}}{${n}\cdot${zahl(e * 1000)}} = ${Q(ke * 100, 'Rpk')}$.`],
    chk: {orakel: 'vls', pn, e, capex, n}, min: 2});
};
GEN.n_vls = () => { const pn = pick([2000, 3000, 3450, 4200]); return B.vls({pn, e: Math.round(pn * pick([1500, 1800, 2000, 2400, 2800]) / 1000), capex: pick([2000, 2500, 3000]), n: pick([20, 25])}); };

B.asm = ({f, p, n}) => {
  const ns = 60 * f / p, s = (ns - n) / ns, ok = [ns, s];
  const t = w => T`$n_s = ${Q(w[0], 'rpm')}$, $s = ${zahl(w[1], 3)}$`;
  const o = (w, warum) => ({text: t(w), wert: w, warum});
  return sc('wind', {
    frage: T`Ein Asynchrongenerator mit $p = ${p}$ Polpaaren am $${Q(f, 'Hz')}$-Netz dreht mit $n = ${Q(n, 'rpm')}$. Synchrondrehzahl und Schlupf?`,
    ok: o(ok, '$n_s = \\frac{f}{p}$ (mal 60 f\u00fcr pro Minute), $s = \\frac{n_s - n}{n_s}$. Generator heisst $s < 0$.'),
    falsch: [o([30 * f / p, (30 * f / p - n) / (30 * f / p)], 'Polzahl $2p$ statt Polpaarzahl $p$ eingesetzt.'),
      o([ns, -s], 'Vorzeichen des Schlupfs vertauscht. \u00dcbersynchron heisst negativer Schlupf.'),
      o([ns, (ns - n) / n], 'Durch die Drehzahl statt durch die Synchrondrehzahl geteilt.'),
      o([f / p, s], 'Umdrehungen pro Sekunde statt pro Minute.')],
    hinweis: T`Motor $0 < s < 1$, Leerlauf $s = 0$, Generator $s < 0$, Bremse $s > 1$.`,
    zw: T`$n_s = \frac{60\cdot${zahl(f)}}{${p}}$`,
    weg: [T`$n_s = ${Q(ns, 'rpm')}$.`, T`$s = \frac{${zahl(ns)} - ${zahl(n)}}{${zahl(ns)}} = ${zahl(s, 3)}$${s < 0 ? ', Generatorbetrieb' : ', Motorbetrieb'}.`],
    chk: {orakel: 'asm', f, p, n}, min: 2});
};
GEN.n_asm = () => { const f = 50, p = pick([2, 3, 4]), ns = 60 * f / p; return B.asm({f, p, n: r6(ns * (1 + pick([-0.05, -0.03, 0.01, 0.02, 0.03, 0.05])))}); };

const WIND = [
  {f: 'Wovon h\u00e4ngt die Leistung eines Windrads am st\u00e4rksten ab?', ok: ['Von der dritten Potenz der Windgeschwindigkeit', '$P \\sim v^3$: doppelte Geschwindigkeit, achtfache Leistung.'],
    falsch: [['Linear von der Windgeschwindigkeit', 'Massenstrom und kinetische Energie steigen beide.'], ['Vom Quadrat der Windgeschwindigkeit', 'Das ist nur die kinetische Energie pro Masse.'], ['Von der vierten Potenz der Windgeschwindigkeit', 'Eine Potenz zu viel.']],
    h: '$\\frac12\\rho A v^3$.', z: 'Woche 4, Aufgabe 1.'},
  {f: 'Was sagt das Betz-Gesetz?', ok: ['H\u00f6chstens 59.3 %, bei Abbremsen auf ein Drittel', '$c_{p,Betz} = \\frac{16}{27}$.'],
    falsch: [['Moderne Anlagen erreichen fast 100 %', 'Dann st\u00fcnde die Luft hinter dem Rotor.'], ['Das Maximum liegt bei $v_3 = 0$, wenn der Wind ganz abgebremst wird', 'Dann fliesst keine Luft mehr durch.'], ['H\u00f6chstens 50 %, bei halber Geschwindigkeit', 'Bei $v_3 = \\frac{v_1}{3}$.']],
    h: '$c_p = \\frac12(1 + x)(1 - x^2)$ ableiten.', z: 'Ein Drittel.'},
  {f: 'Warum braucht ein Asynchrongenerator am Netz eine Kondensatorbank?', ok: ['Er braucht immer induktive Blindleistung zur Magnetisierung', 'Der Strom eilt im VZS stets nach.'],
    falsch: [['Die Kondensatoren erh\u00f6hen die abgegebene Wirkleistung der ganzen Windanlage', 'Kondensatoren liefern nur Blindleistung.'], ['Ohne sie liefert er induktive Blindleistung ins Netz', 'Umgekehrt, er bezieht sie.'], ['Er braucht sie nur zum Anlaufen als Motor', 'Daf\u00fcr gen\u00fcgt das Netz.']],
    h: 'Kreisdiagramm: Der Strom liegt immer in der unteren Halbebene.', z: 'Magnetisierung.'},
  {f: 'Was passiert, wenn ein Asynchrongenerator \u00fcber das Kippmoment belastet wird?', ok: ['Die Drehzahl steigt rapide, die Anlage kann zerbrechen', 'Folie ASM im Generatoranlauf.'],
    falsch: [['Er f\u00e4llt von selbst in den Synchronlauf zur\u00fcck', 'Synchron heisst ohne Moment.'], ['Er wechselt automatisch in den Motorbetrieb', 'Nein, er geht durch.'], ['Nichts, er begrenzt seine Drehzahl \u00fcber den Schlupf von selbst', 'Jenseits des Kippmoments gibt es kein stabiles Gleichgewicht.']],
    h: 'Antriebsmoment gr\u00f6sser als maximales Gegenmoment.', z: 'Turbine beschleunigt den Rotor.'}
];
GEN.n_begriff = () => ausListe('wind', WIND);

// ---------- 5 Synchronmaschine, Verbraucherzaehlpfeilsystem, R_s = 0 ----------
// U_s = jX_d I_s + U_p, U_s reell, U_p = U_p e^{j theta}. Generator: theta > 0, P < 0. Uebererregt: Q < 0.
const smPQ = (us, up, xd, th) => ({P: -3 * us * up / xd * Math.sin(rad(th)), Q: 3 * us * (us - up * Math.cos(rad(th))) / xd});
const smText = (u, xd) => T`Vollpol-Synchronmaschine am starren Netz $U = ${fV(u)}$ (verkettet), $X_d = ${fR(xd)}$, $R_s$ vernachl\u00e4ssigt. Verbraucherz\u00e4hlpfeilsystem.`;
B.smpq = ({u, up, xd, th}, fig) => {
  const us = u / W3, w = smPQ(us, up, xd, th), ok = [w.P, w.Q];
  const t = v => T`$P = ${fW(v[0])}$, $Q = ${fvar(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('sm', {
    fig: fig ? '' : smText(u, xd),
    frage: T`Polradspannung $U_p = ${fV(up)}$ pro Strang, Polradwinkel $\vartheta = ${fG(th)}$. Welche Wirk- und Blindleistung nimmt die Maschine auf?`,
    ok: o(ok, T`$P = -\frac{3U_sU_p}{X_d}\sin\vartheta$, $Q = \frac{3U_s(U_s - U_p\cos\vartheta)}{X_d}$ mit Strangwerten.`),
    falsch: [o([-w.P, -w.Q], 'Vorzeichen des Erzeugerz\u00e4hlpfeilsystems. Im VZS ist abgegebene Leistung negativ.'),
      o([w.P / 3, w.Q / 3], 'Nur ein Strang gerechnet. Drei Str\u00e4nge liefern.'),
      o([w.P * 3, w.Q * 3], T`Mit der verketteten Spannung statt $U_s = \frac{U}{\sqrt3}$ gerechnet.`),
      o([w.P, -w.Q], T`Blindleistung mit falschem Vorzeichen: $Q < 0$ heisst \u00fcbererregt.`)],
    hinweis: T`Zeigerbild: $\underline U_s = jX_d\underline I_s + \underline U_p$. Generator: $\underline U_p$ eilt $\underline U_s$ vor, $\vartheta > 0$.`,
    zw: T`$U_s = ${fV(us)}$, $\frac{3U_sU_p}{X_d} = ${fW(3 * us * up / xd)}$`,
    weg: [T`$P = -${fW(3 * us * up / xd)}\cdot\sin${fG(th)} = ${fW(w.P)}$${w.P < 0 ? ', Generator' : ', Motor'}.`,
      T`$Q = \frac{3\cdot${zahl(us, 4)}(${zahl(us, 4)} - ${zahl(up, 4)}\cos${fG(th)})}{${zahl(xd)}} = ${fvar(w.Q)}$${w.Q < 0 ? ', \u00fcbererregt' : ', untererregt'}.`],
    chk: {orakel: 'smpq', u, up, xd, th}, min: 3});
};
const smZufall = () => { const u = pick([6.3e3, 10.5e3, 21e3]), xd = pick([0.5, 0.8, 1.2, 2]) * u * u / 100e6; return {u, xd: r6(+xd.toPrecision(3)), up: r6(+(u / W3 * pick([0.8, 1.1, 1.3, 1.5, 1.8])).toPrecision(3)), th: pick([-40, -25, 15, 20, 30, 45, 60])}; };
GEN.s_pq = () => B.smpq(smZufall());

B.smup = ({u, xd, p, q}, fig) => {
  const us = u / W3, is = ckon(cx(p / (3 * us), q / (3 * us))), upz = csub(cx(us), cmul(cx(0, xd), is));
  const ok = [cabs(upz), carg(upz)];
  const t = v => T`$U_p = ${fV(v[0])}$, $\vartheta = ${fG(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  const ez = cadd(cx(us), cmul(cx(0, xd), is));
  return sc('sm', {
    fig: fig ? '' : smText(u, xd),
    frage: T`Die Maschine nimmt $P = ${fW(p)}$ und $Q = ${fvar(q)}$ auf. Wie gross sind Polradspannung (Strang) und Polradwinkel?`,
    ok: o(ok, T`$\underline I_s = \left(\frac{P + jQ}{3U_s}\right)^*$, dann $\underline U_p = \underline U_s - jX_d\underline I_s$.`),
    falsch: [o([cabs(ez), carg(ez)], T`$jX_d\underline I_s$ addiert statt subtrahiert: Das gilt im Erzeugersystem.`),
      o([cabs(csub(cx(us), cmul(cx(0, xd), ckon(is)))), carg(csub(cx(us), cmul(cx(0, xd), ckon(is))))], 'Den Strom nicht konjugiert: $\\underline S = 3\\underline U\\,\\underline I^*$.'),
      o([cabs(upz) * W3, carg(upz)], 'Verkettet angegeben. Gefragt ist der Strangwert.'),
      o([cabs(upz), -carg(upz)], T`Winkel mit falschem Vorzeichen: Im Generatorbetrieb eilt $\underline U_p$ vor.`)],
    hinweis: T`$U_s$ reell auf die Achse legen. Strom aus der Leistung, dann Maschengleichung.`,
    zw: T`$U_s = ${fV(us)}$, $\underline I_s = ${fK(is, 4)}\,\mathrm A$`,
    weg: [T`$\underline I_s = \frac{${zahl(p, 4)} - j${zahl(q, 4)}}{3\cdot${zahl(us, 4)}} = ${fK(is, 4)}\,\mathrm A$.`,
      T`$\underline U_p = ${zahl(us, 4)} - j${zahl(xd, 4)}(${fK(is, 4)}) = ${fK(upz, 4)}\,\mathrm V = ${fPol(upz, 'V', 4)}$.`],
    chk: {orakel: 'smup', u, xd, p, q}, min: 4});
};
GEN.s_up = () => { const s = smZufall(), sn = s.u * s.u / s.xd * pick([0.5, 0.8]); return B.smup({u: s.u, xd: s.xd, p: r6(-+(sn * pick([0.5, 0.7, 0.9])).toPrecision(2)), q: r6(+(sn * pick([-0.5, -0.3, 0.2])).toPrecision(2))}); };

B.smkipp = ({u, up, xd}) => {
  const us = u / W3, ok = 3 * us * up / xd;
  const o = (x, warum) => ({text: M(fW(x)), wert: x, warum});
  return sc('sm', {
    fig: smText(u, xd),
    frage: T`Welche Wirkleistung kann die Maschine mit $U_p = ${fV(up)}$ (Strang) h\u00f6chstens abgeben, bevor sie kippt?`,
    ok: o(ok, T`Bei $\vartheta = 90^\circ$: $P_{kipp} = \frac{3U_sU_p}{X_d}$.`),
    falsch: [o(us * up / xd, 'Nur ein Strang.'), o(3 * u * up / xd, 'Verkettete statt Strangspannung.'), o(ok * Math.sin(rad(45)), 'Bei 45 Grad gerechnet. Das Maximum liegt bei 90 Grad (Vollpol).'), o(3 * us * us / xd, T`$U_p$ durch $U_s$ ersetzt.`)],
    hinweis: 'Mehr Erregung, h\u00f6here Kippleistung: \u00dcbererregt laufen Generatoren stabiler.',
    zw: T`$U_s = ${fV(us)}$`,
    weg: [T`$P_{kipp} = \frac{3\cdot${zahl(us, 4)}\cdot${zahl(up, 4)}}{${zahl(xd)}} = ${fW(ok)}$.`],
    chk: {orakel: 'smkipp', u, up, xd}, min: 2});
};
GEN.s_kipp = () => B.smkipp(smZufall());

B.ns = ({f, n}) => {
  const p = Math.round(60 * f / n), ok = p;
  const o = (x, warum) => ({text: M('p = ' + zahl(x, 3)), wert: x, warum});
  return sc('sm', {
    frage: T`Ein Synchrongenerator am $${Q(f, 'Hz')}$-Netz dreht mit $${Q(n, 'rpm')}$. Wie viele Polpaare hat er?`,
    ok: o(ok, T`$n_s = \frac{60f}{p}$, also $p = \frac{60f}{n}$.`),
    falsch: [o(2 * p, 'Das ist die Polzahl $2p$, nicht die Polpaarzahl.'), o(p / 2, 'Halbiert: Polpaare sind schon die H\u00e4lfte der Pole.'), o(p + 1, 'Synchronmaschinen haben keinen Schlupf.'), o(Math.round(3000 / n), 'Immer mit 50 Hz gerechnet. Die Netzfrequenz steht in der Aufgabe.')],
    hinweis: 'Wasserkraft: langsam, viele Pole (Schenkelpol). Turbogenerator: 3000 oder 1500 U/min, Vollpol.',
    zw: T`$p = \frac{60\cdot${zahl(f)}}{${zahl(n)}}$`,
    weg: [T`$p = ${zahl(p)}$, Polzahl $${2 * p}$.`],
    chk: {orakel: 'ns', f, n}, min: 1});
};
GEN.s_ns = () => { const f = pick([50, 50, 60, 16.7]), p = pick([1, 2, 3, 6, 8, 12, 14, 24, 36]); return B.ns({f, n: r6(60 * f / p)}); };

const SM = [
  {f: 'Was heisst \u00fcbererregt bei der Synchronmaschine am starren Netz?', ok: ['$U_p > U_s$: Sie gibt induktive Blindleistung ab', 'Im VZS ist dann $Q < 0$.'],
    falsch: [['$U_p < U_s$: Sie gibt induktive Blindleistung ab', 'Untererregt nimmt sie induktive Blindleistung auf.'], ['Sie gibt mehr Wirkleistung ab als die Nennleistung', 'Erregung steuert Blindleistung, die Turbine steuert die Wirkleistung.'], ['Der Polradwinkel ist gr\u00f6sser als 90 Grad', 'Das ist instabil, nicht \u00fcbererregt.']],
    h: '$U_p$ mit dem Erregerstrom einstellen.', z: 'Phasenschieberbetrieb.'},
  {f: 'Womit stellt man am starren Netz die Wirkleistung eines Synchrongenerators ein?', ok: ['Mit dem Antriebsmoment der Turbine', 'Drehzahl bleibt synchron, $\\vartheta$ w\u00e4chst.'],
    falsch: [['Mit dem Erregerstrom im L\u00e4ufer der Maschine', 'Der steuert die Blindleistung.'], ['Mit der Drehzahl des Polrads', 'Die ist vom Netz vorgegeben.'], ['Mit der Spannung des Netzes', 'Die ist beim starren Netz fest.']],
    h: '$P \\sim \\sin\\vartheta$.', z: 'Turbinenventil \u00f6ffnen.'},
  {f: 'Wie ist der Polradwinkel im Generatorbetrieb (VZS, wie in den Folien)?', ok: ['Positiv: $\\underline U_p$ eilt vor, $P < 0$', '$P = -\\frac{3U_sU_p}{X_d}\\sin\\vartheta$.'],
    falsch: [['Negativ: $\\underline U_p$ eilt nach, $P < 0$', 'Das ist Motorbetrieb.'], ['Null, weil die Maschine am starren Netz h\u00e4ngt', 'Dann fliesst keine Wirkleistung.'], ['Immer 90 Grad, das ist die Stabilit\u00e4tsgrenze', 'Das ist die Kippgrenze.']],
    h: 'Das Polrad zieht das Statorfeld voran.', z: 'Vorzeichen im VZS.'},
  {f: 'Warum hat ein Wasserkraftgenerator viele Pole?', ok: ['Die Turbine dreht langsam, 50 Hz brauchen viele Polpaare', '$p = \\frac{60f}{n}$.'],
    falsch: [['Damit er mehr Blindleistung ins Netz liefern kann', 'Polzahl hat damit nichts zu tun.'], ['Wegen der h\u00f6heren Spannung an den Klemmen, die Schenkelpole erlauben', 'Die Spannung h\u00e4ngt von Windungszahl und Fluss ab.'], ['Weil Schenkelpole billiger sind als Vollpole', 'Der Grund ist die Drehzahl.']],
    h: 'Turbogenerator 3000 U/min, Wasserkraft 100 bis 500 U/min.', z: 'Drehzahl und Frequenz koppeln.'}
];
GEN.s_begriff = () => ausListe('sm', SM);

// ---------- 6 Drehstrom (Woche 5) ----------
B.sd = ({s, u, cos}, fig) => {
  const i = s / (W3 * u), ok = [i, i / W3];
  const t = v => T`$I = ${fA(v[0])}$, $I_\Delta = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('dreh', {
    fig: fig ? '' : '',
    frage: T`Ein Verbraucher in Dreieckschaltung nimmt $S = ${fVA(s)}$ bei $U = ${fV(u)}$ (verkettet) auf, $\cos\varphi = ${zahl(cos)}$. Wie gross sind Leiterstrom und Strangstrom?`,
    ok: o(ok, T`$I = \frac{S}{\sqrt3 U}$, im Dreieck $I_\Delta = \frac{I}{\sqrt3}$.`),
    falsch: [o([s / (3 * u), s / (3 * u) / W3], 'Durch $3U$ geteilt: Das w\u00e4re mit der Strangspannung im Stern.'),
      o([i, i * W3], T`Im Dreieck ist der Strangstrom kleiner, nicht gr\u00f6sser: $I_\Delta = \frac{I}{\sqrt3}$.`),
      o([i * cos, i * cos / W3], 'Mit $\\cos\\varphi$ multipliziert. Der Strom folgt aus der Scheinleistung.'),
      o([s / u, s / u / W3], T`Den Faktor $\sqrt3$ vergessen.`)],
    hinweis: T`$S = \sqrt3UI = 3U_\Delta I_\Delta$.`,
    zw: T`$\sqrt3\cdot${zahl(u)} = ${zahl(W3 * u, 4)}\,\mathrm V$`,
    weg: [T`$I = \frac{${zahl(s, 4)}}{${zahl(W3 * u, 4)}} = ${fA(i)}$.`, T`$I_\Delta = \frac{${fA(i)}}{\sqrt3} = ${fA(i / W3)}$.`],
    chk: {orakel: 'sd', s, u}, min: 2});
};
GEN.d_sd = () => B.sd({s: pick([10e3, 25e3, 100e3, 630e3, 1e6]), u: pick([400, 690, 10e3, 16e3]), cos: pick([0.8, 0.85, 0.9])});

B.verl = ({p, u, cos, r}) => {
  const i = p / (W3 * u * cos), ok = 3 * r * i * i;
  const o = (x, warum) => ({text: M(fW(x)), wert: x, warum});
  return sc('dreh', {
    frage: T`\u00dcber eine Drehstromleitung mit $R = ${fR(r)}$ pro Leiter fliessen $P = ${fW(p)}$ bei $U = ${fV(u)}$ und $\cos\varphi = ${zahl(cos)}$. Wie gross sind die Leitungsverluste?`,
    ok: o(ok, T`$I = \frac{P}{\sqrt3U\cos\varphi}$, $P_V = 3RI^2$.`),
    falsch: [o(r * i * i, 'Nur ein Leiter gerechnet.'), o(3 * r * Math.pow(p / (W3 * u), 2), T`$\cos\varphi$ vergessen: Blindstrom verursacht auch Verluste.`),
      o(2 * r * i * i, 'Wie bei Einphasen mit Hin- und R\u00fcckleiter. Im symmetrischen Drehstrom f\u00fchrt der Neutralleiter keinen Strom, es z\u00e4hlen drei Leiter.'), o(3 * r * i * i * cos * cos, 'Verluste mit $\\cos^2\\varphi$ verkleinert statt vergr\u00f6ssert.')],
    hinweis: T`$P_V \sim \frac{1}{U^2\cos^2\varphi}$: Hohe Spannung und Kompensation senken die Verluste.`,
    zw: T`$I = ${fA(i)}$`,
    weg: [T`$I = \frac{${zahl(p, 4)}}{\sqrt3\cdot${zahl(u)}\cdot${zahl(cos)}} = ${fA(i)}$.`, T`$P_V = 3\cdot${zahl(r)}\cdot${zahl(i, 4)}^2 = ${fW(ok)}$.`],
    chk: {orakel: 'verl', p, u, cos, r}, min: 2});
};
GEN.d_verl = () => B.verl({p: pick([50e3, 100e3, 400e3, 1e6]), u: pick([400, 10e3, 16e3]), cos: pick([0.7, 0.8, 0.9, 0.95]), r: pick([0.05, 0.1, 0.5, 1, 2])});

B.kond = ({p, u, c1, c2, dreieck}) => {
  const qc = p * (Math.tan(Math.acos(c1)) - Math.tan(Math.acos(c2))), w = 2 * PI * 50;
  const c = dreieck ? qc / (3 * u * u * w) : qc / (u * u * w), ok = [qc, c * 1e6];
  const t = v => T`$Q_C = ${fvar(v[0])}$, $C = ${Q(v[1], 'uF')}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  const cand = dreieck ? qc / (u * u * w) : qc / (3 * u * u * w);
  return sc('dreh', {
    frage: T`Eine Last nimmt $P = ${fW(p)}$ bei $\cos\varphi_1 = ${zahl(c1)}$ an $${fV(u)}$, 50 Hz auf. Kondensatoren in ${dreieck ? 'Dreieck' : 'Stern'} sollen auf $\cos\varphi_2 = ${zahl(c2)}$ kompensieren. Blindleistung und Kapazit\u00e4t pro Strang?`,
    ok: o(ok, T`$Q_C = P(\tan\varphi_1 - \tan\varphi_2)$, ${dreieck ? T`Dreieck: $C = \frac{Q_C}{3U^2\omega}$` : T`Stern: $C = \frac{Q_C}{3U_s^2\omega} = \frac{Q_C}{U^2\omega}$`}.`),
    falsch: [o([qc, cand * 1e6], dreieck ? 'Wie im Stern gerechnet. Im Dreieck liegt die verkettete Spannung am Kondensator.' : 'Wie im Dreieck gerechnet. Im Stern liegt die Strangspannung am Kondensator.'),
      o([p * Math.tan(Math.acos(c1)), p * Math.tan(Math.acos(c1)) / (dreieck ? 3 * u * u * w : u * u * w) * 1e6], 'Voll kompensiert auf $\\cos\\varphi = 1$. Gefordert ist $\\cos\\varphi_2$.'),
      o([p * (c2 - c1), p * (c2 - c1) / (dreieck ? 3 * u * u * w : u * u * w) * 1e6], 'Differenz der Leistungsfaktoren statt der Tangens.'),
      o([qc, c * 3e6], 'Die gesamte Blindleistung einem Strang zugeordnet.')],
    hinweis: 'Dreieck braucht dreimal weniger Kapazit\u00e4t als Stern, die Kondensatoren m\u00fcssen aber die verkettete Spannung aushalten.',
    zw: T`$\tan\varphi_1 = ${zahl(Math.tan(Math.acos(c1)), 4)}$, $\tan\varphi_2 = ${zahl(Math.tan(Math.acos(c2)), 4)}$`,
    weg: [T`$Q_C = ${zahl(p, 4)}(${zahl(Math.tan(Math.acos(c1)), 4)} - ${zahl(Math.tan(Math.acos(c2)), 4)}) = ${fvar(qc)}$.`, T`$C = ${Q(c * 1e6, 'uF')}$ pro Strang.`],
    chk: {orakel: 'kond', p, u, c1, c2, dreieck}, min: 3});
};
GEN.d_kond = () => B.kond({p: pick([20e3, 50e3, 100e3, 250e3]), u: 400, c1: pick([0.6, 0.7, 0.75, 0.8]), c2: pick([0.9, 0.95, 0.98]), dreieck: zufall() < 0.5});

const DREH = [
  {f: 'Warum \u00fcbertr\u00e4gt man Energie mit Drehstrom statt mit Einphasenwechselstrom?', ok: ['Weniger Leitermaterial und konstante Momentanleistung', 'Drei Leiter statt sechs, kein R\u00fcckleiter.'],
    falsch: [['Drehstrom kennt keine Blindleistung', 'Doch, es gibt sie pro Strang.'], ['Die Spannung ist bei Drehstrom immer h\u00f6her', 'Die Spannungsebene ist unabh\u00e4ngig davon w\u00e4hlbar.'], ['Drehstrom l\u00e4sst sich mit Dioden einfacher und verlust\u00e4rmer gleichrichten', 'Nicht der Grund.']],
    h: 'Summe der drei Str\u00f6me null.', z: 'Woche 5.'},
  {f: 'Wie h\u00e4ngen Leiter- und Strangspannung im Stern zusammen?', ok: ['$U = \\sqrt3\\,U_s$, gleiche Str\u00f6me', 'Zeigerdifferenz zweier Strangspannungen.'],
    falsch: [['$U = U_s$, $I = \\sqrt3\\,I_s$', 'Das ist das Dreieck.'], ['$U = 3U_s$, gleiche Str\u00f6me', 'Faktor $\\sqrt3$, nicht 3.'], ['$U = \\frac{U_s}{\\sqrt3}$, gleiche Str\u00f6me', 'Umgekehrt.']],
    h: '400 V verkettet, 230 V Strang.', z: 'Stern: Strom gleich.'}
];
GEN.d_begriff = () => ausListe('dreh', DREH);

// ---------- 7 Zaehlpfeile und Vierpol (Woche 6, Kettenmatrix mit I_2 aus Tor 2 heraus) ----------
// Laengsglied [1 Z; 0 1], Querglied [1 0; Y 1]. U_1 = A11 U_2 + A12 I_2, I_1 = A21 U_2 + A22 I_2.
const tGlied = (r1, r3, r2) => { const y = 1 / r3; return [1 + r1 * y, r1 + r2 + r1 * r2 * y, y, 1 + r2 * y]; };
const vText = (r1, r3, r2) => T`T-Glied: L\u00e4ngswiderstand $R_1 = ${fR(r1)}$, Querwiderstand $R_3 = ${fR(r3)}$, L\u00e4ngswiderstand $R_2 = ${fR(r2)}$. $\underline I_2$ fliesst aus Tor 2 heraus.`;
B.vkette = ({r1, r3, r2}, fig) => {
  const a = tGlied(r1, r3, r2), ok = [a[0], a[1]];
  const t = v => T`$A_{11} = ${zahl(v[0], 4)}$, $A_{12} = ${Q(v[1], 'Ohm', 4)}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('vierpol', {
    fig: fig ? '' : vText(r1, r3, r2),
    frage: 'Wie lauten die Kettenparameter $A_{11}$ und $A_{12}$?',
    ok: o(ok, T`Produkt $\begin{bmatrix}1 & R_1\\0 & 1\end{bmatrix}\begin{bmatrix}1 & 0\\\frac{1}{R_3} & 1\end{bmatrix}\begin{bmatrix}1 & R_2\\0 & 1\end{bmatrix}$.`),
    falsch: [o([a[3], a[1]], 'Das ist $A_{22}$: Reihenfolge der Matrizen vertauscht.'),
      o([a[0], r1 + r2], T`Den Term $\frac{R_1R_2}{R_3}$ vergessen.`),
      o([1, r1 + r2 + r3], 'Alle Widerst\u00e4nde in Reihe addiert. Der Querzweig ist kein L\u00e4ngsglied.'),
      o([1 / a[0], a[1]], T`$\frac{1}{A_{11}}$ ist die Leerlauf\u00fcbersetzung $\frac{U_2}{U_1}$, nicht $A_{11}$.`)],
    hinweis: T`$A_{11} = \frac{U_1}{U_2}$ bei $I_2 = 0$, $A_{12} = \frac{U_1}{I_2}$ bei $U_2 = 0$.`,
    zw: T`$\frac{1}{R_3} = ${Q(1 / r3 * 1000, 'mS', 4)}$`,
    weg: [T`$A_{11} = 1 + \frac{R_1}{R_3} = ${zahl(a[0], 4)}$.`, T`$A_{12} = R_1 + R_2 + \frac{R_1R_2}{R_3} = ${Q(a[1], 'Ohm', 4)}$.`, T`Kontrolle: $\det A = A_{11}A_{22} - A_{12}A_{21} = 1$.`],
    chk: {orakel: 'vkette', r1, r3, r2}, min: 3});
};
const vZufall = () => ({r1: pick([1, 2, 5, 10]), r3: pick([20, 50, 100, 200]), r2: pick([1, 2, 4, 5, 10])});
GEN.v_kette = () => B.vkette(vZufall());

B.vlast = ({r1, r3, r2, rl, u1}, fig) => {
  const a = tGlied(r1, r3, r2), u2 = u1 / (a[0] + a[1] / rl), i2 = u2 / rl, i1 = a[2] * u2 + a[3] * i2, ok = [u2, i1];
  const t = v => T`$U_2 = ${fV(v[0])}$, $I_1 = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  const u2f = u1 / (a[0] + a[1] * rl);
  return sc('vierpol', {
    fig: fig ? '' : vText(r1, r3, r2),
    frage: T`Am Eingang liegt $U_1 = ${fV(u1)}$, am Ausgang ein Widerstand $R_L = ${fR(rl)}$. Ausgangsspannung und Eingangsstrom?`,
    ok: o(ok, T`$U_1 = (A_{11} + \frac{A_{12}}{R_L})U_2$, dann $I_1 = A_{21}U_2 + A_{22}I_2$.`),
    falsch: [o([u2f, a[2] * u2f + a[3] * u2f / rl], T`$A_{12}R_L$ statt $\frac{A_{12}}{R_L}$: $I_2 = \frac{U_2}{R_L}$.`),
      o([u1 / a[0], a[2] * u1 / a[0]], 'Leerlaufspannung: Die Last fehlt.'),
      o([u2, i2], 'Ausgangsstrom statt Eingangsstrom. Der Querzweig zieht zus\u00e4tzlich Strom.'),
      o([u1 * rl / (r1 + r2 + rl), u1 / (r1 + r2 + rl)], 'Querzweig ignoriert, einfacher Spannungsteiler.')],
    hinweis: 'Kettenmatrix rechnet vom Ausgang zum Eingang: Ausgangsgr\u00f6ssen ansetzen, Eingang ausrechnen.',
    zw: T`$A = \begin{bmatrix}${zahl(a[0], 4)} & ${zahl(a[1], 4)}\\${zahl(a[2], 4)} & ${zahl(a[3], 4)}\end{bmatrix}$`,
    weg: [T`$U_2 = \frac{${zahl(u1)}}{${zahl(a[0], 4)} + \frac{${zahl(a[1], 4)}}{${zahl(rl)}}} = ${fV(u2)}$, $I_2 = ${fA(i2)}$.`, T`$I_1 = ${zahl(a[2], 4)}\cdot${zahl(u2, 4)} + ${zahl(a[3], 4)}\cdot${zahl(i2, 4)} = ${fA(i1)}$.`],
    chk: {orakel: 'vlast', r1, r3, r2, rl, u1}, min: 3});
};
GEN.v_last = () => B.vlast(Object.assign(vZufall(), {rl: pick([10, 20, 50, 100]), u1: pick([10, 12, 24, 100, 230])}));

const VIERPOL = [
  {f: 'Warum ist die Kettenmatrix praktisch f\u00fcr Netze?', ok: ['Hintereinander geschaltete Elemente ergeben das Matrixprodukt', 'Trafo, Leitung, Trafo: drei Matrizen multiplizieren.'],
    falsch: [['Weil sie f\u00fcr jedes Element immer diagonal ist', 'Nur bei Spezialf\u00e4llen.'], ['Weil man damit Parallelschaltungen einfach Element f\u00fcr Element addiert', 'Daf\u00fcr ist die Admittanzmatrix da.'], ['Weil sie ganz ohne komplexe Zahlen auskommt', 'Im Netz ist alles komplex.']],
    h: 'Reihenfolge der Matrizen wie die Elemente vom Eingang zum Ausgang.', z: 'Woche 6.'},
  {f: 'Was gilt f\u00fcr die Determinante der Kettenmatrix eines passiven, umkehrbaren Vierpols (I_2 aus Tor 2 heraus)?', ok: ['$\\det A = 1$', 'Reziprozit\u00e4t.'],
    falsch: [['$\\det A = 0$', 'Dann w\u00e4re die Matrix nicht invertierbar.'], ['$\\det A = -1$', 'Das gilt mit $I_2$ in Tor 2 hinein.'], ['$\\det A = A_{11}$', 'Keine solche Regel.']],
    h: 'Gute Kontrolle nach jeder Rechnung.', z: 'Z\u00e4hlpfeilrichtung beachten.'},
  {f: 'Was ist im Verbraucherz\u00e4hlpfeilsystem eine negative Wirkleistung?', ok: ['Das Element gibt Wirkleistung ab, es ist ein Erzeuger', '$P = \\mathrm{Re}(\\underline U\\,\\underline I^*) < 0$.'],
    falsch: [['Ein Messfehler, Wirkleistung ist nie negativ', 'Das Vorzeichen tr\u00e4gt die Information.'], ['Das Element nimmt nur Blindleistung auf', 'Die steckt im Imagin\u00e4rteil.'], ['Ein Verbraucher mit kapazitivem Verhalten, der Blindleistung abgibt', 'Kapazitiv betrifft $Q$, nicht $P$.']],
    h: 'VZS: Strom- und Spannungspfeil gleich gerichtet am Element.', z: 'Generator im VZS hat $P < 0$.'}
];
GEN.v_begriff = () => ausListe('vierpol', VIERPOL);

// ---------- 8 Transformator (Woche 7 und 8) ----------
B.tnenn = ({sr, u1, u2}) => {
  const i1 = sr / (W3 * u1), i2 = sr / (W3 * u2), ok = [i1, i2];
  const t = v => T`$I_{1r} = ${fA(v[0])}$, $I_{2r} = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('trafo', {
    frage: T`Drehstromtrafo $S_r = ${fVA(sr)}$, $${zahl(u1 / 1000)}\,\mathrm{kV}/${zahl(u2 / 1000)}\,\mathrm{kV}$. Bemessungsstr\u00f6me auf beiden Seiten?`,
    ok: o(ok, T`$I_r = \frac{S_r}{\sqrt3U_r}$ je Seite.`),
    falsch: [o([sr / (3 * u1), sr / (3 * u2)], 'Durch $3U$ geteilt.'), o([i2, i1], 'Seiten vertauscht: Die Unterspannungsseite f\u00fchrt den gr\u00f6sseren Strom.'), o([sr / u1, sr / u2], T`$\sqrt3$ vergessen.`), o([i1 * W3, i2 * W3], T`Mit $\sqrt3$ multipliziert statt geteilt.`)],
    hinweis: 'Gleiche Scheinleistung auf beiden Seiten, Str\u00f6me umgekehrt zu den Spannungen.',
    zw: T`$\ddot u = ${zahl(u1 / u2, 4)}$`,
    weg: [T`$I_{1r} = \frac{${zahl(sr, 4)}}{\sqrt3\cdot${zahl(u1)}} = ${fA(i1)}$.`, T`$I_{2r} = ${fA(i2)}$.`],
    chk: {orakel: 'tnenn', sr, u1, u2}, min: 2});
};
const tZufall = () => pick([{sr: 630e3, u1: 16e3, u2: 400}, {sr: 1e6, u1: 20e3, u2: 400}, {sr: 40e6, u1: 110e3, u2: 16e3}, {sr: 100e6, u1: 220e3, u2: 110e3}, {sr: 600e6, u1: 400e3, u2: 220e3}, {sr: 250e3, u1: 10e3, u2: 400}]);
GEN.t_nenn = () => B.tnenn(tZufall());

B.trt = ({sr, u, uk, pk}, fig) => {
  const ir = sr / (W3 * u), zk = uk * u * u / sr, rt = pk / (3 * ir * ir), xt = Math.sqrt(zk * zk - rt * rt), ok = [rt, xt];
  const t = v => T`$R_T = ${fR(v[0])}$, $X_T = ${fR(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('trafo', {
    fig: fig ? '' : '',
    frage: T`Trafo $S_r = ${fVA(sr)}$, $u_k = ${pc(uk)}$, Kurzschlussverluste $P_k = ${fW(pk)}$. Wie gross sind $R_T$ und $X_T$ pro Strang, bezogen auf die $${fV(u)}$-Seite?`,
    ok: o(ok, T`$Z_k = u_k\frac{U_r^2}{S_r}$, $R_T = \frac{P_k}{3I_r^2}$, $X_T = \sqrt{Z_k^2 - R_T^2}$.`),
    falsch: [o([pk / (ir * ir), Math.sqrt(Math.max(zk * zk - Math.pow(pk / (ir * ir), 2), 0))], 'Den Faktor 3 bei den Verlusten vergessen.'),
      o([rt, zk], 'Die N\u00e4herung $X_T \\approx Z_k$ gilt nur f\u00fcr $R_T \\ll Z_k$, hier ist sie zu ungenau.'),
      o([rt * 3, Math.sqrt(Math.max(zk * zk * 9 - 9 * rt * rt, 0))], 'Dreimal zu gross: Das w\u00e4ren die Werte einer gleichwertigen Dreieckschaltung, gerechnet wird pro Strang im Stern.'),
      o([rt, uk * u * u / sr / W3], T`$Z_k$ zus\u00e4tzlich durch $\sqrt3$ geteilt.`)],
    hinweis: T`$u_k$ ist der Spannungsfall bei Nennstrom in Prozent der Nennspannung. Bei grossen Trafos $X_T \approx Z_k$.`,
    zw: T`$I_r = ${fA(ir)}$, $Z_k = ${fR(zk)}$`,
    weg: [T`$Z_k = ${zahl(uk)}\cdot\frac{${zahl(u)}^2}{${zahl(sr, 4)}} = ${fR(zk)}$.`, T`$R_T = \frac{${zahl(pk, 4)}}{3\cdot${zahl(ir, 4)}^2} = ${fR(rt)}$.`, T`$X_T = \sqrt{${zahl(zk, 4)}^2 - ${zahl(rt, 4)}^2} = ${fR(xt)}$.`],
    chk: {orakel: 'trt', sr, u, uk, pk}, min: 3});
};
GEN.t_rt = () => { const t = tZufall(); return B.trt({sr: t.sr, u: pick([t.u1, t.u2]), uk: pick([0.04, 0.06, 0.1, 0.12]), pk: r6(t.sr * pick([0.005, 0.01, 0.012]))}); };

B.tik = ({sr, u, uk}) => {
  const ir = sr / (W3 * u), ok = ir / uk;
  const o = (x, warum) => ({text: M(fA(x)), wert: x, warum});
  return sc('trafo', {
    frage: T`Trafo $S_r = ${fVA(sr)}$, $u_k = ${pc(uk)}$, am starren Netz. Wie gross ist der Dauerkurzschlussstrom auf der $${fV(u)}$-Seite bei Klemmenkurzschluss?`,
    ok: o(ok, T`$I_k = \frac{I_r}{u_k}$: Nur die Kurzschlussimpedanz begrenzt.`),
    falsch: [o(ir * uk, 'Mit $u_k$ multipliziert statt geteilt.'), o(ir, 'Das ist der Bemessungsstrom.'), o(ok * W3, T`Mit $\sqrt3$ multipliziert.`), o(sr / (uk * u), T`$\sqrt3$ vergessen.`)],
    hinweis: 'Kleines $u_k$ heisst kleiner Spannungsfall, aber grosser Kurzschlussstrom.',
    zw: T`$I_r = ${fA(ir)}$`,
    weg: [T`$I_k = \frac{${zahl(ir, 4)}}{${zahl(uk)}} = ${fA(ok)}$.`],
    chk: {orakel: 'tik', sr, u, uk}, min: 2});
};
GEN.t_ik = () => { const t = tZufall(); return B.tik({sr: t.sr, u: pick([t.u1, t.u2]), uk: pick([0.04, 0.06, 0.1, 0.12])}); };

const SG = {Yy0: 0, Dy5: 5, Yd5: 5, Yz5: 5, Dd0: 0, Dy11: 11, Yd11: 11, Yz11: 11, Dz0: 0, Dy1: 1, Yd1: 1};
B.tsg = ({sg}) => {
  const k = SG[sg], ok = 30 * k;
  const o = (x, warum) => ({text: M(zahl(x) + '^\\circ'), wert: x, warum});
  return sc('trafo', {
    frage: T`Um welchen Winkel eilt die Unterspannung der Oberspannung bei Schaltgruppe ${sg} nach?`,
    ok: o(ok, T`Kennzahl mal $30^\circ$: $${k}\cdot30^\circ$.`),
    falsch: [o(360 - ok, 'Richtung verwechselt: Die Kennzahl z\u00e4hlt im Uhrzeigersinn, die US eilt nach.'), o((ok + 180) % 360, 'Um 180 Grad verdreht: Kennzahl plus 6.'), o((60 * k) % 360, 'Mit 60 Grad pro Stunde gerechnet. Zw\u00f6lf Stunden sind 360 Grad.'), o(ok + 30, 'Eine Stunde zu weit gez\u00e4hlt.')],
    hinweis: 'Uhrzeigermodell: OS-Zeiger auf 12 Uhr, US-Zeiger zeigt auf die Kennzahl.',
    zw: T`Kennzahl $${k}$`,
    weg: [T`$${k}\cdot30^\circ = ${ok}^\circ$.`],
    chk: {orakel: 'tsg', k}, min: 1});
};
GEN.t_sg = () => B.tsg({sg: pick(Object.keys(SG).filter(s => SG[s] > 0))});

const TRAFO = [
  {f: 'Was misst man beim Kurzschlussversuch eines Trafos?', ok: ['Wicklungsverluste und $u_k$, sekund\u00e4r kurzgeschlossen', 'Eisenverluste vernachl\u00e4ssigbar bei kleiner Spannung.'],
    falsch: [['Die Eisenverluste, sekund\u00e4r im Leerlauf', 'Die misst der Leerlaufversuch.'], ['Den Magnetisierungsstrom und die Eisenverluste bei Nennspannung', 'Leerlaufversuch.'], ['Die \u00dcbersetzung aus dem Spannungsverh\u00e4ltnis', 'Leerlauf, Spannungen messen.']],
    h: '$P_k$ bei $I_r$, $P_0$ bei $U_r$.', z: 'Woche 7.'},
  {f: 'Wozu dient die Schaltgruppe Dy bei Verteiltrafos?', ok: ['Sternpunkt unten f\u00fcr den Neutralleiter, Schieflast verteilt sich', 'Das Dreieck f\u00e4ngt die Nullstr\u00f6me ab.'],
    falsch: [['Damit die Spannung auf der Unterspannungsseite um den Faktor Wurzel 3 h\u00f6her wird', 'Die \u00dcbersetzung legt die Spannung fest.'], ['Damit zwischen den Seiten keine Phasendrehung entsteht', 'Dy hat Kennzahl 5 oder 11.'], ['Weil die Dreieckschaltung auf beiden Seiten billiger ist', 'Nicht der Grund.']],
    h: 'Niederspannung 400/230 V braucht N.', z: 'Unsymmetrie.'},
  {f: 'Was bewirkt ein Schr\u00e4gregler, also ein Trafo mit einstellbarem komplexem \u00dcbersetzungsverh\u00e4ltnis?', ok: ['Er dreht die Phase und steuert so den Wirkleistungsfluss', '$\\underline\\gamma = k\\,e^{j\\vartheta}$.'],
    falsch: [['Er \u00e4ndert nur den Betrag der Spannung', 'Das macht der L\u00e4ngsregler (Stufenschalter), er steuert vor allem die Blindleistung.'], ['Er kompensiert die Blindleistung der Leitung', 'Das machen Kondensatoren oder Drosseln.'], ['Er begrenzt die Kurzschlussstr\u00f6me im Netz mit seiner grossen Streureaktanz', 'Nicht prim\u00e4r.']],
    h: 'Wirkleistung folgt dem Winkel.', z: 'Woche 8.'}
];
GEN.t_begriff = () => ausListe('trafo', TRAFO);

// ---------- 9 Bezogene Groessen (p.u.) ----------
B.pubasis = ({ub, sb}) => {
  const zb = ub * ub / sb, ib = sb / (W3 * ub), ok = [zb, ib];
  const t = v => T`$Z_B = ${fR(v[0])}$, $I_B = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('pu', {
    frage: T`Bezugsgr\u00f6ssen $S_B = ${fVA(sb)}$, $U_B = ${fV(ub)}$ (verkettet). Bezugsimpedanz und Bezugsstrom?`,
    ok: o(ok, T`$Z_B = \frac{U_B^2}{S_B}$, $I_B = \frac{S_B}{\sqrt3U_B}$.`),
    falsch: [o([zb / 3, ib], 'Durch 3 geteilt. Mit verketteter Spannung und Drehstromleistung ist $Z_B = \\frac{U_B^2}{S_B}$ schon der Strangwert.'), o([zb, sb / ub], T`$\sqrt3$ beim Strom vergessen.`), o([sb / (ub * ub), ib], 'Kehrwert: Das ist der Bezugsleitwert.'), o([zb * 3, ib * W3], 'Mit Faktor 3 und $\\sqrt3$ verrechnet.')],
    hinweis: 'Zwei Gr\u00f6ssen frei w\u00e4hlen, der Rest folgt. Meist $S_B$ f\u00fcr das ganze Netz, $U_B$ je Spannungsebene.',
    zw: T`$U_B^2 = ${zahl(ub * ub, 4)}\,\mathrm{V^2}$`,
    weg: [T`$Z_B = \frac{${zahl(ub)}^2}{${zahl(sb, 4)}} = ${fR(zb)}$.`, T`$I_B = \frac{${zahl(sb, 4)}}{\sqrt3\cdot${zahl(ub)}} = ${fA(ib)}$.`],
    chk: {orakel: 'pubasis', ub, sb}, min: 2});
};
GEN.u_basis = () => B.pubasis({ub: pick([400, 10e3, 16e3, 20e3, 110e3, 220e3, 380e3]), sb: pick([1e6, 10e6, 100e6])});

B.puwechsel = ({z, s1, u1, s2, u2}) => {
  const ok = z * (s2 / s1) * Math.pow(u1 / u2, 2);
  const o = (x, warum) => ({text: M(fPU(x)), wert: x, warum});
  return sc('pu', {
    frage: T`Ein Element hat $z = ${fPU(z)}$ bezogen auf $${fVA(s1)}$ und $${fV(u1)}$. Wie gross ist $z$ bezogen auf $${fVA(s2)}$ und $${fV(u2)}$?`,
    ok: o(ok, T`$z_{neu} = z_{alt}\frac{S_{neu}}{S_{alt}}\left(\frac{U_{alt}}{U_{neu}}\right)^2$.`),
    falsch: [o(z * (s1 / s2) * Math.pow(u1 / u2, 2), 'Leistungsverh\u00e4ltnis umgekehrt: Gr\u00f6ssere Bezugsleistung macht $z$ gr\u00f6sser.'), o(z * (s2 / s1) * Math.pow(u2 / u1, 2), 'Spannungsverh\u00e4ltnis umgekehrt.'), o(z * (s2 / s1) * (u1 / u2), 'Spannungsverh\u00e4ltnis nicht quadriert.'), o(z * (s2 / s1), 'Spannungsverh\u00e4ltnis vergessen.'), o(z, 'Unver\u00e4ndert \u00fcbernommen: p.u.-Werte h\u00e4ngen von der Bezugsleistung ab.'), o(z * Math.pow(s2 / s1, 2) * Math.pow(u1 / u2, 2), 'Leistungsverh\u00e4ltnis quadriert: Die Leistung geht linear ein.')],
    hinweis: 'Ohmwert bleibt gleich: $Z = z_{alt}Z_{B,alt} = z_{neu}Z_{B,neu}$.',
    zw: T`$\frac{S_{neu}}{S_{alt}} = ${zahl(s2 / s1, 4)}$, $\left(\frac{U_{alt}}{U_{neu}}\right)^2 = ${zahl(Math.pow(u1 / u2, 2), 4)}$`,
    weg: [T`$z_{neu} = ${zahl(z)}\cdot${zahl(s2 / s1, 4)}\cdot${zahl(Math.pow(u1 / u2, 2), 4)} = ${fPU(ok)}$.`],
    chk: {orakel: 'puwechsel', z, s1, u1, s2, u2}, min: 2});
};
GEN.u_wechsel = () => { const u1 = pick([10e3, 20e3, 110e3, 220e3]); return B.puwechsel({z: pick([0.06, 0.1, 0.12, 0.15, 0.2]), s1: pick([25e6, 40e6, 63e6, 250e6]), u1, s2: 100e6, u2: r6(u1 * pick([1, 1, 1.05, 0.95]))}); };

B.pukette = ({sb, ug, sg, xg, st, ukt, ul, xl}, fig) => {
  const zb = ul * ul / sb, x1 = xg * sb / sg, x2 = ukt * sb / st, x3 = xl / zb, xs = x1 + x2 + x3, ib = sb / (W3 * ul), ik = ib / xs, ok = [xs, ik];
  const t = v => T`$x_\Sigma = ${fPU(v[0])}$, $I_k = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('pu', {
    fig: fig ? '' : T`Generator $${fVA(sg)}$, $x_d'' = ${fPU(xg)}$, Blocktrafo $${fVA(st)}$, $u_k = ${pc(ukt)}$, Leitung $X = ${fR(xl)}$ auf der $${fV(ul)}$-Seite.`,
    frage: T`Bezug $S_B = ${fVA(sb)}$, $U_B = ${fV(ul)}$ auf der Leitungsseite. Gesamtreaktanz und dreipoliger Kurzschlussstrom am Leitungsende bei $u = 1\,\mathrm{p.u.}$?`,
    ok: o(ok, T`Alle Reaktanzen auf $S_B$ umrechnen, addieren, $i_k = \frac{1}{x_\Sigma}$, $I_k = i_kI_B$.`),
    falsch: [o([xg + ukt + x3, ib / (xg + ukt + x3)], 'Die Werte nicht auf die gemeinsame Bezugsleistung umgerechnet.'), o([x1 + x2 + xl, ib / (x1 + x2 + xl)], 'Die Leitung in Ohm statt p.u. addiert.'), o([xs, ib * xs], 'Mit $x_\\Sigma$ multipliziert statt geteilt.'), o([xs, sb / ul / xs], T`$\sqrt3$ im Bezugsstrom vergessen.`)],
    hinweis: 'Bei passenden Bemessungsspannungen fallen die \u00dcbersetzungen in p.u. weg: Das ist der Vorteil.',
    zw: T`$x_G = ${fPU(x1)}$, $x_T = ${fPU(x2)}$, $Z_B = ${fR(zb)}$, $x_L = ${fPU(x3)}$, $I_B = ${fA(ib)}$`,
    weg: [T`$x_\Sigma = ${zahl(x1, 4)} + ${zahl(x2, 4)} + ${zahl(x3, 4)} = ${fPU(xs)}$.`, T`$I_k = \frac{${zahl(ib, 4)}}{${zahl(xs, 4)}} = ${fA(ik)}$.`],
    chk: {orakel: 'pukette', sb, sg, xg, st, ukt, ul, xl}, min: 4});
};
GEN.u_kette = () => { const sg = pick([50e6, 100e6, 250e6]); return B.pukette({sb: 100e6, ug: 10.5e3, sg, xg: pick([0.12, 0.15, 0.2]), st: sg, ukt: pick([0.1, 0.12, 0.13]), ul: pick([110e3, 220e3]), xl: pick([10, 20, 40, 60])}); };

const PU = [
  {f: 'Warum rechnet man im Netz mit bezogenen Gr\u00f6ssen?', ok: ['\u00dcbersetzungen fallen weg, typische Werte liegen eng beisammen', 'Alle Spannungsebenen auf einen Nenner.'],
    falsch: [['Die Rechnung wird damit genauer als in Volt und Ampere, weil weniger gerundet wird', 'Genauigkeit gleich, nur bequemer.'], ['Man braucht damit keine komplexen Zahlen mehr', 'Die bleiben.'], ['Die Leistung ist dann an jeder Stelle gleich 1', 'Nur die Bezugsleistung.']],
    h: 'Trafo $u_k$ typisch 4 bis 15 %.', z: 'Woche 8.'}
];
GEN.u_begriff = () => ausListe('pu', PU);

// ---------- 10 Leitungsbelaege (Woche 9 und 10) ----------
// L' = mu0/(2 pi) (1/(4n) + ln(GMD/GMR)), C'_B = 1/(18 ln(GMD/GMR)) uF/km, GMR mit geometrischem Radius r
const gmrB = (r, a, n) => (n === 1 ? r : n === 2 ? Math.sqrt(r * a) : n === 3 ? Math.cbrt(r * a * a) : Math.pow(r * a * a * a * Math.SQRT2, 0.25));
B.br = ({kappa, a, n, t, alpha}) => {
  const r20 = 1000 / (kappa * a * n), ok = r20 * (1 + alpha * (t - 20));
  const o = (x, warum) => ({text: M(Q(x * 1000, 'mOhmKm')), wert: x, warum});
  return sc('belag', {
    frage: T`B\u00fcndelleiter mit $n = ${n}$ Teilleitern zu je $${Q(a, 'mm2')}$, $\kappa_{20} = ${zahl(kappa)}\,\mathrm{\frac{m}{\Omega\,mm^2}}$, $\alpha = ${zahl(alpha)}\,\mathrm{K^{-1}}$. Widerstandsbelag bei $${Q(t, 'degC')}$?`,
    ok: o(ok, T`$R'_{20} = \frac{1}{\kappa A n}$, dann $R'_T = R'_{20}(1 + \alpha(T - 20))$.`),
    falsch: [o(r20, 'Temperatur vergessen.'), o(r20 * n * (1 + alpha * (t - 20)), 'Mit $n$ multipliziert: Parallele Teilleiter senken den Widerstand.'), o(r20 * (1 + alpha * t), 'Von 0 statt 20 Grad aus gerechnet.'), o(r20 * (1 - alpha * (t - 20)), 'Vorzeichen: Metall wird warm schlechter leitend.')],
    hinweis: 'Einheit sauber halten: Mit $A$ in mm\u00b2 und $\\kappa$ in m/(\u03a9mm\u00b2) kommt \u03a9/m, mal 1000 gibt \u03a9/km.',
    zw: T`$R'_{20} = \frac{1000}{${zahl(kappa)}\cdot${zahl(a)}\cdot${n}} = ${Q(r20 * 1000, 'mOhmKm', 4)}$`,
    weg: [T`$R'_T = ${zahl(r20 * 1000, 4)}\cdot(1 + ${zahl(alpha)}\cdot${zahl(t - 20)}) = ${Q(ok * 1000, 'mOhmKm')}$.`],
    chk: {orakel: 'br', kappa, a, n, t, alpha}, min: 2});
};
GEN.b_r = () => B.br({kappa: pick([34.5, 35, 56]), a: pick([95, 150, 240, 300, 550]), n: pick([1, 2, 3, 4]), t: pick([40, 60, 80]), alpha: 0.004});

B.bgeo = ({d1, d2, d3, r, a, n}, fig) => {
  const gmd = Math.cbrt(d1 * d2 * d3), gmr = gmrB(r, a, n), ok = [gmd, gmr];
  const t = v => T`$GMD = ${Q(v[0], 'm', 4)}$, $GMR = ${Q(v[1] * 1000, 'mm', 4)}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('belag', {
    fig: fig ? '' : T`Leiterabst\u00e4nde $d_{12} = ${Q(d1, 'm')}$, $d_{23} = ${Q(d2, 'm')}$, $d_{13} = ${Q(d3, 'm')}$. ${n}er-B\u00fcndel, Teilleiterradius $r = ${Q(r * 1000, 'mm')}$, Teilleiterabstand $a = ${Q(a * 1000, 'mm')}$.`,
    frage: 'Wie gross sind der mittlere geometrische Abstand und der Ersatzradius des B\u00fcndels?',
    ok: o(ok, T`$GMD = \sqrt[3]{d_{12}d_{23}d_{13}}$, $GMR = \sqrt[n]{r\,a_{12}\cdots a_{1n}}$.`),
    falsch: [o([(d1 + d2 + d3) / 3, gmr], 'Arithmetisch gemittelt statt geometrisch.'), o([gmd, Math.pow(r * a * a * a, 0.25)], n === 4 ? 'Die Diagonale im Viererb\u00fcndel vergessen: Sie ist $\\sqrt2 a$.' : 'Formel des Viererb\u00fcndels ohne Diagonale verwendet.'),
      o([gmd, r], 'Teilleiterradius statt B\u00fcndelradius.'), o([gmd, a / 2], 'Halber Teilleiterabstand ist kein Ersatzradius.'), o([Math.sqrt(d1 * d2), gmr], 'Nur zwei Abst\u00e4nde ber\u00fccksichtigt.')],
    hinweis: 'B\u00fcndel wirkt wie ein dicker Leiter: kleinere Induktivit\u00e4t, gr\u00f6ssere Kapazit\u00e4t, weniger Korona.',
    zw: T`$d_{12}d_{23}d_{13} = ${zahl(d1 * d2 * d3, 4)}\,\mathrm{m^3}$`,
    weg: [T`$GMD = ${Q(gmd, 'm', 4)}$.`, T`$GMR = ${Q(gmr * 1000, 'mm', 4)}$.`],
    chk: {orakel: 'bgeo', d1, d2, d3, r, a, n}, min: 3});
};
GEN.b_geo = () => { const d = pick([6, 8, 9, 11, 12]), flach = zufall() < 0.5, n = pick([2, 3, 4]); return B.bgeo({d1: d, d2: flach ? d : r6(d * 1.2), d3: flach ? 2 * d : r6(d * 1.5), r: pick([8.55, 10.95, 12.1]) / 1000, a: pick([0.4, 0.45]), n}); };

B.bl = ({gmd, gmr, n, f}, fig) => {
  const l = 0.2 * (1 / (4 * n) + Math.log(gmd / gmr)), x = 2 * PI * f * l / 1000, ok = [l, x];
  const t = v => T`$L' = ${Q(v[0], 'mHkm')}$, $X' = ${Q(v[1], 'OhmKm')}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  const l2 = 0.2 * Math.log(gmd / gmr);
  return sc('belag', {
    fig: fig ? '' : T`Drehstromleitung, $GMD = ${Q(gmd, 'm', 4)}$, ${n}er-B\u00fcndel mit $GMR = ${Q(gmr * 1000, 'mm', 4)}$, $f = ${Q(f, 'Hz')}$.`,
    frage: 'Induktivit\u00e4ts- und Reaktanzbelag pro Leiter?',
    ok: o(ok, T`$L' = \frac{\mu_0}{2\pi}\left(\frac{1}{4n} + \ln\frac{GMD}{GMR}\right)$ mit $\frac{\mu_0}{2\pi} = 0.2\,\mathrm{mH/km}$.`),
    falsch: [o([l2, 2 * PI * f * l2 / 1000], T`Den inneren Anteil $\frac{1}{4n}$ vergessen.`), o([0.2 * (0.25 + Math.log(gmd / gmr)), 2 * PI * f * 0.2 * (0.25 + Math.log(gmd / gmr)) / 1000], T`$\frac14$ statt $\frac{1}{4n}$: Der innere Anteil teilt sich auf $n$ Teilleiter.`),
      o([0.4 * (1 / (4 * n) + Math.log(gmd / gmr)), 4 * PI * f * (1 / (4 * n) + Math.log(gmd / gmr)) * 0.2 / 1000], T`Mit $\frac{\mu_0}{\pi}$ wie bei der Doppelleitung gerechnet.`), o([l, f * l / 1000], T`$X' = fL'$ ohne $2\pi$.`)],
    hinweis: T`Freileitung typisch $X' \approx 0.25$ bis $0.4\,\Omega/\mathrm{km}$, Kabel viel kleiner.`,
    zw: T`$\ln\frac{GMD}{GMR} = ${zahl(Math.log(gmd / gmr), 4)}$`,
    weg: [T`$L' = 0.2\left(\frac{1}{${4 * n}} + ${zahl(Math.log(gmd / gmr), 4)}\right) = ${Q(l, 'mHkm', 4)}$.`, T`$X' = 2\pi\cdot${zahl(f)}\cdot${zahl(l / 1000, 4)} = ${Q(x, 'OhmKm', 4)}$.`],
    chk: {orakel: 'bl', gmd, gmr, n, f}, min: 2});
};
const belZufall = () => { const n = pick([1, 2, 4]), r = pick([8.55, 10.95, 12.1]) / 1000; return {gmd: r6(pick([4, 6, 8, 10, 13.86])), gmr: r6(+gmrB(r, 0.4, n).toPrecision(4)), n}; };
GEN.b_l = () => B.bl(Object.assign(belZufall(), {f: 50}));

B.bc = ({gmd, gmr, u, f}, fig) => {
  const c = 1 / (18 * Math.log(gmd / gmr)), q = u * u * 2 * PI * f * c * 1e-6, ok = [c * 1000, q / 1000];
  const t = v => T`$C'_B = ${Q(v[0], 'nFkm')}$, $Q'_C = ${Q(v[1], 'kvarkm')}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('belag', {
    fig: fig ? '' : T`Drehstromleitung, $GMD = ${Q(gmd, 'm', 4)}$, $GMR = ${Q(gmr * 1000, 'mm', 4)}$, $U = ${fV(u)}$, $${Q(f, 'Hz')}$.`,
    frage: 'Betriebskapazit\u00e4t pro Leiter und Ladeleistung pro km (alle drei Leiter)?',
    ok: o(ok, T`$C'_B = \frac{1}{18\ln\frac{GMD}{GMR}}\,\mathrm{\mu F/km}$, $Q'_C = U^2\omega C'_B$.`),
    falsch: [o([c * 1000, q / 3000], 'Mit der Strangspannung, aber nur ein Leiter: Das ist ein Drittel.'), o([c * 1000, 3 * q / 1000], 'Mit der verketteten Spannung und mal 3: Das z\u00e4hlt doppelt.'),
      o([1000 / (18 * Math.log10(gmd / gmr)), u * u * 2 * PI * f * 1e-6 / (18 * Math.log10(gmd / gmr)) / 1000], 'Zehnerlogarithmus statt nat\u00fcrlichem Logarithmus.'), o([c * 1000, u * u * f * c * 1e-9], T`$\omega$ durch $f$ ersetzt.`)],
    hinweis: 'Die Ladeleistung steigt mit $U^2$: Bei 380 kV rund 0.5 Mvar/km, deshalb Drosseln an langen Leitungen.',
    zw: T`$\ln\frac{GMD}{GMR} = ${zahl(Math.log(gmd / gmr), 4)}$`,
    weg: [T`$C'_B = \frac{1}{18\cdot${zahl(Math.log(gmd / gmr), 4)}} = ${Q(c * 1000, 'nFkm', 4)}$.`, T`$Q'_C = ${zahl(u)}^2\cdot${zahl(2 * PI * f, 4)}\cdot${zahl(c * 1e-6, 4)} = ${Q(q / 1000, 'kvarkm')}$.`],
    chk: {orakel: 'bc', gmd, gmr, u, f}, min: 2});
};
GEN.b_c = () => B.bc(Object.assign(belZufall(), {u: pick([110e3, 220e3, 380e3]), f: 50}));

const BELAG = [
  {f: 'Warum verwendet man bei H\u00f6chstspannung B\u00fcndelleiter?', ok: ['Sie senken die Randfeldst\u00e4rke und damit die Koronaverluste', 'Gr\u00f6sserer Ersatzradius.'],
    falsch: [['Damit der Widerstand steigt und Kurzschl\u00fcsse kleiner werden', 'Er sinkt.'], ['Damit die Kapazit\u00e4t sinkt und weniger Ladestrom fliesst', 'Sie steigt.'], ['Weil dicke Einzelleiter nicht herstellbar sind', 'Nicht der Hauptgrund.']],
    h: '$P_{nat} = \\frac{U^2}{Z_W}$ mit $Z_W = \\sqrt{\\frac{L\'}{C\'}}$.', z: 'Woche 10.'},
  {f: 'Wozu dient das Verdrillen einer Drehstromleitung?', ok: ['Alle drei Leiter erhalten im Mittel gleiche Bel\u00e4ge', 'Darum darf man mit GMD rechnen.'],
    falsch: [['Damit die Leitung k\u00fcrzer wird und weniger kostet', 'Nein.'], ['Damit die Erdkapazit\u00e4t der Leiter verschwindet und kein Ladestrom fliesst', 'Sie wird nur gleich verteilt.'], ['Damit die Verluste der Leitung deutlich sinken', 'Kaum Einfluss.']],
    h: 'Jeder Leiter nimmt jede Position ein Drittel der Strecke ein.', z: 'Symmetrie.'}
];
GEN.b_begriff = () => ausListe('belag', BELAG);

// ---------- 11 Leitungen (Woche 11 und 12) ----------
B.lzw = ({l, c, u}) => {
  const zw = Math.sqrt(l * 1e-3 / (c * 1e-9)), pn = u * u / zw, ok = [zw, pn];
  const t = v => T`$Z_W = ${fR(v[0])}$, $P_{nat} = ${fW(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('leitung', {
    frage: T`Verlustlose Leitung mit $L' = ${Q(l, 'mHkm')}$ und $C' = ${Q(c, 'nFkm')}$ bei $U = ${fV(u)}$. Wellenwiderstand und nat\u00fcrliche Leistung?`,
    ok: o(ok, T`$Z_W = \sqrt{\frac{L'}{C'}}$, $P_{nat} = \frac{U^2}{Z_W}$.`),
    falsch: [o([Math.sqrt(l / c), u * u / Math.sqrt(l / c)], 'Einheiten nicht umgerechnet: mH und nF.'), o([zw, u * u / zw / 3], 'Durch 3 geteilt: Mit verketteter Spannung ist $\\frac{U^2}{Z_W}$ schon die Drehstromleistung.'), o([zw, u * u / zw * 3], 'Mal 3 mit verketteter Spannung.'), o([l * 1e-3 / (c * 1e-9), u * u / (l * 1e-3 / (c * 1e-9))], 'Wurzel vergessen.')],
    hinweis: 'Bei $P_{nat}$ gleichen sich Ladeleistung und induktiver Blindleistungsbedarf aus, die Spannung bleibt l\u00e4ngs der Leitung konstant.',
    zw: T`$\frac{L'}{C'} = ${zahl(l * 1e-3 / (c * 1e-9), 4)}\,\Omega^2$`,
    weg: [T`$Z_W = ${fR(zw)}$.`, T`$P_{nat} = \frac{${zahl(u)}^2}{${zahl(zw, 4)}} = ${fW(pn)}$.`],
    chk: {orakel: 'lzw', l, c, u}, min: 2});
};
GEN.l_zw = () => B.lzw({l: pick([0.8, 0.9, 1.0, 1.25, 1.3]), c: pick([9, 9.5, 11, 12.5, 14]), u: pick([110e3, 220e3, 380e3])});

B.lp = ({u1, u2, x, d}) => {
  const ok = u1 * u2 / x * Math.sin(rad(d));
  const o = (v, warum) => ({text: M(fW(v)), wert: v, warum});
  return sc('leitung', {
    frage: T`Zwei Netzknoten mit $U_1 = ${fV(u1)}$ und $U_2 = ${fV(u2)}$ (verkettet) sind \u00fcber $X = ${fR(x)}$ verbunden, \u00dcbertragungswinkel $\delta = ${fG(d)}$. Welche Wirkleistung fliesst?`,
    ok: o(ok, T`$P = \frac{U_1U_2}{X}\sin\delta$, mit verketteten Spannungen schon dreiphasig.`),
    falsch: [o(ok / 3, 'Durch 3 geteilt.'), o(u1 * u2 / x * Math.cos(rad(d)), 'Cosinus statt Sinus.'), o(u1 * u2 / x * rad(d) * 3, 'Kleinwinkeln\u00e4herung mit Faktor 3.'), o(u1 * u2 / x, 'Das ist die Stabilit\u00e4tsgrenze bei 90 Grad.')],
    hinweis: 'Wirkleistung fliesst zum nacheilenden Winkel, Blindleistung zur tieferen Spannung.',
    zw: T`$\frac{U_1U_2}{X} = ${fW(u1 * u2 / x)}$`,
    weg: [T`$P = ${fW(u1 * u2 / x)}\cdot\sin${fG(d)} = ${fW(ok)}$.`],
    chk: {orakel: 'lp', u1, u2, x, d}, min: 2});
};
GEN.l_p = () => { const u = pick([110e3, 220e3, 380e3]); return B.lp({u1: u, u2: r6(u * pick([0.95, 0.98, 1])), x: pick([10, 25, 40, 60, 80]), d: pick([5, 10, 15, 20, 30])}); };

B.llade = ({u, c, len, f}) => {
  const w = 2 * PI * f, q = u * u * w * c * 1e-9 * len, ic = u / W3 * w * c * 1e-9 * len, ok = [q, ic];
  const t = v => T`$Q_C = ${fvar(v[0])}$, $I_C = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('leitung', {
    frage: T`Eine $${Q(len, 'km')}$ lange Leitung mit $C'_B = ${Q(c, 'nFkm')}$ liegt im Leerlauf an $${fV(u)}$, $${Q(f, 'Hz')}$. Ladeleistung und Ladestrom am Anfang (n\u00e4herungsweise, ganze Kapazit\u00e4t am Anfang)?`,
    ok: o(ok, T`$Q_C = U^2\omega C'l$, $I_C = \frac{U}{\sqrt3}\omega C'l$.`),
    falsch: [o([q / 3, ic], 'Nur ein Strang.'), o([q, ic * W3], 'Mit der verketteten Spannung am Strang.'), o([q / 2, ic / 2], 'Halbe Kapazit\u00e4t: Das ist das \u03c0-Ersatzschaltbild pro Seite. Gefragt ist die gesamte.'), o([u * u * f * c * 1e-9 * len, u / W3 * f * c * 1e-9 * len], 'Ohne $2\\pi$.')],
    hinweis: 'Kabel haben eine viel gr\u00f6ssere Kapazit\u00e4t als Freileitungen: Darum sind lange Wechselstromkabel begrenzt.',
    zw: T`$\omega C'l = ${zahl(w * c * 1e-9 * len, 4)}\,\mathrm S$`,
    weg: [T`$Q_C = ${zahl(u)}^2\cdot${zahl(w * c * 1e-9 * len, 4)} = ${fvar(q)}$.`, T`$I_C = ${fA(ic)}$.`],
    chk: {orakel: 'llade', u, c, len, f}, min: 2});
};
GEN.l_lade = () => { const kabel = zufall() < 0.4; return B.llade({u: pick([10e3, 20e3, 110e3, 220e3, 380e3]), c: kabel ? pick([150, 250, 300]) : pick([9, 10, 12.5]), len: pick([10, 20, 50, 100, 200]), f: 50}); };

B.lferr = ({l, c, len, f}) => {
  const b = 2 * PI * f * Math.sqrt(l * 1e-3 * c * 1e-9) * len, ok = [deg(b), 1 / Math.cos(b)];
  const t = v => T`$\beta l = ${fG(v[0])}$, $\frac{U_2}{U_1} = ${zahl(v[1], 4)}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  return sc('leitung', {
    frage: T`Verlustlose Leitung, $L' = ${Q(l, 'mHkm')}$, $C' = ${Q(c, 'nFkm')}$, L\u00e4nge $${Q(len, 'km')}$, $${Q(f, 'Hz')}$, am Ende offen. Wie stark steigt die Spannung am Ende (Ferranti-Effekt)?`,
    ok: o(ok, T`$\beta = \omega\sqrt{L'C'}$, Leerlauf: $\frac{U_2}{U_1} = \frac{1}{\cos\beta l}$.`),
    falsch: [o([deg(b), Math.cos(b)], 'Kehrwert vergessen: Am offenen Ende steigt die Spannung.'), o([deg(b), 1 / (1 - b * b)], T`Ohne Faktor $\frac12$ in der N\u00e4herung $\frac{1}{1 - \frac{(\beta l)^2}{2}}$.`), o([b, 1 / Math.cos(rad(b))], 'Bogenmass als Grad gelesen.'), o([deg(b) * 2, 1 / Math.cos(2 * b)], 'Doppelte L\u00e4nge gerechnet.')],
    hinweis: 'Wellenl\u00e4nge bei 50 Hz rund 6000 km. F\u00fcr 1000 km sind das 60 Grad, die Spannung verdoppelt sich.',
    zw: T`$\beta = ${zahl(b / len * 1000, 4)}\cdot10^{-3}\,\mathrm{rad/km}$`,
    weg: [T`$\beta l = ${zahl(b, 4)}\,\mathrm{rad} = ${fG(deg(b))}$.`, T`$\frac{U_2}{U_1} = \frac{1}{\cos${fG(deg(b))}} = ${zahl(ok[1], 4)}$.`],
    chk: {orakel: 'lferr', l, c, len, f}, min: 3});
};
GEN.l_ferr = () => B.lferr({l: pick([0.9, 1.0, 1.1]), c: pick([11, 12, 12.5]), len: pick([100, 200, 300, 500, 800]), f: 50});

const LEIT = [
  {f: 'Was passiert bei Schwachlast (P kleiner als P_nat) auf einer langen Freileitung?', ok: ['Die Ladeleistung \u00fcberwiegt, die Spannung am Ende steigt', 'Kapazitiver \u00dcberschuss.'],
    falsch: [['Die Spannung am Ende sinkt wegen des Ladestroms', 'Das gilt bei Starklast.'], ['Nichts, die Spannung bleibt \u00fcber die L\u00e4nge konstant', 'Nur bei $P_{nat}$.'], ['Die Leitung wird instabil und muss vom Schutz sofort abgeschaltet werden', 'Stabilit\u00e4t ist ein Starklastproblem.']],
    h: 'Gegenmittel: Kompensationsdrosseln.', z: 'Woche 11.'},
  {f: 'Wann reicht das einfache Ersatzschaltbild (nur L\u00e4ngsimpedanz) statt des \u03c0-Glieds?', ok: ['Bei kurzen Leitungen, wenn die Querkapazit\u00e4t keine Rolle spielt', 'Ladestrom klein gegen Laststrom.'],
    falsch: [['Bei Kabeln, weil ihr Kapazit\u00e4tsbelag besonders klein ist und wegf\u00e4llt', 'Die haben eine grosse Kapazit\u00e4t.'], ['Bei H\u00f6chstspannung, weil dort $X \\gg R$ gilt', 'Dort ist die Ladeleistung gross.'], ['Immer, wenn man nur die Wirkleistung rechnen will', 'Die Kapazit\u00e4t beeinflusst auch die Spannung.']],
    h: 'Lange Leitung: Leitungsgleichungen mit cosh und sinh.', z: 'L\u00e4nge entscheidet.'}
];
GEN.l_begriff = () => ausListe('leitung', LEIT);

// ---------- 12 Stationaere Netzberechnung (Woche 13) ----------
B.xnaeh = ({r, x, p, q, u}) => {
  const ok = (r * p + x * q) / (u * u);
  const o = (v, warum) => ({text: M(pc(v)), wert: v, warum});
  return sc('netz', {
    frage: T`Eine Last $P = ${fW(p)}$, $Q = ${fvar(q)}$ h\u00e4ngt \u00fcber $R = ${fR(r)}$, $X = ${fR(x)}$ (pro Leiter) an $U = ${fV(u)}$. Wie gross ist der relative Spannungsfall n\u00e4herungsweise?`,
    ok: o(ok, T`$\Delta u \approx \frac{RP + XQ}{U^2}$.`),
    falsch: [o((r * p - x * q) / (u * u), 'Minus statt plus: Induktive Last erh\u00f6ht den Spannungsfall.'), o(Math.hypot(r, x) * Math.hypot(p, q) / (u * u), 'Betrag statt L\u00e4ngsanteil: Das ist eine obere Grenze.'), o((r * p + x * q) / (u * u) * 3, 'Mal 3 gerechnet.'), o((r * q + x * p) / (u * u), 'R und X vertauscht.')],
    hinweis: T`Im Hochspannungsnetz $X \gg R$: Spannung h\u00e4ngt vor allem an $Q$. Im Niederspannungsnetz $R$ gross: $P$ z\u00e4hlt.`,
    zw: T`$RP = ${zahl(r * p, 4)}$, $XQ = ${zahl(x * q, 4)}$`,
    weg: [T`$\Delta u = \frac{${zahl(r * p, 4)} ${x * q < 0 ? '-' : '+'} ${zahl(Math.abs(x * q), 4)}}{${zahl(u)}^2} = ${pc(ok)}$.`],
    chk: {orakel: 'xnaeh', r, x, p, q, u}, min: 2});
};
const xZufall = () => {
  const u = pick([400, 10e3, 20e3, 110e3]), sl = u === 400 ? pick([50e3, 100e3, 200e3]) : u === 110e3 ? pick([50e6, 100e6]) : pick([2e6, 4e6, 8e6]);
  const cos = pick([0.8, 0.9, 0.95, 1]), kap = zufall() < 0.2 ? -1 : 1, xx = +(pick([0.02, 0.03, 0.04, 0.05]) * u * u / sl).toPrecision(2), rx = u === 400 ? pick([1, 2, 3]) : u === 110e3 ? pick([0.1, 0.2]) : pick([0.3, 0.5, 1]);
  return {u, r: r6(+(xx * rx).toPrecision(2)), x: r6(xx), p: r6(sl * cos), q: r6(kap * +(sl * Math.sqrt(1 - cos * cos)).toPrecision(2))};
};
GEN.x_naeh = () => B.xnaeh(xZufall());

B.xfalla = ({r, x, p, q, u2}, fig) => {
  const z = cx(r, x), i = cdiv(cx(p, -q), cx(u2)), u1 = cadd(cx(u2), cmul(z, i)), ok = [cabs(u1), (cabs(u1) - u2) / u2];
  const t = v => T`$U_1 = ${fV(v[0])}$, $\Delta u = ${pc(v[1])}$`;
  const o = (v, warum) => ({text: t(v), wert: v, warum});
  const naeh = u2 + (r * p + x * q) / u2;
  const f2 = cabs(cadd(cx(u2), cmul(z, cdiv(cx(p, q), cx(u2)))));
  return sc('netz', {
    fig: fig ? '' : '',
    frage: T`Am Leitungsende soll $U_2 = ${fV(u2)}$ (verkettet) bei $P = ${fW(p)}$, $Q = ${fvar(q)}$ anliegen. L\u00e4ngsimpedanz $\underline Z = ${fK(z)}\,\Omega$ pro Leiter. Welche Spannung braucht es am Anfang (Fall A)?`,
    ok: o(ok, T`$\underline U_1 = \underline U_2 + \underline Z\frac{P - jQ}{U_2}$ mit verketteten Gr\u00f6ssen.`),
    falsch: [o([naeh, (naeh - u2) / u2], 'Nur der L\u00e4ngsspannungsfall: gute N\u00e4herung, aber nicht exakt. Hier fehlt der Querspannungsfall.'), o([f2, (f2 - u2) / u2], 'Strom nicht konjugiert: $\\underline I = \\left(\\frac{\\underline S}{\\sqrt3\\underline U}\\right)^*$.'),
      o([u2 + cabs(z) * Math.hypot(p, q) / u2, cabs(z) * Math.hypot(p, q) / (u2 * u2)], 'Betr\u00e4ge addiert: Die Zeiger haben verschiedene Winkel.'), o([u2 + cabs(cmul(z, i)) * 3, cabs(cmul(z, i)) * 3 / u2], 'Spannungsfall mal 3: Mit verketteten Gr\u00f6ssen ist $\\underline Z\\frac{P - jQ}{U}$ schon verkettet.')],
    hinweis: 'Fall A: Ende bekannt, direkt vorw\u00e4rts rechnen. Fall B: Anfang bekannt, quadratische Gleichung.',
    zw: T`$\frac{P - jQ}{U_2} = ${fK(i, 4)}\,\mathrm A$`,
    weg: [T`$\underline Z\frac{P - jQ}{U_2} = ${fK(cmul(z, i), 4)}\,\mathrm V$.`, T`$\underline U_1 = ${fK(u1, 5)}\,\mathrm V$, $U_1 = ${fV(cabs(u1))}$.`],
    chk: {orakel: 'xfalla', r, x, p, q, u2}, min: 3});
};
GEN.x_falla = () => { const d = xZufall(); return B.xfalla({r: d.r, x: d.x, p: d.p, q: d.q, u2: d.u}); };

B.xfallb = ({r, x, p, q, u1}, fig) => {
  const a = 2 * (r * p + x * q) - u1 * u1, b = (r * r + x * x) * (p * p + q * q), disk = a * a - 4 * b;
  if (disk < 0) return null;
  const u2 = Math.sqrt((-a + Math.sqrt(disk)) / 2), ok = u2;
  const o = (v, warum) => ({text: M(fV(v)), wert: v, warum});
  return sc('netz', {
    fig: fig ? '' : '',
    frage: T`Am Leitungsanfang liegen $U_1 = ${fV(u1)}$ (verkettet). Die Last am Ende nimmt $P = ${fW(p)}$ und $Q = ${fvar(q)}$ auf, $\underline Z = ${fK(cx(r, x))}\,\Omega$. Welche Spannung stellt sich am Ende ein (Fall B)?`,
    ok: o(ok, T`$x = U_2^2$: $x^2 + ax + b = 0$ mit $a = 2(RP + XQ) - U_1^2$, $b = Z^2S^2$, gr\u00f6ssere L\u00f6sung.`),
    falsch: [o(Math.sqrt(Math.max((-a - Math.sqrt(disk)) / 2, 0)), 'Die kleinere L\u00f6sung: physikalisch der instabile Ast.'), o(u1 - (r * p + x * q) / u1, 'N\u00e4herung mit $U_1$ statt $U_2$ im Nenner, nicht exakt.'), o(u1 - Math.hypot(r, x) * Math.hypot(p, q) / u1, 'Betr\u00e4ge abgezogen: Die Zeiger haben verschiedene Winkel.'), o(u1 + (r * p + x * q) / u1, 'Spannungsfall addiert statt abgezogen.'), o(u2 / W3, 'Strangspannung angegeben. Gefragt ist wie $U_1$ die verkettete Spannung.'), o(u1 - 2 * (r * p + x * q) / u1, 'Spannungsfall doppelt wie bei Hin- und R\u00fcckleiter. Im Drehstrom z\u00e4hlt pro Strang nur ein Leiter.')],
    hinweis: 'Ist die Diskriminante negativ, kann die Leitung die Last nicht \u00fcbertragen: Spannungskollaps.',
    zw: T`$a = ${zahl(a, 4)}\,\mathrm{V^2}$, $b = ${zahl(b, 4)}\,\mathrm{V^4}$`,
    weg: [T`$x = \frac{-a + \sqrt{a^2 - 4b}}{2} = ${zahl(u2 * u2, 5)}\,\mathrm{V^2}$.`, T`$U_2 = \sqrt x = ${fV(u2)}$.`],
    chk: {orakel: 'xfallb', r, x, p, q, u1}, min: 4});
};
GEN.x_fallb = () => { const d = xZufall(); return B.xfallb({r: d.r, x: d.x, p: d.p, q: d.q, u1: d.u}); };

B.xkomp = ({r, x, p, ql}) => {
  const ok = ql + r * p / x;
  const o = (v, warum) => ({text: M(fvar(v)), wert: v, warum});
  return sc('netz', {
    frage: T`Last $P = ${fW(p)}$, $Q_L = ${fvar(ql)}$ an einer Leitung mit $R = ${fR(r)}$, $X = ${fR(x)}$. Welche kapazitive Blindleistung $Q_C$ muss man an der Last zuschalten, damit der Spannungsfall n\u00e4herungsweise null wird?`,
    ok: o(ok, T`$RP + X(Q_L - Q_C) = 0$, also $Q_C = Q_L + \frac{RP}{X}$.`),
    falsch: [o(ql, 'Nur die Last kompensiert: Der Wirkstrom verursacht \u00fcber $R$ trotzdem einen Spannungsfall.'), o(ql - r * p / x, 'Vorzeichen: Man muss zus\u00e4tzlich \u00fcberkompensieren.'), o(ql + x * p / r, 'R und X vertauscht.'), o(r * p / x, 'Die Lastblindleistung vergessen.')],
    hinweis: '\u00dcberkompensation hebt die Spannung, typisch bei langen Leitungen mit grossem $R$.',
    zw: T`$\frac{RP}{X} = ${fvar(r * p / x)}$`,
    weg: [T`$Q_C = ${zahl(ql, 4)} + ${zahl(r * p / x, 4)} = ${fvar(ok)}$.`],
    chk: {orakel: 'xkomp', r, x, p, ql}, min: 2});
};
GEN.x_komp = () => { const d = xZufall(); return B.xkomp({r: d.r, x: d.x, p: d.p, ql: Math.abs(d.q)}); };

const NETZ = [
  {f: 'Was ist der Unterschied zwischen Fall A und Fall B der station\u00e4ren Netzberechnung?', ok: ['A: Ende bekannt, direkt. B: Anfangsspannung bekannt, quadratisch', 'Folie 13.'],
    falsch: [['A ist Drehstrom, B ist Einphasenwechselstrom', 'Beides Drehstrom.'], ['A rechnet mit der Querkapazit\u00e4t, B l\u00e4sst die Kapazit\u00e4t ganz weg', 'Das betrifft das Ersatzschaltbild.'], ['B ist immer eindeutig l\u00f6sbar, A nicht', 'Bei zu grosser Last nicht.']],
    h: 'Was ist bekannt, was gesucht?', z: 'Woche 13.'},
  {f: 'Warum regelt man im \u00dcbertragungsnetz die Spannung vor allem mit Blindleistung?', ok: ['Weil $X \\gg R$, der Spannungsfall $\\approx \\frac{XQ}{U^2}$', 'N\u00e4herungsformel.'],
    falsch: [['Weil die Wirkleistung im Netz nicht regelbar ist', 'Die regeln Kraftwerke.'], ['Weil Blindleistung keine Verluste verursacht', 'Sie macht Stromw\u00e4rme.'], ['Weil R im \u00dcbertragungsnetz genau null ist', 'Nur klein.']],
    h: '$\\Delta u \\approx \\frac{RP + XQ}{U^2}$.', z: 'X/R-Verh\u00e4ltnis.'}
];
GEN.x_begriff = () => ausListe('netz', NETZ);

// ---------- Richtig oder falsch ----------
RF.wirt = [
  ['Ohne Zins sind die Stromgestehungskosten die Summe aller Kosten durch die gesamte erzeugte Energie.', true, 'Quaschning, Woche 1.'],
  ['Ein h\u00f6herer Zinssatz senkt die Stromgestehungskosten einer PV-Anlage.', false, 'Kapitalintensive Anlagen werden mit Zins teurer.'],
  ['Der Annuit\u00e4tsfaktor ist mit Zins gr\u00f6sser als 1/n.', true, 'Zinsen kommen zur Tilgung dazu.'],
  ['Eine Ersatzinvestition im Jahr i wird mit q hoch minus i abgezinst.', true, 'Sp\u00e4tere Zahlung, heute weniger wert.'],
  ['Die Energier\u00fccklaufzeit einer PV-Anlage in der Schweiz liegt bei \u00fcber 20 Jahren.', false, 'Einige Jahre, je nach Technologie 1 bis 4.']
];
RF.pvstr = [
  ['Die Solarkonstante betr\u00e4gt etwa 1367 W/m\u00b2.', true, 'Mittlerer Abstand 149.6 Mio km.'],
  ['Bei AM 1.5 steht die Sonne 41.8 Grad \u00fcber dem Horizont.', true, '$\\frac{1}{\\sin41.8^\\circ} = 1.5$.'],
  ['Diffuse Strahlung auf eine geneigte Fl\u00e4che wird mit (1 + cos \u03b2)/2 gewichtet.', true, 'Isotropes Modell, Anteil des sichtbaren Himmels.'],
  ['Ein Photon mit 1300 nm kann in Silizium ein Elektron-Loch-Paar erzeugen.', false, '0.95 eV, kleiner als die Bandl\u00fccke 1.12 eV.'],
  ['Die optimale Neigung ist im Winter flacher als im Sommer.', false, 'Im Winter steht die Sonne tief, das Modul muss steiler stehen.']
];
RF.pvanl = [
  ['Die Leerlaufspannung eines Moduls steigt bei K\u00e4lte.', true, 'Negativer Temperaturkoeffizient.'],
  ['Die maximale Modulanzahl im Strang bestimmt man mit der MPP-Spannung bei hoher Temperatur.', false, 'Mit der Leerlaufspannung bei tiefster Temperatur.'],
  ['Bei der Strangzahl rechnet man mit 1.25 mal dem MPP-Strom.', true, 'Sicherheitszuschlag f\u00fcr hohe Einstrahlung.'],
  ['Die Performance Ratio vergleicht den realen Ertrag mit dem, den die Nennleistung bei der gemessenen Einstrahlung erg\u00e4be.', true, '$PR = \\frac{Y_F}{Y_R}$.'],
  ['Bypassdioden verhindern, dass verschattete Zellen als Verbraucher heiss werden.', true, 'Hot Spot.']
];
RF.wind = [
  ['Doppelte Windgeschwindigkeit gibt achtfache Leistung.', true, '$v^3$.'],
  ['Das Betz-Maximum liegt bei 16/27.', true, '0.593.'],
  ['Ein Asynchrongenerator im Generatorbetrieb hat positiven Schlupf.', false, '\u00dcbersynchron, $s < 0$.'],
  ['\u00dcber rauem Gel\u00e4nde (Wald, Stadt) ist die Rauigkeitsl\u00e4nge z0 klein.', false, 'Gross: bis etwa 1 m.'],
  ['Pitch-Regelung begrenzt die Leistung bei Starkwind durch Verstellen des Blattwinkels.', true, 'Folie Wind.']
];
RF.sm = [
  ['Im VZS hat ein Synchrongenerator negative Wirkleistung.', true, 'Er gibt ab.'],
  ['\u00dcbererregt nimmt die Synchronmaschine induktive Blindleistung auf.', false, 'Sie gibt sie ab, $Q < 0$ im VZS.'],
  ['Die Kippleistung steigt mit der Polradspannung.', true, '$\\frac{3U_sU_p}{X_d}$.'],
  ['Die Drehzahl einer Synchronmaschine am Netz h\u00e4ngt von der Last ab.', false, 'Synchron, $n = \\frac{60f}{p}$.'],
  ['Ein 2-poliger Turbogenerator dreht bei 50 Hz mit 3000 U/min.', true, '$p = 1$.']
];
RF.dreh = [
  ['Im Dreieck ist der Leiterstrom \u221a3 mal der Strangstrom.', true, 'Knotenregel mit Zeigern.'],
  ['Die Drehstromleistung ist S = 3 U I mit verketteter Spannung.', false, '$S = \\sqrt3UI$ verkettet oder $3U_sI$.'],
  ['Kondensatoren in Dreieck brauchen ein Drittel der Kapazit\u00e4t wie in Stern.', true, 'Dreifache Spannung im Quadrat.'],
  ['Bei symmetrischer Last fliesst im Neutralleiter kein Strom.', true, 'Summe der Str\u00f6me null.'],
  ['Halber Leistungsfaktor halbiert die Leitungsverluste.', false, 'Vervierfacht sie.']
];
RF.vierpol = [
  ['Ein L\u00e4ngsglied hat die Kettenmatrix [1 Z; 0 1].', true, '$U_1 = U_2 + ZI_2$.'],
  ['Ein Querglied hat die Kettenmatrix [1 Y; 0 1].', false, '$[1\\;0;\\;Y\\;1]$.'],
  ['Bei Leerlauf am Ausgang ist U1/U2 = A11.', true, '$I_2 = 0$.'],
  ['Die Kettenmatrix einer Reihenschaltung ist die Summe der Einzelmatrizen.', false, 'Das Produkt.'],
  ['Im Erzeugerz\u00e4hlpfeilsystem ist abgegebene Leistung positiv.', true, 'EZS.']
];
RF.trafo = [
  ['Die Kurzschlussspannung uk ist der Spannungsfall bei Nennstrom in Prozent der Nennspannung.', true, 'Kurzschlussversuch.'],
  ['Die Eisenverluste h\u00e4ngen vom Laststrom ab.', false, 'Von der Spannung, sie sind lastunabh\u00e4ngig.'],
  ['Bei Schaltgruppe Dy5 eilt die Unterspannung um 150 Grad nach.', true, '$5\\cdot30^\\circ$.'],
  ['Eine Impedanz auf die andere Trafoseite umrechnen heisst mit dem \u00dcbersetzungsverh\u00e4ltnis im Quadrat multiplizieren.', true, '$Z\' = \\ddot u^2Z$.'],
  ['Ein Trafo mit kleinem uk liefert kleine Kurzschlussstr\u00f6me.', false, 'Grosse: $I_k = \\frac{I_r}{u_k}$.']
];
RF.pu = [
  ['Die Bezugsimpedanz ist Z_B = U_B\u00b2/S_B.', true, 'Mit verketteter Spannung und Drehstromleistung.'],
  ['In p.u. haben Prim\u00e4r- und Sekund\u00e4rseite eines Trafos verschiedene Werte f\u00fcr seine Reaktanz.', false, 'Gleich, wenn die Bezugsspannungen zur \u00dcbersetzung passen.'],
  ['Wird S_B verdoppelt, verdoppelt sich z eines Elements.', true, '$z \\sim S_B$.'],
  ['Der Kurzschlussstrom in p.u. ist 1/x bei u = 1 p.u.', true, 'Ohmsches Gesetz in p.u.']
];
RF.belag = [
  ['\u03bc0/2\u03c0 betr\u00e4gt 0.2 mH/km.', true, '$2\\cdot10^{-7}\\,\\mathrm{H/m}$.'],
  ['Gr\u00f6sserer Leiterabstand erh\u00f6ht die Kapazit\u00e4t.', false, 'Er senkt sie, $\\ln\\frac{GMD}{GMR}$ w\u00e4chst.'],
  ['B\u00fcndelleiter senken den Induktivit\u00e4tsbelag.', true, 'Gr\u00f6sserer Ersatzradius.'],
  ['Der Widerstand steigt bei Aluminium um etwa 0.4 % pro Kelvin.', true, '$\\alpha \\approx 0.004$.'],
  ['Kabel haben einen gr\u00f6sseren Kapazit\u00e4tsbelag als Freileitungen.', true, 'Kleiner Abstand, Dielektrikum.']
];
RF.leitung = [
  ['Bei nat\u00fcrlicher Leistung ist die Spannung l\u00e4ngs der verlustlosen Leitung konstant.', true, 'Blindleistung gleicht sich aus.'],
  ['Am offenen Ende einer langen Leitung sinkt die Spannung.', false, 'Sie steigt: Ferranti.'],
  ['Die \u00fcbertragbare Wirkleistung ist bei \u03b4 = 90 Grad maximal.', true, '$\\sin\\delta$.'],
  ['Der Wellenwiderstand einer Freileitung liegt um 250 bis 400 \u03a9.', true, 'Typischer Bereich.'],
  ['Im \u03c0-Ersatzschaltbild sitzt die ganze Kapazit\u00e4t am Leitungsende.', false, 'Je die H\u00e4lfte an beiden Enden.']
];
RF.netz = [
  ['\u0394u \u2248 (RP + XQ)/U\u00b2 gilt f\u00fcr kleine Spannungsf\u00e4lle.', true, 'L\u00e4ngsspannungsfall.'],
  ['Kapazitive Last kann die Spannung am Leitungsende \u00fcber die Anfangsspannung heben.', true, '$Q < 0$.'],
  ['Fall B hat immer genau eine L\u00f6sung.', false, 'Zwei oder keine, die gr\u00f6ssere ist die stabile.'],
  ['Im Niederspannungsnetz h\u00e4ngt die Spannung stark von der Wirkleistung ab.', true, '$R$ ist dort gross.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.k_wirt = () => {
  const d = keZufall(), p = pick([0.03, 0.04, 0.05]);
  return kette('wirt', 'Lohnt sich die PV-Anlage?', keText(d), [B.ke0(d, true), B.ke1(Object.assign({}, d, {p}), true), B.annu({p, n: d.n})]);
};
GEN.k_pv = () => {
  const d = nmodZufall(); if (d.umpp >= d.ul) return null; const w = nmodWerte(d); if (w.nmin >= w.nmax) return null;
  return kette('pvanl', 'PV-Strang an den Wechselrichter anpassen', '', [B.nmod(d), B.nstr({iwr: pick([20, 30, 40]), impp: pick([9, 10.2, 11])}), GEN.a_pr()]);
};
GEN.k_strahl = () => {
  const gs = pick([20, 30, 40, 50]);
  return kette('pvstr', 'Einstrahlung auf das Modul', '', [B.am({gs}), B.egen({gs, beta: pick([20, 30, 45]), edir: pick([300, 500, 700]), ediff: pick([100, 150, 200])}), B.eopt({gs, eh: pick([500, 650, 850])})]);
};
GEN.k_wind = () => {
  const d = pick([82, 101, 126]), v1 = pick([4, 5, 6]), z0 = pick([0.03, 0.1, 0.4]), h2 = pick([80, 100, 120]), v2 = r6(+(v1 * Math.log(h2 / z0) / Math.log(10 / z0)).toFixed(2));
  return kette('wind', 'Windrad am Standort', T`Windrad mit $${Q(d, 'm')}$ Rotordurchmesser, Nabenh\u00f6he $${Q(h2, 'm')}$.`, [B.vlog({v1, h1: 10, h2, z0}), B.pwind({d, v: v2, rho: 1.225, eta: 0.4}), B.tip({n: pick([12, 14, 16]), d})]);
};
GEN.k_sm = () => {
  const s = smZufall();
  return kette('sm', 'Synchrongenerator am starren Netz', smText(s.u, s.xd), [B.smpq(s, true), B.smkipp(s), GEN.s_begriff()]);
};
GEN.k_dreh = () => {
  const p = pick([50e3, 100e3, 200e3]), c1 = pick([0.7, 0.75, 0.8]);
  return kette('dreh', 'Gewerbebetrieb kompensieren', T`Betrieb an 400 V mit $P = ${fW(p)}$, $\cos\varphi = ${zahl(c1)}$.`, [B.sd({s: r6(p / c1), u: 400, cos: c1}, true), B.verl({p, u: 400, cos: c1, r: pick([0.02, 0.05])}), B.kond({p, u: 400, c1, c2: 0.95, dreieck: true})]);
};
GEN.k_vierpol = () => { const v = vZufall(); return kette('vierpol', 'T-Glied mit Last', vText(v.r1, v.r3, v.r2), [B.vkette(v, true), B.vlast(Object.assign({}, v, {rl: pick([10, 20, 50]), u1: pick([12, 24, 230])}), true)]); };
GEN.k_trafo = () => {
  const t = tZufall(), uk = pick([0.06, 0.1, 0.12]);
  return kette('trafo', 'Trafo kennzeichnen', T`Drehstromtrafo $${fVA(t.sr)}$, $${zahl(t.u1 / 1000)}\,\mathrm{kV}/${zahl(t.u2 / 1000)}\,\mathrm{kV}$, $u_k = ${pc(uk)}$.`, [B.tnenn(t), B.trt({sr: t.sr, u: t.u1, uk, pk: r6(t.sr * 0.01)}), B.tik({sr: t.sr, u: t.u2, uk})]);
};
GEN.k_pu = () => { const sg = pick([50e6, 250e6, 400e6]); return kette('pu', 'Kurzschluss im Blockkraftwerk', '', [B.pubasis({ub: 220e3, sb: 100e6}), B.puwechsel({z: 0.15, s1: sg, u1: 220e3, s2: 100e6, u2: 220e3}), B.pukette({sb: 100e6, ug: 10.5e3, sg, xg: 0.15, st: sg, ukt: 0.12, ul: 220e3, xl: pick([20, 40])})]); };
GEN.k_belag = () => {
  const d = pick([8, 9, 10]), n = pick([2, 4]), r = 0.01095, a = 0.4, gmd = Math.cbrt(d * d * 2 * d), gmr = gmrB(r, a, n);
  return kette('belag', 'Bel\u00e4ge einer Freileitung', T`Flachanordnung mit $${Q(d, 'm')}$ Phasenabstand, ${n}er-B\u00fcndel mit $r = ${Q(r * 1000, 'mm')}$, $a = ${Q(a * 1000, 'mm')}$.`,
    [B.bgeo({d1: d, d2: d, d3: 2 * d, r, a, n}, true), B.bl({gmd: r6(+gmd.toPrecision(4)), gmr: r6(+gmr.toPrecision(4)), n, f: 50}), B.bc({gmd: r6(+gmd.toPrecision(4)), gmr: r6(+gmr.toPrecision(4)), u: pick([220e3, 380e3]), f: 50})]);
};
GEN.k_leitung = () => {
  const l = pick([0.9, 1.0]), c = pick([12, 12.5]), u = 380e3, len = pick([200, 300, 400]);
  return kette('leitung', 'Lange 380-kV-Leitung', '', [B.lzw({l, c, u}), B.llade({u, c, len, f: 50}), B.lferr({l, c, len, f: 50})]);
};
GEN.k_netz = () => {
  const d = xZufall();
  return kette('netz', 'Spannung am Leitungsende', '', [B.xnaeh(d), B.xfalla({r: d.r, x: d.x, p: d.p, q: d.q, u2: d.u}), B.xkomp({r: d.r, x: d.x, p: d.p, ql: Math.abs(d.q)})]);
};

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
