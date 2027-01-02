// Periodensystem des Lernportals: Tabelle mit Suche und Färben, Element-Fenster mit Schalenmodell und Kästchenschema,
// Seiten «Aufbau und Trends» und «Bindung und Redox» mit drei Rechnern. Die Chemie steht in chemie.js (mit Tests),
// die Zahlen in elemente.json (erzeugt von elemente.py). Adressen: #tabelle, #aufbau, #redox, #e-Fe (Element).
import {
  LI_GEGEN_SHE, ORBITALE, SCHALEN, belegung, schalen, kaestchen, schritte, formelLesen, molmasse, spezLadung,
  zelle, bindung, teilchenHtml, reaktionHtml, zahl, konfigHtml,
} from './chemie.js';
import { letzteUnterschale, wolkeGemerkt, randVon } from './orbital.js';
import { Wolke } from './wolke.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ic = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

const ANSICHTEN = { tabelle: 'Periodensystem', aufbau: 'Aufbau und Trends', redox: 'Bindung und Redox' };
const SPEICHER_FARBE = 'lernen-ps-farbe';
const EINZAHL = { 1: 'Nichtmetall', 2: 'Edelgas', 3: 'Alkalimetall', 4: 'Erdalkalimetall', 5: 'Halbmetall', 6: 'Halogen',
  7: 'Hauptgruppenmetall', 8: 'Übergangsmetall', 9: 'Lanthanoid', 10: 'Actinoid' };
// Drei Farbtöne: Metalle Blau, Halbmetalle Türkis, Nichtmetalle (mit Halogenen und Edelgasen) Orange
const ART = { 1: 'orange', 2: 'orange', 6: 'orange', 5: 'aqua', 3: 'blau', 4: 'blau', 7: 'blau', 8: 'blau', 9: 'blau', 10: 'blau' };
const BLOCK = { s: 'blau', p: 'orange', d: 'aqua', f: '' };
const ZUSTAND = { fest: '', fluessig: 'orange', gas: 'blau' };
const ZUSTAND_TEXT = { fest: 'fest', fluessig: 'flüssig', gas: 'gasförmig' };
// Skala in 12 Stufen (hell: wenig hell, viel dunkel; dunkel umgekehrt). Schrift so gewählt, dass sie überall
// mindestens 4.5:1 erreicht; die Stufe mit zu wenig Kontrast für beide Schriften ist weggelassen.
const RAMPE_HELL = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'];
const RAMPE_DUNKEL = ['#0e3d7e', '#0f4a96', '#1757ac', '#1b64be', '#257de0', '#338ced', '#519ced', '#6aabf1', '#84b9f3', '#9dc8f7', '#b6d5f8', '#cce3fd'];
const rampe = i => `--fh:${RAMPE_HELL[i]};--fd:${RAMPE_DUNKEL[i]};--th:${i >= 7 ? '#FFFFFF' : '#1C201D'};--td:${i >= 4 ? '#0E1316' : '#E8EEF0'}`;
const MODI = {
  art: { titel: 'Art' },
  block: { titel: 'Block' },
  en: { titel: 'Elektronegativität', lang: 'Elektronegativität nach Pauling', wert: e => e.en, text: v => zahl(v, 2), einheit: '' },
  r: { titel: 'Atomradius', lang: 'Atomradius (kovalent) in pm', wert: e => e.r, text: v => String(v), einheit: 'pm' },
  ie: { titel: 'Ionisierungsenergie', lang: '1. Ionisierungsenergie in eV', wert: e => e.ie, text: v => zahl(v, 1), einheit: 'eV' },
  zst: { titel: 'Zustand bei 20 °C' },
};
const SKALA = new Set(['en', 'r', 'ie']);
const TIEF = '₀₁₂₃₄₅₆₇₈₉';
const HOCH = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };

let E = [];          // Elemente nach Ordnungszahl
let SR = [];         // Spannungsreihe
let KAT = [];        // Kategorien in der Reihenfolge der Legende
const nachS = new Map();
const namen = new Map(); // z -> normalisierte Namen für die Suche
let zellen = [];
let farbe = 'art';
let familie = null;
let treffer = null;
let ansicht = null;
const dlg = $('#element');
let offen = null;
let gepusht = false;
let aufbauTab = 'schalen';
let spiel = null;
let dlgWolke = null;
let reise = null;
// Schwache Geräte (wenig Kerne oder Speicher) zeichnen weniger Punkte
const PUNKTE = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2 ? 1500 : 2500;
const UNTERSCHALE_TON = { s: 'blau', p: 'orange', d: 'aqua', f: 'f' };
const REISE_TAKT = 700;

const masseKurz = e => (e.mk ? `[${e.m}]` : zahl(e.m, 2));
const vz = n => (n > 0 ? `+${n}` : zahl(n));
const vzV = x => (x > 0 ? `+${x.toFixed(2)}` : zahl(x, 2));
// Art, Gruppe, Periode und Block; bricht nur zwischen den Angaben um, der Punkt bleibt am Zeilenende
const ortHtml = (e, mitAuch) => [EINZAHL[e.k], e.g && `Gruppe ${e.g}`, `Periode ${e.p}`, `${e.b}-Block`, mitAuch && e.auch && `auch ${e.auch.join(', ')}`]
  .filter(Boolean).map((t, i, a) => `<span class="nb">${escH(t)}${i < a.length - 1 ? ' ·' : ''}</span>`).join(' ');
const kachelHtml = e => `<div class="kachel ton-${ART[e.k]}"><span class="z">${e.z}</span><span class="s">${e.s}</span><span class="m">${masseKurz(e)}</span></div>`;
const titel = a => (a === 'tabelle' ? 'Periodensystem · Lernportal' : `${ANSICHTEN[a]} · Periodensystem`);
const zelleVon = z => zellen[z - 1];

/** «SO4^2-» als Text mit tiefgestellten Ziffern und hochgestellter Ladung (für Auswahllisten ohne HTML) */
function teilchenText(t) {
  const [f, l] = String(t).split('^');
  const ff = f.replace(/([A-Za-z)\]])(\d+)/g, (_, a, d) => a + [...d].map(c => TIEF[c]).join(''));
  return l === undefined ? ff : ff + [...l].map(c => HOCH[c] || c).join('');
}

// ---------- Start ----------

start();

async function start() {
  try {
    const res = await fetch('elemente.json');
    if (!res.ok) throw new Error(String(res.status));
    const d = await res.json();
    E = d.elemente;
    SR = d.spannungsreihe;
    KAT = d.kategorien;
  } catch {
    $('#legende').innerHTML = '<p class="ps-fehler">Die Daten liessen sich nicht laden. Prüfe das Netz und lade die Seite neu.</p>';
    return;
  }
  for (const e of E) {
    nachS.set(e.s, e);
    namen.set(e.z, [norm(e.n), ...(e.auch || []).map(norm)]);
  }
  try {
    const f = localStorage.getItem(SPEICHER_FARBE);
    if (f && MODI[f]) farbe = f;
  } catch { /* ohne Speicher */ }
  tabelleBauen();
  setzeFarbe(farbe);
  seitenFuellen();
  rechnerStarten();
  reiseVorbereiten();
  route(false);
  addEventListener('hashchange', () => route(true));
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('../sw.js').catch(() => { /* ohne Offline weiter */ }));
  }
}

