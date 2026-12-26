// Getippte Antworten lesen, prüfen und setzen (Drill): «2x^2-3x», «3/4», «5√2», «]-2;5]», «x=3; x=-1», «(2|-1)».
// Dieselbe Schreibweise nutzen die Aufgaben (<fach>/web/trainer/drill.js). Ohne eval, ohne Bibliothek.
// Baum: ['n', Wert, Text], ['v', Name], ['c', 'pi'|'e'|'oo'], ['+'|'-', a, b], ['neg', a], ['*', a, b, stumm], ['/', a, b],
// ['^', a, b], ['f', Name, a, b?], ['abs', a]
(function (root, fabrik) {
  const m = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.Eingabe = m;
})(globalThis, () => {
'use strict';

const FUNKTIONEN = { sqrt: 'sqrt', wurzel: 'sqrt', root: 'root', arcsin: 'arcsin', asin: 'arcsin', arccos: 'arccos', acos: 'arccos',
  arctan: 'arctan', atan: 'arctan', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', sin: 'sin', cos: 'cos', tan: 'tan', ln: 'ln', lg: 'lg', log: 'log', exp: 'exp', abs: 'abs' };
const WOERTER = [...Object.keys(FUNKTIONEN), 'alpha', 'beta', 'gamma', 'delta', 'phi', 'rho', 'omega', 'tau', 'lambda', 'theta', 'eta', 'pi', 'oo'].sort((a, b) => b.length - a.length);
const GRIECHISCH = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', phi: 'φ', rho: 'ρ', omega: 'ω', tau: 'τ', lambda: 'λ', theta: 'θ', eta: 'η' };
const HOCH = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

/** Schreibweisen von Handy und Tastatur auf eine bringen */
function glatt(s) {
  return String(s ?? '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^(' + [...m].map(c => HOCH[c]).join('') + ')')
    .replace(/[\u2212\u2013\u2014]/g, '-').replace(/[·×⋅∙]/g, '*').replace(/[÷:]/g, '/').replace(/√/g, ' sqrt ').replace(/π/g, ' pi ').replace(/∞/g, ' oo ')
    .replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/≠/g, '!=')
    .replace(/(\d)['’](?=\d{3})/g, '$1').replace(/(\d),(?=\d)/g, '$1.').replace(/(^|[^\d]),(?=\d)/g, '$10.').replace(/[%°]\s*$/, '');
}

class Fehler extends Error {}

function zerlege(s) {
  const t = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    let m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (m) { t.push(['n', m[0]]); i += m[0].length; continue; }
    if ('+-*/^();|'.includes(c)) { t.push([c]); i++; continue; }
    if (/[A-Za-zα-ωΑ-Ω]/.test(c)) {
      const rest = s.slice(i), wort = WOERTER.find(w => rest.toLowerCase().startsWith(w));
      if (wort) {
        if (wort === 'pi' || wort === 'oo') t.push(['c', wort]);
        else if (FUNKTIONEN[wort]) t.push(['f', FUNKTIONEN[wort]]);
        else t.push(['v', wort]);
        i += wort.length;
        continue;
      }
      // Buchstabe mit Index: U_1, x_2, R_i
      m = /^([A-Za-zα-ω])_(\w)/.exec(rest);
      if (m) { t.push(['v', m[0]]); i += m[0].length; continue; }
      t.push(c === 'e' ? ['c', 'e'] : ['v', c]);
      i++;
      continue;
    }
    throw new Fehler(`Das Zeichen «${c}» kenne ich nicht.`);
  }
  return t;
}

/** Text → Baum; wirft Fehler mit einem Satz für die Seite */
function lies(text) {
  const t = zerlege(glatt(text));
  let i = 0;
  const jetzt = () => t[i]?.[0];
  const beginnt = () => ['n', 'v', 'c', 'f', '('].includes(jetzt());
  const fordere = z => { if (jetzt() !== z) throw new Fehler(z === ')' ? 'Eine Klammer ist noch offen.' : `Hier fehlt «${z}».`); i++; };
  function summe() {
    let a;
    if (jetzt() === '-') { i++; a = ['neg', produkt()]; } else { if (jetzt() === '+') i++; a = produkt(); }
    while (jetzt() === '+' || jetzt() === '-') { const z = t[i++][0]; a = [z, a, produkt()]; }
    return a;
  }
  function produkt() {
    let a = vorzeichen();
    for (;;) {
      if (jetzt() === '*') { i++; a = ['*', a, vorzeichen(), false]; }
      else if (jetzt() === '/') { i++; a = ['/', a, vorzeichen()]; }
      else if (beginnt()) a = ['*', a, potenz(), true];
      else return a;
    }
  }
  function vorzeichen() {
    if (jetzt() === '-') { i++; return ['neg', vorzeichen()]; }
    if (jetzt() === '+') { i++; return vorzeichen(); }
    return potenz();
  }
  function potenz() {
    const a = atom();
    if (jetzt() !== '^') return a;
    i++;
    const minus = jetzt() === '-';
    if (minus) i++;
    const b = potenz();
    return ['^', a, minus ? ['neg', b] : b];
  }
  function atom() {
    const k = t[i];
    if (!k) throw new Fehler('Da fehlt noch etwas.');
    if (k[0] === 'n') { i++; return ['n', parseFloat(k[1]), k[1].replace(/\.$/, '')]; }
    if (k[0] === 'v' || k[0] === 'c') { i++; return [k[0], k[1]]; }
    if (k[0] === '(') { i++; const a = summe(); fordere(')'); return a; }
    if (k[0] === '|') { i++; const a = summe(); fordere('|'); return ['abs', a]; }
    if (k[0] === 'f') {
      i++;
      const name = k[1];
      if (jetzt() === '(') {
        i++;
        const a = summe();
        if (jetzt() === ';') { i++; const b = summe(); fordere(')'); return ['f', name, a, b]; }
        fordere(')');
        return name === 'abs' ? ['abs', a] : ['f', name, a];
      }
      if (name === 'sqrt') return ['f', name, atom()];
      // sin 2x: Zahlen und Variablen gehören noch zum Argument
      let a = potenz();
      while (['n', 'v', 'c'].includes(jetzt())) a = ['*', a, potenz(), true];
      return ['f', name, a];
    }
    throw new Fehler(k[0] === ')' ? 'Eine Klammer ist zu viel.' : `Vor «${k[0]}» fehlt etwas.`);
  }
  if (!t.length) throw new Fehler('Noch leer.');
  const a = summe();
  if (i < t.length) throw new Fehler(jetzt() === ')' ? 'Eine Klammer ist zu viel.' : `Hier passt «${t[i][1] ?? t[i][0]}» nicht.`);
  return a;
}

const RECHNE = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, lg: Math.log10, exp: Math.exp };
function hoch(a, b) {
  if (a < 0 && !Number.isInteger(b)) {   // dritte Wurzel aus einer negativen Zahl: hier wie in der Schule nicht erlaubt
    return NaN;
  }
  return a ** b;
}
function wert(b, env = {}) {
  switch (b[0]) {
    case 'n': return b[1];
    case 'v': return b[1] in env ? env[b[1]] : NaN;
    case 'c': return b[1] === 'pi' ? Math.PI : b[1] === 'e' ? Math.E : Infinity;
    case '+': return wert(b[1], env) + wert(b[2], env);
    case '-': return wert(b[1], env) - wert(b[2], env);
    case 'neg': return -wert(b[1], env);
    case '*': return wert(b[1], env) * wert(b[2], env);
    case '/': return wert(b[1], env) / wert(b[2], env);
    case '^': return hoch(wert(b[1], env), wert(b[2], env));
    case 'abs': return Math.abs(wert(b[1], env));
    default: {
      const x = wert(b[2], env);
      if (b[1] === 'root') return hoch(wert(b[3], env), 1 / x);
      if (b[1] === 'log') return b[3] ? Math.log(wert(b[3], env)) / Math.log(x) : Math.log10(x);
      return RECHNE[b[1]](x);
    }
  }
}
function variablen(b, aus = new Set()) {
  if (b[0] === 'v') aus.add(b[1]);
  for (const k of b.slice(1)) if (Array.isArray(k)) variablen(k, aus);
  return aus;
}
/** Alle Knoten des Baums, von oben nach unten */
function* knoten(b) { yield b; for (const k of b.slice(1)) if (Array.isArray(k)) yield* knoten(k); }

// ---------- Setzen: LaTeX und Python (SymPy) ----------

const RANG = { '+': 1, '-': 1, neg: 1, '*': 2, '/': 2, '^': 3 };
const rang = b => RANG[b[0]] ?? 4;
const klammer = t => (/\\frac|\\sqrt|\\left/.test(t) ? `\\left(${t}\\right)` : `(${t})`);
const zahlTex = s => { const [g, n] = s.split('.'); const t = g.length > 4 ? g.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : g; return n === undefined ? t : `${t}.${n}`; };
const varTex = n => (n.length > 1 && !n.includes('_') ? `\\${n === 'phi' ? 'varphi' : n}` : n.includes('_') ? `${n[0]}_{${n.slice(2)}}` : n);
const FTEX = { arcsin: '\\arcsin', arccos: '\\arccos', arctan: '\\arctan', exp: '\\exp' };
/** Beginnt der Teil mit einer Ziffer? Dann braucht ein stummes Mal davor einen Punkt */
const zifferVorn = b => (b[0] === 'n' ? true : b[0] === '*' || b[0] === '^' ? zifferVorn(b[1]) : b[0] === '/');
function tex(b) {
  const in2 = k => (rang(k) < 2 ? klammer(tex(k)) : tex(k));
  switch (b[0]) {
    case 'n': return zahlTex(b[2] ?? String(b[1]));
    case 'v': return varTex(b[1]);
    case 'c': return b[1] === 'pi' ? '\\pi' : b[1] === 'e' ? '\\mathrm{e}' : '\\infty';
    case '+': return `${tex(b[1])} + ${b[2][0] === 'neg' ? klammer(tex(b[2])) : tex(b[2])}`;
    case '-': return `${tex(b[1])} - ${rang(b[2]) < 2 ? klammer(tex(b[2])) : tex(b[2])}`;
    case 'neg': return `-${in2(b[1])}`;
    case '*': {
      const l = b[1][0] === 'neg' ? tex(b[1]) : in2(b[1]), r = in2(b[2]);
      return b[3] && !zifferVorn(b[2]) ? `${l}${/[a-zA-Z]$/.test(l) && /^\\?[a-zA-Z]/.test(r) && /\\[a-zA-Z]+$/.test(l) ? ' ' : ''}${r}` : `${l} \\cdot ${r}`;
    }
    case '/': return `\\frac{${tex(b[1])}}{${tex(b[2])}}`;
    case '^': {
      const e = tex(b[2]);
      if (b[1][0] === 'f' && RECHNE[b[1][1]] && b[1][1] !== 'sqrt') return `${FTEX[b[1][1]] || `\\${b[1][1]}`}^{${e}}${klammer(tex(b[1][2]))}`;
      const g = tex(b[1]);
      return `${rang(b[1]) < 4 || b[1][0] === 'f' ? klammer(g) : g}^{${e}}`;
    }
    case 'abs': return `\\left|${tex(b[1])}\\right|`;
    default:
      if (b[1] === 'sqrt') return `\\sqrt{${tex(b[2])}}`;
      if (b[1] === 'root') return `\\sqrt[${tex(b[2])}]{${tex(b[3])}}`;
      if (b[1] === 'log' && b[3]) return `\\log_{${tex(b[2])}}${klammer(tex(b[3]))}`;
      return `${FTEX[b[1]] || `\\${b[1]}`}${klammer(tex(b[2]))}`;
  }
}
const PYF = { ln: 'log', arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
function py(b) {
  switch (b[0]) {
    case 'n': return Number.isInteger(b[1]) && !/\./.test(b[2] ?? '') ? `Integer(${b[1]})` : `Rational('${b[2] ?? b[1]}')`;
    case 'v': return b[1] === 'lambda' ? 'lambda_' : b[1];
    case 'c': return b[1] === 'pi' ? 'pi' : b[1] === 'e' ? 'E' : 'oo';
    case 'neg': return `(-${py(b[1])})`;
    case '^': return `(${py(b[1])})**(${py(b[2])})`;
    case 'abs': return `Abs(${py(b[1])})`;
    case 'f':
      if (b[1] === 'root') return `(${py(b[3])})**(1/(${py(b[2])}))`;
      if (b[1] === 'log') return b[3] ? `log(${py(b[3])},${py(b[2])})` : `log(${py(b[2])},10)`;
      if (b[1] === 'lg') return `log(${py(b[2])},10)`;
      return `${PYF[b[1]] || b[1]}(${py(b[2])})`;
    default: return `(${py(b[1])}${b[0]}${py(b[2])})`;
  }
}

// Sätze mit Gleichheits- oder Ungleichheitszeichen: «3x-5=7», «-2<x<=5», «=2x+3»
const ZEICHEN = /(<=|>=|!=|=|<|>|≈|→|⇒)/;
const ZTEX = { '<=': '\\le', '>=': '\\ge', '!=': '\\ne', '≈': '\\approx', '→': '\\to', '⇒': '\\Rightarrow' };
const teileSatz = s => s.split(ZEICHEN).map(t => t.trim());
function satzTex(s) {
  return teileSatz(s).map((t, i) => (i % 2 ? ` ${ZTEX[t] || t} ` : t ? tex(lies(t)) : '')).join('').trim();
}
/** [Ausdruck, Zeichen, Ausdruck, …] als Python */
const satzPy = s => teileSatz(s).map((t, i) => (i % 2 ? t : t ? py(lies(t)) : ''));

// ---------- Vergleichen ----------

const nahe = (a, b, rel = 1e-7) => a === b || Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
const STELLEN = [0.7318, 1.4142, 2.2361, 3.3019, 0.2817, 1.8713, 4.1231];
/** Gleicher Wert an mehreren Stellen, nah bei null und weiter aussen (√(x-5) gibt es erst ab 5, |x-5| und 5-x trennen sich dort).
 *  nurPos: nur positive Werte einsetzen. konst: Unterschied darf eine Konstante sein */
function gleich(a, b, { nurPos = false, konst = false } = {}) {
  const namen = [...new Set([...variablen(a), ...variablen(b)])];
  let gut = 0, abstand = null;
  const proben = [1, 5].flatMap(weit => STELLEN.flatMap((_, k) => (nurPos ? [1] : [1, -1]).map(v => Object.fromEntries(namen.map((n, i) => [n, (i % 2 && v < 0 ? 1 : v) * weit * STELLEN[(k + 3 * i) % STELLEN.length] * (1 + i / 7)])))));
  for (const env of proben) {
    const x = wert(a, env), y = wert(b, env);
    const fx = Number.isFinite(x), fy = Number.isFinite(y);
    if (!fx && !fy) continue;
    if (fx !== fy) return false;
    if (konst) { if (abstand === null) abstand = x - y; else if (Math.abs(x - y - abstand) > 1e-6 * Math.max(1, Math.abs(x), Math.abs(y))) return false; }
    else if (!nahe(x, y)) return false;
    gut++;
  }
  return gut >= (namen.length ? 3 : 1);
}

// Formen: was «ausmultipliziert», «faktorisiert», «gekürzt» heisst
const summanden = (b, vz = 1) => (b[0] === '+' ? [...summanden(b[1], vz), ...summanden(b[2], vz)] : b[0] === '-' ? [...summanden(b[1], vz), ...summanden(b[2], -vz)]
  : b[0] === 'neg' ? summanden(b[1], -vz) : [[b, vz]]);
const faktoren = b => (b[0] === '*' ? [...faktoren(b[1]), ...faktoren(b[2])] : b[0] === 'neg' ? faktoren(b[1])
  : b[0] === '^' && b[2][0] === 'n' && Number.isInteger(b[2][1]) && b[2][1] > 0 && b[2][1] < 20 ? Array(b[2][1]).fill(faktoren(b[1])).flat() : [b]);
const hatSumme = b => [...knoten(b)].some(k => k[0] === '+' || k[0] === '-');
const nurZahl = b => !variablen(b).size;
/** Variablenteil eines Summanden, zum Vergleichen: 3x²y und -x²y haben denselben */
function monom(b) {
  const e = {};
  const rein = (k, v) => {
    if (nurZahl(k)) return;
    if (k[0] === 'v') e[k[1]] = (e[k[1]] || 0) + v;
    else if (k[0] === '*') { rein(k[1], v); rein(k[2], v); }
    else if (k[0] === '/') { rein(k[1], v); rein(k[2], -v); }
    else if (k[0] === 'neg') rein(k[1], v);
    else if (k[0] === '^' && nurZahl(k[2])) rein(k[1], v * wert(k[2]));
    else { const s = tex(k); e[s] = (e[s] || 0) + v; }
  };
  rein(b, 1);
  return Object.entries(e).filter(x => x[1]).sort().map(x => x.join('^')).join('·');
}
const grad = b => {
  switch (b[0]) {
    case 'v': return 1;
    case '+': case '-': return Math.max(grad(b[1]), grad(b[2]));
    case '*': return grad(b[1]) + grad(b[2]);
    case '/': return grad(b[1]) + grad(b[2]);
    case 'neg': return grad(b[1]);
    case '^': return nurZahl(b[2]) ? grad(b[1]) * Math.abs(wert(b[2])) : grad(b[1]);
    case 'abs': return grad(b[1]);
    case 'f': return grad(b[2]) + (b[3] ? grad(b[3]) : 0);
    default: return 0;
  }
};
const ggt = (a, b) => (b ? ggt(b, a % b) : Math.abs(a));
const blaetter = b => [...knoten(b)].filter(k => 'nvc'.includes(k[0])).length;
const FORMEN = {
  // ausmultipliziert und zusammengefasst
  summe(b) {
    const s = summanden(b);
    if (s.some(([k]) => faktoren(k).some(f => hatSumme(f) && !nurZahl(f) && f[0] !== 'f' && !(f[0] === '^' && nurZahl(f[1]))) || (k[0] === '/' && hatSumme(k[1]) && !nurZahl(k[1])))) return 'Löse noch alle Klammern auf.';
    const m = s.map(([k]) => monom(k));
    return new Set(m).size < m.length ? 'Fasse noch zusammen.' : '';
  },
  // vollständig faktorisiert: gleich viele Faktoren mit Variable wie die Lösung, nichts mehr auszuklammern
  produkt(b, loesung) {
    const zahl = x => faktoren(x).filter(f => !nurZahl(f));
    const f = zahl(b);
    if (f.length < zahl(loesung).length) return f.length < 2 ? 'Schreibe es als Produkt.' : 'Ein Faktor lässt sich noch zerlegen.';
    for (const k of f) {
      const s = summanden(k).map(([x]) => x);
      if (s.length < 2) continue;
      const z = s.map(x => Math.abs(faktoren(x).filter(nurZahl).reduce((p, y) => p * wert(y), 1)));
      if (z.every(Number.isInteger) && z.reduce(ggt) > 1) return 'Aus einer Klammer kannst du noch eine Zahl ausklammern.';
    }
    return '';
  },
  // ein Bruch, vollständig gekürzt
  bruch(b, loesung) {
    const k = b[0] === 'neg' ? b[1] : b;
    if (k[0] === '+' || k[0] === '-') return loesung[0] === '/' ? 'Schreibe es als einen Bruch.' : '';
    return grad(b) > grad(loesung) ? 'Da lässt sich noch kürzen.' : '';
  },
  // jede Variable nur noch einmal
  einfach(b, loesung) { return blaetter(b) > blaetter(loesung) + 1 ? 'Das geht noch einfacher.' : ''; },
  // Scheitelform: die Variable steht nur einmal
  einmal(b) { return [...knoten(b)].filter(k => k[0] === 'v').length > 1 ? 'Das x darf nur noch einmal vorkommen.' : ''; },
  // gekürzter Bruch aus ganzen Zahlen
  gekuerzt(b) {
    const k = b[0] === 'neg' ? b[1] : b;
    if (k[0] !== '/') return '';
    const [z, n] = [wert(k[1]), wert(k[2])];
    return Number.isInteger(z) && Number.isInteger(n) && ggt(z, n) > 1 ? 'Kürze den Bruch noch.' : '';
  },
  // als gekürzter Bruch (oder ganze Zahl), nicht als Dezimalzahl
  alsbruch(b) { return [...knoten(b)].some(k => k[0] === 'n' && !Number.isInteger(k[1])) ? 'Schreibe ihn als Bruch.' : FORMEN.gekuerzt(b); },
  // eine einzige Potenz: x^(2/3)
  potenz(b) { return b[0] === 'v' || (b[0] === '^' && b[1][0] === 'v') ? '' : 'Schreibe es als eine einzige Potenz.'; },
  // a·10^n mit 1 ≤ a < 10
  zehner(b) {
    const k = b[0] === 'neg' ? b[1] : b;
    const gut = k[0] === '*' && k[1][0] === 'n' && k[1][1] >= 1 && k[1][1] < 10 && k[2][0] === '^' && wert(k[2][1]) === 10;
    return gut || (k[0] === '^' && wert(k[1]) === 10) ? '' : 'Schreibe es als a·10^n mit einer Ziffer vor dem Punkt.';
  },
  // Wurzeln so weit wie möglich gezogen, keine im Nenner
  wurzel(b, loesung) {
    const w = [...knoten(b)].filter(k => k[0] === 'f' && k[1] === 'sqrt');
    for (const k of w) {
      const r = wert(k[2]);
      if (Number.isInteger(r)) for (let q = 2; q * q <= r; q++) if (r % (q * q) === 0) return 'Ziehe die Wurzel noch teilweise.';
    }
    if ([...knoten(b)].some(k => k[0] === '/' && [...knoten(k[2])].some(x => x[0] === 'f' && x[1] === 'sqrt'))) return 'Mach den Nenner noch rational.';
    return w.length > [...knoten(loesung)].filter(k => k[0] === 'f' && k[1] === 'sqrt').length ? 'Fasse die Wurzeln noch zusammen.' : '';
  },
};

const falsch = (text = '') => ({ ok: false, art: 'falsch', text });
const nochmal = (art, text) => ({ ok: false, art, text });   // zählt nicht als Fehler
const RICHTIG = { ok: true };

/** Eine Zahl mit der Lösung vergleichen; tol: gerundete Antwort erlaubt */
function zahlVergleich(x, soll, tol) {
  if (!Number.isFinite(x) && Number.isFinite(soll)) return falsch();
  if (tol) return Math.abs(x - soll) <= Math.max(0.0051 * Math.abs(soll), typeof tol === 'number' ? tol : 1e-9) ? RICHTIG : Math.abs(x - soll) <= 0.03 * Math.abs(soll) ? nochmal('genau', 'Ganz nah dran. Gib mindestens drei Ziffern an.') : falsch();
  if (nahe(x, soll)) return RICHTIG;
  const stellen = String(x).split('.')[1]?.length || 0;
  return stellen && stellen < 9 && nahe(+soll.toFixed(stellen), x) ? nochmal('genau', 'Fast. Gib den Wert exakt an, zum Beispiel als Bruch oder mit Wurzel.') : falsch();
}
// «x =», «x_1 =», «f'(x) =» und «F(x) =» vor der Antwort weglassen
const ohneKopf = s => s.replace(/^\s*[a-zA-Zα-ω]\w?_?\w?['’′]{0,3}\s*(\(\s*[a-z]\s*\))?\s*=(?!=)/, '');
const LEER = /^\s*(\{\s*\}|∅|keine?( lösung(en)?)?|leer|l\s*=\s*(\{\s*\}|∅))\s*$/i;

/** ]-2;5], x>3, -1<=x<4, x<-4 oder x>4, x!=2, R → sortierte Teile [von, zu?, bis, zu?] */
function liesIntervall(text) {
  let s = glatt(text).replace(/ℝ|\bR\b/g, ']-oo;oo[').replace(/\s+oder\s+|\s+or\s+|∪|\bu\b|\bU\b/g, ' ∪ ').replace(/^\s*(L|D|W|x|y)\s*(=(?!=)|∈)\s*/, '').replace(/\by\b/g, 'x').trim();
  if (LEER.test(s)) return [];
  const zahl = t => { const w = wert(lies(t)); if (Number.isNaN(w)) throw new Fehler('Die Grenzen müssen Zahlen sein.'); return w; };
  const teile = [];
  s = s.replace(/^\{(.*)\}$/, '$1');
  for (const stueck of s.split('∪')) {
    const t = stueck.trim();
    let m = /^([[\](])\s*(.+?)\s*;\s*(.+?)\s*([[\])])$/.exec(t);
    if (m) { teile.push([zahl(m[2]), m[1] === '[', zahl(m[3]), m[4] === ']']); continue; }
    m = /^x\s*!=\s*(.+)$/.exec(t);
    if (m) { const z = zahl(m[1]); teile.push([-Infinity, false, z, false], [z, false, Infinity, false]); continue; }
    m = /^(.+?)\s*(<=?|>=?)\s*x\s*(<=?|>=?)\s*(.+)$/.exec(t);
    if (m && m[2][0] === m[3][0]) {
      const [a, b] = [zahl(m[1]), zahl(m[4])];
      teile.push(m[2][0] === '<' ? [a, m[2] === '<=', b, m[3] === '<='] : [b, m[3] === '>=', a, m[2] === '>=']);
      continue;
    }
    m = /^x\s*(<=?|>=?)\s*(.+)$/.exec(t);
    let zeichen = m?.[1], z = m && zahl(m[2]);
    if (!m) { m = /^(.+?)\s*(<=?|>=?)\s*x$/.exec(t); if (m) { zeichen = (m[2][0] === '<' ? '>' : '<') + m[2].slice(1); z = zahl(m[1]); } }
    if (!m) throw new Fehler('Schreibe ein Intervall wie ]-2;5] oder eine Ungleichung wie x>3.');
    teile.push(zeichen[0] === '<' ? [-Infinity, false, z, zeichen === '<='] : [z, zeichen === '>=', Infinity, false]);
  }
  for (const t of teile) { if (t[0] === -Infinity) t[1] = false; if (t[2] === Infinity) t[3] = false; }
  return teile.sort((a, b) => a[0] - b[0]);
}

/**
 * Antwort prüfen. a: { art, … } mit
 *  zahl: s (Lösung in der Schreibweise oben), tol?, form?      term: s, form?, pos?, konst? (Stammfunktion)
 *  liste: s[] (Reihenfolge egal)   punkt: s[]   intervall: s   text: s   wahl: ok (Nummer)
 * Ergebnis: { ok } oder { ok: false, art, text }; art 'falsch' zählt als Fehler, 'form', 'genau' und 'lesen' nicht.
 */
function pruefe(text, a) {
  try {
    if (a.art === 'wahl') return Number(text) === a.ok ? RICHTIG : falsch();
    const roh = String(text ?? '').trim();
    if (!roh) return nochmal('lesen', 'Noch leer.');
    if (a.art === 'text') { const n = s => String(s).replace(/[\s_]/g, '').replace(/^0+(?=\w)/, '').toLowerCase(); return n(roh) === n(a.s) ? RICHTIG : falsch(); }
    if (a.art === 'liste') {
      if (LEER.test(roh)) return a.s.length ? falsch('Es gibt eine Lösung.') : RICHTIG;
      const teile = roh.replace(/^\s*L\s*=/, '').replace(/^\s*\{(.*)\}\s*$/, '$1').split(/;|\bund\b|\boder\b/).filter(t => t.trim()).map(t => wert(lies(ohneKopf(t))));
      if (teile.some(Number.isNaN)) return nochmal('lesen', 'Nur Zahlen, mehrere mit Strichpunkt trennen.');
      const soll = a.s.map(s => wert(lies(s)));
      const urteile = teile.map(x => soll.map(y => zahlVergleich(x, y, a.tol)));
      if (urteile.some(z => !z.some(u => u.ok))) {
        const g = urteile.flat().find(u => u.art === 'genau');
        return g && urteile.every(z => z.some(u => u.ok || u.art === 'genau')) ? g : falsch();
      }
      const getroffen = soll.filter((_, j) => urteile.some(z => z[j].ok)).length;
      return getroffen === soll.length ? RICHTIG : falsch('Das stimmt, aber es fehlt noch etwas.');
    }
    if (a.art === 'punkt') {
      let s = glatt(roh).replace(/^\s*[A-Za-z]?\s*=?\s*(?=[(|])/, '').trim();
      s = s.replace(/^\((.*)\)$/, '$1').replace(/\|/g, ';');
      let teile = s.split(';');
      if (teile.length !== a.s.length) teile = roh.replace(/^\((.*)\)$/, '$1').split(',');
      if (teile.length !== a.s.length) return nochmal('lesen', `Gib ${a.s.length} Zahlen an, mit Strichpunkt getrennt.`);
      const u = teile.map((t, i) => zahlVergleich(wert(lies(ohneKopf(t))), wert(lies(a.s[i])), a.tol));
      const f = u.find(x => x.art === 'falsch');
      if (f) return falsch(u.some(x => x.ok) ? 'Ein Teil stimmt schon.' : '');
      return u.find(x => !x.ok) || RICHTIG;
    }
    if (a.art === 'intervall') {
      const ist = liesIntervall(roh), soll = liesIntervall(a.s);
      if (ist.length !== soll.length) return falsch();
      if (!ist.every((t, i) => nahe(t[0], soll[i][0]) && nahe(t[2], soll[i][2]))) return falsch();
      return ist.every((t, i) => t[1] === soll[i][1] && t[3] === soll[i][3]) ? RICHTIG : falsch('Die Grenzen stimmen. Gehören sie dazu oder nicht?');
    }
    const loesung = lies(a.s);
    if (a.art === 'zahl') {
      const b = lies(ohneKopf(glatt(roh)));
      if (variablen(b).size) return nochmal('lesen', a.nach ? 'Nur die Zahl, die Einheit steht schon da.' : 'Hier ist eine Zahl gesucht.');
      const u = zahlVergleich(wert(b), wert(loesung), a.tol);
      const form = u.ok && a.form ? FORMEN[a.form](b, loesung) : '';
      return form ? nochmal('form', `Der Wert stimmt. ${form}`) : u;
    }
    const b = lies(a.konst ? ohneKopf(roh).replace(/\+\s*[cC]\s*$/, '') : ohneKopf(roh));
    const fremd = [...variablen(b)].filter(n => !variablen(loesung).has(n) && !(a.vars || []).includes(n));
    if (fremd.length) return nochmal('lesen', `«${GRIECHISCH[fremd[0]] || fremd[0]}» kommt in der Aufgabe nicht vor.`);
    if (!gleich(b, loesung, { nurPos: a.pos, konst: a.konst })) return falsch();
    const form = a.form ? FORMEN[a.form](b, loesung) : '';
    return form ? nochmal('form', `Der Wert stimmt. ${form}`) : RICHTIG;
  } catch (e) {
    if (e instanceof Fehler) return nochmal('lesen', e.message);
    throw e;
  }
}

/** Intervall als LaTeX, mit Schweizer Klammern */
function intervallTex(s) {
  const teile = liesIntervall(s);
  if (!teile.length) return '\\varnothing';
  if (teile.length === 1 && teile[0][0] === -Infinity && teile[0][2] === Infinity) return '\\mathbb{R}';
  const innen = s.replace(/\s/g, '').split('∪');
  const grenze = (t, w) => (w === Infinity ? '\\infty' : w === -Infinity ? '-\\infty' : tex(lies(t)));
  return innen.map(t => {
    const m = /^([[\]])(.+?);(.+?)([[\]])$/.exec(glatt(t));
    const [x, y] = [wert(lies(m[2])), wert(lies(m[3]))];
    return `\\left${m[1]}${grenze(m[2], x)};\\,${grenze(m[3], y)}\\right${m[4]}`;
  }).join(' \\cup ');
}

/** Die Lösung als LaTeX; bei der Auswahl der Text der richtigen Antwort */
function loesungTex(a) {
  // Gerundete Lösungen haben acht Ziffern zum Vergleichen, gezeigt werden vier
  const kurz = s => {
    if (!a.tol || !/^-?\d+\.\d+$/.test(s)) return s;
    return String(Math.abs(s) >= 1000 ? Math.round(s) : +Number(s).toPrecision(4));
  };
  const zahl = s => tex(lies(kurz(s))), etwa = s => (kurz(s) === s ? '' : '\\approx ');
  if (a.art === 'wahl') return null;
  if (a.art === 'text') return `\\mathrm{${a.s}}`;
  if (a.art === 'liste') {
    if (!a.s.length) return '\\text{keine Lösung}';
    return a.s.map((s, i) => (a.name ? `${a.name}${a.s.length > 1 ? `_{${i + 1}}` : ''} ${etwa(s) || '= '}` : '') + zahl(s)).join(a.name ? ',\\ ' : ';\\ ');
  }
  if (a.art === 'punkt') return a.saeule ? `\\begin{pmatrix}${a.s.map(zahl).join(' \\\\ ')}\\end{pmatrix}` : `(${a.s.map(zahl).join('\\,|\\,')})`;
  if (a.art === 'intervall') return intervallTex(a.s);
  return etwa(String(a.s)) + zahl(String(a.s)) + (a.konst ? ' + C' : '');
}

/** Was gerade im Feld steht, als LaTeX (Vorschau); null, solange es noch nicht aufgeht */
function vorschau(text, a) {
  try {
    const roh = String(text ?? '').trim();
    if (!roh || a.art === 'text' || a.art === 'wahl') return null;
    if (a.art === 'liste') return LEER.test(roh) ? '\\varnothing' : roh.replace(/^\s*\{(.*)\}\s*$/, '$1').split(';').filter(t => t.trim()).map(t => tex(lies(ohneKopf(t)))).join(';\\ ');
    if (a.art === 'punkt') return `(${glatt(roh).replace(/^\s*\((.*)\)\s*$/, '$1').split(/[;|]/).map(t => tex(lies(ohneKopf(t)))).join('\\,|\\,')})`;
    if (a.art === 'intervall') {
      liesIntervall(roh);
      return glatt(roh).replace(/\s*(∪|\boder\b|\bu\b)\s*/g, ' \\cup ').replace(/\boo\b/g, '\\infty').replace(/<=/g, '\\le ').replace(/>=/g, '\\ge ').replace(/!=/g, '\\ne ').replace(/;/g, ';\\,');
    }
    return tex(lies(a.konst ? ohneKopf(roh).replace(/\+\s*[cC]\s*$/, '') : ohneKopf(roh)));
  } catch {
    return null;
  }
}

return { lies, tex, py, wert, gleich, pruefe, vorschau, loesungTex, satzTex, satzPy, teileSatz, liesIntervall, variablen, Fehler };
});
