// Lernseite eines Moduls im Lernportal: Start, Trainer, Karten, Quiz, Fallen und Kapitel aus daten.json.
// Fortschritt (Fächer der Karten, Trainer, Ergebnisse, Fehler, laufendes Quiz) bleibt nur in diesem Browser.
// Den Trainer gibt es, wenn der Vault <modul>/web/trainer hat: gen.js erzeugt die Aufgaben erst hier im Browser.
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
let flauf = null;     // Formeln abfragen: Durchgang wie bei den Karten
let FX = [];          // alle Formeln der Formelsammlung mit Bereich und Karte
let qlauf = null;     // laufendes oder fertiges Quiz
let qmodus = 'pruefung';
let qwahl = null;     // gewähltes Quiz
let anker = null;
let uhr = null;
let tp = null;        // Trainer, bleibt gespeichert: Stufe, Themenwahl, Fortschritt, offene Fehler, gesehene Erklärungen, Zeiten
let tz = null;        // Trainer, nur diese Sitzung: Ansicht, Aufgabe, Warteschlange, Zähler von heute
let tuhr = null;
let wahl = null;      // Meine Themen: gewählte Themen-IDs als Set, null heisst alle
let eigenQ = null;    // eigene Prüfung oder Wiederholung: Fragen aus mehreren Quiz, gebaut aus qlauf.eigen
let entwurf = null;   // gezogene Fragen der eigenen Prüfung, bis sie startet

const S = {
  schluessel: k => `lernen-${D ? D.modul.kuerzel : 'modul'}-${k}`,
  lesen(k, std) { try { const v = localStorage.getItem(this.schluessel(k)); return v ? JSON.parse(v) : std; } catch { return std; } },
  schreiben(k, v) { try { localStorage.setItem(this.schluessel(k), JSON.stringify(v)); } catch { /* ohne Speicher geht es auch */ } },
  entfernen(k) { try { localStorage.removeItem(this.schluessel(k)); } catch { /* ohne Speicher geht es auch */ } },
};

// ---------- Hilfen ----------

const heute = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const tagAus = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
// Prüfung: Lernen geht ohne. Wer eine Prüfung einträgt, bekommt sie im Kopf, den Countdown und einen Plan, der vor
// dem Prüfungstag endet. Gespeichert nur in diesem Browser unter lernen-<kuerzel>-pruefung als { datum: 'JJJJ-MM-TT' };
// ohne Eintrag (oder leer, wie früher «keine Prüfung») gibt es keine. Das Datum aus den Notizen ist nur ein Vorschlag.
// Die Modulwahl (start.js) liest denselben Schlüssel.
const ISO = /^\d{4}-\d{2}-\d{2}$/;
let terminForm = false;
let terminVon = 'liste'; // wo das Formular geöffnet wurde: im Kopf («held») oder in der Liste «Die Prüfung»
function termin() {
  const e = S.lesen('pruefung', null);
  return { datum: e && typeof e.datum === 'string' && ISO.test(e.datum) ? e.datum : '' };
}
const datumLang = iso => tagAus(iso).toLocaleDateString('de-CH', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
// Gleiches Datum wie in den Notizen: deren Angabe (mit Zeit, ohne Kalenderwoche), sonst das Datum
const ohneKw = s => s.replace(/\s*\(KW \d+\)/, '');
function wannText(t = termin()) {
  if (!t.datum) return '';
  return t.datum === D.pruefung.datum && D.pruefung.wann ? ohneKw(D.pruefung.wann) : datumLang(t.datum);
}
function countdown() {
  const { datum } = termin();
  if (!datum) return '';
  const n = Math.round((tagAus(datum) - heute()) / 864e5);
  return n < 0 ? 'Prüfung vorbei' : n === 0 ? 'Prüfung heute' : n === 1 ? 'Prüfung morgen' : `Prüfung in ${n} Tagen`;
}
function zeigeCountdown() {
  const c = document.getElementById('countdown');
  if (!c) return;
  const t = countdown();
  // Auf schmalen Handys steht nur «heute» oder «in 3 Tagen»; «Prüfung» bleibt für Screenreader im Text
  c.innerHTML = t.replace(/^Prüfung /, '<span class="wort">Prüfung </span>');
  c.hidden = !t;
}
function terminZeile(t) {
  const notizen = D.pruefung.datum ? ohneKw(D.pruefung.wann || datumLang(D.pruefung.datum)) : '';
  if (terminForm) {
    // Vorschlag im Feld: das eigene Datum, sonst das aus den Notizen, wenn es noch kommt
    const wert = t.datum || (D.pruefung.datum && D.pruefung.datum >= isoVon(heute()) ? D.pruefung.datum : '');
    return `<div class="termin offen"><dt><label for="eigen-datum">Wann</label></dt><dd>
      <form class="termin-form" data-form="termin">
        <input type="date" id="eigen-datum" name="datum" value="${esc(wert)}" required aria-describedby="termin-hilfe">
        <div class="knopfreihe"><button class="knopf klein" type="submit">Speichern</button><button class="knopf klein zweit" type="button" data-termin="abbrechen">Abbrechen</button></div>
        <p class="leise" id="termin-hilfe">Gilt nur in diesem Browser.${notizen ? ` In den Notizen steht ${esc(notizen)}.` : ''}</p>
        ${t.datum ? '<button class="textknopf" type="button" data-termin="austragen">Prüfung austragen</button>' : ''}
      </form></dd></div>`;
  }
  const text = t.datum ? wannText(t) : notizen ? `${notizen}, nicht eingetragen` : 'nicht eingetragen';
  return `<div class="termin"><dt>Wann</dt><dd><span>${esc(text)}</span><button class="textknopf" type="button" data-termin="aendern" aria-label="Prüfung ${t.datum ? 'ändern' : 'eintragen'}">${t.datum ? 'Ändern' : 'Eintragen'}</button></dd></div>`;
}
const datumKurz = ms => new Date(ms).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
const mischen = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const zahlLi = h => (String(h).match(/<li>/g) || []).length;
const karte = id => D.karten.find(k => k.id === id);
const quizVon = id => (eigenQ && eigenQ.id === id ? eigenQ : D.quiz.find(q => q.id === id));
const quizFrage = (qid, nr) => D.quiz.find(q => q.id === qid)?.fragen.find(f => f.nr === nr);
const quizTitel = id => (id === 'eigen' ? 'Eigene Prüfung' : quizVon(id)?.titel);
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
  e.key = e.art === 'quiz' ? `quiz:${e.quiz}:${e.nr}` : `${e.art}:${e.id}`;
  e.d = Date.now();
  e.s = 0;
  e.f = planTag(PLAN_FEHLER[0]);
  fehler = [e, ...fehler.filter(x => x.key !== e.key)];
  S.schreiben('fehler', fehler);
}
function vergissFehler(key) {
  const n = fehler.length;
  fehler = fehler.filter(x => x.key !== key);
  if (fehler.length !== n) S.schreiben('fehler', fehler);
}

// ---------- Themen und Wiederholen ----------
// Meine Themen (lernen-<kürzel>-themen, ohne Eintrag alle): Karten, Trainer, eigene Prüfung und «Heute» nehmen nur
// Inhalte dieser Themen. Jede Karte, Frage und Trainer-Aufgabe trägt ihre Themen in th, der Bau leitet sie ab.
const themen = () => D.themen || [];
const imThema = x => !wahl || !x?.th || x.th.some(t => wahl.has(t));
const themaText = id => { const t = themen().find(x => x.id === id); return t ? `${t.kurz} ${t.name}` : ''; };
const wahlText = () => (wahl ? `${wahl.size} von ${themen().length} Themen` : `Alle ${themen().length} Themen`);
const themenLink = () => (wahl ? `<p class="themen-zeile">${esc(wahlText())} gewählt · <a href="#start" data-anker="meine-themen">Ändern</a></p>` : '');
const themenLeer = was => leer(`Keine ${was} zu deinen Themen`, `Gewählt sind ${wahlText()}. Wähle weitere Themen oder alle.`, '<a class="knopf" href="#start" data-anker="meine-themen">Themen wählen</a>');
function wahlLesen() {
  const ids = themen().map(t => t.id);
  const w = S.lesen('themen', null);
  const g = Array.isArray(w) ? ids.filter(id => w.includes(id)) : [];
  wahl = g.length && g.length < ids.length ? new Set(g) : null;
}
function wahlSetzen(ids) {
  wahl = ids.length && ids.length < themen().length ? new Set(ids) : null;
  if (wahl) S.schreiben('themen', [...wahl]); else S.entfernen('themen');
  lauf = null;
  flauf = null;
  entwurf = null;
  if (tz) tz.queue = [];
}
// Ein Thema an oder aus; das letzte gewählte bleibt
// «Alle» oder ein Thema an und aus. Ohne gewähltes Thema, oder mit allen, gelten alle.
function themaKlick(id) {
  const w = new Set(id === 'alle' ? [] : wahl || []);
  if (id !== 'alle') { if (w.has(id)) w.delete(id); else w.add(id); }
  wahlSetzen(themen().map(x => x.id).filter(x => w.has(x)));
  const y = scrollY;
  (location.hash === '#formeln' ? zeigeFormeln : start)();
  scrollTo(0, y);
  document.querySelector(`[data-mthema="${id}"]`)?.focus({ preventScroll: true });
}

// Wiederholen nach Plan. Karten nach 1, 3, 7, 14 und 30 Tagen: Nochmal und Unsicher morgen, Gewusst eine Stufe weiter
// (eine neue Karte in 3 Tagen, vor ihrem Termin gewusst bleibt die Stufe). Fehler aus Quiz und Trainer nach 1, 3 und
// 7 Tagen, danach sitzen sie. f ist der Tag (JJJJ-MM-TT), ab dem etwas fällig ist; kein Abstand reicht über die Prüfung.
const PLAN_KARTEN = [1, 3, 7, 14, 30];
const PLAN_FEHLER = [1, 3, 7];
const isoVon = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inTagen = (n, von = heute()) => isoVon(new Date(von.getFullYear(), von.getMonth(), von.getDate() + n));
const faellig = e => !!e?.f && e.f <= isoVon(heute());
const pruefungAktiv = () => { const { datum } = termin(); return !!datum && datum >= isoVon(heute()); };
function planTag(n) {
  const f = inTagen(n);
  const { datum } = termin();
  if (!datum || datum <= isoVon(heute())) return f;
  // Spätestens am Tag vor der Prüfung, ist sie schon morgen, am Prüfungstag
  const grenze = [inTagen(-1, tagAus(datum)), inTagen(1)].sort()[1];
  return f < grenze ? f : grenze;
}
const wannWieder = f => (!f ? '' : f <= isoVon(heute()) ? 'heute fällig' : f === inTagen(1) ? 'morgen wieder'
  : `wieder am ${tagAus(f).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' })}`);
// Stand von vor dem Plan: Karten nach ihrem Fach ab der letzten Bewertung, Fehler einen Tag nach dem Fehler
function planNachholen() {
  let k = 0, f = 0, tr = 0;
  for (const e of Object.values(boxen)) if (!e.f && e.t) { e.s = e.b >= 4 ? 2 : e.b === 3 ? 1 : 0; e.f = inTagen(PLAN_KARTEN[e.s], new Date(e.t)); k++; }
  for (const e of fehler) if (!e.f) { e.s = 0; e.f = inTagen(1, new Date(e.d || Date.now())); f++; }
  for (const e of Object.values(tp.fehler)) if (!e.f) { e.s = 0; e.f = isoVon(heute()); tr++; }
  if (k) S.schreiben('boxen', boxen);
  if (f) S.schreiben('fehler', fehler);
  if (tr) speichereTrainer();
}
// Richtig beantwortet: ist der Fehler fällig, rückt er im Plan weiter, nach dem dritten Mal sitzt er
function fehlerRichtig(key) {
  const e = fehler.find(x => x.key === key);
  if (!e || !faellig(e)) return;
  e.s = (e.s || 0) + 1;
  if (e.s >= PLAN_FEHLER.length) { vergissFehler(key); return; }
  e.f = planTag(PLAN_FEHLER[e.s]);
  S.schreiben('fehler', fehler);
}
// Trainer: offen ist ein Aufgabentyp, der heute noch sauber gelöst werden muss (n) oder fällig ist
const trainerOffen = e => e.n > 0 || faellig(e);
const trainerFehler = test => (D.trainer ? Object.keys(tp.fehler).filter(g => {
  const e = tp.fehler[g], th = themaVon(e.thema);
  return th && imThema(th) && test(e);
}) : []);
function heuteFaellig() {
  const karten = D.karten.filter(k => imThema(k) && faellig(boxen[k.id]));
  const formeln = FX.filter(f => imThema(f) && faellig(boxen[f.id]));
  const fragen = fehler.filter(e => { const f = e.art === 'quiz' && faellig(e) && quizFrage(e.quiz, e.nr); return f && imThema(f); });
  const trainer = trainerFehler(faellig);
  return { karten, formeln, fragen, trainer, n: karten.length + formeln.length + fragen.length + trainer.length };
}
const geheZu = h => { if (location.hash === `#${h}`) route(); else location.hash = h; };
// «Heute wiederholen»: zuerst die fälligen Karten, dann die Formeln, dann die Fragen, dann der Trainer
function heuteStarten(art) {
  const h = heuteFaellig();
  const was = art || (h.karten.length ? 'karten' : h.formeln.length ? 'formeln' : h.fragen.length ? 'quiz' : h.trainer.length ? 'trainer' : '');
  if (was === 'karten') { neuerDurchgang('faellig'); geheZu('karten'); }
  else if (was === 'formeln') { neuerDurchgang('faellig', 'formeln'); geheZu('abfragen'); }
  else if (was === 'quiz') {
    if (!(qlauf && !qlauf.ende) && h.fragen.length) starteQuiz('wiederholen', 'ueben', null, { art: 'wiederholen', refs: h.fragen.map(e => [e.quiz, e.nr]) });
    geheZu('quiz');
  } else if (was === 'trainer') { tz.starte = true; tz.ansicht = 'start'; geheZu('trainer'); }
}

