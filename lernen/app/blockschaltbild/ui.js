// Oberflaeche des Baukastens: Start, Schaltungseditor, Blockschaltbild-Editor, Analyse, Aufgaben.
(function () {
'use strict';
const K = window.KERN, AU = window.AUFG;
const G = 40, SW = 17, SH = 11, BWID = 18, BHOE = 8;
const KEY = 'baukasten-fortschritt';
const LINKS = [
  ['AET-Trainer', 'https://claude.ai/artifact/V8hC6JLZQnXoJhWDMvsSev'],
  ['MDS-Trainer', 'https://claude.ai/artifact/9NpVLzRYZwrKBw47MJAZeW'],
  ['RADS Zustandsraum-Trainer', 'https://claude.ai/artifact/XNawayA7nhbPHPeU4QhV42'],
  ['ELE-Trainer Leistungselektronik', 'https://claude.ai/artifact/JGp6GaevZAzXaweq2VrV8Q']
];
// Die Seite kann Module und Links vorgeben (Website: data-module="rads mds" und data-links als JSON und data-links-titel auf #view);
// ohne Angabe gilt alles wie im Artifact. #rads oder #mds in der Adresse waehlt das Modul.
const OPT = (document.getElementById('view') || {}).dataset || {};
const MODULE = OPT.module ? AU.MODULE.filter(m => OPT.module.split(/\s+/).includes(m.id)) : AU.MODULE;
const VERWEISE = OPT.links ? JSON.parse(OPT.links) : LINKS;
const STUFEN = {1: ['Verstehen', 'Schaltung gegeben, ein Wert rechnen'], 2: ['Rechnen', 'Mehrere Werte, Pr\u00fcfungsniveau'], 3: ['Bauen', 'Selbst aufbauen, der Baukasten pr\u00fcft']};
const FARBEN = ['#1f5fbf', '#e2401b', '#1d7a3a', '#8a3ffc', '#b8860b', '#008b8b', '#c71585'];
const $ = id => document.getElementById(id);
const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const math = el => { if (el && window.renderMathInElement) renderMathInElement(el, {delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}], throwOnError: false}); };
// Zeichnet einen Teil neu. Im Lernportal laesst abgleich.js stehen, was gleich bleibt (Felder, Fokus, Lage), und der Rest
// rueckt weich nach; die eigenstaendige Seite hat es nicht und setzt den Inhalt ganz neu.
function setze(ziel, html, frisch) {
  const neu = document.createElement('div');
  neu.innerHTML = html;
  if (html.includes('$')) math(neu);
  if (typeof abgleich === 'function') abgleich(ziel, neu.innerHTML, frisch);
  else ziel.innerHTML = neu.innerHTML;
}
function ansicht(html) {
  const v = $('view'), rahmen = v.closest('[data-fliessen]') || v, name = S.view + (S.view === 'start' ? '' : S.lauf);
  const frisch = rahmen.dataset.ansicht !== name;
  rahmen.dataset.ansicht = name;
  setze(v, html, frisch);
}
const kopie = x => JSON.parse(JSON.stringify(x));
const si = K.si;

// ---------- Fortschritt ----------
const leer = () => ({modul: 'aet', stufe: 1, fort: {}, frei: {}});
let P = leer();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.fort) P = Object.assign(leer(), s); } catch (e) {}
if (!MODULE.some(m => m.id === P.modul)) P.modul = MODULE[0].id;
if (MODULE.some(m => '#' + m.id === location.hash)) P.modul = location.hash.slice(1);
// Stufe ohne Aufgaben in diesem Modul: die erste Stufe mit Aufgaben
{ const st = AU.AUFGABEN.filter(a => a.modul === P.modul).map(a => a.stufe); if (st.length && !st.includes(P.stufe)) P.stufe = Math.min(...st); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };

// ---------- Zustand ----------
const S = {view: 'start', lauf: 0, auf: null, art: 'sch', sch: null, bsb: null, tool: 'wahl', sel: null, pend: null, res: null, undo: [],
  antw: {}, geprueft: false, richtig: null, tipp: 0, weg: false, erg: null, gebucht: false, hilfe: '', drag: null, ansicht: 'alles', aus: {}, frei: false, kur: null};

const leereSch = () => ({gnd: [1, 8], f: 50, T: 0.01, el: []});
const leererBsb = () => ({bl: [{id: 'u', t: 'ein', x: 0, y: 3, signal: 'sprung', h: 1}, {id: 'y', t: 'aus', x: 15, y: 3}], ln: []});

// ---------- Elemente ----------
const NEU = {R: {R: '1k'}, L: {L: '10m'}, C: {C: '10u'}, U: {U: '10'}, UAC: {U: '10', phi: '0'}, I: {I: '1m'}, IAC: {I: '1m', phi: '0'},
  D: {Uf: '0.7', Ron: '0.01'}, S: {modus: 'pwm', f: '20k', D: '0.5'}, VM: {}, AM: {}};
const PRE = {R: 'R', L: 'L', C: 'C', U: 'U', UAC: 'U', I: 'I', IAC: 'I', D: 'D', S: 'S', VM: 'V', AM: 'A'};
const FELDER = {R: [['R', 'R in \u03a9']], L: [['L', 'L in H']], C: [['C', 'C in F']], U: [['U', 'U in V']], UAC: [['U', 'U eff in V'], ['phi', 'Phase in \u00b0']],
  I: [['I', 'I in A']], IAC: [['I', 'I eff in A'], ['phi', 'Phase in \u00b0']], D: [['Uf', 'U_F in V'], ['Ron', 'R_on in \u03a9']], S: [['f', 'f in Hz'], ['D', 'Tastgrad D']], VM: [], AM: []};
const WZ_SCH = [['wahl', 'Ausw\u00e4hlen'], ['W', 'Draht'], ['R', 'R'], ['L', 'L'], ['C', 'C'], ['U', 'U='], ['UAC', 'U~'], ['I', 'I='], ['D', 'Diode'], ['S', 'Schalter'],
  ['VM', 'Voltmeter'], ['AM', 'Amperemeter'], ['gnd', 'Masse'], ['weg', 'L\u00f6schen']];
const NAMEN = {R: 'Widerstand', L: 'Spule', C: 'Kondensator', U: 'Gleichspannungsquelle', UAC: 'Wechselspannungsquelle', I: 'Gleichstromquelle', IAC: 'Wechselstromquelle',
  D: 'Diode (Anode beim ersten Punkt)', S: 'Schalter', VM: 'Voltmeter (Plus beim ersten Punkt)', AM: 'Amperemeter (Strom vom ersten zum zweiten Punkt)', W: 'Draht'};

function freierName(pre) {
  const da = new Set(S.sch.el.map(e => e.name));
  for (let k = 1; ; k++) if (!da.has(pre + k)) return pre + k;
}
function wertText(e) {
  switch (e.t) {
    case 'R': return si(K.zahl(e.R), '\u03a9');
    case 'L': return si(K.zahl(e.L), 'H');
    case 'C': return si(K.zahl(e.C), 'F');
    case 'U': return si(K.zahl(e.U), 'V');
    case 'UAC': return si(K.zahl(e.U), 'V') + ' eff' + (K.zahl(e.phi) ? ' \u2220' + K.sig(K.zahl(e.phi), 3) + '\u00b0' : '');
    case 'I': return si(K.zahl(e.I), 'A');
    case 'IAC': return si(K.zahl(e.I), 'A') + ' eff';
    case 'D': return K.zahl(e.Uf) ? 'U_F ' + si(K.zahl(e.Uf), 'V') : 'ideal';
    case 'S': return (e.modus || 'pwm') === 'pwm' ? `D=${K.sig(K.zahl(e.D), 3)}, ${si(K.zahl(e.f), 'Hz')}` : e.modus;
    default: return '';
  }
}

function merk() { const m = S.art === 'sch' ? S.sch : S.bsb; S.undo.push(JSON.stringify(m)); if (S.undo.length > 60) S.undo.shift(); S.res = null; }
function zurueck() {
  if (!S.undo.length) return;
  const m = JSON.parse(S.undo.pop());
  if (S.art === 'sch') S.sch = m; else S.bsb = m;
  S.sel = null; S.pend = null; S.res = null;
}
function speicherFrei() { if (S.frei) { P.frei[S.art] = S.art === 'sch' ? S.sch : S.bsb; save(); } }

