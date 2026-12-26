// Chemie für das Periodensystem des Lernportals: reine Funktionen ohne Seite, damit die Tests (node --test) sie
// direkt prüfen können. Die Seite (ps.js) zeigt nur an, was hier gerechnet wird.

export const F = 96485.33212; // Faraday-Konstante in C/mol
export const MAH_PRO_MOL = F / 3.6; // 1 mol Elektronen sind 26 801 mAh
export const LI_GEGEN_SHE = -3.04; // Li+/Li gegen die Standard-Wasserstoffelektrode in V

// Unterschalen in der Reihenfolge, in der sie sich füllen (Madelung: zuerst kleines n + l, bei Gleichstand kleines n)
export const ORBITALE = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
export const PLAETZE = { s: 2, p: 6, d: 10, f: 14 };
export const SCHALEN = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
const EDELGAS = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 };
// Kategorien (Nummern wie in elemente.json), die als Metall zählen
export const METALLE = new Set([3, 4, 7, 8, 9, 10]);

/** Belegung nach der Madelung-Regel für z Elektronen: [[unterschale, anzahl], ...] in Füllreihenfolge */
export function madelung(z) {
  if (!Number.isInteger(z) || z < 0) throw new Error(`Elektronenzahl ${z} ist keine ganze Zahl`);
  const aus = [];
  let rest = z;
  for (const o of ORBITALE) {
    if (rest <= 0) break;
    const n = Math.min(rest, PLAETZE[o[1]]);
    aus.push([o, n]);
    rest -= n;
  }
  return aus;
}

const sortiert = m => ORBITALE.filter(o => m.get(o) > 0).map(o => [o, m.get(o)]);

/** Konfiguration wie «[Ar] 3d5 4s1» lesen, mit ausgeschriebenem Edelgaskern, in Füllreihenfolge */
export function belegung(text) {
  const m = new Map();
  for (const t of String(text).trim().split(/\s+/)) {
    const kern = t.match(/^\[(\w+)\]$/);
    if (kern) {
      if (!(kern[1] in EDELGAS)) throw new Error(`Unbekannter Edelgaskern in «${text}»`);
      for (const [o, n] of madelung(EDELGAS[kern[1]])) m.set(o, n);
      continue;
    }
    const u = t.match(/^([1-7])([spdf])(\d+)$/);
    if (!u) throw new Error(`Konfiguration nicht lesbar: «${text}»`);
    m.set(u[1] + u[2], (m.get(u[1] + u[2]) || 0) + Number(u[3]));
  }
  return sortiert(m);
}

/** Elektronen pro Schale: Liste für n = 1, 2, ... (K, L, M, ...) */
export function schalen(bel) {
  const s = [];
  for (const [o, n] of bel) s[+o[0] - 1] = (s[+o[0] - 1] || 0) + n;
  return Array.from(s, x => x || 0);
}

/** Kästchen einer Unterschale mit c Elektronen: 0, 1 (Pfeil hoch) oder 2 (Paar). Erst jedes Kästchen einzeln (Hund),
 *  dann paaren (Pauli). */
export function kaestchen(orbital, c) {
  const k = PLAETZE[orbital[1]] / 2;
  return Array.from({ length: k }, (_, j) => (c > j ? 1 : 0) + (c > k + j ? 1 : 0));
}

/** Schritte für das Kästchenschema: ein Elektron pro Schritt nach Madelung, Hund und Pauli. Weicht die gemessene
 *  Konfiguration davon ab (Chrom, Kupfer, ...), folgt ein letzter Schritt «ausnahme» mit der gemessenen Belegung. */
export function schritte(konfiguration) {
  const ist = belegung(konfiguration);
  const z = ist.reduce((s, [, n]) => s + n, 0);
  const m = new Map();
  const aus = [];
  for (let i = 1; i <= z; i++) {
    const o = ORBITALE.find(x => (m.get(x) || 0) < PLAETZE[x[1]]);
    const c = (m.get(o) || 0) + 1;
    m.set(o, c);
    const regel = c === 1 ? 'aufbau' : c <= PLAETZE[o[1]] / 2 ? 'hund' : 'pauli';
    aus.push({ nr: i, orbital: o, regel, belegung: sortiert(m) });
  }
  if (JSON.stringify(sortiert(m)) !== JSON.stringify(ist)) aus.push({ nr: z, orbital: null, regel: 'ausnahme', belegung: ist });
  return aus;
}