// Eigene Prüfung: Fragen aus Quiz und Generalprobe der gewählten Themen, so viele, wie in 85 Prozent der Dauer passen
// (Zeit pro Frage aus der Generalprobe, sonst Dauer des Quiz durch Anzahl Fragen). Abwechselnd aus jedem Thema
// gezogen, dann nach Thema und Quelle geordnet. Gespeichert werden nur Verweise [Quiz, Nummer] in qlauf.eigen.
const DAUERN = [10, 20, 30, 45, 60, 90];
function dauerWahl() {
  const g = S.lesen('dauer', null);
  if (DAUERN.includes(g)) return g;
  const z = ((D.pruefung.zeilen.find(x => x[0] === 'Dauer') || [])[1] || '');
  const m = (+(z.match(/\d+/) || [])[0] || 0) * (/stunde/i.test(z) ? 60 : 1);
  return m ? DAUERN.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)) : 30;
}
function pruefungZiehen(dauer) {
  const ordnung = id => themen().findIndex(x => x.id === id);
  const pool = [];
  D.quiz.forEach((q, qi) => {
    const proFrage = q.minuten && q.fragen.length ? q.minuten / q.fragen.length : 2;
    for (const f of q.fragen) {
      if (!imThema(f)) continue;
      const th = (f.th || []).find(x => !wahl || wahl.has(x)) ?? '';
      pool.push({ ref: [q.id, f.nr], min: f.min || proFrage, th, ord: [ordnung(th), qi, f.nr] });
    }
  });
  const budget = dauer * 0.85;
  const stapel = new Map();
  for (const x of mischen(pool)) { if (!stapel.has(x.th)) stapel.set(x.th, []); stapel.get(x.th).push(x); }
  const gezogen = [];
  let zeit = 0, voll = false;
  for (let weiter = true; weiter;) {
    weiter = false;
    for (const s of mischen([...stapel.values()])) {
      const x = s.shift();
      if (!x) continue;
      weiter = true;
      if (gezogen.length && zeit + x.min > budget) { voll = true; continue; }
      gezogen.push(x);
      zeit += x.min;
    }
  }
  gezogen.sort((a, b) => a.ord[0] - b.ord[0] || a.ord[1] - b.ord[1] || a.ord[2] - b.ord[2]);
  // Reichen die Fragen nicht für die Dauer, wird die Zeit kürzer (auf 5 Minuten gerundet)
  const minuten = voll ? dauer : Math.min(dauer, Math.max(5, Math.ceil(zeit / 0.85 / 5) * 5));
  return { dauer, minuten, zeit, refs: gezogen.map(x => x.ref), themen: new Set(gezogen.map(x => x.th)).size };
}
// Ein Quiz aus Verweisen: eigene Prüfung (mit Zeit, Punkte pro Aufgabe) oder Wiederholen (Üben, ohne Zeit)
function eigenBauen(def) {
  const fragen = [];
  for (const [qid, nr] of def?.refs || []) {
    const f = quizFrage(qid, nr);
    if (f) fragen.push({ ...f, nr: fragen.length + 1, quelle: [qid, nr] });
  }
  if (!fragen.length) return null;
  const w = def.art === 'wiederholen';
  return { id: w ? 'wiederholen' : 'eigen', titel: w ? 'Wiederholen' : 'Eigene Prüfung', minuten: w ? 0 : def.minuten || def.dauer, fragen, gewichtet: !w, zusammen: true };
}

// ---------- Startseite des Moduls ----------

// Knöpfe von Meine Themen: auf der Startseite alle Themen, bei den Formeln die Themen mit Formeln
const themenKnoepfe = liste => `<div class="themen" role="group" aria-label="Meine Themen">
    <button class="thema" data-mthema="alle" aria-pressed="${!wahl}">${ic('check')}Alle</button>
    ${liste.map(x => `<button class="thema" data-mthema="${esc(x.id)}" aria-pressed="${!!wahl?.has(x.id)}">${ic('check')}<span class="nr">${esc(x.kurz)}</span> ${esc(x.name)}${x.labor ? ' <span class="labor">Labor</span>' : ''}</button>`).join('')}
  </div>`;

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
  const aktiv = pruefungAktiv();
  const kl = D.karten.filter(imThema);
  const n = kl.length;
  const k = kartenStand(kl);
  const tr = D.trainer;
  const tth = tr ? tr.themen.filter(imThema) : [];
  // Generalproben (gp aus dem Bau): meist eine, bei Modulen aus mehreren Teilen eine pro Teil (AN 1 bis 3)
  const gps = D.quiz.filter(x => x.gp);
  const gp = gps[0];
  const q = gp || D.quiz[0];
  const volle = q ? volleLaeufe(q) : [];
  const best = volle.length ? Math.max(...volle.map(r => r.p)) : null;
  const max = q ? maxPunkte(q.fragen) : 0;
  const letzte = volle.at(-1);
  const tf = tr ? Object.keys(tp.fehler).length : 0;
  const sitzt = tth.filter(t => fortVon(t.id, tp.stufe).serie >= 3).length;
  const geuebt = tth.filter(t => fortVon(t.id, tp.stufe).n).length;
  const h = heuteFaellig();
  const nt = themen().length;
  const zeile = (href, icon, name, neben, extra = '') => `<li><a class="zeile" href="${href}"${extra}><span class="rund">${ic(icon)}</span><span class="text"><span class="name">${esc(name)}</span><span class="neben">${esc(neben)}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`;
  // Im Kopf nur kurze Angaben, alles Weitere in der Liste «Die Prüfung». Ohne anstehende Prüfung: was es zu lernen gibt.
  const kurz = p.zeilen.filter(z => ['Dauer', 'Form', 'Hilfsmittel'].includes(z[0])).map(z => z[1]);
  const t = termin();
  const nFragen = D.quiz.reduce((s, x) => s + x.fragen.length, 0);
  const gewaehlt = wahl && `${wahl.size} von ${nt} Themen gewählt`;
  const fakten = (aktiv
    ? [wannText(t).replace(/\s*\(.*\)/, ''), ...(kurz.every(z => z.length <= 32) ? kurz : []), gewaehlt]
    : [gewaehlt || (nt > 1 && `${nt} Themen`), D.karten.length && `${D.karten.length} Karten`, nFragen && `${nFragen} Quizfragen`]).filter(Boolean);
  const fallen = D.kapitel.reduce((s, x) => s + zahlLi(x.fallen), 0);
  const tests = D.kapitel.reduce((s, x) => s + zahlLi(x.schnelltests), 0);
  const laeuft = qlauf && !qlauf.ende && quizVon(qlauf.id);
  const quizText = laeuft
    ? `Läuft: ${laeuft.titel}, Frage ${qlauf.pos + 1} von ${qlauf.reihe.length}. Weitermachen.`
    : letzte ? `Zuletzt ${fmt(letzte.p)} am ${datumKurz(letzte.d)}, ${volle.length} ${volle.length === 1 ? 'Durchgang' : 'Durchgänge'}.` : q ? `Noch kein Durchgang. ${q.fragen.length} Fragen in ${q.minuten} Minuten.` : '';
  const alleFehler = fehler.length + tf;
  const werte = [
    tth.length && `<a class="wert" href="#trainer"><span class="zahl">${sitzt}<small>von ${tth.length}</small></span><b>Themen sitzen</b>
      <div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * sitzt / tth.length}%"></i></div>
      <p>Stufe ${tp.stufe} ${STUFEN[tp.stufe]} · ${geuebt} geübt</p></a>`,
    n && `<a class="wert" href="#karten"><span class="zahl">${k.sicher}<small>von ${n}</small></span><b>Karten sicher</b>
      <div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * k.sicher / n}%"></i><i class="b-unsicher" style="width:${100 * k.unsicher / n}%"></i><i class="b-nochmal" style="width:${100 * k.nochmal / n}%"></i></div>
      <p>${h.karten.length ? `${h.karten.length} heute fällig · ` : ''}${k.neu} neu · ${k.unsicher} unsicher · ${k.nochmal} nochmal</p></a>`,
    q && `<a class="wert" href="#quiz" data-qwahl="${esc(q.id)}"><span class="zahl">${best === null ? `${max}<small>Punkte</small>` : `${fmt(best)}<small>von ${max}</small>`}</span><b>${esc(q.titel)}: ${best === null ? 'noch offen' : 'Bestwert'}</b>
      <div class="balken" aria-hidden="true"><i class="b-richtig" style="width:${best === null ? 0 : 100 * best / max}%"></i></div><p>${esc(quizText)}</p></a>`,
    `<a class="wert" href="#fallen"><span class="zahl">${alleFehler}</span><b>Offene Fehler</b>
      <p>${alleFehler ? `${tf ? `${tf} im Trainer, ${fehler.length} aus Quiz und ${FX.length ? 'Karten oder Formeln' : 'Karten'}. ` : ''}${aktiv ? 'Am Prüfungstag zuerst diese, dann die Fallen.' : 'Sie kommen nach 1, 3 und 7 Tagen wieder.'}` : 'Sie sammeln sich hier aus Trainer, Quiz und Karten.'}</p></a>`,
  ].filter(Boolean);
  // Erster Knopf: was heute fällig ist, sonst Trainer oder Karten. Zweiter: Generalprobe vor der Prüfung, sonst eigene Prüfung.
  const erster = h.n ? `<button class="knopf" data-heute="">${ic('rotate-ccw')} Heute wiederholen <span class="anzahl">${h.n}<span class="sr-only"> fällig</span></span></button>`
    : tth.length ? `<a class="knopf" href="#trainer">${ic('dumbbell')} Trainer</a>` : n ? `<a class="knopf" href="#karten">${ic('layers')} Karten lernen</a>` : '';
  const zweiter = aktiv && gp ? `<a class="knopf zweit" href="#quiz" data-qwahl="${esc(gp.id)}">${ic('timer')} ${gps.length > 1 ? esc(gp.titel) : 'Generalprobe'}</a>`
    : nFragen ? `<a class="knopf zweit" href="#quiz" data-qwahl="eigen">${ic('timer')} Eigene Prüfung</a>` : '';
  const kuerzel = esc(D.modul.marke || D.modul.kuerzel.toUpperCase());
  haupt.innerHTML = `
<section class="held"><div class="wrap">
  <div>
    <p class="modul">${aktiv && D.modul.name ? `${kuerzel} · ${esc(D.modul.name)}` : kuerzel}</p>
    <h1>${esc(aktiv ? p.titel || 'Prüfung' : D.modul.name || D.modul.marke || D.modul.kuerzel.toUpperCase())}</h1>
    <p class="info"><span>${fakten.map(f => `<span class="fakt">${esc(f)}</span>`).join(' · ')}</span></p>
    <div class="knopfreihe">${erster}${zweiter}</div>
    ${aktiv ? '' : `<p class="held-termin"><button class="textknopf" type="button" data-termin="aendern" data-ort="held">${ic('calendar')}Prüfung eintragen</button></p>`}
  </div>
  ${bild()}
</div></section>
<section class="abschnitt"><div class="wrap">
  <h2>Dein Stand</h2>
  <div class="werte${werte.length === 4 ? ' vier' : ''}">${werte.join('')}</div>
</div></section>
${nt > 1 ? `<section class="abschnitt" id="meine-themen"><div class="wrap">
  <h2>Meine Themen</h2>
  <p class="leise themen-text">Karten, ${FX.length ? 'Formeln, ' : ''}Trainer, eigene Prüfung und «Heute wiederholen» nehmen nur die gewählten Themen. Gilt in diesem Browser.</p>
  ${themenKnoepfe(themen())}
  ${themen().some(x => x.labor) ? '<p class="leise themen-legende">«Labor» zählt nur fürs Labor. Trägst du eine Prüfung ein, wählt die App alle anderen Themen.</p>' : ''}
</div></section>` : ''}
<section class="abschnitt"><div class="wrap zwei">
  <div><h2>Lernen</h2><ul class="liste">
    ${tr ? zeile('#trainer', 'dumbbell', 'Trainer', `${tth.length === tr.themen.length ? tr.themen.length : `${tth.length} von ${tr.themen.length}`} Themen in 3 Stufen · neue Zahlen bei jeder Aufgabe`) : ''}
    ${D.karten.length ? zeile('#karten', 'layers', 'Karten', `${n} Karten · ${h.karten.length ? `${h.karten.length} heute fällig` : `${k.neu + k.nochmal + k.unsicher} zu üben`}`) : ''}
    ${D.formeln ? zeile('#formeln', 'sigma', 'Formelsammlung', `${FX.filter(imThema).length} Formeln · ${h.formeln.length ? `${h.formeln.length} heute fällig` : 'nachschlagen, drucken, abfragen'}`) : ''}
    ${(D.nachschlagen || []).map(x => zeile(x.href, x.icon, x.name, x.text)).join('')}
    ${nFragen ? zeile('#quiz', 'timer', 'Eigene Prüfung', 'Aus Quiz und Generalprobe deiner Themen · Dauer wählbar', ' data-qwahl="eigen"') : ''}
    ${D.quiz.map(x => zeile('#quiz', x.gewichtet ? 'timer' : 'list-checks', x.titel, `${x.fragen.length} Fragen · ${x.minuten} Minuten · ${x.gewichtet ? `${maxPunkte(x.fragen)} Punkte` : 'Einfachauswahl und Kprim'}`, ` data-qwahl="${esc(x.id)}"`)).join('')}
    ${zeile('#fallen', 'triangle-alert', 'Fallen und Schnelltests', `${fallen} Fallen · ${tests} Schnelltests · ${alleFehler} eigene Fehler`)}
  </ul></div>
  <div><h2>Kapitel</h2><ul class="liste">
    ${D.kapitel.map(x => `<li><a class="zeile" href="#kapitel-${x.nr}"><span class="rund nr">${x.nr}</span><span class="text"><span class="name">${esc(x.titel)}</span><span class="neben">${esc([x.stand, `${x.abschnitte.length} Abschnitte`].filter(Boolean).join(' · '))}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`).join('')}
  </ul><h2 class="danach" id="die-pruefung">Die Prüfung</h2><dl class="fakten">${terminZeile(t)}${p.zeilen.map(z => `<div><dt>${esc(z[0])}</dt><dd>${esc(z[1])}</dd></div>`).join('')}</dl></div>
</div></section>`;
}

