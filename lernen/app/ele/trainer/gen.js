// Zufallsaufgaben fuer den ele-Trainer, Teil 1 (Skript, Kap. 1 bis 7) und Teil 2 (Folien L.). Bezeichnungen nach Skript und Folien.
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
const fA = i => (Math.abs(i) < 1 ? Q(i * 1000, 'mA') : Q(i, 'A'));
const fW = p => (Math.abs(p) >= 1e4 ? Q(p / 1000, 'kW') : Math.abs(p) < 1 ? Q(p * 1000, 'mW') : Q(p, 'W'));
const fVA = p => (Math.abs(p) >= 1e4 ? Q(p / 1000, 'kVA') : Q(p, 'VA'));
const fHz = f => (f >= 1e6 ? Q(f / 1e6, 'MHz') : f >= 1000 ? Q(f / 1000, 'kHz') : Q(f, 'Hz'));
const fH = l => (l < 1e-3 ? Q(l * 1e6, 'uH') : l < 1 ? Q(l * 1e3, 'mH') : Q(l, 'H'));
const fT = t => (t < 1e-6 ? Q(t * 1e9, 'ns') : t < 1e-3 ? Q(t * 1e6, 'us') : t < 1 ? Q(t * 1e3, 'ms') : Q(t, 's'));
const fE = e => (e < 1e-3 ? Q(e * 1e6, 'uJ') : e < 1 ? Q(e * 1e3, 'mJ') : Q(e, 'J'));
const fR = r => (r < 1 ? Q(r * 1000, 'mOhm') : Q(r, 'Ohm'));
const fC = c => (c < 1e-6 ? Q(c * 1e9, 'nF') : Q(c * 1e6, 'uF'));
const fG = g => Q(g, 'deg');
const fZ = x => zahl(x);
const deg = rad => rad * 180 / PI;

// ---------- 1.2 Mittelwert und Effektivwert ----------
B.effkomp = ({dc, a1, a3}, fig) => {
  const ok = Math.sqrt(dc * dc + a1 * a1 / 2 + a3 * a3 / 2);
  const o = (w, warum) => ({text: M(fA(w)), wert: w, warum});
  return sc('eff', {
    fig: fig ? '' : T`$i(t) = ${fZ(dc)}\,\mathrm A + ${fZ(a1)}\,\mathrm A \cdot \sin(\omega t) + ${fZ(a3)}\,\mathrm A \cdot \sin(3\omega t + 30^\circ)$`,
    frage: T`Wie gross ist der Effektivwert $I_{eff}$ dieses Stroms?`,
    ok: o(ok, 'Gleichanteil und die Effektivwerte der Harmonischen quadratisch addieren.'),
    falsch: [o(Math.sqrt(dc * dc + a1 * a1 + a3 * a3), T`Amplituden statt Effektivwerte: Jede Harmonische z\u00e4hlt mit $\frac{\hat X_\nu^2}{2}$.`),
      o(dc + (a1 + a3) / Math.SQRT2, 'Linear addiert. Effektivwerte verschiedener Frequenzen addieren sich quadratisch.'),
      o(Math.sqrt((a1 * a1 + a3 * a3) / 2), 'Den Gleichanteil vergessen. Er z\u00e4hlt voll mit.'),
      o(Math.sqrt(dc * dc + (a1 + a3) ** 2 / 2), 'Die Amplituden der Harmonischen zuerst addiert. Verschiedene Frequenzen addiert man quadratisch.')],
    hinweis: T`Gl. (1.10): $X_{eff} = \sqrt{X_{AV}^2 + \sum \frac{\hat X_\nu^2}{2}}$. Die Phase spielt keine Rolle.`,
    zw: T`$I_{eff}^2 = ${fZ(dc)}^2 + \frac{${fZ(a1)}^2}{2} + \frac{${fZ(a3)}^2}{2}$`,
    weg: [T`$I_{eff}^2 = ${fZ(dc * dc)} + ${fZ(a1 * a1 / 2)} + ${fZ(a3 * a3 / 2)} = ${fZ(ok * ok, 4)}\,\mathrm{A^2}$.`, T`$I_{eff} = ${fA(ok)}$. Die Phase der 3. Harmonischen \u00e4ndert nichts.`],
    chk: {orakel: 'effkomp', dc, a1, a3}, min: 2});
};
GEN.e_komp = () => B.effkomp({dc: pick([0, 2, 5, 10, 20]), a1: pick([10, 15, 20, 30]), a3: pick([2, 3, 4, 5, 8])});

