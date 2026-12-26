// Zufallsaufgaben fuer den msee-Trainer, Teil 1 Batterie. Bezeichnungen nach Formelsammlung Teil 1.
(function (root) {
'use strict';
// ---------- Kern: Zufall, Zahlen, Einheiten, Aufgabenformen ----------
let zufall = Math.random;
// String.raw, aber \uXXXX-Escapes werden zu Zeichen (Umlaute im ASCII-Quelltext)
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const r6 = x => +(+x).toFixed(6);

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
function sci(x, sig = 2) {
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 3) return zahl(x, sig);
  let m = x / Math.pow(10, e), ee = e;
  if (Math.abs(+m.toPrecision(sig)) >= 10) { m /= 10; ee += 1; }
  return `${zahl(m, sig)}\\cdot10^{${ee}}`;
}
const EINH = {
  mOhm: T`\mathrm{m\Omega}`, Ohm: T`\Omega`, kOhm: T`\mathrm{k\Omega}`, MOhm: T`\mathrm{M\Omega}`, uA: T`\mu\mathrm{A}`,
  degC: T`^\circ\mathrm{C}`, '%': T`\%`, 'W/(m K)': T`\mathrm{W/(m\,K)}`, 'W/(m2 K)': T`\mathrm{W/(m^2\,K)}`,
  'kJ/(kg K)': T`\mathrm{kJ/(kg\,K)}`, 'kg/m3': T`\mathrm{kg/m^3}`, cm2: T`\mathrm{cm^2}`, '1/h': T`\mathrm{h^{-1}}`
};
const einh = u => EINH[u] || T`\mathrm{${u}}`;
const Q = (x, u, sig = 3) => `${zahl(x, sig)}\\,${einh(u)}`;
const pc = (x, sig = 3) => `${zahl(x * 100, sig)}\\,\\%`;
const zeit = min => (min < 120 ? Q(min, 'min') : Q(min / 60, 'h'));
const zeitS = s => (s < 120 ? Q(s, 's') : Q(s / 60, 'min'));
const leist = p => (Math.abs(p) < 1 ? Q(p * 1000, 'mW') : Math.abs(p) >= 1e4 ? Q(p / 1000, 'kW') : Q(p, 'W'));
const ohm = r => (r < 1 ? Q(r * 1000, 'mOhm') : r >= 1e6 ? Q(r / 1e6, 'MOhm') : r >= 1e3 ? Q(r / 1e3, 'kOhm') : Q(r, 'Ohm'));
const strom = i => (Math.abs(i) < 0.1 ? Q(i * 1000, 'mA') : Q(i, 'A'));
const farad = c => (c < 0.01 ? Q(c * 1000, 'mF') : Q(c, 'F'));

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
// Option mit Wert: Text aus einer Formatfunktion
const opt = (fmtF, wert, warum) => ({text: fmtF(wert), wert, warum});

function kette(thema, titel, fig, teile) {
  if (teile.some(t => !t)) return null;
  return {thema, typ: 'kette', titel, fig, teile,
    min: teile.reduce((a, t) => a + t.min, 0), pkt: teile.reduce((a, t) => a + t.pkt, 0)};
}

const RF = {};
const DECK = {};
function rf(th) {
  if (!DECK[th] || !DECK[th].length) DECK[th] = mischen(RF[th]);
  const s = DECK[th].pop();
  return {thema: th, typ: 'rf', frage: s[0], r: s[1], warum: s[2], min: 0.5, pkt: 1};
}
const GEN = {};
const B = {};
const rnd = (a, b) => a + Math.floor(zufall() * (b - a + 1));
const M = s => '$' + s + '$';
EINH.uOhm = T`\mu\Omega`;
// Formate, LaTeX ohne Dollar
const fV = u => Q(u, 'V', 4);
const fA = i => strom(i);
const fAh = x => (Math.abs(x) < 0.1 ? Q(x * 1000, 'mAh') : Q(x, 'Ah'));
const fWh = e => (Math.abs(e) >= 1000 ? Q(e / 1000, 'kWh') : Math.abs(e) < 0.1 ? Q(e * 1000, 'mWh') : Q(e, 'Wh'));
const fW = p => leist(p);
const fR = r => (r < 1e-3 ? Q(r * 1e6, 'uOhm') : ohm(r));
const fC = c => farad(c);
const fM = m => (Math.abs(m) < 1 ? Q(m * 60, 's') : Math.abs(m) < 120 ? Q(m, 'min') : Math.abs(m) < 2880 ? Q(m / 60, 'h') : Q(m / 1440, 'd'));
const fS = s => fM(s / 60);
const fT = t => Q(t, 'degC');
const fK = k => Q(k, 'K');
const fCr = c => `${zahl(c)}\\,\\mathrm C`;
const trap = pkt => pkt.slice(1).reduce((e, p, j) => e + (pkt[j][1] + p[1]) / 2 * (p[0] - pkt[j][0]), 0);

// ---------- FS 1 Zelle ----------
const MATS = {
  LCO: {name: T`LCO, $\mathrm{LiCoO_2}$`, kurz: 'LCO: positive Elektrode, 3.7 V, hohe Energie, typisch in Smartphones.'},
  NMC: {name: 'NMC oder NCA', kurz: 'NMC und NCA: positive Elektrode, h\u00f6chste Energie, thermisch weniger stabil.'},
  LMO: {name: T`LMO, $\mathrm{LiMn_2O_4}$`, kurz: 'LMO: positive Elektrode, Spinell, 110 bis 120 Wh/kg, Mangan l\u00f6st sich.'},
  LFP: {name: T`LFP, $\mathrm{LiFePO_4}$`, kurz: 'LFP: positive Elektrode, 3.2 V, flache OCV, sicher, viele Zyklen.'},
  GR: {name: 'Graphit', kurz: 'Graphit: negative Elektrode, 372 mAh/g, der Standard.'},
  LTO: {name: T`LTO, $\mathrm{Li_4Ti_5O_{12}}$`, kurz: 'LTO: negative Elektrode, 1.55 V gegen Li, keine SEI, sehr viele Zyklen, Zelle nur 2.3 bis 2.5 V.'},
  SI: {name: 'Silizium', kurz: 'Silizium: negative Elektrode, theoretisch 3579 mAh/g, dehnt sich aber um rund 300 % aus.'}
};
const MATFR = [
  ['LTO', 'Welches Elektrodenmaterial bildet keine SEI und h\u00e4lt sehr viele Zyklen, ergibt aber nur Zellen mit 2.3 bis 2.5 V?'],
  ['LFP', 'Welches Material der positiven Elektrode hat eine flache OCV-Kurve bei etwa 3.2 V und gilt als besonders sicher?'],
  ['SI', 'Welches Material speichert theoretisch fast zehnmal mehr Ladung pro Masse als Graphit, dehnt sich dabei aber um rund 300 % aus?'],
  ['GR', 'Welches Material ist der Standard f\u00fcr die negative Elektrode, mit 372 mAh/g?'],
  ['NMC', 'Welche positiven Elektroden erreichen die h\u00f6chste Energie, sind aber thermisch weniger stabil als LFP?'],
  ['LMO', 'Welche positive Elektrode ist ein Spinell, aus dem sich mit der Zeit Mangan l\u00f6st?'],
  ['LCO', 'Welche positive Elektrode steckt klassisch in Smartphone-Zellen, mit 3.7 V und hoher Energie?']
];
GEN.z_material = () => {
  const [id, frage] = pick(MATFR);
  const andere = Object.keys(MATS).filter(k => k !== id);
  return sc('zelle', {frage,
    ok: {text: MATS[id].name, warum: MATS[id].kurz},
    falsch: andere.map(k => ({text: MATS[k].name, warum: MATS[k].kurz})),
    hinweis: 'Zuerst kl\u00e4ren: positive oder negative Elektrode? Dann das Merkmal in der Materialtabelle FS 1 suchen.',
    zw: 'Negativ: Graphit, LTO, Silizium. Positiv: LCO, NMC, NCA, LMO, LFP.',
    weg: [MATS[id].kurz, 'Tabelle FS 1, F1/4 bis 13.'], min: 1});
};

const AUFBAU = [
  {frage: 'Worauf sitzt die negative Elektrode (Graphit)?',
    ok: ['Auf einem Kupfer-Ableiter', 'Kupfer negativ, Aluminium positiv.'],
    falsch: [['Auf einem Aluminium-Ableiter', 'Aluminium tr\u00e4gt die positive Elektrode.'], ['Direkt auf dem Separator', 'Der Separator trennt nur, er leitet keine Elektronen ab.'], ['Auf einem Nickel-Ableiter', 'Nicht in der Formelsammlung: negativ Kupfer, positiv Aluminium.']]},
  {frage: 'Was geschieht beim Entladen in der Zelle?',
    ok: [T`$\mathrm{Li^+}$ wandern durch den Elektrolyten von negativ nach positiv, die Elektronen durch den \u00e4usseren Kreis`, 'Schaukelstuhl: Ionen innen, Elektronen aussen.'],
    falsch: [[T`$\mathrm{Li^+}$ wandern durch den \u00e4usseren Kreis, die Elektronen durch den Elektrolyten`, 'Vertauscht: Der Elektrolyt leitet Ionen, aber keine Elektronen.'],
      [T`$\mathrm{Li^+}$ wandern von positiv nach negativ`, 'Das ist das Laden: Lithium wird im Graphit eingelagert.'],
      ['Die Elektronen wandern durch den Separator', 'Der Separator trennt die Elektroden elektronisch.']]},
  {frage: 'Was ist die SEI?',
    ok: ['Eine Deckschicht auf dem Graphit, entsteht bei der Formierung und sch\u00fctzt danach den Elektrolyten', 'Sie kostet einige Prozent Kapazit\u00e4t, verhindert aber die weitere Zersetzung des Elektrolyten.'],
    falsch: [['Die por\u00f6se PE- oder PP-Folie zwischen den Elektroden', 'Das ist der Separator.'], ['Ein Bauteil, das bei \u00dcberdruck den Strom trennt', 'Das ist der CID.'], ['Die Oxidschicht auf dem Kupfer-Ableiter', 'Die SEI liegt auf dem Aktivmaterial der negativen Elektrode.']]},
  {frage: 'Welche Aufgabe hat der Separator?',
    ok: ['Er trennt die Elektroden elektronisch und l\u00e4sst die Ionen durch', 'Por\u00f6se PE- oder PP-Folie, 10 bis 25 \u00b5m, mit Elektrolyt getr\u00e4nkt.'],
    falsch: [['Er leitet die Elektronen zum Ableiter', 'Das tun die Ableiter aus Kupfer und Aluminium.'], ['Er speichert das Lithium beim Laden', 'Lithium wird in den Elektroden gespeichert.'], ['Er bildet die SEI', 'Die SEI entsteht auf dem Graphit aus dem Elektrolyten.']]},
  {frage: 'Woraus besteht der Elektrolyt einer Li-Ionen-Zelle?',
    ok: ['Aus organischen Carbonaten mit Leitsalz, nichtw\u00e4ssrig', 'Wasser w\u00fcrde sich bei Zellspannungen um 4 V zersetzen.'],
    falsch: [['Aus w\u00e4ssriger Kalilauge', 'Das ist der Elektrolyt von NiMH-Zellen.'], ['Aus verd\u00fcnnter Schwefels\u00e4ure', 'Das ist der Bleiakku.'], ['Aus einer por\u00f6sen PE-Folie', 'Das ist der Separator.']]},
  {frage: 'Was unterscheidet eine Hochleistungszelle von einer Hochenergiezelle?',
    ok: ['D\u00fcnnere Schichten und mehr Oberfl\u00e4che: mehr W/kg, daf\u00fcr weniger Wh/kg', 'Kurze Wege f\u00fcr Ionen und Elektronen, aber mehr Ableiter und Separator pro gespeicherte Energie.'],
    falsch: [['Dickere Schichten, damit mehr Strom fliessen kann', 'Dicke Schichten verl\u00e4ngern die Wege. Das ist die Hochenergiezelle.'], ['Mehr W/kg und gleichzeitig mehr Wh/kg', 'Es ist ein Kompromiss: mehr Leistung kostet Energiedichte.'], ['Sie braucht zwingend eine andere Zellchemie', 'Gleiche Chemie geht, der Unterschied liegt im Aufbau.']]},
  {frage: 'Welche Selbstentladung pro Monat ist f\u00fcr Li-Ionen-Zellen typisch?',
    ok: ['1 bis 4 %', 'FS 1: Li-Ion 1 bis 4 % pro Monat.'],
    falsch: [['4 bis 6 %', 'Das gilt f\u00fcr Blei.'], ['etwa 25 %', 'Das gilt f\u00fcr NiMH.'], ['unter 0.01 %', 'Zu klein, auch Li-Ion entl\u00e4dt sich messbar selbst.']]}
];
GEN.z_aufbau = () => {
  const a = pick(AUFBAU);
  return sc('zelle', {frage: a.frage,
    ok: {text: a.ok[0], warum: a.ok[1]},
    falsch: a.falsch.map(([text, warum]) => ({text, warum})),
    hinweis: 'Aufbau FS 1: Ableiter, Elektroden, Separator, Elektrolyt. Wer leitet Ionen, wer Elektronen?',
    zw: 'Ionen durch den Elektrolyten, Elektronen durch Ableiter und \u00e4usseren Kreis.',
    weg: [a.ok[0] + '.', a.ok[1]], min: 1});
};

// ---------- FS 2 Groessen ----------
B.crate = ({cn, i, mah}) => {
  const c = i / cn, t = 60 / c;
  const txt = w => `$${fCr(w[0])}$, $t = ${fM(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const th = 1 / c, dez = Math.floor(th) * 60 + (th - Math.floor(th)) * 100;
  const cnT = mah ? Q(cn * 1000, 'mAh', 4) : fAh(cn);
  return sc('crate', {
    frage: T`Eine Zelle mit $C_N = ${cnT}$ wird mit konstant $I = ${fA(i)}$ entladen. Welche C-Rate ist das, und wie lange dauert die Entladung im Idealfall?`,
    ok: o([c, t], 'C-Rate in 1/h, Zeit als Kehrwert.'),
    falsch: [o([1 / c, 60 * c], T`Kehrwert: $C = \frac{I}{C_N}$, nicht $\frac{C_N}{I}$.`),
      o([c, 60 * c], T`$t = \frac1C$, nicht $C$ selbst.`),
      th !== Math.floor(th) ? o([c, dez], T`Dezimalstunden falsch gelesen: $${zahl(th)}\,\mathrm h$ sind $${zahl(t)}\,\mathrm{min}$.`) : null,
      mah ? o([i / (cn * 1000), 60 * cn * 1000 / i], 'Kapazit\u00e4t in mAh eingesetzt. Zuerst in Ah umrechnen.') : null,
      o([i * cn, 60 / (i * cn)], T`Multipliziert statt geteilt: $C = \frac{I}{C_N}$.`)],
    hinweis: T`$C = \frac{I}{C_N}$ mit $C_N$ in Ah, dann $t = \frac1C$.`,
    zw: mah ? T`$C_N = ${fAh(cn)}$.` : T`$\frac{I}{C_N} = \frac{${zahl(i)}}{${zahl(cn)}}$.`,
    weg: [T`$C = \frac{I}{C_N} = \frac{${fA(i)}}{${fAh(cn)}} = ${zahl(c)}\,\mathrm{h^{-1}}$, also $${fCr(c)}$.`,
      T`$t = \frac1C = ${zahl(th)}\,\mathrm h = ${fM(t)}$.`],
    chk: {orakel: 'crate', i, cn}, min: 1});
};
GEN.g_crate = () => {
  const cn = pick([1.5, 2, 2.5, 3, 3.2, 4, 5, 10, 20, 40, 50, 60, 100]);
  const c = pick([0.2, 0.25, 0.4, 0.5, 2, 3, 4, 5, 8, 10]);
  const i = r6(c * cn);
  if (i > 400) return null;
  return B.crate({cn, i, mah: cn < 10 && zufall() < 0.35});
};

const EINHEITEN = {
  ah_c: {werte: [0.5, 1.5, 2, 2.5, 3.2, 5, 10, 50], von: 'Ah', nach: 'As', f: 3600,
    falsch: [[60, 'Mal 60: 1 h sind aber 3600 s.'], [1000, 'Kein Vorsatz: 1 Ah = 3600 As.'], [1 / 3600, 'Geteilt statt multipliziert.'], [3.6, 'Faktor 3.6 gilt f\u00fcr mAh nach As.']]},
  wh_j: {werte: [1, 2.5, 9, 12, 18, 50, 100], von: 'Wh', nach: 'J', f: 3600,
    falsch: [[60, 'Mal 60: 1 h sind aber 3600 s.'], [1000, 'Kein Vorsatz: 1 Wh = 3600 J.'], [1 / 3600, 'Geteilt statt multipliziert.'], [3.6, 'Faktor 3.6 gilt f\u00fcr kWh nach MJ.']]},
  kwh_mj: {werte: [1, 10, 13.5, 50, 75, 100], von: 'kWh', nach: 'MJ', f: 3.6,
    falsch: [[3600, 'Mal 3600 gibt kJ, nicht MJ.'], [1 / 3.6, 'Geteilt statt multipliziert.'], [0.36, 'Komma verschoben: 1 kWh = 3.6 MJ.'], [1000, 'Das ist die Zahl in Wh.']]},
  mah_c: {werte: [100, 500, 2500, 3200, 4500], von: 'mAh', nach: 'As', f: 3.6,
    falsch: [[3600, 'Das m vergessen: 1 mAh = 3.6 As.'], [1 / 3.6, 'Geteilt statt multipliziert.'], [0.36, 'Komma verschoben: 1 mAh = 3.6 As.'], [60, 'Mal 60: 1 h sind 3600 s.']]}
};
B.einheit = ({art, v, kilo}) => {
  const E = EINHEITEN[art], ziel = kilo ? 'kJ' : E.nach, s = kilo ? 1000 : 1;
  const o = (w, warum) => ({text: M(`${zahl(w / s, 4)}\\,\\mathrm{${ziel}}`), wert: w, warum});
  return sc('crate', {frage: T`Wie viel sind $${zahl(v)}\,\mathrm{${E.von}}$ in $\mathrm{${ziel}}$?`,
    ok: o(v * E.f, `Faktor ${zahl(E.f)}.`),
    falsch: E.falsch.map(([f, warum]) => o(v * f, warum)),
    hinweis: T`$1\,\mathrm h = 3600\,\mathrm s$. Also $1\,\mathrm{Ah} = 3600\,\mathrm{As}$ und $1\,\mathrm{Wh} = 3600\,\mathrm J$.`,
    zw: T`Faktor $${zahl(E.f)}$.`,
    weg: [T`$${zahl(v)}\,\mathrm{${E.von}} \cdot ${zahl(E.f)} = ${zahl(v * E.f / s, 4)}\,\mathrm{${ziel}}$.`],
    chk: {orakel: 'einheit', wert: v, art}, min: 1});
};
GEN.g_einheit = () => { const art = pick(Object.keys(EINHEITEN)); return B.einheit({art, v: pick(EINHEITEN[art].werte)}); };

const ZELLEN = [
  {typ: '18650', d: 18, l: 65, cn: [2, 2.5, 3, 3.5], u: [3.6, 3.65, 3.7], m: [44, 45, 46, 47, 48], cmax: [3, 5, 10, 20]},
  {typ: '21700', d: 21, l: 70, cn: [4, 4.5, 5], u: [3.6, 3.65, 3.7], m: [65, 68, 70], cmax: [2, 3, 5, 10]},
  {typ: '4680', d: 46, l: 80, cn: [22, 24, 26], u: [3.6, 3.7], m: [355, 360, 370], cmax: [2, 3, 4]}
];
const zelleZufall = () => { const z = pick(ZELLEN); return {typ: z.typ, d: z.d, l: z.l, cn: pick(z.cn), u: pick(z.u), m: pick(z.m), cmax: pick(z.cmax)}; };
const zelleText = z => T`Rundzelle ${z.typ}: $C_N = ${fAh(z.cn)}$, mittlere Entladespannung $\overline U = ${fV(z.u)}$, Masse $${zahl(z.m)}\,\mathrm g$, $d = ${zahl(z.d)}\,\mathrm{mm}$, $l = ${zahl(z.l)}\,\mathrm{mm}$.`;
B.energie = (z, fig) => {
  const vol = Math.PI * (z.d / 1000) ** 2 * (z.l / 1000) / 4 * 1000;
  const e = z.cn * z.u, em = e / (z.m / 1000), ev = e / vol;
  const txt = w => `$E = ${fWh(w[0])}$, $${zahl(w[1])}\\,\\mathrm{Wh/kg}$, $${zahl(w[2])}\\,\\mathrm{Wh/l}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const e42 = z.cn * 4.2;
  return sc('crate', {fig: fig ? '' : zelleText(z),
    frage: 'Welche Energie, welche gravimetrische und welche volumetrische Energiedichte hat die Zelle?',
    ok: o([e, em, ev], T`$E = C_N\,\overline U$, durch Masse in kg und Volumen in l.`),
    falsch: [o([e, em, ev / 4], T`Volumen ohne den Faktor $\frac14$: $V = \frac{\pi d^2 l}{4}$.`),
      o([e, em, ev * 4], T`Radius statt Durchmesser in $\frac{\pi d^2 l}{4}$ eingesetzt.`),
      o([e42, e42 / (z.m / 1000), e42 / vol], T`Mit der Ladeschlussspannung $4.2\,\mathrm V$ statt mit der mittleren Entladespannung.`),
      o([e, em / 1000, ev], 'Masse in g statt in kg eingesetzt.'),
      o([e, em, ev / 1000], T`Volumen in $\mathrm{cm^3}$ statt in Liter.`)],
    hinweis: T`$E = C_N\,\overline U$. Volumen eines Zylinders $V = \frac{\pi d^2 l}{4}$, in Liter: $1\,\mathrm l = 10^{-3}\,\mathrm{m^3}$.`,
    zw: T`$V = ${zahl(vol * 1000)}\,\mathrm{cm^3} = ${zahl(vol)}\,\mathrm l$.`,
    weg: [T`$E = ${fAh(z.cn)} \cdot ${fV(z.u)} = ${fWh(e)}$.`, T`$E_m = \frac{${zahl(e)}\,\mathrm{Wh}}{${zahl(z.m / 1000)}\,\mathrm{kg}} = ${zahl(em)}\,\mathrm{Wh/kg}$.`,
      T`$V = \frac{\pi\,(${zahl(z.d / 10)}\,\mathrm{cm})^2 \cdot ${zahl(z.l / 10)}\,\mathrm{cm}}{4} = ${zahl(vol * 1000)}\,\mathrm{cm^3}$, $E_V = ${zahl(ev)}\,\mathrm{Wh/l}$.`],
    chk: {orakel: 'energie', cn: z.cn, u: z.u, m: z.m / 1000, d: z.d, l: z.l}, min: 3, pkt: 2});
};
GEN.g_energie = () => B.energie(zelleZufall());

GEN.g_uq = () => {
  const qn = pick([2, 2.5, 3, 4, 5, 10, 20, 50]), f1 = pick([0.7, 0.75, 0.8, 0.85, 0.9]);
  const u0 = pick([4.1, 4.2]), u1 = pick([3.6, 3.65, 3.7, 3.75, 3.8]), u2 = pick([2.8, 3.0, 3.2]);
  const q1 = r6(qn * f1), pkt = [[0, u0], [q1, u1], [qn, u2]];
  const e = trap(pkt);
  const o = (ee, warum) => ({text: T`$E = ${fWh(ee)}$, $\overline U = ${fV(ee / qn)}$`, wert: [ee, ee / qn], warum});
  return sc('crate', {
    fig: T`Gemessene Entladekurve: $Q = 0$, $${zahl(q1)}$, $${zahl(qn)}\,\mathrm{Ah}$ bei $U = ${zahl(u0)}$, $${zahl(u1)}$, $${zahl(u2)}\,\mathrm V$, dazwischen linear.`,
    frage: T`Welche Energie gibt die Zelle ab, und wie gross ist die mittlere Spannung $\overline U$?`,
    ok: o(e, 'Fl\u00e4che unter U(Q) mit Trapezen.'),
    falsch: [o(qn * u0, 'Mit der Anfangsspannung gerechnet: zu gross.'), o(qn * u2, 'Mit der Endspannung gerechnet: zu klein.'),
      o(qn * (u0 + u2) / 2, T`Nur Anfang und Ende gemittelt. Der Knick bei $${zahl(q1)}\,\mathrm{Ah}$ fehlt.`),
      o(q1 * u0 + (qn - q1) * u1, 'Rechtecke mit dem linken Wert statt Trapeze.'), o(q1 * u1 + (qn - q1) * u2, 'Rechtecke mit dem rechten Wert statt Trapeze.')],
    hinweis: T`$E = \int U\,dQ$: pro Abschnitt mittlere Spannung mal $\Delta Q$. $\overline U = \frac{E}{Q}$.`,
    zw: T`Abschnitt 1: $\frac{${zahl(u0)} + ${zahl(u1)}}{2} \cdot ${zahl(q1)}\,\mathrm{Ah} = ${fWh((u0 + u1) / 2 * q1)}$.`,
    weg: [T`$E = \frac{${zahl(u0)} + ${zahl(u1)}}{2}\cdot ${zahl(q1)} + \frac{${zahl(u1)} + ${zahl(u2)}}{2}\cdot ${zahl(r6(qn - q1))} = ${fWh(e)}$.`,
      T`$\overline U = \frac{${zahl(e)}\,\mathrm{Wh}}{${zahl(qn)}\,\mathrm{Ah}} = ${fV(e / qn)}$, liegt zwischen Anfangs- und Endspannung.`],
    chk: {orakel: 'uq', pkt}, min: 2});
};

B.pm = (z, fig) => {
  const mk = z.m / 1000, p = z.u * z.cn * z.cmax / mk;
  const o = (w, warum) => ({text: M(`p_m = ${zahl(w)}\\,\\mathrm{W/kg}`), wert: w, warum});
  return sc('crate', {fig: fig ? '' : T`Zelle mit $C_N = ${fAh(z.cn)}$, $\overline U = ${fV(z.u)}$, Masse $${zahl(z.m)}\,\mathrm g$, maximal $${fCr(z.cmax)}$ Dauerstrom.`,
    frage: T`Welche spezifische Leistung $p_m$ hat die Zelle?`,
    ok: o(p, T`$p_m = \frac{\overline U\,C_N\,C_{max}}{m}$.`),
    falsch: [o(p / 1000, 'Masse in g statt in kg eingesetzt.'), o(z.u * z.cn / mk, T`$C_{max}$ vergessen: Das ist die Energiedichte in Wh/kg.`),
      o(z.u * (z.cmax / z.cn) / mk, T`Strom als $\frac{C_{max}}{C_N}$ gerechnet. Richtig ist $I_{max} = C_{max}\,C_N$.`),
      o(4.2 * z.cn * z.cmax / mk, T`Mit $4.2\,\mathrm V$ statt mit der mittleren Spannung.`)],
    hinweis: T`$I_{max} = C_{max}\,C_N$, $P_{max} = \overline U\,I_{max}$, durch die Masse in kg.`,
    zw: T`$I_{max} = ${fA(z.cmax * z.cn)}$.`,
    weg: [T`$I_{max} = ${zahl(z.cmax)}\,\mathrm{h^{-1}} \cdot ${fAh(z.cn)} = ${fA(z.cmax * z.cn)}$, $P = ${fW(z.u * z.cn * z.cmax)}$.`, T`$p_m = \frac{${zahl(z.u * z.cn * z.cmax)}\,\mathrm W}{${zahl(mk)}\,\mathrm{kg}} = ${zahl(p)}\,\mathrm{W/kg}$.`],
    chk: {orakel: 'pm', u: z.u, cn: z.cn, cmax: z.cmax, m: mk}, min: 2});
};
GEN.g_pm = () => B.pm(zelleZufall());

// ---------- FS 2 SoC ----------
const socTxt = w => T`$SoC = ${pc(w[0])}$, $DoD = ${pc(w[1])}$`;
const oSoc = (w, warum) => (w[0] < -1e-9 || w[0] > 1 + 1e-9 ? null : {text: socTxt(w), wert: w, warum});
B.soc1 = ({cn, s0, i, tmin}, fig) => {
  const th = tmin / 60, laden = i < 0, ib = Math.abs(i), s = s0 - i * th / cn;
  if (s < 0.02 || s > 1 + 1e-9) return null;
  const sw = x => [x, 1 - x];
  return sc('soc', {
    frage: fig ? T`Die Zelle startet bei $SoC_0 = ${pc(s0)}$ und wird $${zahl(tmin)}\,\mathrm{min}$ lang mit $${fA(ib)}$ ${laden ? 'geladen' : 'entladen'}. Welcher SoC und welche DoD folgen?`
      : T`Eine Zelle mit $C_N = ${fAh(cn)}$ steht bei $SoC_0 = ${pc(s0)}$. Sie wird $${zahl(tmin)}\,\mathrm{min}$ lang mit $${fA(ib)}$ ${laden ? 'geladen' : 'entladen'}. Welcher SoC und welche DoD folgen?`,
    ok: oSoc(sw(s), 'Ladung in Ah durch Kapazit\u00e4t, mit Vorzeichen.'),
    falsch: [oSoc(sw(s0 + i * th / cn), 'Vorzeichen: Entladen senkt den SoC, Laden hebt ihn.'),
      Math.abs(s - 0.5) > 0.02 ? oSoc([1 - s, s], 'SoC und DoD vertauscht.') : null,
      oSoc(sw(s0 - i * (tmin / 100) / cn), 'Minuten durch 100 statt durch 60 geteilt.'),
      oSoc(sw(s0 - i * tmin / cn), 'Minuten nicht in Stunden umgerechnet.'),
      s0 < 1 ? oSoc([s, Math.abs(s0 - s)], T`DoD ist $100\,\% - SoC$, nicht der Hub dieses Abschnitts.`) : null,
      cn !== 100 ? oSoc(sw(s0 - i * th / 100), T`Die Ladung in Ah direkt als Prozentpunkte abgezogen. Erst durch $C_N$ teilen.`) : null],
    hinweis: T`$\Delta Q = I\,t$ mit $t$ in h, $SoC = SoC_0 - \frac{\Delta Q}{C_N}$. Entladen $I > 0$, Laden $I < 0$. $DoD = 100\,\% - SoC$.`,
    zw: T`$\Delta Q = ${zahl(i)}\,\mathrm A \cdot ${zahl(th)}\,\mathrm h = ${zahl(i * th)}\,\mathrm{Ah}$.`,
    weg: [T`$\Delta Q = ${zahl(i)} \cdot \frac{${zahl(tmin)}}{60} = ${zahl(i * th)}\,\mathrm{Ah}$, also $\Delta SoC = \frac{${zahl(i * th)}}{${zahl(cn)}} = ${pc(i * th / cn)}$.`,
      T`$SoC = ${pc(s0)} - (${pc(i * th / cn)}) = ${pc(s)}$, $DoD = ${pc(1 - s)}$.`],
    chk: {orakel: 'soc1', s0, cn, i, t: th}, min: fig ? 2 : 1});
};
GEN.g_soc1 = () => {
  const cn = pick([2.5, 5, 10, 20, 40, 50, 60, 100]), laden = zufall() < 0.4;
  const s0 = laden ? pick([0.1, 0.2, 0.3, 0.4, 0.5]) : pick([1, 0.9, 0.8, 0.7, 0.6]);
  const i = r6(pick([0.1, 0.2, 0.25, 0.5, 1]) * cn) * (laden ? -1 : 1);
  return B.soc1({cn, s0, i, tmin: pick([15, 20, 30, 40, 45, 60, 90, 120])});
};

GEN.g_profil = () => {
  const cn = pick([20, 40, 50, 60, 100]), s0 = pick([1, 1, 0.9, 0.8]);
  const i1 = r6(cn * pick([0.2, 0.25, 0.4, 0.5, 1])), t1 = pick([30, 45, 60, 90, 120]), tp = pick([10, 15, 30]);
  const i3 = r6(cn * pick([0.1, 0.2, 0.25, 0.3])), t3 = pick([20, 30, 45, 60]);
  const dq = i1 * t1 / 60 - i3 * t3 / 60, s = s0 - dq / cn;
  if (s < 0.05 || s > 1 || dq <= 0) return null;
  const sw = x => [x, 1 - x];
  return sc('soc', {
    fig: T`Zelle $C_N = ${fAh(cn)}$, Start bei $SoC_0 = ${pc(s0)}$. Profil: $${zahl(t1)}\,\mathrm{min}$ entladen mit $${fA(i1)}$, $${zahl(tp)}\,\mathrm{min}$ Pause, $${zahl(t3)}\,\mathrm{min}$ laden mit $${fA(i3)}$.`,
    frage: 'Welcher SoC und welche DoD liegen am Ende vor?',
    ok: oSoc(sw(s), 'Laden negativ, Pause null, Minuten in Stunden.'),
    falsch: [oSoc(sw(s0 - (i1 * t1 + i3 * t3) / 60 / cn), 'Laden wie Entladen gez\u00e4hlt. Vorzeichen: Laden negativ.'),
      Math.abs(s - 0.5) > 0.02 ? oSoc([1 - s, s], 'SoC und DoD vertauscht.') : null,
      oSoc(sw(s0 - i1 * t1 / 60 / cn), 'Den Ladeabschnitt vergessen.'),
      oSoc(sw(s0 - (i1 * t1 - i3 * t3) / 100 / cn), 'Minuten durch 100 statt durch 60 geteilt.')],
    hinweis: T`Abschnitte einzeln: $\Delta Q = \sum I_k\,\Delta t_k$ mit Entladen positiv, Laden negativ, Pause null.`,
    zw: T`Entladen $${zahl(i1 * t1 / 60)}\,\mathrm{Ah}$, Laden $${zahl(i3 * t3 / 60)}\,\mathrm{Ah}$.`,
    weg: [T`$\Delta Q = ${zahl(i1)} \cdot \frac{${zahl(t1)}}{60} + 0 - ${zahl(i3)} \cdot \frac{${zahl(t3)}}{60} = ${zahl(dq)}\,\mathrm{Ah}$.`,
      T`$SoC = ${pc(s0)} - \frac{${zahl(dq)}}{${zahl(cn)}} = ${pc(s)}$, $DoD = ${pc(1 - s)}$.`],
    chk: {orakel: 'profil', s0, cn, ab: [[i1, r6(t1 / 60)], [0, r6(tp / 60)], [-i3, r6(t3 / 60)]]}, min: 2});
};

GEN.g_cn = () => {
  const cnenn = pick([2.5, 3, 5, 10, 20, 50, 60, 100]), soh = pick([0.78, 0.8, 0.82, 0.85, 0.88, 0.9, 0.92, 0.95]);
  const [s1, s2] = pick([[0.9, 0.3], [0.9, 0.2], [0.8, 0.2], [0.95, 0.15], [0.7, 0.2], [1, 0.4], [0.85, 0.35]]);
  const ds = r6(s1 - s2), dq = +(cnenn * soh * ds).toPrecision(3), cn = dq / ds;
  const o = (w, warum) => ({text: T`$C_N = ${fAh(w[0])}$, $SoH = ${pc(w[1])}$`, wert: w, warum});
  return sc('soc', {
    frage: T`Eine Zelle mit Nennkapazit\u00e4t $${fAh(cnenn)}$ wird von $SoC = ${pc(s1)}$ auf $${pc(s2)}$ entladen, beide Werte aus der OCV in Ruhe. Dabei fliessen $\Delta Q = ${fAh(dq)}$. Welche Kapazit\u00e4t hat sie noch, und welcher SoH folgt?`,
    ok: o([cn, cn / cnenn], T`$C_N = \frac{\Delta Q}{\Delta SoC}$, $SoH = \frac{C_{N,akt}}{C_{N,nenn}}$.`),
    falsch: [o([dq, dq / cnenn], T`$\Delta Q$ direkt als Kapazit\u00e4t genommen. Es wurde nur ein Teil entladen.`),
      o([dq / s1, dq / s1 / cnenn], T`Durch $SoC_1$ statt durch $\Delta SoC$ geteilt.`),
      o([dq * ds, dq * ds / cnenn], 'Multipliziert statt geteilt.'),
      o([cn, cnenn / cn], 'SoH als Kehrwert: Ein SoH \u00fcber 100 % ist bei einer gealterten Zelle unm\u00f6glich.')],
    hinweis: T`$\Delta SoC$ als Bruchteil, $C_N = \frac{\Delta Q}{\Delta SoC}$.`,
    zw: T`$\Delta SoC = ${pc(ds)} = ${zahl(ds)}$.`,
    weg: [T`$C_N = \frac{${fAh(dq)}}{${zahl(ds)}} = ${fAh(cn)}$.`, T`$SoH = \frac{${zahl(cn)}}{${zahl(cnenn)}} = ${pc(cn / cnenn)}$. Lebensende bei 80 %.`],
    chk: {orakel: 'cn', dq, s1, s2, cnenn}, min: 2});
};

// ---------- FS 2 Verluste, Wirkungsgrad ----------
const riZelle = cn => (cn <= 5 ? pick([20, 30, 40, 50, 60, 80]) : pick([0.5, 0.8, 1, 1.5, 2, 3])) / 1000;
B.pv = ({cn, i, ri}, fig) => {
  const p = i * i * ri, c = i / cn;
  const o = (w, warum) => ({text: M(`P_V = ${fW(w)}`), wert: w, warum});
  return sc('eta', {
    frage: fig ? T`Wie gross ist die Verlustleistung in der Zelle bei $${fA(i)}$?` : T`Eine Zelle mit $C_N = ${fAh(cn)}$ und $R_i = ${fR(ri)}$ wird mit $${fCr(c)}$ entladen. Wie gross ist die Verlustleistung?`,
    ok: o(p, T`$P_V = I^2 R_i$.`),
    falsch: [o(i * ri, T`$I\,R_i$ ist der Spannungsabfall in V, keine Leistung.`), o(p * 1000, T`$\mathrm{m\Omega}$ nicht in $\Omega$ umgerechnet.`),
      Math.abs(c - i) > 1e-9 ? o(c * c * ri, 'C-Rate statt Strom eingesetzt.') : null, o(p / 2, T`Ohne Grund halbiert: $P_V = I^2 R_i$ gilt direkt.`)],
    hinweis: T`$I = C \cdot C_N$, dann $P_V = I^2 R_i$ mit $R_i$ in $\Omega$.`,
    zw: T`$I = ${fA(i)}$.`,
    weg: [T`$I = ${zahl(c)}\,\mathrm{h^{-1}} \cdot ${fAh(cn)} = ${fA(i)}$.`, T`$P_V = (${zahl(i)}\,\mathrm A)^2 \cdot ${zahl(ri)}\,\Omega = ${fW(p)}$.`],
    chk: {orakel: 'pv', i, ri}, min: 1});
};
GEN.e_pv = () => { const cn = pick([2.5, 3, 5, 10, 50, 100]); return B.pv({cn, i: r6(cn * pick([0.5, 2, 3, 5])), ri: riZelle(cn)}); };

B.eta = ({ocv, i, ri, cn}, fig) => {
  const p = i * i * ri, eta = (ocv - i * ri) / (ocv + i * ri);
  const o = (w, warum) => ({text: T`$P_V = ${fW(w[0])}$, $\eta = ${pc(w[1])}$`, wert: w, warum});
  return sc('eta', {
    frage: fig ? T`Bei $${fA(i)}$ wird die Zelle um diesen SoC herum geladen und entladen. Welche Verlustleistung und welcher Energiewirkungsgrad folgen?`
      : T`Eine Zelle mit $OCV = ${fV(ocv)}$ und $R_i = ${fR(ri)}$ wird mit $${fA(i)}$ geladen und mit demselben Strom wieder entladen. Welche Verlustleistung und welcher Energiewirkungsgrad folgen?`,
    ok: o([p, eta], T`$\eta \approx \frac{OCV - IR_i}{OCV + IR_i}$.`),
    falsch: [o([p, (ocv - i * ri) / ocv], T`Nur das Entladen betrachtet. Beim Laden geht nochmals $IR_i$ verloren.`),
      o([p, ocv / (ocv + i * ri)], 'Nur das Laden betrachtet.'),
      o([i * ri, eta], T`$P_V = I\,R_i$ ist eine Spannung, keine Leistung.`),
      o([p, 1], T`Das ist die Coulomb-Effizienz $\eta_C \approx 1$, nicht der Energiewirkungsgrad.`)],
    hinweis: T`Entladen: $u_K = OCV - IR_i$. Laden: $u_K = OCV + IR_i$. $\eta = \frac{E_{Nutz}}{E_{Lade}}$.`,
    zw: T`$I\,R_i = ${fV(i * ri)}$.`,
    weg: [T`$P_V = I^2 R_i = ${fW(p)}$.`, T`$\eta = \frac{${zahl(ocv)} - ${zahl(i * ri, 4)}}{${zahl(ocv)} + ${zahl(i * ri, 4)}} = ${pc(eta)}$.`],
    chk: {orakel: 'eta', ocv, i, ri}, min: 2});
};
GEN.e_eta = () => { const cn = pick([2.5, 3, 5]); return B.eta({ocv: pick([3.2, 3.3, 3.6, 3.7, 3.8]), i: r6(cn * pick([0.5, 1, 2])), ri: pick([20, 30, 40, 50, 60, 80]) / 1000, cn}); };

GEN.e_pmax = () => {
  const [u0, ri] = pick([[pick([3.2, 3.6, 3.7, 4.0]), pick([10, 20, 30, 50, 80]) / 1000], [12.8, pick([10, 20, 30]) / 1000], [48, pick([50, 80, 100, 150]) / 1000]]);
  const P = u0 * u0 / (4 * ri), I = u0 / (2 * ri);
  const o = (w, warum) => ({text: T`$P_{max} = ${fW(w[0])}$ bei $I = ${fA(w[1])}$`, wert: w, warum});
  return sc('eta', {
    frage: T`Eine Quelle mit $U_0 = ${fV(u0)}$ und $R_i = ${fR(ri)}$. Welche Leistung kann sie h\u00f6chstens abgeben, und bei welchem Strom?`,
    ok: o([P, I], T`Manuskript Satz 1.2: $P_{max} = \frac{U_0^2}{4R_i}$ bei $I = \frac{U_0}{2R_i}$.`),
    falsch: [o([u0 * u0 / ri, u0 / ri], T`Kurzschluss: Dort ist $u_K = 0$, also $P = 0$. Das Produkt $U_0 I_K$ ist keine abgegebene Leistung.`),
      o([u0 * u0 / (2 * ri), I], T`Faktor: $P = \frac{U_0}{2}\cdot\frac{U_0}{2R_i} = \frac{U_0^2}{4R_i}$.`),
      o([P, u0 / ri], T`Leistung stimmt, Strom nicht: Bei $\frac{U_0}{R_i}$ ist $u_K = 0$.`)],
    hinweis: T`$P = U_0 I - R_i I^2$ ableiten und null setzen.`,
    zw: T`$I = \frac{U_0}{2R_i} = ${fA(I)}$, dann $u_K = \frac{U_0}{2}$.`,
    weg: [T`$\frac{dP}{dI} = U_0 - 2R_iI = 0$, also $I = \frac{U_0}{2R_i} = ${fA(I)}$.`, T`$P_{max} = \frac{U_0^2}{4R_i} = ${fW(P)}$. Dann ist $\eta = 50\,\%$, die H\u00e4lfte wird in $R_i$ verheizt.`],
    chk: {orakel: 'pmax', u0, ri}, min: 2});
};

// ---------- FS 3 Ersatzmodelle ----------
B.ri = ({i1, i2, u1, ri}, fig) => {
  const di = i2 - i1, du = r6(di * ri), u2 = r6(u1 - du);
  const o = (w, warum) => ({text: M(`R_i = ${fR(w)}`), wert: w, warum});
  return sc('modell', {
    frage: i1 === 0 ? T`Eine Zelle in Ruhe wird sprunghaft mit $${fA(i2)}$ entladen. Die Spannung springt sofort von $${fV(u1)}$ auf $${fV(u2)}$. Wie gross ist $R_i$?`
      : T`Der Entladestrom einer Zelle springt von $${fA(i1)}$ auf $${fA(i2)}$. Die Klemmenspannung springt sofort von $${fV(u1)}$ auf $${fV(u2)}$. Wie gross ist $R_i$?`,
    ok: o(ri, T`$R_i = \frac{\left|\Delta U\right|}{\left|\Delta I\right|}$ aus dem sofortigen Sprung.`),
    falsch: [o(u2 / i2, T`Klemmenspannung durch Strom: Das ist der Lastwiderstand, nicht $R_i$.`),
      i1 ? o(du / i2, 'Durch den Endstrom statt durch den Stromsprung geteilt.') : null,
      o(ri * 1000, T`mV durch A gibt $\mathrm{m\Omega}$, nicht $\Omega$.`), o(du * di, 'Multipliziert statt geteilt.')],
    hinweis: 'Nur der sofortige Sprung z\u00e4hlt: Spannungssprung durch Stromsprung, beide als Betrag.',
    zw: T`$\Delta U = ${Q(du * 1000, 'mV')}$, $\Delta I = ${fA(di)}$.`,
    weg: [T`$R_i = \frac{${Q(du * 1000, 'mV')}}{${fA(di)}} = ${fR(ri)}$.`],
    chk: {orakel: 'ri', du, di}, min: 1});
};
GEN.m_ri = () => { const i1 = pick([0, 0, 1, 2, 5]); return B.ri({i1, i2: i1 + pick([5, 10, 15, 20]), u1: pick([3.65, 3.7, 3.75, 3.8, 3.85, 3.9]), ri: pick([10, 15, 20, 25, 30, 40, 50, 60, 80]) / 1000}); };

B.uk = ({u0, k, soc, i, ri}, fig) => {
  const ocv = r6(u0 + k * soc), u = ocv - i * ri, laden = i < 0, ib = Math.abs(i);
  const o = (w, warum) => ({text: M(`u_K = ${fV(w)}`), wert: w, warum});
  return sc('modell', {
    frage: fig ? T`Bei $SoC = ${pc(soc)}$ wird mit $${fA(ib)}$ ${laden ? 'geladen' : 'entladen'}. Welche Klemmenspannung misst man?`
      : T`Modell $u_K = OCV(SoC) - i\,R_i$ mit $OCV = ${fV(u0)} + ${fV(k)} \cdot SoC$ und $R_i = ${fR(ri)}$. Bei $SoC = ${pc(soc)}$ wird die Zelle mit $${fA(ib)}$ ${laden ? 'geladen' : 'entladen'}. Welche Klemmenspannung misst man?`,
    ok: o(u, laden ? T`Laden: $i < 0$, die Klemmenspannung liegt \u00fcber der OCV.` : T`Entladen: Die Klemmenspannung liegt um $IR_i$ unter der OCV.`),
    falsch: [o(ocv + i * ri, T`Vorzeichen: Entladen senkt $u_K$, Laden hebt sie.`), o(u0 - i * ri, T`$k \cdot SoC$ vergessen: $OCV = U_0 + k\,SoC$.`),
      o(ocv, 'Ohne Spannungsabfall: Die OCV gilt nur in Ruhe.'), soc < 1 ? o(u0 + k - i * ri, 'Mit SoC = 100 % statt mit dem aktuellen SoC.') : null],
    hinweis: T`Zuerst $OCV(SoC)$, dann $u_K = OCV - i\,R_i$ mit Entladen $i > 0$, Laden $i < 0$.`,
    zw: T`$OCV = ${fV(ocv)}$, $i = ${fA(i)}$.`,
    weg: [T`$OCV = ${zahl(u0)} + ${zahl(k)} \cdot ${zahl(soc)} = ${fV(ocv)}$.`, T`$u_K = ${zahl(ocv)} - (${zahl(i)}) \cdot ${zahl(ri)} = ${fV(u)}$.`],
    chk: {orakel: 'uk', ocv, i, ri}, min: 1});
};
GEN.m_uk = () => {
  const laden = zufall() < 0.4, ib = pick([5, 10, 20]);
  return B.uk({u0: pick([3.0, 3.2, 3.4, 3.5]), k: pick([0.6, 0.7, 0.8, 0.9, 1.0]), soc: pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]), i: laden ? -ib : ib, ri: pick([10, 20, 25, 30, 40, 50]) / 1000});
};