// ---------- Schaltung zeichnen ----------
function symbol(e) {
  const z = (e.modus || 'pwm');
  switch (e.t) {
    case 'R': return '<rect class="sy" x="-16" y="-7" width="32" height="14"/>';
    case 'L': return '<path class="ln" d="M-20,0 a5,5 0 0 1 10,0 a5,5 0 0 1 10,0 a5,5 0 0 1 10,0 a5,5 0 0 1 10,0"/>';
    case 'C': return '<line class="ln" x1="-20" y1="0" x2="-4" y2="0"/><line class="ln" x1="4" y1="0" x2="20" y2="0"/><line class="ln" x1="-4" y1="-12" x2="-4" y2="12" style="stroke-width:3"/><line class="ln" x1="4" y1="-12" x2="4" y2="12" style="stroke-width:3"/>';
    case 'U': return '<circle class="sy" r="14"/><line class="ln" x1="-14" y1="0" x2="14" y2="0"/><path class="ln" d="M-24,-14 h8 M-20,-18 v8"/>';
    case 'UAC': return '<circle class="sy" r="14"/><path class="ln" d="M-8,0 c2.5,-8 5.5,-8 8,0 s5.5,8 8,0"/><path class="ln" d="M-24,-14 h8 M-20,-18 v8"/>';
    case 'I': case 'IAC': return '<circle class="sy" r="14"/><line class="ln" x1="0" y1="-14" x2="0" y2="14"/><path class="ln" d="M10,-20 h-20 m5,-4 l-5,4 l5,4"/>' + (e.t === 'IAC' ? '<path class="ln" d="M-8,7 c2,-5 4,-5 6,0 s4,5 6,0" style="stroke-width:1.5"/>' : '');
    case 'D': return '<line class="ln" x1="-20" y1="0" x2="20" y2="0"/><path class="syf" d="M-8,-9 L-8,9 L8,0 Z"/><line class="ln" x1="8" y1="-9" x2="8" y2="9"/>';
    case 'S': return `<line class="ln" x1="-20" y1="0" x2="-10" y2="0"/><line class="ln" x1="10" y1="0" x2="20" y2="0"/><circle class="syf" cx="-10" cy="0" r="2.5"/><circle class="syf" cx="10" cy="0" r="2.5"/>` +
      (z === 'zu' ? '<line class="ln" x1="-10" y1="0" x2="10" y2="-2"/>' : '<line class="ln" x1="-10" y1="0" x2="9" y2="-12"/>') + (z === 'pwm' ? '<path class="ln" d="M-6,10 h4 v-5 h4 v5 h4" style="stroke-width:1.3"/>' : '');
    case 'VM': case 'AM': return '<circle class="sy" r="13"/><path class="ln" d="M-24,-14 h8 M-20,-18 v8"/>';
    default: return '';
  }
}
function messText(e) {
  if (!S.res || S.res.fehler) return '';
  if (S.res.modus === 'tr') return '';
  const x = S.res.werte[e.name]; if (!x) return '';
  const ac = S.res.modus === 'ac';
  const f = (v, u) => ac ? `${si(Math.hypot(v[0], v[1]), u)} \u2220${K.sig(Math.atan2(v[1], v[0]) * 180 / Math.PI, 3)}\u00b0` : si(v[0], u);
  if (e.t === 'VM') return f(x.u, 'V');
  if (e.t === 'AM') return f(x.i, 'A');
  return '';
}
function schSvg() {
  const sch = S.sch;
  let hoch = SH;
  if (S.auf && !S.auf.bau) { const ys = sch.el.flatMap(e => [e.a[1], e.b[1]]).concat(sch.gnd ? [sch.gnd[1] + 1] : []); hoch = Math.min(SH, Math.max(4, ...ys) + 2); }
  let o = `<svg id="sv" viewBox="${-G / 2} ${-G / 2} ${SW * G} ${hoch * G}" role="img" aria-label="Schaltung">`;
  for (let x = 0; x < SW - 0.5; x++) for (let y = 0; y < hoch - 0.5; y++) o += `<circle class="gp" cx="${x * G}" cy="${y * G}" r="1.6"/>`;
  // Knotenpunkte
  const grad = {};
  const pts = sch.el.flatMap(e => [e.a, e.b]);
  sch.el.forEach(e => { [e.a, e.b].forEach(p => { const k = p.join(); grad[k] = (grad[k] || 0) + 1; }); });
  sch.el.filter(e => e.t === 'W').forEach(w => {
    pts.forEach(p => {
      const auf = (w.a[0] === w.b[0] && p[0] === w.a[0] && p[1] > Math.min(w.a[1], w.b[1]) && p[1] < Math.max(w.a[1], w.b[1])) || (w.a[1] === w.b[1] && p[1] === w.a[1] && p[0] > Math.min(w.a[0], w.b[0]) && p[0] < Math.max(w.a[0], w.b[0]));
      if (auf) grad[p.join()] = (grad[p.join()] || 0) + 2;
    });
  });
  sch.el.forEach((e, i) => {
    const ax = e.a[0] * G, ay = e.a[1] * G, bx = e.b[0] * G, by = e.b[1] * G;
    const L = Math.hypot(bx - ax, by - ay), r = Math.atan2(by - ay, bx - ax), cx = (ax + bx) / 2, cy = (ay + by) / 2;
    const sel = S.sel && S.sel.typ === 'el' && S.sel.i === i;
    o += `<g class="el${sel ? ' sel' : ''}${e.fest ? ' fest' : ''}" data-i="${i}"><line class="hit" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>`;
    if (e.t === 'W') { o += `<line class="ln" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/></g>`; return; }
    o += `<g transform="translate(${cx},${cy}) rotate(${r * 180 / Math.PI})"><line class="ln" x1="${-L / 2}" y1="0" x2="-20" y2="0"/><line class="ln" x1="20" y1="0" x2="${L / 2}" y2="0"/>${symbol(e)}</g>`;
    if (e.t === 'VM' || e.t === 'AM') o += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" style="font-size:15px;font-weight:700;fill:var(--ink);pointer-events:none">${e.t === 'VM' ? 'V' : 'A'}</text>`;
    const senk = Math.abs(Math.cos(r)) < 0.5;
    const nx = Math.sin(r), ny = -Math.cos(r);
    const lx = cx + (senk ? Math.abs(nx) : nx) * 24, ly = cy + (senk ? 0 : -Math.abs(ny) * 24);
    const anc = senk ? 'start' : 'middle';
    const m = messText(e);
    o += `<text class="lab" x="${lx}" y="${senk ? ly - 4 : ly - 12}" text-anchor="${anc}"><tspan class="labn">${h(e.name)}</tspan></text>`;
    o += `<text class="lab" x="${lx}" y="${senk ? ly + 11 : ly + 1}" text-anchor="${anc}">${h(wertText(e))}</text>`;
    if (m) o += `<text class="mess" x="${lx}" y="${senk ? ly + 26 : ly - 26}" text-anchor="${anc}">${h(m)}</text>`;
    o += '</g>';
  });
  for (const k in grad) if (grad[k] >= 3) { const [x, y] = k.split(',').map(Number); o += `<circle class="dot" cx="${x * G}" cy="${y * G}" r="3.5"/>`; }
  if (sch.gnd) { const x = sch.gnd[0] * G, y = sch.gnd[1] * G; o += `<g class="ln"><line class="ln" x1="${x}" y1="${y}" x2="${x}" y2="${y + 10}"/><line class="ln" x1="${x - 11}" y1="${y + 10}" x2="${x + 11}" y2="${y + 10}"/><line class="ln" x1="${x - 7}" y1="${y + 14}" x2="${x + 7}" y2="${y + 14}"/><line class="ln" x1="${x - 3}" y1="${y + 18}" x2="${x + 3}" y2="${y + 18}"/></g>`; }
  if (S.pend) o += `<circle class="pend" cx="${S.pend[0] * G}" cy="${S.pend[1] * G}" r="6"/>`;
  return o + '</svg>';
}

