// Orbitalwolke (Auftrag 97): Dichte eines Orbitals als Punktwolke, ohne Bibliothek und ohne DOM, darum mit Tests.
// Modell: Slater-Orbitale. Radialteil R(r) = N r^(n*-1) e^(-zeta r) mit zeta = Zeff / (n* a0), Zeff und n* nach den
// Slater-Regeln aus der Konfiguration; Winkelteil aus den reellen Kugelflächenfunktionen. Für 1s, 2p, 3d ist das genau
// das Wasserstoff-Orbital mit Kernladung Zeff. Wasserstoffähnliche Orbitale mit Knoten und Slater-Zeff machen die
// äusseren Orbitale schwerer Atome zwei- bis dreimal zu gross (Cs 6s rund 900 pm), die Slater-Form bleibt nah an
// gerechneten Radien. Ein Modell, keine Messung und kein Ersatz für Hartree-Fock.
import { PLAETZE, kaestchen } from './chemie.js';

export const A0_PM = 52.9177; // Bohrscher Radius in pm
// Effektive Hauptquantenzahl nach Slater (1930), für n = 7 die übliche Erweiterung
export const N_STERN = { 1: 1, 2: 2, 3: 3, 4: 3.7, 5: 4.0, 6: 4.2, 7: 4.3 };
// Slater-Gruppen in der Reihenfolge der Regeln: (1s) (2s,2p) (3s,3p) (3d) (4s,4p) (4d) (4f) (5s,5p) ...
const GRUPPEN = ['1sp', '2sp', '3sp', '3d', '4sp', '4d', '4f', '5sp', '5d', '5f', '6sp', '6d', '7sp'];
const gruppeVon = o => (o[1] === 's' || o[1] === 'p' ? `${o[0]}sp` : o);
const L = { s: 0, p: 1, d: 2, f: 3 };

/** Effektive Kernladung für ein Elektron in der Unterschale `orbital` (zum Beispiel '3d') bei der Belegung bel
 *  ([['1s', 2], ...], das Elektron selbst mitgezählt), nach den Slater-Regeln. */
export function zEff(bel, orbital) {
  const g = gruppeVon(orbital);
  const gi = GRUPPEN.indexOf(g);
  if (gi < 0) throw new Error(`Unbekannte Unterschale ${orbital}`);
  const n = Number(orbital[0]);
  const sp = orbital[1] === 's' || orbital[1] === 'p';
  const f = g === '1sp' ? 0.30 : 0.35;
  let z = 0;
  let schirm = -f; // das Elektron selbst schirmt sich nicht ab
  for (const [o, c] of bel) {
    z += c;
    const oi = GRUPPEN.indexOf(gruppeVon(o));
    if (oi === gi) schirm += f * c;
    else if (oi < gi) {
      // d und f: alle Gruppen links ganz; s und p: Schale n-1 zu 0.85, tiefer ganz
      const no = Number(o[0]);
      schirm += !sp || no < n - 1 ? c : 0.85 * c;
    }
  }
  return z - schirm;
}

/** Gammafunktion (Lanczos, g = 7), für die Normierung bei nicht ganzzahligem n* */
export function gamma(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * a;
}

/** Radialteil R(r) für r in a0, normiert: Integral von r^2 R^2 dr = 1 */
export function radial(n, zeff, r) {
  const ns = N_STERN[n];
  const zeta = zeff / ns;
  const norm = (2 * zeta) ** (ns + 0.5) / Math.sqrt(gamma(2 * ns + 1));
  return norm * r ** (ns - 1) * Math.exp(-zeta * r);
}

/** Wahrscheinlichster Radius (Maximum von r^2 R^2) in pm: n*^2 a0 / Zeff. Für H 1s 53 pm. */
export const radiusPm = (n, zeff) => (N_STERN[n] ** 2 * A0_PM) / zeff;

// Reelle Kugelflächenfunktionen, normiert, als Funktion der Richtung (x, y, z) mit Länge 1. Die Reihenfolge ist die
// Reihenfolge der Kästchen: Ein p-Elektron steht zuerst in pz (senkrecht), dann px, dann py.
const PI4 = 4 * Math.PI;
export const WINKEL = {
  s: [() => 1 / Math.sqrt(PI4)],
  p: [(x, y, z) => Math.sqrt(3 / PI4) * z, x => Math.sqrt(3 / PI4) * x, (x, y) => Math.sqrt(3 / PI4) * y],
  d: [
    (x, y, z) => Math.sqrt(5 / (16 * Math.PI)) * (3 * z * z - 1),
    (x, y, z) => Math.sqrt(15 / PI4) * x * z,
    (x, y, z) => Math.sqrt(15 / PI4) * y * z,
    (x, y) => Math.sqrt(15 / PI4) * x * y,
    (x, y) => Math.sqrt(15 / (16 * Math.PI)) * (x * x - y * y),
  ],
  f: [
    (x, y, z) => Math.sqrt(7 / (16 * Math.PI)) * z * (5 * z * z - 3),
    (x, y, z) => Math.sqrt(21 / (32 * Math.PI)) * x * (5 * z * z - 1),
    (x, y, z) => Math.sqrt(21 / (32 * Math.PI)) * y * (5 * z * z - 1),
    (x, y, z) => Math.sqrt(105 / PI4) * x * y * z,
    (x, y, z) => Math.sqrt(105 / (16 * Math.PI)) * z * (x * x - y * y),
    (x, y) => Math.sqrt(35 / (32 * Math.PI)) * x * (x * x - 3 * y * y),
    (x, y) => Math.sqrt(35 / (32 * Math.PI)) * y * (3 * x * x - y * y),
  ],
};