B.puls = ({x1, x2, a}) => {
  const av = a * x1 + (1 - a) * x2, eff = Math.sqrt(a * x1 * x1 + (1 - a) * x2 * x2);
  const txt = w => T`$I_{AV} = ${fA(w[0])}$, $I_{eff} = ${fA(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('eff', {
    frage: T`Ein Strom ist w\u00e4hrend $${pc(a)}$ der Periode $${fA(x1)}$ und sonst $${fA(x2)}$ (Rechteck). Wie gross sind Mittelwert und Effektivwert?`,
    ok: o([av, eff], 'Mittelwert linear gewichtet, Effektivwert quadratisch gewichtet, dann Wurzel.'),
    falsch: [o([av, Math.abs(av)], 'Effektivwert gleich Mittelwert gilt nur f\u00fcr reinen Gleichstrom.'),
      o([av, a * x1 * x1 + (1 - a) * x2 * x2], 'Die Wurzel vergessen: Das ist $I_{eff}^2$ in A\u00b2.'),
      o([(x1 + x2) / 2, eff], 'Ungewichtetes Mittel. Die Zeitanteile z\u00e4hlen.'),
      o([av, Math.sqrt(a) * x1 + Math.sqrt(1 - a) * Math.abs(x2)], 'Wurzeln einzeln gezogen. Erst quadratisch mitteln, dann eine Wurzel.')],
    hinweis: T`Abschnittsweise: $X_{AV} = \frac{1}{T}\int x\,dt$, $X_{eff} = \sqrt{\frac{1}{T}\int x^2\,dt}$.`,
    zw: T`$I_{eff}^2 = ${fZ(a)} \cdot ${fZ(x1)}^2 + ${fZ(1 - a)} \cdot (${fZ(x2)})^2$`,
    weg: [T`$I_{AV} = ${fZ(a)} \cdot ${fZ(x1)} + ${fZ(1 - a)} \cdot (${fZ(x2)}) = ${fA(av)}$.`, T`$I_{eff} = \sqrt{${fZ(a * x1 * x1 + (1 - a) * x2 * x2, 4)}\,\mathrm{A^2}} = ${fA(eff)}$.`],
    chk: {orakel: 'puls', x1, x2, a}, min: 2});
};
GEN.e_puls = () => { const x1 = pick([10, 15, 20, 40]), x2 = pick([0, 0, 5, -5, -10]); return B.puls({x1, x2, a: pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75])}); };

B.trapez = ({xh, tau}) => {
  const ok = xh * Math.sqrt(1 / 3 + 4 / 3 * tau);
  const o = (w, warum) => ({text: M(fA(w)), wert: w, warum});
  return sc('eff', {
    frage: T`Ein trapezf\u00f6rmiger Wechselstrom (wie am DAB) hat den Scheitelwert $\hat I = ${fA(xh)}$. Pro Halbperiode bleibt er w\u00e4hrend $\tau = ${fZ(tau)}\,T$ konstant, sonst verl\u00e4uft er linear. Wie gross ist $I_{eff}$?`,
    ok: o(ok, T`$X_{eff} = \hat X\sqrt{\frac13 + \frac43\frac{\tau}{T}}$.`),
    falsch: [o(xh / Math.SQRT2, T`$\frac{\hat X}{\sqrt2}$ gilt nur f\u00fcr den Sinus.`),
      o(xh / Math.sqrt(3), T`$\frac{\hat X}{\sqrt3}$ ist das Dreieck, also $\tau = 0$.`),
      o(xh * Math.sqrt(1 / 3 + 2 / 3 * tau), 'Das Plateau nur einmal pro Periode gez\u00e4hlt. Es kommt in jeder Halbperiode vor.'),
      o(xh * (1 / 3 + 4 / 3 * tau), 'Die Wurzel vergessen.')],
    hinweis: T`Rampen tragen $\frac{\hat X^2}{3}$ bei, Plateaus $\hat X^2$. Gewichte mit ihren Zeitanteilen: Plateaus zusammen $\frac{2\tau}{T}$.`,
    zw: T`$\frac13 + \frac43 \cdot ${fZ(tau)} = ${fZ(1 / 3 + 4 / 3 * tau, 4)}$`,
    weg: [T`Rampen $1 - 2\cdot${fZ(tau)} = ${fZ(1 - 2 * tau)}$ der Zeit mit $\frac{\hat I^2}{3}$, Plateaus $${fZ(2 * tau)}$ mit $\hat I^2$.`,
      T`$I_{eff} = ${fA(xh)} \cdot \sqrt{${fZ(1 / 3 + 4 / 3 * tau, 4)}} = ${fA(ok)}$.`, T`Kontrolle: $\tau = 0$ gibt $\frac{\hat X}{\sqrt3}$, $\tau = \frac T2$ gibt $\hat X$.`],
    chk: {orakel: 'trapez', xh, tau}, min: 2});
};
GEN.e_trapez = () => B.trapez({xh: pick([5, 6, 8, 10, 20, 50]), tau: pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35])});

const WELLEN = {
  einweg: {name: 'Einweg-gleichgerichteter Sinus (nur positive Halbwellen)', av: 1 / PI, eff: 0.5, avT: T`\frac{\hat I}{\pi}`, effT: T`\frac{\hat I}{2}`},
  zweiweg: {name: 'Zweiweg-gleichgerichteter Sinus (Betrag)', av: 2 / PI, eff: 1 / Math.SQRT2, avT: T`\frac{2\hat I}{\pi}`, effT: T`\frac{\hat I}{\sqrt2}`},
  sinus: {name: 'Reiner Sinus', av: 0, eff: 1 / Math.SQRT2, avT: '0', effT: T`\frac{\hat I}{\sqrt2}`},
  dreieck: {name: 'Dreieck symmetrisch um null', av: 0, eff: 1 / Math.sqrt(3), avT: '0', effT: T`\frac{\hat I}{\sqrt3}`},
  rechteck: {name: T`Rechteck $\pm\hat I$, Tastverh\u00e4ltnis 50 %`, av: 0, eff: 1, avT: '0', effT: T`\hat I`}
};
B.welle = ({art, ih}) => {
  const W = WELLEN[art];
  const txt = w => T`$I_{AV} = ${fA(w[0])}$, $I_{eff} = ${fA(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  const falsch = Object.keys(WELLEN).filter(k => k !== art).map(k => o([WELLEN[k].av * ih, WELLEN[k].eff * ih], `Das sind die Werte f\u00fcr: ${WELLEN[k].name}.`));
  return sc('eff', {frage: T`${W.name} mit Scheitelwert $\hat I = ${fA(ih)}$. Mittelwert und Effektivwert?`,
    ok: o([W.av * ih, W.eff * ih], `${W.name}: AV und eff aus dem RMS-Integral.`), falsch,
    hinweis: T`Halbwellen: $\int_0^\pi \sin = 2$, $\int_0^\pi \sin^2 = \frac{\pi}{2}$. \u00dcber die ganze Periode $2\pi$ mitteln.`,
    zw: T`$I_{AV} = ${W.avT}$`,
    weg: [T`$I_{AV} = ${W.avT} = ${fA(W.av * ih)}$, $I_{eff} = ${W.effT} = ${fA(W.eff * ih)}$.`], chk: {orakel: 'welle', art, ih}, min: 1});
};
GEN.e_welle = () => B.welle({art: pick(Object.keys(WELLEN)), ih: pick([10, 20, 32.5, 50, 100])});

B.klirr = ({u1, u3, u5}) => {
  const eff = Math.sqrt((u1 * u1 + u3 * u3 + u5 * u5) / 2), vz = Math.sqrt((u3 * u3 + u5 * u5) / 2), k = vz / eff;
  const o = (w, warum) => ({text: M(pc(w)), wert: w, warum});
  return sc('eff', {frage: T`Eine Spannung ohne Gleichanteil hat die Amplituden $\hat U_1 = ${fZ(u1)}\,\mathrm V$, $\hat U_3 = ${fZ(u3)}\,\mathrm V$, $\hat U_5 = ${fZ(u5)}\,\mathrm V$. Wie gross ist der Klirrfaktor $k$?`,
    ok: o(k, T`$k = \frac{X_{VZ,eff}}{X_{eff}}$, Verzerrung bezogen auf das ganze Signal.`),
    falsch: [o(vz / (u1 / Math.SQRT2), 'Auf die Grundschwingung bezogen. Das Skript bezieht auf den Gesamt-Effektivwert.'),
      o((u3 + u5) / u1, 'Amplituden linear addiert und auf die Grundschwingung bezogen.'),
      o((u3 + u5) / (u1 + u3 + u5), 'Linear statt quadratisch addiert.'),
      o(1 - (u1 / Math.SQRT2) / eff, T`$1 - \frac{X_1}{X_{eff}}$ ist kein Klirrfaktor.`)],
    hinweis: T`Gl. (1.15) und (1.16): $X_{VZ,eff}$ enth\u00e4lt alles ausser der Grundschwingung, $k = \frac{X_{VZ,eff}}{X_{eff}}$.`,
    zw: T`$U_{eff} = ${fZ(eff, 4)}\,\mathrm V$, $U_{VZ,eff} = ${fZ(vz, 4)}\,\mathrm V$`,
    weg: [T`$U_{eff} = \sqrt{\frac{${fZ(u1)}^2 + ${fZ(u3)}^2 + ${fZ(u5)}^2}{2}} = ${fZ(eff, 4)}\,\mathrm V$.`, T`$U_{VZ,eff} = \sqrt{\frac{${fZ(u3)}^2 + ${fZ(u5)}^2}{2}} = ${fZ(vz, 4)}\,\mathrm V$, $k = ${pc(k)}$.`],
    chk: {orakel: 'klirr', u1, u3, u5}, min: 2});
};
GEN.e_klirr = () => B.klirr({u1: pick([100, 200, 325]), u3: pick([10, 20, 30, 40]), u5: pick([5, 10, 15, 20])});

const EFF_BEGRIFF = [
  {f: 'Was bedeutet der Effektivwert eines periodischen Stroms physikalisch?', ok: ['Der Gleichstrom, der im Widerstand im Mittel dieselbe W\u00e4rmeleistung erzeugt', 'Skript 1.2, Hinweis zum RMS-Wert.'],
    falsch: [['Der zeitliche Mittelwert des Stroms', 'Das ist $I_{AV}$. Ein reiner Wechselstrom hat $I_{AV} = 0$, aber $I_{eff} > 0$.'], [T`Der Scheitelwert geteilt durch $\sqrt2$, f\u00fcr jede Kurvenform`, T`Der Faktor $\sqrt2$ gilt nur f\u00fcr harmonische Signale.`], ['Der gr\u00f6sste Momentanwert in einer Periode', 'Das ist der Scheitelwert.']],
    h: 'Denk an die W\u00e4rme in einem Widerstand.', z: T`$P = R\,I_{eff}^2$.`},
  {f: 'Welche Funktion enth\u00e4lt in ihrer Fourierreihe nur Sinusanteile und hat den Mittelwert null?', ok: [T`Eine ungerade Funktion, $x(t) = -x(-t)$`, 'Punktsymmetrisch zum Ursprung: $a_\\nu = 0$, also auch $a_0 = 0$.'],
    falsch: [[T`Eine gerade Funktion, $x(t) = x(-t)$`, 'Gerade: nur Cosinus und eventuell ein Gleichanteil.'], [T`Eine alternierende Funktion, $x(t) = -x(t + T/2)$`, 'Alternierend: nur ungerade Ordnungszahlen, Sinus und Cosinus m\u00f6glich.'], ['Jede periodische Funktion', 'Nur ungerade Funktionen haben sicher keinen Cosinus- und keinen Gleichanteil.']],
    h: 'Symmetrie zur y-Achse oder zum Ursprung?', z: 'Sinus ist ungerade, Cosinus ist gerade.'},
  {f: T`Ein Signal erf\u00fcllt $x(t) = -x(t + T/2)$. Welche Harmonischen kommen vor?`, ok: [T`Nur ungerade Ordnungszahlen $\nu = 1, 3, 5, \dots$`, 'Alternierende Funktion: positive und negative Halbschwingung haben die gleiche Form.'],
    falsch: [['Nur gerade Ordnungszahlen', 'Umgekehrt.'], ['Nur der Gleichanteil und die Grundschwingung', 'Ein Rechteck ist alternierend und hat viele Harmonische.'], ['Alle Ordnungszahlen, aber kein Sinus', 'Die Symmetrie verbietet gerade Ordnungszahlen, nicht den Sinus.']],
    h: 'Typisches Beispiel: symmetrisches Rechteck.', z: T`Rechteck: $\nu = 1, 3, 5, \dots$`},
  {f: T`Wann ist $\hat X = \sqrt2\,X_{eff}$?`, ok: ['Nur bei harmonischen, also sinusf\u00f6rmigen Signalen', 'Gl. (1.13). F\u00fcr Dreieck gilt $\\sqrt3$, f\u00fcr Rechteck 1.'],
    falsch: [['Bei jedem periodischen Signal', 'Falsch, das ist Aussage 1 der Lernkontrolle.'], ['Bei jedem Signal ohne Gleichanteil', 'Ein Dreieck ohne Gleichanteil hat $\\hat X = \\sqrt3\\,X_{eff}$.'], ['Nur bei Rechtecksignalen', 'Beim Rechteck ist $\\hat X = X_{eff}$.']],
    h: 'Vergleiche Dreieck und Rechteck.', z: 'Der Faktor h\u00e4ngt von der Kurvenform ab.'},
  {f: 'Warum stellt man Amplitudenspektren meist in dB dar?', ok: ['Weil sich die Amplituden der Harmonischen um Gr\u00f6ssenordnungen unterscheiden', 'Gl. (1.9): $20\\log_{10}$ f\u00fcr Str\u00f6me und Spannungen, $10\\log_{10}$ f\u00fcr Leistungen.'],
    falsch: [['Weil dB die Phase mitzeigen', 'dB sind nur Betr\u00e4ge.'], ['Weil die Norm es verlangt', 'Es geht um Lesbarkeit \u00fcber viele Gr\u00f6ssenordnungen.'], ['Weil der Effektivwert in dB linear wird', 'Der Effektivwert ist eine quadratische Summe, dB \u00e4ndert daran nichts.']],
    h: 'Wie gross ist die 49. Harmonische eines Rechtecks im Vergleich zur 1.?', z: 'Faktor 49: etwa $-34\\,\\mathrm{dB}$.'}
];
GEN.e_begriff = () => ausListe('eff', EFF_BEGRIFF);

// ---------- 1.3 Leistungen ----------
const sigText = ({U, I0, I1, phi, I3}) => T`$u(t) = ${fZ(U)}\,\mathrm V\cdot\sqrt2\,\sin(\omega t)$, $i(t) = ${fZ(I0)}\,\mathrm A + ${fZ(I1)}\,\mathrm A\cdot\sin(\omega t - ${fZ(phi)}^\circ) + ${fZ(I3)}\,\mathrm A\cdot\sin(3\omega t)$.`;
const leistWerte = ({U, I0, I1, phi, I3}) => {
  const ieff = Math.sqrt(I0 * I0 + I1 * I1 / 2 + I3 * I3 / 2), P = U * I1 / Math.SQRT2 * Math.cos(phi * PI / 180), S = U * ieff;
  return {ieff, P, S, lam: P / S, Qb: Math.sqrt(Math.max(0, S * S - P * P))};
};
B.leistP = (s, fig) => {
  const w = leistWerte(s), c = Math.cos(s.phi * PI / 180);
  const o = (v, warum) => ({text: M(fW(v)), wert: v, warum});
  return sc('leist', {fig: fig ? '' : sigText(s), frage: 'Welche Wirkleistung wird \u00fcbertragen?',
    ok: o(w.P, 'Nur die Grundschwingung des Stroms hat eine Partnerin in der Spannung.'),
    falsch: [o(w.S * c, T`$S\cos\varphi$ mit dem ganzen Strom. Gleichanteil und 3. Harmonische tragen nichts bei.`),
      o(s.U * Math.SQRT2 * s.I1 * c, 'Scheitelwerte ohne den Faktor $\\frac12$ multipliziert.'),
      o(w.S, 'Das ist die Scheinleistung.'),
      o(s.U * s.I1 / Math.SQRT2 * Math.sin(s.phi * PI / 180), 'Sinus statt Cosinus der Phasenverschiebung.'),
      s.I0 ? o(w.P + s.U * s.I0, 'Der Gleichanteil des Stroms trifft auf keinen Gleichanteil der Spannung, er liefert keine Wirkleistung.') : null],
    hinweis: T`Gl. (1.19): Nur Harmonische gleicher Ordnung erbringen Wirkleistung, $P = \sum U_{\nu,eff}\,I_{\nu,eff}\cos\varphi_\nu$.`,
    zw: T`Die Spannung hat nur $\nu = 1$: $P = U_{eff}\,I_{1,eff}\cos\varphi_1$.`,
    weg: [T`$I_{1,eff} = \frac{${fZ(s.I1)}}{\sqrt2} = ${fA(s.I1 / Math.SQRT2)}$.`, T`$P = ${fV(s.U)} \cdot ${fA(s.I1 / Math.SQRT2)} \cdot \cos ${fZ(s.phi)}^\circ = ${fW(w.P)}$.`],
    chk: {orakel: 'leistP', U: s.U, I0: s.I0, I1: s.I1, phi: s.phi, I3: s.I3}, min: 2});
};
B.leistS = (s, fig) => {
  const w = leistWerte(s), c = Math.cos(s.phi * PI / 180);
  const txt = v => T`$S = ${fVA(v[0])}$, $\lambda = ${fZ(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  const s1 = s.U * s.I1 / Math.SQRT2;
  return sc('leist', {fig: fig ? '' : sigText(s), frage: T`Wie gross sind Scheinleistung $S$ und Leistungsfaktor $\lambda$?`,
    ok: o([w.S, w.lam], T`$S = U_{eff}I_{eff}$ mit allen Anteilen, $\lambda = \frac PS$.`),
    falsch: [o([w.S, c], T`$\lambda = \cos\varphi$ gilt nur bei sinusf\u00f6rmigen Gr\u00f6ssen.`),
      o([s1, w.P / s1], 'Nur die Grundschwingung f\u00fcr $S$ verwendet. $S$ enth\u00e4lt den ganzen Effektivstrom.'),
      o([s.U * (s.I0 + (s.I1 + s.I3) / Math.SQRT2), w.P / (s.U * (s.I0 + (s.I1 + s.I3) / Math.SQRT2))], 'Effektivwerte linear addiert statt quadratisch.')],
    hinweis: T`Erst $I_{eff} = \sqrt{I_0^2 + \frac{\hat I_1^2}{2} + \frac{\hat I_3^2}{2}}$, dann $S = U_{eff}I_{eff}$, dann $\lambda = \frac PS$.`,
    zw: T`$I_{eff} = ${fA(w.ieff)}$, $P = ${fW(w.P)}$`,
    weg: [T`$I_{eff} = \sqrt{${fZ(s.I0)}^2 + \frac{${fZ(s.I1)}^2}{2} + \frac{${fZ(s.I3)}^2}{2}} = ${fA(w.ieff)}$.`, T`$S = ${fV(s.U)} \cdot ${fA(w.ieff)} = ${fVA(w.S)}$.`,
      T`$P = ${fW(w.P)}$, $\lambda = \frac PS = ${fZ(w.lam)}$, kleiner als $\cos\varphi_1 = ${fZ(c)}$.`],
    chk: {orakel: 'leistS', U: s.U, I0: s.I0, I1: s.I1, phi: s.phi, I3: s.I3}, min: 2});
};
const sigZufall = () => ({U: 230, I0: pick([0, 0, 2, 5, 10]), I1: pick([10, 15, 20, 30]), phi: pick([0, 20, 30, 45, 60]), I3: pick([2, 4, 6, 8])});
GEN.l_p = () => B.leistP(sigZufall());
GEN.l_s = () => B.leistS(sigZufall());
B.blind = ({S, P}) => {
  const q = Math.sqrt(S * S - P * P);
  const o = (v, warum) => ({text: M(Q(v, 'var')), wert: v, warum});
  return sc('leist', {frage: T`Gemessen sind $S = ${fVA(S)}$ und $P = ${fW(P)}$. Wie gross ist die Blindleistung nach Gl. (1.23)?`,
    ok: o(q, T`$Q = \sqrt{S^2 - P^2}$. In der Klausur heisst diese Gr\u00f6sse Nichtwirkleistung $N$.`),
    falsch: [o(S - P, 'Betr\u00e4ge subtrahiert. Die Leistungen stehen im Dreieck zueinander.'), o(Math.sqrt(S * S + P * P), 'Addiert statt subtrahiert.'), o(S * P / Math.sqrt(S * S + P * P), 'Keine Formel aus dem Skript.')],
    hinweis: T`$S^2 = P^2 + Q^2$.`, zw: T`$S^2 - P^2 = ${fZ(S * S - P * P, 4)}$`,
    weg: [T`$Q = \sqrt{${fZ(S)}^2 - ${fZ(P)}^2} = ${fZ(q)}\,\mathrm{var}$.`, 'Bei nichtsinusf\u00f6rmigen Gr\u00f6ssen enth\u00e4lt diese Gr\u00f6sse auch die Verzerrung, deshalb Nichtwirkleistung.'],
    chk: {orakel: 'blind', S, P}, min: 1});
};
GEN.l_q = () => { const S = pick([1000, 2000, 2500, 3400, 5000]), lam = pick([0.5, 0.6, 0.7, 0.8, 0.9]); return B.blind({S, P: r6(S * lam)}); };

// Trapezstrom an Rechteckspannung (Klausur 1, Aufgabe 3): T, Rampendauer, Plateau
const dabWelleText = ({U, ih, tp, Tp}) => T`$u_2(t) = \pm${fV(U)}$ (Rechteck, 50 %), Periode $T = ${fT(Tp * 1e-6)}$. $i_L$ steigt in $${fZ(tp)}\,\mu\mathrm s$ linear von $-${fZ(ih)}$ auf $+${fZ(ih)}\,\mathrm A$, sobald $u_2$ auf $+${fZ(U)}\,\mathrm V$ springt, bleibt bis zum Ende der Halbperiode konstant und verl\u00e4uft in der zweiten Halbperiode gespiegelt.`;
const dabWelleW = ({U, ih, tp, Tp}) => { const tau = (Tp / 2 - tp) / Tp, ieff = ih * Math.sqrt(1 / 3 + 4 / 3 * tau), P = U * ih * 2 * tau, S = U * ieff; return {tau, ieff, P, S, lam: P / S, N: Math.sqrt(S * S - P * P)}; };
B.welleP = (s, fig) => {
  const w = dabWelleW(s);
  const txt = v => T`$P = ${fW(v[0])}$, $\lambda = ${fZ(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  const tauF = (s.Tp / 2 - s.tp) / s.Tp;
  return sc('leist', {fig: fig ? '' : dabWelleText(s), frage: T`Wie gross sind die Wirkleistung $P = \frac1T\int u_2 i_L\,dt$ und der Leistungsfaktor $\lambda$?`,
    ok: o([w.P, w.lam], 'Nur die Plateaus tragen bei, die Rampen haben bei konstanter Spannung den Mittelwert null.'),
    falsch: [o([s.U * s.ih, s.U * s.ih / w.S], 'Ganze Periode mit $\\hat I$ gerechnet. W\u00e4hrend der Rampen ist der Beitrag null.'),
      o([s.U * s.ih * (1 - tauF * 2) , s.U * s.ih * (1 - tauF * 2) / w.S], 'Rampen- und Plateauanteil vertauscht.'),
      o([w.P, w.P / (s.U * s.ih / Math.SQRT2)], T`$S$ mit $\frac{\hat I}{\sqrt2}$ gerechnet. Der Strom ist kein Sinus.`),
      o([w.P / 2, w.lam / 2], 'Nur eine Halbperiode gez\u00e4hlt, durch die ganze Periode geteilt.')],
    hinweis: T`Abschnittsweise integrieren. Plateaus zusammen $\frac{2\tau}{T}$ der Zeit mit $u_2 i_L = U\hat I$. $S = U\,I_{eff}$ mit dem Trapez-Effektivwert.`,
    zw: T`$\frac{2\tau}{T} = ${fZ(2 * w.tau)}$, $I_{eff} = ${fA(w.ieff)}$`,
    weg: [T`Plateaus: $2\tau = ${fZ(s.Tp - 2 * s.tp)}\,\mu\mathrm s$ von $${fZ(s.Tp)}\,\mu\mathrm s$, $P = ${fZ(s.U)} \cdot ${fZ(s.ih)} \cdot ${fZ(2 * w.tau)} = ${fW(w.P)}$.`,
      T`$I_{eff} = ${fZ(s.ih)}\sqrt{\frac13 + \frac43\cdot${fZ(w.tau)}} = ${fA(w.ieff)}$, $S = ${fVA(w.S)}$.`, T`$\lambda = \frac PS = ${fZ(w.lam)}$.`],
    chk: {orakel: 'welleP', U: s.U, ih: s.ih, tp: s.tp, Tp: s.Tp}, min: 3, pkt: 2});
};
const welleZufall = () => { const Tp = pick([20, 40, 50, 100]), tp = r6(Tp * pick([0.05, 0.1, 0.15, 0.2, 0.25])); return {U: pick([300, 400, 600, 700, 800]), ih: pick([4, 5, 6, 8, 10, 20]), tp, Tp}; };
GEN.l_welle = () => B.welleP(welleZufall());

// ---------- 2.3 Grundlagen der Halbleiter ----------
const HL = [
  {f: 'Wie \u00e4ndert sich die Leitf\u00e4higkeit von reinem (intrinsischem) Silizium, wenn die Temperatur steigt?', ok: ['Sie steigt, weil mehr Elektronen-Loch-Paare thermisch frei werden', 'Bei 0 K gibt es keine freien Ladungstr\u00e4ger, das Material isoliert.'],
    falsch: [['Sie sinkt wie bei einem Metall', 'Das gilt f\u00fcr Metalle, nicht f\u00fcr intrinsische Halbleiter.'], ['Sie bleibt konstant', 'Die Zahl der freien Ladungstr\u00e4ger h\u00e4ngt stark von der Temperatur ab.'], ['Sie steigt, weil die Dotieratome schmelzen', 'Es geht um thermische Anregung, nicht um Schmelzen.']],
    h: 'Woher kommen die freien Ladungstr\u00e4ger im undotierten Kristall?', z: 'Thermische Anregung l\u00f6st Valenzelektronen.'},
  {f: 'Silizium wird mit einem 5-wertigen Element (Arsen, Antimon) dotiert. Was entsteht?', ok: ['Ein n-Halbleiter: Das f\u00fcnfte Valenzelektron ist frei beweglich', 'Elektronen sind die Majorit\u00e4tstr\u00e4ger.'],
    falsch: [['Ein p-Halbleiter mit zus\u00e4tzlichen L\u00f6chern', 'p entsteht mit 3-wertigen Atomen wie Indium oder Gallium.'], ['Ein intrinsischer Halbleiter', 'Dotieren macht gerade den Unterschied zu intrinsisch.'], ['Ein Isolator, weil die Bindungen ges\u00e4ttigt sind', 'Das \u00fcberz\u00e4hlige Elektron wird f\u00fcr die Bindung nicht gebraucht und leitet.']],
    h: 'Wie viele Valenzelektronen braucht die Bindung im Si-Gitter?', z: 'Vier. Das f\u00fcnfte ist \u00fcberz\u00e4hlig.'},
  {f: 'Wie entsteht die Raumladungszone am pn-\u00dcbergang ohne \u00e4ussere Spannung?', ok: ['Elektronen und L\u00f6cher diffundieren \u00fcber den \u00dcbergang und rekombinieren, zur\u00fcck bleiben ortsfeste Ionen', 'Das Feld der Ionen treibt eine Drift gegen die Diffusion, im Gleichgewicht bleibt die Breite konstant.'],
    falsch: [['Durch die Spannung der Quelle', 'Die RLZ entsteht schon ohne \u00e4ussere Spannung.'], ['Durch Oxidation an der Grenzfl\u00e4che', 'Oxid geh\u00f6rt zur MOS-Struktur.'], ['Durch Drift, die st\u00e4rker ist als jede Diffusion', 'Drift und Diffusion halten sich im Gleichgewicht die Waage.']],
    h: 'Zwei Prozesse wirken gegeneinander.', z: 'Diffusion gegen Drift.'},
  {f: 'Plus an der p-Seite (Anode), Minus an der n-Seite. Was passiert mit der Raumladungszone?', ok: ['Sie wird schmaler, ab etwa 0.7 V (Si) leitet der \u00dcbergang', 'Die \u00e4ussere Spannung schw\u00e4cht das eingebaute Feld: Durchlassrichtung.'],
    falsch: [['Sie wird breiter, der \u00dcbergang sperrt', 'Das ist die Sperrrichtung.'], ['Sie bleibt gleich, nur der Leckstrom steigt', 'Die Breite h\u00e4ngt von der \u00e4usseren Spannung ab.'], ['Sie wird schmaler, leitet aber erst ab 3 V', '3 V gilt f\u00fcr einen pn-\u00dcbergang in SiC, nicht in Si.']],
    h: 'Addiert sich die \u00e4ussere Spannung zum eingebauten Feld oder zieht sie es ab?', z: 'Durchlassrichtung schw\u00e4cht das Feld.'},
  {f: 'Was ist der Lawinendurchbruch (Avalanche) einer Diode?', ok: ['Freie Ladungstr\u00e4ger werden im hohen Feld so stark beschleunigt, dass sie weitere aus den Bindungen schlagen', 'Stossionisation, pl\u00f6tzlich hoher Sperrstrom, W\u00e4rme kann das Bauteil zerst\u00f6ren.'],
    falsch: [['Die Raumladungszone verschwindet in Durchlassrichtung', 'Das ist normales Leiten ab der Schwellspannung.'], ['Der Leckstrom sinkt bei hoher Temperatur', 'Der Leckstrom steigt eher mit der Temperatur.'], ['Ein Effekt nur in Schottky-Dioden', 'Jeder Sperr\u00fcbergang hat eine Durchbruchgrenze.']],
    h: 'Was passiert mit einem Elektron in einem sehr starken Feld?', z: 'Stossionisation, lawinenartig.'},
  {f: 'Wozu dient die intrinsische Mittelschicht der pin-Diode?', ok: ['Sie nimmt bei hoher Sperrspannung die RLZ auf und senkt so die Feldst\u00e4rke, beim Leiten wird sie geflutet', 'F\u00fcr Spannungen \u00fcber 1 kV besseres Durchlassverhalten als schwach dotierte pn-Schichten.'],
    falsch: [['Sie senkt die Schwellspannung auf 0.4 V', 'Das ist die Schottky-Diode.'], ['Sie macht die Diode steuerbar', 'Steuerbar wird erst der Thyristor mit Gate.'], ['Sie verhindert den Reverse Recovery Effekt', 'Gerade die geflutete Mittelschicht muss beim Ausschalten ausger\u00e4umt werden.']],
    h: 'Was braucht eine hohe Sperrspannung, und was kostet schwache Dotierung?', z: 'Breite RLZ, aber geringer Widerstand im Durchlass.'},
  {f: 'Was geschieht in einer MOS-Struktur bei positiver Gatespannung (n-Kanal)?', ok: ['Durch Influenz sammeln sich Elektronen unter dem Gate und bilden einen leitf\u00e4higen Kanal', 'Gate, Oxid und Halbleiter wirken wie ein Plattenkondensator.'],
    falsch: [['Ein Gatestrom fliesst durch das Oxid in den Kanal', 'Das Oxid isoliert, es fliesst nur Umladestrom.'], ['Die Raumladungszone verbreitert sich und sperrt', 'Positive Gatespannung erzeugt den Kanal.'], ['L\u00f6cher sammeln sich unter dem Gate', 'Positive Ladung am Gate zieht negative Ladungstr\u00e4ger an.']],
    h: 'Gate, Oxid, Halbleiter: welches Bauteil ist das?', z: 'Ein Kondensator.'},
  {f: T`Eine typische Dotierung ist $10^{17}\,\mathrm{cm^{-3}}$. Was heisst das ungef\u00e4hr?`, ok: ['Etwa ein Dotieratom auf 500\'000 Siliziumatome', 'Zeigt, wie rein und pr\u00e4zise Halbleiter hergestellt werden.'],
    falsch: [['Etwa ein Dotieratom auf 100 Siliziumatome', 'Viel zu viel.'], ['Etwa jedes zweite Atom ist ein Dotieratom', 'Das w\u00e4re kein Silizium mehr.'], ['Ein Dotieratom pro Kubikzentimeter', T`Es sind $10^{17}$ pro $\mathrm{cm^3}$.`]],
    h: T`Silizium hat etwa $5\cdot10^{22}$ Atome pro $\mathrm{cm^3}$.`, z: T`$\frac{5\cdot10^{22}}{10^{17}} = 5\cdot10^{5}$.`}
];
GEN.h_grund = () => ausListe('hl', HL);

// ---------- 2.4 Diode: Leitverluste, Schalten, Schottky und SiC ----------
B.leitv = ({ut0, re, i, d, wer}) => {
  const ok = ut0 * d * i + re * d * i * i;
  const o = (w, warum) => ({text: M(fW(w)), wert: w, warum});
  return sc('diode', {
    frage: T`${wer} f\u00fchrt w\u00e4hrend $${pc(d)}$ der Periode den konstanten Strom $${fA(i)}$, sonst nichts. Ersatzschaltung: $U_{T0} = ${fV(ut0)}$, $R_e = ${fR(re)}$. Wie gross sind die Leitverluste?`,
    ok: o(ok, T`$P_{V,L} = U_{T0}\bar I + R_e I_{eff}^2$ mit $\bar I = d\,I$ und $I_{eff}^2 = d\,I^2$.`),
    falsch: [o(ut0 * i + re * i * i, 'Den Zeitanteil vergessen: Das w\u00e4re Dauerleitung.'),
      o(ut0 * d * i + re * (d * i) ** 2, T`Mit $\bar I^2$ statt $I_{eff}^2$ gerechnet.`),
      o(ut0 * Math.sqrt(d) * i + re * d * i * i, T`$U_{T0}$ mit dem Effektivwert multipliziert. Dort geh\u00f6rt der Mittelwert hin.`),
      o(re * d * i * i, 'Die Schwellspannung vergessen.')],
    hinweis: T`Gl. (2.2): $P_{V,L} = U_{T0}\cdot\bar I_F + R_e\cdot I_{F,eff}^2$. Mittelwert zur Schwellspannung, Effektivwert zum Widerstand.`,
    zw: T`$\bar I = ${fA(d * i)}$, $I_{eff}^2 = ${fZ(d * i * i, 4)}\,\mathrm{A^2}$`,
    weg: [T`$\bar I = ${fZ(d)} \cdot ${fA(i)} = ${fA(d * i)}$, $I_{eff}^2 = ${fZ(d)} \cdot ${fZ(i)}^2 = ${fZ(d * i * i, 4)}\,\mathrm{A^2}$.`,
      T`$P = ${fZ(ut0)} \cdot ${fZ(d * i)} + ${fZ(re)} \cdot ${fZ(d * i * i, 4)} = ${fW(ok)}$.`],
    chk: {orakel: 'leitv', ut0, re, i, d}, min: 2});
};
GEN.d_leitv = () => B.leitv({ut0: pick([0.7, 0.8, 1.0, 1.2, 1.4]), re: pick([2, 5, 10, 20, 30]) / 1000, i: pick([10, 20, 40, 50, 100]), d: pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), wer: pick(['Eine Freilaufdiode', 'Eine Diode', 'Ein IGBT'])});

B.brueck = ({U, R, ut0, re}) => {
  const ih = U * Math.SQRT2 / R, pd = ut0 * ih / PI + re * ih * ih / 4, ok = 4 * pd;
  const o = (w, warum) => ({text: M(fW(w)), wert: w, warum});
  return sc('diode', {
    frage: T`Ein Br\u00fcckengleichrichter (4 Dioden, $U_{T0} = ${fV(ut0)}$, $R_e = ${fR(re)}$) liegt am $${fV(U)}$-Netz und speist einen Widerstand $${fR(R)}$. Strom mit idealen Dioden bestimmen. Wie gross sind die Leitverluste aller vier Dioden?`,
    ok: o(ok, 'Jede Diode f\u00fchrt eine Sinus-Halbwelle pro Periode.'),
    falsch: [o(pd, 'Nur eine Diode gerechnet. Es sind vier.'),
      o(4 * (ut0 * 2 * ih / PI + re * ih * ih / 2), 'Mit den Werten des ganzen gleichgerichteten Stroms gerechnet. Jede Diode leitet nur jede zweite Halbwelle.'),
      o(4 * (ut0 * ih / PI + re * ih * ih / 2), T`$I_{eff} = \frac{\hat i}{\sqrt2}$ f\u00fcr die Diode. Sie f\u00fchrt nur eine Halbwelle: $I_{eff} = \frac{\hat i}{2}$.`),
      o(2 * pd, 'Nur zwei Dioden gez\u00e4hlt. Pro Halbwelle leiten zwei, \u00fcber die Periode verteilen sich die Verluste auf alle vier.')],
    hinweis: T`Pro Diode Einweg-Halbwelle: $\bar I = \frac{\hat i}{\pi}$, $I_{eff} = \frac{\hat i}{2}$. Dann Gl. (2.2), mal 4.`,
    zw: T`$\hat i = \frac{${fZ(U)}\sqrt2}{${fZ(R)}} = ${fA(ih)}$`,
    weg: [T`$\hat i = ${fA(ih)}$, pro Diode $\bar I = ${fA(ih / PI)}$, $I_{eff} = ${fA(ih / 2)}$.`, T`$P_D = ${fZ(ut0)} \cdot ${fZ(ih / PI)} + ${fZ(re)} \cdot ${fZ(ih / 2)}^2 = ${fW(pd)}$.`, T`Vier Dioden: $${fW(ok)}$.`],
    chk: {orakel: 'brueck', U, R, ut0, re}, min: 3, pkt: 2});
};
GEN.d_brueck = () => B.brueck({U: 230, R: pick([5, 10, 20, 50]), ut0: pick([0.7, 0.8, 1.0]), re: pick([10, 20, 50, 100]) / 1000});

const DIODE = [
  {f: 'Was ist der Forward Recovery Effekt?', ok: ['Beim Einschalten tritt kurz eine Spannungsspitze auf, bis die Mittelzone mit Ladungstr\u00e4gern geflutet ist', 'Die Diode verh\u00e4lt sich beim Einschalten induktiv. Bei kleinem $\\frac{di}{dt}$ verschwindet der Effekt.'],
    falsch: [['Beim Ausschalten fliesst kurz ein negativer Strom', 'Das ist Reverse Recovery.'], ['Der Strom reisst beim Ausschalten abrupt ab', 'Das ist Hard Recovery oder Snap-Off.'], ['Die Schwellspannung sinkt mit der Temperatur', 'Das ist statisches Verhalten.']],
    h: 'Forward heisst Vorw\u00e4rts, also \u00dcbergang in den leitenden Zustand.', z: 'Einschalten: Spannungsspitze.'},
  {f: 'Was ist der Reverse Recovery Effekt?', ok: ['Beim Ausschalten fliesst kurz ein R\u00fcckstrom, bis die gespeicherte Ladung ausger\u00e4umt ist', 'Spitze $I_{RM}$. Je schneller der Strom abf\u00e4llt, desto st\u00e4rker.'],
    falsch: [['Beim Einschalten tritt eine Spannungsspitze auf', 'Das ist Forward Recovery.'], ['Der Leckstrom im Sperrbetrieb', 'Der Leckstrom ist statisch und klein.'], ['Die Diode leitet r\u00fcckw\u00e4rts dauerhaft', 'Nur kurz, bis die Ladung weg ist.']],
    h: 'Reverse: \u00dcbergang in den Sperrzustand.', z: 'Ausschalten: negative Stromspitze.'},
  {f: 'Was ist bei Reverse Recovery der Unterschied zwischen Soft und Hard Recovery?', ok: ['Soft: der R\u00fcckstrom klingt allm\u00e4hlich ab. Hard: er reisst abrupt ab, mit hohem $\\frac{di}{dt}$ und Spannungsspitzen', '$u = L\\frac{di}{dt}$: Snap-Off vermeiden.'],
    falsch: [['Soft: ohne R\u00fcckstrom, Hard: mit R\u00fcckstrom', 'Beide haben einen R\u00fcckstrom, nur sein Ende ist verschieden.'], ['Hard Recovery ist erw\u00fcnscht, weil sie schneller ist', 'Das abrupte Abreissen erzeugt \u00dcberspannung und Schwingungen.'], ['Der Unterschied liegt nur in der Temperatur', 'Er liegt im Verlauf des R\u00fcckstroms.']],
    h: 'Was passiert an einer Induktivit\u00e4t, wenn der Strom schlagartig null wird?', z: T`$u = L\frac{di}{dt}$.`},
  {f: 'Welche Gr\u00f6sse verschlechtert das Reverse-Recovery-Verhalten NICHT?', ok: ['Eine kleinere Sperrspannung', 'Laut Skript 2.4.3 verschlechtern hohe Spannung, grosse Induktivit\u00e4t und hohes $\\frac{di_D}{dt}$ das Verhalten, meist auch hohe Temperatur.'],
    falsch: [['Eine gr\u00f6ssere Kreisinduktivit\u00e4t $L$', 'Gr\u00f6sseres $L$ gibt h\u00f6here Spannung an der Diode, schlechter.'], [T`Ein h\u00f6heres $\frac{di_D}{dt}$ beim Ausschalten`, 'Mehr Gefahr von Oszillation und Abriss.'], ['Eine h\u00f6here angelegte Spannung', 'H\u00f6here Spannung, schlechteres Verhalten.']],
    h: 'Vier Einflussgr\u00f6ssen: Temperatur, Spannung, L, di/dt.', z: 'H\u00f6her ist jeweils schlechter.'},
  {f: 'Was zeichnet eine Schottky-Diode gegen\u00fcber einer Si-pn-Diode aus?', ok: ['Metall-Halbleiter-\u00dcbergang, etwa 0.4 V Durchlass, praktisch kein Reverse Recovery, aber begrenzte Sperrspannung', 'Si-Schottky typisch bis etwa 250 V, SiC-Schottky bis etwa 1700 V.'],
    falsch: [['H\u00f6here Schwellspannung, daf\u00fcr h\u00f6here Sperrspannung', 'Umgekehrt.'], ['Sie ist ein pin-\u00dcbergang mit breiter Mittelzone', 'Schottky hat keinen pn-\u00dcbergang.'], ['Sie hat den st\u00e4rksten Reverse Recovery Effekt', 'Gerade sie hat praktisch keinen.']],
    h: 'Woraus besteht der gleichrichtende \u00dcbergang?', z: 'Metall auf Halbleiter.'},
  {f: 'Welcher Nachteil von SiC gegen\u00fcber Si betrifft den pn-\u00dcbergang?', ok: ['Die Schwellspannung eines SiC-pn-\u00dcbergangs ist mit etwa 3 V deutlich h\u00f6her', 'Wegen der gr\u00f6sseren Bandl\u00fccke (3.2 eV gegen 1.1 eV).'],
    falsch: [['SiC leitet W\u00e4rme schlechter', 'SiC leitet W\u00e4rme etwa dreimal besser.'], ['SiC hat eine kleinere Durchbruchfeldst\u00e4rke', 'Etwa 2.4 MV/cm gegen 0.25 MV/cm, also rund zehnmal gr\u00f6sser.'], ['SiC schaltet langsamer', 'Doppelte S\u00e4ttigungsgeschwindigkeit, schneller.']],
    h: 'Denk an die Bandl\u00fccke.', z: '3.2 eV gegen 1.1 eV.'},
  {f: T`Was unterscheidet $U_{RRM}$ von $U_{RSM}$ im Datenblatt?`, ok: [T`$U_{RRM}$ ist die periodische, $U_{RSM}$ die nicht-periodische Spitzen-Sperrspannung`, 'Repetitive gegen surge. Die maximale Sperrf\u00e4higkeit nie \u00fcberschreiten, sonst Kurzschluss der Diode.'],
    falsch: [[T`$U_{RRM}$ gilt in Durchlass-, $U_{RSM}$ in Sperrrichtung`, 'Beide sind Sperrspannungen.'], ['Beide sind gleich, nur verschiedene Hersteller', 'Sie beschreiben verschiedene Belastungen.'], [T`$U_{RSM}$ ist die Schwellspannung`, 'Die Schwellspannung heisst $U_{T0}$.']],
    h: 'R wie repetitive, S wie surge.', z: 'Periodisch gegen Stoss.'},
  {f: 'Warum werden Freilaufdioden in schnellen Stellern als Soft-Recovery-Dioden ausgelegt?', ok: ['Beim Einschalten des Transistors wird die Diode ausgeschaltet. Das Ausr\u00e4umen soll sanft sein, ohne Spannungsspitzen und Schwingungen', 'Skript 2.4.7.'],
    falsch: [['Damit sie beim Einschalten weniger Leitverluste haben', 'Es geht um das Ausschalten der Diode.'], ['Damit sie h\u00f6here Str\u00f6me f\u00fchren', 'Die Stromtragf\u00e4higkeit ist eine andere Frage.'], ['Weil sie nur bei 50 Hz arbeiten', 'Freilaufdioden arbeiten mit der Schaltfrequenz, oft \u00fcber 100 kHz.']],
    h: 'Wann wird die Freilaufdiode im Tiefsetzsteller ausgeschaltet?', z: 'Wenn der Transistor einschaltet.'}
];
GEN.d_begriff = () => ausListe('diode', DIODE);

B.sicdiode = ({temp, i, d}) => {
  const ut = 1.04 - 0.001 * temp, rd = 3.2e-7 * temp * temp + 3.2e-5 * temp + 0.012, ok = d * (ut * i + rd * i * i);
  const o = (w, warum) => ({text: M(fW(w)), wert: w, warum});
  return sc('diode', {
    fig: T`Datenblatt SiC-Schottky-Diode: $U_{T0}(\vartheta) = (1.04 - 0.001\,\vartheta)\,\mathrm V$, $R_{diff}(\vartheta) = (3.2\cdot10^{-7}\vartheta^2 + 3.2\cdot10^{-5}\vartheta + 0.012)\,\Omega$, $\vartheta$ in \u00b0C.`,
    frage: T`Die Diode f\u00fchrt bei $\vartheta = ${fZ(temp)}\,^\circ\mathrm C$ w\u00e4hrend $${pc(d)}$ der Zeit konstant $${fA(i)}$. Wie gross sind die Leitverluste?`,
    ok: o(ok, 'Kennwerte bei Betriebstemperatur, dann mit dem Zeitanteil gewichten.'),
    falsch: [o(ut * i + rd * i * i, 'Den Zeitanteil vergessen.'), o(d * (1.04 * i + 0.012 * i * i), 'Die Temperaturabh\u00e4ngigkeit ignoriert, Werte bei 0 \u00b0C verwendet.'), o(d * ut * i + (d * i) ** 2 * rd, T`Mit $\bar I^2$ statt $I_{eff}^2$.`)],
    hinweis: T`Erst $U_{T0}$ und $R_{diff}$ bei $\vartheta$ ausrechnen, dann $P = d\,(U_{T0}I + R_{diff}I^2)$.`,
    zw: T`$U_{T0} = ${fV(ut)}$, $R_{diff} = ${fR(rd)}$`,
    weg: [T`$U_{T0} = 1.04 - 0.001\cdot${fZ(temp)} = ${fV(ut)}$, $R_{diff} = ${fR(rd)}$.`, T`$P = ${fZ(d)}\,(${fZ(ut)} \cdot ${fZ(i)} + ${fZ(rd, 4)} \cdot ${fZ(i)}^2) = ${fW(ok)}$.`],
    chk: {orakel: 'sicdiode', temp, i, d}, min: 3, pkt: 2});
};
GEN.d_sic = () => B.sicdiode({temp: pick([25, 75, 100, 125, 150, 175]), i: pick([10, 20, 30, 40]), d: pick([0.2, 0.5, 0.8])});

// ---------- 2.4.4 und 2.4.5 Schaltverluste ----------
B.eschalt = ({u, i, t}) => {
  const ok = u * i * t / 6;
  const o = (w, warum) => ({text: M(fE(w)), wert: w, warum});
  return sc('schalt', {frage: T`Hartes Einschalten: Die Spannung f\u00e4llt in $t_{on} = ${fT(t)}$ linear von $${fV(u)}$ auf null, gleichzeitig steigt der Strom linear von null auf $${fA(i)}$. Wie gross ist die Verlustenergie?`,
    ok: o(ok, T`Gl. (2.7): $E_{V,on} = \frac16\,I_F\,U_{Sperr}\,t_{on}$.`),
    falsch: [o(u * i * t / 2, T`$\frac12$ gilt, wenn eine Gr\u00f6sse konstant bleibt, w\u00e4hrend die andere linear wechselt.`),
      o(u * i * t, 'Rechteck angenommen. Strom und Spannung \u00fcberlappen nur als Dreiecke.'),
      o(u * i * t / 4, T`Das Maximum $\frac{UI}{4}$ der Leistung mal $t$ ist nicht das Integral.`),
      o(u * i / (6 * t), 'Durch die Zeit geteilt statt multipliziert. Energie ist Leistung mal Zeit.')],
    hinweis: T`$E = \int_0^{t_{on}} u(t)\,i(t)\,dt$ mit $u = U(1 - \frac{t}{t_{on}})$ und $i = I\frac{t}{t_{on}}$.`,
    zw: T`$\int_0^1 x(1 - x)\,dx = \frac16$`,
    weg: [T`$E = U I t_{on}\int_0^1 x(1-x)\,dx = \frac{U I t_{on}}{6}$.`, T`$E = \frac{${fZ(u)} \cdot ${fZ(i)} \cdot ${fZ(t * 1e6)}\cdot10^{-6}}{6} = ${fE(ok)}$.`],
    chk: {orakel: 'eschalt', u, i, t}, min: 2});
};
GEN.s_e = () => B.eschalt({u: pick([300, 400, 500, 600, 800]), i: pick([10, 20, 50, 100, 200]), t: pick([50, 100, 200, 500, 1000]) * 1e-9});

B.pschalt = ({eon, eoff, f, pl}) => {
  const ps = f * (eon + eoff), ok = [ps, ps + pl];
  const txt = w => T`$P_{V,S} = ${fW(w[0])}$, $P_{V,ges} = ${fW(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('schalt', {frage: T`Ein Halbleiter hat $E_{on} = ${fE(eon)}$ und $E_{off} = ${fE(eoff)}$ pro Schaltvorgang und schaltet mit $f_S = ${fHz(f)}$. Die Leitverluste betragen $${fW(pl)}$. Schaltverluste und Gesamtverluste?`,
    ok: o(ok, T`Gl. (2.8) und (2.9).`),
    falsch: [o([f * eon, f * eon + pl], T`Nur $E_{on}$. Pro Periode wird ein- und ausgeschaltet.`), o([2 * f * (eon + eoff), 2 * f * (eon + eoff) + pl], 'Doppelt gez\u00e4hlt. Pro Periode genau ein Ein- und ein Ausschalten.'),
      o([(eon + eoff) / f, (eon + eoff) / f + pl], 'Durch die Frequenz geteilt statt multipliziert.'), o([f * (eon + eoff), pl], 'Gesamtverluste ohne Schaltverluste.')],
    hinweis: T`$P_{V,S} = f_S(E_{on} + E_{off})$, $P_{V,ges} = P_{V,S} + P_{V,L}$.`, zw: T`$E_{on} + E_{off} = ${fE(eon + eoff)}$`,
    weg: [T`$P_{V,S} = ${fHz(f)} \cdot ${fE(eon + eoff)} = ${fW(ps)}$.`, T`$P_{V,ges} = ${fW(ps)} + ${fW(pl)} = ${fW(ps + pl)}$.`],
    chk: {orakel: 'pschalt', eon, eoff, f, pl}, min: 1});
};
GEN.s_p = () => B.pschalt({eon: pick([5, 10, 12.8, 20, 50, 100]) * 1e-6, eoff: pick([5, 10, 20, 30, 50]) * 1e-6, f: pick([10e3, 20e3, 50e3, 100e3]), pl: pick([5, 10, 20, 40, 60])});

B.thyf = ({ut0, r, ih, tp, pmax, woff}) => {
  const w = ut0 * ih * tp * 2 / PI + r * ih * ih * tp / 2, ok = pmax / (w + woff);
  const o = (v, warum) => ({text: M(fHz(v)), wert: v, warum});
  return sc('schalt', {frage: T`Ein Thyristor ($U_{T0} = ${fV(ut0)}$, $R = ${fR(r)}$) f\u00fchrt Sinus-Halbwellen mit $\hat I = ${fA(ih)}$ und Pulsdauer $${fT(tp)}$. Jedes Ausschalten kostet wegen Reverse Recovery $${fE(woff)}$. Welche Repetitionsfrequenz ist bei h\u00f6chstens $${fW(pmax)}$ Verlustleistung erlaubt?`,
    ok: o(ok, 'Energie pro Puls aus Leit- und Ausschaltverlust, dann $f = \\frac{P}{W}$.'),
    falsch: [o(pmax / w, 'Den Reverse-Recovery-Verlust vergessen.'), o(pmax / (ut0 * ih * tp / PI + r * ih * ih * tp / 2 + woff), T`Mittelwert der Halbwelle mit $\frac1\pi$: \u00dcber die Pulsdauer selbst ist er $\frac{2}{\pi}\hat I$.`),
      o(pmax / (ut0 * ih * tp * 2 / PI + r * ih * ih * tp + woff), T`$\int \sin^2$ \u00fcber die Halbwelle ist $\frac{t_p}{2}$, nicht $t_p$.`)],
    hinweis: T`Pro Puls: $W = U_{T0}\hat I\,\frac{2t_p}{\pi} + R\hat I^2\frac{t_p}{2} + W_{off}$. Dann $f_{max} = \frac{P_{max}}{W}$.`,
    zw: T`Leitenergie $${fE(w)}$ pro Puls`,
    weg: [T`$W_L = ${fZ(ut0)} \cdot ${fZ(ih)} \cdot \frac{2 \cdot ${fZ(tp * 1e6)}\,\mu\mathrm s}{\pi} + ${fZ(r, 4)} \cdot ${fZ(ih)}^2 \cdot \frac{${fZ(tp * 1e6)}\,\mu\mathrm s}{2} = ${fE(w)}$.`,
      T`$W = ${fE(w)} + ${fE(woff)} = ${fE(w + woff)}$, $f_{max} = \frac{${fZ(pmax)}}{${fZ(w + woff, 4)}} = ${fHz(ok)}$.`],
    chk: {orakel: 'thyf', ut0, r, ih, tp, pmax, woff}, min: 3, pkt: 2});
};
GEN.s_thy = () => B.thyf({ut0: pick([1.2, 1.4, 1.6]), r: pick([0.5, 0.9, 1.2]) / 1000, ih: pick([300, 500, 800]), tp: pick([100, 200]) * 1e-6, pmax: pick([100, 150, 200]), woff: pick([0.05, 0.1, 0.2])});

const SCHALT = [
  {f: 'Was bedeutet Zero Voltage Switching (ZVS)?', ok: ['Schalten, wenn die Spannung am Halbleiter null oder fast null ist', 'Weiches Schalten: kaum \u00dcberlappung von Strom und Spannung.'],
    falsch: [['Schalten, wenn der Strom null ist', 'Das ist ZCS.'], ['M\u00f6glichst schnell schalten, egal bei welcher Spannung', 'Das ist hartes, schnelles Schalten.'], ['Die Gatespannung auf null halten', 'ZVS betrifft die Spannung am Leistungspfad.']],
    h: 'Die Verlustenergie h\u00e4ngt von Strom, Spannung und Dauer ab.', z: 'Eine davon null machen.'},
  {f: 'Wann ist Zero Current Switching (ZCS) in der Regel nicht m\u00f6glich?', ok: ['Wenn ein eingepr\u00e4gter Strom mit Gleichanteil geschaltet werden muss', 'Ein reiner Wechselstrom hat Nulldurchg\u00e4nge, ein Gleichstrom nicht.'],
    falsch: [['Bei reinem Wechselstrom', 'Dort gibt es gerade die Nulldurchg\u00e4nge.'], ['Bei MOSFETs', 'Es h\u00e4ngt von Schaltung und Betrieb ab, nicht vom Bauteil.'], ['Bei kleinen Schaltfrequenzen', 'Die Frequenz ist nicht der Grund.']],
    h: 'ZCS braucht einen Stromnulldurchgang.', z: 'Gleichanteil: kein Nulldurchgang.'},
  {f: 'Welchen Nachteil hat sehr schnelles Schalten?', ok: [T`Hohe $\frac{di}{dt}$ und $\frac{du}{dt}$ induzieren St\u00f6rspannungen (EMV)`, 'Skript 2.4.4, Methode 1.'],
    falsch: [['H\u00f6here Schaltverluste', 'Schneller heisst k\u00fcrzer, also weniger Schaltverluste.'], ['H\u00f6here Leitverluste', 'Die Leitverluste h\u00e4ngen nicht von der Schaltgeschwindigkeit ab.'], ['Tiefere m\u00f6gliche Schaltfrequenz', 'Umgekehrt, schneller erlaubt h\u00f6here Frequenz.']],
    h: 'Was erzeugt eine steile Flanke in einer Leiterschleife?', z: T`$u = L\frac{di}{dt}$.`},
  {f: 'Ein Bauteil ist durch die Leitverluste \u00fcberlastet. Was hilft laut Skript direkt?', ok: ['Mehrere Halbleiter parallel schalten, damit jeder weniger Strom f\u00fchrt', 'Skript 2.4.5. Bei Dioden auf die Temperaturabh\u00e4ngigkeit der Kennlinie achten.'],
    falsch: [['Die Schaltfrequenz erh\u00f6hen', 'Erh\u00f6ht die Schaltverluste, senkt die Leitverluste nicht.'], ['Einen gr\u00f6sseren Gatewiderstand w\u00e4hlen', 'Verlangsamt das Schalten, \u00e4ndert die Leitverluste nicht.'], ['Eine Diode mit h\u00f6herer Sperrspannung', 'H\u00f6here Sperrf\u00e4higkeit hat eher h\u00f6here Leitverluste.']],
    h: 'Leitverluste wachsen mit dem Strom.', z: T`$R_e I^2$ sinkt mit kleinerem Strom pro Bauteil.`},
  {f: 'Warum erlaubt eine h\u00f6here Schaltfrequenz kleinere Drosseln und Trafos?', ok: ['Pro Periode wird weniger Energie zwischengespeichert, und der Kernquerschnitt sinkt mit $\\frac1f$', 'Gl. (7.3): $A_{Fe} = \\frac{U_{eff}}{4.44 f N \\hat B}$.'],
    falsch: [['Weil die Schaltverluste sinken', 'Sie steigen mit der Frequenz.'], ['Weil der Strom kleiner wird', 'Der mittlere Strom h\u00e4ngt von der Last ab.'], ['Weil die Spannung steigt', 'Die Spannung bleibt gleich.']],
    h: 'Induktionsgesetz mit der Frequenz.', z: T`$U = 4.44\,f N A \hat B$.`}
];
GEN.s_begriff = () => ausListe('schalt', SCHALT);

// ---------- 2.5 bis 2.8 Thyristor, MOSFET, IGBT, Vergleich ----------
const BAU = [
  {f: 'Wann geht ein gez\u00fcndeter Thyristor wieder in den Sperrzustand \u00fcber?', ok: ['Wenn sein Strom unter den Haltestrom f\u00e4llt', 'Ohne Nachschub an Ladungstr\u00e4gern l\u00f6scht er. Am Netz geschieht das im Stromnulldurchgang.'],
    falsch: [['Sobald der Gatestrom wegf\u00e4llt', 'Er bleibt leitend, solange der Hauptstrom fliesst.'], ['Mit einem negativen Gatestrom, wie jeder Thyristor', 'Das kann nur der GTO, mit 20 bis 30 % des Stroms.'], ['Nach einer festen Leitdauer von etwa 10 \u00b5s', '10 \u00b5s ist eine typische Einschaltzeit.']],
    h: 'Was h\u00e4lt den mittleren np-\u00dcbergang leitend?', z: 'Der Hauptstrom selbst.'},
  {f: 'Warum werden Thyristoren vor allem netzgef\u00fchrt eingesetzt?', ok: ['Das Netz l\u00f6scht sie im Stromnulldurchgang, und die tiefe Netzfrequenz passt zu ihren langen Schaltzeiten', 'Skript 2.5.1.'],
    falsch: [['Weil sie sehr schnell schalten', 'Einschaltzeiten um 10 \u00b5s, eher langsam.'], ['Weil sie keine Sperrspannung aufnehmen', 'Thyristoren sperren bis etwa 8 kV.'], ['Weil sie sich per Gate ausschalten lassen', 'Der normale Thyristor ist nur einschaltbar.']],
    h: 'Wie wird ein Thyristor ausgeschaltet?', z: 'Strom unter Haltestrom.'},
  {f: 'Was ist ein GTO?', ok: ['Ein Thyristor, den ein grosser negativer Gatestrom (20 bis 30 % des Stroms) abschalten kann', 'Feine Gate-Struktur hebt den Haltestrom in die Gr\u00f6ssenordnung des Nennstroms.'],
    falsch: [['Ein MOSFET mit Siliziumkarbid', 'GTO heisst Gate Turn Off, ein Thyristor.'], ['Ein Thyristor, der ohne Gatestrom z\u00fcndet', 'Z\u00fcnden geht wie beim normalen Thyristor.'], ['Ein IGBT mit integriertem Treiber', 'Thyristor mit integriertem Treiber ist der IGCT.']],
    h: 'Gate Turn Off.', z: 'Abschaltbarer Thyristor.'},
  {f: 'Was zeichnet den IGCT aus?', ok: ['Integrierter, niederinduktiver Gate-Treiber, geringe Leitverluste, Schaltfrequenz einige hundert Hz', 'Einsatz bei sehr hohen Leistungen, zum Beispiel modulare Multilevel-Umrichter f\u00fcr HG\u00dc.'],
    falsch: [['Schaltfrequenz bis 1 MHz', 'Das sind MOSFETs.'], ['Tiefe Schaltverluste, aber hohe Leitverluste', 'Umgekehrt: tiefe Leit-, h\u00f6here Schaltverluste als IGBT.'], ['Spannungsgesteuert ohne Gatestrom', 'Der IGCT braucht kr\u00e4ftige Gatestromimpulse aus Kondensatoren.']],
    h: 'Integrated Gate Commutated Thyristor.', z: 'Treiber im Bauteil.'},
  {f: 'Wie verh\u00e4lt sich ein eingeschalteter n-Kanal-MOSFET bei negativer Drain-Source-Spannung?', ok: ['Der Kanal leitet auch r\u00fcckw\u00e4rts, ohmsch und ohne Schwellspannung, die Body-Diode wird \u00fcberbr\u00fcckt', 'Skript Abbildung 2.24.'],
    falsch: [['Er sperrt r\u00fcckw\u00e4rts bis zur vollen Sperrspannung', 'R\u00fcckw\u00e4rts leitet mindestens die Body-Diode.'], ['Nur die Body-Diode leitet, mit 0.7 V', 'Das gilt bei ausgeschaltetem Kanal.'], ['Er geht in den Lawinendurchbruch', 'Kein Durchbruch, der Kanal leitet.']],
    h: 'Der Kanal ist ein Widerstand.', z: 'Ein Widerstand leitet in beide Richtungen.'},
  {f: 'Warum braucht ein IGBT eine separate antiparallele Diode?', ok: ['R\u00fcckw\u00e4rts sperrt sein unterer pn-\u00dcbergang, nur bis einige 10 V, er kann nicht r\u00fcckw\u00e4rts leiten', 'Anders als der MOSFET hat er keine nutzbare Body-Diode.'],
    falsch: [['Um die Schwellspannung zu senken', 'Die Diode leitet nur r\u00fcckw\u00e4rts.'], ['Weil er sonst vorw\u00e4rts nicht leitet', 'Vorw\u00e4rts leitet er \u00fcber Kanal und unteren pn-\u00dcbergang.'], ['F\u00fcr die Potentialtrennung des Gates', 'Das ist Aufgabe des Treibers.']],
    h: 'Struktur: unten ein zus\u00e4tzlicher p-Bereich.', z: 'Ein pn-\u00dcbergang mehr als beim MOSFET.'},
  {f: 'Typische Werte beim IGBT?', ok: [T`$V_{CE(sat)}$ 1 bis 3 V, Schwelle $V_{GE(th)}$ 4 bis 6 V, Gate mit 15 V ansteuern, nie \u00fcber 20 V`, 'Skript 2.7.1 und 3.7.'],
    falsch: [[T`$V_{CE(sat)}$ 0.1 V, Gate mit 5 V`, 'Zu tief. IGBT haben immer die Schwellspannung des pn-\u00dcbergangs.'], [T`Gate mit 30 V f\u00fcr kleinste Verluste`, '\u00dcber 20 V bricht die Gate-Isolation durch.'], [T`$V_{GE(th)}$ 0.7 V wie eine Diode`, 'Die Gateschwelle ist eine MOS-Schwelle, 4 bis 6 V.']],
    h: 'Zwei Schwellen: Gate und Leistungspfad.', z: 'Gate 15 V, Durchlass 1 bis 3 V.'},
  {f: 'Bei welchem Strom hat ein IGBT gegen\u00fcber einem vergleichbaren MOSFET Vorteile?', ok: ['Bei hohen Str\u00f6men: Die feste Schwellspannung f\u00e4llt dann weniger ins Gewicht als der Widerstand des MOSFET', 'Abbildung 2.32: bei kleinem Strom ist der MOSFET besser.'],
    falsch: [['Bei kleinen Str\u00f6men', 'Dort dominiert die Schwellspannung des IGBT.'], ['Bei jedem Strom', 'Die Kennlinien schneiden sich.'], ['Nie, der MOSFET ist immer besser', 'Bei hohen Str\u00f6men hat der IGBT weniger Leitverluste.']],
    h: 'IGBT: $U_{T0} + R_eI$, MOSFET: $R_{DS,on}I$.', z: 'Die Geraden schneiden sich.'},
  {f: 'Welches Bauteil w\u00e4hlst du f\u00fcr ein Schaltnetzteil mit einigen hundert kHz und kleiner Leistung?', ok: ['Si-MOSFET', 'Tabelle 2.8: Si-MOSFET bis etwa 10 kVA und 1 MHz.'],
    falsch: [['Netz-Thyristor', 'Nur einschaltbar, f\u00fcr 50 Hz.'], ['IGCT', 'Einige hundert Hz, sehr hohe Leistungen.'], ['GTO', 'Unter 100 Hz.']],
    h: 'Schnell und klein.', z: 'Unipolar, kurze Schaltzeiten.'},
  {f: 'Welches Bauteil hat laut Tabelle 2.7 die h\u00f6chste Sperrspannung?', ok: ['Netz-Thyristor, etwa 8000 V', 'IGBT 6500 V, IGCT 4500 V, SiC-MOSFET 1700 V, Si-MOSFET 1000 V.'],
    falsch: [['IGBT, etwa 6500 V', 'Hoch, aber der Thyristor liegt dar\u00fcber.'], ['SiC-MOSFET, etwa 1700 V', 'Viel tiefer.'], ['IGCT, etwa 4500 V', 'Tiefer als IGBT und Thyristor.']],
    h: 'Die langsamsten Bauteile sperren am meisten.', z: '8 kV, 6 kA.'},
  {f: 'Warum sind SiC-MOSFETs trotz guter Eigenschaften noch nicht \u00fcberall im Einsatz?', ok: ['H\u00f6herer Preis und noch nicht ganz verstandenes Langzeitverhalten', 'Einsatz dort, wo Wirkungsgrad wichtiger ist als Kosten: E-Auto, PV, Rechenzentren.'],
    falsch: [['Sie sperren weniger Spannung als Si', 'SiC bis 1700 V, Si-MOSFET bis etwa 1000 V.'], ['Sie schalten langsamer', 'Sie schalten schneller, etwa 20 ns.'], ['Sie haben eine Schwellspannung im Kanal', 'Auch der SiC-Kanal ist ohmsch.']],
    h: 'Technisch top, aber?', z: 'Preis und Erfahrung.'}
];
GEN.b_begriff = () => ausListe('bau', BAU);

B.kreuz = ({rds, ut0, re}) => {
  const ix = ut0 / (rds - re);
  const o = (v, warum) => ({text: M(fA(v)), wert: v, warum});
  return sc('bau', {frage: T`MOSFET mit $R_{DS,on} = ${fR(rds)}$, IGBT mit $U_{T0} = ${fV(ut0)}$ und $R_e = ${fR(re)}$. Ab welchem Strom hat der IGBT den kleineren Spannungsabfall?`,
    ok: o(ix, T`Gleichsetzen: $R_{DS,on}I = U_{T0} + R_eI$.`),
    falsch: [o(ut0 / rds, 'Den Widerstand des IGBT vergessen.'), o(ut0 / (rds + re), 'Widerst\u00e4nde addiert statt subtrahiert.'), o(rds / ut0, 'Bruch umgedreht.'), o(ut0 / re, 'Mit dem IGBT-Widerstand allein gerechnet.')],
    hinweis: T`Spannungsabfall MOSFET $R_{DS,on}I$, IGBT $U_{T0} + R_eI$. Schnittpunkt suchen.`, zw: T`$I = \frac{U_{T0}}{R_{DS,on} - R_e}$`,
    weg: [T`$I = \frac{${fZ(ut0)}}{${fZ(rds, 4)} - ${fZ(re, 4)}} = ${fA(ix)}$.`, 'Darunter ist der MOSFET besser, dar\u00fcber der IGBT.'],
    chk: {orakel: 'kreuz', rds, ut0, re}, min: 2});
};
GEN.b_kreuz = () => { const rds = pick([40, 50, 60, 80, 100]) / 1000, re = pick([5, 10, 15, 20]) / 1000; return B.kreuz({rds, ut0: pick([0.7, 0.8, 1.0, 1.2]), re}); };

// ---------- 3 Ansteuerung ----------
B.gatet = ({uext, uz, r, c}) => {
  const tau = r * c, ok = -tau * Math.log(1 - uz / uext);
  const o = (v, warum) => ({text: M(fT(v)), wert: v, warum});
  return sc('treiber', {frage: T`Ein Treiber legt $${fV(uext)}$ als Sprung an das Gate. Gate-Kapazit\u00e4t $${fC(c)}$, Widerstand im Gatekreis $${fR(r)}$. Wann erreicht die Gatespannung am Chip $${fV(uz)}$?`,
    ok: o(ok, T`RC-Ladekurve: $u = U(1 - e^{-t/\tau})$ nach $t$ aufl\u00f6sen.`),
    falsch: [o(tau, T`Nach $\tau$ sind es erst 63 %.`), o(tau * uz / uext, 'Linear statt exponentiell gerechnet.'), o(-tau * Math.log(uz / uext), T`$\ln\frac{U_z}{U}$ statt $\ln\left(1 - \frac{U_z}{U}\right)$.`), o(5 * tau, T`$5\tau$ ist die Faustregel f\u00fcr fast voll, nicht f\u00fcr diesen Wert.`)],
    hinweis: T`$u_{GE}(t) = U_{GE,ext}\left(1 - e^{-t/\tau}\right)$, $\tau = RC$.`, zw: T`$\tau = ${fT(tau)}$`,
    weg: [T`$\tau = ${fR(r)} \cdot ${fC(c)} = ${fT(tau)}$.`, T`$t = -\tau\ln\left(1 - \frac{${fZ(uz)}}{${fZ(uext)}}\right) = ${fT(ok)}$.`],
    chk: {orakel: 'gatet', uext, uz, r, c}, min: 2});
};
GEN.t_gate = () => B.gatet({uext: 15, uz: pick([10, 12, 13, 14]), r: pick([0.54, 0.66, 1, 2.2, 4.7, 10]), c: pick([10, 22, 47, 100, 185]) * 1e-9});

B.rext = ({r1, r2, k}) => {
  const ok = (r2 - k * r1) / (k - 1);
  const o = (v, warum) => ({text: M(fR(v)), wert: v, warum});
  return sc('treiber', {frage: T`Zwei parallele IGBT-Module haben interne Gatewiderst\u00e4nde $${fR(r1)}$ und $${fR(r2)}$, gleiche Kapazit\u00e4t. Mit gleichem externem Widerstand vor jedem Gate sollen sich die Zeitkonstanten h\u00f6chstens um $${pc(k - 1)}$ unterscheiden. Welches $R_{G,ext}$ braucht es mindestens?`,
    ok: o(ok, T`$\frac{R_{ext} + R_2}{R_{ext} + R_1} = ${fZ(k)}$ nach $R_{ext}$ aufl\u00f6sen.`),
    falsch: [o((r2 - r1) / (k - 1), T`$R_1$ auf der rechten Seite vergessen.`), o(k * r2 - r1, 'Falsch umgestellt.'), o((r2 - r1) / k, 'Durch $k$ statt durch $k - 1$ geteilt.'), o((r2 - k * r1) / k, 'Durch $k$ statt durch $k - 1$ geteilt.')],
    hinweis: T`$\frac{\tau_2}{\tau_1} = \frac{(R_{ext} + R_2)C}{(R_{ext} + R_1)C} \le k$.`, zw: T`$R_{ext}(k - 1) = R_2 - k R_1$`,
    weg: [T`$R_{ext} + ${fZ(r2)} = ${fZ(k)}\,(R_{ext} + ${fZ(r1)})$.`, T`$R_{ext} = \frac{${fZ(r2)} - ${fZ(k)}\cdot${fZ(r1)}}{${fZ(k - 1)}} = ${fR(ok)}$.`, 'Preis: langsameres Schalten, h\u00f6here Schaltverluste.'],
    chk: {orakel: 'rext', r1, r2, k}, min: 2});
};
GEN.t_rext = () => { const r1 = pick([0.5, 0.54, 0.8, 1.0]), r2 = r6(r1 + pick([0.1, 0.12, 0.2, 0.3])); return B.rext({r1, r2, k: pick([1.05, 1.1])}); };

const TREIBER = [
  {f: 'Warum muss die Ansteuerung von Leistungshalbleitern potentialgetrennt sein?', ok: ['Die Gates liegen auf verschiedenen, teils springenden Potentialen, zum Beispiel am Emitter des oberen Schalters im Tiefsetzsteller', 'Die Steuerspannung bezieht sich auf Emitter oder Source, nicht auf Masse.'],
    falsch: [['Weil Gates hohe Str\u00f6me brauchen', 'MOSFET und IGBT brauchen kaum Steuerleistung.'], ['Wegen der Schaltfrequenz', 'Auch bei tiefer Frequenz ist das Potential das Problem.'], ['Nur aus Gr\u00fcnden der EMV', 'Ohne Trennung ginge es gar nicht.']],
    h: 'Wo liegt der Emitter des oberen Schalters im Buck?', z: 'Abwechselnd auf $U_1$ und auf null.'},
  {f: 'Was kann eine optische \u00dcbertragung (Glasfaser) zum Treiber liefern?', ok: ['Nur die Schaltinformation, die Schaltleistung muss separat potentialfrei zugef\u00fchrt werden', 'Daf\u00fcr galvanisch getrennt und st\u00f6rfest.'],
    falsch: [['Information und Energie', 'Licht transportiert nicht genug Energie.'], ['Nur die Energie', 'Umgekehrt.'], ['Nichts, sie dient nur der R\u00fcckmeldung', 'Sie \u00fcbertr\u00e4gt die Schaltbefehle.']],
    h: 'Fotodiode am Treiber.', z: 'Signal ja, Leistung nein.'},
  {f: 'Was ist Active Clamping beim IGBT-Treiber?', ok: ['Eine Z-Diode zwischen Kollektor und Gate schaltet den IGBT bei \u00dcberspannung kurz ein und begrenzt so $u_{CE}$', 'Schutz vor Abschalt\u00fcberspannung $L\\frac{di}{dt}$.'],
    falsch: [['Eine Begrenzung der Gatespannung auf 18 V', 'Das machen $Z_1$ und $Z_2$ am Gate.'], ['Ein zweiter Widerstand f\u00fcr das Ausschalten', 'Das ist die asymmetrische Ansteuerung.'], ['Eine Totzeit zwischen den Schaltern', 'Das ist der Br\u00fcckenkurzschlussschutz.']],
    h: 'C-G-Strecke.', z: T`Ansprechspannung unter $u_{CE,max}$.`},
  {f: 'Warum schaltet man einen Kurzschluss mit reduzierter Stromsteilheit ab?', ok: ['Die Abschaltzeit ist fast unabh\u00e4ngig vom Strom. Bei grossem Strom wird $\\frac{di}{dt}$ und damit $L\\frac{di}{dt}$ sonst zu gross', 'Eigener Eingang $R_{G,sc}$ im Treiber.'],
    falsch: [['Damit die Schaltverluste sinken', 'Langsames Abschalten erh\u00f6ht sie, sch\u00fctzt aber vor \u00dcberspannung.'], ['Weil der IGBT sonst wieder einschaltet', 'Es geht um die \u00dcberspannung.'], ['Damit die Sicherung zuerst ausl\u00f6st', 'Der Treiber reagiert in \u00b5s.']],
    h: T`$u = L\frac{di}{dt}$ mit grossem $\Delta i$.`, z: 'Gleiche Zeit, gr\u00f6sserer Strom, gr\u00f6sseres $\\frac{di}{dt}$.'},
  {f: 'Wozu dient die Totzeit (Sicherheitszeit) in einem Br\u00fcckenzweig?', ok: ['Damit nie beide Schalter eines Zweigs gleichzeitig leiten und die Quelle kurzschliessen', 'Typisch etwa 100 ns, in dieser Zeit f\u00fchren die Freilaufdioden den Strom.'],
    falsch: [['Damit die Gate-Kapazit\u00e4t ganz geladen ist', 'Es geht um den Zweig, nicht um ein Gate.'], ['Um die Ausgangsspannung zu erh\u00f6hen', 'Die Totzeit verf\u00e4lscht sie eher etwas.'], ['Um Reverse Recovery zu verhindern', 'Sie verhindert den Br\u00fcckenkurzschluss.']],
    h: 'Oberer und unterer Schalter im selben Zweig.', z: 'Nie beide ein.'},
  {f: 'Welche Wirkung hat ein kleiner Gatewiderstand $R_G$?', ok: [T`Schnelle Flanken und kleine Schaltverluste, aber hohe $\frac{di}{dt}$ und $\frac{du}{dt}$ mit EMV-Problemen`, 'Gut bei schneller Freilaufdiode und hoher Frequenz, Skript 4.6.5.'],
    falsch: [['Langsames Schalten und hohe Schaltverluste', 'Das bewirkt ein grosser $R_G$.'], ['Kleinere Leitverluste', 'Leitverluste h\u00e4ngen von $R_{DS,on}$ und Strom ab.'], ['Mildert Reverse Recovery der Diode', 'Daf\u00fcr nimmt man einen gr\u00f6sseren $R_G$.']],
    h: 'RC-Glied am Gate.', z: 'Kleines R, kleines $\\tau$.'}
];
GEN.t_begriff = () => ausListe('treiber', TREIBER);

// ---------- 4.3 Tiefsetzsteller ----------
B.bucka = ({u1, u2, p}) => {
  const a = u2 / u1, i2 = p / u2, i1 = p / u1;
  const txt = w => T`$a = ${fZ(w[0])}$, $\bar I_2 = ${fA(w[1])}$, $\bar I_1 = ${fA(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('buck', {frage: T`Tiefsetzsteller, ideal, nicht l\u00fcckend: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $P_2 = ${fW(p)}$. Tastverh\u00e4ltnis, mittlerer Ausgangs- und Eingangsstrom?`,
    ok: o([a, i2, i1], T`$a = \frac{U_2}{U_1}$, $\bar I_1 = a\,\bar I_2$ aus der Leistungsbilanz.`),
    falsch: [o([a, i2, i2], 'Eingangsstrom gleich Ausgangsstrom gilt nur w\u00e4hrend der Einschaltzeit.'), o([1 - a, i2, i1], 'Boost-Formel: Beim Tiefsetzsteller ist $a = \\frac{U_2}{U_1}$.'), o([a, i1, i2], 'Str\u00f6me vertauscht: Die tiefere Spannung hat den gr\u00f6sseren Strom.'), o([a, i2, i2 / a], 'Durch $a$ geteilt statt multipliziert.')],
    hinweis: T`Spannungs-Zeit-Fl\u00e4che an $L$: $a(U_1 - U_2) = (1 - a)U_2$. Ideal: $P_1 = P_2$.`, zw: T`$a = \frac{${fZ(u2)}}{${fZ(u1)}}$`,
    weg: [T`$a = \frac{U_2}{U_1} = ${fZ(a)}$.`, T`$\bar I_2 = \frac{P_2}{U_2} = ${fA(i2)}$, $\bar I_1 = \frac{P_2}{U_1} = ${fA(i1)}$.`],
    chk: {orakel: 'bucka', u1, u2, p}, min: 1});
};
const buckZufall = () => { const u1 = pick([24, 40, 48, 100, 400, 500, 600]); const a = pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75]); return {u1, u2: r6(u1 * a), p: pick([50, 100, 200, 600, 1000, 2000])}; };
GEN.k_bucka = () => B.bucka(buckZufall());

B.buckdi = ({u1, u2, l, f}) => {
  const a = u2 / u1, di = (a - a * a) * u1 / (l * f);
  const o = (v, warum) => ({text: M(fA(v)), wert: v, warum});
  return sc('buck', {frage: T`Tiefsetzsteller mit $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $L = ${fH(l)}$, $f_S = ${fHz(f)}$. Wie gross ist der Stromrippel $\Delta I_2$ (Spitze-Spitze)?`,
    ok: o(di, T`Gl. (4.6): $\Delta I_2 = (a - a^2)\frac{U_1}{L f_S}$.`),
    falsch: [o(a * u1 / (l * f), 'An $L$ liegt w\u00e4hrend $t_{ein}$ $U_1 - U_2$, nicht $U_1$.'), o(u1 / (4 * l * f), 'Das ist der Rippel bei $a = 0.5$, nicht beim aktuellen $a$.'), o((u1 - u2) / (l * f), 'Die Einschaltdauer $a\\,T$ vergessen.'), o(di / 2, 'Nur die Amplitude, nicht Spitze-Spitze.')],
    hinweis: T`W\u00e4hrend $t_{ein} = aT$: $U_1 - U_2 = L\frac{\Delta I_2}{t_{ein}}$.`, zw: T`$a = ${fZ(a)}$, $t_{ein} = ${fT(a / f)}$`,
    weg: [T`$a = ${fZ(a)}$, $t_{ein} = a/f_S = ${fT(a / f)}$.`, T`$\Delta I_2 = \frac{(${fZ(u1)} - ${fZ(u2)}) \cdot ${fT(a / f)}}{${fH(l)}} = ${fA(di)}$.`],
    chk: {orakel: 'buckdi', u1, u2, l, f}, min: 2});
};
GEN.k_buckdi = () => { const b = buckZufall(); return B.buckdi({u1: b.u1, u2: b.u2, l: pick([0.1, 0.22, 0.47, 1, 2.2, 4.7]) * 1e-3, f: pick([10e3, 20e3, 50e3, 100e3])}); };

B.buckl = ({u1, f, dimax}) => {
  const ok = u1 / (4 * f * dimax);
  const o = (v, warum) => ({text: M(fH(v)), wert: v, warum});
  return sc('buck', {frage: T`Ein Tiefsetzsteller an $U_1 = ${fV(u1)}$, $f_S = ${fHz(f)}$ soll bei jedem Tastverh\u00e4ltnis h\u00f6chstens $\Delta I_2 = ${fA(dimax)}$ Rippel haben. Welche Induktivit\u00e4t braucht es mindestens?`,
    ok: o(ok, T`Schlimmster Fall $a = 0.5$: $\Delta I_{2,max} = \frac{U_1}{4Lf_S}$.`),
    falsch: [o(u1 / (f * dimax), 'Den Faktor $a - a^2 = \\frac14$ vergessen.'), o(u1 / (2 * f * dimax), 'Mit $a = 0.5$ nur einmal multipliziert, es ist $a(1 - a) = \\frac14$.'), o(4 * u1 / (f * dimax), 'Faktor 4 in den Z\u00e4hler gesetzt.')],
    hinweis: T`$\Delta I_2(a)$ ist bei $a = 0.5$ maximal, unabh\u00e4ngig von $U_1$, $L$ und $f_S$.`, zw: T`$L = \frac{U_1}{4 f_S \Delta I_{2,max}}$`,
    weg: [T`$L = \frac{${fZ(u1)}}{4 \cdot ${fZ(f)} \cdot ${fZ(dimax)}} = ${fH(ok)}$.`], chk: {orakel: 'buckl', u1, f, dimax}, min: 1});
};
GEN.k_buckl = () => B.buckl({u1: pick([24, 48, 100, 325, 400, 600]), f: pick([20e3, 50e3, 100e3, 200e3]), dimax: pick([0.2, 0.4, 0.5, 1, 2])});

B.buckil = ({u1, u2, p, l, f}) => {
  const a = u2 / u1, i2 = p / u2, di = (a - a * a) * u1 / (l * f), ok = [i2 - di / 2, i2 + di / 2, a / f];
  const txt = w => T`$i_{L,min} = ${fA(w[0])}$, $i_{L,max} = ${fA(w[1])}$, Anstieg w\u00e4hrend $${fT(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('buck', {frage: T`Tiefsetzsteller: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $P_2 = ${fW(p)}$, $L = ${fH(l)}$, $f_S = ${fHz(f)}$. Zwischen welchen Werten pendelt $i_L$, und wie lange steigt er?`,
    ok: o(ok, T`Mittelwert $\bar I_2$, Rippel symmetrisch darum, Anstieg w\u00e4hrend $t_{ein} = aT$.`),
    falsch: [o([i2 - di, i2 + di, a / f], 'Den ganzen Rippel auf jede Seite gelegt. Je die H\u00e4lfte.'), o([i2 - di / 2, i2 + di / 2, (1 - a) / f], 'Anstieg und Abfall vertauscht. Der Strom steigt, wenn der Schalter leitet.'), o([0, 2 * i2, a / f], 'L\u00fcckgrenze angenommen. Das gilt nur, wenn $\\Delta I_2 = 2\\bar I_2$.')],
    hinweis: T`$\bar I_2 = \frac{P_2}{U_2}$, $\Delta I_2 = \frac{(U_1 - U_2)\,aT}{L}$, dann $\bar I_2 \pm \frac{\Delta I_2}{2}$.`, zw: T`$\bar I_2 = ${fA(i2)}$, $\Delta I_2 = ${fA(di)}$`,
    weg: [T`$a = ${fZ(a)}$, $\bar I_2 = ${fA(i2)}$, $\Delta I_2 = ${fA(di)}$.`, T`$i_L$ zwischen $${fA(ok[0])}$ und $${fA(ok[1])}$, Anstieg in $t_{ein} = ${fT(a / f)}$.`],
    chk: {orakel: 'buckil', u1, u2, p, l, f}, min: 3, pkt: 2});
};
GEN.k_buckil = () => { const u1 = pick([100, 300, 500]), a = pick([0.4, 0.5, 0.6]), u2 = r6(u1 * a), i2 = pick([2, 4, 5, 10]), f = pick([20e3, 50e3]); const di = pick([0.1, 0.2, 0.3]) * i2; return B.buckil({u1, u2, p: r6(u2 * i2), l: +((u1 - u2) * a / f / di).toPrecision(2), f}); };

B.lueck = ({u1, u2, l, f, i2}) => {
  const a = u2 / u1, di = (a - a * a) * u1 / (l * f), lk = i2 < di / 2;
  const ok = lk ? 'lueckt' : 'kont';
  const opt = (w, text, warum) => ({text, wert: w, warum});
  return sc('buck', {frage: T`Tiefsetzsteller: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $L = ${fH(l)}$, $f_S = ${fHz(f)}$, Laststrom $\bar I_2 = ${fA(i2)}$. L\u00fcckt der Strom?`,
    ok: lk ? opt(ok, T`Ja, weil $\bar I_2 < \frac{\Delta I_2}{2} = ${fA(di / 2)}$`, 'L\u00fcckgrenze Skript 4.3.3.') : opt(ok, T`Nein, weil $\bar I_2 > \frac{\Delta I_2}{2} = ${fA(di / 2)}$`, 'Der Strom f\u00e4llt nie auf null.'),
    falsch: [lk ? opt('x1', T`Nein, weil $\bar I_2 > 0$`, 'Positiver Mittelwert gen\u00fcgt nicht, das Minimum muss \u00fcber null liegen.') : opt('x1', T`Ja, weil $\bar I_2 < \Delta I_2$`, 'Die Grenze ist $\\frac{\\Delta I_2}{2}$, nicht $\\Delta I_2$.'),
      opt('x2', T`Das h\u00e4ngt nur vom Tastverh\u00e4ltnis ab`, 'Es h\u00e4ngt vom Laststrom und vom Rippel ab.'),
      lk ? opt('x3', T`Nein, weil $\bar I_2 > \Delta I_2 / 4$`, 'Die Grenze ist $\\frac{\\Delta I_2}{2}$.') : opt('x3', T`Ja, weil $\bar I_2 < 2\Delta I_2$`, 'Keine Bedingung aus dem Skript.'),
      opt('x4', T`Ein Tiefsetzsteller l\u00fcckt nie, die Diode verhindert das`, 'Bei kleinem Laststrom l\u00fcckt jeder Tiefsetzsteller.')],
    hinweis: T`L\u00fcckbetrieb, wenn $\bar I_2 < \frac{\Delta I_2}{2}$. Erst $\Delta I_2$ mit Gl. (4.6).`, zw: T`$\Delta I_2 = ${fA(di)}$`,
    weg: [T`$a = ${fZ(a)}$, $\Delta I_2 = ${fA(di)}$, Grenze $${fA(di / 2)}$.`, lk ? 'L\u00fcckt: Die Ausgangsspannung steigt und wird lastabh\u00e4ngig, daf\u00fcr kein Reverse Recovery an der Diode.' : 'Nicht l\u00fcckend: die Formeln f\u00fcr CCM gelten.'],
    chk: {orakel: 'lueck', u1, u2, l, f, i2}, min: 2});
};
GEN.k_lueck = () => { const b = buckZufall(); return B.lueck({u1: b.u1, u2: b.u2, l: pick([0.1, 0.22, 0.47, 1]) * 1e-3, f: pick([20e3, 50e3, 100e3]), i2: pick([0.1, 0.2, 0.5, 1, 2, 5])}); };

// ---------- 4.4 Hochsetzsteller ----------
B.boost = ({u1, u2, i2}) => {
  const a = 1 - u1 / u2, p = u2 * i2, i1 = p / u1;
  const txt = w => T`$a = ${fZ(w[0])}$, $P = ${fW(w[1])}$, $\bar I_1 = ${fA(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('boost', {frage: T`Hochsetzsteller, ideal: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, mittlerer Ausgangsstrom $\bar I_2 = ${fA(i2)}$. Tastverh\u00e4ltnis, Leistung, mittlerer Eingangsstrom?`,
    ok: o([a, p, i1], T`$U_2 = \frac{U_1}{1 - a}$, $\bar I_2 = \bar I_1(1 - a)$.`),
    falsch: [o([u1 / u2, p, i1], T`Das ist $1 - a$, nicht $a$.`), o([a, p, i2 * (1 - a)], 'Strom in die falsche Richtung umgerechnet. Die tiefere Spannung hat den gr\u00f6sseren Strom.'), o([a, u1 * i2, i2], 'Ausgangsstrom mit der Eingangsspannung multipliziert.'), o([u2 / u1 - 1, p, i1], 'Keine Boost-Formel.')],
    hinweis: T`Gl. (4.8): $U_2 = \frac{U_1}{1 - a}$, also $1 - a = \frac{U_1}{U_2}$.`, zw: T`$1 - a = \frac{${fZ(u1)}}{${fZ(u2)}}$`,
    weg: [T`$1 - a = \frac{U_1}{U_2} = ${fZ(1 - a)}$, $a = ${fZ(a)}$.`, T`$P = U_2\bar I_2 = ${fW(p)}$, $\bar I_1 = \frac{P}{U_1} = ${fA(i1)}$.`],
    chk: {orakel: 'boost', u1, u2, i2}, min: 2});
};
const boostZufall = () => { const u1 = pick([12, 24, 48, 100, 200, 300]); return {u1, u2: r6(u1 / pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.8])), i2: pick([1, 2, 5, 10, 20])}; };
GEN.o_boost = () => B.boost(boostZufall());

B.boostdi = ({u1, u2, l, f, i1}) => {
  const a = 1 - u1 / u2, di = u1 * a / (l * f), ok = [di, i1 - di / 2, i1 + di / 2];
  const txt = w => T`$\Delta I_1 = ${fA(w[0])}$, $i_1$ zwischen $${fA(w[1])}$ und $${fA(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('boost', {frage: T`Hochsetzsteller: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $L = ${fH(l)}$, $f_S = ${fHz(f)}$, mittlerer Eingangsstrom $\bar I_1 = ${fA(i1)}$. Rippel und Grenzen des Drosselstroms?`,
    ok: o(ok, T`W\u00e4hrend $t_{ein}$ liegt $U_1$ an $L$: $\Delta I_1 = \frac{U_1\,aT}{L}$.`),
    falsch: [o([u2 * a / (l * f), i1 - u2 * a / (l * f) / 2, i1 + u2 * a / (l * f) / 2], 'Mit $U_2$ statt $U_1$. Bei geschlossenem Schalter liegt nur $U_1$ an der Drossel.'),
      o([u1 * (1 - a) / (l * f), i1 - u1 * (1 - a) / (l * f) / 2, i1 + u1 * (1 - a) / (l * f) / 2], 'Mit der Ausschaltdauer gerechnet.'),
      o([di, i1 - di, i1 + di], 'Den ganzen Rippel auf jede Seite gelegt.')],
    hinweis: T`Schalter zu: $u_L = U_1$. Dann $\bar I_1 \pm \frac{\Delta I_1}{2}$.`, zw: T`$a = ${fZ(a)}$, $t_{ein} = ${fT(a / f)}$`,
    weg: [T`$a = 1 - \frac{U_1}{U_2} = ${fZ(a)}$, $t_{ein} = ${fT(a / f)}$.`, T`$\Delta I_1 = \frac{${fZ(u1)} \cdot ${fT(a / f)}}{${fH(l)}} = ${fA(di)}$, also $${fA(ok[1])}$ bis $${fA(ok[2])}$.`],
    chk: {orakel: 'boostdi', u1, u2, l, f, i1}, min: 2});
};
GEN.o_boostdi = () => { const b = boostZufall(); return B.boostdi({u1: b.u1, u2: b.u2, l: pick([1, 2.2, 4.7, 10]) * 1e-3, f: pick([1e3, 5e3, 10e3, 20e3]), i1: pick([10, 20, 25, 50])}); };

const BOOST = [
  {f: 'Was passiert beim idealen Hochsetzsteller mit $a \\to 1$?', ok: ['$U_2$ steigt theoretisch gegen unendlich. Bei $a = 1$ ist $U_1$ \u00fcber Drossel und Schalter kurzgeschlossen', 'Praktisch begrenzen Verluste und Bauteile, eine Absicherung ist sinnvoll.'],
    falsch: [['$U_2$ geht gegen null', 'Das w\u00e4re der Tiefsetzsteller bei $a \\to 0$.'], ['$U_2 = U_1$', 'Das gilt bei $a = 0$.'], ['$U_2 = 2U_1$', 'Das gilt bei $a = 0.5$.']],
    h: T`$U_2 = \frac{U_1}{1 - a}$.`, z: 'Nenner gegen null.'},
  {f: 'Wie entsteht beim Hochsetzsteller die h\u00f6here Ausgangsspannung?', ok: ['\u00d6ffnet der Schalter, baut die Drossel eine Spannung auf, die sich zu $U_1$ addiert, bis die Diode leitet', 'Der Drosselstrom kann nicht springen.'],
    falsch: [['Durch einen Transformator', 'Der Hochsetzsteller hat keinen Trafo.'], ['Durch Aufladen des Kondensators \u00fcber den Schalter', 'Bei geschlossenem Schalter sperrt die Diode, der Ausgang ist abgetrennt.'], ['Weil die Diode die Spannung verdoppelt', 'Die Diode l\u00e4sst nur durch.']],
    h: 'Strom in L, Schalter \u00f6ffnet.', z: T`$u_L = L\frac{di}{dt}$, $\frac{di}{dt} < 0$.`},
  {f: 'Wie lautet die ideale \u00dcbertragungsfunktion des Eintakt-Sperrwandlers ohne Trafo?', ok: [T`$U_2 = U_1\,\frac{a}{1 - a}$`, 'Gl. (5.1): kleiner als $U_1$ f\u00fcr $a < 0.5$, gr\u00f6sser f\u00fcr $a > 0.5$.'],
    falsch: [[T`$U_2 = a\,U_1$`, 'Tiefsetzsteller.'], [T`$U_2 = \frac{U_1}{1 - a}$`, 'Hochsetzsteller.'], [T`$U_2 = 2aU_1$`, 'Gegentaktwandler mit $\\ddot u = 1$.']],
    h: 'Ein: $u_L = U_1$, Aus: $u_L = -U_2$.', z: 'Spannungs-Zeit-Fl\u00e4che ausgleichen.'}
];
GEN.o_begriff = () => ausListe('boost', BOOST);

// ---------- 4.5 Vierquadrantensteller ----------
B.vq = ({u1, aa, ab, r, e}) => {
  const u2 = u1 * (aa - ab), i2 = (u2 - e) / r;
  const quad = u2 >= 0 ? (i2 >= 0 ? 'I' : 'II') : (i2 < 0 ? 'III' : 'IV');
  const txt = w => T`$U_{2,AV} = ${fV(w[0])}$, $\bar I_2 = ${fA(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('vq', {frage: T`Vierquadrantensteller an $U_1 = ${fV(u1)}$. Linker Zweig: $S_1$ mit $a_a = ${fZ(aa)}$, rechter Zweig: $S_3$ mit $a_b = ${fZ(ab)}$. Last: $R = ${fR(r)}$ in Serie mit $E = ${fV(e)}$ (Bezug wie $u_2$). Mittlere Lastspannung und mittlerer Strom?`,
    ok: o([u2, i2], T`Gl. (4.10): $U_{2,AV} = U_1(a_a - a_b)$, dann $\bar I_2 = \frac{U_{2,AV} - E}{R}$.`),
    falsch: [o([u1 * (ab - aa), (u1 * (ab - aa) - e) / r], 'Zweige vertauscht.'), o([u1 * (aa + ab - 1), (u1 * (aa + ab - 1) - e) / r], 'Keine Formel aus dem Skript.'), o([u2, u2 / r], 'Die Gegenspannung $E$ vergessen.'), o([u1 * aa, (u1 * aa - e) / r], 'Nur den linken Zweig ber\u00fccksichtigt.')],
    hinweis: T`Zweig a liefert im Mittel $a_aU_1$, Zweig b $a_bU_1$, gegen die negative Schiene. Die Differenz liegt an der Last.`, zw: T`$U_{2,AV} = ${fZ(u1)}\,(${fZ(aa)} - ${fZ(ab)})$`,
    weg: [T`$U_{2,AV} = ${fZ(u1)}\cdot${fZ(aa - ab)} = ${fV(u2)}$.`, T`$\bar I_2 = \frac{${fZ(u2)} - (${fZ(e)})}{${fZ(r)}} = ${fA(i2)}$, Quadrant ${quad}.`],
    chk: {orakel: 'vq', u1, aa, ab, r, e}, min: 2});
};
GEN.v_u = () => { const aa = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]), ab = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]); if (aa === ab) return null; const u1 = pick([48, 100, 200, 400]); return B.vq({u1, aa, ab, r: pick([1, 2, 5]), e: r6(u1 * (aa - ab) * pick([0.6, 0.8, 1.2, 1.4]))}); };

const QUAD = {I: 'Quadrant I: $u_2 > 0$, $i_2 > 0$, Last nimmt Leistung auf', II: 'Quadrant II: $u_2 > 0$, $i_2 < 0$, R\u00fcckspeisung', III: 'Quadrant III: $u_2 < 0$, $i_2 < 0$, Last nimmt Leistung auf', IV: 'Quadrant IV: $u_2 < 0$, $i_2 > 0$, R\u00fcckspeisung'};
B.quad = ({su, si}) => {
  const q = su > 0 ? (si > 0 ? 'I' : 'II') : (si < 0 ? 'III' : 'IV');
  const o = (k, warum) => ({text: QUAD[k], wert: k, warum});
  return sc('vq', {frage: T`Am Vierquadrantensteller ist die mittlere Lastspannung ${su > 0 ? 'positiv' : 'negativ'} und der mittlere Laststrom ${si > 0 ? 'positiv' : 'negativ'} (Z\u00e4hlpfeile wie $p_2 = u_2 i_2$). Welcher Quadrant, welcher Energiefluss?`,
    ok: o(q, '$p_2 = u_2 i_2$: gleiches Vorzeichen heisst Aufnahme durch die Last.'),
    falsch: Object.keys(QUAD).filter(k => k !== q).map(k => o(k, `Das ist ${k}. Vorzeichen von $u_2$ und $i_2$ pr\u00fcfen.`)),
    hinweis: 'Diagramm: Strom waagrecht, Spannung senkrecht. Quadranten gegen den Uhrzeigersinn ab oben rechts.', zw: T`$p_2 = u_2 i_2$`,
    weg: [QUAD[q] + '.'], chk: {orakel: 'quad', su, si}, min: 1});
};
GEN.v_quad = () => B.quad({su: pick([1, -1]), si: pick([1, -1])});

// Br\u00fccke: T1 oben links, T2 unten links, T3 oben rechts, T4 unten rechts. A links, B rechts, i2 > 0 von A nach B.
const PFADE = [
  {z: 'Alle Transistoren aus, $i_2 > 0$', ok: '$D_2$ und $D_3$, $u_2 = -U_1$', w: 'Strom fliesst von A durch die Last zu B, \u00fcber $D_3$ zur positiven Schiene, durch die Quelle zur\u00fcck und \u00fcber $D_2$ zu A. R\u00fcckspeisung.'},
  {z: 'Alle Transistoren aus, $i_2 < 0$', ok: '$D_1$ und $D_4$, $u_2 = +U_1$', w: 'Strom von B nach A, \u00fcber $D_1$ zur positiven Schiene, aus der negativen \u00fcber $D_4$ zu B. Klausur 1, Boost Zustand 2.'},
  {z: '$T_1$ und $T_4$ ein, $i_2 > 0$', ok: '$T_1$ und $T_4$, $u_2 = +U_1$', w: 'Die Quelle speist die Last direkt, Quadrant I.'},
  {z: '$T_1$ und $T_4$ ein, $i_2 < 0$', ok: '$D_1$ und $D_4$, $u_2 = +U_1$', w: 'Der Strom fliesst gegen die Transistorrichtung, also \u00fcber die antiparallelen Dioden. R\u00fcckspeisung, Quadrant II.'},
  {z: '$T_2$ und $T_4$ ein, $i_2 > 0$', ok: '$T_4$ und $D_2$, $u_2 = 0$', w: 'Unterer Freilauf: Strom von B \u00fcber $T_4$ zur negativen Schiene und \u00fcber $D_2$ zur\u00fcck zu A.'},
  {z: '$T_2$ und $T_3$ ein, $i_2 < 0$', ok: '$T_3$ und $T_2$, $u_2 = -U_1$', w: 'Klausur 1, Buck in Quadrant III, Zustand 1: Speisung mit negativer Spannung.'},
  {z: 'Nur $T_3$ ein, $i_2 < 0$', ok: '$T_3$ und $D_1$, $u_2 = 0$', w: 'Klausur 1, Buck Quadrant III, Zustand 2: oberer Freilauf von A \u00fcber $D_1$ und $T_3$ zu B.'},
  {z: 'Nur $T_2$ ein, $i_2 < 0$', ok: '$T_2$ und $D_4$, $u_2 = 0$', w: 'Klausur 1, Boost Quadrant II, Zustand 1: Stromaufbau \u00fcber $T_2$ und $D_4$.'}
];
GEN.v_pfad = () => {
  const p = pick(PFADE);
  const andere = mischen(PFADE.filter(x => x.ok !== p.ok)).slice(0, 5).map(x => [x.ok, `Das gilt f\u00fcr: ${x.z}.`]);
  return textSc('vq', T`H-Br\u00fccke: $T_1$ oben links, $T_2$ unten links, $T_3$ oben rechts, $T_4$ unten rechts, $D_k$ antiparallel. $i_2 > 0$ fliesst von A (links) durch die Last nach B (rechts), $u_2 = v_A - v_B$. Zustand: ${p.z}. Was leitet, welche Spannung liegt an der Last?`,
    [p.ok, p.w], andere, 'Zuerst die Stromrichtung durch die Last, dann am Knoten fragen: Kann der Strom durch den eingeschalteten Transistor, oder muss er \u00fcber eine Diode?', 'Dioden leiten vom Lastknoten zur positiven Schiene ($D_1$, $D_3$) und von der negativen Schiene zum Lastknoten ($D_2$, $D_4$).', [p.ok + '.', p.w]);
};

const VQ = [
  {f: 'Warum taktet man beide Zweige des Vierquadrantenstellers mit gleicher Frequenz, aber zeitlich versetzt?', ok: ['Die wirksame Pulsfrequenz an der Last verdoppelt sich, der Stromrippel sinkt oder die Drossel wird kleiner', 'Skript 4.5.'],
    falsch: [['Damit nie zwei Schalter gleichzeitig leiten', 'Pro Zweig leitet immer genau einer, das hat mit dem Versatz nichts zu tun.'], ['Damit die Schaltverluste halbiert werden', 'Jeder Schalter schaltet gleich oft.'], ['Um die Ausgangsspannung zu verdoppeln', 'Der Mittelwert bleibt $U_1(a_a - a_b)$.']],
    h: 'Wie oft wechselt $u_2$ pro Periode?', z: 'Doppelt so oft.'},
  {f: 'Was setzt der Vierquadrantensteller als Hochsetzsteller voraus?', ok: ['Eine aktive Last mit Gegenspannung, zum Beispiel eine Gleichstrommaschine im Generatorbetrieb', 'Dann speist die Last \u00fcber Drossel und Dioden in $U_1$ zur\u00fcck.'],
    falsch: [['Einen Transformator', 'Kein Trafo n\u00f6tig.'], ['Eine rein ohmsche Last', 'Ein Widerstand kann keine Energie zur\u00fcckliefern.'], ['Dass alle vier Schalter gleichzeitig leiten', 'Br\u00fcckenkurzschluss.']],
    h: 'Woher kommt die Energie bei R\u00fcckspeisung?', z: 'Aus der Last.'}
];
GEN.v_begriff = () => ausListe('vq', VQ);

// ---------- 4.6 Buck mit realen Halbleitern ----------
B.areal = ({u1, u2, p, rds, ut0d, red}) => {
  const i = p / u2, ut = i * rds, ud = ut0d + i * red, ai = u2 / u1, ar = (u2 + ud) / (u1 - ut + ud), eta = ai / ar;
  const txt = w => T`$a_{real} = ${fZ(w[0], 4)}$, $\eta = ${pc(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('real', {frage: T`Buck: $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $P_2 = ${fW(p)}$. MOSFET $R_{DS,on} = ${fR(rds)}$, Diode $U_{T0} = ${fV(ut0d)}$, $R_e = ${fR(red)}$. Str\u00f6me in den Leitphasen konstant. Welches Tastverh\u00e4ltnis braucht es, und welcher Wirkungsgrad folgt aus den Leitverlusten?`,
    ok: o([ar, eta], T`Gl. (4.13): $a_{real} = \frac{U_2 + U_D}{U_1 - U_T + U_D}$, $\eta = \frac{a_{ideal}}{a_{real}}$.`),
    falsch: [o([ai, 1], 'Ideal gerechnet: Die Spannungsabf\u00e4lle verlangen ein gr\u00f6sseres $a$.'), o([(u2 + ud + ut) / u1, ai / ((u2 + ud + ut) / u1)], 'Beide Abf\u00e4lle einfach zu $U_2$ addiert. Sie wirken in verschiedenen Phasen.'),
      o([(u2 - ud) / (u1 - ut - ud), ai / ((u2 - ud) / (u1 - ut - ud))], 'Vorzeichen von $U_D$ falsch. W\u00e4hrend der Freilaufphase liegt $-U_D$ am Knoten.'), o([ar, 1 - ar + ai], 'Wirkungsgrad falsch gebildet: $\\eta = \\frac{P_2}{P_1} = \\frac{a_{ideal}}{a_{real}}$.')],
    hinweis: T`$U_T = \bar I_2 R_{DS,on}$, $U_D = U_{T0} + \bar I_2 R_e$. Dann $U_2 = a(U_1 - U_T) - (1 - a)U_D$ nach $a$ aufl\u00f6sen.`, zw: T`$\bar I_2 = ${fA(i)}$, $U_T = ${fV(ut)}$, $U_D = ${fV(ud)}$`,
    weg: [T`$\bar I_2 = ${fA(i)}$, $U_T = ${fV(ut)}$, $U_D = ${fV(ud)}$.`, T`$a_{real} = \frac{${fZ(u2)} + ${fZ(ud, 4)}}{${fZ(u1)} - ${fZ(ut, 4)} + ${fZ(ud, 4)}} = ${fZ(ar, 4)}$, ideal $${fZ(ai, 4)}$.`, T`$\eta = \frac{${fZ(ai, 4)}}{${fZ(ar, 4)}} = ${pc(eta)}$.`],
    chk: {orakel: 'areal', u1, u2, p, rds, ut0d, red}, min: 3, pkt: 2});
};
GEN.r_areal = () => { const u1 = pick([24, 40, 48, 100]), u2 = r6(u1 * pick([0.25, 0.4, 0.5, 0.6])); return B.areal({u1, u2, p: pick([50, 100, 200, 300]), rds: pick([5, 10, 20, 50]) / 1000, ut0d: pick([0, 0.3, 0.5, 0.7]), red: pick([0, 10, 20, 50]) / 1000}); };

B.mosv = ({u1, u2, p, f, rip, eon, eoff, pmax}) => {
  const a = u2 / u1, i2 = p / u2, di = rip * i2, psw = f * (eon + eoff), ie2 = a * (i2 * i2 + di * di / 12), rmax = (pmax - psw) / ie2;
  const txt = w => T`$P_{sw} = ${fW(w[0])}$, $I_{S,eff} = ${fA(w[1])}$, $R_{DS,on,max} = ${fR(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('real', {frage: T`Buck (Klausur 1): $U_1 = ${fV(u1)}$, $U_2 = ${fV(u2)}$, $P_2 = ${fW(p)}$, $f_S = ${fHz(f)}$, $\Delta i_L = ${pc(rip)}$ von $\bar I_2$. MOSFET: $E_{on} = ${fE(eon)}$, $E_{off} = ${fE(eoff)}$, h\u00f6chstens $${fW(pmax)}$ Verlust. Ideale Betriebsgr\u00f6ssen verwenden. Wie gross darf $R_{DS,on}$ sein?`,
    ok: o([psw, Math.sqrt(ie2), rmax], T`MOSFET f\u00fchrt $i_L$ nur w\u00e4hrend $aT$: $I_{S,eff}^2 = a\left(\bar I_2^2 + \frac{\Delta i^2}{12}\right)$.`),
    falsch: [o([psw, i2, (pmax - psw) / (i2 * i2)], 'Das Tastverh\u00e4ltnis vergessen: Der MOSFET leitet nur w\u00e4hrend $aT$.'), o([f * eon, Math.sqrt(ie2), (pmax - f * eon) / ie2], 'Nur die Einschaltenergie gez\u00e4hlt.'),
      o([psw, a * i2, (pmax - psw) / (a * i2) ** 2], 'Mittelwert $a\\bar I_2$ statt Effektivwert.'), o([psw, Math.sqrt(ie2), pmax / ie2], 'Die Schaltverluste nicht vom Budget abgezogen.')],
    hinweis: T`$P_{sw} = f_S(E_{on} + E_{off})$, Rest des Budgets f\u00fcr $R_{DS,on}I_{S,eff}^2$.`, zw: T`$a = ${fZ(a)}$, $\bar I_2 = ${fA(i2)}$, $\Delta i = ${fA(di)}$`,
    weg: [T`$P_{sw} = ${fHz(f)} \cdot ${fE(eon + eoff)} = ${fW(psw)}$.`, T`$I_{S,eff}^2 = ${fZ(a)}\left(${fZ(i2)}^2 + \frac{${fZ(di)}^2}{12}\right) = ${fZ(ie2, 4)}\,\mathrm{A^2}$, $I_{S,eff} = ${fA(Math.sqrt(ie2))}$.`,
      T`$R_{DS,on,max} = \frac{${fZ(pmax)} - ${fZ(psw)}}{${fZ(ie2, 4)}} = ${fR(rmax)}$.`],
    chk: {orakel: 'mosv', u1, u2, p, f, rip, eon, eoff, pmax}, min: 4, pkt: 3});
};
GEN.r_mosv = () => { const u1 = pick([400, 500, 600]), u2 = r6(u1 * pick([0.4, 0.5, 0.6])); const f = pick([20e3, 50e3, 100e3]), eon = pick([0.01, 0.02, 0.05]) * 1e-3, eoff = pick([0.02, 0.03, 0.05]) * 1e-3, pmax = pick([5, 8, 10, 15]); if (f * (eon + eoff) > 0.7 * pmax) return null; return B.mosv({u1, u2, p: pick([300, 600, 1000, 1500]), f, rip: pick([0.1, 0.2, 0.3]), eon, eoff, pmax}); };

const REAL = [
  {f: 'Wie wirkt sich der Forward Recovery Effekt der Freilaufdiode im Buck auf den Transistor aus?', ok: ['Die Spannungsspitze der Diode addiert sich zur Sperrspannung des ausgeschalteten Transistors: er muss f\u00fcr $U_1 + U_{FWD-Rec}$ ausgelegt sein', 'Teurere Transistoren mit h\u00f6heren Leitverlusten.'],
    falsch: [['Der Transistor muss einen h\u00f6heren Einschaltstrom f\u00fchren', 'Das ist der Reverse Recovery Effekt.'], ['Gar nicht, er betrifft nur die Diode', 'Die Spitze erscheint auch am Transistor.'], ['Die Ausgangsspannung steigt', 'Es geht um die Spannungsbelastung des Schalters.']],
    h: 'Wann schaltet die Diode ein?', z: 'Wenn der Transistor ausschaltet.'},
  {f: 'Wie wirkt sich der Reverse Recovery Effekt der Freilaufdiode im Buck auf den Transistor aus?', ok: ['Der R\u00fcckstrom der Diode addiert sich beim Einschalten zum Transistorstrom: h\u00f6here Einschaltverluste', 'Dazu Ausschaltverluste in der Diode und bei Abriss hohe $\\frac{di}{dt}$.'],
    falsch: [['Der Transistor muss eine h\u00f6here Spannung sperren', 'Das ist der Forward Recovery Effekt.'], ['Er senkt die Leitverluste', 'Er verursacht zus\u00e4tzliche Schaltverluste.'], ['Er tritt nur im L\u00fcckbetrieb auf', 'Im L\u00fcckbetrieb f\u00e4llt er gerade weg.']],
    h: 'Wann schaltet die Diode aus?', z: 'Wenn der Transistor einschaltet.'},
  {f: 'Warum vernachl\u00e4ssigt das Skript beim MOSFET die Schwellspannung und das Recovery-Verhalten?', ok: ['Beim MOSFET f\u00fchrt der Kanal den Strom, nicht ein pn-\u00dcbergang', 'Schwellspannung und Recovery entstehen an pn-\u00dcberg\u00e4ngen, also bei Diode und IGBT.'],
    falsch: [['Weil der MOSFET immer kalt bleibt', 'Mit Temperatur hat es nichts zu tun.'], ['Weil der MOSFET keine Verluste hat', 'Er hat Leit- und Schaltverluste.'], ['Weil der MOSFET nur bei kleinen Spannungen arbeitet', 'SiC-MOSFETs sperren bis 1700 V.']],
    h: 'Welches Element f\u00fchrt den Strom im MOSFET?', z: 'Ohmscher Kanal.'},
  {f: 'Warum stellt man das Tastverh\u00e4ltnis in der Praxis nicht mit Gl. (4.13) ein?', ok: ['Die Spannungsabf\u00e4lle h\u00e4ngen von Strom und Temperatur ab. Ein Regelkreis h\u00e4lt $U_2$ auf dem Sollwert', 'Skript 4.6.3.'],
    falsch: [['Weil Gl. (4.13) nur f\u00fcr den Boost gilt', 'Sie gilt f\u00fcr den Buck mit realen Halbleitern.'], ['Weil das Tastverh\u00e4ltnis fest ist', 'Es wird st\u00e4ndig nachgeregelt.'], ['Weil die Diode keine Spannung abfallen l\u00e4sst', 'Sie hat $U_{T0}$ und $R_e$.']],
    h: 'Kennt man $U_T$ und $U_D$ genau?', z: 'Nein, sie \u00e4ndern sich.'},
  {f: 'Welche Diode w\u00e4hlst du f\u00fcr einen Buck mit 48 V und 200 kHz?', ok: ['Eine Schottky-Diode: praktisch kein Reverse Recovery, kleine Durchlassspannung', 'Bei tiefer Spannung die beste Wahl. F\u00fcr 200 V bis 1000 V ultrafast-pn oder SiC.'],
    falsch: [['Eine Standard-Netzdiode', 'Zu langsam, starkes Reverse Recovery.'], ['Eine pin-Diode f\u00fcr 6 kV', 'Viel zu hohe Sperrf\u00e4higkeit und langsam.'], ['Einen Thyristor', 'Nicht ausschaltbar und zu langsam.']],
    h: 'Tiefe Spannung, hohe Frequenz.', z: 'Kein pn-\u00dcbergang.'}
];
GEN.r_begriff = () => ausListe('real', REAL);

// ---------- 5 Eintaktwandler ----------
B.flya = ({u1, u2, ue}) => {
  const a = ue * u2 / (u1 + ue * u2), us = u1 + ue * u2;
  const txt = w => T`$a = ${fZ(w[0])}$, $U_S = ${fV(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('eintakt', {frage: T`Sperrwandler mit Trafo $\ddot u = \frac{N_1}{N_2} = ${fZ(ue)}$ an $U_1 = ${fV(u1)}$, Ausgang $U_2 = ${fV(u2)}$. Tastverh\u00e4ltnis und Sperrspannung am Schalter (ideal)?`,
    ok: o([a, us], T`Gl. (5.7): $\frac{U_2}{U_1} = \frac{1}{\ddot u}\frac{a}{1 - a}$. In der Aus-Phase liegt $\ddot u U_2$ auf der Prim\u00e4rseite.`),
    falsch: [o([u2 / (u1 + u2), u1 + u2], 'Das \u00dcbersetzungsverh\u00e4ltnis vergessen.'), o([a, u1], 'Der Schalter sperrt mehr als $U_1$: Die reflektierte Ausgangsspannung kommt dazu.'),
      o([u2 / (ue * u1 + u2), u1 + u2 / ue], T`$\ddot u$ auf die falsche Seite gesetzt. $U_2' = \ddot u\,U_2$.`), o([ue * u2 / u1, us], 'Wie ein Tiefsetzsteller gerechnet.')],
    hinweis: T`Auf die Prim\u00e4rseite umrechnen: $U_2' = \ddot u U_2$. Dann $\frac{U_2'}{U_1} = \frac{a}{1 - a}$.`, zw: T`$U_2' = ${fV(ue * u2)}$`,
    weg: [T`$U_2' = ${fZ(ue)} \cdot ${fZ(u2)} = ${fV(ue * u2)}$, $a = \frac{U_2'}{U_1 + U_2'} = ${fZ(a)}$.`, T`$U_S = U_1 + U_2' = ${fV(us)}$.`],
    chk: {orakel: 'flya', u1, u2, ue}, min: 2});
};
GEN.f_flya = () => B.flya({u1: pick([325, 400, 48, 24]), u2: pick([5, 12, 24, 48]), ue: pick([1, 2, 5, 10, 20, 60])});

B.flyp = ({u1, a, lh, f}) => {
  const di = u1 * a / (f * lh), p = a * u1 * di / 2;
  const txt = w => T`$\hat i_1 = ${fA(w[0])}$, $P = ${fW(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('eintakt', {frage: T`Sperrwandler an $U_1 = ${fV(u1)}$, $L_h = ${fH(lh)}$, $f_S = ${fHz(f)}$, $a = ${fZ(a)}$. Der Prim\u00e4rstrom startet in jeder Periode bei null. Spitzenstrom und aufgenommene Leistung?`,
    ok: o([di, p], T`Dreieck: $\bar i_1 = \frac{a\,\hat i_1}{2}$, $P = U_1\bar i_1$.`),
    falsch: [o([di, a * u1 * di], 'Den Faktor $\\frac12$ des Dreiecks vergessen.'), o([di, u1 * di / 2], 'Das Tastverh\u00e4ltnis vergessen: Strom fliesst nur w\u00e4hrend $aT$.'), o([u1 / (f * lh), u1 * a * u1 / (f * lh) / 2], 'Mit der ganzen Periode statt mit $t_{ein}$ gerechnet.')],
    hinweis: T`$\hat i_1 = \frac{U_1\,t_{ein}}{L_h}$, $P = \frac1T\int_0^{t_{ein}} U_1 i_1\,dt$.`, zw: T`$t_{ein} = ${fT(a / f)}$`,
    weg: [T`$\hat i_1 = \frac{${fZ(u1)} \cdot ${fT(a / f)}}{${fH(lh)}} = ${fA(di)}$.`, T`$P = a\,U_1\frac{\hat i_1}{2} = ${fW(p)}$.`],
    chk: {orakel: 'flyp', u1, a, lh, f}, min: 2});
};
GEN.f_flyp = () => B.flyp({u1: pick([325, 400]), a: pick([0.3, 0.4, 0.425, 0.5]), lh: pick([1, 2, 5, 10, 20]) * 1e-3, f: pick([50e3, 100e3])});

const TOPO = {
  buck: {n: 'Tiefsetzsteller', u: (u1, a) => a * u1, t: 'U_2 = aU_1'},
  boost: {n: 'Hochsetzsteller', u: (u1, a) => u1 / (1 - a), t: 'U_2 = \\frac{U_1}{1 - a}'},
  fly: {n: 'Sperrwandler mit Trafo', u: (u1, a, ue) => u1 / ue * a / (1 - a), t: 'U_2 = \\frac{U_1}{\\ddot u}\\frac{a}{1 - a}'},
  fwd: {n: 'Durchflusswandler', u: (u1, a, ue) => a * u1 / ue, t: 'U_2 = \\frac{aU_1}{\\ddot u}'},
  gtw: {n: 'Gegentaktwandler (Vollbr\u00fccke)', u: (u1, a, ue) => 2 * a * u1 / ue, t: 'U_2 = \\frac{2aU_1}{\\ddot u}'}
};
B.topo = ({art, u1, a, ue}) => {
  const ok = TOPO[art].u(u1, a, ue);
  const o = (k, warum) => ({text: M(fV(TOPO[k].u(u1, a, ue))), wert: TOPO[k].u(u1, a, ue), warum});
  return sc('eintakt', {frage: T`${TOPO[art].n}: $U_1 = ${fV(u1)}$, $a = ${fZ(a)}$${art === 'buck' || art === 'boost' ? '' : T`, $\ddot u = ${fZ(ue)}$`}. Wie gross ist $U_2$ (ideal, nicht l\u00fcckend)?`,
    ok: o(art, T`$${TOPO[art].t}$.`),
    falsch: Object.keys(TOPO).filter(k => k !== art).map(k => o(k, T`Das ist die Formel des ${TOPO[k].n}s: $${TOPO[k].t}$.`)),
    hinweis: 'Durchfluss: Energie in der Ein-Phase, wie Buck. Sperrwandler: in der Aus-Phase. Gegentakt: zwei Pulse pro Periode.', zw: T`$${TOPO[art].t}$`,
    weg: [T`$${TOPO[art].t} = ${fV(ok)}$.`], chk: {orakel: 'topo', art, u1, a, ue}, min: 1});
};
GEN.f_topo = () => { const art = pick(Object.keys(TOPO)), a = art === 'gtw' || art === 'fwd' ? pick([0.2, 0.3, 0.4, 0.45]) : pick([0.2, 0.3, 0.4, 0.6]); return B.topo({art, u1: pick([48, 100, 325, 400]), a, ue: pick([2, 4, 5, 10])}); };

const EINTAKT = [
  {f: 'Wo speichert der Sperrwandler die \u00fcbertragene Energie zwischen?', ok: ['Im Magnetfeld des Speichertrafos, vor allem im Luftspalt', 'Erst in der Aus-Phase des Schalters gibt er sie an die Sekund\u00e4rseite ab.'],
    falsch: [['Im Ausgangskondensator w\u00e4hrend der Ein-Phase', 'In der Ein-Phase sperrt die Sekund\u00e4rdiode.'], ['Gar nicht, der Trafo \u00fcbertr\u00e4gt sofort', 'Das ist der Durchflusswandler.'], ['In der Terti\u00e4rwicklung', 'Die geh\u00f6rt zum Durchflusswandler.']],
    h: 'Wann leitet die Sekund\u00e4rdiode?', z: 'Nur in der Aus-Phase.'},
  {f: 'Warum ist der Sperrwandler prinzipiell kurzschlussfest?', ok: ['Ist der Schalter dauernd leitend, sperrt die Sekund\u00e4rdiode und es fliesst keine Energie zur Sekund\u00e4rseite', 'Skript 5.3.'],
    falsch: [['Weil der Trafo den Strom begrenzt', 'Der Trafo begrenzt nicht, es geht um die Diode.'], ['Weil er eine Sicherung hat', 'Es ist ein Prinzip der Schaltung.'], ['Weil er nur kleine Leistungen hat', 'Die Leistung ist nicht der Grund.']],
    h: 'Was macht die Sekund\u00e4rdiode bei geschlossenem Schalter?', z: 'Sie sperrt.'},
  {f: 'Wozu hat der Durchflusswandler eine Terti\u00e4rwicklung mit Diode $D_3$?', ok: ['Zum Entmagnetisieren des Trafos in der Aus-Phase, die Energie fliesst zur\u00fcck zur Quelle', 'Ohne sie induziert die Magnetisierungsenergie eine hohe \u00dcberspannung am Schalter. Mit $N_1 = N_3$ ist $a_{max} = 0.5$.'],
    falsch: [['Um die Ausgangsspannung zu verdoppeln', 'Sie f\u00fchrt nur den Magnetisierungsstrom.'], ['F\u00fcr die galvanische Trennung', 'Die macht schon die Sekund\u00e4rwicklung.'], ['Damit Energie im Luftspalt gespeichert wird', 'Das ist das Prinzip des Sperrwandlers.']],
    h: 'Was bleibt im Trafo, wenn der Schalter \u00f6ffnet?', z: 'Die Magnetisierungsenergie.'},
  {f: 'Warum muss beim Gegentaktwandler $t_{ein} < \\frac T2$ sein?', ok: ['Die beiden Schalterpaare d\u00fcrfen nie gleichzeitig leiten, sonst ist die Quelle kurzgeschlossen', 'Jedes Paar leitet h\u00f6chstens eine Halbperiode, dazwischen das Sperrintervall $t_0$.'],
    falsch: [['Damit der Trafo s\u00e4ttigt', 'S\u00e4ttigung will man gerade vermeiden.'], ['Weil sonst die Ausgangsspannung null ist', 'Gr\u00f6sseres $a$ g\u00e4be mehr Spannung, aber Kurzschluss.'], ['Damit der Strom l\u00fcckt', 'Es geht um den Br\u00fcckenkurzschluss.']],
    h: 'Schalter 1 und 2 gegen Schalter 3 und 4.', z: 'Nie beide Paare gleichzeitig.'},
  {f: 'Welche Topologie f\u00fcr ein Netzteil unter 250 W mit galvanischer Trennung und nur einem Schalter?', ok: ['Sperrwandler mit Trafo', 'Klassisch f\u00fcr Ladeger\u00e4te, PC-Standby und kleine Netzteile.'],
    falsch: [['Gegentaktwandler in Vollbr\u00fccke', 'Vier Schalter, eher f\u00fcr grosse Leistung.'], ['Tiefsetzsteller', 'Keine galvanische Trennung.'], ['Vierquadrantensteller', 'Vier Schalter, keine Trennung.']],
    h: 'Kleine Leistung, wenig Bauteile.', z: 'Ein Schalter, ein Trafo, eine Diode.'}
];
GEN.f_begriff = () => ausListe('eintakt', EINTAKT);

// ---------- 6 Dual Active Bridge ----------
const dabP = (u0, f, l, phi) => (phi <= PI ? u0 * u0 / (2 * PI * f * l) * (phi - phi * phi / PI) : -u0 * u0 / (2 * PI * f * l) * ((phi - PI) - (phi - PI) ** 2 / PI));
B.dabl = ({u0, f, pmax}) => {
  const ok = u0 * u0 / (8 * f * pmax);
  const o = (v, warum) => ({text: M(fH(v)), wert: v, warum});
  return sc('dab', {frage: T`DAB mit $U_{in} = U_{out} = ${fV(u0)}$, $\ddot u = 1$, $f = ${fHz(f)}$. Er soll maximal $${fW(pmax)}$ \u00fcbertragen. Welche Induktivit\u00e4t $L$?`,
    ok: o(ok, T`Gl. (6.7): $P_{max} = \frac{U_0^2}{8fL}$ bei $\Delta\varphi = \frac{\pi}{2}$.`),
    falsch: [o(u0 * u0 / (2 * PI * f * pmax), T`Den Klammerausdruck $\frac{\pi}{4}$ bei $\frac{\pi}{2}$ vergessen.`), o(u0 * u0 / (4 * f * pmax), 'Faktor 4 statt 8.'), o(u0 / (8 * f * pmax), T`$U_0$ nicht quadriert.`)],
    hinweis: T`$P(\Delta\varphi) = \frac{U_0^2}{2\pi fL}\left(\Delta\varphi - \frac{\Delta\varphi^2}{\pi}\right)$, Maximum bei $\frac{\pi}{2}$.`, zw: T`$P_{max} = \frac{U_0^2}{8fL}$`,
    weg: [T`$L = \frac{U_0^2}{8fP_{max}} = \frac{${fZ(u0)}^2}{8 \cdot ${fZ(f)} \cdot ${fZ(pmax)}} = ${fH(ok)}$.`, 'H\u00f6here Frequenz, kleinere Induktivit\u00e4t.'],
    chk: {orakel: 'dabl', u0, f, pmax}, min: 2});
};
GEN.a_l = () => B.dabl({u0: pick([400, 700, 800]), f: pick([5e3, 10e3, 20e3, 25e3, 50e3]), pmax: pick([5e3, 10e3, 20e3, 50e3])});

B.dabp = ({u0, f, l, phid}) => {
  const phi = phid * PI / 180, ok = dabP(u0, f, l, phi), k = u0 * u0 / (2 * PI * f * l);
  const o = (v, warum) => ({text: M(fW(v)), wert: v, warum});
  return sc('dab', {frage: T`DAB: $U_0 = ${fV(u0)}$, $f = ${fHz(f)}$, $L = ${fH(l)}$, Phasenverschiebung $\Delta\varphi = ${fG(phid)}$ (Br\u00fccke 2 nacheilend). Welche Leistung fliesst von Br\u00fccke 1 zu Br\u00fccke 2?`,
    ok: o(ok, phid <= 180 ? 'Gl. (6.6) f\u00fcr $0 \\le \\Delta\\varphi \\le \\pi$.' : 'Gl. (6.9) f\u00fcr $\\pi \\le \\Delta\\varphi \\le 2\\pi$: negativer Leistungsfluss.'),
    falsch: [o(k * phi, T`Den quadratischen Term $\frac{\Delta\varphi^2}{\pi}$ vergessen.`), o(k * (phid - phid * phid / 180), 'In Grad eingesetzt.'), o(-ok, 'Vorzeichen der Richtung falsch.'), o(u0 * u0 / (8 * f * l), 'Das ist $P_{max}$ bei $90^\\circ$.')],
    hinweis: T`Winkel in Radiant. $P = \frac{U_0^2}{2\pi fL}\left(\Delta\varphi - \frac{\Delta\varphi^2}{\pi}\right)$, f\u00fcr $\Delta\varphi > \pi$ mit $\Delta\varphi - \pi$ und negativem Vorzeichen.`,
    zw: T`$\Delta\varphi = ${fZ(phi, 4)}\,\mathrm{rad}$, $\frac{U_0^2}{2\pi fL} = ${fW(k)}$`,
    weg: phid <= 180 ? [T`$\Delta\varphi = ${fZ(phi, 4)}$, Klammer $${fZ(phi - phi * phi / PI, 4)}$.`, T`$P = ${fW(k)} \cdot ${fZ(phi - phi * phi / PI, 4)} = ${fW(ok)}$.`]
      : [T`$\Delta\varphi - \pi = ${fZ(phi - PI, 4)}$, Klammer $${fZ((phi - PI) - (phi - PI) ** 2 / PI, 4)}$.`, T`$P = -${fW(k)} \cdot ${fZ((phi - PI) - (phi - PI) ** 2 / PI, 4)} = ${fW(ok)}$, Leistung fliesst zur\u00fcck.`],
    chk: {orakel: 'dabp', u0, f, l, phid}, min: 2});
};
GEN.a_p = () => B.dabp({u0: pick([400, 700, 800]), f: pick([5e3, 20e3, 25e3]), l: pick([50, 100, 122.5, 200, 612.5]) * 1e-6, phid: pick([20, 30, 45, 60, 120, 135, 210, 240, 300])});

B.dabphi = ({u0, f, l, p}) => {
  const pmax = u0 * u0 / (8 * f * l), x = PI / 2 * (1 - Math.sqrt(1 - Math.abs(p) / pmax)), ok = deg(p >= 0 ? x : PI + x);
  const xg = PI / 2 * (1 + Math.sqrt(1 - Math.abs(p) / pmax));
  const o = (v, warum) => ({text: M(fG(v)), wert: v, warum});
  return sc('dab', {frage: T`DAB: $U_0 = ${fV(u0)}$, $f = ${fHz(f)}$, $L = ${fH(l)}$. Welche Phasenverschiebung stellt $P = ${fW(p)}$ ein? Gesucht ist die L\u00f6sung mit dem kleineren Strom.`,
    ok: o(ok, T`Quadratische Gleichung, kleinere Wurzel: $x = \frac{\pi}{2}\left(1 - \sqrt{1 - \frac{|P|}{P_{max}}}\right)$, bei $P < 0$ plus $\pi$.`),
    falsch: [o(deg(p >= 0 ? xg : PI + xg), 'Die zweite L\u00f6sung liefert dieselbe Leistung, aber mit gr\u00f6sserem Strom.'), o(deg(p >= 0 ? PI / 2 * Math.abs(p) / pmax : PI + PI / 2 * Math.abs(p) / pmax), 'Linear interpoliert. $P(\\Delta\\varphi)$ ist eine Parabel.'),
      o(deg(p >= 0 ? PI + x : x), 'Die Richtung vertauscht: $\\Delta\\varphi > \\pi$ heisst negativer Leistungsfluss.')],
    hinweis: T`$P_{max} = \frac{U_0^2}{8fL}$. Mit $x = \Delta\varphi$ (oder $\Delta\varphi - \pi$): $x^2 - \pi x + \frac{\pi^2}{4}\frac{|P|}{P_{max}} = 0$.`, zw: T`$P_{max} = ${fW(pmax)}$, $\frac{|P|}{P_{max}} = ${fZ(Math.abs(p) / pmax)}$`,
    weg: [T`$P_{max} = ${fW(pmax)}$.`, T`$x = \frac{\pi}{2}\left(1 - \sqrt{1 - ${fZ(Math.abs(p) / pmax, 4)}}\right) = ${fZ(x, 4)}\,\mathrm{rad} = ${fG(deg(x))}$.`, p >= 0 ? T`$\Delta\varphi = ${fG(ok)}$.` : T`$P < 0$: $\Delta\varphi = \pi + x = ${fG(ok)}$.`],
    chk: {orakel: 'dabphi', u0, f, l, p}, min: 3, pkt: 2});
};
GEN.a_phi = () => { const u0 = pick([400, 700, 800]), f = pick([5e3, 20e3, 25e3]), l = pick([100, 122.5, 200, 612.5]) * 1e-6; const pmax = u0 * u0 / (8 * f * l); const p = +(pmax * pick([0.2, 0.3, 0.5, 0.6, 0.75, 0.9]) * pick([1, -1])).toPrecision(2); return Math.abs(p) >= pmax ? null : B.dabphi({u0, f, l, p}); };

B.dabi = ({u0, f, l, phid, rds}) => {
  const dt = phid / 360 / f, ih = u0 * dt / l, tau = 0.5 - dt * f, ie = ih * Math.sqrt(1 / 3 + 4 / 3 * tau), pv = 4 * rds * ie * ie;
  const txt = w => T`$\hat i_L = ${fA(w[0])}$, $I_{L,eff} = ${fA(w[1])}$, $P_{V,L} = ${fW(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('dab', {frage: T`DAB: $U_0 = ${fV(u0)}$, $f = ${fHz(f)}$, $L = ${fH(l)}$, $\Delta\varphi = ${fG(phid)}$. Alle acht MOSFETs haben $R_{DS,on} = ${fR(rds)}$. Spitzenstrom, Effektivstrom und gesamte Leitverluste?`,
    ok: o([ih, ie, pv], T`Plateau $\hat i = \frac{U_0\Delta t}{L}$, Trapez-Effektivwert, immer vier MOSFETs in Serie im Strompfad.`),
    falsch: [o([2 * ih, 2 * ie, 16 * rds * ie * ie], T`$\Delta i_L = \frac{2U_0\Delta t}{L}$ ist Spitze-Spitze, das Plateau ist die H\u00e4lfte.`), o([ih, ih / Math.SQRT2, 4 * rds * ih * ih / 2], T`Mit $\frac{\hat i}{\sqrt2}$ gerechnet, der Strom ist ein Trapez.`),
      o([ih, ie, 8 * rds * ie * ie], 'Alle acht MOSFETs mit vollem Strom. Pro Zeitpunkt leiten nur vier.'), o([ih, ie, 2 * rds * ie * ie], 'Nur eine Br\u00fccke gez\u00e4hlt. In jeder Br\u00fccke leiten zwei.')],
    hinweis: T`$\Delta t = \frac{\Delta\varphi}{2\pi f}$, $\hat i_L = \frac{U_0}{L}\Delta t$. Plateau pro Halbperiode $\tau = \frac T2 - \Delta t$, $I_{eff} = \hat i\sqrt{\frac13 + \frac43\frac{\tau}{T}}$.`,
    zw: T`$\Delta t = ${fT(dt)}$, $\frac{\tau}{T} = ${fZ(tau)}$`,
    weg: [T`$\Delta t = ${fT(dt)}$, $\hat i_L = \frac{${fZ(u0)} \cdot ${fT(dt)}}{${fH(l)}} = ${fA(ih)}$.`, T`$\frac{\tau}{T} = ${fZ(tau)}$, $I_{eff} = ${fZ(ih)}\sqrt{\frac13 + \frac43\cdot${fZ(tau)}} = ${fA(ie)}$.`, T`$P_{V,L} = 4 \cdot ${fR(rds)} \cdot (${fZ(ie)}\,\mathrm A)^2 = ${fW(pv)}$.`],
    chk: {orakel: 'dabi', u0, f, l, phid, rds}, min: 4, pkt: 3});
};
GEN.a_i = () => B.dabi({u0: pick([400, 700, 800]), f: pick([5e3, 20e3, 25e3]), l: pick([100, 122.5, 200, 612.5]) * 1e-6, phid: pick([30, 45, 60, 90]), rds: pick([10, 15, 20, 30]) / 1000});

const DAB = [
  {f: 'Was stellt der DAB-Konverter mit der Phasenverschiebung direkt ein?', ok: ['Den Leistungsfluss, nach Betrag und Richtung', 'Nicht die Ausgangsspannung wie Buck oder Boost. Dazu galvanisch getrennt und bidirektional.'],
    falsch: [['Die Ausgangsspannung', 'Das machen die bisherigen Steller.'], ['Das Tastverh\u00e4ltnis der Br\u00fccken', 'Beide Br\u00fccken laufen fest mit 50 %.'], ['Die Schaltfrequenz', 'Beide Br\u00fccken laufen mit derselben, festen Frequenz.']],
    h: 'Alleinstellungsmerkmal 1 im Skript.', z: 'Phasenverschiebungsmodulation.'},
  {f: 'Bei welcher Phasenverschiebung \u00fcbertr\u00e4gt der DAB die gr\u00f6sste Leistung?', ok: [T`Bei $\Delta\varphi = \frac{\pi}{2}$, also $90^\circ$`, '$P_{max} = \\frac{U_0^2}{8fL}$.'],
    falsch: [[T`Bei $\Delta\varphi = \pi$`, 'Dort ist $P = 0$.'], [T`Bei $\Delta\varphi = 0$`, 'Dort ist $P = 0$.'], [T`Bei $\Delta\varphi = \frac{3\pi}{2}$`, 'Dort fliesst die gr\u00f6sste Leistung zur\u00fcck.']],
    h: T`Scheitel der Parabel $\Delta\varphi - \frac{\Delta\varphi^2}{\pi}$.`, z: 'Ableitung null.'},
  {f: 'Was bedeutet $\\pi < \\Delta\\varphi < 2\\pi$ beim DAB?', ok: ['Negativer Leistungsfluss: Energie fliesst von Br\u00fccke 2 zu Br\u00fccke 1', '$u_2$ und $i_L$ sind tendenziell gegenphasig.'],
    falsch: [['Die Leistung ist gr\u00f6sser als $P_{max}$', 'Der Betrag ist h\u00f6chstens $P_{max}$.'], ['Der Strom l\u00fcckt', 'Beim DAB gibt es kein L\u00fccken in diesem Sinn.'], ['Br\u00fccke 2 schaltet nicht', 'Beide schalten mit 50 %.']],
    h: 'Gl. (6.9) hat ein Minuszeichen.', z: 'R\u00fcckspeisung.'},
  {f: 'Was ist beim DAB die Aufgabe der (Streu-)Induktivit\u00e4t $L$?', ok: ['An ihr liegt $u_1 - u_2$, daraus entsteht $i_L$, der zusammen mit $u_2$ die Wirkleistung bestimmt', 'Kleineres $L$ gibt mehr Leistung bei gleichem Winkel, aber h\u00f6here Str\u00f6me.'],
    falsch: [['Sie gl\u00e4ttet die Ausgangsspannung', 'Das machen die DC-Kondensatoren.'], ['Sie speichert Energie wie beim Sperrwandler \u00fcber eine ganze Periode', 'Sie formt den Strom, die Leistung fliesst direkt.'], ['Keine, man vermeidet sie', 'Ohne $L$ w\u00e4re der Strom unbegrenzt.']],
    h: T`$u_L = L\frac{di_L}{dt}$.`, z: 'Strom aus Spannungsdifferenz.'},
  {f: 'Warum \u00e4ndert ein zus\u00e4tzlicher Gleichanteil im DAB-Strom die Wirkleistung nicht (Klausur 1, 3e)?', ok: ['Die Rechteckspannung $u_2$ hat den Mittelwert null, Gleichstrom mal Wechselspannung gibt im Mittel nichts', 'Er erh\u00f6ht aber Effektivstrom und Leitverluste.'],
    falsch: [['Weil der Trafo Gleichstrom sperrt', 'Die Frage ist rein rechnerisch.'], ['Doch, die Leistung steigt um $U_0 \\cdot 6\\,\\mathrm A$', 'Nur gleichfrequente Anteile erbringen Wirkleistung.'], ['Weil die Induktivit\u00e4t Gleichstrom kurzschliesst', 'Das \u00e4ndert nichts an $u_2 i_L$.']],
    h: 'Nur gleiche Frequenzen geben Wirkleistung.', z: T`$\overline{u_2} = 0$.`}
];
GEN.a_begriff = () => ausListe('dab', DAB);

// ---------- 7 Getaktete Netzgeraete ----------
B.afe = ({u, f, n, b}) => {
  const a = u / (4.44 * f * n * b) * 1e4;
  const o = (v, warum) => ({text: M(Q(v, 'cm2')), wert: v, warum});
  return sc('netz', {frage: T`Ein Trafo soll bei $f = ${fHz(f)}$ und $N = ${fZ(n)}$ Windungen $${fV(u)}$ (eff, Sinus) f\u00fchren, $\hat B = ${fZ(b)}\,\mathrm T$. Welcher Kernquerschnitt?`,
    ok: o(a, T`Gl. (7.3): $A_{Fe} = \frac{U_{eff}}{4.44 f N \hat B}$.`),
    falsch: [o(a * 4.44, 'Den Faktor 4.44 vergessen.'), o(a * 4.44 / (2 * PI), T`Mit $2\pi$ statt $4.44 = \sqrt2\,\pi$.`), o(a / 1e4, T`In $\mathrm{m^2}$ gerechnet und als $\mathrm{cm^2}$ gelesen.`), o(a * Math.SQRT2, 'Scheitelwert statt Effektivwert eingesetzt.')],
    hinweis: T`$U_{eff} = 4.44\,f N A_{Fe}\hat B$, $1\,\mathrm{m^2} = 10^4\,\mathrm{cm^2}$.`, zw: T`$A_{Fe} = ${fZ(a / 1e4, 3)}\,\mathrm{m^2}$`,
    weg: [T`$A_{Fe} = \frac{${fZ(u)}}{4.44 \cdot ${fZ(f)} \cdot ${fZ(n)} \cdot ${fZ(b)}} = ${fZ(a / 1e4)}\,\mathrm{m^2} = ${Q(a, 'cm2')}$.`],
    chk: {orakel: 'afe', u, f, n, b}, min: 2});
};
GEN.n_afe = () => B.afe({u: pick([230, 325, 400]), f: pick([50, 50, 20e3, 100e3]), n: pick([20, 40, 100, 400, 1000]), b: pick([0.2, 0.3, 1.0, 1.2])});

B.skal = ({f1, f2, a1}) => {
  const ok = a1 * f1 / f2;
  const o = (v, warum) => ({text: M(Q(v, 'cm2')), wert: v, warum});
  return sc('netz', {frage: T`Ein Trafokern hat bei $${fHz(f1)}$ den Querschnitt $${Q(a1, 'cm2')}$. Wie gross wird er bei $${fHz(f2)}$, sonst gleiche Werte?`,
    ok: o(ok, T`$A_{Fe} \propto \frac1f$.`), falsch: [o(a1 * f2 / f1, 'Umgekehrt proportional, nicht proportional.'), o(a1 * Math.sqrt(f1 / f2), 'Mit der Wurzel skaliert.'), o(a1 * (f1 / f2) ** 2, 'Quadratisch skaliert.')],
    hinweis: T`Gl. (7.3): $A_{Fe} = \frac{U_{eff}}{4.44 f N \hat B}$.`, zw: T`Faktor $\frac{f_1}{f_2} = ${sciT(f1 / f2)}$`,
    weg: [T`$A_2 = ${Q(a1, 'cm2')} \cdot \frac{${fZ(f1)}}{${fZ(f2)}} = ${Q(ok, 'cm2')}$.`, 'Deshalb sind prim\u00e4rgetaktete Netzteile so klein. Grenze: Schalt- und Kernverluste steigen mit $f$.'],
    chk: {orakel: 'skal', f1, f2, a1}, min: 1});
};
function sciT(x) { const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -2 && e <= 3) return zahl(x); return `${zahl(x / Math.pow(10, e))}\\cdot10^{${e}}`; }
GEN.n_skal = () => B.skal({f1: 50, f2: pick([20e3, 50e3, 100e3, 500e3]), a1: pick([4, 8, 10, 16, 25])});

B.usb = ({uac, u2, ue, p}) => {
  const u1 = uac * Math.SQRT2, a = 1 / (u1 / (ue * u2) + 1), i1 = p / u1, ie = Math.sqrt(4 / (3 * a)) * i1;
  const txt = w => T`$a = ${fZ(w[0])}$, $I_{1,eff} = ${fA(w[1])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('netz', {frage: T`USB-Netzteil: $${fV(uac)}$ AC, Br\u00fcckengleichrichter mit idealer C-Gl\u00e4ttung, Sperrwandler mit $\ddot u = ${fZ(ue)}$, Ausgang $${fV(u2)}$, $${fW(p)}$. Prim\u00e4rstrom dreieckf\u00f6rmig ab null (L\u00fcckgrenze). Tastverh\u00e4ltnis und Effektivstrom im Schalter?`,
    ok: o([a, ie], T`$a = \frac{1}{\frac{\hat u_1}{\ddot u U_2} + 1}$, Dreieck von null auf $\hat i_1 = \frac{2\bar I_1}{a}$: $I_{1,eff} = \sqrt{\frac{4}{3a}}\,\bar I_1$.`),
    falsch: [o([(ue * u2) / (uac + ue * u2), Math.sqrt(4 / (3 * (ue * u2) / (uac + ue * u2))) * p / uac], 'Mit dem Effektivwert 230 V statt mit dem Scheitelwert der gegl\u00e4tteten Spannung.'),
      o([a, i1], 'Mittelwert statt Effektivwert.'), o([a, i1 / Math.sqrt(a)], 'Rechteck statt Dreieck angenommen.'), o([u2 * ue / u1, ie], 'Wie ein Durchflusswandler gerechnet.')],
    hinweis: T`$\hat u_1 = \sqrt2\cdot${fZ(uac)}\,\mathrm V$. $\bar I_1 = \frac{P}{\hat u_1}$. Dreieck: $I_{eff}^2 = \frac{a\,\hat i^2}{3}$.`, zw: T`$\hat u_1 = ${fV(u1)}$, $U_2' = ${fV(ue * u2)}$, $\bar I_1 = ${fA(i1)}$`,
    weg: [T`$\hat u_1 = ${fV(u1)}$, $U_2' = ${fV(ue * u2)}$, $a = \frac{1}{\frac{${fZ(u1)}}{${fZ(ue * u2)}} + 1} = ${fZ(a)}$.`, T`$\bar I_1 = \frac{${fZ(p)}}{${fZ(u1)}} = ${fA(i1)}$, $I_{1,eff} = \sqrt{\frac{4}{3 \cdot ${fZ(a)}}} \cdot ${fA(i1)} = ${fA(ie)}$.`],
    chk: {orakel: 'usb', uac, u2, ue, p}, min: 3, pkt: 2});
};
GEN.n_usb = () => { const u2 = pick([5, 12, 20]), ue = pick({5: [40, 50, 60], 12: [20, 25, 30], 20: [12, 15, 20]}[u2]); return B.usb({uac: 230, u2, ue, p: pick([10, 18, 20, 30, 45, 65])}); };