B.rc = ({ocv, i, ri, r1, c1, t}, fig) => {
  const tau = r1 * c1, ex = Math.exp(-t / tau), du = i * ri + i * r1 * (1 - ex);
  const o = (w, warum) => ({text: T`$\Delta U = ${Q(w * 1000, 'mV')}$, also $u_K = ${fV(ocv - w)}$`, wert: w, warum});
  return sc('modell', {
    frage: fig ? T`Im Modell: Wie weit liegt $u_K$ nach $t = ${fS(t)}$ unter der OCV, wenn ab $t = 0$ mit $${fA(i)}$ entladen wird?`
      : T`RC-Modell: $OCV = ${fV(ocv)}$, $R_i = ${fR(ri)}$, $R_1 = ${fR(r1)}$, $C_1 = ${fC(c1)}$. Ab $t = 0$ wird mit $${fA(i)}$ entladen. Wie weit liegt $u_K$ nach $t = ${fS(t)}$ unter der OCV?`,
    ok: o(du, 'Sofortiger Sprung plus der Teil des RC-Abfalls, der nach t erreicht ist.'),
    falsch: [o(i * ri, T`Nur der sofortige Sprung $IR_i$. Der RC-Anteil w\u00e4chst mit der Zeit.`),
      o(i * (ri + r1), T`Station\u00e4rer Wert, erst nach etwa $5\tau$ erreicht.`),
      o(i * ri + i * r1 * ex, T`$e^{-t/\tau}$ statt $1 - e^{-t/\tau}$: Das ist der Rest, der noch fehlt.`),
      o(i * r1 * (1 - ex), T`Den sofortigen Abfall $IR_i$ vergessen.`)],
    hinweis: T`$u_K(t) = OCV - IR_i - IR_1\left(1 - e^{-t/\tau}\right)$ mit $\tau = R_1C_1$.`,
    zw: T`$\tau = ${fS(tau)}$, $1 - e^{-t/\tau} = ${zahl(1 - ex)}$.`,
    weg: [T`$\tau = R_1C_1 = ${zahl(r1)}\,\Omega \cdot ${zahl(c1)}\,\mathrm F = ${fS(tau)}$.`,
      T`$\Delta U = ${zahl(i)} \cdot ${zahl(ri)} + ${zahl(i)} \cdot ${zahl(r1)} \cdot ${zahl(1 - ex)} = ${Q(du * 1000, 'mV')}$.`, T`$u_K = ${fV(ocv - du)}$.`],
    chk: {orakel: 'rc', ocv, i, ri, r1, c1, t}, min: 2});
};
GEN.m_rc = () => {
  const r1 = pick([10, 15, 20, 30, 40]) / 1000, c1 = pick([500, 1000, 1500, 2000, 3000]);
  return B.rc({ocv: pick([3.6, 3.65, 3.7, 3.75, 3.8]), i: pick([5, 10, 20]), ri: pick([10, 15, 20, 25, 30]) / 1000, r1, c1, t: r6(r1 * c1 * pick([0.5, 1, 2, 3]))});
};

B.rcpar = ({i, ri, r1, c1}, fig) => {
  const tau = r6(r1 * c1), du0 = r6(i * ri), dus = r6(i * (ri + r1));
  const o = (w, warum) => ({text: T`$R_i = ${fR(w[0])}$, $R_1 = ${fR(w[1])}$, $C_1 = ${fC(w[2])}$`, wert: w, warum});
  return sc('modell', {
    frage: fig ? 'Welche Parameter hat das RC-Modell?'
      : T`Pulstest aus der Ruhe mit $${fA(i)}$ Entladestrom: Die Spannung f\u00e4llt sofort um $${Q(du0 * 1000, 'mV')}$, danach langsam weiter bis insgesamt $${Q(dus * 1000, 'mV')}$ unter die OCV. 63 % des langsamen Abfalls sind nach $${fS(tau)}$ erreicht, station\u00e4r ist sie nach etwa $${fS(5 * tau)}$. Welche Parameter hat das RC-Modell?`,
    ok: o([ri, r1, c1], T`Der Sofortsprung gibt $R_i$, der Rest $R_1$, die Zeit bis 63 % gibt $\tau$.`),
    falsch: [o([ri, dus / i, tau / (dus / i)], T`$R_1$ mit dem ganzen Abfall gerechnet. $R_1$ geh\u00f6rt nur zum langsamen Teil nach dem Sprung.`),
      o([ri, r1, tau * r1], T`$C_1 = \tau\,R_1$ statt $\frac{\tau}{R_1}$.`), o([dus / i, r1, c1], T`$R_i$ ist nur der sofortige Sprung.`),
      o([ri, r1, 5 * tau / r1], T`Die Zeit bis station\u00e4r als $\tau$ genommen. $\tau$ ist die Zeit bis 63 %.`)],
    hinweis: T`Sofort: $IR_i$. Danach zus\u00e4tzlich $IR_1$ mit $\tau = R_1C_1$ bis 63 %.`,
    zw: T`$R_i = \frac{${Q(du0 * 1000, 'mV')}}{${fA(i)}}$, langsamer Teil $${Q((dus - du0) * 1000, 'mV')}$.`,
    weg: [T`$R_i = \frac{${zahl(du0)}\,\mathrm V}{${fA(i)}} = ${fR(ri)}$.`, T`$R_1 = \frac{${zahl(r6(dus - du0))}\,\mathrm V}{${fA(i)}} = ${fR(r1)}$.`,
      T`$C_1 = \frac{\tau}{R_1} = \frac{${zahl(tau)}\,\mathrm s}{${zahl(r1)}\,\Omega} = ${fC(c1)}$.`],
    chk: {orakel: 'rcpar', du0, dus, i, tau}, min: 3, pkt: 2});
};
GEN.m_rcpar = () => B.rcpar({i: pick([5, 10, 20]), ri: pick([10, 15, 20, 25, 30, 40]) / 1000, r1: pick([10, 15, 20, 30, 40, 50]) / 1000, c1: pick([500, 800, 1000, 1500, 2000, 2500])});

// ---------- FS 3 Impedanz ----------
function nyquistSvg(rs, re2) {
  const r = (re2 - rs) / 2, w = (re2 - rs) * 0.55, xmax = re2 + w + 2, s = 280 / xmax, x0 = 26, y0 = r * s + 28, H = y0 + 34;
  const X = v => (x0 + v * s).toFixed(1), Y = v => (y0 - v * s).toFixed(1);
  return `<svg viewBox="0 0 ${(x0 + xmax * s + 14).toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="Nyquist-Diagramm: Schnittpunkte bei ${rs} und ${re2} Milliohm">` +
    `<g fill="none" stroke="currentColor" stroke-width="1.2"><path d="M${x0} ${y0}H${X(xmax)}M${x0} ${y0}V8"/></g>` +
    `<path d="M${X(rs)} ${Y(0)}A${(r * s).toFixed(1)} ${(r * s).toFixed(1)} 0 0 1 ${X(re2)} ${Y(0)}L${X(re2 + w)} ${Y(w)}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>` +
    `<g stroke="currentColor"><path d="M${X(rs)} ${y0 - 4}v8M${X(re2)} ${y0 - 4}v8"/></g>` +
    `<g fill="currentColor" font-size="12" text-anchor="middle"><text x="${X(rs)}" y="${y0 + 18}">${rs}</text><text x="${X(re2)}" y="${y0 + 18}">${re2}</text>` +
    `<text x="${X(xmax) - 30}" y="${y0 + 18}">Re Z in m\u03a9</text><text x="${x0 + 30}" y="18">\u2212Im Z</text></g></svg>`;
}
B.nyq = ({rs, rct}, fig) => {
  const re2 = rs + rct;
  const o = (w, warum) => ({text: T`$R_S = ${Q(w[0], 'mOhm')}$, $R_{ct} = ${Q(w[1], 'mOhm')}$`, wert: w, warum});
  const q = sc('eis', {
    frage: fig ? T`Lies $R_S$ und $R_{ct}$ aus dem Spektrum ab.` : T`Das Nyquist-Diagramm einer Zelle schneidet die reelle Achse links bei $${Q(rs, 'mOhm')}$. Der Halbkreis endet bei $${Q(re2, 'mOhm')}$, danach steigt eine Gerade unter $45^\circ$. Welche Werte haben $R_S$ und $R_{ct}$?`,
    ok: o([rs, rct], T`Links $R_S$, der Durchmesser des Halbkreises ist $R_{ct}$.`),
    falsch: [o([rs, re2], T`$R_{ct}$ ist der Durchmesser des Halbkreises, nicht der rechte Schnittpunkt.`),
      o([re2, rct], T`$R_S$ liegt links, bei hohen Frequenzen.`), o([rct, rs], T`Vertauscht: links $R_S$, Durchmesser $R_{ct}$.`), o([rs, rct / 2], 'Radius statt Durchmesser.')],
    hinweis: 'Links hohe Frequenz: Dort wirkt nur der Elektrolyt. Der Halbkreis kommt vom Ladungsdurchtritt.',
    zw: T`$R_{ct} = ${zahl(re2)} - ${zahl(rs)}$.`,
    weg: [T`$R_S = ${Q(rs, 'mOhm')}$ (linker Schnittpunkt).`, T`$R_{ct} = ${zahl(re2)} - ${zahl(rs)} = ${Q(rct, 'mOhm')}$ (Durchmesser). Die 45\u00b0-Gerade ist die Warburg-Impedanz, die Diffusion.`],
    chk: {orakel: 'nyq', re1: rs, re2}, min: 1});
  if (q && !fig) q.svg = nyquistSvg(rs, re2);
  return q;
};
GEN.m_nyq = () => B.nyq({rs: pick([5, 8, 10, 12, 15, 20, 25, 30]), rct: pick([5, 8, 10, 12, 15, 18, 20, 25, 30, 40])});

B.eis = ({rs, rct, f}, fig) => {
  const re2 = rs + rct, R = rct / 1000, c = 1 / (2 * Math.PI * f * R);
  const o = (w, warum) => ({text: M(`C_{dl} = ${fC(w)}`), wert: w, warum});
  return sc('eis', {
    frage: fig ? T`Der Scheitel des Halbkreises liegt bei $f = ${Q(f, 'Hz')}$. Wie gross ist $C_{dl}$?`
      : T`Nyquist-Diagramm: linker Schnittpunkt $${Q(rs, 'mOhm')}$, Halbkreis bis $${Q(re2, 'mOhm')}$, Scheitel bei $f = ${Q(f, 'Hz')}$. Wie gross ist die Doppelschichtkapazit\u00e4t $C_{dl}$?`,
    ok: o(c, T`Scheitel: $\omega = \frac{1}{R_{ct}C_{dl}}$ mit $\omega = 2\pi f$.`),
    falsch: [o(1 / (f * R), T`$\omega$ mit $f$ verwechselt: $\omega = 2\pi f$.`), o(1 / (2 * Math.PI * f * re2 / 1000), T`Mit dem rechten Schnittpunkt $R_S + R_{ct}$ statt mit $R_{ct}$.`),
      o(1 / (2 * Math.PI * f * rs / 1000), T`Mit $R_S$ statt $R_{ct}$.`), o(2 * c, T`Radius statt Durchmesser f\u00fcr $R_{ct}$.`)],
    hinweis: T`$R_{ct}$ ist der Durchmesser. Im Scheitel gilt $\omega = 2\pi f = \frac{1}{R_{ct}C_{dl}}$.`,
    zw: T`$R_{ct} = ${Q(rct, 'mOhm')}$, $\omega = ${zahl(2 * Math.PI * f)}\,\mathrm{s^{-1}}$.`,
    weg: [T`$R_{ct} = ${zahl(re2)} - ${zahl(rs)} = ${Q(rct, 'mOhm')}$.`, T`$C_{dl} = \frac{1}{2\pi f R_{ct}} = \frac{1}{2\pi \cdot ${zahl(f)} \cdot ${zahl(R)}} = ${fC(c)}$.`],
    chk: {orakel: 'eis', re1: rs / 1000, re2: re2 / 1000, f}, min: 2});
};
GEN.m_eis = () => B.eis({rs: pick([5, 8, 10, 12, 15, 20]), rct: pick([5, 8, 10, 12, 15, 18, 20, 25, 30]), f: pick([1, 2, 5, 10, 20, 50, 100])});

B.cpe = ({phi}) => {
  const a = phi / 90, art = phi === 90 ? 'ein Kondensator' : phi === 45 ? 'die Warburg-Impedanz' : phi === 0 ? 'ein Widerstand' : 'ein Element zwischen Widerstand und Kondensator';
  const o = (w, warum) => ({text: M(`\\alpha = ${zahl(w)}`), wert: w, warum});
  return sc('eis', {
    frage: T`Ein Konstantphasenelement $Z_{CPE} = A\,(j\omega)^{-\alpha}$ zeigt bei allen Frequenzen die Phase $-${zahl(phi)}^\circ$. Wie gross ist $\alpha$?`,
    ok: o(a, T`Phase $-\alpha \cdot 90^\circ$.`),
    falsch: [o(90 / phi, 'Kehrwert.'), o(1 - a, 'Winkel zur imagin\u00e4ren Achse statt zur reellen gemessen.'), o(phi / 180, T`Durch $180^\circ$ statt durch $90^\circ$ geteilt.`),
      o(phi * Math.PI / 180, T`In Bogenmass umgerechnet statt durch $90^\circ$ geteilt.`)],
    hinweis: T`$(j\omega)^{-\alpha}$ hat die Phase $-\alpha \cdot 90^\circ$, weil $j = e^{j\,90^\circ}$.`,
    zw: T`$\alpha = \frac{${zahl(phi)}^\circ}{90^\circ}$.`,
    weg: [T`$\alpha = \frac{${zahl(phi)}}{90} = ${zahl(a)}$, also ${art}.`, T`$\alpha = 1$ Kondensator, $0.5$ Warburg, $0$ Widerstand.`],
    chk: {orakel: 'cpe', phi}, min: 1});
};
GEN.m_cpe = () => B.cpe({phi: pick([9, 18, 27, 36, 45, 54, 63, 72, 81, 90])});

// ---------- FS 4 Laden ----------
B.cc = ({cn, i, s1, s2, mah, crate}, fig) => {
  const ds = r6(s2 - s1), t = ds * cn / i * 60;
  const o = (w, warum) => ({text: M(`t_{CC} = ${fM(w)}`), wert: w, warum});
  const cnT = mah ? Q(cn * 1000, 'mAh', 4) : fAh(cn), iT = crate ? fCr(i / cn) : fA(i);
  return sc('laden', {
    frage: fig ? T`CC-Phase: Wie lange dauert das Laden mit $${iT}$ von $${pc(s1)}$ auf $${pc(s2)}$?`
      : T`Eine Zelle mit $C_N = ${cnT}$ wird mit konstant $${iT}$ von $SoC = ${pc(s1)}$ auf $${pc(s2)}$ geladen. Wie lange dauert diese CC-Phase?`,
    ok: o(t, T`$t_{CC} = \frac{\Delta SoC\,C_N}{I}$.`),
    falsch: [s1 > 0 || s2 < 1 ? o(cn / i * 60, T`Volle Ladung von 0 auf 100 % gerechnet, nicht nur $\Delta SoC$.`) : null,
      s1 > 0 ? o(s2 * cn / i * 60, T`Nur $SoC_2$ statt der Differenz.`) : null,
      o(t / 60, 'Stunden als Minuten gelesen.'),
      mah ? o(t * 1000, 'Kapazit\u00e4t in mAh eingesetzt. Zuerst in Ah umrechnen.') : o(t * 100, T`$\Delta SoC$ in Prozent eingesetzt.`),
      o(ds * i / cn * 60, 'Strom und Kapazit\u00e4t vertauscht.')],
    hinweis: T`$\Delta SoC$ als Bruchteil, $C_N$ in Ah, $I$ in A. Das Ergebnis kommt in Stunden.`,
    zw: T`$\Delta SoC = ${zahl(ds)}$, $I = ${fA(i)}$.`,
    weg: [T`$t_{CC} = \frac{${zahl(ds)} \cdot ${fAh(cn)}}{${fA(i)}} = ${zahl(t / 60)}\,\mathrm h = ${fM(t)}$.`],
    chk: {orakel: 'cc', s1, s2, cn, i}, min: fig ? 2 : 1});
};
const hubPaar = () => pick([[0.2, 0.8], [0.1, 0.8], [0, 0.8], [0.3, 0.9], [0.2, 0.7], [0.1, 0.6], [0.05, 0.8]]);
GEN.l_cc1 = () => { const cn = pick([2, 2.5, 3, 5, 10, 20, 50, 100]), [s1, s2] = hubPaar(); return B.cc({cn, i: r6(cn * pick([0.2, 0.25, 0.5, 1])), s1, s2}); };
GEN.l_cc = () => {
  const cn = pick([1.8, 2.2, 2.5, 3.2, 3.4, 4.8]), c = pick([0.3, 0.5, 0.7, 0.8, 1.5]), [s1, s2] = hubPaar();
  return B.cc({cn, i: r6(cn * c), s1, s2, mah: true, crate: zufall() < 0.5});
};

B.cv = ({cn, ri, k, ende}, fig) => {
  const tau = ri * cn * 3600 / k, tcv = tau * Math.log(1 / ende);
  const o = (w, warum) => ({text: T`$\tau_{CV} = ${fM(w[0])}$, $t_{CV} = ${fM(w[1])}$`, wert: w, warum});
  const tauh = ri * cn / k;
  return sc('laden', {
    frage: fig ? T`Die CV-Phase beginnt bei 1 C und endet bei $${fCr(ende)}$. Wie gross sind $\tau_{CV}$ und die Dauer der CV-Phase?`
      : T`CV-Phase einer Zelle: $C_N = ${fAh(cn)}$, $R_i = ${fR(ri)}$, OCV-Hub $k = ${fV(k)}$ \u00fcber 100 % SoC. Die CV-Phase beginnt bei 1 C und endet bei $${fCr(ende)}$. Wie gross sind $\tau_{CV}$ und die Dauer der CV-Phase?`,
    ok: o([tau / 60, tcv / 60], T`$\tau_{CV} = \frac{R_iC_N}{k}$, $t_{CV} = \tau_{CV}\ln\frac{I}{I_{end}}$.`),
    falsch: [o([tau / 60, tau * Math.log10(1 / ende) / 60], 'Zehnerlogarithmus statt nat\u00fcrlichem Logarithmus.'),
      o([tau / 60, 5 * tau / 60], T`$5\tau$ ist die Faustregel f\u00fcr \u00ababgeklungen\u00bb. Hier endet die Phase bei $I_{end}$.`),
      o([tauh / 60, tauh * Math.log(1 / ende) / 60], T`$C_N$ in Ah eingesetzt: Das Ergebnis ist dann in Stunden, nicht in Sekunden.`),
      o([ri * cn * 3600 / 4.2 / 60, ri * cn * 3600 / 4.2 * Math.log(1 / ende) / 60], T`$k$ ist der OCV-Hub \u00fcber den SoC, nicht die Ladeschlussspannung.`)],
    hinweis: T`$\tau_{CV} = \frac{R_iC_N}{k}$ mit $C_N$ in As gibt Sekunden. Der Strom f\u00e4llt exponentiell: $t_{CV} = \tau_{CV}\ln\frac{I}{I_{end}}$.`,
    zw: T`$C_N = ${zahl(cn * 3600)}\,\mathrm{As}$, $\ln\frac{1}{${zahl(ende)}} = ${zahl(Math.log(1 / ende))}$.`,
    weg: [T`$\tau_{CV} = \frac{${zahl(ri)}\,\Omega \cdot ${zahl(cn * 3600)}\,\mathrm{As}}{${zahl(k)}\,\mathrm V} = ${zahl(tau)}\,\mathrm s = ${fM(tau / 60)}$.`,
      T`$t_{CV} = ${zahl(tau)}\,\mathrm s \cdot \ln\frac{1}{${zahl(ende)}} = ${fM(tcv / 60)}$.`],
    chk: {orakel: 'cv', ri, cn, k, ende}, min: 2, pkt: 2});
};
const cvZelle = () => (zufall() < 0.6 ? {cn: pick([2, 2.5, 3, 5]), ri: pick([30, 40, 50, 60, 80]) / 1000} : {cn: pick([20, 50, 60, 100]), ri: pick([1, 1.5, 2, 3]) / 1000});
GEN.l_cv = () => B.cv(Object.assign(cvZelle(), {k: pick([0.5, 0.6, 0.7, 0.8, 1.0]), ende: pick([0.05, 0.1, 0.2])}));

