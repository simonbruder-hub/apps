// Lernseite eines Moduls (Entwurf, Aufgabe 9 Schritt 4): Start, Karten, Quiz, Fallen und Kapitel aus daten.json.
// Fortschritt (Fächer der Karten, Ergebnisse, Fehler, laufendes Quiz) bleibt nur in diesem Browser.
{
const haupt = document.getElementById('haupt');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ic = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const bewegung = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = x => String(Math.round(x * 10) / 10);

let D = null;
let boxen = {};       // Karten-ID: { b: Fach 0 neu, 1 nochmal, 2 unsicher, 3 sicher, 4 sehr sicher; t: Zeit }
let fehler = [];      // eigene Fehler aus Quiz und Karten, neueste zuerst
let ergebnisse = {};  // Quiz-ID: [{ d, p, max, modus }]
let lauf = null;      // Karten-Durchgang
let qlauf = null;     // laufendes oder fertiges Quiz
let qmodus = 'pruefung';
let anker = null;
let uhr = null;

const S = {
  schluessel: k => `lernen-${D ? D.modul.kuerzel : 'modul'}-${k}`,
  lesen(k, std) { try { const v = localStorage.getItem(this.schluessel(k)); return v ? JSON.parse(v) : std; } catch { return std; } },
  schreiben(k, v) { try { localStorage.setItem(this.schluessel(k), JSON.stringify(v)); } catch { /* ohne Speicher geht es auch */ } },
};

// ---------- Hilfen ----------

const heute = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const tagAus = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
function countdown() {
  if (!D.pruefung.datum) return '';
  const n = Math.round((tagAus(D.pruefung.datum) - heute()) / 864e5);
  return n < 0 ? 'Prüfung vorbei' : n === 0 ? 'Prüfung heute' : n === 1 ? 'Prüfung morgen' : `Prüfung in ${n} Tagen`;
}
const datumKurz = ms => new Date(ms).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
const mischen = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const zahlLi = h => (String(h).match(/<li>/g) || []).length;
const karte = id => D.karten.find(k => k.id === id);
const quizVon = id => D.quiz.find(q => q.id === id);
const fach = id => (boxen[id] || {}).b ?? 0;
const FACH = ['neu', 'nochmal', 'unsicher', 'sicher', 'sehr sicher'];
function kartenStand(liste = D.karten) {
  const z = { neu: 0, nochmal: 0, unsicher: 0, sicher: 0 };
  for (const k of liste) { const b = fach(k.id); z[b >= 3 ? 'sicher' : FACH[b]]++; }
  return z;
}
function leer(titel, text, knoepfe, bild = BILD_STAPEL) {
  return `<div class="leer">${bild}<b>${esc(titel)}</b><p>${esc(text)}</p>${knoepfe ? `<div class="knopfreihe">${knoepfe}</div>` : ''}</div>`;
}
const BILD_STAPEL = `<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="22" y="20" width="76" height="56" rx="10" fill="var(--tint)" transform="rotate(-8 60 48)"/>
<rect x="22" y="16" width="76" height="56" rx="10" fill="var(--karte)" stroke="var(--line2)" stroke-width="1.5"/>
<path d="M44 44l10 10 22-22" fill="none" stroke="var(--akzent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function merkeFehler(e) {
  e.key = e.art === 'quiz' ? `quiz:${e.quiz}:${e.nr}` : `karte:${e.id}`;
  e.d = Date.now();
  fehler = [e, ...fehler.filter(x => x.key !== e.key)];
  S.schreiben('fehler', fehler);
}
function vergissFehler(key) {
  const n = fehler.length;
  fehler = fehler.filter(x => x.key !== key);
  if (fehler.length !== n) S.schreiben('fehler', fehler);
}

// ---------- Startseite des Moduls ----------

function bild() {
  const f = { rads: bildRads, msee: bildMsee }[D.modul.kuerzel];
  return f ? f() : '';
}

// Klemmenspannung im RC-Modell bei einem Strompuls. Verhältnisse wie im Beispiel der Notizen:
// R_i 20 mOhm, R_1 30 mOhm, tau 30 s, Puls 5 tau lang. Gezeichnet mit SMIL, damit Linie, Punkt und
// Beschriftung im selben Takt laufen.
function bildMsee() {
  const ruhig = !bewegung;
  const x0 = 40, t1 = 65, t2 = 190, x1 = 340, tau = 25, ocv = 50, ri = 40, r1 = 60, ib = 225, ih = 195;
  const r = v => Math.round(v * 10) / 10;
  const ende = r1 * (1 - Math.exp(-(t2 - t1) / tau));
  const u = [[x0, ocv], [t1, ocv], [t1, ocv + ri]];
  for (let x = t1 + 2.5; x <= t2 + 0.01; x += 2.5) u.push([x, ocv + ri + r1 * (1 - Math.exp(-(x - t1) / tau))]);
  u.push([t2, ocv + ende]);
  for (let x = t2 + 2.5; x <= x1 + 0.01; x += 2.5) u.push([x, ocv + ende * Math.exp(-(x - t2) / tau)]);
  const i = [[x0, ib], [t1, ib], [t1, ih], [t2, ih], [t2, ib], [x1, ib]];
  const d = pk => 'M' + pk.map(([x, y]) => `${r(x)} ${r(y)}`).join('L');
  // Anteil der Weglänge bis zum ersten Punkt mit x >= xs (und y nach dem Sprung)
  const anteil = (pk, bis) => {
    let s = 0, b = null;
    for (let k = 1; k < pk.length; k++) {
      s += Math.hypot(pk[k][0] - pk[k - 1][0], pk[k][1] - pk[k - 1][1]);
      if (b === null && bis(pk[k], k)) b = s;
    }
    return (b ?? s) / s;
  };
  const A = 0.06, E = 0.7, T = 9;
  const zeit = a => r((A + (E - A) * a) * 1000) / 1000;
  const zeichnen = ruhig ? '' : `<animate attributeName="stroke-dashoffset" values="1.02;1.02;0;0" keyTimes="0;${A};${E};1" dur="${T}s" repeatCount="indefinite"/>`;
  const punkt = (pk, klasse) => ruhig ? '' : `<circle class="punkt ${klasse}" r="4.5" opacity="0"><animateMotion path="${d(pk)}" keyPoints="0;0;1;1" keyTimes="0;${A};${E};1" calcMode="linear" dur="${T}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;${A};${E};${r((E + 0.05) * 100) / 100};1" dur="${T}s" repeatCount="indefinite"/></circle>`;
  const zeige = (a, inhalt) => ruhig ? `<g>${inhalt}</g>` : `<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;${zeit(a)};${Math.min(zeit(a) + 0.04, 0.89)};0.9;1" dur="${T}s" repeatCount="indefinite"/>${inhalt}</g>`;
  const tief = (b, s) => `${b}<tspan class="tief" dy="4">${s}</tspan>`;
  const yTau = ocv + ri + r1 * (1 - Math.exp(-1));
  const gitter = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => `<line class="gitter" x1="${t1 + k * tau - tau}" y1="30" x2="${t1 + k * tau - tau}" y2="${ib}"/>`).join('');
  return `<figure class="ebene puls"><svg viewBox="0 0 360 260" role="img" aria-label="Klemmenspannung einer Zelle im RC-Modell: Beim Strompuls fällt sofort I mal R i ab, der Rest folgt mit der Zeitkonstante tau.">
${gitter}
<line class="achse" x1="${x0}" y1="24" x2="${x0}" y2="${ib + 4}"/><line class="achse" x1="${x0 - 4}" y1="${ib}" x2="348" y2="${ib}"/>
<line class="hilfe" x1="${x0}" y1="${ocv}" x2="${x1}" y2="${ocv}"/><line class="hilfe" x1="${t1}" y1="${ocv + ri + r1}" x2="${t2}" y2="${ocv + ri + r1}"/>
<text x="${x1}" y="${ocv - 8}" text-anchor="end">OCV</text>
<text x="14" y="${ocv + 56}">${tief('u', 'K')}</text><text x="22" y="${ih + 18}">i</text><text x="346" y="${ib + 20}" text-anchor="end">t</text>
<g class="zeichnung">
<path class="kurve i" d="${d(i)}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${ruhig ? 0 : 1.02}">${zeichnen}</path>
<path class="kurve u" d="${d(u)}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${ruhig ? 0 : 1.02}">${zeichnen}</path>
</g>
${zeige(anteil(i, p => p[1] === ih), `<text x="${t1 + 6}" y="${ih - 8}">I</text>`)}
${zeige(anteil(u, (p, k) => k === 2), `<text x="${t1 + 7}" y="${ocv + 26}">${tief('I·R', 'i')}</text>`)}
${zeige(anteil(u, p => p[0] >= t1 + tau && p[1] > ocv + ri), `<line class="hilfe" x1="${t1 + tau}" y1="${r(yTau)}" x2="${t1 + tau}" y2="${ocv + ri + r1 + 12}"/><circle class="marke" cx="${t1 + tau}" cy="${r(yTau)}" r="3.5"/><text x="${t1 + tau + 6}" y="${ocv + ri + r1 + 24}">τ = R<tspan class="tief" dy="4">1</tspan><tspan dy="-4">C</tspan><tspan class="tief" dy="4">1</tspan></text>`)}
${zeige(anteil(u, p => p[0] >= t2 + 2 * tau), `<text x="${t2 + 14}" y="${ocv + 66}">Relaxation</text>`)}
${punkt(i, 'i')}${punkt(u, 'u')}
</svg><figcaption>RC-Modell: Sofort fällt I·R<sub>i</sub> ab, der Rest folgt mit τ = R<sub>1</sub>C<sub>1</sub>. Nach dem Puls erholt sich die Spannung mit derselben Zeitkonstante.</figcaption></figure>`;
}