// ---------- Formeln, Molmasse und spezifische Ladung ----------

/** Summenformel lesen: «LiFePO4», «Pb(SO4)», «LiNi0.8Mn0.1Co0.1O2», «CuSO4·5H2O». Ergibt [[symbol, anzahl], ...] in
 *  der Reihenfolge des ersten Auftretens. Fehler kommen mit einem Text, den die Seite zeigen kann. */
export function formelLesen(text, symbole) {
  const s = String(text ?? '').replace(/\s+/g, '');
  if (!s) throw new Error('Gib eine Formel ein, zum Beispiel LiFePO4.');
  const summe = new Map();
  for (const teil of s.split(/[·*]/)) {
    const v = teil.match(/^(\d+(?:[.,]\d+)?)?(.*)$/);
    if (!v[2]) throw new Error('Nach dem Punkt für Kristallwasser fehlt eine Formel, zum Beispiel CuSO4·5H2O.');
    const faktor = v[1] ? Number(v[1].replace(',', '.')) : 1;
    for (const [e, n] of lies(v[2], symbole)) summe.set(e, (summe.get(e) || 0) + n * faktor);
  }
  const liste = [...summe].filter(([, n]) => n > 0);
  if (!liste.length) throw new Error('Die Formel enthält keine Atome.');
  return liste;
}

function lies(s, symbole) {
  let i = 0;
  const zahl = () => {
    const m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
    if (!m) return 1;
    i += m[0].length;
    return Number(m[0].replace(',', '.'));
  };
  const folge = ende => {
    const map = new Map();
    while (i < s.length && s[i] !== ende) {
      const c = s[i];
      if (c === '(' || c === '[') {
        const zu = c === '(' ? ')' : ']';
        i++;
        const innen = folge(zu);
        if (s[i] !== zu) throw new Error(`Die Klammer ${c} ist nicht geschlossen.`);
        i++;
        const n = zahl();
        for (const [e, k] of innen) map.set(e, (map.get(e) || 0) + k * n);
      } else if (/[A-Z]/.test(c)) {
        const sym = /^[A-Z][a-z]?/.exec(s.slice(i))[0];
        if (!symbole.has(sym)) {
          throw new Error(`«${sym}» ist kein Element. Gross- und Kleinschreibung zählt: Co ist Cobalt, CO ist Kohlenmonoxid.`);
        }
        i += sym.length;
        const n = zahl();
        map.set(sym, (map.get(sym) || 0) + n);
      } else if (/[a-z]/.test(c)) {
        throw new Error('Elementsymbole beginnen mit einem Grossbuchstaben, zum Beispiel Li, Fe, O.');
      } else if (c === ')' || c === ']') {
        throw new Error(`Zur Klammer ${c} fehlt die öffnende Klammer.`);
      } else {
        throw new Error(`Das Zeichen «${c}» gehört nicht in eine Summenformel.`);
      }
    }
    return map;
  };
  return folge(undefined);
}

/** Molmasse aus der gelesenen Formel; masse(symbol) gibt die Atommasse in g/mol */
export function molmasse(liste, masse) {
  const teile = liste.map(([s, n]) => ({ s, n, m: masse(s), beitrag: n * masse(s) }));
  return { teile, M: teile.reduce((a, t) => a + t.beitrag, 0) };
}

/** Theoretische spezifische Ladung in mAh/g: z Elektronen pro Formeleinheit, Molmasse M in g/mol */
export const spezLadung = (z, M) => (z * MAH_PRO_MOL) / M;

// ---------- Zellspannung und freie Enthalpie ----------

const ggt = (a, b) => (b ? ggt(b, a % b) : a);

/** Zelle aus zwei Halbzellen der Spannungsreihe ({e, z, ox, red, bed}). Minuspol beim Entladen ist die Halbzelle mit
 *  dem tieferen Potential. U0 = E(Plus) − E(Minus), n = kleinstes gemeinsames Vielfaches der z, ΔG = −n F U0. */