// ---------- Karten und Formeln abfragen ----------
// Zwei Stapel mit gleichem Ablauf und gleichem Plan: die Karten und die Formeln der Formelsammlung (Name lesen, Formel
// aufschreiben, aufdecken). Jeder hat seinen eigenen Durchgang, bewertet wird in boxen (IDs «k…» und «f-…»).
const STAPEL = {
  karten: {
    titel: 'Karten', viele: 'Karten', eine: 'Karte', fehler: 'karte', alle: () => D.karten, item: id => karte(id),
    text: 'Antwort zuerst im Kopf oder auf Papier, dann aufdecken und ehrlich bewerten. Gewusste Karten kommen nach 3, 7, 14 und 30 Tagen wieder, die anderen morgen.',
    leer: () => leer('Noch keine Karten', 'Karten entstehen aus den Karten-Dateien im Vault.', '<a class="knopf" href="#start">Zum Start</a>'),
    kopf: k => `Kapitel ${k.kapitel} · ${esc(k.gruppe)}`, frage: k => k.frage, antwort: k => k.antwort,
  },
  formeln: {
    titel: 'Formeln abfragen', viele: 'Formeln', eine: 'Formel', fehler: 'formel', alle: () => FX, item: id => formelVon(id),
    text: 'Name lesen, Formel im Kopf oder auf Papier aufschreiben, dann aufdecken und ehrlich bewerten. Gewusste Formeln kommen nach 3, 7, 14 und 30 Tagen wieder, die anderen morgen.',
    leer: () => leer('Noch keine Formeln', 'Formeln entstehen aus formeln.md im Vault.', '<a class="knopf" href="#start">Zum Start</a>'),
    kopf: f => `${esc(f.gruppe)} · ${esc(f.karte)}`, frage: f => `Formel für<span class="f-name">${esc(f.name)}</span>`,
    antwort: f => `${f.html}${zeichenHtml(f.k)}${hinweisHtml(f.k)}`,
  },
};
const laufVon = art => (art === 'formeln' ? flauf : lauf);
const setzeLauf = (art, l) => { if (art === 'formeln') flauf = l; else lauf = l; };
// Der Stapel, der gerade zu sehen ist
const stapelArt = () => (location.hash === '#abfragen' ? 'formeln' : 'karten');

function neuerDurchgang(filter, art = 'karten') {
  let liste = STAPEL[art].alle().filter(imThema);
  if (filter === 'schwierig') liste = liste.filter(k => [1, 2].includes(fach(k.id)));
  else if (filter === 'faellig') liste = liste.filter(k => faellig(boxen[k.id]));
  else if (filter !== 'alle') liste = liste.filter(k => k.gruppe === filter);
  const rang = k => [1, 0, 2, 3, 4][fach(k.id)];
  const reihe = mischen(liste).sort((a, b) => rang(a) - rang(b)).map(k => k.id);
  setzeLauf(art, { filter, reihe, pos: 0, offen: false, animieren: false, zahlen: { gewusst: 0, unsicher: 0, nochmal: 0 } });
}

const zeigeKarten = () => zeigeStapel('karten');
const zeigeAbfragen = () => zeigeStapel('formeln');
function zeigeStapel(art) {
  const st = STAPEL[art];
  const kopf = `<header class="seitenkopf">${art === 'formeln' ? `<p class="zurueck-link"><a href="#formeln">${ic('arrow-left')} Formelsammlung</a></p>` : ''}<h1>${st.titel}</h1>`;
  if (!st.alle().length) {
    haupt.innerHTML = `<div class="wrap">${kopf}</header>${st.leer()}</div>`;
    return;
  }
  const basis = st.alle().filter(imThema);
  if (!basis.length) {
    haupt.innerHTML = `<div class="wrap">${kopf}</header>${themenLeer(st.viele)}</div>`;
    return;
  }
  const nf = basis.filter(k => faellig(boxen[k.id])).length;
  if (!laufVon(art)) neuerDurchgang(nf ? 'faellig' : 'alle', art);
  const l = laufVon(art);
  const gruppen = [...new Set(basis.map(k => k.gruppe))];
  const schwierig = basis.filter(k => [1, 2].includes(fach(k.id))).length;
  const chips = [...(nf || l.filter === 'faellig' ? [['faellig', 'Heute fällig', nf]] : []), ['alle', 'Alle', basis.length],
    ...(schwierig ? [['schwierig', 'Schwierige', schwierig]] : []), ...gruppen.map(g => [g, g, basis.filter(k => k.gruppe === g).length])];
  const fertig = l.pos >= l.reihe.length;
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
${kopf}<p>${st.text}</p>${themenLink()}</header>
<div class="chips" role="group" aria-label="${st.viele} auswählen">${chips.map(([w, t, z]) => `<button class="chip" data-filter="${esc(w)}" aria-pressed="${l.filter === w}">${esc(t)} <span class="zahl">${z}</span></button>`).join('')}</div>
${fertig ? kartenFertig(schwierig, art) : kartenStapel(art)}
</div></div>`;
  const vorne = document.getElementById('karte');
  if (vorne && l.animieren && bewegung) requestAnimationFrame(() => requestAnimationFrame(() => vorne.classList.remove('neu')));
  else if (vorne) vorne.classList.remove('neu');
  l.animieren = false;
  if (vorne) wischen(vorne, art);
}

function kartenStapel(art) {
  const st = STAPEL[art], l = laufVon(art);
  const k = st.item(l.reihe[l.pos]);
  const rest = l.reihe.length - l.pos;
  return `<div class="fortschritt"><span class="zahl">${l.pos + 1} von ${l.reihe.length}</span><div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * l.pos / l.reihe.length}%"></i></div></div>
<div class="stapel">
  ${rest > 2 ? '<div class="karte hinten h2" aria-hidden="true"></div>' : ''}${rest > 1 ? '<div class="karte hinten h1" aria-hidden="true"></div>' : ''}
  <article class="karte vorne neu" id="karte" tabindex="0" aria-label="${st.eine}, ${l.offen ? 'aufgedeckt' : 'tippen zum Aufdecken'}">
    <p class="k-gruppe"><span>${st.kopf(k)}</span><span>${FACH[fach(k.id)]}</span></p>
    <div class="k-frage">${st.frage(k)}</div>
    ${l.offen ? `<div class="k-antwort">${st.antwort(k)}</div><p class="k-tipp">Wischen: rechts gewusst, links nochmal</p>` : '<p class="k-tipp">Tippen zum Aufdecken</p>'}
  </article>
</div>
<div class="aktionen">${l.offen ? `<div class="drei">
  <button class="knopf nochmal" data-bew="nochmal">Nochmal <span class="taste">1</span></button>
  <button class="knopf unsicher" data-bew="unsicher">Unsicher <span class="taste">2</span></button>
  <button class="knopf gewusst" data-bew="gewusst">Gewusst <span class="taste">3</span></button></div>`
    : `<button class="knopf" data-aufdecken>${ic('eye')} Aufdecken <span class="taste">Leertaste</span></button>`}</div>`;
}

function kartenFertig(schwierig, art) {
  const st = STAPEL[art], l = laufVon(art);
  const z = l.zahlen;
  const h = heuteFaellig();
  const morgen = st.alle().filter(k => imThema(k) && boxen[k.id]?.f === inTagen(1)).length;
  const leerLauf = !l.reihe.length;
  const andere = art === 'karten' ? 'formeln' : 'karten', ha = h[andere].length;
  // Nur der erste Knopf ist hervorgehoben: zuerst, was heute noch fällig ist
  const knoepfe = [
    h[art].length && `<button class="knopf" data-filter="faellig">Fällige ${st.viele} <span class="zahl">${h[art].length}</span></button>`,
    ha && `<button class="knopf" data-heute="${andere}">${ha} ${ha === 1 ? STAPEL[andere].eine : STAPEL[andere].viele} wiederholen</button>`,
    h.fragen.length && `<button class="knopf" data-heute="quiz">${h.fragen.length} ${h.fragen.length === 1 ? 'Frage' : 'Fragen'} wiederholen</button>`,
    h.trainer.length && `<button class="knopf" data-heute="trainer">Trainer: ${h.trainer.length} offen</button>`,
    schwierig && '<button class="knopf" data-filter="schwierig">Schwierige nochmals</button>',
    '<button class="knopf" data-filter="alle">Alle nochmals</button>',
    art === 'formeln' ? '<a class="knopf" href="#formeln">Zur Formelsammlung</a>' : D.quiz.length && '<a class="knopf" href="#quiz">Zum Quiz</a>',
  ].filter(Boolean).map((x, i) => (i ? x.replace('class="knopf"', 'class="knopf zweit"') : x));
  const text = (leerLauf ? `Alle fälligen ${st.viele} deiner Themen sind erledigt.` : `${z.gewusst} gewusst, ${z.unsicher} unsicher, ${z.nochmal}-mal nochmal.`)
    + (morgen ? ` Morgen ${morgen === 1 ? `kommt 1 ${st.eine}` : `kommen ${morgen} ${st.viele}`} wieder.` : '');
  return leer(leerLauf ? 'Heute ist nichts fällig' : 'Durchgang fertig', text, knoepfe.join(''));
}

function aufdecken(art = stapelArt()) {
  const l = laufVon(art);
  if (!l || l.offen || l.pos >= l.reihe.length) return;
  l.offen = true;
  zeigeStapel(art);
  document.querySelector('[data-bew="gewusst"]')?.focus({ preventScroll: true });
}

function bewerte(wie, art = stapelArt()) {
  const l = laufVon(art);
  if (!l || !l.offen) return;
  const id = l.reihe[l.pos];
  const alt = boxen[id];
  const b = fach(id);
  // Plan: Nochmal und Unsicher morgen; Gewusst eine Stufe weiter, eine neue Karte in 3 Tagen; vor dem Termin gewusst bleibt die Stufe
  const s = wie !== 'gewusst' ? 0 : !alt ? 1 : faellig(alt) ? Math.min((alt.s ?? 0) + 1, PLAN_KARTEN.length - 1) : alt.s ?? 1;
  boxen[id] = { b: wie === 'gewusst' ? Math.min(4, Math.max(3, b + 1)) : wie === 'unsicher' ? 2 : 1, t: Date.now(), s, f: planTag(PLAN_KARTEN[s]) };
  S.schreiben('boxen', boxen);
  l.zahlen[wie]++;
  const fa = STAPEL[art].fehler;
  if (wie === 'nochmal') { l.reihe.splice(Math.min(l.reihe.length, l.pos + 4), 0, id); merkeFehler({ art: fa, id }); }
  if (wie === 'gewusst') vergissFehler(`${fa}:${id}`);
  const el = document.getElementById('karte');
  const weiter = () => {
    const jetzt = laufVon(art);
    if (jetzt) { jetzt.pos++; jetzt.offen = false; jetzt.animieren = true; }
    zeigeStapel(art);
    document.getElementById('karte')?.focus({ preventScroll: true });
  };
  if (bewegung && el) { el.classList.add(wie === 'nochmal' ? 'weg-links' : 'weg-rechts'); setTimeout(weiter, 280); } else weiter();
}

function wischen(el, art) {
  let x0 = null, dx = 0;
  el.addEventListener('pointerdown', e => { if (!laufVon(art)?.offen || e.button) return; x0 = e.clientX; dx = 0; el.classList.add('zieht'); });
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
    if (Math.abs(dx) > 90) bewerte(dx > 0 ? 'gewusst' : 'nochmal', art);
  };
  el.addEventListener('pointerup', ende);
  el.addEventListener('pointercancel', ende);
}

// ---------- Formeln ----------
// Formelsammlung aus formeln.md: Karten nach Bereichen (Themen) zum Nachschlagen, Drucken über den Druckdialog des
// Browsers (A4, zwei Spalten, als PDF speichern geht auch offline) und Abfragen nach Plan. Zu sehen und gedruckt sind die
// Bereiche von Meine Themen, Bereiche ohne Nummer immer.
function formelnIndex() {
  FX = [];
  for (const b of D.formeln?.bereiche || []) {
    const gruppe = [b.nr, b.titel].filter(Boolean).join(' ');
    for (const k of b.karten) for (const f of k.formeln) FX.push({ id: f.id, name: f.name, html: f.html, th: b.th, gruppe, karte: k.titel, k });
  }
}
const formelVon = id => FX.find(f => f.id === id);
const zeichenHtml = k => (k.zeichen.length ? `<dl class="f-zeichen">${k.zeichen.map(z => `<div><dt>${z.z}</dt><dd>${z.t}</dd></div>`).join('')}</dl>` : '');
const hinweisHtml = k => (k.hinweis ? `<p class="f-hinweis">${ic('lightbulb')}<span><span class="sr-only">Hinweis: </span>${k.hinweis}</span></p>` : '');
const formelKarte = k => `<article class="f-karte"><h3>${esc(k.titel)}</h3>
<dl class="f-formeln">${k.formeln.map(f => `<div><dt>${esc(f.name)}</dt><dd>${f.html}</dd></div>`).join('')}</dl>${zeichenHtml(k)}${hinweisHtml(k)}</article>`;
const stand = iso => (ISO.test(iso || '') ? tagAus(iso).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
// Kopf und Fuss jeder Druckseite (Ränder von @page): Modul, Stand und Seitenzahl, nur solange die Formeln zu sehen sind
function druckRand(an) {
  let el = document.getElementById('druck-rand');
  if (!an) { el?.remove(); return; }
  if (!el) { el = document.createElement('style'); el.id = 'druck-rand'; document.head.append(el); }
  const css = t => `"${String(t).replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ')}"`;
  const st = stand(D.formeln.stand);
  el.textContent = `@page { @top-left { content: ${css(`${D.modul.kuerzel.toUpperCase()} · Formelsammlung`)}; }
  ${st ? `@top-right { content: ${css(`Stand ${st}`)}; }` : ''}
  @bottom-center { content: "Seite " counter(page) " von " counter(pages); } }`;
}

function zeigeFormeln() {
  const F = D.formeln;
  const kopf = '<header class="seitenkopf"><h1>Formelsammlung</h1>';
  if (!F) {
    haupt.innerHTML = `<div class="wrap">${kopf}</header>${leer('Noch keine Formelsammlung', 'Sie entsteht aus formeln.md im Vault.', '<a class="knopf" href="#start">Zum Start</a>')}</div>`;
    return;
  }
  const bereiche = F.bereiche.filter(imThema);
  const n = FX.filter(imThema).length;
  const nf = FX.filter(f => imThema(f) && faellig(boxen[f.id])).length;
  const mitFormeln = new Set(F.bereiche.flatMap(b => b.th || []));
  const liste = themen().filter(t => mitFormeln.has(t.id));
  const st = stand(F.stand);
  druckRand(true);
  haupt.innerHTML = `<div class="wrap formeln">
