// Zufallsaufgaben fuer den SWW-Trainer (Schwingungen und Wellen, Skripte: Schwingungen 5.1, Wellen 4.19). Bezeichnungen nach Skript.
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
  uF: T`\mu\mathrm{F}`, degC: T`^\circ\mathrm{C}`, '%': T`\%`, deg: T`^\circ`, cm2: T`\mathrm{cm^2}`, mm2: T`\mathrm{mm^2}`, A2: T`\mathrm{A^2}`,
  nF: T`\mathrm{nF}`, mH: T`\mathrm{mH}`, uPa: T`\mu\mathrm{Pa}`, um: T`\mu\mathrm{m}`, 'W/m2': T`\mathrm{W/m^2}`, 'J/m3': T`\mathrm{J/m^3}`,
  'kg/m3': T`\mathrm{kg/m^3}`, 'Ns/m3': T`\mathrm{Ns/m^3}`, '1/s': T`\mathrm{s^{-1}}`, '1/m': T`\mathrm{m^{-1}}`, 'kg/s': T`\mathrm{kg/s}`, rad: T`\mathrm{rad}`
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

// Option mit Wert in SI-Einheiten, angezeigt geteilt durch fak in der Einheit u
const O = (u, fak = 1, sig = 3) => (w, warum) => ({text: M(Q(w / fak, u, sig)), wert: w, warum});
const OZ = (sig = 3) => (w, warum) => ({text: M(zahl(w, sig)), wert: w, warum});
const G = 9.81;
const fZ = x => zahl(x);
const f4 = x => zahl(x, 4);
const grad = x => x * 180 / PI;