GEN.l_ev = () => {
  const e = pick([40, 50, 60, 75, 77, 82, 100]), p = pick([50, 75, 100, 150, 200, 250]), eta = pick([0.9, 0.92, 0.95]);
  const [s1, s2] = pick([[0.1, 0.8], [0.2, 0.8], [0.1, 0.9], [0.3, 0.8], [0.05, 0.8]]), ds = r6(s2 - s1);
  const t = ds * e / (eta * p) * 60;
  const o = (w, warum) => ({text: M(`t = ${fM(w)}`), wert: w, warum});
  return sc('laden', {
    frage: T`Ein Elektrofahrzeug mit $E_N = ${Q(e, 'kWh')}$ l\u00e4dt an einer S\u00e4ule mit $P = ${Q(p, 'kW')}$ von $${pc(s1)}$ auf $${pc(s2)}$. Ladewirkungsgrad $\eta = ${pc(eta)}$. Wie lange dauert das, wenn die volle Leistung anliegt?`,
    ok: o(t, T`$t = \frac{\Delta SoC\,E_N}{\eta\,P}$.`),
    falsch: [o(ds * e / p * 60, 'Wirkungsgrad vergessen.'), o(ds * e * eta / p * 60, 'Mit eta multipliziert statt geteilt: Verluste verl\u00e4ngern das Laden.'),
      o(e / (eta * p) * 60, T`Die ganze Batterie statt nur $\Delta SoC$.`), o(s2 * e / (eta * p) * 60, T`Nur $SoC_2$ statt der Differenz.`)],
    hinweis: T`Energie, die in die Batterie muss: $\Delta SoC\,E_N$. Von der S\u00e4ule kommt $\eta\,P$ davon an.`,
    zw: T`$\Delta SoC\,E_N = ${Q(ds * e, 'kWh')}$.`,
    weg: [T`$t = \frac{${zahl(ds)} \cdot ${zahl(e)}\,\mathrm{kWh}}{${zahl(eta)} \cdot ${zahl(p)}\,\mathrm{kW}} = ${zahl(t / 60)}\,\mathrm h = ${fM(t)}$.`, 'Real dauert es l\u00e4nger: Oberhalb von etwa 80 % begrenzt die CV-Phase die Leistung.'],
    chk: {orakel: 'ev', s1, s2, e, eta, p}, min: 2});
};

// ---------- FS 4 Entladeschluss ----------
B.ocvend = ({ues, i, ri}, fig) => {
  const v = ues + i * ri;
  const o = (w, warum) => ({text: M(`OCV = ${fV(w)}`), wert: w, warum});
  return sc('entladen', {
    frage: fig ? T`Bei welcher OCV erreicht die Zelle bei $${fA(i)}$ die Entladeschlussspannung?`
      : T`Die Entladeschlussspannung ist $U_{ES} = ${fV(ues)}$. Die Zelle hat $R_i = ${fR(ri)}$ und wird mit $${fA(i)}$ entladen. Bei welcher OCV schaltet das BMS ab?`,
    ok: o(v, T`$u_K = OCV - IR_i = U_{ES}$, also $OCV = U_{ES} + IR_i$.`),
    falsch: [o(ues - i * ri, T`Vorzeichen: Unter Last liegt $u_K$ unter der OCV, also liegt die OCV h\u00f6her.`),
      o(ues, T`Ohne Spannungsabfall: Das gilt nur f\u00fcr $I \to 0$.`), o(ues + i * i * ri, T`$I^2R_i$ ist eine Leistung, keine Spannung.`)],
    hinweis: T`Abschaltung, wenn die Klemmenspannung $U_{ES}$ erreicht: $OCV(SoC_{end}) - IR_i = U_{ES}$.`,
    zw: T`$IR_i = ${fV(i * ri)}$.`,
    weg: [T`$OCV(SoC_{end}) = U_{ES} + IR_i = ${zahl(ues)} + ${zahl(i * ri)} = ${fV(v)}$.`, 'Mehr Strom heisst h\u00f6here Abschalt-OCV, also fr\u00fcherer Entladeschluss.'],
    chk: {orakel: 'ocvend', ues, i, ri}, min: 1});
};
GEN.l_ocvend = () => { const i = pick([5, 10, 20, 30]), ri = pick([10, 20, 30, 40, 50]) / 1000; return i * ri < 0.1 ? null : B.ocvend({ues: pick([2.5, 2.7, 2.8, 3.0]), i, ri}); };

const ocvModell = p => T`$OCV = ${fV(p.u0)} + ${fV(p.k)} \cdot SoC$`;
B.nutz = ({u0, k, ues, i, ri}, fig) => {
  const se = (ues + i * ri - u0) / k;
  if (se < 0.05 || se > 0.6) return null;
  const o = (w, warum) => (w < 0 || w > 1 ? null : {text: T`$${pc(w)}$ von $C_N$`, wert: w, warum});
  return sc('entladen', {
    frage: fig ? T`Die volle Zelle wird mit konstant $${fA(i)}$ entladen. Welcher Anteil der Kapazit\u00e4t ist nutzbar?`
      : T`OCV-Modell ${ocvModell({u0, k})}, $R_i = ${fR(ri)}$, Entladeschluss $U_{ES} = ${fV(ues)}$. Die volle Zelle wird mit konstant $${fA(i)}$ entladen. Welcher Anteil der Kapazit\u00e4t ist nutzbar?`,
    ok: o(1 - se, T`$SoC_{end} = \frac{U_{ES} + IR_i - U_0}{k}$, nutzbar $1 - SoC_{end}$.`),
    falsch: [o(1 - (ues - i * ri - u0) / k, T`Vorzeichen bei $IR_i$: Die Abschalt-OCV liegt \u00fcber $U_{ES}$.`),
      o(1 - Math.max((ues - u0) / k, 0), T`Ohne $IR_i$: Das gilt nur f\u00fcr sehr kleine Str\u00f6me.`),
      o(se, T`Das ist $SoC_{end}$, der Rest, der in der Zelle bleibt.`),
      o((ues + i * ri) / (u0 + k), 'Spannungsverh\u00e4ltnis statt SoC aus der OCV-Geraden.')],
    hinweis: T`Abschalten bei $OCV(SoC_{end}) = U_{ES} + IR_i$. Die OCV-Gerade nach $SoC_{end}$ aufl\u00f6sen.`,
    zw: T`$OCV(SoC_{end}) = ${fV(ues + i * ri)}$.`,
    weg: [T`$${zahl(u0)} + ${zahl(k)}\,SoC_{end} = ${zahl(ues)} + ${zahl(i)} \cdot ${zahl(ri)} = ${zahl(ues + i * ri)}$.`,
      T`$SoC_{end} = \frac{${zahl(ues + i * ri - u0)}}{${zahl(k)}} = ${pc(se)}$, nutzbar $${pc(1 - se)}$ von $C_N$.`],
    chk: {orakel: 'nutz', u0, k, ues, i, ri}, min: 2});
};
const entlZelle = () => ({u0: pick([3.0, 3.1, 3.2, 3.3]), k: pick([0.8, 0.9, 1.0, 1.1]), ues: pick([2.8, 2.9, 3.0, 3.1]), ri: pick([20, 30, 40, 50]) / 1000});
GEN.l_nutz = () => B.nutz(Object.assign(entlZelle(), {i: pick([5, 10, 15, 20])}));

B.imax = ({u0, k, ues, ri, nutz}, fig) => {
  const imax = (u0 + k * (1 - nutz) - ues) / ri;
  if (imax < 1 || imax > 100) return null;
  const o = (w, warum) => (w <= 0 ? null : {text: M(`I_{max} = ${fA(w)}`), wert: w, warum});
  return sc('entladen', {
    frage: fig ? T`Mindestens $${pc(nutz)}$ der Kapazit\u00e4t sollen nutzbar sein. Welcher Entladestrom ist h\u00f6chstens erlaubt?`
      : T`OCV-Modell ${ocvModell({u0, k})}, $R_i = ${fR(ri)}$, $U_{ES} = ${fV(ues)}$. Von der vollen Zelle sollen mindestens $${pc(nutz)}$ der Kapazit\u00e4t nutzbar sein. Welcher konstante Entladestrom ist h\u00f6chstens erlaubt?`,
    ok: o(imax, T`$SoC_{end} = 1 - ${zahl(nutz)}$, dann $I = \frac{OCV(SoC_{end}) - U_{ES}}{R_i}$.`),
    falsch: [o((u0 + k * nutz - ues) / ri, T`Mit dem nutzbaren Anteil statt mit $SoC_{end} = 1 - ${zahl(nutz)}$.`),
      o(imax / 1000, T`$\mathrm{m\Omega}$ als $\Omega$ gerechnet.`), o((u0 + k - ues) / ri, T`$SoC_{end} = 100\,\%$ angenommen: Dann w\u00e4re nichts nutzbar.`),
      o((u0 + k * (1 - nutz)) / ri, T`$U_{ES}$ vergessen.`)],
    hinweis: T`Nutzbar heisst bis $SoC_{end} = 1 - \text{Anteil}$. Dort muss gelten $OCV(SoC_{end}) - IR_i = U_{ES}$.`,
    zw: T`$OCV(SoC_{end}) = ${fV(u0 + k * (1 - nutz))}$.`,
    weg: [T`$SoC_{end} = ${pc(1 - nutz)}$, $OCV = ${zahl(u0)} + ${zahl(k)} \cdot ${zahl(r6(1 - nutz))} = ${fV(u0 + k * (1 - nutz))}$.`,
      T`$I_{max} = \frac{${zahl(u0 + k * (1 - nutz))} - ${zahl(ues)}}{${zahl(ri)}} = ${fA(imax)}$.`],
    chk: {orakel: 'imax', u0, k, ues, ri, nutz}, min: 2});
};
GEN.l_imax = () => B.imax(Object.assign(entlZelle(), {nutz: pick([0.7, 0.75, 0.8, 0.85, 0.9])}));

// ---------- FS 5 Alterung ----------
B.vz = ({n1, h1, n2, h2}, fig) => {
  const v = n1 * h1 + n2 * h2;
  const o = (w, warum) => ({text: T`$${zahl(w)}$ Vollzyklen pro Tag`, wert: w, warum});
  return sc('alter', {
    frage: fig ? 'Wie viele \u00e4quivalente Vollzyklen sind das pro Tag?'
      : T`Ein Speicher macht pro Tag ${n1 === 1 ? 'einen Zyklus' : `${n1} Zyklen`} mit $${pc(h1)}$ Hub und ${n2} Zyklen mit je $${pc(h2)}$ Hub. Wie viele \u00e4quivalente Vollzyklen sind das pro Tag?`,
    ok: o(v, 'H\u00fcbe addieren, durch 100 %.'),
    falsch: [o(n1 + n2, 'Zyklen gez\u00e4hlt statt H\u00fcbe addiert.'), o(2 * v, T`Laden und Entladen doppelt gez\u00e4hlt: $100 \to 0 \to 100\,\%$ ist ein Vollzyklus.`),
      o(h1 + h2, 'Die Anzahl pro Klasse vergessen.'), o(v / (n1 + n2), 'Mittlerer Hub statt Summe.')],
    hinweis: T`Ein Vollzyklus heisst: einmal die ganze Kapazit\u00e4t umgesetzt. Pro Zyklus z\u00e4hlt der Hub einmal.`,
    zw: T`$${n1} \cdot ${zahl(h1)} = ${zahl(n1 * h1)}$.`,
    weg: [T`$n_{VZ} = ${n1} \cdot ${pc(h1)} + ${n2} \cdot ${pc(h2)} = ${pc(v)}$, also $${zahl(v)}$ Vollzyklen pro Tag.`, T`Zwei Zyklen $100 \to 50 \to 100\,\%$ sind zusammen ein Vollzyklus.`],
    chk: {orakel: 'vz', last: [[n1, h1], [n2, h2]]}, min: 1});
};
GEN.a_vz = () => B.vz({n1: pick([1, 2]), h1: pick([0.5, 0.6, 0.7, 0.8, 0.9]), n2: pick([1, 2, 3, 4]), h2: pick([0.05, 0.1, 0.15, 0.2, 0.3])});

GEN.a_temp = () => {
  const t1 = pick([20, 25, 30]), dt = pick([10, 15, 20, 25, 30]), t2 = t1 + dt, f = 2 ** (dt / 10);
  const o = (w, warum) => ({text: T`Faktor $${zahl(w)}$`, wert: w, warum});
  return sc('alter', {
    frage: T`Eine Zelle altert bei $${fT(t1)}$ mit einer bestimmten Rate. Um welchen Faktor \u00e4ndert sich die Alterungsrate bei $${fT(t2)}$? Faustregel: $+10\,\mathrm K$ verdoppeln die Rate.`,
    ok: o(f, T`$2^{\Delta T / 10\,\mathrm K}$.`),
    falsch: [o(dt / 10, 'Zehnerschritte gez\u00e4hlt statt Faktoren 2 multipliziert.'), o(1 + dt / 10, 'Linear statt exponentiell.'),
      o(1 / f, 'Kehrwert: W\u00e4rmer heisst schneller.'), o(2 * dt / 10, 'Pro 10 K mal 2, aber addiert statt multipliziert.'), o(Math.exp(dt / 10), 'Basis e statt 2.')],
    hinweis: T`Jede $10\,\mathrm K$ ein Faktor 2: $2^{\Delta T/10}$.`,
    zw: T`$\Delta T = ${fK(dt)}$.`,
    weg: [T`$2^{${zahl(dt)}/10} = 2^{${zahl(dt / 10)}} = ${zahl(f)}$.`],
    chk: {orakel: 'temp', t1, t2}, min: 1});
};

B.miner = ({n1, N1, n2, N2}, fig) => {
  const d = n1 / N1 + n2 / N2, L = 1 / d / 365;
  const o = (w, warum) => ({text: T`$D = ${zahl(w[0])}$ pro Tag, $L = ${zahl(w[1])}$ Jahre`, wert: w, warum});
  const d1 = n1 / N1, dw = 1 / (N1 / n1 + N2 / n2), dk = (n1 + n2) / Math.min(N1, N2);
  return sc('alter', {
    frage: fig ? 'Wie gross ist die Sch\u00e4digung pro Tag nach Miner, und wie lange h\u00e4lt die Zelle zyklisch?'
      : T`Pro Tag ${n1 === 1 ? 'ein Zyklus' : `${n1} Zyklen`} mit grossem Hub ($N_E = ${zahl(N1)}$ laut W\u00f6hlerkurve) und ${n2} Zyklen mit kleinem Hub ($N_E = ${zahl(N2)}$). Wie gross ist die Sch\u00e4digung pro Tag nach Miner, und wie lange h\u00e4lt die Zelle?`,
    ok: o([d, L], T`$D = \sum\frac{n_E}{N_E}$, $L = \frac1D$.`),
    falsch: [o([d1, 1 / d1 / 365], 'Nur die grosse Klasse. Die kleinen H\u00fcbe sch\u00e4digen auch.'),
      o([d, 1 / d], T`$\frac1D$ gibt Tage, nicht Jahre.`),
      o([dk, 1 / dk / 365], 'Alle Zyklen mit der kleinsten Zyklenzahl gerechnet: viel zu pessimistisch.'),
      o([dw, 1 / dw / 365], 'Lebensdauern addiert statt Sch\u00e4digungen.')],
    hinweis: T`Pro Klasse $\frac{n_E}{N_E}$, alles addieren. $L = \frac1D$ in Tagen, durch 365.`,
    zw: T`$\frac{${n1}}{${zahl(N1)}} = ${zahl(d1)}$.`,
    weg: [T`$D = \frac{${n1}}{${zahl(N1)}} + \frac{${n2}}{${zahl(N2)}} = ${zahl(d)}$ pro Tag.`, T`$L = \frac1D = ${zahl(1 / d)}$ Tage $= ${zahl(L)}$ Jahre.`],
    chk: {orakel: 'miner', last: [[n1, N1], [n2, N2]]}, min: 2});
};
GEN.a_miner = () => B.miner({n1: pick([1, 1, 2]), N1: pick([1000, 1500, 2000, 3000, 4000]), n2: pick([2, 3, 4, 5, 10]), N2: pick([10000, 20000, 30000, 50000])});

B.kal = ({rate, tref, temp, soh}, fig) => {
  const f = 2 ** ((temp - tref) / 10), r = rate * f, m = (1 - soh) * 100 / r;
  const o = (w, warum) => (w > 2400 ? null : {text: T`$${zahl(w)}$ Monate, etwa $${zahl(w / 12, 2)}$ Jahre`, wert: w, warum});
  return sc('alter', {
    frage: fig ? T`Wann ist kalendarisch $SoH = ${pc(soh)}$ erreicht?`
      : T`Kalendarische Alterung bei $${fT(tref)}$: $${zahl(rate)}\,\%$ Kapazit\u00e4t pro Monat. Die Zelle steht dauernd bei $${fT(temp)}$. Nach wie vielen Monaten ist $SoH = ${pc(soh)}$ erreicht? Faustregel: $+10\,\mathrm K$ doppelte Rate.`,
    ok: o(m, 'Rate mit dem Temperaturfaktor, dann Verlust durch Rate.'),
    falsch: [temp !== tref ? o((1 - soh) * 100 / rate, 'Temperatur vergessen.') : null, o(soh * 100 / r, T`Mit dem SoH statt mit dem Verlust $1 - SoH$.`),
      temp - tref >= 15 ? o((1 - soh) * 100 / (rate * (1 + (temp - tref) / 10)), T`Faktor linear statt $2^{\Delta T/10}$.`) : null,
      o((1 - soh) * 100 * r, 'Multipliziert statt geteilt.'), o(m / 12, 'Jahre und Monate verwechselt.')],
    hinweis: T`Rate bei der Betriebstemperatur: $r = r_{ref} \cdot 2^{\Delta T/10}$. Verlust bis Lebensende: $100\,\% - SoH$.`,
    zw: T`$r = ${zahl(r)}\,\%$ pro Monat.`,
    weg: [T`$r = ${zahl(rate)} \cdot 2^{${zahl(temp - tref)}/10} = ${zahl(r)}\,\%$ pro Monat.`, T`$t = \frac{${zahl((1 - soh) * 100)}\,\%}{${zahl(r)}\,\%} = ${zahl(m)}$ Monate.`],
    chk: {orakel: 'kal', rate, temp, tref, soh}, min: 2});
};
GEN.a_kal = () => { const tref = pick([20, 25]); return B.kal({rate: pick([0.2, 0.25, 0.3, 0.4, 0.5]), tref, temp: tref + pick([0, 10, 15, 20]), soh: pick([0.8, 0.85, 0.9])}); };

GEN.a_sqrt = () => {
  const v1 = pick([1, 1.5, 2, 2.5, 3]), j = pick([4, 5, 8, 9, 10, 12, 15, 16, 20]), v = v1 * Math.sqrt(j);
  const o = (w, warum) => (w > 100 ? null : {text: M(`${zahl(w)}\\,\\%`), wert: w, warum});
  return sc('alter', {
    frage: T`SEI-Wachstum: Eine Zelle verliert im ersten Jahr $${zahl(v1)}\,\%$ Kapazit\u00e4t. Wie viel hat sie nach $${j}$ Jahren verloren, wenn nur dieser Mechanismus wirkt?`,
    ok: o(v, T`Manuskript 7: Verlust $\propto \sqrt t$.`),
    falsch: [o(v1 * j, T`Linear: Die SEI w\u00e4chst mit $\sqrt t$, weil sie sich selbst bremst.`), o(v1 * j / 2, 'Wurzel als Halbierung gelesen.'),
      o(Math.sqrt(v1 * j), 'Wurzel aus dem Produkt statt nur aus der Zeit.'), o(v1 + Math.sqrt(j), 'Addiert statt multipliziert.')],
    hinweis: T`$\Delta C(t) = \Delta C(1\,\text{Jahr}) \cdot \sqrt{\frac{t}{1\,\text{Jahr}}}$.`,
    zw: T`$\sqrt{${j}} = ${zahl(Math.sqrt(j))}$.`,
    weg: [T`$${zahl(v1)}\,\% \cdot \sqrt{${j}} = ${zahl(v)}\,\%$.`, 'Die SEI wird dicker und bremst dadurch ihr eigenes Wachstum.'],
    chk: {orakel: 'sqrt', v1, jahre: j}, min: 1});
};

GEN.a_se = () => {
  const proz = pick([1, 1.5, 2, 3, 4]), cn = pick([2.5, 3, 5, 50, 100]), u = pick([3.6, 3.7]);
  const i = proz / 100 * cn / 720 * 1e6, e = proz / 100 * cn * u;
  const o = (w, warum) => ({text: T`$i_{SE} = ${zahl(w[0])}\,\mu\mathrm A$, $${fWh(w[1])}$ pro Monat`, wert: w, warum});
  return sc('alter', {
    frage: T`Eine Zelle mit $C_N = ${fAh(cn)}$ und $\overline U = ${fV(u)}$ verliert durch Selbstentladung $${zahl(proz)}\,\%$ pro Monat. Wie gross ist der Selbstentladestrom, und wie viel Energie geht pro Monat verloren?`,
    ok: o([i, e], T`$i_{SE} = \frac{\Delta SoC\,C_N}{\Delta t}$ mit $\Delta t = 720\,\mathrm h$.`),
    falsch: [o([i * 100, e * 100], 'Prozent nicht durch 100 geteilt.'), o([i * 24, e], 'Monat als 30 h statt 720 h gerechnet.'),
      o([i / 3600, e], 'Durch Sekunden geteilt, die Kapazit\u00e4t aber in Ah gelassen.'), o([i, proz / 100 * cn], 'Ah statt Wh: mit der Spannung multiplizieren.')],
    hinweis: T`Ein Monat sind $30 \cdot 24 = 720\,\mathrm h$. $\Delta Q = \Delta SoC\,C_N$, $E = \Delta Q\,\overline U$.`,
    zw: T`$\Delta Q = ${fAh(proz / 100 * cn)}$ pro Monat.`,
    weg: [T`$\Delta Q = ${zahl(proz / 100)} \cdot ${fAh(cn)} = ${fAh(proz / 100 * cn)}$.`, T`$i_{SE} = \frac{${zahl(proz / 100 * cn)}\,\mathrm{Ah}}{720\,\mathrm h} = ${zahl(i)}\,\mu\mathrm A$.`,
      T`$E = ${zahl(proz / 100 * cn)}\,\mathrm{Ah} \cdot ${fV(u)} = ${fWh(e)}$.`],
    chk: {orakel: 'se', proz, cn, u}, min: 2});
};

// ---------- FS 6 Serie und Parallel ----------
B.ser = ({ns, np, uz, cz, riz}, fig) => {
  const o = (w, warum) => ({text: T`$U = ${fV(w[0])}$, $C = ${fAh(w[1])}$, $R = ${fR(w[2])}$`, wert: w, warum});
  return sc('pack', {
    frage: fig ? T`Welche Nennspannung, Kapazit\u00e4t und welchen Innenwiderstand hat der Pack ${ns}s${np}p?`
      : T`Ein Pack ${ns}s${np}p aus Zellen mit $U_Z = ${fV(uz)}$, $C_{N,Z} = ${fAh(cz)}$ und $R_i = ${fR(riz)}$. Welche Nennspannung, Kapazit\u00e4t und welchen Innenwiderstand hat der Pack?`,
    ok: o([ns * uz, np * cz, ns * riz / np], T`$U = n_sU_Z$, $C = n_pC_{N,Z}$, $R = \frac{n_sR_i}{n_p}$.`),
    falsch: [o([ns * uz, np * cz, ns * np * riz], T`Parallel teilt den Widerstand: $R = \frac{n_sR_i}{n_p}$.`),
      o([np * uz, ns * cz, np * riz / ns], 'Serie und Parallel vertauscht.'),
      o([ns * uz, ns * np * cz, ns * riz / np], 'In Serie bleibt die Kapazit\u00e4t gleich, nur parallel addiert sie sich.'),
      o([ns * uz, np * cz, riz * np / ns], 'Widerstand: Serie multipliziert, Parallel teilt.')],
    hinweis: T`$n_s$ in Serie: Spannung und Widerstand mal $n_s$. $n_p$ parallel: Kapazit\u00e4t mal $n_p$, Widerstand durch $n_p$.`,
    zw: T`$U = ${ns} \cdot ${fV(uz)}$.`,
    weg: [T`$U = ${ns} \cdot ${zahl(uz)} = ${fV(ns * uz)}$, $C = ${np} \cdot ${zahl(cz)} = ${fAh(np * cz)}$.`, T`$R = \frac{${ns} \cdot ${fR(riz)}}{${np}} = ${fR(ns * riz / np)}$.`],
    chk: {orakel: 'ser', ns, np, uz, cz, riz}, min: 1});
};
GEN.p_ser = () => {
  const ns = rnd(2, 16), np = rnd(1, 6);
  if (ns === np) return null;
  const big = zufall() < 0.3;
  return B.ser({ns, np, uz: pick([3.2, 3.6, 3.7]), cz: big ? pick([50, 100]) : pick([2.5, 3, 5]), riz: big ? pick([0.5, 1, 2]) / 1000 : pick([20, 30, 40, 50]) / 1000});
};

B.ausl = ({u, uz, e, cz, imax, izmax}, fig) => {
  const ns = Math.round(u / uz), npE = Math.ceil(e * 1000 / (ns * uz * cz) - 1e-9), npI = Math.ceil(imax / izmax - 1e-9), np = Math.max(npE, npI);
  if (npE === npI || ns < 2) return null;
  const o = (w, warum) => (w[1] < 1 ? null : {text: T`$n_s = ${w[0]}$, $n_p = ${w[1]}$, also ${w[0]}s${w[1]}p`, wert: w, warum});
  const npEab = Math.floor(e * 1000 / (ns * uz * cz) + 1e-9);
  return sc('pack', {
    frage: fig ? 'Wie viele Zellen in Serie und wie viele parallel braucht der Pack mindestens?'
      : T`Gesucht ist ein Pack mit $${fV(u)}$, mindestens $${fWh(e * 1000)}$ und $${fA(imax)}$ Spitzenstrom. Zellen: $${fV(uz)}$, $${fAh(cz)}$, h\u00f6chstens $${fA(izmax)}$ pro Zelle. Welche Verschaltung?`,
    ok: o([ns, np], T`$n_s$ aus der Spannung, $n_p$ aus Energie und Strom, das gr\u00f6ssere gilt, aufgerundet.`),
    falsch: [npE < npI ? o([ns, npE], 'Nur die Energie gepr\u00fcft. Der Spitzenstrom verlangt mehr parallele Zellen.') : o([ns, npI], 'Nur den Strom gepr\u00fcft. Die Energie verlangt mehr parallele Zellen.'),
      npEab !== np && npEab !== npE ? o([ns, npEab], 'Abgerundet: Dann reicht die Energie nicht.') : (np - 1 >= 1 ? o([ns, np - 1], 'Abgerundet: immer aufrunden.') : null),
      o([np, ns], T`$n_s$ und $n_p$ vertauscht.`), o([ns, Math.ceil(e * 1000 / (uz * cz) - 1e-9)], 'Gesamtzahl der Zellen statt Zellen pro Strang.')],
    hinweis: T`$n_s = \frac{U}{U_Z}$. $n_p \ge \frac{E}{n_sU_ZC_{N,Z}}$ und $n_p \ge \frac{I}{I_{max,Z}}$, immer aufrunden.`,
    zw: T`$n_s = ${ns}$, Energie eines Strangs $${fWh(ns * uz * cz)}$.`,
    weg: [T`$n_s = \frac{${zahl(u)}}{${zahl(uz)}} \approx ${ns}$.`, T`Energie: $n_p \ge \frac{${zahl(e * 1000)}\,\mathrm{Wh}}{${zahl(ns * uz * cz)}\,\mathrm{Wh}} = ${zahl(e * 1000 / (ns * uz * cz))}$, also $${npE}$.`,
      T`Strom: $n_p \ge \frac{${zahl(imax)}}{${zahl(izmax)}} = ${zahl(imax / izmax)}$, also $${npI}$.`, T`Das gr\u00f6ssere gilt: ${ns}s${np}p.`],
    chk: {orakel: 'ausl', u, uz, e, cz, imax, izmax}, min: 3, pkt: 2});
};
GEN.p_ausl = () => {
  const [u, uz] = pick([[36, 3.6], [48, 3.7], [48, 3.6], [51.2, 3.2], [24, 3.2], [400, 3.7], [96, 3.2]]);
  const ns = Math.round(u / uz), cz = u >= 96 ? pick([50, 60, 100]) : pick([2.5, 3, 3.5, 5]);
  const npZiel = rnd(2, 12), e = +(npZiel * ns * uz * cz / 1000 * pick([0.75, 0.85, 0.9, 0.95])).toPrecision(2);
  const cmz = pick([1, 2, 3, 5]), izmax = r6(cmz * cz), imax = +(izmax * (npZiel + pick([-1.5, -0.5, 0.5, 1.5, 2.5]))).toPrecision(2);
  return imax <= 0 ? null : B.ausl({u, uz, e, cz, imax, izmax});
};

B.pvpack = ({p, ri, ns, np, uz}, fig) => {
  const n = ns * np, pv = p * p * ri / (n * uz * uz), ip = p / (ns * uz);
  const o = (w, warum) => ({text: M(`P_V = ${fW(w)}`), wert: w, warum});
  return sc('pack', {
    frage: fig ? T`Wie gross sind die Verluste in den Zellen, wenn der Pack $${fW(p)}$ abgibt?`
      : T`Ein Pack ${ns}s${np}p aus Zellen mit $${fV(uz)}$ und $R_i = ${fR(ri)}$ gibt $${fW(p)}$ ab. Wie gross sind die Verluste in den Zellen?`,
    ok: o(pv, T`$P_V = \frac{P^2R_i}{N\,U_Z^2}$, unabh\u00e4ngig von der Verschaltung.`),
    falsch: [o(ip * ip * ri, 'Packstrom mit dem Widerstand einer einzigen Zelle gerechnet.'),
      o(ip * ip * ns * np * ri, T`Packwiderstand $n_sn_pR_i$: Parallel teilt den Widerstand.`),
      o(ip * ip * ri * np / ns, T`Packwiderstand $\frac{n_pR_i}{n_s}$: vertauscht.`)],
    hinweis: T`$I = \frac{P}{n_sU_Z}$, $R = \frac{n_sR_i}{n_p}$, $P_V = I^2R$. Kurz: $P_V = \frac{P^2R_i}{N\,U_Z^2}$.`,
    zw: T`$I = ${fA(ip)}$, $R = ${fR(ns * ri / np)}$.`,
    weg: [T`$I = \frac{${zahl(p)}}{${zahl(ns * uz)}} = ${fA(ip)}$, $R = \frac{${ns} \cdot ${zahl(ri)}}{${np}} = ${fR(ns * ri / np)}$.`, T`$P_V = I^2R = ${fW(pv)}$.`],
    chk: {orakel: 'pvpack', p, ri, ns, np, uz}, min: 2});
};
GEN.p_pv = () => {
  const ns = rnd(4, 16), np = rnd(2, 6);
  if (ns === np) return null;
  return B.pvpack({p: pick([500, 1000, 1500, 2000, 3000, 5000]), ri: pick([20, 30, 40, 50]) / 1000, ns, np, uz: pick([3.6, 3.7])});
};

GEN.p_dim = () => {
  const w = pick([5, 8, 10, 12, 15, 20]), dod = pick([0.8, 0.85, 0.9]), eta = pick([0.9, 0.92, 0.95]), soh = pick([0.7, 0.8]);
  const [ns, uz] = pick([[16, 3.2], [15, 3.2], [13, 3.6], [14, 3.7]]), cz = pick([50, 100, 105, 120, 280]);
  const wn = w / (dod * eta * soh), str = ns * uz * cz / 1000, np = Math.ceil(wn / str - 1e-9), npAb = Math.floor(wn / str + 1e-9);
  const o = (x, warum) => (x[1] < 1 ? null : {text: T`$W_N = ${Q(x[0], 'kWh')}$, $n_p = ${x[1]}$`, wert: x, warum});
  return sc('pack', {
    frage: T`Ein Heimspeicher soll am Lebensende noch $${Q(w, 'kWh')}$ nutzbar liefern. $DoD = ${pc(dod)}$, $\eta = ${pc(eta)}$, Lebensende bei $SoH = ${pc(soh)}$. Zellen ${ns}s mit $${fV(uz)}$ und $${fAh(cz)}$. Welche Nennenergie und wie viele Str\u00e4nge parallel?`,
    ok: o([wn, np], T`Manuskript 7: $W_N = \frac{W_{nutz}}{DoD \cdot \eta \cdot SoH_{EoL}}$, $n_p$ aufrunden.`),
    falsch: [o([w * dod * eta * soh, Math.ceil(w * dod * eta * soh / str - 1e-9)], T`Multipliziert statt geteilt: $W_N$ muss gr\u00f6sser sein als $W_{nutz}$.`),
      o([w / (dod * eta), Math.ceil(w / (dod * eta) / str - 1e-9)], 'SoH am Lebensende vergessen.'),
      npAb !== np ? o([wn, npAb], 'Abgerundet: Dann reicht die Energie am Lebensende nicht.') : null,
      o([w, Math.ceil(w / str - 1e-9)], 'Ohne Reserve gerechnet.')],
    hinweis: T`Alle Reserven teilen: $W_N = \frac{W_{nutz}}{DoD\,\eta\,SoH_{EoL}}$. Ein Strang hat $n_sU_ZC_{N,Z}$.`,
    zw: T`Ein Strang: $${Q(str, 'kWh')}$.`,
    weg: [T`$W_N = \frac{${zahl(w)}}{${zahl(dod)} \cdot ${zahl(eta)} \cdot ${zahl(soh)}} = ${Q(wn, 'kWh')}$.`, T`$n_p \ge \frac{${zahl(wn)}}{${zahl(str)}} = ${zahl(wn / str)}$, also $n_p = ${np}$.`],
    chk: {orakel: 'dim', w, dod, eta, soh, ns, uz, cz}, min: 3, pkt: 2});
};