${kopf}<p class="f-druckzeile">${esc(D.modul.kuerzel.toUpperCase())}${D.modul.name ? ` · ${esc(D.modul.name)}` : ''}${st ? ` · Stand ${st}` : ''}</p>
${F.einleitung ? `<div class="f-einleitung">${F.einleitung}</div>` : ''}<p class="f-intro">Zum Nachschlagen, Drucken und Abfragen.</p>${liste.length > 1 ? '' : themenLink()}</header>
<div class="knopfreihe f-aktionen">
  ${n ? `<a class="knopf" href="#abfragen">${ic('layers')} Abfragen <span class="anzahl">${nf || n}<span class="sr-only"> ${nf ? 'fällig' : 'Formeln'}</span></span></a>` : ''}
  <button class="knopf zweit" type="button" data-drucken>${ic('printer')} Drucken</button>
</div>
${liste.length > 1 ? `<section class="f-auswahl" aria-labelledby="f-themen"><h2 id="f-themen">Meine Themen</h2>
  ${themenKnoepfe(liste)}
  <p class="leise">Die gleiche Wahl wie bei Karten und Quiz. Was hier zu sehen ist, druckst und fragst du ab.${liste.some(t => t.labor) ? ' «Labor» zählt nur fürs Labor.' : ''}</p>
</section>` : ''}
${bereiche.length ? bereiche.map(b => `<section class="f-bereich"><h2>${b.nr ? `<span class="nr">${esc(b.nr)}</span> ` : ''}${esc(b.titel)}${b.labor ? ' <span class="labor">Labor</span>' : ''}</h2>
${b.text ? `<div class="f-text">${b.text}</div>` : ''}<div class="f-karten">${b.karten.map(formelKarte).join('')}</div></section>`).join('') : themenLeer('Formeln')}
</div>`;
}

// ---------- Quiz ----------

// Anteil einer Frage: 1, 0.5 (Kprim mit drei richtigen) oder 0. Punkte: Anteil mal Punkte der Frage (sonst 1).
function anteil(f, a) {
  if (f.typ === 'einfach') return a === f.loesung ? 1 : 0;
  if (!a) return 0;
  const r = f.loesung.filter((x, i) => a[i] === x).length;
  return r === 4 ? 1 : r === 3 ? 0.5 : 0;
}
const punkte = (f, a) => anteil(f, a) * (f.pkt || 1);
const maxPunkte = fr => fr.reduce((s, f) => s + (f.pkt || 1), 0);
const volleLaeufe = q => (ergebnisse[q.id] || []).filter(r => r.max === maxPunkte(q.fragen));
const pktText = n => `${fmt(n)} ${n === 1 ? 'Punkt' : 'Punkte'}`;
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
  const eigen = qwahl === 'eigen';
  const q = eigen ? null : quizVon(qwahl) || D.quiz[0];
  const nf = heuteFaellig().fragen.length;
  haupt.innerHTML = `<div class="wrap"><div class="trainer q-start">
<header class="seitenkopf"><h1>Quiz</h1><p>Eine eigene Prüfung aus deinen Themen oder ein Quiz aus den Notizen.</p></header>
${nf ? `<div class="co co-tip"><p class="co-titel">${nf} ${nf === 1 ? 'Frage' : 'Fragen'} heute fällig</p><p>Falsch beantwortete Fragen kommen nach 1, 3 und 7 Tagen wieder, bis sie dreimal sitzen.</p>
<div class="knopfreihe"><button class="knopf" data-heute="quiz">${ic('rotate-ccw')} Jetzt wiederholen</button></div></div>` : ''}
<div class="modi" role="group" aria-label="Quiz">
  <button class="modus" data-qwahl="eigen" aria-pressed="${eigen}"><b>Eigene Prüfung</b><span>Aus Quiz und Generalprobe deiner Themen · Dauer wählbar</span></button>
  ${D.quiz.map(x => `<button class="modus" data-qwahl="${esc(x.id)}" aria-pressed="${!eigen && x.id === q.id}"><b>${esc(x.titel)}</b><span>${x.fragen.length} Fragen · ${x.minuten} Minuten${x.gewichtet ? ` · ${maxPunkte(x.fragen)} Punkte` : ''}</span></button>`).join('')}
</div>
${eigen ? eigeneStart() : quizStart(q)}
</div></div>`;
}

function quizStart(q) {
  const nk = q.fragen.filter(f => f.typ === 'kprim').length;
  const max = maxPunkte(q.fragen);
  const pk = q.fragen.map(f => f.pkt || 1);
  const plan = q.fragen.reduce((s, f) => s + (f.min || 0), 0);
  const bisher = (ergebnisse[q.id] || []).slice(-5).reverse();
  const regeln = [
    'Einfachauswahl: genau eine Antwort stimmt.',
    q.gewichtet ? 'Kprim: vier Aussagen, je richtig (R) oder falsch (F). Volle Punkte bei vier richtigen, halbe bei drei.'
      : 'Kprim: vier Aussagen, je richtig (R) oder falsch (F). 1 Punkt bei vier richtigen, 0.5 bei drei.',
    q.gewichtet && `${max} Punkte, je nach Aufgabe ${Math.min(...pk)} bis ${Math.max(...pk)}. ${q.fragen.length - nk} Einfachauswahl, ${nk} Kprim.`,
    plan && `Geplant sind etwa ${Math.round(plan)} Minuten, der Rest ist Reserve zum Kontrollieren.`,
    q.fragen.some(f => f.tipp) && 'Im Modus Üben gibt es zu jeder Aufgabe einen Tipp.',
    'Falsche Fragen landen bei den Fallen und kommen nach 1, 3 und 7 Tagen wieder.',
  ].filter(Boolean);
  return `<h2 class="klein">Modus</h2>
<div class="modi" role="group" aria-label="Modus">
  <button class="modus" data-modus="pruefung" aria-pressed="${qmodus === 'pruefung'}"><b>Prüfung</b><span>Die Zeit läuft, Lösungen erst am Ende. Wie an der Prüfung.</span></button>
  <button class="modus" data-modus="ueben" aria-pressed="${qmodus === 'ueben'}"><b>Üben</b><span>Ohne Zeit. Nach jeder Frage die Lösung mit Erklärung.</span></button>
</div>
<ul class="regeln">${regeln.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
<div class="knopfreihe"><button class="knopf akzent" data-los="${esc(q.id)}">${esc(q.titel)} starten ${ic('arrow-right')}</button></div>
${bisher.length ? `<section><h2 class="klein">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.modus === 'ueben' ? 'Üben' : 'Prüfung'}${r.max < max ? ' · Auswahl' : ''}</span></span><b class="zahl">${fmt(r.p)} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}`;
}

function eigeneStart() {
  const dauer = dauerWahl();
  if (!entwurf || entwurf.dauer !== dauer) entwurf = pruefungZiehen(dauer);
  const e = entwurf, n = e.refs.length;
  if (!n) return themenLeer('Fragen');
  const bisher = (ergebnisse.eigen || []).slice(-5).reverse();
  return `<h2 class="klein">Dauer</h2>
<div class="chips umbruch" role="group" aria-label="Dauer">${DAUERN.map(m => `<button class="chip" data-dauer="${m}" aria-pressed="${m === dauer}">${m} Min.</button>`).join('')}</div>
<div><ul class="regeln">
  <li>${e.minuten < e.dauer ? (n === 1 ? 'Die einzige Frage zu deinen Themen' : `Alle ${n} Fragen zu deinen Themen`) : `${n} Fragen aus ${e.themen === 1 ? 'einem Thema' : `${e.themen} Themen`}`} in ${e.minuten} Minuten. Geplant sind etwa ${Math.max(1, Math.round(e.zeit))} Minuten, der Rest ist Reserve zum Kontrollieren.</li>
  <li>Die Zeit läuft, Lösungen und Punkte erst am Ende. Ohne Tipps.</li>
  <li>Jede Prüfung wird neu zusammengestellt.</li>
  <li>Falsche Fragen kommen nach 1, 3 und 7 Tagen wieder.</li>
</ul>${themenLink()}</div>
<div class="knopfreihe"><button class="knopf akzent" data-eigen>Prüfung starten ${ic('arrow-right')}</button></div>
${bisher.length ? `<section><h2 class="klein">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.modus === 'ueben' ? 'Üben' : `${r.dauer} Minuten`}</span></span><b class="zahl">${fmt(r.p)} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}`;
}

// def: Verweise einer eigenen Prüfung oder Wiederholung; «Falsche nochmals üben» übernimmt sie vom laufenden Quiz
function starteQuiz(id, modus, auswahl, def) {
  if (def) { eigenQ = eigenBauen(def); if (!eigenQ) return; entwurf = null; }
  const q = quizVon(id);
  if (!q) return;
  const eigen = def || (eigenQ && eigenQ.id === id ? qlauf?.eigen : null);
  if (id !== 'wiederholen') { qwahl = id; S.schreiben('qwahl', qwahl); }
  const reihe = auswahl || q.fragen.map((f, i) => i);
  qlauf = { id, modus, reihe, pos: 0, antworten: {}, geprueft: {}, start: Date.now(), ende: null, neu: true, ...(eigen ? { eigen } : {}) };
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
  const p = anteil(f, a);
  const urteil = p === 1 ? 'Richtig' : p === 0.5 ? 'Halb: drei von vier' : a ? 'Falsch' : 'Nicht beantwortet';
  return `<div class="erklaerung"><p class="urteil ${stufe(p)}">${urteil} · Lösung ${esc(f.typ === 'kprim' ? f.loesung.join(' ') : f.loesung)}${f.pkt ? ` · ${fmt(punkte(f, a))} von ${pktText(f.pkt)}` : ''}</p><div>${f.erklaerung}</div></div>`;
}

function frage() {
  const q = quizVon(qlauf.id);
  const f = q.fragen[qlauf.reihe[qlauf.pos]];
  const a = qlauf.antworten[f.nr];
  const offen = qlauf.modus === 'ueben' && qlauf.geprueft[f.nr];
  const letzte = qlauf.pos === qlauf.reihe.length - 1;
  const ziel = qwahl && qwahl !== qlauf.id && qlauf.id !== 'wiederholen' ? quizTitel(qwahl) : '';
  const ohne = qlauf.reihe.filter(i => !vollstaendig(q.fragen[i], qlauf.antworten[q.fragen[i].nr])).length;
  const seg = qlauf.reihe.map((i, p) => {
    const g = q.fragen[i];
    const kl = p === qlauf.pos ? 'jetzt' : qlauf.modus === 'ueben' && qlauf.geprueft[g.nr] ? stufe(anteil(g, qlauf.antworten[g.nr])) : vollstaendig(g, qlauf.antworten[g.nr]) ? 'fertig' : '';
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
${ziel ? `<p class="hinweis">Hier läuft noch «${esc(q.titel)}». Gib es ab oder brich es unten ab, dann kannst du «${esc(ziel)}» starten.</p>` : ''}
<div class="frage${qlauf.neu && bewegung ? ' rein' : ''}">
  <p class="teil">F${f.nr} · ${esc(f.teil)}${f.typ === 'kprim' ? ' · Kprim' : ''}${f.pkt ? ` · ${pktText(f.pkt)}` : ''}</p>
  <div class="stamm">${f.stamm}</div>
  ${f.typ === 'kprim' ? aussagenHtml(f, a, offen) : optionenHtml(f, a, offen)}
  ${qlauf.modus === 'ueben' && !offen && f.tipp ? `<details class="co co-tip tipp-box"><summary>Tipp</summary><div class="co-inhalt"><p>${f.tipp}</p></div></details>` : ''}
  ${offen ? erklaerungHtml(f, a) : ''}
</div>
${qlauf.bestaetigen && ohne ? `<div class="erklaerung"><p class="urteil halb">${ohne} ${ohne === 1 ? 'Frage' : 'Fragen'} ohne Antwort.</p><div class="knopfreihe"><button class="knopf" data-q="jetzt-abgeben">Trotzdem abgeben</button><button class="knopf zweit" data-q="erste-offene">Zur ersten offenen</button></div></div>` : ''}
<div class="q-unten"><button class="knopf zweit" data-q="zurueck"${qlauf.pos === 0 ? ' disabled' : ''}>${ic('arrow-left')} Zurück</button>${haupttaste}</div>
<p class="abbruch"><button class="textknopf" data-q="abbrechen">${qlauf.abbruch ? 'Wirklich abbrechen? Die Antworten gehen verloren.' : 'Quiz abbrechen'}</button></p>
</div></div>`;
  qlauf.neu = false;
  startUhr();
}