// ---------- Ansichten und Adressen ----------

function zeigeAnsicht(name) {
  const neu = ansicht !== null && name !== ansicht;
  ansicht = name;
  $('#haupt').dataset.ansicht = name;
  for (const k of Object.keys(ANSICHTEN)) $(`#ansicht-${k}`).hidden = k !== name;
  for (const a of $$('[data-tab]')) {
    if (a.dataset.tab === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (!dlg.open) document.title = titel(name);
  if (neu) scrollTo(0, 0);
}

function route(ausVerlauf) {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = /^e-([A-Za-z]{1,2})$/.exec(h);
  if (m && nachS.has(m[1])) {
    if (!ansicht) zeigeAnsicht('tabelle');
    oeffne(nachS.get(m[1]), ausVerlauf);
    return;
  }
  if (dlg.open) dlg.close();
  zeigeAnsicht(Object.hasOwn(ANSICHTEN, h) ? h : 'tabelle');
}

// ---------- Tabelle ----------

function tabelleBauen() {
  const t = [];
  for (const e of E) {
    t.push(`<li style="grid-area:${e.y + 1} / ${e.x + 1}"><button type="button" class="ps-el" data-z="${e.z}" tabindex="${e.z === 1 ? 0 : -1}">`
      + `<span class="z">${e.z}</span> <span class="s">${e.s}</span> <span class="w"></span></button></li>`);
  }
  for (let g = 1; g <= 18; g++) {
    const p = Math.min(...E.filter(e => e.g === g).map(e => e.p));
    t.push(`<li class="ps-gruppe" aria-hidden="true" style="grid-area:${p} / ${g + 1}">${g}</li>`);
  }
  for (let p = 1; p <= 7; p++) t.push(`<li class="ps-periode" aria-hidden="true" style="grid-area:${p + 1} / 1">${p}</li>`);
  t.push('<li class="ps-platz" aria-hidden="true" style="grid-area:7 / 4"><span>57</span><span>bis</span><span>71</span></li>');
  t.push('<li class="ps-platz" aria-hidden="true" style="grid-area:8 / 4"><span>89</span><span>bis</span><span>103</span></li>');
  t.push('<li class="ps-reihe-name" aria-hidden="true" style="grid-area:10 / 2 / 11 / 4">Lanthanoide</li>');
  t.push('<li class="ps-reihe-name" aria-hidden="true" style="grid-area:11 / 2 / 12 / 4">Actinoide</li>');
  t.push('<li class="ps-lupe" id="lupe" aria-hidden="true" data-fliessen data-ansicht="" style="grid-area:2 / 4 / 4 / 14"></li>');
  const ol = $('#ps-tabelle');
  ol.innerHTML = t.join('');
  zellen = $$('.ps-el', ol);
  lupe(null);

  ol.addEventListener('click', ev => {
    const b = ev.target.closest('.ps-el');
    if (!b) return;
    setzeStopp(b);
    location.hash = `#e-${E[b.dataset.z - 1].s}`;
  });
  ol.addEventListener('keydown', ev => {
    const b = ev.target.closest('.ps-el');
    if (!b) return;
    const wege = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    let ziel = null;
    if (wege[ev.key]) ziel = nachbar(E[b.dataset.z - 1], ...wege[ev.key]);
    else if (ev.key === 'Home' || ev.key === 'End') {
      const y = E[b.dataset.z - 1].y;
      const reihe = zellen.filter(c => E[c.dataset.z - 1].y === y);
      ziel = ev.key === 'Home' ? reihe[0] : reihe.at(-1);
    } else return;
    ev.preventDefault();
    if (ziel) {
      setzeStopp(ziel);
      ziel.focus();
      ziel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
  const zeigen = ev => {
    const b = ev.target.closest('.ps-el');
    if (b) lupe(E[b.dataset.z - 1]);
  };
  ol.addEventListener('pointerover', zeigen);
  ol.addEventListener('focusin', zeigen);

  const suche = $('#suche');
  suche.addEventListener('input', () => {
    familie = null;
    treffer = sucheTreffer(suche.value);
    markieren();
    legendeFamilien();
    $('#treffer').textContent = !treffer ? '' : treffer.length ? `${treffer.length} Treffer: ${treffer.slice(0, 3).map(e => e.n).join(', ')}` : 'Kein Element gefunden';
    if (treffer && treffer.length) lupe(treffer[0]);
  });
  suche.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && treffer && treffer.length) {
      ev.preventDefault();
      setzeStopp(zelleVon(treffer[0].z));
      ursprungKnopf = zelleVon(treffer[0].z);
      location.hash = `#e-${treffer[0].s}`;
    }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key !== '/' || dlg.open || ansicht !== 'tabelle' || ev.target.closest('input, select, textarea')) return;
    ev.preventDefault();
    suche.focus();
  });
  document.addEventListener('click', ev => {
    const f = ev.target.closest('[data-farbe]');
    if (f) setzeFarbe(f.dataset.farbe);
    const k = ev.target.closest('[data-familie]');
    if (k) {
      const id = Number(k.dataset.familie);
      familie = familie === id ? null : id;
      if (familie) {
        suche.value = '';
        treffer = null;
        $('#treffer').textContent = '';
      }
      markieren();
      legendeFamilien();
    }
  });
}

/** Nächstes Element in einer Richtung (Lücken und die leere Zeile vor den f-Reihen werden übersprungen) */
function nachbar(e, dx, dy) {
  let x = e.x;
  let y = e.y;
  for (let i = 0; i < 20; i++) {
    x += dx;
    y += dy;
    if (x < 1 || x > 18 || y < 1 || y > 10) return null;
    const n = E.find(o => o.x === x && o.y === y);
    if (n) return zelleVon(n.z);
  }
  return null;
}

function setzeStopp(b) {
  for (const c of zellen) c.tabIndex = -1;
  b.tabIndex = 0;
}

function sucheTreffer(text) {
  const q = norm(text);
  if (!q) return null;
  if (/^\d+$/.test(q)) return E.filter(e => e.z === Number(q));
  const symbol = E.filter(e => e.s.toLowerCase() === q);
  const anfang = E.filter(e => !symbol.includes(e) && namen.get(e.z).some(n => n.startsWith(q)));
  const drin = q.length < 2 ? [] : E.filter(e => !symbol.includes(e) && !anfang.includes(e) && namen.get(e.z).some(n => n.includes(q)));
  return [...symbol, ...anfang, ...drin];
}

function markieren() {
  const wahl = treffer ? new Set(treffer.map(e => e.z)) : familie ? new Set(E.filter(e => e.k === familie).map(e => e.z)) : null;
  for (const b of zellen) {
    const z = Number(b.dataset.z);
    b.classList.toggle('treffer', Boolean(wahl) && wahl.has(z));
    b.classList.toggle('gedimmt', Boolean(wahl) && !wahl.has(z));
  }
}

function stufe(v, m) {
  return Math.min(11, Math.max(0, Math.floor(((v - m.min) / (m.max - m.min)) * 12)));
}

function setzeFarbe(f) {
  if (!MODI[f]) return;
  farbe = f;
  if (f !== 'art') familie = null;
  try { localStorage.setItem(SPEICHER_FARBE, f); } catch { /* ohne Speicher */ }
  for (const c of $$('.ps-faerben [data-farbe]')) c.setAttribute('aria-pressed', String(c.dataset.farbe === f));
  const m = MODI[f];
  if (SKALA.has(f) && m.min === undefined) {
    const werte = E.map(m.wert).filter(v => v != null);
    m.min = Math.min(...werte);
    m.max = Math.max(...werte);
  }
  for (const b of zellen) {
    const e = E[b.dataset.z - 1];
    b.className = 'ps-el';
    b.removeAttribute('style');
    let wert = masseKurz(e);
    let zusatz;
    if (f === 'art') {
      b.classList.add(`ton-${ART[e.k]}`);
      zusatz = EINZAHL[e.k];
    } else if (f === 'block') {
      if (BLOCK[e.b]) b.classList.add(`ton-${BLOCK[e.b]}`);
      zusatz = `${e.b}-Block`;
    } else if (f === 'zst') {
      if (!e.zst) b.classList.add('ohne');
      else if (ZUSTAND[e.zst]) b.classList.add(`ton-${ZUSTAND[e.zst]}`);
      zusatz = e.zst ? `bei 20 °C ${ZUSTAND_TEXT[e.zst]}` : 'Zustand unbekannt';
    } else {
      const v = m.wert(e);
      if (v == null) {
        b.classList.add('ohne');
        wert = '';
        zusatz = `${m.titel} unbekannt`;
      } else {
        b.classList.add('skala');
        b.style.cssText = rampe(stufe(v, m));
        wert = m.text(v);
        zusatz = m.einheit ? `${m.titel} in ${m.einheit}` : m.titel;
      }
    }
    $('.w', b).textContent = wert;
    // Der Name beginnt mit dem sichtbaren Text (Ordnungszahl, Symbol, Wert), damit Sprachsteuerung das Feld findet
    b.setAttribute('aria-label', `${[e.z, e.s, wert].filter(Boolean).join(' ')}, ${e.n}, ${zusatz}`);
  }
  markieren();
  legende();
}

function legende() {
  const feld = (ton, text) => `<span class="lg"><span class="feld${ton ? ` ${ton}` : ''}" aria-hidden="true"></span>${text}</span>`;
  const m = MODI[farbe];
  let html;
  if (farbe === 'art') {
    html = feld('ton-blau', 'Metalle') + feld('ton-aqua', 'Halbmetalle') + feld('ton-orange', 'Nichtmetalle')
      + '<p class="familien-titel">Familie hervorheben</p><div class="familien" role="group" aria-label="Familie hervorheben" data-gleiten></div>';
  } else if (farbe === 'block') {
    html = feld('ton-blau', 's-Block') + feld('ton-orange', 'p-Block') + feld('ton-aqua', 'd-Block') + feld('', 'f-Block');
  } else if (farbe === 'zst') {
    html = feld('', 'fest') + feld('ton-orange', 'flüssig') + feld('ton-blau', 'gasförmig') + feld('ohne', 'unbekannt');
  } else {
    const stufen = Array.from({ length: 12 }, (_, i) => `<i style="${rampe(i)}"></i>`).join('');
    html = `<span class="lg">${m.lang}</span><span class="rampe"><span class="zahl">${m.text(m.min)}</span>`
      + `<span aria-hidden="true">${stufen}</span><span class="zahl">${m.text(m.max)}</span></span>${feld('ohne', 'kein Wert')}`;
  }
  abgleich($('#legende'), html);
  legendeFamilien();
}

function legendeFamilien() {
  const box = $('#legende .familien');
  if (!box) return;
  abgleich(box, KAT.map(k => `<button type="button" class="chip" data-familie="${k.id}" aria-pressed="${familie === k.id}">${escH(k.name)}</button>`).join(''));
}

function lupe(e) {
  const el = $('#lupe');
  if (!el || (e && el.dataset.ansicht === e.s)) return;
  el.dataset.ansicht = e ? e.s : '';
  if (!e) {
    el.innerHTML = '<p class="hinweis">Zeige auf ein Element, um es hier gross zu sehen. Ein Klick öffnet den Steckbrief.</p>';
    return;
  }
  const werte = [
    e.en != null && `EN <span class="zahl">${e.en.toFixed(2)}</span>`,
    e.r != null && `Radius <span class="zahl">${e.r}</span> pm`,
    e.ie != null && `1. IE <span class="zahl">${zahl(e.ie)}</span> eV`,
  ].filter(Boolean).join(' · ');
  el.innerHTML = `${kachelHtml(e)}<div class="lupe-text"><b>${escH(e.n)}</b><span>${ortHtml(e)}</span><span>${werte}</span><span>${konfigHtml(e.conf)}</span></div>`;
}

// ---------- Element-Fenster ----------

dlg.addEventListener('close', () => {
  anhalten();
  dlgWolke?.stoppen();
  const war = offen;
  offen = null;
  if (/^#e-/.test(location.hash)) {
    if (gepusht) history.back();
    else history.replaceState(null, '', ansicht === 'tabelle' ? location.pathname + location.search : `#${ansicht}`);
  }
  document.title = titel(ansicht);
  if (war && ansicht === 'tabelle') {
    const b = zelleVon(war.z);
    setzeStopp(b);
    b.focus({ preventScroll: true });
  }
});
dlg.addEventListener('click', ev => {
  if (ev.target === dlg) {
    dlg.close();
    return;
  }
  const t = ev.target.closest('button, [role=tab]');
  if (!t) return;
  if (t.hasAttribute('data-zu')) dlg.close();
  else if (t.dataset.nach) wechsle(Number(t.dataset.nach));
  else if (t.getAttribute('role') === 'tab') tabWahl(t.id.slice(4), false);
  else if (t.dataset.spiel) steuern(t.dataset.spiel);
  else if (t.hasAttribute('data-nochmal')) nochmal();
});
dlg.addEventListener('keydown', ev => {
  const tabs = ev.target.closest('[role=tablist]');
  if (tabs && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'Home' || ev.key === 'End')) {
    ev.preventDefault();
    const name = ev.key === 'Home' ? 'schalen' : ev.key === 'End' ? 'orbitale' : aufbauTab === 'schalen' ? 'orbitale' : 'schalen';
    tabWahl(name, true);
    return;
  }
  if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !ev.target.closest('input, select, textarea, [role=tablist]')) {
    ev.preventDefault();
    wechsle(ev.key === 'ArrowLeft' ? -1 : 1);
  }
});
dlg.addEventListener('input', ev => {
  if (ev.target.id === 'd-regler' && spiel) {
    anhalten();
    spiel.i = Number(ev.target.value);
    spielZeigen();
  }
});