B.teiler = ({i, r1, r2}, fig) => {
  const i1 = i * r2 / (r1 + r2), i2 = i - i1;
  const o = (w, warum) => (w[0] < 0 || w[1] < 0 ? null : {text: T`$I_1 = ${fA(w[0])}$, $I_2 = ${fA(w[1])}$`, wert: w, warum});
  return sc('parallel', {
    frage: fig ? T`Wie teilt sich ein Laststrom von $${fA(i)}$ auf?` : T`Zwei Zellen gleicher OCV liegen parallel, $R_{i1} = ${fR(r1)}$ und $R_{i2} = ${fR(r2)}$. Wie teilt sich ein Laststrom von $${fA(i)}$ auf?`,
    ok: o([i1, i2], T`Stromteiler: $I_1 = I\,\frac{R_{i2}}{R_{i1} + R_{i2}}$.`),
    falsch: [o([i2, i1], 'Vertauscht: Der kleinere Widerstand f\u00fchrt den gr\u00f6sseren Strom.'), o([i / 2, i / 2], T`Gleich verteilt gilt nur bei gleichen $R_i$.`),
      r2 < r1 ? o([i * r2 / r1, i - i * r2 / r1], T`$\frac{R_{i2}}{R_{i1}}$ statt $\frac{R_{i2}}{R_{i1} + R_{i2}}$.`) : o([i * r1 / r2, i - i * r1 / r2], T`$\frac{R_{i1}}{R_{i2}}$ statt $\frac{R_{i2}}{R_{i1} + R_{i2}}$.`)],
    hinweis: 'Gleiche OCV, gleiche Klemmenspannung: Die Str\u00f6me verhalten sich umgekehrt wie die Widerst\u00e4nde.',
    zw: T`$\frac{R_{i2}}{R_{i1} + R_{i2}} = ${zahl(r2 / (r1 + r2))}$.`,
    weg: [T`$I_1 = ${zahl(i)} \cdot \frac{${zahl(r2 * 1000)}}{${zahl(r1 * 1000)} + ${zahl(r2 * 1000)}} = ${fA(i1)}$, $I_2 = ${fA(i2)}$.`],
    chk: {orakel: 'teiler', i, r1, r2}, min: 1});
};
const rPaar = () => { const r1 = pick([20, 25, 30, 40, 50, 60, 75, 80]) / 1000; let r2 = pick([20, 25, 30, 40, 50, 60, 75, 80]) / 1000; return r1 === r2 ? null : [r1, r2]; };
GEN.pl_teiler = () => { const rr = rPaar(); return rr && B.teiler({i: pick([2, 3, 4, 5, 6, 10, 20]), r1: rr[0], r2: rr[1]}); };

B.last = ({i, r1, r2, c1, c2}, fig) => {
  const i1 = i * r2 / (r1 + r2), i2 = i - i1;
  const o = (w, warum) => ({text: T`$I_1 = ${fA(w[0])}$ ($${fCr(w[2])}$), $I_2 = ${fA(w[1])}$ ($${fCr(w[3])}$)`, wert: w, warum});
  const w4 = (a, b) => [a, b, a / c1, b / c2];
  const gleich = Math.abs(r1 * c1 - r2 * c2) < 1e-12;
  return sc('parallel', {
    frage: fig ? T`Wie teilt sich ein Laststrom von $${fA(i)}$ auf, und mit welcher C-Rate wird jede Zelle belastet?`
      : T`Parallel: Zelle 1 mit $${fAh(c1)}$ und $${fR(r1)}$, Zelle 2 mit $${fAh(c2)}$ und $${fR(r2)}$, gleiche OCV. Wie teilt sich $${fA(i)}$ auf, und mit welcher C-Rate wird jede Zelle belastet?`,
    ok: o(w4(i1, i2), 'Strom nach den Widerst\u00e4nden, C-Rate pro Zelle mit der eigenen Kapazit\u00e4t.'),
    falsch: [o(w4(i2, i1), 'Vertauscht: Der kleinere Widerstand f\u00fchrt den gr\u00f6sseren Strom.'),
      gleich ? null : o(w4(i * c1 / (c1 + c2), i * c2 / (c1 + c2)), 'Nach Kapazit\u00e4t verteilt. Der Strom teilt sich nach den Widerst\u00e4nden.'),
      o(w4(i / 2, i / 2), T`Gleich verteilt gilt nur bei gleichen $R_i$.`),
      o([i1, i2, i1 / c2, i2 / c1], 'C-Raten mit der Kapazit\u00e4t der anderen Zelle gerechnet.')],
    hinweis: T`$I_1 = I\,\frac{R_{i2}}{R_{i1} + R_{i2}}$, dann $C_j = \frac{I_j}{C_{Nj}}$. Gleicher SoC nur bei $R_{i1}C_{N1} = R_{i2}C_{N2}$.`,
    zw: T`$I_1 = ${fA(i1)}$.`,
    weg: [T`$I_1 = ${zahl(i)} \cdot \frac{${zahl(r2 * 1000)}}{${zahl((r1 + r2) * 1000)}} = ${fA(i1)}$, $I_2 = ${fA(i2)}$.`,
      T`C-Raten: $\frac{${zahl(i1)}}{${zahl(c1)}} = ${zahl(i1 / c1)}$ und $\frac{${zahl(i2)}}{${zahl(c2)}} = ${zahl(i2 / c2)}$.`,
      gleich ? T`$R_{i1}C_{N1} = R_{i2}C_{N2}$: Beide entladen gleich schnell, der SoC bleibt gleich.` : T`$R_{i1}C_{N1} \neq R_{i2}C_{N2}$: Die Zelle mit der h\u00f6heren C-Rate entl\u00e4dt schneller, danach fliessen Ausgleichsstr\u00f6me.`],
    chk: {orakel: 'last', i, r1, r2, c1, c2}, min: 2});
};
GEN.pl_last = () => {
  const c1 = pick([2, 2.5, 3, 4, 5]), c2 = pick([2, 2.5, 3, 4, 5]), rr = rPaar();
  return c1 === c2 || !rr ? null : B.last({i: pick([2, 3, 4, 5, 6, 8, 10]), r1: rr[0], r2: rr[1], c1, c2});
};

B.ausgl = ({du, r1, r2, c1, c2, k}, fig) => {
  const C1 = c1 * 3600 / k, C2 = c2 * 3600 / k, cs = C1 * C2 / (C1 + C2), cp = C1 + C2, rs = r1 + r2;
  const ia = du / rs, tau = rs * cs, q = cs * du / 3600, ev = 0.5 * cs * du * du / 3600;
  const o = (w, warum) => ({text: T`$I_{A0} = ${fA(w[0])}$, $\tau = ${fM(w[1])}$, $Q = ${fAh(w[2])}$, $E_V = ${fWh(w[3])}$`, wert: w, warum});
  const Ck = c => c * 3600 * k, csk = Ck(c1) * Ck(c2) / (Ck(c1) + Ck(c2));
  return sc('parallel', {
    frage: fig ? T`Die Zellen werden mit $\Delta U_0 = ${fV(du)}$ OCV-Unterschied zusammengeschaltet. Anfangsstrom, Zeitkonstante, ausgetauschte Ladung und Verlustenergie?`
      : T`Zwei Zellen ($${fAh(c1)}$ und $${fAh(c2)}$, $R_{i1} = ${fR(r1)}$, $R_{i2} = ${fR(r2)}$, OCV-Hub $k = ${fV(k)}$) werden mit $\Delta U_0 = ${fV(du)}$ OCV-Unterschied parallel geschaltet. Anfangsstrom, Zeitkonstante, ausgetauschte Ladung und Verlustenergie?`,
    ok: o([ia, tau / 60, q, ev], T`Zellen als Kondensatoren $C_j = \frac{C_{Nj}}{k}$ in Serie, $\tau = (R_{i1} + R_{i2})\,C_s$.`),
    falsch: [o([ia, rs * cp / 60, cp * du / 3600, 0.5 * cp * du * du / 3600], T`$C_1 + C_2$ statt $C_s$: Die beiden Kapazit\u00e4ten liegen im Ausgleichskreis in Serie.`),
      o([ia, tau / 60, q, cs * du * du / 3600], T`Ohne den Faktor $\frac12$: $E_V = \frac12 C_s\,\Delta U_0^2$.`),
      o([du / r1, r1 * cs / 60, q, ev], 'Nur ein Widerstand: Der Strom fliesst durch beide Zellen.'),
      o([ia, rs * csk / 60, csk * du / 3600, 0.5 * csk * du * du / 3600], T`$C_j = C_{Nj}\,k$ statt $\frac{C_{Nj}}{k}$.`)],
    hinweis: T`$I_{A0} = \frac{\Delta U_0}{R_{i1} + R_{i2}}$. $C_j = \frac{C_{Nj}}{k}$ in As/V, Serie $C_s = \frac{C_1C_2}{C_1 + C_2}$. $Q = C_s\Delta U_0$, $E_V = \frac12 C_s\Delta U_0^2$.`,
    zw: T`$C_1 = ${zahl(C1)}\,\mathrm F$, $C_2 = ${zahl(C2)}\,\mathrm F$, $C_s = ${zahl(cs)}\,\mathrm F$.`,
    weg: [T`$I_{A0} = \frac{${zahl(du)}}{${zahl(rs)}} = ${fA(ia)}$.`, T`$C_s = ${zahl(cs)}\,\mathrm F$, $\tau = ${zahl(rs)} \cdot ${zahl(cs)} = ${zahl(tau)}\,\mathrm s = ${fM(tau / 60)}$.`,
      T`$Q = C_s\Delta U_0 = ${zahl(cs * du)}\,\mathrm{As} = ${fAh(q)}$, $E_V = \frac12 C_s\Delta U_0^2 = ${zahl(ev * 3600)}\,\mathrm J = ${fWh(ev)}$.`],
    chk: {orakel: 'ausgl', du, r1, r2, c1, c2, k}, min: 3, pkt: 2});
};
GEN.pl_ausgl = () => { const rr = rPaar(); return rr && B.ausgl({du: pick([0.05, 0.1, 0.15, 0.2, 0.3]), r1: rr[0], r2: rr[1], c1: pick([2, 2.5, 3, 5]), c2: pick([2, 2.5, 3, 5]), k: pick([0.5, 0.6, 0.8, 1.0])}); };

// ---------- FS 7 BMS ----------
const ALPHA = 3.851e-3;
B.pt = ({typ, theta}) => {
  const r = +(typ * (1 + ALPHA * theta)).toFixed(typ === 100 ? 2 : 1), t = (r / typ - 1) / ALPHA, falschR0 = typ === 100 ? 1000 : 100;
  const o = (w, warum) => ({text: M(`\\vartheta = ${fT(w)}`), wert: w, warum});
  return sc('bms', {
    frage: T`Ein PT${typ} misst $${zahl(r, 6)}\,\Omega$. Welche Temperatur hat die Zelle? $\alpha = 3.851\cdot10^{-3}\,\mathrm{K^{-1}}$.`,
    ok: o(t, T`$R = R_0(1 + \alpha\vartheta)$ nach $\vartheta$ aufl\u00f6sen.`),
    falsch: [o((r / falschR0 - 1) / ALPHA, T`PT100 und PT1000 verwechselt: Ein PT${typ} hat $R_0 = ${typ}\,\Omega$.`), o((r / typ - 1) * ALPHA, T`Mit $\alpha$ multipliziert statt geteilt.`),
      o(r / (typ * ALPHA), T`Die 1 vergessen: $\vartheta = \frac{R/R_0 - 1}{\alpha}$.`), o((r - typ) / ALPHA, T`Durch $R_0$ teilen vergessen.`)],
    hinweis: T`$\vartheta = \frac{R/R_0 - 1}{\alpha}$ mit $R_0 = ${typ}\,\Omega$ bei $0\,^\circ\mathrm C$.`,
    zw: T`$\frac{R}{R_0} = ${zahl(r / typ, 5)}$.`,
    weg: [T`$\vartheta = \frac{${zahl(r / typ, 5)} - 1}{3.851\cdot10^{-3}} = ${fT(t)}$.`],
    chk: {orakel: 'pt', r, r0: typ}, min: 1});
};
GEN.b_pt100 = () => { const theta = rnd(-4, 16) * 5; return theta === 0 ? null : B.pt({typ: pick([100, 100, 1000]), theta}); };

B.shunt = ({rsh, i}) => {
  const u = r6(i * rsh), p = u * u / rsh;
  const o = (w, warum) => ({text: T`$I = ${fA(w[0])}$, $P = ${fW(w[1])}$`, wert: w, warum});
  return sc('bms', {
    frage: T`\u00dcber einem Shunt mit $R_{Sh} = ${fR(rsh)}$ misst das BMS $${Q(u * 1000, 'mV')}$. Welcher Strom fliesst, und welche Leistung setzt der Shunt um?`,
    ok: o([u / rsh, p], T`$I = \frac{U}{R_{Sh}}$, $P = \frac{U^2}{R_{Sh}} = UI$.`),
    falsch: [o([u * 1000 / rsh, (u * 1000) ** 2 / rsh], 'mV als V eingesetzt.'), o([u / rsh, u * rsh], T`$P = U\,R_{Sh}$ ist keine Leistung.`),
      rsh < 1e-3 ? o([u / (rsh * 1000), p / 1000], T`$\mu\Omega$ als $\mathrm{m\Omega}$ gelesen.`) : o([u / (rsh / 1000), p * 1000], T`$\mathrm{m\Omega}$ als $\mu\Omega$ gelesen.`),
      o([u * rsh, u * u * rsh], T`$I = U\,R_{Sh}$ statt $\frac{U}{R_{Sh}}$.`)],
    hinweis: T`Ohmsches Gesetz: $I = \frac{U}{R_{Sh}}$ mit $U$ in V und $R$ in $\Omega$.`,
    zw: T`$U = ${zahl(u)}\,\mathrm V$, $R_{Sh} = ${zahl(rsh)}\,\Omega$.`,
    weg: [T`$I = \frac{${zahl(u)}\,\mathrm V}{${zahl(rsh)}\,\Omega} = ${fA(u / rsh)}$.`, T`$P = U\,I = ${fW(p)}$. Der Shunt liegt im Strompfad, nicht galvanisch getrennt.`],
    chk: {orakel: 'shunt', u, rsh}, min: 1});
};
GEN.b_shunt = () => B.shunt({rsh: pick([50e-6, 100e-6, 200e-6, 500e-6, 1e-3]), i: pick([10, 20, 50, 100, 150, 200, 300])});

GEN.b_lem = () => {
  const np = 1, ns = pick([1000, 2000, 2500, 5000]), rm = pick([10, 20, 25, 50, 100]), ip = pick([50, 100, 200, 300, 400]);
  const um = r6(ip * np / ns * rm);
  const o = (w, warum) => ({text: M(`I_P = ${fA(w)}`), wert: w, warum});
  return sc('bms', {
    frage: T`Kompensationswandler (LEM): $N_P = ${np}$, $N_S = ${zahl(ns)}$, Messwiderstand $R_M = ${fR(rm)}$. Am Messwiderstand liegen $${fV(um)}$. Wie gross ist der Prim\u00e4rstrom?`,
    ok: o(um / rm * ns / np, T`$I_S = \frac{U_M}{R_M}$, $I_P = \frac{N_S}{N_P}\,I_S$.`),
    falsch: [o(um / rm * np / ns, T`Windungsverh\u00e4ltnis umgekehrt: $I_S = \frac{N_P}{N_S}I_P$.`), o(um / rm, T`Das ist $I_S$, der Sekund\u00e4rstrom.`),
      o(um * ns / np, T`$R_M$ vergessen: $I_S = \frac{U_M}{R_M}$.`)],
    hinweis: T`Flusskompensation: $N_P I_P = N_S I_S$. $I_S$ aus dem Messwiderstand.`,
    zw: T`$I_S = \frac{${zahl(um)}}{${zahl(rm)}} = ${fA(um / rm)}$.`,
    weg: [T`$I_S = ${fA(um / rm)}$, $I_P = \frac{${zahl(ns)}}{${np}} \cdot ${zahl(um / rm)} = ${fA(um / rm * ns)}$. Galvanisch getrennt.`],
    chk: {orakel: 'lem', um, rm, np, ns}, min: 1});
};

B.bal = ({u, r, dq}, fig) => {
  const i = u / r, p = u * i, t = dq / i;
  const o = (w, warum) => ({text: T`$I = ${fA(w[0])}$, $P = ${fW(w[1])}$, $t = ${fM(w[2] * 60)}$`, wert: w, warum});
  return sc('bms', {
    frage: fig ? T`Passives Balancing mit $${fR(r)}$ an $${fV(u)}$: Strom, Leistung, und wie lange dauert es, $${fAh(dq)}$ abzubauen?`
      : T`Passives Balancing: Ein Widerstand von $${fR(r)}$ liegt an einer Zelle mit $${fV(u)}$. Welcher Strom, welche Leistung, und wie lange dauert es, $${fAh(dq)}$ abzubauen?`,
    ok: o([i, p, t], T`$I = \frac{U}{R}$, $P = UI$, $t = \frac{\Delta Q}{I}$.`),
    falsch: [o([i, p, t / 60], 'Stunden als Minuten gelesen.'), o([i, u * u * r, t], T`$P = U^2R$ statt $\frac{U^2}{R}$.`),
      o([i, p, t * 3600], T`Ah durch A gibt Stunden, nicht Sekunden.`), o([r / u, r, dq * u / r], T`$I = \frac{R}{U}$ statt $\frac{U}{R}$.`)],
    hinweis: T`Ohmsches Gesetz f\u00fcr den Strom, $P = UI$, und $t = \frac{\Delta Q}{I}$ in Stunden.`,
    zw: T`$I = ${fA(i)}$.`,
    weg: [T`$I = \frac{${zahl(u)}}{${zahl(r)}} = ${fA(i)}$, $P = ${zahl(u)} \cdot ${zahl(i)} = ${fW(p)}$.`, T`$t = \frac{${zahl(dq)}\,\mathrm{Ah}}{${zahl(i)}\,\mathrm A} = ${zahl(t)}\,\mathrm h = ${fM(t * 60)}$. Die Energie wird verheizt.`],
    chk: {orakel: 'bal', u, r, dq}, min: 2});
};
GEN.b_bal = () => B.bal({u: pick([3.6, 3.7, 3.9, 4.0, 4.1]), r: pick([5, 10, 11, 20, 33, 47, 68, 100]), dq: pick([0.05, 0.1, 0.16, 0.2, 0.25, 0.5])});

B.serz = ({u, p1, p2, cn}, fig) => {
  const i1 = p1 / 100 * cn / 720, i2 = p2 / 100 * cn / 720, R = u / (i2 - i1);
  const o = (w, warum) => ({text: T`$R = ${fR(w[0])}$ parallel zur Zelle mit der ${w[1] === 'klein' ? 'kleineren' : 'gr\u00f6sseren'} Selbstentladung`, wert: w, warum});
  return sc('bms', {
    frage: fig ? 'Welcher Widerstand gleicht die unterschiedliche Selbstentladung aus, und wohin geh\u00f6rt er?'
      : T`Zwei Zellen in Serie, je $${fAh(cn)}$ und $${fV(u)}$, entladen sich mit $${zahl(p1)}\,\%$ und $${zahl(p2)}\,\%$ pro Monat selbst. Welcher Widerstand gleicht das aus, und wohin geh\u00f6rt er?`,
    ok: o([R, 'klein'], 'Der Widerstand zieht die Differenz der Selbstentladestr\u00f6me aus der Zelle, die sich langsamer entl\u00e4dt.'),
    falsch: [o([R, 'gross'], 'Falsche Zelle: Dort w\u00fcrde der Unterschied noch gr\u00f6sser.'), o([u / i2, 'klein'], T`Nur $i_{SE2}$ statt der Differenz.`),
      o([u / (i1 + i2), 'klein'], 'Summe statt Differenz.'), o([u / (i2 - i1) / 3600, 'klein'], 'Einheiten gemischt: Monat in Sekunden, Kapazit\u00e4t in Ah.')],
    hinweis: T`$i_{SE} = \frac{\Delta SoC\,C_N}{720\,\mathrm h}$ pro Zelle. $R = \frac{U}{i_{SE2} - i_{SE1}}$.`,
    zw: T`$i_{SE1} = ${zahl(i1 * 1e6)}\,\mu\mathrm A$, $i_{SE2} = ${zahl(i2 * 1e6)}\,\mu\mathrm A$.`,
    weg: [T`$i_{SE1} = ${zahl(i1 * 1e6)}\,\mu\mathrm A$, $i_{SE2} = ${zahl(i2 * 1e6)}\,\mu\mathrm A$.`, T`$R = \frac{${zahl(u)}\,\mathrm V}{${zahl((i2 - i1) * 1e6)}\,\mu\mathrm A} = ${fR(R)}$, parallel zur Zelle mit der kleineren Selbstentladung.`],
    chk: {orakel: 'serz', u, p1, p2, cn}, min: 2});
};
GEN.b_serz = () => { const p1 = pick([1, 1.5, 2]); return B.serz({u: pick([3.6, 3.7]), p1, p2: p1 + pick([0.5, 1, 1.5, 2]), cn: pick([2.5, 3, 5, 50])}); };

GEN.b_grenze = () => {
  const GR = {Laden: [0, 40], Entladen: [-10, 65]};
  const verb = pick([['Laden', pick([-15, -10, -5, -2])], ['Laden', pick([45, 50, 55])], ['Entladen', pick([-20, -15])], ['Entladen', pick([70, 75])]]);
  const erl = mischen([['Laden', pick([5, 10, 15, 20, 25, 30, 35])], ['Entladen', pick([-5, 0, 5])], ['Entladen', pick([45, 50, 55])], ['Laden', pick([2, 38])], ['Entladen', pick([20, 30])]]).slice(0, 3);
  const txt = ([a, t]) => T`${a} bei $${fT(t)}$`, gz = x => String(x).replace('-', '\u2212');
  const grund = ([a, t]) => (a === 'Laden' ? (t < 0 ? 'Unter 0 \u00b0C droht beim Laden Lithium-Plating.' : '\u00dcber 40 \u00b0C altert die Zelle beim Laden stark.') : (t < -10 ? 'Unter \u221210 \u00b0C ist der Innenwiderstand zu hoch, die Spannung bricht ein.' : '\u00dcber 65 \u00b0C: Ab etwa 60 \u00b0C zersetzt sich der Elektrolyt.'));
  return sc('bms', {frage: 'Welche Situation muss das BMS sperren?',
    ok: {text: txt(verb), warum: grund(verb) + ` ${verb[0]} nur ${gz(GR[verb[0]][0])} bis ${GR[verb[0]][1]} \u00b0C.`},
    falsch: erl.map(s => ({text: txt(s), warum: `Erlaubt: ${s[0]} ${gz(GR[s[0]][0])} bis ${GR[s[0]][1]} \u00b0C.`})),
    hinweis: 'Laden ist enger begrenzt als Entladen.', zw: 'Laden 0 bis 40 \u00b0C, Entladen \u221210 bis 65 \u00b0C.',
    weg: ['Laden 0 bis 40 \u00b0C, Entladen \u221210 bis 65 \u00b0C (FS 7).', grund(verb)], min: 1});
};

// ---------- FS 8 Thermik ----------
const LAMBDA = [['W\u00e4rmeleitpaste', 4], ['W\u00e4rmeleitpaste', 5], ['Aluminium', 220], ['Kupfer', 400], ['Kunststoff', 0.2], ['Luft', 0.026], ['Stahl V2A', 21]];
B.rth = (p, fig) => {
  let r, frage, falsch, weg, chk, hinweis;
  const o = (w, warum) => ({text: M(`R_{th} = ${zahl(w)}\\,\\mathrm{K/W}`), wert: w, warum});
  if (p.art === 'leit') {
    const l = p.lmm / 1000, a = p.acm2 * 1e-4;
    r = l / (p.lam * a);
    frage = T`Eine Schicht ${p.name} ($\lambda = ${zahl(p.lam)}\,\mathrm{W/(m\,K)}$), $${zahl(p.lmm)}\,\mathrm{mm}$ dick, Fl\u00e4che $${zahl(p.acm2)}\,\mathrm{cm^2}$. Welchen W\u00e4rmewiderstand hat sie?`;
    falsch = [o(r * 1000, 'Dicke in mm statt in m eingesetzt.'), o(r / 100, T`$\mathrm{cm^2}$ als $10^{-2}\,\mathrm{m^2}$ gerechnet, richtig ist $10^{-4}$.`),
      o(p.lam * a / l, T`Kehrwert: $R_{th} = \frac{l}{\lambda A}$.`), o(1 / (p.lam * a), 'Die Dicke vergessen.')];
    hinweis = T`W\u00e4rmeleitung: $R_{th} = \frac{l}{\lambda A}$ mit $l$ in m und $A$ in $\mathrm{m^2}$.`;
    weg = [T`$l = ${zahl(l)}\,\mathrm m$, $A = ${zahl(a)}\,\mathrm{m^2}$.`, T`$R_{th} = \frac{${zahl(l)}}{${zahl(p.lam)} \cdot ${zahl(a)}} = ${zahl(r)}\,\mathrm{K/W}$.`];
    chk = {orakel: 'rth', art: 'leit', l, lam: p.lam, a};
  } else {
    const a = p.acm2 * 1e-4;
    r = 1 / (p.alpha * a);
    frage = T`Konvektion: Eine Fl\u00e4che von $${zahl(p.acm2)}\,\mathrm{cm^2}$ gibt W\u00e4rme an ${p.medium} ab, $\alpha = ${zahl(p.alpha)}\,\mathrm{W/(m^2\,K)}$. Welcher W\u00e4rmewiderstand?`;
    falsch = [o(1 / (p.alpha * p.acm2), T`$\mathrm{cm^2}$ nicht in $\mathrm{m^2}$ umgerechnet.`), o(p.alpha * a, T`Kehrwert: $R_{th} = \frac{1}{\alpha A}$.`),
      o(r / 100, T`$\mathrm{cm^2}$ als $10^{-2}\,\mathrm{m^2}$ gerechnet, richtig ist $10^{-4}$.`)];
    hinweis = T`Konvektion: $R_{th} = \frac{1}{\alpha A}$ mit $A$ in $\mathrm{m^2}$.`;
    weg = [T`$A = ${zahl(a)}\,\mathrm{m^2}$, $R_{th} = \frac{1}{${zahl(p.alpha)} \cdot ${zahl(a)}} = ${zahl(r)}\,\mathrm{K/W}$.`];
    chk = {orakel: 'rth', art: 'konv', alpha: p.alpha, a};
  }
  return sc('thermik', {frage, ok: o(r, 'Einheiten in m und m\u00b2 umrechnen, dann die Formel.'), falsch, hinweis,
    zw: T`$1\,\mathrm{cm^2} = 10^{-4}\,\mathrm{m^2}$, $1\,\mathrm{mm} = 10^{-3}\,\mathrm m$.`, weg, chk, min: 1});
};
GEN.t_rth = () => {
  if (zufall() < 0.6) { const [name, lam] = pick(LAMBDA); return B.rth({art: 'leit', name, lam, lmm: pick([0.1, 0.2, 0.5, 1, 2, 5]), acm2: pick([1, 2, 4, 10, 25, 50, 100])}); }
  const [medium, alpha] = pick([['Luft', pick([5, 10, 20, 50, 75])], ['Wasser', pick([1000, 2000, 5000])]]);
  return B.rth({art: 'konv', medium, alpha, acm2: pick([10, 25, 50, 100, 200])});
};

B.dt = ({i, ri, rth, cth, tk}, fig) => {
  const q = i * i * ri, T1 = tk + q * rth, tau = rth * cth;
  const o = (w, warum) => ({text: T`$T = ${fT(w[0])}$, $\tau_{th} = ${fS(w[1])}$`, wert: w, warum});
  return sc('thermik', {
    frage: fig ? 'Welche Zelltemperatur stellt sich ein, und mit welcher Zeitkonstante?'
      : T`Eine Zelle mit $R_i = ${fR(ri)}$ f\u00fchrt dauernd $${fA(i)}$. W\u00e4rmewiderstand zum K\u00fchlmittel $R_{th} = ${zahl(rth)}\,\mathrm{K/W}$, K\u00fchlmittel $${fT(tk)}$, W\u00e4rmekapazit\u00e4t $C_{th} = ${zahl(cth)}\,\mathrm{J/K}$. Welche Zelltemperatur stellt sich ein, und mit welcher Zeitkonstante?`,
    ok: o([T1, tau], T`$\dot Q = I^2R_i$, $T = T_{KM} + \dot Q R_{th}$, $\tau_{th} = R_{th}C_{th}$.`),
    falsch: [o([tk + i * ri * rth, tau], T`$\dot Q = I\,R_i$ ist keine Leistung.`), o([q * rth, tau], T`Nur $\Delta T$, die K\u00fchlmitteltemperatur fehlt.`),
      o([T1, rth / cth], T`$\tau_{th} = \frac{R_{th}}{C_{th}}$ statt $R_{th}C_{th}$.`), o([T1, cth / rth], T`$\tau_{th} = \frac{C_{th}}{R_{th}}$ statt $R_{th}C_{th}$.`)],
    hinweis: 'Analogie: W\u00e4rmestrom wie Strom, Temperaturdifferenz wie Spannung.',
    zw: T`$\dot Q = ${fW(q)}$.`,
    weg: [T`$\dot Q = (${zahl(i)}\,\mathrm A)^2 \cdot ${zahl(ri)}\,\Omega = ${fW(q)}$.`, T`$T = ${zahl(tk)} + ${zahl(q)} \cdot ${zahl(rth)} = ${fT(T1)}$.`, T`$\tau_{th} = ${zahl(rth)} \cdot ${zahl(cth)} = ${zahl(tau)}\,\mathrm s$.`],
    chk: {orakel: 'dt', i, ri, rth, cth, tk}, min: 2});
};
const thermZelle = () => ({i: pick([5, 10, 15, 20, 30]), ri: pick([10, 15, 20, 30, 40]) / 1000, rth: pick([1, 1.5, 1.6, 2, 3, 5]), cth: pick([40, 50, 60, 70, 80, 100]), tk: pick([20, 25, 30])});
GEN.t_dt = () => B.dt(thermZelle());

B.dtt = ({i, ri, rth, cth, t}, fig) => {
  const q = i * i * ri, tau = rth * cth, ex = Math.exp(-t / tau), d = q * rth * (1 - ex);
  const o = (w, warum) => ({text: M(`\\Delta T = ${fK(w)}`), wert: w, warum});
  return sc('thermik', {
    frage: fig ? T`Wie stark hat sich die Zelle nach $t = ${fS(t)}$ erw\u00e4rmt?`
      : T`Eine Zelle ($R_i = ${fR(ri)}$, $R_{th} = ${zahl(rth)}\,\mathrm{K/W}$, $C_{th} = ${zahl(cth)}\,\mathrm{J/K}$) wird ab $t = 0$ mit $${fA(i)}$ belastet. Wie stark hat sie sich nach $t = ${fS(t)}$ erw\u00e4rmt?`,
    ok: o(d, T`$\Delta T(t) = \dot QR_{th}\left(1 - e^{-t/\tau_{th}}\right)$.`),
    falsch: [o(q * rth, T`Station\u00e4rer Wert, erst nach etwa $5\tau_{th}$.`), o(q * rth * ex, T`$e^{-t/\tau}$ statt $1 - e^{-t/\tau}$.`),
      o(q * t / cth, T`Adiabat gerechnet, ohne W\u00e4rmeabgabe: gilt nur f\u00fcr $t \ll \tau_{th}$.`), o(i * ri * rth * (1 - ex), T`$\dot Q = I\,R_i$ statt $I^2R_i$.`)],
    hinweis: T`Wie ein RC-Glied: $\tau_{th} = R_{th}C_{th}$, Endwert $\dot Q R_{th}$.`,
    zw: T`$\tau_{th} = ${zahl(tau)}\,\mathrm s$, Endwert $${fK(q * rth)}$.`,
    weg: [T`$\dot Q = ${fW(q)}$, $\tau_{th} = ${zahl(tau)}\,\mathrm s$.`, T`$\Delta T = ${zahl(q * rth)} \cdot \left(1 - e^{-${zahl(t)}/${zahl(tau)}}\right) = ${fK(d)}$.`],
    chk: {orakel: 'dtt', i, ri, rth, cth, t}, min: 2});
};
GEN.t_dtt = () => { const z = thermZelle(); z.t = r6(Math.round(z.rth * z.cth * pick([0.5, 1, 2, 3]))); return B.dtt(z); };

B.kuehl = ({q, dt}, fig) => {
  const c = 4.2, rho = 995, v = q / (c * 1000 * dt) / rho * 1000 * 60;
  const o = (w, warum) => ({text: M(`\\dot V = ${zahl(w)}\\,\\mathrm{l/min}`), wert: w, warum});
  return sc('thermik', {
    frage: fig ? T`Wie viel K\u00fchlwasser muss pro Minute fliessen, wenn es sich um $${fK(dt)}$ erw\u00e4rmen darf?`
      : T`Ein Modul gibt $${fW(q)}$ W\u00e4rme an K\u00fchlwasser ab ($c = 4.2\,\mathrm{kJ/(kg\,K)}$, $\rho = 995\,\mathrm{kg/m^3}$). Das Wasser darf sich um $${fK(dt)}$ erw\u00e4rmen. Welcher Volumenstrom ist n\u00f6tig?`,
    ok: o(v, T`$\dot m = \frac{\dot Q}{c\,\Delta T}$, $\dot V = \frac{\dot m}{\rho}$.`),
    falsch: [o(v / 60, 'Pro Sekunde statt pro Minute.'), o(v * 1000, 'c in kJ statt in J eingesetzt.'), o(v * dt * dt, 'Mit Delta T multipliziert statt geteilt.'),
      o(q / (1050 * dt) / 1.2 * 1000 * 60, 'Stoffwerte von Luft statt Wasser.')],
    hinweis: T`$\dot Q = \dot m\,c\,\Delta T$ mit $c$ in $\mathrm{J/(kg\,K)}$, dann $\dot V = \frac{\dot m}{\rho}$.`,
    zw: T`$\dot m = ${zahl(q / (c * 1000 * dt))}\,\mathrm{kg/s}$.`,
    weg: [T`$\dot m = \frac{${zahl(q)}}{4200 \cdot ${zahl(dt)}} = ${zahl(q / (c * 1000 * dt))}\,\mathrm{kg/s}$.`, T`$\dot V = \frac{\dot m}{\rho} = ${zahl(q / (c * 1000 * dt) / rho * 1000)}\,\mathrm{l/s} = ${zahl(v)}\,\mathrm{l/min}$.`],
    chk: {orakel: 'kuehl', q, c, dt, rho}, min: 2});
};
GEN.t_kuehl = () => B.kuehl({q: pick([500, 1000, 2000, 3000, 5000]), dt: pick([2, 3, 4, 5, 8, 10])});