// ---------- Schwingungen Kap. 2 und 3: harmonische Schwingung, Federpendel ----------
B.homega = ({m, k}) => {
  const w0 = Math.sqrt(k / m), f0 = w0 / (2 * PI), o = O('Hz');
  return sc('harm', {
    frage: T`Ein Federpendel hat die Masse $m = ${Q(m * 1000, 'g')}$ und die Federkonstante $k = ${Q(k, 'N/m')}$. Mit welcher Frequenz $f_0$ schwingt es ohne D\u00e4mpfung?`,
    ok: o(f0, T`$\omega_0 = \sqrt{k/m}$, dann durch $2\pi$.`),
    falsch: [o(w0, T`Das ist $\omega_0$ in $\mathrm{s^{-1}}$, nicht $f_0$ in Hz.`), o(Math.sqrt(m / k) / (2 * PI), T`$m$ und $k$ vertauscht.`),
      o(k / m / (2 * PI), 'Wurzel vergessen.'), o(2 * PI * w0, T`Mit $2\pi$ multipliziert statt geteilt.`)],
    hinweis: T`DG $m\ddot x = -kx$ ergibt $\omega_0 = \sqrt{\frac km}$, Skript Schwingungen S. 9.`,
    zw: T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = \sqrt{\frac{k}{m}} = \sqrt{\frac{${fZ(k)}}{${fZ(m)}}} = ${f4(w0)}\,\mathrm{s^{-1}}$.`, T`$f_0 = \frac{\omega_0}{2\pi} = ${f4(f0)}\,\mathrm{Hz}$, $T = ${f4(1 / f0)}\,\mathrm s$.`],
    chk: {orakel: 'f_feder', m, k}, min: 1});
};
GEN.h_omega = () => B.homega({m: pick([0.1, 0.2, 0.35, 0.42, 0.5, 1, 2]), k: pick([8, 10, 15, 20, 50, 100])});

B.hamp = ({m, k, x0, v0}) => {
  const w = Math.sqrt(k / m), A = Math.hypot(x0, v0 / w), o = O('cm', 0.01);
  return sc('harm', {
    frage: T`Federpendel mit $m = ${Q(m * 1000, 'g')}$, $k = ${Q(k, 'N/m')}$. Bei $t = 0$ ist $x_0 = ${Q(x0 * 100, 'cm')}$ und $v_0 = ${Q(v0, 'm/s')}$. Wie gross ist die Amplitude $A$?`,
    ok: o(A, T`$A = \sqrt{x_0^2 + (v_0/\omega_0)^2}$, beide Anfangswerte z\u00e4hlen.`),
    falsch: [o(Math.abs(x0) + Math.abs(v0) / w, 'Die Anteile linear addiert statt geometrisch.'), o(Math.hypot(x0, v0), T`$v_0$ nicht durch $\omega_0$ geteilt, Einheiten passen nicht.`),
      o(Math.hypot(x0, v0 * w), T`Mit $\omega_0$ multipliziert statt geteilt.`), o(Math.abs(x0), 'Nur die Anfangsauslenkung, die Anfangsgeschwindigkeit vergessen.')],
    hinweis: T`$x(t) = x_0\cos(\omega_0t) + \frac{v_0}{\omega_0}\sin(\omega_0t)$ ist eine Schwingung mit Amplitude $\sqrt{x_0^2 + (v_0/\omega_0)^2}$, Skript Schwingungen S. 11.`,
    zw: T`$\omega_0 = ${f4(w)}\,\mathrm{s^{-1}}$, $v_0/\omega_0 = ${Q(v0 / w * 100, 'cm')}$`,
    weg: [T`$\omega_0 = \sqrt{k/m} = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$A = \sqrt{x_0^2 + (v_0/\omega_0)^2} = \sqrt{${fZ(x0 * 100)}^2 + ${f4(v0 / w * 100)}^2}\,\mathrm{cm} = ${Q(A * 100, 'cm')}$.`],
    chk: {orakel: 'amp_feder', m, k, x0, v0}, min: 2});
};
GEN.h_amp = () => { const x0 = pick([0.05, 0.1, 0.2, -0.1]), v0 = pick([0.5, 1, -0.8, 2]); return B.hamp({m: pick([0.1, 0.2, 0.5]), k: pick([10, 15, 20, 40]), x0, v0}); };

B.hvmax = ({A, f, art}) => {
  const w = 2 * PI * f, v = A * w, a = A * w * w;
  if (art === 'v') {
    const o = O('m/s');
    return sc('harm', {
      frage: T`Eine harmonische Schwingung hat die Amplitude $A = ${Q(A * 100, 'cm')}$ und die Frequenz $f = ${Q(f, 'Hz')}$. Wie gross ist die maximale Geschwindigkeit $\hat v$?`,
      ok: o(v, T`$\hat v = A\omega$ beim Durchgang durch die Ruhelage.`),
      falsch: [o(A * f, T`Mit $f$ statt $\omega = 2\pi f$ gerechnet.`), o(a, T`Das ist die maximale Beschleunigung $A\omega^2$ in $\mathrm{m/s^2}$.`), o(A / w, T`Durch $\omega$ geteilt.`), o(v / Math.SQRT2, 'Das ist der Effektivwert der Geschwindigkeit.')],
      hinweis: T`$x = A\cos(\omega t - \delta)$, $\dot x = -A\omega\sin(\omega t - \delta)$, Skript Schwingungen S. 13.`,
      zw: T`$\omega = 2\pi f = ${f4(w)}\,\mathrm{s^{-1}}$`,
      weg: [T`$\omega = 2\pi\cdot${fZ(f)} = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$\hat v = A\omega = ${fZ(A)}\cdot${f4(w)} = ${Q(v, 'm/s')}$.`],
      chk: {orakel: 'vmax', A, f}, min: 1});
  }
  const o = O('m/s^2');
  return sc('harm', {
    frage: T`Eine harmonische Schwingung hat die Amplitude $A = ${Q(A * 100, 'cm')}$ und die Frequenz $f = ${Q(f, 'Hz')}$. Wie gross ist die maximale Beschleunigung $\hat a$?`,
    ok: o(a, T`$\hat a = A\omega^2$ in den Umkehrpunkten.`),
    falsch: [o(v, T`Das ist $\hat v = A\omega$.`), o(A * f * f, T`Mit $f$ statt $\omega$ gerechnet.`), o(A * w * w * w, T`$\omega^3$ statt $\omega^2$.`), o(a / 2, T`Faktor $\frac12$ wie in der Energie, geh\u00f6rt hier nicht hin.`)],
    hinweis: T`$\ddot x = -\omega^2x$, also $\hat a = \omega^2A$, Skript Schwingungen S. 13.`,
    zw: T`$\omega = ${f4(w)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega = 2\pi f = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$\hat a = A\omega^2 = ${Q(a, 'm/s^2')}$.`],
    chk: {orakel: 'amax', A, f}, min: 1});
};
GEN.h_vmax = () => B.hvmax({A: pick([0.02, 0.05, 0.1, 0.3]), f: pick([0.5, 0.85, 1.2, 2, 5]), art: pick(['v', 'a'])});

const HARM = [
  {f: T`Was beschreibt die Kreisfrequenz $\omega_0$ eines Federpendels?`, ok: [T`$\omega_0 = 2\pi f_0$, bestimmt durch $k$ und $m$ allein`, 'Eigenschaft des Systems, unabh\u00e4ngig von der Amplitude.'],
    falsch: [['Die Geschwindigkeit der Masse beim Nulldurchgang', T`Das ist $\hat v = A\omega_0$.`], ['Die Anzahl Schwingungen pro Sekunde', T`Das ist $f_0$, nicht $\omega_0$.`], ['Sie h\u00e4ngt von der Anfangsauslenkung ab', 'Beim harmonischen Oszillator nicht (Isochronie).']],
    h: 'Skript Schwingungen S. 9 bis 11.', z: T`$\omega_0 = \sqrt{k/m}$`},
  {f: 'Was ist das Kennzeichen einer harmonischen Schwingung?', ok: ['Die R\u00fcckstellkraft ist proportional zur Auslenkung', T`$F = -kx$ f\u00fchrt auf $\ddot x + \omega_0^2x = 0$ und eine Sinusl\u00f6sung.`],
    falsch: [['Die Amplitude nimmt exponentiell ab', 'Das ist die ged\u00e4mpfte Schwingung.'], ['Die Periodendauer h\u00e4ngt von der Amplitude ab', 'Gerade nicht, das gilt erst beim Fadenpendel mit grossem Winkel.'], ['Die Kraft ist konstant', 'Dann gibt es keine Schwingung, sondern eine gleichm\u00e4ssig beschleunigte Bewegung.']],
    h: 'Skript Schwingungen Kap. 3.1 bis 3.4.', z: T`$F = -kx$`},
  {f: 'Wie stehen Auslenkung, Geschwindigkeit und Beschleunigung einer harmonischen Schwingung zueinander?', ok: [T`$v$ eilt $x$ um $90^\circ$ voraus, $a$ ist gegenphasig zu $x$`, T`$\dot x = -A\omega\sin = A\omega\cos(\ldots + 90^\circ)$, $\ddot x = -\omega^2 x$.`],
    falsch: [['Alle drei sind in Phase', 'Dann w\u00e4re die Geschwindigkeit im Umkehrpunkt maximal.'], [T`$v$ und $a$ sind gegenphasig`, T`Zwischen $v$ und $a$ liegen $90^\circ$.`], [T`$a$ eilt $x$ um $90^\circ$ voraus`, T`Es sind $180^\circ$.`]],
    h: 'Skript Schwingungen S. 13 bis 14, Zeigerdiagramm.', z: T`$\ddot x = -\omega^2x$`}
];
GEN.h_begriff = () => ausListe('harm', HARM);

// ---------- Schwingungen Kap. 4: Pendel ----------
B.pfaden = ({f}) => {
  const w = 2 * PI * f, l = G / (w * w), o = O('cm', 0.01);
  return sc('pendel', {
    frage: T`Wie lang muss ein Fadenpendel (kleine Auslenkung) sein, damit es mit $f = ${Q(f, 'Hz')}$ schwingt? $g = 9.81\,\mathrm{m/s^2}$.`,
    ok: o(l, T`$\omega_0 = \sqrt{g/\ell}$, also $\ell = g/\omega_0^2$.`),
    falsch: [o(G / (f * f), T`Mit $f$ statt $\omega$ gerechnet.`), o(G / w, 'Nicht quadriert.'), o(Math.sqrt(G) / w, T`$\sqrt g$ statt $g$.`), o(l * 4, T`Mit $\omega = \pi f$ gerechnet.`)],
    hinweis: T`F\u00fcr kleine Winkel $\sin\varphi \approx \varphi$: $\ddot\varphi + \frac g\ell\varphi = 0$, Skript Schwingungen S. 31.`,
    zw: T`$\omega_0 = ${f4(w)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = 2\pi f = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$\ell = \frac{g}{\omega_0^2} = \frac{9.81}{${f4(w)}^2} = ${Q(l * 100, 'cm')}$.`],
    chk: {orakel: 'l_faden', f}, min: 1});
};
GEN.p_faden = () => B.pfaden({f: pick([0.3, 0.5, 0.7, 0.85, 1, 1.5, 2])});

B.pstab = ({L}) => {
  const T0 = 2 * PI * Math.sqrt(2 * L / (3 * G)), o = O('s');
  return sc('pendel', {
    frage: T`Ein d\u00fcnner homogener Stab der L\u00e4nge $L = ${Q(L * 100, 'cm')}$ ist an einem Ende aufgeh\u00e4ngt (physisches Pendel). Wie gross ist die Periodendauer f\u00fcr kleine Auslenkungen?`,
    ok: o(T0, T`$T = 2\pi\sqrt{\frac{J}{mgd}}$ mit $J = \frac13mL^2$, $d = \frac L2$.`),
    falsch: [o(2 * PI * Math.sqrt(L / G), 'Wie ein Fadenpendel der L\u00e4nge L gerechnet, die Masse ist aber verteilt.'), o(2 * PI * Math.sqrt(L / (2 * G)), T`Mathematisches Pendel mit $\ell = L/2$, Tr\u00e4gheitsmoment untersch\u00e4tzt.`),
      o(2 * PI * Math.sqrt(L / (6 * G)), T`$J = \frac1{12}mL^2$ um den Schwerpunkt ohne Steiner.`), o(Math.sqrt(2 * L / (3 * G)), T`$2\pi$ vergessen.`)],
    hinweis: T`$J\ddot\varphi = -mgd\sin\varphi$, Tr\u00e4gheitsmoment um die Achse am Ende: $J = \frac13mL^2$, Skript Schwingungen S. 33.`,
    zw: T`$\frac{J}{md} = \frac{2L}{3}$`,
    weg: [T`$J = \frac13mL^2$, $d = \frac L2$, also $\frac{J}{mgd} = \frac{2L}{3g}$.`, T`$T = 2\pi\sqrt{\frac{2\cdot${fZ(L)}}{3\cdot9.81}} = ${Q(T0, 's')}$.`],
    chk: {orakel: 't_stab', L}, min: 2});
};
GEN.p_stab = () => B.pstab({L: pick([0.3, 0.5, 0.8, 1, 1.2, 1.5])});

const PEND = [
  {f: 'Warum ist das Fadenpendel nur n\u00e4herungsweise harmonisch?', ok: [T`Die R\u00fcckstellkraft ist $mg\sin\varphi$, erst f\u00fcr kleine Winkel proportional zu $\varphi$`, T`$\sin\varphi \approx \varphi$ gilt bis etwa $10^\circ$ sehr gut.`],
    falsch: [['Wegen der Luftreibung', 'Reibung macht die Schwingung ged\u00e4mpft, nicht anharmonisch.'], ['Weil die Masse des Fadens fehlt', 'Das \u00e4ndert die Frequenz, nicht die Form.'], [T`Weil $g$ mit der H\u00f6he variiert`, 'Vernachl\u00e4ssigbar.']],
    h: 'Skript Schwingungen S. 31 bis 32.', z: T`$\sin\varphi \approx \varphi$`},
  {f: 'Wovon h\u00e4ngt die Periodendauer eines Fadenpendels f\u00fcr kleine Auslenkungen ab?', ok: [T`Nur von $\ell$ und $g$`, T`$T = 2\pi\sqrt{\ell/g}$, die Masse k\u00fcrzt sich.`],
    falsch: [['Von der Masse und der L\u00e4nge', 'Die Masse k\u00fcrzt sich heraus.'], ['Von der Amplitude', 'Nur bei grossen Winkeln.'], [T`Von $\ell$, $g$ und der Anfangsgeschwindigkeit`, 'Die Anfangswerte bestimmen Amplitude und Phase.']],
    h: 'Skript Schwingungen S. 31.', z: T`$T = 2\pi\sqrt{\ell/g}$`}
];
GEN.p_begriff = () => ausListe('pendel', PEND);

// ---------- Schwingungen Kap. 3.6 und 3.8: Energie, LC-Kreis, Analogie ----------
B.lc = ({L, C, U0}) => {
  const w = 1 / Math.sqrt(L * C), I = U0 * Math.sqrt(C / L), o = O('A');
  return sc('lc', {
    frage: T`Ein LC-Kreis mit $L = ${Q(L * 1e3, 'mH')}$ und $C = ${Q(C * 1e6, 'uF')}$ wird bei $t = 0$ mit $U_0 = ${Q(U0, 'V')}$ am Kondensator und $I = 0$ gestartet. Wie gross ist der Scheitelwert $\hat I$ des Stroms?`,
    ok: o(I, T`Energie: $\frac12CU_0^2 = \frac12L\hat I^2$, also $\hat I = U_0\sqrt{C/L} = q_0\omega_0$.`),
    falsch: [o(U0 * Math.sqrt(L / C), T`$L$ und $C$ vertauscht, Einheit stimmt dann nicht mehr.`), o(U0 * C, T`Das ist die Ladung $q_0$ in C.`), o(I / Math.SQRT2, 'Das ist der Effektivwert.'), o(U0 * w * C * w, T`Einmal zu viel mit $\omega_0$ multipliziert.`)],
    hinweis: T`Analog zum Federpendel: $q \leftrightarrow x$, $I \leftrightarrow v$, $\hat I = \omega_0q_0$, Skript Schwingungen S. 19 bis 22.`,
    zw: T`$q_0 = CU_0 = ${Q(C * U0 * 1e3, 'mC')}$, $\omega_0 = ${f4(w)}\,\mathrm{s^{-1}}$`,
    weg: [T`$q_0 = CU_0 = ${Q(C * U0 * 1e3, 'mC')}$, $\omega_0 = \frac{1}{\sqrt{LC}} = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$\hat I = \omega_0q_0 = ${Q(I, 'A')}$.`],
    chk: {orakel: 'i_lc', L, C, U0}, min: 2});
};
GEN.e_lc = () => B.lc({L: pick([0.01, 0.05, 0.1, 0.0579]), C: pick([1e-6, 10e-6, 47e-6, 124e-6]), U0: pick([5, 10, 12, 50])});

B.energie = ({m, k, A}) => {
  const E = 0.5 * k * A * A, v = A * Math.sqrt(k / m), o = O('m/s');
  return sc('lc', {
    frage: T`Ein Federpendel ($m = ${Q(m * 1000, 'g')}$, $k = ${Q(k, 'N/m')}$) schwingt unged\u00e4mpft mit $A = ${Q(A * 100, 'cm')}$. Wie schnell ist die Masse beim Durchgang durch die Ruhelage?`,
    ok: o(v, T`$\frac12kA^2 = \frac12m\hat v^2$: die ganze Energie ist dort kinetisch.`),
    falsch: [o(Math.sqrt(k * A / m), T`Mit $kA$ statt $\frac12kA^2$ als Energie.`), o(k * A * A / m, 'Wurzel vergessen.'), o(v / Math.SQRT2, T`Halbe Energie als kinetisch angenommen.`), o(A * k / m, T`$A\omega_0^2$, das ist die Beschleunigung.`)],
    hinweis: T`Energieerhaltung $E = \frac12kx^2 + \frac12mv^2 = \frac12kA^2$, Skript Schwingungen S. 15.`,
    zw: T`$E = \frac12kA^2 = ${Q(E, 'J')}$`,
    weg: [T`$E = \frac12kA^2 = ${f4(E)}\,\mathrm J$.`, T`$\hat v = \sqrt{2E/m} = ${Q(v, 'm/s')}$.`],
    chk: {orakel: 'v_energie', m, k, A}, min: 1});
};
GEN.e_energie = () => B.energie({m: pick([0.1, 0.2, 0.5, 1]), k: pick([10, 15, 25, 100]), A: pick([0.05, 0.1, 0.2, 0.3])});

B.analog = ({L, C, m}) => {
  const k = m / (L * C), o = O('N/m');
  return sc('lc', {
    frage: T`Ein Federpendel mit $m = ${Q(m * 1000, 'g')}$ soll mit derselben Frequenz schwingen wie ein LC-Kreis mit $L = ${Q(L * 1e3, 'mH')}$ und $C = ${Q(C * 1e6, 'uF')}$. Welche Federkonstante braucht es?`,
    ok: o(k, T`$\frac km = \frac{1}{LC}$.`),
    falsch: [o(m * L / C, T`$\frac km = \frac LC$, falsch zugeordnet.`), o(1 / (L * C), 'Masse vergessen.'), o(m / Math.sqrt(L * C), 'Nicht quadriert.'), o(k / (4 * PI * PI), T`Durch $4\pi^2$ geteilt, $\omega$ und $f$ verwechselt.`)],
    hinweis: T`Analogie $m \leftrightarrow L$, $k \leftrightarrow \frac1C$, Skript Schwingungen S. 21 (Formative Pr\u00fcfung 2026, Aufgabe 1c).`,
    zw: T`$\omega_0^2 = \frac{1}{LC} = ${zahl(1 / (L * C), 4)}\,\mathrm{s^{-2}}$`,
    weg: [T`$\omega_0^2 = \frac{1}{LC} = ${zahl(1 / (L * C), 4)}\,\mathrm{s^{-2}}$.`, T`$k = m\omega_0^2 = ${Q(k, 'N/m')}$.`],
    chk: {orakel: 'k_analog', L, C, m}, min: 1});
};
GEN.e_analog = () => B.analog({L: pick([0.0579, 0.1, 0.5]), C: pick([124e-6, 10e-6, 47e-6]), m: pick([0.012, 0.05, 0.2])});

const LCB = [
  {f: T`Welche Gr\u00f6sse des LC-Kreises entspricht der Federkonstanten $k$?`, ok: [T`$1/C$`, T`$\frac{q}{C}$ entspricht $kx$: Energie $\frac{q^2}{2C} \leftrightarrow \frac12kx^2$.`],
    falsch: [[T`$C$`, 'Umgekehrt: grosse Kapazit\u00e4t ist eine weiche Feder.'], [T`$L$`, T`$L$ entspricht der Masse (Tr\u00e4gheit).`], [T`$R$`, T`$R$ entspricht der D\u00e4mpfungskonstanten $b$.`]],
    h: 'Skript Schwingungen S. 21, Vergleich Federpendel und LC-Kreis.', z: T`$\frac{q^2}{2C} \leftrightarrow \frac12kx^2$`},
  {f: 'Wo steckt die Energie eines unged\u00e4mpften LC-Kreises, wenn der Strom maximal ist?', ok: ['Ganz im Magnetfeld der Spule', T`Dann ist $q = 0$ und $W_m = \frac12L\hat I^2 = E$.`],
    falsch: [['Ganz im Kondensator', T`Dort ist sie bei $I = 0$.`], ['Je zur H\u00e4lfte in Spule und Kondensator', T`Das gilt bei $\lvert q\rvert = q_0/\sqrt2$.`], ['Sie ist in W\u00e4rme umgewandelt', 'Ohne Widerstand gibt es keine Verluste.']],
    h: 'Skript Schwingungen S. 19 bis 20.', z: T`$E = \frac{q^2}{2C} + \frac12LI^2$`},
  {f: 'Mit welcher Frequenz schwingt die Energie im Kondensator, wenn die Ladung mit f schwingt?', ok: [T`Mit $2f$`, T`$\cos^2(\omega t) = \frac12(1 + \cos 2\omega t)$.`],
    falsch: [[T`Mit $f$`, 'Die Energie ist quadratisch und wird pro Periode zweimal maximal.'], [T`Mit $f/2$`, 'Umgekehrt.'], ['Gar nicht, sie ist konstant', 'Konstant ist nur die Summe aus beiden Energien.']],
    h: 'FS 2022 Pr\u00fcfung 1, Aufgabe 1: aus dem Energieverlauf die Stromfrequenz lesen.', z: T`$W_e = \frac{q_0^2}{2C}\cos^2(\omega t)$`}
];
GEN.e_begriff = () => ausListe('lc', LCB);

// ---------- Schwingungen Kap. 3.9: komplexe Schreibweise, Addition gleicher Frequenz ----------
B.zeiger = ({A1, d1, A2, d2, art}) => {
  // x_i = A_i cos(wt - d_i)
  const re = A1 * Math.cos(d1) + A2 * Math.cos(d2), im = A1 * Math.sin(d1) + A2 * Math.sin(d2);
  const A = Math.hypot(re, im), d = Math.atan2(im, re);
  const ang = x => T`${zahl(grad(x), 3)}^\circ`;
  const frage = T`Zwei Schwingungen gleicher Frequenz: $x_1 = ${fZ(A1)}\cos(\omega t - ${ang(d1)})$ und $x_2 = ${fZ(A2)}\cos(\omega t - ${ang(d2)})$ (in cm). Gesucht ist $x_1 + x_2 = A\cos(\omega t - \delta)$.`;
  const weg = [T`Zeiger: $A_1e^{i\delta_1} + A_2e^{i\delta_2} = ${f4(re)} + ${f4(im)}\,i$.`, T`$A = \sqrt{${f4(re)}^2 + ${f4(im)}^2} = ${f4(A)}\,\mathrm{cm}$, $\delta = \arg = ${zahl(grad(d), 4)}^\circ$.`];
  if (art === 'A') {
    const o = O('cm', 0.01);
    return sc('zeiger', {frage: frage + ' Wie gross ist $A$?',
      ok: o(A / 100, 'Zeiger vektoriell addieren.'),
      falsch: [o((A1 + A2) / 100, 'Amplituden einfach addiert, gilt nur bei gleicher Phase.'), o(Math.hypot(A1, A2) / 100, T`Pythagoras, gilt nur bei $90^\circ$ Phasendifferenz.`), o(Math.abs(A1 - A2) / 100, 'Gilt nur bei Gegenphase.'),
        o(Math.sqrt(A1 * A1 + A2 * A2 - 2 * A1 * A2 * Math.cos(d2 - d1)) / 100, 'Kosinussatz mit falschem Vorzeichen.')],
      hinweis: T`$A^2 = A_1^2 + A_2^2 + 2A_1A_2\cos(\delta_2 - \delta_1)$, Skript Schwingungen S. 23 bis 26.`,
      zw: T`$\Delta\delta = ${zahl(grad(d2 - d1), 3)}^\circ$`, weg, chk: {orakel: 'zeiger_A', A1, d1, A2, d2}, min: 2});
  }
  const o = (w, warum) => ({text: M(ang(w)), wert: grad(w), warum});
  return sc('zeiger', {frage: frage + T` Wie gross ist $\delta$?`,
    ok: o(d, T`$\tan\delta = \frac{A_1\sin\delta_1 + A_2\sin\delta_2}{A_1\cos\delta_1 + A_2\cos\delta_2}$, Quadrant beachten.`),
    falsch: [o((d1 + d2) / 2, 'Mittelwert der Phasen, gilt nur bei gleichen Amplituden.'), o((A1 * d1 + A2 * d2) / (A1 + A2), 'Gewichteter Mittelwert, keine Zeigeraddition.'), o(Math.atan(im / re) + (re < 0 ? 0 : PI), T`Arctan im falschen Quadranten.`), o(-d, 'Vorzeichen vertauscht.')],
    hinweis: T`Zeiger in die komplexe Ebene, Real- und Imagin\u00e4rteil addieren, Winkel mit atan2. Skript Schwingungen S. 23 bis 26.`,
    zw: T`$\mathrm{Re} = ${f4(re)}$, $\mathrm{Im} = ${f4(im)}$`, weg, chk: {orakel: 'zeiger_d', A1, d1, A2, d2, tol: 0.03}, tol: 0.03, min: 2});
};
GEN.z_add = () => {
  for (;;) {
    const d1 = pick([0, 30, 60, 90]) * PI / 180, d2 = pick([-60, -45, 120, 150, 210]) * PI / 180;
    const A1 = pick([2, 3, 4]), A2 = pick([1, 2, 5]);
    // gegenphasig gleich gross: Summe null, Phase unbestimmt
    if (Math.hypot(A1 * Math.cos(d1) + A2 * Math.cos(d2), A1 * Math.sin(d1) + A2 * Math.sin(d2)) < 0.5) continue;
    return B.zeiger({A1, d1, A2, d2, art: pick(['A', 'd'])});
  }
};

const ZEIG = [
  {f: T`Warum rechnet man Schwingungen gern komplex, $\underline x = \hat x\,e^{i(\omega t - \delta)}$?`, ok: ['Ableiten wird zum Multiplizieren mit i\u03c9, Addition gleicher Frequenz wird Zeigeraddition', T`Die physikalische L\u00f6sung ist der Realteil.`],
    falsch: [['Weil die Auslenkung komplex ist', 'Messbar ist nur der Realteil.'], ['Weil es die D\u00e4mpfung entfernt', 'D\u00e4mpfung steckt im Exponenten.'], ['Weil die Frequenz dann reell wird', 'Sie ist auch reell gerechnet reell.']],
    h: 'Skript Schwingungen S. 23 bis 26.', z: T`$\dot{\underline x} = i\omega\underline x$`},
  {f: 'Wann ergibt die \u00dcberlagerung zweier Schwingungen wieder eine harmonische Schwingung?', ok: ['Wenn beide dieselbe Frequenz haben', 'Dann addieren sich die Zeiger zu einem starren Zeiger.'],
    falsch: [['Immer', 'Bei verschiedenen Frequenzen entstehen Schwebung oder Lissajous-Figuren.'], ['Nur bei gleicher Amplitude', 'Die Amplitude spielt keine Rolle.'], ['Nur bei gleicher Phase', 'Die Phase verschiebt nur das Resultat.']],
    h: 'Skript Schwingungen S. 23 bis 26 und Kap. 8.', z: T`$\omega_1 = \omega_2$`}
];
GEN.z_begriff = () => ausListe('zeiger', ZEIG);

// ---------- Schwingungen Kap. 5: ged\u00e4mpfte Schwingung ----------
B.kappa = ({A0, An, n, T0}) => {
  const ka = Math.log(A0 / An) / (n * T0), o = O('1/s');
  return sc('daempf', {
    frage: T`Ein schwach ged\u00e4mpftes Pendel mit Periodendauer $T = ${Q(T0, 's')}$ startet mit $A_0 = ${Q(A0 * 100, 'cm')}$. Nach $${n}$ Perioden ist die Amplitude noch $${Q(An * 100, 'cm')}$. Wie gross ist die D\u00e4mpfungskonstante $\kappa$?`,
    ok: o(ka, T`$A(t) = A_0e^{-\kappa t}$, also $\kappa = \frac{\ln(A_0/A_n)}{nT}$.`),
    falsch: [o(Math.log10(A0 / An) / (n * T0), T`$\log_{10}$ statt $\ln$.`), o(Math.log(A0 / An) / T0, 'Die Anzahl Perioden vergessen.'), o(2 * ka, T`Mit $e^{-t/\tau}$ und $\tau = 1/(2\kappa)$ verwechselt, Faktor 2 falsch.`), o((A0 - An) / (A0 * n * T0), 'Linear statt exponentiell gerechnet.')],
    hinweis: T`Die Einh\u00fcllende ist $A(0)\,e^{-\kappa t}$ mit $\kappa = \frac{b}{2m}$, Skript Schwingungen S. 38 bis 41.`,
    zw: T`$\ln\frac{A_0}{A_n} = ${f4(Math.log(A0 / An))}$`,
    weg: [T`$\ln\frac{${fZ(A0 * 100)}}{${fZ(An * 100)}} = ${f4(Math.log(A0 / An))}$, Zeit $nT = ${f4(n * T0)}\,\mathrm s$.`, T`$\kappa = ${Q(ka, '1/s', 4)}$, Abklingzeit $\tau = \frac{1}{2\kappa} = ${Q(1 / (2 * ka), 's')}$.`],
    chk: {orakel: 'kappa', A0, An, n, T0}, min: 2});
};
GEN.d_kappa = () => { const A0 = pick([0.3, 0.2, 0.1]), r = pick([0.43, 0.5, 0.25, 0.8]); return B.kappa({A0, An: r6(A0 * r), n: pick([3, 5, 10]), T0: pick([0.5, 1.2, 1.44, 2])}); };

B.domega = ({m, k, b}) => {
  const w0 = Math.sqrt(k / m), ka = b / (2 * m), Om = Math.sqrt(w0 * w0 - ka * ka), d = (Om - w0) / w0;
  const o = (w, warum) => ({text: M(T`${zahl(w * 100, 3)}\,\%`), wert: w, warum});
  return sc('daempf', {
    frage: T`Federpendel $m = ${Q(m * 1000, 'g')}$, $k = ${Q(k, 'N/m')}$, Reibung $F_R = -bv$ mit $b = ${Q(b, 'kg/s')}$. Um wie viel Prozent \u00e4ndert sich die Schwingfrequenz durch die D\u00e4mpfung?`,
    ok: o(d, T`$\Omega = \sqrt{\omega_0^2 - \kappa^2}$, die Frequenz sinkt.`),
    falsch: [o(-ka / w0, T`$\kappa/\omega_0$ als relative \u00c4nderung genommen.`), o(-((ka / w0) ** 2), T`$\kappa^2/\omega_0^2$ ohne Wurzel.`), o(Math.sqrt(w0 * w0 - (b / m) ** 2) / w0 - 1, T`$\kappa = b/m$ statt $b/(2m)$.`), o(-d, 'Vorzeichen: die Frequenz wird kleiner, nicht gr\u00f6sser.')],
    hinweis: T`$\kappa = \frac{b}{2m}$, $\Omega = \sqrt{\omega_0^2 - \kappa^2}$, Skript Schwingungen S. 38.`,
    zw: T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$, $\kappa = ${f4(ka)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = \sqrt{k/m} = ${f4(w0)}\,\mathrm{s^{-1}}$, $\kappa = \frac{b}{2m} = ${f4(ka)}\,\mathrm{s^{-1}}$.`, T`$\Omega = \sqrt{\omega_0^2 - \kappa^2} = ${zahl(Om, 5)}\,\mathrm{s^{-1}}$, \u00c4nderung $${zahl(d * 100, 3)}\,\%$.`],
    chk: {orakel: 'domega', m, k, b}, min: 2});
};
GEN.d_omega = () => { const m = pick([0.1, 0.2, 0.5]), k = pick([10, 15, 40]), w0 = Math.sqrt(k / m); const b = r6(2 * m * w0 * pick([0.1, 0.15, 0.2, 0.3])); return B.domega({m, k, b: +zahl(b, 2)}); };

B.krit = ({art, a1, a2}) => {
  if (art === 'R') {
    const L = a1, C = a2, R = 2 * Math.sqrt(L / C), o = O('Ohm');
    return sc('daempf', {
      frage: T`LCR-Reihenkreis mit $L = ${Q(L * 1e9, 'nH')}$ und $C = ${Q(C * 1e12, 'pF')}$. Ab welchem Widerstand schwingt der Kreis nicht mehr (kritische D\u00e4mpfung)?`,
      ok: o(R, T`$\kappa = \frac{R}{2L} = \omega_0 = \frac{1}{\sqrt{LC}}$ ergibt $R_k = 2\sqrt{L/C}$.`),
      falsch: [o(Math.sqrt(L / C), 'Faktor 2 vergessen, das ist der Kennwiderstand.'), o(2 * Math.sqrt(C / L), T`$L$ und $C$ vertauscht.`), o(4 * Math.sqrt(L / C), T`Mit $\kappa = R/L$ gerechnet.`), o(Math.sqrt(L / C) / 2, T`Durch 2 statt mal 2.`)],
      hinweis: T`Kritisch: $\kappa = \omega_0$. Beim LCR-Kreis ist $\kappa = \frac{R}{2L}$, Skript Schwingungen S. 52 bis 55.`,
      zw: T`$\omega_0 = ${zahl(1 / Math.sqrt(L * C), 4)}\,\mathrm{s^{-1}}$`,
      weg: [T`$\frac{R_k}{2L} = \frac{1}{\sqrt{LC}}$.`, T`$R_k = 2\sqrt{\frac LC} = ${Q(R, 'Ohm')}$. F\u00fcr $R \ge R_k$ ist $Q \le \frac12$.`],
      chk: {orakel: 'r_krit', L, C}, min: 2});
  }
  const k = a1, b = a2, m = b * b / (4 * k), o = O('g', 0.001);
  return sc('daempf', {
    frage: T`Ein Federpendel mit $k = ${Q(k, 'N/m')}$ hat die Reibungskonstante $b = ${Q(b, 'kg/s')}$. Bei welcher Masse ist es kritisch ged\u00e4mpft (kommt am schnellsten zur Ruhe)?`,
    ok: o(m, T`$\frac{b}{2m} = \sqrt{\frac km}$ ergibt $m = \frac{b^2}{4k}$.`),
    falsch: [o(b * b / k, 'Faktor 4 vergessen.'), o(b / (2 * Math.sqrt(k)), 'Falsch quadriert.'), o(4 * k / (b * b), 'Kehrwert.'), o(b * b / (2 * k), T`$\kappa = b/m$ statt $b/(2m)$, Faktor falsch.`)],
    hinweis: T`Kritische D\u00e4mpfung bei $\kappa = \omega_0$, Skript Schwingungen S. 51 (FS 2022 Pr\u00fcfung 1, Aufgabe 3b).`,
    zw: T`$\kappa^2 = \omega_0^2 \Rightarrow \frac{b^2}{4m^2} = \frac km$`,
    weg: [T`$\frac{b^2}{4m^2} = \frac km \Rightarrow m = \frac{b^2}{4k}$.`, T`$m = \frac{${fZ(b)}^2}{4\cdot${fZ(k)}} = ${Q(m * 1000, 'g')}$.`],
    chk: {orakel: 'm_krit', k, b}, min: 1});
};
GEN.d_krit = () => pick([() => B.krit({art: 'R', a1: pick([480e-9, 1e-6, 57.9e-3, 10e-3]), a2: pick([750e-12, 100e-9, 124e-6, 1e-6])}), () => B.krit({art: 'm', a1: pick([8, 15, 50]), a2: pick([0.2, 0.5, 1.2, 2])})])();

const DAEMPF = [
  {f: T`Was bedeutet im Skript die Abklingzeit $\tau$?`, ok: [T`$\tau = \frac{1}{2\kappa} = \frac mb$: nach $\tau$ ist die Energie auf $1/e$ gefallen`, T`Die Amplitude f\u00e4llt mit $e^{-t/(2\tau)}$, die Energie mit $e^{-t/\tau}$.`],
    falsch: [[T`$\tau = \frac1\kappa$: nach $\tau$ ist die Amplitude auf $1/e$`, 'So steht es in vielen B\u00fcchern, im Skript ist \u03c4 aber auf die Energie bezogen.'], ['Die Zeit bis zum Stillstand', 'Exponentiell abklingend kommt es nie ganz zum Stillstand.'], ['Die Periodendauer der ged\u00e4mpften Schwingung', T`Das ist $2\pi/\Omega$.`]],
    h: 'Skript Schwingungen S. 38 bis 41, Gleichung 5.25.', z: T`$A(t) = A_0e^{-t/(2\tau)} = A_0e^{-\kappa t}$`},
  {f: 'Welcher Fall liegt vor, wenn \u03ba gr\u00f6sser als \u03c9\u2080 ist?', ok: ['\u00dcberkritische D\u00e4mpfung: Kriechfall ohne Schwingung', T`Beide Eigenwerte reell und negativ.`],
    falsch: [['Schwache D\u00e4mpfung', T`Die gilt f\u00fcr $\kappa < \omega_0$.`], ['Kritische D\u00e4mpfung', T`Die gilt genau f\u00fcr $\kappa = \omega_0$.`], ['Die Schwingung w\u00e4chst an', 'Dazu br\u00e4uchte es negative D\u00e4mpfung.']],
    h: 'Skript Schwingungen S. 50 bis 51.', z: T`$\kappa^2 - \omega_0^2 > 0$`},
  {f: 'Was ist bei kritischer D\u00e4mpfung besonders?', ok: ['Das System kehrt am schnellsten ohne \u00dcberschwingen in die Ruhelage zur\u00fcck', 'Darum werden Messinstrumente und Stossd\u00e4mpfer nahe daran ausgelegt.'],
    falsch: [['Es schwingt mit der Eigenfrequenz \u03c9\u2080', T`Es schwingt gar nicht, $\Omega = 0$.`], ['Die Energie bleibt erhalten', 'Gerade nicht.'], ['Es braucht unendlich lange bis zur Ruhe', 'Das ist eher der Kriechfall mit sehr grosser D\u00e4mpfung.']],
    h: 'Skript Schwingungen S. 51.', z: T`$x(t) = (c_1 + c_2t)e^{-\omega_0t}$`}
];
GEN.d_begriff = () => ausListe('daempf', DAEMPF);

// ---------- Schwingungen Kap. 5.2.4 und 5.3.2: G\u00fctefaktor ----------
B.qlcr = ({R, L, C}) => {
  const q = Math.sqrt(L / C) / R, o = OZ(3);
  return sc('guete', {
    frage: T`Wie gross ist der G\u00fctefaktor eines LCR-Reihenkreises mit $R = ${Q(R, 'Ohm')}$, $L = ${Q(L * 1e3, 'mH')}$ und $C = ${Q(C * 1e6, 'uF')}$?`,
    ok: o(q, T`$Q = \frac{\omega_0L}{R} = \frac1R\sqrt{\frac LC}$.`),
    falsch: [o(Math.sqrt(C / L) / R, T`$L$ und $C$ vertauscht.`), o(L / (C * R), 'Wurzel vergessen.'), o(R * Math.sqrt(C / L), 'Kehrwert.'), o(q / (2 * PI), T`Durch $2\pi$ geteilt.`)],
    hinweis: T`$Q \approx \frac{\omega_0}{2\kappa}$ mit $\kappa = \frac{R}{2L}$, Skript Schwingungen S. 62 bis 64.`,
    zw: T`$\omega_0 = ${zahl(1 / Math.sqrt(L * C), 4)}\,\mathrm{s^{-1}}$, $\kappa = ${zahl(R / (2 * L), 4)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = \frac{1}{\sqrt{LC}} = ${zahl(1 / Math.sqrt(L * C), 4)}\,\mathrm{s^{-1}}$.`, T`$Q = \frac{\omega_0L}{R} = ${f4(q)}$.`],
    chk: {orakel: 'q_lcr', R, L, C}, min: 1});
};
GEN.g_lcr = () => { const L = pick([0.0579, 0.1, 0.02]), C = pick([124e-6, 10e-6, 1e-6]); const R = +zahl(Math.sqrt(L / C) / pick([5, 9, 15, 30]), 2); return B.qlcr({R, L, C}); };