function bildRads() {
  const O = [250, 130], s = 44;
  const P = (re, im) => [O[0] + re * s, O[1] - im * s];
  const alt = [P(0.6, 0), P(-0.4, 1.7), P(-0.4, -1.7)];
  const neu = [P(-3, 0), P(-2, 1.2), P(-2, -1.2)];
  const kreuz = ([x, y]) => `<line x1="${x - 7}" y1="${y - 7}" x2="${x + 7}" y2="${y + 7}"/><line x1="${x - 7}" y1="${y + 7}" x2="${x + 7}" y2="${y - 7}"/>`;
  const gitter = [-5, -4, -3, -2, -1, 1].map(k => `<line class="gitter" x1="${O[0] + k * s}" y1="8" x2="${O[0] + k * s}" y2="252"/>`).join('')
    + [-2, -1, 1, 2].map(k => `<line class="gitter" x1="8" y1="${O[1] + k * s}" x2="352" y2="${O[1] + k * s}"/>`).join('');
  return `<figure class="ebene"><svg viewBox="0 0 360 260" role="img" aria-label="s-Ebene: Der Regler verschiebt die Pole von A in die linke Halbebene.">
<rect class="stabil" x="0" y="0" width="${O[0]}" height="260"/>${gitter}
<line class="achse" x1="8" y1="${O[1]}" x2="352" y2="${O[1]}"/><line class="achse" x1="${O[0]}" y1="8" x2="${O[0]}" y2="252"/>
<text x="348" y="${O[1] + 22}" text-anchor="end">Re</text><text x="${O[0] + 8}" y="24">Im</text>
<text class="gross" x="16" y="30">stabil</text><text class="gross" x="${O[0] + 10}" y="246">instabil</text>
${alt.map((p, i) => `<line class="weg" x1="${p[0]}" y1="${p[1]}" x2="${neu[i][0]}" y2="${neu[i][1]}"/>`).join('')}
${neu.map(([x, y]) => `<circle class="ziel" cx="${x}" cy="${y}" r="10"/>`).join('')}
${alt.map(p => `<g class="pol alt" opacity=".4">${kreuz(p)}</g>`).join('')}
${alt.map((p, i) => `<g class="pol wander" style="--dx:${neu[i][0] - p[0]}px;--dy:${neu[i][1] - p[1]}px">${kreuz(p)}</g>`).join('')}
<text x="${alt[0][0] - 4}" y="${O[1] - 16}">Pole von A</text>
<text x="${neu[2][0]}" y="${neu[2][1] + 32}" text-anchor="middle">Pole von A − BK</text>
</svg><figcaption>Polvorgabe: Der Zustandsregler schiebt die Pole in die linke Halbebene.</figcaption></figure>`;
}