// Der Steckbrief wächst aus dem Feld, das ihn öffnet (bewegung.js); nach einer Suche aus dem gefundenen Feld
let ursprungKnopf = null;
function oeffne(e, neuImVerlauf) {
  if (!dlg.open) gepusht = neuImVerlauf;
  reisePause();
  zeigeElement(e);
  if (!dlg.open) {
    dlg.showModal();
    if (ursprungKnopf) window.ViaBewegung?.ursprung(dlg, ursprungKnopf);
  }
  ursprungKnopf = null;
}

function zeigeElement(e) {
  anhalten();
  offen = e;
  dlg.dataset.ansicht = e.s; // neues Element im offenen Fenster: Der Rahmen bleibt, der Inhalt blendet auf
  dlg.innerHTML = dialogHtml(e);
  document.title = `${e.n} · Periodensystem`;
  dlgWolke?.weg();
  dlgWolke = new Wolke($('#d-wolke canvas', dlg));
  spielStart(e);
  tabWahl(aufbauTab, false);
}

function wechsle(d) {
  if (!offen) return;
  const n = E[offen.z - 1 + d];
  if (!n) return;
  history.replaceState(null, '', `#e-${n.s}`);
  zeigeElement(n);
  const knopf = $(`[data-nach="${d}"]`, dlg) || $(`[data-nach="${-d}"]`, dlg) || $('[data-zu]', dlg);
  knopf.focus();
  lupe(n);
}