function gehe(pos) {
  qlauf.pos = Math.max(0, Math.min(qlauf.reihe.length - 1, pos));
  qlauf.neu = true;
  qlauf.bestaetigen = false;
  qlauf.abbruch = false;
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
  if (q.id !== 'wiederholen') {
    (ergebnisse[q.id] ||= []).push({ d: Date.now(), p, max: maxPunkte(fr), modus: qlauf.modus, ...(q.id === 'eigen' ? { dauer: q.minuten } : {}) });
    S.schreiben('ergebnisse', ergebnisse);
  }
  // Fehler gelten für die Frage in ihrem Quiz; richtig beantwortet rückt ein fälliger Fehler im Plan weiter
  for (const f of fr) {
    const a = qlauf.antworten[f.nr];
    const [qid, nr] = f.quelle || [q.id, f.nr];
    if (anteil(f, a) < 1) merkeFehler({ art: 'quiz', quiz: qid, nr, a });
    else fehlerRichtig(`quiz:${qid}:${nr}`);
  }
  speichereLauf();
  auswertung(true);
  scrollTo(0, 0);
}

// Punkte nach Kapitel und nach Art (Rechnung, Verständnis), wenn das Quiz Punkte pro Aufgabe hat
// Punkte nach Thema (oder Kapitel) und nach Art (Rechnung, Verständnis), wenn das Quiz Punkte pro Aufgabe hat
// oder aus mehreren Quellen zusammengestellt ist
function aufteilung(q, fr, pts) {
  const zeile = (name, idx) => {
    const p = idx.reduce((s, i) => s + pts[i] * (fr[i].pkt || 1), 0), m = idx.reduce((s, i) => s + (fr[i].pkt || 1), 0);
    return m ? `<div class="a-zeile"><span>${esc(name)}</span><span class="balken" aria-hidden="true"><i class="b-richtig" style="width:${100 * p / m}%"></i></span><span class="zahl">${fmt(p)} von ${m}</span></div>` : '';
  };
  const wo = test => fr.map((f, i) => test(f) ? i : -1).filter(i => i >= 0);
  const th = f => (f.th || []).find(x => !wahl || wahl.has(x)) ?? (f.th || [])[0];
  const ids = themen().length > 1 ? themen().map(x => x.id).filter(id => fr.some(f => th(f) === id)) : [];
  const kaps = [...new Set(fr.map(f => f.kap).filter(Boolean))].sort((a, b) => a - b);
  const arten = [...new Set(fr.map(f => f.art).filter(Boolean))];
  const teile = [
    ids.length > 1 ? `<div><h2 class="klein">Nach Thema</h2>${ids.map(id => zeile(themaText(id), wo(f => th(f) === id))).join('')}</div>`
      : kaps.length > 1 && `<div><h2 class="klein">Nach Kapitel</h2>${kaps.map(k => zeile(q.bloecke?.[k - 1] || `Kapitel ${k}`, wo(f => f.kap === k))).join('')}</div>`,
    arten.length > 1 && `<div><h2 class="klein">Nach Art</h2>${arten.map(a => zeile(a, wo(f => f.art === a))).join('')}</div>`,
  ].filter(Boolean);
  return teile.length ? `<div class="zwei aufteilung">${teile.join('')}</div>` : '';
}

function auswertung(zaehlen) {
  const q = quizVon(qlauf.id);
  const fr = qlauf.reihe.map(i => q.fragen[i]);
  const pts = fr.map(f => anteil(f, qlauf.antworten[f.nr]));
  const p = fr.reduce((s, f, i) => s + pts[i] * (f.pkt || 1), 0);
  const max = maxPunkte(fr);
  const voll = fr.length === q.fragen.length;
  const note = Math.min(6, Math.max(1, Math.round((1 + 5 * p / max) * 10) / 10));
  const n = { ok: pts.filter(x => x === 1).length, halb: pts.filter(x => x === 0.5).length, nein: pts.filter(x => x === 0).length };
  const min = Math.max(1, Math.round((qlauf.ende - qlauf.start) / 60000));
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<header class="seitenkopf"><h1>Auswertung</h1><p>${esc(q.titel)} · ${qlauf.modus === 'ueben' ? 'Üben' : 'Prüfung'} · ${qlauf.zeitAus ? 'Zeit abgelaufen' : `${min} ${min === 1 ? 'Minute' : 'Minuten'}`}</p></header>
<div class="ergebnis"><div class="gross zahl"><span id="punkte">${fmt(p)}</span><small> von ${max}</small></div>
<p class="urteil">${n.ok} richtig · ${n.halb} halb · ${n.nein} falsch</p>
${q.gewichtet && voll ? `<p class="leise">Note etwa ${note.toFixed(1)}, angenommen ist eine lineare Skala mit 4.0 bei 60 Prozent der Punkte.</p>` : ''}</div>
<div class="segmente">${fr.map((f, i) => `<button class="${stufe(pts[i])}" data-zu="${f.nr}" aria-label="F${f.nr}"><i></i></button>`).join('')}</div>
<div class="knopfreihe">${n.ok < fr.length ? '<button class="knopf akzent" data-q="falsche">Falsche nochmals üben</button>' : ''}<button class="knopf zweit" data-q="neu">${q.id === 'wiederholen' ? 'Zum Quiz' : q.id === 'eigen' ? 'Neue Prüfung' : 'Neuer Durchgang'}</button><a class="knopf zweit" href="#fallen">Zu den Fallen</a></div>
${q.gewichtet || q.zusammen ? aufteilung(q, fr, pts) : ''}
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
  if (e.art === 'formel') {
    const f = formelVon(e.id);
    if (!f) return '';
    const w = boxen[e.id]?.f;
    return `<li><div><p class="q">Formel · ${esc(f.gruppe)} · ${datumKurz(e.d)}${w ? ` · ${wannWieder(w)}` : ''}</p><div>${esc(f.name)} <span class="leise">(${esc(f.karte)})</span></div>
<details><summary>Formel</summary><div class="f-fehler">${f.html}${zeichenHtml(f.k)}</div></details></div><button class="knopf zweit" data-sitzt="${esc(e.key)}">${ic('check')} Sitzt</button></li>`;
  }
  if (e.art === 'karte') {
    const k = karte(e.id);
    if (!k) return '';
    const f = boxen[e.id]?.f;
    return `<li><div><p class="q">Karte · ${esc(k.gruppe)} · ${datumKurz(e.d)}${f ? ` · ${wannWieder(f)}` : ''}</p><div>${k.frage}</div>
<details><summary>Antwort</summary><div>${k.antwort}</div></details></div><button class="knopf zweit" data-sitzt="${esc(e.key)}">${ic('check')} Sitzt</button></li>`;
  }
  const q = quizVon(e.quiz);
  const f = q && q.fragen.find(x => x.nr === e.nr);
  if (!f) return '';
  const a = !e.a ? 'nichts' : f.typ === 'kprim' ? e.a.map(x => x || '?').join(' ') : e.a;
  return `<li><div><p class="q">${esc(q.titel)}, F${f.nr} · ${datumKurz(e.d)}${e.f ? ` · ${wannWieder(e.f)}` : ''}</p><div>${f.merke || f.kurz}</div>
<p class="leise" style="margin:6px 0 0">Gewählt ${esc(a)}, richtig ${esc(f.typ === 'kprim' ? f.loesung.join(' ') : f.loesung)}</p>
<details><summary>Frage und Erklärung</summary><div class="stamm">${f.stamm}</div>${f.typ === 'kprim' ? aussagenHtml(f, e.a, true) : optionenHtml(f, e.a, true)}<div class="erklaerung"><div>${f.erklaerung}</div></div></details></div>
<button class="knopf zweit" data-sitzt="${esc(e.key)}">${ic('check')} Sitzt</button></li>`;
}

function zeigeFallen() {
  const eigene = fehler.map(fehlerHtml).filter(Boolean);
  const mitFallen = D.kapitel.filter(k => k.fallen);
  const mitTests = D.kapitel.filter(k => k.schnelltests);
  const tf = D.trainer ? Object.values(tp.fehler) : [];
  const tfThemen = [...new Set(tf.map(e => e.thema))].map(themaVon).filter(Boolean);
  const tOffen = trainerFehler(trainerOffen).length;
  haupt.innerHTML = `<div class="wrap">
<header class="seitenkopf"><h1>Fallen</h1><p>${pruefungAktiv() ? 'Am Prüfungstag nur noch diese Seite: zuerst deine Fehler, dann die Fallen und Schnelltests aus den Kapiteln.'
  : 'Deine Fehler kommen nach 1, 3 und 7 Tagen wieder, bis sie sitzen. Dazu die Fallen und Schnelltests aus den Kapiteln.'}</p></header>
<section class="abschnitt" style="padding-top:16px"><h2>Deine Fehler <span class="leise zahl">${eigene.length + tf.length}</span></h2>
${tf.length ? `<div class="co co-danger trainer-fehler"><p class="co-titel">Im Trainer offen: ${tf.length} ${tf.length === 1 ? 'Aufgabentyp' : 'Aufgabentypen'}${tOffen === tf.length ? '' : `, ${tOffen ? `${tOffen} davon heute` : 'heute keiner fällig'}`}</p><p>${tfThemen.map(t => t.name).join(', ')}</p>
${tOffen ? `<div class="knopfreihe"><a class="knopf" href="#trainer" data-tfehlerstart>${ic('rotate-ccw')} Fehler wiederholen</a></div>` : ''}</div>` : ''}
${eigene.length ? `<ul class="fehler">${eigene.join('')}</ul>` : tf.length ? '' : leer('Noch keine Fehler', 'Sie landen hier, wenn du im Trainer oder im Quiz danebenliegst oder eine Karte mit «Nochmal» bewertest.', D.trainer ? '<a class="knopf" href="#trainer">Trainer öffnen</a>' : D.quiz.length ? '<a class="knopf" href="#quiz">Quiz starten</a>' : '')}
${D.eigeneFallen.length ? `<div class="scroll"><table><thead><tr><th>Datum</th><th>Quelle</th><th>Was ich gemacht habe</th><th>Richtig ist</th></tr></thead><tbody>${D.eigeneFallen.map(r => `<tr><td>${esc(r.datum)}</td><td>${r.quelle}</td><td>${r.falsch}</td><td>${r.richtig}</td></tr>`).join('')}</tbody></table></div>` : ''}
</section>
<section class="abschnitt"><div class="zwei">
  <div><h2>Fallen aus den Kapiteln</h2>${mitFallen.map(k => `<h3 style="font-size:20px;margin:20px 0 8px">Kapitel ${k.nr}: ${esc(k.titel)}</h3><div class="fallen">${k.fallen}</div>`).join('') || '<p class="leise">Noch keine.</p>'}</div>
  <div><h2>Schnelltests</h2>${mitTests.map(k => `<h3 style="font-size:20px;margin:20px 0 8px">Kapitel ${k.nr}: ${esc(k.titel)}</h3><div class="fallen tests">${k.schnelltests}</div>`).join('') || '<p class="leise">Noch keine.</p>'}</div>
</div></section>
</div>`;
}

// ---------- Trainer ----------
// Ablauf wie im Vault (rads/web/trainer/vorlage.html): drei Stufen, eine falsche Aufgabe kommt nach zwei anderen
// mit neuen Zahlen wieder, offene Fehler pro Aufgabentyp, drei saubere Lösungen in Folge: das Thema sitzt.

const STUFEN = { 1: 'Verstehen', 2: 'Üben', 3: 'Prüfung' };
const STUFE_TXT = { 1: 'Kleine Schritte, oft Richtig oder Falsch.', 2: 'Einzelne Aufgaben wie an der Prüfung.', 3: 'Ketten aus mehreren Teilen an einem System.' };
const VERD = { sauber: 'Richtig, ohne Hilfe.', tipp: 'Richtig, mit Tipp.', zweiter: 'Im zweiten Versuch richtig.', falsch: 'Noch nicht sicher.' };
const RANG = { sauber: 0, tipp: 1, zweiter: 2, falsch: 3 };
const TEIL = 'abcdef';
const T_TASTEN = ['tfehlerstart', 'tzurueck', 'tkarten', 'tlos', 'tfehler', 'tnaechste', 'tstufe', 'tthema', 'twahl', 'treset', 'tzeit', 'tweiter', 'ttipp', 'tloes', 'trf', 'topt'];
const trainerLeer = () => ({ stufe: 1, wahl: [], fort: {}, fehler: {}, gesehen: {}, zeiten: {} });
const sitzungLeer = () => ({ ansicht: 'start', modus: 'normal', queue: [], heute: { sauber: 0, tipp: 0, falsch: 0 }, letzte: null, gen: null, thema: null,
  stufe: 1, item: null, teile: [], zst: [], teil: 0, t0: 0, t1: 0, pause: 0, weg: 0, ziel: null, zeit: null, karteOffen: false, ersatz: false, loeschen: false, starte: false, neu: false });