/** Winkeldichte der besetzten Orbitale einer Unterschale mit c Elektronen (Hund: erst einzeln, dann gepaart) */
export function winkelDichte(art, c, x, y, z) {
  const k = kaestchen(`1${art}`, c);
  let d = 0;
  for (let j = 0; j < k.length; j++) if (k[j]) d += k[j] * WINKEL[art][j](x, y, z) ** 2;
  return d;
}

/** Zufallszahlen mit Startwert (mulberry32), damit dieselbe Wolke immer gleich aussieht */
export function zufall(saat) {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const saatVon = text => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

/** Punktwolke der Unterschale `orbital` mit c Elektronen bei effektiver Kernladung zeff: Float32Array [x, y, z, ...]
 *  in pm. Radius nach der Verteilung r^2 R^2 (Tabelle der Summenfunktion), Richtung durch Verwerfen. */
export function wolke(orbital, c, zeff, anzahl = 2500) {
  const n = Number(orbital[0]);
  const art = orbital[1];
  const zz = zufall(saatVon(`${orbital}${c}${zeff.toFixed(3)}`));
  const ns = N_STERN[n];
  const zeta = zeff / ns;
  // Summenfunktion von r^2 R^2 bis zum Rand, an dem nur noch 1 Promille fehlt (Gammaverteilung, k = 2n*+1)
  const rand = (2 * ns + 1 + 6 * Math.sqrt(2 * ns + 1) + 6) / (2 * zeta);
  const stufen = 600;
  const sum = new Float64Array(stufen + 1);
  let vor = 0;
  for (let i = 1; i <= stufen; i++) {
    const r = (rand * i) / stufen;
    const p = (r * radial(n, zeff, r)) ** 2;
    sum[i] = sum[i - 1] + ((vor + p) / 2) * (rand / stufen);
    vor = p;
  }
  const ges = sum[stufen];
  const k = kaestchen(orbital, c);
  const obergrenze = Math.min(k.reduce((s, v) => s + v, 0), 2) * ((2 * L[art] + 1) / PI4);
  const aus = new Float32Array(anzahl * 3);
  for (let i = 0; i < anzahl; i++) {
    // Radius: Summenfunktion umkehren
    const u = zz() * ges;
    let lo = 0;
    let hi = stufen;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (sum[m] < u) lo = m; else hi = m;
    }
    const r = (rand * (lo + (u - sum[lo]) / Math.max(sum[hi] - sum[lo], 1e-300))) / stufen;
    // Richtung: gleichverteilt auf der Kugel, angenommen mit Wahrscheinlichkeit Dichte / Obergrenze
    let x;
    let y;
    let z;
    for (let versuch = 0; versuch < 10000; versuch++) {
      z = 2 * zz() - 1;
      const w = 2 * Math.PI * zz();
      const s = Math.sqrt(1 - z * z);
      x = s * Math.cos(w);
      y = s * Math.sin(w);
      if (zz() * obergrenze <= winkelDichte(art, c, x, y, z)) break;
    }
    const pm = r * A0_PM;
    aus[3 * i] = x * pm;
    aus[3 * i + 1] = y * pm;
    aus[3 * i + 2] = z * pm;
  }
  return aus;
}

/** Unterschale des Elektrons in Schritt s von schritte() (bei der gemessenen Ausnahme die Unterschale, die gewinnt),
 *  mit Belegung, Anzahl, Zeff, Radius und Platz. null vor dem ersten Elektron. */
export function letzteUnterschale(st, i) {
  if (i <= 0) return null;
  const s = st[i - 1];
  let o = s.orbital;
  if (s.regel === 'ausnahme') {
    const vorher = new Map(st[i - 2].belegung);
    o = s.belegung.find(([x, c]) => c > (vorher.get(x) || 0))?.[0] ?? s.belegung.at(-1)[0];
  }
  const bel = s.belegung;
  const c = new Map(bel).get(o);
  const z = zEff(bel, o);
  return { orbital: o, c, platz: PLAETZE[o[1]], zeff: z, radius: radiusPm(Number(o[0]), z) };
}

const SPEICHER = new Map();
/** Wolke mit Merker: je Unterschale, Anzahl und Kernladung nur einmal gerechnet */
export function wolkeGemerkt(u, anzahl) {
  const k = `${u.orbital}|${u.c}|${u.zeff.toFixed(3)}|${anzahl}`;
  if (!SPEICHER.has(k)) {
    if (SPEICHER.size > 400) SPEICHER.clear();
    SPEICHER.set(k, wolke(u.orbital, u.c, u.zeff, anzahl));
  }
  return SPEICHER.get(k);
}

/** Rand der Wolke in pm: Radius, innerhalb dessen 95 Prozent der Punkte liegen (für den Massstab der Zeichnung) */
export function randVon(punkte) {
  const r = [];
  for (let i = 0; i < punkte.length; i += 3) r.push(Math.hypot(punkte[i], punkte[i + 1], punkte[i + 2]));
  r.sort((a, b) => a - b);
  return r[Math.floor(r.length * 0.95)] || 1;
}