function dialogHtml(e) {
  const vor = E[e.z - 2];
  const nach = E[e.z];
  const tab = (id, text) => `<button type="button" role="tab" id="d-t-${id}" aria-controls="d-p-${id}" aria-selected="${aufbauTab === id}" tabindex="${aufbauTab === id ? 0 : -1}">${text}</button>`;
  const bat = e.bat ? `<section aria-labelledby="d-h-bat"><h3 id="d-h-bat">In Batterien</h3><p>${escH(e.bat.text)}</p>${e.bat.werte.length
    ? `<dl class="fakten">${e.bat.werte.map(([k, v]) => `<div><dt>${escH(k)}</dt><dd>${escH(v)}</dd></div>`).join('')}</dl>` : ''}</section>` : '';
  const anw = e.anw ? `<section aria-labelledby="d-h-anw"><h3 id="d-h-anw">Anwendungen</h3><p>${escH(e.anw)}</p></section>` : '';
  const selten = e.z >= 100 ? '<p class="d-hinweis">Ab Ordnungszahl 100 sind viele Werte unbekannt oder nur berechnet.</p>' : '';
  return `<header class="d-kopf">${kachelHtml(e)}<div class="d-titel"><h2 id="d-titel">${escH(e.n)}</h2><p>${ortHtml(e, true)}</p></div>`
    + `<button type="button" class="d-zu" data-zu aria-label="Schliessen" title="Schliessen (Esc)" autofocus>${ic('x')}</button></header>`
    + '<div class="d-inhalt"><section class="d-aufbau" aria-labelledby="d-h-aufbau"><h3 id="d-h-aufbau">Aufbau der Hülle</h3>'
    + `<div class="segment" role="tablist" aria-label="Darstellung" data-gleiten>${tab('schalen', 'Schalen')}${tab('orbitale', 'Orbitale')}</div>`
    + `<div role="tabpanel" id="d-p-schalen" aria-labelledby="d-t-schalen">${schalenHtml(e)}</div>`
    + '<div role="tabpanel" id="d-p-orbitale" aria-labelledby="d-t-orbitale" hidden><div class="orb-ansicht">'
    + `<figure class="wolke-box">${wolkeHtml('d-wolke')}</figure>`
    + '<div class="orb-rahmen"><div class="energie" aria-hidden="true"><span>Energie</span></div><div class="orbitale" id="d-orbitale" role="img"></div></div></div>'
    + '<div class="spieler">'
    + `<button type="button" class="rk" data-spiel="anfang" aria-label="Zum Anfang" title="Zum Anfang">${ic('skip-back')}</button>`
    + `<button type="button" class="rk" data-spiel="zurueck" aria-label="Ein Elektron zurück" title="Ein Elektron zurück">${ic('chevron-left')}</button>`
    + `<button type="button" class="rk haupt" data-spiel="los" aria-label="Abspielen" title="Abspielen">${ic('play')}</button>`
    + `<button type="button" class="rk" data-spiel="weiter" aria-label="Ein Elektron weiter" title="Ein Elektron weiter">${ic('chevron-right')}</button>`
    + `<button type="button" class="rk" data-spiel="ende" aria-label="Zum Ende" title="Zum Ende">${ic('skip-forward')}</button>`
    + '<input type="range" id="d-regler" min="0" step="1" aria-label="Schritt"><span class="schritt-zahl" id="d-zahl"></span></div>'
    + '<p class="schritt-text" id="d-schritt" aria-live="polite"></p></div></section>'
    + `<div class="d-text"><section aria-labelledby="d-h-steck"><h3 id="d-h-steck">Steckbrief</h3><dl class="fakten">${steckbrief(e)}</dl>${selten}</section>${bat}${anw}</div></div>`
    + `<footer class="d-fuss">${vor ? `<button type="button" class="knopf zweit" data-nach="-1">${ic('chevron-left')}<span><span class="sr-only">Vorheriges Element: </span>${escH(vor.n)}</span></button>` : '<span></span>'}`
    + `${nach ? `<button type="button" class="knopf zweit weiter" data-nach="1"><span><span class="sr-only">Nächstes Element: </span>${escH(nach.n)}</span>${ic('chevron-right')}</button>` : '<span></span>'}</footer>`;
}

function steckbrief(e) {
  const sch = schalen(belegung(e.conf));
  const aussen = sch.at(-1);
  const z = (x, einheit) => `<span class="zahl">${x}</span>${einheit ? ` ${einheit}` : ''}`;
  const schmelzen = e.sub
    ? [e.sdp != null && ['Sublimiert bei', `${z(zahl(e.sdp), '°C')} <span class="leise">(wird ohne zu schmelzen gasförmig)</span>`]]
    : [e.smp != null && ['Schmelzpunkt', z(zahl(e.smp), '°C')], e.sdp != null && ['Siedepunkt', z(zahl(e.sdp), '°C')]];
  const ox = [
    e.ox.map(n => `<span class="ox-haupt">${vz(n)}</span>`).join(', '),
    e.oxw.length ? `<span class="leise">${e.ox.length ? 'selten ' : 'nur selten: '}${e.oxw.map(vz).join(', ')}</span>` : '',
  ].filter(Boolean).join(', ');
  const zeilen = [
    ['Ordnungszahl', z(e.z)],
    ['Molare Masse', e.mk ? `${z(`[${e.m}]`)} <span class="leise">Massenzahl des langlebigsten Isotops</span>` : z(e.m, 'g/mol')],
    ['Kern', `${e.z} Protonen, ${e.nn} Neutronen <span class="leise nb">(${e.s}-${e.z + e.nn})</span>`],
    ['Elektronen', konfigHtml(e.conf)],
    ['Schalen', sch.map((c, i) => `${SCHALEN[i]} ${c}`).join(' · ')],
    ['Äusserste Schale', `${SCHALEN[sch.length - 1]} mit ${aussen} Elektron${aussen === 1 ? '' : 'en'}`],
    e.en != null && ['Elektronegativität', z(e.en.toFixed(2))],
    ox && ['Oxidationszahlen', ox],
    e.r != null && ['Atomradius', `${z(e.r, 'pm')} <span class="leise">(kovalent)</span>`],
    e.ie != null && ['1. Ionisierungsenergie', z(zahl(e.ie), 'eV')],
    e.d != null && ['Dichte', e.zst === 'gas' ? z(zahl(e.d), 'g/l') : z(zahl(e.d), 'g/cm³')],
    ...schmelzen,
    e.zst && ['Bei 20 °C', ZUSTAND_TEXT[e.zst]],
    e.rad && ['Radioaktiv', 'ja, kein stabiles Isotop'],
  ].filter(Boolean);
  return zeilen.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}