export function zelle(a, b) {
  const [minus, plus] = a.e <= b.e ? [a, b] : [b, a];
  const U = Math.round((plus.e - minus.e) * 100) / 100;
  const n = (minus.z * plus.z) / ggt(minus.z, plus.z);
  const links = new Map();
  const rechts = new Map();
  const dazu = (map, liste, k) => { for (const [c, sp] of liste) map.set(sp, (map.get(sp) || 0) + c * k); };
  dazu(links, minus.red, n / minus.z);
  dazu(links, plus.ox, n / plus.z);
  dazu(rechts, minus.ox, n / minus.z);
  dazu(rechts, plus.red, n / plus.z);
  for (const sp of links.keys()) {
    if (!rechts.has(sp)) continue;
    const w = Math.min(links.get(sp), rechts.get(sp));
    links.set(sp, links.get(sp) - w);
    rechts.set(sp, rechts.get(sp) - w);
  }
  const ohneNull = map => [...map].filter(([, c]) => c > 1e-9).map(([sp, c]) => [c, sp]);
  const hinweise = [];
  if (a === b || (a.id && a.id === b.id)) hinweise.push('Zwei gleiche Halbzellen geben keine Spannung (nur mit verschiedenen Konzentrationen, siehe Nernst).');
  else if ((minus.bed || plus.bed) && minus.bed !== plus.bed && !/SHE/.test(`${minus.bed}${plus.bed}`)) {
    hinweise.push(`Die Halbzellen gelten unter verschiedenen Bedingungen (${minus.bed || 'Standard, in Wasser'} und ${plus.bed || 'Standard, in Wasser'}). Die Spannung ist nur eine grobe Schätzung.`);
  }
  return { minus, plus, U, n, dG: (-n * F * U) / 1000, links: ohneNull(links), rechts: ohneNull(rechts), hinweise };
}

// ---------- Bindungsart ----------

/** Bindung zwischen zwei Elementen nach der Differenz der Elektronegativität (Pauling). Faustregel: unter 0.5
 *  unpolar, bis 1.7 polar, darüber ionisch; zwei Metalle bilden eine Metallbindung. */
export function bindung(a, b) {
  const ohne = [a, b].filter(x => x.en == null);
  if (ohne.length) return { art: null, ohne: [...new Set(ohne.map(x => x.n))] };
  const d = Math.round(Math.abs(a.en - b.en) * 100) / 100;
  const ionisch = 1 - Math.exp(-(d * d) / 4); // Ionencharakter nach Pauling
  const [plus, minus] = a.en <= b.en ? [a, b] : [b, a];
  if (METALLE.has(a.k) && METALLE.has(b.k)) return { art: 'metall', d, ionisch, plus, minus };
  return { art: d < 0.5 ? 'unpolar' : d <= 1.7 ? 'polar' : 'ionisch', d, ionisch, plus, minus };
}

// ---------- Darstellung ----------

const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Teilchen als HTML: «SO4^2-» wird SO₄²⁻ mit sub und sup, «Li^+» wird Li⁺; Zahlen nach Buchstaben oder Klammern
 *  sind tiefgestellt, Zahlen am Anfang (Koeffizienten, Kristallwasser) nicht. */
export function teilchenHtml(text) {
  const [formel, ladung] = String(text).split('^');
  const f = escH(formel).replace(/([A-Za-z)\]])(\d+(?:[.,]\d+)?)/g, '$1<sub>$2</sub>');
  return ladung === undefined ? f : `${f}<sup>${escH(ladung.replace('-', '−'))}</sup>`;
}

/** Reaktionsgleichung als HTML aus [[koeffizient, teilchen], ...] */
export function reaktionHtml(links, rechts) {
  const seite = l => l.map(([c, sp]) => `${c === 1 ? '' : `${zahl(c)} `}${teilchenHtml(sp)}`).join(' + ');
  return `${seite(links)} → ${seite(rechts)}`;
}

/** Zahl mit Punkt als Dezimalzeichen und echtem Minus; stellen = Nachkommastellen (ohne Angabe: wie sie ist) */
export function zahl(x, stellen) {
  if (x == null || Number.isNaN(x)) return '';
  let s;
  if (stellen === undefined) s = String(Math.round(x * 1e6) / 1e6);
  else {
    // Kaufmännisch runden: 55.845 ergibt 55.85 (toFixed allein gäbe 55.84, weil 55.845 binär knapp darunter liegt)
    const f = 10 ** stellen;
    s = ((Math.sign(x) * Math.round(Math.abs(x) * f + 1e-7)) / f).toFixed(stellen);
  }
  if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
  return s.replace('-', '−');
}

/** Konfiguration als HTML mit hochgestellten Anzahlen: «[Ar] 3d5 4s1» wird [Ar] 3d⁵ 4s¹ */
export const konfigHtml = text => escH(text).replace(/(\d[spdf])(\d+)/g, '$1<sup>$2</sup>');