B.qabkl = ({A0, An, n}) => {
  const d = Math.log(A0 / An) / n, q = PI / d, o = OZ(3);
  return sc('guete', {
    frage: T`Ein Pendel wird um $${Q(A0 * 100, 'cm')}$ ausgelenkt und losgelassen. Genau $${n}$ Perioden sp\u00e4ter ist die Auslenkung $${Q(An * 100, 'cm')}$. Sch\u00e4tze den G\u00fctefaktor ab (schwache D\u00e4mpfung).`,
    ok: o(q, T`$Q = \frac{\Omega}{2\kappa} = \frac{\pi}{\kappa T}$ und $\kappa T = \frac1n\ln\frac{A_0}{A_n}$.`),
    falsch: [o(2 * PI / d, T`$Q = \frac{2\pi}{\kappa T}$, Faktor 2 aus der Energie vergessen.`), o(PI / (2 * d), T`Mit der Energie gerechnet, die Amplitude schon quadriert.`), o(n * A0 / (A0 - An), 'Linear statt logarithmisch.'), o(1 / d, T`$\pi$ vergessen.`)],
    hinweis: T`Logarithmisches Dekrement $\Lambda = \kappa T = \frac1n\ln\frac{A_0}{A_n}$, dann $Q \approx \frac{\pi}{\Lambda}$. Skript Schwingungen S. 45 bis 47, FS 2022 Pr\u00fcfung 1, Aufgabe 3a.`,
    zw: T`$\kappa T = ${f4(d)}$`,
    weg: [T`$\kappa T = \frac{1}{${n}}\ln\frac{${fZ(A0 * 100)}}{${fZ(An * 100)}} = ${f4(d)}$.`, T`$Q = \frac{\Omega}{2\kappa} = \frac{2\pi/T}{2\kappa} = \frac{\pi}{\kappa T} = ${f4(q)}$. Annahme: $\Omega \approx \omega_0$, gerechtfertigt, weil $\kappa \ll \Omega$.`],
    chk: {orakel: 'q_abkl', A0, An, n}, min: 2});
};
GEN.g_abkl = () => { const A0 = pick([0.3, 0.2, 0.5]); return B.qabkl({A0, An: r6(A0 * pick([0.433, 0.5, 0.6, 0.7])), n: pick([3, 5, 8, 10])}); };

B.qverl = ({q}) => {
  const v = 2 * PI / q;
  const o = (w, warum) => ({text: M(T`${zahl(w * 100, 3)}\,\%`), wert: w, warum});
  return sc('guete', {
    frage: T`Ein Schwingkreis hat den G\u00fctefaktor $Q = ${fZ(q)}$. Wie viel Prozent seiner (mittleren) Energie gibt er pro Schwingung ab? Rechne mit $Q = 2\pi\frac{\langle E\rangle}{\Delta E}$.`,
    ok: o(v, T`$\frac{\Delta E}{\langle E\rangle} = \frac{2\pi}{Q}$.`),
    falsch: [o(1 / q, T`$2\pi$ vergessen.`), o(PI / q, T`Mit $\pi$ statt $2\pi$.`), o(2 * PI / (q * q), 'Quadriert.'), o(Math.min(0.99, 4 * PI / q), 'Doppelt gerechnet.')],
    hinweis: T`Definition $Q_{\langle E\rangle} = 2\pi\frac{\langle E\rangle}{\Delta E}$, Skript Schwingungen S. 46 (Formative Pr\u00fcfung 2026, Aufgabe 1a).`,
    zw: T`$\frac{2\pi}{${fZ(q)}}$`,
    weg: [T`$\frac{\Delta E}{\langle E\rangle} = \frac{2\pi}{Q} = \frac{2\pi}{${fZ(q)}} = ${zahl(v * 100, 3)}\,\%$.`],
    chk: {orakel: 'q_verl', q}, min: 1});
};
GEN.g_verl = () => B.qverl({q: pick([9, 12, 15, 20, 25, 40, 100])});

const GUETE = [
  {f: 'Was sagt ein grosser G\u00fctefaktor aus?', ok: ['Kleine D\u00e4mpfung: wenig Energieverlust pro Periode und eine schmale Resonanzkurve', T`$Q \approx \frac{\omega_0}{2\kappa} \approx \frac{\omega_{res}}{B}$.`],
    falsch: [['Grosse D\u00e4mpfung', 'Umgekehrt.'], ['Hohe Eigenfrequenz', 'Q ist ein Verh\u00e4ltnis und h\u00e4ngt nicht allein von der Frequenz ab.'], ['Grosse Amplitude bei jeder Frequenz', 'Nur in der N\u00e4he der Resonanz.']],
    h: 'Skript Schwingungen S. 45 bis 47 und S. 72.', z: T`$Q \approx \omega_0\tau$`},
  {f: T`Wie unterscheiden sich im Skript $Q$ und $Q_{\langle E\rangle}$?`, ok: [T`$Q$ bezieht den Verlust auf die Energie zu Beginn der Periode, $Q_{\langle E\rangle}$ auf den Mittelwert. Bei schwacher D\u00e4mpfung sind beide gleich $\frac{\Omega}{2\kappa}$`, T`F\u00fcr starke D\u00e4mpfung strebt $Q$ gegen $2\pi$, $Q_{\langle E\rangle}$ gegen 0.`],
    falsch: [['Gar nicht, es sind zwei Namen f\u00fcr dasselbe', 'Nur f\u00fcr schwache D\u00e4mpfung n\u00e4herungsweise.'], [T`$Q_{\langle E\rangle}$ ist immer doppelt so gross`, 'Nein.'], [T`$Q$ gilt nur f\u00fcr elektrische Kreise`, 'Beide gelten f\u00fcr jeden Oszillator.']],
    h: 'Skript Schwingungen S. 45 bis 47, Abb. 5.7.', z: T`$Q_{\langle E\rangle} = \Omega\tau$`}
];
GEN.g_begriff = () => ausListe('guete', GUETE);

// ---------- Schwingungen Kap. 6: erzwungene Schwingung, Resonanz ----------
const ampF = (w0, ka, w) => 1 / Math.hypot(w0 * w0 - w * w, 2 * ka * w);
B.ramp = ({m, k, b, F0, f}) => {
  const w0 = Math.sqrt(k / m), ka = b / (2 * m), w = 2 * PI * f, A = F0 / m * ampF(w0, ka, w), o = O('cm', 0.01);
  return sc('erzw', {
    frage: T`Federpendel $m = ${Q(m * 1000, 'g')}$, $k = ${Q(k, 'N/m')}$, $b = ${Q(b, 'kg/s')}$, angeregt mit $F(t) = ${Q(F0, 'N')}\cdot\cos(\omega t)$ bei $f = ${Q(f, 'Hz')}$. Wie gross ist die station\u00e4re Amplitude?`,
    ok: o(A, T`$A(\omega) = \frac{F_0/m}{\sqrt{(\omega_0^2 - \omega^2)^2 + 4\kappa^2\omega^2}}$.`),
    falsch: [o(F0 / k, T`Statische Auslenkung $F_0/k$, gilt nur f\u00fcr $\omega \to 0$.`), o(F0 / m / Math.hypot(w0 * w0 - w * w, ka * w), T`$\kappa^2\omega^2$ statt $4\kappa^2\omega^2$.`), o(F0 / m / Math.abs(w0 * w0 - w * w), 'D\u00e4mpfung vergessen.'),
      o(F0 / m * ampF(w0, ka, f), T`Mit $f$ statt $\omega$ eingesetzt.`)],
    hinweis: T`Station\u00e4rer Teil $x = A(\omega)\cos(\omega t - \delta)$, Skript Schwingungen S. 70 (Gleichung 6.9).`,
    zw: T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$, $\kappa = ${f4(ka)}\,\mathrm{s^{-1}}$, $\omega = ${f4(w)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0^2 - \omega^2 = ${f4(w0 * w0 - w * w)}\,\mathrm{s^{-2}}$, $2\kappa\omega = ${f4(2 * ka * w)}\,\mathrm{s^{-2}}$.`, T`$A = \frac{${fZ(F0)}/${fZ(m)}}{\sqrt{(${f4(w0 * w0 - w * w)})^2 + ${f4(2 * ka * w)}^2}} = ${Q(A * 100, 'cm')}$.`],
    chk: {orakel: 'a_erzw', m, k, b, F0, f}, min: 3});
};
GEN.r_amp = () => { const m = pick([0.35, 0.5, 2]), k = pick([15, 20, 50]), f0 = Math.sqrt(k / m) / (2 * PI); return B.ramp({m, k, b: pick([0.2, 0.5, 0.94]), F0: pick([0.5, 0.75, 1, 5]), f: +zahl(f0 * pick([0.6, 0.85, 0.95, 1.1, 1.5]), 2)}); };

B.rphase = ({m, k, f, dg}) => {
  const w0 = Math.sqrt(k / m), w = 2 * PI * f, ka = Math.tan(dg * PI / 180) * (w0 * w0 - w * w) / (2 * w), o = O('1/s');
  return sc('erzw', {
    frage: T`Ein Federpendel ($m = ${Q(m, 'kg')}$, $k = ${Q(k, 'N/m')}$) wird mit $f = ${Q(f, 'Hz')}$ angeregt. Zwischen Anregung und Schwingung misst man $\delta = ${zahl(dg)}^\circ$. Wie gross ist der Abklingkoeffizient $\kappa$?`,
    ok: o(ka, T`$\tan\delta = \frac{2\kappa\omega}{\omega_0^2 - \omega^2}$ nach $\kappa$ aufl\u00f6sen.`),
    falsch: [o(Math.tan(dg * PI / 180) * (w0 * w0 - w * w) / w, 'Faktor 2 vergessen.'), o(Math.tan(dg * PI / 180) * (w0 * w0 - w * w) / (2 * f), T`Mit $f$ statt $\omega$.`), o(Math.tan(dg * PI / 180) * (w0 - w) / 2, 'Nicht quadriert.'), o(Math.sin(dg * PI / 180) * (w0 * w0 - w * w) / (2 * w), T`$\sin$ statt $\tan$.`)],
    hinweis: T`Phasenkurve $\tan\delta(\omega) = \frac{2\kappa\omega}{\omega_0^2 - \omega^2}$, Skript Schwingungen S. 71 (Formative Pr\u00fcfung 2026, Aufgabe 2a).`,
    zw: T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$, $\omega = ${f4(w)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = \sqrt{k/m} = ${f4(w0)}\,\mathrm{s^{-1}}$, $\omega = 2\pi f = ${f4(w)}\,\mathrm{s^{-1}}$.`, T`$\kappa = \frac{\tan\delta\,(\omega_0^2 - \omega^2)}{2\omega} = ${Q(ka, '1/s', 4)}$.`],
    chk: {orakel: 'k_phase', m, k, f, dg}, min: 2});
};
GEN.r_phase = () => { const m = pick([0.35, 0.5, 1]), k = pick([15, 20, 40]), f0 = Math.sqrt(k / m) / (2 * PI); return B.rphase({m, k, f: +zahl(f0 * pick([0.6, 0.8, 0.9]), 2), dg: pick([10, 20, 30, 45, 60])}); };