function start() {
  const p = D.pruefung;
  const n = D.karten.length;
  const k = kartenStand();
  const q = D.quiz[0];
  const volle = q ? (ergebnisse[q.id] || []).filter(r => r.max === q.fragen.length) : [];
  const best = volle.length ? Math.max(...volle.map(r => r.p)) : null;
  const letzte = volle.at(-1);
  // Im Kopf nur kurze Angaben, alles Weitere in der Liste «Die Prüfung»
  const kurz = p.zeilen.filter(z => ['Dauer', 'Form', 'Hilfsmittel'].includes(z[0])).map(z => z[1]);
  const fakten = [p.wann.replace(/\s*\(.*\)/, ''), ...(kurz.every(z => z.length <= 32) ? kurz : [])].filter(Boolean);
  const zeilen = [p.wann && ['Wann', p.wann], ...p.zeilen].filter(Boolean);
  const fallen = D.kapitel.reduce((s, x) => s + zahlLi(x.fallen), 0);
  const tests = D.kapitel.reduce((s, x) => s + zahlLi(x.schnelltests), 0);
  const quizText = qlauf && !qlauf.ende && quizVon(qlauf.id)
    ? `Läuft: Frage ${qlauf.pos + 1} von ${qlauf.reihe.length}. Weitermachen.`
    : letzte ? `Zuletzt ${fmt(letzte.p)} am ${datumKurz(letzte.d)}, ${volle.length} ${volle.length === 1 ? 'Durchgang' : 'Durchgänge'}.` : q ? `Noch kein Durchgang. ${q.fragen.length} Fragen in ${q.minuten} Minuten.` : '';
  haupt.innerHTML = `
<section class="held"><div class="wrap">
  <div>
    <p class="modul">${esc(D.modul.kuerzel.toUpperCase())}${D.modul.name ? ` · ${esc(D.modul.name)}` : ''}</p>
    <h1>${esc(p.titel || D.modul.name)}</h1>
    <p class="info"><span>${esc(fakten.join(' · '))}</span></p>
    <div class="knopfreihe"><a class="knopf" href="#karten">${ic('layers')} Karten lernen</a>${q ? `<a class="knopf zweit" href="#quiz">${ic('list-checks')} Quiz unter Zeit</a>` : ''}</div>
  </div>
  ${bild()}
</div></section>
<section class="abschnitt"><div class="wrap">
  <h2>Dein Stand</h2>
  <div class="werte">
    <a class="wert" href="#karten"><span class="zahl">${k.sicher}<small>von ${n}</small></span><b>Karten sicher</b>
      <div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * k.sicher / (n || 1)}%"></i><i class="b-unsicher" style="width:${100 * k.unsicher / (n || 1)}%"></i><i class="b-nochmal" style="width:${100 * k.nochmal / (n || 1)}%"></i></div>
      <p>${k.neu} neu · ${k.unsicher} unsicher · ${k.nochmal} nochmal</p></a>
    ${q ? `<a class="wert" href="#quiz"><span class="zahl">${best === null ? `${q.fragen.length}<small>Fragen</small>` : `${fmt(best)}<small>von ${q.fragen.length}</small>`}</span><b>${best === null ? 'Quiz noch offen' : 'Bestes Quiz'}</b>
      <div class="balken" aria-hidden="true"><i class="b-richtig" style="width:${best === null ? 0 : 100 * best / q.fragen.length}%"></i></div><p>${esc(quizText)}</p></a>` : ''}
    <a class="wert" href="#fallen"><span class="zahl">${fehler.length}</span><b>Offene Fehler</b>
      <p>${fehler.length ? 'Am Prüfungstag zuerst diese lesen, dann die Fallen.' : 'Sie sammeln sich hier aus dem Quiz und den Karten.'}</p></a>
  </div>
</div></section>
<section class="abschnitt"><div class="wrap zwei">
  <div><h2>Lernen</h2><ul class="liste">
    <li><a class="zeile" href="#karten"><span class="rund">${ic('layers')}</span><span class="text"><span class="name">Karten</span><span class="neben">${n} Karten · ${k.neu + k.nochmal + k.unsicher} zu üben</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>
    ${D.quiz.map(x => `<li><a class="zeile" href="#quiz"><span class="rund">${ic('list-checks')}</span><span class="text"><span class="name">${esc(x.titel)}</span><span class="neben">${x.fragen.length} Fragen · ${x.minuten} Minuten · Einfachauswahl und Kprim</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`).join('')}
    <li><a class="zeile" href="#fallen"><span class="rund">${ic('triangle-alert')}</span><span class="text"><span class="name">Fallen und Schnelltests</span><span class="neben">${fallen} Fallen · ${tests} Schnelltests · ${fehler.length} eigene Fehler</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>
  </ul></div>
  <div><h2>Kapitel</h2><ul class="liste">
    ${D.kapitel.map(x => `<li><a class="zeile" href="#kapitel-${x.nr}"><span class="rund nr">${x.nr}</span><span class="text"><span class="name">${esc(x.titel)}</span><span class="neben">${esc([x.stand, `${x.abschnitte.length} Abschnitte`].filter(Boolean).join(' · '))}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`).join('')}
  </ul>${zeilen.length ? `<h2 class="danach">Die Prüfung</h2><dl class="fakten">${zeilen.map(z => `<div><dt>${esc(z[0])}</dt><dd>${esc(z[1])}</dd></div>`).join('')}</dl>` : ''}</div>
</div></section>`;
}

// ---------- Karten ----------

function neuerDurchgang(filter) {
  let liste = D.karten;
  if (filter === 'schwierig') liste = liste.filter(k => [1, 2].includes(fach(k.id)));
  else if (filter !== 'alle') liste = liste.filter(k => k.gruppe === filter);
  const rang = k => [1, 0, 2, 3, 4][fach(k.id)];
  const reihe = mischen(liste).sort((a, b) => rang(a) - rang(b)).map(k => k.id);
  lauf = { filter, reihe, pos: 0, offen: false, animieren: false, zahlen: { gewusst: 0, unsicher: 0, nochmal: 0 } };
}