function tabWahl(name, fokus) {
  aufbauTab = name;
  for (const t of $$('[role=tab]', dlg)) {
    const an = t.id === `d-t-${name}`;
    t.setAttribute('aria-selected', String(an));
    t.tabIndex = an ? 0 : -1;
    if (an && fokus) t.focus();
  }
  const s = $('#d-p-schalen', dlg);
  const o = $('#d-p-orbitale', dlg);
  if (s) s.hidden = name !== 'schalen';
  if (o) o.hidden = name !== 'orbitale';
  if (name !== 'orbitale') {
    anhalten();
    dlgWolke?.stoppen();
  } else {
    dlgWolke?.groesse();
    dlgWolke?.starten();
  }
}

// ---------- Schalenmodell ----------

function schalenHtml(e) {
  const bel = belegung(e.conf);
  const sch = schalen(bel);
  const notiz = e.z >= 19
    ? 'Die Elektronen erscheinen in der Reihenfolge, in der sich die Hülle füllt: Eine äussere s-Unterschale kommt oft vor einer inneren d- oder f-Unterschale. Die äusserste Schale ist farbig.'
    : 'Die Elektronen erscheinen der Reihe nach, Schale für Schale. Die äusserste Schale ist farbig.';
  return `<div id="d-atom">${atomSvg(e, bel, sch)}</div><div class="schalen-zeile">${sch.map((c, i) => `<span class="pille">${SCHALEN[i]} <span class="zahl">${c}</span></span>`).join('')}</div>`
    + `<p class="notiz">${notiz}</p>${ruhig.matches ? '' : `<div class="knopfreihe"><button type="button" class="knopf zweit klein" data-nochmal>${ic('rotate-ccw')}Nochmal abspielen</button></div>`}`;
}

function atomSvg(e, bel, sch) {
  const n = sch.length;
  const r0 = n <= 2 ? 62 : 46;
  const schritt = n > 1 ? Math.min(34, (150 - r0) / (n - 1)) : 0;
  const takt = Math.min(60, 800 / e.z);
  const zaehler = Array(n).fill(0);
  const el = [];
  for (const [o, c] of bel) {
    const k = Number(o[0]) - 1;
    for (let j = 0; j < c; j++) el.push({ k, j: zaehler[k]++ });
  }
  let bahnen = '';
  let gruppen = '';
  for (let k = 0; k < n; k++) {
    const r = r0 + k * schritt;
    bahnen += `<circle class="bahn" cx="160" cy="160" r="${r.toFixed(2)}"/>`;
    let punkte = '';
    el.forEach((p, i) => {
      if (p.k !== k) return;
      const w = (2 * Math.PI * p.j) / sch[k] - Math.PI / 2;
      punkte += `<circle class="e${k === n - 1 ? ' aussen' : ''}" cx="${(160 + r * Math.cos(w)).toFixed(2)}" cy="${(160 + r * Math.sin(w)).toFixed(2)}" r="4.5" style="--i:${i}"/>`;
    });
    gruppen += `<g class="schale${k % 2 ? ' rueck' : ''}">${punkte}</g>`;
  }
  const label = `Schalenmodell von ${e.n}: Kern mit ${e.z} Protonen und ${e.nn} Neutronen, Elektronen ${sch.map((c, i) => `${SCHALEN[i]} ${c}`).join(', ')}`;
  return `<svg class="atom" viewBox="0 0 320 320" role="img" aria-label="${escH(label)}" style="--takt:${takt.toFixed(1)}ms">${bahnen}${gruppen}`
    + `<circle class="kern" cx="160" cy="160" r="30"/><text x="160" y="157">${e.z} p⁺</text><text x="160" y="173">${e.nn} n</text></svg>`;
}

function nochmal() {
  if (!offen) return;
  const bel = belegung(offen.conf);
  $('#d-atom', dlg).innerHTML = atomSvg(offen, bel, schalen(bel));
}

// ---------- Kästchenschema Schritt für Schritt ----------

function spielStart(e) {
  const st = schritte(e.conf);
  const alle = ORBITALE.filter(o => st.some(s => s.belegung.some(([x]) => x === o)));
  spiel = { e, st, alle, i: st.length, timer: null, takt: e.z <= 10 ? 500 : Math.max(80, 9000 / st.length) };
  const regler = $('#d-regler', dlg);
  regler.max = String(st.length);
  spielZeigen();
}

function pfeile(v, neu) {
  if (!v) return '';
  const auf = `<span${neu === 1 ? ' class="neu"' : ''}>↑</span>`;
  return v === 1 ? auf : `${auf}<span${neu === 2 ? ' class="neu"' : ''}>↓</span>`;
}

function spielZeigen() {
  if (!spiel || !dlg.open && !offen) return;
  const { st, alle, i } = spiel;
  const s = i > 0 ? st[i - 1] : null;
  const bel = new Map(s ? s.belegung : []);
  const vorher = new Map(i > 1 ? st[i - 2].belegung : []);
  const ausnahme = s && s.regel === 'ausnahme';
  const zeilen = alle.map(o => {
    const c = bel.get(o) || 0;
    const k = kaestchen(o, c);
    let neuBox = -1;
    if (s && s.orbital === o) {
      const alt = kaestchen(o, c - 1);
      neuBox = k.findIndex((v, j) => v !== alt[j]);
    }
    const anders = ausnahme && c !== (vorher.get(o) || 0);
    const klasse = `orb${s && (s.orbital === o || anders) ? ' jetzt' : ''}${anders ? ' anders' : ''}`;
    return `<div class="${klasse}"><span class="o-name">${o}</span><span class="boxen">${k.map((v, j) => `<span class="k">${pfeile(v, j === neuBox ? v : 0)}</span>`).join('')}</span></div>`;
  });
  const box = $('#d-orbitale', dlg);
  if (!box) return;
  box.innerHTML = zeilen.join('');
  box.setAttribute('aria-label', `Kästchenschema nach Schritt ${i}: ${s ? s.belegung.map(([o, c]) => `${o}${c}`).join(' ') : 'leer'}`);
  $('#d-regler', dlg).value = String(i);
  $('#d-zahl', dlg).textContent = `Schritt ${i} von ${st.length}`;
  $('#d-schritt', dlg).innerHTML = schrittText();
  wolkeZeigen(dlgWolke, $('#d-wolke', dlg), letzteUnterschale(st, i));
  const los = $('[data-spiel="los"]', dlg);
  los.innerHTML = ic(spiel.timer ? 'pause' : 'play');
  los.setAttribute('aria-label', spiel.timer ? 'Anhalten' : 'Abspielen');
  los.title = spiel.timer ? 'Anhalten' : 'Abspielen';
  $('[data-spiel="anfang"]', dlg).disabled = i === 0;
  $('[data-spiel="zurueck"]', dlg).disabled = i === 0;
  $('[data-spiel="weiter"]', dlg).disabled = i === st.length;
  $('[data-spiel="ende"]', dlg).disabled = i === st.length;
}

