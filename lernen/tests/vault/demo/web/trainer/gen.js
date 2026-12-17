// Erfundener Trainer fuer die Tests des Lernportals (Skript Q. Testperson), im Format der Trainer im Vault: Generatoren
(function (root) {
let zufall = Math.random;
const pick = a => a[Math.floor(zufall() * a.length)];
const mischen = a => a.map(x => [zufall(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const GEN = {};
GEN.g_ohm = () => {
  const r = pick([4, 5, 10]);
  const i = pick([2, 3]);
  const u = r * i;
  const A = x => '$' + x + '\\,\\mathrm{A}$';
  return {thema: 'ohm', typ: 'sc', fig: '', frage: 'Welcher Strom fliesst bei $U = ' + u + '\\,\\mathrm{V}$ durch $R = ' + r + '\\,\\Omega$?',
    optionen: mischen([
      {text: A(i), ok: true, warum: 'Spannung durch Widerstand.'},
      {text: A(u * r), ok: false, warum: 'Produkt statt Quotient.'},
      {text: A((r / u).toFixed(2)), ok: false, warum: 'Kehrwert gerechnet.'},
      {text: A(u + r), ok: false, warum: 'Summe statt Quotient.'},
    ]),
    hinweis: '$I = \\frac{U}{R}$', zw: 'Teile ' + u + ' durch ' + r + '.',
    rechenweg: ['$I = \\frac{U}{R}$', '$I = \\frac{' + u + '}{' + r + '} = ' + i + '\\,\\mathrm{A}$'], min: 1, pkt: 1};
};
GEN.g_reihe = () => {
  const r1 = pick([2, 3, 4]);
  const r2 = pick([5, 6]);
  const O = x => '$' + x + '\\,\\Omega$';
  return {thema: 'reihe', typ: 'sc', fig: '', frage: 'Wie gross ist der Gesamtwiderstand von $R_1 = ' + r1 + '\\,\\Omega$ und $R_2 = ' + r2 + '\\,\\Omega$ in Reihe?',
    optionen: mischen([
      {text: O(r1 + r2), ok: true, warum: 'In Reihe werden die Werte addiert.'},
      {text: O((r1 * r2 / (r1 + r2)).toFixed(2)), ok: false, warum: 'So rechnet man die Parallelschaltung.'},
      {text: O(r1 * r2), ok: false, warum: 'Produkt statt Summe.'},
      {text: O(r2 - r1), ok: false, warum: 'Differenz statt Summe.'},
    ]),
    hinweis: '$R = R_1 + R_2$', zw: 'Addiere ' + r1 + ' und ' + r2 + '.',
    rechenweg: ['$R = R_1 + R_2$', '$R = ' + r1 + ' + ' + r2 + ' = ' + (r1 + r2) + '\\,\\Omega$'], min: 1, pkt: 1};
};
const RF = {ohm: [['Ohm ist Volt pro Ampere.', true, 'Aus $R = U / I$.'], ['Ein Kurzschluss hat einen grossen Widerstand.', false, 'Fast keinen.']]};
GEN.rf_ohm = () => { const s = pick(RF.ohm); return {thema: 'ohm', typ: 'rf', frage: s[0], r: s[1], warum: s[2], min: 0.5, pkt: 1}; };
function erzeuge(id) { for (let i = 0; i < 4000; i++) { const q = GEN[id](); if (q) return q; } throw new Error('Kein Item fuer ' + id); }
const api = {erzeuge, GEN, RF, setzeZufall: f => { zufall = f; }};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DRILL = api;
})(typeof window !== 'undefined' ? window : this);