const NETZ = [
  {f: 'Typische Wirkungsgrade: lineares, sekund\u00e4r- und prim\u00e4rgetaktetes Netzger\u00e4t?', ok: ['30 bis 60 %, 80 bis 90 %, 90 % und mehr', 'Skript 7.2 bis 7.4.'],
    falsch: [['90 %, 60 %, 30 %', 'Umgekehrte Reihenfolge.'], ['Alle etwa 95 %', 'Der Linearregler verheizt die Spannungsdifferenz.'], ['80 %, 90 %, 50 %', 'Prim\u00e4rgetaktet ist am besten.']],
    h: 'Linearbetrieb verheizt die Differenz.', z: 'Schaltbetrieb ist effizient.'},
  {f: 'Hauptnachteil des sekund\u00e4rgetakteten Netzger\u00e4ts?', ok: ['Der 50-Hz-Netztrafo macht es gross, schwer und teuer', 'Daf\u00fcr unkritischer bei EMV.'],
    falsch: [['Schlechte EMV wegen hoher Frequenz am Trafo', 'Das ist der Nachteil des prim\u00e4rgetakteten.'], ['Wirkungsgrad unter 50 %', 'Es erreicht 80 bis 90 %.'], ['Keine galvanische Trennung', 'Der Netztrafo trennt galvanisch.']],
    h: 'Wo sitzt der Trafo, bei welcher Frequenz?', z: 'Vor dem Schaltteil, bei 50 Hz.'},
  {f: 'Hauptnachteil des prim\u00e4rgetakteten Netzger\u00e4ts?', ok: ['Aufw\u00e4ndiger, und EMV muss besonders ber\u00fccksichtigt werden', 'Schalten direkt an der gleichgerichteten Netzspannung bei 100 kHz bis 1 MHz.'],
    falsch: [['Der grosse 50-Hz-Trafo', 'Es hat gerade einen kleinen HF-Trafo.'], ['Schlechter Wirkungsgrad', '90 % und mehr.'], ['Keine galvanische Trennung', 'Der HF-Trafo trennt.']],
    h: 'Schnelle Flanken am Netz.', z: 'St\u00f6rungen.'},
  {f: 'Warum steigt die Frequenz eines Netzteils nicht beliebig?', ok: ['Schaltverluste in den Halbleitern und frequenzabh\u00e4ngige Trafoverluste steigen, es gibt ein Optimum', 'Skript 7.4.'],
    falsch: [['Weil der Trafo sonst gr\u00f6sser wird', 'Er wird kleiner.'], ['Weil die Ausgangsspannung sinkt', 'Sie h\u00e4ngt vom Tastverh\u00e4ltnis ab.'], ['Weil MOSFETs nur bis 50 Hz schalten', 'Si-MOSFETs bis etwa 1 MHz.']],
    h: 'Was w\u00e4chst mit $f$?', z: T`$P_{V,S} = f(E_{on} + E_{off})$.`}
];
GEN.n_begriff = () => ausListe('netz', NETZ);