// ---------- FS 9 Anbindung ----------
const WAHL = [
  {frage: 'Die Batterie (48 V) speist einen 400-V-Zwischenkreis. Wie arbeitet der DC/DC-Wandler beim Entladen?',
    ok: ['Als Boost (Hochsetzsteller)', 'Entladen heisst von der tiefen Batteriespannung auf den hohen Bus.'],
    falsch: [['Als Buck (Tiefsetzsteller)', 'Buck ist das Laden: vom hohen Bus auf die tiefe Batteriespannung.'], ['Als Gleichrichter', 'Ein Gleichrichter macht aus Wechselstrom Gleichstrom.'], ['Gar nicht, die Batterie liegt direkt am Bus', 'Die Spannungen passen nicht zusammen.']]},
  {frage: 'Aus dem 400-V-Zwischenkreis wird die 48-V-Batterie geladen. Wie arbeitet der Wandler?',
    ok: ['Als Buck (Tiefsetzsteller)', T`Laden: $V_{Batt} = D\,V_{bus}$.`],
    falsch: [['Als Boost (Hochsetzsteller)', 'Boost ist das Entladen auf den hohen Bus.'], ['Als Wechselrichter', 'Ein Wechselrichter macht aus Gleichstrom Wechselstrom.'], ['Als Shunt', 'Ein Shunt misst den Strom.']]},
  {frage: 'Welcher Wandler trennt Batterie und Bus galvanisch?',
    ok: ['Die Dual Active Bridge (DAB)', 'Zwei Vollbr\u00fccken mit Transformator dazwischen.'],
    falsch: [['Der Boost-Wandler', 'Ohne Transformator, nicht getrennt.'], ['Der Buck-Wandler', 'Ohne Transformator, nicht getrennt.'], ['Der bidirektionale Halbbr\u00fccken-Wandler ohne Transformator', 'Ohne Transformator keine galvanische Trennung.']]},
  {frage: 'Was bedeutet Vehicle-to-Grid?',
    ok: ['Das Fahrzeug speist Energie ins Netz zur\u00fcck', 'Bidirektionales Laden, das Fahrzeug wird zum Netzspeicher.'],
    falsch: [['Das Netz l\u00e4dt das Fahrzeug', 'Das ist normales Laden.'], ['Das Fahrzeug versorgt das eigene Haus', 'Das ist Vehicle-to-Home.'], ['Das Fahrzeug l\u00e4dt mit Solarstrom', 'Das ist eine Energiequelle, keine R\u00fcckspeisung.']]},
  {frage: 'Wie wird ein netzgekoppelter Batteriespeicher typischerweise angebunden?',
    ok: ['Bidirektionaler Gleichrichter plus DC/DC-Wandler', 'Netz auf Zwischenkreis, Zwischenkreis auf Batterie.'],
    falsch: [['Nur \u00fcber einen Boost-Wandler', 'Das Netz liefert Wechselstrom, es braucht einen Gleichrichter.'], ['Direkt ans Netz', 'Die Batterie liefert Gleichstrom.'], ['Nur \u00fcber einen Transformator', 'Ein Transformator wandelt keinen Gleichstrom.']]}
];
GEN.an_wahl = () => {
  const a = pick(WAHL);
  return sc('anbindung', {frage: a.frage, ok: {text: a.ok[0], warum: a.ok[1]}, falsch: a.falsch.map(([text, warum]) => ({text, warum})),
    hinweis: 'Entladen = Boost, Laden = Buck. Galvanische Trennung braucht einen Transformator.',
    zw: T`Boost $V_{bus} = \frac{V_{Batt}}{1 - D}$, Buck $V_{Batt} = D\,V_{bus}$.`, weg: [a.ok[0] + '.', a.ok[1]], min: 1});
};

GEN.an_d = () => {
  const modus = pick(['entladen', 'laden']), vb = pick([24, 48, 51.2, 96, 200, 300, 350]), vbus = pick([400, 600, 800]);
  const boost = 1 - vb / vbus, buck = vb / vbus, d = modus === 'entladen' ? boost : buck;
  const o = (w, warum) => ({text: M(`D = ${zahl(w)}`), wert: w, warum});
  return sc('anbindung', {
    frage: T`Batterie $${fV(vb)}$, Zwischenkreis $${fV(vbus)}$. Welches Tastverh\u00e4ltnis braucht der Wandler beim ${modus === 'entladen' ? 'Entladen' : 'Laden'}?`,
    ok: o(d, modus === 'entladen' ? T`Entladen = Boost: $D = 1 - \frac{V_{Batt}}{V_{bus}}$.` : T`Laden = Buck: $D = \frac{V_{Batt}}{V_{bus}}$.`),
    falsch: [o(modus === 'entladen' ? buck : boost, 'Formel des anderen Betriebs: Entladen Boost, Laden Buck.'), o(vbus / vb, 'D ist ein Tastverh\u00e4ltnis zwischen 0 und 1.'),
      modus === 'entladen' ? o(vbus / vb - 1, T`Falsch aufgel\u00f6st: Aus $V_{bus} = \frac{V_{Batt}}{1 - D}$ folgt $D = 1 - \frac{V_{Batt}}{V_{bus}}$.`) : o(vb / (vb + vbus), 'Spannungen addiert statt geteilt.')],
    hinweis: T`Boost (Entladen): $V_{bus} = \frac{V_{Batt}}{1 - D}$. Buck (Laden): $V_{Batt} = D\,V_{bus}$.`,
    zw: T`$\frac{V_{Batt}}{V_{bus}} = ${zahl(buck)}$.`,
    weg: [modus === 'entladen' ? T`Boost: $D = 1 - \frac{${zahl(vb)}}{${zahl(vbus)}} = ${zahl(boost)}$.` : T`Buck: $D = \frac{${zahl(vb)}}{${zahl(vbus)}} = ${zahl(buck)}$.`],
    chk: {orakel: 'boost', vb, vbus, modus}, min: 1});
};