function schrittText() {
  const { st, i, e } = spiel;
  if (i === 0) return 'Leer. Mit «Abspielen» oder «Weiter» füllt sich die Hülle Elektron für Elektron.';
  const s = st[i - 1];
  if (s.regel === 'ausnahme') return ausnahmeText(e, st);
  const vor = i > 1 ? st[i - 2] : null;
  const voll = s.regel === 'aufbau' && vor && vor.orbital !== s.orbital ? `${vor.orbital} ist voll. ` : '';
  const regel = {
    aufbau: `Elektron ${s.nr} kommt in ${s.orbital}: die freie Unterschale mit der tiefsten Energie (Aufbauprinzip).`,
    hund: `Elektron ${s.nr} kommt in ein leeres Kästchen von ${s.orbital}, mit gleichem Spin (Hundsche Regel).`,
    pauli: `Elektron ${s.nr} kommt zu einem einzelnen Elektron in ${s.orbital}, mit Gegenspin (Pauli-Prinzip).`,
  }[s.regel];
  const fertig = i === st.length ? ` Fertig: ${konfigHtml(e.conf)}.` : '';
  return voll + regel + fertig;
}

function ausnahmeText(e, st) {
  const ist = new Map(st.at(-1).belegung);
  const regel = new Map(st.at(-2).belegung);
  const von = [];
  const nach = [];
  let n = 0;
  for (const o of ORBITALE) {
    const d = (ist.get(o) || 0) - (regel.get(o) || 0);
    if (d < 0) von.push(o);
    if (d > 0) {
      nach.push(o);
      n += d;
    }
  }
  const dVoll = [...ist].some(([o, c]) => o[1] === 'd' && (c === 5 || c === 10) && (regel.get(o) || 0) !== c);
  const wer = n === 1 ? 'ein Elektron' : `${n} Elektronen`;
  return `Gemessen ist ${konfigHtml(e.conf)}: Gegenüber der Faustregel wechselt ${wer} von ${von.join(' und ')} nach ${nach.join(' und ')}. `
    + (dVoll ? 'Eine halb oder ganz gefüllte d-Unterschale ist etwas stabiler.' : 'Die Unterschalen haben hier fast gleich viel Energie.');
}

function steuern(was) {
  if (!spiel) return;
  if (was === 'los') {
    if (spiel.timer) anhalten();
    else abspielen();
    return;
  }
  anhalten();
  const n = spiel.st.length;
  spiel.i = { anfang: 0, zurueck: Math.max(0, spiel.i - 1), weiter: Math.min(n, spiel.i + 1), ende: n }[was];
  spielZeigen();
}

function abspielen() {
  if (spiel.i >= spiel.st.length) spiel.i = 0;
  $('#d-schritt', dlg).setAttribute('aria-live', 'off');
  spiel.timer = setInterval(() => {
    if (!spiel || spiel.i >= spiel.st.length) {
      anhalten();
      return;
    }
    spiel.i++;
    spielZeigen();
    if (spiel.i >= spiel.st.length) anhalten();
  }, spiel.takt);
  spielZeigen();
}

function anhalten() {
  if (!spiel || !spiel.timer) return;
  clearInterval(spiel.timer);
  spiel.timer = null;
  const t = $('#d-schritt', dlg);
  if (t) t.setAttribute('aria-live', 'polite');
  if ($('#d-orbitale', dlg)) spielZeigen();
}

// ---------- Orbitalwolke (Auftrag 97) ----------

/** Canvas mit Angaben daneben: Unterschale, Füllung, Radius auf einer Skala 0 bis 500 pm */
function wolkeHtml(id) {
  return `<div class="wolke" id="${id}"><canvas class="wolke-bild" role="img" aria-label="Punktwolke"></canvas>`
    + '<div class="wolke-angaben" aria-live="off"></div></div>';
}

function wolkeZeigen(w, box, u) {
  if (!w || !box) return;
  const cv = $('canvas', box);
  const an = $('.wolke-angaben', box);
  if (!u) {
    w.leeren();
    cv.dataset.ton = '';
    cv.setAttribute('aria-label', 'Noch kein Elektron, keine Wolke');
    abgleich(an, '<p class="w-schale">Noch kein Elektron</p>');
    return;
  }
  const art = u.orbital[1];
  const punkte = wolkeGemerkt(u, PUNKTE);
  cv.dataset.ton = UNTERSCHALE_TON[art];
  cv.dataset.orbital = `${u.orbital}${u.c}`;
  w.setze(punkte, randVon(punkte));
  const r = Math.round(u.radius);
  const e = u.c === 1 ? 'Elektron' : 'Elektronen';
  cv.setAttribute('aria-label', `Punktwolke der Unterschale ${u.orbital} mit ${u.c} ${e}, wahrscheinlichster Radius ${r} pm (Modell)`);
  abgleich(an, `<p class="w-schale">${konfigHtml(`${u.orbital}${u.c}`)}</p>`
    + `<p class="w-fuell">${art}-Unterschale: <span class="zahl">${u.c}</span> von <span class="zahl">${u.platz}</span> ${u.platz === 1 ? 'Elektron' : 'Elektronen'}</p>`
    + `<p class="w-radius" title="Modellwert, keine Messung">Radius: <span class="zahl">${r}</span> pm <span class="leise">(Modell, keine Messung)</span></p>`
    + `<div class="w-skala" aria-hidden="true"><span class="w-bahn"><i style="--pos:${Math.min(100, r / 5).toFixed(1)}%"></i></span><span class="w-marken"><span>0</span><span>500 pm</span></span></div>`);
}

// ---------- Reise durch die Elemente (Auftrag 97) ----------

function reiseVorbereiten() {
  const knopf = $('[data-reise]');
  knopf.addEventListener('click', () => (reise ? reiseEnde() : reiseStart()));
  const box = $('#reise');
  box.addEventListener('click', ev => {
    const t = ev.target.closest('[data-r]');
    if (!t) return;
    const was = t.dataset.r;
    if (was === 'zu') reiseEnde();
    else if (was === 'los') reise.timer ? reisePause() : reiseLos();
    else {
      reisePause();
      reiseGehe(reise.i + (was === 'weiter' ? 1 : -1));
    }
  });
  box.addEventListener('input', ev => {
    if (ev.target.id !== 'r-regler' || !reise) return;
    reisePause();
    reiseGehe(Number(ev.target.value));
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && reise && !dlg.open) {
      ev.preventDefault();
      reiseEnde();
    }
  });
}