B.rres = ({m, k, b}) => {
  const w0 = Math.sqrt(k / m), ka = b / (2 * m), wr = Math.sqrt(w0 * w0 - 2 * ka * ka), o = O('Hz');
  return sc('erzw', {
    frage: T`Bei welcher Frequenz hat ein angeregtes Federpendel ($m = ${Q(m, 'kg')}$, $k = ${Q(k, 'N/m')}$, $b = ${Q(b, 'kg/s')}$) die gr\u00f6sste Amplitude?`,
    ok: o(wr / (2 * PI), T`$\omega_{res} = \sqrt{\omega_0^2 - 2\kappa^2}$, etwas unter $\omega_0$.`),
    falsch: [o(w0 / (2 * PI), T`Das ist die Eigenfrequenz, das Maximum der Auslenkung liegt tiefer.`), o(Math.sqrt(w0 * w0 - ka * ka) / (2 * PI), T`Das ist die Frequenz $\Omega$ der freien ged\u00e4mpften Schwingung.`), o(wr, T`$\omega_{res}$ in $\mathrm{s^{-1}}$, nicht in Hz.`), o(Math.sqrt(w0 * w0 - 2 * (b / m) ** 2) / (2 * PI), T`$\kappa = b/m$ statt $b/(2m)$.`)],
    hinweis: T`Maximum von $A(\omega)$: Ableitung null, Skript Schwingungen S. 71 bis 72.`,
    zw: T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$, $\kappa = ${f4(ka)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$, $\kappa = \frac{b}{2m} = ${f4(ka)}\,\mathrm{s^{-1}}$.`, T`$\omega_{res} = \sqrt{\omega_0^2 - 2\kappa^2} = ${f4(wr)}\,\mathrm{s^{-1}}$, $f_{res} = ${Q(wr / (2 * PI), 'Hz', 4)}$.`],
    chk: {orakel: 'f_res', m, k, b, tol: 0.003}, tol: 0.003, min: 2});
};
GEN.r_res = () => { const m = pick([0.35, 1, 2]), k = pick([15, 20, 50]), w0 = Math.sqrt(k / m); return B.rres({m, k, b: +zahl(2 * m * w0 * pick([0.15, 0.2, 0.3, 0.35]), 2)}); };

B.reinschw = ({ka, p}) => {
  const t = Math.log(100 / p) / ka, o = O('s');
  return sc('erzw', {
    frage: T`Ein angeregter Oszillator hat $\kappa = ${Q(ka, '1/s')}$. Wie lange dauert die Einschwingphase, wenn sie endet, sobald die Eigenschwingung auf $${fZ(p)}\,\%$ ihrer Anfangsamplitude abgeklungen ist?`,
    ok: o(t, T`$e^{-\kappa t} = ${zahl(p / 100)}$, also $t = \frac{\ln(${zahl(100 / p)})}{\kappa}$.`),
    falsch: [o(1 / ka, T`Nur $1/\kappa$, das ist erst $e^{-1} = 37\,\%$.`), o(Math.log(100 / p) / (2 * ka), T`Mit $e^{-2\kappa t}$, das ist die Energie.`), o(Math.log10(100 / p) / ka, T`$\log_{10}$ statt $\ln$.`), o((1 - p / 100) / ka, 'Linear statt exponentiell.')],
    hinweis: T`Die homogene L\u00f6sung klingt mit $e^{-\kappa t}$ ab, Skript Schwingungen S. 66 bis 69 (Formative Pr\u00fcfung 2026, Aufgabe 2b).`,
    zw: T`$\ln(${zahl(100 / p)}) = ${f4(Math.log(100 / p))}$`,
    weg: [T`$e^{-\kappa t} = ${zahl(p / 100)} \Rightarrow t = \frac{\ln(${zahl(100 / p)})}{\kappa}$.`, T`$t = \frac{${f4(Math.log(100 / p))}}{${fZ(ka)}} = ${Q(t, 's')}$.`],
    chk: {orakel: 't_einschw', ka, p}, min: 1});
};
GEN.r_einschw = () => B.reinschw({ka: pick([0.05, 0.2, 0.5, 1.34, 3]), p: pick([1, 1, 5, 10])});

B.rbreite = ({fr, B: bw}) => {
  const q = fr / bw, o = OZ(3);
  return sc('erzw', {
    frage: T`Eine Resonanzkurve hat ihr Maximum bei $f_{res} = ${Q(fr, 'Hz')}$. Auf der H\u00f6he $A_{max}/\sqrt2$ ist sie $\Delta f = ${Q(bw, 'Hz')}$ breit. Sch\u00e4tze den G\u00fctefaktor ab.`,
    ok: o(q, T`$Q \approx \frac{\omega_{res}}{B} = \frac{f_{res}}{\Delta f}$.`),
    falsch: [o(fr / (2 * bw), T`Die halbe Breite eingesetzt.`), o(2 * PI * fr / bw, T`$\omega$ im Z\u00e4hler, $f$ im Nenner gemischt.`), o(bw / fr, 'Kehrwert.'), o(Math.sqrt(2) * fr / bw, T`Den Faktor $\sqrt2$ der H\u00f6he in die Breite \u00fcbernommen.`)],
    hinweis: T`Breite $B$ bei $A_{res}/\sqrt2$: $B \approx 2\kappa$, also $Q \approx \frac{\omega_{res}}{B}$. Skript Schwingungen S. 72.`,
    zw: T`$\frac{${fZ(fr)}}{${fZ(bw)}}$`,
    weg: [T`$Q \approx \frac{f_{res}}{\Delta f} = \frac{${fZ(fr)}}{${fZ(bw)}} = ${f4(q)}$.`],
    chk: {orakel: 'q_breite', fr, B: bw}, min: 1});
};
GEN.r_breite = () => { const fr = pick([1, 1.5, 50, 1000, 5e6]); return B.rbreite({fr, B: +zahl(fr / pick([4, 8, 12.5, 20, 50]), 3)}); };

const ERZW = [
  {f: 'Mit welcher Frequenz schwingt ein erzwungener Oszillator im station\u00e4ren Zustand?', ok: ['Mit der Anregungsfrequenz \u03c9', 'Die Eigenschwingung ist abgeklungen.'],
    falsch: [['Mit der Eigenfrequenz \u03c9\u2080', 'Nur w\u00e4hrend des Einschwingens ist sie mit dabei.'], ['Mit \u03a9 der ged\u00e4mpften Schwingung', 'Gleiche Begr\u00fcndung.'], ['Mit der Resonanzfrequenz', 'Nur wenn man genau dort anregt.']],
    h: 'Skript Schwingungen S. 66 bis 70.', z: T`$x = x_{hom} + x_{part}$`},
  {f: 'Wie gross ist die Phasenverschiebung zwischen Anregung und Auslenkung bei \u03c9 = \u03c9\u2080?', ok: [T`$90^\circ$`, T`$\tan\delta = \frac{2\kappa\omega}{0} \to \infty$.`],
    falsch: [[T`$0^\circ$`, 'Das gilt f\u00fcr sehr tiefe Anregung.'], [T`$180^\circ$`, 'Das gilt f\u00fcr sehr hohe Anregung.'], [T`$45^\circ$`, T`Bei $45^\circ$ ist $2\kappa\omega = \omega_0^2 - \omega^2$.`]],
    h: 'Skript Schwingungen S. 71, Phasenkurve.', z: T`$\tan\delta = \frac{2\kappa\omega}{\omega_0^2 - \omega^2}$`},
  {f: 'Was passiert w\u00e4hrend der Einschwingphase, wenn \u03c9 nahe bei \u03a9 liegt?', ok: ['Die Amplitude schwillt auf und ab, eine Schwebung zwischen Eigen- und erzwungener Schwingung', 'Bis die Eigenschwingung abgeklungen ist.'],
    falsch: [['Die Amplitude bleibt von Anfang an konstant', 'Erst im station\u00e4ren Zustand.'], ['Die Schwingung ist chaotisch und unvorhersehbar', 'Sie ist eine Summe von zwei Schwingungen.'], ['Das Pendel bleibt in Ruhe', 'Nein.']],
    h: 'Skript Schwingungen S. 68 bis 69, Abb. 6.4.', z: T`$x_{hom}$ mit $\Omega$, $x_{part}$ mit $\omega$`}
];
GEN.r_begriff = () => ausListe('erzw', ERZW);

// ---------- Schwingungen Kap. 6.3: erzwungener LCR-Reihenkreis ----------
B.lz = ({R, L, C, f, U}) => {
  const w = 2 * PI * f, X = w * L - 1 / (w * C), Z = Math.hypot(R, X), o = O('Ohm');
  return sc('lcr', {
    frage: T`LCR-Reihenkreis mit $R = ${Q(R, 'Ohm')}$, $L = ${Q(L * 1e3, 'mH')}$, $C = ${Q(C * 1e6, 'uF')}$ an einer Sinusspannung mit $f = ${Q(f, 'Hz')}$. Wie gross ist der Scheinwiderstand $Z$?`,
    ok: o(Z, T`$Z = \sqrt{R^2 + (\omega L - \frac{1}{\omega C})^2}$.`),
    falsch: [o(R + w * L + 1 / (w * C), 'Alle Betr\u00e4ge addiert, die Reaktanzen heben sich teilweise auf.'), o(Math.hypot(R, w * L + 1 / (w * C)), 'Reaktanzen addiert statt subtrahiert.'), o(R, 'Das gilt nur bei Resonanz.'),
      o(Math.hypot(R, f * L - 1 / (f * C)), T`Mit $f$ statt $\omega$.`)],
    hinweis: T`Komplex: $\underline Z = R + i\omega L + \frac{1}{i\omega C}$, Skript Schwingungen S. 77 bis 81.`,
    zw: T`$\omega L = ${Q(w * L, 'Ohm')}$, $\frac{1}{\omega C} = ${Q(1 / (w * C), 'Ohm')}$`,
    weg: [T`$\omega = ${f4(w)}\,\mathrm{s^{-1}}$, $X = \omega L - \frac{1}{\omega C} = ${Q(X, 'Ohm')}$.`, T`$Z = \sqrt{${fZ(R)}^2 + (${f4(X)})^2} = ${Q(Z, 'Ohm')}$, Strom $\hat I = \hat U/Z = ${Q(U / Z, 'A')}$.`],
    chk: {orakel: 'z_lcr', R, L, C, f}, min: 2});
};
GEN.l_z = () => B.lz({R: pick([10, 22, 47, 100]), L: pick([0.05, 0.1, 0.2]), C: pick([10e-6, 47e-6, 100e-6]), f: pick([30, 50, 60, 100, 200]), U: pick([10, 12, 230])});

B.luc = ({R, L, C, U}) => {
  const w0 = 1 / Math.sqrt(L * C), q = Math.sqrt(L / C) / R, Uc = q * U, o = O('V');
  return sc('lcr', {
    frage: T`Ein LCR-Reihenkreis ($R = ${Q(R, 'Ohm')}$, $L = ${Q(L * 1e3, 'mH')}$, $C = ${Q(C * 1e6, 'uF')}$) wird bei seiner Eigenfrequenz $\omega_0$ mit $\hat U = ${Q(U, 'V')}$ angeregt. Wie gross ist die Spannungsamplitude am Kondensator?`,
    ok: o(Uc, T`Bei $\omega_0$ ist $\hat I = \hat U/R$, $\hat U_C = \frac{\hat I}{\omega_0C} = Q\,\hat U$.`),
    falsch: [o(U, 'Die Quellenspannung, die Resonanz\u00fcberh\u00f6hung vergessen.'), o(U / q, 'Durch Q geteilt statt mal Q.'), o(U * L / (C * R * R), 'Q nicht gewurzelt (Q\u00b2).'), o(Uc / Math.SQRT2, 'Effektivwert statt Amplitude.')],
    hinweis: T`Spannungs\u00fcberh\u00f6hung: $\hat U_C = \hat U_L = Q\hat U$ bei $\omega_0$, Skript Schwingungen S. 82 bis 87.`,
    zw: T`$Q = \frac1R\sqrt{L/C} = ${f4(q)}$`,
    weg: [T`$\hat I = \frac{\hat U}{R} = ${Q(U / R, 'A')}$, $\omega_0 = ${f4(w0)}\,\mathrm{s^{-1}}$.`, T`$\hat U_C = \frac{\hat I}{\omega_0C} = Q\hat U = ${Q(Uc, 'V')}$.`],
    chk: {orakel: 'uc_res', R, L, C, U}, min: 2});
};
GEN.l_uc = () => B.luc({R: pick([2, 5, 10, 20]), L: pick([0.05, 0.1, 0.2]), C: pick([10e-6, 47e-6, 1e-6]), U: pick([1, 5, 10])});

const LCRB = [
  {f: 'Was gilt im erzwungenen LCR-Reihenkreis bei der Frequenz \u03c9\u2080 = 1/\u221a(LC)?', ok: ['Z = R, Strom und Spannung sind in Phase, der Strom ist maximal', 'Die Reaktanzen heben sich auf.'],
    falsch: [['Z ist maximal', 'Beim Reihenkreis minimal.'], ['Der Strom eilt um 90\u00b0 vor', 'Das gilt weit unter der Resonanz.'], ['Die Kondensatorspannung ist null', T`Sie ist $Q$-mal die Quellenspannung.`]],
    h: 'Skript Schwingungen S. 77 bis 87.', z: T`$\omega_0L = \frac{1}{\omega_0C}$`},
  {f: 'Liegt das Maximum der Stromamplitude im LCR-Reihenkreis bei \u03c9\u2080 oder tiefer?', ok: ['Genau bei \u03c9\u2080, unabh\u00e4ngig von R', T`$\hat I = \hat U/Z$ und $Z$ ist bei $\omega_0$ minimal. Die Ladungsamplitude hat ihr Maximum tiefer.`],
    falsch: [['Bei \u221a(\u03c9\u2080\u00b2 \u2212 2\u03ba\u00b2)', 'Das gilt f\u00fcr die Auslenkung bzw. die Ladung.'], ['Bei \u03a9 der freien Schwingung', 'Nein.'], ['H\u00f6her als \u03c9\u2080', 'Nein.']],
    h: 'Skript Schwingungen S. 82 bis 85.', z: T`$Z_{min} = R$`}
];
GEN.l_begriff = () => ausListe('lcr', LCRB);

// ---------- Schwingungen Kap. 7 und 8: gekoppelte Pendel, \u00dcberlagerung, Schwebung ----------
B.schweb = ({f1, f2, art}) => {
  const fs = Math.abs(f1 - f2), ft = (f1 + f2) / 2;
  if (art === 'T') {
    const o = O('s');
    return sc('ueberl', {
      frage: T`Zwei Stimmgabeln mit $f_1 = ${Q(f1, 'Hz')}$ und $f_2 = ${Q(f2, 'Hz')}$ klingen gleichzeitig. In welchem zeitlichen Abstand h\u00f6rt man die Lautst\u00e4rkemaxima?`,
      ok: o(1 / fs, T`Schwebungsfrequenz $f_S = \lvert f_1 - f_2\rvert$, Abstand $1/f_S$.`),
      falsch: [o(2 / fs, T`Die Periode der Einh\u00fcllenden $\cos(\frac{\Delta\omega}{2}t)$, aber man h\u00f6rt jedes Maximum des Betrags.`), o(1 / ft, 'Das ist die Periode des Tons selbst.'), o(1 / (2 * fs), 'Halbiert.'), o(1 / (f1 + f2), 'Summe statt Differenz.')],
      hinweis: T`$\cos\omega_1t + \cos\omega_2t = 2\cos(\frac{\omega_1 - \omega_2}{2}t)\cos(\frac{\omega_1 + \omega_2}{2}t)$, Skript Schwingungen S. 98.`,
      zw: T`$f_S = ${Q(fs, 'Hz')}$`,
      weg: [T`$f_S = \lvert f_1 - f_2\rvert = ${Q(fs, 'Hz')}$.`, T`$T_S = 1/f_S = ${Q(1 / fs, 's')}$. Tr\u00e4gerfrequenz $${Q(ft, 'Hz')}$.`],
      chk: {orakel: 't_schweb', f1, f2}, min: 1});
  }
  const o = O('Hz');
  return sc('ueberl', {
    frage: T`Man h\u00f6rt einen Ton mit $${Q(ft, 'Hz')}$, der $${fZ(fs)}$-mal pro Sekunde lauter und leiser wird. Welche zwei Frequenzen werden \u00fcberlagert? Gefragt ist die tiefere.`,
    ok: o(ft - fs / 2, T`$f_T = \frac{f_1 + f_2}{2}$, $f_S = \lvert f_1 - f_2\rvert$, also $f_{1,2} = f_T \mp \frac{f_S}{2}$.`),
    falsch: [o(ft - fs, 'Die ganze Schwebungsfrequenz abgezogen.'), o(ft - 2 * fs, 'Doppelt abgezogen.'), o(ft + fs / 2, 'Das ist die h\u00f6here.'), o(ft - fs / 4, T`Mit $f_S = \frac{\lvert f_1 - f_2\rvert}{2}$ gerechnet.`)],
    hinweis: T`Tr\u00e4ger = Mittelwert, Schwebung = Differenz, Skript Schwingungen S. 98 (FS 2022 Pr\u00fcfung 2, Aufgabe 3b).`,
    zw: T`$f_1 + f_2 = ${fZ(2 * ft)}\,\mathrm{Hz}$, $f_2 - f_1 = ${fZ(fs)}\,\mathrm{Hz}$`,
    weg: [T`$f_1 + f_2 = 2f_T = ${fZ(2 * ft)}\,\mathrm{Hz}$, $f_2 - f_1 = f_S = ${fZ(fs)}\,\mathrm{Hz}$.`, T`$f_1 = ${Q(ft - fs / 2, 'Hz')}$, $f_2 = ${Q(ft + fs / 2, 'Hz')}$.`],
    chk: {orakel: 'f_schweb', ft, fs}, min: 1});
};
GEN.s_schweb = () => { const f1 = pick([440, 256, 1600, 50]), d = pick([2, 3, 4, 20]); return B.schweb({f1, f2: f1 + d, art: pick(['T', 'f'])}); };

B.koppel = ({l, m, k}) => {
  const w1 = Math.sqrt(G / l), w2 = Math.sqrt(G / l + 2 * k / m), Ta = 2 * PI / (w2 - w1), o = O('s');
  return sc('ueberl', {
    frage: T`Zwei gleiche Fadenpendel ($\ell = ${Q(l * 100, 'cm')}$, $m = ${Q(m * 1000, 'g')}$) sind mit einer Feder $k = ${Q(k, 'N/m')}$ gekoppelt. Eines wird angestossen. Nach welcher Zeit ist die Energie ganz beim anderen und wieder zur\u00fcck (Periode des Energieaustauschs)?`,
    ok: o(Ta, T`Normalschwingungen $\omega_1 = \sqrt{g/\ell}$ (gleichphasig) und $\omega_2 = \sqrt{g/\ell + 2k/m}$ (gegenphasig), Schwebung mit $\omega_2 - \omega_1$.`),
    falsch: [o(Ta / 2, 'Nur bis die Energie beim anderen ist, die halbe Austauschperiode.'), o(2 * PI / (Math.sqrt(G / l + k / m) - w1), T`$\omega_2 = \sqrt{g/\ell + k/m}$, Faktor 2 vergessen.`), o(2 * PI / w2, 'Periode der gegenphasigen Normalschwingung.'), o(2 * PI / (w2 + w1), 'Summe statt Differenz.')],
    hinweis: T`Jede Bewegung ist eine \u00dcberlagerung der zwei Normalschwingungen, Skript Schwingungen S. 92 bis 95.`,
    zw: T`$\omega_1 = ${f4(w1)}\,\mathrm{s^{-1}}$, $\omega_2 = ${f4(w2)}\,\mathrm{s^{-1}}$`,
    weg: [T`$\omega_1 = \sqrt{g/\ell} = ${f4(w1)}\,\mathrm{s^{-1}}$, $\omega_2 = \sqrt{g/\ell + 2k/m} = ${f4(w2)}\,\mathrm{s^{-1}}$.`, T`$T_{aus} = \frac{2\pi}{\omega_2 - \omega_1} = ${Q(Ta, 's')}$.`],
    chk: {orakel: 't_koppel', l, m, k}, min: 3});
};
GEN.s_koppel = () => B.koppel({l: pick([0.5, 0.8, 1]), m: pick([0.2, 0.5, 1]), k: pick([0.1, 0.2, 0.5])});

const UEB = [
  {f: 'Was sind Normalschwingungen zweier gekoppelter Pendel?', ok: ['Bewegungen, bei denen beide Pendel mit derselben Frequenz und fester Phasenbeziehung schwingen', 'Gleichphasig (Feder entspannt) und gegenphasig (Feder arbeitet).'],
    falsch: [['Die Schwingungen jedes Pendels f\u00fcr sich ohne Kopplung', 'Die Kopplung ist gerade das Wesentliche.'], ['Die ged\u00e4mpften Schwingungen', 'Normalschwingungen gibt es auch ohne D\u00e4mpfung.'], ['Schwingungen mit beliebiger Frequenz', 'Es gibt genau zwei Eigenfrequenzen.']],
    h: 'Skript Schwingungen S. 93 bis 95.', z: T`$\omega_1 = \sqrt{g/\ell}$, $\omega_2 = \sqrt{g/\ell + 2k/m}$`},
  {f: 'Was zeigt das Amplitudenspektrum einer periodischen, nicht harmonischen Schwingung?', ok: ['Die Grundfrequenz und ganzzahlige Vielfache davon (Harmonische)', 'Fourier-Reihe.'],
    falsch: [['Eine einzige Linie', 'Das w\u00e4re eine harmonische Schwingung.'], ['Ein kontinuierliches Band', 'Das gilt f\u00fcr nicht periodische Signale.'], ['Nur die Phasenlage', 'Das w\u00e4re das Phasenspektrum.']],
    h: 'Skript Schwingungen S. 97 und 99 bis 101.', z: 'Fourier-Reihe'},
  {f: 'Was bestimmt Tonh\u00f6he und Klangfarbe eines Instruments?', ok: ['Die Grundfrequenz die Tonh\u00f6he, die Anteile der Oberschwingungen die Klangfarbe', 'Zwei Instrumente mit gleichem Grundton klingen verschieden.'],
    falsch: [['Die Lautst\u00e4rke die Tonh\u00f6he', 'Nein.'], ['Die h\u00f6chste Frequenz die Tonh\u00f6he', 'Nein, die tiefste (Grundton).'], ['Nur die Phase der Obert\u00f6ne', 'Das Ohr h\u00f6rt Phasen kaum.']],
    h: 'Skript Schwingungen S. 108.', z: 'Grundton und Obert\u00f6ne'}
];
GEN.s_begriff = () => ausListe('ueberl', UEB);

// ---------- Wellen Kap. 1 und 2: Grundgr\u00f6ssen, Wellenfunktion ----------
B.wgrund = ({c, f}) => {
  const lam = c / f, k = 2 * PI / lam, o = O('1/m');
  return sc('welle', {
    frage: T`Eine harmonische Welle mit $f = ${Q(f, 'Hz')}$ l\u00e4uft mit $c = ${Q(c, 'm/s')}$. Wie gross ist die Wellenzahl $k$?`,
    ok: o(k, T`$k = \frac{2\pi}{\lambda} = \frac{\omega}{c}$.`),
    falsch: [o(1 / lam, T`$1/\lambda$ ohne $2\pi$.`), o(lam, T`Das ist $\lambda$ in m.`), o(2 * PI * c / f, T`$2\pi\lambda$.`), o(f / c * PI, T`Mit $\pi$ statt $2\pi$.`)],
    hinweis: T`$\lambda = c/f$, $k = 2\pi/\lambda$, Skript Wellen S. 30 bis 33.`,
    zw: T`$\lambda = ${Q(lam, 'm')}$`,
    weg: [T`$\lambda = \frac cf = ${Q(lam, 'm')}$.`, T`$k = \frac{2\pi}{\lambda} = ${Q(k, '1/m')}$.`],
    chk: {orakel: 'k_welle', c, f}, min: 1});
};
GEN.w_grund = () => B.wgrund({c: pick([340, 1480, 5100, 20, 3e8]), f: pick([50, 440, 680, 1000, 2.4e9])});

B.wpsi = ({A, w, k, vz}) => {
  const c = w / k, o = (val, dir, warum) => ({text: T`$${Q(val, 'm/s')}$, nach ${dir}`, wert: [val, dir === '+x-Richtung' ? 1 : -1], warum});
  const rich = vz < 0 ? '+x-Richtung' : '\u2212x-Richtung', ander = vz < 0 ? '\u2212x-Richtung' : '+x-Richtung';
  return sc('welle', {
    frage: T`$\psi(x, t) = ${Q(A * 1000, 'mm')}\cdot\cos(${fZ(w)}\,\mathrm{s^{-1}}\cdot t ${vz < 0 ? '-' : '+'} ${fZ(k)}\,\mathrm{m^{-1}}\cdot x)$. Wie schnell und wohin l\u00e4uft die Welle?`,
    ok: o(c, rich, T`$c = \omega/k$. Bei $\omega t - kx$ bleibt die Phase konstant, wenn $x$ mit $t$ w\u00e4chst.`),
    falsch: [o(c, ander, 'Richtung vertauscht.'), o(k / w, rich, T`$k/\omega$ statt $\omega/k$.`), o(A * w, rich, T`Das ist die maximale Teilchengeschwindigkeit (Schnelle) $\hat\psi\omega$.`), o(w / (2 * PI * k), rich, T`Durch $2\pi$ geteilt.`)],
    hinweis: T`Phase $\omega t \mp kx = \text{konst.}$ ergibt $\frac{dx}{dt} = \pm\frac\omega k$, Skript Wellen S. 19 bis 20, 30.`,
    zw: T`$\frac\omega k = ${f4(c)}\,\mathrm{m/s}$`,
    weg: [T`$c = \frac{\omega}{k} = \frac{${fZ(w)}}{${fZ(k)}} = ${Q(c, 'm/s')}$.`, T`Vorzeichen ${vz < 0 ? '$\\omega t - kx$: nach $+x$' : '$\\omega t + kx$: nach $-x$'}.`],
    chk: {orakel: 'c_psi', w, k, vz}, min: 1});
};
GEN.w_psi = () => B.wpsi({A: pick([0.001, 0.002, 0.5e-3]), w: pick([2136, 4273, 6283, 100]), k: pick([6.28, 12.6, 18.5, 2]), vz: pick([-1, 1])});

B.wphase = ({f, c, dx}) => {
  const lam = c / f, dp = (360 * dx / lam) % 360;
  const o = (w, warum) => ({text: M(T`${zahl(w, 3)}^\circ`), wert: w, warum});
  return sc('welle', {
    frage: T`Schall mit $f = ${Q(f, 'Hz')}$ ($c = ${Q(c, 'm/s')}$). Welche Phasendifferenz (zwischen $0^\circ$ und $360^\circ$) haben zwei Punkte, die in Ausbreitungsrichtung $${Q(dx * 100, 'cm')}$ auseinander liegen?`,
    ok: o(dp, T`$\Delta\varphi = k\Delta x = 360^\circ\cdot\frac{\Delta x}{\lambda}$, modulo $360^\circ$.`),
    falsch: [o((180 * dx / lam) % 360, T`Mit $180^\circ$ pro Wellenl\u00e4nge.`), o((2 * PI * dx / lam) % 360, 'In Radiant gerechnet und als Grad gelesen.'), o(360 - dp, 'Gegenrichtung gerechnet.'), o((360 * lam / dx) % 360, T`$\lambda/\Delta x$ statt $\Delta x/\lambda$.`)],
    hinweis: T`Eine Wellenl\u00e4nge entspricht $360^\circ$, Skript Wellen S. 30 bis 33.`,
    zw: T`$\lambda = ${Q(lam * 100, 'cm')}$`,
    weg: [T`$\lambda = c/f = ${Q(lam * 100, 'cm')}$, $\frac{\Delta x}{\lambda} = ${f4(dx / lam)}$.`, T`$\Delta\varphi = ${f4(360 * dx / lam)}^\circ \to ${zahl(dp, 4)}^\circ$.`],
    chk: {orakel: 'phi_welle', f, c, dx, tol: 0.03}, tol: 0.03, min: 1});
};
GEN.w_phase = () => B.wphase({f: pick([340, 500, 680, 1000]), c: 340, dx: pick([0.1, 0.15, 0.2, 0.3, 0.45])});

const WEL = [
  {f: 'Was transportiert eine mechanische Welle?', ok: ['Energie und Impuls, aber keine Materie', 'Die Teilchen schwingen nur um ihre Ruhelage.'],
    falsch: [['Materie in Ausbreitungsrichtung', 'Nein, gemittelt bleibt jedes Teilchen am Ort.'], ['Nur Information, keine Energie', 'Die Intensit\u00e4t ist ein Energiefluss.'], ['Das Medium selbst mit Schallgeschwindigkeit', 'Die St\u00f6rung l\u00e4uft, nicht das Medium.']],
    h: 'Skript Wellen S. 1 bis 4.', z: 'Teilchen schwingen um die Ruhelage'},
  {f: 'Was unterscheidet Longitudinal- und Transversalwellen?', ok: ['Die Schwingrichtung relativ zur Ausbreitung: parallel bzw. senkrecht', 'Schall in Gasen ist longitudinal, Seilwellen und Licht transversal.'],
    falsch: [['Die Geschwindigkeit: longitudinal ist immer schneller', 'Im Festk\u00f6rper oft, aber das ist keine Definition.'], ['Transversalwellen brauchen kein Medium', 'Seilwellen sind transversal und brauchen eines.'], ['Longitudinalwellen sind nicht harmonisch', 'Beide k\u00f6nnen harmonisch sein.']],
    h: 'Skript Wellen S. 4 bis 5.', z: 'Schwingrichtung gegen Ausbreitungsrichtung'},
  {f: 'Warum gibt es in Gasen keine Transversalwellen?', ok: ['Gase haben keine Schubsteifigkeit, eine seitliche Auslenkung erzeugt keine R\u00fcckstellkraft', 'Nur Kompression wirkt r\u00fccktreibend.'],
    falsch: [['Weil Gase zu leicht sind', 'Die Dichte ist nicht der Grund.'], ['Weil die Molek\u00fcle zu schnell sind', 'Nein.'], ['Es gibt sie, sie sind nur leise', 'Nein.']],
    h: 'Skript Wellen S. 42, Frage zum \u00dcberlegen.', z: 'Schubmodul G = 0'}
];
GEN.w_begriff = () => ausListe('welle', WEL);

// ---------- Wellen Kap. 3.1: Ausbreitungsgeschwindigkeit, Dispersion ----------
B.ac = ({art, a, b}) => {
  if (art === 'saite') {
    const F = a, mu = b, c = Math.sqrt(F / mu), o = O('m/s');
    return sc('ausbr', {
      frage: T`Eine Saite mit Massenbelegung $\mu = ${Q(mu * 1000, 'g/m')}$ ist mit $F = ${Q(F, 'N')}$ gespannt. Wie schnell laufen Transversalwellen?`,
      ok: o(c, T`$c = \sqrt{F/\mu}$.`),
      falsch: [o(F / mu, 'Wurzel vergessen.'), o(Math.sqrt(mu / F), 'Kehrwert.'), o(Math.sqrt(F / (mu * 1000)), 'Gramm nicht in Kilogramm umgerechnet.'), o(Math.sqrt(F / mu / G), T`Durch $g$ geteilt, die Kraft ist schon in N.`)],
      hinweis: T`$c = \sqrt{\sigma/\rho} = \sqrt{F/\mu}$ mit $\mu = m/L$, Skript Wellen S. 42.`,
      zw: T`$\frac F\mu = ${zahl(F / mu, 4)}\,\mathrm{m^2/s^2}$`,
      weg: [T`$\mu = ${fZ(mu)}\,\mathrm{kg/m}$.`, T`$c = \sqrt{${fZ(F)}/${fZ(mu)}} = ${Q(c, 'm/s')}$.`],
      chk: {orakel: 'c_saite', F, mu}, min: 1});
  }
  if (art === 'stab') {
    const E = a, rho = b, c = Math.sqrt(E / rho), o = O('m/s');
    return sc('ausbr', {
      frage: T`Longitudinalwelle in einem schlanken Stab: $E = ${Q(E / 1e9, 'GPa')}$, $\rho = ${Q(rho, 'kg/m3')}$. Wie gross ist die Phasengeschwindigkeit?`,
      ok: o(c, T`$c = \sqrt{E/\rho}$.`),
      falsch: [o(E / rho, 'Wurzel vergessen.'), o(Math.sqrt(E / 1e9 / rho), 'GPa nicht umgerechnet.'), o(Math.sqrt(rho / E), 'Kehrwert.'), o(Math.sqrt(E / rho) / (2 * PI), T`Durch $2\pi$ geteilt.`)],
      hinweis: T`Tabelle 3.1, Skript Wellen S. 42.`,
      zw: T`$\frac E\rho = ${zahl(E / rho, 4)}\,\mathrm{m^2/s^2}$`,
      weg: [T`$c = \sqrt{\frac{${zahl(E, 3)}}{${fZ(rho)}}} = ${Q(c, 'm/s')}$.`],
      chk: {orakel: 'c_stab', E, rho}, min: 1});
  }
  const T0 = a, Mm = b, c = Math.sqrt(1.4 * 8.314 * T0 / Mm), o = O('m/s');
  return sc('ausbr', {
    frage: T`Schallgeschwindigkeit in Luft bei $${fZ(T0 - 273.15)}\,^\circ\mathrm C$? Ideales Gas, $\kappa = 1.4$, $M = ${Q(Mm * 1000, 'g/mol')}$, $R = 8.314\,\mathrm{J/(mol\,K)}$.`,
    ok: o(c, T`$c = \sqrt{\frac{\kappa RT}{M}}$ mit $T$ in Kelvin.`),
    falsch: [o(Math.sqrt(1.4 * 8.314 * (T0 - 273.15 + 1e-9) / Mm), 'Temperatur in Celsius eingesetzt.'), o(Math.sqrt(8.314 * T0 / Mm), T`$\kappa$ vergessen (isotherm, Newton).`), o(Math.sqrt(1.4 * 8.314 * T0 / (Mm * 1000)), 'Molare Masse in g/mol eingesetzt.'), o(1.4 * 8.314 * T0 / Mm / 1000, 'Wurzel vergessen.')],
    hinweis: T`Adiabatisch: $K = \kappa p$, $c = \sqrt{\kappa p/\rho} = \sqrt{\kappa RT/M}$, Skript Wellen S. 43.`,
    zw: T`$T = ${fZ(T0)}\,\mathrm K$`,
    weg: [T`$T = ${fZ(T0)}\,\mathrm K$, $M = ${fZ(Mm)}\,\mathrm{kg/mol}$.`, T`$c = \sqrt{\frac{1.4\cdot8.314\cdot${fZ(T0)}}{${fZ(Mm)}}} = ${Q(c, 'm/s')}$.`],
    chk: {orakel: 'c_gas', T0, Mm}, min: 2});
};
GEN.a_c = () => pick([
  () => B.ac({art: 'saite', a: pick([20, 50, 100, 19.62]), b: pick([0.002, 0.005, 0.0484])}),
  () => B.ac({art: 'stab', a: pick([70e9, 112e9, 210e9, 110e9]), b: pick([2700, 7850, 8900])}),
  () => B.ac({art: 'gas', a: pick([273.15, 293.15, 313.15]), b: 0.029})])();

B.adisp = ({c, b, f1, f2}) => {
  // omega(k) = c k + b, k = (omega - b)/c
  const k1 = (2 * PI * f1 - b) / c, k2 = (2 * PI * f2 - b) / c, ls = 2 * PI / Math.abs(k2 - k1), lt = 2 * PI / ((k1 + k2) / 2), o = O('m');
  return sc('ausbr', {
    frage: T`Ein Medium hat die Dispersionsrelation $\omega(k) = c\,k + b$ mit $c = ${Q(c, 'm/s')}$, $b = ${Q(b, '1/s')}$. Zwei Wellen mit $f_1 = ${Q(f1, 'Hz')}$ und $f_2 = ${Q(f2, 'Hz')}$ \u00fcberlagern sich. Wie gross ist die Tr\u00e4gerwellenl\u00e4nge?`,
    ok: o(lt, T`$k = \frac{\omega - b}{c}$ f\u00fcr beide, Tr\u00e4ger mit $\bar k = \frac{k_1 + k_2}{2}$, $\lambda_T = 2\pi/\bar k$.`),
    falsch: [o(2 * c / (f1 + f2), T`Ohne Dispersion $\lambda = c/\bar f$ gerechnet, $b$ vergessen.`), o(ls, T`Das ist die Schwebungswellenl\u00e4nge $2\pi/\lvert k_2 - k_1\rvert$.`), o(2 * PI / (k1 + k2), T`$k_1 + k_2$ nicht halbiert.`), o(2 * PI * c / (PI * (f1 + f2) + b), T`$b$ addiert statt abgezogen.`)],
    hinweis: T`Phasengeschwindigkeit $\omega/k$, Gruppengeschwindigkeit $d\omega/dk = c$, Skript Wellen S. 45 bis 47 (FS 2022 Pr\u00fcfung 2, Aufgabe 3c).`,
    zw: T`$k_1 = ${f4(k1)}\,\mathrm{m^{-1}}$, $k_2 = ${f4(k2)}\,\mathrm{m^{-1}}$`,
    weg: [T`$k_i = \frac{2\pi f_i - b}{c}$: $k_1 = ${f4(k1)}$, $k_2 = ${f4(k2)}\,\mathrm{m^{-1}}$.`, T`$\lambda_T = \frac{2\pi}{\bar k} = ${Q(lt, 'm', 4)}$, $\lambda_S = \frac{2\pi}{\lvert\Delta k\rvert} = ${Q(ls, 'm')}$, $v_g = c$.`],
    chk: {orakel: 'lt_disp', c, b, f1, f2, tol: 0.005}, tol: 0.005, min: 3});
};
GEN.a_disp = () => { const f1 = pick([1600, 1000, 500]); return B.adisp({c: pick([1000, 983, 340]), b: pick([200, 500, 1000]), f1, f2: f1 + pick([20, 50])}); };

const AUSB = [
  {f: 'Wann liegt Dispersion vor?', ok: ['Wenn die Phasengeschwindigkeit von der Frequenz abh\u00e4ngt', T`Dann ist $v_g = \frac{d\omega}{dk} \ne \frac\omega k$, ein Wellenpaket zerfliesst.`],
    falsch: [['Wenn die Welle ged\u00e4mpft wird', 'D\u00e4mpfung ist etwas anderes.'], ['Wenn die Welle reflektiert wird', 'Nein.'], ['Bei jeder harmonischen Welle', 'Eine einzelne harmonische Welle zeigt keine Formver\u00e4nderung.']],
    h: 'Skript Wellen S. 45 bis 47.', z: T`$c = c(\omega)$`},
  {f: T`Was gilt f\u00fcr $\omega(k) = ck + b$ mit $b \ne 0$?`, ok: [T`$v_g = c$, die Phasengeschwindigkeit $\frac\omega k = c + \frac bk$ ist gr\u00f6sser`, T`$v_g = \frac{d\omega}{dk}$.`],
    falsch: [[T`$v_g = v_{ph} = c$`, T`Nur f\u00fcr $b = 0$.`], [T`$v_g = c + b$`, 'Einheiten passen nicht.'], ['Es gibt keine Gruppengeschwindigkeit', 'Doch, sie ist konstant c.']],
    h: 'Skript Wellen S. 46, Gleichungen 3.18 und 3.19.', z: T`$v_g = \frac{d\omega}{dk}$`}
];
GEN.a_begriff = () => ausListe('ausbr', AUSB);

// ---------- Wellen Kap. 3.2: Interferenz ----------
B.igang = ({s1, s2, f, c}) => {
  const lam = c / f, g = Math.abs(s1 - s2) / lam, fak = 4 * Math.cos(PI * g) ** 2, o = OZ(3);
  return sc('interf', {
    frage: T`Zwei gleiche, gleichphasige Lautsprecher senden $f = ${Q(f, 'Hz')}$ ($c = ${Q(c, 'm/s')}$). Ein Mikrofon ist $${Q(s1, 'm')}$ vom einen und $${Q(s2, 'm')}$ vom anderen entfernt. Gleiche Amplituden am Mikrofon angenommen: das Wievielfache der Intensit\u00e4t eines Lautsprechers misst es?`,
    ok: o(fak, T`$I = 4I_1\cos^2(\frac{\pi\Delta}{\lambda})$ mit dem Gangunterschied $\Delta$.`),
    falsch: [o(2, 'Inkoh\u00e4rent addiert, gilt nicht f\u00fcr gleichphasige Quellen gleicher Frequenz.'), o(2 * Math.abs(Math.cos(PI * g)), 'Amplitudenfaktor statt Intensit\u00e4tsfaktor.'), o(4 * Math.cos(2 * PI * g) ** 2, T`$\cos^2(2\pi\Delta/\lambda)$, der halbe Winkel fehlt.`), o(4, 'Immer konstruktiv angenommen.'), o(0, 'Immer destruktiv angenommen.')],
    hinweis: T`$\Delta = \lvert s_1 - s_2\rvert$, konstruktiv bei $\Delta = n\lambda$, destruktiv bei $(n + \frac12)\lambda$, Skript Wellen S. 57 bis 64.`,
    zw: T`$\lambda = ${Q(lam, 'm')}$, $\Delta/\lambda = ${f4(g)}$`,
    weg: [T`$\lambda = c/f = ${Q(lam, 'm', 4)}$, $\Delta = ${Q(Math.abs(s1 - s2), 'm')}$, $\Delta/\lambda = ${f4(g)}$.`, T`$\hat\psi = 2\hat\psi_1\lvert\cos(\pi\Delta/\lambda)\rvert$, $I/I_1 = 4\cos^2(\pi\cdot${f4(g)}) = ${f4(fak)}$.`],
    chk: {orakel: 'i_gang', s1, s2, f, c, tol: 0.03}, tol: 0.03, min: 2});
};
GEN.i_gang = () => B.igang({s1: pick([3, 4.75, 5, 6]), s2: pick([3.5, 4, 5.25, 5.5, 6.5]), f: pick([340, 425, 680, 500]), c: 340});

B.ilaut = ({P, d, s, f, koh}) => {
  const I1 = P / (4 * PI * s * s), I2 = P / (4 * PI * (d - s) ** 2), lam = 340 / f, dlt = Math.abs(d - 2 * s);
  const Ik = koh ? I1 + I2 + 2 * Math.sqrt(I1 * I2) * Math.cos(2 * PI * dlt / lam) : I1 + I2;
  const L = 10 * Math.log10(Ik / 1e-12), o = O('dB', 1, 3);
  const inc = 10 * Math.log10((I1 + I2) / 1e-12), kon = 10 * Math.log10((Math.sqrt(I1) + Math.sqrt(I2)) ** 2 / 1e-12);
  return sc('interf', {
    frage: T`Zwei kleine Kugellautsprecher, je $P = ${Q(P * 1000, 'mW')}$, stehen $d = ${Q(d, 'm')}$ auseinander. Ein Punkt auf der Verbindungslinie liegt $s = ${Q(s, 'm')}$ vom linken entfernt. Welcher Schallintensit\u00e4tspegel herrscht dort, wenn die Lautsprecher ${koh ? T`synchron mit $${Q(f, 'Hz')}$ senden ($c = 340\,\mathrm{m/s}$)` : 'inkoh\u00e4rent senden'}?`,
    ok: o(L, koh ? T`Koh\u00e4rent: $I = I_1 + I_2 + 2\sqrt{I_1I_2}\cos(k\Delta)$.` : T`Inkoh\u00e4rent: Intensit\u00e4ten addieren.`),
    falsch: [koh ? o(inc, 'Inkoh\u00e4rent addiert, die Interferenz vergessen.') : o(kon, 'Koh\u00e4rent und konstruktiv addiert.'), o(10 * Math.log10(I1 / 1e-12), 'Nur der n\u00e4here Lautsprecher.'),
      o(10 * Math.log10(2 * P / (4 * PI * s * s) / 1e-12), 'Beide im Abstand s angenommen.'), o(20 * Math.log10(Ik / 1e-12), T`$20\log$ statt $10\log$ f\u00fcr Intensit\u00e4ten.`), o(10 * Math.log10(P / (2 * PI * s * s) / 1e-12) + 3, 'Halbkugel statt Kugel.')],
    hinweis: T`Kugelwelle $I = \frac{P}{4\pi r^2}$, $L_I = 10\log\frac{I}{10^{-12}\,\mathrm{W/m^2}}$, Skript Wellen S. 61 bis 64, 78 bis 79 (FS 2022 Pr\u00fcfung 2, Aufgabe 4).`,
    zw: T`$I_1 = ${zahl(I1, 4)}\,\mathrm{W/m^2}$, $I_2 = ${zahl(I2, 4)}\,\mathrm{W/m^2}$`,
    weg: [T`$I_1 = \frac{P}{4\pi s^2} = ${zahl(I1, 4)}$, $I_2 = \frac{P}{4\pi(d - s)^2} = ${zahl(I2, 4)}\,\mathrm{W/m^2}$.`,
      koh ? T`$\Delta = \lvert d - 2s\rvert = ${Q(dlt, 'm')}$, $\lambda = ${Q(lam, 'm')}$, $\cos(2\pi\Delta/\lambda) = ${f4(Math.cos(2 * PI * dlt / lam))}$.` : 'Inkoh\u00e4rent: kein Interferenzterm.',
      T`$I = ${zahl(Ik, 4)}\,\mathrm{W/m^2}$, $L_I = ${Q(L, 'dB', 4)}$.`],
    chk: {orakel: 'l_laut', P, d, s, f, koh, tol: 0.003}, tol: 0.003, min: 3});
};
GEN.i_laut = () => B.ilaut({P: pick([0.45, 0.2, 1]), d: 10, s: pick([4.75, 4, 3, 4.5]), f: pick([680, 340, 170]), koh: pick([true, false])});

const INT = [
  {f: 'Welche Bedingung braucht station\u00e4re Interferenz zweier Wellen?', ok: ['Koh\u00e4renz: gleiche Frequenz und feste Phasenbeziehung', 'Sonst mittelt sich der Interferenzterm weg.'],
    falsch: [['Gleiche Amplitude', 'Hilft f\u00fcr vollst\u00e4ndige Ausl\u00f6schung, ist aber nicht n\u00f6tig.'], ['Gleiche Ausbreitungsrichtung', 'Nein, auch gegenl\u00e4ufige Wellen interferieren.'], ['Gleiche Quelle', 'Zwei synchron gesteuerte Lautsprecher reichen.']],
    h: 'Skript Wellen S. 48 bis 57.', z: 'feste Phasenbeziehung'},
  {f: 'Was ergibt die \u00dcberlagerung zweier inkoh\u00e4renter Schallquellen gleicher Intensit\u00e4t I?', ok: ['2I, also +3 dB', 'Inkoh\u00e4rent addieren sich die Intensit\u00e4ten.'],
    falsch: [['4I, also +6 dB', 'Das gilt nur f\u00fcr koh\u00e4rente, konstruktive Interferenz.'], ['Je nach Ort zwischen 0 und 4I', 'Das ist das koh\u00e4rente Interferenzmuster.'], ['I, der Pegel bleibt gleich', 'Nein.']],
    h: 'Skript Wellen S. 64 und 79.', z: T`$10\log 2 = 3.01\,\mathrm{dB}$`}
];
GEN.i_begriff = () => ausListe('interf', INT);

// ---------- Wellen Kap. 3.3 und 3.4: Schalldruck, Schnelle, Energiedichte, Intensit\u00e4t ----------
B.sdruck = ({psi, f, rho, c, art}) => {
  const w = 2 * PI * f, P = psi * w * rho * c, v = psi * w;
  if (art === 'p') {
    const o = O('Pa');
    return sc('schall', {
      frage: T`Eine ebene Schallwelle in Luft ($\rho = ${Q(rho, 'kg/m3')}$, $c = ${Q(c, 'm/s')}$) hat $f = ${Q(f, 'Hz')}$ und die Auslenkungsamplitude $\hat\psi = ${Q(psi * 1e6, 'um')}$. Wie gross ist die Schalldruckamplitude $\hat P$?`,
      ok: o(P, T`$\hat P = \hat\psi\,\omega\rho c = Z\hat v$.`),
      falsch: [o(psi * f * rho * c, T`Mit $f$ statt $\omega$.`), o(v, T`Das ist die Schnelle $\hat v$ in m/s.`), o(psi * w * w * rho * c, T`$\omega^2$ statt $\omega$.`), o(P / Math.SQRT2, T`Effektivwert $P_{eff}$.`)],
      hinweis: T`$P = -K\frac{\partial\psi}{\partial x}$ ergibt $\hat P = \hat\psi Kk = \hat\psi\omega\rho c$, Skript Wellen S. 65 (Gleichung 3.56).`,
      zw: T`$\omega = ${f4(w)}\,\mathrm{s^{-1}}$, $\rho c = ${Q(rho * c, 'Ns/m3')}$`,
      weg: [T`$\omega = ${f4(w)}\,\mathrm{s^{-1}}$, $\hat v = \hat\psi\omega = ${zahl(v, 4)}\,\mathrm{m/s}$.`, T`$\hat P = \rho c\,\hat v = ${Q(P, 'Pa')}$.`],
      chk: {orakel: 'p_schall', psi, f, rho, c}, min: 1});
  }
  const I = 0.5 * rho * c * v * v, o = O('W/m2', 1, 3);
  return sc('schall', {
    frage: T`Eine ebene Schallwelle in Luft ($\rho = ${Q(rho, 'kg/m3')}$, $c = ${Q(c, 'm/s')}$) hat $f = ${Q(f, 'Hz')}$ und $\hat\psi = ${Q(psi * 1e6, 'um')}$. Wie gross ist ihre Intensit\u00e4t?`,
    ok: o(I, T`$I = \frac12\rho c\,\omega^2\hat\psi^2 = \frac{P_{eff}^2}{\rho c}$.`),
    falsch: [o(2 * I, T`Faktor $\frac12$ vergessen (Scheitel statt Effektivwerte).`), o(0.5 * rho * v * v, T`Das ist die mittlere Energiedichte $\langle w\rangle$ in $\mathrm{J/m^3}$, nicht mal $c$ gerechnet.`), o(0.5 * rho * c * (psi * f) ** 2, T`Mit $f$ statt $\omega$.`), o(P * P / (rho * c), T`Mit $\hat P^2$ statt $P_{eff}^2$.`)],
    hinweis: T`$I = \langle w\rangle c$ mit $\langle w\rangle = \frac12\rho\omega^2\hat\psi^2$, Skript Wellen S. 67 bis 72.`,
    zw: T`$\hat v = ${zahl(v, 4)}\,\mathrm{m/s}$`,
    weg: [T`$\hat v = \hat\psi\omega = ${zahl(v, 4)}\,\mathrm{m/s}$, $\langle w\rangle = \frac12\rho\hat v^2 = ${zahl(0.5 * rho * v * v, 4)}\,\mathrm{J/m^3}$.`, T`$I = \langle w\rangle c = ${Q(I, 'W/m2')}$.`],
    chk: {orakel: 'i_schall', psi, f, rho, c}, min: 2});
};
GEN.sc_druck = () => B.sdruck({psi: pick([1e-6, 2e-6, 5e-6, 0.1e-6]), f: pick([440, 680, 1000, 2000]), rho: pick([1.1, 1.2, 1.15]), c: 340, art: pick(['p', 'I'])});

B.skugel = ({P, r, rho, c}) => {
  const I = P / (4 * PI * r * r), Pe = Math.sqrt(I * rho * c), o = O('Pa');
  return sc('schall', {
    frage: T`Eine kleine Quelle strahlt $P = ${Q(P, 'W')}$ als Kugelwelle ab. Wie gross ist der effektive Schalldruck in $r = ${Q(r, 'm')}$ Abstand? Luft: $\rho = ${Q(rho, 'kg/m3')}$, $c = ${Q(c, 'm/s')}$.`,
    ok: o(Pe, T`$I = \frac{P}{4\pi r^2} = \frac{P_{eff}^2}{\rho c}$.`),
    falsch: [o(Math.sqrt(2 * I * rho * c), T`Das ist die Amplitude $\hat P = \sqrt2P_{eff}$.`), o(I * rho * c, 'Wurzel vergessen.'), o(Math.sqrt(P / (4 * PI * r) * rho * c), T`Nur durch $r$ statt $r^2$.`), o(Math.sqrt(P / (2 * PI * r * r) * rho * c), 'Halbkugel angenommen.')],
    hinweis: T`Leistung verteilt sich auf $4\pi r^2$, Skript Wellen S. 70 bis 74.`,
    zw: T`$I = ${zahl(I, 4)}\,\mathrm{W/m^2}$`,
    weg: [T`$I = \frac{${fZ(P)}}{4\pi\cdot${fZ(r)}^2} = ${zahl(I, 4)}\,\mathrm{W/m^2}$.`, T`$P_{eff} = \sqrt{I\rho c} = ${Q(Pe, 'Pa')}$.`],
    chk: {orakel: 'pe_kugel', P, r, rho, c}, min: 2});
};
GEN.sc_kugel = () => B.skugel({P: pick([0.45, 1, 3.2, 300]), r: pick([5, 10, 25, 50]), rho: pick([1.1, 1.2]), c: 340});

const SCH = [
  {f: 'Wie stehen Schalldruck und Schnelle in einer laufenden ebenen Welle zueinander?', ok: [T`In Phase, $P = \rho c\,v$`, 'Gleichung 3.64. In der stehenden Welle sind sie um 90\u00b0 verschoben.'],
    falsch: [['Um 90\u00b0 verschoben', 'Das gilt f\u00fcr die stehende Welle.'], ['Gegenphasig', 'Nicht bei Ausbreitung in +x.'], ['Der Druck ist proportional zur Auslenkung', T`Er ist proportional zu $-\partial\psi/\partial x$.`]],
    h: 'Skript Wellen S. 65 bis 66.', z: T`$P = Zv$, $Z = \rho c$`},
  {f: 'Wie f\u00e4llt die Intensit\u00e4t einer Kugelwelle mit dem Abstand?', ok: [T`Mit $1/r^2$, die Amplitude mit $1/r$`, 'Die Leistung verteilt sich auf die Kugelfl\u00e4che.'],
    falsch: [[T`Mit $1/r$`, 'Das gilt f\u00fcr die Amplitude.'], ['Gar nicht', 'Das gilt f\u00fcr die ebene Welle ohne D\u00e4mpfung.'], ['Exponentiell', 'Nur mit D\u00e4mpfung zus\u00e4tzlich.']],
    h: 'Skript Wellen S. 40 und 70 bis 74.', z: T`$I = \frac{P}{4\pi r^2}$`}
];
GEN.sc_begriff = () => ausListe('schall', SCH);

// ---------- Wellen Kap. 3.5: Pegel ----------
const lg = Math.log10;
B.pgadd = ({L1, L2}) => {
  const L = 10 * lg(10 ** (L1 / 10) + 10 ** (L2 / 10)), o = O('dB', 1, 3);
  return sc('pegel', {
    frage: T`Zwei inkoh\u00e4rente Quellen erzeugen am selben Ort einzeln $L_1 = ${Q(L1, 'dB')}$ und $L_2 = ${Q(L2, 'dB')}$. Welcher Pegel ergibt sich zusammen?`,
    ok: o(L, T`Intensit\u00e4ten addieren: $L = 10\log(10^{L_1/10} + 10^{L_2/10})$.`),
    falsch: [o(L1 + L2, 'Pegel addiert, Logarithmen addiert man nicht.'), o(Math.max(L1, L2) + 3, T`Immer $+3\,\mathrm{dB}$, gilt nur bei gleichen Pegeln.`), o(20 * lg(10 ** (L1 / 20) + 10 ** (L2 / 20)), 'Wie koh\u00e4rent konstruktiv (Dr\u00fccke addiert).'), o((L1 + L2) / 2 + 3, 'Mittelwert plus 3 dB.')],
    hinweis: T`$L_{tot} = 10\log\left(\frac{I_1 + I_2}{I_0}\right)$, Skript Wellen S. 79 (Gleichung 3.115).`,
    zw: T`$10^{L_1/10} = ${zahl(10 ** (L1 / 10), 4)}$, $10^{L_2/10} = ${zahl(10 ** (L2 / 10), 4)}$`,
    weg: [T`$\frac{I_1}{I_0} = 10^{${fZ(L1)}/10}$, $\frac{I_2}{I_0} = 10^{${fZ(L2)}/10}$.`, T`$L = 10\log(${zahl(10 ** (L1 / 10) + 10 ** (L2 / 10), 4)}) = ${Q(L, 'dB', 4)}$.`],
    chk: {orakel: 'l_add', L1, L2, tol: 0.003}, tol: 0.003, min: 1});
};
GEN.pg_add = () => { const L1 = pick([60, 70, 78, 85]), d = pick([0, 3, 5, 10]); return B.pgadd({L1, L2: L1 - d}); };

B.pgabst = ({L1, r1, r2}) => {
  const L2 = L1 - 20 * lg(r2 / r1), o = O('dB', 1, 3);
  return sc('pegel', {
    frage: T`Eine Kugelquelle erzeugt in $r_1 = ${Q(r1, 'm')}$ den Pegel $${Q(L1, 'dB')}$. Welcher Pegel herrscht in $r_2 = ${Q(r2, 'm')}$ (ohne D\u00e4mpfung)?`,
    ok: o(L2, T`$I \propto 1/r^2$: $L_2 = L_1 - 20\log\frac{r_2}{r_1}$.`),
    falsch: [o(L1 - 10 * lg(r2 / r1), T`$10\log$, das w\u00e4re $I \propto 1/r$.`), o(L1 * r1 / r2, 'Pegel proportional zu 1/r gerechnet.'), o(L1 - 6 * (r2 / r1 - 1), T`$6\,\mathrm{dB}$ pro Meter statt pro Abstandsverdopplung.`), o(L1 - 20 * lg(r2 - r1), 'Mit der Differenz statt dem Verh\u00e4ltnis.')],
    hinweis: T`Abstand verdoppeln: $-6\,\mathrm{dB}$, Skript Wellen S. 74 bis 79.`,
    zw: T`$\frac{r_2}{r_1} = ${f4(r2 / r1)}$`,
    weg: [T`$\Delta L = 10\log\frac{I_2}{I_1} = 20\log\frac{r_1}{r_2} = ${zahl(-20 * lg(r2 / r1), 4)}\,\mathrm{dB}$.`, T`$L_2 = ${Q(L2, 'dB', 4)}$.`],
    chk: {orakel: 'l_abst', L1, r1, r2, tol: 0.003}, tol: 0.003, min: 1});
};
GEN.pg_abst = () => B.pgabst({L1: pick([78, 85, 99.8, 110]), r1: pick([1, 10, 25]), r2: pick([50, 75, 100, 200])});

B.pgdruck = ({pe}) => {
  const L = 20 * lg(pe / 20e-6), o = O('dB', 1, 3);
  return sc('pegel', {
    frage: T`Ein Mikrofon misst den effektiven Schalldruck $P_{eff} = ${Q(pe * 1000, 'mPa')}$. Wie gross ist der Schalldruckpegel?`,
    ok: o(L, T`$L_p = 20\log\frac{P_{eff}}{20\,\mu\mathrm{Pa}}$.`),
    falsch: [o(10 * lg(pe / 20e-6), T`$10\log$ bei einer Feldgr\u00f6sse.`), o(20 * lg(pe / 1e-12), 'Mit dem Intensit\u00e4ts-Bezugswert.'), o(20 * lg(pe * Math.SQRT2 / 20e-6), 'Mit der Amplitude statt dem Effektivwert.'), o(20 * lg(pe / 2e-4), 'Bezugswert falsch umgerechnet (200 \u00b5Pa).')],
    hinweis: T`Bezugsschalldruck $P_{HS} = 20\,\mu\mathrm{Pa}$ (H\u00f6rschwelle bei 1 kHz), Skript Wellen S. 75 bis 77.`,
    zw: T`$\frac{P_{eff}}{P_{HS}} = ${zahl(pe / 20e-6, 4)}$`,
    weg: [T`$\frac{P_{eff}}{20\,\mu\mathrm{Pa}} = ${zahl(pe / 20e-6, 4)}$.`, T`$L_p = 20\log(${zahl(pe / 20e-6, 4)}) = ${Q(L, 'dB', 4)}$.`],
    chk: {orakel: 'l_druck', pe, tol: 0.003}, tol: 0.003, min: 1});
};
GEN.pg_druck = () => B.pgdruck({pe: pick([0.343, 0.02, 0.1, 1, 2, 0.5])});

const PEG = [
  {f: 'Warum steht beim Schalldruckpegel 20 log, beim Intensit\u00e4tspegel 10 log?', ok: [T`$I \propto P_{eff}^2$, und $10\log(x^2) = 20\log x$`, 'Beide Pegel sind f\u00fcr eine ebene Welle fast gleich.'],
    falsch: [['Weil Druck doppelt so wichtig ist', 'Nein.'], ['Weil die Bezugswerte verschieden sind', 'Sie sind verschieden, aber das erkl\u00e4rt den Faktor nicht.'], ['Weil der Druck eine Vektorgr\u00f6sse ist', 'Gerade umgekehrt, die Intensit\u00e4t hat eine Richtung.']],
    h: 'Skript Wellen S. 75 bis 78.', z: T`$L_p = 10\log\frac{P_{eff}^2}{P_{HS}^2}$`},
  {f: 'Wie viele gleich laute, inkoh\u00e4rente Quellen braucht es f\u00fcr +10 dB?', ok: ['10', T`$10\log N = 10 \Rightarrow N = 10$.`],
    falsch: [['2', 'Das gibt +3 dB.'], ['4', 'Das gibt +6 dB.'], ['100', 'Das gibt +20 dB.']],
    h: 'Skript Wellen S. 79, Beispiel mit 50 Quellen.', z: T`$\Delta L = 10\log N$`}
];
GEN.pg_begriff = () => ausListe('pegel', PEG);

// ---------- Wellen Kap. 3.6 und 3.7: Impedanz, Reflexion, Transmission ----------
const MAT = {Luft: [343, 1.2], Wasser: [1550, 1000], Glas: [4500, 2500], PMMA: [2700, 1190], Hartgummi: [1570, 1100], Blei: [1300, 11350], Stahl: [5900, 7850], Beton: [3800, 2400], Gewebe: [1540, 1060]};
const Zm = n => MAT[n][0] * MAT[n][1];
const matT = n => T`${n} ($c = ${fZ(MAT[n][0])}\,\mathrm{m/s}$, $\rho = ${fZ(MAT[n][1])}\,\mathrm{kg/m^3}$)`;
B.grt = ({m1, m2, art}) => {
  const Z1 = Zm(m1), Z2 = Zm(m2), R = ((Z1 - Z2) / (Z1 + Z2)) ** 2, Tt = 1 - R;
  const o = (w, warum) => ({text: M(T`${zahl(w * 100, 3)}\,\%`), wert: w, warum});
  const ziel = art === 'T' ? Tt : R;
  return sc('grenz', {
    frage: T`Eine Longitudinalwelle trifft senkrecht von ${matT(m1)} auf ${matT(m2)}. Wie gross ist der ${art === 'T' ? 'Transmissionsgrad' : 'Reflexionsgrad'} (Intensit\u00e4t)?`,
    ok: o(ziel, T`$R = \left(\frac{Z_1 - Z_2}{Z_1 + Z_2}\right)^2$, $T = \frac{4Z_1Z_2}{(Z_1 + Z_2)^2}$, $Z = \rho c$.`),
    falsch: [o(art === 'T' ? R : Tt, 'R und T vertauscht.'), o(art === 'T' ? 2 * Z2 / (Z1 + Z2) : Math.abs(Z1 - Z2) / (Z1 + Z2), 'Amplitudenfaktor statt Intensit\u00e4tsgrad (nicht quadriert).'),
      o(art === 'T' ? 4 * MAT[m1][0] * MAT[m2][0] / (MAT[m1][0] + MAT[m2][0]) ** 2 : ((MAT[m1][0] - MAT[m2][0]) / (MAT[m1][0] + MAT[m2][0])) ** 2, T`Nur mit den Geschwindigkeiten statt $Z = \rho c$.`),
      o(art === 'T' ? Math.min(Z1, Z2) / Math.max(Z1, Z2) : 1 - Math.min(Z1, Z2) / Math.max(Z1, Z2), T`Einfaches Verh\u00e4ltnis $Z_1/Z_2$.`)],
    hinweis: T`Schallkennimpedanz $Z = \rho c$, Skript Wellen S. 80 und 95 bis 99 (FS 2022 Pr\u00fcfung 2, Aufgabe 5).`,
    zw: T`$Z_1 = ${zahl(Z1, 4)}$, $Z_2 = ${zahl(Z2, 4)}\,\mathrm{Ns/m^3}$`,
    weg: [T`$Z_1 = \rho_1c_1 = ${zahl(Z1, 4)}$, $Z_2 = ${zahl(Z2, 4)}\,\mathrm{Ns/m^3}$.`, T`$R = ${zahl(R, 4)}$, $T = 1 - R = ${zahl(Tt, 4)}$.`],
    chk: {orakel: art === 'T' ? 't_grenz' : 'r_grenz', Z1, Z2, tol: 0.01}, tol: 0.01, min: 2});
};
const MPAARE = [['Wasser', 'Glas'], ['Luft', 'Wasser'], ['Wasser', 'Blei'], ['Gewebe', 'Luft'], ['Wasser', 'PMMA'], ['Luft', 'Beton'], ['Stahl', 'Wasser']];
GEN.gr_rt = () => { const [m1, m2] = pick(MPAARE); return B.grt({m1, m2, art: pick(['T', 'R'])}); };

B.ganpass = ({m1, mz, m3}) => {
  const Z1 = Zm(m1), Z2 = Zm(mz), Z3 = Zm(m3), Tf = (a, b) => 4 * a * b / (a + b) ** 2, tot = Tf(Z1, Z2) * Tf(Z2, Z3), direkt = Tf(Z1, Z3);
  const o = (w, warum) => ({text: M(T`${zahl(w * 100, 3)}\,\%`), wert: w, warum});
  return sc('grenz', {
    frage: T`Zwischen ${matT(m1)} und ${matT(m3)} wird eine Schicht aus ${matT(mz)} eingef\u00fcgt. Wie gross ist der gesamte Transmissionsgrad (Mehrfachreflexionen vernachl\u00e4ssigt)?`,
    ok: o(tot, T`$T = T_{12}\cdot T_{23}$, jede Grenzfl\u00e4che einzeln.`),
    falsch: [o(direkt, 'Das ist ohne Zwischenschicht.'), o(Tf(Z1, Z2) + Tf(Z2, Z3) - 1, 'Grade addiert statt multipliziert.'), o(Math.sqrt(tot), 'Wurzel gezogen.'), o(Tf(Z1, Z2), 'Nur die erste Grenzfl\u00e4che.')],
    hinweis: T`Die beste Zwischenschicht hat $Z_2 \approx \sqrt{Z_1Z_3}$, Skript Wellen S. 100 bis 101 (FS 2022 Pr\u00fcfung 2, Aufgabe 5b).`,
    zw: T`$T_{12} = ${zahl(Tf(Z1, Z2), 4)}$, $T_{23} = ${zahl(Tf(Z2, Z3), 4)}$`,
    weg: [T`$Z_1 = ${zahl(Z1, 4)}$, $Z_2 = ${zahl(Z2, 4)}$, $Z_3 = ${zahl(Z3, 4)}\,\mathrm{Ns/m^3}$.`, T`$T_{12} = ${zahl(Tf(Z1, Z2), 4)}$, $T_{23} = ${zahl(Tf(Z2, Z3), 4)}$, $T = ${zahl(tot, 4)}$. Ohne Schicht: $${zahl(direkt, 4)}$.`],
    chk: {orakel: 't_anpass', Z1, Z2, Z3, tol: 0.01}, tol: 0.01, min: 3});
};
GEN.gr_anpass = () => B.ganpass(pick([{m1: 'Wasser', mz: 'PMMA', m3: 'Glas'}, {m1: 'Wasser', mz: 'Hartgummi', m3: 'Glas'}, {m1: 'Wasser', mz: 'Blei', m3: 'Glas'}, {m1: 'Gewebe', mz: 'Wasser', m3: 'Stahl'}]));

const GRZ = [
  {f: 'Was passiert an einer Grenzfl\u00e4che mit stark verschiedener Impedanz?', ok: ['Fast alles wird reflektiert', T`$R \to 1$ f\u00fcr $Z_1 \ll Z_2$ oder $Z_1 \gg Z_2$, etwa Luft und Wasser.`],
    falsch: [['Fast alles wird durchgelassen', 'Das gilt bei angepassten Impedanzen.'], ['Die Frequenz \u00e4ndert sich', 'Die Frequenz bleibt, die Wellenl\u00e4nge \u00e4ndert sich.'], ['Die Welle wird absorbiert', 'Absorption ist ein anderer Effekt.']],
    h: 'Skript Wellen S. 98 bis 99.', z: T`$R = \left(\frac{Z_1 - Z_2}{Z_1 + Z_2}\right)^2$`},
  {f: 'Wann wird eine Welle mit Phasensprung (hart) reflektiert?', ok: ['Beim \u00dcbergang zum Medium mit gr\u00f6sserer Impedanz, festes Ende', T`$r = \frac{Z_1 - Z_2}{Z_1 + Z_2} < 0$: Phasensprung $\pi$ der Auslenkung.`],
    falsch: [['Beim \u00dcbergang zum Medium mit kleinerer Impedanz', 'Das ist die weiche Reflexion ohne Sprung.'], ['Immer', 'Nein.'], ['Nie, Phasenspr\u00fcnge gibt es nur bei Licht', 'Auch Seilwellen am festen Ende springen.']],
    h: 'Skript Wellen S. 96.', z: 'festes Ende = Knoten'},
  {f: 'Warum verwendet man beim Ultraschall ein Gel zwischen Sonde und Haut?', ok: ['Es verdr\u00e4ngt die Luft, deren Impedanz viel kleiner ist; sonst w\u00fcrde fast alles reflektiert', 'Impedanzanpassung.'],
    falsch: [['Damit die Sonde gleitet', 'Ein Nebeneffekt.'], ['Damit der Schall schneller wird', 'Nein.'], ['Um die Frequenz zu senken', 'Nein.']],
    h: 'Skript Wellen S. 100 bis 101.', z: T`$Z_{Luft} \approx 410\,\mathrm{Ns/m^3}$`}
];
GEN.gr_begriff = () => ausListe('grenz', GRZ);

// ---------- Wellen Kap. 3.8: stehende Wellen ----------
B.stsaite = ({l, F, mu, n}) => {
  const c = Math.sqrt(F / mu), fn = n * c / (2 * l), o = O('Hz');
  return sc('steh', {
    frage: T`Eine beidseitig eingespannte Saite: $\ell = ${Q(l * 100, 'cm')}$, $F = ${Q(F, 'N')}$, $\mu = ${Q(mu * 1000, 'g/m')}$. Welche Frequenz hat die ${n}. Harmonische?`,
    ok: o(fn, T`Knoten an beiden Enden: $\lambda_n = \frac{2\ell}{n}$, $f_n = \frac{nc}{2\ell}$.`),
    falsch: [o(n * c / (4 * l), T`Wie Knoten und Bauch: $\frac{nc}{4\ell}$.`), o(n * c / l, 'Mit $\\lambda_n = \\ell/n$.'), o(c / (2 * l), 'Die Grundfrequenz statt der n-ten Harmonischen.'), o(n * F / (2 * l * mu), 'Wurzel bei c vergessen.')],
    hinweis: T`$c = \sqrt{F/\mu}$, Bedingung (3.192), Skript Wellen S. 106 bis 107.`,
    zw: T`$c = ${Q(c, 'm/s')}$`,
    weg: [T`$c = \sqrt{F/\mu} = ${Q(c, 'm/s', 4)}$.`, T`$f_${n} = \frac{${n}\cdot${f4(c)}}{2\cdot${fZ(l)}} = ${Q(fn, 'Hz')}$.`],
    chk: {orakel: 'f_saite', l, F, mu, n}, min: 2});
};
GEN.st_saite = () => B.stsaite({l: pick([0.65, 0.5, 1, 0.33]), F: pick([50, 70, 100, 120]), mu: pick([0.0005, 0.001, 0.005]), n: pick([1, 2, 3])});

B.strohr = ({l, c, art}) => {
  const f1 = art === 'offen' ? c / (2 * l) : c / (4 * l), o = O('Hz');
  return sc('steh', {
    frage: T`Eine Pfeife der L\u00e4nge $\ell = ${Q(l * 100, 'cm')}$ ist ${art === 'offen' ? 'an beiden Enden offen' : 'an einem Ende geschlossen'} ($c = ${Q(c, 'm/s')}$). Wie gross ist der Grundton?`,
    ok: o(f1, art === 'offen' ? T`Bauch an beiden Enden: $\lambda_1 = 2\ell$.` : T`Knoten am geschlossenen, Bauch am offenen Ende: $\lambda_1 = 4\ell$.`),
    falsch: [o(art === 'offen' ? c / (4 * l) : c / (2 * l), 'Randbedingungen verwechselt.'), o(c / l, T`$\lambda_1 = \ell$.`), o(3 * c / (4 * l), 'Die dritte Harmonische.'), o(c * l, 'Multipliziert statt dividiert.')],
    hinweis: T`Offenes Ende: Druckknoten, Schnellebauch. Geschlossenes Ende: Schnelleknoten. Skript Wellen S. 105 bis 107 (Beispiel 3.25).`,
    zw: T`$\lambda_1 = ${art === 'offen' ? '2' : '4'}\ell = ${Q((art === 'offen' ? 2 : 4) * l, 'm')}$`,
    weg: [T`$\lambda_1 = ${art === 'offen' ? '2' : '4'}\ell = ${Q((art === 'offen' ? 2 : 4) * l, 'm')}$.`, T`$f_1 = c/\lambda_1 = ${Q(f1, 'Hz')}$${art === 'offen' ? ', Obert\u00f6ne alle Vielfachen.' : ', nur ungerade Harmonische.'}`],
    chk: {orakel: 'f_rohr', l, c, art}, min: 1});
};
GEN.st_rohr = () => B.strohr({l: pick([0.25, 0.5, 0.85, 1.2, 4.25]), c: pick([340, 343]), art: pick(['offen', 'zu'])});

B.stpsi = ({A, k, w, art}) => {
  const c = w / k;
  if (art === 'c') {
    const o = O('m/s');
    return sc('steh', {
      frage: T`Stehende Welle auf einer Saite: $\psi(x, t) = ${Q(A, 'm')}\cdot\sin(${fZ(k)}\,\mathrm{m^{-1}}\cdot x)\cdot\cos(${fZ(w)}\,\mathrm{s^{-1}}\cdot t)$. Wie schnell laufen die beiden Wellen, aus denen sie besteht?`,
      ok: o(c, T`$c = \omega/k$, gleich wie f\u00fcr jede der beiden laufenden Wellen.`),
      falsch: [o(k / w, 'Kehrwert.'), o(A * w, T`Maximale Schnelle eines Bauchs $\hat\psi\omega$.`), o(c / 2, 'Halbiert, weil zwei Wellen.'), o(2 * c, 'Verdoppelt, weil zwei Wellen.')],
      hinweis: T`$\sin(kx)\cos(\omega t) = \frac12[\sin(kx - \omega t) + \sin(kx + \omega t)]$, Skript Wellen S. 102 bis 105 (MSP FS 2019, Aufgabe 3).`,
      zw: T`$\frac{\omega}{k}$`,
      weg: [T`$c = \frac{\omega}{k} = \frac{${fZ(w)}}{${fZ(k)}} = ${Q(c, 'm/s')}$.`],
      chk: {orakel: 'c_steh', w, k}, min: 1});
  }
  const d = PI / k, o = O('m');
  return sc('steh', {
    frage: T`Stehende Welle: $\psi(x, t) = ${Q(A, 'm')}\cdot\sin(${fZ(k)}\,\mathrm{m^{-1}}\cdot x)\cdot\cos(${fZ(w)}\,\mathrm{s^{-1}}\cdot t)$. Wie weit liegen zwei benachbarte Knoten auseinander?`,
    ok: o(d, T`Knoten bei $kx = n\pi$, Abstand $\frac\pi k = \frac\lambda2$.`),
    falsch: [o(2 * PI / k, T`Das ist $\lambda$.`), o(PI / (2 * k), T`$\lambda/4$, Abstand Knoten zu Bauch.`), o(1 / k, T`$1/k$ ohne $\pi$.`), o(PI * c / w * 2, 'Doppelt.')],
    hinweis: T`Knoten: $\sin(kx) = 0$, Skript Wellen S. 104.`,
    zw: T`$\lambda = \frac{2\pi}{k} = ${Q(2 * PI / k, 'm')}$`,
    weg: [T`$\lambda = \frac{2\pi}{k} = ${Q(2 * PI / k, 'm')}$.`, T`Knotenabstand $\frac\lambda2 = ${Q(d, 'm')}$. Mindestl\u00e4nge der Saite: ein Knotenabstand.`],
    chk: {orakel: 'd_knoten', k}, min: 1});
};
GEN.st_psi = () => B.stpsi({A: pick([0.5, 0.02, 0.1]), k: pick([0.025, 2, 6.28, 15.7]), w: pick([500, 100, 2000]), art: pick(['c', 'd'])});

B.stfolge = ({f1, ungerade, n}) => {
  const st = ungerade ? 2 : 1, fs = [n, n + st, n + 2 * st].map(i => i * f1), o = O('Hz');
  return sc('steh', {
    frage: T`Drei aufeinanderfolgende Resonanzfrequenzen einer Pfeife sind $${fs.map(x => Q(x, 'Hz')).join('$, $')}$. Wie gross ist die Grundfrequenz?`,
    ok: o(f1, ungerade ? T`Abstand $${fZ(2 * f1)}\,\mathrm{Hz}$, aber $${fZ(fs[0])}$ ist kein Vielfaches davon: nur ungerade Harmonische, einseitig geschlossen, $f_1 = \Delta f/2$.` : T`Alle Vielfachen von $\Delta f$: beidseitig offen (oder geschlossen), $f_1 = \Delta f$.`),
    falsch: [o(ungerade ? 2 * f1 : f1 / 2, ungerade ? T`$\Delta f$ als Grundfrequenz, das passt nur f\u00fcr alle Harmonischen.` : 'Halbiert, als w\u00e4ren es nur ungerade Harmonische.'), o(fs[0], 'Die tiefste angegebene ist nicht die Grundfrequenz.'),
      o(fs[0] / 3, 'Einfach durch 3 geteilt.'), o((fs[0] + fs[2]) / 2, 'Mittelwert.')],
    hinweis: T`Abstand bestimmen und pr\u00fcfen, ob die Frequenzen Vielfache davon sind. Skript Wellen S. 107 (Beispiel 3.26).`,
    zw: T`$\Delta f = ${Q(st * f1, 'Hz')}$`,
    weg: [T`$\Delta f = ${Q(st * f1, 'Hz')}$, $\frac{${fZ(fs[0])}}{\Delta f} = ${f4(fs[0] / (st * f1))}$.`, ungerade ? T`Nicht ganzzahlig, also ungerade Harmonische: $f_1 = \Delta f/2 = ${Q(f1, 'Hz')}$, $n = ${n}$.` : T`Ganzzahlig: $f_1 = \Delta f = ${Q(f1, 'Hz')}$.`],
    chk: {orakel: 'f_folge', fs}, min: 2});
};
GEN.st_folge = () => { const ungerade = pick([true, false]); return B.stfolge({f1: pick([262, 110, 85, 150]), ungerade, n: ungerade ? pick([3, 5, 7]) : pick([2, 3, 4])}); };

const STE = [
  {f: 'Wie entsteht eine stehende Welle?', ok: ['Aus zwei gegenl\u00e4ufigen Wellen gleicher Frequenz und Amplitude', 'Oft die einlaufende und die reflektierte Welle.'],
    falsch: [['Aus zwei Wellen verschiedener Frequenz', 'Das gibt eine laufende Schwebung.'], ['Wenn die Quelle stillsteht', 'Nein.'], ['Durch starke D\u00e4mpfung', 'Nein.']],
    h: 'Skript Wellen S. 102 bis 104.', z: T`$\psi = 2\hat\psi\sin(kx)\cos(\omega t)$`},
  {f: 'Transportiert eine stehende Welle Energie?', ok: ['Nein, im Mittel nicht: die Energie pendelt zwischen Knoten und B\u00e4uchen', T`Druck und Schnelle sind um $90^\circ$ verschoben, $\langle Pv\rangle = 0$.`],
    falsch: [['Ja, mit c in beide Richtungen gleichzeitig, also doppelt', 'Die Fl\u00fcsse heben sich auf.'], ['Ja, mit der Gruppengeschwindigkeit', 'Nein.'], ['Nur an den Knoten', 'An den Knoten ist die Schnelle null.']],
    h: 'Skript Wellen S. 102 bis 105 (MSP FS 2020, Aufgabe 3).', z: T`$\langle I\rangle = 0$`}
];
GEN.st_begriff = () => ausListe('steh', STE);

// ---------- Wellen Kap. 3.9: Dopplereffekt ----------
B.dq = ({f, v, c, art}) => {
  // art: 'qzu', 'qweg', 'bzu', 'bweg'
  const fb = art === 'qzu' ? f * c / (c - v) : art === 'qweg' ? f * c / (c + v) : art === 'bzu' ? f * (c + v) / c : f * (c - v) / c;
  const text = {qzu: 'Die Quelle f\u00e4hrt mit $v$ auf den ruhenden Beobachter zu', qweg: 'Die Quelle f\u00e4hrt mit $v$ vom ruhenden Beobachter weg', bzu: 'Der Beobachter f\u00e4hrt mit $v$ auf die ruhende Quelle zu', bweg: 'Der Beobachter f\u00e4hrt mit $v$ von der ruhenden Quelle weg'}[art];
  const quelle = art[0] === 'q', zu = art.endsWith('zu'), o = O('Hz');
  const falsch2 = quelle ? (zu ? f * (c + v) / c : f * (c - v) / c) : (zu ? f * c / (c - v) : f * c / (c + v));
  return sc('doppler', {
    frage: T`${text}, $v = ${Q(v * 3.6, 'km/h')}$, $f_Q = ${Q(f, 'Hz')}$, $c = ${Q(c, 'm/s')}$. Welche Frequenz h\u00f6rt der Beobachter?`,
    ok: o(fb, quelle ? T`Bewegte Quelle: die Wellenl\u00e4nge \u00e4ndert sich, $f_B = f_Q\frac{c}{c ${zu ? '-' : '+'} v}$.` : T`Bewegter Beobachter: die Relativgeschwindigkeit \u00e4ndert sich, $f_B = f_Q\frac{c ${zu ? '+' : '-'} v}{c}$.`),
    falsch: [o(falsch2, quelle ? 'Formel f\u00fcr den bewegten Beobachter verwendet.' : 'Formel f\u00fcr die bewegte Quelle verwendet.'), o(2 * f - fb, 'Vorzeichen vertauscht: n\u00e4hern erh\u00f6ht, entfernen senkt die Frequenz.'),
      o(quelle ? f * c / (c - (zu ? 1 : -1) * v * 3.6) : f * (c + (zu ? 1 : -1) * v * 3.6) / c, 'km/h nicht in m/s umgerechnet.'), o(f, 'Ohne Dopplereffekt.')],
    hinweis: T`Allgemein $f_B = f_Q\frac{c \pm v_B}{c \mp v_Q}$, oberes Vorzeichen bei Ann\u00e4herung. Skript Wellen S. 111 bis 115.`,
    zw: T`$v = ${Q(v, 'm/s')}$`,
    weg: [T`$v = ${Q(v, 'm/s', 4)}$.`, T`$f_B = ${Q(fb, 'Hz', 4)}$.`],
    chk: {orakel: 'f_doppler', f, v, c, art}, min: 1});
};
GEN.dp_q = () => B.dq({f: pick([300, 440, 1000, 680]), v: pick([66.67, 25, 33.33, 13.89]), c: 340, art: pick(['qzu', 'qweg', 'bzu', 'bweg'])});

B.dref = ({f, v, c}) => {
  // Reflektor entfernt sich mit v: erst bewegter Beobachter, dann bewegte Quelle
  const f1 = f * (c - v) / c, f2 = f1 * c / (c + v), df = f - f2, o = O('Hz');
  return sc('doppler', {
    frage: T`Ein Doppler-Ger\u00e4t sendet $f = ${Q(f / 1e6, 'MHz')}$ Ultraschall ins Gewebe ($c = ${Q(c, 'm/s')}$). Das Blut fliesst mit $v = ${Q(v * 100, 'cm/s')}$ von der Sonde weg. Welche Schwebungsfrequenz entsteht zwischen gesendetem und reflektiertem Signal?`,
    ok: o(df, T`Zweimal Doppler: Blut als bewegter Beobachter, dann als bewegte Quelle, $\Delta f \approx \frac{2v}{c}f$.`),
    falsch: [o(v / c * f, 'Nur einmal Doppler gerechnet.'), o(4 * v / c * f, 'Viermal.'), o(v * f, 'Nicht durch c geteilt.'), o(2 * v / c * f * 1000, 'Einheiten: cm/s falsch umgerechnet.')],
    hinweis: T`Der Reflektor empf\u00e4ngt $f_1$ und sendet $f_1$ als bewegte Quelle zur\u00fcck. Skript Wellen S. 111 bis 115 (MSP FS 2020, Aufgabe 7b).`,
    zw: T`$f_1 = ${zahl(f1, 8)}\,\mathrm{Hz}$`,
    weg: [T`Blut empf\u00e4ngt $f_1 = f\frac{c - v}{c}$, sendet zur\u00fcck $f_2 = f_1\frac{c}{c + v}$.`, T`$\Delta f = f - f_2 = ${Q(df, 'Hz', 4)} \approx \frac{2v}{c}f$.`],
    chk: {orakel: 'df_reflekt', f, v, c}, min: 2});
};
GEN.dp_ref = () => B.dref({f: pick([3.5e6, 2e6, 5e6]), v: pick([0.02, 0.1, 0.3, 0.5]), c: pick([1500, 1540])});

const DOP = [
  {f: 'Was \u00e4ndert sich f\u00fcr den ruhenden Beobachter, wenn sich die Quelle bewegt?', ok: ['Die Wellenl\u00e4nge, die Ausbreitungsgeschwindigkeit bleibt c', 'Die Wellenfronten werden vorne gestaucht.'],
    falsch: [['Die Ausbreitungsgeschwindigkeit', 'Das gilt f\u00fcr den bewegten Beobachter (Relativgeschwindigkeit).'], ['Nichts, nur die Lautst\u00e4rke', 'Nein.'], ['Die Frequenz der Quelle selbst', 'Die Quelle sendet unver\u00e4ndert.']],
    h: 'Skript Wellen S. 111 bis 114.', z: T`$\lambda' = \frac{c \mp v}{f_Q}$`},
  {f: 'Erzeugt Wind allein einen Dopplereffekt?', ok: ['Nein, wenn Quelle und Beobachter ruhen, bleibt die Frequenz gleich', T`Formal $v_Q = -v_B$ im Medium: die Faktoren heben sich auf.`],
    falsch: [['Ja, Wind von der Quelle her erh\u00f6ht die Frequenz', 'Die Laufzeit \u00e4ndert sich, die Frequenz nicht.'], ['Ja, Gegenwind senkt die Frequenz', 'Nein.'], ['Nur bei \u00dcberschall', 'Nein.']],
    h: 'Skript Wellen S. 114.', z: T`$v_Q = -v_B$`}
];
GEN.dp_begriff = () => ausListe('doppler', DOP);

// ---------- Wellen Kap. 4.1: Leitungen, Telegraphengleichung ----------
B.leit = ({Ls, Cs, art}) => {
  const c = 1 / Math.sqrt(Ls * Cs), Z = Math.sqrt(Ls / Cs);
  if (art === 'Z') {
    const o = O('Ohm');
    return sc('leitung', {
      frage: T`Eine verlustarme Leitung hat $L^* = ${Q(Ls * 1e9, 'nH/m')}$ und $C^* = ${Q(Cs * 1e12, 'pF/m')}$. Wie gross ist ihr Wellenwiderstand?`,
      ok: o(Z, T`$Z_W = \sqrt{L^*/C^*}$ f\u00fcr $R^* \to 0$.`),
      falsch: [o(Math.sqrt(Cs / Ls), 'Kehrwert.'), o(Ls / Cs, 'Wurzel vergessen.'), o(c, T`Das ist $c = 1/\sqrt{L^*C^*}$ in m/s.`), o(Math.sqrt(Ls / Cs) / 2, 'Halbiert.')],
      hinweis: T`Wellenimpedanz der Doppelleitung, Skript Wellen S. 129 bis 131.`,
      zw: T`$\frac{L^*}{C^*} = ${zahl(Ls / Cs, 4)}\,\mathrm{\Omega^2}$`,
      weg: [T`$Z_W = \sqrt{\frac{${zahl(Ls, 3)}}{${zahl(Cs, 3)}}} = ${Q(Z, 'Ohm')}$.`],
      chk: {orakel: 'z_leit', Ls, Cs}, min: 1});
  }
  const vf = c / 299792458, er = 1 / (vf * vf), o = OZ(3);
  return sc('leitung', {
    frage: T`Ein Koaxialkabel hat $L^* = ${Q(Ls * 1e9, 'nH/m')}$ und $C^* = ${Q(Cs * 1e12, 'pF/m')}$ ($\mu_r = 1$). Welche Dielektrizit\u00e4tszahl hat das Isolationsmaterial?`,
    ok: o(er, T`$c = \frac{1}{\sqrt{L^*C^*}} = \frac{c_0}{\sqrt{\varepsilon_r}}$, Verk\u00fcrzungsfaktor $\frac{c}{c_0} = \frac{1}{\sqrt{\varepsilon_r}}$.`),
    falsch: [o(1 / vf, T`Nur $c_0/c$, nicht quadriert.`), o(vf * vf, 'Kehrwert.'), o(vf, 'Das ist der Verk\u00fcrzungsfaktor.'), o(er * 2, 'Verdoppelt.')],
    hinweis: T`$c = 1/\sqrt{\varepsilon\mu}$ und $c = 1/\sqrt{L^*C^*}$, Skript Wellen S. 120 bis 123 und S. 42 (Gleichung 3.5), MSP FS 2019, Aufgabe 5a.`,
    zw: T`$c = ${zahl(c, 4)}\,\mathrm{m/s}$, $\frac{c}{c_0} = ${f4(vf)}$`,
    weg: [T`$c = \frac{1}{\sqrt{L^*C^*}} = ${zahl(c, 4)}\,\mathrm{m/s}$, Verk\u00fcrzungsfaktor $${f4(vf)}$.`, T`$\varepsilon_r = \left(\frac{c_0}{c}\right)^2 = ${f4(er)}$.`],
    chk: {orakel: 'er_leit', Ls, Cs}, min: 2});
};
GEN.le_c = () => { const Cs = pick([97e-12, 100e-12, 67e-12]), Z = pick([50, 75, 60]); return B.leit({Ls: +zahl(Z * Z * Cs, 3), Cs, art: pick(['Z', 'er'])}); };

const LEIT = [
  {f: 'Was beschreibt die Telegraphengleichung?', ok: [T`Strom- und Spannungswellen auf einer Leitung mit $L^*$, $C^*$, $R^*$ pro L\u00e4nge`, T`Ohne $R^*$ wird sie zur Wellengleichung mit $c = 1/\sqrt{L^*C^*}$.`],
    falsch: [['Den Morsecode', 'Nur der Name kommt vom Telegraphen.'], ['Die Abstrahlung einer Antenne', 'Das sind Wellen im Raum.'], ['Nur Gleichstrom auf langen Leitungen', 'Gerade Wechselsignale.']],
    h: 'Skript Wellen S. 116 bis 123.', z: T`$\frac{\partial^2U}{\partial x^2} = L^*C^*\frac{\partial^2U}{\partial t^2} + R^*C^*\frac{\partial U}{\partial t}$`},
  {f: 'Was bewirkt der Widerstandsbelag R* auf der Leitung?', ok: ['D\u00e4mpfung und Dispersion des Signals', T`Die Phasengeschwindigkeit h\u00e4ngt dann von $\omega$ ab.`],
    falsch: [['Nur eine konstante Spannungsabsenkung', 'Bei Wechselsignalen nicht nur.'], ['Er erh\u00f6ht die Ausbreitungsgeschwindigkeit', 'Nein.'], ['Nichts, solange die Leitung kurz ist', 'Kurz heisst nur: wenig.']],
    h: 'Skript Wellen S. 123 bis 128 (MSP FS 2019, Aufgabe 5).', z: T`$\underline k(\omega)$ komplex`}
];
GEN.le_begriff = () => ausListe('leitung', LEIT);

// ---------- Richtig-Falsch-Aussagen ----------
RF.harm = [
  [T`Die Periodendauer eines Federpendels h\u00e4ngt nicht von der Amplitude ab.`, true, T`$T = 2\pi\sqrt{m/k}$.`],
  [T`Verdoppelt man die Masse, verdoppelt sich die Periodendauer.`, false, T`Faktor $\sqrt2$.`],
  [T`Die Geschwindigkeit ist im Umkehrpunkt maximal.`, false, 'Dort ist sie null, die Beschleunigung maximal.'],
  [T`Ein vertikales Federpendel schwingt mit derselben Frequenz wie ein horizontales.`, true, 'Die Schwerkraft verschiebt nur die Ruhelage.'],
  [T`Die Projektion einer gleichf\u00f6rmigen Kreisbewegung ist eine harmonische Schwingung.`, true, 'Skript Schwingungen S. 27.']
];
RF.pendel = [
  [T`Ein Fadenpendel von 1 m L\u00e4nge hat etwa 2 s Periodendauer.`, true, T`$2\pi\sqrt{1/9.81} = 2.006\,\mathrm s$.`],
  [T`Auf dem Mond schwingt ein Fadenpendel schneller.`, false, T`Kleineres $g$, l\u00e4ngere Periode.`],
  [T`Beim physischen Pendel z\u00e4hlt das Tr\u00e4gheitsmoment um die Drehachse.`, true, 'Mit Steiner.'],
  [T`Bei $60^\circ$ Auslenkung ist das Fadenpendel noch gut harmonisch.`, false, T`$\sin 60^\circ = 0.866$ gegen $1.047$ rad, etwa 7 Prozent l\u00e4ngere Periode.`]
];
RF.lc = [
  [T`Im LC-Kreis entspricht die Induktivit\u00e4t der Masse.`, true, 'Tr\u00e4gheit gegen Strom\u00e4nderung.'],
  [T`Die Gesamtenergie im LC-Kreis ist $\frac12CU_0^2$.`, true, 'Bei I = 0 steckt alles im Kondensator.'],
  [T`Strom und Kondensatorspannung sind im LC-Kreis in Phase.`, false, T`Um $90^\circ$ verschoben.`],
  [T`Die kinetische Energie eines Federpendels schwingt mit der doppelten Frequenz.`, true, T`$\sin^2$.`],
  [T`Die mittlere kinetische Energie ist die H\u00e4lfte der Gesamtenergie.`, true, 'Gleichverteilung im Mittel.']
];
RF.zeiger = [
  [T`Zwei gleich grosse Schwingungen mit $180^\circ$ Phasendifferenz l\u00f6schen sich aus.`, true, 'Zeiger entgegengesetzt.'],
  [T`$\mathrm{Re}(\hat x\,e^{i(\omega t - \delta)}) = \hat x\cos(\omega t - \delta)$.`, true, 'Euler.'],
  [T`Bei $90^\circ$ Phasendifferenz addieren sich die Amplituden linear.`, false, T`Nach Pythagoras.`],
  [T`Lissajous-Figuren entstehen bei senkrecht \u00fcberlagerten Schwingungen.`, true, 'Skript Schwingungen S. 27 bis 28, Experiment Lektion 5.']
];
RF.daempf = [
  [T`Bei schwacher D\u00e4mpfung ist $\Omega$ etwas kleiner als $\omega_0$.`, true, T`$\Omega = \sqrt{\omega_0^2 - \kappa^2}$.`],
  [T`Die Energie f\u00e4llt doppelt so schnell ab wie die Amplitude.`, true, T`$E \propto A^2 \propto e^{-2\kappa t}$.`],
  [T`Bei kritischer D\u00e4mpfung \u00fcberschwingt das System einmal.`, false, 'Ohne \u00dcberschwingen.'],
  [T`Beim LCR-Kreis ist $\kappa = \frac{R}{2L}$.`, true, 'Skript Schwingungen S. 53.'],
  [T`Das Verh\u00e4ltnis aufeinanderfolgender Maxima einer schwach ged\u00e4mpften Schwingung ist konstant.`, true, T`$e^{-\kappa T}$, logarithmisches Dekrement.`]
];
RF.guete = [
  [T`F\u00fcr schwache D\u00e4mpfung gilt $Q \approx \omega_0\tau$.`, true, T`$\tau = 1/(2\kappa)$.`],
  [T`Eine Stimmgabel hat einen kleinen G\u00fctefaktor.`, false, 'Sehr gross, sie klingt lange nach.'],
  [T`Bei kritischer D\u00e4mpfung ist $Q = 0.5$.`, true, T`$Q = \frac{\omega_0}{2\kappa}$ mit $\kappa = \omega_0$.`],
  [T`Ein gr\u00f6sserer Widerstand im LCR-Kreis erh\u00f6ht die G\u00fcte.`, false, T`$Q = \frac1R\sqrt{L/C}$.`]
];
RF.erzw = [
  [T`Die Resonanzfrequenz der Auslenkung liegt unter $\omega_0$.`, true, T`$\sqrt{\omega_0^2 - 2\kappa^2}$.`],
  [T`Weit \u00fcber der Resonanz schwingt der Oszillator gegenphasig zur Anregung.`, true, T`$\delta \to 180^\circ$.`],
  [T`Ohne D\u00e4mpfung bleibt die Amplitude bei Resonanz endlich.`, false, 'Sie w\u00e4chst unbegrenzt.'],
  [T`Je kleiner die D\u00e4mpfung, desto l\u00e4nger dauert das Einschwingen.`, true, T`$e^{-\kappa t}$.`],
  [T`F\u00fcr $\omega \to 0$ ist die Amplitude $F_0/k$.`, true, 'Statische Auslenkung.']
];
RF.lcr = [
  [T`Beim LCR-Reihenkreis ist der Scheinwiderstand bei $\omega_0$ minimal.`, true, 'Z = R.'],
  [T`Unterhalb von $\omega_0$ verh\u00e4lt sich der Reihenkreis induktiv.`, false, T`Kapazitiv, $\frac{1}{\omega C} > \omega L$.`],
  [T`Bei Resonanz kann die Kondensatorspannung gr\u00f6sser als die Quellenspannung sein.`, true, T`$Q\hat U$.`],
  [T`Die Breite der Stromresonanzkurve ist $R/L$.`, true, T`$2\kappa = R/L$.`]
];
RF.ueberl = [
  [T`Die Schwebungsfrequenz ist $\lvert f_1 - f_2\rvert$.`, true, 'So im Skript und in den Pr\u00fcfungen.'],
  [T`Gekoppelte Pendel tauschen nur bei gleichen Eigenfrequenzen die Energie vollst\u00e4ndig aus.`, true, 'Symmetrische Kopplung.'],
  [T`Die gegenphasige Normalschwingung ist langsamer als die gleichphasige.`, false, 'Schneller, die Feder wirkt zus\u00e4tzlich.'],
  [T`Ein Rechtecksignal enth\u00e4lt nur ungerade Harmonische.`, true, 'Fourier-Reihe des symmetrischen Rechtecks.']
];
RF.welle = [
  [T`$\psi(x, t) = \hat\psi\cos(\omega t - kx)$ l\u00e4uft in $+x$-Richtung.`, true, 'Skript Wellen S. 30.'],
  [T`Die Frequenz einer Welle \u00e4ndert sich beim \u00dcbergang in ein anderes Medium.`, false, 'Die Wellenl\u00e4nge \u00e4ndert sich.'],
  [T`$c = \lambda f = \omega/k$.`, true, 'Grundgleichung.'],
  [T`Die Schnelle ist die Ausbreitungsgeschwindigkeit der Welle.`, false, 'Die Schnelle ist die Teilchengeschwindigkeit.'],
  [T`Jede Funktion $f(x - ct)$ l\u00f6st die eindimensionale Wellengleichung.`, true, 'Skript Wellen S. 21 bis 24.']
];
RF.ausbr = [
  [T`Schall ist in Stahl schneller als in Luft.`, true, T`$\sqrt{E/\rho}$, etwa $5000\,\mathrm{m/s}$.`],
  [T`In Luft steigt die Schallgeschwindigkeit mit der Temperatur.`, true, T`$c \propto \sqrt T$.`],
  [T`In einem dispersionsfreien Medium ist $v_g = v_{ph}$.`, true, 'Gleichung 3.17.'],
  [T`Die Schallgeschwindigkeit in Luft h\u00e4ngt stark vom Luftdruck ab.`, false, T`$p/\rho$ ist bei konstanter Temperatur konstant.`]
];
RF.interf = [
  [T`Destruktive Interferenz bei $\Delta = (2n + 1)\frac\lambda2$.`, true, 'Gleichung 3.54.'],
  [T`Bei destruktiver Interferenz geht Energie verloren.`, false, 'Sie wird umverteilt.'],
  [T`Zwei koh\u00e4rente Quellen gleicher Intensit\u00e4t ergeben maximal die vierfache Intensit\u00e4t.`, true, 'Amplitude doppelt.'],
  [T`Inkoh\u00e4rente Quellen zeigen ein station\u00e4res Interferenzmuster.`, false, 'Der Interferenzterm mittelt sich weg.']
];
RF.schall = [
  [T`$\hat P = \rho c\,\omega\hat\psi$.`, true, 'Gleichung 3.56.'],
  [T`Die Intensit\u00e4t ist proportional zum Quadrat der Frequenz bei gleicher Auslenkungsamplitude.`, true, T`$I = \frac12\rho c\omega^2\hat\psi^2$.`],
  [T`Die H\u00f6rschwelle liegt bei etwa $10^{-12}\,\mathrm{W/m^2}$.`, true, 'Bei 1 kHz.'],
  [T`$I = \langle w\rangle / c$.`, false, T`$I = \langle w\rangle\cdot c$.`]
];
RF.pegel = [
  [T`Doppelter Abstand zur Punktquelle: $-6\,\mathrm{dB}$.`, true, T`$20\log 2$.`],
  [T`Zwei gleich laute inkoh\u00e4rente Quellen: $+6\,\mathrm{dB}$.`, false, '+3 dB.'],
  [T`$20\,\mu\mathrm{Pa}$ entspricht $0\,\mathrm{dB}$ Schalldruckpegel.`, true, 'Bezugswert.'],
  [T`Lautst\u00e4rke ist eine physikalische Gr\u00f6sse wie der Schalldruckpegel.`, false, 'Psychoakustisch, Skript Wellen S. 76.']
];
RF.grenz = [
  [T`$R + T = 1$ an einer verlustfreien Grenzfl\u00e4che.`, true, 'Gleichung 3.183.'],
  [T`Luft und Wasser reflektieren Schall fast vollst\u00e4ndig.`, true, T`$R = 0.999$, Skript Wellen S. 99.`],
  [T`Gleiche Schallgeschwindigkeit heisst immer volle Transmission.`, false, T`Es z\u00e4hlt $Z = \rho c$.`],
  [T`Die beste Anpassschicht hat $Z_2 = \sqrt{Z_1Z_3}$.`, true, 'Geometrisches Mittel.']
];
RF.steh = [
  [T`Benachbarte Knoten liegen $\lambda/2$ auseinander.`, true, T`$\sin(kx) = 0$.`],
  [T`Eine einseitig geschlossene Pfeife hat alle Harmonischen.`, false, 'Nur ungerade.'],
  [T`Am offenen Rohrende liegt ein Druckknoten.`, true, 'Der Druck ist dort der Umgebungsdruck.'],
  [T`Eine stehende Welle transportiert im Mittel keine Energie.`, true, T`$\langle Pv\rangle = 0$.`]
];
RF.doppler = [
  [T`Bei Ann\u00e4herung h\u00f6rt man eine h\u00f6here Frequenz.`, true, 'Beide F\u00e4lle.'],
  [T`Bewegte Quelle und bewegter Beobachter geben bei gleicher Geschwindigkeit dieselbe Verschiebung.`, false, T`$\frac{c}{c - v}$ gegen $\frac{c + v}{c}$.`],
  [T`Beim Ultraschall-Doppler am Blut tritt der Effekt zweimal auf.`, true, 'Hin und zur\u00fcck.'],
  [T`Der Mach-Kegel hat den halben \u00d6ffnungswinkel $\sin\alpha = c/v$.`, true, 'Gleichung 3.201.']
];
RF.leitung = [
  [T`Auf einer verlustfreien Leitung ist $c = 1/\sqrt{L^*C^*}$.`, true, 'Skript Wellen S. 120.'],
  [T`Ein Verk\u00fcrzungsfaktor von 0.66 heisst $\varepsilon_r \approx 2.3$.`, true, T`$1/0.66^2$.`],
  [T`Der Wellenwiderstand eines 50-Ohm-Kabels h\u00e4ngt von seiner L\u00e4nge ab.`, false, 'Er ist eine Eigenschaft pro L\u00e4nge.'],
  [T`Der Wellenwiderstand des Vakuums ist etwa $377\,\Omega$.`, true, T`$\sqrt{\mu_0/\varepsilon_0}$.`]
];
for (const th of Object.keys(RF)) GEN['rf_' + th] = () => rf(th);

// ---------- Ketten (Stufe 3) ----------
GEN.x_harm = () => { const m = pick([0.1, 0.5]), k = pick([15, 40]); return kette('harm', 'Federpendel komplett', T`MSP FS 2019, Aufgabe 1a, mit neuen Zahlen: $m = ${Q(m * 1000, 'g')}$, $k = ${Q(k, 'N/m')}$.`, [B.homega({m, k}), B.hamp({m, k, x0: 0.1, v0: pick([0.5, -1])}), B.energie({m, k, A: 0.1})]); };
GEN.x_pendel = () => kette('pendel', 'Pendel und LC-Kreis mit gleicher Frequenz', 'FS 2022 Pr\u00fcfung 1, Aufgabe 1c und Skript Kap. 4.', [GEN.p_faden(), GEN.p_stab(), GEN.p_begriff()]);
GEN.x_lc = () => { const L = 0.0579, C = 124e-6; return kette('lc', 'LC-Kreis und Federpendel', T`Formative Pr\u00fcfung 2026, Aufgabe 1: $L = 57.9\,\mathrm{mH}$, $C = 124\,\mu\mathrm F$.`, [B.lc({L, C, U0: pick([50, 100])}), B.analog({L, C, m: 0.012}), GEN.e_begriff()]); };
GEN.x_zeiger = () => kette('zeiger', '\u00dcberlagerte Spannungssignale', T`FS 2022 Pr\u00fcfung 1, Aufgabe 2: $\hat U_1 = 3\,\mathrm V$, $\delta_1 = 90^\circ$, $\hat U_2 = 2\,\mathrm V$, $\delta_2 = -60^\circ$.`, [B.zeiger({A1: 3, d1: PI / 2, A2: 2, d2: -PI / 3, art: 'A'}), B.zeiger({A1: 3, d1: PI / 2, A2: 2, d2: -PI / 3, art: 'd'}), GEN.z_begriff()]);
GEN.x_daempf = () => { const m = 0.42, k = 8; return kette('daempf', 'Federpendel in Fl\u00fcssigkeit', T`FS 2022 Pr\u00fcfung 1, Aufgabe 3: $m = 420\,\mathrm g$, $k = 8\,\mathrm{N/m}$, 30 cm auf 13 cm nach 5 Perioden.`, [B.kappa({A0: 0.3, An: 0.13, n: 5, T0: 2 * PI * Math.sqrt(m / k)}), B.qabkl({A0: 0.3, An: 0.13, n: 5}), GEN.d_krit()]); };
GEN.x_guete = () => kette('guete', 'Ged\u00e4mpfter LCR-Kreis', 'Formative Pr\u00fcfung 2026, Aufgabe 1 und FS 2022 Pr\u00fcfung 1, Aufgabe 4.', [B.qverl({q: 9}), B.krit({art: 'R', a1: 0.0579, a2: 124e-6}), GEN.g_lcr()]);
GEN.x_erzw = () => { const m = 0.35, k = 15, f = 0.85; return kette('erzw', 'Erzwungene Schwingung wie Formative Pr\u00fcfung, Aufgabe 2', T`$m = 0.35\,\mathrm{kg}$, $k = 15\,\mathrm{N/m}$, $f = 0.85\,\mathrm{Hz}$, $\delta = 45^\circ$.`, [B.rphase({m, k, f, dg: 45}), B.reinschw({ka: 1.34, p: 1}), B.rres({m, k, b: 0.94})]); };
GEN.x_lcr = () => kette('lcr', 'Angeregter Schwingkreis', 'Skript Kap. 6.3 und FS 2022 Pr\u00fcfung 1, Aufgabe 5.', [GEN.l_z(), GEN.l_uc(), GEN.r_breite()]);
GEN.x_ueberl = () => kette('ueberl', 'Schwebung und gekoppelte Pendel', 'Skript Kap. 7 und 8.', [B.schweb({f1: 440, f2: 443, art: 'T'}), GEN.s_koppel(), GEN.s_begriff()]);
GEN.x_welle = () => { const c = 340, f = pick([680, 1000]); return kette('welle', 'Harmonische Schallwelle', 'FS 2022 Pr\u00fcfung 2, Aufgabe 1.', [B.wgrund({c, f}), B.wphase({f, c, dx: pick([0.1, 0.2])}), GEN.w_psi()]); };
GEN.x_ausbr = () => kette('ausbr', 'Medien und Dispersion', 'FS 2022 Pr\u00fcfung 2, Aufgaben 2 und 3.', [B.ac({art: 'stab', a: 112e9, b: 2700}), B.adisp({c: 983, b: 200, f1: 1600, f2: 1620}), GEN.a_begriff()]);
GEN.x_interf = () => kette('interf', 'Zwei Lautsprecher', 'FS 2022 Pr\u00fcfung 2, Aufgabe 4: P = 450 mW, d = 10 m, s = 4.75 m.', [B.ilaut({P: 0.45, d: 10, s: 4.75, f: 680, koh: false}), B.ilaut({P: 0.45, d: 10, s: 4.75, f: 680, koh: true}), GEN.i_begriff()]);
GEN.x_schall = () => kette('schall', 'Schallquelle im Freien', 'MSP FS 2020, Aufgabe 4 und MSP FS 2019, Aufgabe 4.', [B.skugel({P: 3.2, r: 25, rho: 1.2, c: 340}), GEN.sc_druck(), GEN.sc_begriff()]);
GEN.x_pegel = () => kette('pegel', 'Pegelrechnung', 'MSP FS 2019, Aufgabe 4.', [B.pgdruck({pe: 0.343}), B.pgabst({L1: 78, r1: 75, r2: 150}), B.pgadd({L1: 78, L2: 74})]);
GEN.x_grenz = () => kette('grenz', 'Transmission an Grenzfl\u00e4chen', 'FS 2022 Pr\u00fcfung 2, Aufgabe 5.', [B.grt({m1: 'Wasser', m2: 'Glas', art: 'T'}), B.ganpass({m1: 'Wasser', mz: 'PMMA', m3: 'Glas'}), GEN.gr_begriff()]);
GEN.x_steh = () => kette('steh', 'Stehende Welle auf der Saite', 'MSP FS 2019, Aufgabe 3: $\\psi = 0.5\\sin(0.025x)\\cos(500t)$.', [B.stpsi({A: 0.5, k: 0.025, w: 500, art: 'c'}), B.stpsi({A: 0.5, k: 0.025, w: 500, art: 'd'}), GEN.st_folge()]);
GEN.x_doppler = () => kette('doppler', 'Rennauto und Ultraschall', 'Skript Beispiel 3.30 und MSP FS 2020, Aufgabe 7b.', [B.dq({f: 300, v: 66.67, c: 340, art: 'qzu'}), B.dq({f: 300, v: 66.67, c: 340, art: 'qweg'}), B.dref({f: 3.5e6, v: 0.02, c: 1500})]);
GEN.x_leitung = () => kette('leitung', 'Koaxialkabel', 'MSP FS 2019, Aufgabe 5 (RG 188, 50 Ohm, 97 pF/m).', [B.leit({Ls: 242.5e-9, Cs: 97e-12, art: 'Z'}), B.leit({Ls: 242.5e-9, Cs: 97e-12, art: 'er'}), GEN.le_begriff()]);

function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