// ---------- Richtig oder falsch ----------
RF.eff = [
  [T`Der Effektivwert eines Sinus ist immer $\frac{\hat X}{\sqrt2}$, auch mit Gleichanteil.`, false, 'Mit Gleichanteil gilt Gl. (1.10): $\\sqrt{X_{AV}^2 + \\frac{\\hat X^2}{2}}$.'],
  ['Die Phasenlage der Harmonischen beeinflusst den Effektivwert nicht.', true, 'Nur die Amplituden z\u00e4hlen, Gl. (1.10).'],
  [T`Effektivwerte verschiedener Frequenzen addiert man quadratisch.`, true, 'Die Mischprodukte haben den Mittelwert null.'],
  [T`Der Formfaktor $k = \frac{X_{VZ}}{X_{eff}}$ ist bei reinem Gleichstrom 1.`, false, 'Bei reinem Gleichstrom gibt es keine Verzerrung, $X_{VZ} = 0$, also $k = 0$.'],
  [T`F\u00fcr ein Dreieck ohne Gleichanteil gilt $X_{eff} = \frac{\hat X}{\sqrt3}$.`, true, 'Trapezformel mit $\\tau = 0$.'],
  [T`Ein Rechteck $\pm\hat X$ hat den Effektivwert $\hat X$.`, true, '$x^2$ ist immer $\\hat X^2$.'],
  [T`Der Mittelwert einer Einweg-Gleichrichtung ist $\frac{\hat X}{2}$.`, false, 'Mittelwert $\\frac{\\hat X}{\\pi}$, Effektivwert $\\frac{\\hat X}{2}$.'],
  [T`F\u00fcr $X_{eff}$ quadriert man zuerst, mittelt dann und zieht zuletzt die Wurzel.`, true, 'Root Mean Square, von innen nach aussen gelesen.']
];
RF.leist = [
  ['Ein Gleichanteil im Strom liefert Wirkleistung, auch wenn die Spannung ein reiner Sinus ist.', false, 'Nur Anteile gleicher Frequenz erbringen Wirkleistung.'],
  [T`Bei nichtsinusf\u00f6rmigem Strom ist $\lambda$ kleiner als $\cos\varphi_1$.`, true, 'Die Oberschwingungen erh\u00f6hen $S$, nicht aber $P$.'],
  [T`$S = U_{eff}I_{eff}$ mit den Effektivwerten aller Anteile.`, true, 'Gl. (1.21).'],
  [T`$Q = \sqrt{S^2 - P^2}$ enth\u00e4lt bei Oberschwingungen auch Verzerrungsanteile.`, true, 'Deshalb heisst sie in der Klausur Nichtwirkleistung $N$.'],
  [T`Ein Rechteckstrom an Rechteckspannung gleicher Frequenz und Phase ergibt $\lambda = 1$.`, true, '$P = U\\hat I = S$.'],
  [T`Die Wirkleistung ist der Mittelwert von $u(t)\,i(t)$ \u00fcber eine Periode.`, true, 'Definition, Gl. (1.17).'],
  [T`$\lambda = \cos\varphi$ gilt immer.`, false, 'Nur bei sinusf\u00f6rmigen Gr\u00f6ssen gleicher Frequenz.']
];
RF.hl = [
  ['Silizium hat vier Valenzelektronen, f\u00fcr n-Dotierung nimmt man f\u00fcnfwertige Atome wie Arsen.', true, 'Phosphor, Arsen, Antimon.'],
  ['Eine p-Dotierung entsteht mit f\u00fcnfwertigen Atomen.', false, 'p-Dotierung mit dreiwertigen Atomen wie Gallium oder Indium.'],
  ['Die Schwellspannung eines Silizium-pn-\u00dcbergangs liegt bei etwa 0.7 V.', true, 'Bei SiC etwa 3 V.'],
  ['Hochsperrende Dioden \u00fcber 1 kV werden als pin-Struktur gebaut.', true, 'Die schwach dotierte Mittelzone nimmt die Spannung auf.'],
  ['Beim MOS-Prinzip fliesst ein Gatestrom, solange der Kanal leitet.', false, 'Die Gate-Elektrode ist isoliert, der Kanal entsteht durch Influenz.'],
  ['SiC hat eine rund dreimal so grosse Bandl\u00fccke wie Si.', true, '3.2 eV gegen 1.1 eV.'],
  ['Das kritische Durchbruchfeld von SiC ist etwa zehnmal so gross wie bei Si.', true, '2.4 MV/cm gegen 0.25 MV/cm.'],
  ['SiC leitet W\u00e4rme schlechter als Si.', false, 'Etwa dreimal besser.']
];
RF.diode = [
  [T`Die Leitverluste einer Diode sind $U_{T0}\bar I + R_e I_{eff}^2$.`, true, 'Gl. (2.6): Schwelle mit Mittelwert, Widerstand mit Effektivwert.'],
  [T`F\u00fcr die Leitverluste gen\u00fcgt der Effektivwert: $P = U_{T0}I_{eff} + R_eI_{eff}^2$.`, false, 'Die Schwellspannung multipliziert man mit dem Mittelwert.'],
  ['Forward Recovery erzeugt beim Einschalten eine Spannungsspitze.', true, 'Die Mittelzone ist noch nicht mit Ladungstr\u00e4gern \u00fcberschwemmt.'],
  ['Reverse Recovery erzeugt beim Ausschalten einen R\u00fcckstrom.', true, 'Gespeicherte Ladung muss ausger\u00e4umt werden.'],
  ['Reverse Recovery wird bei tiefer Temperatur st\u00e4rker.', false, 'Vor allem h\u00f6here Temperatur verschlechtert ihn.'],
  ['Eine Schottky-Diode hat praktisch kein Reverse Recovery.', true, 'Metall-Halbleiter-\u00dcbergang ohne Minorit\u00e4tstr\u00e4ger.'],
  [T`$U_{RSM}$ ist die periodisch zul\u00e4ssige Sperrspannung.`, false, '$U_{RRM}$ periodisch, $U_{RSM}$ einmalig.'],
  ['Eine Snap-off-Diode reisst den R\u00fcckstrom abrupt ab und erzeugt \u00dcberspannungen.', true, 'Hartes Recovery, hohe $\\frac{di}{dt}$.']
];
RF.schalt = [
  [T`Die Schaltverluste wachsen proportional mit der Schaltfrequenz.`, true, '$P_{V,S} = f_S(E_{on} + E_{off})$.'],
  [T`Bei linearem Strom und Spannungsverlauf \u00fcber $t$ gilt $E = \frac16 UIt$.`, true, 'Integral eines Produkts zweier Rampen.'],
  [T`ZVS heisst Schalten bei Strom null.`, false, 'ZVS: Zero Voltage Switching, Spannung null. ZCS: Strom null.'],
  ['Weiches Schalten senkt die Schaltverluste, harte Schalter sind teurer im Betrieb.', true, 'Strom oder Spannung ist beim Umschalten null.'],
  ['Ein Thyristor kann sehr hohe Schaltfrequenzen, weil er wenig Leitverluste hat.', false, 'Er ist langsam, Einschaltzeit um 10 \u00b5s, netzgef\u00fchrt.'],
  [T`Leitverluste h\u00e4ngen nicht von der Schaltfrequenz ab.`, true, 'Bei gleichem Tastverh\u00e4ltnis und Strom bleiben sie gleich.']
];
RF.bau = [
  ['Der Thyristor l\u00f6scht, sobald der Gatestrom wegf\u00e4llt.', false, 'Er bleibt leitend, bis der Strom unter den Haltestrom f\u00e4llt.'],
  ['Ein GTO l\u00e4sst sich mit negativem Gatestrom von 20 bis 30 % des Laststroms abschalten.', true, 'Gate Turn Off.'],
  ['Der IGCT hat einen integrierten Gate-Treiber.', true, 'Niederinduktiv, kr\u00e4ftige Gatestromimpulse.'],
  ['Ein eingeschalteter MOSFET leitet auch r\u00fcckw\u00e4rts ohmsch.', true, 'Der Kanal ist ein Widerstand.'],
  ['Ein IGBT kann wie ein MOSFET r\u00fcckw\u00e4rts leiten.', false, 'Er braucht eine antiparallele Diode.'],
  [T`IGBT-Durchlassspannung $V_{CE(sat)}$ liegt bei 1 bis 3 V.`, true, 'Skript 2.7.1.'],
  ['MOSFETs sind Bipolarbauteile.', false, 'Unipolar: nur Majorit\u00e4tstr\u00e4ger, deshalb schnell.'],
  ['Bei hohem Strom hat der IGBT meist weniger Leitverluste als ein vergleichbarer MOSFET.', true, 'Abbildung 2.32.'],
  ['Si-MOSFETs gibt es bis etwa 1000 V, SiC-MOSFETs bis etwa 1700 V.', true, 'Tabelle 2.7.']
];
RF.treiber = [
  ['Optische \u00dcbertragung liefert Information und Leistung zum Treiber.', false, 'Nur die Information.'],
  ['Transformatorische \u00dcbertragung kann Information und Leistung \u00fcbertragen.', true, 'Skript 3.3.'],
  ['Eine B6-Br\u00fccke braucht vier getrennte Gate-Potentiale.', true, 'Drei obere Schalter einzeln, die drei unteren teilen sich das Minus.'],
  ['Die Gatespannung eines IGBT darf 30 V betragen.', false, '\u00dcber 20 V bricht die Gate-Isolation durch, \u00fcblich sind 15 V.'],
  ['Ein externer Gatewiderstand gleicht parallele Module an, macht sie aber langsamer.', true, 'Mehr Schaltverluste als Preis.'],
  [T`Nach einer Zeitkonstante $\tau$ hat die Gatespannung 63 % ihres Endwerts.`, true, '$1 - e^{-1}$.'],
  ['Active Clamping begrenzt die Kollektor-Emitter-Spannung \u00fcber eine Z-Diode zum Gate.', true, 'Der IGBT schaltet kurz ein und baut die Energie ab.'],
  ['Die Totzeit sorgt daf\u00fcr, dass beide Schalter eines Zweigs kurz gemeinsam leiten.', false, 'Gerade das verhindert sie.']
];
RF.buck = [
  [T`Beim Tiefsetzsteller gilt ideal $U_2 = aU_1$.`, true, 'Gl. (4.2).'],
  [T`Der Stromrippel ist bei $a = 0.5$ am gr\u00f6ssten.`, true, '$a - a^2$ ist dort maximal, $\\frac{U_1}{4Lf_S}$.'],
  [T`Doppelte Schaltfrequenz halbiert den Stromrippel.`, true, '$\\Delta I_2 \\propto \\frac{1}{f_S}$.'],
  [T`Im L\u00fcckbetrieb gilt weiterhin $U_2 = aU_1$.`, false, 'Im L\u00fcckbetrieb steigt $U_2$ und h\u00e4ngt von der Last ab.'],
  [T`L\u00fcckbetrieb tritt auf, wenn $\bar I_2 < \frac{\Delta I_2}{2}$.`, true, 'Skript 4.3.3.'],
  [T`Der mittlere Eingangsstrom ist $a\bar I_2$.`, true, 'Leistungsbilanz.'],
  ['Im L\u00fcckbetrieb hat die Freilaufdiode keinen Reverse Recovery.', true, 'Sie ist stromlos, bevor der Transistor einschaltet.'],
  ['Die Freilaufdiode leitet, wenn der Transistor eingeschaltet ist.', false, 'Sie f\u00fchrt den Drosselstrom, wenn der Transistor sperrt.']
];
RF.boost = [
  [T`Beim Hochsetzsteller gilt ideal $U_2 = \frac{U_1}{1 - a}$.`, true, 'Gl. (4.8).'],
  [T`Der Eingangsstrom des Hochsetzstellers ist gr\u00f6sser als der mittlere Ausgangsstrom.`, true, '$\\bar I_2 = (1 - a)\\bar I_1$.'],
  ['Bei geschlossenem Schalter liegt beim Boost die Ausgangsspannung an der Drossel.', false, 'Es liegt $U_1$ an, die Diode sperrt.'],
  [T`Bei $a = 0.5$ verdoppelt der Hochsetzsteller die Spannung.`, true, '$\\frac{1}{1 - 0.5} = 2$.'],
  [T`Der Sperrwandler ohne Trafo kann Spannungen h\u00f6her und tiefer als $U_1$ liefern.`, true, '$\\frac{a}{1 - a}$ von 0 bis unendlich.']
];
RF.vq = [
  [T`Beim Vierquadrantensteller gilt $U_{2,AV} = U_1(a_a - a_b)$.`, true, 'Gl. (4.10).'],
  ['In einem Br\u00fcckenzweig d\u00fcrfen nie beide Schalter gleichzeitig leiten.', true, 'Sonst Kurzschluss der Quelle.'],
  ['In Quadrant II wird Energie zur Quelle zur\u00fcckgespeist.', true, '$u_2 > 0$, $i_2 < 0$.'],
  ['In Quadrant III nimmt die Last Leistung auf.', true, '$u_2 < 0$ und $i_2 < 0$, Produkt positiv.'],
  [T`Sind alle Transistoren aus und $i_2 > 0$, leiten $D_1$ und $D_4$.`, false, 'Dann leiten $D_2$ und $D_3$, $u_2 = -U_1$.'],
  ['Versetztes Takten der Zweige verdoppelt die Pulsfrequenz an der Last.', true, 'Skript 4.5.'],
  ['Eine rein ohmsche Last kann Energie zur\u00fcckspeisen.', false, 'Daf\u00fcr braucht es eine Quelle in der Last, etwa eine Gleichstrommaschine.']
];
RF.real = [
  ['Mit realen Halbleitern braucht der Buck ein gr\u00f6sseres Tastverh\u00e4ltnis als ideal.', true, 'Gl. (4.13).'],
  [T`Beim MOSFET rechnet man nur mit $R_{DS,on}$, ohne Schwellspannung.`, true, 'Der Kanal ist ohmsch.'],
  ['Forward Recovery der Freilaufdiode erh\u00f6ht die Spannungsbelastung des Transistors.', true, 'Die Spitze addiert sich zu $U_1$.'],
  ['Reverse Recovery der Freilaufdiode erh\u00f6ht die Ausschaltverluste des Transistors.', false, 'Die Einschaltverluste: der R\u00fcckstrom addiert sich beim Einschalten.'],
  [T`$\eta = \frac{a_{ideal}}{a_{real}}$ gilt, wenn nur Leitverluste betrachtet werden.`, true, 'Skript 4.6.3.'],
  ['Ein grosser Gatewiderstand hilft bei einer Freilaufdiode mit starkem Reverse Recovery.', true, 'Langsameres Einschalten senkt $\\frac{di}{dt}$ und $I_{RM}$.'],
  [T`Der Transistor im Buck f\u00fchrt den Effektivstrom $\sqrt{a}\,\bar I_2$, wenn man den Rippel vernachl\u00e4ssigt.`, true, '$I_{S,eff}^2 = a\\bar I_2^2$.']
];
RF.eintakt = [
  ['Der Sperrwandler gibt Energie in der Aus-Phase des Schalters an die Sekund\u00e4rseite.', true, 'Speicher ist der Luftspalt.'],
  ['Der Durchflusswandler \u00fcbertr\u00e4gt die Energie w\u00e4hrend der Ein-Phase.', true, 'Wie ein Buck hinter einem Trafo.'],
  ['Der Speichertrafo eines Sperrwandlers hat keinen Luftspalt.', false, 'Die Energie sitzt vor allem im Luftspalt.'],
  [T`Beim Durchflusswandler mit $N_1 = N_3$ ist $a_{max} = 0.5$.`, true, 'Gleich lange Zeit zum Entmagnetisieren.'],
  [T`Der Schalter im Sperrwandler sperrt $U_1 + \ddot uU_2$.`, true, 'Die reflektierte Ausgangsspannung addiert sich.'],
  ['Der Sperrwandler eignet sich f\u00fcr Leistungen \u00fcber 10 kW.', false, 'Typisch unter 250 W.'],
  [T`Der Gegentaktwandler mit Vollbr\u00fccke liefert $U_2 = \frac{2aU_1}{\ddot u}$.`, true, 'Zwei Pulse pro Periode.']
];
RF.dab = [
  ['Der DAB stellt mit der Phasenverschiebung den Leistungsfluss ein.', true, 'Phasenverschiebungsmodulation.'],
  [T`Maximale Leistung bei $\Delta\varphi = \frac{\pi}{2}$.`, true, '$P_{max} = \\frac{U_0^2}{8fL}$.'],
  [T`Bei $\Delta\varphi = \pi$ ist die Leistung maximal.`, false, 'Dort ist sie null.'],
  ['H\u00f6here Frequenz bei gleicher Leistung erlaubt eine kleinere Induktivit\u00e4t.', true, '$L \\propto \\frac1f$.'],
  ['Der DAB ist galvanisch getrennt und bidirektional.', true, 'Trafo und zwei aktive Br\u00fccken.'],
  ['Jede Leistung unter $P_{max}$ l\u00e4sst sich mit zwei Winkeln einstellen.', true, 'Man w\u00e4hlt den mit kleinerem Strom.'],
  ['Ein Gleichanteil im Drosselstrom erh\u00f6ht die Wirkleistung.', false, 'Die Rechteckspannung hat den Mittelwert null.']
];
RF.netz = [
  ['Lineare Netzger\u00e4te erreichen typisch 30 bis 60 % Wirkungsgrad.', true, 'Skript 7.2.'],
  ['Prim\u00e4rgetaktete Netzger\u00e4te schalten typisch zwischen 100 kHz und 1 MHz.', true, 'Skript 7.4.'],
  [T`Der Kernquerschnitt sinkt umgekehrt proportional zur Frequenz.`, true, '$A_{Fe} = \\frac{U}{4.44fN\\hat B}$.'],
  ['Sekund\u00e4rgetaktete Netzger\u00e4te brauchen keinen Netztrafo.', false, 'Sie haben einen 50-Hz-Trafo vor dem Schaltteil.'],
  ['Das prim\u00e4rgetaktete Netzger\u00e4t ist bei der EMV besonders kritisch.', true, 'Schnelle Flanken direkt an der Netzspannung.'],
  [T`F\u00fcr $U_{eff} = 4.44fNA\hat B$ muss die Spannung sinusf\u00f6rmig sein.`, true, '$4.44 = \\sqrt2\\pi$.']
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.k_signal = () => {
  const s = sigZufall();
  return kette('leist', 'Verzerrter Strom am Netz', sigText(s), [B.effkomp({dc: s.I0, a1: s.I1, a3: s.I3}, true), B.leistP(s, true), B.leistS(s, true),
    setFrage(B.blind({S: r6(leistWerte(s).S), P: r6(leistWerte(s).P)}), T`Wie gross ist die Nichtwirkleistung $N = \sqrt{S^2 - P^2}$?`)]);
};
GEN.k_welle = () => { const s = welleZufall(); return kette('leist', 'Trapezstrom an Rechteckspannung', dabWelleText(s), [B.trapez({xh: s.ih, tau: dabWelleW(s).tau}), B.welleP(s, true)]); };
GEN.k_diode = () => {
  const ut0 = pick([0.7, 0.8, 1.0]), re = pick([10, 20, 50]) / 1000, R = pick([5, 10, 20]);
  return kette('diode', 'Diode im Betrieb', T`Diode mit $U_{T0} = ${fV(ut0)}$, $R_e = ${fR(re)}$.`,
    [B.leitv({ut0, re, i: pick([10, 20, 40]), d: pick([0.3, 0.5, 0.8]), wer: 'Die Diode'}), B.brueck({U: 230, R, ut0, re}), B.sicdiode({temp: pick([25, 100, 175]), i: pick([20, 40]), d: pick([0.5, 0.8])})]);
};
GEN.k_schalt = () => {
  const u = pick([400, 600, 800]), i = pick([20, 50, 100]), ton = pick([50, 100, 200]) * 1e-9, toff = pick([100, 200, 300]) * 1e-9;
  const eon = u * i * ton / 6, eoff = u * i * toff / 6;
  return kette('schalt', 'Schaltverluste eines Transistors', T`Transistor an $${fV(u)}$, Strom $${fA(i)}$. Strom und Spannung \u00e4ndern sich linear: Einschalten in $${fT(ton)}$, Ausschalten in $${fT(toff)}$.`,
    [B.eschalt({u, i, t: ton}), B.eschalt({u, i, t: toff}), B.pschalt({eon, eoff, f: pick([10e3, 20e3, 50e3]), pl: pick([10, 20, 40])})]);
};
GEN.k_gate = () => {
  const c = pick([47, 100, 185]) * 1e-9, r1 = pick([0.54, 0.8]), r2 = r6(r1 + pick([0.12, 0.2]));
  return kette('treiber', 'Zwei IGBT-Module parallel', T`Zwei IGBT-Module mit $C_{ies} = ${fC(c)}$ und internen Gatewiderst\u00e4nden $${fR(r1)}$ und $${fR(r2)}$ werden parallel betrieben, Treiber 15 V.`,
    [B.gatet({uext: 15, uz: 14, r: r1, c}), B.gatet({uext: 15, uz: 14, r: r2, c}), B.rext({r1, r2, k: 1.05})]);
};
GEN.k_buck = () => {
  const u1 = pick([300, 400, 500]), a = pick([0.4, 0.5, 0.6]), u2 = r6(u1 * a), i2 = pick([2, 4, 5]), f = pick([20e3, 50e3]);
  const p = r6(u2 * i2), l = +((u1 - u2) * a / f / (0.2 * i2)).toPrecision(2);
  return kette('buck', 'Tiefsetzsteller auslegen', T`Tiefsetzsteller $${fV(u1)}$ auf $${fV(u2)}$, $${fW(p)}$, $f_S = ${fHz(f)}$.`,
    [B.bucka({u1, u2, p}), B.buckil({u1, u2, p, l, f}), B.buckl({u1, f, dimax: 0.2 * i2}), B.lueck({u1, u2, l, f, i2: r6(i2 * pick([0.02, 0.05, 0.5]))})]);
};
GEN.k_boost = () => {
  const b = boostZufall(), i1 = b.i2 * b.u2 / b.u1;
  return kette('boost', 'Hochsetzsteller', T`Hochsetzsteller von $${fV(b.u1)}$ auf $${fV(b.u2)}$.`,
    [B.boost(b), B.boostdi({u1: b.u1, u2: b.u2, l: pick([2.2, 4.7, 10]) * 1e-3, f: pick([1e3, 5e3, 10e3]), i1: r6(i1)})]);
};
GEN.k_vq = () => {
  const u1 = pick([100, 200, 400]), aa = pick([0.3, 0.4, 0.6, 0.7]), ab = r6(1 - aa), r = pick([1, 2]), e = r6(u1 * (aa - ab) * pick([0.6, 0.8, 1.2, 1.4]));
  const u2 = u1 * (aa - ab), i2 = (u2 - e) / r;
  return kette('vq', 'Gleichstrommaschine am Vierquadrantensteller', T`Gleichstrommaschine am Vierquadrantensteller, $U_1 = ${fV(u1)}$.`,
    [B.vq({u1, aa, ab, r, e}), setFrage(B.quad({su: Math.sign(u2), si: Math.sign(i2)}), 'In welchem Quadranten arbeitet die Maschine mit den Werten aus Teil a, und wohin fliesst die Energie?'), GEN.v_pfad()]);
};
GEN.k_real = () => {
  const u1 = pick([400, 500, 600]), u2 = r6(u1 * pick([0.4, 0.5, 0.6])), p = pick([600, 1000]), f = pick([20e3, 50e3]);
  const v1 = pick([24, 40, 48]), v2 = r6(v1 * pick([0.25, 0.5])), pv = pick([50, 100, 200]);
  return kette('real', 'Buck mit realen Halbleitern', T`Zwei Tiefsetzsteller: A von $${fV(u1)}$ auf $${fV(u2)}$ mit $${fW(p)}$ und $f_S = ${fHz(f)}$, B von $${fV(v1)}$ auf $${fV(v2)}$ mit $${fW(pv)}$.`,
    [B.mosv({u1, u2, p, f, rip: 0.2, eon: 0.02e-3, eoff: 0.03e-3, pmax: 10}), B.areal({u1: v1, u2: v2, p: pv, rds: pick([10, 20, 50]) / 1000, ut0d: pick([0.4, 0.56, 0.7]), red: pick([0, 10]) / 1000}), GEN.r_begriff()]);
};
GEN.k_fly = () => {
  const u1 = 325, u2 = pick([5, 12, 24]), ue = pick([5, 10, 20]), a = ue * u2 / (u1 + ue * u2);
  if (a < 0.1 || a > 0.7) return null;
  return kette('eintakt', 'Sperrwandler am Netz', T`Sperrwandler an $${fV(u1)}$ (gleichgerichtetes Netz), $\ddot u = ${fZ(ue)}$, Ausgang $${fV(u2)}$.`,
    [B.flya({u1, u2, ue}), B.flyp({u1, a: +a.toFixed(3), lh: pick([5, 10, 20]) * 1e-3, f: 100e3}), GEN.f_begriff()]);
};
GEN.k_dab = () => {
  const u0 = pick([400, 700, 800]), f = pick([5e3, 20e3, 25e3]), pmax = pick([10e3, 20e3, 50e3]), l = +(u0 * u0 / (8 * f * pmax)).toPrecision(4);
  return kette('dab', 'DAB auslegen', T`DAB mit $U_0 = ${fV(u0)}$, $f = ${fHz(f)}$, $P_{max} = ${fW(pmax)}$.`,
    [B.dabl({u0, f, pmax}), B.dabp({u0, f, l, phid: pick([30, 45, 60, 120])}), B.dabphi({u0, f, l, p: r6(-pmax * pick([0.3, 0.5, 0.75]))}), B.dabi({u0, f, l, phid: 90, rds: pick([10, 15, 20]) / 1000})]);
};
GEN.k_netz = () => {
  const u2 = pick([5, 12]), ue = u2 === 5 ? 60 : 25;
  return kette('netz', 'USB-Netzteil', T`Prim\u00e4rgetaktetes Netzteil f\u00fcr $${fV(u2)}$ an 230 V.`,
    [B.usb({uac: 230, u2, ue, p: pick([10, 20, 30])}), B.skal({f1: 50, f2: 100e3, a1: pick([8, 10, 16])}), GEN.n_begriff()]);
};

// ================= Teil 2 (L.) =================
// ---------- Thyristorgleichrichter B2 und B6 ----------
const K2 = 2 * Math.SQRT2 / PI, K6 = 3 * Math.SQRT2 / PI;
B.b2 = ({u1, a}) => {
  const ok = K2 * u1 * Math.cos(a * PI / 180);
  const o = (v, warum) => ({text: M(fV(v)), wert: v, warum});
  return sc('thy', {frage: T`Einphasiger Thyristorgleichrichter (B2) an $U_1 = ${fV(u1)}$, $L_d \to \infty$, $L_k = 0$, Z\u00fcndwinkel $\alpha = ${fG(a)}$. Mittlere Ausgangsspannung $U_{di\alpha}$?`,
    ok: o(ok, a > 90 ? T`$U_{di0}\cos\alpha$, negativ: Wechselrichterbetrieb, Energie fliesst ins Netz.` : T`$U_{di\alpha} = 0.9\,U_1\cos\alpha$.`),
    falsch: [o(K2 * u1, T`Den Z\u00fcndwinkel vergessen, das ist $U_{di0}$.`), o(K6 * u1 * Math.cos(a * PI / 180), 'Faktor 1.35 geh\u00f6rt zur B6-Br\u00fccke.'),
      o(K2 * u1 * Math.sin(a * PI / 180), T`$\sin\alpha$ statt $\cos\alpha$.`), o(Math.SQRT2 * u1 * Math.cos(a * PI / 180), T`Scheitelwert statt Mittelwert: Es fehlt $\frac{2}{\pi}$.`), o(-K2 * u1 * Math.cos(a * PI / 180), 'Vorzeichen falsch.')],
    hinweis: T`$U_{di\alpha} = \frac1\pi\int_\alpha^{\pi + \alpha}\hat U_1\sin\theta\,d\theta = \sqrt2\,U_1\frac{2}{\pi}\cos\alpha$.`, zw: T`$U_{di0} = 0.9\,U_1 = ${fV(K2 * u1)}$`,
    weg: [T`$U_{di0} = \sqrt2\cdot${fZ(u1)}\,\mathrm V\cdot\frac2\pi = ${fV(K2 * u1)}$.`, T`$U_{di\alpha} = ${fV(K2 * u1)}\cdot\cos${fZ(a)}^\circ = ${fV(ok)}$${a > 90 ? ', Wechselrichterbetrieb.' : '.'}`],
    chk: {orakel: 'b2', u1, a}, min: 1});
};
GEN.y_b2 = () => B.b2({u1: pick([100, 230, 400]), a: pick([0, 30, 45, 60, 75, 120, 135, 150])});

B.b6 = ({uuv, a}) => {
  const c = Math.cos(a * PI / 180), ok = K6 * uuv * c;
  const o = (v, warum) => ({text: M(fV(v)), wert: v, warum});
  return sc('thy', {frage: T`Dreiphasiger Thyristorgleichrichter (B6) am Netz mit verketteter Spannung $U_{UV} = ${fV(uuv)}$, $L_d \to \infty$, $L_k = 0$, $\alpha = ${fG(a)}$. Mittlere Ausgangsspannung?`,
    ok: o(ok, T`$U_{di\alpha} = 1.35\,U_{UV}\cos\alpha$.`),
    falsch: [o(K2 * uuv * c, 'Faktor 0.9 geh\u00f6rt zur B2-Br\u00fccke.'), o(K6 * uuv / Math.sqrt(3) * c, 'Mit der Strangspannung gerechnet. Die B6 richtet die verkettete Spannung gleich.'),
      o(K6 * uuv, T`Den Z\u00fcndwinkel vergessen.`), o(Math.SQRT2 * uuv * c, T`Scheitelwert $\hat U_{UV}$ statt Mittelwert der Kuppen.`)],
    hinweis: T`Sechs Kuppen pro Periode: $U_{di\alpha} = \frac{1}{\pi/3}\int_{\pi/3 + \alpha}^{2\pi/3 + \alpha}\hat U_{UV}\sin\theta\,d\theta$.`, zw: T`$U_{di0} = \frac{3\sqrt2}{\pi}U_{UV} = ${fV(K6 * uuv)}$`,
    weg: [T`$U_{di0} = 1.35\cdot${fZ(uuv)}\,\mathrm V = ${fV(K6 * uuv)}$.`, T`$U_{di\alpha} = ${fV(K6 * uuv)}\cdot\cos${fZ(a)}^\circ = ${fV(ok)}$.`],
    chk: {orakel: 'b6', uuv, a}, min: 1});
};
GEN.y_b6 = () => B.b6({uuv: pick([400, 690, 230]), a: pick([0, 20, 30, 40, 60, 75, 120, 150])});

B.b2p = ({u1, id, a}) => {
  const c = Math.cos(a * PI / 180), s = u1 * id, p = K2 * u1 * id * c;
  const txt = w => T`$S = ${fVA(w[0])}$, $P = ${fW(w[1])}$, $\lambda = ${fZ(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('thy', {frage: T`B2-Thyristorgleichrichter an $U_1 = ${fV(u1)}$, konstanter Gleichstrom $I_d = ${fA(id)}$, $\alpha = ${fG(a)}$. Scheinleistung, Wirkleistung und Leistungsfaktor am Netz?`,
    ok: o([s, p, p / s], T`Netzstrom ist ein Rechteck $\pm I_d$: $I_1 = I_d$, $S = U_1I_d$, $\lambda = \frac{2\sqrt2}{\pi}\cos\alpha$.`),
    falsch: [o([s, p, c], T`$\lambda = \cos\alpha$ ist nur der Grundschwingungs-Leistungsfaktor. Der Rechteckstrom hat Oberschwingungen.`),
      o([K2 * u1 * id, p, c], T`$S$ nur mit der Grundschwingung $I_{1,(1)} = \frac{2\sqrt2}{\pi}I_d$ gerechnet. $S$ enth\u00e4lt den ganzen Effektivstrom.`),
      o([s, u1 * id * c, c], T`$P = U_1I_d\cos\alpha$: Die Grundschwingung des Rechtecks ist nur $\frac{2\sqrt2}{\pi}I_d$.`)],
    hinweis: T`$S = U_1I_1$, $P = U_{di\alpha}I_d = U_1\frac{1}{\sqrt2}\frac{4}{\pi}I_d\cos\alpha$.`, zw: T`$U_{di\alpha} = ${fV(K2 * u1 * c)}$`,
    weg: [T`$S = ${fZ(u1)}\cdot${fZ(id)} = ${fVA(s)}$.`, T`$P = U_{di\alpha}I_d = ${fV(K2 * u1 * c)}\cdot${fA(id)} = ${fW(p)}$.`, T`$\lambda = \frac PS = 0.9\cos\alpha = ${fZ(p / s)}$.`],
    chk: {orakel: 'b2p', u1, id, a}, min: 2});
};
GEN.y_b2p = () => B.b2p({u1: 230, id: pick([5, 10, 20, 40]), a: pick([0, 30, 45, 60])});

const b6Werte = ({uuv, a, r}) => {
  const c = Math.cos(a * PI / 180), ud = K6 * uuv * c, id = ud / r, p = ud * id, s = Math.SQRT2 * uuv * id;
  const i1 = 1 / Math.SQRT2 * 2 * Math.sqrt(3) / PI * id, s1 = Math.sqrt(3) * uuv * i1, q1 = s1 * Math.sin(a * PI / 180), q = Math.sqrt(s * s - p * p);
  return {ud, id, p, s, s1, q1, q, qn: Math.sqrt(Math.max(0, q * q - q1 * q1))};
};
B.b6p = ({uuv, a, r}) => {
  const w = b6Werte({uuv, a, r}), sa = Math.sin(a * PI / 180);
  const txt = v => T`$P = ${fW(v[0])}$, $Q_{(1)} = ${Q(v[1] / 1000, 'kvar')}$, $Q_n = ${Q(v[2] / 1000, 'kvar')}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('thy', {frage: T`B6-Thyristorgleichrichter am $${fV(uuv)}$-Netz, $\alpha = ${fG(a)}$, $L_d$ gross, Last $R = ${fR(r)}$. Wirkleistung, Grundschwingungs-Blindleistung und Verzerrungsblindleistung?`,
    ok: o([w.p, w.q1, w.qn], T`$Q = \sqrt{S^2 - P^2}$ mit $S = \sqrt2\,U_{UV}I_d$, $Q_{(1)} = S_{(1)}\sin\alpha$, $Q_n = \sqrt{Q^2 - Q_{(1)}^2}$.`),
    falsch: [o([w.p, w.q, 0], 'Die ganze Blindleistung als Grundschwingungs-Blindleistung gez\u00e4hlt. Der Blockstrom hat Oberschwingungen.'),
      o([w.p, w.s * sa, Math.sqrt(Math.max(0, w.q * w.q - (w.s * sa) ** 2))], T`$Q_{(1)}$ mit $S$ statt mit $S_{(1)}$.`),
      o([w.p, w.s1 * Math.cos(a * PI / 180), Math.sqrt(Math.abs(w.q * w.q - w.p * w.p))], 'Sinus und Cosinus vertauscht.'),
      o([w.ud * w.ud / r / Math.cos(a * PI / 180) ** 2 * Math.cos(a * PI / 180), w.q1, w.qn], T`$P$ mit $U_{di0}$ statt $U_{di\alpha}$ gerechnet.`)],
    hinweis: T`$U_{di\alpha} = 1.35\,U_{UV}\cos\alpha$, $I_d = \frac{U_{di\alpha}}{R}$. $I_{U,(1)} = \frac{1}{\sqrt2}\frac{2\sqrt3}{\pi}I_d$, $S_{(1)} = \sqrt3\,U_{UV}I_{U,(1)}$.`, zw: T`$U_{di\alpha} = ${fV(w.ud)}$, $I_d = ${fA(w.id)}$`,
    weg: [T`$U_{di\alpha} = ${fV(w.ud)}$, $I_d = ${fA(w.id)}$, $P = ${fW(w.p)}$.`, T`$S = \sqrt2\,U_{UV}I_d = ${fVA(w.s)}$, $Q = \sqrt{S^2 - P^2} = ${Q(w.q / 1000, 'kvar')}$.`,
      T`$S_{(1)} = ${fVA(w.s1)}$, $Q_{(1)} = S_{(1)}\sin\alpha = ${Q(w.q1 / 1000, 'kvar')}$, $Q_n = ${Q(w.qn / 1000, 'kvar')}$.`],
    chk: {orakel: 'b6p', uuv, a, r}, min: 4, pkt: 3});
};
GEN.y_b6p = () => B.b6p({uuv: 400, a: pick([20, 30, 40, 50, 60]), r: pick([2, 5, 10])});

B.komm = ({art, u, a, f, lk, id}) => {
  const k = art === 'B2' ? 4 : 6, u0 = (art === 'B2' ? K2 : K6) * u, c = Math.cos(a * PI / 180), ok = u0 * c - k * f * lk * id;
  const o = (v, warum) => ({text: M(fV(v)), wert: v, warum});
  return sc('thy', {frage: T`${art}-Thyristorgleichrichter an $${fV(u)}$ (${art === 'B2' ? 'Netzspannung' : 'verkettet'}), $${fHz(f)}$, Netzinduktivit\u00e4t $L_k = ${fH(lk)}$ pro Phase, $I_d = ${fA(id)}$, $\alpha = ${fG(a)}$. Mittlere Ausgangsspannung mit Kommutierung?`,
    ok: o(ok, T`W\u00e4hrend der Kommutierung bricht $u_d$ ein: ${art === 'B2' ? T`$-4fL_kI_d$` : T`$-6fL_kI_d$`}.`),
    falsch: [o(u0 * c, 'Den Kommutierungseinbruch vergessen.'), o(u0 * c - (10 - k) * f * lk * id, art === 'B2' ? 'Faktor 6 geh\u00f6rt zur B6.' : 'Faktor 4 geh\u00f6rt zur B2.'),
      o(u0 * c + k * f * lk * id, 'Der Einbruch senkt die Spannung, er erh\u00f6ht sie nicht.'), o(u0 * c - k * 2 * PI * f * lk * id, T`Mit $\omega$ statt $f$.`)],
    hinweis: T`Lastabh\u00e4ngiger Spannungsabfall wie ein Ersatzwiderstand $R = ${art === 'B2' ? 4 : 6}fL_k$.`, zw: T`$U_{di0}\cos\alpha = ${fV(u0 * c)}$`,
    weg: [T`$U_{di0}\cos\alpha = ${fV(u0 * c)}$.`, T`$\Delta U = ${k}\cdot${fZ(f)}\cdot${fZ(lk)}\cdot${fZ(id)} = ${fV(k * f * lk * id)}$, $U_{d\alpha} = ${fV(ok)}$.`],
    chk: {orakel: 'komm', art, u, a, f, lk, id}, min: 2});
};
GEN.y_komm = () => B.komm({art: pick(['B2', 'B6']), u: pick([230, 400]), a: pick([0, 30, 45, 60]), f: 50, lk: pick([0.5, 1, 2]) * 1e-3, id: pick([10, 20, 50, 100])});

const THY = [
  {f: 'Wann arbeitet ein Thyristorgleichrichter als Wechselrichter?', ok: [T`Bei $\alpha > 90^\circ$: $U_{di\alpha} < 0$ bei weiterhin positivem $I_d$, Energie fliesst ins Netz`, 'Daf\u00fcr braucht es eine Quelle auf der DC-Seite, etwa eine Gleichstrommaschine im Generatorbetrieb.'],
    falsch: [['Bei $\\alpha = 0$', 'Dort ist die Spannung maximal positiv.'], ['Wenn $I_d$ negativ wird', 'Thyristoren leiten nur in eine Richtung, $I_d$ bleibt positiv.'], ['Nie, Thyristoren k\u00f6nnen keine Energie zur\u00fcckspeisen', '\u00dcber die negative Spannung schon.']],
    h: 'Steuerkennlinie $\\cos\\alpha$.', z: 'Vorzeichen von $U_d$.'},
  {f: 'Wie sieht der Netzstrom einer B6-Br\u00fccke mit grosser Gl\u00e4ttungsdrossel aus?', ok: ['Bl\u00f6cke von $\\pm I_d$ \u00fcber je 120\u00b0, dazwischen null', 'Effektivwert $\\sqrt{\\frac23}I_d$.'],
    falsch: [['Sinusf\u00f6rmig', 'Erst ein Filter macht ihn sinusf\u00f6rmig.'], ['Rechteck $\\pm I_d$ \u00fcber je 180\u00b0', 'Das ist die B2.'], ['Kurze Pulse an den Spannungsspitzen', 'Das ist ein Diodengleichrichter mit Kondensatorgl\u00e4ttung.']],
    h: 'Wie lange leitet jeder Thyristor?', z: '120\u00b0 pro Periode.'},
  {f: 'Was passiert w\u00e4hrend der Kommutierung bei der B2-Br\u00fccke?', ok: ['Kurzzeitig leiten alle vier Thyristoren, $u_d$ bricht auf null ein, der Strom wechselt \u00fcber $L_k$ von einem Paar zum anderen', 'Die Dauer $\\mu$ h\u00e4ngt von $I_d$, $\\alpha$ und $L_k$ ab.'],
    falsch: [['Der Strom springt sofort auf das andere Paar', 'Das w\u00e4re nur mit $L_k = 0$ m\u00f6glich.'], ['Die Thyristoren sperren alle kurz', 'Dann w\u00fcrde $I_d$ unterbrochen.'], ['Die Ausgangsspannung steigt kurz an', 'Sie bricht ein.']],
    h: 'Die Netzinduktivit\u00e4t verhindert einen Stromsprung.', z: '\u00dcberlappung $\\mu$.'},
  {f: 'Welche Folgen hat die Kommutierung?', ok: ['Lastabh\u00e4ngige Ausgangsspannung, h\u00f6here Blindleistung, Netzspannungseinbr\u00fcche, St\u00f6rungen bei empfindlichen Ger\u00e4ten', 'Der Netzstrom wird nach hinten verschoben.'],
    falsch: [['H\u00f6herer Leistungsfaktor', 'Der Strom wird verschoben, die Blindleistung steigt.'], ['Keine, sie ist zu kurz', 'Der Spannungseinbruch ist messbar und lastabh\u00e4ngig.'], ['H\u00f6here Ausgangsspannung', 'Sie sinkt um $4fL_kI_d$ oder $6fL_kI_d$.']],
    h: 'Folie 9.', z: 'Ersatzwiderstand $4fL_k$.'},
  {f: 'Was ist die Verzerrungsblindleistung?', ok: [T`$Q_n = \sqrt{Q^2 - Q_{(1)}^2}$: Anteil der Blindleistung, der von den Oberschwingungen des nichtsinusf\u00f6rmigen Stroms kommt`, 'Sie belastet das Netz, verrichtet keine Arbeit und st\u00f6rt oft andere Verbraucher.'],
    falsch: [['Die Blindleistung der Grundschwingung', 'Das ist $Q_{(1)}$.'], ['Die Differenz $S - P$', 'Leistungen addieren sich geometrisch.'], ['Die Leistung im Kommutierungsvorgang', 'Sie existiert auch mit $L_k = 0$.']],
    h: 'Zerlegung der Blindleistung.', z: T`$S^2 = P^2 + Q_{(1)}^2 + Q_n^2$.`}
];
GEN.y_begriff = () => ausListe('thy', THY);

// ---------- 2-Punkt-Wechselrichter: Modulation und Leistung ----------
B.mind = ({vdc, uh}) => {
  const ok = uh / (vdc / 2);
  const o = (v, warum) => ({text: M(T`M = ${fZ(v)}`), wert: v, warum});
  return sc('wr2', {frage: T`Ein 2-Punkt-Wechselrichter mit $V_{dc} = ${fV(vdc)}$ soll eine Phasenspannung mit Amplitude $\hat u_{ph} = ${fV(uh)}$ (gegen den Zwischenkreismittelpunkt) erzeugen. Modulationsindex?${ok > 1 ? ' Geht das mit Sinusmodulation?' : ''}`,
    ok: o(ok, ok > 1 ? T`$M = \frac{\hat u_{ph}}{V_{dc}/2} > 1$: nur mit 3. Harmonischer, bis $M = 1.15$.` : T`$M = \frac{\hat u_{ph}}{V_{dc}/2}$.`),
    falsch: [o(uh / vdc, 'Auf die ganze Zwischenkreisspannung bezogen. Die Phase schwingt um den Mittelpunkt, maximal $\\frac{V_{dc}}{2}$.'), o(uh / Math.SQRT2 / (vdc / 2), 'Effektivwert statt Amplitude.'), o(uh * Math.sqrt(3) / (vdc / 2), 'Mit der verketteten Amplitude gerechnet.')],
    hinweis: T`$u_{ph}(t) = m(t)\frac{V_{dc}}{2}$, $m(t) = M\sin\omega t$.`, zw: T`$\frac{V_{dc}}{2} = ${fV(vdc / 2)}$`,
    weg: [T`$M = \frac{${fZ(uh)}}{${fZ(vdc / 2)}} = ${fZ(ok)}$${ok > 1 ? T`. \u00dcber 1: mit $\frac16M\sin3\omega t$ geht es bis $M = 1.15$.` : '.'}`], chk: {orakel: 'mind', vdc, uh}, min: 1});
};
GEN.w_m = () => B.mind({vdc: pick([600, 700, 750, 800]), uh: pick([220, 250, 300, 325, 380, 420])});

B.wrleist = ({vdc, uh, ih, phi}) => {
  const m = uh / (vdc / 2), s = 1.5 * uh * ih, p = s * Math.cos(phi), q = s * Math.sin(phi);
  const txt = w => T`$M = ${fZ(w[0])}$, $S = ${fVA(w[1])}$, $P = ${fW(w[2])}$, $Q = ${Q(w[3], 'var')}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('wr2', {frage: T`3-phasiger 2-Punkt-WR, $V_{dc} = ${fV(vdc)}$, symmetrische Last. $u_a = ${fZ(uh)}\,\mathrm V\cdot\sin(\omega t)$, $i_a = ${fZ(ih)}\,\mathrm A\cdot\sin(\omega t - ${fZ(phi)})$. Modulationsindex und abgegebene Leistungen?`,
    ok: o([m, s, p, q], T`Drei Phasen: $S = 3\frac{\hat u}{\sqrt2}\frac{\hat i}{\sqrt2} = \frac32\hat u\hat i$, $\varphi = ${fZ(phi)}\,\mathrm{rad}$.`),
    falsch: [o([m, 2 * s, 2 * p, 2 * q], 'Amplituden statt Effektivwerte multipliziert.'), o([m, s / 3, p / 3, q / 3], 'Nur eine Phase gez\u00e4hlt.'),
      o([m, s, q, p], 'Sinus und Cosinus vertauscht.'), o([uh / vdc, s, p, q], 'Modulationsindex auf $V_{dc}$ statt $\\frac{V_{dc}}{2}$ bezogen.')],
    hinweis: T`$M = \frac{\hat u_{ph}}{V_{dc}/2}$, pro Phase $S_{ph} = U_{eff}I_{eff}$, mal drei.`, zw: T`$M = ${fZ(m)}$, $S_{ph} = ${fVA(s / 3)}$`,
    weg: [T`$M = \frac{${fZ(uh)}}{${fZ(vdc / 2)}} = ${fZ(m)}$, $m_a(t) = ${fZ(m)}\sin\omega t$.`, T`$S = \frac32\cdot${fZ(uh)}\cdot${fZ(ih)} = ${fVA(s)}$.`, T`$P = S\cos${fZ(phi)} = ${fW(p)}$, $Q = S\sin${fZ(phi)} = ${Q(q, 'var')}$.`],
    chk: {orakel: 'wrleist', vdc, uh, ih, phi}, min: 3, pkt: 2});
};
GEN.w_leist = () => B.wrleist({vdc: pick([700, 750, 800]), uh: pick([200, 220, 250, 300]), ih: pick([5, 10, 15, 20]), phi: pick([0.2, 0.3, 0.5, 0.6])});

B.umax = ({vdc, h3}) => {
  const mm = h3 ? 2 / Math.sqrt(3) : 1, ok = Math.sqrt(3) * mm * vdc / 2 / Math.SQRT2;
  const o = (v, warum) => ({text: M(fV(v)), wert: v, warum});
  const m2 = h3 ? 1 : 2 / Math.sqrt(3);
  return sc('wr2', {frage: T`2-Punkt-WR mit $V_{dc} = ${fV(vdc)}$, ${h3 ? 'Sinusmodulation mit addierter 3. Harmonischer' : 'reine Sinusmodulation'}, maximaler Modulationsindex. Wie gross ist die verkettete Ausgangsspannung (Effektivwert der Grundschwingung)?`,
    ok: o(ok, h3 ? T`$M_{max} = 1.15$: $U_{LL} = \sqrt3\cdot1.15\frac{V_{dc}}{2\sqrt2} = \frac{V_{dc}}{\sqrt2}$.` : T`$M = 1$: $U_{LL} = \sqrt3\frac{V_{dc}}{2\sqrt2} = 0.61\,V_{dc}$.`),
    falsch: [o(Math.sqrt(3) * m2 * vdc / 2 / Math.SQRT2, h3 ? 'Die 3. Harmonische erlaubt $M = 1.15$, hier wurde mit $M = 1$ gerechnet.' : 'Ohne 3. Harmonische ist bei $M = 1$ Schluss.'),
      o(mm * vdc / 2 / Math.SQRT2, 'Das ist die Strangspannung, nicht die verkettete.'), o(Math.sqrt(3) * mm * vdc / 2, 'Amplitude statt Effektivwert.')],
    hinweis: T`$\hat u_{ph} = M\frac{V_{dc}}{2}$, verkettet $\sqrt3$ mal gr\u00f6sser. Die 3. Harmonische ist Gleichtakt und hebt sich in der verketteten Spannung auf.`, zw: T`$M_{max} = ${fZ(mm)}$`,
    weg: [T`$\hat u_{ph} = ${fZ(mm)}\cdot${fV(vdc / 2)} = ${fV(mm * vdc / 2)}$.`, T`$U_{LL} = \sqrt3\cdot\frac{${fZ(mm * vdc / 2)}}{\sqrt2} = ${fV(ok)}$.`], chk: {orakel: 'umax', vdc, h3}, min: 2});
};
GEN.w_umax = () => B.umax({vdc: pick([560, 600, 700, 750, 800]), h3: pick([true, false])});

const WR2 = [
  {f: 'Was bewirkt die Addition einer 3. Harmonischen $\\frac16M\\sin3\\omega t$ zur Modulationsfunktion?', ok: ['Der Spitzenwert von $m(t)$ sinkt, $M$ kann um 15 % auf 1.15 steigen. Die Gleichtaktspannung hebt sich im Strom auf', 'Nur bei schwebendem Sternpunkt.'],
    falsch: [['Sie erzeugt einen Strom mit dreifacher Frequenz', 'In allen Phasen gleich, also Gleichtakt: kein Strom bei schwebendem Sternpunkt.'], ['Sie senkt die Schaltverluste um 15 %', 'Sie erweitert den Aussteuerbereich.'], ['Sie halbiert die Zwischenkreisspannung', 'Sie nutzt sie besser aus.']],
    h: 'Gleichtakt-Spannung $u_{n0}$.', z: 'H\u00f6here Ausgangsspannung.'},
  {f: 'Wie entstehen beim 2-Punkt-WR die Schaltsignale?', ok: [T`$S_{T1} = 1$, wenn $m(t) \ge c(t)$ (Dreiecktr\u00e4ger), sonst 0. $S_{T2}$ ist komplement\u00e4r`, 'Der lokale Mittelwert der Ausgangsspannung folgt $m(t)\\frac{V_{dc}}{2}$.'],
    falsch: [['Beide Schalter einer Phase schalten gleichzeitig ein', 'Das w\u00e4re ein Br\u00fcckenkurzschluss.'], ['$S_{T1}$ folgt dem Vorzeichen von $m(t)$', 'Das w\u00e4re Blocktaktung ohne PWM.'], ['Die Schaltfrequenz ist die Netzfrequenz', 'Sie ist die Tr\u00e4gerfrequenz, kHz.']],
    h: 'Vergleich mit Tr\u00e4ger.', z: 'PWM.'},
  {f: 'Nachteile der 2-Punkt-Topologie?', ok: ['Schwierige Spannungsskalierung, hohe Schaltverluste, grosser Filteraufwand, Wirkungsgrad kaum \u00fcber 98.5 %', 'Daf\u00fcr einfach, zuverl\u00e4ssig und g\u00fcnstig.'],
    falsch: [['Teuer und kompliziert', 'Das sind gerade ihre Vorteile: einfach und g\u00fcnstig.'], ['Nur einphasig m\u00f6glich', 'Dreiphasig ist Standard.'], ['Kein R\u00fcckspeisen m\u00f6glich', 'Der WR ist bidirektional.']],
    h: 'Folie 6.', z: 'Zwei Spannungsniveaus.'},
  {f: 'Was ist die Gleichtaktspannung $u_{n0}$?', ok: [T`Der Mittelwert der drei Phasenspannungen gegen den Zwischenkreismittelpunkt, $\frac13(u_{a0} + u_{b0} + u_{c0})$`, 'Sie liegt am Sternpunkt der Last und erzeugt bei schwebendem Sternpunkt keinen Strom.'],
    falsch: [['Die verkettete Spannung $u_{ab}$', 'Das ist eine Differenzspannung.'], ['Die halbe Zwischenkreisspannung', 'Sie ist zeitabh\u00e4ngig.'], ['Die Spannung an einem Schalter', 'Sie betrifft alle drei Phasen.']],
    h: 'Common mode.', z: 'Mittelwert aller drei Phasen.'}
];
GEN.w_begriff = () => ausListe('wr2', WR2);

// ---------- 2-Punkt-WR: Verluste ----------
const wrI = (ih, m, phi) => ({ta: ih * (1 / (2 * PI) + m / 8 * Math.cos(phi)), tr: ih * Math.sqrt(1 / 8 + m / (3 * PI) * Math.cos(phi)),
  da: ih * (1 / (2 * PI) - m / 8 * Math.cos(phi)), dr: ih * Math.sqrt(1 / 8 - m / (3 * PI) * Math.cos(phi))});
B.wristr = ({ih, m, phid}) => {
  const phi = phid * PI / 180, w = wrI(ih, m, phi);
  const txt = v => T`$I_{T,avg} = ${fA(v[0])}$, $I_{T,rms} = ${fA(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('wrv', {frage: T`2-Punkt-WR, sinusf\u00f6rmiger Phasenstrom $\hat i_{ph} = ${fA(ih)}$, $M = ${fZ(m)}$, $\varphi = ${fG(phid)}$. Mittel- und Effektivwert des Stroms in einem IGBT?`,
    ok: o([w.ta, w.tr], T`$I_{T,avg} = \hat i\left(\frac{1}{2\pi} + \frac M8\cos\varphi\right)$, $I_{T,rms} = \hat i\sqrt{\frac18 + \frac{M}{3\pi}\cos\varphi}$.`),
    falsch: [o([w.da, w.dr], 'Das sind die Diodenwerte, mit Minus.'), o([ih / (2 * PI), ih * Math.sqrt(1 / 8)], 'Den Anteil mit $M\\cos\\varphi$ vergessen: Das gilt nur bei $M = 0$.'),
      o([ih / PI, ih / 2], 'Halbwelle ohne Tastgrad gerechnet. Der IGBT leitet nur w\u00e4hrend seines Pulsanteils.'), o([ih * (1 / (2 * PI) + m / 8 * Math.sin(phi)), ih * Math.sqrt(1 / 8 + m / (3 * PI) * Math.sin(phi))], T`$\sin\varphi$ statt $\cos\varphi$.`)],
    hinweis: 'Folie 10: Mittelwert \u00fcber eine Grundschwingungsperiode, Stromrippel vernachl\u00e4ssigt.', zw: T`$M\cos\varphi = ${fZ(m * Math.cos(phi))}$`,
    weg: [T`$I_{T,avg} = ${fZ(ih)}\left(\frac{1}{2\pi} + \frac{${fZ(m * Math.cos(phi))}}{8}\right) = ${fA(w.ta)}$.`, T`$I_{T,rms} = ${fZ(ih)}\sqrt{\frac18 + \frac{${fZ(m * Math.cos(phi))}}{3\pi}} = ${fA(w.tr)}$.`],
    chk: {orakel: 'wristr', ih, m, phid}, min: 2});
};
GEN.x_istr = () => B.wristr({ih: pick([10, 17, 20, 50, 100]), m: pick([0.6, 0.8, 0.9, 1]), phid: pick([0, 20, 30, 45])});

B.wrleit = ({ih, m, phid, vt, rt, vd, rd}) => {
  const w = wrI(ih, m, phid * PI / 180), pt = vt * w.ta + rt * w.tr ** 2, pd = vd * w.da + rd * w.dr ** 2;
  const txt = v => T`$P_T = ${fW(v[0])}$, $P_D = ${fW(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('wrv', {frage: T`2-Punkt-WR: $\hat i_{ph} = ${fA(ih)}$, $M = ${fZ(m)}$, $\varphi = ${fG(phid)}$. IGBT: $V_{f0} = ${fV(vt)}$, $r_f = ${fR(rt)}$. Diode: $V_{f0} = ${fV(vd)}$, $r_f = ${fR(rd)}$. Leitverluste eines IGBT und einer Diode?`,
    ok: o([pt, pd], T`$\bar P_{leit} = V_{f0}I_{avg} + r_fI_{rms}^2$ mit den Str\u00f6men von Folie 10.`),
    falsch: [o([vt * w.tr + rt * w.tr ** 2, vd * w.dr + rd * w.dr ** 2], 'Schwellspannung mit dem Effektivwert multipliziert.'), o([pd, pt], 'IGBT- und Diodenstr\u00f6me vertauscht.'),
      o([vt * ih / PI + rt * ih * ih / 4, vd * ih / PI + rd * ih * ih / 4], 'Mit einer ganzen Halbwelle pro Bauteil gerechnet, ohne Tastgrad.')],
    hinweis: T`Erst $I_{avg}$ und $I_{rms}$ f\u00fcr IGBT und Diode, dann je $V_{f0}I_{avg} + r_fI_{rms}^2$.`, zw: T`$I_{T,avg} = ${fA(w.ta)}$, $I_{T,rms} = ${fA(w.tr)}$, $I_{D,avg} = ${fA(w.da)}$, $I_{D,rms} = ${fA(w.dr)}$`,
    weg: [T`IGBT: $${fZ(vt)}\cdot${fZ(w.ta)} + ${fZ(rt)}\cdot${fZ(w.tr)}^2 = ${fW(pt)}$.`, T`Diode: $${fZ(vd)}\cdot${fZ(w.da)} + ${fZ(rd)}\cdot${fZ(w.dr)}^2 = ${fW(pd)}$.`, 'Unabh\u00e4ngig von Netz- und Schaltfrequenz.'],
    chk: {orakel: 'wrleit', ih, m, phid, vt, rt, vd, rd}, min: 3, pkt: 2});
};
const wrlZufall = () => ({ih: pick([17, 20, 30, 50]), m: pick([0.8, 0.9, 1]), phid: pick([20, 30, 36.9]), vt: pick([0.8, 1.0]), rt: pick([20, 30, 40]) / 1000, vd: pick([0.8, 1.0]), rd: pick([20, 30]) / 1000});
GEN.x_leit = () => B.wrleit(wrlZufall());

B.wrsw = ({vdc, fsw, ih, eon, eoff, erec, i0, v0}) => {
  const k = vdc / v0 / i0, pt = fsw * ih * (eon + eoff) * k / PI, pd = fsw * ih * erec * k / PI;
  const txt = v => T`$\bar P_{sw,T} = ${fW(v[0])}$, $\bar P_{sw,D} = ${fW(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('wrv', {frage: T`2-Punkt-WR an $V_{dc} = ${fV(vdc)}$, $f_{sw} = ${fHz(fsw)}$, $\hat i_{ph} = ${fA(ih)}$. Datenblatt bei $V_0 = ${fV(v0)}$, $I_0 = ${fA(i0)}$: $E_{on} = ${fE(eon)}$, $E_{off} = ${fE(eoff)}$, Diode $E_{rec} = ${fE(erec)}$. Mittlere Schaltverluste je IGBT und Diode?`,
    ok: o([pt, pd], T`Energie pro Ampere $e = \frac{E}{I_0}\frac{V_{dc}}{V_0}$, gemittelt \u00fcber die Halbwelle: $\bar P_{sw} = \frac1\pi f_{sw}\hat i\,e$.`),
    falsch: [o([pt * PI, pd * PI], T`Den Faktor $\frac1\pi$ vergessen: Der Strom ist nicht immer $\hat i$, und das Bauteil schaltet nur in einer Halbwelle.`),
      o([pt * v0 / vdc, pd * v0 / vdc], 'Nicht auf die Zwischenkreisspannung umgerechnet.'), o([pt * 2, pd * 2], T`Mit $\frac2\pi$: Das w\u00e4re der Mittelwert \u00fcber beide Halbwellen.`)],
    hinweis: T`$\frac1T\int_0^{T/2}f_{sw}\,e\,\hat i\sin\omega t\,dt = \frac1\pi f_{sw}e\hat i$.`, zw: T`$e_{on} + e_{off} = ${fZ((eon + eoff) * k * 1e6)}\,\mu\mathrm{J/A}$`,
    weg: [T`$e_T = \frac{${fZ((eon + eoff) * 1e3)}\,\mathrm{mJ}}{${fZ(i0)}\,\mathrm A}\cdot\frac{${fZ(vdc)}}{${fZ(v0)}} = ${fZ((eon + eoff) * k * 1e6)}\,\mu\mathrm{J/A}$.`, T`$\bar P_{sw,T} = \frac1\pi\cdot${fZ(fsw)}\cdot${fZ(ih)}\cdot e_T = ${fW(pt)}$, Diode analog $${fW(pd)}$.`],
    chk: {orakel: 'wrsw', vdc, fsw, ih, eon, eoff, erec, i0, v0}, min: 3, pkt: 2});
};
GEN.x_sw = () => B.wrsw({vdc: pick([600, 700, 750]), fsw: pick([8e3, 10e3, 16e3]), ih: pick([17, 20, 30]), eon: pick([2, 2.5, 3]) * 1e-3, eoff: pick([2, 3, 3.5]) * 1e-3, erec: pick([1, 1.5, 2]) * 1e-3, i0: 25, v0: 600});

B.sicl = ({rds, ih}) => {
  const p = rds * (ih / 2) ** 2;
  const txt = v => T`pro MOSFET $${fW(v[0])}$, ganzer WR $${fW(v[1])}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('wrv', {frage: T`Der 2-Punkt-WR wird mit SiC-MOSFETs aufgebaut, $r_{DS} = ${fR(rds)}$, Phasenstrom $\hat i_{ph} = ${fA(ih)}$. R\u00fcckw\u00e4rts leitet der Kanal. Leitverluste?`,
    ok: o([p, 6 * p], T`MOSFET f\u00fchrt IGBT- und Diodenstrom: $r_{DS}(I_{T,rms}^2 + I_{D,rms}^2) = r_{DS}\left(\frac{\hat i}{2}\right)^2$, sechs MOSFETs.`),
    falsch: [o([rds * ih * ih / 2, 3 * rds * ih * ih], T`Mit $\frac{\hat i}{\sqrt2}$: Jeder MOSFET f\u00fchrt den Strom nur im Mittel die halbe Zeit.`), o([p, 3 * p], 'Nur drei MOSFETs gez\u00e4hlt.'), o([rds * ih * ih / 8, 6 * rds * ih * ih / 8], 'Nur den IGBT-Anteil, nicht den R\u00fcckw\u00e4rtsstrom.')],
    hinweis: T`$I_{T,rms}^2 + I_{D,rms}^2 = \hat i^2\left(\frac18 + \frac18\right)$, unabh\u00e4ngig von $M$ und $\varphi$.`, zw: T`$\left(\frac{\hat i}{2}\right)^2 = ${fZ(ih * ih / 4)}\,\mathrm{A^2}$`,
    weg: [T`$P = ${fR(rds)}\cdot${fZ(ih * ih / 4)}\,\mathrm{A^2} = ${fW(p)}$ pro MOSFET.`, T`Sechs MOSFETs: $${fW(6 * p)}$. Keine Schwellspannung, kein Reverse Recovery.`], chk: {orakel: 'sicl', rds, ih}, min: 2});
};
GEN.x_sic = () => B.sicl({rds: pick([10, 20, 25, 40, 80]) / 1000, ih: pick([17, 20, 30, 50, 100])});

const WRV = [
  {f: 'Wovon h\u00e4ngen die mittleren Leitverluste im 2-Punkt-WR ab?', ok: [T`Vom Strom, vom Modulationsindex $M$ und von $\cos\varphi$, nicht von Netz- oder Schaltfrequenz`, 'N\u00e4herung gilt f\u00fcr $f_{sw} > 1\\,\\mathrm{kHz}$ und kleinen Rippel.'],
    falsch: [['Von der Schaltfrequenz', 'Die bestimmt die Schaltverluste.'], ['Nur vom Strom', '$M$ und $\\varphi$ verschieben die Last zwischen IGBT und Diode.'], ['Von der Netzfrequenz', 'Unabh\u00e4ngig davon.']],
    h: 'Folie 10.', z: T`$M\cos\varphi$.`},
  {f: 'Warum werden bei Motorbetrieb ($\\cos\\varphi > 0$) die IGBTs st\u00e4rker belastet als die Dioden?', ok: [T`Der Term $+\frac M8\cos\varphi$ erh\u00f6ht den IGBT-Strom und senkt den Diodenstrom`, 'Bei Generatorbetrieb kehrt es sich um.'],
    falsch: [['Weil IGBTs eine h\u00f6here Schwellspannung haben', 'Es geht um die Stromaufteilung.'], ['Weil Dioden nie leiten', 'Sie leiten in den Freilaufphasen.'], ['Weil die Dioden schneller sind', 'Die Schaltzeit beeinflusst nicht die Stromaufteilung.']],
    h: 'Formeln Folie 10 vergleichen.', z: 'Plus beim IGBT, minus bei der Diode.'},
  {f: 'Warum steigert ein SiC-MOSFET den Wirkungsgrad vor allem bei Teillast?', ok: ['Keine Schwellspannung, lineare Kennlinie: Bei kleinem Strom sind die Leitverluste fast null. Dazu kein Reverse Recovery', 'Der IGBT hat immer mindestens $V_{f0}I_{avg}$.'],
    falsch: [['Weil er bei Volllast schlechter ist', 'Er ist bei Teillast deutlich besser, bei Volllast etwa gleich.'], ['Weil er mehr Strom f\u00fchrt', 'Es geht um die Kennlinienform.'], ['Weil er keine K\u00fchlung braucht', 'Auch er braucht K\u00fchlung.']],
    h: 'Kennlinie ohne Knick.', z: T`$V_{f0} = 0$.`},
  {f: 'Wie rechnet man Datenblatt-Schaltenergien auf den Betriebspunkt um?', ok: [T`Linear mit Strom und Spannung: $e = \frac{E}{I_0}\frac{V_{dc}}{V_0}$ pro Ampere`, 'Dann mitteln \u00fcber die Halbwelle: Faktor $\\frac1\\pi$.'],
    falsch: [['Quadratisch mit dem Strom', 'Folie 11 nimmt linear an.'], ['Gar nicht, die Datenblattwerte gelten immer', 'Sie gelten nur bei $V_0$ und $I_0$.'], ['Mit der Temperatur, sonst nichts', 'Strom und Spannung zuerst.']],
    h: 'Folie 11.', z: 'Energie pro Ampere.'}
];
GEN.x_begriff = () => ausListe('wrv', WRV);

// ---------- Thermik ----------
B.folie = ({d, lam, a, b}) => {
  const ar = a * b * 1e-6, ok = d * 1e-3 / (lam * ar);
  const o = (v, warum) => ({text: M(Q(v, 'K/W')), wert: v, warum});
  return sc('therm', {frage: T`Zwischen Modul und K\u00fchlk\u00f6rper liegt eine Schicht W\u00e4rmeleitpaste: $d = ${fZ(d)}\,\mathrm{mm}$, $\lambda = ${fZ(lam)}\,\mathrm{W/(m\,K)}$, Fl\u00e4che $${fZ(a)}\,\mathrm{mm}\times${fZ(b)}\,\mathrm{mm}$. Thermischer Widerstand $R_{th,c-h}$?`,
    ok: o(ok, T`$R_{th} = \frac{d}{\lambda A}$, alles in m.`),
    falsch: [o(ok * 1000, 'Die Fl\u00e4che in mm\u00b2 gelassen, die Dicke in m.'), o(ok / 1000, 'Die Dicke in mm gelassen, die Fl\u00e4che in m\u00b2.'), o(d * 1e-3 * lam / ar, T`$\lambda$ in den Z\u00e4hler gesetzt.`), o(lam * ar / (d * 1e-3), 'Kehrwert: Das ist der Leitwert in W/K.')],
    hinweis: T`Wie $R = \frac{l}{\sigma A}$ beim elektrischen Leiter.`, zw: T`$A = ${fZ(ar * 1e4)}\,\mathrm{cm^2} = ${fZ(ar, 3)}\,\mathrm{m^2}$`,
    weg: [T`$A = ${fZ(a)}\cdot${fZ(b)}\,\mathrm{mm^2} = ${fZ(ar, 3)}\,\mathrm{m^2}$.`, T`$R_{th} = \frac{${fZ(d * 1e-3, 3)}}{${fZ(lam)}\cdot${fZ(ar, 3)}} = ${Q(ok, 'K/W')}$.`], chk: {orakel: 'folie', d, lam, a, b}, min: 2});
};
const MODULE = [[122, 62], [94, 34], [107, 45], [62, 108]];
GEN.q_folie = () => { const [a, b] = pick(MODULE); return B.folie({d: pick([0.05, 0.1, 0.2]), lam: pick([1, 3, 5]), a, b}); };

B.cspi = ({cspi, l, b, h}) => {
  const v = l * b * h * 1e-6, ok = 1 / (cspi * v);
  const o = (x, warum) => ({text: M(Q(x, 'K/W')), wert: x, warum});
  return sc('therm', {frage: T`K\u00fchlk\u00f6rper mit L\u00fcfter: $CSPI = ${fZ(cspi)}\,\mathrm{W/(K\,dm^3)}$, Aussenmasse $${fZ(l)}\,\mathrm{mm}\times${fZ(b)}\,\mathrm{mm}\times${fZ(h)}\,\mathrm{mm}$. Thermischer Widerstand K\u00fchlk\u00f6rper zu Umgebung?`,
    ok: o(ok, T`$R_{th,h-a} = \frac{1}{CSPI\cdot V_h}$ mit $V_h$ in $\mathrm{dm^3}$.`),
    falsch: [o(ok / 1000, 'Volumen in cm\u00b3 statt dm\u00b3.'), o(cspi * v, 'Kehrwert vergessen.'), o(ok * 1000, 'Volumen in m\u00b3 statt dm\u00b3.')],
    hinweis: T`$1\,\mathrm{dm} = 100\,\mathrm{mm}$, also $1\,\mathrm{dm^3} = 10^6\,\mathrm{mm^3}$.`, zw: T`$V_h = ${fZ(v)}\,\mathrm{dm^3}$`,
    weg: [T`$V_h = ${fZ(l / 100)}\cdot${fZ(b / 100)}\cdot${fZ(h / 100)}\,\mathrm{dm^3} = ${fZ(v)}\,\mathrm{dm^3}$.`, T`$R_{th,h-a} = \frac{1}{${fZ(cspi)}\cdot${fZ(v)}} = ${Q(ok, 'K/W')}$.`], chk: {orakel: 'cspi', cspi, l, b, h}, min: 2});
};
GEN.q_cspi = () => B.cspi({cspi: pick([3, 5, 20, 30]), l: pick([200, 250, 300]), b: pick([100, 110, 150]), h: pick([40, 50, 80])});

B.tj = ({ta, rha, pges, rch, pmod, rjc, p}) => {
  const th = ta + rha * pges, tc = th + rch * pmod, tjv = tc + rjc * p;
  const txt = v => T`$T_h = ${Q(v[0], 'degC')}$, $T_c = ${Q(v[1], 'degC')}$, $T_j = ${Q(v[2], 'degC')}$`;
  const o = (v, warum) => ({text: txt(v), wert: v, warum});
  return sc('therm', {frage: T`Auf einem K\u00fchlk\u00f6rper ($R_{th,h-a} = ${Q(rha, 'K/W')}$, Umgebung $${Q(ta, 'degC')}$) sitzen Module mit zusammen $${fW(pges)}$. Ein Modul verliert $${fW(pmod)}$ ($R_{th,c-h} = ${Q(rch, 'K/W')}$), davon ein IGBT $${fW(p)}$ mit $R_{th,j-c} = ${Q(rjc, 'K/W')}$. Temperaturen?`,
    ok: o([th, tc, tjv], 'Von der Umgebung nach innen: Jeder Widerstand f\u00fchrt die Leistung, die durch ihn fliesst.'),
    falsch: [o([ta + rha * pmod, ta + rha * pmod + rch * pmod, ta + rha * pmod + rch * pmod + rjc * p], 'Durch den K\u00fchlk\u00f6rper fliesst die W\u00e4rme aller Module, nicht nur eines.'),
      o([th, th + rch * p, th + rch * p + rjc * p], 'Durch die Paste fliesst die W\u00e4rme des ganzen Moduls.'), o([th, tc, tc + rjc * pmod], 'Durch $R_{th,j-c}$ fliesst nur die Leistung dieses IGBT.')],
    hinweis: T`$T_h = T_a + R_{th,h-a}\sum P$, $T_c = T_h + R_{th,c-h}P_{Modul}$, $T_j = T_c + R_{th,j-c}P_{IGBT}$.`, zw: T`$T_h = ${Q(th, 'degC')}$`,
    weg: [T`$T_h = ${fZ(ta)} + ${fZ(rha)}\cdot${fZ(pges)} = ${Q(th, 'degC')}$.`, T`$T_c = ${fZ(th)} + ${fZ(rch)}\cdot${fZ(pmod)} = ${Q(tc, 'degC')}$.`, T`$T_j = ${fZ(tc)} + ${fZ(rjc)}\cdot${fZ(p)} = ${Q(tjv, 'degC')}$${tjv > 150 ? ', zu heiss f\u00fcr 150 \u00b0C!' : '.'}`],
    chk: {orakel: 'tj', ta, rha, pges, rch, pmod, rjc, p}, min: 3, pkt: 2});
};
GEN.q_tj = () => { const pmod = pick([60, 80, 100, 150]), p = r6(pmod * pick([0.3, 0.35, 0.4])); return B.tj({ta: pick([25, 40]), rha: pick([0.05, 0.08, 0.1, 0.15]), pges: pmod * pick([3, 4]), rch: pick([0.02, 0.05, 0.1]), pmod, rjc: pick([0.2, 0.3, 0.5]), p}); };

const THERM = [
  {f: 'Welche elektrische Gr\u00f6sse entspricht dem W\u00e4rmestrom im thermischen Ersatzschaltbild?', ok: ['Der Strom: Temperaturdifferenz entspricht Spannung, $R_{th}$ dem Widerstand, $C_{th}$ der Kapazit\u00e4t', 'Folie 7.'],
    falsch: [['Die Spannung', 'Die Temperaturdifferenz ist die Spannung.'], ['Der Widerstand', 'Das ist $R_{th}$.'], ['Die Ladung', 'Die entspricht der W\u00e4rmemenge.']],
    h: '$\\Delta T = R_{th}\\dot Q$.', z: 'Ohmsches Gesetz.'},
  {f: 'Warum geben Datenbl\u00e4tter das Foster- und nicht das Cauer-Modell an?', ok: ['Aus dem Cauer-Modell k\u00f6nnte man auf den Aufbau schliessen (Schichten, Dicken). Das wollen die Hersteller nicht preisgeben', 'Nur das Cauer-Modell ist physikalisch korrekt.'],
    falsch: [['Weil das Foster-Modell genauer ist', 'Beide passen das Verhalten an, physikalisch korrekt ist Cauer.'], ['Weil das Cauer-Modell keine Kapazit\u00e4ten hat', 'Beide haben Kapazit\u00e4ten.'], ['Weil Foster station\u00e4r ist', 'Beide sind dynamisch.']],
    h: 'Folie 9, Notiz.', z: 'Betriebsgeheimnis.'},
  {f: 'Was gilt f\u00fcr die vereinfachte Auslegung der K\u00fchll\u00f6sung?', ok: ['Thermische Kapazit\u00e4ten weglassen, mit mittleren Verlusten rechnen, gute Leiter (Cu, Al) haben \u00fcberall dieselbe Temperatur', 'Der 50-Hz-Temperaturrippel l\u00e4sst sich so nicht berechnen, Sicherheitsmarge n\u00f6tig.'],
    falsch: [['Den Temperaturrippel genau berechnen', 'Daf\u00fcr br\u00e4uchte man die Kapazit\u00e4ten.'], ['Alle Materialien gleich modellieren', 'Schlechte Leiter neben einem Hauptpfad vernachl\u00e4ssigt man.'], ['Mit Spitzenverlusten statt Mittelwerten', 'Folie 10: Mittelwerte.']],
    h: 'Folie 10.', z: 'Station\u00e4res Modell.'},
  {f: 'Typische maximale Sperrschichttemperatur von Leistungshalbleitern?', ok: ['125 bis 175 \u00b0C', 'Darum braucht es eine gute K\u00fchlung, die Verlustdichte ist sehr hoch.'],
    falsch: [['60 bis 80 \u00b0C', 'Das ist eher ein Geh\u00e4usewert.'], ['250 bis 300 \u00b0C', 'Weit \u00fcber Silizium-Datenbl\u00e4ttern.'], ['Unter 50 \u00b0C', 'Kaum erreichbar.']],
    h: 'Folie 5, Notiz.', z: 'Datenblatt $T_{vj,max}$.'},
  {f: 'Typischer CSPI eines K\u00fchlers mit L\u00fcfter?', ok: ['3 bis 5 W/(K\u00b7dm\u00b3), optimiert 20 bis 30, Wasserk\u00fchlung \u00fcber 200', '$R_{th,h-a} = \\frac{1}{CSPI\\cdot V_h}$.'],
    falsch: [['200 W/(K\u00b7dm\u00b3)', 'Das erreicht erst Wasserk\u00fchlung.'], ['0.1 W/(K\u00b7dm\u00b3)', 'Viel zu tief.'], ['1000 W/(K\u00b7dm\u00b3)', 'Unrealistisch.']],
    h: 'Folie 12.', z: 'Cooling System Performance Index.'}
];
GEN.q_begriff = () => ausListe('therm', THERM);

// ---------- Multilevel ----------
B.mfc = ({n, vdc, fs}) => {
  const ok = [n - 2, 2 * (n - 1), vdc / (n - 1), (n - 1) * fs];
  const txt = w => T`$${fZ(w[0])}$ Flycaps, $${fZ(w[1])}$ Schalter, je $${fV(w[2])}$, $f_{puls} = ${fHz(w[3])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('ml', {frage: T`Ein ${n}-Level-Flying-Capacitor-Zweig an $V_{dc} = ${fV(vdc)}$, Schaltfrequenz $${fHz(fs)}$. Anzahl Flying Capacitors, Anzahl Schalter, minimale Spannungsfestigkeit der Schalter und Pulsfrequenz am Ausgang?`,
    ok: o(ok, T`$N_{FC} = N_{level} - 2$, $N_S = 2(N_{level} - 1)$, $V_S = \frac{V_{dc}}{N_{level} - 1}$, $f_{puls} = (N_{level} - 1)f_{schalt}$.`),
    falsch: [o([n - 1, 2 * n, vdc / n, n * fs], 'Mit $N_{level}$ statt $N_{level} - 1$ Stufen gerechnet.'), o([n - 2, 2 * (n - 1), vdc, (n - 1) * fs], 'Jeder Schalter sperrt nur eine Stufe, nicht die ganze Zwischenkreisspannung.'),
      o([n - 2, 2 * (n - 1), vdc / (n - 1), fs], 'Die Pulsfrequenzvervielfachung vergessen.'), o([n - 2, n - 1, vdc / (n - 1), (n - 1) * fs], 'Pro Stufe gibt es zwei Schalter, einen oben und einen unten.')],
    hinweis: T`Spannungen an den Flycaps: $V_k = k\frac{V_{dc}}{N_{level} - 1}$.`, zw: T`$N_{level} - 1 = ${n - 1}$ Stufen`,
    weg: [T`${n - 1} Stufen zu $${fV(vdc / (n - 1))}$: ${n - 2} Flycaps, ${2 * (n - 1)} Schalter.`, T`Phase-shifted Carrier mit ${n - 1} Tr\u00e4gern, um $\frac{360^\circ}{${n - 1}}$ versetzt: $f_{puls} = ${fHz((n - 1) * fs)}$.`],
    chk: {orakel: 'mfc', n, vdc, fs}, min: 2});
};
GEN.m_fc = () => B.mfc({n: pick([3, 4, 5, 7]), vdc: pick([700, 800, 1200]), fs: pick([10e3, 20e3, 50e3])});

B.npc = ({vdc, m, r, l, f}) => {
  const uh = m * vdc / 2, x = 2 * PI * f * l, z = Math.hypot(r, x), ih = uh / z, phi = Math.atan2(x, r), p = 1.5 * ih * ih * r;
  const txt = w => T`$\hat i = ${fA(w[0])}$, $\varphi = ${fG(w[1])}$, $P = ${fW(w[2])}$`;
  const o = (w, warum) => ({text: txt(w), wert: w, warum});
  return sc('ml', {frage: T`3L-NPC, $V_{dc} = ${fV(vdc)}$, $M = ${fZ(m)}$, $f = ${fHz(f)}$, Last pro Phase (Stern) $R = ${fR(r)}$ in Serie mit $L = ${fH(l)}$. Stromamplitude, Phasenverschiebung und Wirkleistung (ohne Oberschwingungen)?`,
    ok: o([ih, deg(phi), p], T`$\hat u = M\frac{V_{dc}}{2}$, $\hat i = \frac{\hat u}{\lvert Z\rvert}$, $\varphi = \arctan\frac{\omega L}{R}$, $P = 3\frac{\hat i^2}{2}R$.`),
    falsch: [o([2 * ih, deg(phi), 4 * p], 'Mit $V_{dc}$ statt $\\frac{V_{dc}}{2}$.'), o([ih, deg(Math.atan2(r, x)), p], 'Arcustangens umgedreht.'), o([uh / r, deg(phi), 1.5 * (uh / r) ** 2 * r], 'Die Induktivit\u00e4t vergessen.'), o([ih, deg(phi), p / 3], 'Nur eine Phase.')],
    hinweis: T`Wie beim 2-Punkt-WR: $u_{ph} = m(t)\frac{V_{dc}}{2}$.`, zw: T`$\hat u = ${fV(uh)}$, $\omega L = ${fR(x)}$`,
    weg: [T`$\hat u = ${fZ(m)}\cdot${fV(vdc / 2)} = ${fV(uh)}$, $\lvert Z\rvert = \sqrt{${fZ(r)}^2 + ${fZ(x)}^2} = ${fR(z)}$.`, T`$\hat i = ${fA(ih)}$, $\varphi = ${fG(deg(phi))}$ (Strom nacheilend).`, T`$P = 3\cdot\frac{${fZ(ih)}^2}{2}\cdot${fZ(r)} = ${fW(p)}$.`],
    chk: {orakel: 'npc', vdc, m, r, l, f}, min: 3, pkt: 2});
};
GEN.m_npc = () => B.npc({vdc: pick([600, 700, 800]), m: pick([0.6, 0.7, 0.8, 0.9]), r: pick([2, 3, 5]), l: pick([10, 20, 45]) * 1e-3, f: pick([30, 50])});

const NPCT = [
  ['$T_1$ und $T_2$ ein', '$+\\frac{V_{dc}}{2}$'], ['$T_2$ und $T_3$ ein', '$0$ (Mittelpunkt \u00fcber die Klemmdioden)'], ['$T_3$ und $T_4$ ein', '$-\\frac{V_{dc}}{2}$']
];
GEN.m_tab = () => {
  const [z, u] = pick(NPCT);
  const andere = NPCT.filter(x => x[1] !== u).map(x => [x[1], `Das gilt f\u00fcr ${x[0]}.`]).concat([['$+V_{dc}$', 'Der Ausgang gegen den Mittelpunkt erreicht h\u00f6chstens $\\frac{V_{dc}}{2}$.']]);
  return textSc('ml', T`3L-NPC-Br\u00fcckenzweig, Schalter $T_1$ (oben) bis $T_4$ (unten). Zustand: ${z}. Welche Spannung liegt am Ausgang gegen den Zwischenkreismittelpunkt?`, [u, 'Schalttabelle 3L-NPC: Es leiten immer zwei benachbarte Schalter.'], andere,
    'Welche Schienen verbinden die leitenden Schalter mit dem Ausgang?', '$T_1$ verbindet mit P, $T_4$ mit N, \u00fcber $T_2$ oder $T_3$ und die Klemmdioden mit 0.');
};

const ML = [
  {f: 'Welche Aufgaben haben die Klemmdioden $D_5$, $D_6$ im 3L-NPC?', ok: [T`Sie klemmen die Mittelpunkte auf das Potential 0 (Sperrspannung pro Schalter $\frac{V_{dc}}{2}$) und f\u00fchren den Strom zum Mittelpunkt, wenn $T_2$ und $T_3$ leiten`, 'Darum heisst er Neutral Point Clamped.'],
    falsch: [['Sie ersetzen die Freilaufdioden', 'Die antiparallelen Dioden bleiben.'], ['Sie sch\u00fctzen vor \u00dcberstrom', 'Es geht um Spannungsaufteilung und den Nullpfad.'], ['Sie laden den Flying Capacitor', 'Den hat der NPC nicht.']],
    h: 'Neutral Point Clamped.', z: 'Klemmen auf den Mittelpunkt.'},
  {f: 'Warum kann der T-type die Systemspannung nicht einfach verdoppeln?', ok: [T`Die \u00e4usseren Schalter $T_1$, $T_4$ sperren die volle Zwischenkreisspannung $V_{dc}$`, 'Nur die Mittelpunktsschalter $T_2$, $T_3$ brauchen $\\frac{V_{dc}}{2}$.'],
    falsch: [['Weil er nur zwei Spannungsniveaus hat', 'Er hat drei.'], ['Weil die Mittelpunktsschalter $V_{dc}$ sperren', 'Die brauchen nur die halbe Spannung.'], ['Weil er Flying Capacitors braucht', 'Die hat er nicht.']],
    h: 'Welcher Schalter liegt zwischen P und N?', z: '$T_1$ und $T_4$ in Serie \u00fcber $V_{dc}$.'},
  {f: 'Warum hat der T-type kleinere Leitverluste als der NPC?', ok: ['Bei $T_1$ oder $T_4$ ein liegt nur ein Halbleiter im Strompfad, beim NPC immer zwei', 'Leitverluste fast wie beim 2-Punkt-WR, Schaltverluste kleiner, bis 99 % bei 10 kHz, beliebt f\u00fcr PV.'],
    falsch: [['Weil er weniger Schalter hat', 'Beide haben vier aktive Schalter pro Phase.'], ['Weil er nur halbe Spannung schaltet', 'Das betrifft die Schaltverluste.'], ['Weil er MOSFETs braucht', 'Beide gehen mit IGBTs.']],
    h: 'Wie viele Bauteile f\u00fchren den Strom in $+\\frac{V_{dc}}{2}$?', z: 'Einer statt zwei.'},
  {f: 'Was ist Zwischenkreisbalancierung beim NPC und T-type?', ok: ['Im Zustand 0 fliesst der Phasenstrom \u00fcber den Mittelpunkt, die Kondensatorspannungen verschieben sich und m\u00fcssen aktiv geregelt werden', 'Typisch mit einem gleichen DC-Offset auf allen drei Referenzsignalen.'],
    falsch: [['Das Laden des Flying Capacitors', 'Das ist ein Thema des FC-Konverters.'], ['Gleiche Verluste in allen Schaltern', 'Es geht um die Spannungsaufteilung.'], ['Der Ausgleich der drei Phasenstr\u00f6me', 'Es geht um die zwei DC-Kondensatoren.']],
    h: 'Zwei Kondensatoren in Serie, Mittelpunkt belastet.', z: 'Mittelpunktspotential driftet.'},
  {f: 'Was ist Natural Balancing beim Flying Capacitor Konverter?', ok: ['Bei nicht zu grosser Ausgangsimpedanz strebt die FC-Spannung von selbst gegen $\\frac{V_{dc}}{2}$', 'Alternativ Active Balancing, etwa mit DC-Offset in $m(t)$.'],
    falsch: [['Die Kondensatorspannung bleibt immer exakt fest', 'Sie muss balanciert werden.'], ['Ein Regler stellt die Spannung', 'Das w\u00e4re Active Balancing.'], ['Die Zwischenkreish\u00e4lften gleichen sich aus', 'Der FC hat keine Mittelpunktsbelastung durch 3. Harmonische.']],
    h: 'Folie 13.', z: 'Ohne Regelung.'},
  {f: 'Warum verdoppelt der 3L-FC die Pulsfrequenz am Ausgang?', ok: ['Phase-Shifted-Carrier: Zwei um 180\u00b0 versetzte Tr\u00e4ger, jeder Schalter schaltet mit $f_{sw}$, der Ausgang wechselt aber doppelt so oft', 'Ausgangsfilter kleiner, Knickfrequenz h\u00f6her.'],
    falsch: [['Weil die Schalter doppelt so schnell schalten', 'Sie schalten mit derselben Frequenz.'], ['Wegen des Kondensators, der schwingt', 'Es ist die Modulation.'], ['Gar nicht, das ist beim NPC so', 'Beim NPC ist Puls- gleich Schaltfrequenz.']],
    h: 'Zwei Tr\u00e4ger, um eine halbe Periode versetzt.', z: T`$f_{puls} = (N - 1)f_{schalt}$.`},
  {f: 'Wodurch fliesst beim 3L-FC Strom durch den Flying Capacitor?', ok: ['Nur in den beiden Nullzust\u00e4nden (1,0,1,0) und (0,1,0,1). Sie drehen den Strom um und werden abwechselnd geschaltet, damit der Mittelwert null ist', 'Folie 12.'],
    falsch: [['Immer', 'In den Zust\u00e4nden \u00b1$\\frac{V_{dc}}{2}$ ist er umgangen.'], ['Nur in $+\\frac{V_{dc}}{2}$', 'Dann leiten $T_1$, $T_2$ direkt.'], ['Nie', 'Sonst br\u00e4uchte man ihn nicht.']],
    h: 'Schaltzust\u00e4nde, in denen der FC im Pfad liegt.', z: 'Nullvektoren.'}
];
GEN.m_begriff = () => ausListe('ml', ML);

RF.thy = [
  [T`Beim B2-Gleichrichter gilt $U_{di0} = 0.9\,U_1$.`, true, '$\\frac{2\\sqrt2}{\\pi}$.'],
  [T`Beim B6-Gleichrichter gilt $U_{di0} = 1.35\,U_{UV}$ mit der verketteten Spannung.`, true, '$\\frac{3\\sqrt2}{\\pi}$.'],
  [T`F\u00fcr $\alpha > 90^\circ$ wird $I_d$ negativ.`, false, '$I_d$ bleibt positiv, $U_d$ wird negativ: Wechselrichterbetrieb.'],
  ['Bei der B6 leiten zu jedem Zeitpunkt zwei Thyristoren.', true, 'Einer oben, einer unten.'],
  [T`Der Grundschwingungs-Leistungsfaktor ist $\cos\alpha$.`, true, 'Der Strom ist um $\\alpha$ verschoben.'],
  ['Die Kommutierung erh\u00f6ht die Ausgangsspannung.', false, 'Sie senkt sie um $4fL_kI_d$ (B2) oder $6fL_kI_d$ (B6).'],
  [T`Der Leistungsfaktor der B6 ist $\lambda = \frac3\pi\cos\alpha$.`, true, 'Folie 15.']
];
RF.wr2 = [
  [T`$M = \frac{\hat u_{ph}}{V_{dc}/2}$.`, true, 'Folie 7.'],
  ['Mit 3. Harmonischer l\u00e4sst sich M bis 1.15 steigern.', true, '$\\frac{2}{\\sqrt3}$.'],
  ['Die 3. Harmonische erzeugt in einer Last mit schwebendem Sternpunkt einen Strom.', false, 'Sie ist Gleichtakt und hebt sich auf.'],
  ['Ein 2-Punkt-WR erreicht leicht 99.5 % Wirkungsgrad.', false, 'Kaum \u00fcber 98.5 %.'],
  ['Die beiden Schalter einer Phase werden komplement\u00e4r angesteuert.', true, '$S_{T2} = !S_{T1}$.'],
  ['Der 2-Punkt-WR braucht einen grossen Ausgangsfilter.', true, 'Nur zwei Spannungsniveaus.']
];
RF.wrv = [
  ['Die Leitverluste h\u00e4ngen von der Schaltfrequenz ab.', false, 'Nur von Strom, $M$ und $\\cos\\varphi$.'],
  [T`$I_{T,avg} = \hat i\left(\frac{1}{2\pi} + \frac M8\cos\varphi\right)$.`, true, 'Folie 10.'],
  [T`Die Schaltverluste mitteln sich mit dem Faktor $\frac1\pi$.`, true, 'Halbwelle mit Sinusstrom.'],
  ['Ein SiC-MOSFET hat eine Schwellspannung wie der IGBT.', false, 'Lineare Kennlinie, $V_{f0} = 0$.'],
  ['SiC-Dioden haben kein Reverse Recovery.', true, 'Folie 12.'],
  [T`Beim SiC-MOSFET sind die Leitverluste $r_{DS}\left(\frac{\hat i}{2}\right)^2$ pro Schalter.`, true, 'Unabh\u00e4ngig von $M$ und $\\varphi$.']
];
RF.therm = [
  ['Der thermische Widerstand einer Folie ist $\\frac{d}{\\lambda A}$.', true, 'Folie 12.'],
  [T`$R_{th,h-a} = \frac{1}{CSPI\cdot V_h}$.`, true, 'Volumen in dm\u00b3.'],
  ['Durch den K\u00fchlk\u00f6rper fliesst nur die W\u00e4rme eines Moduls.', false, 'Die Summe aller Module.'],
  ['W\u00e4rmeleitpaste soll thermisch gut und elektrisch schlecht leiten.', true, 'Beispiel Gap Pad mit 3 W/(m K).'],
  ['Das Foster-Modell ist physikalisch korrekt.', false, 'Das Cauer-Modell ist es, Foster sind Datenblattparameter.'],
  ['Ohne thermische Kapazit\u00e4ten erh\u00e4lt man die mittleren Temperaturen.', true, 'Folie 10.']
];
RF.ml = [
  ['Im 3L-NPC sperrt jeder Schalter nur die halbe Zwischenkreisspannung.', true, 'Dank der Klemmdioden.'],
  ['Im T-type sperren alle Schalter nur die halbe Zwischenkreisspannung.', false, '$T_1$ und $T_4$ sperren $V_{dc}$.'],
  ['Der 3L-NPC hat h\u00f6here Leitverluste als der 2-Punkt-WR.', true, 'Immer zwei Halbleiter in Serie.'],
  ['Beim 3L-FC ist die Pulsfrequenz am Ausgang doppelt so hoch wie die Schaltfrequenz.', true, 'Phase-Shifted Carrier.'],
  ['Ein 5-Level-FC braucht 3 Flying Capacitors und 8 Schalter.', true, '$N - 2$ und $2(N - 1)$.'],
  ['Der Flying Capacitor ist auf die volle Zwischenkreisspannung geladen.', false, 'Auf $\\frac{V_{dc}}{2}$.'],
  ['NPC und T-type werden gleich moduliert.', true, 'Zwei Tr\u00e4ger, 0 bis 1 und 0 bis \u22121.']
];
for (const th of ['thy', 'wr2', 'wrv', 'therm', 'ml']) GEN['rf_' + th] = () => rf(th);

GEN.k_b6 = () => {
  const uuv = 400, a = pick([20, 30, 40, 50]), r = pick([2, 5, 10]);
  return kette('thy', 'B6-Thyristorgleichrichter', T`B6-Thyristorgleichrichter am $400\,\mathrm V$-Netz, $50\,\mathrm{Hz}$, $\alpha = ${fG(a)}$, Last $R = ${fR(r)}$ mit grosser Gl\u00e4ttungsdrossel.`,
    [B.b6({uuv, a}), B.b6p({uuv, a, r}), B.komm({art: 'B6', u: uuv, a, f: 50, lk: pick([0.5, 1]) * 1e-3, id: r6(K6 * uuv * Math.cos(a * PI / 180) / r)})]);
};
GEN.k_wr = () => {
  const vdc = pick([700, 750, 800]), uh = pick([250, 300, 325]), ih = pick([17, 20, 30]), phid = pick([20, 30]), m = uh / (vdc / 2);
  const z = wrlZufall();
  return kette('wrv', 'Wirkungsgrad eines 2-Punkt-WR', T`3-phasiger 2-Punkt-WR, $V_{dc} = ${fV(vdc)}$, $\hat u_{ph} = ${fV(uh)}$, $\hat i_{ph} = ${fA(ih)}$, $\varphi = ${fG(phid)}$.`,
    [B.wrleist({vdc, uh, ih, phi: r6(phid * PI / 180)}), B.wristr({ih, m: r6(m), phid}), B.wrleit(Object.assign(z, {ih, m: r6(m), phid})),
      B.wrsw({vdc, fsw: pick([10e3, 16e3]), ih, eon: 2.5e-3, eoff: 3e-3, erec: 1.5e-3, i0: 25, v0: 600})]);
};
GEN.k_therm = () => {
  const [a, b] = pick(MODULE), pmod = pick([60, 80, 100]), p = r6(pmod * 0.35), d = pick([0.1, 0.2]), lam = pick([1, 3]);
  const rch = +(d * 1e-3 / (lam * a * b * 1e-6)).toPrecision(2), cspi = pick([3, 5, 20]), l = 250, bb = 110, h = 50, rha = +(1 / (cspi * l * bb * h * 1e-6)).toPrecision(2);
  return kette('therm', 'K\u00fchlung eines Umrichters', T`Vier Module (Grundfl\u00e4che $${fZ(a)}\,\mathrm{mm}\times${fZ(b)}\,\mathrm{mm}$) auf einem K\u00fchlk\u00f6rper $250\times110\times50\,\mathrm{mm}$, Umgebung $40\,^\circ\mathrm C$.`,
    [B.folie({d, lam, a, b}), B.cspi({cspi, l, b: bb, h}), setFrage(B.tj({ta: 40, rha, pges: 4 * pmod, rch, pmod, rjc: 0.3, p}), T`Mit gerundet $R_{th,c-h} = ${Q(rch, 'K/W')}$ und $R_{th,h-a} = ${Q(rha, 'K/W')}$: Jedes Modul verliert $${fW(pmod)}$, ein IGBT davon $${fW(p)}$ ($R_{th,j-c} = 0.3\,\mathrm{K/W}$). Temperaturen?`)]);
};
GEN.k_ml = () => kette('ml', 'Multilevel-Topologien', T`Vergleich von 3L-NPC, T-type und Flying Capacitor.`, [GEN.m_tab(), B.mfc({n: pick([3, 5]), vdc: 800, fs: 20e3}), GEN.m_begriff()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