// ---------- Richtig oder falsch ----------
RF.zelle = [
  [T`Beim Entladen wandern die $\mathrm{Li^+}$-Ionen durch den Elektrolyten von der negativen zur positiven Elektrode.`, true, 'Schaukelstuhl: Ionen innen von negativ nach positiv, Elektronen aussen durch den Verbraucher.'],
  ['Der Separator leitet Elektronen und h\u00e4lt die Ionen zur\u00fcck.', false, 'Umgekehrt: Er trennt die Elektroden elektronisch und l\u00e4sst die Ionen durch.'],
  ['Die negative Elektrode sitzt auf einem Kupfer-Ableiter, die positive auf Aluminium.', true, 'Kupfer negativ, Aluminium positiv.'],
  ['Im Manuskript heisst die negative Elektrode Anode, benannt nach dem Entladen.', true, 'Beim Entladen wird sie oxidiert. Die Formelsammlung sagt negativ und positiv.'],
  ['LTO als negative Elektrode bildet eine SEI und ergibt Zellen mit etwa 3.7 V.', false, 'LTO liegt bei 1.55 V gegen Li, bildet keine SEI, die Zelle hat nur 2.3 bis 2.5 V.'],
  ['LFP hat eine flache OCV-Kurve, darum ist der SoC aus der Spannung schwer zu sch\u00e4tzen.', true, 'Kleine Spannungs\u00e4nderung \u00fcber einen grossen SoC-Bereich.'],
  ['Die SEI entsteht bei der Formierung und kostet einige Prozent Kapazit\u00e4t.', true, 'Sie bindet Lithium, sch\u00fctzt danach aber den Elektrolyten.'],
  ['Silizium speichert pro Masse weniger Ladung als Graphit.', false, 'Silizium theoretisch 3579 mAh/g, Graphit 372 mAh/g. Problem ist die Ausdehnung um rund 300 %.'],
  ['Hochleistungszellen haben d\u00fcnnere Elektrodenschichten und daf\u00fcr weniger Wh/kg.', true, 'Kurze Wege geben mehr W/kg, aber mehr Ableiter und Separator pro Energie.'],
  ['Li-Ionen-Zellen verlieren durch Selbstentladung etwa 25 % pro Monat.', false, 'Li-Ion 1 bis 4 % pro Monat. 25 % gilt f\u00fcr NiMH.'],
  ['Der Elektrolyt einer Li-Ionen-Zelle ist w\u00e4ssrig.', false, 'Organische Carbonate mit Leitsalz. Wasser w\u00fcrde sich bei Zellspannungen um 4 V zersetzen.'],
  ['Der Separator schmilzt bei etwa 130 \u00b0C zu und unterbricht so den Ionenstrom.', true, 'Shutdown: Die Poren schliessen sich.']
];
RF.crate = [
  ['Eine Zelle mit 5 Ah, entladen mit 10 A, wird mit 2 C belastet.', true, T`$C = \frac{I}{C_N} = \frac{10\,\mathrm A}{5\,\mathrm{Ah}} = 2\,\mathrm{h^{-1}}$.`],
  ['Bei 0.5 C dauert eine volle Entladung 30 Minuten.', false, T`$t = \frac1C = 2\,\mathrm h$.`],
  [T`Die Energie einer Zelle rechnet man mit der Ladeschlussspannung: $E = C_N \cdot 4.2\,\mathrm V$.`, false, T`Mit der mittleren Entladespannung $\overline U$.`],
  [T`$1\,\mathrm{Wh} = 3600\,\mathrm J$.`, true, T`$1\,\mathrm W \cdot 3600\,\mathrm s$.`],
  [T`$1\,\mathrm{mAh} = 3.6\,\mathrm{As}$.`, true, T`$10^{-3}\,\mathrm A \cdot 3600\,\mathrm s$.`],
  ['Die C-Rate hat die Einheit Ah.', false, T`C-Rate in $\mathrm{h^{-1}}$. $C_N$ ist die Kapazit\u00e4t in Ah.`],
  [T`Das Volumen einer Rundzelle ist $V = \pi d^2 l$.`, false, T`$V = \frac{\pi d^2 l}{4}$ mit dem Durchmesser $d$.`],
  ['Wh/kg ist eine gravimetrische, Wh/l eine volumetrische Energiedichte.', true, 'Pro Masse und pro Volumen.'],
  ['Eine 18650-Zelle hat 18 mm Durchmesser und 65 mm L\u00e4nge.', true, 'Name aus den Massen.'],
  [T`Die spezifische Leistung ist $p_m = \frac{\overline U\,C_N\,C_{max}}{m}$.`, true, T`$I_{max} = C_{max}\,C_N$, mal $\overline U$, durch die Masse.`]
];
RF.soc = [
  ['Nach der Vorzeichenkonvention der Formelsammlung ist der Strom beim Laden negativ.', true, T`Entladen $i > 0$, Laden $i < 0$.`],
  [T`$DoD = 100\,\% - SoC$.`, true, 'Entladetiefe und Ladezustand erg\u00e4nzen sich.'],
  ['Nach 2 h Entladen mit 10 A hat eine 50-Ah-Zelle von 100 % noch 60 % SoC.', true, T`$\Delta Q = 20\,\mathrm{Ah}$, $\frac{20}{50} = 40\,\%$.`],
  ['Der SoH ist das Verh\u00e4ltnis von aktueller zu nominaler Kapazit\u00e4t, Lebensende meist bei 80 %.', true, 'Oder wenn sich der Innenwiderstand verdoppelt hat.'],
  ['Ein SoH \u00fcber 100 % ist bei einer gealterten Zelle normal.', false, T`Das zeigt fast immer einen Rechenfehler, etwa $\Delta SoC$ in Prozent eingesetzt.`],
  ['Coulomb-Z\u00e4hlen driftet, weil sich Fehler der Strommessung aufsummieren.', true, 'Darum wird es mit OCV-Messungen in Ruhe oder einem Modell korrigiert.'],
  ['Die OCV ist nur in Ruhe ein gutes Mass f\u00fcr den SoC.', true, T`Unter Last f\u00e4llt $IR_i$ ab, nach Lastende relaxiert die Spannung noch.`],
  [T`Die Kapazit\u00e4t aus einer Messung ist $C_N = \Delta Q \cdot \Delta SoC$.`, false, T`$C_N = \frac{\Delta Q}{\Delta SoC}$.`],
  ['Eine Pause im Stromprofil \u00e4ndert den SoC nicht, wenn man die Selbstentladung vernachl\u00e4ssigt.', true, 'Ohne Strom keine Ladung.'],
  [T`$\Delta SoC$ setzt man als Prozentzahl ein, also 40 statt 0.4.`, false, 'Als Bruchteil, sonst wird alles 100-mal zu gross.']
];
RF.eta = [
  [T`$P_V = I^2R_i$.`, true, 'Joulesche Verluste im Innenwiderstand.'],
  [T`Der Energiewirkungsgrad $\eta$ ist kleiner als die Coulomb-Effizienz $\eta_C$.`, true, T`$\eta_C \approx 1$, $\eta \approx 90\,\%$, weil die Ladespannung \u00fcber der Entladespannung liegt.`],
  [T`Bei maximaler Leistung $P_{max} = \frac{U_0^2}{4R_i}$ ist der Wirkungsgrad 50 %.`, true, T`Dann f\u00e4llt die H\u00e4lfte von $U_0$ an $R_i$ ab.`],
  [T`$P_{max}$ wird beim Kurzschlussstrom $\frac{U_0}{R_i}$ erreicht.`, false, T`Bei $I = \frac{U_0}{2R_i}$. Im Kurzschluss ist $u_K = 0$, also $P = 0$.`],
  ['Doppelter Strom gibt doppelte Verlustleistung.', false, T`$P_V = I^2R_i$: vierfach.`],
  ['Ein h\u00f6herer Strom senkt den Energiewirkungsgrad.', true, T`$\eta \approx \frac{OCV - IR_i}{OCV + IR_i}$ sinkt mit $I$.`],
  [T`Steigt $R_i$ durch Alterung, steigt auch $P_{max}$.`, false, T`$P_{max} = \frac{U_0^2}{4R_i}$ sinkt.`],
  [T`Eine Batterie betreibt man normalerweise nahe bei $P_{max}$.`, false, 'Dort geht die H\u00e4lfte der Energie als W\u00e4rme verloren. Man bleibt weit darunter.']
];
RF.modell = [
  [T`Bei einem Stromsprung f\u00e4llt die Spannung sofort um $IR_i$.`, true, 'Der ohmsche Anteil reagiert ohne Verz\u00f6gerung.'],
  [T`Nach etwa $5\tau$ gilt $u_K \approx OCV - I(R_i + R_1)$.`, true, T`$e^{-5} < 1\,\%$, der RC-Anteil ist voll da.`],
  [T`Nach einer Zeitkonstante $\tau$ sind 37 % des RC-Abfalls erreicht.`, false, T`63 %: $1 - e^{-1} = 0.63$.`],
  [T`$C_1 = \tau\,R_1$.`, false, T`$C_1 = \frac{\tau}{R_1}$, aus $\tau = R_1C_1$.`],
  ['Beim Laden liegt die Klemmenspannung unter der OCV.', false, T`Laden $i < 0$: $u_K = OCV - iR_i > OCV$.`],
  [T`Nach Lastende relaxiert die Spannung mit derselben Zeitkonstante $\tau$ zur OCV zur\u00fcck.`, true, T`Zuerst springt sie um $IR_i$, dann folgt der RC-Anteil.`],
  [T`$R_i$ bestimmt man aus dem sofortigen Spannungssprung geteilt durch den Stromsprung.`, true, 'Beide als Betrag.'],
  [T`Im Manuskript Kap. 1 meint $R_i$ den gesamten Widerstand bei l\u00e4ngerer Last.`, true, T`In der Formelsammlung nur den sofortigen Anteil. Das Manuskript nennt diesen $R_0$.`]
];
RF.eis = [
  ['Im Nyquist-Diagramm liegen die hohen Frequenzen links.', true, T`Links schneidet die Kurve bei $R_S$.`],
  [T`Der Durchmesser des Halbkreises ist $R_{ct}$.`, true, 'Ladungsdurchtritt an der Elektrode.'],
  [T`Der linke Schnittpunkt mit der reellen Achse ist $R_S + R_{ct}$.`, false, T`Das ist der rechte Schnittpunkt. Links liegt $R_S$.`],
  [T`Im Scheitel des Halbkreises gilt $\omega = \frac{1}{R_{ct}C_{dl}}$.`, true, 'Dort ist der Imagin\u00e4rteil am gr\u00f6ssten.'],
  [T`Die 45\u00b0-Gerade bei tiefen Frequenzen beschreibt die Diffusion.`, true, 'Warburg-Impedanz.'],
  [T`Ein CPE mit $\alpha = 1$ verh\u00e4lt sich wie ein Widerstand.`, false, T`$\alpha = 1$ Kondensator, $\alpha = 0$ Widerstand, $\alpha = 0.5$ Warburg.`],
  [T`Im Nyquist-Diagramm tr\u00e4gt man $-\mathrm{Im}\,Z$ \u00fcber $\mathrm{Re}\,Z$ auf.`, true, 'Darum liegt der kapazitive Halbkreis oben.'],
  [T`Im Scheitel gilt $f = \frac{1}{R_{ct}C_{dl}}$.`, false, T`$\omega = \frac{1}{R_{ct}C_{dl}}$, also $f = \frac{1}{2\pi R_{ct}C_{dl}}$.`]
];
RF.laden = [
  ['CC-CV: zuerst konstanter Strom bis zur Ladeschlussspannung, dann konstante Spannung.', true, 'In der CV-Phase f\u00e4llt der Strom.'],
  ['In der CV-Phase f\u00e4llt der Strom linear.', false, T`Exponentiell: $i_L = i_0\,e^{-t/\tau_{CV}}$.`],
  [T`$\tau_{CV} = \frac{R_iC_N}{k}$ mit $C_N$ in As ergibt Sekunden.`, true, T`$\Omega \cdot \mathrm{As}/\mathrm V = \mathrm s$.`],
  [T`F\u00fcr $t_{CV}$ braucht man den Zehnerlogarithmus.`, false, T`Nat\u00fcrlicher Logarithmus: $t_{CV} = \tau_{CV}\ln\frac{I}{I_{end}}$.`],
  ['Die Ladeschlussspannung liegt bei NMC um 4.2 V, bei LFP um 3.65 V.', true, 'Typische Werte aus FS 4.'],
  ['Beim Schnellladen begrenzt oberhalb von etwa 80 % SoC die CV-Phase die Leistung.', true, 'Darum l\u00e4dt man an der Schnelllades\u00e4ule meist bis 80 %.'],
  [T`Mit gr\u00f6sserem $R_i$ wird die CV-Phase k\u00fcrzer.`, false, T`$\tau_{CV}$ w\u00e4chst mit $R_i$, und die CV-Phase beginnt fr\u00fcher.`],
  [T`$k$ ist der OCV-Hub \u00fcber 100 % SoC.`, true, T`$OCV \approx U_0 + k\,SoC$.`],
  [T`Die Ladezeit am Elektrofahrzeug ist $t = \frac{\Delta SoC\,E_N}{\eta\,P}$.`, true, 'Nur solange die volle Leistung anliegt.']
];
RF.entladen = [
  ['Bei h\u00f6herem Entladestrom wird die Entladeschlussspannung fr\u00fcher erreicht.', true, T`$OCV(SoC_{end}) = U_{ES} + IR_i$ steigt mit $I$.`],
  [T`Am Entladeschluss gilt $OCV(SoC_{end}) = U_{ES} - IR_i$.`, false, T`Plus: $u_K = OCV - IR_i = U_{ES}$.`],
  ['Die nutzbare Kapazit\u00e4t sinkt mit steigendem Strom.', true, 'Der Entladeschluss kommt fr\u00fcher.'],
  ['Bei einer Last mit konstantem Widerstand steigt der Strom gegen Ende der Entladung.', false, T`$i = \frac uR$ sinkt mit der Spannung. Bei konstanter Leistung steigt er.`],
  ['Bei einer Last mit konstanter Leistung steigt der Strom gegen Ende der Entladung.', true, T`$i = \frac Pu$ und $u$ sinkt.`],
  ['Tiefentladung unter die Entladeschlussspannung kann Kupfer aus dem Ableiter l\u00f6sen.', true, 'Manuskript 7: Kupferaufl\u00f6sung.'],
  [T`$C_{nutz} = (SoC_0 - SoC_{end})\,C_N$.`, true, 'Vom Start bis zur Abschaltung.'],
  [T`Bei K\u00e4lte steigt $R_i$, darum ist bei gleichem Strom weniger Kapazit\u00e4t nutzbar.`, true, T`Gr\u00f6sserer Spannungsabfall $IR_i$.`]
];
RF.alter = [
  ['Kalendarische Alterung findet auch ohne Gebrauch statt.', true, 'Sie h\u00e4ngt von Zeit, Temperatur und SoC ab.'],
  ['Hohe Temperatur und hoher SoC beschleunigen die kalendarische Alterung.', true, 'Darum k\u00fchl und teilgeladen lagern.'],
  ['10 K mehr verdoppeln etwa die Alterungsrate.', true, 'Faustregel.'],
  ['Der Kapazit\u00e4tsverlust durch SEI-Wachstum w\u00e4chst linear mit der Zeit.', false, T`Mit $\sqrt t$: Die dickere Schicht bremst ihr eigenes Wachstum.`],
  ['Lithium-Plating tritt bei K\u00e4lte, hohem Ladestrom und hohem SoC auf.', true, 'Lithium scheidet sich metallisch ab statt einzulagern.'],
  ['Zum Lagern l\u00e4dt man voll und lagert warm.', false, 'K\u00fchl (unter 20 \u00b0C) und teilgeladen (etwa 30 bis 50 %).'],
  [T`Lebensende: $SoH \le 80\,\%$ oder $R_i$ verdoppelt.`, true, '\u00dcbliche Definition.'],
  [T`Nach Miner gilt $L = \frac1D$ mit $D = \sum\frac{n_E}{N_E}$.`, true, 'Sch\u00e4digungen addieren.'],
  ['2000 Zyklen bei 100 % DoD entsprechen etwa 4000 Zyklen bei 50 % DoD.', true, 'Faustregel F1/79.'],
  [T`Ein Zyklus $100 \to 0 \to 100\,\%$ z\u00e4hlt als zwei \u00e4quivalente Vollzyklen.`, false, T`Ein Vollzyklus: einmal die Kapazit\u00e4t umgesetzt. Zwei Zyklen $100 \to 50 \to 100\,\%$ sind auch einer.`],
  ['Kalendarische und zyklische Lebensdauer rechnet man separat, die kleinere gilt.', true, 'Was zuerst eintritt, beendet die Nutzung.']
];
RF.pack = [
  ['In Serie addieren sich die Spannungen, die Kapazit\u00e4t bleibt die einer Zelle.', true, T`$U = n_sU_Z$, $C = C_{N,Z}$.`],
  ['Zwei Zellen parallel haben den doppelten Innenwiderstand.', false, T`Parallel halbiert er sich: $\frac{R_i}{n}$.`],
  [T`F\u00fcr $n_s$s$n_p$p gilt $R = \frac{n_sR_i}{n_p}$.`, true, 'Serie multipliziert, Parallel teilt.'],
  ['Bei gleicher Zellzahl h\u00e4ngen die Verluste nicht von der Verschaltung ab.', true, T`$P_V = \frac{P^2R_i}{N\,U_Z^2}$.`],
  ['In Serie bestimmt die schw\u00e4chste Zelle die nutzbare Kapazit\u00e4t.', true, 'Sie erreicht zuerst die Lade- oder Entladeschlussspannung.'],
  [T`$n_p$ rundet man ab, damit der Pack nicht zu gross wird.`, false, 'Immer aufrunden, sonst reichen Energie oder Strom nicht.'],
  ['Schutzkleinspannung heisst unter 60 V DC.', true, 'Dar\u00fcber braucht es Ber\u00fchrungsschutz.'],
  [T`F\u00fcr die Auslegung gilt $W_N = W_{nutz}\cdot DoD\cdot\eta\cdot SoH_{EoL}$.`, false, T`Teilen: $W_N = \frac{W_{nutz}}{DoD\,\eta\,SoH_{EoL}}$.`]
];
RF.parallel = [
  [T`Bei zwei parallelen Zellen tr\u00e4gt die mit dem kleineren $R_i$ den gr\u00f6sseren Strom.`, true, 'Stromteiler.'],
  [T`Unter Last bleibt der SoC gleich, genau wenn $R_{i1}C_{N1} = R_{i2}C_{N2}$.`, true, 'Dann sind beide C-Raten gleich.'],
  [T`Beim Ausgleich zweier Zellen ist $\tau = (R_{i1} + R_{i2})(C_1 + C_2)$.`, false, T`Die Kapazit\u00e4ten liegen in Serie: $C_s = \frac{C_1C_2}{C_1 + C_2}$.`],
  [T`Eine Zelle wirkt im Ausgleich wie ein Kondensator $C_j = \frac{C_{Nj}}{k}$.`, true, 'In As/V, also Farad.'],
  [T`Der Ausgleichsstrom zu Beginn ist $\frac{\Delta U_0}{R_{i1} + R_{i2}}$.`, true, 'Beide Widerst\u00e4nde liegen im Kreis.'],
  ['Beim Ausgleich geht keine Energie verloren.', false, T`$E_V = \frac12 C_s\,\Delta U_0^2$ wird in den Widerst\u00e4nden zu W\u00e4rme.`],
  ['Parallel geschaltete Zellen haben immer dieselbe Klemmenspannung.', true, 'Sie liegen an denselben Knoten.'],
  ['Der Ausgleichsstrom fliesst von der Zelle mit der h\u00f6heren OCV zu der mit der tieferen.', true, 'Bis die OCV gleich ist.']
];
RF.bms = [
  ['Das BMS misst Spannung, Strom und Temperatur.', true, 'Dazu sch\u00fctzt, sch\u00e4tzt, balanciert und kommuniziert es.'],
  ['Laden ist von \u221210 bis 65 \u00b0C erlaubt.', false, 'Laden 0 bis 40 \u00b0C. Entladen \u221210 bis 65 \u00b0C.'],
  ['Passives Balancing verheizt Energie in einem Widerstand.', true, 'Aktives Balancing l\u00e4dt um.'],
  ['Aktives Balancing verheizt die \u00dcberschussenergie schneller.', false, 'Aktiv wird Ladung umgeladen, nicht verheizt.'],
  ['Ein Kompensationswandler (LEM) misst galvanisch getrennt.', true, '\u00dcber den Magnetkreis.'],
  ['Ein Shunt misst galvanisch getrennt.', false, 'Der Shunt liegt direkt im Strompfad.'],
  ['Ein PT100 hat bei 0 \u00b0C genau 100 \u03a9.', true, T`$R_0 = 100\,\Omega$.`],
  ['Den Widerstand gegen ungleiche Selbstentladung schaltet man parallel zur Zelle mit der gr\u00f6sseren Selbstentladung.', false, 'Zur Zelle mit der kleineren, damit sie gleich schnell entl\u00e4dt wie die andere.'],
  ['Im Fahrzeug messen Slaves Spannung und Temperatur und balancieren, der Master sch\u00e4tzt den Zustand.', true, 'Verteiltes BMS.'],
  ['F\u00fcr die Selbstentladung rechnet man einen Monat mit 720 h.', true, '30 Tage mal 24 h.']
];
RF.thermik = [
  ['Thermische Widerst\u00e4nde in Serie addiert man.', true, 'Wie elektrische Widerst\u00e4nde.'],
  [T`$R_{th} = \frac{\lambda A}{l}$.`, false, T`$R_{th} = \frac{l}{\lambda A}$: dicker heisst schlechter.`],
  [T`Konvektion: $R_{th} = \frac{1}{\alpha A}$.`, true, 'W\u00e4rme\u00fcbergang an ein Fluid.'],
  [T`$\tau_{th} = R_{th}C_{th}$.`, true, 'Wie beim RC-Glied.'],
  ['Wasser k\u00fchlt besser als Luft, weil W\u00e4rme\u00fcbergang und W\u00e4rmekapazit\u00e4t viel gr\u00f6sser sind.', true, T`Wasser $\alpha$ bis $1.5\cdot10^4$, Luft 20 bis 75 $\mathrm{W/(m^2\,K)}$.`],
  ['Ein Luftspalt leitet W\u00e4rme besser als W\u00e4rmeleitpaste.', false, T`Luft $\lambda = 0.026$, Paste 4 bis 50 $\mathrm{W/(m\,K)}$.`],
  ['Von Zelle zu Zelle soll der Temperaturunterschied unter 5 K bleiben.', true, 'Sonst altern die Zellen ungleich.'],
  ['Thermisches Durchgehen beginnt mit der Zersetzung der SEI ab etwa 90 bis 120 \u00b0C.', true, 'Danach Separator, dann die Kathode.'],
  ['LFP kann thermisch nicht durchgehen.', false, 'Deutlich geringeres Risiko, aber nicht null.'],
  [T`Analogie: $\Delta T$ entspricht dem Strom, $\dot Q$ der Spannung.`, false, T`$\Delta T$ wie Spannung, $\dot Q$ wie Strom.`]
];
RF.anbindung = [
  ['Beim Entladen auf einen h\u00f6heren Bus arbeitet der Wandler als Boost.', true, 'Hochsetzsteller.'],
  [T`Laden \u00fcber Buck: $V_{Batt} = D\,V_{bus}$.`, true, 'Tiefsetzsteller.'],
  [T`Boost: $D = \frac{V_{Batt}}{V_{bus}}$.`, false, T`$D = 1 - \frac{V_{Batt}}{V_{bus}}$.`],
  ['Die DAB trennt Batterie und Bus galvanisch.', true, 'Transformator zwischen zwei Vollbr\u00fccken.'],
  ['Vehicle-to-Grid: Das Fahrzeug speist ins Netz zur\u00fcck.', true, 'Bidirektionales Laden.'],
  ['Je gr\u00f6sser der Abstand zwischen Bus- und Batteriespannung, desto kleiner ist D beim Boost.', false, T`$D = 1 - \frac{V_{Batt}}{V_{bus}}$ geht gegen 1.`],
  ['Ein bidirektionaler DC/DC-Wandler kann laden und entladen.', true, 'Darum braucht der Speicher nur einen Wandler.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
const textSc = (thema, frage, ok, falsch, hinweis, zw, weg) => sc(thema, {frage, ok: {text: ok[0], warum: ok[1]},
  falsch: falsch.map(([text, warum]) => ({text, warum})), hinweis, zw, weg, min: 1});
const setFrage = (p, frage) => { if (p) p.frage = frage; return p; };

GEN.k_zelle = () => {
  const z = zelleZufall(), i = r6(z.cn * pick([0.2, 0.5, 2]));
  const p3 = setFrage(B.crate({cn: z.cn, i}), T`Die Zelle wird mit konstant $${fA(i)}$ entladen. Welche C-Rate ist das, und wie lange dauert die Entladung im Idealfall?`);
  const p4 = setFrage(B.einheit({art: 'wh_j', v: r6(z.cn * z.u), kilo: true}), T`Die Zelle speichert $${fWh(z.cn * z.u)}$. Wie viel sind das in kJ?`);
  return kette('crate', `Datenblatt ${z.typ}`, zelleText(z) + T` Maximal $${fCr(z.cmax)}$ Dauerstrom.`, [B.energie(z, true), B.pm(z, true), p3, p4]);
};

GEN.k_profil = () => {
  const cn = pick([2.5, 3, 5, 10]), ri = (cn < 10 ? pick([20, 30, 40, 50]) : pick([10, 15])) / 1000, u0 = pick([3.2, 3.3, 3.4]), k = pick([0.7, 0.8, 0.9]);
  const i = r6(cn * pick([1, 2])), tmin = pick([10, 15, 20, 30, 40]), soc = r6(1 - i * tmin / 60 / cn);
  if (soc < 0.1) return null;
  const ocv = r6(u0 + k * soc), il = r6(cn * pick([0.5, 1]));
  const p3 = setFrage(B.eta({ocv, i, ri, cn}, true), T`Bei $SoC = ${pc(soc)}$ ist $OCV = ${fV(ocv)}$. Die Zelle wird dort mit $${fA(i)}$ geladen und mit demselben Strom wieder entladen. Welche Verlustleistung und welcher Energiewirkungsgrad folgen?`);
  return kette('soc', 'Zelle im Betrieb', T`Zelle $C_N = ${fAh(cn)}$, $R_i = ${fR(ri)}$, ${ocvModell({u0, k})}, voll geladen. Sie wird $${zahl(tmin)}\,\mathrm{min}$ lang mit $${fA(i)}$ entladen.`,
    [B.soc1({cn, s0: 1, i, tmin}, true), B.uk({u0, k, soc, i, ri}, true), p3, B.uk({u0, k, soc, i: -il, ri}, true)]);
};

GEN.k_puls = () => {
  const ocv = pick([3.6, 3.65, 3.7, 3.75]), i = pick([5, 10, 20]), ri = pick([10, 15, 20, 25, 30]) / 1000, r1 = pick([10, 15, 20, 30, 40]) / 1000, c1 = pick([500, 1000, 1500, 2000]);
  const tau = r6(r1 * c1), du0 = r6(i * ri), dus = r6(i * (ri + r1));
  const i2 = pick([5, 10, 15, 20, 30]), t2 = r6(tau * pick([0.5, 1, 2]));
  const p4 = textSc('modell', 'Nach 10 Minuten wird die Last abgeschaltet. Wie verl\u00e4uft die Spannung?',
    [T`Sie springt sofort um $IR_i$ nach oben und n\u00e4hert sich dann mit $\tau = R_1C_1$ der OCV`, T`Erst verschwindet der ohmsche Anteil, dann entl\u00e4dt sich $C_1$ \u00fcber $R_1$.`],
    [['Sie bleibt auf dem letzten Wert stehen', T`Ohne Strom f\u00e4llt an $R_i$ nichts mehr ab, die Spannung steigt.`],
      ['Sie springt sofort ganz auf die OCV', T`Nur der Anteil $IR_i$ springt. Der RC-Anteil klingt mit $\tau$ ab.`],
      ['Sie steigt linear bis zur OCV', T`Exponentiell mit $\tau$, nicht linear.`]],
    'Was passiert mit den beiden Spannungsabf\u00e4llen, wenn der Strom null wird?', T`$IR_i$ ist sofort weg, $u_{C_1}$ entl\u00e4dt sich \u00fcber $R_1$.`,
    [T`$IR_i$ verschwindet mit dem Strom sofort.`, T`$C_1$ entl\u00e4dt sich \u00fcber $R_1$: Relaxation mit $\tau = R_1C_1$, nach etwa $5\tau$ ist die OCV erreicht.`]);
  return kette('modell', 'Pulstest und RC-Modell',
    T`Pulstest aus der Ruhe bei $OCV = ${fV(ocv)}$: Ab $t = 0$ fliessen $${fA(i)}$ Entladestrom. Die Spannung springt sofort auf $${fV(ocv - du0)}$ und l\u00e4uft dann exponentiell gegen $${fV(ocv - dus)}$. 63 % des langsamen Abfalls sind nach $${fS(tau)}$ erreicht.`,
    [B.ri({i1: 0, i2: i, u1: ocv, ri}, true), B.rcpar({i, ri, r1, c1}, true), B.rc({ocv, i: i2, ri, r1, c1, t: t2}, true), p4]);
};

GEN.k_eis = () => {
  const rs = pick([5, 8, 10, 12, 15, 20]), rct = pick([8, 10, 12, 15, 18, 20, 25, 30]), f = pick([1, 2, 5, 10, 20, 50]);
  const q = kette('eis', 'Impedanzspektrum', T`Impedanzspektrum einer Zelle: Die Kurve schneidet die reelle Achse links bei $${Q(rs, 'mOhm')}$, der Halbkreis endet bei $${Q(rs + rct, 'mOhm')}$, sein Scheitel liegt bei $${Q(f, 'Hz')}$. Danach folgt eine Gerade unter $45^\circ$.`,
    [B.nyq({rs, rct}, true), B.eis({rs, rct, f}, true), B.cpe({phi: pick([27, 36, 45, 54, 63, 72, 81])})]);
  if (!q) return null;
  q.teile[2].frage = q.teile[2].frage.replace('Ein Konstantphasenelement', 'Der Halbkreis ist in Wirklichkeit gestaucht. Ein Konstantphasenelement');
  q.svg = nyquistSvg(rs, rs + rct);
  return q;
};

B.ccv = ({cn, ri, k, ende, s1, s2}) => {
  const i = cn, tcc = r6(s2 - s1) * cn / i * 60, tau = ri * cn * 3600 / k, tcv = tau * Math.log(1 / ende) / 60;
  const o = (w, warum) => ({text: M(`t = ${fM(w)}`), wert: w, warum});
  return sc('laden', {frage: 'Wie lange dauert die ganze Ladung?',
    ok: o(tcc + tcv, 'CC-Zeit plus CV-Zeit.'),
    falsch: [o(tcc, T`Nur die CC-Phase. Die CV-Phase dauert noch $\tau_{CV}\ln\frac{I}{I_{end}}$.`), o(tcc + tau / 60, T`Nur eine Zeitkonstante f\u00fcr die CV-Phase.`),
      o(tcc + 5 * tau / 60, T`$5\tau$ statt $\tau\ln\frac{I}{I_{end}}$.`), o(tcc + tau * Math.log10(1 / ende) / 60, 'Zehnerlogarithmus statt nat\u00fcrlichem.')],
    hinweis: 'Die beiden Phasen laufen nacheinander: Zeiten addieren.', zw: T`$t_{CC} = ${fM(tcc)}$, $t_{CV} = ${fM(tcv)}$.`,
    weg: [T`$t = t_{CC} + t_{CV} = ${zahl(tcc)} + ${zahl(tcv)} = ${fM(tcc + tcv)}$.`],
    chk: {orakel: 'ccv', s1, s2, cn, i, ri, k, ende}, min: 1});
};
GEN.k_ccv = () => {
  const z = cvZelle(), k = pick([0.5, 0.6, 0.7, 0.8]), ende = pick([0.05, 0.1]), [s1, s2] = pick([[0.1, 0.8], [0.2, 0.8], [0.2, 0.85], [0, 0.8], [0.3, 0.9]]);
  const p4 = textSc('laden', T`Durch Alterung verdoppelt sich $R_i$. Was \u00e4ndert sich beim Laden mit 1 C?`,
    [T`Die CV-Phase beginnt fr\u00fcher und dauert l\u00e4nger, weil $\tau_{CV}$ doppelt so gross ist`, T`$u_K = OCV + IR_i$ erreicht die Ladeschlussspannung fr\u00fcher, und $\tau_{CV} = \frac{R_iC_N}{k}$ w\u00e4chst.`],
    [[T`Nichts, $R_i$ wirkt nur beim Entladen`, T`Beim Laden hebt $IR_i$ die Klemmenspannung.`],
      [T`Die CV-Phase wird k\u00fcrzer, weil der Strom schneller f\u00e4llt`, T`$\tau_{CV}$ w\u00e4chst mit $R_i$, der Strom f\u00e4llt langsamer.`],
      ['Nur die CC-Phase wird l\u00e4nger', 'Die CC-Phase endet fr\u00fcher, die CV-Phase wird l\u00e4nger.']],
    T`Wann endet die CC-Phase? Und wovon h\u00e4ngt $\tau_{CV}$ ab?`, T`$u_K = OCV + IR_i$, $\tau_{CV} = \frac{R_iC_N}{k}$.`,
    [T`Gr\u00f6sseres $R_i$: Die Klemmenspannung erreicht die Ladeschlussspannung bei kleinerem SoC.`, T`$\tau_{CV}$ verdoppelt sich, die CV-Phase dauert doppelt so lange.`]);
  return kette('laden', 'Ladung CC-CV', T`Zelle $C_N = ${fAh(z.cn)}$, $R_i = ${fR(z.ri)}$, OCV-Hub $k = ${fV(k)}$. Geladen wird mit 1 C ab $SoC = ${pc(s1)}$. Bei $${pc(s2)}$ ist die Ladeschlussspannung erreicht, dann CV bis $${fCr(ende)}$.`,
    [B.cc({cn: z.cn, i: z.cn, s1, s2}, true), B.cv({cn: z.cn, ri: z.ri, k, ende}, true), B.ccv({cn: z.cn, ri: z.ri, k, ende, s1, s2}), p4]);
};

GEN.k_entl = () => {
  const z = entlZelle(), i = pick([5, 10, 15, 20]), nutz = pick([0.7, 0.75, 0.8, 0.85, 0.9]);
  const p4 = textSc('entladen', 'Bei K\u00e4lte steigt der Innenwiderstand. Was folgt bei gleichem Strom?',
    ['Die Abschaltung kommt bei h\u00f6herem SoC, es ist weniger Kapazit\u00e4t nutzbar', T`$OCV(SoC_{end}) = U_{ES} + IR_i$ steigt mit $R_i$.`],
    [['Es ist mehr Kapazit\u00e4t nutzbar', T`Der gr\u00f6ssere Spannungsabfall $IR_i$ f\u00fchrt fr\u00fcher zur Abschaltung.`],
      ['Nichts, die nutzbare Kapazit\u00e4t h\u00e4ngt nur vom Strom ab', T`Sie h\u00e4ngt vom Spannungsabfall $IR_i$ ab, also auch von $R_i$.`],
      ['Die Entladeschlussspannung sinkt automatisch', T`$U_{ES}$ ist eine feste Grenze des BMS.`]],
    T`Wie h\u00e4ngt $SoC_{end}$ von $R_i$ ab?`, T`$SoC_{end} = \frac{U_{ES} + IR_i - U_0}{k}$.`,
    [T`Gr\u00f6sseres $R_i$ gibt gr\u00f6sseres $SoC_{end}$, also weniger nutzbare Kapazit\u00e4t.`]);
  return kette('entladen', 'Entladeschluss', T`Zelle mit ${ocvModell(z)}, $R_i = ${fR(z.ri)}$, Entladeschluss $U_{ES} = ${fV(z.ues)}$, voll geladen.`,
    [B.ocvend({ues: z.ues, i, ri: z.ri}, true), B.nutz(Object.assign({}, z, {i}), true), B.imax(Object.assign({}, z, {nutz}), true), p4]);
};

GEN.k_leben = () => {
  const h1 = pick([0.6, 0.7, 0.8]), N1 = pick([3000, 4000, 5000, 6000]), n2 = pick([2, 3, 4]), h2 = pick([0.1, 0.15, 0.2]), N2 = pick([30000, 50000, 80000]);
  const rate = pick([0.1, 0.15, 0.2, 0.25, 0.3]), tref = 25, temp = pick([25, 30, 35]), soh = 0.8;
  const lz = 1 / (1 / N1 + n2 / N2) / 365, lk = (1 - soh) * 100 / (rate * 2 ** ((temp - tref) / 10)) / 12;
  if (Math.abs(lz - lk) / Math.min(lz, lk) < 0.2) return null;
  const zyk = lz < lk, j = x => zahl(x, 2);
  const p4 = textSc('alter', 'Welche Lebensdauer gilt f\u00fcr den Speicher?',
    [zyk ? `Zyklisch begrenzt, nach etwa ${j(lz)} Jahren` : `Kalendarisch begrenzt, nach etwa ${j(lk)} Jahren`, 'Was zuerst eintritt, beendet die Nutzung: das kleinere L.'],
    [[zyk ? `Kalendarisch begrenzt, nach etwa ${j(lk)} Jahren` : `Zyklisch begrenzt, nach etwa ${j(lz)} Jahren`, 'Das ist die l\u00e4ngere der beiden Lebensdauern.'],
      [`Die Summe, etwa ${j(lz + lk)} Jahre`, 'Lebensdauern addiert man nicht.'],
      [`Der Mittelwert, etwa ${j((lz + lk) / 2)} Jahre`, 'Es gilt die k\u00fcrzere, nicht der Mittelwert.']],
    'Zwei Mechanismen, zwei Lebensdauern. Welche ist zuerst ersch\u00f6pft?', `Zyklisch ${j(lz)} Jahre, kalendarisch ${j(lk)} Jahre.`,
    [`Zyklisch ${j(lz)} Jahre, kalendarisch ${j(lk)} Jahre: Es gilt die kleinere.`]);
  return kette('alter', 'Lebensdauer Heimspeicher',
    T`Heimspeicher, pro Tag ein Zyklus mit $${pc(h1)}$ Hub (W\u00f6hlerkurve $N_E = ${zahl(N1)}$) und ${n2} Zyklen mit je $${pc(h2)}$ Hub ($N_E = ${zahl(N2)}$). Kalendarisch bei $25\,^\circ\mathrm C$: $${zahl(rate)}\,\%$ pro Monat, der Speicher steht bei $${fT(temp)}$. Lebensende bei $SoH = 80\,\%$, $+10\,\mathrm K$ doppelte Rate.`,
    [B.vz({n1: 1, h1, n2, h2}, true), B.miner({n1: 1, N1, n2, N2}, true), B.kal({rate, tref, temp, soh}, true), p4]);
};

GEN.k_pack = () => {
  const [u, uz] = pick([[36, 3.6], [48, 3.6], [48, 3.7]]), cz = pick([2.5, 3, 3.5]), riz = pick([30, 40, 50]) / 1000;
  const ns = Math.round(u / uz), npZiel = rnd(3, 6), e = +(npZiel * ns * uz * cz / 1000 * pick([0.8, 0.9, 0.95])).toPrecision(2);
  const izmax = r6(cz * pick([2, 3])), imax = +(izmax * (npZiel + pick([-1.5, -0.5, 0.5, 1.5]))).toPrecision(2);
  const npE = Math.ceil(e * 1000 / (ns * uz * cz) - 1e-9), npI = Math.ceil(imax / izmax - 1e-9), np = Math.max(npE, npI);
  const p = pick([250, 400, 500, 750]), ip = p / (ns * uz);
  const p4 = setFrage(B.crate({cn: np * cz, i: ip}), T`Der Pack gibt dauernd $${fW(p)}$ ab. Welche C-Rate ist das, und wie lange reicht die Ladung im Idealfall?`);
  return kette('pack', 'Akku auslegen', T`E-Bike-Akku: $${fV(u)}$, mindestens $${fWh(e * 1000)}$, Spitzenstrom $${fA(imax)}$. Zellen: $${fV(uz)}$, $${fAh(cz)}$, $R_i = ${fR(riz)}$, h\u00f6chstens $${fA(izmax)}$ pro Zelle.`,
    [B.ausl({u, uz, e, cz, imax, izmax}, true), B.ser({ns, np, uz, cz, riz}, true), B.pvpack({p, ri: riz, ns, np, uz}, true), p4]);
};

GEN.k_par = () => {
  const c1 = pick([2, 2.5, 3, 4, 5]), c2 = pick([2, 2.5, 3, 4, 5]), rr = rPaar();
  if (c1 === c2 || !rr) return null;
  const [r1, r2] = rr, i = pick([2, 3, 4, 5, 6, 8, 10]), k = pick([0.5, 0.6, 0.8, 1.0]);
  const p3 = textSc('parallel', 'Unter welcher Bedingung w\u00fcrden beide Zellen unter Last gleich schnell entladen?',
    [T`$R_{i1}C_{N1} = R_{i2}C_{N2}$`, 'Dann sind beide C-Raten gleich, der SoC bleibt gleich.'],
    [[T`$R_{i1} = R_{i2}$`, 'Gleiche Str\u00f6me reichen nicht, wenn die Kapazit\u00e4ten verschieden sind.'], [T`$C_{N1} = C_{N2}$`, 'Gleiche Kapazit\u00e4t reicht nicht, wenn die Str\u00f6me verschieden sind.'],
      [T`$R_{i1}C_{N2} = R_{i2}C_{N1}$`, 'Vertauscht: Die Zelle mit der gr\u00f6sseren Kapazit\u00e4t darf den kleineren Widerstand haben.']],
    T`C-Rate $\frac{I_j}{C_{Nj}}$ mit $I_1 = I\,\frac{R_{i2}}{R_{i1} + R_{i2}}$ f\u00fcr beide Zellen gleichsetzen.`, T`$\frac{R_{i2}}{C_{N1}} = \frac{R_{i1}}{C_{N2}}$.`,
    [T`$\frac{I_1}{C_{N1}} = \frac{I_2}{C_{N2}}$ heisst $\frac{R_{i2}}{C_{N1}} = \frac{R_{i1}}{C_{N2}}$, also $R_{i1}C_{N1} = R_{i2}C_{N2}$.`]);
  return kette('parallel', 'Zwei Zellen parallel', T`Zelle 1: $${fAh(c1)}$, $R_{i1} = ${fR(r1)}$. Zelle 2: $${fAh(c2)}$, $R_{i2} = ${fR(r2)}$. OCV-Hub $k = ${fV(k)}$.`,
    [B.last({i, r1, r2, c1, c2}, true), B.ausgl({du: pick([0.05, 0.1, 0.15, 0.2]), r1, r2, c1, c2, k}, true), p3]);
};

GEN.k_bms = () => {
  const cn = pick([2.5, 3, 5]), u = pick([3.6, 3.7]), p1 = pick([1, 1.5, 2]), p2 = p1 + pick([0.5, 1, 1.5]), theta = rnd(2, 12) * 5;
  return kette('bms', 'BMS eines Moduls', T`Modul aus Zellen mit $${fAh(cn)}$ und $${fV(u)}$. Zwei Zellen entladen sich mit $${zahl(p1)}\,\%$ und $${zahl(p2)}\,\%$ pro Monat selbst.`,
    [B.pt({typ: pick([100, 1000]), theta}), B.shunt({rsh: pick([100e-6, 200e-6, 500e-6]), i: pick([20, 50, 100, 150])}),
      B.bal({u, r: pick([10, 20, 33, 47]), dq: pick([0.05, 0.1, 0.2])}, true), B.serz({u, p1, p2, cn}, true)]);
};

GEN.k_thermik = () => {
  const i = pick([10, 15, 20]), ri = pick([15, 20, 25, 30]) / 1000, cth = pick([60, 70, 80]), tk = pick([20, 25]);
  const lam = pick([3, 4, 5]), lmm = pick([0.1, 0.2, 0.3, 0.5]), acm2 = pick([2, 4, 5, 10]), rp = lmm / 1000 / (lam * acm2 * 1e-4);
  const rrest = pick([1, 1.2, 1.5]), rth = +(rp + rrest).toPrecision(3), tau = rth * cth, t = Math.round(tau * pick([0.5, 1, 2])), nz = pick([50, 100, 200]), dt = pick([2, 3, 5]);
  const q = i * i * ri;
  return kette('thermik', 'Zelle im gek\u00fchlten Modul',
    T`Zelle im Modul: Dauerstrom $${fA(i)}$, $R_i = ${fR(ri)}$, $C_{th} = ${zahl(cth)}\,\mathrm{J/K}$. W\u00e4rmepfad: W\u00e4rmeleitpaste ($\lambda = ${zahl(lam)}\,\mathrm{W/(m\,K)}$, $${zahl(lmm)}\,\mathrm{mm}$, $${zahl(acm2)}\,\mathrm{cm^2}$) zur K\u00fchlplatte, der \u00fcbrige Pfad hat $${zahl(rrest)}\,\mathrm{K/W}$ in Serie. K\u00fchlmittel $${fT(tk)}$.`,
    [B.rth({art: 'leit', name: 'W\u00e4rmeleitpaste', lam, lmm, acm2}, true),
      setFrage(B.dt({i, ri, rth, cth, tk}, true), T`Mit dem \u00fcbrigen Pfad ist $R_{th,ges} = ${zahl(rth)}\,\mathrm{K/W}$. Welche Zelltemperatur stellt sich ein, und mit welcher Zeitkonstante?`),
      setFrage(B.dtt({i, ri, rth, cth, t}, true), T`Die Zelle startet bei K\u00fchlmitteltemperatur. Wie stark hat sie sich nach $t = ${fS(t)}$ erw\u00e4rmt?`),
      setFrage(B.kuehl({q: nz * q, dt}, true), T`Das Modul hat ${nz} solche Zellen. Wie viel K\u00fchlwasser ($c = 4.2\,\mathrm{kJ/(kg\,K)}$, $\rho = 995\,\mathrm{kg/m^3}$) muss pro Minute fliessen, wenn es sich um $${fK(dt)}$ erw\u00e4rmen darf?`)]);
};

// =====================================================================
// ---------- Teil Energiespeicher: Skript Kap. 1 bis 11 (Formelsammlung Teil Energiespeicher) ----------
// =====================================================================
const F_AH = 26.8, F_C = 96485, R_G = 8.314, G_E = 9.81;
const fMWh = w => (w >= 1000 ? Q(w / 1000, 'GWh') : Q(w, 'MWh'));
const fkWh = w => Q(w, 'kWh');
const fJ = j => (Math.abs(j) >= 1e9 ? Q(j / 1e9, 'GJ') : Math.abs(j) >= 1e6 ? Q(j / 1e6, 'MJ') : Math.abs(j) >= 1e3 ? Q(j / 1e3, 'kJ') : Q(j, 'J'));
const fg = m => (m >= 1000 ? Q(m / 1000, 'kg') : Q(m, 'g'));
const fCHF = x => Q(x, 'CHF');
const lg = Math.log10;

// ---------- Kap. 1 Kenngroessen ----------
GEN.ad_ip = () => {
  const [u0, ri, p] = pick([[48, pick([30, 40, 50, 60]) / 1000, pick([1500, 2000, 3000])], [51.2, pick([15, 20, 25]) / 1000, pick([3000, 4000, 5000])],
    [pick([3.6, 3.7]), pick([20, 30, 40]) / 1000, pick([5, 8, 10, 15])], [12.8, pick([10, 15, 20]) / 1000, pick([200, 300, 500])]]);
  const d = u0 * u0 - 4 * ri * p;
  if (d <= 0) return null;
  const i = (u0 - Math.sqrt(d)) / (2 * ri), i2 = (u0 + Math.sqrt(d)) / (2 * ri), pv = ri * i * i;
  const o = (w, warum) => ({text: T`$I = ${fA(w[0])}$, $P_V = ${fW(w[1])}$`, wert: w, warum});
  return sc('a_kenn', {
    frage: T`Ein Speicher mit $U_0 = ${fV(u0)}$ und $R_i = ${fR(ri)}$ soll konstant $P = ${fW(p)}$ abgeben. Welcher Strom fliesst, und wie gross sind die Verluste?`,
    ok: o([i, pv], T`Kleinere L\u00f6sung von $R_iI^2 - U_0I + P = 0$.`),
    falsch: [o([i2, ri * i2 * i2], T`Gr\u00f6ssere L\u00f6sung: Dort w\u00e4re $\eta < 50\,\%$, physikalisch nicht der Betriebspunkt.`),
      o([p / u0, ri * (p / u0) ** 2], T`$I = \frac{P}{U_0}$ vergisst, dass die Klemmenspannung unter Last sinkt. Nur eine N\u00e4herung.`),
      o([i, ri * i], T`$P_V = R_iI^2$, nicht $R_iI$.`)],
    hinweis: T`$P = U\cdot I = (U_0 - R_iI)\,I$ nach $I$ aufl\u00f6sen: quadratische Gleichung.`,
    zw: T`$I = \frac{U_0 - \sqrt{U_0^2 - 4R_iP}}{2R_i}$.`,
    weg: [T`$R_iI^2 - U_0I + P = 0$, $I = \frac{${zahl(u0)} - \sqrt{${zahl(u0)}^2 - 4\cdot${zahl(ri, 3)}\cdot${zahl(p)}}}{2\cdot${zahl(ri, 3)}} = ${fA(i)}$.`,
      T`$P_V = R_iI^2 = ${fW(pv)}$, $\eta = \frac{U}{U_0} = ${pc((u0 - ri * i) / u0)}$. Kontrolle: $P < P_{max} = \frac{U_0^2}{4R_i} = ${fW(u0 * u0 / (4 * ri))}$.`],
    chk: {orakel: 'ad_ip', u0, ri, p}, min: 3});
};

GEN.ad_kosten = () => {
  const inv = pick([5000, 6000, 7000, 8000, 9000]), tage = pick([200, 250, 300, 365]), j = pick([10, 12, 15, 20]), wn = pick([5, 8, 10, 12]), dod = pick([0.8, 0.9]);
  const k = inv / (tage * j * wn * dod);
  const o = (w, warum) => ({text: T`$${zahl(w, 2)}\,\mathrm{CHF/kWh}$`, wert: w, warum});
  return sc('a_kenn', {
    frage: T`Ein Heimspeicher kostet $${fCHF(inv)}$, hat $W_N = ${fkWh(wn)}$ und wird an $${tage}$ Tagen pro Jahr mit $DoD = ${pc(dod)}$ zykliert, $${j}$ Jahre lang. Was kostet eine gespeicherte kWh (ohne Wirkungsgrad, Zinsen, Alterung)?`,
    ok: o(k, T`$\frac{\text{Investition}}{\text{Tage}\cdot\text{Jahre}\cdot W_N\cdot DoD}$.`),
    falsch: [o(inv / (tage * j * wn), 'DoD vergessen: Pro Zyklus wird nur der Anteil DoD umgesetzt.'),
      o(inv / (j * wn * dod), 'Nur ein Zyklus pro Jahr gerechnet: Tage pro Jahr fehlen.'),
      o(inv / (tage * wn * dod), 'Jahre vergessen.')],
    hinweis: 'Energie \u00fcber die ganze Lebensdauer bestimmen, dann die Investition darauf verteilen.',
    zw: T`$W_{ges} = ${tage}\cdot${j}\cdot${zahl(wn)}\cdot${zahl(dod)} = ${zahl(tage * j * wn * dod)}\,\mathrm{kWh}$.`,
    weg: [T`$W_{ges} = ${zahl(tage * j * wn * dod)}\,\mathrm{kWh}$, $k = \frac{${inv}}{${zahl(tage * j * wn * dod)}} = ${zahl(k, 2)}\,\mathrm{CHF/kWh}$.`, 'Bsp. 1.10: 7000 CHF, 250 Tage, 90 %, 15 Jahre, 10 kWh gibt 0.21 CHF/kWh.'],
    chk: {orakel: 'ad_kosten', inv, tage, j, wn, dod}, min: 2});
};

GEN.ad_lern = () => {
  const n = pick([10, 12, 15]), rest = pick([0.07, 0.1, 0.15, 0.2, 0.25]);
  const r = 1 - Math.pow(rest, 1 / n);
  const o = (w, warum) => ({text: T`$${pc(w, 2)}$ pro Jahr`, wert: w, warum});
  return sc('a_kenn', {
    frage: T`Der Preis eines Batteriepacks sinkt in $${n}$ Jahren auf $${pc(rest, 2)}$ des Startwerts. Um wie viel Prozent sinkt er im Mittel pro Jahr?`,
    ok: o(r, T`$1 - \left(\frac{P_{Ende}}{P_{Start}}\right)^{1/n}$.`),
    falsch: [o((1 - rest) / n, 'Linear verteilt: Ein Preisr\u00fcckgang wirkt aber jedes Jahr auf den neuen, kleineren Preis (geometrisch).'),
      o(Math.pow(rest, 1 / n), 'Das ist der Faktor, der pro Jahr bleibt, nicht die Abnahme.'),
      o(1 - Math.pow(1 - rest, 1 / n), 'Mit der Abnahme statt mit dem verbleibenden Anteil gerechnet.')],
    hinweis: T`$P_{Ende} = P_{Start}\,(1 - r)^n$ nach $r$ aufl\u00f6sen.`,
    zw: T`$(1 - r) = ${zahl(rest)}^{1/${n}} = ${zahl(1 - r, 3)}$.`,
    weg: [T`$r = 1 - ${zahl(rest)}^{1/${n}} = ${pc(r, 2)}$ pro Jahr.`, 'Bsp. 1.9: 93 % weniger in 15 Jahren gibt rund 16 % pro Jahr.'],
    chk: {orakel: 'ad_lern', rest, n}, min: 2});
};

// ---------- S Verschaltung ----------
GEN.ad_ser2 = () => {
  const u1 = pick([3.6, 3.7, 4.0]), r1 = pick([40, 60, 80]) / 1000, r2 = pick([50, 90, 120]) / 1000, q1 = pick([2, 2.5, 3]), q2 = pick([2, 2.5, 3, 3.5]), p = pick([5, 8, 10, 15]);
  if (q1 === q2 || r1 === r2) return null;
  const u0 = 2 * u1, rg = r1 + r2, d = u0 * u0 - 4 * rg * p;
  if (d <= 0) return null;
  const i = (u0 - Math.sqrt(d)) / (2 * rg), w = u0 * Math.min(q1, q2);
  const o = (x, warum) => ({text: T`$I = ${fA(x[0])}$, $W = ${fWh(x[1])}$`, wert: x, warum});
  return sc('a_vers', {
    frage: T`Zwei Zellen mit je $U_0 = ${fV(u1)}$ in Serie: Zelle 1 $${fAh(q1)}$, $${fR(r1)}$; Zelle 2 $${fAh(q2)}$, $${fR(r2)}$. Last $P = ${fW(p)}$. Welcher Strom fliesst, und welche Energie ist nutzbar?`,
    ok: o([i, w], T`Serie: $U_0$ und $R$ addieren, Kapazit\u00e4t = kleinste.`),
    falsch: [o([i, u0 * (q1 + q2)], 'In Serie addieren sich die Kapazit\u00e4ten nicht: Die schw\u00e4chste Zelle ist zuerst leer.'),
      o([p / u0, w], T`$I = \frac{P}{U_0}$ ohne Spannungsabfall an $R_1 + R_2$.`),
      o([(u0 - Math.sqrt(u0 * u0 - 4 * (r1 * r2 / rg) * p)) / (2 * r1 * r2 / rg), w], 'Widerst\u00e4nde wie parallel kombiniert.')],
    hinweis: T`$U_{0,ges} = \sum U_0$, $R_{ges} = R_1 + R_2$, dann $R_{ges}I^2 - U_{0,ges}I + P = 0$.`,
    zw: T`$${zahl(rg, 3)}\,I^2 - ${zahl(u0)}\,I + ${zahl(p)} = 0$.`,
    weg: [T`Kleinere L\u00f6sung: $I = ${fA(i)}$, $P_V = ${fW(rg * i * i)}$.`, T`$W = U_{0,ges}\cdot Q_{min} = ${zahl(u0)}\,\mathrm V\cdot${fAh(Math.min(q1, q2))} = ${fWh(w)}$.`],
    chk: {orakel: 'ad_ser2', u0, rg, p, qmin: Math.min(q1, q2)}, min: 3});
};

GEN.ad_par2 = () => {
  const r1 = pick([40, 60, 80]) / 1000, r2 = pick([50, 90, 120]) / 1000, q1 = pick([2, 3, 4]), q2 = pick([2, 2.5, 3, 5]), i = pick([2, 3, 4, 5]);
  if (r1 === r2 || q1 === q2) return null;
  const i1 = i * r2 / (r1 + r2), i2 = i * r1 / (r1 + r2);
  const o = (x, warum) => ({text: T`$I_1 = ${fA(x[0])}$ ($${zahl(x[2], 2)}\,\mathrm C$), $I_2 = ${fA(x[1])}$ ($${zahl(x[3], 2)}\,\mathrm C$)`, wert: x, warum});
  const sw = [i * r1 / (r1 + r2), i * r2 / (r1 + r2)];
  return sc('a_vers', {
    frage: T`Zwei Zellen parallel, zusammen $I = ${fA(i)}$. Zelle 1: $${fR(r1)}$, $${fAh(q1)}$. Zelle 2: $${fR(r2)}$, $${fAh(q2)}$. Wie teilt sich der Strom auf, und welche C-Rate hat jede Zelle?`,
    ok: o([i1, i2, i1 / q1, i2 / q2], T`Stromteiler: $I_1 = I\,\frac{R_2}{R_1 + R_2}$. C-Rate jeder Zelle einzeln.`),
    falsch: [o([sw[0], sw[1], sw[0] / q1, sw[1] / q2], 'Stromteiler vertauscht: Die Zelle mit dem kleineren Widerstand liefert mehr Strom.'),
      o([i / 2, i / 2, i / 2 / q1, i / 2 / q2], 'Gleich aufgeteilt: gilt nur bei gleichen Widerst\u00e4nden.'),
      o([i1, i2, i / (q1 + q2), i / (q1 + q2)], 'C-Rate auf die Gesamtkapazit\u00e4t bezogen: Jede Zelle hat ihre eigene.')],
    hinweis: 'Parallel: gleiche Spannung, Strom umgekehrt zum Widerstand.',
    zw: T`$I_1 = ${fA(i)}\cdot\frac{${fR(r2)}}{${fR(r1 + r2)}} = ${fA(i1)}$.`,
    weg: [T`$I_1 = ${fA(i1)}$, $I_2 = ${fA(i2)}$.`, T`C-Raten: $\frac{${fA(i1)}}{${fAh(q1)}} = ${zahl(i1 / q1, 2)}\,\mathrm C$, $\frac{${fA(i2)}}{${fAh(q2)}} = ${zahl(i2 / q2, 2)}\,\mathrm C$. Beispiel: 3 A auf 60 und 90 m$\Omega$ gibt 1.8 A und 1.2 A.`],
    chk: {orakel: 'ad_par2', i, r1, r2, q1, q2}, min: 2});
};

GEN.ad_zyklen = () => {
  const qn = pick([20, 50, 100]), dq = qn * pick([0.5, 0.6, 0.7, 0.8]), nmax = pick([2000, 3000, 4000, 6000]), proTag = pick([1, 2]);
  const vz = dq / qn, jahre = nmax / (365 * proTag);
  const o = (x, warum) => ({text: T`$${zahl(x[0], 2)}$ Vollzyklen pro Profil, $${zahl(x[1], 3)}$ Jahre`, wert: x, warum});
  return sc('a_vers', {
    frage: T`Ein Profil entnimmt einem $${fAh(qn)}$-Speicher insgesamt $${fAh(dq)}$. Das Datenblatt erlaubt $${nmax}$ Zyklen bei diesem DoD. Das Profil l\u00e4uft $${proTag}$ Mal pro Tag. \u00c4quivalente Vollzyklen pro Profil und Lebensdauer?`,
    ok: o([vz, jahre], T`Vollzyklen $= \frac{\sum Q_{ent}}{Q_N}$, Lebensdauer $= \frac{N_{max}}{\text{Zyklen pro Jahr}}$.`),
    falsch: [o([1, nmax / (365 * proTag) / vz], 'Ein Teilzyklus ist kein voller Zyklus. Die Zyklenfestigkeit gilt hier schon f\u00fcr diesen DoD.'),
      o([vz, nmax / 365], 'Anzahl Profile pro Tag vergessen.'),
      o([vz, nmax * vz / (365 * proTag)], 'Mit Vollzyklen gerechnet, obwohl das Datenblatt Zyklen beim gegebenen DoD angibt.')],
    hinweis: 'Entnommene Ladung durch Nennkapazit\u00e4t. Lebensdauer: erlaubte Zyklen durch Zyklen pro Jahr.',
    zw: T`$\frac{${fAh(dq)}}{${fAh(qn)}} = ${zahl(vz, 2)}$, Zyklen pro Jahr $= ${365 * proTag}$.`,
    weg: [T`$${zahl(vz, 2)}$ Vollzyklen pro Profil (DoD $${pc(vz)}$).`, T`$\frac{${nmax}}{${365 * proTag}} = ${zahl(jahre, 3)}$ Jahre. Beispiel: 3000 Zyklen, einmal pro Tag: 8.2 Jahre.`],
    chk: {orakel: 'ad_zyklen', qn, dq, nmax, proTag}, min: 2});
};

// ---------- Kap. 2 Mechanische Speicher ----------
GEN.ad_pump = () => {
  const v = pick([1, 2, 5, 10, 25]) * 1e6, h = pick([200, 300, 400, 600, 800]), et = pick([0.88, 0.9, 0.92]), ep = pick([0.85, 0.88, 0.9]), pmw = pick([250, 500, 900, 1000]);
  const w = 1000 * G_E * h * v / 3.6e9, went = et * w, wlad = w / ep, te = went / pmw;
  const o = (x, warum) => ({text: T`$W_{ent} = ${fMWh(x[0])}$, $W_{lad} = ${fMWh(x[1])}$, $t_E = ${Q(x[2], 'h')}$`, wert: x, warum});
  return sc('a_mech', {
    frage: T`Oberbecken $V = ${sci(v)}\,\mathrm{m^3}$, Fallh\u00f6he $${Q(h, 'm')}$, Turbine $\eta_T = ${pc(et)}$, Pumpe $\eta_P = ${pc(ep)}$, Turbinenleistung $${Q(pmw, 'MW')}$. Abgegebene Energie, n\u00f6tige Ladeenergie und Entladedauer?`,
    ok: o([went, wlad, te], T`$W = \rho ghV$, Turbine mal $\eta_T$, Pumpe durch $\eta_P$.`),
    falsch: [o([went, w * ep, te], T`Pumpe mit $\eta_P$ multipliziert: Beim Laden braucht man mehr als $W$, also durch $\eta_P$ teilen.`),
      o([w, wlad, w / pmw], 'Turbinenwirkungsgrad vergessen.'),
      o([went / 1000, wlad / 1000, te / 1000], T`Einheiten: $1\,\mathrm{MWh} = 3.6\cdot10^9\,\mathrm J$, nicht $3.6\cdot10^{12}$.`)],
    hinweis: T`$W_{pot} = \rho\,g\,h\,V$ in J, durch $3.6\cdot10^9$ gibt MWh.`,
    zw: T`$W_{pot} = 1000\cdot9.81\cdot${h}\cdot${sci(v)} = ${sci(w * 3.6e9, 3)}\,\mathrm J = ${fMWh(w)}$.`,
    weg: [T`$W_{ent} = \eta_T W = ${fMWh(went)}$, $W_{lad} = \frac{W}{\eta_P} = ${fMWh(wlad)}$, $\eta_U = ${pc(et * ep)}$.`, T`$t_E = \frac{W_{ent}}{P} = ${Q(te, 'h')}$. Serie 4: 5 Mio. m$^3$, 400 m gibt 5450 MWh.`],
    chk: {orakel: 'ad_pump', v, h, et, ep, pmw}, min: 3});
};

GEN.ad_schwung = () => {
  const m = pick([50, 100, 200, 500]), r = pick([0.3, 0.4, 0.5, 0.6]), [mat, sig, rho] = pick([['Stahl', 800e6, 7850], ['Stahl', 1000e6, 7850], ['Kohlefaser', 1500e6, 1600]]);
  const v = Math.sqrt(sig / rho), om = v / r, w = 0.5 * m * r * r * om * om, wm = w / 3600 / m;
  const o = (x, warum) => ({text: T`$\omega = ${Q(x[0], 'rad/s')}$, $W = ${fkWh(x[1])}$`, wert: x, warum});
  return sc('a_mech', {
    frage: T`Schwungrad als d\u00fcnner Ring (${mat}, $\sigma_{zul} = ${Q(sig / 1e6, 'MPa')}$, $\rho = ${Q(rho, 'kg/m3')}$), $m = ${Q(m, 'kg')}$, $r = ${Q(r, 'm')}$. H\u00f6chste Winkelgeschwindigkeit und gespeicherte Energie?`,
    ok: o([om, w / 3.6e6], T`Ring: $v_{max} = \sqrt{\sigma_{zul}/\rho}$, $J = mr^2$, $W = \frac12J\omega^2$.`),
    falsch: [o([om, 0.25 * m * r * r * om * om / 3.6e6], T`Scheibe $J = \frac12mr^2$ eingesetzt, gefragt ist ein Ring $J = mr^2$.`),
      o([v, 0.5 * m * r * r * v * v / 3.6e6], T`$v$ ist die Umfangsgeschwindigkeit, $\omega = \frac vr$.`),
      o([om, w / 3600], 'Durch 3600 geteilt gibt Wh, nicht kWh.')],
    hinweis: T`Festigkeit Ring: $\sigma = \rho v^2$. Daraus $v_{max}$, dann $\omega = v/r$.`,
    zw: T`$v = \sqrt{\frac{${sci(sig)}}{${rho}}} = ${Q(v, 'm/s')}$.`,
    weg: [T`$\omega = \frac{v}{r} = ${Q(om, 'rad/s')}$, $W = \frac12 mr^2\omega^2 = ${fJ(w)} = ${fkWh(w / 3.6e6)}$.`, T`Kontrolle: $w_m = 0.5\,\frac{\sigma_{zul}}{\rho} = ${Q(wm, 'Wh/kg')}$. Serie 4: 100 kg, 0.5 m, 800 MPa gibt 1.42 kWh.`],
    chk: {orakel: 'ad_schwung', m, r, sig, rho}, min: 3});
};

GEN.ad_dw = () => {
  const wmax = pick([1, 2, 5, 10, 25]), fr = pick([0.3, 0.4, 0.5, 0.6]), p = pick([10, 20, 50, 100, 250]);
  const dw = wmax * (1 - fr * fr), t = dw * 3600 / p;
  const o = (x, warum) => ({text: T`$\Delta W = ${fkWh(x[0])}$, $t = ${fS(x[1])}$`, wert: x, warum});
  return sc('a_mech', {
    frage: T`Ein Schwungrad speichert bei $n_{max}$ $W_{max} = ${fkWh(wmax)}$. Es darf bis $n_{min} = ${zahl(fr)}\,n_{max}$ entladen werden. Nutzbare Energie und Dauer bei $P = ${Q(p, 'kW')}$?`,
    ok: o([dw, t], T`$\Delta W = W_{max}\left(1 - \frac{\omega_{min}^2}{\omega_{max}^2}\right)$.`),
    falsch: [o([wmax * (1 - fr), wmax * (1 - fr) * 3600 / p], T`Linear statt quadratisch: $W \propto \omega^2$.`),
      o([wmax * fr * fr, wmax * fr * fr * 3600 / p], 'Das ist die Energie, die im Rad bleibt.'),
      o([wmax, wmax * 3600 / p], 'Ganz bis Stillstand: Der Motor arbeitet nur in einem Drehzahlband.')],
    hinweis: T`$W \propto \omega^2$. Bei halber Drehzahl bleibt ein Viertel.`,
    zw: T`$1 - ${zahl(fr)}^2 = ${zahl(1 - fr * fr, 3)}$.`,
    weg: [T`$\Delta W = ${fkWh(wmax)}\cdot${zahl(1 - fr * fr, 3)} = ${fkWh(dw)}$.`, T`$t = \frac{\Delta W}{P} = ${fS(t)}$.`],
    chk: {orakel: 'ad_dw', wmax, fr, p}, min: 2});
};

GEN.ad_netz = () => {
  const h = pick([2, 3, 4, 5, 6]), s = pick([20, 30, 40, 50]) * 1e9, dp = pick([300, 500, 1000, 1500]) * 1e6, t = pick([2, 5, 10]);
  const dfdt = -50 * dp / (2 * h * s), wk = h * s;
  const o = (x, warum) => ({text: T`$W_{kin} = ${fJ(x[0])}$, $\frac{df}{dt} = ${zahl(x[1], 3)}\,\mathrm{Hz/s}$`, wert: x, warum});
  return sc('a_netz', {
    frage: T`Netz mit $S = ${Q(s / 1e9, 'GVA')}$, Tr\u00e4gheitskonstante $H = ${Q(h, 's')}$. Ein Kraftwerk mit $${Q(dp / 1e6, 'MW')}$ f\u00e4llt aus. Rotierende Energie und anf\u00e4ngliche Frequenz\u00e4nderung (f\u00fcr $${t}\,\mathrm s$ ohne Regelung: $${zahl(dfdt * t, 3)}\,\mathrm{Hz}$)?`,
    ok: o([wk, dfdt], T`$W_{kin} = HS$, $\frac{df}{dt} = -\frac{f_0\,\Delta P}{2HS}$.`),
    falsch: [o([wk, 2 * dfdt], 'Faktor 2 im Nenner vergessen.'),
      o([wk, -dp / (2 * h * s)], T`$f_0 = 50\,\mathrm{Hz}$ vergessen.`),
      o([wk / 2, dfdt / 2], 'H halbiert: Weniger Tr\u00e4gheit gibt einen schnelleren, nicht langsameren Abfall.')],
    hinweis: T`$H = \frac{W_{kin}}{S}$ in Sekunden.`,
    zw: T`$W_{kin} = ${h}\,\mathrm s\cdot${sci(s)}\,\mathrm{VA} = ${fJ(wk)}$.`,
    weg: [T`$\frac{df}{dt} = -\frac{50\cdot${sci(dp)}}{2\cdot${h}\cdot${sci(s)}} = ${zahl(dfdt, 3)}\,\mathrm{Hz/s}$.`, 'Serie 4: H = 5 s, 40 GVA, 500 MW gibt -0.0625 Hz/s.'],
    chk: {orakel: 'ad_netz', h, s, dp}, min: 2});
};

GEN.ad_druck = () => {
  const p1 = pick([20, 40, 60, 70, 100]), v0 = pick([1, 10, 100]), t0 = pick([15, 20, 25]);
  const p0 = 1e5, r = p1, wiso = p0 * v0 * Math.log(r), wad = 3.5 * p0 * v0 * (Math.pow(r, 0.4 / 1.4) - 1), t1 = (t0 + 273.15) * Math.pow(r, 0.4 / 1.4) - 273.15;
  const o = (x, warum) => ({text: T`$W_{iso} = ${fJ(x[0])}$, $W_{ad} = ${fJ(x[1])}$, $\vartheta_1 = ${fT(x[2])}$`, wert: x, warum});
  const t1c = t0 * Math.pow(r, 0.4 / 1.4);
  return sc('a_netz', {
    frage: T`$V_0 = ${Q(v0, 'm^3')}$ Luft bei $p_0 = 1\,\mathrm{bar}$ und $${fT(t0)}$ werden auf $p_1 = ${Q(p1, 'bar')}$ verdichtet. Isotherme und adiabatische Arbeit, Endtemperatur adiabatisch?`,
    ok: o([wiso, wad, t1], T`$W_{iso} = p_0V_0\ln\frac{p_1}{p_0}$, $W_{ad} = 3.5\,p_0V_0\left[\left(\frac{p_1}{p_0}\right)^{0.286} - 1\right]$, $T$ in Kelvin.`),
    falsch: [o([wiso, wad, t1c], T`Temperatur in $^\circ$C eingesetzt: Die Formel gilt nur in Kelvin.`),
      o([p0 * v0 * lg(r), wad, t1], T`$\log$ statt $\ln$.`),
      o([wad, wiso, t1], 'Vertauscht: Adiabatisch braucht mehr Arbeit, weil die Luft heiss wird.')],
    hinweis: T`Alles in Pa und m$^3$. $\frac{\kappa - 1}{\kappa} = 0.286$, $\frac{\kappa}{\kappa - 1} = 3.5$.`,
    zw: T`$\frac{p_1}{p_0} = ${r}$, $${r}^{0.286} = ${zahl(Math.pow(r, 0.4 / 1.4), 4)}$.`,
    weg: [T`$W_{iso} = 10^5\cdot${v0}\cdot\ln ${r} = ${fJ(wiso)}$. $W_{ad} = ${fJ(wad)}$.`, T`$T_1 = ${zahl(t0 + 273.15, 5)}\,\mathrm K\cdot${zahl(Math.pow(r, 0.4 / 1.4), 4)} = ${fK(t1 + 273.15)}$, also $${fT(t1)}$. Serie 4: 60 bar gibt 409 kJ, 777 kJ, 944 K.`],
    chk: {orakel: 'ad_druck', p1, v0, t0}, min: 3});
};

GEN.ad_kav = () => {
  const v = pick([1, 2, 3, 5]) * 1e5, pa = pick([60, 70, 80]), pb = pick([40, 45, 50]);
  const f = p => p * Math.log(p / 1e5) - p, w = v * (f(pa * 1e5) - f(pb * 1e5)) / 3.6e9;
  const o = (x, warum) => ({text: M(`W = ${fMWh(x)}`), wert: x, warum});
  return sc('a_netz', {
    frage: T`Kaverne $V = ${sci(v)}\,\mathrm{m^3}$, wird isotherm von $${Q(pa, 'bar')}$ auf $${Q(pb, 'bar')}$ entladen ($p_0 = 1\,\mathrm{bar}$). Wie viel Druckluftenergie gibt sie ab?`,
    ok: o(w, T`$W = V\,[f(p_a) - f(p_b)]$ mit $f(p) = p\ln\frac{p}{p_0} - p$, alles in Pa.`),
    falsch: [o(v * (pa - pb) * 1e5 / 3.6e9, T`$V\Delta p$ allein ist zu klein: Die Luft dehnt sich bis $p_0$ aus.`),
      o(v * (pa * 1e5 * Math.log(pa) - pb * 1e5 * Math.log(pb)) / 3.6e9, T`Den Term $-p$ in $f(p)$ vergessen.`),
      o(w * 1000, 'Einheit: J durch $3.6\\cdot10^9$ gibt MWh.')],
    hinweis: 'Kaverne: Volumen fest, Druck sinkt. Formel aus Block 2.',
    zw: T`$f(p_a) = ${sci(f(pa * 1e5), 4)}\,\mathrm{Pa}$, $f(p_b) = ${sci(f(pb * 1e5), 4)}\,\mathrm{Pa}$.`,
    weg: [T`$W = ${sci(v)}\cdot${sci(f(pa * 1e5) - f(pb * 1e5), 4)}\,\mathrm J = ${fMWh(w)}$.`, T`Serie 4: $3\cdot10^5\,\mathrm{m^3}$, 60 auf 40 bar gibt 651 MWh.`],
    chk: {orakel: 'ad_kav', v, pa, pb}, min: 3});
};

// ---------- Kap. 3 Chemie ----------
const STOFFE = [
  {n: T`Graphit ($\mathrm{C_6}$, eine Li pro $\mathrm C_6$)`, m: 72.06, z: 1, k: 'C6'}, {n: T`$\mathrm{LiFePO_4}$`, m: 157.8, z: 1, k: 'LFP'},
  {n: T`$\mathrm{LiCoO_2}$ (voll genutzt)`, m: 97.87, z: 1, k: 'LCO'}, {n: T`Blei Pb ($z = 2$)`, m: 207.2, z: 2, k: 'Pb'},
  {n: T`$\mathrm{PbO_2}$ ($z = 2$)`, m: 239.2, z: 2, k: 'PbO2'}, {n: T`Zink ($z = 2$)`, m: 65.38, z: 2, k: 'Zn'}, {n: 'Lithium', m: 6.94, z: 1, k: 'Li'}];
GEN.ad_masse = () => {
  const s = pick(STOFFE), q = pick([1, 2, 5, 10, 20, 50]);
  const m = q / F_AH / s.z * s.m;
  const o = (x, warum) => ({text: M(`m = ${fg(x)}`), wert: x, warum});
  return sc('a_chem', {
    frage: T`Wie viel ${s.n} braucht es mindestens f\u00fcr $Q = ${fAh(q)}$?`,
    ok: o(m, T`$n_e = \frac{Q}{F}$, $n = \frac{n_e}{z}$, $m = nM$.`),
    falsch: [s.z === 2 ? o(q / F_AH * s.m, 'z = 2 vergessen: Pro Formeleinheit fliessen zwei Elektronen.') : o(q / F_AH * 2 * s.m, 'z = 2 gesetzt, hier ist z = 1.'),
      o(q * 3600 / F_C / s.z * s.m * 1000, 'Ah nicht in C umgerechnet oder Faktor 1000 falsch.'),
      o(q / F_AH / s.z / s.m, 'Durch M geteilt statt mit M multipliziert.'), o(q / 96.485 / s.z * s.m, 'F in kAh statt 26.8 Ah/mol.')],
    hinweis: T`$F = 26.8\,\mathrm{Ah/mol}$.`,
    zw: T`$n_e = \frac{${fAh(q)}}{26.8\,\mathrm{Ah/mol}} = ${zahl(q / F_AH, 3)}\,\mathrm{mol}$.`,
    weg: [T`$n = \frac{n_e}{${s.z}} = ${zahl(q / F_AH / s.z, 3)}\,\mathrm{mol}$, $m = n\cdot${zahl(s.m, 4)}\,\mathrm{g/mol} = ${fg(m)}$.`, 'Serie 5: 5 Ah gibt 13.4 g Graphit, Blei 10 Ah gibt 38.7 g Pb.'],
    chk: {orakel: 'ad_masse', q, z: s.z, m: s.m}, min: 2});
};

GEN.ad_qth = () => {
  const s = pick([['Graphit, bezogen auf $\\mathrm{C_6}$', 72.06, 1], ['$\\mathrm{LiCoO_2}$', 97.87, 1], ['$\\mathrm{LiFePO_4}$', 157.8, 1], ['Natrium', 22.99, 1], ['Lithium', 6.94, 1], ['Zink ($z = 2$)', 65.38, 2], ['$\\mathrm{FePO_4}$', 150.8, 1]]);
  const q = s[2] * 26800 / s[1];
  const o = (x, warum) => ({text: M(`q_{th} = ${zahl(x, 4)}\\,\\mathrm{mAh/g}`), wert: x, warum});
  return sc('a_chem', {
    frage: `Theoretische spezifische Kapazit\u00e4t von ${s[0]} ($M = ${zahl(s[1], 4)}\\,\\mathrm{g/mol}$)?`,
    ok: o(q, T`$q_{th} = \frac{z\cdot26\,800}{M}$ in mAh/g.`),
    falsch: [o(s[2] * 96485 / s[1], 'F in C/mol eingesetzt: gibt As/g, nicht mAh/g.'),
      o(s[2] * 26.8 / s[1], 'Faktor 1000 vergessen: 26.8 Ah/mol = 26 800 mAh/mol.'),
      o(s[2] === 2 ? 26800 / s[1] : 2 * 26800 / s[1], s[2] === 2 ? 'z = 2 vergessen.' : 'z = 2 gesetzt, Li wechselt nur um eine Ladung.')],
    hinweis: T`$1\,\mathrm{mol}$ Elektronen $= 26.8\,\mathrm{Ah}$.`,
    zw: T`$\frac{${s[2]}\cdot26\,800}{${zahl(s[1], 4)}}$.`,
    weg: [T`$q_{th} = ${zahl(q, 4)}\,\mathrm{mAh/g}$.`, 'Werte zum Vergleich: Graphit 372, LCO 274 (nutzbar 137), LFP 170, Li 3860.'],
    chk: {orakel: 'ad_qth', z: s[2], m: s[1]}, min: 1});
};

const OZ = [
  [T`Co in $\mathrm{LiCoO_2}$`, '+3', 'Li +1, 2 O je -2: Co = +3.'], [T`Co in $\mathrm{Li_{0.5}CoO_2}$`, '+3.5', '0.5 + Co - 4 = 0.'],
  [T`Fe in $\mathrm{LiFePO_4}$`, '+2', 'Li +1, P +5, 4 O = -8: Fe = +2.'], [T`Fe in $\mathrm{FePO_4}$`, '+3', 'P +5, 4 O = -8: Fe = +3.'],
  [T`Pb in $\mathrm{PbSO_4}$`, '+2', T`$\mathrm{SO_4^{2-}}$: Pb = +2.`], [T`Pb in $\mathrm{PbO_2}$`, '+4', '2 O je -2.'],
  [T`N in $\mathrm{NH_3}$`, '-3', '3 H je +1.'], [T`N in $\mathrm{HNO_3}$`, '+5', 'H +1, 3 O = -6.'], [T`O in $\mathrm{H_2O_2}$`, '-1', 'Peroxid: O = -1.'],
  [T`Mn in $\mathrm{LiMn_2O_4}$`, '+3.5', '1 + 2 Mn - 8 = 0.']];
GEN.ad_oz = () => {
  const [was, ok, warum] = pick(OZ), alle = ['-3', '-2', '-1', '+1', '+2', '+3', '+3.5', '+4', '+5'];
  return textSc('a_chem', `Welche Oxidationszahl hat ${was}?`, [ok, warum],
    mischen(alle.filter(x => x !== ok)).slice(0, 3).map(x => [x, 'Summe der Oxidationszahlen = Ladung des Teilchens (hier 0).']),
    'Bekannte Werte: Li, Na, H +1; O -2 (Peroxid -1); F -1. Summe = Ladung.', 'Unbekannte aus der Summe bestimmen.', [warum, 'Laden und Entladen \u00e4ndern die Oxidationszahl des Speichermetalls (Co, Fe, Pb), Li bleibt +1.']);
};

GEN.ad_ph = () => {
  const ex = pick([1, 2, 3, 4, 5]), mant = pick([1, 2, 5]), sauer = zufall() < 0.5, c = mant * Math.pow(10, -ex);
  const ph = sauer ? -lg(c) : 14 + lg(c);
  const o = (x, warum) => ({text: M(`\\mathrm{pH} = ${zahl(x, 3)}`), wert: x, warum});
  return sc('a_chem', {
    frage: sauer ? T`L\u00f6sung mit $c(\mathrm{H_3O^+}) = ${sci(c)}\,\mathrm{mol/l}$. pH?` : T`L\u00f6sung mit $c(\mathrm{OH^-}) = ${sci(c)}\,\mathrm{mol/l}$. pH?`,
    ok: o(ph, sauer ? T`$\mathrm{pH} = -\log c(\mathrm{H_3O^+})$.` : T`$\mathrm{pOH} = -\log c$, $\mathrm{pH} = 14 - \mathrm{pOH}$.`),
    falsch: [o(sauer ? 14 + lg(c) : -lg(c), sauer ? 'Als OH- gerechnet.' : 'Das ist der pOH.'), o(-Math.log(c), T`$\ln$ statt $\log$.`), o(sauer ? -lg(c) + 1 : 14 + lg(c) - 1, 'Um eine Dekade verrechnet.')],
    hinweis: T`$\mathrm{pH} + \mathrm{pOH} = 14$.`, zw: T`$-\log(${sci(c)}) = ${zahl(-lg(c), 3)}$.`,
    weg: [T`$\mathrm{pH} = ${zahl(ph, 3)}$, ${ph < 7 ? 'sauer' : ph > 7 ? 'basisch' : 'neutral'}.`],
    chk: {orakel: 'ad_ph', c, sauer}, min: 1});
};

// ---------- Kap. 4 Thermodynamik ----------
const HALB = {Li: -3.04, Na: -2.71, Zn: -0.76, Fe: -0.44, Cu: 0.34, Ag: 0.80, Cl2: 1.36};
GEN.ad_nernst = () => {
  const art = pick(['metall', 'daniell', 'konz']);
  if (art === 'metall') {
    const [el, z] = pick([['Zn', 2], ['Cu', 2], ['Ag', 1], ['Fe', 2]]), c = pick([0.001, 0.01, 0.1, 0.5, 2]);
    const e = HALB[el] + 0.059 / z * lg(c);
    const o = (x, warum) => ({text: M(`E = ${fV(x)}`), wert: x, warum});
    return sc('a_thermo', {
      frage: T`Elektrode ${el} in einer L\u00f6sung mit $c(\mathrm{${el}^{${z === 1 ? '' : z}+}}) = ${zahl(c)}\,\mathrm{mol/l}$, $E^\circ = ${fV(HALB[el])}$. Elektrodenpotential?`,
      ok: o(e, T`$E = E^\circ + \frac{0.059}{z}\log\frac{a_{Ox}}{a_{Red}}$, Metall: $a = 1$.`),
      falsch: [o(HALB[el] + 0.059 * lg(c), 'z vergessen.'), o(HALB[el] - 0.059 / z * lg(c), 'Vorzeichen: Ox steht im Z\u00e4hler.'), o(HALB[el] + 0.059 / z * Math.log(c), T`$0.059$ geh\u00f6rt zu $\log$, nicht $\ln$.`)],
      hinweis: T`Reduktion: $\mathrm{${el}^{${z === 1 ? '' : z}+}} + ${z}e^- \to \mathrm{${el}}$.`, zw: T`$\frac{0.059}{${z}}\log ${zahl(c)} = ${zahl(0.059 / z * lg(c), 3)}\,\mathrm V$.`,
      weg: [T`$E = ${fV(HALB[el])} ${lg(c) < 0 ? '-' : '+'} ${zahl(Math.abs(0.059 / z * lg(c)), 3)}\,\mathrm V = ${fV(e)}$.`, 'Bsp.: Zn2+ 0.1 mol/l gibt -0.79 V.'],
      chk: {orakel: 'ad_nernst', e0: HALB[el], z, aox: c, ared: 1}, min: 2});
  }
  if (art === 'daniell') {
    const cz = pick([0.001, 0.01, 0.1, 1]), cc = pick([0.01, 0.1, 0.5, 0.8, 2]);
    if (cz === cc) return null;
    const e = 1.10 + 0.0295 * lg(cc / cz);
    const o = (x, warum) => ({text: M(`E = ${fV(x)}`), wert: x, warum});
    return sc('a_thermo', {
      frage: T`Daniell-Element: $c(\mathrm{Zn^{2+}}) = ${zahl(cz)}\,\mathrm{mol/l}$, $c(\mathrm{Cu^{2+}}) = ${zahl(cc)}\,\mathrm{mol/l}$. Zellspannung?`,
      ok: o(e, T`$E = 1.10\,\mathrm V + \frac{0.059}{2}\log\frac{c(\mathrm{Cu^{2+}})}{c(\mathrm{Zn^{2+}})}$, Cu ist der Pluspol.`),
      falsch: [o(1.10 + 0.0295 * lg(cz / cc), 'Konzentrationen vertauscht: Cu ist der Pluspol.'), o(1.10 + 0.059 * lg(cc / cz), 'z = 2 vergessen.'), o(1.10, 'Nur Standardspannung.')],
      hinweis: T`Jede Seite mit Nernst, dann Pluspol minus Minuspol.`, zw: T`$E^\circ = 0.34 - (-0.76) = 1.10\,\mathrm V$.`,
      weg: [T`$E = 1.10 + 0.0295\cdot\log${zahl(cc / cz, 4)} = ${fV(e)}$.`, 'Bsp.: Zn2+ 0.001, Cu2+ 0.8 gibt 1.19 V.'],
      chk: {orakel: 'ad_nernst', e0: 1.10, z: 2, aox: cc, ared: cz}, min: 2});
  }
  const z = pick([1, 2]), c1 = pick([0.1, 1, 2]), k = pick([10, 100, 1000]), c2 = c1 / k, e = 0.059 / z * lg(k);
  const o = (x, warum) => ({text: M(`E = ${Q(x * 1000, 'mV')}`), wert: x, warum});
  return sc('a_thermo', {
    frage: T`Konzentrationszelle mit gleichen Elektroden ($z = ${z}$), $c_1 = ${zahl(c1)}\,\mathrm{mol/l}$ und $c_2 = ${zahl(c2)}\,\mathrm{mol/l}$. Spannung?`,
    ok: o(e, T`$E = \frac{0.059}{z}\log\frac{c_1}{c_2}$.`),
    falsch: [o(0.059 * lg(k) / (z === 1 ? 2 : 1) * (z === 1 ? 1 : 2), z === 1 ? 'Durch 2 geteilt, hier ist z = 1.' : 'z vergessen.'), o(0.0257 / z * lg(k), T`$U_T$ geh\u00f6rt zu $\ln$, nicht zu $\log$.`), o(0, T`$E^\circ$ hebt sich auf, aber die Konzentrationen sind verschieden.`)],
    hinweis: '59 mV pro Dekade bei z = 1.', zw: T`$\log\frac{c_1}{c_2} = ${zahl(lg(k))}$.`,
    weg: [T`$E = \frac{0.059}{${z}}\cdot${zahl(lg(k))} = ${Q(e * 1000, 'mV')}$.`],
    chk: {orakel: 'ad_nernst', e0: 0, z, aox: c1, ared: c2}, min: 1});
};

const REAKT = [
  {n: T`$\mathrm{LiC_6} + \mathrm{FePO_4} \to 6\mathrm C + \mathrm{LiFePO_4}$`, z: 1, e: 3.3, m: [79.0, 150.8]},
  {n: T`$\mathrm{LiC_6} + \mathrm{CoO_2} \to 6\mathrm C + \mathrm{LiCoO_2}$`, z: 1, e: 3.7, m: [79.0, 90.93]},
  {n: T`$\mathrm{Pb} + \mathrm{PbO_2} + 2\,\mathrm{H_2SO_4} \to 2\,\mathrm{PbSO_4} + 2\,\mathrm{H_2O}$`, z: 2, e: 2.05, m: [207.2, 239.2, 2 * 98.08]},
  {n: T`$\mathrm{Zn} + \mathrm{Cu^{2+}} \to \mathrm{Zn^{2+}} + \mathrm{Cu}$ (nur Metalle gez\u00e4hlt)`, z: 2, e: 1.10, m: [65.38, 63.55]}];
GEN.ad_wth = () => {
  const r = pick(REAKT), sm = r.m.reduce((a, b) => a + b, 0), w = r.z * F_AH * r.e / sm * 1000;
  const o = (x, warum) => ({text: M(`w_{th} = ${Q(x, 'Wh/kg')}`), wert: x, warum});
  return sc('a_thermo', {
    frage: T`Reaktion ${r.n}, $E = ${fV(r.e)}$, Molmassen der Ausgangsstoffe $${r.m.map(x => zahl(x, 4)).join(' + ')}\,\mathrm{g/mol}$. Theoretische spezifische Energie?`,
    ok: o(w, T`$w_{th} = \frac{zFE}{\sum M}$, alle Ausgangsstoffe.`),
    falsch: [o(r.z * F_AH * r.e / r.m[r.m.length - 1] * 1000, 'Nur eine Elektrode gez\u00e4hlt: Beide Ausgangsstoffe tragen Masse.'),
      o((r.z === 1 ? 2 : 1) * F_AH * r.e / sm * 1000, r.z === 1 ? 'z = 2 gesetzt.' : 'z = 2 vergessen.'), o(w / 3, 'Das w\u00e4re etwa der reale Wert auf Zellebene, gefragt ist der theoretische.')],
    hinweis: T`$26.8\,\mathrm{Ah/mol}\cdot E$ gibt Wh/mol, durch g/mol gibt Wh/g.`, zw: T`$\sum M = ${zahl(sm, 4)}\,\mathrm{g/mol}$.`,
    weg: [T`$w_{th} = \frac{${r.z}\cdot26.8\cdot${zahl(r.e)}}{${zahl(sm, 4)}} = ${zahl(w / 1000, 3)}\,\mathrm{Wh/g} = ${Q(w, 'Wh/kg')}$.`, 'Real auf Zellebene ein Drittel bis die H\u00e4lfte. Bsp. 4.8: LFP 385 Wh/kg.'],
    chk: {orakel: 'ad_wth', z: r.z, e: r.e, sm}, min: 2});
};

GEN.ad_dg = () => {
  const [n, dg, dh, z] = pick([[T`$\mathrm{H_2} + \frac12\mathrm{O_2} \to \mathrm{H_2O}$`, -237.1, -285.8, 2], [T`Daniell`, -212.3, -218.7, 2], [T`$\mathrm{Li} + \frac12\mathrm{Cl_2} \to \mathrm{LiCl}$`, -384.0, -408.6, 1]]);
  const e = -dg * 1000 / (z * F_C), uth = -dh * 1000 / (z * F_C);
  const o = (x, warum) => ({text: T`$E = ${fV(x[0])}$, $U_{th} = ${fV(x[1])}$, $\eta_{max} = ${pc(x[2])}$`, wert: x, warum});
  return sc('a_thermo', {
    frage: T`${n}: $\Delta G = ${zahl(dg, 4)}\,\mathrm{kJ/mol}$, $\Delta H = ${zahl(dh, 4)}\,\mathrm{kJ/mol}$, $z = ${z}$. Gleichgewichtsspannung, thermoneutrale Spannung und maximaler Wirkungsgrad?`,
    ok: o([e, uth, dg / dh], T`$E = -\frac{\Delta G}{zF}$, $U_{th} = -\frac{\Delta H}{zF}$, $\eta_{max} = \frac{\Delta G}{\Delta H}$.`),
    falsch: [o([e * z, uth * z, dg / dh], 'z vergessen.'), o([uth, e, dh / dg], 'Delta G und Delta H vertauscht.'), o([e / 1000, uth / 1000, dg / dh], 'kJ nicht in J umgerechnet.')],
    hinweis: T`$1\,\mathrm V$ entspricht bei $z = 1$ rund $96\,\mathrm{kJ/mol}$.`, zw: T`$zF = ${zahl(z * F_C)}\,\mathrm{C/mol}$.`,
    weg: [T`$E = \frac{${zahl(-dg * 1000)}}{${zahl(z * F_C)}} = ${fV(e)}$, $U_{th} = ${fV(uth)}$.`, T`$\eta_{max} = ${pc(dg / dh)}$. H$_2$/O$_2$: 1.23 V, 1.48 V, 83 %.`],
    chk: {orakel: 'ad_dg', dg, dh, z}, min: 2});
};

GEN.ad_waerme = () => {
  const qn = pick([50, 100, 200, 280]), cr = pick([0.25, 0.5, 1]), ri = pick([0.8, 1, 1.25, 2]) / 1000, du = pick([-0.1, -0.2, 0.1]) / 1000, th = pick([15, 25, 35]), laden = zufall() < 0.5;
  const i = (laden ? -1 : 1) * cr * qn, tk = th + 273.15, irr = ri * i * i, rev = -i * tk * du, tot = irr + rev;
  const o = (x, warum) => ({text: T`$\dot Q_{irr} = ${fW(x[0])}$, $\dot Q_{rev} = ${fW(x[1])}$, $\dot Q = ${fW(x[2])}$`, wert: x, warum});
  return sc('a_thermo', {
    frage: T`Zelle $${fAh(qn)}$, $R_i = ${fR(ri)}$, $\frac{dU_0}{dT} = ${zahl(du * 1000)}\,\mathrm{mV/K}$, $${fT(th)}$. Sie wird mit $${zahl(cr)}\,\mathrm C$ ${laden ? 'geladen' : 'entladen'}. W\u00e4rmeleistung?`,
    ok: o([irr, rev, tot], T`$\dot Q = R_iI^2 - I\,T\,\frac{dU_0}{dT}$, $I > 0$ beim Entladen, $T$ in K.`),
    falsch: [o([irr, -rev, irr - rev], 'Vorzeichen des Stroms beim Laden nicht beachtet.'), o([irr, -i * th * du, irr - i * th * du], 'Temperatur in Grad Celsius statt Kelvin.'), o([ri * Math.abs(i), rev, ri * Math.abs(i) + rev], T`$R_iI$ statt $R_iI^2$.`)],
    hinweis: 'Irreversibel immer positiv, reversibel wechselt das Vorzeichen mit dem Strom.', zw: T`$I = ${fA(i)}$, $T = ${zahl(tk, 5)}\,\mathrm K$.`,
    weg: [T`$\dot Q_{irr} = ${fW(irr)}$, $\dot Q_{rev} = -(${zahl(i)})\cdot${zahl(tk, 5)}\cdot(${sci(du)}) = ${fW(rev)}$.`, T`Summe $${fW(tot)}$. Bsp. 4.9: 100 A, 1.25 m$\Omega$, -0.1 mV/K gibt 15.5 W entladen, 9.5 W laden.`],
    chk: {orakel: 'ad_waerme', ri, i, tk, du}, min: 3});
};

// ---------- Kap. 5 Kinetik ----------
GEN.ad_rct = () => {
  const i0 = pick([0.1, 0.5, 1, 2, 5]) / 1000, a = pick([10, 50, 100, 500, 1000]);
  const r = 0.0257 / (i0 * a);
  const o = (x, warum) => ({text: M(`R_{ct} = ${fR(x)}`), wert: x, warum});
  return sc('a_kin', {
    frage: T`Elektrode mit $i_0 = ${zahl(i0 * 1000)}\,\mathrm{mA/cm^2}$ und $A = ${Q(a, 'cm2')}$, $25\,^\circ\mathrm C$. Ladungsdurchtrittswiderstand?`,
    ok: o(r, T`$R_{ct} = \frac{U_T}{i_0A}$ mit $U_T = 25.7\,\mathrm{mV}$.`),
    falsch: [o(0.0257 / i0, T`Fl\u00e4che vergessen: $R_{ct}$ in $\Omega\,\mathrm{cm^2}$.`), o(2 * 0.0257 / (i0 * a), T`$2U_T$ aus Tafel eingesetzt, f\u00fcr kleine $\eta$ gilt $U_T$.`), o(25.7 / (i0 * a), 'mV nicht in V umgerechnet.')],
    hinweis: 'Butler-Volmer bei kleiner \u00dcberspannung: linear wie ein Widerstand.', zw: T`$I_0 = i_0A = ${fA(i0 * a)}$.`,
    weg: [T`$R_{ct} = \frac{0.0257}{${zahl(i0 * a)}} = ${fR(r)}$.`, 'Bsp. 5.2: 100 cm2, 1 mA/cm2 gibt 0.257 Ohm. Oberfl\u00e4che x100 gibt Rct /100.'],
    chk: {orakel: 'ad_rct', i0, a}, min: 2});
};

GEN.ad_tafel = () => {
  const i0 = pick([0.1, 0.5, 1, 2]), eta = pick([100, 150, 200, 250]) / 1000;
  const i = i0 * Math.exp(eta / (2 * 0.0257));
  const o = (x, warum) => ({text: M(`i = ${Q(x, 'mA/cm^2')}`), wert: x, warum});
  return sc('a_kin', {
    frage: T`$i_0 = ${zahl(i0)}\,\mathrm{mA/cm^2}$, \u00dcberspannung $\eta = ${Q(eta * 1000, 'mV')}$ (Tafel-Bereich, $25\,^\circ\mathrm C$). Stromdichte?`,
    ok: o(i, T`$i = i_0\,e^{\eta/(2U_T)}$.`),
    falsch: [o(i0 * Math.exp(eta / 0.0257), T`Faktor 2 im Exponenten vergessen.`), o(i0 * eta / 0.0257, 'Linear gerechnet: gilt nur f\u00fcr kleine \u00dcberspannung.'), o(i0 * Math.pow(10, eta / 0.059), '59 mV pro Dekade gilt f\u00fcr Nernst, Tafel hier 118 mV pro Dekade.')],
    hinweis: '118 mV pro Dekade.', zw: T`$\frac{\eta}{2U_T} = ${zahl(eta / 0.0514, 3)}$.`,
    weg: [T`$i = ${zahl(i0)}\cdot e^{${zahl(eta / 0.0514, 3)}} = ${Q(i, 'mA/cm^2')}$.`, 'Bsp. 5.2: 200 mV gibt rund 49 mA/cm2.'],
    chk: {orakel: 'ad_tafel', i0, eta}, min: 2});
};

GEN.ad_cdl = () => {
  const er = pick([4, 6, 8, 10]), d = pick([0.3, 0.5, 1]);
  const c = 8.854e-12 * er / (d * 1e-9) * 100; // uF/cm2
  const o = (x, warum) => ({text: M(`\\frac{C_{dl}}{A} = ${Q(x, 'uF/cm^2')}`), wert: x, warum});
  return sc('a_kin', {
    frage: T`Doppelschicht mit $d = ${zahl(d)}\,\mathrm{nm}$, $\varepsilon_r = ${er}$. Kapazit\u00e4t pro Fl\u00e4che?`,
    ok: o(c, T`$\frac{C}{A} = \frac{\varepsilon_0\varepsilon_r}{d}$, $1\,\mathrm{F/m^2} = 100\,\mu\mathrm{F/cm^2}$.`),
    falsch: [o(c / 100, T`F/m$^2$ falsch umgerechnet: $1\,\mu\mathrm F/\mathrm{cm^2} = 0.01\,\mathrm F/\mathrm m^2$.`), o(c / er, T`$\varepsilon_r$ vergessen.`), o(c * 10, 'nm falsch umgerechnet.')],
    hinweis: 'Plattenkondensator.', zw: T`$\frac{8.854\cdot10^{-12}\cdot${er}}{${zahl(d)}\cdot10^{-9}} = ${zahl(c / 100, 3)}\,\mathrm{F/m^2}$.`,
    weg: [T`$${zahl(c / 100, 3)}\,\mathrm{F/m^2} = ${Q(c, 'uF/cm^2')}$.`, 'Bsp. 5.3: 0.5 nm, 6 gibt 10.6 uF/cm2.'],
    chk: {orakel: 'ad_cdl', er, d}, min: 2});
};
EINH['uF/cm^2'] = T`\mu\mathrm{F/cm^2}`;

GEN.ad_diff = () => {
  const dd = pick([1e-14, 1e-13, 1e-12]), l = pick([0.1, 0.5, 1, 5, 10]);
  const t = Math.pow(l * 1e-6, 2) / dd;
  const o = (x, warum) => ({text: M(`t \\approx ${fS(x)}`), wert: x, warum});
  return sc('a_kin', {
    frage: T`Partikel mit Diffusionsweg $L = ${zahl(l)}\,\mu\mathrm m$, $D = ${sci(dd)}\,\mathrm{m^2/s}$. Typische Diffusionszeit?`,
    ok: o(t, T`$t \approx \frac{L^2}{D}$.`),
    falsch: [o(l * 1e-6 / dd, T`$L$ nicht quadriert.`), o(Math.pow(l * 1e-3, 2) / dd, T`$\mu$m als mm gerechnet.`), o(t / 4, 'Den halben Weg quadriert.')],
    hinweis: 'Halbe Partikelgr\u00f6sse: viermal schneller.', zw: T`$L^2 = ${sci(Math.pow(l * 1e-6, 2))}\,\mathrm{m^2}$.`,
    weg: [T`$t = \frac{${sci(Math.pow(l * 1e-6, 2))}}{${sci(dd)}} = ${fS(t)}$.`, 'Bsp. 5.4: 5 um, 1e-14 gibt 2500 s.'],
    chk: {orakel: 'ad_diff', l, dd}, min: 1});
};

GEN.ad_sprung = () => {
  const r0 = pick([0.5, 0.6, 1, 2]) / 1000, r1 = pick([0.5, 0.65, 1, 1.5]) / 1000, tau = pick([5, 10, 20, 30]), i = pick([50, 100, 150, 200]), k = pick([0.5, 1, 2, 3]);
  const t = k * tau, du = r0 * i + r1 * i * (1 - Math.exp(-t / tau));
  const o = (x, warum) => ({text: M(`\\Delta U = ${Q(x * 1000, 'mV')}`), wert: x, warum});
  return sc('a_kin', {
    frage: T`Zelle mit $R_0 = ${fR(r0)}$, $R_1 = ${fR(r1)}$, $\tau = R_1C_1 = ${Q(tau, 's')}$. Stromsprung auf $${fA(i)}$. Spannungseinbruch nach $t = ${Q(t, 's')}$?`,
    ok: o(du, T`$\Delta U = R_0I + R_1I\,(1 - e^{-t/\tau})$.`),
    falsch: [o((r0 + r1) * i, 'Endwert: gilt erst nach 5 tau.'), o(r0 * i, 'Nur der sofortige Sprung.'), o(r0 * i + r1 * i * Math.exp(-t / tau), T`$e^{-t/\tau}$ statt $1 - e^{-t/\tau}$.`)],
    hinweis: 'Sofort R0 I, dann l\u00e4dt sich das RC-Glied auf.', zw: T`$1 - e^{-${zahl(k)}} = ${zahl(1 - Math.exp(-k), 3)}$.`,
    weg: [T`$\Delta U = ${Q(r0 * i * 1000, 'mV')} + ${Q(r1 * i * 1000, 'mV')}\cdot${zahl(1 - Math.exp(-k), 3)} = ${Q(du * 1000, 'mV')}$.`, 'Bsp. 5.5: 60 mV sofort, 101 mV nach 10 s.'],
    chk: {orakel: 'ad_sprung', r0, r1, tau, i, t}, min: 2});
};

// ---------- Kap. 7 Alterung, Dimensionierung ----------
GEN.ad_arr = () => {
  const t1 = pick([15, 18, 20, 25]), t2 = t1 + pick([10, 15, 17, 20]), ea = pick([40, 50, 60]) * 1000;
  const f = Math.exp(ea / R_G * (1 / (t1 + 273.15) - 1 / (t2 + 273.15)));
  const o = (x, warum) => ({text: M(`f = ${zahl(x, 3)}`), wert: x, warum});
  return sc('a_dim', {
    frage: T`Kalendarische Alterung mit $E_a = ${zahl(ea / 1000)}\,\mathrm{kJ/mol}$: Um welchen Faktor altert die Zelle bei $${fT(t2)}$ schneller als bei $${fT(t1)}$?`,
    ok: o(f, T`$f = \exp\left[\frac{E_a}{R}\left(\frac1{T_1} - \frac1{T_2}\right)\right]$, $T$ in K.`),
    falsch: [o(Math.exp(ea / R_G * (1 / t1 - 1 / t2)), 'In Grad Celsius gerechnet.'), o(Math.pow(2, (t2 - t1) / 10), 'Faustregel +10 K gleich x2 statt Arrhenius.'), o(1 / f, 'Kehrwert.')],
    hinweis: 'Kelvin!', zw: T`$\frac1{T_1} - \frac1{T_2} = ${sci(1 / (t1 + 273.15) - 1 / (t2 + 273.15), 3)}\,\mathrm{K^{-1}}$.`,
    weg: [T`$f = \exp(${zahl(ea / R_G * (1 / (t1 + 273.15) - 1 / (t2 + 273.15)), 3)}) = ${zahl(f, 3)}$.`, 'Bsp. 7.1: 18 auf 35 Grad gibt etwa 3.1. Nach n Jahren w\u00e4chst der Verlust mit Wurzel n.'],
    chk: {orakel: 'ad_arr', ea, t1, t2}, min: 2});
};

GEN.ad_dim = () => {
  const wnutz = pick([5, 8, 10, 12]), dod = pick([0.8, 0.85, 0.9]), eta = pick([0.9, 0.95]), soh = 0.8, usys = pick([48, 51.2]), uz = 3.2, qz = pick([100, 150, 280]);
  const wn = wnutz / (dod * eta * soh), ns = Math.round(usys / uz), np = Math.ceil(wn * 1000 / (ns * uz * qz) - 1e-9);
  const o = (x, warum) => ({text: T`$W_N = ${fkWh(x[0])}$, ${x[1]}s${x[2]}p`, wert: x, warum});
  return sc('a_dim', {
    frage: T`Nutzbar $${fkWh(wnutz)}$, $DoD = ${pc(dod)}$, $\eta = ${pc(eta)}$, Lebensende bei $SoH = 80\,\%$. System $${fV(usys)}$ aus LFP-Zellen $3.2\,\mathrm V$, $${fAh(qz)}$. N\u00f6tige Nennenergie und Verschaltung?`,
    ok: o([wn, ns, np], T`$W_N = \frac{W_{nutz}}{DoD\,\eta\,SoH_{EoL}}$, $n_p$ aufrunden.`),
    falsch: [o([wnutz / dod, ns, Math.ceil(wnutz / dod * 1000 / (ns * uz * qz) - 1e-9)], 'Nur DoD ber\u00fccksichtigt, Wirkungsgrad und Alterung fehlen.'),
      o([wnutz * dod * eta * soh, ns, Math.max(1, np - 1)], 'Multipliziert statt geteilt: Der Speicher muss gr\u00f6sser werden.'),
      o([wn, np, ns], 'ns und np vertauscht.')],
    hinweis: 'Reserven f\u00fcr DoD, Wirkungsgrad und Alterung.', zw: T`$n_s = \frac{${zahl(usys)}}{3.2} = ${ns}$.`,
    weg: [T`$W_N = \frac{${wnutz}}{${zahl(dod)}\cdot${zahl(eta)}\cdot0.8} = ${fkWh(wn)}$.`, T`$n_p \ge \frac{${zahl(wn * 1000, 4)}\,\mathrm{Wh}}{${ns}\cdot3.2\cdot${qz}} = ${zahl(wn * 1000 / (ns * uz * qz), 3)}$, also $${np}$. Bsp. 7.5: 8 kWh gibt 12.4 kWh, 16s1p.`],
    chk: {orakel: 'ad_dim', wnutz, dod, eta, soh, usys, uz, qz}, min: 3});
};

GEN.ad_dt = () => {
  const m = pick([1, 2, 3.9, 5]), c = pick([900, 1000, 1100]), q = pick([5, 10, 15.5, 20]), th = pick([1, 2, 4]);
  const dt = q * th * 3600 / (m * c);
  const o = (x, warum) => ({text: M(`\\Delta T = ${fK(x)}`), wert: x, warum});
  return sc('a_dim', {
    frage: T`Zelle $${Q(m, 'kg')}$, $c = ${zahl(c)}\,\mathrm{J/(kg\,K)}$, W\u00e4rmeleistung $${fW(q)}$ w\u00e4hrend $${Q(th, 'h')}$, ohne W\u00e4rmeabgabe. Erw\u00e4rmung?`,
    ok: o(dt, T`$\Delta T = \frac{\dot Q\,t}{mc}$, $t$ in s.`),
    falsch: [o(q * th / (m * c), 'Stunden nicht in Sekunden umgerechnet.'), o(q * th * 60 / (m * c), 'Stunden als Minuten gerechnet.'), o(q * th * 3600 / c, 'Masse vergessen.')],
    hinweis: 'Energie = Leistung mal Zeit, dann durch W\u00e4rmekapazit\u00e4t.', zw: T`$Q = ${zahl(q)}\cdot${th * 3600} = ${fJ(q * th * 3600)}$.`,
    weg: [T`$\Delta T = \frac{${zahl(q * th * 3600)}}{${zahl(m)}\cdot${c}} = ${fK(dt)}$.`, 'Bsp. 7.4: 15.5 W, 2 h, 3.9 kg gibt 29 K.'],
    chk: {orakel: 'ad_dt', m, c, q, th}, min: 1});
};

// ---------- Kap. 8 bis 11 ----------
GEN.ad_heim = () => {
  const wab = pick([5, 6, 7.7, 9]), el = pick([0.95, 0.97]), ee = pick([0.95, 0.97]), pb = pick([0.25, 0.27, 0.3]), pe = pick([0.06, 0.08, 0.1]);
  const wl = wab / (el * ee), n = wab * pb - wl * pe;
  const o = (x, warum) => ({text: T`$W_{lad} = ${fkWh(x[0])}$, Nutzen $${zahl(x[1], 3)}\,\mathrm{CHF}$ pro Tag`, wert: x, warum});
  return sc('a_anw', {
    frage: T`Heimspeicher gibt pro Tag $${fkWh(wab)}$ ab. $\eta_{lad} = ${pc(el)}$, $\eta_{ent} = ${pc(ee)}$. Bezug kostet $${zahl(pb)}\,\mathrm{CHF/kWh}$, Einspeisung bringt $${zahl(pe)}\,\mathrm{CHF/kWh}$. Ladeenergie und Nutzen pro Tag?`,
    ok: o([wl, n], T`$W_{lad} = \frac{W_{ab}}{\eta_{lad}\eta_{ent}}$, Nutzen $= W_{ab}\,p_{Bezug} - W_{lad}\,p_{Einsp}$.`),
    falsch: [o([wab, wab * (pb - pe)], 'Wirkungsgrade vergessen.'), o([wab * el * ee, wab * pb - wab * el * ee * pe], 'Mit den Wirkungsgraden multipliziert statt geteilt.'), o([wl, wab * pb], 'Entgangene Einspeiseverg\u00fctung vergessen.')],
    hinweis: 'Der Solarstrom f\u00fcr die Ladung h\u00e4tte sonst eingespeist werden k\u00f6nnen.', zw: T`$W_{lad} = ${fkWh(wl)}$.`,
    weg: [T`Nutzen $= ${zahl(wab)}\cdot${zahl(pb)} - ${zahl(wl, 3)}\cdot${zahl(pe)} = ${zahl(n, 3)}\,\mathrm{CHF}$.`, 'Bsp. 8.1: 7.7 kWh gibt rund 1.40 CHF pro Tag, \u00fcber 15 Jahre etwa 5200 CHF.'],
    chk: {orakel: 'ad_heim', wab, el, ee, pb, pe}, min: 2});
};

GEN.ad_flow = () => {
  const c = pick([1.5, 1.6, 2]), ds = pick([0.7, 0.8, 0.9]), u = 1.26, w = pick([10, 12.8, 50, 100]);
  const wl = c * F_AH * ds * u, vol = w * 1000 / (wl / 2);
  const o = (x, warum) => ({text: T`$${zahl(x[0], 3)}\,\mathrm{Wh/l}$ pro L\u00f6sung, $V = ${Q(x[1], 'l')}$`, wert: x, warum});
  return sc('a_anw', {
    frage: T`Vanadium-Flow: $c = ${zahl(c)}\,\mathrm{mol/l}$, genutzter SoC-Hub $${pc(ds)}$, $U = 1.26\,\mathrm V$. Energie pro Liter einer L\u00f6sung, und wie viel Elektrolyt insgesamt (beide Tanks) f\u00fcr $${fkWh(w)}$?`,
    ok: o([wl, vol], T`$c\cdot26.8\cdot\Delta SoC\cdot U$, f\u00fcr beide Tanks durch 2.`),
    falsch: [o([wl, w * 1000 / wl], 'Nur ein Tank: Es braucht Anolyt und Katholyt.'), o([c * F_AH * u, w * 1000 / (c * F_AH * u / 2)], 'SoC-Hub vergessen.'), o([wl / 1000, vol * 1000], 'Wh und kWh vermischt.')],
    hinweis: 'Ladung pro Liter aus Faraday, mal Spannung.', zw: T`$${zahl(c)}\cdot26.8\cdot${zahl(ds)} = ${zahl(c * F_AH * ds, 3)}\,\mathrm{Ah/l}$.`,
    weg: [T`$${zahl(wl, 3)}\,\mathrm{Wh/l}$, beide Tanks $${zahl(wl / 2, 3)}\,\mathrm{Wh/l}$, $V = ${Q(vol, 'l')}$.`, 'Bsp. 9.4: 1.6 mol/l, 80 % gibt 43 Wh/l, 12.8 kWh brauchen rund 590 l.'],
    chk: {orakel: 'ad_flow', c, ds, u, w}, min: 2});
};

GEN.ad_h2 = () => {
  const m = pick([0.5, 1, 2, 5]), u = pick([1.8, 1.9, 2.0, 2.2]);
  const n = m * 1000 / 2.016, q = 2 * n * F_AH, w = u * q / 1000, eta = 33.3 * m / w;
  const o = (x, warum) => ({text: T`$W_{el} = ${fkWh(x[0])}$, $\eta = ${pc(x[1])}$`, wert: x, warum});
  return sc('a_anw', {
    frage: T`Ein Elektrolyseur erzeugt $${Q(m, 'kg')}$ Wasserstoff bei $${fV(u)}$ Zellspannung. Elektrische Energie und Wirkungsgrad (Heizwert $33.3\,\mathrm{kWh/kg}$)?`,
    ok: o([w, eta], T`$Q = 2\,n(\mathrm{H_2})\,F$, $W = UQ$, $\eta = \frac{33.3\,m}{W}$.`),
    falsch: [o([w / 2, 2 * eta], T`$z = 2$ vergessen: Pro $\mathrm{H_2}$ zwei Elektronen.`), o([1.23 * q / 1000, 33.3 * m / (1.23 * q / 1000)], 'Mit 1.23 V gerechnet: Real braucht es mehr Spannung.'), o([1.48 * q / 1000, 33.3 * m / (1.48 * q / 1000)], 'Mit 1.48 V (thermoneutral) gerechnet: Gegeben ist die reale Zellspannung.')],
    hinweis: T`$M(\mathrm{H_2}) = 2.016\,\mathrm{g/mol}$, $F = 26.8\,\mathrm{Ah/mol}$.`, zw: T`$n = ${zahl(n, 4)}\,\mathrm{mol}$, $Q = ${zahl(q / 1000, 4)}\,\mathrm{kAh}$.`,
    weg: [T`$W = ${zahl(u)}\cdot${zahl(q / 1000, 4)}\,\mathrm{kAh} = ${fkWh(w)}$.`, T`$\eta = \frac{${zahl(33.3 * m, 3)}}{${zahl(w, 3)}} = ${pc(eta)}$. Bsp. 10.1: 1 kg, 1.9 V gibt 50.5 kWh, 66 %.`],
    chk: {orakel: 'ad_h2', m, u}, min: 2});
};

GEN.ad_li = () => {
  const q = pick([50, 100, 250, 280]), nz = pick([8, 16, 32]);
  const n = q / F_AH, li = n * 6.94 * nz / 1000, fe = n * 55.85 * nz / 1000;
  const o = (x, warum) => ({text: T`Li $${fg(x[0] * 1000)}$, Fe $${fg(x[1] * 1000)}$`, wert: x, warum});
  return sc('a_anw', {
    frage: T`LFP-Heimspeicher aus $${nz}$ Zellen mit je $${fAh(q)}$. Wie viel Lithium und Eisen stecken mindestens darin?`,
    ok: o([li, fe], T`$n(\mathrm{Li}) \ge \frac{Q}{F}$, bei LFP $n(\mathrm{Fe}) = n(\mathrm{Li})$.`),
    falsch: [o([li / nz, fe / nz], 'Nur eine Zelle gerechnet.'), o([li * 3600 / 1000, fe * 3600 / 1000], 'Ah in As umgerechnet, aber F in Ah/mol verwendet.'), o([fe, li], 'Molmassen vertauscht.')],
    hinweis: 'Pro Li+ ein Elektron.', zw: T`$n = \frac{${q}}{26.8} = ${zahl(n, 3)}\,\mathrm{mol}$ pro Zelle.`,
    weg: [T`Li: $${zahl(n, 3)}\cdot6.94\cdot${nz} = ${fg(li * 1000)}$. Fe: $${zahl(n, 3)}\cdot55.85\cdot${nz} = ${fg(fe * 1000)}$.`, 'Bsp. 11.3: 16 x 250 Ah gibt 1 kg Li, 8.3 kg Fe. Real mehr (Reserve, SEI).'],
    chk: {orakel: 'ad_li', q, nz}, min: 2});
};

GEN.ad_prim = () => {
  const p = pick([1, 5, 10, 20, 50]);
  return textSc('a_anw', T`Ein Batteriespeicher soll $\pm${p}\,\mathrm{MW}$ Prim\u00e4rregelleistung anbieten. Wie viel Energie muss er in jede Richtung vorhalten?`,
    [T`$${zahl(p * 0.25)}\,\mathrm{MWh}$`, 'Volle Leistung mindestens 15 min = 0.25 h halten, nach oben und unten.'],
    [[T`$${zahl(p)}\,\mathrm{MWh}$`, 'Eine Stunde ist zu viel: gefordert sind 15 min.'], [T`$${zahl(p * 30 / 3600, 3)}\,\mathrm{MWh}$`, '30 s ist die Zeit bis zur vollen Leistung, nicht die Haltedauer.'], [T`$${zahl(p * 0.5)}\,\mathrm{MWh}$`, 'Beide Richtungen addiert: Pro Richtung reicht P mal 0.25 h.']],
    'Prim\u00e4rregelung: volle Leistung in 30 s, mindestens 15 min, Totband 10 mHz.', T`$E = P\cdot0.25\,\mathrm h$.`, ['Je Richtung P mal 0.25 h. Verg\u00fctet wird die vorgehaltene Leistung.']);
};

// ---------- Richtig oder falsch, Teil Energiespeicher ----------
const RF_AD = {
  a_kenn: [
    ['Die Anode ist die negative Elektrode, benannt nach dem Entladen.', true, 'Beim Entladen wird sie oxidiert.'],
    ['Beim Laden heisst die negative Elektrode Kathode.', false, 'Die Namen gelten immer nach dem Entladen.'],
    ['Bei maximaler Leistung ist der Wirkungsgrad 50 %.', true, 'U = U0/2, die H\u00e4lfte wird in Ri verheizt.'],
    ['Leistungszellen haben mehr Wh/kg als Energiezellen.', false, 'D\u00fcnne Elektroden: mehr Leistung, aber weniger Energie (Ragone).'],
    ['Wh/kg auf Systemebene ist immer kleiner als auf Zellebene.', true, 'Geh\u00e4use, BMS, K\u00fchlung speichern nichts.'],
    ['Eine Prim\u00e4rzelle ist wiederaufladbar.', false, 'Prim\u00e4r: nicht ladbar. Sekund\u00e4r = Akku.']],
  a_vers: [
    ['In Serie bestimmt die Zelle mit der kleinsten Kapazit\u00e4t die nutzbare Ladung.', true, 'Sie ist zuerst leer.'],
    ['Parallel liefert die Zelle mit dem gr\u00f6sseren Innenwiderstand mehr Strom.', false, 'Umgekehrt: Strom teilt sich umgekehrt zum Widerstand.'],
    [T`$n_s s\,n_p p$: $R = \frac{n_s}{n_p}R_Z$.`, true, 'Serie addiert, parallel teilt.'],
    ['In einer Mischschaltung bestimmt der schw\u00e4chste Parallelblock die Kapazit\u00e4t des Strangs.', true, 'Erst Bl\u00f6cke addieren, dann das Minimum.'],
    ['\u00c4quivalente Vollzyklen = Anzahl Ladevorg\u00e4nge.', false, 'Summe der entnommenen Ladung durch QN.']],
  a_mech: [
    ['Beim Pumpspeicher teilt man durch den Pumpenwirkungsgrad, um die Ladeenergie zu erhalten.', true, 'Laden braucht mehr als gespeichert.'],
    ['Halbe Drehzahl beim Schwungrad gibt halbe Energie.', false, 'W ~ omega^2: ein Viertel bleibt, 75 % nutzbar.'],
    ['Kohlefaser ist f\u00fcr Schwungr\u00e4der besser als Stahl, weil sigma/rho gr\u00f6sser ist.', true, 'w_m,max = K sigma/rho.'],
    ['Pumpspeicher erreichen einen Umlaufwirkungsgrad von 70 bis 85 %.', true, 'eta_P mal eta_T.'],
    ['Ein Ring hat das Tr\u00e4gheitsmoment J = 1/2 m r^2.', false, 'Ring m r^2, Scheibe 1/2 m r^2.']],
  a_netz: [
    ['Weniger Synchrongeneratoren verkleinern H, die Frequenz f\u00e4llt schneller.', true, 'df/dt ~ 1/H.'],
    ['Adiabatische Verdichtung braucht weniger Arbeit als isotherme.', false, 'Mehr Arbeit, weil die Luft heiss wird.'],
    ['Diabatische Druckluftspeicher (Huntorf) erreichen rund 42 %.', true, 'McIntosh 54 %, A-CAES Ziel 60 bis 70 %.'],
    ['Bei der Temperatur nach Verdichtung darf man in Grad Celsius rechnen.', false, 'Nur Kelvin.'],
    ['A-CAES speichert die Verdichtungsw\u00e4rme.', true, 'Darum ohne Gas beim Entspannen.']],
  a_chem: [
    ['1 mol Elektronen entspricht 26.8 Ah.', true, 'F = 96 485 C/mol / 3600.'],
    ['Lithium \u00e4ndert beim Laden seine Oxidationszahl.', false, 'Li bleibt +1, das \u00dcbergangsmetall \u00e4ndert sich.'],
    ['EN-Differenz \u00fcber 1.7 bedeutet Ionenbindung.', true, 'Unter 0.5 unpolar, 0.5 bis 1.7 polar.'],
    ['CO2 ist ein polares Molek\u00fcl.', false, 'Polare Bindungen, aber symmetrisch.'],
    ['PF5 + H2O zu POF3 + 2HF ist eine Redoxreaktion.', false, 'Keine Oxidationszahl \u00e4ndert sich.'],
    ['EC hat eine grosse Permittivit\u00e4t und l\u00f6st das Salz, DMC macht den Elektrolyten d\u00fcnnfl\u00fcssig.', true, 'EC eps_r 90, fest; DMC 3.1.'],
    ['Wasser eignet sich als Elektrolyt f\u00fcr Li-Ionen-Zellen.', false, 'Zersetzt sich ab 1.23 V, LiPF6 bildet HF.']],
  a_thermo: [
    ['Das Paar mit dem negativeren Potential ist der Minuspol.', true, 'Es wird oxidiert und gibt Elektronen ab.'],
    ['Potentiale multipliziert man mit den st\u00f6chiometrischen Faktoren.', false, 'Nur Delta G skaliert, E nicht.'],
    ['In der Nernst-Gleichung haben Feststoffe die Aktivit\u00e4t 1.', true, 'Gel\u00f6st c, Gas p in bar.'],
    ['LFP hat eine flache OCV, weil zwei Phasen nebeneinander vorliegen.', true, 'Wie Eiswasser bei 0 Grad.'],
    ['Die reversible W\u00e4rme ist immer positiv.', false, 'Sie wechselt mit dem Strom das Vorzeichen, RiI^2 ist immer positiv.'],
    ['Die thermoneutrale Spannung von Wasser ist 1.48 V.', true, 'Aus Delta H.']],
  a_kin: [
    ['Im Nyquist-Diagramm ist der linke Schnittpunkt mit der Re-Achse R0.', true, 'Bei hoher Frequenz schliesst Cdl kurz.'],
    ['Der Halbkreisscheitel liegt bei f = 1/(RC).', false, 'Bei omega = 1/(RC).'],
    ['Eine 45-Grad-Gerade bei tiefen Frequenzen zeigt Diffusion.', true, 'Warburg.'],
    ['Halbe Partikelgr\u00f6sse macht die Diffusion viermal schneller.', true, 't ~ L^2.'],
    ['Tafel-Steigung bei 25 Grad: 59 mV pro Dekade.', false, '2UT ln10 = 118 mV pro Dekade.'],
    ['Der Innenwiderstand h\u00e4ngt von der Pulsdauer ab.', true, 'R0 sofort, R0 + R1 nach langer Zeit.']],
  a_dim: [
    ['+10 K verdoppelt etwa die kalendarische Alterung.', true, 'Ea etwa 50 kJ/mol.'],
    ['SEI-Verlust w\u00e4chst linear mit der Zeit.', false, 'Mit Wurzel t.'],
    ['Li-Plating droht bei K\u00e4lte, Schnellladen und hohem SoC.', true, 'Darum bei K\u00e4lte langsam laden.'],
    ['CC-CV braucht die CV-Phase wegen Ri I.', true, 'Die Klemmenspannung erreicht die Grenze, bevor die Zelle voll ist.'],
    ['Coulomb-Z\u00e4hlung driftet nicht.', false, 'Messfehler summieren sich, nachkalibrieren.'],
    ['np rundet man ab.', false, 'Aufrunden, sonst reicht die Energie nicht.']],
  a_anw: [
    ['Fahrzeuge brauchen 70 bis 75 % der Li-Ionen-Zellen weltweit.', true, 'Station\u00e4r etwa 15 %, portabel etwa 5 %.'],
    ['Prim\u00e4rregelung: volle Leistung in 30 s, mindestens 15 min halten.', true, 'Totband 10 mHz.'],
    ['Beim Redox-Flow sind Energie und Leistung gekoppelt.', false, 'Getrennt: Tank und Zellfl\u00e4che.'],
    ['Na-Ionen-Zellen nutzen Aluminium auf beiden Seiten.', true, 'Na legiert nicht mit Al.'],
    ['Die Kette Strom zu H2 zu Strom erreicht etwa 30 %.', true, '0.65 x 0.9 x 0.5.'],
    ['Die Brennstoffzelle ist durch Carnot begrenzt.', false, 'Theoretisch 83 % aus Delta G / Delta H.'],
    ['EU 2023/1542 verlangt 80 % Li-R\u00fcckgewinnung ab 2031.', true, '50 % ab 2027, Batteriepass ab 2027.'],
    ['Pyrometallurgie gewinnt das Lithium zur\u00fcck.', false, 'Li landet in der Schlacke, Hydro gewinnt auch Li.'],
    ['Der Doppelschichtkondensator speichert Ladung ohne Redoxreaktion.', true, 'Darum Millionen Zyklen.'],
    ['NiCd hat einen Memory-Effekt.', true, 'Und Cd ist in der EU weitgehend verboten.']]
};
for (const th of Object.keys(RF_AD)) { RF[th] = RF_AD[th]; GEN['rf_' + th] = () => rf(th); }

// ---------- Ketten Teil Energiespeicher ----------
GEN.k_ad_heim = () => kette('a_dim', 'Heimspeicher auslegen und pr\u00fcfen', 'Ein LFP-Heimspeicher f\u00fcr ein Einfamilienhaus, durchgerechnet von der Auslegung bis zur Rendite.',
  [GEN.ad_dim(), GEN.ad_arr(), GEN.ad_dt(), GEN.ad_heim()]);
GEN.k_ad_mech = () => kette('a_mech', 'Mechanische Speicher im Netz', 'Pumpspeicher, Schwungrad und Netztr\u00e4gheit im Vergleich.',
  [GEN.ad_pump(), GEN.ad_schwung(), GEN.ad_dw(), GEN.ad_netz()]);
GEN.k_ad_chem = () => kette('a_chem', 'Von der Reaktion zur Zelle', 'Faraday, Spannung und Energie einer Zelle.',
  [GEN.ad_qth(), GEN.ad_masse(), GEN.ad_wth(), GEN.ad_nernst()]);
GEN.k_ad_h2 = () => kette('a_anw', 'Wasserstoff und Rohstoffe', 'Elektrolyse, Prim\u00e4rregelung und Rohstoffe.',
  [GEN.ad_h2(), GEN.ad_prim(), GEN.ad_li(), GEN.ad_flow()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