function zeigeKarten() {
  if (!D.karten.length) {
    haupt.innerHTML = `<div class="wrap"><header class="seitenkopf"><h1>Karten</h1></header>${leer('Noch keine Karten', 'Karten entstehen aus den Karten-Dateien im Vault.', '<a class="knopf" href="#start">Zum Start</a>')}</div>`;
    return;
  }
  if (!lauf) neuerDurchgang('alle');
  const gruppen = [...new Set(D.karten.map(k => k.gruppe))];
  const schwierig = D.karten.filter(k => [1, 2].includes(fach(k.id))).length;
  const chips = [['alle', 'Alle', D.karten.length], ...(schwierig ? [['schwierig', 'Schwierige', schwierig]] : []),
    ...gruppen.map(g => [g, g, D.karten.filter(k => k.gruppe === g).length])];
  const fertig = lauf.pos >= lauf.reihe.length;
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<header class="seitenkopf"><h1>Karten</h1><p>Antwort zuerst im Kopf oder auf Papier, dann aufdecken und ehrlich bewerten.</p></header>
<div class="chips" role="group" aria-label="Karten auswählen">${chips.map(([w, t, z]) => `<button class="chip" data-filter="${esc(w)}" aria-pressed="${lauf.filter === w}">${esc(t)} <span class="zahl">${z}</span></button>`).join('')}</div>
${fertig ? kartenFertig(schwierig) : kartenStapel()}
</div></div>`;
  const vorne = document.getElementById('karte');
  if (vorne && lauf.animieren && bewegung) requestAnimationFrame(() => requestAnimationFrame(() => vorne.classList.remove('neu')));
  else if (vorne) vorne.classList.remove('neu');
  lauf.animieren = false;
  if (vorne) wischen(vorne);
}

function kartenStapel() {
  const k = karte(lauf.reihe[lauf.pos]);
  const rest = lauf.reihe.length - lauf.pos;
  return `<div class="fortschritt"><span class="zahl">${lauf.pos + 1} von ${lauf.reihe.length}</span><div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * lauf.pos / lauf.reihe.length}%"></i></div></div>
<div class="stapel">
  ${rest > 2 ? '<div class="karte hinten h2" aria-hidden="true"></div>' : ''}${rest > 1 ? '<div class="karte hinten h1" aria-hidden="true"></div>' : ''}
  <article class="karte vorne neu" id="karte" tabindex="0" aria-label="Karte, ${lauf.offen ? 'aufgedeckt' : 'tippen zum Aufdecken'}">
    <p class="k-gruppe"><span>Kapitel ${k.kapitel} · ${esc(k.gruppe)}</span><span>${FACH[fach(k.id)]}</span></p>
    <div class="k-frage">${k.frage}</div>
    ${lauf.offen ? `<div class="k-antwort">${k.antwort}</div><p class="k-tipp">Wischen: rechts gewusst, links nochmal</p>` : '<p class="k-tipp">Tippen zum Aufdecken</p>'}
  </article>
</div>
<div class="aktionen">${lauf.offen ? `<div class="drei">
  <button class="knopf nochmal" data-bew="nochmal">Nochmal <span class="taste">1</span></button>
  <button class="knopf unsicher" data-bew="unsicher">Unsicher <span class="taste">2</span></button>
  <button class="knopf gewusst" data-bew="gewusst">Gewusst <span class="taste">3</span></button></div>`
    : `<button class="knopf" data-aufdecken>${ic('eye')} Aufdecken <span class="taste">Leertaste</span></button>`}</div>`;
}

function kartenFertig(schwierig) {
  const z = lauf.zahlen;
  return leer('Durchgang fertig', `${z.gewusst} gewusst, ${z.unsicher} unsicher, ${z.nochmal}-mal nochmal.`,
    `${schwierig ? '<button class="knopf" data-filter="schwierig">Schwierige nochmals</button>' : ''}<button class="knopf zweit" data-filter="alle">Alle nochmals</button>${D.quiz.length ? '<a class="knopf zweit" href="#quiz">Zum Quiz</a>' : ''}`);
}

function aufdecken() {
  if (!lauf || lauf.offen || lauf.pos >= lauf.reihe.length) return;
  lauf.offen = true;
  zeigeKarten();
  document.querySelector('[data-bew="gewusst"]')?.focus({ preventScroll: true });
}

function bewerte(wie) {
  if (!lauf || !lauf.offen) return;
  const id = lauf.reihe[lauf.pos];
  const b = fach(id);
  boxen[id] = { b: wie === 'gewusst' ? Math.min(4, Math.max(3, b + 1)) : wie === 'unsicher' ? 2 : 1, t: Date.now() };
  S.schreiben('boxen', boxen);
  lauf.zahlen[wie]++;
  if (wie === 'nochmal') { lauf.reihe.splice(Math.min(lauf.reihe.length, lauf.pos + 4), 0, id); merkeFehler({ art: 'karte', id }); }
  if (wie === 'gewusst') vergissFehler(`karte:${id}`);
  const el = document.getElementById('karte');
  const weiter = () => { lauf.pos++; lauf.offen = false; lauf.animieren = true; zeigeKarten(); document.getElementById('karte')?.focus({ preventScroll: true }); };
  if (bewegung && el) { el.classList.add(wie === 'nochmal' ? 'weg-links' : 'weg-rechts'); setTimeout(weiter, 280); } else weiter();
}

function wischen(el) {
  let x0 = null, dx = 0;
  el.addEventListener('pointerdown', e => { if (!lauf.offen || e.button) return; x0 = e.clientX; dx = 0; el.classList.add('zieht'); });
  el.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) { el.setPointerCapture?.(e.pointerId); el.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`; }
  });
  const ende = () => {
    if (x0 === null) return;
    x0 = null;
    el.classList.remove('zieht');
    el.style.transform = '';
    if (Math.abs(dx) > 90) bewerte(dx > 0 ? 'gewusst' : 'nochmal');
  };
  el.addEventListener('pointerup', ende);
  el.addEventListener('pointercancel', ende);
}