const speichereTrainer = () => S.schreiben('trainer', tp);
const themaVon = id => D.trainer?.themen.find(t => t.id === id);
const fortVon = (th, st) => ((tp.fort[th] || {})[st]) || { n: 0, ok: 0, serie: 0 };
const waehle = a => a[Math.floor(Math.random() * a.length)];
const heuteText = () => `Heute: ${tz.heute.sauber} ohne Hilfe, ${tz.heute.tipp} mit Tipp, ${tz.heute.falsch} zum Wiederholen.`;

// Zeit im Trainer. Standard «In Ruhe»: keine Uhr, die Zeit kommt erst nach der Lösung. «Auf Zeit» (eine Einstellung
// für alle Module) zeigt Uhr und Zielzeit. Die Uhr steht, solange die Seite im Hintergrund oder ein anderer Bereich offen ist.
const AUF_ZEIT = 'lernen.aufzeit';
const aufZeit = () => { try { return localStorage.getItem(AUF_ZEIT) === '1'; } catch { return false; } };
const setzeAufZeit = an => { try { if (an) localStorage.setItem(AUF_ZEIT, '1'); else localStorage.removeItem(AUF_ZEIT); } catch { /* ohne Speicher geht es auch */ } };
const ZEIT_MAX = 30 * 60;   // länger (Aufgabe offen gelassen) zählt nicht für den Schnitt
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mmss = s => { const r = Math.floor(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };
// Schnitt eines Aufgabentyps: Median der letzten fünf Zeiten, ab drei Lösungen im ersten Versuch
const schnittVon = liste => (liste.length >= 3 ? median(liste.slice(-5).map(e => e[0])) : null);
const laeuft = () => tz && tz.ansicht === 'aufgabe' && tz.item && !tz.t1;
const aktivMs = () => (tz.t1 || tz.weg || Date.now()) - tz.t0 - (tz.pause || 0);
function uhrHalten() { if (laeuft() && !tz.weg) tz.weg = Date.now(); }
function uhrWeiter() { if (tz?.weg) { tz.pause = (tz.pause || 0) + Date.now() - tz.weg; tz.weg = 0; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) uhrHalten(); else if (location.hash === '#trainer') uhrWeiter(); });
// Zielzeit: dein Schnitt, sonst die Schätzung aus den Notizen mal 2 (mindestens eine Minute)
function zielZeit() {
  const eigen = schnittVon(tp.zeiten[tz.gen] || []);
  return eigen ? { sek: eigen, eigen: true } : { sek: Math.max(60, Math.round(2 * (tz.item.min || 2) * 60)), eigen: false };
}
const zielText = () => (tz.ziel.eigen ? `Ziel ${mmss(tz.ziel.sek)}, dein Schnitt` : `Ziel etwa ${fmt(tz.ziel.sek / 60)} Min.`);
function zeitText() {
  const z = tz.zeit, t = `Zeit <span class="zahl">${mmss(z.sek)}</span>`;
  if (!z.zaehlt) return `${t} · für den Schnitt zählt nur der erste Versuch`;
  if (z.sek > ZEIT_MAX) return `${t} · über 30 Minuten zählen nicht für den Schnitt`;
  if (z.vorher === null) return `${t} · ${z.n ? 'deinen Schnitt zeigt der Trainer ab drei Lösungen' : 'deine erste Zeit für diesen Aufgabentyp'}`;
  const v = z.sek / z.vorher;
  return `${t} · dein Schnitt <span class="zahl">${mmss(z.vorher)}</span>${v <= 0.9 ? ' · schneller' : v >= 1.1 ? ' · langsamer' : ''}`;
}
// Tempo pro Thema in der gewählten Stufe: Median der letzten fünf Zeiten; Trend aus den Aufgabentypen mit mindestens
// vier Zeiten, die letzten zwei gegen die vier davor, ab zehn Prozent Unterschied
function tempoVon(t) {
  const listen = (t['s' + tp.stufe] || []).map(g => tp.zeiten[g] || []);
  const alle = listen.flat().sort((a, b) => a[1] - b[1]);
  if (alle.length < 3) return null;
  const q = listen.filter(l => l.length >= 4).map(l => median(l.slice(-2).map(e => e[0])) / median(l.slice(-6, -2).map(e => e[0])));
  const r = q.length ? median(q) : 1;
  return { sek: median(alle.slice(-5).map(e => e[0])), trend: r <= 0.9 ? 'schneller' : r >= 1.1 ? 'langsamer' : '' };
}
const kapName = nr => { if (D.trainer?.kapitel?.[nr]) return D.trainer.kapitel[nr]; const k = D.kapitel.find(x => x.nr === nr); return `Kapitel ${nr}${k ? `: ${k.titel}` : ''}`; };
const sanft = () => (bewegung ? 'smooth' : 'auto');

// gen.js und KaTeX erst laden, wenn der Trainer gebraucht wird
const skripte = {};
const ladeSkript = src => skripte[src] ||= new Promise((ok, nein) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = () => { delete skripte[src]; nein(new Error(`${src} fehlt`)); };
  document.head.append(s);
});
// KaTeX liegt bei den gemeinsamen Dateien (in der App eine Ebene höher), die Generatoren neben der Seite
const BASIS = document.documentElement.dataset.basis || '';
const ladeTrainer = () => Promise.all([ladeSkript(BASIS + 'katex/katex.min.js'), ladeSkript('trainer/gen.js')]);

// Offline (nur im Lernportal, nicht als einzelne Seite): der Service Worker liegt bei der Modulwahl. Hatte die Seite
// beim Laden noch keinen (erster Besuch), bittet sie ihn danach, das ganze Modul zu speichern; sonst speichert er es
// selbst bei jedem Öffnen.
if (BASIS && 'serviceWorker' in navigator) {
  const warDa = Boolean(navigator.serviceWorker.controller);
  addEventListener('load', () => {
    navigator.serviceWorker.register(BASIS + 'sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(reg => { if (!warDa && reg.active) reg.active.postMessage({ speichern: location.pathname }); })
      .catch(() => { /* ohne Offline weiter */ });
  });
}
const ladeFehler = e => { haupt.innerHTML = `<div class="wrap laden">Der Trainer liess sich nicht laden (${esc(e.message)}).</div>`; };

// Formeln in den Aufgaben ($...$ und $$...$$) wie beim Bauen: lange Formeln an «,\ » geteilt, damit sie umbrechen
function teilen(tex) {
  const teile = [];
  let tiefe = 0, umg = 0, anfang = 0;
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === '\\' && tex.startsWith('\\begin', i)) umg++;
    if (c === '\\' && tex.startsWith('\\end', i)) umg--;
    if (c === '\\') { i++; continue; }
    if (c === '{') tiefe++;
    if (c === '}') tiefe--;
    if (c === ',' && tiefe === 0 && umg === 0 && /^,\s*\\(?: |quad|;)/.test(tex.slice(i))) {
      teile.push(tex.slice(anfang, i));
      anfang = i + 1 + tex.slice(i + 1).match(/^\s*\\(?: |quad|;)/)[0].length;
    }
  }
  teile.push(tex.slice(anfang));
  return teile.map(t => t.trim()).filter(Boolean);
}
function formelJetzt(tex, block) {
  if (!block) {
    const teile = teilen(tex);
    if (teile.length > 1) return teile.map(t => formelJetzt(t, false)).join(', ');
  }
  const h = katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore' });
  return block ? `<span class="fb">${h}</span>` : `<span class="fi">${h}</span>`;
}
const txSpeicher = new Map();
function tx(s) {
  const t = String(s ?? '');
  if (txSpeicher.has(t)) return txSpeicher.get(t);
  let aus = '', i = 0;
  for (const m of t.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    aus += esc(t.slice(i, m.index)) + (m[1] !== undefined ? formelJetzt(m[1], true) : formelJetzt(m[2], false));
    i = m.index + m[0].length;
  }
  aus += esc(t.slice(i));
  txSpeicher.set(t, aus);
  return aus;
}

function karteInhalt(id) {
  const k = D.trainer.karten[id];
  return k ? `<p>${k.phys}</p><h3>Rezept</h3><ol>${k.rezept.map(r => `<li>${r}</li>`).join('')}</ol><h3>Beispiel</h3><p>${k.bsp}</p><h3>Falle</h3><p>${k.falle}</p>` : '';
}

function themaKnopf(t) {
  const g = fortVon(t.id, tp.stufe), an = tp.wahl.includes(t.id), serie = Math.min(g.serie, 3);
  const zusatz = g.serie >= 3 ? '<em>sitzt</em>' : g.n ? `<small class="zahl">${g.ok}/${g.n}</small>` : '';
  const ohne = tp.stufe === 3 && !t.s3.length ? '<small>ohne Kette</small>' : '';
  const tempo = tempoVon(t);
  const zeitTxt = tempo ? `<small class="tempo">${ic('timer')}<span class="zahl">${mmss(tempo.sek)}</span>${tempo.trend ? ` ${tempo.trend}` : ''}</small>` : '';
  const zeitLabel = tempo ? `, Schnitt ${mmss(tempo.sek)}${tempo.trend ? `, ${tempo.trend}` : ''}` : '';
  return `<button class="thema" data-tthema="${esc(t.id)}" aria-pressed="${an}" aria-label="${esc(t.text)}, ${serie} von 3 in Folge${g.serie >= 3 ? ', sitzt' : ''}${zeitLabel}">`
    + `<span class="tn">${t.name}</span><span class="serie" aria-hidden="true">${[0, 1, 2].map(i => `<i${i < serie ? ' class="v"' : ''}></i>`).join('')}</span>${zusatz}${zeitTxt}${ohne}</button>`;
}

function trainerStart() {
  const T = D.trainer;
  const sicht = T.themen.filter(imThema);
  if (!sicht.length) {
    haupt.innerHTML = `<div class="wrap"><header class="seitenkopf"><h1>Trainer</h1></header>${themenLeer('Trainer-Aufgaben')}</div>`;
    return;
  }
  const kaps = [...new Set(sicht.map(t => t.kap))];
  const nf = trainerFehler(trainerOffen).length;
  const geplant = trainerFehler(e => !trainerOffen(e)).length;
  const gps = D.quiz.filter(x => x.gp);
  const w = tp.wahl.filter(id => sicht.some(t => t.id === id)).length;
  const heuteN = tz.heute.sauber + tz.heute.tipp + tz.heute.falsch;
  const mitTempo = sicht.some(t => tempoVon(t));
  haupt.innerHTML = `<div class="wrap"><div class="trainer t-start">
<header class="seitenkopf"><h1>Trainer</h1><p>Jede Aufgabe kommt mit neuen Zahlen. Liegst du daneben, siehst du deinen Denkfehler und einen Tipp, dann hast du einen zweiten Versuch.</p>${themenLink()}</header>
${nf ? `<div class="co co-danger"><p class="co-titel">${nf} ${nf === 1 ? 'Aufgabentyp' : 'Aufgabentypen'} heute offen</p><p>Aus früheren Durchgängen. Jeder kommt mit neuen Zahlen wieder, bis du ihn ohne Hilfe löst, und danach nach 1, 3 und 7 Tagen.</p>
<div class="knopfreihe"><button class="knopf" data-tfehler>${ic('rotate-ccw')} Fehler wiederholen</button></div></div>`
    : geplant ? `<p class="leise t-plan">${geplant} ${geplant === 1 ? 'Aufgabentyp kommt' : 'Aufgabentypen kommen'} nach Plan wieder, heute keiner.</p>` : ''}
<h2 class="klein">Stufe</h2>
<div class="modi drei" role="group" aria-label="Stufe">${[1, 2, 3].map(s => `<button class="modus" data-tstufe="${s}" aria-pressed="${tp.stufe === s}"><b>${s} ${STUFEN[s]}</b><span>${STUFE_TXT[s]}</span></button>`).join('')}</div>
<h2 class="klein">Zeit</h2>
<div class="modi" role="group" aria-label="Zeit"><button class="modus" data-tzeit="0" aria-pressed="${!aufZeit()}"><b>In Ruhe</b><span>Ohne Uhr. Deine Zeit siehst du nach der Lösung.</span></button><button class="modus" data-tzeit="1" aria-pressed="${aufZeit()}"><b>Auf Zeit</b><span>Mit Uhr und Zielzeit. Das Ziel lernt von deinen Lösungen.</span></button></div>
<div class="themen-kopf"><h2 class="klein">Themen</h2><div class="knopfreihe"><button class="knopf zweit klein" data-twahl="alle">Alle</button><button class="knopf zweit klein" data-twahl="keine">Keine</button></div></div>
${kaps.map(k => `<h3 class="kap-titel">${esc(kapName(k))}</h3><div class="themen">${sicht.filter(t => t.kap === k).map(themaKnopf).join('')}</div>`).join('')}
<p class="leise t-legende">Die Punkte zeigen, wie oft du ein Thema in dieser Stufe zuletzt ohne Hilfe gelöst hast. Drei in Folge: sitzt.${mitTempo ? ' Die Uhr zeigt deinen Schnitt in dieser Stufe, dazu «schneller» oder «langsamer» als früher.' : ''}${heuteN ? ` ${heuteText()}` : ''}</p>
<div class="knopfreihe"><button class="knopf zweit" data-tkarten>${ic('book-open')} Erklärkarten lesen</button></div>
<div class="q-unten rechts"><button class="knopf akzent" data-tlos${w ? '' : ' disabled'}>${w ? `Los mit ${w} ${w === 1 ? 'Thema' : 'Themen'}` : 'Zuerst Themen wählen'} ${ic('arrow-right')}</button></div>
${gps.length ? `<section class="t-probe"><h2 class="klein">Probe</h2><p>Wenn die Themen in Stufe 2 und 3 sitzen: ${gps.length === 1
    ? `Generalprobe mit ${gps[0].fragen.length} Aufgaben in ${gps[0].minuten} Minuten.` : `eine Generalprobe pro Teil, unter Zeit wie an der Prüfung.`}</p>
<div class="knopfreihe">${gps.map(g => `<a class="knopf zweit" href="#quiz" data-qwahl="${esc(g.id)}">${ic('timer')} ${gps.length === 1 ? 'Zur Generalprobe' : esc(g.titel)}</a>`).join('')}</div></section>` : ''}
<p class="abbruch"><button class="textknopf" data-treset>${tz.loeschen ? 'Wirklich den ganzen Fortschritt im Trainer löschen?' : 'Fortschritt im Trainer löschen'}</button></p>
</div></div>`;
}