// ---------- Blockschaltbild zeichnen ----------
const groesse = b => (b.t === 'sum' || b.t === 'ein' || b.t === 'aus' ? [1, 1] : [2, 1]);
function ports(b) {
  const [w, hh] = groesse(b), x = b.x, y = b.y;
  const aus = b.t === 'aus' ? null : b.sp ? {p: [x, y + hh / 2], d: [-1, 0]} : {p: [x + w, y + hh / 2], d: [1, 0]};
  let ein = [];
  if (b.t === 'sum') ein = [{p: [x, y + 0.5], d: [-1, 0]}, {p: [x + 0.5, y + 1], d: [0, 1]}, {p: [x + 0.5, y], d: [0, -1]}].slice(0, String(b.vz || '+-').length);
  else if (b.t !== 'ein') ein = [b.sp ? {p: [x + w, y + hh / 2], d: [1, 0]} : {p: [x, y + hh / 2], d: [-1, 0]}];
  return {aus, ein};
}
function route(O, I) {
  const s = [O.p[0] + O.d[0] * 0.5, O.p[1] + O.d[1] * 0.5], e = [I.p[0] + I.d[0] * 0.5, I.p[1] + I.d[1] * 0.5];
  let mid;
  if (I.d[0] === 0) {
    const unten = I.d[1] > 0;
    const richtung = Math.sign(e[0] - s[0]) === O.d[0] || Math.abs(e[0] - s[0]) < 1e-9;
    const passt = unten ? s[1] >= e[1] : s[1] <= e[1];
    if (richtung && passt) mid = [[e[0], s[1]]];
    else { const lane = unten ? Math.max(s[1] + 1, e[1]) : Math.min(s[1] - 1, e[1]); mid = [[s[0], lane], [e[0], lane]]; }
  } else {
    const d = -I.d[0];
    if (O.d[0] === d && (I.p[0] - O.p[0]) * d >= -1e-9) { const mx = (O.p[0] + I.p[0]) / 2; return Math.abs(O.p[1] - I.p[1]) < 1e-9 ? [O.p, I.p] : [O.p, [mx, O.p[1]], [mx, I.p[1]], I.p]; }
    else if (O.d[0] === d) { const lane = Math.max(s[1], e[1]) + 1.5; mid = [[s[0], lane], [e[0], lane]]; }
    else { const mx = d < 0 ? Math.max(s[0], e[0]) : Math.min(s[0], e[0]); mid = [[mx, s[1]], [mx, e[1]]]; }
  }
  return [O.p, s, ...mid, e, I.p];
}
function polyStr(arr) {
  // Koeffizienten absteigend -> "2s^2 + 3s + 1" (einfach)
  const n = arr.length - 1, t = [];
  arr.forEach((c, i) => {
    const k = n - i; if (c === 0) return;
    const a = Math.abs(c), vz = c < 0 ? '-' : '+';
    const z = a === 1 && k > 0 ? '' : K.sig(a, 3);
    t.push([vz, z + (k === 0 ? '' : k === 1 ? 's' : 's\u00b2'.replace('2', k === 2 ? '\u00b2' : k === 3 ? '\u00b3' : '^' + k))]);
  });
  if (!t.length) return '0';
  return t.map(([v, x], i) => (i === 0 ? (v === '-' ? '-' : '') + x : ` ${v} ${x}`)).join('');
}
function blockInhalt(b, cx, cy) {
  const bruch = (z, n) => `<text x="${cx}" y="${cy - 9}">${h(z)}</text><line class="bar" x1="${cx - 32}" y1="${cy}" x2="${cx + 32}" y2="${cy}"/><text x="${cx}" y="${cy + 10}">${h(n)}</text>`;
  const k = v => K.sig(K.zahl(v), 3);
  switch (b.t) {
    case 'k': return `<text x="${cx}" y="${cy}" style="font-size:16px">${h(k(b.K))}</text>`;
    case 'int': return bruch(k(b.K), 's');
    case 'pt1': return bruch(k(b.K), `${k(b.T) === '1' ? '' : k(b.T)}s + 1`);
    case 'tf': { const z = K.koeff(b.zaehler), n = K.koeff(b.nenner); return bruch(z ? polyStr(z) : '?', n ? polyStr(n) : '?'); }
    case 'ein': return `<text x="${cx}" y="${cy}">${b.signal === 'rampe' ? 'Rampe' : 'u'}</text>`;
    case 'aus': return `<text x="${cx}" y="${cy}">y</text>`;
    default: return '';
  }
}
function bsbHoehe() { return S.auf && !S.auf.bau ? Math.min(BHOE, Math.max(3, ...S.bsb.bl.map(b => b.y + 1)) + 2) : BHOE; }
function bsbSvg() {
  const sys = S.bsb, by = {};
  sys.bl.forEach(b => { by[b.id] = b; });
  const hoch = bsbHoehe();
  if (!S.kur) S.kur = [0, 3];
  S.kur = [Math.min(S.kur[0], BWID - 2), Math.min(S.kur[1], hoch - 2)];
  // Tastatur: Tab auf die Flaeche, Pfeiltasten bewegen den Zeiger (Rahmen, nur bei Fokus mit der Tastatur sichtbar)
  let o = `<svg id="sv" viewBox="${-G / 2} ${-G / 2} ${BWID * G} ${hoch * G}" tabindex="0" role="application" aria-roledescription="Blockschaltbild" aria-label="Blockschaltbild bearbeiten: Pfeiltasten bewegen den Zeiger, Enter setzt, w\u00e4hlt oder verbindet, Umschalt und Pfeil verschiebt, Entf l\u00f6scht, Escape bricht ab" aria-describedby="hilfe"><defs><marker id="pf" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--ink)"/></marker></defs>`;
  for (let x = 0; x < BWID - 0.5; x++) for (let y = 0; y < hoch - 0.5; y++) o += `<circle class="gp" cx="${x * G}" cy="${y * G}" r="1.4"/>`;
  const aeste = {};
  sys.ln.forEach((l, i) => {
    const a = by[l.von], z = by[l.nach]; if (!a || !z) return;
    const O = ports(a).aus, I = ports(z).ein[l.port || 0]; if (!O || !I) return;
    const pk = route(O, I).map(p => `${p[0] * G},${p[1] * G}`).join(' ');
    const sel = S.sel && S.sel.typ === 'ln' && S.sel.i === i;
    aeste[l.von] = (aeste[l.von] || 0) + 1;
    o += `<g class="lk${sel ? ' sel' : ''}" data-l="${i}"><polyline class="hit" points="${pk}"/><polyline class="ln" points="${pk}" marker-end="url(#pf)"/></g>`;
  });
  for (const id in aeste) if (aeste[id] > 1) { const O = ports(by[id]).aus; o += `<circle class="dot" cx="${(O.p[0] + O.d[0] * 0.5) * G}" cy="${O.p[1] * G}" r="3.5"/>`; }
  sys.bl.forEach(b => {
    const [w, hh] = groesse(b), sel = S.sel && S.sel.typ === 'bl' && S.sel.id === b.id;
    const x = b.x * G, y = b.y * G, cx = x + w * G / 2, cy = y + hh * G / 2;
    o += `<g class="bl${sel ? ' sel' : ''}${b.fest ? ' fest' : ''}" data-b="${h(b.id)}">`;
    if (b.t === 'sum') {
      o += `<circle class="k" cx="${cx}" cy="${cy}" r="${G / 2 - 4}"/>`;
      const vz = String(b.vz || '+-');
      const pos = [[cx - 9, cy - 8], [cx + 8, cy + 9], [cx + 8, cy - 9]];
      for (let p = 0; p < vz.length && p < 3; p++) o += `<text x="${pos[p][0]}" y="${pos[p][1]}" style="font-size:13px;font-weight:700">${vz[p] === '-' ? '\u2212' : '+'}</text>`;
    } else {
      o += `<rect x="${x + 2}" y="${y + 2}" width="${w * G - 4}" height="${hh * G - 4}" rx="${b.t === 'ein' || b.t === 'aus' ? 14 : 4}"/>` + blockInhalt(b, cx, cy);
    }
    o += `<text x="${cx}" y="${y - 7}" style="font-size:11px;fill:var(--mut)">${h(b.id)}</text></g>`;
    const pt = ports(b);
    if (pt.aus) o += `<circle class="port${S.pend && S.pend.b === b.id ? ' aktiv' : ''}" data-po="${h(b.id)}" cx="${pt.aus.p[0] * G}" cy="${pt.aus.p[1] * G}" r="6"/>`;
    pt.ein.forEach((p, k) => { o += `<circle class="port" data-pi="${h(b.id)}" data-pn="${k}" cx="${p.p[0] * G}" cy="${p.p[1] * G}" r="6"/>`; });
  });
  o += `<rect class="kursor" x="${S.kur[0] * G + 1}" y="${S.kur[1] * G + 1}" width="${G - 2}" height="${G - 2}" rx="5"/>`;
  return o + '</svg>';
}