function reiseStart() {
  if (ansicht !== 'tabelle') location.hash = '#tabelle';
  const box = $('#reise');
  box.innerHTML = '<h2 class="sr-only" id="reise-titel">Reise durch die Elemente</h2>'
    + '<div class="r-inhalt"><div class="r-links"><div class="r-kopf" id="r-kopf"></div>'
    + '<div class="spieler r-spieler">'
    + `<button type="button" class="rk" data-r="zurueck" aria-label="Ein Element zurück" title="Ein Element zurück">${ic('chevron-left')}</button>`
    + `<button type="button" class="rk haupt" data-r="los" aria-label="Anhalten" title="Anhalten">${ic('pause')}</button>`
    + `<button type="button" class="rk" data-r="weiter" aria-label="Ein Element weiter" title="Ein Element weiter">${ic('chevron-right')}</button>`
    + `<input type="range" id="r-regler" min="1" max="${E.length + 1}" step="1" aria-label="Element">`
    + '<span class="schritt-zahl" id="r-zahl"></span>'
    + `<button type="button" class="rk" data-r="zu" aria-label="Reise beenden" title="Reise beenden (Esc)">${ic('x')}</button></div></div>`
    + `<div class="r-mitte">${wolkeHtml('r-wolke')}<div class="r-bloecke" id="r-bloecke" hidden></div></div></div>`;
  box.hidden = false;
  reise = { i: 1, timer: null, wolke: new Wolke($('#r-wolke canvas', box)) };
  $('#ps-tabelle').classList.add('auf-reise');
  const knopf = $('[data-reise]');
  knopf.setAttribute('aria-expanded', 'true');
  knopf.innerHTML = `${ic('x')}Reise beenden`;
  reiseGehe(1);
  // Bei reduzierter Bewegung läuft nichts von selbst: Schritt für Schritt mit «Weiter»
  if (!ruhig.matches) reiseLos();
  else reiseKnopf();
  $('[data-r="weiter"]', box).focus({ preventScroll: true });
  // Karte und Tabelle zusammen ins Bild: die Karte oben unter dem Kopf
  const kopf = $('.kopf')?.getBoundingClientRect().bottom ?? 0;
  scrollTo({ top: scrollY + box.getBoundingClientRect().top - kopf - 8, behavior: ruhig.matches ? 'auto' : 'smooth' });
}

function reiseEnde() {
  if (!reise) return;
  reisePause();
  reise.wolke.weg();
  const z = reise.i <= E.length ? reise.i : null;
  reise = null;
  for (const c of zellen) c.classList.remove('reise-jetzt');
  $('#ps-tabelle').classList.remove('auf-reise');
  const box = $('#reise');
  box.hidden = true;
  box.innerHTML = '';
  const knopf = $('[data-reise]');
  knopf.setAttribute('aria-expanded', 'false');
  knopf.innerHTML = `${ic('play')}Reise`;
  knopf.focus({ preventScroll: true });
  if (z) setzeStopp(zelleVon(z));
}

function reiseLos() {
  if (!reise) return;
  if (reise.i > E.length) reiseGehe(1);
  $('#r-kopf').setAttribute('aria-live', 'off');
  reise.timer = setInterval(() => {
    if (!reise) return;
    reiseGehe(reise.i + 1);
    if (reise.i > E.length) reisePause();
  }, REISE_TAKT);
  reiseKnopf();
}

function reisePause() {
  if (!reise || !reise.timer) return;
  clearInterval(reise.timer);
  reise.timer = null;
  $('#r-kopf')?.setAttribute('aria-live', 'polite');
  reiseKnopf();
}

function reiseKnopf() {
  const los = $('[data-r="los"]');
  if (!los) return;
  const t = reise.timer ? 'Anhalten' : 'Abspielen';
  los.innerHTML = ic(reise.timer ? 'pause' : 'play');
  los.setAttribute('aria-label', t);
  los.title = t;
  $('[data-r="zurueck"]').disabled = reise.i <= 1;
  $('[data-r="weiter"]').disabled = reise.i > E.length;
}

function reiseGehe(i) {
  if (!reise) return;
  reise.i = Math.max(1, Math.min(E.length + 1, i));
  const box = $('#reise');
  for (const c of zellen) c.classList.remove('reise-jetzt');
  const ende = reise.i > E.length;
  $('#r-wolke', box).hidden = ende;
  $('#r-bloecke', box).hidden = !ende;
  $('#r-regler', box).value = String(reise.i);
  $('#r-regler', box).setAttribute('aria-valuetext', ende ? 'Blöcke' : `${E[reise.i - 1].n}, ${reise.i} von ${E.length}`);
  $('#r-zahl', box).textContent = ende ? 'Blöcke' : `${reise.i} von ${E.length}`;
  if (ende) {
    reise.wolke.leeren();
    abgleich($('#r-kopf', box), '<div class="r-titel"><b>Blöcke</b><span>So viele Elektronen fasst jede Unterschale</span></div>');
    abgleich($('#r-bloecke', box), Object.entries({ s: 2, p: 6, d: 10, f: 14 }).map(([b, n]) =>
      `<span class="r-block ton-${UNTERSCHALE_TON[b]}"><span class="feld" aria-hidden="true"></span>${b} = <span class="zahl">${n}</span></span>`).join(''));
  } else {
    const e = E[reise.i - 1];
    const st = schritte(e.conf);
    const u = letzteUnterschale(st, st.length);
    abgleich($('#r-kopf', box), `${kachelHtml(e)}<div class="r-titel"><b>${escH(e.n)}</b><span>Ordnungszahl <span class="zahl">${e.z}</span> · ${konfigHtml(e.conf)}</span></div>`);
    wolkeZeigen(reise.wolke, $('#r-wolke', box), u);
    const c = zelleVon(e.z);
    c.classList.add('reise-jetzt');
    sichtbarImRahmen(c);
  }
  reiseKnopf();
}

/** Zelle im waagrecht rollenden Rahmen der Tabelle zeigen, ohne die Seite senkrecht zu bewegen */
function sichtbarImRahmen(c) {
  const r = $('#rahmen');
  const a = r.getBoundingClientRect();
  const b = c.getBoundingClientRect();
  if (b.left >= a.left && b.right <= a.right) return;
  r.scrollTo({ left: r.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: ruhig.matches ? 'auto' : 'smooth' });
}

// ---------- Seiten Aufbau und Redox ----------

function seitenFuellen() {
  $('#reihe').innerHTML = ORBITALE.map(o => `<span class="pille">${o}</span>`).join('<span class="pfeil" aria-hidden="true">→</span>');
  $('#elemente-liste').innerHTML = E.map(e => `<option value="${e.s}">${escH(e.n)}</option>`).join('');
  const seite = l => l.map(([c, sp]) => `${c === 1 ? '' : `${c} `}${teilchenHtml(sp)}`).join(' + ');
  $('#spannungsreihe').innerHTML = '<caption class="sr-only">Standardpotentiale bei 25 °C gegen die Standard-Wasserstoffelektrode</caption>'
    + '<thead><tr><th scope="col">Halbzelle</th><th scope="col">Reaktion</th><th scope="col" class="zahl">E⁰ in V</th></tr></thead><tbody>'
    + SR.map(h => `<tr><td>${escH(h.name)}${h.bed ? `<br><span class="leise">${escH(h.bed)}</span>` : ''}</td>`
      + `<td>${seite(h.ox)} + ${h.z === 1 ? '' : `${h.z} `}e<sup>−</sup> ⇌ ${seite(h.red)}</td><td class="zahl">${vzV(h.e)}</td></tr>`).join('')
    + '</tbody>';
}

function rechnerStarten() {
  // Bindung
  for (const id of ['b-a', 'b-b']) $(`#${id}`).addEventListener('input', bindungRechnen);
  bindungRechnen();
  // Zelle
  const opt = SR.map(h => `<option value="${h.id}">${escH(h.name)}: ${teilchenText(h.ox[0][1])}/${teilchenText(h.red[0][1])} (${vzV(h.e)} V)</option>`).join('');
  $('#z-a').innerHTML = opt;
  $('#z-b').innerHTML = opt;
  $('#z-a').value = 'pbso4';
  $('#z-b').value = 'pbo2';
  for (const id of ['z-a', 'z-b']) $(`#${id}`).addEventListener('change', zelleRechnen);
  zelleRechnen();
  // Molmasse
  for (const id of ['m-formel', 'm-z']) $(`#${id}`).addEventListener('input', molRechnen);
  $('#r-molmasse .beispiele').addEventListener('click', ev => {
    const b = ev.target.closest('[data-formel]');
    if (!b) return;
    $('#m-formel').value = b.dataset.formel;
    $('#m-z').value = b.dataset.z;
    molRechnen();
  });
  molRechnen();
}