function trainerKarten() {
  const T = D.trainer;
  const sicht = T.themen.filter(imThema);
  const gew = sicht.filter(t => tp.wahl.includes(t.id));
  const liste = gew.length ? gew : sicht;
  const n = liste.length;
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<div class="q-kopf"><button class="knopf zweit klein" data-tzurueck>${ic('arrow-left')} Themen</button><span class="leise">${n === T.themen.length ? 'Alle Themen' : n === 1 ? '1 Thema' : `${n} Themen`}</span></div>
<header class="seitenkopf"><h1>Erklärkarten</h1><p>Pro Thema: worum es geht, das Rezept, ein Beispiel und die typische Falle.</p></header>
${liste.map(t => `<section class="erkl-karte"><h2>${t.name} <small>${esc(t.skript)}</small></h2>${karteInhalt(t.id)}</section>`).join('')}
</div></div>`;
}

function teilHtml(p, i, kette) {
  const z = tz.zst[i];
  let o = `<section class="tteil" id="tteil-${i}">`;
  if (kette) o += `<p class="teil">Teil ${TEIL[i]}</p>`;
  if (!kette && p.fig) o += `<p class="fig">${tx(p.fig)}</p>`;
  if (!kette && p.svg) o += `<figure class="t-bild">${p.svg}</figure>`;
  o += `<div class="stamm"><p>${tx(p.frage)}</p></div>`;
  if (p.typ === 'rf') {
    o += `<div class="optionen">${[[true, 'Richtig'], [false, 'Falsch']].map(([v, name]) => {
      const kl = z.fertig ? (v === p.r ? ' richtig' : z.rf === v ? ' falsch' : '') : '';
      return `<button class="option${kl}" data-trf="${v ? 1 : 0}"${z.fertig ? ' disabled' : ''}><span class="bu">${name[0]}</span><span class="ot">${name}</span></button>`;
    }).join('')}</div>`;
    if (z.fertig) o += `<div class="erklaerung"><p class="urteil ${z.ergebnis === 'sauber' ? 'ok' : 'nein'}">${z.ergebnis === 'sauber' ? 'Richtig.' : 'Falsch.'} Die Aussage ist ${p.r ? 'richtig' : 'falsch'}.</p><p>${tx(p.warum)}</p></div>`;
    return o + '</section>';
  }
  o += `<div class="optionen">${p.optionen.map((op, j) => {
    let kl = '', warum = '';
    if (z.fertig) { kl = op.ok ? ' richtig' : j === z.w1 || j === z.w2 ? ' falsch' : ''; warum = `<span class="warum">${tx(op.warum)}</span>`; }
    else if (j === z.w1) { kl = ' falsch'; warum = `<span class="warum"><b>Dein Denkfehler:</b> ${tx(op.warum)}</span>`; }
    return `<button class="option${kl}" data-topt="${j}"${z.fertig || j === z.w1 ? ' disabled' : ''}><span class="bu">${'ABCD'[j]}</span><span class="ot">${tx(op.text)}${warum}</span></button>`;
  }).join('')}</div>`;
  if (!z.fertig) {
    if (z.w1 !== null) o += '<p class="hinweis">Noch nicht. Lies den Denkfehler und den Tipp, dann zweiter Versuch.</p>';
    if (z.tipp >= 1) o += `<div class="co co-tip"><p class="co-titel">Tipp 1</p><p>${tx(p.hinweis)}</p></div>`;
    if (z.tipp >= 2) o += `<div class="co co-tip"><p class="co-titel">Tipp 2</p><p>${tx(p.zw)}</p></div>`;
    o += `<div class="knopfreihe t-hilfe">${z.tipp < 2 ? `<button class="knopf zweit" data-ttipp>${ic('lightbulb')} ${z.tipp === 0 ? 'Tipp 1' : 'Tipp 2'}</button>` : ''}<button class="knopf zweit" data-tloes>${ic('eye')} Lösung zeigen</button></div>`;
  } else {
    const gut = z.ergebnis === 'sauber' || z.ergebnis === 'tipp';
    o += `<div class="erklaerung"><p class="urteil ${gut ? 'ok' : 'nein'}">${VERD[z.ergebnis]}</p>${gut ? '' : '<p class="leise">Der Aufgabentyp kommt mit neuen Zahlen wieder.</p>'}`
      + `<p class="weg-titel">Rechenweg</p><ol class="weg">${(p.rechenweg || []).map(r => `<li>${tx(r)}</li>`).join('')}</ol></div>`;
  }
  return o + '</section>';
}

const uhrText = () => mmss(aktivMs() / 1000);
function startTUhr() {
  stopTUhr();
  if (!aufZeit()) return;
  const tick = () => {
    const el = document.getElementById('tuhr');
    if (!el || tz.ansicht !== 'aufgabe' || !tz.item) return stopTUhr();
    el.textContent = uhrText();
    el.parentElement.classList.toggle('knapp', !!tz.ziel && aktivMs() / 1000 > tz.ziel.sek);
  };
  tick();
  if (!tz.t1) tuhr = setInterval(tick, 1000);
}
function stopTUhr() { clearInterval(tuhr); tuhr = null; }

function trainerAufgabe() {
  const q = tz.item, t = themaVon(tz.thema), kette = q.typ === 'kette';
  const taste = tz.zst.every(z => z.fertig) ? `<button class="knopf akzent" data-tnaechste>Nächste Aufgabe ${ic('arrow-right')}</button>`
    : tz.zst[tz.teil].fertig ? `<button class="knopf akzent" data-tweiter>Weiter zu Teil ${TEIL[tz.teil + 1]} ${ic('arrow-right')}</button>` : '';
  haupt.innerHTML = `<div class="wrap"><div class="trainer">
<div class="q-kopf"><button class="knopf zweit klein" data-tzurueck>${ic('arrow-left')} Themen</button>${aufZeit() ? `<span class="uhr">${ic('timer')}<span class="zahl" id="tuhr">${uhrText()}</span></span>` : ''}</div>
<p class="t-meta"><b>${t ? t.name : ''}</b>${t ? `<span>${esc(t.skript)}</span>` : ''}<span>Stufe ${tz.stufe} ${STUFEN[tz.stufe]}</span>${aufZeit() && tz.ziel ? `<span>${zielText()}</span>` : ''}${q.pkt ? `<span>${pktText(q.pkt)}</span>` : ''}</p>
${tz.modus === 'fehler' ? '<p class="hinweis">Fehler wiederholen: derselbe Aufgabentyp mit neuen Zahlen.</p>' : ''}
${tz.ersatz ? '<p class="hinweis">Für dieses Thema gibt es keine Kette, darum kommt eine Aufgabe aus Stufe 2.</p>' : ''}
<details class="co erklaert" id="erklaert"${tz.karteOffen ? ' open' : ''}><summary>Kurz erklärt: ${t ? t.name : ''}</summary><div class="co-inhalt">${karteInhalt(tz.thema)}</div></details>
<div class="frage${tz.neu && bewegung ? ' rein' : ''}">
${kette ? `<h2 class="kt">${tx(q.titel)}</h2>${q.svg ? `<figure class="t-bild">${q.svg}</figure>` : ''}<p class="fig">${tx(q.fig)}</p>` : ''}
${tz.teile.map((p, i) => (i <= tz.teil ? teilHtml(p, i, kette) : '')).join('')}
</div>
${taste ? `<div class="q-unten${tz.zeit ? '' : ' rechts'}">${tz.zeit ? `<p class="t-zeit">${zeitText()}</p>` : ''}${taste}</div>` : ''}
<p class="leise heute">${heuteText()}</p>
</div></div>`;
  tz.neu = false;
  startTUhr();
}

function zeigeTrainer() {
  if (!D.trainer) return start();
  stopTUhr();
  uhrWeiter();
  if (tz.starte) { tz.starte = false; tz.modus = 'fehler'; return neueAufgabe(); }
  if (tz.ansicht === 'aufgabe' && tz.item) {
    if (window.katex) return trainerAufgabe();
    haupt.innerHTML = '<div class="wrap laden">Der Trainer wird geladen</div>';
    ladeTrainer().then(() => { if (location.hash === '#trainer') zeigeTrainer(); }, ladeFehler);
    return;
  }
  ladeTrainer().catch(() => { /* beim ersten Klick auf Los noch einmal */ });
  if (tz.ansicht === 'karten') trainerKarten(); else trainerStart();
}

function neueAufgabe() {
  if (!window.DRILL || !window.katex) {
    haupt.innerHTML = '<div class="wrap laden">Der Trainer wird geladen</div>';
    ladeTrainer().then(() => { if (location.hash === '#trainer') neueAufgabe(); }, ladeFehler);
    return;
  }
  const T = D.trainer;
  // Fehler zu Aufgabentypen, die es nicht mehr gibt, fallen weg
  for (const g of Object.keys(tp.fehler)) if (!window.DRILL.GEN[g] || !themaVon(tp.fehler[g].thema)) delete tp.fehler[g];
  for (const g of Object.keys(tp.zeiten)) if (!window.DRILL.GEN[g]) delete tp.zeiten[g];
  let gen, thema, st = tz.modus === 'fehler' ? null : tp.stufe;
  tz.ersatz = false;
  const dran = tz.queue.findIndex(x => x.in <= 0);
  if (tz.modus === 'fehler') {
    // Heute offen: noch nicht sauber gelöst oder nach Plan fällig, aus den gewählten Themen
    const offen = trainerFehler(trainerOffen).filter(g => window.DRILL.GEN[g]);
    if (!offen.length) { tz.modus = 'normal'; tz.ansicht = 'start'; trainerStart(); return; }
    gen = waehle(offen); thema = tp.fehler[gen].thema; st = tp.fehler[gen].stufe;
  } else if (dran >= 0) {
    ({ gen, thema, stufe: st } = tz.queue.splice(dran, 1)[0]);
  } else {
    const sicht = T.themen.filter(imThema).map(t => t.id);
    if (!sicht.length) { tz.ansicht = 'start'; trainerStart(); return; }
    const gew = tp.wahl.filter(id => sicht.includes(id));
    thema = waehle(gew.length ? gew : sicht);
    const t = themaVon(thema);
    let liste = t['s' + st];
    if (!liste.length) { liste = t.s2; tz.ersatz = true; }
    let kand = liste.filter(g => g !== tz.letzte);
    if (!kand.length) kand = liste;
    gen = waehle(kand);
  }
  tz.queue.forEach(x => { x.in--; });
  tz.letzte = gen; tz.gen = gen; tz.thema = thema; tz.stufe = st;
  txSpeicher.clear();
  // Brüche gross wie im Vault: \frac wird \dfrac (im JSON-Text mit doppeltem Backslash)
  tz.item = JSON.parse(JSON.stringify(window.DRILL.erzeuge(gen)).split('\\\\frac').join('\\\\dfrac'));
  tz.teile = tz.item.typ === 'kette' ? tz.item.teile : [tz.item];
  tz.zst = tz.teile.map(() => ({ w1: null, w2: null, tipp: 0, rf: null, fertig: false, ergebnis: null }));
  tz.teil = 0; tz.t0 = Date.now(); tz.t1 = 0; tz.pause = 0; tz.weg = 0; tz.zeit = null; tz.ziel = zielZeit(); tz.karteOffen = !tp.gesehen[thema]; tz.neu = true;
  tp.gesehen[thema] = true;
  speichereTrainer();
  tz.ansicht = 'aufgabe';
  trainerAufgabe();
  scrollTo(0, 0);
}

function buchen() {
  const erg = tz.zst.map(z => z.ergebnis).reduce((a, b) => (RANG[b] > RANG[a] ? b : a), 'sauber');
  const f = tp.fort[tz.thema] ||= {};
  const g = f[tz.stufe] ||= { n: 0, ok: 0, serie: 0 };
  g.n++;
  if (erg === 'sauber') { g.ok++; g.serie++; } else if (erg !== 'tipp') g.serie = 0;
  tz.heute[erg === 'sauber' ? 'sauber' : erg === 'tipp' ? 'tipp' : 'falsch']++;
  if (RANG[erg] >= 2) {
    if (tz.modus !== 'fehler') tz.queue.push({ gen: tz.gen, thema: tz.thema, stufe: tz.stufe, in: 2 });
    const e = tp.fehler[tz.gen] ||= { thema: tz.thema, stufe: tz.stufe, n: 0 };
    e.n = Math.min(e.n + 1, 3);
    e.s = 0;
    e.f = planTag(PLAN_FEHLER[0]);
  } else if (erg === 'sauber' && tp.fehler[tz.gen]) {
    // Heute: so oft sauber lösen, wie er falsch war. Danach nach Plan: nach 1, 3 und 7 Tagen, dann sitzt er
    const e = tp.fehler[tz.gen];
    if (e.n > 0) e.n--;
    else if (faellig(e)) { e.s = (e.s || 0) + 1; if (e.s >= PLAN_FEHLER.length) delete tp.fehler[tz.gen]; else e.f = planTag(PLAN_FEHLER[e.s]); }
  }
  uhrWeiter();
  tz.t1 = Date.now();
  // Zeit nur für Lösungen im ersten Versuch (mit oder ohne Tipp) und höchstens 30 Minuten; die letzten zehn bleiben
  const sek = Math.round(aktivMs() / 1000), liste = tp.zeiten[tz.gen] || [];
  tz.zeit = { sek, vorher: schnittVon(liste), n: liste.length, zaehlt: RANG[erg] <= 1 };
  if (tz.zeit.zaehlt && sek >= 1 && sek <= ZEIT_MAX) tp.zeiten[tz.gen] = [...liste, [sek, Math.round(Date.now() / 60000)]].slice(-10);
  speichereTrainer();
}

function fertigTeil() {
  if (tz.zst.every(z => z.fertig)) buchen();
  trainerAufgabe();
  const teil = document.getElementById(`tteil-${tz.teil}`);
  if (tz.zst[tz.teil].fertig) {
    teil?.querySelector('.erklaerung')?.scrollIntoView({ block: 'nearest', behavior: sanft() });
    document.querySelector('[data-tnaechste], [data-tweiter]')?.focus({ preventScroll: true });
  } else {
    teil?.querySelector('.t-hilfe')?.scrollIntoView({ block: 'nearest', behavior: sanft() });
    teil?.querySelector('.option:not([disabled])')?.focus({ preventScroll: true });
  }
}

function trainerKlick(d) {
  if (!('treset' in d)) tz.loeschen = false;
  if ('tfehlerstart' in d) { tz.starte = true; tz.ansicht = 'start'; return; } // Link auf #trainer, danach startet zeigeTrainer
  if ('tzurueck' in d) { stopTUhr(); tz.ansicht = 'start'; tz.modus = 'normal'; zeigeTrainer(); scrollTo(0, 0); return; }
  if ('tkarten' in d) { tz.ansicht = 'karten'; zeigeTrainer(); scrollTo(0, 0); return; }
  if ('tlos' in d) { tz.modus = 'normal'; tz.queue = []; neueAufgabe(); return; }
  if ('tfehler' in d) { tz.modus = 'fehler'; neueAufgabe(); return; }
  if ('tnaechste' in d) { neueAufgabe(); return; }
  if (d.tstufe || d.tthema || d.twahl || 'treset' in d || 'tzeit' in d) {
    let fokus;
    if (d.tstufe) { tp.stufe = +d.tstufe; fokus = `[data-tstufe="${d.tstufe}"]`; }
    else if (d.tthema) { const id = d.tthema; tp.wahl = tp.wahl.includes(id) ? tp.wahl.filter(x => x !== id) : [...tp.wahl, id]; fokus = `[data-tthema="${id}"]`; }
    else if (d.twahl) { tp.wahl = d.twahl === 'alle' ? D.trainer.themen.filter(imThema).map(t => t.id) : []; fokus = `[data-twahl="${d.twahl}"]`; }
    else if ('tzeit' in d) { setzeAufZeit(d.tzeit === '1'); fokus = `[data-tzeit="${d.tzeit}"]`; }
    else {
      if (tz.loeschen) { tp = trainerLeer(); tz.heute = { sauber: 0, tipp: 0, falsch: 0 }; tz.queue = []; tz.loeschen = false; } else tz.loeschen = true;
      fokus = '[data-treset]';
    }
    speichereTrainer();
    trainerStart();
    document.querySelector(fokus)?.focus({ preventScroll: true });
    return;
  }
  if (tz.ansicht !== 'aufgabe' || !tz.item) return;
  const z = tz.zst[tz.teil], p = tz.teile[tz.teil];
  if ('tweiter' in d) {
    tz.teil++;
    trainerAufgabe();
    const el = document.getElementById(`tteil-${tz.teil}`);
    el?.scrollIntoView({ block: 'start', behavior: sanft() });
    el?.querySelector('button:not([disabled])')?.focus({ preventScroll: true });
    return;
  }
  if (z.fertig) return;
  if ('ttipp' in d) {
    z.tipp = Math.min(z.tipp + 1, 2);
    trainerAufgabe();
    const teil = document.getElementById(`tteil-${tz.teil}`);
    const tipps = teil?.querySelectorAll('.co-tip');
    tipps?.[tipps.length - 1]?.scrollIntoView({ block: 'nearest', behavior: sanft() });
    (teil?.querySelector('[data-ttipp]') || teil?.querySelector('.option:not([disabled])'))?.focus({ preventScroll: true });
    return;
  }
  if ('tloes' in d) { z.fertig = true; z.ergebnis = 'falsch'; fertigTeil(); return; }
  if ('trf' in d) { z.rf = d.trf === '1'; z.fertig = true; z.ergebnis = z.rf === p.r ? 'sauber' : 'falsch'; fertigTeil(); return; }
  if ('topt' in d) {
    const j = +d.topt;
    if (z.w1 === null) {
      z.w1 = j;
      if (p.optionen[j].ok) { z.fertig = true; z.ergebnis = z.tipp ? 'tipp' : 'sauber'; } else z.tipp = Math.max(z.tipp, 1);
    } else { z.w2 = j; z.fertig = true; z.ergebnis = p.optionen[j].ok ? 'zweiter' : 'falsch'; }
    fertigTeil();
  }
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

const TABS = ['start', 'trainer', 'karten', 'quiz', 'formeln', 'fallen'];
function route() {
  const h = location.hash.slice(1) || 'start';
  terminForm = false;
  const m = h.match(/^kapitel-(\d+)$/);
  stopUhr();
  stopTUhr();
  if (h !== 'trainer') uhrHalten();
  druckRand(false);
  try {
    if (m) zeigeKapitel(+m[1]);
    else ({ trainer: zeigeTrainer, karten: zeigeKarten, quiz: zeigeQuiz, formeln: zeigeFormeln, abfragen: zeigeAbfragen, fallen: zeigeFallen }[h] || start)();
  } catch (e) {
    console.error(e);
    haupt.innerHTML = `<div class="wrap laden">Diese Ansicht hat einen Fehler: ${esc(e.message)}</div>`;
  }
  const tab = m ? 'start' : h === 'abfragen' ? 'formeln' : TABS.includes(h) ? h : 'start';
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
  if (d.termin) { terminKlick(d.termin, d.ort); return; }
  if (T_TASTEN.some(k => k in d)) {
    try { trainerKlick(d); } catch (err) { console.error(err); haupt.innerHTML = `<div class="wrap laden">Der Trainer hat einen Fehler: ${esc(err.message)}</div>`; }
    return;
  }
  if (d.mthema) { themaKlick(d.mthema); return; }
  if ('heute' in d) { e.preventDefault(); heuteStarten(d.heute); return; }
  if (d.dauer) {
    S.schreiben('dauer', +d.dauer);
    entwurf = null;
    zeigeQuiz();
    document.querySelector(`[data-dauer="${d.dauer}"]`)?.focus({ preventScroll: true });
    return;
  }
  if ('eigen' in d) { if (entwurf?.refs.length) starteQuiz('eigen', 'pruefung', null, { art: 'eigen', ...entwurf }); return; }
  if (d.qwahl) {
    // Link oder Knopf mit Quizwahl; ein Link auf #quiz von #quiz aus löst kein hashchange aus
    qwahl = d.qwahl;
    S.schreiben('qwahl', qwahl);
    if (t.tagName === 'BUTTON' || location.hash === '#quiz') { e.preventDefault(); zeigeQuiz(); }
    return;
  }
  if (d.filter) { const art = stapelArt(); neuerDurchgang(d.filter, art); zeigeStapel(art); return; }
  if ('drucken' in d) { print(); return; }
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
    else if (d.q === 'falsche') starteQuiz(qlauf.id, 'ueben', qlauf.reihe.filter(i => anteil(q.fragen[i], qlauf.antworten[q.fragen[i].nr]) < 1));
    else if (d.q === 'neu') { if (qlauf.id !== 'wiederholen') qwahl = qlauf.id; qlauf = null; speichereLauf(); zeigeQuiz(); scrollTo(0, 0); }
    else if (d.q === 'abbrechen') {
      if (!qlauf.abbruch) { qlauf.abbruch = true; frage(); document.querySelector('[data-q="abbrechen"]')?.focus({ preventScroll: true }); }
      else { stopUhr(); qlauf = null; speichereLauf(); zeigeQuiz(); scrollTo(0, 0); }
    }
  }
});

// Prüfung eintragen, ändern, austragen. Das Formular steht in der Liste «Die Prüfung», auch wenn es im Kopf geöffnet
// wird; nach «Abbrechen» kommt der Fokus dorthin zurück, wo es geöffnet wurde.
const TERMIN_KNOPF = { held: '.held [data-termin="aendern"]', liste: '.termin [data-termin="aendern"]' };
function terminNeu(fokus) {
  start();
  zeigeCountdown();
  document.querySelector(fokus)?.focus({ preventScroll: true });
}
function terminKlick(was, ort) {
  if (was === 'aendern') {
    terminForm = true;
    terminVon = ort === 'held' ? 'held' : 'liste';
    terminNeu('#eigen-datum');
    document.querySelector('.termin-form')?.scrollIntoView({ block: terminVon === 'held' ? 'center' : 'nearest', behavior: bewegung ? 'smooth' : 'auto' });
    return;
  }
  if (was === 'austragen') S.entfernen('pruefung');
  terminForm = false;
  const ziel = was === 'abbrechen' ? terminVon : 'liste';
  terminNeu(TERMIN_KNOPF[ziel]);
  if (ziel === 'held') document.querySelector(TERMIN_KNOPF.held)?.scrollIntoView({ block: 'nearest', behavior: bewegung ? 'smooth' : 'auto' });
}
// Themen mit dem Zeichen «Labor» zählen nicht zur Prüfung: Wer eine Prüfung einträgt und alle Themen hat, lernt danach
// ohne sie. Eine eigene Auswahl bleibt.
function laborAus() {
  const ohne = themen().filter(x => !x.labor).map(x => x.id);
  if (!wahl && ohne.length && ohne.length < themen().length) wahlSetzen(ohne);
}
document.addEventListener('submit', e => {
  if (!e.target.matches('[data-form="termin"]')) return;
  e.preventDefault();
  const v = e.target.elements.datum.value;
  if (!ISO.test(v)) return;
  const neu = !termin().datum;
  S.schreiben('pruefung', { datum: v });
  if (neu) laborAus();
  terminForm = false;
  terminNeu(TERMIN_KNOPF.liste);
});

document.addEventListener('toggle', e => { if (e.target.id === 'erklaert' && tz) tz.karteOffen = e.target.open; }, true);

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const imKnopf = e.target.closest?.('button, a, input, summary');
  const h = location.hash.slice(1);
  const art = h === 'karten' ? 'karten' : h === 'abfragen' ? 'formeln' : null;
  const l = art && laufVon(art);
  if (l) {
    if ((e.key === ' ' || e.key === 'Enter') && !imKnopf && !l.offen) { e.preventDefault(); aufdecken(art); }
    else if (l.offen && ['1', 'ArrowLeft'].includes(e.key)) bewerte('nochmal', art);
    else if (l.offen && e.key === '2') bewerte('unsicher', art);
    else if (l.offen && ['3', 'ArrowRight'].includes(e.key)) bewerte('gewusst', art);
  }
  // Trainer: 1 bis 4 oder A bis D wählen eine Antwort, R und F beantworten Richtig oder Falsch
  if (h === 'trainer' && tz?.ansicht === 'aufgabe' && tz.item && !e.target.closest?.('input, textarea, select')) {
    const teil = document.getElementById(`tteil-${tz.teil}`);
    const k = e.key.toLowerCase();
    const j = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 }[k];
    const ziel = j !== undefined ? teil?.querySelector(`[data-topt="${j}"]:not([disabled])`)
      : k === 'r' ? teil?.querySelector('[data-trf="1"]:not([disabled])') : k === 'f' ? teil?.querySelector('[data-trf="0"]:not([disabled])') : null;
    if (ziel) { e.preventDefault(); ziel.click(); }
  }
});

function laden(warm) {
  const fertig = daten => {
    D = daten;
    formelnIndex();
    wahlLesen();
    boxen = S.lesen('boxen', {});
    fehler = S.lesen('fehler', []);
    ergebnisse = S.lesen('ergebnisse', {});
    qlauf = warm.qlauf ?? S.lesen('quizlauf', null);
    eigenQ = qlauf?.eigen ? eigenBauen(qlauf.eigen) : null;
    lauf = warm.lauf ?? null;
    if (qlauf && !quizVon(qlauf.id)) qlauf = null;
    if (lauf && lauf.reihe.some(id => !karte(id))) lauf = null;
    flauf = warm.flauf ?? null;
    if (flauf && flauf.reihe.some(id => !formelVon(id))) flauf = null;
    qwahl = S.lesen('qwahl', null);
    if (qwahl !== 'eigen' && !quizVon(qwahl)) qwahl = D.quiz[0]?.id ?? null;
    tp = Object.assign(trainerLeer(), S.lesen('trainer', null) || {});
    if (D.trainer) tp.wahl = tp.wahl.filter(id => themaVon(id));
    planNachholen();
    tz = warm.tz ?? sitzungLeer();
    if (!D.trainer || (tz.item && !themaVon(tz.thema))) tz = sitzungLeer();
    for (const a of document.querySelectorAll('[data-tab="trainer"]')) a.hidden = !D.trainer;
    for (const a of document.querySelectorAll('[data-tab="formeln"]')) a.hidden = !D.formeln;
    zeigeCountdown();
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

window.claude?.hot?.snapshot?.(() => ({ qlauf, lauf, flauf, tz }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => laden(d || {}));
else laden(window.claude?.hot?.data ?? {});
}
