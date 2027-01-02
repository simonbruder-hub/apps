// Aufgaben des Baukastens: pro Modul drei Stufen. Stufe 1 und 2: vorgegebene Schaltung oder Blockschaltbild, selbst rechnen,
// dann simulieren. Stufe 3: selbst aufbauen, der Baukasten prueft die Messwerte.
// Jede Frage hat einen Sollwert aus der Handrechnung (wert) und eine Messvorschrift (mess). Die Tests vergleichen beides.
(function (root) {
'use strict';
const K = root.KERN || (typeof require !== 'undefined' ? require('./kern.js') : null);
const T = (s, ...v) => String.raw(s, ...v).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
const pick = a => a[Math.floor(Math.random() * a.length)];
const PI = Math.PI, SQ2 = Math.SQRT2;

// LaTeX-Zahl mit Praefix und Einheit
function tv(x, u, d) {
  const s = K.si(x, '', d || 3).trim();
  const teil = s.split(' ');
  const m = teil[0].replace(',', '{,}').replace(/e([-+]?\d+)/, '\\cdot 10^{$1}');
  const p = teil[1] || '';
  const pre = p === '\u00b5' ? '\\mu ' : p ? `\\mathrm{${p}}` : '';
  if (!u) return m + (pre ? '\\,' + pre : '');
  const un = u === '\u03a9' ? '\\Omega' : `\\mathrm{${u}}`;
  return `${m}\\,${pre}${un}`;
}
const nz = (x, d) => K.sig(x, d || 4).replace(',', '{,}').replace(/e([-+]?\d+)/, '\\cdot 10^{$1}');
// Summe ganzzahliger Terme: 0 faellt weg, Faktor 1 ohne Zahl, Minus statt + -: lin([[-2, 'x_1'], [-1, 'x_2'], [1, 'u']]) = -2\,x_1 - x_2 + u
const lin = terme => terme.filter(([c]) => c !== 0).map(([c, v], i) => (c < 0 ? (i ? ' - ' : '-') : (i ? ' + ' : '')) + (Math.abs(c) === 1 ? '' : Math.abs(c) + '\\,') + v).join('') || '0';
// Faktor vor s: 1 faellt weg (s + 1 statt 1 s + 1)
const ks = x => nz(x) === '1' ? '' : nz(x) + '\\,';
const grad = x => `${nz(x, 3)}^\\circ`;
const E = (t, name, a, b, p) => Object.assign({t, name, a, b}, p || {});
const W = (a, b) => ({t: 'W', a, b});
const fest = sch => { sch.el.forEach(e => { e.fest = true; }); return sch; };
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const rE = (dek) => pick(E12) * pick(dek);
const kopie = x => JSON.parse(JSON.stringify(x));

// ---------- Schaltungsvorlagen ----------
function teiler(U0, R1, R2) {
  return {gnd: [1, 5], el: [E('U', 'U1', [1, 1], [1, 5], {U: U0}), E('R', 'R1', [1, 1], [5, 1], {R: R1}), E('R', 'R2', [5, 1], [5, 5], {R: R2}),
    W([1, 5], [5, 5]), W([5, 1], [8, 1]), W([5, 5], [8, 5]), E('VM', 'V1', [8, 1], [8, 5])]};
}

const A = [];
const neu = (modul, stufe, id, titel, gen) => A.push({modul, stufe, id, titel, gen});

// =================== AET ===================
neu('aet', 1, 'aet_teiler', 'Spannungsteiler', () => {
  const U0 = pick([5, 9, 12, 24]), R1 = rE([1e3, 1e4]), R2 = rE([1e3, 1e4]);
  const U2 = U0 * R2 / (R1 + R2);
  return {art: 'sch', sch: teiler(U0, R1, R2),
    text: T`Gegeben: $U_1 = ${tv(U0, 'V')}$, $R_1 = ${tv(R1, '\u03a9')}$, $R_2 = ${tv(R2, '\u03a9')}$. Welche Spannung zeigt das Voltmeter $V_1$?`,
    fragen: [{name: 'U_{V1}', einheit: 'V', wert: U2, mess: {an: 'dc', el: 'V1', g: 'u'}}],
    tipps: [T`Das Voltmeter ist ideal: Es zieht keinen Strom. Durch $R_1$ und $R_2$ fliesst also derselbe Strom.`,
      T`Spannungsteiler: $U_2 = U_1\frac{R_2}{R_1 + R_2}$.`],
    weg: [T`$I = \frac{U_1}{R_1 + R_2} = ${tv(U0 / (R1 + R2), 'A')}$`, T`$U_{V1} = I\,R_2 = ${tv(U0, 'V')}\cdot\frac{${tv(R2, '\u03a9')}}{${tv(R1 + R2, '\u03a9')}} = ${tv(U2, 'V')}$`]};
});

neu('aet', 1, 'aet_ersatz', 'Ersatzwiderstand und Strom', () => {
  const U0 = pick([10, 12, 24]), R1 = rE([100, 1e3]), R2 = rE([1e3]), R3 = rE([1e3]);
  const Rp = R2 * R3 / (R2 + R3), Rg = R1 + Rp, I = U0 / Rg;
  return {art: 'sch', sch: {gnd: [1, 5], el: [E('U', 'U1', [1, 1], [1, 5], {U: U0}), E('AM', 'A1', [1, 1], [4, 1]), E('R', 'R1', [4, 1], [7, 1], {R: R1}),
    E('R', 'R2', [7, 1], [7, 5], {R: R2}), W([7, 1], [10, 1]), E('R', 'R3', [10, 1], [10, 5], {R: R3}), W([1, 5], [10, 5])]},
    text: T`$U_1 = ${tv(U0, 'V')}$, $R_1 = ${tv(R1, '\u03a9')}$, $R_2 = ${tv(R2, '\u03a9')}$, $R_3 = ${tv(R3, '\u03a9')}$. Welchen Strom zeigt das Amperemeter $A_1$?`,
    fragen: [{name: 'I_{A1}', einheit: 'A', wert: I, mess: {an: 'dc', el: 'A1', g: 'i'}}],
    tipps: ['R2 und R3 liegen zwischen denselben zwei Knoten: parallel. R1 liegt in Reihe dazu.', T`$R_2 \parallel R_3 = \frac{R_2 R_3}{R_2 + R_3}$, dann $I = \frac{U_1}{R_1 + R_2\parallel R_3}$.`],
    weg: [T`$R_2 \parallel R_3 = ${tv(Rp, '\u03a9')}$`, T`$R_{ers} = R_1 + R_2\parallel R_3 = ${tv(Rg, '\u03a9')}$`, T`$I = \frac{${tv(U0, 'V')}}{${tv(Rg, '\u03a9')}} = ${tv(I, 'A')}$`]};
});

neu('aet', 1, 'aet_rc', 'RC-Glied am Sinus', () => {
  const U = pick([1, 5, 10, 230]), f = pick([50, 100, 1000]), R = rE([100, 1e3]);
  const C = pick([0.5, 1, 2]) / (2 * PI * f * R);
  const Cr = Number(C.toPrecision(2)), wRC = 2 * PI * f * R * Cr;
  const Uc = U / Math.sqrt(1 + wRC * wRC), ph = -Math.atan(wRC) * 180 / PI;
  return {art: 'sch', sch: {gnd: [1, 5], f, el: [E('UAC', 'U1', [1, 1], [1, 5], {U, phi: 0}), E('R', 'R1', [1, 1], [5, 1], {R}), E('C', 'C1', [5, 1], [5, 5], {C: Cr}),
    W([1, 5], [5, 5]), W([5, 1], [8, 1]), W([5, 5], [8, 5]), E('VM', 'V1', [8, 1], [8, 5])]},
    text: T`Sinusquelle $U_1 = ${tv(U, 'V')}$ (Effektivwert, Phase $0^\circ$), $f = ${tv(f, 'Hz')}$, $R = ${tv(R, '\u03a9')}$, $C = ${tv(Cr, 'F')}$. Bestimme Betrag (Effektivwert) und Phase der Spannung am Voltmeter.`,
    fragen: [{name: '|\\underline U_C|', einheit: 'V', wert: Uc, mess: {an: 'ac', el: 'V1', g: 'betrag'}},
      {name: '\\varphi_{U_C}', einheit: '\u00b0', wert: ph, abs: 1, mess: {an: 'ac', el: 'V1', g: 'phase'}}],
    tipps: [T`Komplexer Spannungsteiler: $\underline U_C = \underline U_1\frac{Z_C}{R + Z_C}$ mit $Z_C = \frac{1}{j\omega C}$.`,
      T`Umgeformt: $\underline U_C = \frac{\underline U_1}{1 + j\omega RC}$. Betrag $\frac{U_1}{\sqrt{1 + (\omega RC)^2}}$, Phase $-\arctan(\omega RC)$.`],
    weg: [T`$\omega RC = 2\pi\cdot${tv(f, 'Hz')}\cdot${tv(R, '\u03a9')}\cdot${tv(Cr, 'F')} = ${nz(wRC, 3)}$`,
      T`$|\underline U_C| = \frac{${tv(U, 'V')}}{\sqrt{1 + ${nz(wRC, 3)}^2}} = ${tv(Uc, 'V')}$`, T`$\varphi = -\arctan(${nz(wRC, 3)}) = ${grad(ph)}$`]};
});

neu('aet', 2, 'aet_ueberlag', 'Zwei Quellen: Knotenspannung', () => {
  const U1 = pick([10, 12, 15]), U2 = pick([5, 6, 9]), R1 = rE([1e3]), R2 = rE([1e3]), R3 = rE([1e3]);
  const V = (U1 / R1 + U2 / R2) / (1 / R1 + 1 / R2 + 1 / R3), I3 = V / R3;
  return {art: 'sch', sch: {gnd: [1, 5], el: [E('U', 'U1', [1, 1], [1, 5], {U: U1}), E('R', 'R1', [1, 1], [5, 1], {R: R1}), E('AM', 'A1', [5, 1], [5, 3]),
    E('R', 'R3', [5, 3], [5, 5], {R: R3}), E('R', 'R2', [9, 1], [5, 1], {R: R2}), E('U', 'U2', [9, 1], [9, 5], {U: U2}), W([1, 5], [9, 5])]},
    text: T`$U_1 = ${tv(U1, 'V')}$, $U_2 = ${tv(U2, 'V')}$, $R_1 = ${tv(R1, '\u03a9')}$, $R_2 = ${tv(R2, '\u03a9')}$, $R_3 = ${tv(R3, '\u03a9')}$. Welcher Strom fliesst durch $R_3$ (Amperemeter $A_1$, nach unten positiv)?`,
    fragen: [{name: 'I_3', einheit: 'A', wert: I3, mess: {an: 'dc', el: 'A1', g: 'i'}}],
    tipps: ['Ein unbekannter Knoten oben in der Mitte: Knotenpotentialverfahren oder \u00dcberlagerung.', T`Knotengleichung: $\frac{U_1 - V}{R_1} + \frac{U_2 - V}{R_2} = \frac{V}{R_3}$.`],
    weg: [T`$V = \frac{U_1/R_1 + U_2/R_2}{1/R_1 + 1/R_2 + 1/R_3} = ${tv(V, 'V')}$`, T`$I_3 = \frac{V}{R_3} = ${tv(I3, 'A')}$`]};
});

neu('aet', 2, 'aet_bruecke', 'Messbr\u00fccke', () => {
  const U0 = pick([5, 10, 12]), R1 = rE([1e3]), R2 = rE([1e3]), R3 = rE([1e3]), R4 = rE([1e3]);
  const Ub = U0 * (R2 / (R1 + R2) - R4 / (R3 + R4));
  return {art: 'sch', sch: {gnd: [1, 7], el: [E('U', 'U1', [1, 1], [1, 7], {U: U0}), W([1, 1], [8, 1]), W([1, 7], [8, 7]),
    E('R', 'R1', [4, 1], [4, 4], {R: R1}), E('R', 'R2', [4, 4], [4, 7], {R: R2}), E('R', 'R3', [8, 1], [8, 4], {R: R3}), E('R', 'R4', [8, 4], [8, 7], {R: R4}),
    E('VM', 'V1', [4, 4], [8, 4])]},
    text: T`Br\u00fccke mit $U_1 = ${tv(U0, 'V')}$, $R_1 = ${tv(R1, '\u03a9')}$, $R_2 = ${tv(R2, '\u03a9')}$, $R_3 = ${tv(R3, '\u03a9')}$, $R_4 = ${tv(R4, '\u03a9')}$. Was zeigt $V_1$ (Plus links)?`,
    fragen: [{name: 'U_{V1}', einheit: 'V', wert: Ub, abs: 0.01, mess: {an: 'dc', el: 'V1', g: 'u'}}],
    tipps: ['Das Voltmeter zieht keinen Strom: Beide Zweige sind unabh\u00e4ngige Spannungsteiler.', T`$U_{V1} = U_{R2} - U_{R4}$, jeweils Spannung gegen Masse.`],
    weg: [T`$U_{R2} = U_1\frac{R_2}{R_1 + R_2} = ${tv(U0 * R2 / (R1 + R2), 'V')}$`, T`$U_{R4} = U_1\frac{R_4}{R_3 + R_4} = ${tv(U0 * R4 / (R3 + R4), 'V')}$`, T`$U_{V1} = ${tv(Ub, 'V')}$`]};
});

neu('aet', 2, 'aet_rl', 'RL-Last: Wirkleistung und cos phi', () => {
  const U = 230, f = 50, R = pick([10, 22, 33, 47]), L = pick([22, 47, 68, 100, 150]) * 1e-3;
  const X = 2 * PI * f * L, Z = Math.hypot(R, X), P = U * U * R / (Z * Z), lam = R / Z, Q = U * U * X / (Z * Z);
  return {art: 'sch', sch: {gnd: [1, 5], f, el: [E('UAC', 'U1', [1, 1], [1, 5], {U, phi: 0}), E('R', 'R1', [1, 1], [5, 1], {R}), E('L', 'L1', [5, 1], [5, 5], {L}), W([1, 5], [5, 5])]},
    text: T`Netz $U = ${tv(U, 'V')}$, $f = ${tv(f, 'Hz')}$ an $R = ${tv(R, '\u03a9')}$ in Reihe mit $L = ${tv(L, 'H')}$. Bestimme die Wirkleistung, die Blindleistung und den Leistungsfaktor $\cos\varphi$.`,
    fragen: [{name: 'P', einheit: 'W', wert: P, mess: {an: 'ac', el: 'U1', g: 'p'}}, {name: 'Q', einheit: 'var', wert: Q, mess: {an: 'ac', el: 'U1', g: 'q'}},
      {name: '\\cos\\varphi', einheit: '', wert: lam, abs: 0.005, mess: {an: 'ac', el: 'U1', g: 'lambda'}}],
    tipps: [T`$X_L = \omega L$, $Z = \sqrt{R^2 + X_L^2}$, $I = \frac{U}{Z}$.`, T`$P = I^2 R$, $Q = I^2 X_L$, $\cos\varphi = \frac{R}{Z}$.`],
    weg: [T`$X_L = 2\pi\cdot 50\,\mathrm{Hz}\cdot${tv(L, 'H')} = ${tv(X, '\u03a9')}$, $Z = ${tv(Z, '\u03a9')}$`, T`$I = ${tv(U / Z, 'A')}$`,
      T`$P = I^2R = ${tv(P, 'W')}$, $Q = I^2X_L = ${tv(Q, 'var')}$`, T`$\cos\varphi = \frac{R}{Z} = ${nz(lam, 3)}$`]};
});

neu('aet', 3, 'aet_bau_teiler', 'Baue einen Spannungsteiler', () => {
  const U0 = pick([12, 24]), Us = pick(U0 === 12 ? [3, 5, 8] : [5, 10, 15]), I = pick([1e-3, 2e-3]);
  const R2 = Us / I, R1 = (U0 - Us) / I;
  const sch = fest({gnd: [1, 6], el: [E('U', 'U1', [1, 1], [1, 6], {U: U0}), E('VM', 'V1', [12, 1], [12, 6])]});
  const los = kopie(sch); los.el.push(E('R', 'R1', [1, 1], [6, 1], {R: R1}), E('R', 'R2', [6, 1], [6, 6], {R: R2}), W([6, 1], [12, 1]), W([1, 6], [12, 6]));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Baue aus der Quelle $U_1 = ${tv(U0, 'V')}$ einen Spannungsteiler aus zwei Widerst\u00e4nden. Das Voltmeter $V_1$ soll $${tv(Us, 'V')}$ zeigen, die Quelle soll $${tv(I, 'A')}$ liefern.`,
    pruef: [{text: T`$V_1$ zeigt $${tv(Us, 'V')}$ (\u00b12 %)`, mess: {an: 'dc', el: 'V1', g: 'u'}, min: Us * 0.98, max: Us * 1.02},
      {text: T`Quellenstrom $${tv(I, 'A')}$ (\u00b15 %)`, mess: {an: 'dc', el: 'U1', g: 'iab'}, min: I * 0.95, max: I * 1.05}],
    tipps: [T`Gesamtwiderstand aus dem Strom: $R_1 + R_2 = \frac{U_1}{I}$.`, T`$R_2 = \frac{U_{soll}}{I}$, der Rest ist $R_1$. Voltmeter parallel zu $R_2$.`],
    weg: [T`$R_1 + R_2 = \frac{${tv(U0, 'V')}}{${tv(I, 'A')}} = ${tv(U0 / I, '\u03a9')}$`, T`$R_2 = ${tv(R2, '\u03a9')}$, $R_1 = ${tv(R1, '\u03a9')}$`]};
});

neu('aet', 3, 'aet_bau_tp', 'Baue einen RC-Tiefpass', () => {
  const fg = pick([100, 500, 1000, 2000]);
  const sch = fest({gnd: [1, 6], f: fg, el: [E('UAC', 'U1', [1, 1], [1, 6], {U: 1, phi: 0}), E('VM', 'V1', [12, 1], [12, 6])]});
  const R = 1000, C = 1 / (2 * PI * fg * R);
  const los = kopie(sch); los.el.push(E('R', 'R1', [1, 1], [6, 1], {R}), E('C', 'C1', [6, 1], [6, 6], {C: Number(C.toPrecision(4))}), W([6, 1], [12, 1]), W([1, 6], [12, 6]));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Die Quelle liefert $1\,\mathrm V$ bei $f = ${tv(fg, 'Hz')}$. Baue einen RC-Tiefpass 1. Ordnung mit der Grenzfrequenz $f_g = ${tv(fg, 'Hz')}$. Das Voltmeter misst den Ausgang.`,
    pruef: [{text: T`Betrag am Ausgang $\frac{1}{\sqrt2} = 0{,}707\,\mathrm V$ (\u00b13 %)`, mess: {an: 'ac', el: 'V1', g: 'betrag'}, min: 0.707 * 0.97, max: 0.707 * 1.03},
      {text: T`Phase $-45^\circ$ (\u00b13\u00b0), also Tiefpass und nicht Hochpass`, mess: {an: 'ac', el: 'V1', g: 'phase'}, min: -48, max: -42}],
    tipps: [T`Bei der Grenzfrequenz ist $\omega RC = 1$: $f_g = \frac{1}{2\pi RC}$.`, T`W\u00e4hle $R = 1\,\mathrm{k\Omega}$ und rechne $C = \frac{1}{2\pi f_g R}$. Der Ausgang liegt \u00fcber $C$.`],
    weg: [T`$C = \frac{1}{2\pi\cdot${tv(fg, 'Hz')}\cdot 1\,\mathrm{k\Omega}} = ${tv(C, 'F')}$`, 'R in den L\u00e4ngszweig, C quer zum Ausgang, Voltmeter \u00fcber C.']};
});

neu('aet', 3, 'aet_bau_komp', 'Blindleistung kompensieren', () => {
  const U = 230, f = 50, w = 2 * PI * f, R = pick([10, 15, 22]), L = pick([47, 68, 100]) * 1e-3;
  const X = w * L, Z2 = R * R + X * X, P = U * U * R / Z2, Ql = U * U * X / Z2;
  const ziel = 0.98, Qz = P * Math.tan(Math.acos(ziel)), C = (Ql - Qz) / (w * U * U);
  const sch = fest({gnd: [1, 6], f, el: [E('UAC', 'U1', [1, 1], [1, 6], {U, phi: 0}), W([1, 1], [9, 1]), W([1, 6], [9, 6]),
    E('R', 'R1', [9, 1], [9, 3], {R}), E('L', 'L1', [9, 3], [9, 6], {L})]});
  const los = kopie(sch); los.el.push(E('C', 'C1', [5, 1], [5, 6], {C: Number(C.toPrecision(3))}));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Die Last $R = ${tv(R, '\u03a9')}$, $L = ${tv(L, 'H')}$ h\u00e4ngt am Netz $230\,\mathrm V$, $50\,\mathrm{Hz}$. Schalte einen Kondensator parallel, sodass die Quelle mit $\cos\varphi \geq 0{,}95$ belastet wird, ohne \u00dcberkompensation.`,
    pruef: [{text: T`$\cos\varphi \geq 0{,}95$ an der Quelle`, mess: {an: 'ac', el: 'U1', g: 'lambda'}, min: 0.95, max: 1.0001},
      {text: T`Noch induktiv: $Q \geq 0$`, mess: {an: 'ac', el: 'U1', g: 'q'}, min: -0.5, max: 1e9},
      {text: T`Wirkleistung unver\u00e4ndert $${tv(P, 'W')}$`, mess: {an: 'ac', el: 'U1', g: 'p'}, min: P * 0.99, max: P * 1.01}],
    tipps: [T`Zuerst $P$ und $Q_L$ der Last ausrechnen: $I = \frac{U}{\sqrt{R^2 + X_L^2}}$, $P = I^2R$, $Q_L = I^2X_L$.`,
      T`Erlaubter Rest $Q = P\tan\varphi_{soll}$. Der Kondensator liefert $Q_C = \omega C U^2$, also $C = \frac{Q_L - Q}{\omega U^2}$.`],
    weg: [T`$P = ${tv(P, 'W')}$, $Q_L = ${tv(Ql, 'var')}$`, T`F\u00fcr $\cos\varphi = 0{,}98$: $Q = P\tan\varphi = ${tv(Qz, 'var')}$`,
      T`$C = \frac{Q_L - Q}{\omega U^2} = ${tv(C, 'F')}$, parallel zur Last`]};
});

// =================== ELE ===================
function buck(Ue, D, f, L, C, R) {
  return {gnd: [1, 6], T: 0.004, el: [E('U', 'U1', [1, 1], [1, 6], {U: Ue}), E('S', 'S1', [1, 1], [5, 1], {modus: 'pwm', f, D}),
    E('D', 'D1', [5, 6], [5, 1], {Uf: 0, Ron: 1e-3}), E('L', 'L1', [5, 1], [9, 1], {L}), E('C', 'C1', [9, 1], [9, 6], {C}),
    W([9, 1], [12, 1]), E('R', 'R1', [12, 1], [12, 6], {R}), W([12, 1], [14, 1]), E('VM', 'V1', [14, 1], [14, 6]), W([1, 6], [14, 6])]};
}
function boost(Ue, D, f, L, C, R) {
  return {gnd: [1, 6], T: 0.01, el: [E('U', 'U1', [1, 1], [1, 6], {U: Ue}), E('L', 'L1', [1, 1], [5, 1], {L}), E('S', 'S1', [5, 1], [5, 6], {modus: 'pwm', f, D}),
    E('D', 'D1', [5, 1], [9, 1], {Uf: 0, Ron: 1e-3}), E('C', 'C1', [9, 1], [9, 6], {C}),
    W([9, 1], [12, 1]), E('R', 'R1', [12, 1], [12, 6], {R}), W([12, 1], [14, 1]), E('VM', 'V1', [14, 1], [14, 6]), W([1, 6], [14, 6])]};
}
function bruecke(U, Uf, R) {
  const d = (a, b, n) => E('D', n, a, b, {Uf, Ron: 0.01});
  return {gnd: [3, 9], f: 50, T: 0.04, el: [E('UAC', 'U1', [3, 5], [8, 5], {U, phi: 0}),
    d([3, 5], [3, 3], 'D1'), W([3, 3], [3, 1]), d([3, 7], [3, 5], 'D3'), W([3, 7], [3, 9]),
    d([8, 5], [8, 3], 'D2'), W([8, 3], [8, 1]), d([8, 7], [8, 5], 'D4'), W([8, 7], [8, 9]),
    W([3, 1], [10, 1]), W([3, 9], [10, 9]), E('R', 'R1', [10, 1], [10, 9], {R}), W([10, 1], [12, 1]), W([10, 9], [12, 9]), E('VM', 'V1', [12, 1], [12, 9])]};
}

neu('ele', 1, 'ele_buck', 'Tiefsetzsteller: Ausgangsspannung', () => {
  const Ue = pick([24, 48]), D = pick([0.25, 0.4, 0.5, 0.6, 0.75]);
  const Ua = D * Ue;
  return {art: 'sch', sch: buck(Ue, D, 20e3, 470e-6, 47e-6, 5),
    text: T`Tiefsetzsteller mit $U_e = ${tv(Ue, 'V')}$, Schalter $S_1$ mit $f_s = 20\,\mathrm{kHz}$ und Tastgrad $D = ${nz(D)}$, $L = 470\,\mu\mathrm H$, $C = 47\,\mu\mathrm F$, $R = 5\,\Omega$. Bauteile ideal. Welchen Mittelwert zeigt $V_1$ im eingeschwungenen Zustand?`,
    fragen: [{name: '\\overline{U}_a', einheit: 'V', wert: Ua, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.004}}],
    tipps: ['Die Spule hat im Mittel keine Spannung (sonst w\u00fcrde ihr Strom immer weiter wachsen).', T`Spannung am Diodenknoten: $U_e$ w\u00e4hrend $D\,T_s$, sonst $0$. Mittelwert $D\,U_e$.`],
    weg: [T`$\overline{u}_L = 0 \Rightarrow \overline{U}_a = \overline{u}_D = D\,U_e$`, T`$\overline{U}_a = ${nz(D)}\cdot${tv(Ue, 'V')} = ${tv(Ua, 'V')}$`]};
});

neu('ele', 1, 'ele_b2', 'Br\u00fcckengleichrichter B2', () => {
  const U = pick([12, 24, 48, 230]), R = 100;
  const Ua = 2 * SQ2 * U / PI * R / (R + 0.02);
  return {art: 'sch', sch: bruecke(U, 0, R),
    text: T`B2-Br\u00fccke mit idealen Dioden an $U = ${tv(U, 'V')}$ (Effektivwert, $50\,\mathrm{Hz}$), ohmsche Last $R = 100\,\Omega$. Welchen arithmetischen Mittelwert hat die Lastspannung?`,
    fragen: [{name: '\\overline{U}_d', einheit: 'V', wert: Ua, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.04}},
      {name: 'U_{d,eff}', einheit: 'V', wert: U * R / (R + 0.02), mess: {an: 'tr', el: 'V1', g: 'eff', T: 0.04}}],
    tipps: ['Die Br\u00fccke klappt die negative Halbwelle nach oben: Betrag des Sinus.', T`$\overline{|\sin|} = \frac{2}{\pi}$, also $\overline{U}_d = \frac{2\sqrt2}{\pi}U$. Der Effektivwert bleibt der des Sinus.`],
    weg: [T`$\hat U = \sqrt2\,U = ${tv(SQ2 * U, 'V')}$`, T`$\overline{U}_d = \frac{2\hat U}{\pi} = ${tv(Ua, 'V')}$`, T`$U_{d,eff} = U = ${tv(U, 'V')}$, weil $u_d^2 = u^2$`]};
});

neu('ele', 2, 'ele_ripple', 'Tiefsetzsteller: Stromrippel', () => {
  const Ue = pick([24, 48]), D = pick([0.25, 0.5, 0.75]), L = pick([220e-6, 470e-6, 1e-3]), f = 20e3, R = 5;
  const dI = Ue * D * (1 - D) / (L * f), Im = D * Ue / R;
  return {art: 'sch', sch: buck(Ue, D, f, L, 47e-6, R),
    text: T`Tiefsetzsteller $U_e = ${tv(Ue, 'V')}$, $D = ${nz(D)}$, $f_s = 20\,\mathrm{kHz}$, $L = ${tv(L, 'H')}$, $C = 47\,\mu\mathrm F$, $R = 5\,\Omega$, nicht l\u00fcckend. Bestimme den Mittelwert und die Schwankung Spitze-Spitze des Spulenstroms.`,
    fragen: [{name: '\\overline{I}_L', einheit: 'A', wert: Im, mess: {an: 'tr', el: 'i_L1', g: 'mittel', T: 0.004}},
      {name: '\\Delta I_L', einheit: 'A', wert: dI, tol: 0.03, mess: {an: 'tr', el: 'i_L1', g: 'pp', T: 0.004}}],
    tipps: [T`Der Kondensator hat im Mittel keinen Strom: $\overline{I}_L = \frac{U_a}{R}$.`, T`W\u00e4hrend $D\,T_s$ liegt $U_e - U_a$ an der Spule: $\Delta I_L = \frac{(U_e - U_a)\,D}{L f_s} = \frac{U_e D(1-D)}{L f_s}$.`],
    weg: [T`$U_a = D U_e = ${tv(D * Ue, 'V')}$, $\overline{I}_L = ${tv(Im, 'A')}$`, T`$\Delta I_L = \frac{${tv(Ue, 'V')}\cdot${nz(D)}\cdot${nz(1 - D)}}{${tv(L, 'H')}\cdot 20\,\mathrm{kHz}} = ${tv(dI, 'A')}$`]};
});

neu('ele', 2, 'ele_boost', 'Hochsetzsteller', () => {
  const Ue = 12, D = pick([0.25, 0.4, 0.5, 0.6]), R = 12;
  const Ua = Ue / (1 - D), Ie = Ua * Ua / (R * Ue);
  return {art: 'sch', sch: boost(Ue, D, 20e3, 470e-6, 47e-6, R),
    text: T`Hochsetzsteller $U_e = ${tv(Ue, 'V')}$, $D = ${nz(D)}$, $f_s = 20\,\mathrm{kHz}$, $L = 470\,\mu\mathrm H$, $C = 47\,\mu\mathrm F$, $R = 12\,\Omega$, ideal. Bestimme den Mittelwert der Ausgangsspannung und den mittleren Eingangsstrom.`,
    fragen: [{name: '\\overline{U}_a', einheit: 'V', wert: Ua, tol: 0.03, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.01}},
      {name: '\\overline{I}_e', einheit: 'A', wert: Ie, tol: 0.03, mess: {an: 'tr', el: 'i_L1', g: 'mittel', T: 0.01}}],
    tipps: [T`Spannungszeitfl\u00e4che der Spule: $U_e\,D\,T_s = (U_a - U_e)(1-D)\,T_s$.`, T`Daraus $U_a = \frac{U_e}{1-D}$. Ideal: $P_e = P_a$, also $I_e = \frac{U_a^2}{R\,U_e}$.`],
    weg: [T`$U_a = \frac{${tv(Ue, 'V')}}{1 - ${nz(D)}} = ${tv(Ua, 'V')}$`, T`$P_a = \frac{U_a^2}{R} = ${tv(Ua * Ua / R, 'W')}$, $I_e = \frac{P_a}{U_e} = ${tv(Ie, 'A')}$`]};
});

neu('ele', 2, 'ele_b2uf', 'B2 mit Schleusenspannung', () => {
  const U = pick([6, 9, 12]), Uf = 0.7, R = 100, Uh = SQ2 * U;
  const th = Math.asin(2 * Uf / Uh);
  const Ua = (2 * Uh * Math.cos(th) - 2 * Uf * (PI - 2 * th)) / PI * R / (R + 0.02);
  return {art: 'sch', sch: bruecke(U, Uf, R),
    text: T`B2-Br\u00fccke an $U = ${tv(U, 'V')}$ (Effektivwert), Last $100\,\Omega$, jede Diode mit Schleusenspannung $U_F = 0{,}7\,\mathrm V$. Welchen Mittelwert hat die Lastspannung? Rechne mit dem Leitwinkel.`,
    fragen: [{name: '\\overline{U}_d', einheit: 'V', wert: Ua, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.04}}],
    tipps: [T`Es leiten immer zwei Dioden in Reihe: $u_d = |u| - 2U_F$, solange $|u| > 2U_F$, sonst $0$.`,
      T`Leitbeginn $\vartheta_1 = \arcsin\frac{2U_F}{\hat U}$. $\overline{U}_d = \frac{1}{\pi}\int_{\vartheta_1}^{\pi - \vartheta_1}(\hat U\sin\vartheta - 2U_F)\,d\vartheta$.`],
    weg: [T`$\hat U = ${tv(Uh, 'V')}$, $\vartheta_1 = \arcsin\frac{1{,}4}{${nz(Uh, 4)}} = ${grad(th * 180 / PI)}$`,
      T`$\overline{U}_d = \frac{1}{\pi}\left[2\hat U\cos\vartheta_1 - 2U_F(\pi - 2\vartheta_1)\right] = ${tv(Ua, 'V')}$`,
      T`Faustformel $\frac{2\hat U}{\pi} - 2U_F = ${tv(2 * Uh / PI - 1.4, 'V')}$ liegt nahe daran.`]};
});

neu('ele', 3, 'ele_bau_buck', 'Baue einen Tiefsetzsteller', () => {
  const Ue = 48, Ua = pick([12, 18, 24]), R = 6, D = Ua / Ue;
  const sch = fest({gnd: [1, 6], T: 0.006, el: [E('U', 'U1', [1, 1], [1, 6], {U: Ue}), W([12, 1], [14, 1]), E('R', 'R1', [12, 1], [12, 6], {R}),
    E('VM', 'V1', [14, 1], [14, 6]), W([1, 6], [14, 6])]});
  const los = kopie(sch);
  los.el.push(E('S', 'S1', [1, 1], [5, 1], {modus: 'pwm', f: 20e3, D}), E('D', 'D1', [5, 6], [5, 1], {Uf: 0, Ron: 1e-3}), E('L', 'L1', [5, 1], [9, 1], {L: 470e-6}),
    E('C', 'C1', [9, 1], [9, 6], {C: 47e-6}), W([9, 1], [12, 1]));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Baue aus $U_e = 48\,\mathrm V$ einen Tiefsetzsteller f\u00fcr die Last $R = 6\,\Omega$: Mittelwert $${tv(Ua, 'V')}$, Schwankung am Ausgang h\u00f6chstens $0{,}5\,\mathrm V$. Simuliert werden $6\,\mathrm{ms}$, w\u00e4hle $L$ und $C$ so, dass es einschwingt (Richtwert $L \le 1\,\mathrm{mH}$, $C \le 100\,\mu\mathrm F$).`,
    pruef: [{text: T`Mittelwert $${tv(Ua, 'V')}$ (\u00b14 %)`, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.006}, min: Ua * 0.96, max: Ua * 1.04},
      {text: T`Schwankung $\Delta U_a \le 0{,}5\,\mathrm V$`, mess: {an: 'tr', el: 'V1', g: 'pp', T: 0.006}, min: 0, max: 0.5}],
    tipps: ['Reihenfolge ab der Quelle: Schalter, dann Knoten mit Freilaufdiode nach Masse (Kathode am Knoten), Spule, Kondensator parallel zur Last.', T`Tastgrad $D = \frac{U_a}{U_e}$. Startwerte: $f_s = 20\,\mathrm{kHz}$, $L = 470\,\mu\mathrm H$, $C = 47\,\mu\mathrm F$.`],
    weg: [T`$D = \frac{${tv(Ua, 'V')}}{48\,\mathrm V} = ${nz(D)}$`, T`$\Delta I_L = \frac{U_e D(1-D)}{L f_s}$, $\Delta U_a \approx \frac{\Delta I_L}{8 f_s C}$: mit den Startwerten $${tv(Ue * D * (1 - D) / (470e-6 * 20e3) / (8 * 20e3 * 47e-6), 'V')}$`]};
});