// ---------- Plot ----------
function plot(t, spuren, titel, einheit, roh) {
  const W = 640, H = 240, l = 58, r = 12, ob = 14, un = 30;
  let tmin = t[0], tmax = t[t.length - 1];
  let ymin = Infinity, ymax = -Infinity;
  spuren.forEach(s => s.w.forEach(v => { if (v < ymin) ymin = v; if (v > ymax) ymax = v; }));
  if (!isFinite(ymin)) { ymin = 0; ymax = 1; }
  if (ymin > 0 && ymin < 0.25 * ymax) ymin = 0;
  if (ymax < 0 && ymax > 0.25 * ymin) ymax = 0;
  if (ymax - ymin < 1e-12 * Math.max(1, Math.abs(ymax))) { ymax += 0.5 * (Math.abs(ymax) || 1); ymin -= 0.5 * (Math.abs(ymin) || 1); }
  const pad = (ymax - ymin) * 0.06; ymin -= pad; ymax += pad;
  const X = v => l + (v - tmin) / (tmax - tmin || 1) * (W - l - r), Y = v => ob + (ymax - v) / (ymax - ymin) * (H - ob - un);
  const ticks = (a, b) => { const st = Math.pow(10, Math.floor(Math.log10((b - a) / 4 || 1))); let s = st; for (const f of [1, 2, 5, 10]) { s = st * f; if ((b - a) / s <= 6) break; } const o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-12; v += s) o.push(v); return o; };
  let o = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${h(titel)}">`;
  ticks(ymin, ymax).forEach(v => { o += `<line class="gl" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tk" x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${h(roh ? K.sig(Math.abs(v) < 1e-12 ? 0 : v, 3) : si(v, ''))}</text>`; });
  ticks(tmin, tmax).forEach(v => { o += `<line class="gl" y1="${ob}" y2="${H - un}" x1="${X(v)}" x2="${X(v)}"/><text class="tk" x="${X(v)}" y="${H - un + 16}" text-anchor="middle">${h(si(v, 's'))}</text>`; });
  if (ymin < 0 && ymax > 0) o += `<line class="ax" x1="${l}" x2="${W - r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  o += `<text class="tk" x="6" y="${ob + 4}">${h(einheit)}</text>`;
  spuren.forEach(s => {
    const n = t.length, schritt = Math.max(1, Math.floor(n / 1400));
    let d = '';
    for (let k = 0; k < n; k += schritt) {
      // pro Fenster min und max, damit schnelle Rippel sichtbar bleiben
      let mn = s.w[k], mx = s.w[k];
      for (let j = k; j < Math.min(n, k + schritt); j++) { if (s.w[j] < mn) mn = s.w[j]; if (s.w[j] > mx) mx = s.w[j]; }
      const x = X(t[k]).toFixed(1);
      d += (d ? 'L' : 'M') + x + ',' + Y(mn).toFixed(1) + (mx !== mn ? 'L' + x + ',' + Y(mx).toFixed(1) : '');
    }
    o += `<path d="${d}" style="fill:none;stroke:${s.farbe};stroke-width:1.8"/>`;
  });
  return o + '</svg>';
}

// ---------- Analyse ----------
function analysieren(modus) {
  if (S.art === 'sch') {
    if (modus === 'tr') {
      const r = K.zeit(S.sch, {T: S.sch.T});
      S.res = r.fehler ? {fehler: r.fehler} : Object.assign(r, {modus: 'tr'});
    } else S.res = K.analyse(S.sch, modus);
  } else {
    const r = K.bsb(S.bsb);
    if (r.fehler) { S.res = {fehler: r.fehler}; return; }
    const ein = S.bsb.bl.find(b => b.t === 'ein');
    const a = modus === 'sp' ? K.antwort(r.num, r.den, {T: S.bsb.T, signal: ein.signal, h: ein.h}) : null;
    S.res = Object.assign(r, {modus, sp: a});
  }
}
function resHtml() {
  const r = S.res;
  if (!r) return '';
  if (r.fehler) return `<div class="warn">${r.fehler.map(f => `<p>${h(f)}</p>`).join('')}</div>`;
  let o = (r.hinweise || []).length ? `<div class="warn">${r.hinweise.map(f => `<p>${h(f)}</p>`).join('')}</div>` : '';
  if (S.art === 'bsb') {
    o += `<div class="tf">$$G(s) = \\frac{Y(s)}{U(s)} = ${K.tfTex(r.num, r.den)}$$</div>`;
    const pole = r.pole.map(p => (p[1] ? `${K.sig(p[0], 4)} ${p[1] < 0 ? '-' : '+'} j${K.sig(Math.abs(p[1]), 4)}` : K.sig(p[0], 4)));
    const stab = !r.pole.length ? 'Kein Pol: statisches System.' : r.pole.every(p => p[0] < -1e-9) ? 'Alle Pole links: stabil.' : r.pole.some(p => p[0] > 1e-9) ? 'Pol rechts: instabil.' : 'Pol auf der imagin\u00e4ren Achse: grenzstabil.';
    o += `<div class="tab"><table><tr><th>Pole</th><td>${pole.length ? h(pole.join(';  ')) : 'keine'}</td></tr><tr><th>Nullstellen</th><td>${r.nullst.length ? h(r.nullst.map(p => K.sig(p[0], 4) + (p[1] ? ` \u00b1 j${K.sig(Math.abs(p[1]), 4)}` : '')).filter((v, i, a) => a.indexOf(v) === i).join(';  ')) : 'keine'}</td></tr>` +
      `<tr><th>Stabilit\u00e4t</th><td>${stab}</td></tr><tr><th>Station\u00e4re Verst\u00e4rkung G(0)</th><td>${r.den[0] !== 0 ? h(K.sig(r.num[0] / r.den[0], 4)) : 'unendlich (Integrator)'}</td></tr></table></div>`;
    if (r.sp) {
      if (r.sp.fehler) o += `<div class="warn"><p>${h(r.sp.fehler)}</p></div>`;
      else {
        o += `<div class="plot">${plot(r.sp.t, [{w: r.sp.y, farbe: FARBEN[0]}], 'Antwort', 'y', true)}</div>`;
        const yEnd = r.sp.y[r.sp.y.length - 1], ymax = Math.max(...r.sp.y);
        o += `<p class="stat">Wert am Ende ${h(K.sig(yEnd, 4))}, Maximum ${h(K.sig(ymax, 4))}${yEnd > 0 && ymax > yEnd * 1.001 ? `, \u00dcberschwingen ${h(K.sig((ymax / yEnd - 1) * 100, 3))} %` : ''}.</p>`;
      }
    }
    return o;
  }
  if (r.modus === 'tr') {
    const fw = S.ansicht === 'fenster' && r.fenster ? r.fenster : [0, r.T];
    let i0 = 0; while (i0 < r.t.length - 1 && r.t[i0] < fw[0]) i0++;
    const tt = r.t.subarray(i0);
    const sp = r.spuren.map((s, k) => ({name: s.name, g: s.g, w: s.w.subarray(i0), farbe: FARBEN[k % FARBEN.length], an: !S.aus[s.name]}));
    o += `<div class="leg">${sp.map(s => `<label><input type="checkbox" data-spur="${h(s.name)}"${s.an ? ' checked' : ''}><i style="background:${s.farbe}"></i>${h(s.name)}</label>`).join('')}</div>`;
    if (r.fenster) o += `<div class="nav"><button class="btn klein" data-ansicht="alles" aria-pressed="${S.ansicht !== 'fenster'}">Ganzer Verlauf</button><button class="btn klein" data-ansicht="fenster" aria-pressed="${S.ansicht === 'fenster'}">Letzte Periode</button></div>`;
    const u = sp.filter(s => s.g === 'u' && s.an), i = sp.filter(s => s.g === 'i' && s.an);
    if (u.length) o += `<div class="plot">${plot(tt, u, 'Spannungen', 'V')}</div>`;
    if (i.length) o += `<div class="plot">${plot(tt, i, 'Str\u00f6me', 'A')}</div>`;
    if (!r.spuren.length) o += '<p class="stat">Keine Messger\u00e4te, Spulen oder Kondensatoren: Setze ein Voltmeter oder Amperemeter, um etwas zu sehen.</p>';
    const kw = r.fenster || [0, r.T];
    o += `<p class="stat">Kennwerte ${r.fenster ? '\u00fcber die letzte Periode' : '\u00fcber den ganzen Verlauf'} (Zeitschritt ${h(si(r.dt, 's'))}):</p><div class="tab"><table><tr><th>Gr\u00f6sse</th><th>Mittelwert</th><th>Effektivwert</th><th>Min</th><th>Max</th><th>Ende</th></tr>`;
    r.spuren.forEach(s => {
      const k = K.kennwerte(r.t, s.w, kw[0], kw[1]), e = s.g === 'u' ? 'V' : 'A';
      o += `<tr><td>${h(s.name)}</td><td>${h(si(k.mittel, e))}</td><td>${h(si(k.eff, e))}</td><td>${h(si(k.min, e))}</td><td>${h(si(k.max, e))}</td><td>${h(si(k.end, e))}</td></tr>`;
    });
    return o + '</table></div>';
  }
  const ac = r.modus === 'ac';
  const fz = (v, u) => (ac ? `${si(Math.hypot(v[0], v[1]), u)} \u2220 ${K.sig(Math.atan2(v[1], v[0]) * 180 / Math.PI, 3)}\u00b0` : si(v[0], u));
  o += `<p class="stat">${ac ? `Zeiger mit Effektivwerten bei f = ${h(si(r.f, 'Hz'))}. Quellen: abgegebene Leistung S = U\u00b7I*, sonst aufgenommene.` : 'Gleichstrom: Spulen als Kurzschluss, Kondensatoren offen. Quellen: abgegebene Leistung, sonst aufgenommene.'}</p>`;
  o += `<div class="tab"><table><tr><th>Element</th><th>U</th><th>I</th><th>${ac ? 'P' : 'P'}</th>${ac ? '<th>Q</th>' : ''}</tr>`;
  for (const e of r.nz.el) {
    const x = r.werte[e.name], q = /^(U|UAC|I|IAC)$/.test(e.t);
    const i = q ? [-x.i[0], -x.i[1]] : x.i;
    const P = x.u[0] * i[0] + x.u[1] * i[1], Qv = x.u[1] * i[0] - x.u[0] * i[1];
    o += `<tr><td><b>${h(e.name)}</b>${q ? ' <small>(Quelle)</small>' : ''}</td><td>${h(fz(x.u, 'V'))}</td><td>${h(fz(i, 'A'))}</td><td>${h(si(P, 'W'))}</td>${ac ? `<td>${h(si(Qv, 'var'))}</td>` : ''}</tr>`;
  }
  return o + '</table></div>';
}

// ---------- Aufgabenlogik ----------
function istGesperrt() { return S.auf && !S.auf.bau && !S.geprueft; }
function starte(id) {
  const q = AU.erzeuge(id);
  S.auf = q; S.frei = false; S.art = q.art; S.lauf++;
  if (q.art === 'sch') S.sch = kopie(q.sch); else S.bsb = kopie(q.bsb);
  if (S.art === 'sch' && S.sch.T === undefined) S.sch.T = 0.01;
  Object.assign(S, {view: 'arbeit', tool: 'wahl', sel: null, pend: null, res: null, undo: [], antw: {}, geprueft: false, richtig: null, tipp: 0, weg: false, erg: null, gebucht: false, ansicht: 'alles', aus: {}, hilfe: '', kur: null});
  render(); window.scrollTo({top: 0});
}
function frei(art) {
  S.auf = null; S.frei = true; S.art = art; S.lauf++;
  if (art === 'sch') S.sch = P.frei.sch ? kopie(P.frei.sch) : leereSch(); else S.bsb = P.frei.bsb ? kopie(P.frei.bsb) : leererBsb();
  Object.assign(S, {view: 'arbeit', tool: 'wahl', sel: null, pend: null, res: null, undo: [], ansicht: 'alles', aus: {}, hilfe: '', kur: null});
  render(); window.scrollTo({top: 0});
}
function buchen(ok) {
  if (S.gebucht || !S.auf) return;
  S.gebucht = true;
  const f = P.fort[S.auf.id] = P.fort[S.auf.id] || {n: 0, ok: 0, serie: 0};
  f.n++;
  if (ok) { f.ok++; f.serie++; } else f.serie = 0;
  save();
}
function pruefeAntwort() {
  const q = S.auf;
  S.richtig = q.fragen.map((f, k) => {
    const v = K.zahl(S.antw[k]);
    return isFinite(v) && Math.abs(v - f.wert) <= Math.max((f.tol || 0.02) * Math.abs(f.wert), f.abs || 0);
  });
  S.geprueft = true;
  if (S.richtig.every(Boolean)) buchen(S.tipp === 0);
}
function pruefeBau() {
  const q = S.auf, cache = {};
  const modell = q.art === 'sch' ? S.sch : S.bsb;
  S.erg = q.pruef.map(p => { const v = K.messen(modell, p.mess, cache); return {v, ok: isFinite(v) && v >= p.min && v <= p.max}; });
  if (S.erg.every(e => e.ok)) buchen(S.tipp === 0 && !S.musterGeladen);
  S.geprueft = true;
}

// ---------- Seiten ----------
function renderStart() {
  let o = '<h2>Modul</h2><div class="chips" data-gleiten>' + MODULE.map(m => `<button class="chip" data-modul="${m.id}" aria-pressed="${P.modul === m.id}"><b>${m.name}</b><small>${h(m.lang)}</small></button>`).join('') + '</div>';
  o += '<h2>Stufe</h2><div class="chips" data-gleiten>' + [1, 2, 3].map(s => `<button class="chip" data-stufe="${s}" aria-pressed="${P.stufe === s}"><b>${s} ${STUFEN[s][0]}</b><small>${STUFEN[s][1]}</small></button>`).join('') + '</div>';
  const liste = AU.AUFGABEN.filter(a => a.modul === P.modul && a.stufe === P.stufe);
  const mname = MODULE.find(m => m.id === P.modul).name;
  if (!liste.length) o += `<h2>Aufgaben</h2><p class="stat">F\u00fcr ${h(mname)} gibt es auf dieser Stufe keine Aufgaben. W\u00e4hle eine andere Stufe.</p>`;
  else o += `<h2>Aufgaben</h2><div class="liste">${liste.map(a => {
    const f = P.fort[a.id] || {n: 0, serie: 0, ok: 0};
    const dots = [0, 1, 2].map(i => `<i class="${i < Math.min(f.serie, 3) ? 'v' : ''}"></i>`).join('');
    return `<button class="auf" data-auf="${a.id}"><span>${h(a.titel)}</span><span class="dots" aria-hidden="true">${dots}</span><small class="stat" style="margin:0">${f.n ? `${f.ok}/${f.n} ohne Hilfe` : 'neu'}</small></button>`;
  }).join('')}</div>`;
  if (liste.length) o += '<div class="nav"><button class="btn pri" id="zufall" data-magnet>Zuf\u00e4llige Aufgabe</button></div>';
  o += '<p class="stat">Jede Aufgabe kommt mit neuen Zahlen. Punkte: so oft in Folge ohne Tipp gel\u00f6st, drei bedeutet: sitzt.</p>';
  o += '<h2>Frei bauen</h2><p>Eigene Schaltungen und Systeme aufbauen und berechnen, zum Beispiel eine \u00dcbung aus dem Skript nachbauen. Dein Aufbau bleibt in diesem Browser gespeichert.</p>';
  o += '<div class="nav"><button class="btn" data-frei="sch">Schaltung bauen</button><button class="btn" data-frei="bsb">Blockschaltbild bauen</button></div>';
  o += `<h2>So geht es</h2><div class="karte"><p><b>Schaltung:</b> Werkzeug w\u00e4hlen, dann zwei Rasterpunkte antippen (waagrecht oder senkrecht). Draht: Punkte d\u00fcrfen schr\u00e4g liegen, es entsteht ein Winkel. Bei Quellen, Dioden und Messger\u00e4ten ist der erste Punkt Plus, Anode oder Stromeingang. Ein Element antippen (Ausw\u00e4hlen) zeigt seine Werte. Zahlen mit Pr\u00e4fix: 4.7k, 10u, 2.2m.</p>
