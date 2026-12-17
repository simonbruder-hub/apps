// Erfundener Trainer fuer die Tests des Lernportals, im Format der Trainer im Vault: Themen und Erklaerkarten
(function (root) {
const THEMEN = [
  {id: 'ohm', kap: 1, name: 'Ohmsches Gesetz', skript: 'FS 1', s1: ['g_ohm', 'rf_ohm'], s2: ['g_ohm'], s3: []},
  {id: 'reihe', kap: 2, name: 'Reihenschaltung', skript: 'FS 2', s1: ['g_reihe'], s2: ['g_reihe'], s3: []},
];
const KARTEN = {
  ohm: {
    phys: 'Der Widerstand begrenzt den Strom: $U = R \\cdot I$.',
    rezept: ['Spannung und Widerstand ablesen.', 'Strom $I = \\frac{U}{R}$ rechnen.'],
    bsp: '$12\\,\\mathrm{V}$ an $4\\,\\Omega$ ergibt $3\\,\\mathrm{A}$.',
    falle: 'Nicht $U \\cdot R$ rechnen.'},
  reihe: {
    phys: 'In Reihe fliesst durch beide Widerstaende derselbe Strom.',
    rezept: ['Widerstandswerte ablesen.', 'Addieren: $R = R_1 + R_2$.'],
    bsp: '$3\\,\\Omega$ und $6\\,\\Omega$ ergeben $9\\,\\Omega$.',
    falle: 'Nicht die Kehrwerte addieren.'},
};
const api = {THEMEN, KARTEN};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TRAINER = api;
})(typeof window !== 'undefined' ? window : this);