// ---------- Quiz ----------

function punkte(f, a) {
  if (f.typ === 'einfach') return a === f.loesung ? 1 : 0;
  if (!a) return 0;
  const r = f.loesung.filter((x, i) => a[i] === x).length;
  return r === 4 ? 1 : r === 3 ? 0.5 : 0;
}
const stufe = p => p === 1 ? 'ok' : p === 0.5 ? 'halb' : 'nein';
const vollstaendig = (f, a) => f.typ === 'einfach' ? !!a : !!a && a.every(Boolean);
const speichereLauf = () => S.schreiben('quizlauf', qlauf);
const restMs = () => qlauf.start + quizVon(qlauf.id).minuten * 60000 - Date.now();
function restText() {
  const r = Math.max(0, restMs());
  return `${Math.floor(r / 60000)}:${String(Math.floor(r / 1000) % 60).padStart(2, '0')}`;
}
function startUhr() {
  stopUhr();
  if (!qlauf || qlauf.ende || qlauf.modus !== 'pruefung' || !quizVon(qlauf.id).minuten) return;
  uhr = setInterval(() => {
    const el = document.getElementById('uhrzeit');
    if (!el) return stopUhr();
    el.textContent = restText();
    el.parentElement.classList.toggle('knapp', restMs() < 5 * 60000);
    if (restMs() <= 0) abgeben(true);
  }, 1000);
}
function stopUhr() { clearInterval(uhr); uhr = null; }

function zeigeQuiz() {
  if (!D.quiz.length) {
    haupt.innerHTML = `<div class="wrap"><header class="seitenkopf"><h1>Quiz</h1></header>${leer('Noch kein Quiz', 'Ein Quiz entsteht aus einer Quiz-Datei mit Lösungen im Vault.', '<a class="knopf" href="#karten">Karten lernen</a>')}</div>`;
    return;
  }
  if (qlauf && !qlauf.ende) return frage();
  if (qlauf && qlauf.ende) return auswertung();
  const q = D.quiz[0];
  const nk = q.fragen.filter(f => f.typ === 'kprim').length;
  const bisher = (ergebnisse[q.id] || []).slice(-5).reverse();
  haupt.innerHTML = `<div class="wrap"><div class="trainer q-start">
<header class="seitenkopf"><h1>${esc(q.titel)}</h1><p>${q.fragen.length} Fragen · ${q.minuten} Minuten · ${q.fragen.length - nk} Einfachauswahl, ${nk} Kprim</p></header>
<div class="modi" role="group" aria-label="Modus">
  <button class="modus" data-modus="pruefung" aria-pressed="${qmodus === 'pruefung'}"><b>Prüfung</b><span>Die Zeit läuft, Lösungen erst am Ende. Wie an der Prüfung.</span></button>
  <button class="modus" data-modus="ueben" aria-pressed="${qmodus === 'ueben'}"><b>Üben</b><span>Ohne Zeit. Nach jeder Frage die Lösung mit Erklärung.</span></button>
</div>
<ul class="regeln"><li>Einfachauswahl: genau eine Antwort stimmt.</li><li>Kprim: vier Aussagen, je richtig (R) oder falsch (F). 1 Punkt bei vier richtigen, 0.5 bei drei.</li><li>Falsche Fragen landen bei den Fallen.</li></ul>
<div class="knopfreihe"><button class="knopf akzent" data-los="${esc(q.id)}">Quiz starten ${ic('arrow-right')}</button></div>
${bisher.length ? `<section><h2 style="font-size:24px;margin:16px 0 8px">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.modus === 'ueben' ? 'Üben' : 'Prüfung'}</span></span><b class="zahl">${fmt(r.p)} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}
</div></div>`;
}

function starteQuiz(id, modus, auswahl) {
  const q = quizVon(id);
  const reihe = auswahl || q.fragen.map((f, i) => i);
  qlauf = { id, modus, reihe, pos: 0, antworten: {}, geprueft: {}, start: Date.now(), ende: null, neu: true };
  speichereLauf();
  frage();
  scrollTo(0, 0);
}

function optionenHtml(f, a, offen) {
  return `<div class="optionen" role="radiogroup" aria-label="Antworten">${f.optionen.map(([b, h]) => {
    const kl = offen ? (b === f.loesung ? ' richtig' : b === a ? ' falsch' : '') : '';
    return `<button class="option${kl}" role="radio" aria-checked="${a === b}" data-opt="${b}"${offen ? ' disabled' : ''}><span class="bu">${b}</span><span class="ot">${h}</span></button>`;
  }).join('')}</div>`;
}

function aussagenHtml(f, a, offen) {
  return `<div class="optionen">${f.aussagen.map((h, i) => {
    const w = a ? a[i] : null;
    const kl = offen ? (w === f.loesung[i] ? ' richtig' : ' falsch') : '';
    return `<div class="aussage${kl}"><span class="at"><b>${i + 1}.</b> ${h}</span><span class="rf" role="radiogroup" aria-label="Aussage ${i + 1}">${['R', 'F'].map(x =>
      `<button role="radio" aria-checked="${w === x}" aria-label="${x === 'R' ? 'richtig' : 'falsch'}" data-aus="${i}" data-wert="${x}"${offen ? ' disabled' : ''}>${x}</button>`).join('')}${offen && w !== f.loesung[i] ? `<span class="soll">${f.loesung[i]}</span>` : ''}</span></div>`;
  }).join('')}</div>`;
}

function erklaerungHtml(f, a) {
  const p = punkte(f, a);
  const urteil = p === 1 ? 'Richtig' : p === 0.5 ? 'Halb: drei von vier' : a ? 'Falsch' : 'Nicht beantwortet';
  return `<div class="erklaerung"><p class="urteil ${stufe(p)}">${urteil} · Lösung ${esc(f.typ === 'kprim' ? f.loesung.join(' ') : f.loesung)}</p><div>${f.erklaerung}</div></div>`;
}

function frage() {
  const q = quizVon(qlauf.id);
  const f = q.fragen[qlauf.reihe[qlauf.pos]];
  const a = qlauf.antworten[f.nr];
  const offen = qlauf.modus === 'ueben' && qlauf.geprueft[f.nr];
  const letzte = qlauf.pos === qlauf.reihe.length - 1;
  const ohne = qlauf.reihe.filter(i => !vollstaendig(q.fragen[i], qlauf.antworten[q.fragen[i].nr])).length;
  const seg = qlauf.reihe.map((i, p) => {
    const g = q.fragen[i];
    const kl = p === qlauf.pos ? 'jetzt' : qlauf.modus === 'ueben' && qlauf.geprueft[g.nr] ? stufe(punkte(g, qlauf.antworten[g.nr])) : vollstaendig(g, qlauf.antworten[g.nr]) ? 'fertig' : '';
    return `<button class="${kl}" data-springe="${p}" aria-label="Frage ${p + 1}"><i></i></button>`;
  }).join('');
  let haupttaste;
  if (qlauf.modus === 'ueben' && !offen) haupttaste = `<button class="knopf akzent" data-q="pruefen"${vollstaendig(f, a) ? '' : ' disabled'}>Prüfen</button>`;
  else if (letzte) haupttaste = `<button class="knopf akzent" data-q="abgeben">${qlauf.modus === 'ueben' ? 'Auswertung' : 'Abgeben'}</button>`;
  else haupttaste = `<button class="knopf akzent" data-q="weiter">Weiter ${ic('arrow-right')}</button>`;
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<div class="q-kopf"><b>Frage ${qlauf.pos + 1} <span class="leise">von ${qlauf.reihe.length}</span></b>${qlauf.modus === 'pruefung'
    ? `<span class="uhr">${ic('timer')}<span class="zahl" id="uhrzeit">${restText()}</span></span>` : '<span class="pille">Üben</span>'}</div>
<div class="segmente">${seg}</div>
<div class="frage${qlauf.neu && bewegung ? ' rein' : ''}">
  <p class="teil">F${f.nr} · ${esc(f.teil)}${f.typ === 'kprim' ? ' · Kprim' : ''}</p>
  <div class="stamm">${f.stamm}</div>
  ${f.typ === 'kprim' ? aussagenHtml(f, a, offen) : optionenHtml(f, a, offen)}
  ${offen ? erklaerungHtml(f, a) : ''}
</div>
${qlauf.bestaetigen && ohne ? `<div class="erklaerung"><p class="urteil halb">${ohne} ${ohne === 1 ? 'Frage' : 'Fragen'} ohne Antwort.</p><div class="knopfreihe"><button class="knopf" data-q="jetzt-abgeben">Trotzdem abgeben</button><button class="knopf zweit" data-q="erste-offene">Zur ersten offenen</button></div></div>` : ''}
<div class="q-unten"><button class="knopf zweit" data-q="zurueck"${qlauf.pos === 0 ? ' disabled' : ''}>${ic('arrow-left')} Zurück</button>${haupttaste}</div>
</div></div>`;
  qlauf.neu = false;
  startUhr();
}