<p><b>Blockschaltbild:</b> Block w\u00e4hlen und auf die Fl\u00e4che tippen. Verbinden: Ausgang (rechter Kreis) antippen, dann einen Eingang. Bl\u00f6cke mit Ausw\u00e4hlen verschieben (ziehen) und mit Spiegeln f\u00fcr R\u00fcckf\u00fchrungen umdrehen. Summierer: Vorzeichen in der Reihenfolge links, unten, oben.</p>
<p><b>Rechnen:</b> Gleichstrom, Wechselstrom (Zeiger, Effektivwerte) und Zeitverlauf (Schalter takten, Dioden schalten, Speicher starten leer). Blockschaltbilder liefern G(s) exakt gek\u00fcrzt, Pole und Sprungantwort. Alle Aufgaben sind zus\u00e4tzlich mit Python nachgerechnet.</p></div>`;
  o += `<h2>${h(OPT.linksTitel || 'Passende Trainer')}</h2><div class="nav">${VERWEISE.map(([t, u]) => `<a class="btn" href="${h(u)}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${h(t)}</a>`).join('')}</div>`;
  ansicht(o);
}

function werkzeugHtml() {
  const wz = S.art === 'sch' ? WZ_SCH : [['wahl', 'Ausw\u00e4hlen'], ['k', 'P-Glied K'], ['int', 'Integrator'], ['pt1', 'PT1'], ['tf', 'G(s)'], ['sum', 'Summierer'], ['weg', 'L\u00f6schen']];
  let o = '<div class="werkzeug" role="toolbar" data-gleiten>' + wz.map(([id, t]) => `<button class="wz" data-wz="${id}" aria-pressed="${S.tool === id}">${h(t)}</button>`).join('');
  o += `<button class="wz trenn" id="undo"${S.undo.length ? '' : ' disabled'}>R\u00fcckg\u00e4ngig</button>`;
  if (S.frei) o += '<button class="wz" id="leeren">Alles leeren</button>';
  return o + '</div>';
}
function eigenHtml() {
  if (!S.sel) return '';
  if (S.art === 'sch' && S.sel.typ === 'el') {
    const e = S.sch.el[S.sel.i]; if (!e) return '';
    let o = `<div class="eig"><b>${h(e.name || 'Draht')}</b> <small class="stat">${h(NAMEN[e.t] || '')}${e.fest ? ', fest vorgegeben' : ''}</small><div class="felder">`;
    if (e.t !== 'W' && !e.fest) o += `<label>Name<input class="kurz" data-p="name" value="${h(e.name)}"></label>`;
    if (e.t === 'S' && !e.fest) o += `<label>Betrieb<select data-p="modus">${['pwm', 'zu', 'offen'].map(m => `<option value="${m}"${(e.modus || 'pwm') === m ? ' selected' : ''}>${m === 'pwm' ? 'takten (PWM)' : m}</option>`).join('')}</select></label>`;
    for (const [p, lab] of FELDER[e.t] || []) {
      if (e.t === 'S' && (e.modus || 'pwm') !== 'pwm') continue;
      o += `<label>${h(lab)}<input data-p="${p}" value="${h(e[p])}"${e.fest ? ' disabled' : ''}></label>`;
    }
    if (!e.fest) o += `<button class="btn klein" id="drehen">${e.t === 'W' ? 'Umdrehen' : 'Pole tauschen'}</button><button class="btn klein" id="entf">L\u00f6schen</button>`;
    return o + '</div></div>';
  }
  if (S.art === 'bsb' && S.sel.typ === 'bl') {
    const b = S.bsb.bl.find(x => x.id === S.sel.id); if (!b) return '';
    const nm = {ein: 'Eingang', aus: 'Ausgang', k: 'P-Glied', int: 'Integrator K/s', pt1: 'PT1 K/(Ts+1)', tf: 'Allgemeines G(s)', sum: 'Summierer'}[b.t];
    let o = `<div class="eig"><b>${h(b.id)}</b> <small class="stat">${nm}${b.fest ? ', fest vorgegeben' : ''}</small><div class="felder">`;
    const dis = b.fest ? ' disabled' : '';
    if (b.t === 'ein') o += `<label>Signal<select data-p="signal"${dis}><option value="sprung"${b.signal !== 'rampe' ? ' selected' : ''}>Sprung</option><option value="rampe"${b.signal === 'rampe' ? ' selected' : ''}>Rampe</option></select></label><label>H\u00f6he<input class="kurz" data-p="h" value="${h(b.h)}"${dis}></label>`;
    if (/^(k|int|pt1)$/.test(b.t)) o += `<label>K<input class="kurz" data-p="K" value="${h(b.K)}"${dis}></label>`;
    if (b.t === 'pt1') o += `<label>T in s<input class="kurz" data-p="T" value="${h(b.T)}"${dis}></label>`;
    if (b.t === 'tf') o += `<label>Z\u00e4hler (absteigend)<input data-p="zaehler" value="${h(b.zaehler)}"${dis}></label><label>Nenner (absteigend)<input data-p="nenner" value="${h(b.nenner)}"${dis}></label>`;
    if (b.t === 'sum') o += `<label>Vorzeichen<input class="kurz" data-p="vz" value="${h(b.vz)}"${dis}></label>`;
    if (!b.fest && b.t !== 'sum' && b.t !== 'ein' && b.t !== 'aus') o += '<button class="btn klein" id="spiegeln">Spiegeln</button>';
    if (!b.fest) o += '<button class="btn klein" id="entf">L\u00f6schen</button>';
    o += '</div>';
    if (b.t === 'tf') o += '<p class="stat">Koeffizienten mit Leerzeichen, h\u00f6chste Potenz zuerst: 1 2 1 bedeutet s\u00b2 + 2s + 1.</p>';
    const lk = S.bsb.ln.map((l, i) => [l, i]).filter(([l]) => l.von === b.id || l.nach === b.id);
    if (lk.length) o += '<ul class="verb" aria-label="Verbindungen">' + lk.map(([l, i]) => `<li><span>${h(l.von)} nach ${h(l.nach)}${ports(S.bsb.bl.find(x => x.id === l.nach) || b).ein.length > 1 ? `, Eingang ${(l.port || 0) + 1}` : ''}</span> <button class="btn klein" data-lnweg="${i}" aria-label="Verbindung ${h(l.von)} nach ${h(l.nach)} l\u00f6schen">L\u00f6schen</button></li>`).join('') + '</ul>';
    return o + '</div>';
  }
  if (S.art === 'bsb' && S.sel.typ === 'ln') return '<div class="eig"><b>Verbindung</b><div class="felder"><button class="btn klein" id="entf">L\u00f6schen</button></div></div>';
  return '';
}
function anaHtml() {
  const sperr = istGesperrt() ? ' disabled' : '';
  let o = '<h2>Berechnen</h2>';
  if (istGesperrt()) o += '<p class="stat">Erst selbst rechnen und die Antwort pr\u00fcfen, dann ist die Simulation frei.</p>';
  if (S.art === 'sch') {
    const hatAC = S.sch.el.some(e => e.t === 'UAC' || e.t === 'IAC');
    o += `<div class="ana"><button class="btn" data-ana="dc"${sperr}>Gleichstrom</button>`;
    o += `<button class="btn" data-ana="ac"${sperr || (hatAC ? '' : ' disabled')}>Wechselstrom</button><label>f in Hz<input class="kurz" data-sp="f" value="${h(S.sch.f)}"${S.auf ? ' disabled' : ''}></label>`;
    o += `<button class="btn" data-ana="tr"${sperr}>Zeitverlauf</button><label>Dauer in s<input class="kurz" data-sp="T" value="${h(S.sch.T)}"${S.auf ? ' disabled' : ''}></label></div>`;
  } else {
    o += `<div class="ana"><button class="btn" data-ana="tf"${sperr}>G(s) berechnen</button><button class="btn" data-ana="sp"${sperr}>Antwort zeigen</button><label>Dauer in s<input class="kurz" data-sp="T" value="${h(S.bsb.T || '')}" placeholder="auto"></label></div>`;
  }
  return o + `<div id="res">${resHtml()}</div>`;
}
function aufgabeHtml() {
  const q = S.auf;
  let o = `<div class="meta"><span class="st">${h(AU.MODULE.find(m => m.id === q.modul).name)}</span><span>Stufe ${q.stufe} ${STUFEN[q.stufe][0]}</span><span>${h(q.titel)}</span></div>`;
  o += `<div class="karte"><p>${h(q.text)}</p></div>`;
  return o;
}
function antwortHtml() {
  const q = S.auf;
  let o = '<h2>' + (q.bau ? 'Pr\u00fcfen' : 'Deine Antwort') + '</h2>';
  if (!q.bau) {
    q.fragen.forEach((f, k) => {
      const r = S.richtig ? S.richtig[k] : null;
      o += `<div class="frage"><span class="nm">$${f.name}$</span><input data-antw="${k}" value="${h(S.antw[k] || '')}" inputmode="decimal" aria-label="Antwort ${k + 1}"><span>${h(f.einheit)}</span>`;
      if (r !== null && r !== undefined) o += r ? '<span class="ok">richtig</span>' : `<span class="no">noch nicht</span>`;
      if (S.weg || (S.richtig && S.richtig.every(Boolean))) o += `<span class="stat" style="margin:0">Soll: ${h(/^(1\/s|\u00b0|)$/.test(f.einheit) ? K.sig(f.wert, 4) + (f.einheit ? ' ' + f.einheit : '') : si(f.wert, f.einheit, 4))}</span>`;
      o += '</div>';
    });
    o += '<p class="stat">Zahl mit Punkt oder Komma, Pr\u00e4fix erlaubt (3,3m f\u00fcr 3,3 m).</p>';
    o += `<div class="nav"><button class="btn pri" id="pruefen" data-magnet>Pr\u00fcfen</button>`;
  } else {
    if (S.erg) {
      o += '<div class="tab"><table>' + q.pruef.map((p, k) => `<tr><td class="${S.erg[k].ok ? 'ok' : 'no'}">${S.erg[k].ok ? '\u2713' : '\u2717'}</td><td>${h(p.text)}</td><td>${isFinite(S.erg[k].v) ? (p.mess.g === 'gleich' ? (S.erg[k].v ? 'stimmt' : 'stimmt nicht') : 'gemessen ' + h(K.sig(S.erg[k].v, 4))) : 'nicht messbar'}</td></tr>`).join('') + '</table></div>';
      if (S.erg.every(e => e.ok)) o += '<p class="verd ok">Gebaut und erf\u00fcllt.</p>';
    }
    o += `<div class="nav"><button class="btn pri" id="pruefbau" data-magnet>Aufbau pr\u00fcfen</button>`;
  }
  if (S.tipp < 2) o += `<button class="btn" id="tipp">Tipp ${S.tipp + 1}</button>`;
  o += `<button class="btn" id="zeigweg">Rechenweg</button>`;
  if (q.bau) o += '<button class="btn" id="muster">Musterl\u00f6sung laden</button>';
  o += '</div>';
  for (let k = 0; k < S.tipp; k++) o += `<div class="tipp"><h3>Tipp ${k + 1}</h3><p>${h(q.tipps[k])}</p></div>`;
  if (S.weg) o += `<div class="weg"><h3>Rechenweg</h3>${q.weg.map(w => `<p>${h(w)}</p>`).join('')}</div>`;
  if (S.geprueft && !q.bau && !S.richtig.every(Boolean)) o += '<p class="stat">Simulation ist jetzt frei: Vergleiche mit deiner Rechnung, oder nimm einen Tipp.</p>';
  o += `<div class="nav"><button class="btn" id="nochmal">Neue Zahlen</button><button class="btn" data-home="1">Andere Aufgabe</button></div>`;
  return o;
}
function hilfeText() {
  if (S.hilfe) return S.hilfe;
  if (S.art === 'sch') {
    if (S.tool === 'wahl') return 'Element antippen, um Werte zu \u00e4ndern.';
    if (S.tool === 'gnd') return 'Punkt f\u00fcr die Masse antippen.';
    if (S.tool === 'weg') return 'Element antippen, um es zu l\u00f6schen.';
    return S.pend ? 'Zweiten Punkt antippen.' : `Ersten Punkt antippen (${NAMEN[S.tool] || S.tool}).`;
  }
  if (S.pend) return 'Jetzt einen Eingang (Kreis links, unten oder oben) antippen.';
  if (S.tool === 'wahl') return 'Block antippen oder ziehen. Ausgang (Kreis rechts) antippen, um zu verbinden. Tastatur: Tab auf die Fl\u00e4che, Pfeiltasten, Enter.';
  if (S.tool === 'weg') return 'Block oder Verbindung antippen, um zu l\u00f6schen.';
  return 'Auf die Fl\u00e4che tippen, um den Block zu setzen.';
}
function renderArbeit() {
  let o = `<div class="top"><button class="btn" data-home="1">Start</button><span class="stat">${S.frei ? (S.art === 'sch' ? 'Freier Aufbau: Schaltung' : 'Freier Aufbau: Blockschaltbild') : ''}</span></div>`;
  if (S.auf) o += aufgabeHtml();
  o += werkzeugHtml();
  o += `<p class="hilfe" id="hilfe">${h(hilfeText())}</p>`;
  o += `<div class="flaeche" id="ed">${S.art === 'sch' ? schSvg() : bsbSvg()}</div>`;
  o += `<div id="eig">${eigenHtml()}</div>`;
  if (S.auf) o += `<div id="antw">${antwortHtml()}</div>`;
  o += anaHtml();
  ansicht(o);
}
function render() {
  if (S.view === 'start') renderStart(); else renderArbeit();
}
function nurEditor() {
  setze($('ed'), S.art === 'sch' ? schSvg() : bsbSvg());
  setze($('eig'), eigenHtml());
  setze($('hilfe'), h(hilfeText()));
}

// ---------- Editor-Eingaben ----------
function svgPunkt(ev) {
  const sv = $('sv'), pt = sv.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  const p = pt.matrixTransform(sv.getScreenCTM().inverse());
  return [p.x / G, p.y / G];
}
function klickSch(ev) {
  const [fx, fy] = svgPunkt(ev);
  const x = Math.max(0, Math.min(SW - 1, Math.round(fx))), y = Math.max(0, Math.min(SH - 1, Math.round(fy)));
  const elG = ev.target.closest('[data-i]');
  S.hilfe = '';
  if (S.tool === 'wahl') { S.sel = elG ? {typ: 'el', i: +elG.dataset.i} : null; return nurEditor(); }
  if (S.tool === 'weg') {
    if (elG) { const e = S.sch.el[+elG.dataset.i]; if (e.fest) S.hilfe = 'Dieses Element ist vorgegeben.'; else { merk(); S.sch.el.splice(+elG.dataset.i, 1); S.sel = null; speicherFrei(); } }
    return render();
  }
  if (S.tool === 'gnd') { if (S.auf && S.auf.bau) { S.hilfe = 'Die Masse ist in dieser Aufgabe vorgegeben.'; return nurEditor(); } merk(); S.sch.gnd = [x, y]; speicherFrei(); return render(); }
  if (!S.pend) { S.pend = [x, y]; return nurEditor(); }
  const a = S.pend, b = [x, y];
  S.pend = null;
  if (a[0] === b[0] && a[1] === b[1]) return nurEditor();
  if (S.tool === 'W') {
    merk();
    if (a[0] !== b[0] && a[1] !== b[1]) { S.sch.el.push({t: 'W', a, b: [b[0], a[1]]}, {t: 'W', a: [b[0], a[1]], b}); }
    else S.sch.el.push({t: 'W', a, b});
    speicherFrei(); return render();
  }
  if (a[0] !== b[0] && a[1] !== b[1]) { S.hilfe = 'Bauteile nur waagrecht oder senkrecht setzen.'; return nurEditor(); }
  merk();
  const e = Object.assign({t: S.tool, name: freierName(PRE[S.tool]), a, b}, kopie(NEU[S.tool]));
  S.sch.el.push(e);
  S.sel = {typ: 'el', i: S.sch.el.length - 1};
  speicherFrei(); render();
}
let zaehler = 0;
function freieId(t) {
  const pre = {k: 'K', int: 'I', pt1: 'P', tf: 'G', sum: 'S'}[t];
  const da = new Set(S.bsb.bl.map(b => b.id));
  for (let k = 1; ; k++) if (!da.has(pre + k)) return pre + k;
}
function neuerBlock(t, fx, fy) {
  const b = {id: freieId(t), t, x: 0, y: 0};
  Object.assign(b, {k: {K: '1'}, int: {K: '1'}, pt1: {K: '1', T: '1'}, tf: {zaehler: '1', nenner: '1 1'}, sum: {vz: '+-'}}[t]);
  const [w, hh] = groesse(b);
  b.x = Math.max(0, Math.min(BWID - 1 - w, fx));
  b.y = Math.max(0, Math.min(BHOE - 1 - hh, fy));
  merk(); S.bsb.bl.push(b); S.sel = {typ: 'bl', id: b.id}; zaehler++;
  speicherFrei();
  return b;
}
function verbinde(von, nach, port) {
  merk();
  S.bsb.ln = S.bsb.ln.filter(l => !(l.nach === nach && (l.port || 0) === port));
  S.bsb.ln.push({von, nach, port});
  S.pend = null; speicherFrei();
}
function klickBsb(ev) {
  const t = ev.target;
  S.hilfe = '';
  if (t.dataset && t.dataset.po) { S.pend = {b: t.dataset.po}; return nurEditor(); }
  if (t.dataset && t.dataset.pi !== undefined && t.dataset.pi !== '') {
    if (!S.pend) { S.hilfe = 'Zuerst einen Ausgang antippen, dann diesen Eingang.'; return nurEditor(); }
    if (S.pend.b === t.dataset.pi) { S.pend = null; S.hilfe = 'Ein Block kann nicht direkt auf sich selbst zur\u00fcckf\u00fchren.'; return nurEditor(); }
    verbinde(S.pend.b, t.dataset.pi, +t.dataset.pn); return render();
  }
  const bg = t.closest('[data-b]'), lg = t.closest('[data-l]');
  if (S.tool === 'weg') {
    if (bg) {
      const b = S.bsb.bl.find(x => x.id === bg.dataset.b);
      if (b.fest) { S.hilfe = 'Dieser Block ist vorgegeben.'; return nurEditor(); }
      merk(); S.bsb.bl = S.bsb.bl.filter(x => x !== b); S.bsb.ln = S.bsb.ln.filter(l => l.von !== b.id && l.nach !== b.id);
    } else if (lg) { merk(); S.bsb.ln.splice(+lg.dataset.l, 1); }
    S.sel = null; speicherFrei(); return render();
  }
  if (S.tool === 'wahl') {
    if (S.dragBewegt) { S.dragBewegt = false; return; }
    S.pend = null;
    S.sel = bg ? {typ: 'bl', id: bg.dataset.b} : lg ? {typ: 'ln', i: +lg.dataset.l} : null;
    return nurEditor();
  }
  if (bg || lg) { S.sel = bg ? {typ: 'bl', id: bg.dataset.b} : {typ: 'ln', i: +lg.dataset.l}; return nurEditor(); }
  const [fx, fy] = svgPunkt(ev), [w, hh] = groesse({t: S.tool});
  neuerBlock(S.tool, Math.round((fx - w / 2) * 2) / 2, Math.round((fy - hh / 2) * 2) / 2);
  render();
}

// ---------- Blockschaltbild mit der Tastatur ----------
const BLNAME = {ein: 'Eingang', aus: 'Ausgang', k: 'P-Glied', int: 'Integrator', pt1: 'PT1', tf: 'G(s)', sum: 'Summierer'};
const blName = b => `${b.id}, ${BLNAME[b.t]}`;
const blockBei = k => S.bsb.bl.slice().reverse().find(b => { const [w, hh] = groesse(b); return b.x < k[0] + 1 && k[0] < b.x + w && b.y < k[1] + 1 && k[1] < b.y + hh; });
const ansage = document.createElement('p');
ansage.className = 'sr-only'; ansage.setAttribute('aria-live', 'polite');
function sage(t) { ansage.textContent = t; const hi = $('hilfe'); if (hi) hi.textContent = t; }
function fokus() { const sv = $('sv'); if (sv) sv.focus(); }
function tasteBsb(ev) {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = S.kur, sel = S.sel && S.sel.typ === 'bl' ? S.bsb.bl.find(x => x.id === S.sel.id) : null;
  const neu = (bild, text) => { if (bild === 'alles') render(); else nurEditor(); fokus(); sage(text); };
  const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[ev.key];
  if (d) {
    ev.preventDefault();
    if (ev.shiftKey && S.tool === 'wahl' && sel) {
      if (sel.fest) return sage('Dieser Block ist vorgegeben.');
      const [w, hh] = groesse(sel);
      const nx = Math.max(0, Math.min(BWID - 1 - w, sel.x + d[0])), ny = Math.max(0, Math.min(bsbHoehe() - 1 - hh, sel.y + d[1]));
      if (nx === sel.x && ny === sel.y) return sage('Rand erreicht');
      merk(); sel.x = nx; sel.y = ny; S.kur = [Math.floor(nx), Math.floor(ny)]; speicherFrei();
      return neu('editor', `${sel.id} verschoben`);
    }
    S.kur = [Math.max(0, Math.min(BWID - 2, k[0] + d[0])), Math.max(0, Math.min(bsbHoehe() - 2, k[1] + d[1]))];
    const b = blockBei(S.kur);
    return neu('editor', `Zeiger ${S.kur[0]}, ${S.kur[1]}${b ? ': ' + blName(b) : ''}`);
  }
  if (ev.key === 'Escape') {
    if (S.pend) { ev.preventDefault(); S.pend = null; return neu('editor', 'Verbinden abgebrochen'); }
    if (S.sel) { ev.preventDefault(); S.sel = null; return neu('editor', 'Auswahl aufgehoben'); }
    return;
  }
  if ((ev.key === 'Delete' || ev.key === 'Backspace') && sel) {
    ev.preventDefault();
    if (sel.fest) return sage('Dieser Block ist vorgegeben.');
    merk(); S.bsb.bl = S.bsb.bl.filter(x => x !== sel); S.bsb.ln = S.bsb.ln.filter(l => l.von !== sel.id && l.nach !== sel.id);
    S.sel = null; speicherFrei();
    return neu('alles', `${sel.id} gel\u00f6scht`);
  }
  const ziffer = /^[1-3]$/.test(ev.key) ? +ev.key - 1 : null;
  if (ev.key !== 'Enter' && ev.key !== ' ' && !(ziffer !== null && S.pend)) return;
  ev.preventDefault();
  const auf = blockBei(k);
  if (S.tool !== 'wahl' && S.tool !== 'weg') {
    // wie die Maus: auf einem belegten Feld nichts setzen, sondern den Block dort waehlen
    const [w, hh] = groesse({t: S.tool}), x0 = Math.max(0, Math.min(BWID - 1 - w, k[0])), y0 = Math.max(0, Math.min(BHOE - 1 - hh, k[1]));
    const da = auf || S.bsb.bl.find(q => { const [qw, qh] = groesse(q); return q.x < x0 + w && x0 < q.x + qw && q.y < y0 + hh && y0 < q.y + qh; });
    if (da) { S.sel = {typ: 'bl', id: da.id}; return neu('editor', `Feld belegt: ${blName(da)}. Zeiger auf ein freies Feld bewegen.`); }
    const b = neuerBlock(S.tool, k[0], k[1]);
    return neu('alles', `${blName(b)} gesetzt`);
  }
  if (S.tool === 'weg') {
    if (!auf) return sage('Kein Block unter dem Zeiger');
    if (auf.fest) return sage('Dieser Block ist vorgegeben.');
    merk(); S.bsb.bl = S.bsb.bl.filter(x => x !== auf); S.bsb.ln = S.bsb.ln.filter(l => l.von !== auf.id && l.nach !== auf.id);
    S.sel = null; speicherFrei();
    return neu('alles', `${auf.id} gel\u00f6scht`);
  }
  if (S.pend) {
    if (!auf) return sage('Kein Block unter dem Zeiger');
    const ein = ports(auf).ein;
    if (!ein.length) return sage(`${auf.id} hat keinen Eingang`);
    if (auf.id === S.pend.b) return sage('Ein Block kann nicht direkt auf sich selbst zur\u00fcckf\u00fchren.');
    let port = ziffer;
    if (port === null) { port = ein.findIndex((_, i) => !S.bsb.ln.some(l => l.nach === auf.id && (l.port || 0) === i)); if (port < 0) port = 0; }
    if (port >= ein.length) return sage(`${auf.id} hat nur ${ein.length} Eing\u00e4nge`);
    const von = S.pend.b;
    verbinde(von, auf.id, port);
    return neu('alles', `${von} mit ${auf.id} verbunden${ein.length > 1 ? `, Eingang ${port + 1}` : ''}`);
  }
  if (!auf) { S.sel = null; return neu('editor', 'Nichts gew\u00e4hlt'); }
  if (!sel || sel.id !== auf.id) {
    S.sel = {typ: 'bl', id: auf.id};
    return neu('editor', `${blName(auf)} gew\u00e4hlt. ${ports(auf).aus ? 'Enter verbindet den Ausgang. ' : ''}Werte unter der Fl\u00e4che.`);
  }
  if (!ports(auf).aus) return sage(`${auf.id} hat keinen Ausgang`);
  S.pend = {b: auf.id};
  return neu('editor', `Verbinden ab ${auf.id}: Zeiger auf den Zielblock, dann Enter. Beim Summierer w\u00e4hlt 1, 2 oder 3 den Eingang.`);
}

const view = $('view');
view.after(ansage);
view.addEventListener('click', ev => {
  if (ev.target.closest('#sv')) {
    if (S.art === 'sch') return klickSch(ev);
    const [fx, fy] = svgPunkt(ev);
    S.kur = [Math.max(0, Math.min(BWID - 2, Math.floor(fx))), Math.max(0, Math.min(bsbHoehe() - 2, Math.floor(fy)))];
    return klickBsb(ev);
  }
  const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.home) { S.view = 'start'; S.auf = null; render(); window.scrollTo({top: 0}); return; }
  if (S.view === 'start') {
    if (b.dataset.modul) {
      P.modul = b.dataset.modul;
      const stufen = AU.AUFGABEN.filter(a => a.modul === P.modul).map(a => a.stufe);
      if (!stufen.includes(P.stufe)) P.stufe = Math.min(...stufen);
      save(); return render();
    }
    if (b.dataset.stufe) { P.stufe = +b.dataset.stufe; save(); return render(); }
    if (b.dataset.auf) return starte(b.dataset.auf);
    if (b.id === 'zufall') { const l = AU.AUFGABEN.filter(a => a.modul === P.modul && a.stufe === P.stufe); return starte(l[Math.floor(Math.random() * l.length)].id); }
    if (b.dataset.frei) return frei(b.dataset.frei);
    return;
  }
  if (b.dataset.wz) { S.tool = b.dataset.wz; S.pend = null; S.hilfe = ''; return render(); }
  if (b.id === 'undo') { zurueck(); speicherFrei(); return render(); }
  if (b.id === 'leeren') { merk(); if (S.art === 'sch') S.sch = leereSch(); else S.bsb = leererBsb(); S.sel = null; speicherFrei(); return render(); }
  if (b.id === 'entf') {
    merk();
    if (S.art === 'sch') S.sch.el.splice(S.sel.i, 1);
    else if (S.sel.typ === 'bl') { S.bsb.bl = S.bsb.bl.filter(x => x.id !== S.sel.id); S.bsb.ln = S.bsb.ln.filter(l => l.von !== S.sel.id && l.nach !== S.sel.id); }
    else S.bsb.ln.splice(S.sel.i, 1);
    S.sel = null; speicherFrei(); return render();
  }
  if (b.dataset.lnweg) { merk(); const l = S.bsb.ln[+b.dataset.lnweg]; S.bsb.ln.splice(+b.dataset.lnweg, 1); speicherFrei(); render(); sage(`Verbindung ${l.von} nach ${l.nach} gel\u00f6scht`); return; }
  if (b.id === 'drehen') { merk(); const e = S.sch.el[S.sel.i]; [e.a, e.b] = [e.b, e.a]; speicherFrei(); return render(); }
  if (b.id === 'spiegeln') { merk(); const x = S.bsb.bl.find(q => q.id === S.sel.id); x.sp = !x.sp; speicherFrei(); return render(); }
  if (b.dataset.ana) { analysieren(b.dataset.ana); S.ansicht = 'alles'; render(); const r = $('res'); if (r) r.scrollIntoView({block: 'nearest'}); return; }
  if (b.dataset.ansicht) { S.ansicht = b.dataset.ansicht; setze($('res'), resHtml()); return; }
  if (b.id === 'pruefen') { document.querySelectorAll('[data-antw]').forEach(i => { S.antw[+i.dataset.antw] = i.value; }); pruefeAntwort(); return render(); }
  if (b.id === 'pruefbau') { pruefeBau(); return render(); }
  if (b.id === 'tipp') { S.tipp = Math.min(2, S.tipp + 1); return render(); }
  if (b.id === 'zeigweg') { S.weg = true; S.geprueft = true; if (!S.auf.bau) { if (!S.richtig) S.richtig = S.auf.fragen.map(() => null); buchen(false); } return render(); }
  if (b.id === 'muster') { merk(); S.musterGeladen = true; if (S.art === 'sch') S.sch = kopie(S.auf.loesung); else S.bsb = kopie(S.auf.loesung); S.sel = null; return render(); }
  if (b.id === 'nochmal') { S.musterGeladen = false; return starte(S.auf.id); }
});
view.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.spur !== undefined) { S.aus[t.dataset.spur] = !t.checked; setze($('res'), resHtml()); return; }
  if (t.dataset.antw !== undefined) { S.antw[+t.dataset.antw] = t.value; return; }
  if (t.dataset.sp) {
    const m = S.art === 'sch' ? S.sch : S.bsb;
    m[t.dataset.sp] = t.value.trim(); S.res = null; speicherFrei(); setze($('res'), ''); return;
  }
  if (t.dataset.p && S.sel) {
    merk();
    if (S.art === 'sch') {
      const e = S.sch.el[S.sel.i], p = t.dataset.p;
      if (p === 'name') { const n = t.value.trim(); if (n && !S.sch.el.some(x => x !== e && x.name === n)) e.name = n; }
      else e[p] = t.value.trim();
    } else {
      const b = S.bsb.bl.find(x => x.id === S.sel.id);
      b[t.dataset.p] = t.value.trim();
      if (t.dataset.p === 'vz') { const n = String(b.vz).length; S.bsb.ln = S.bsb.ln.filter(l => !(l.nach === b.id && (l.port || 0) >= n)); }
    }
    speicherFrei(); render();
  }
});
view.addEventListener('keydown', ev => {
  if (ev.target.id === 'sv' && S.art === 'bsb') return tasteBsb(ev);
  if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.antw !== undefined) { ev.preventDefault(); const b = $('pruefen'); if (b) b.click(); }
});
// Bloecke ziehen
view.addEventListener('pointerdown', ev => {
  if (S.art !== 'bsb' || S.tool !== 'wahl' || S.view !== 'arbeit') return;
  const bg = ev.target.closest && ev.target.closest('[data-b]'); if (!bg || ev.target.dataset.po || ev.target.dataset.pi) return;
  const b = S.bsb.bl.find(x => x.id === bg.dataset.b);
  const [fx, fy] = svgPunkt(ev);
  S.drag = {b, dx: fx - b.x, dy: fy - b.y, x0: b.x, y0: b.y, start: JSON.stringify(S.bsb)};
});
window.addEventListener('pointermove', ev => {
  if (!S.drag) return;
  const [fx, fy] = svgPunkt(ev), b = S.drag.b, [w, hh] = groesse(b);
  const nx = Math.max(0, Math.min(BWID - 1 - w, Math.round((fx - S.drag.dx) * 2) / 2)), ny = Math.max(0, Math.min(BHOE - 1 - hh, Math.round((fy - S.drag.dy) * 2) / 2));
  if (nx !== b.x || ny !== b.y) { b.x = nx; b.y = ny; setze($('ed'), bsbSvg()); }
});
window.addEventListener('pointerup', () => {
  if (!S.drag) return;
  const d = S.drag; S.drag = null;
  if (d.b.x !== d.x0 || d.b.y !== d.y0) { S.undo.push(d.start); S.dragBewegt = true; S.sel = {typ: 'bl', id: d.b.id}; speicherFrei(); nurEditor(); setTimeout(() => { S.dragBewegt = false; }, 0); }
});

render();
math(document.querySelector('.note'));
window.BAUKASTEN = {S, render, starte, frei};
})();