function elementAus(text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  const s = E.find(e => e.s.toLowerCase() === t.toLowerCase());
  if (s) return s;
  const q = norm(t);
  return E.find(e => namen.get(e.z).includes(q)) || null;
}

function bindungRechnen() {
  const ziel = $('#b-aus');
  const ein = [$('#b-a').value, $('#b-b').value];
  const [a, b] = ein.map(elementAus);
  if (!a || !b) {
    const falsch = ein.find((v, i) => v.trim() && ![a, b][i]);
    aus(ziel, `<p class="ps-fehler">${falsch ? `«${escH(falsch.trim())}» kenne ich nicht. Gib ein Symbol wie Na oder einen Namen wie Natrium ein.` : 'Gib zwei Elemente ein, zum Beispiel Na und Cl.'}</p>`);
    return;
  }
  const r = bindung(a, b);
  if (!r.art) {
    const edelgas = [a, b].some(x => x.k === 2 && x.en == null);
    aus(ziel, `<p class="ps-fehler">Für ${escH(r.ohne.join(' und '))} gibt es keinen Wert der Elektronegativität${edelgas ? ': Edelgase gehen kaum Bindungen ein' : ''}.</p>`);
    return;
  }
  const gross = { unpolar: ['unpolar', 'Atombindung'], polar: ['polar', 'Atombindung'], ionisch: ['ionisch', 'Ionenbindung'], metall: ['Metallbindung', 'zwei Metalle'] }[r.art];
  const erkl = {
    unpolar: 'Die Elektronen der Bindung sind fast gleichmässig geteilt.',
    polar: `Das Elektronenpaar liegt näher bei ${escH(r.minus.n)}: ${r.minus.s} trägt die Teilladung δ−, ${r.plus.s} die Teilladung δ+.`,
    ionisch: `${escH(r.plus.n)} gibt Elektronen ab und wird zum Kation, ${escH(r.minus.n)} nimmt sie auf und wird zum Anion.`,
    metall: 'Die Atomrümpfe teilen sich frei bewegliche Elektronen, zum Beispiel in einer Legierung. Die Differenz der EN spielt hier kaum eine Rolle.',
  }[r.art];
  const skala = r.art === 'metall' ? '' : `<div class="bindung-skala" aria-hidden="true"><span></span><span></span><span></span><i style="--pos:${(Math.min(r.d / 3.3, 1) * 100).toFixed(1)}%"></i></div>`
    + '<div class="bindung-marken" aria-hidden="true"><span>unpolar</span><span>polar</span><span>ionisch</span></div>';
  aus(ziel, `<p class="gross"><span>${gross[0]}<small>${gross[1]}</small></span><span>${zahl(r.d, 2)}<small>ΔEN</small></span></p>${skala}<p>${erkl}</p>`
    + `<p class="rechnung">ΔEN = |${zahl(a.en, 2)} − ${zahl(b.en, 2)}| = ${zahl(r.d, 2)} · Ionencharakter nach Pauling etwa ${Math.round(r.ionisch * 100)} %</p>`);
}

function zelleRechnen() {
  const a = SR.find(h => h.id === $('#z-a').value);
  const b = SR.find(h => h.id === $('#z-b').value);
  const r = zelle(a, b);
  const reaktion = r.links.length ? `<p class="reaktion">${reaktionHtml(r.links, r.rechts)}</p>` : '';
  aus($('#z-aus'), `<p class="gross"><span>${zahl(r.U, 2)} V<small>Leerlaufspannung U₀</small></span><span>${zahl(r.dG, 1)} kJ/mol<small>ΔG mit z = ${r.n}</small></span></p>`
    + `<p><b>Minuspol</b> (beim Entladen Oxidation): ${escH(r.minus.name)}, E⁰ = ${vzV(r.minus.e)} V<br>`
    + `<b>Pluspol</b> (beim Entladen Reduktion): ${escH(r.plus.name)}, E⁰ = ${vzV(r.plus.e)} V</p>${reaktion}`
    + `<p class="rechnung">U₀ = E⁰₊ − E⁰₋ = ${vzV(r.plus.e)} V − (${vzV(r.minus.e)} V) = ${zahl(r.U, 2)} V<br>`
    + `ΔG = −z · F · U₀ = −${r.n} · 96 485 C/mol · ${zahl(r.U, 2)} V = ${zahl(r.dG, 1)} kJ/mol</p>`
    + `<p class="rechnung">Gegen Li⁺/Li: Minuspol ${zahl(r.minus.e - LI_GEGEN_SHE, 2)} V, Pluspol ${zahl(r.plus.e - LI_GEGEN_SHE, 2)} V</p>`
    + r.hinweise.map(h => `<p class="d-hinweis">${escH(h)}</p>`).join(''));
}

function molRechnen() {
  const f = $('#m-formel').value;
  const zText = $('#m-z').value.trim();
  const z = Number(zText);
  let liste;
  try {
    liste = formelLesen(f, new Set(nachS.keys()));
  } catch (err) {
    aus($('#m-aus'), `<p class="ps-fehler">${escH(err.message)}</p>`);
    return;
  }
  const { teile, M } = molmasse(liste, s => nachS.get(s).m);
  const zOk = Number.isInteger(z) && z >= 1 && z <= 20;
  const q = zOk ? spezLadung(z, M) : null;
  aus($('#m-aus'), `<p class="gross"><span>${zahl(M, 2)} g/mol<small>Molmasse M</small></span>${q != null ? `<span>${zahl(q, 1)} mAh/g<small>spezifische Ladung q</small></span>` : ''}</p>`
    + '<div class="scroll" tabindex="0" role="region" aria-label="Tabelle Beiträge zur Molmasse"><table><thead><tr><th scope="col">Element</th><th scope="col" class="zahl">Anzahl</th><th scope="col" class="zahl">Atommasse</th><th scope="col" class="zahl">Beitrag</th></tr></thead><tbody>'
    + teile.map(t => `<tr><td>${t.s} <span class="leise">${escH(nachS.get(t.s).n)}</span></td><td class="zahl">${zahl(t.n)}</td><td class="zahl">${zahl(t.m)}</td><td class="zahl">${zahl(t.beitrag, 2)}</td></tr>`).join('')
    + `</tbody><tfoot><tr><td colspan="3">Summe M in g/mol</td><td class="zahl">${zahl(M, 2)}</td></tr></tfoot></table></div>`
    + (q != null ? `<p class="rechnung">q = z · F / (3.6 · M) = ${z} · 96 485 / (3.6 · ${zahl(M, 2)}) = ${zahl(q, 1)} mAh/g</p>`
      : `<p class="ps-fehler">${zText ? 'Für z braucht es eine ganze Zahl von 1 bis 20.' : 'Gib ein, wie viele Elektronen eine Formeleinheit abgibt (z).'}</p>`));
}

function aus(el, html) {
  abgleich(el, html);
}