function gehe(pos) {
  qlauf.pos = Math.max(0, Math.min(qlauf.reihe.length - 1, pos));
  qlauf.neu = true;
  qlauf.bestaetigen = false;
  speichereLauf();
  frage();
  document.querySelector('.q-kopf')?.scrollIntoView({ block: 'nearest' });
}

function abgeben(zeitAus) {
  stopUhr();
  const q = quizVon(qlauf.id);
  qlauf.ende = Date.now();
  qlauf.zeitAus = !!zeitAus;
  const fr = qlauf.reihe.map(i => q.fragen[i]);
  const p = fr.reduce((s, f) => s + punkte(f, qlauf.antworten[f.nr]), 0);
  (ergebnisse[q.id] ||= []).push({ d: Date.now(), p, max: fr.length, modus: qlauf.modus });
  S.schreiben('ergebnisse', ergebnisse);
  for (const f of fr) {
    const a = qlauf.antworten[f.nr];
    if (punkte(f, a) < 1) merkeFehler({ art: 'quiz', quiz: q.id, nr: f.nr, a });
    else vergissFehler(`quiz:${q.id}:${f.nr}`);
  }
  speichereLauf();
  auswertung(true);
  scrollTo(0, 0);
}

function auswertung(zaehlen) {
  const q = quizVon(qlauf.id);
  const fr = qlauf.reihe.map(i => q.fragen[i]);
  const pts = fr.map(f => punkte(f, qlauf.antworten[f.nr]));
  const p = pts.reduce((s, x) => s + x, 0);
  const n = { ok: pts.filter(x => x === 1).length, halb: pts.filter(x => x === 0.5).length, nein: pts.filter(x => x === 0).length };
  const min = Math.max(1, Math.round((qlauf.ende - qlauf.start) / 60000));
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<header class="seitenkopf"><h1>Auswertung</h1><p>${esc(q.titel)} · ${qlauf.modus === 'ueben' ? 'Üben' : 'Prüfung'} · ${qlauf.zeitAus ? 'Zeit abgelaufen' : `${min} Minuten`}</p></header>
<div class="ergebnis"><div class="gross zahl"><span id="punkte">${fmt(p)}</span><small> von ${fr.length}</small></div>
<p class="urteil">${n.ok} richtig · ${n.halb} halb · ${n.nein} falsch</p></div>
<div class="segmente">${fr.map((f, i) => `<button class="${stufe(pts[i])}" data-zu="${f.nr}" aria-label="F${f.nr}"><i></i></button>`).join('')}</div>
<div class="knopfreihe">${n.ok < fr.length ? '<button class="knopf akzent" data-q="falsche">Falsche nochmals üben</button>' : ''}<button class="knopf zweit" data-q="neu">Neuer Durchgang</button><a class="knopf zweit" href="#fallen">Zu den Fallen</a></div>
<h2 style="font-size:28px;margin:40px 0 12px">Alle Fragen</h2>
<ul class="auswertung">${fr.map((f, i) => `<li id="f-${f.nr}"><details${pts[i] < 1 ? ' open' : ''}><summary><span class="marke-p ${stufe(pts[i])}">${f.nr}</span><span class="kurz">${f.kurz}</span>${ic('chevron-right')}</summary>
  <div class="inhalt"><div class="stamm">${f.stamm}</div>${f.typ === 'kprim' ? aussagenHtml(f, qlauf.antworten[f.nr], true) : optionenHtml(f, qlauf.antworten[f.nr], true)}${erklaerungHtml(f, qlauf.antworten[f.nr])}</div></details></li>`).join('')}</ul>
</div></div>`;
  const el = document.getElementById('punkte');
  if (zaehlen && bewegung && el) {
    const t0 = performance.now();
    const schritt = t => { const x = Math.min(1, (t - t0) / 800); el.textContent = fmt(Math.round(p * (1 - (1 - x) ** 3) * 2) / 2); if (x < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }
}

// ---------- Fallen ----------

function fehlerHtml(e) {
  if (e.art === 'karte') {
    const k = karte(e.id);
    if (!k) return '';
    return `<li><div><p class="q">Karte · ${esc(k.gruppe)} · ${datumKurz(e.d)}</p><div>${k.frage}</div>
<details><summary>Antwort</summary><div>${k.antwort}</div></details></div><button class="knopf zweit" data-sitzt="${esc(e.key)}">${ic('check')} Sitzt</button></li>`;
  }
  const q = quizVon(e.quiz);
  const f = q && q.fragen.find(x => x.nr === e.nr);
  if (!f) return '';
  const a = !e.a ? 'nichts' : f.typ === 'kprim' ? e.a.map(x => x || '?').join(' ') : e.a;
  return `<li><div><p class="q">${esc(q.titel)}, F${f.nr} · ${datumKurz(e.d)}</p><div>${f.merke || f.kurz}</div>
<p class="leise" style="margin:6px 0 0">Gewählt ${esc(a)}, richtig ${esc(f.typ === 'kprim' ? f.loesung.join(' ') : f.loesung)}</p>
<details><summary>Frage und Erklärung</summary><div class="stamm">${f.stamm}</div>${f.typ === 'kprim' ? aussagenHtml(f, e.a, true) : optionenHtml(f, e.a, true)}<div class="erklaerung"><div>${f.erklaerung}</div></div></details></div>
<button class="knopf zweit" data-sitzt="${esc(e.key)}">${ic('check')} Sitzt</button></li>`;
}

function zeigeFallen() {
  const eigene = fehler.map(fehlerHtml).filter(Boolean);
  const mitFallen = D.kapitel.filter(k => k.fallen);
  const mitTests = D.kapitel.filter(k => k.schnelltests);
  haupt.innerHTML = `<div class="wrap">
<header class="seitenkopf"><h1>Fallen</h1><p>Am Prüfungstag nur noch diese Seite: zuerst deine Fehler, dann die Fallen und Schnelltests aus den Kapiteln.</p></header>
<section class="abschnitt" style="padding-top:16px"><h2>Deine Fehler <span class="leise zahl">${eigene.length}</span></h2>
${eigene.length ? `<ul class="fehler">${eigene.join('')}</ul>` : leer('Noch keine Fehler', 'Sie landen hier, wenn du im Quiz danebenliegst oder eine Karte mit «Nochmal» bewertest.', D.quiz.length ? '<a class="knopf" href="#quiz">Quiz starten</a>' : '')}
${D.eigeneFallen.length ? `<div class="scroll"><table><thead><tr><th>Datum</th><th>Quelle</th><th>Was ich gemacht habe</th><th>Richtig ist</th></tr></thead><tbody>${D.eigeneFallen.map(r => `<tr><td>${esc(r.datum)}</td><td>${r.quelle}</td><td>${r.falsch}</td><td>${r.richtig}</td></tr>`).join('')}</tbody></table></div>` : ''}
</section>
<section class="abschnitt"><div class="zwei">
  <div><h2>Fallen aus den Kapiteln</h2>${mitFallen.map(k => `<h3 style="font-size:20px;margin:20px 0 8px">Kapitel ${k.nr}: ${esc(k.titel)}</h3><div class="fallen">${k.fallen}</div>`).join('') || '<p class="leise">Noch keine.</p>'}</div>
  <div><h2>Schnelltests</h2>${mitTests.map(k => `<h3 style="font-size:20px;margin:20px 0 8px">Kapitel ${k.nr}: ${esc(k.titel)}</h3><div class="fallen tests">${k.schnelltests}</div>`).join('') || '<p class="leise">Noch keine.</p>'}</div>
</div></section>
</div>`;
}

// ---------- Kapitel ----------

function zeigeKapitel(nr) {
  const k = D.kapitel.find(x => x.nr === nr);
  if (!k) return start();
  const i = D.kapitel.indexOf(k);
  const vor = D.kapitel[i - 1], nach = D.kapitel[i + 1];
  const kk = D.karten.filter(x => x.kapitel === nr).length;
  haupt.innerHTML = `<div class="wrap">
<header class="seitenkopf"><p class="leise" style="margin-bottom:6px">Kapitel ${nr}${k.stand ? ` · ${esc(k.stand)}` : ''}</p><h1>${esc(k.titel)}</h1></header>
${k.abschnitte.length > 1 ? `<nav class="abschnitte" aria-label="Abschnitte"><div class="chips">${k.abschnitte.map(a => `<a class="chip" href="#kapitel-${nr}" data-anker="${esc(a.id)}">${esc(a.titel)}</a>`).join('')}</div></nav>` : ''}
<article class="lesen">${k.html}</article>
<nav class="kap-unten" aria-label="Weiter">${vor ? `<a class="knopf zweit" href="#kapitel-${vor.nr}">${ic('arrow-left')} Kapitel ${vor.nr}</a>` : ''}${kk ? `<a class="knopf" href="#karten">${ic('layers')} ${kk} Karten</a>` : ''}${nach ? `<a class="knopf zweit" href="#kapitel-${nach.nr}">Kapitel ${nach.nr} ${ic('arrow-right')}</a>` : ''}</nav>
</div>`;
}

// ---------- Navigation und Eingaben ----------

const TABS = ['start', 'karten', 'quiz', 'fallen'];
function route() {
  const h = location.hash.slice(1) || 'start';
  const m = h.match(/^kapitel-(\d+)$/);
  stopUhr();
  try {
    if (m) zeigeKapitel(+m[1]);
    else ({ karten: zeigeKarten, quiz: zeigeQuiz, fallen: zeigeFallen }[h] || start)();
  } catch (e) {
    console.error(e);
    haupt.innerHTML = `<div class="wrap laden">Diese Ansicht hat einen Fehler: ${esc(e.message)}</div>`;
  }
  const tab = m ? 'start' : TABS.includes(h) ? h : 'start';
  for (const a of document.querySelectorAll('[data-tab]')) {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (anker) { document.getElementById(anker)?.scrollIntoView(); anker = null; } else scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const t = e.target.closest('a, button, #karte');
  if (!t) return;
  const d = t.dataset;
  if (t.matches('a[data-anker]')) {
    if (t.getAttribute('href') === (location.hash || '#start')) {
      e.preventDefault();
      document.getElementById(d.anker)?.scrollIntoView({ behavior: bewegung ? 'smooth' : 'auto' });
    } else anker = d.anker;
    return;
  }
  if (t.id === 'karte') { aufdecken(); return; }
  if (d.filter) { neuerDurchgang(d.filter); zeigeKarten(); return; }
  if ('aufdecken' in d) { aufdecken(); return; }
  if (d.bew) { bewerte(d.bew); return; }
  if (d.modus) { qmodus = d.modus; zeigeQuiz(); return; }
  if (d.los) { starteQuiz(d.los, qmodus); return; }
  if (d.opt && qlauf && !qlauf.ende) {
    const f = quizVon(qlauf.id).fragen[qlauf.reihe[qlauf.pos]];
    qlauf.antworten[f.nr] = d.opt; speichereLauf(); frage();
    document.querySelector(`[data-opt="${d.opt}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.aus && qlauf && !qlauf.ende) {
    const f = quizVon(qlauf.id).fragen[qlauf.reihe[qlauf.pos]];
    const a = qlauf.antworten[f.nr] || [null, null, null, null];
    a[+d.aus] = d.wert;
    qlauf.antworten[f.nr] = a; speichereLauf(); frage();
    document.querySelector(`[data-aus="${d.aus}"][data-wert="${d.wert}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.springe && qlauf && !qlauf.ende) { gehe(+d.springe); return; }
  if (d.zu) { const li = document.getElementById(`f-${d.zu}`); if (li) { li.querySelector('details').open = true; li.scrollIntoView({ behavior: bewegung ? 'smooth' : 'auto' }); } return; }
  if (d.sitzt) { vergissFehler(d.sitzt); zeigeFallen(); return; }
  if (d.q && qlauf) {
    const q = quizVon(qlauf.id);
    const f = q.fragen[qlauf.reihe[qlauf.pos]];
    if (d.q === 'weiter') gehe(qlauf.pos + 1);
    else if (d.q === 'zurueck') gehe(qlauf.pos - 1);
    else if (d.q === 'pruefen') {
      qlauf.geprueft[f.nr] = true; speichereLauf(); frage();
      document.querySelector('.erklaerung')?.scrollIntoView({ block: 'nearest', behavior: bewegung ? 'smooth' : 'auto' });
    } else if (d.q === 'abgeben') {
      const ohne = qlauf.reihe.some(i => !vollstaendig(q.fragen[i], qlauf.antworten[q.fragen[i].nr]));
      if (ohne && qlauf.modus === 'pruefung') { qlauf.bestaetigen = true; frage(); } else abgeben(false);
    } else if (d.q === 'jetzt-abgeben') abgeben(false);
    else if (d.q === 'erste-offene') gehe(qlauf.reihe.findIndex(i => !vollstaendig(q.fragen[i], qlauf.antworten[q.fragen[i].nr])));
    else if (d.q === 'falsche') starteQuiz(qlauf.id, 'ueben', qlauf.reihe.filter(i => punkte(q.fragen[i], qlauf.antworten[q.fragen[i].nr]) < 1));
    else if (d.q === 'neu') { qlauf = null; speichereLauf(); zeigeQuiz(); scrollTo(0, 0); }
  }
});

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const imKnopf = e.target.closest?.('button, a, input, summary');
  const h = location.hash.slice(1);
  if (h === 'karten' && lauf) {
    if ((e.key === ' ' || e.key === 'Enter') && !imKnopf && !lauf.offen) { e.preventDefault(); aufdecken(); }
    else if (lauf.offen && ['1', 'ArrowLeft'].includes(e.key)) bewerte('nochmal');
    else if (lauf.offen && e.key === '2') bewerte('unsicher');
    else if (lauf.offen && ['3', 'ArrowRight'].includes(e.key)) bewerte('gewusst');
  }
});

function laden(warm) {
  const fertig = daten => {
    D = daten;
    boxen = S.lesen('boxen', {});
    fehler = S.lesen('fehler', []);
    ergebnisse = S.lesen('ergebnisse', {});
    qlauf = warm.qlauf ?? S.lesen('quizlauf', null);
    lauf = warm.lauf ?? null;
    if (qlauf && !quizVon(qlauf.id)) qlauf = null;
    if (lauf && lauf.reihe.some(id => !karte(id))) lauf = null;
    const c = document.getElementById('countdown');
    if (c) { c.textContent = countdown(); c.hidden = !c.textContent; }
    addEventListener('hashchange', route);
    route();
  };
  fetch('daten.json').then(async r => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    if (!r.body) return r.json();
    const leser = r.body.getReader();
    const teile = [];
    let n = 0;
    for (;;) {
      const { done, value } = await leser.read();
      if (done) break;
      teile.push(value);
      n += value.length;
      const l = haupt.querySelector('.laden');
      if (l) l.textContent = `Inhalte werden geladen: ${Math.round(n / 1024)} KB`;
    }
    return JSON.parse(await new Blob(teile).text());
  }).then(fertig, e => {
    haupt.innerHTML = `<div class="wrap laden">Die Inhalte liessen sich nicht laden (${esc(e.message)}).</div>`;
  });
}

window.claude?.hot?.snapshot?.(() => ({ qlauf, lauf }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => laden(d || {}));
else laden(window.claude?.hot?.data ?? {});
}