neu('ele', 3, 'ele_bau_boost', 'Baue einen Hochsetzsteller', () => {
  const Ue = 12, Ua = pick([18, 24, 30]), R = 12, D = 1 - Ue / Ua;
  const sch = fest({gnd: [1, 6], T: 0.012, el: [E('U', 'U1', [1, 1], [1, 6], {U: Ue}), W([12, 1], [14, 1]), E('R', 'R1', [12, 1], [12, 6], {R}),
    E('VM', 'V1', [14, 1], [14, 6]), W([1, 6], [14, 6])]});
  const los = kopie(sch);
  los.el.push(E('L', 'L1', [1, 1], [5, 1], {L: 470e-6}), E('S', 'S1', [5, 1], [5, 6], {modus: 'pwm', f: 20e3, D: Number(D.toFixed(4))}),
    E('D', 'D1', [5, 1], [9, 1], {Uf: 0, Ron: 1e-3}), E('C', 'C1', [9, 1], [9, 6], {C: 100e-6}), W([9, 1], [12, 1]));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Baue aus $U_e = 12\,\mathrm V$ einen Hochsetzsteller, der an $R = 12\,\Omega$ im Mittel $${tv(Ua, 'V')}$ liefert, Schwankung h\u00f6chstens $1\,\mathrm V$. Simuliert werden $12\,\mathrm{ms}$.`,
    pruef: [{text: T`Mittelwert $${tv(Ua, 'V')}$ (\u00b14 %)`, mess: {an: 'tr', el: 'V1', g: 'mittel', T: 0.012}, min: Ua * 0.96, max: Ua * 1.04},
      {text: T`Schwankung $\Delta U_a \le 1\,\mathrm V$`, mess: {an: 'tr', el: 'V1', g: 'pp', T: 0.012}, min: 0, max: 1}],
    tipps: ['Ab der Quelle: Spule, dann Knoten mit Schalter nach Masse, Diode (Anode am Knoten) zum Ausgang, Kondensator parallel zur Last.', T`$D = 1 - \frac{U_e}{U_a}$. Startwerte $f_s = 20\,\mathrm{kHz}$, $L = 470\,\mu\mathrm H$, $C = 100\,\mu\mathrm F$.`],
    weg: [T`$D = 1 - \frac{12}{${nz(Ua)}} = ${nz(D, 3)}$`, T`$\Delta U_a \approx \frac{I_a D}{f_s C} = ${tv(Ua / R * D / (20e3 * 100e-6), 'V')}$ mit den Startwerten`]};
});

// =================== RADS (Zeitverhalten, Zustandsraum) ===================
neu('rads', 1, 'rads_rc', 'RC-Sprungantwort', () => {
  const U = pick([5, 10, 12]), R = rE([1e3]), C = pick([1e-6, 2.2e-6, 4.7e-6, 10e-6]), tau = R * C, m = pick([0.5, 1, 2]), t1 = Number((m * tau).toPrecision(2));
  const uc = U * (1 - Math.exp(-t1 / tau)), i = U / R * Math.exp(-t1 / tau);
  return {art: 'sch', sch: {gnd: [1, 5], T: 5 * tau, el: [E('U', 'U1', [1, 1], [1, 5], {U}), E('AM', 'A1', [1, 1], [3, 1]), E('R', 'R1', [3, 1], [6, 1], {R}),
    E('C', 'C1', [6, 1], [6, 5], {C}), W([1, 5], [6, 5]), W([6, 1], [8, 1]), W([6, 5], [8, 5]), E('VM', 'V1', [8, 1], [8, 5])]},
    text: T`Bei $t = 0$ springt $U_1$ auf $${tv(U, 'V')}$, der Kondensator ist leer. $R = ${tv(R, '\u03a9')}$, $C = ${tv(C, 'F')}$. Bestimme $u_C$ und den Strom zum Zeitpunkt $t_1 = ${tv(t1, 's')}$.`,
    fragen: [{name: 'u_C(t_1)', einheit: 'V', wert: uc, mess: {an: 'tr', el: 'V1', g: 'wert', t: t1, T: 5 * tau}},
      {name: 'i(t_1)', einheit: 'A', wert: i, mess: {an: 'tr', el: 'A1', g: 'wert', t: t1, T: 5 * tau}}],
    tipps: [T`Zustandsgr\u00f6sse ist $u_C$: $RC\,\dot u_C + u_C = U$, also $\tau = RC$.`, T`$u_C(t) = U\left(1 - e^{-t/\tau}\right)$, $i(t) = \frac{U}{R}e^{-t/\tau}$.`],
    weg: [T`$\tau = RC = ${tv(tau, 's')}$, $\frac{t_1}{\tau} = ${nz(t1 / tau, 3)}$`, T`$u_C(t_1) = ${tv(U, 'V')}\left(1 - e^{-${nz(t1 / tau, 3)}}\right) = ${tv(uc, 'V')}$`, T`$i(t_1) = ${tv(i, 'A')}$`]};
});

neu('rads', 1, 'rads_rl', 'RL-Einschaltvorgang', () => {
  const U = pick([5, 10, 24]), R = pick([10, 22, 47, 100]), L = pick([10e-3, 22e-3, 47e-3, 100e-3]), tau = L / R, m = pick([0.5, 1, 2]), t1 = Number((m * tau).toPrecision(2));
  const i = U / R * (1 - Math.exp(-t1 / tau)), ul = U * Math.exp(-t1 / tau);
  return {art: 'sch', sch: {gnd: [1, 5], T: 5 * tau, el: [E('U', 'U1', [1, 1], [1, 5], {U}), E('AM', 'A1', [1, 1], [3, 1]), E('R', 'R1', [3, 1], [6, 1], {R}),
    E('L', 'L1', [6, 1], [6, 5], {L}), W([1, 5], [6, 5]), W([6, 1], [8, 1]), W([6, 5], [8, 5]), E('VM', 'V1', [8, 1], [8, 5])]},
    text: T`Bei $t = 0$ springt $U_1$ auf $${tv(U, 'V')}$, $R = ${tv(R, '\u03a9')}$, $L = ${tv(L, 'H')}$. Bestimme Strom und Spulenspannung bei $t_1 = ${tv(t1, 's')}$.`,
    fragen: [{name: 'i(t_1)', einheit: 'A', wert: i, mess: {an: 'tr', el: 'A1', g: 'wert', t: t1, T: 5 * tau}},
      {name: 'u_L(t_1)', einheit: 'V', wert: ul, mess: {an: 'tr', el: 'V1', g: 'wert', t: t1, T: 5 * tau}}],
    tipps: [T`Zustandsgr\u00f6sse ist $i_L$: $L\,\dot i + R\,i = U$, also $\tau = \frac{L}{R}$.`, T`$i(t) = \frac{U}{R}\left(1 - e^{-t/\tau}\right)$, $u_L = U e^{-t/\tau}$.`],
    weg: [T`$\tau = \frac{L}{R} = ${tv(tau, 's')}$`, T`$i(t_1) = ${tv(i, 'A')}$, $u_L(t_1) = ${tv(ul, 'V')}$`]};
});

neu('rads', 2, 'rads_rlc', 'RLC: Eigenwerte und \u00dcberschwingen', () => {
  const U = 10, L = pick([10e-3, 22e-3]), C = pick([1e-6, 2.2e-6, 4.7e-6]), z = pick([0.1, 0.2, 0.3, 0.4]);
  const R = Math.round(2 * z * Math.sqrt(L / C));
  const del = R / (2 * L), w0 = 1 / Math.sqrt(L * C), wd = Math.sqrt(w0 * w0 - del * del), tm = PI / wd, um = U * (1 + Math.exp(-del * PI / wd));
  const Ts = Number((2.5 * tm).toPrecision(2));
  return {art: 'sch', sch: {gnd: [1, 5], T: Ts, el: [E('U', 'U1', [1, 1], [1, 5], {U}), E('R', 'R1', [1, 1], [4, 1], {R}), E('L', 'L1', [4, 1], [7, 1], {L}),
    E('C', 'C1', [7, 1], [7, 5], {C}), W([1, 5], [7, 5]), W([7, 1], [9, 1]), W([7, 5], [9, 5]), E('VM', 'V1', [9, 1], [9, 5])]},
    text: T`Reihenschwingkreis, Sprung $U = 10\,\mathrm V$ bei $t = 0$, Speicher leer. $R = ${tv(R, '\u03a9')}$, $L = ${tv(L, 'H')}$, $C = ${tv(C, 'F')}$. Zust\u00e4nde $x = [u_C,\ i_L]^T$. Bestimme aus den Eigenwerten von $A$ die erste Spitze von $u_C$: H\u00f6he und Zeitpunkt.`,
    fragen: [{name: 'u_{C,max}', einheit: 'V', wert: um, mess: {an: 'tr', el: 'V1', g: 'max', T: Ts}}, {name: 't_{max}', einheit: 's', wert: tm, mess: {an: 'tr', el: 'V1', g: 'tmax', T: Ts}}],
    tipps: [T`$A = \begin{bmatrix} 0 & \frac1C \\ -\frac1L & -\frac RL\end{bmatrix}$, $\det(\lambda I - A) = \lambda^2 + \frac RL\lambda + \frac{1}{LC}$.`,
      T`$\lambda_{1,2} = -\delta \pm j\omega_d$ mit $\delta = \frac{R}{2L}$, $\omega_d = \sqrt{\omega_0^2 - \delta^2}$. Erste Spitze bei $t = \frac{\pi}{\omega_d}$, H\u00f6he $U\left(1 + e^{-\delta\pi/\omega_d}\right)$.`],
    weg: [T`$\delta = \frac{R}{2L} = ${nz(del, 4)}\,\mathrm{s^{-1}}$, $\omega_0 = \frac{1}{\sqrt{LC}} = ${nz(w0, 4)}\,\mathrm{s^{-1}}$`,
      T`$\lambda_{1,2} = -${nz(del, 4)} \pm j\,${nz(wd, 4)}\ \mathrm{s^{-1}}$`, T`$t_{max} = \frac{\pi}{\omega_d} = ${tv(tm, 's')}$, $u_{C,max} = ${tv(um, 'V')}$`]};
});

function bsbKette(a0, a1, b0, c0) {
  // x1' = x2, x2' = -a0 x1 - a1 x2 + b0 u, y = c0 x1. Integrator I1 liefert x2, I2 liefert x1.
  return {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'B', t: 'k', K: b0, x: 1.5, y: 2},
    {id: 'S', t: 'sum', vz: '+--', x: 4.5, y: 2}, {id: 'I1', t: 'int', K: 1, x: 6, y: 2}, {id: 'I2', t: 'int', K: 1, x: 9, y: 2},
    {id: 'C', t: 'k', K: c0, x: 12, y: 2}, {id: 'y', t: 'aus', x: 15, y: 2},
    {id: 'a1', t: 'k', K: a1, x: 6, y: 4, sp: true}, {id: 'a0', t: 'k', K: a0, x: 9, y: 0, sp: true}],
  ln: [{von: 'u', nach: 'B'}, {von: 'B', nach: 'S', port: 0}, {von: 'S', nach: 'I1'}, {von: 'I1', nach: 'I2'}, {von: 'I2', nach: 'C'}, {von: 'C', nach: 'y'},
    {von: 'I1', nach: 'a1'}, {von: 'a1', nach: 'S', port: 1}, {von: 'I2', nach: 'a0'}, {von: 'a0', nach: 'S', port: 2}]};
}
const leerBsb = () => ({bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1, fest: true}, {id: 'y', t: 'aus', x: 15, y: 2, fest: true}], ln: []});

neu('rads', 2, 'rads_zr', 'Zustandsraum aus dem Blockschaltbild', () => {
  const [p1, p2] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [2, 4]]);
  const a1 = p1 + p2, a0 = p1 * p2, b0 = pick([1, 2, 4]), c0 = pick([1, 2, 3]);
  return {art: 'bsb', bsb: bsbKette(a0, a1, b0, c0),
    text: T`Das Blockschaltbild zeigt ein System 2. Ordnung mit zwei Integratoren. W\u00e4hle $x_1$ am Ausgang des rechten, $x_2$ am Ausgang des linken Integrators. Stelle $A$ auf und bestimme die Eigenwerte (erst den gr\u00f6sseren) und den Endwert der Sprungantwort.`,
    fragen: [{name: '\\lambda_1', einheit: '1/s', wert: -p1, mess: {an: 'tf', g: 'pol', i: 0}}, {name: '\\lambda_2', einheit: '1/s', wert: -p2, mess: {an: 'tf', g: 'pol', i: 1}},
      {name: 'y(\\infty)', einheit: '', wert: c0 * b0 / a0, mess: {an: 'tf', g: 'k0'}}],
    tipps: [T`Vor jedem Integrator steht seine Ableitung: $\dot x_1 = x_2$, $\dot x_2 = -${a0}\,x_1 - ${a1}\,x_2 + ${b0}\,u$.`,
      T`$A = \begin{bmatrix}0 & 1\\ -${a0} & -${a1}\end{bmatrix}$, $\det(\lambda I - A) = \lambda^2 + ${a1}\lambda + ${a0}$. Endwert: $\dot x = 0$.`],
    weg: [T`$A = \begin{bmatrix}0 & 1\\ -${a0} & -${a1}\end{bmatrix}$, $b = \begin{bmatrix}0\\ ${b0}\end{bmatrix}$, $c^T = \begin{bmatrix}${c0} & 0\end{bmatrix}$`,
      T`$\lambda^2 + ${a1}\lambda + ${a0} = (\lambda + ${p1})(\lambda + ${p2})$: $\lambda_1 = -${p1}$, $\lambda_2 = -${p2}$`,
      T`Endwert: $x_2 = 0$, $${a0}\,x_1 = ${b0}$, $y = ${c0}\cdot\frac{${b0}}{${a0}} = ${nz(c0 * b0 / a0, 3)}$`]};
});

neu('rads', 3, 'rads_bau_zr', 'Baue ein Zustandsraummodell', () => {
  const a11 = pick([-1, -2, 0]), a12 = pick([1, 2]), a21 = pick([-2, -3, -4]), a22 = pick([-1, -3]), b2 = pick([1, 2]), c1 = 1;
  // G = c (sI - A)^-1 b mit b = [0, b2], c = [c1, 0]: G = c1 * a12 * b2 / (s^2 - (a11+a22) s + a11 a22 - a12 a21)
  const tr = a11 + a22, det = a11 * a22 - a12 * a21;
  const num = [c1 * a12 * b2], den = [1, -tr, det];
  const los = {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'B', t: 'k', K: b2, x: 1.5, y: 2},
    {id: 'S2', t: 'sum', vz: '+++', x: 4, y: 2}, {id: 'I2', t: 'int', K: 1, x: 5.5, y: 2}, {id: 'S1', t: 'sum', vz: '++', x: 11.5, y: 2}, {id: 'I1', t: 'int', K: 1, x: 13, y: 2},
    {id: 'y', t: 'aus', x: 16, y: 2}, {id: 'g22', t: 'k', K: a22, x: 5.5, y: 4, sp: true}, {id: 'g21', t: 'k', K: a21, x: 8.5, y: 0, sp: true},
    {id: 'g12', t: 'k', K: a12, x: 8.5, y: 2}, {id: 'g11', t: 'k', K: a11, x: 13, y: 4, sp: true}],
  ln: [{von: 'u', nach: 'B'}, {von: 'B', nach: 'S2', port: 0}, {von: 'S2', nach: 'I2'}, {von: 'I2', nach: 'g22'}, {von: 'g22', nach: 'S2', port: 1},
    {von: 'I1', nach: 'g21'}, {von: 'g21', nach: 'S2', port: 2}, {von: 'I2', nach: 'g12'}, {von: 'g12', nach: 'S1', port: 0},
    {von: 'S1', nach: 'I1'}, {von: 'I1', nach: 'g11'}, {von: 'g11', nach: 'S1', port: 1}, {von: 'I1', nach: 'y'}]};
  if (a11 === 0) { los.bl = los.bl.filter(b => b.id !== 'g11'); los.ln = los.ln.filter(l => l.von !== 'g11' && l.nach !== 'g11'); los.bl.find(b => b.id === 'S1').vz = '+'; }
  const mat = T`A = \begin{bmatrix}${a11} & ${a12}\\ ${a21} & ${a22}\end{bmatrix},\ b = \begin{bmatrix}0\\ ${b2}\end{bmatrix},\ c^T = \begin{bmatrix}1 & 0\end{bmatrix}`;
  return {art: 'bsb', bau: true, bsb: leerBsb(), loesung: los,
    text: T`Baue das Blockschaltbild zu $\dot x = Ax + bu$, $y = c^Tx$ mit $${mat}$. Nur Integratoren, Verst\u00e4rker und Summierer.`,
    pruef: [{text: T`\u00dcbertragungsfunktion $G(s) = c^T(sI - A)^{-1}b$ stimmt`, mess: {an: 'tf', g: 'gleich', num: num, den: den}, min: 1, max: 1}],
    tipps: ['Pro Zustand ein Integrator, an seinem Ausgang steht x_i, an seinem Eingang die Ableitung. Vor jeden Integrator ein Summierer mit allen Termen der Zeile von A.', T`Zeile 1: $\dot x_1 = ${lin([[a11, 'x_1'], [a12, 'x_2']])}$, Zeile 2: $\dot x_2 = ${lin([[a21, 'x_1'], [a22, 'x_2'], [b2, 'u']])}$. Negative Faktoren als Verst\u00e4rker mit negativem Wert oder mit Minus am Summierer.`],
    weg: [T`$G(s) = ${K.tfTex(num, den.slice().reverse())}$`, 'Musterl\u00f6sung laden zeigt einen m\u00f6glichen Aufbau.']};
});

neu('rads', 3, 'rads_bau_rlc', 'Baue einen Schwingkreis mit Vorgabe', () => {
  const L = 10e-3, C = 1e-6, ue = pick([0.1, 0.2, 0.3]);
  const lnu = Math.log(ue), z = -lnu / Math.sqrt(PI * PI + lnu * lnu), R = 2 * z * Math.sqrt(L / C);
  const sch = fest({gnd: [1, 5], T: 0.002, el: [E('U', 'U1', [1, 1], [1, 5], {U: 10}), E('L', 'L1', [5, 1], [8, 1], {L}), E('C', 'C1', [8, 1], [8, 5], {C}),
    W([1, 5], [8, 5]), W([8, 1], [10, 1]), W([8, 5], [10, 5]), E('VM', 'V1', [10, 1], [10, 5])]});
  const los = kopie(sch); los.el.push(E('R', 'R1', [1, 1], [5, 1], {R: Number(R.toPrecision(3))}));
  return {art: 'sch', bau: true, sch, loesung: los,
    text: T`Erg\u00e4nze den Reihenschwingkreis ($L = 10\,\mathrm{mH}$, $C = 1\,\mu\mathrm F$, Sprung $10\,\mathrm V$) um einen Widerstand, sodass $u_C$ um $${Math.round(ue * 100)}\,\%$ \u00fcberschwingt.`,
    pruef: [{text: T`Spitze $${tv(10 * (1 + ue), 'V')}$ (\u00b11 %)`, mess: {an: 'tr', el: 'V1', g: 'max', T: 0.002}, min: 10 * (1 + ue) * 0.99, max: 10 * (1 + ue) * 1.01}],
    tipps: [T`\u00dcberschwingen $\ddot u = e^{-\pi D/\sqrt{1 - D^2}}$, aufgel\u00f6st $D = \frac{-\ln\ddot u}{\sqrt{\pi^2 + \ln^2\ddot u}}$.`, T`Beim Reihenkreis ist $D = \frac{R}{2}\sqrt{\frac{C}{L}}$, also $R = 2D\sqrt{\frac LC}$.`],
    weg: [T`$D = ${nz(z, 3)}$`, T`$R = 2\cdot${nz(z, 3)}\cdot\sqrt{\frac{10\,\mathrm{mH}}{1\,\mu\mathrm F}} = ${tv(R, '\u03a9')}$`]};
});

// =================== MDS (Blockschaltbilder, dynamische Systeme) ===================
// Die Aufgaben mit G(s) (IDs mds_*) gehoeren seit der Pruefung von PR #68 zu RADS: Laplace, G(s) und Regelkreis
// stehen nicht im Stoff von MDS. Die IDs bleiben, damit der Fortschritt im Browser erhalten bleibt.
neu('rads', 1, 'mds_reihe', 'Reihenschaltung', () => {
  const K1 = pick([2, 4, 5]), T1 = pick([0.5, 1, 2]), K2 = pick([0.5, 1.5, 3]);
  return {art: 'bsb', bsb: {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'G1', t: 'pt1', K: K1, T: T1, x: 2, y: 2}, {id: 'G2', t: 'k', K: K2, x: 6, y: 2}, {id: 'y', t: 'aus', x: 10, y: 2}],
    ln: [{von: 'u', nach: 'G1'}, {von: 'G1', nach: 'G2'}, {von: 'G2', nach: 'y'}]},
    text: T`Ein PT1-Glied ($K = ${nz(K1)}$, $T = ${nz(T1)}\,\mathrm s$) und ein P-Glied ($K = ${nz(K2)}$) in Reihe. Bestimme Pol und Endwert der Antwort auf den Einheitssprung.`,
    fragen: [{name: 's_p', einheit: '1/s', wert: -1 / T1, mess: {an: 'tf', g: 'pol', i: 0}}, {name: 'y(\\infty)', einheit: '', wert: K1 * K2, mess: {an: 'tf', g: 'k0'}}],
    tipps: ['In Reihe multiplizieren sich die \u00dcbertragungsfunktionen.', T`$G = \frac{K_1K_2}{T s + 1}$: Pol bei $s = -\frac1T$, Endwert $G(0)$.`],
    weg: [T`$G(s) = \frac{${nz(K1 * K2)}}{${ks(T1)}s + 1}$`, T`$s_p = -\frac{1}{${nz(T1)}} = ${nz(-1 / T1)}\,\mathrm{s^{-1}}$, $y(\infty) = ${nz(K1 * K2)}$`]};
});

function regelkreis(KR, KS, Ts) {
  return {bl: [{id: 'w', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'S', t: 'sum', vz: '+-', x: 2, y: 2}, {id: 'R', t: 'k', K: KR, x: 4, y: 2},
    {id: 'P', t: 'pt1', K: KS, T: Ts, x: 7, y: 2}, {id: 'y', t: 'aus', x: 11, y: 2}],
  ln: [{von: 'w', nach: 'S', port: 0}, {von: 'S', nach: 'R'}, {von: 'R', nach: 'P'}, {von: 'P', nach: 'y'}, {von: 'P', nach: 'S', port: 1}]};
}
neu('rads', 1, 'mds_rueck', 'P-Regler an PT1', () => {
  const KR = pick([1, 2, 4, 9]), KS = pick([0.5, 1, 2]), Ts = pick([0.5, 1, 2]), V = KR * KS;
  return {art: 'bsb', bsb: regelkreis(KR, KS, Ts),
    text: T`P-Regler $K_R = ${nz(KR)}$ an der Strecke $\frac{${nz(KS)}}{${ks(Ts)}s + 1}$, Gegenkopplung mit 1. Bestimme den Pol des geschlossenen Kreises und den Endwert bei einem Sollwertsprung auf 1.`,
    fragen: [{name: 's_p', einheit: '1/s', wert: -(1 + V) / Ts, mess: {an: 'tf', g: 'pol', i: 0}}, {name: 'y(\\infty)', einheit: '', wert: V / (1 + V), mess: {an: 'tf', g: 'k0'}}],
    tipps: [T`Geschlossener Kreis: $G_w = \frac{G_0}{1 + G_0}$ mit $G_0 = K_R G_S$.`, T`$G_w = \frac{K_RK_S}{T s + 1 + K_RK_S}$, Endwert $\frac{V}{1+V}$ mit $V = K_RK_S$.`],
    weg: [T`$V = K_RK_S = ${nz(V)}$`, T`$G_w = \frac{${nz(V)}}{${ks(Ts)}s + ${nz(1 + V)}}$: $s_p = -\frac{${nz(1 + V)}}{${nz(Ts)}} = ${nz(-(1 + V) / Ts)}\,\mathrm{s^{-1}}$`,
      T`$y(\infty) = \frac{${nz(V)}}{${nz(1 + V)}} = ${nz(V / (1 + V), 3)}$, bleibende Abweichung $${nz(1 / (1 + V), 3)}$`]};
});

neu('rads', 2, 'mds_parallel', 'Parallelschaltung mit Durchgriff', () => {
  const K1 = pick([1, 2, 3]), T1 = pick([0.5, 1, 2]), K2 = pick([0.5, 1, 2]);
  return {art: 'bsb', bsb: {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'G1', t: 'pt1', K: K1, T: T1, x: 3, y: 2}, {id: 'G2', t: 'k', K: K2, x: 3, y: 4},
    {id: 'S', t: 'sum', vz: '++', x: 7, y: 2}, {id: 'y', t: 'aus', x: 10, y: 2}],
    ln: [{von: 'u', nach: 'G1'}, {von: 'u', nach: 'G2'}, {von: 'G1', nach: 'S', port: 0}, {von: 'G2', nach: 'S', port: 1}, {von: 'S', nach: 'y'}]},
    text: T`PT1 ($K = ${nz(K1)}$, $T = ${nz(T1)}\,\mathrm s$) parallel zu einem P-Glied ($K = ${nz(K2)}$). Bestimme Anfangswert $y(0^+)$ und Endwert der Sprungantwort sowie die Nullstelle.`,
    fragen: [{name: 'y(0^+)', einheit: '', wert: K2, mess: {an: 'sp', g: 'anf'}}, {name: 'y(\\infty)', einheit: '', wert: K1 + K2, mess: {an: 'tf', g: 'k0'}},
      {name: 's_0', einheit: '1/s', wert: -(K1 + K2) / (K2 * T1), mess: {an: 'tf', g: 'null'}}],
    tipps: [T`Parallel addieren: $G = \frac{K_1}{T s + 1} + K_2 = \frac{K_2 T s + K_1 + K_2}{T s + 1}$.`, T`Anfangswert: $\lim_{s\to\infty} G(s)$ (der PT1-Teil startet bei 0). Endwert: $G(0)$.`],
    weg: [T`$G(s) = \frac{${ks(K2 * T1)}s + ${nz(K1 + K2)}}{${ks(T1)}s + 1}$`, T`$y(0^+) = ${nz(K2)}$, $y(\infty) = ${nz(K1 + K2)}$, $s_0 = ${nz(-(K1 + K2) / (K2 * T1), 3)}\,\mathrm{s^{-1}}$`]};
});

neu('rads', 2, 'mds_pt2', 'Regelkreis 2. Ordnung', () => {
  const K = pick([2, 4, 5, 8, 10]), Ts = pick([0.25, 0.5, 1]);
  if (K * Ts <= 0.3) return null;
  const w0 = Math.sqrt(K / Ts), d = 1 / (2 * Math.sqrt(K * Ts));
  return {art: 'bsb', bsb: {bl: [{id: 'w', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'S', t: 'sum', vz: '+-', x: 2, y: 2}, {id: 'R', t: 'k', K, x: 3.5, y: 2},
    {id: 'I', t: 'int', K: 1, x: 6, y: 2}, {id: 'P', t: 'pt1', K: 1, T: Ts, x: 9, y: 2}, {id: 'y', t: 'aus', x: 12.5, y: 2}],
  ln: [{von: 'w', nach: 'S', port: 0}, {von: 'S', nach: 'R'}, {von: 'R', nach: 'I'}, {von: 'I', nach: 'P'}, {von: 'P', nach: 'y'}, {von: 'P', nach: 'S', port: 1}]},
    text: T`Offener Kreis $G_0 = \frac{${nz(K)}}{s\,(${ks(Ts)}s + 1)}$, Gegenkopplung mit 1. Bestimme Kennkreisfrequenz $\omega_0$ und D\u00e4mpfung $D$ des geschlossenen Kreises.`,
    fragen: [{name: '\\omega_0', einheit: '1/s', wert: w0, mess: {an: 'tf', g: 'w0'}}, {name: 'D', einheit: '', wert: d, mess: {an: 'tf', g: 'd'}}],
    tipps: [T`$G_w = \frac{G_0}{1 + G_0} = \frac{K}{T s^2 + s + K}$.`, T`Auf Normalform $\frac{\omega_0^2}{s^2 + 2D\omega_0 s + \omega_0^2}$ bringen: durch $T$ teilen.`],
    weg: [T`$G_w = \frac{${nz(K / Ts)}}{s^2 + ${ks(1 / Ts)}s + ${nz(K / Ts)}}$`, T`$\omega_0 = \sqrt{${nz(K / Ts)}} = ${nz(w0, 4)}\,\mathrm{s^{-1}}$`, T`$2D\omega_0 = ${nz(1 / Ts)}$: $D = ${nz(d, 3)}$`]};
});

neu('rads', 2, 'mds_innen', 'Verschachtelte Schleifen', () => {
  const a = pick([1, 2, 3]), K = pick([2, 4, 6]);
  return {art: 'bsb', bsb: {bl: [{id: 'w', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'S1', t: 'sum', vz: '+-', x: 2, y: 2}, {id: 'R', t: 'k', K, x: 3.5, y: 2},
    {id: 'S2', t: 'sum', vz: '+-', x: 6.5, y: 2}, {id: 'I', t: 'int', K: 1, x: 8, y: 2}, {id: 'a', t: 'k', K: a, x: 8, y: 4, sp: true}, {id: 'y', t: 'aus', x: 12, y: 2}],
  ln: [{von: 'w', nach: 'S1', port: 0}, {von: 'S1', nach: 'R'}, {von: 'R', nach: 'S2', port: 0}, {von: 'S2', nach: 'I'}, {von: 'I', nach: 'a'}, {von: 'a', nach: 'S2', port: 1},
    {von: 'I', nach: 'y'}, {von: 'I', nach: 'S1', port: 1}]},
    text: T`Innen ein Integrator mit Gegenkopplung $a = ${a}$, aussen P-Regler $K = ${K}$ mit Gegenkopplung 1. Bestimme Pol und Endwert der Sprungantwort.`,
    fragen: [{name: 's_p', einheit: '1/s', wert: -(a + K), mess: {an: 'tf', g: 'pol', i: 0}}, {name: 'y(\\infty)', einheit: '', wert: K / (a + K), mess: {an: 'tf', g: 'k0'}}],
    tipps: [T`Von innen nach aussen: Die innere Schleife ergibt $\frac{1/s}{1 + a/s} = \frac{1}{s + a}$.`, T`Aussen: $G_0 = \frac{K}{s + a}$, $G_w = \frac{K}{s + a + K}$.`],
    weg: [T`$G_{innen} = \frac{1}{s + ${a}}$`, T`$G_w = \frac{${K}}{s + ${a + K}}$: $s_p = -${a + K}\,\mathrm{s^{-1}}$, $y(\infty) = \frac{${K}}{${a + K}} = ${nz(K / (a + K), 3)}$`]};
});

neu('mds', 3, 'mds_bau_dgl', 'Baue ein System aus seiner DGL', () => {
  const a1 = pick([2, 3, 4, 5]), a0 = pick([2, 4, 6, 8]), b0 = pick([1, 2, 5]);
  return {art: 'bsb', bau: true, bsb: leerBsb(), loesung: bsbKette(a0, a1, b0, 1),
    text: T`Baue das Blockschaltbild zur Differentialgleichung $\ddot y + ${a1}\,\dot y + ${a0}\,y = ${b0}\,u$ (Anfangswerte null). Nur Integratoren, Verst\u00e4rker und Summierer.`,
    pruef: [{text: T`$G(s) = \frac{${b0}}{s^2 + ${a1}s + ${a0}}$ stimmt`, mess: {an: 'tf', g: 'gleich', num: [b0], den: [1, a1, a0]}, min: 1, max: 1}],
    tipps: [T`Nach der h\u00f6chsten Ableitung aufl\u00f6sen: $\ddot y = ${b0}\,u - ${a1}\,\dot y - ${a0}\,y$.`, T`Zwei Integratoren in Reihe: $\ddot y \to \dot y \to y$. $\dot y$ und $y$ \u00fcber Verst\u00e4rker ${a1} und ${a0} mit Minus auf den Summierer vor dem ersten Integrator zur\u00fcckf\u00fchren.`],
    weg: [T`$G(s) = \frac{Y}{U} = \frac{${b0}}{s^2 + ${a1}s + ${a0}}$`, 'Musterl\u00f6sung laden zeigt den Aufbau mit Integratorkette.']};
});

neu('rads', 3, 'mds_bau_regler', 'Baue einen P-Regelkreis', () => {
  const KS = pick([0.5, 1, 2]), Ts = pick([1, 2]), e = pick([0.1, 0.2, 0.05]);
  const V = 1 / e - 1, KR = V / KS;
  const sch = {bl: [{id: 'w', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1, fest: true}, {id: 'P', t: 'pt1', K: KS, T: Ts, x: 8, y: 2, fest: true}, {id: 'y', t: 'aus', x: 12, y: 2, fest: true}],
    ln: [{von: 'P', nach: 'y'}]};
  const los = regelkreis(KR, KS, Ts);
  return {art: 'bsb', bau: true, bsb: sch, loesung: los,
    text: T`Die Strecke $\frac{${nz(KS)}}{${ks(Ts)}s + 1}$ ist gegeben. Baue einen Regelkreis mit P-Regler und Gegenkopplung, sodass die bleibende Regelabweichung bei einem Sollwertsprung $${nz(e * 100)}\,\%$ betr\u00e4gt.`,
    pruef: [{text: T`Endwert $${nz(1 - e, 3)}$ (\u00b11 %)`, mess: {an: 'tf', g: 'k0'}, min: (1 - e) * 0.99, max: (1 - e) * 1.01},
      {text: T`Pol bei $-\frac{1 + K_RK_S}{T} = ${nz(-(1 + V) / Ts, 3)}\,\mathrm{s^{-1}}$ (\u00b12 %)`, mess: {an: 'tf', g: 'pol', i: 0}, min: -(1 + V) / Ts * 1.02, max: -(1 + V) / Ts * 0.98}],
    tipps: [T`Bleibende Abweichung beim P-Regler: $e_\infty = \frac{1}{1 + V}$ mit $V = K_RK_S$.`, T`$V = \frac{1}{e_\infty} - 1 = ${nz(V)}$, also $K_R = \frac{V}{K_S}$. Summierer mit $+-$, Ausgang der Strecke auf den Minus-Eingang.`],
    weg: [T`$V = ${nz(V)}$, $K_R = ${nz(KR, 4)}$`, T`$G_w = \frac{${nz(V)}}{${ks(Ts)}s + ${nz(1 + V)}}$`]};
});

neu('rads', 3, 'mds_bau_pt2', 'Baue ein PT2-Glied', () => {
  const w0 = pick([1, 2, 4, 5]), d = pick([0.2, 0.5, 0.7, 1]);
  const den = [1, 2 * d * w0, w0 * w0], num = [w0 * w0];
  return {art: 'bsb', bau: true, bsb: leerBsb(), loesung: bsbKette(w0 * w0, 2 * d * w0, w0 * w0, 1),
    text: T`Baue ein PT2-Glied mit $K = 1$, $\omega_0 = ${w0}\,\mathrm{s^{-1}}$ und $D = ${nz(d)}$. Erlaubt sind alle Bl\u00f6cke.`,
    pruef: [{text: T`$G(s) = \frac{${nz(w0 * w0)}}{s^2 + ${ks(2 * d * w0)}s + ${nz(w0 * w0)}}$ stimmt`, mess: {an: 'tf', g: 'gleich', num, den}, min: 1, max: 1}],
    tipps: [T`Normalform $G = \frac{\omega_0^2}{s^2 + 2D\omega_0 s + \omega_0^2}$.`, T`Einfachster Weg: ein Block $G(s)$ mit Z\u00e4hler "${nz(w0 * w0).replace('{,}', '.')}" und Nenner "1 ${nz(2 * d * w0).replace('{,}', '.')} ${nz(w0 * w0).replace('{,}', '.')}". Lehrreicher: Integratorkette mit R\u00fcckf\u00fchrungen.`],
    weg: [T`$2D\omega_0 = ${nz(2 * d * w0)}$, $\omega_0^2 = ${nz(w0 * w0)}$`]};
});

// MDS: nur Stoff aus notizen/mds (Kapitel 1 DG 1. Ordnung, Kapitel 3 Schwingungsgleichung, Kapitel 5 Integratorkette).
// Gefragt sind Gleichgewicht, Zeitkonstante, lambda = rho +- i omega und D, kein G(s).
function bsbDg1(a, b) {
  // y' = b u - a y: Integrator I liefert y, Rueckfuehrung ueber A mit Minus
  return {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'B', t: 'k', K: b, x: 1.5, y: 2},
    {id: 'S', t: 'sum', vz: '+-', x: 4.5, y: 2}, {id: 'I', t: 'int', K: 1, x: 6.5, y: 2}, {id: 'y', t: 'aus', x: 10, y: 2},
    {id: 'A', t: 'k', K: a, x: 6.5, y: 4, sp: true}],
  ln: [{von: 'u', nach: 'B'}, {von: 'B', nach: 'S', port: 0}, {von: 'S', nach: 'I'}, {von: 'I', nach: 'y'}, {von: 'I', nach: 'A'}, {von: 'A', nach: 'S', port: 1}]};
}
function bsbFeder(m, mu, k, F) {
  // Rezept Simulink (k5_simulation): x'' = (F - mu x' - k x) / m, zwei Integratoren, Rueckfuehrungen mit Minus
  return {bl: [{id: 'u', t: 'ein', x: 0, y: 2, signal: 'sprung', h: 1}, {id: 'F', t: 'k', K: F, x: 1.5, y: 2},
    {id: 'S', t: 'sum', vz: '+--', x: 4.5, y: 2}, {id: 'M', t: 'k', K: 1 / m, x: 6.5, y: 2}, {id: 'I1', t: 'int', K: 1, x: 9.5, y: 2},
    {id: 'I2', t: 'int', K: 1, x: 12.5, y: 2}, {id: 'y', t: 'aus', x: 16, y: 2},
    {id: 'mu', t: 'k', K: mu, x: 9.5, y: 4, sp: true}, {id: 'k', t: 'k', K: k, x: 12.5, y: 0, sp: true}],
  ln: [{von: 'u', nach: 'F'}, {von: 'F', nach: 'S', port: 0}, {von: 'S', nach: 'M'}, {von: 'M', nach: 'I1'}, {von: 'I1', nach: 'I2'}, {von: 'I2', nach: 'y'},
    {von: 'I1', nach: 'mu'}, {von: 'mu', nach: 'S', port: 1}, {von: 'I2', nach: 'k'}, {von: 'k', nach: 'S', port: 2}]};
}
neu('mds', 1, 'mds_dg1', 'DG 1. Ordnung aus der Integratorkette', () => {
  const a = pick([0.2, 0.5, 1, 2, 4]), b = pick([1, 2, 3, 5]);
  return {art: 'bsb', bsb: bsbDg1(a, b),
    text: T`Lies aus dem Blockschaltbild die Differentialgleichung f\u00fcr $y$ ab. Anfangswert $y(0) = 0$, der Eingang $u$ springt bei $t = 0$ auf 1 (Zeit in s). Bestimme das Gleichgewicht $\bar y$ und die Zeitkonstante $\tau$.`,
    fragen: [{name: '\\bar y', einheit: '', wert: b / a, mess: {an: 'tf', g: 'k0'}}, {name: '\\tau', einheit: 's', wert: 1 / a, mess: {an: 'tf', g: 'tau'}}],
    tipps: [T`Der Integrator bekommt $y'$ und gibt $y$ aus. Am Summierer steht also $y' = ${nz(b)}\,u - ${nz(a)}\,y$.`,
      T`Gleichgewicht: $y' = 0$ setzen. Die L\u00f6sung ist $y = \bar y\,(1 - e^{-t/\tau})$ wie bei Newton, RC und RL.`],
    weg: [T`$y' = ${nz(b)} - ${nz(a)}\,y$ f\u00fcr $t > 0$`, T`$y' = 0$: $\bar y = \frac{${nz(b)}}{${nz(a)}} = ${nz(b / a)}$`,
      T`$\tau = \frac{1}{${nz(a)}} = ${nz(1 / a)}\,\mathrm s$, nach $3\tau$ sind 95 % von $\bar y$ erreicht.`]};
});
neu('mds', 2, 'mds_feder', 'Feder-Masse-D\u00e4mpfer: \u03bb, D und Gleichgewicht', () => {
  const m = pick([1, 2, 5, 10]), rho = pick([-0.5, -1, -2]), om = pick([1, 2, 2.5, 3, 4]), F = pick([5, 10, 20, 50]);
  const mu = -2 * m * rho, k = m * (rho * rho + om * om), D = Math.sqrt(mu * mu / (4 * m * k));
  return {art: 'bsb', bsb: bsbFeder(m, mu, k, F),
    text: T`Masse $m = ${nz(m)}\,\mathrm{kg}$ an einer Feder $k = ${nz(k)}\,\mathrm{N/m}$ mit D\u00e4mpfer $\mu = ${nz(mu)}\,\mathrm{Ns/m}$, Start in Ruhe bei $x = 0$. Ab $t = 0$ zieht die Kraft $F = ${nz(F)}\,\mathrm N$. Das Blockschaltbild rechnet $m\,x'' + \mu\,x' + k\,x = F$. Bestimme $\lambda = \rho \pm i\omega$ aus der charakteristischen Gleichung, den D\u00e4mpfungsgrad $D$ und das Gleichgewicht $\bar x$.`,
    fragen: [{name: '\\rho', einheit: '1/s', wert: rho, mess: {an: 'tf', g: 'pol', i: 0}}, {name: '\\omega', einheit: '1/s', wert: om, mess: {an: 'tf', g: 'pol', i: 0, im: 1}},
      {name: 'D', einheit: '', wert: D, mess: {an: 'tf', g: 'd'}}, {name: '\\bar x', einheit: 'm', wert: F / k, mess: {an: 'tf', g: 'k0'}}],
    tipps: [T`Ansatz $e^{\lambda t}$ in die homogene DG: $${nz(m)}\,\lambda^2 + ${nz(mu)}\,\lambda + ${nz(k)} = 0$.`,
      T`$D = \sqrt{\frac{\mu^2}{4mk}}$. Konstante Anregung: Gleichgewicht $\bar x = \frac Fk$ (alle Ableitungen null).`],
    weg: [T`$\lambda = \frac{-${nz(mu)} \pm \sqrt{${nz(mu * mu)} - ${nz(4 * m * k)}}}{${nz(2 * m)}} = ${nz(rho)} \pm ${nz(om)}\,i$`,
      T`$D = \sqrt{\frac{${nz(mu * mu)}}{${nz(4 * m * k)}}} = ${nz(D, 3)}$, schwach ged\u00e4mpft`, T`$\bar x = \frac{${nz(F)}}{${nz(k)}} = ${nz(F / k, 4)}\,\mathrm m$`]};
});
neu('mds', 3, 'mds_bau_feder', 'Baue den Feder-Masse-D\u00e4mpfer', () => {
  const m = pick([1, 2, 4, 5, 10]), mu = pick([2, 4, 5, 10]), k = pick([10, 20, 40, 50, 100]), F = pick([5, 10, 20]);
  return {art: 'bsb', bau: true, bsb: leerBsb(), loesung: bsbFeder(m, mu, k, F),
    text: T`Baue wie in Simulink das Blockschaltbild f\u00fcr $${nz(m)}\,x'' + ${nz(mu)}\,x' + ${nz(k)}\,x = F$ mit $F = ${nz(F)}\,\mathrm N$ ab $t = 0$ (Eingang $u$ springt auf 1), Anfangswerte null, Ausgang $x$. Nur Integratoren, Verst\u00e4rker und Summierer.`,
    pruef: [{text: T`DG stimmt: $x'' = \frac{1}{${nz(m)}}\left(${nz(F)} - ${nz(mu)}\,x' - ${nz(k)}\,x\right)$`, mess: {an: 'tf', g: 'gleich', num: [F / m], den: [1, mu / m, k / m]}, min: 1, max: 1},
      {text: T`Gleichgewicht $\bar x = \frac Fk = ${nz(F / k, 3)}\,\mathrm m$ (\u00b11 %)`, mess: {an: 'tf', g: 'k0'}, min: F / k * 0.99, max: F / k * 1.01}],
    tipps: [T`Nach $x''$ aufl\u00f6sen: $x'' = \frac{1}{m}(F - \mu x' - k x)$. Zwei Integratoren hintereinander: $x'' \to x' \to x$.`,
      T`$x'$ und $x$ \u00fcber Verst\u00e4rker $\mu = ${nz(mu)}$ und $k = ${nz(k)}$ mit Minus auf den Summierer zur\u00fcck, dazu $F$ mit Plus, dann Verst\u00e4rker $\frac1m = ${nz(1 / m)}$ vor dem ersten Integrator.`],
    weg: [T`$x'' = ${nz(F / m)} - ${nz(mu / m)}\,x' - ${nz(k / m)}\,x$`, 'Musterl\u00f6sung laden zeigt den Aufbau mit Integratorkette.']};
});

// Ein Generator kann null liefern (Zahlen passen nicht): dann neu wuerfeln
function erzeuge(id) {
  const a = A.find(x => x.id === id);
  for (let k = 0; k < 50; k++) { const q = a.gen(); if (q) return Object.assign({id, titel: a.titel, modul: a.modul, stufe: a.stufe}, q); }
  throw new Error('Generator ' + id);
}

const MODULE = [
  {id: 'aet', name: 'AET', lang: 'Gleich- und Wechselstrom', art: 'sch'},
  {id: 'ele', name: 'ELE', lang: 'Leistungselektronik', art: 'sch'},
  {id: 'rads', name: 'RADS', lang: 'Zeitverhalten, Zustandsraum, G(s) und Regelkreis', art: 'beide'},
  {id: 'mds', name: 'MDS', lang: 'DGL als Integratorkette wie in Simulink', art: 'bsb'}
];
const api = {AUFGABEN: A, MODULE, erzeuge, tv};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AUFG = api;
})(typeof window !== 'undefined' ? window : globalThis);
