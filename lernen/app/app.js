// Lernseite eines Moduls im Lernportal: Start, Trainer, Karten, Quiz, Fallen und Kapitel aus daten.json.
// Fortschritt (Fächer der Karten, Trainer, Ergebnisse, Fehler, laufendes Quiz) bleibt nur in diesem Browser.
// Den Trainer gibt es, wenn der Vault <modul>/web/trainer hat: gen.js erzeugt die Aufgaben erst hier im Browser.
{
const haupt = document.getElementById('haupt');

// Eine Ansicht zeichnen. Dieselbe Ansicht wird abgeglichen (gemeinsam/abgleich.js): Was gleich bleibt, bleibt stehen,
// Felder behalten Text und Fokus, und bewegung.js lässt den Rest weich nachrücken (data-fliessen). Wechselt die Ansicht,
// kommt alles frisch und blendet auf; nach dem Laden ohne Bedienung über .auftritt.
function zeichne(ansicht, html) {
  const vor = haupt.dataset.ansicht;
  haupt.dataset.ansicht = ansicht;
  // Gleiche Ansicht neu gezeichnet und kürzer (nächste Karte, Tipp, Plan): Steht man unten, kürzt der Browser sonst die
  // Rollweite und alles springt. main behält darum mindestens die Höhe bis zum unteren Fensterrand.
  if (vor === ansicht) {
    const rest = document.documentElement.scrollHeight - haupt.offsetHeight;
    haupt.style.minHeight = `max(70vh, ${Math.max(0, Math.ceil(scrollY + innerHeight - rest))}px)`;
  } else { haupt.style.minHeight = ''; document.body.style.minHeight = ''; }
  abgleich(haupt, html, vor !== ansicht);
  if (vor === 'laden') haupt.firstElementChild?.classList.add('auftritt');
  setzeMagnet();
}
// Magnet (bewegung.js, nur mit der Maus): eine Hauptaktion pro Ansicht. Auch nachdem eine Ansicht Teile selbst
// ersetzt hat (3D-Rechner), sonst hängt der Magnet an einem Knopf, den es nicht mehr gibt.
function setzeMagnet() {
  const sichtbar = sel => [...haupt.querySelectorAll(sel)].find(k => k.checkVisibility?.() ?? true);
  const ziel = sichtbar('.knopf:is(.akzent, .gewusst):not(:disabled)') || sichtbar('.knopf:not(.zweit, .nochmal, .unsicher, :disabled)');
  for (const k of haupt.querySelectorAll('[data-magnet]')) if (k !== ziel) k.removeAttribute('data-magnet');
  ziel?.setAttribute('data-magnet', '');
}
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
let mlauf = null;     // Mündlich: laufender oder fertiger Durchgang
let anker = null;
// Ziel aus einer Adresse (Suche, Zusammenhänge): kurz markieren; eine Formel zeigt die Formelsammlung auch ausserhalb der Themenwahl
let markieren = false, zielFormel = null;
let uhr = null;
let tp = null;        // Trainer, bleibt gespeichert: Stufe, Themenwahl, Fortschritt, offene Fehler, gesehene Erklärungen, Zeiten
let tz = null;        // Trainer, nur diese Sitzung: Ansicht, Aufgabe, Warteschlange, Zähler von heute
let tuhr = null;
let wahl = null;      // Meine Themen: gewählte Themen-IDs als Set, null heisst alle
let eigenQ = null;    // eigene Prüfung oder Wiederholung: Fragen aus mehreren Quiz, gebaut aus qlauf.eigen
let entwurf = null;   // gezogene Fragen der eigenen Prüfung, bis sie startet oder neue gezogen werden (gespeichert)
let gemerkt = new Set(); // Karten, Formeln und Folien mit Herz, als «karte:ID», «formel:ID» und «folie:Datei:Seite»
let FO = null;        // eigene Folien (folien.js)
let DR = null;        // Drill (drill.js), lädt erst beim Öffnen

const S = {
  schluessel: k => `lernen-${D ? D.modul.kuerzel : 'modul'}-${k}`,
  lesen(k, std) { try { const v = localStorage.getItem(this.schluessel(k)); return v ? JSON.parse(v) : std; } catch { return std; } },
  schreiben(k, v) { try { localStorage.setItem(this.schluessel(k), JSON.stringify(v)); } catch { /* ohne Speicher geht es auch */ } },
  entfernen(k) { try { localStorage.removeItem(this.schluessel(k)); } catch { /* ohne Speicher geht es auch */ } },
};

// Übersicht des Lernportals (start.js): Sie zeigt die zuletzt geöffneten Module, und der Pfeil im Kopf führt in den
// Bereich zurück, aus dem man kam (Analysis steht im Studium und unter Mathematik), sonst in den ersten des Moduls.
function inUebersicht() {
  let bereich = '';
  try {
    const zuletzt = JSON.parse(localStorage.getItem('lernen-zuletzt') || '[]');
    localStorage.setItem('lernen-zuletzt', JSON.stringify([D.modul.kuerzel, ...(Array.isArray(zuletzt) ? zuletzt : []).filter(k => k !== D.modul.kuerzel)].slice(0, 5)));
    bereich = localStorage.getItem('lernen-bereich') || '';
  } catch { /* ohne Speicher: der erste Bereich */ }
  const alle = D.modul.bereiche || [], ziel = alle.find(b => b.id === bereich) || alle[0];
  const pfeil = document.querySelector('.kopf .zurueck');
  if (!pfeil || !ziel) return;
  pfeil.href = `../#${ziel.id}`;
  pfeil.title = `Alle Module: ${ziel.name}`;
  pfeil.setAttribute('aria-label', pfeil.title);
}

// ---------- Hilfen ----------

const heute = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const tagAus = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
// Prüfung: Lernen geht ohne. Wer eine Prüfung einträgt, bekommt sie im Kopf, den Countdown und einen Plan, der vor
// dem Prüfungstag endet. Gespeichert nur in diesem Browser unter lernen-<kuerzel>-pruefung als { datum: 'JJJJ-MM-TT' };
// ohne Eintrag (oder leer, wie früher «keine Prüfung») gibt es keine. Das Datum aus den Notizen ist nur ein Vorschlag.
// Die Übersicht (start.js) liest denselben Schlüssel.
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
// Rolle eines Themas (Semesterplan, Spalte «Rolle»): Kern kommt sicher an die Prüfung, Übung ist zum Rechnen, Ergänzung gut
// zu wissen. Ohne Beleg keine Marke. Ein Thema des Trainers hat die stärkste Rolle seiner Themen.
const ROLLE_TEXT = { kern: 'Kern', uebung: 'Übung', ergaenzung: 'Ergänzung' };
const rolleZeichen = r => (ROLLE_TEXT[r] ? ` <span class="rolle" data-rolle="${r}"><span class="sr-only">Rolle: </span>${ROLLE_TEXT[r]}</span>` : '');
const rolleVonTh = th => Object.keys(ROLLE_TEXT).find(r => (th || []).some(id => themen().find(x => x.id === id)?.rolle === r)) || '';
// Schalter «Nur Kern» bei Meine Themen (lernen-<kürzel>-nur-kern): wählt die Kernthemen, die übrigen bleiben wählbar.
// Nur sinnvoll, wenn es Kernthemen und andere gibt. Aus: die Wahl von vorher (lernen-<kürzel>-nur-kern-vorher) kommt zurück.
const kernIds = () => themen().filter(t => t.rolle === 'kern').map(t => t.id);
const nurKernMoeglich = () => { const n = kernIds().length; return n > 0 && n < themen().length; };
const nurKernAn = () => nurKernMoeglich() && S.lesen('nur-kern', false) && !!wahl && wahl.size === kernIds().length && kernIds().every(id => wahl.has(id));
function nurKernKlick() {
  if (nurKernAn()) {
    S.entfernen('nur-kern');
    const vorher = S.lesen('nur-kern-vorher', null);
    S.entfernen('nur-kern-vorher');
    wahlSetzen(Array.isArray(vorher) ? themen().map(x => x.id).filter(id => vorher.includes(id)) : []);
  } else {
    S.schreiben('nur-kern-vorher', wahl ? [...wahl] : null);
    wahlSetzen(kernIds());
    S.schreiben('nur-kern', true);
  }
  const y = scrollY;
  start();
  scrollTo(0, y);
  document.querySelector('[data-nurkern]')?.focus({ preventScroll: true });
}
const nurKernSchalter = () => (nurKernMoeglich() ? `<div class="nur-kern"><button type="button" class="schalter" role="switch" data-nurkern aria-checked="${nurKernAn()}" aria-describedby="nur-kern-text"><span class="schalter-bahn" aria-hidden="true"></span><b>Nur Kern</b></button>
  <p class="leise" id="nur-kern-text">Wählt die ${kernIds().length} Themen, die sicher an die Prüfung kommen. Übung und Ergänzung kannst du dazu wählen.</p></div>` : '');
const wahlText = () => (wahl ? `${wahl.size} von ${themen().length} Themen` : `Alle ${themen().length} Themen`);
const themenLink = () => (wahl ? `<p class="themen-zeile">${esc(wahlText())} gewählt · <a href="#start" data-anker="meine-themen">Ändern</a></p>` : '');
const themenLeer = was => leer(`Keine ${was} zu deinen Themen`, `Gewählt sind ${wahlText()}. Wähle weitere Themen oder alle.`, '<a class="knopf" href="#start" data-anker="meine-themen">Themen wählen</a>');
// Neu eingeteilte Themen (themenUmzug im Bau): Eine gespeicherte Wahl aus einer älteren Fassung wird einmal umgeschrieben.
// Kennt die Zuordnung eine gewählte Kennung nicht, fällt die Wahl in diesem Modul weg, mit Hinweis bei «Meine Themen»
// (lernen-<kürzel>-themen-neu), bis man neu wählt.
function wahlUmziehen() {
  const u = D.themenUmzug;
  if (!u || S.lesen('themen-fassung', 1) >= u.fassung) return;
  const w = S.lesen('themen', null);
  if (Array.isArray(w) && w.length) {
    const neu = w.every(id => Array.isArray(u.alt[id])) ? [...new Set(w.flatMap(id => u.alt[id]))] : null;
    if (neu) S.schreiben('themen', neu); else { S.entfernen('themen'); S.schreiben('themen-neu', true); }
  }
  S.schreiben('themen-fassung', u.fassung);
}
// Stabile Kennungen (Auftrag 63, bau.mjs): Karten und Quiz heissen seit dem Umbau anders, kennungenUmzug nennt alt
// und neu. Einmal pro Fassung schreibt die App den gespeicherten Stand um: Fächer und Termine der Karten, Fehler,
// Herzen, Ergebnisse, gewähltes Quiz, laufendes Quiz und gezogene eigene Prüfung. Was keine neue Kennung hat, bleibt.
function kennungenUmziehen() {
  const u = D.kennungenUmzug;
  if (!u || S.lesen('kennungen-fassung', 0) >= u.fassung) return;
  const k = id => u.karten[id] ?? id, q = id => u.quiz[id] ?? id;
  const b = S.lesen('boxen', null);
  if (b) S.schreiben('boxen', Object.fromEntries(Object.entries(b).map(([id, v]) => [k(id), v])));
  const f = S.lesen('fehler', null);
  if (Array.isArray(f)) {
    S.schreiben('fehler', f.map(e => {
      if (e.art === 'quiz') return { ...e, quiz: q(e.quiz), key: `quiz:${q(e.quiz)}:${e.nr}` };
      if (e.art === 'karte') return { ...e, id: k(e.id), key: `karte:${k(e.id)}` };
      return e;
    }));
  }
  const g = S.lesen('gemerkt', null);
  if (Array.isArray(g)) S.schreiben('gemerkt', g.map(x => (x.startsWith('karte:') ? `karte:${k(x.slice(6))}` : x)));
  const e = S.lesen('ergebnisse', null);
  if (e) S.schreiben('ergebnisse', Object.fromEntries(Object.entries(e).map(([id, v]) => [q(id), v])));
  const w = S.lesen('qwahl', null);
  if (typeof w === 'string') S.schreiben('qwahl', q(w));
  const l = S.lesen('quizlauf', null);
  if (l?.id) S.schreiben('quizlauf', { ...l, id: q(l.id) });
  const z = S.lesen('entwurf', null);
  if (Array.isArray(z?.refs)) S.schreiben('entwurf', { ...z, refs: z.refs.map(([id, nr]) => [q(id), nr]) });
  S.schreiben('kennungen-fassung', u.fassung);
}
function wahlLesen() {
  wahlUmziehen();
  const ids = themen().map(t => t.id);
  const w = S.lesen('themen', null);
  const g = Array.isArray(w) ? ids.filter(id => w.includes(id)) : [];
  wahl = g.length && g.length < ids.length ? new Set(g) : null;
}
function wahlSetzen(ids) {
  S.entfernen('themen-neu');
  wahl = ids.length && ids.length < themen().length ? new Set(ids) : null;
  if (wahl) S.schreiben('themen', [...wahl]); else S.entfernen('themen');
  trainerWahlFolgt();
  lauf = null;
  flauf = null;
  setzeEntwurf(null);
  if (tz) tz.queue = [];
}
// Der Trainer übernimmt «Meine Themen»: alle seine Themen darin sind gewählt, sonst müsste man unter «Trainer» nochmals
// wählen. Dort lässt sich die Auswahl danach weiter eingrenzen.
function trainerWahlFolgt() {
  if (!D.trainer || !tp) return;
  tp.wahl = D.trainer.themen.filter(imThema).map(t => t.id);
  speichereTrainer();
}
// Ein Thema an oder aus; das letzte gewählte bleibt
// «Alle» oder ein Thema an und aus. Ohne gewähltes Thema, oder mit allen, gelten alle.
function themaKlick(id) {
  S.entfernen('nur-kern');
  S.entfernen('nur-kern-vorher');
  const w = new Set(id === 'alle' ? [] : wahl || []);
  if (id !== 'alle') { if (w.has(id)) w.delete(id); else w.add(id); }
  wahlSetzen(themen().map(x => x.id).filter(x => w.has(x)));
  const y = scrollY;
  (location.hash.startsWith('#formeln') ? zeigeFormeln : start)();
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
// Plan nach einer Bewertung (Karten, Formeln, Mündlich): Nochmal und Unsicher morgen; Gewusst eine Stufe weiter, eine
// neue Karte in 3 Tagen; vor dem Termin gewusst bleibt die Stufe
function planBox(alt, wie) {
  const b = alt?.b ?? 0;
  const s = wie !== 'gewusst' ? 0 : !alt ? 1 : faellig(alt) ? Math.min((alt.s ?? 0) + 1, PLAN_KARTEN.length - 1) : alt.s ?? 1;
  return { b: wie === 'gewusst' ? Math.min(4, Math.max(3, b + 1)) : wie === 'unsicher' ? 2 : 1, t: Date.now(), s, f: planTag(PLAN_KARTEN[s]) };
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
const setzeEntwurf = e => { entwurf = e; if (e) S.schreiben('entwurf', e); else S.entfernen('entwurf'); };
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

// Knöpfe von Meine Themen: auf der Startseite alle Themen nach Kapiteln, bei den Formeln die Themen mit Formeln
const themaWaehlen = x => `<button class="thema" data-mthema="${esc(x.id)}" aria-pressed="${!!wahl?.has(x.id)}">${ic('check')}<span class="nr">${esc(x.kurz)}</span> ${esc(x.plan?.woche ? ohneWochenKlammer(x.name) : x.name)}${x.labor ? ' <span class="labor">Labor</span>' : ''}${planZeichen(x.plan, x.rolle)}${rolleZeichen(x.rolle)}</button>`;
function themenKnoepfe(liste, nachKapitel) {
  const kaps = nachKapitel && liste.length > D.kapitel.length ? D.kapitel.filter(k => liste.some(x => x.kapitel === k.nr)) : [];
  const knoepfe = l => l.map(themaWaehlen).join('');
  const alle = `<button class="thema" data-mthema="alle" aria-pressed="${!wahl}">${ic('check')}Alle</button>`;
  return `<div role="group" aria-label="Meine Themen">${kaps.length > 1
    ? `<div class="themen" data-mehrfach>${alle}</div>${kaps.map(k => `<h3 class="kap-titel">${k.nr} ${esc(kapitelTitel(k)[0])}</h3><div class="themen" data-mehrfach>${knoepfe(liste.filter(x => x.kapitel === k.nr))}</div>`).join('')}`
    : `<div class="themen" data-mehrfach>${alle}${knoepfe(liste)}</div>`}</div>`;
}

// Unter «Meine Themen»: mit der Auswahl gleich losgehen. Nur, was es zu den gewählten Themen gibt.
function themenLos(tth, kl) {
  if (!wahl) return '<p class="leise themen-los-text" id="themen-los">Wähle Themen, dann startest du hier Trainer, Drill, Karten oder eine eigene Prüfung nur mit ihnen.</p>';
  const da = new Set(tth.map(t => t.id));
  const nDrill = D.drill ? D.drill.filter(a => da.has(a.th)).length : 0;
  const nFragen = D.quiz.reduce((s, x) => s + x.fragen.filter(imThema).length, 0);
  const anzahl = (z, was) => `<span class="anzahl">${z}<span class="sr-only"> ${was}</span></span>`;
  const knoepfe = [
    tth.length && ['#trainer', 'dumbbell', 'Trainer', anzahl(tth.length, tth.length === 1 ? 'Thema' : 'Themen'), ''],
    nDrill && ['#drill', 'rotate-ccw', 'Drill', anzahl(nDrill, nDrill === 1 ? 'Aufgabenart' : 'Aufgabenarten'), ''],
    kl.length && ['#karten', 'layers', 'Karten', anzahl(kl.length, 'Karten'), ''],
    nFragen && ['#quiz', 'timer', 'Eigene Prüfung', anzahl(nFragen, 'Fragen'), ' data-qwahl="eigen"'],
  ].filter(Boolean);
  const titel = `${wahl.size} von ${themen().length} Themen gewählt`;
  if (!knoepfe.length) return `<div class="themen-los" id="themen-los"><p><b>${esc(titel)}.</b> Zu diesen Themen gibt es noch nichts zum Üben, nur die Kapitel zum Nachlesen.</p></div>`;
  return `<div class="themen-los" id="themen-los"><p><b>${esc(titel)}.</b> Damit lernen:</p>
  <div class="knopfreihe">${knoepfe.map(([href, icon, name, z, extra], i) => `<a class="knopf${i ? ' zweit' : ''}" href="${href}"${extra}>${ic(icon)} ${name} ${z}</a>`).join('')}</div></div>`;
}

// Semesterplan (semesterplan.mjs im Bau): Woche und «Ergänzung» an den Themen, auf dem Start eine Liste pro Kapitel
// nach Wochen
// Steht im Titel eine eigene Zählung («Drehstrom (Woche 5)» nach den Folien), gilt die Semesterwoche aus dem Plan
const ohneWochenKlammer = n => n.replace(/\s*\(Wochen?\s[^)]*\)\s*$/, '');
// Mit Rolle zeigt deren Marke «Ergänzung», sonst stünde es doppelt
const planZeichen = (p, rolle) => `${p?.woche ? ` <span class="sw">SW ${esc(p.woche)}</span>` : ''}${p?.art === 'ergaenzung' && !rolle ? ' <span class="labor">Ergänzung</span>' : ''}`;
const PLAN_ART = { pruefung: p => `Prüfung: ${p}`, ergaenzung: () => 'Ergänzung, nicht an der Prüfung', labor: () => 'nur fürs Labor', offen: () => 'Prüfung offen' };
function semesterplanHtml() {
  const zeilen = D.semesterplan;
  if (!zeilen?.length) return '';
  const erste = z => z.wochen.length ? z.wochen[0] : Infinity;
  const sortiert = zeilen.map((z, i) => [z, i]).sort((a, b) => a[0].kap - b[0].kap || erste(a[0]) - erste(b[0]) || a[1] - b[1]).map(x => x[0]);
  const belegt = new Set(zeilen.flatMap(z => z.th));
  const ohne = themen().filter(t => !belegt.has(t.id));
  return `<p class="leise themen-text">Wann ein Thema im Semester drankommt und ob es an die Prüfung kommt, so wie es in den Unterlagen steht. Prüfungsangaben gelten für das genannte Semester.</p>
  <ul class="liste">${sortiert.map(z => `<li><a class="zeile" href="#kapitel-${z.kap}"${z.anker ? ` data-anker="${esc(z.anker)}"` : ''}><span class="rund">${ic('calendar')}</span><span class="text"><span class="name">${z.woche ? `Woche ${esc(z.woche)}: ` : ''}${esc(z.name)}</span><span class="neben">${esc([z.woche ? '' : 'Woche offen', PLAN_ART[z.art](z.pruefung), z.rolle && !(z.rolle === 'ergaenzung' && z.art === 'ergaenzung') ? `Rolle: ${ROLLE_TEXT[z.rolle]}` : '', z.semester, `Quelle: ${z.quelle}`].filter(Boolean).join(' · '))}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`).join('')}</ul>
  ${ohne.length ? `<p class="leise themen-legende">Noch ohne Beleg: ${esc(ohne.map(t => `${t.kurz} ${t.name}`).join(', '))}.</p>` : ''}`;
}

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

// Aufbau: Kopf, dein Stand (sobald es einen gibt), Kapitel mit allem, was dazugehört, Werkzeuge nach Zweck (Üben, Planen,
// Nachschlagen), Prüfung und zum Schluss Seltenes zum Aufklappen (Meine Themen, Semesterplan, Vorkenntnisse, Zusammenhänge).

// Was zu einem Kapitel gehört. Trainer-Themen kommen über ihre Themen (th) dazu: Die Einteilung des Trainers (kap) ist
// bei manchen Modulen eine andere als die der Kapitel. Quiz eines Kapitels heissen k2-…, solche über alle Kapitel k0-….
const kapitelVon = x => new Set((x.th || []).map(id => themen().find(t => t.id === id)?.kapitel).filter(Boolean));
const trainerIm = nr => (D.trainer ? D.trainer.themen.filter(t => { const k = kapitelVon(t); return k.size ? k.has(nr) : t.kap === nr; }) : []);
const quizIm = nr => D.quiz.filter(q => !q.gp && q.kapitel === nr);
// «Schwingungen (Zwischenprüfung)»: Die Klammer am Schluss steht als graue Zeile unter dem Titel
const kapitelTitel = k => { const m = k.titel.match(/^(.*\S)\s*\(([^()]*)\)$/); return m ? [m[1], m[2]] : [k.titel, '']; };
// Teile, die es in jedem Kapitel gibt (abschnitte[].neben vom Bau), stehen klein unter den Themen

// Aufgeklappte Teile merkt sich der Browser; beim ersten Besuch ist das erste Kapitel offen
let offen = null;
const istOffen = id => (offen ||= new Set(S.lesen('offen', [`kap-${D.kapitel[0]?.nr}`]))).has(id);
haupt.addEventListener('toggle', e => {
  const id = e.target.dataset.offen;
  if (!id || istOffen(id) === e.target.open) return;
  if (e.target.open) offen.add(id); else offen.delete(id);
  S.schreiben('offen', [...offen]);
}, true);
const klappe = (id, kopf, inhalt, extra = '') => `<details class="klappe" data-offen="${id}" data-schluessel="${id}"${extra}${istOffen(id) ? ' open' : ''}><summary>${kopf}<span class="pfeil">${ic('chevron-down')}</span></summary><div class="klappe-inhalt">${inhalt}</div></details>`;
const klappeKopf = (rund, name, neben) => `${rund}<span class="text"><span class="name">${name}</span>${neben ? `<span class="neben">${neben}</span>` : ''}</span>`;
// Ein Ziel in einem zugeklappten Teil: erst aufklappen, dann hinrollen
function aufklappen(el) {
  for (let d = el?.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])')) {
    d.setAttribute('data-sofort', ''); // ohne Übergang, damit das Ziel gleich an seiner Stelle steht
    d.open = true;
    requestAnimationFrame(() => d.removeAttribute('data-sofort'));
  }
}
// Grosse Kapitelnummer (Auftrag 95) und daneben ein kleiner Ring: der Anteil, der sitzt
const ziffer = nr => `<span class="kap-ziffer"><span class="sr-only">Kapitel </span>${nr}</span>`;
const ring = p => `<span class="ring${p ? '' : ' leer-ring'}" style="--p:${p}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle class="voll" cx="24" cy="24" r="20" pathLength="100"/></svg><span class="sr-only">, ${p} Prozent sitzt.</span></span>`;

// Anteil, der sitzt: Mittel aus den Trainer-Themen mit drei in Folge (aktuelle Stufe) und den sicheren Karten. Gleiche
// Rechnung für den Ring eines Kapitels und für «Mein Stand» (gesamt über alle Kapitel).
function anteilSitzt(tr, kk) {
  const sitzt = tr.filter(t => fortVon(t.id, tp.stufe).serie >= 3).length, sicher = kartenStand(kk).sicher;
  const anteile = [tr.length ? sitzt / tr.length : null, kk.length ? sicher / kk.length : null].filter(x => x !== null);
  return anteile.length ? Math.round(100 * anteile.reduce((a, b) => a + b, 0) / anteile.length) : 0;
}
const kapitelAnteil = k => anteilSitzt(trainerIm(k.nr).filter(imThema), D.karten.filter(x => x.kapitel === k.nr && imThema(x)));

function kapitelKlappe(k) {
  const [name, zusatz] = kapitelTitel(k);
  const tr = trainerIm(k.nr).filter(imThema), kk = D.karten.filter(x => x.kapitel === k.nr && imThema(x)), qs = quizIm(k.nr);
  const dr = (D.drill || []).filter(a => tr.some(t => t.id === a.th));
  const sitzt = tr.filter(t => fortVon(t.id, tp.stufe).serie >= 3).length, sicher = kartenStand(kk).sicher;
  const p = anteilSitzt(tr, kk);
  const stoff = k.abschnitte.filter(a => !a.neben), rest = k.abschnitte.filter(a => a.neben); // Nebenteile markiert der Bau (NEBENTEIL in teile.mjs)
  const gemacht = qs.filter(q => volleLaeufe(q).length);
  const weg = (href, icon, titel, text, extra = '') => `<li><a class="kap-weg" href="${href}"${extra}>${ic(icon)}<b>${titel}</b><small>${esc(text)}</small></a></li>`;
  const wege = [
    weg(`#kapitel-${k.nr}`, 'book-open', 'Theorie', `${stoff.length} ${stoff.length === 1 ? 'Abschnitt' : 'Abschnitte'}`),
    tr.length && weg('#trainer', 'dumbbell', 'Trainer', `${sitzt} von ${tr.length} sitzen`, ` data-tkapitel="${k.nr}"`),
    dr.length && weg(`#drill/kapitel-${k.nr}`, 'rotate-ccw', 'Drill', `${dr.length} Aufgabenarten`),
    kk.length && weg('#karten', 'layers', 'Karten', `${sicher} von ${kk.length} sicher`, ` data-kkapitel="${k.nr}"`),
    qs.length && weg('#quiz', 'list-checks', 'Quiz', qs.length === 1 ? (gemacht.length ? `Bestwert ${fmt(Math.max(...volleLaeufe(qs[0]).map(r => r.p)))} von ${maxPunkte(qs[0].fragen)}` : `${qs[0].fragen.length} Fragen`)
      : `${gemacht.length} von ${qs.length} gelöst`, ` data-qwahl="${esc((qs.find(q => !gemacht.includes(q)) || qs[0]).id)}"`),
  ].filter(Boolean);
  const woche = a => D.semesterplan?.find(z => z.kap === k.nr && z.anker === a.id && z.woche)?.woche;
  const sprung = (a, text) => `<a href="#kapitel-${k.nr}" data-anker="${esc(a.id)}">${text}</a>`;
  return klappe(`kap-${k.nr}`, klappeKopf(ziffer(k.nr), esc(name), esc(zusatz)) + ring(p), `<ul class="kap-wege" aria-label="Kapitel ${k.nr} lernen">${wege.join('')}</ul>
    ${stoff.length ? `<ul class="kap-themen" aria-label="Themen in Kapitel ${k.nr}">${stoff.map(a => `<li>${sprung(a, `<span>${esc(a.titel)}</span>${woche(a) ? ` <span class="sw">SW ${esc(woche(a))}</span>` : ''}`)}</li>`).join('')}</ul>` : ''}
    ${rest.length ? `<p class="kap-rest">${rest.map(a => sprung(a, esc(a.neben))).join('')}</p>` : ''}`, ` id="kap-${k.nr}"`);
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
  const bestwert = x => { const l = volleLaeufe(x); return l.length ? Math.max(...l.map(r => r.p)) : null; };
  const best = q ? bestwert(q) : null;
  const max = q ? maxPunkte(q.fragen) : 0;
  const tf = tr ? Object.keys(tp.fehler).length : 0;
  const sitzt = tth.filter(t => fortVon(t.id, tp.stufe).serie >= 3).length;
  const geuebt = tth.filter(t => fortVon(t.id, tp.stufe).n).length;
  const h = heuteFaellig();
  const nt = themen().length;
  const st = window.ViaPlan && tr ? standLesen() : null;
  const pl = window.ViaPlan && tr ? planLesen() : null;
  const planH = pl ? planHeute(pl) : [];
  // Im Kopf nur kurze Angaben, alles Weitere in der Liste unter «Prüfung». Ohne anstehende Prüfung: was es zu lernen gibt.
  const kurz = p.zeilen.filter(z => ['Dauer', 'Form', 'Hilfsmittel'].includes(z[0])).map(z => z[1]);
  const t = termin();
  const nFragen = D.quiz.reduce((s, x) => s + x.fragen.length, 0);
  const gewaehlt = wahl && `${wahl.size} von ${nt} Themen gewählt`;
  const fakten = (aktiv
    ? [wannText(t).replace(/\s*\(.*\)/, ''), ...(kurz.every(z => z.length <= 32) ? kurz : []), gewaehlt]
    : [gewaehlt || (nt > 1 && `${nt} Themen`), D.karten.length && `${D.karten.length} Karten`, nFragen && `${nFragen} Quizfragen`]).filter(Boolean);
  const laeuft = qlauf && !qlauf.ende && quizVon(qlauf.id);
  const alleFehler = fehler.length + tf;
  const wert = (href, zahl, von, name, balken, extra = '') => `<a class="wert" href="${href}"${extra}><span class="zahl">${zahl}${von ? `<small>von ${von}</small>` : ''}</span><b>${esc(name)}</b>${balken ? `<div class="balken" aria-hidden="true">${balken.map(([art, w]) => `<i class="b-${art}" style="width:${w}%"></i>`).join('')}</div>` : ''}</a>`;
  // Erst zeigen, wenn es etwas zu zeigen gibt: Vier Nullen helfen am ersten Tag niemandem
  const werte = geuebt || k.neu < n || best !== null || alleFehler ? [
    tth.length && wert('#trainer', sitzt, tth.length, 'Themen sitzen', [['sicher', 100 * sitzt / tth.length]]),
    n && wert('#karten', k.sicher, n, 'Karten sicher', [['sicher', 100 * k.sicher / n], ['unsicher', 100 * k.unsicher / n], ['nochmal', 100 * k.nochmal / n]]),
    best !== null && wert('#quiz', fmt(best), max, q.gp ? 'Generalprobe' : q.titel, [['richtig', 100 * best / max]], ` data-qwahl="${esc(q.id)}"`),
    wert('#fallen', alleFehler, 0, alleFehler === 1 ? 'Offener Fehler' : 'Offene Fehler'),
  ].filter(Boolean) : [];
  // Erster Knopf: was heute fällig ist, dann der Lernplan von heute, sonst Trainer oder Karten. Zweiter: der Lernplan,
  // sonst die Generalprobe vor der Prüfung oder eine eigene Prüfung.
  const planKnopf = art => `<a class="${art}" href="#plan">${ic('calendar')} Heute im Lernplan <span class="anzahl">${planH.length}<span class="sr-only"> offen</span></span></a>`;
  const erster = h.n ? `<button class="knopf" data-heute="">${ic('rotate-ccw')} Heute wiederholen <span class="anzahl">${h.n}<span class="sr-only"> fällig</span></span></button>`
    : planH.length ? planKnopf('knopf')
    : tth.length ? `<a class="knopf" href="#trainer">${ic('dumbbell')} Trainer</a>` : n ? `<a class="knopf" href="#karten">${ic('layers')} Karten lernen</a>` : '';
  const zweiter = h.n && planH.length ? planKnopf('knopf zweit') : aktiv && gp ? `<a class="knopf zweit" href="#quiz" data-qwahl="${esc(gp.id)}">${ic('timer')} ${gps.length > 1 ? esc(gp.titel) : 'Generalprobe'}</a>`
    : nFragen ? `<a class="knopf zweit" href="#quiz" data-qwahl="eigen">${ic('timer')} Eigene Prüfung</a>` : '';
  const kuerzel = esc(D.modul.marke || D.modul.kuerzel.toUpperCase());
  const nAbschnitte = D.kapitel.reduce((n, k) => n + (k.nStoff || 0), 0);
  const quizZeile = x => zeileLink('#quiz', x.gp ? 'timer' : 'list-checks', x.titel, laeuft === x ? `Läuft, Frage ${qlauf.pos + 1} von ${qlauf.reihe.length}`
    : `${x.fragen.length} Fragen · ${x.minuten} Minuten${bestwert(x) === null ? '' : ` · Bestwert ${fmt(bestwert(x))} von ${maxPunkte(x.fragen)}`}`, ` data-qwahl="${esc(x.id)}"`);
  const gruppen = [
    ['Üben', [
      tr && zeileLink('#trainer', 'dumbbell', 'Trainer', 'Neue Zahlen bei jeder Aufgabe, 3 Stufen'),
      D.drill && zeileLink('#drill', 'rotate-ccw', 'Drill', 'Antwort tippen, sofort geprüft, 3 Niveaus'),
      n && zeileLink('#karten', 'layers', 'Karten', h.karten.length ? `${h.karten.length} heute fällig` : `${k.neu + k.nochmal + k.unsicher} zu üben`),
      ...D.quiz.filter(x => !x.gp && !D.kapitel.some(y => quizIm(y.nr).includes(x))).map(quizZeile),
      zeileLink('#fallen', 'triangle-alert', 'Fallen', alleFehler ? `${alleFehler} eigene Fehler, dazu typische Fallen` : 'Typische Fehler und Schnelltests'),
    ]],
    ['Planen', (tr && window.ViaPlan ? [
      zeileLink('#plan', 'calendar', 'Lernplan', pl ? `${planH.length ? `Heute ${planH.length} ${planH.length === 1 ? 'Aufgabe' : 'Aufgaben'}` : 'Heute nichts offen'} · ${pl.cfg.art === 'pruefung' ? 'Prüfung' : 'Ziel'} am ${kurzTag(pl.cfg.datum)}` : 'Tag für Tag bis zur Prüfung'),
      zeileLink('#einstufung', 'eye', 'Einstufungstest', st.test ? `Test vom ${kurzTag(st.test)} · ${tr.themen.filter(x => x.id in st.nv).length} von ${tr.themen.length} Themen` : 'Zeigt, wo du stehst'),
      zeileLink('#themen', 'grid', 'Nach Thema lernen', 'Alle Themen mit deinem Stand'),
    ] : []).concat(zeileLink('#stand', 'chart-column', 'Mein Stand', kkZeile()))],
    ['Nachschlagen', [
      D.formeln && zeileLink('#formeln', 'sigma', 'Formelsammlung', h.formeln.length ? `${h.formeln.length} heute zum Abfragen` : 'Ansehen, drucken, abfragen'),
      FO && zeileLink('#folien', 'presentation', 'Folien', FO.kurz()),
      FO && D.unterlagen?.length && zeileLink('#folien', 'download', 'Alles herunterladen', 'Folien, Formelsammlung und Prüfungen als ZIP'),
      D.rechner && zeileLink('#rechner', 'calculator', 'Taschenrechner', 'Bedienung Schritt für Schritt'),
      ...(D.nachschlagen || []).map(x => zeileLink(x.href, x.icon, x.name, x.text.split(':')[0])),
    ]],
  ].map(([name, zeilen]) => [name, zeilen.filter(Boolean)]).filter(([, zeilen]) => zeilen.length);
  const proben = [
    D.muendlich && zeileLink('#quiz', 'timer', 'Mündlich üben', `${D.muendlich.fragen.filter(imThema).length} Fragen · laut antworten, aufdecken, abhaken`, ' data-qwahl="muendlich"'),
    ...gps.map(quizZeile),
    nFragen && zeileLink('#quiz', 'list-checks', 'Eigene Prüfung', 'Aus deinen Themen, Dauer wählbar', ' data-qwahl="eigen"'),
  ].filter(Boolean);
  const rund = icon => `<span class="rund">${ic(icon)}</span>`;
  const mehr = [
    nt > 1 && klappe('meine-themen', klappeKopf(rund('list-checks'), 'Meine Themen', wahl ? `${wahl.size} von ${nt} gewählt` : `Alle ${nt} gewählt`), `
  <p class="leise themen-text">Karten, ${FX.length ? 'Formeln, ' : ''}Trainer, eigene Prüfung und «Heute wiederholen» nehmen nur die gewählten Themen. Gilt in diesem Browser.</p>
  ${S.lesen('themen-neu', false) ? '<p class="hinweis" data-themen-neu>Die Themen sind neu eingeteilt. Deine bisherige Wahl passt nicht mehr, wähle bitte neu.</p>' : ''}
  ${nurKernSchalter()}
  ${themenKnoepfe(themen(), true)}
  ${themenLos(tth, kl)}
  ${themen().some(x => x.labor) ? '<p class="leise themen-legende">«Labor» zählt nur fürs Labor. Trägst du eine Prüfung ein, wählt die App alle anderen Themen.</p>' : ''}`, ' id="meine-themen"'),
    D.semesterplan?.length && klappe('semesterplan', klappeKopf(rund('calendar'), 'Semesterplan', 'Wann welches Thema drankommt'), semesterplanHtml(), ' id="semesterplan"'),
    (D.vorkenntnisse?.length || D.aufbauend?.length) && klappe('vorkenntnisse', klappeKopf(rund('book-open'), 'Vorkenntnisse', 'Laut Modulhandbuch'), vorkenntnisseHtml(), ' id="vorkenntnisse"'),
    D.zusammenhaenge?.length && klappe('zusammenhaenge', klappeKopf(rund('workflow'), 'Zusammenhänge', 'Wo dir der Stoff in anderen Modulen begegnet'), zusammenhaengeHtml(), ' id="zusammenhaenge"'),
    lernstandKlappe(rund),
  ].filter(Boolean);
  kurzstandSchreiben();
  zeichne('start', `
<section class="held"><div class="wrap">
  <div>
    ${aktiv && D.modul.name ? `<p class="modul">${kuerzel} · ${esc(D.modul.name)}</p>` : `<p class="modul dachzeile">${kuerzel} · ${D.kapitel.length} Kapitel<span class="dz-zusatz"> · ${nAbschnitte} ${nAbschnitte === 1 ? 'Abschnitt' : 'Abschnitte'}</span></p>`}
    <h1>${esc(aktiv ? p.titel || 'Prüfung' : D.modul.name || D.modul.marke || D.modul.kuerzel.toUpperCase())}</h1>
    <p class="info"><span>${fakten.map(f => `<span class="fakt">${esc(f)}</span>`).join(' · ')}</span></p>
    <div class="knopfreihe">${erster}${zweiter}</div>
    ${aktiv ? '' : `<p class="held-termin"><button class="textknopf" type="button" data-termin="aendern" data-ort="held">${ic('calendar')}Prüfung eintragen</button></p>`}
  </div>
  ${bild()}
</div></section>
<div class="wrap modul-start">
${werte.length ? `<section class="abschnitt" id="stand" aria-label="Dein Stand"><div class="abschnitt-kopf"><h2>Dein Stand</h2><a class="mehr-link" href="#stand">${ic('chart-column')}Mein Stand</a></div><div class="werte${werte.length === 4 ? ' vier' : ''}">${werte.join('')}</div></section>` : ''}
<section class="abschnitt" id="kapitel" aria-label="Kapitel"><h2>Kapitel</h2>
  <p class="leise">Theorie und Übungen pro Kapitel. Der Ring zeigt, wie viel davon sitzt.</p>
  <div class="klappen">${D.kapitel.map(kapitelKlappe).join('')}</div>
</section>
<div class="werkzeuge" data-schluessel="werkzeuge">${gruppen.map(([name, zeilen]) => `<section class="abschnitt" data-schluessel="w-${name}" aria-label="${name}"><h2>${name}</h2><ul class="liste">${zeilen.join('')}</ul></section>`).join('')}</div>
<section class="abschnitt" id="die-pruefung" aria-label="Prüfung"><h2>Prüfung</h2><div class="zwei">
  <dl class="fakten">${terminZeile(t)}${p.zeilen.map(z => `<div><dt>${esc(z[0])}</dt><dd>${esc(z[1])}</dd></div>`).join('')}</dl>
  ${proben.length ? `<ul class="liste">${proben.join('')}</ul>` : ''}
</div></section>
${mehr.length ? `<section class="abschnitt" id="mehr" aria-label="Mehr zum Modul"><h2>Mehr zum Modul</h2><div class="klappen">${mehr.join('')}</div></section>` : ''}
</div>`);
}

// ---------- Mein Stand (seite/stand.js, Auftrag 86) ----------
// Eine Seite je Modul: wo stehe ich, was ist erledigt, was läuft gut und was nicht, was ist als Nächstes dran, dazu die
// Lernzeit der letzten 12 Wochen. Alles aus den Daten in diesem Browser; neu gespeichert wird nur die Lernzeit je Tag.
const VS = () => window.ViaStand;
// Könnenskarte (Auftrag 106): jede Probe als Ereignis buchen, die Stufe rechnet seite/stand.js
function koennenBuchen(e) {
  if (!VS() || !e.th?.length) return;
  try { S.schreiben('koennen', VS().koennenBuchen(S.lesen('koennen', {}), e, isoVon(heute()))); } catch (err) { console.error(err); }
}
const tageSeit = ms => (ms ? Math.max(0, Math.round((heute() - new Date(new Date(ms).toDateString())) / 864e5)) : 0);
const themaName = x => (x.plan?.woche ? ohneWochenKlammer(x.name) : x.name);
function standDaten() {
  const trTh = D.trainer ? D.trainer.themen.filter(imThema) : [];
  return VS().rechnen({
    heute: isoVon(heute()), pruefung: termin().datum, faellig: heuteFaellig().n,
    gesamt: anteilSitzt(trTh, D.karten.filter(imThema)),
    kapitel: D.kapitel.map(k => ({ nr: k.nr, name: kapitelTitel(k)[0], p: kapitelAnteil(k) })),
    themen: themen().filter(x => imThema({ th: [x.id] })).map(x => ({ id: x.id, name: themaName(x), kapitel: x.kapitel })),
    karten: D.karten, formeln: FX, trainer: D.trainer?.themen || [], quiz: D.quiz,
    boxen, ergebnisse, fehler, trainerFehler: tp.fehler, fort: tp.fort, zeiten: tp.zeiten,
    drill: S.lesen('drill', {})?.stand || {}, aufgaben: geloestLesen(), plan: window.ViaPlan && D.trainer ? planLesen() : null, zeit: S.lesen('lernzeit', {}),
  });
}
// Zeile auf dem Start: wie viele Themen die Zielstufe haben
function kkZeile() {
  if (!VS()) return 'Erledigt, läuft gut, hakt, als Nächstes';
  const ks = koennenDaten();
  return ks.zeilen.some(z => z.s > 0) ? `Könnenskarte: ${ks.aufZiel} von ${ks.zeilen.length} Themen auf Stufe ${ks.ziel}` : 'Könnenskarte, erledigt, läuft gut, hakt';
}
// Kurzer Stand für die Übersicht des Lernportals (start.js): Anteil, der sitzt, und ob schon etwas gelernt wurde
function kurzstandSchreiben() {
  if (!VS()) return;
  try {
    const st = standDaten();
    if (st.gelernt) S.schreiben('kurzstand', { p: st.wo.gesamt, d: isoVon(heute()) });
  } catch (e) { console.error(e); }
}
const tagKurz = ms => { const d = new Date(ms); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const ringGross = p => `<span class="ring gross${p ? '' : ' leer-ring'}" style="--p:${p}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="voll" cx="24" cy="24" r="21" pathLength="100"/></svg><span class="nr">${p}<small>%</small></span></span>`;
// Üben für ein Thema: der Trainer mit dem ersten passenden Thema (Stufe 1, wenn es hakt, sonst 2), sonst die Karten
// seines Kapitels; dazu die Theorie
function standUeben(t, hakt) {
  const tr = D.trainer?.themen.find(x => (x.th || []).includes(t.id));
  const name = esc(t.name);
  const ueben = tr && window.ViaPlan ? `<a class="knopf klein zweit" href="#trainer" data-plos="${esc(tr.id)}|${hakt ? 1 : 2}" aria-label="Üben: ${name}">Üben</a>`
    : D.karten.some(k => k.kapitel === t.kapitel && (k.th || []).includes(t.id)) ? `<a class="knopf klein zweit" href="#karten" data-kkapitel="${t.kapitel}" aria-label="Karten üben: ${name}">Üben</a>` : '';
  return `${ueben}<a class="textknopf" href="#kapitel-${t.kapitel}" aria-label="Theorie: ${name}">Theorie</a>`;
}
function zeigeStand() {
  if (!VS()) return start();
  const st = standDaten();
  kurzstandSchreiben();
  const kuerzel = esc(D.modul.marke || D.modul.kuerzel.toUpperCase());
  const kopf = `<header class="seitenkopf"><h1>Mein Stand</h1><p>Wo du in ${kuerzel} stehst: aus dem, was du in diesem Browser gelernt hast.${wahl ? ` Nur deine ${wahl.size} gewählten Themen.` : ''}</p></header>`;
  if (!st.gelernt && !Object.keys(S.lesen('koennen', {}) || {}).length) {
    zeichne('stand', `<div class="wrap"><div class="stand-seite">${kopf}${leer('Noch nichts gelernt', 'Sobald du Karten lernst, im Trainer übst oder ein Quiz machst, steht hier dein Stand.',
      `${D.trainer ? `<a class="knopf" href="#trainer">${ic('dumbbell')} Trainer</a>` : ''}${D.karten.length ? `<a class="knopf zweit" href="#karten">${ic('layers')} Karten lernen</a>` : ''}`)}</div></div>`);
    return;
  }
  const { wo, erledigt: e, naechst: n } = st;
  const bis = wo.bis === null ? 'nicht eingetragen' : wo.bis < 0 ? 'vorbei' : wo.bis === 0 ? 'heute' : wo.bis === 1 ? 'morgen' : `in ${wo.bis} Tagen`;
  const fakt = (name, wert, extra = '') => `<div><dt>${name}</dt><dd${extra}>${wert}</dd></div>`;
  const planText = wo.plan ? `${wo.plan.fertig} von ${wo.plan.von} erledigt${wo.plan.rueckstand ? `, <span class="st-rueck">${wo.plan.rueckstand} ${wo.plan.rueckstand === 1 ? 'Tag' : 'Tage'} im Rückstand</span>` : ''}` : '';
  // Die Zahl steht sichtbar daneben: der Ring braucht hier keinen eigenen Text für Vorleser
  const kapitel = wo.kapitel.map(k => `<li><a href="#kapitel-${k.nr}">${ring(k.p).replace(/<span class="sr-only">[^<]*<\/span>/, '')}<span class="text"><span class="leise">Kapitel ${k.nr}</span><b>${esc(k.name)}</b></span><span class="zahl">${k.p} %</span></a></li>`).join('');
  const zuletzt = x => (x ? `<small>zuletzt ${tagKurz(x)}</small>` : '');
  const zahl = (wert, name, x, art = '') => `<div class="st-zahl"><dt>${name}</dt><dd><span class="zahl${art}">${wert}</span>${x || ''}</dd></div>`;
  const zahlen = [
    D.karten.length && zahl(e.karten.n, e.karten.n === 1 ? 'Karte gelernt' : 'Karten gelernt', zuletzt(e.karten.letzt)),
    FX.length && zahl(e.formeln.n, e.formeln.n === 1 ? 'Formel abgefragt' : 'Formeln abgefragt', zuletzt(e.formeln.letzt)),
    D.quiz.length && zahl(e.quiz.n, 'Quiz und Proben', `<small>${e.quiz.bestanden} ab 80 %</small>${zuletzt(e.quiz.letzt)}`),
    D.trainer && zahl(e.trainer.n, e.trainer.n === 1 ? 'Trainer-Aufgabe' : 'Trainer-Aufgaben', zuletzt(e.trainer.letzt)),
    D.drill && zahl(e.drill.n, 'Drill-Arten geübt'),
    mitAufgaben() && zahl(e.aufgaben.n, e.aufgaben.n === 1 ? 'Aufgabe im Text gelöst' : 'Aufgaben im Text gelöst',
      `${zuletzt(e.aufgaben.letzt)}${e.aufgaben.n ? '<button class="textknopf klein" type="button" data-aufgaben-zurueck>Zurücksetzen</button>' : ''}`),
    zahl(VS().minText(e.zeit.sieben), 'Lernzeit 7 Tage', `<small>${VS().minText(e.zeit.achtundzwanzig)} in 28 Tagen</small>`, ' zeit'),
  ].filter(Boolean).join('');
  const liste = (l, hakt, leerText) => (l.length ? `<ul class="st-themen">${l.map(t => `<li><span class="text"><b>${esc(t.name)}</b><small>${esc(t.grund)}</small></span><span class="rechts">${standUeben(t, hakt)}</span></li>`).join('')}</ul>`
    : `<p class="leise">${leerText}</p>`);
  const als = [
    n.faellig && `<li><button class="zeile" type="button" data-heute=""><span class="rund">${ic('rotate-ccw')}</span><span class="text"><span class="name">Heute wiederholen</span><span class="neben">${n.faellig} fällig</span></span><span class="pfeil">${ic('chevron-right')}</span></button></li>`,
    n.plan && zeileLink('#plan', 'calendar', `Lernplan, ${kurzTag(n.plan.d)}`, n.plan.txt),
    n.schwach && zeileLink(`#kapitel-${n.schwach.nr}`, 'triangle-alert', `Kapitel ${n.schwach.nr}: ${n.schwach.name}`, `Erst ${n.schwach.p} % sitzen, die Prüfung ist ${bis}`),
  ].filter(Boolean);
  const tageMit = st.raster.filter(t => t.min > 0);
  const summe = tageMit.reduce((s, t) => s + t.min, 0);
  const wt = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const zelle = t => { const d = tagAus(t.d); const txt = `${WTAG[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.: ${t.min ? VS().minText(t.min) : 'nichts'}`; return `<i class="s${t.stufe}" title="${txt}"></i>`; };
  zeichne('stand', `<div class="wrap"><div class="stand-seite">${kopf}
<section class="abschnitt" aria-labelledby="st-wo"><h2 id="st-wo">Wo stehe ich</h2>
  <div class="st-wo">
    <div class="st-gesamt">${ringGross(wo.gesamt)}<p><b>sitzt</b><span class="leise">über alle Kapitel, wie die Ringe auf dem Start</span></p></div>
    <dl class="fakten st-fakten">${fakt('Prüfung', bis)}${wo.plan ? fakt('Lernplan', planText) : ''}</dl>
  </div>
  <ul class="st-kapitel" aria-label="Kapitel">${kapitel}</ul>
</section>
${koennenHtml()}
<section class="abschnitt" aria-labelledby="st-erledigt"><h2 id="st-erledigt">Erledigt</h2><dl class="st-zahlen">${zahlen}</dl></section>
<div class="st-zwei">
  <section class="abschnitt" aria-labelledby="st-gut"><h2 id="st-gut"><span class="st-punkt gut" aria-hidden="true">${ic('check')}</span>Läuft gut</h2>${liste(st.gut, false, 'Noch kein Thema, das ganz sitzt.')}</section>
  <section class="abschnitt" aria-labelledby="st-nicht"><h2 id="st-nicht"><span class="st-punkt nicht" aria-hidden="true">${ic('triangle-alert')}</span>Läuft nicht</h2>${liste(st.nicht, true, 'Kein Thema hakt gerade.')}</section>
</div>
<section class="abschnitt" aria-labelledby="st-naechst"><h2 id="st-naechst">Als Nächstes</h2>${als.length ? `<ul class="liste">${als.join('')}</ul>` : '<p class="leise">Heute ist nichts fällig. Weiter mit dem nächsten Kapitel.</p>'}</section>
<section class="abschnitt" aria-labelledby="st-aktiv"><h2 id="st-aktiv">Die letzten 12 Wochen</h2>
  <p class="leise">An ${tageMit.length} ${tageMit.length === 1 ? 'Tag' : 'Tagen'} gelernt, zusammen ${VS().minText(summe)}. Gezählt wird die Zeit, in der du auf dieser Seite etwas tust.</p>
  <figure class="st-raster-box"><div class="st-tage" aria-hidden="true">${wt.map((w, i) => `<span>${i % 2 ? '' : w}</span>`).join('')}</div>
  <div class="st-raster" role="img" aria-label="Lernzeit je Tag der letzten 12 Wochen: an ${tageMit.length} Tagen gelernt, zusammen ${VS().minText(summe)}">${st.raster.map(zelle).join('')}</div></figure>
  <p class="st-legende leise" aria-hidden="true">nichts <i class="s0"></i><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i> über 1 Stunde</p>
</section>
<div class="knopfreihe"><button class="knopf zweit" type="button" data-stand-kopieren>${ic('copy')} Stand als Text kopieren</button><span class="st-meldung leise" role="status" aria-live="polite"></span></div>
</div></div>`);
}
// Könnenskarte: Zielstufe 4 (Vorgabe) oder 5 («ganz beherrschen»), gespeichert je Modul
const zielStufe = () => (S.lesen('zielstufe', 4) === 5 ? 5 : 4);
function koennenDaten() {
  const gps = D.quiz.filter(x => x.gp);
  const besten = gps.map(g => (ergebnisse[g.id] || []).filter(r => r.max > 0).map(r => 100 * r.p / r.max)).flat();
  const th = themen().filter(x => imThema({ th: [x.id] })).map(x => ({ id: x.id, name: themaName(x), kapitel: x.kapitel }));
  return VS().koennenStand(S.lesen('koennen', {}), th, { ziel: zielStufe(), mitTrainer: !!D.trainer, gpBest: besten.length ? Math.max(...besten) : null });
}
function koennenHtml() {
  const ks = koennenDaten();
  const gp = D.quiz.find(x => x.gp);
  const zeile = z => `<li${z.id === ks.jetzt ? ' class="jetzt"' : ''}><div class="kk-kopf"><b>${esc(z.name)}</b>${z.id === ks.jetzt ? '<span class="pille akzent">jetzt</span>' : ''}<span class="kk-wert">${z.s}/5 <span class="leise">${esc(z.wort)}</span></span></div>
    <div class="kk-balken" role="img" aria-label="Stufe ${z.s} von 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= z.s ? 'an' : ''}${i === ks.ziel ? ' ziel' : ''}"></i>`).join('')}</div>
    <p class="kk-fehlt">${esc(z.fehlt)}</p></li>`;
  const kapitel = D.kapitel.map(k => ({ k, z: ks.zeilen.filter(z => z.kapitel === k.nr) })).filter(x => x.z.length);
  const lage = ks.beherrscht ? `<p class="hinweis kk-lage">Modul beherrscht: alle Themen auf Stufe ${ks.ziel} und die Generalprobe mit mindestens 80 Prozent.</p>`
    : ks.alleZiel && gp ? `<div class="hinweis kk-lage"><p>Alle Themen haben Stufe ${ks.ziel}. Jetzt die Schlussprüfung: die Generalprobe mit mindestens 80 Prozent. Am schwächsten: ${ks.schwaechste.map(z => esc(z.name)).join(', ')}.</p><div class="knopfreihe"><a class="knopf" href="#quiz" data-qwahl="${esc(gp.id)}" data-schluss>${ic('timer')} Schlussprüfung</a></div></div>`
    : `<p class="leise">${ks.aufZiel} von ${ks.zeilen.length} Themen auf Stufe ${ks.ziel}. Stufen steigen nur durch Proben (höchstens eine am Tag) und sinken, wenn eine Wiederholung nicht sitzt.</p>`;
  return `<section class="abschnitt koennen" aria-labelledby="st-koennen"><div class="abschnitt-kopf"><h2 id="st-koennen">Könnenskarte</h2><span class="kk-gesamt"><span class="zahl">${ks.gesamt} %</span> <span class="leise">der Zielstufe</span></span></div>
  <div class="chips umbruch" role="group" aria-label="Zielstufe"><button class="chip" data-ziel="4" aria-pressed="${ks.ziel === 4}">Ziel 4: kann es allein</button><button class="chip" data-ziel="5" aria-pressed="${ks.ziel === 5}">Ziel 5: ganz beherrschen</button></div>
  ${lage}
  ${D.trainer ? `<p class="kk-einstreuen"><button class="chip" type="button" data-einstreuen aria-pressed="${einstreuenAn()}">${ic('rotate-ccw')} Wiederholung ohne Ankündigung</button></p>` : ''}
  ${kapitel.map(({ k, z }) => `<h3 class="kap-titel">Kapitel ${k.nr}: ${esc(kapitelTitel(k)[0])}</h3><ul class="kk-liste">${z.map(zeile).join('')}</ul>`).join('')}
  <div class="knopfreihe"><button class="knopf zweit" type="button" data-lernsitzung>${ic('lightbulb')} Lernsitzung starten</button><span class="kk-meldung leise" role="status" aria-live="polite"></span></div>
  <p class="leise kk-hinweis">Kopiert einen Text mit deiner Karte und deinen offenen Fallen für ein Gespräch mit Claude (oder einem anderen Sprachmodell) und öffnet claude.ai. Nichts geht weg, bevor du ihn selbst einfügst.</p>
</section>`;
}
// Text für den Skill /tutor: Modul, Karte, offene Fallen mit richtiger Antwort, die schwächsten Themen, Anweisungen
function htmlAlsText(html) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  for (const k of d.querySelectorAll('.katex')) {
    const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    k.replaceWith(tex ? `$${tex}$` : k.textContent);
  }
  return d.textContent.replace(/\s+/g, ' ').trim();
}
function lernsitzungText() {
  const ks = koennenDaten();
  const name = D.modul.name || D.modul.kuerzel.toUpperCase();
  const fallen = fehler.slice(0, 10).map(e => {
    if (e.art === 'quiz') {
      const f = quizFrage(e.quiz, e.nr);
      if (!f) return '';
      const richtig = f.typ === 'kprim' ? f.aussagen.map((h, i) => `${i + 1}. ${htmlAlsText(h)}: ${f.loesung[i] ? 'richtig' : 'falsch'}`).join('; ')
        : htmlAlsText((f.optionen.find(([b]) => b === f.loesung) || [])[1]);
      return `- Frage: ${htmlAlsText(f.stamm)}\n  Richtig: ${richtig}`;
    }
    const k = STAPEL[e.art === 'formel' ? 'formeln' : 'karten'].item(e.id);
    return k ? `- Frage: ${htmlAlsText(e.art === 'formel' ? k.name : k.frage)}\n  Richtig: ${htmlAlsText(e.art === 'formel' ? k.html : k.antwort)}` : '';
  }).filter(Boolean);
  return [`Lernsitzung: ${name} (${D.modul.marke || D.modul.kuerzel.toUpperCase()})`, '',
    `Kapitel: ${D.kapitel.map(k => `${k.nr} ${kapitelTitel(k)[0]}`).join(', ')}`, '',
    'Meine Könnenskarte aus dem Lernportal (Stufen 0 bis 5):', '', VS().koennenText(ks, name), '',
    `Am schwächsten: ${ks.schwaechste.map(z => `${z.name} (${z.s}/5)`).join(', ')}`, '',
    fallen.length ? 'Offene Fallen (meine Fehler, mit der richtigen Antwort):' : 'Offene Fallen: keine', ...fallen, '',
    'So möchte ich lernen (Tutor nach Jane Street, Skill /tutor):',
    '- Zuerst 3 bis 5 Fragen von leicht bis schwer, eine nach der anderen, um meinen Stand zu sehen. Vorher nichts erklären.',
    '- Eine Frage aufs Mal; nach der Frage endet die Nachricht, ohne Tipp und ohne Beispielantwort.',
    '- Falsch: nicht die Antwort geben, sondern eine engere Frage stellen. Erst nach 2 bis 3 Fehlversuchen kurz erklären.',
    '- Streng bewerten: vage oder halb richtige Antworten sind nicht richtig. Eine Stufe steigt erst nach zwei unabhängigen Proben, eine davon aus dem Gedächtnis.',
    '- Frühere Themen ohne Ankündigung wieder prüfen; fällt eine Probe, Stufe senken.',
    `- Nach jeder Änderung die Karte als Text zeigen (Zeilen «Thema [Balken] n/5»). Ziel: alle Themen auf Stufe ${ks.ziel}, dann eine gemischte Schlussprüfung.`,
    '- Rechenaufgaben im FHNW-Prüfungsstil mit Zahlen und Einheiten. Deutsch, Schweizer Rechtschreibung.', ''].join('\n');
}
async function lernsitzungStarten() {
  const ort = document.querySelector('.kk-meldung');
  try {
    await navigator.clipboard.writeText(lernsitzungText());
    if (ort) ort.textContent = 'Text kopiert. In Claude einfügen und senden.';
    window.open('https://claude.ai/new', '_blank', 'noopener');
  } catch { if (ort) ort.textContent = 'Kopieren ging nicht. Der Browser erlaubt es hier nicht.'; }
}
async function standKopieren() {
  const titel = D.modul.marke || D.modul.kuerzel.toUpperCase();
  const text = VS().alsText(standDaten(), titel, isoVon(heute()), VS().koennenText(koennenDaten(), D.modul.name || titel));
  const ort = document.querySelector('.st-meldung');
  try { await navigator.clipboard.writeText(text); if (ort) ort.textContent = 'Kopiert. Einfügen, wo du willst.'; }
  catch { if (ort) ort.textContent = 'Kopieren ging nicht. Der Browser erlaubt es hier nicht.'; }
}
// Lernzeit: Jede Bedienung (Tippen, Klicken, Tasten, Rollen) zählt die Zeit seit der letzten mit, höchstens zwei Minuten
// Pause dazwischen; im Hintergrund zählt nichts. Gebucht wird alle 30 Sekunden und beim Verlassen der Seite.
const LZ_PAUSE = 120e3;
let lzLetzt = 0, lzOffen = 0;
function lernzeitBuchen() {
  if (!D || !VS() || lzOffen < 1000) return;
  S.schreiben('lernzeit', VS().zeitBuchen(S.lesen('lernzeit', {}), isoVon(heute()), lzOffen / 1000));
  lzOffen = 0;
}
function lernzeitTick() {
  const jetzt = Date.now();
  if (document.visibilityState === 'visible' && lzLetzt && jetzt - lzLetzt <= LZ_PAUSE) lzOffen += jetzt - lzLetzt;
  lzLetzt = jetzt;
  if (lzOffen >= 30e3) lernzeitBuchen();
}
for (const art of ['pointerdown', 'keydown', 'scroll', 'input']) addEventListener(art, lernzeitTick, { passive: true, capture: true });
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { lernzeitTick(); lernzeitBuchen(); lzLetzt = 0; } });
addEventListener('pagehide', () => { lernzeitTick(); lernzeitBuchen(); });

// Zeile einer Liste mit Link (Startseite, Zusammenhänge)
function zeileLink(href, icon, name, neben, extra = '') {
  return `<li><a class="zeile" href="${href}"${extra}><span class="rund">${ic(icon)}</span><span class="text"><span class="name">${esc(name)}</span><span class="neben">${esc(neben)}</span></span><span class="pfeil">${ic('chevron-right')}</span></a></li>`;
}

// ---------- Vorkenntnisse laut Modulhandbuch ----------
// Aus lernportal.json (vorkenntnisse): was Modulhandbuch oder Drehbuch als bekannt voraussetzen, mit Semester und Quelle.
// Module im Lernportal sind verlinkt, die anderen stehen ohne Link. «aufbauend»: Module, die dieses voraussetzen.
function vorkenntnisseHtml() {
  const vk = D.vorkenntnisse || [], ab = D.aufbauend || [];
  if (!vk.length && !ab.length) return '';
  const name = v => v.kurz && !v.name.includes(v.kurz) ? `${v.name} (${v.kurz})` : v.name;
  const ohneLink = (icon, titel, neben) => `<li><div class="zeile fest"><span class="rund">${ic(icon)}</span><span class="text"><span class="name">${esc(titel)}</span><span class="neben">${esc(neben)}</span></span></div></li>`;
  const zeileVk = v => v.href
    ? zeileLink(v.href, 'arrow-left', name(v), [v.zusatz, `im Lernportal: ${v.marke}`].filter(Boolean).join(' · '))
    : ohneLink('book-open', name(v), [v.zusatz, 'nicht im Lernportal'].filter(Boolean).join(' · '));
  const quelle = x => `Quelle: ${x.quelle}, ${x.semester}`;
  const eigene = vk.map(e => `${vk.length > 1 || e.teil ? `<h3 class="zh-titel">${esc(e.teil || 'Vorausgesetzt')}</h3>` : ''}<ul class="liste">${e.module.map(zeileVk).join('')}</ul>
  <p class="leise vk-quelle">${e.themen ? `Besonders wichtig: ${esc(e.themen.join(', '))}. ` : ''}${esc(quelle(e))}.</p>`).join('');
  const danach = ab.length ? `<h3 class="zh-titel">Wird vorausgesetzt in</h3><ul class="liste">${ab.map(a => zeileLink(a.href, 'arrow-right', a.teil || `${a.marke}: ${a.name}`,
    [a.kapitel ? `Hier: Kapitel ${a.kapitel}` : '', a.zusatz, quelle(a)].filter(Boolean).join(' · '))).join('')}</ul>` : '';
  return `<div class="vorkenntnisse"><p class="leise">Was das Modulhandbuch als bekannt voraussetzt, für das genannte Semester. Module im Lernportal sind verlinkt.</p>
  ${eigene}${danach}</div>`;
}

// ---------- Zusammenhänge mit anderen Modulen ----------
// Aus lernportal.json (zusammenhaenge), nur aus den Notizen belegt. «ein»: das andere Modul ist Grundlage für dieses,
// «aus»: dieses ist Grundlage für das andere, «wz-ein» und «wz-aus»: Werkzeug (Python), hilft, ist aber keine
// Voraussetzung, «thema»: dasselbe Thema in beiden. Links führen zum Abschnitt dort.
const ZH_GRUPPEN = [
  ['ein', 'Brauchst du aus', 'arrow-left'],
  ['aus', 'Brauchst du später in', 'arrow-right'],
  ['wz-ein', 'Werkzeug dafür', 'monitor'],
  ['wz-aus', 'Hilft als Werkzeug in', 'monitor'],
  ['thema', 'Gleiches Thema in', 'book-open'],
];
const zhText = (x, wo) => `${wo}: Kapitel ${x.kapitel}, ${x.abschnitt}`;
/** Startseite: alle, mit einem Satz dazu; Kapitel (nurKapitel): nur seine, innerhalb der Kapitelseite */
function zusammenhaengeHtml(nurKapitel) {
  const imKapitel = nurKapitel !== undefined;
  const alle = (D.zusammenhaenge || []).filter(z => !imKapitel || z.hier.kapitel === nurKapitel);
  if (!alle.length) return '';
  const gruppen = ZH_GRUPPEN.map(([r, titel, icon]) => {
    const liste = alle.filter(z => z.richtung === r);
    return liste.length ? `<h3 class="zh-titel">${titel}</h3><ul class="liste">${liste.map(z => zeileLink(z.dort.href, icon, `${z.dort.marke}: ${z.thema}`,
      `${zhText(z.dort, 'Dort')} · ${zhText(z.hier, 'Hier')}`)).join('')}</ul>` : '';
  }).join('');
  const satz = imKapitel ? '' : `<p class="leise">Aus den Notizen, ${D.vorkenntnisse?.length ? 'die offiziellen Vorkenntnisse stehen oben' : 'keine offiziellen Voraussetzungen'}. Der Link öffnet den Abschnitt im anderen Modul.</p>`;
  return imKapitel ? `<section class="abschnitt zusammenhaenge" aria-labelledby="s-zusammenhaenge"><h2 id="s-zusammenhaenge">Zusammenhänge mit anderen Modulen</h2>${gruppen}</section>`
    : `<div class="zusammenhaenge">${satz}${gruppen}</div>`;
}

// ---------- Karten und Formeln abfragen ----------
// Zwei Stapel mit gleichem Ablauf und gleichem Plan: die Karten und die Formeln der Formelsammlung (Name lesen, Formel
// aufschreiben, aufdecken). Jeder hat seinen eigenen Durchgang, bewertet wird in boxen (IDs «k…» und «f-…»).
const STAPEL = {
  karten: {
    titel: 'Karten', viele: 'Karten', eine: 'Karte', fehler: 'karte', alle: () => D.karten, item: id => karte(id),
    text: 'Zuerst selbst antworten, dann aufdecken. Gewusste Karten kommen nach 3, 7, 14 und 30 Tagen wieder, andere morgen.',
    leer: () => leer('Noch keine Karten', 'Karten entstehen aus den Karten-Dateien im Vault.', '<a class="knopf" href="#start">Zum Start</a>'),
    kopf: k => `Kapitel ${k.kapitel} · ${esc(k.gruppe)}`, frage: k => k.frage, antwort: k => k.antwort,
  },
  formeln: {
    titel: 'Formeln abfragen', viele: 'Formeln', eine: 'Formel', fehler: 'formel', alle: () => FX, item: id => formelVon(id),
    text: 'Name lesen, Formel im Kopf oder auf Papier aufschreiben, dann aufdecken und ehrlich bewerten. Gewusste Formeln kommen nach 3, 7, 14 und 30 Tagen wieder, die anderen morgen.',
    leer: () => leer('Noch keine Formeln', 'Formeln entstehen aus formeln.md im Vault.', '<a class="knopf" href="#start">Zum Start</a>'),
    kopf: f => `${esc(f.gruppe)} · ${esc(f.karte)}`, frage: f => `${f.html.startsWith('<code>') ? 'Zeile' : 'Formel'} für<span class="f-name">${esc(f.name)}</span>`, // Kurzreferenz Python: Zeilen Code
    antwort: f => `${f.html}${zeichenHtml(f.k)}${hinweisHtml(f.k)}`,
  },
};
const laufVon = art => (art === 'formeln' ? flauf : lauf);
const merkS = (art, id) => `${STAPEL[art].fehler}:${id}`;
const setzeLauf = (art, l) => { if (art === 'formeln') flauf = l; else lauf = l; };
// Der Stapel, der gerade zu sehen ist
const stapelArt = () => (location.hash === '#abfragen' ? 'formeln' : 'karten');

function neuerDurchgang(filter, art = 'karten') {
  let liste = STAPEL[art].alle().filter(imThema);
  if (filter === 'schwierig') liste = liste.filter(k => [1, 2].includes(fach(k.id)));
  else if (filter === 'faellig') liste = liste.filter(k => faellig(boxen[k.id]));
  else if (filter === 'gemerkt') liste = liste.filter(k => gemerkt.has(merkS(art, k.id)));
  else if (filter.startsWith('kapitel:')) liste = liste.filter(k => k.kapitel === +filter.slice(8));
  else if (filter !== 'alle') liste = liste.filter(k => k.gruppe === filter);
  const rang = k => [1, 0, 2, 3, 4][fach(k.id)];
  const reihe = mischen(liste).sort((a, b) => rang(a) - rang(b)).map(k => k.id);
  setzeLauf(art, { nr: Date.now(), filter, reihe, pos: 0, offen: false, zahlen: { gewusst: 0, unsicher: 0, nochmal: 0 } });
}

const zeigeKarten = () => zeigeStapel('karten');
const zeigeAbfragen = () => zeigeStapel('formeln');
function zeigeStapel(art) {
  flug = null; // wer mitten im Flug die Ansicht wechselt, findet die nächste Karte vor
  const st = STAPEL[art];
  const kopf = `<header class="seitenkopf">${art === 'formeln' ? `<p class="zurueck-link"><a href="#formeln">${ic('arrow-left')} Formelsammlung</a></p>` : ''}<h1>${st.titel}</h1>`;
  if (!st.alle().length) {
    zeichne(art, `<div class="wrap">${kopf}</header>${st.leer()}</div>`);
    return;
  }
  const basis = st.alle().filter(imThema);
  if (!basis.length) {
    zeichne(art, `<div class="wrap">${kopf}</header>${themenLeer(st.viele)}</div>`);
    return;
  }
  const nf = basis.filter(k => faellig(boxen[k.id])).length;
  if (!laufVon(art)) neuerDurchgang(nf ? 'faellig' : 'alle', art);
  const l = laufVon(art);
  const schwierig = basis.filter(k => [1, 2].includes(fach(k.id))).length;
  const fertig = l.pos >= l.reihe.length;
  zeichne(art, `<div class="wrap"><div class="trainer">
${kopf}<p>${st.text}</p>${themenLink()}</header>
<div class="chips" id="k-filter" role="group" aria-label="${st.viele} auswählen" data-gleiten>${filterChips(art)}</div>
${fertig ? kartenFertig(schwierig, art) : kartenStapel(art)}
</div></div>`);
}

// Filter über dem Stapel; «Gemerkt» erscheint, sobald eine Karte ein Herz hat
function filterChips(art) {
  const l = laufVon(art), basis = STAPEL[art].alle().filter(imThema);
  const nf = basis.filter(k => faellig(boxen[k.id])).length;
  const schwierig = basis.filter(k => [1, 2].includes(fach(k.id))).length;
  const ng = basis.filter(k => gemerkt.has(merkS(art, k.id))).length;
  const gruppen = [...new Set(basis.map(k => k.gruppe))].filter(Boolean);
  // Kapitel nur bei den Karten (Formeln haben Bereiche) und nur, wenn die Karten aus mehreren Kapiteln kommen
  const kaps = art === 'karten' ? [...new Set(basis.map(k => k.kapitel))].sort((a, b) => a - b) : [];
  const chips = [...(nf || l.filter === 'faellig' ? [['faellig', 'Heute fällig', nf]] : []), ['alle', 'Alle', basis.length],
    ...(schwierig ? [['schwierig', 'Schwierige', schwierig]] : []), ...(ng || l.filter === 'gemerkt' ? [['gemerkt', 'Gemerkt', ng]] : []),
    ...(kaps.length > 1 ? kaps.map(n => [`kapitel:${n}`, `Kapitel ${n}`, basis.filter(k => k.kapitel === n).length]) : []),
    ...gruppen.map(g => [g, g, basis.filter(k => k.gruppe === g).length])];
  return chips.map(([w, t, z]) => `<button class="chip" data-schluessel="${esc(w)}" data-filter="${esc(w)}" aria-pressed="${l.filter === w}">${esc(t)} <span class="zahl">${z}</span></button>`).join('');
}

// Herz: Karte oder Formel merken. Der Knopf wechselt an Ort und Stelle, damit die Füllung steigt; die Filter folgen.
function merkenKlick(knopf) {
  const art = stapelArt(), l = laufVon(art);
  if (!l || l.pos >= l.reihe.length) return;
  const s = merkS(art, l.reihe[l.pos]);
  if (gemerkt.has(s)) gemerkt.delete(s); else gemerkt.add(s);
  S.schreiben('gemerkt', [...gemerkt]);
  knopf.setAttribute('aria-pressed', String(gemerkt.has(s)));
  const chips = document.getElementById('k-filter');
  if (chips) abgleich(chips, filterChips(art));
}

// Stapel aus bewegung.css: vorne die Karte, dahinter die nächsten; aufgedeckt lässt sie sich wegwischen
function kartenStapel(art) {
  const st = STAPEL[art], l = laufVon(art);
  const k = st.item(l.reihe[l.pos]);
  const rest = l.reihe.length - l.pos;
  return `<div class="fortschritt"><span class="zahl">${l.pos + 1} von ${l.reihe.length}</span><div class="balken" aria-hidden="true"><i class="b-sicher" style="width:${100 * l.pos / l.reihe.length}%"></i></div></div>
<div class="stapel" data-rest="${Math.min(2, rest - 1)}">
  <article class="karte" id="karte" data-schluessel="k-${l.nr}-${l.pos}" tabindex="0" aria-label="${st.eine}, ${l.offen ? 'aufgedeckt' : 'tippen zum Aufdecken'}"${l.offen ? ' data-wischen data-wischen-rechts="Gewusst" data-wischen-links="Nochmal"' : ''}>
    <p class="k-gruppe"><span>${st.kopf(k)}</span><span class="k-fach">${FACH[fach(k.id)]}<button type="button" class="herz" data-merken aria-pressed="${gemerkt.has(merkS(art, k.id))}" aria-label="${st.eine} merken"><span class="herz-fuellung" aria-hidden="true"></span>${ic('heart')}</button></span></p>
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
  if (leerLauf && l.filter === 'gemerkt') {
    return leer('Noch nichts gemerkt', `Mit dem Herz oben rechts auf einer ${st.eine} merkst du sie dir für später.`, '<button class="knopf" data-filter="alle">Alle</button>');
  }
  const text = (leerLauf ? `Alle fälligen ${st.viele} deiner Themen sind erledigt.` : `${z.gewusst} gewusst, ${z.unsicher} unsicher, ${z.nochmal}-mal nochmal.`)
    + (morgen ? ` Morgen ${morgen === 1 ? `kommt 1 ${st.eine}` : `kommen ${morgen} ${st.viele}`} wieder.` : '');
  return leer(leerLauf ? 'Heute ist nichts fällig' : 'Durchgang fertig', text, knoepfe.join(''));
}

function aufdecken(art = stapelArt()) {
  const l = laufVon(art);
  if (flug) { naechsteKarte(); return; }
  if (!l || l.offen || l.pos >= l.reihe.length) return;
  l.offen = true;
  zeigeStapel(art);
  document.querySelector('[data-bew="gewusst"]')?.focus({ preventScroll: true });
}

// Bewerten: Die Karte fliegt weg (bewegung.js), links nochmal, sonst rechts. Beim Loslassen (wegflug) zählt die Antwort
// und ist gespeichert, erst wenn die Karte weg ist (gewischt), steht die nächste da. Wer schneller tippt, holt sie mit
// der nächsten Taste gleich nach vorn.
let flug = null; // Art des Stapels, dessen Karte gerade fliegt
let flugWie = null; // Bewertung von Knopf oder Taste; beim Wischen entscheidet die Richtung
function bewerte(wie, art = stapelArt()) {
  if (flug) naechsteKarte();
  const l = laufVon(art), el = document.getElementById('karte');
  if (!l || !l.offen || l.pos >= l.reihe.length) return;
  flugWie = wie;
  if (window.ViaBewegung && el) window.ViaBewegung.wischen(el, wie === 'nochmal' ? 'links' : 'rechts');
  else { zaehle(wie, art); naechsteKarte(); }
}
function zaehle(wie, art) {
  const l = laufVon(art);
  flugWie = null;
  if (flug || !l || !l.offen || l.pos >= l.reihe.length) return;
  const id = l.reihe[l.pos];
  const alt = boxen[id];
  koennenBuchen({ art: 'karte', th: STAPEL[art].item(id)?.th || [], wie, faellig: faellig(alt), abstand: tageSeit(alt?.t) });
  // Plan: Nochmal und Unsicher morgen; Gewusst eine Stufe weiter, eine neue Karte in 3 Tagen; vor dem Termin gewusst bleibt die Stufe
  boxen[id] = planBox(boxen[id], wie);
  S.schreiben('boxen', boxen);
  l.zahlen[wie]++;
  const fa = STAPEL[art].fehler;
  if (wie === 'nochmal') { l.reihe.splice(Math.min(l.reihe.length, l.pos + 4), 0, id); merkeFehler({ art: fa, id }); }
  if (wie === 'gewusst') vergissFehler(`${fa}:${id}`);
  l.pos++;
  l.offen = false;
  flug = art;
}
function naechsteKarte() {
  const art = flug;
  flug = null;
  if (!art || stapelArt() !== art || haupt.dataset.ansicht !== art) return;
  zeigeStapel(art);
  document.getElementById('karte')?.focus({ preventScroll: true });
}
document.addEventListener('wegflug', e => {
  if (e.target.id === 'karte') zaehle(flugWie || (e.detail.richtung === 'rechts' ? 'gewusst' : 'nochmal'), stapelArt());
});
document.addEventListener('gewischt', e => { if (e.target.id === 'karte') naechsteKarte(); });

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
<dl class="f-formeln">${k.formeln.map(f => `<div id="${esc(f.id)}"><dt>${esc(f.name)}</dt><dd>${f.html}</dd></div>`).join('')}</dl>${zeichenHtml(k)}${hinweisHtml(k)}</article>`;
const stand = iso => (ISO.test(iso || '') ? tagAus(iso).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
// Zeitungskopf (Auftrag 96): Dachzeile aus den Daten, der Zusatz fällt am schmalen Handy weg; darunter der Stand
const dachzeile = (teile, zusatz) => `<p class="dachzeile">${teile.map(esc).join(' · ')}${zusatz ? `<span class="dz-zusatz"> · ${esc(zusatz)}</span>` : ''}</p>`;
const standZeile = teile => (teile.filter(Boolean).length ? `<p class="stand">${teile.filter(Boolean).map(esc).join(' · ')}</p>` : '');
const modulKurz = () => (D.modul.marke || D.modul.kuerzel).toUpperCase();
// Kopf und Fuss jeder Druckseite (Ränder von @page): Modul, Stand und Seitenzahl, nur solange die Formeln zu sehen sind
// Kopf und Fuss der gedruckten Seiten: ohne Angaben die der Formelsammlung, sonst links und rechts (Probeprüfung)
function druckRand(an, links, rechts) {
  let el = document.getElementById('druck-rand');
  if (!an) { el?.remove(); return; }
  if (!el) { el = document.createElement('style'); el.id = 'druck-rand'; document.head.append(el); }
  const css = t => `"${String(t).replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ')}"`;
  const st = links ? rechts : D.formeln && stand(D.formeln.stand) && `Stand ${stand(D.formeln.stand)}`;
  el.textContent = `@page { @top-left { content: ${css(links || `${D.modul.kuerzel.toUpperCase()} · Formelsammlung`)}; }
  ${st ? `@top-right { content: ${css(st)}; }` : ''}
  @bottom-center { content: "Seite " counter(page) " von " counter(pages); } }`;
}

function zeigeFormeln() {
  const F = D.formeln;
  const kopf = `<header class="seitenkopf zeitung">${dachzeile([modulKurz(), 'Formelsammlung'])}<h1>Formelsammlung</h1>${F ? standZeile([D.modul.name, stand(F.stand) && `Stand ${stand(F.stand)}`]) : ''}`;
  if (!F) {
    zeichne('formelsammlung', `<div class="wrap">${kopf}</header>${leer('Noch keine Formelsammlung', 'Sie entsteht aus formeln.md im Vault.', '<a class="knopf" href="#start">Zum Start</a>')}</div>`);
    return;
  }
  // Die gesuchte Formel steht da, auch wenn ihr Bereich nicht in «Meine Themen» ist
  const bereiche = F.bereiche.filter(b => imThema(b) || b.karten.some(k => k.formeln.some(f => f.id === zielFormel)));
  const n = FX.filter(imThema).length;
  const nf = FX.filter(f => imThema(f) && faellig(boxen[f.id])).length;
  const mitFormeln = new Set(F.bereiche.flatMap(b => b.th || []));
  const liste = themen().filter(t => mitFormeln.has(t.id));
  const st = stand(F.stand);
  druckRand(true);
  zeichne('formelsammlung', `<div class="wrap formeln">
${kopf}
${F.einleitung ? `<div class="f-einleitung">${F.einleitung}</div>` : ''}<p class="f-intro">Zum Nachschlagen, Drucken und Abfragen.</p>${liste.length > 1 ? '' : themenLink()}</header>
<div class="knopfreihe f-aktionen">
  ${n ? `<a class="knopf" href="#abfragen">${ic('layers')} Abfragen <span class="anzahl">${nf || n}<span class="sr-only"> ${nf ? 'fällig' : 'Formeln'}</span></span></a>` : ''}
  <button class="knopf zweit" type="button" data-drucken>${ic('printer')} Drucken</button>
  ${D.pdf?.formeln ? pdfKnopf(D.pdf.formeln, `${D.modul.kuerzel}_formelsammlung.pdf`) : ''}
</div>
${liste.length > 1 ? `<section class="f-auswahl" aria-labelledby="f-themen"><h2 id="f-themen">Meine Themen</h2>
  ${themenKnoepfe(liste)}
  <p class="leise">Die gleiche Wahl wie bei Karten und Quiz. Was hier zu sehen ist, druckst und fragst du ab.${liste.some(t => t.labor) ? ' «Labor» zählt nur fürs Labor.' : ''}</p>
</section>` : ''}
${bereiche.length ? '<div class="f-liste"></div>' : themenLeer('Formeln')}
</div>`);
  const ort = haupt.querySelector('.f-liste');
  if (ort) {
    langeSeite(ort, bereiche.map(b => `<section class="f-bereich"><h2>${b.nr ? `<span class="nr">${esc(b.nr)}</span> ` : ''}${esc(b.titel)}${b.labor ? ' <span class="labor">Labor</span>' : ''}</h2>
${b.text ? `<div class="f-text">${b.text}</div>` : ''}<div class="f-karten">${b.karten.map(formelKarte).join('')}</div></section>`).join(GRENZE), zielFormel, true);
  }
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

// Auswahl oben im Quiz: eigene Prüfung, Mündlich (mit muendlich.md) und die Quiz aus den Notizen
/** Worum es in einem Quiz geht: die Namen seiner Teile, sonst die Themen seiner Fragen */
function quizInhalt(q) {
  const teile = [...new Set(q.fragen.map(f => (f.teil || '').match(/^Teil [A-Z\d]+: (.+?)(?:\s*\([^()]*\))?$/)?.[1]).filter(Boolean))];
  if (teile.length > 1) return teile.join(', ');
  const themen = (D.themen || []).filter(t => q.fragen.some(f => f.th?.includes(t.id)));
  if (themen.length > 6) return themen.length === D.themen.length ? 'Alle Themen' : `${themen.length} Themen`;
  return themen.map(t => t.name.replace(/\$[^$]*\$/g, '').trim()).join(', ');
}

function quizModi() {
  const eigen = qwahl === 'eigen', m = qwahl === 'muendlich' && !!D.muendlich;
  const q = eigen || m ? null : quizVon(qwahl) || D.quiz[0];
  return `<div class="modi" id="q-wahl" role="group" aria-label="Quiz" data-gleiten>
  ${D.quiz.length ? `<button class="modus" data-qwahl="eigen" aria-pressed="${eigen}"><b>Eigene Prüfung</b><span>Aus Quiz und Generalprobe deiner Themen · Dauer wählbar</span></button>` : ''}
  ${D.muendlich ? `<button class="modus" data-qwahl="muendlich" aria-pressed="${m}"><b>Mündlich</b><span>${D.muendlich.fragen.length} Fragen · laut antworten, abhaken · 10 oder 20 Minuten</span></button>` : ''}
  ${D.quiz.map(x => `<button class="modus" data-qwahl="${esc(x.id)}" aria-pressed="${!!q && x.id === q.id}"><b>${esc(x.titel)}</b><span>${x.fragen.length} Fragen · ${x.minuten} Minuten${x.gewichtet ? ` · ${maxPunkte(x.fragen)} Punkte` : ''}</span>${quizInhalt(x) ? `<span class="inhalt">${esc(quizInhalt(x))}</span>` : ''}</button>`).join('')}
</div>`;
}

function zeigeQuiz() {
  if (qwahl === 'muendlich' && D.muendlich) return zeigeMuendlich();
  if (!D.quiz.length) {
    zeichne('quiz', `<div class="wrap"><header class="seitenkopf"><h1>Quiz</h1></header>${leer('Noch kein Quiz', 'Ein Quiz entsteht aus einer Quiz-Datei mit Lösungen im Vault.', '<a class="knopf" href="#karten">Karten lernen</a>')}</div>`);
    return;
  }
  if (qlauf && !qlauf.ende) return frage();
  if (qlauf && qlauf.ende) return auswertung();
  const eigen = qwahl === 'eigen';
  const q = eigen ? null : quizVon(qwahl) || D.quiz[0];
  const nf = heuteFaellig().fragen.length;
  zeichne('quiz', `<div class="wrap"><div class="trainer q-start">
<header class="seitenkopf"><h1>Quiz</h1><p>Eine eigene Prüfung aus deinen Themen oder ein Quiz aus den Notizen.</p></header>
${nf ? `<div class="co co-tip"><p class="co-titel">${nf} ${nf === 1 ? 'Frage' : 'Fragen'} heute fällig</p><p>Falsch beantwortete Fragen kommen nach 1, 3 und 7 Tagen wieder, bis sie dreimal sitzen.</p>
<div class="knopfreihe"><button class="knopf" data-heute="quiz">${ic('rotate-ccw')} Jetzt wiederholen</button></div></div>` : ''}
${quizModi()}
${eigen ? eigeneStart() : quizStart(q)}
</div></div>`);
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
<div class="modi" id="q-modus" role="group" aria-label="Modus" data-gleiten>
  <button class="modus" data-modus="pruefung" aria-pressed="${qmodus === 'pruefung'}"><b>Prüfung</b><span>Die Zeit läuft, Lösungen erst am Ende. Wie an der Prüfung.</span></button>
  <button class="modus" data-modus="ueben" aria-pressed="${qmodus === 'ueben'}"><b>Üben</b><span>Ohne Zeit. Nach jeder Frage die Lösung mit Erklärung.</span></button>
</div>
<ul class="regeln">${regeln.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
<div class="knopfreihe start"><button class="knopf akzent" data-los="${esc(q.id)}">${esc(q.titel)} starten ${ic('arrow-right')}</button></div>
${q.gp || pdfVon(q.id) ? papierWahl(q.id) : ''}
${bisher.length ? `<section><h2 class="klein">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.modus === 'ueben' ? 'Üben' : 'Prüfung'}${r.max < max ? ' · Auswahl' : ''}</span></span><b class="zahl">${fmt(r.p)} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}`;
}

function eigeneStart() {
  const dauer = dauerWahl();
  if (!entwurf || entwurf.dauer !== dauer) setzeEntwurf(pruefungZiehen(dauer));
  const e = entwurf, n = e.refs.length;
  if (!n) return themenLeer('Fragen');
  const bisher = (ergebnisse.eigen || []).slice(-5).reverse();
  return `<h2 class="klein">Dauer</h2>
<div class="chips umbruch" role="group" aria-label="Dauer" data-gleiten>${DAUERN.map(m => `<button class="chip" data-dauer="${m}" aria-pressed="${m === dauer}">${m} Min.</button>`).join('')}</div>
<div><ul class="regeln">
  <li>${e.minuten < e.dauer ? (n === 1 ? 'Die einzige Frage zu deinen Themen' : `Alle ${n} Fragen zu deinen Themen`) : `${n} Fragen aus ${e.themen === 1 ? 'einem Thema' : `${e.themen} Themen`}`} in ${e.minuten} Minuten. Geplant sind etwa ${Math.max(1, Math.round(e.zeit))} Minuten, der Rest ist Reserve zum Kontrollieren.</li>
  <li>Die Zeit läuft, Lösungen und Punkte erst am Ende. Ohne Tipps.</li>
  <li>Die Fragen bleiben, bis du neu ziehst oder die Prüfung startest. Gedruckt sind es dieselben.</li>
  <li>Falsche Fragen kommen nach 1, 3 und 7 Tagen wieder.</li>
</ul>${themenLink()}</div>
<div class="knopfreihe start"><button class="knopf akzent" data-eigen>Prüfung starten ${ic('arrow-right')}</button><button class="knopf zweit" type="button" data-neuziehen>${ic('rotate-ccw')} Neu ziehen</button></div>
${papierWahl('eigen')}
${bisher.length ? `<section><h2 class="klein">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.modus === 'ueben' ? 'Üben' : `${r.dauer} Minuten`}</span></span><b class="zahl">${fmt(r.p)} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}`;
}

// def: Verweise einer eigenen Prüfung oder Wiederholung; «Falsche nochmals üben» übernimmt sie vom laufenden Quiz
function starteQuiz(id, modus, auswahl, def) {
  if (def) { eigenQ = eigenBauen(def); if (!eigenQ) return; setzeEntwurf(null); }
  const q = quizVon(id);
  if (!q) return;
  const eigen = def || (eigenQ && eigenQ.id === id ? qlauf?.eigen : null);
  if (id !== 'wiederholen') { qwahl = id; S.schreiben('qwahl', qwahl); }
  const reihe = auswahl || q.fragen.map((f, i) => i);
  qlauf = { id, modus, reihe, pos: 0, antworten: {}, geprueft: {}, start: Date.now(), ende: null, ...(eigen ? { eigen } : {}) };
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
  zeichne('quizfrage', `<div class="wrap"><div class="trainer">
<div class="q-kopf"><b>Frage ${qlauf.pos + 1} <span class="leise">von ${qlauf.reihe.length}</span></b>${qlauf.modus === 'pruefung'
    ? `<span class="uhr">${ic('timer')}<span class="zahl" id="uhrzeit">${restText()}</span></span>` : '<span class="pille">Üben</span>'}</div>
<div class="segmente">${seg}</div>
${ziel ? `<p class="hinweis">Hier läuft noch «${esc(q.titel)}». Gib es ab oder brich es unten ab, dann kannst du «${esc(ziel)}» starten.</p>` : ''}
<div class="frage" data-schluessel="f-${qlauf.id}-${f.nr}">
  <p class="teil">${[`F${f.nr}`, esc(f.teil), f.typ === 'kprim' ? 'Kprim' : '', f.pkt ? pktText(f.pkt) : ''].filter(Boolean).join(' · ')}</p>
  <div class="stamm">${f.stamm}</div>
  ${f.typ === 'kprim' ? aussagenHtml(f, a, offen) : optionenHtml(f, a, offen)}
  ${qlauf.modus === 'ueben' && !offen && f.tipp ? `<details class="co co-tip tipp-box"><summary>Tipp</summary><div class="co-inhalt"><p>${f.tipp}</p>${rechnerTipp(f.tipp)}</div></details>` : ''}
  ${offen ? erklaerungHtml(f, a) : ''}
</div>
${qlauf.bestaetigen && ohne ? `<div class="erklaerung"><p class="urteil halb">${ohne} ${ohne === 1 ? 'Frage' : 'Fragen'} ohne Antwort.</p><div class="knopfreihe"><button class="knopf" data-q="jetzt-abgeben">Trotzdem abgeben</button><button class="knopf zweit" data-q="erste-offene">Zur ersten offenen</button></div></div>` : ''}
<div class="q-unten"><button class="knopf zweit" data-q="zurueck"${qlauf.pos === 0 ? ' disabled' : ''}>${ic('arrow-left')} Zurück</button>${haupttaste}</div>
<p class="abbruch"><button type="button" class="knopf zweit klein halten" data-halten data-qabbruch aria-describedby="q-abbruch-hinweis"><span class="halten-text">Quiz abbrechen</span><span class="halten-frage">Nochmal drücken: Antworten gehen verloren</span></button><span class="sr-only" id="q-abbruch-hinweis">Zum Abbrechen gedrückt halten oder zweimal drücken.</span></p>
</div></div>`);
  startUhr();
}

function gehe(pos) {
  qlauf.pos = Math.max(0, Math.min(qlauf.reihe.length - 1, pos));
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
  if (q.id !== 'wiederholen') {
    (ergebnisse[q.id] ||= []).push({ d: Date.now(), p, max: maxPunkte(fr), modus: qlauf.modus, ...(q.id === 'eigen' ? { dauer: q.minuten } : {}) });
    S.schreiben('ergebnisse', ergebnisse);
  }
  // Könnenskarte: Fallen (Wiederholen) je Frage, sonst je Thema Anteil der Punkte und falsche Fragen
  if (q.id === 'wiederholen') {
    for (const f of fr) {
      const [qid, nr] = f.quelle || [q.id, f.nr];
      const alt = fehler.find(x => x.key === `quiz:${qid}:${nr}`);
      koennenBuchen({ art: 'falle', th: f.th || [], ok: anteil(f, qlauf.antworten[f.nr]) === 1, abstand: tageSeit(alt?.d) });
    }
  } else {
    const je = new Map();
    for (const f of fr) for (const id of f.th || []) {
      const z = je.get(id) || { p: 0, max: 0, falsch: 0 };
      const a = anteil(f, qlauf.antworten[f.nr]);
      z.p += a * (f.pkt || 1); z.max += f.pkt || 1; if (a < 1) z.falsch++;
      je.set(id, z);
    }
    for (const [id, z] of je) koennenBuchen({ art: 'quiz', th: [id], anteil: z.max ? z.p / z.max : 0, falsch: z.falsch, gp: !!q.gp });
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
  zeichne('auswertung', `<div class="wrap"><div class="trainer">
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
</div></div>`);
  const el = document.getElementById('punkte');
  if (zaehlen && bewegung && el) {
    const t0 = performance.now();
    const schritt = t => { const x = Math.min(1, (t - t0) / 800); el.textContent = fmt(Math.round(p * (1 - (1 - x) ** 3) * 2) / 2); if (x < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }
}

// ---------- Probeprüfung auf Papier ----------
// Generalprobe oder eigene Prüfung (die gezogenen Fragen aus entwurf) als A4-Blatt über den Druckdialog des Browsers,
// dort auch «Als PDF speichern». Aufgaben mit Kästchen zum Ankreuzen und Platz zum Rechnen, Lösungen auf einer neuen
// Seite: Tabelle auf einen Blick, dann Rechenweg und Nachlesen. Neutral, schwarz auf weiss, auch aus dem dunklen Design.
const hilfsmittel = () => (D.pruefung.zeilen.find(z => z[0] === 'Hilfsmittel') || [])[1] || '';
function papierQuiz(id) {
  if (id !== 'eigen') return D.quiz.find(q => q.id === id) || null;
  if (!entwurf?.refs.length) return null;
  return eigenBauen({ art: 'eigen', ...entwurf });
}
const istRechnung = f => (f.art ? /rechn/i.test(f.art) : /rechn/i.test(f.teil || ''));
const loesungText = f => (f.typ === 'kprim' ? f.loesung.join(' ') : f.loesung);
function nachlesenText(f) {
  const th = f.th || [];
  if (!th.length || (themen().length > 1 && th.length === themen().length)) return '';
  const t = themen().find(x => x.id === th[0]);
  const k = t && D.kapitel.find(x => x.nr === t.kapitel);
  return t ? `${k ? `Kapitel ${k.nr}: ${k.titel}, ` : ''}Thema ${t.kurz} ${t.name}` : '';
}
function papierHtml(q, was) {
  const max = maxPunkte(q.fragen);
  const titel = q.id === 'eigen' ? 'Eigene Prüfung' : q.titel;
  const art = q.gp || q.id === 'eigen' ? 'Probeprüfung' : 'Quiz';
  const hm = hilfsmittel();
  const kopf = `<header class="p-kopf"><p class="p-modul">${esc(D.modul.marke || D.modul.kuerzel.toUpperCase())}${D.modul.name ? ` · ${esc(D.modul.name)}` : ''}</p>
<h1>${art}: ${esc(titel)}${was === 'loesungen' ? ', Lösungen' : ''}</h1>
<dl class="p-fakten"><div><dt>Zeit</dt><dd>${q.minuten} Minuten</dd></div><div><dt>Punkte</dt><dd>${fmt(max)}</dd></div><div><dt>Aufgaben</dt><dd>${q.fragen.length}</dd></div>${hm ? `<div><dt>Hilfsmittel</dt><dd>${esc(hm)}</dd></div>` : ''}</dl></header>`;
  const aufgaben = `${kopf}
<p class="p-regel">Einfachauswahl: genau ein Kreuz. Kprim: bei jeder Aussage «richtig» oder «falsch» ankreuzen, volle Punkte bei vier richtigen, halbe bei drei.</p>
${q.fragen.map(f => `<section class="p-aufgabe"><h2><span>Aufgabe ${f.nr}</span><span class="p-pkt">${pktText(f.pkt || 1)}</span></h2>
<div class="p-stamm">${f.stamm}</div>
${f.typ === 'kprim' ? `<table class="p-kprim"><thead><tr><th scope="col">Aussage</th><th scope="col">richtig</th><th scope="col">falsch</th></tr></thead><tbody>${f.aussagen.map((h, i) => `<tr><td><b>${i + 1}.</b> ${h}</td><td><span class="p-box"></span></td><td><span class="p-box"></span></td></tr>`).join('')}</tbody></table>`
    : `<ul class="p-optionen">${f.optionen.map(([b, h]) => `<li><span class="p-box"></span><b>${b}</b><span>${h}</span></li>`).join('')}</ul>`}
<div class="p-platz ${istRechnung(f) ? 'gross' : 'klein'}"></div></section>`).join('')}
<p class="p-ende">Danach in der App: Quiz «${esc(titel)}» starten und deine Kreuze antippen, dann zählt die App Punkte und Fehler wie sonst.</p>`;
  const loesungen = `<section class="p-loesungen${was === 'beides' ? ' neu-seite' : ''}">${was === 'loesungen' ? kopf : '<h1>Lösungen</h1>'}
<table class="p-tabelle"><thead><tr><th scope="col">Aufgabe</th><th scope="col">Lösung</th><th scope="col">Punkte</th></tr></thead><tbody>${q.fragen.map(f => `<tr><td>${f.nr}</td><td>${esc(loesungText(f))}</td><td>${fmt(f.pkt || 1)}</td></tr>`).join('')}</tbody></table>
${q.fragen.map(f => { const n = /Nachlesen/.test(f.erklaerung || '') ? '' : nachlesenText(f); return `<section class="p-aufgabe"><h2><span>Aufgabe ${f.nr} · Lösung ${esc(loesungText(f))}</span><span class="p-pkt">${pktText(f.pkt || 1)}</span></h2>
<div class="p-weg">${f.erklaerung}</div>${n ? `<p class="p-nachlesen">Nachlesen: ${esc(n)}</p>` : ''}</section>`; }).join('')}</section>`;
  return was === 'aufgaben' ? aufgaben : was === 'loesungen' ? loesungen : aufgaben + loesungen;
}
// Fertige PDFs aus dem Bau (Auftrag 99): eine Datei je Quiz und Generalprobe, Lösungen nach einem Seitenumbruch
const pdfVon = id => D.pdf?.pruefungen?.find(p => p.id === id) || null;
const kb = n => `${n < 1e6 ? Math.max(1, Math.round(n / 1024)) : (n / 1048576).toFixed(1)} ${n < 1e6 ? 'kB' : 'MB'}`;
const pdfKnopf = (p, name, text = 'Als PDF') => (p ? `<a class="knopf zweit" href="${esc(p.datei)}" download="${esc(name)}" type="application/pdf">${ic('download')} ${text} <span class="leise">${kb(p.bytes)}</span></a>` : '');
/**
 * Kapitel als PDF (Auftrag 112, pdf_pruefungen.mjs: ?druck=<Kapitel>&loesungen=ohne|ende#kapitel-<Kapitel>): alle Stücke
 * einsetzen, Lösungen weg oder gesammelt am Ende unter dem Titel ihrer Aufgabe, dann data-papier="bereit"
 */
async function kapitelFuerPdf(wie) {
  const l = haupt.querySelector('.lesen');
  if (!l || !lang || lang.ort !== l) { document.documentElement.dataset.papier = 'fehlt'; return; }
  lang.erste.forEach((e, i) => { if (!e) setzeStueck(lang, i); });
  l.removeAttribute('data-filter');
  l.classList.remove('nur-theorie', 'nur-aufgaben');
  document.body.classList.add('kapitel-druck');
  const gesammelt = [];
  for (const lo of l.querySelectorAll('.co-loesung')) {
    const a = lo.closest('.co-aufgabe');
    const inhalt = lo.querySelector('.co-inhalt');
    inhalt?.querySelector('.geloest-zeile')?.remove();
    if (wie === 'ende' && inhalt) gesammelt.push(`<section class="druck-loesung"><h3>${a?.querySelector('.co-titel > span')?.innerHTML || 'Lösung'}</h3>${inhalt.innerHTML}</section>`);
    lo.remove();
  }
  if (gesammelt.length) l.insertAdjacentHTML('beforeend', `<section class="druck-loesungen"><h2>Lösungen</h2>${gesammelt.join('')}</section>`);
  const k = D.kapitel.find(x => `kapitel-${x.nr}` === location.hash.slice(1));
  druckRand(true, `${D.modul.marke || D.modul.kuerzel.toUpperCase()} · Kapitel ${k?.nr ?? ''}`, `${k?.titel || ''}${wie === 'ende' ? ', mit Lösungen' : ''}`);
  await document.fonts.ready;
  document.documentElement.dataset.papier = 'bereit';
}
const kapitelPdfVon = nr => D.pdf?.kapitel?.find(x => x.nr === nr) || null;
function papierWahl(id) {
  const p = id === 'eigen' ? null : pdfVon(id);
  const hinweis = id === 'eigen'
    ? 'Die eigene Prüfung zieht ihre Fragen erst hier, darum gibt es sie nicht als fertiges PDF: «Drucken» und im Druckdialog «Als PDF speichern» wählen. Die Lösungen beginnen auf einer neuen Seite.'
    : `${p ? 'Fertiges PDF mit Aufgaben und Lösungen (ab neuer Seite) oder ' : ''}Drucken, auch nur Aufgaben oder nur Lösungen.`;
  return `<details class="p-wahl"><summary>${ic('printer')} Auf Papier lösen</summary>
<p class="leise">${hinweis}</p>${p ? `<div class="knopfreihe">${pdfKnopf(p, `${D.modul.kuerzel}_${p.datei.split("/").pop()}`)}${p.ohne ? pdfKnopf(p.ohne, `${D.modul.kuerzel}_${p.ohne.datei.split("/").pop()}`, 'Ohne Lösungen') : ''}</div>` : ''}
<div class="knopfreihe">${[['aufgaben', 'Aufgaben'], ['loesungen', 'Lösungen'], ['beides', 'Beides']].map(([w, t]) => `<button class="knopf zweit" type="button" data-papier="${w}" data-pid="${esc(id)}">${ic('printer')} ${t}</button>`).join('')}</div></details>`;
}
function papierDrucken(id, was) {
  const q = papierQuiz(id);
  if (!q) return;
  let el = document.getElementById('papier');
  if (!el) { el = document.createElement('div'); el.id = 'papier'; el.className = 'papier'; document.body.append(el); }
  el.innerHTML = papierHtml(q, was);
  document.body.classList.add('papier-druck');
  druckRand(true, `${D.modul.marke || D.modul.kuerzel.toUpperCase()} · ${q.gp || q.id === 'eigen' ? 'Probeprüfung' : 'Quiz'}`, q.id === 'eigen' ? 'Eigene Prüfung' : q.titel);
  print();
}
// Bau der PDFs (pdf_pruefungen.mjs, Auftrag 99): ?papier=<Quiz> legt das Blatt mit Lösungen hin wie vor dem Drucken,
// ohne Druckdialog, und meldet sich mit data-papier="bereit", sobald die Schriften geladen sind
async function papierFuerPdf(id, was = 'beides') {
  const q = papierQuiz(id);
  if (!q) { document.documentElement.dataset.papier = 'fehlt'; return; }
  const druck = window.print;
  window.print = () => {};
  papierDrucken(id, was);
  window.print = druck;
  await document.fonts.ready;
  document.documentElement.dataset.papier = 'bereit';
}
addEventListener('afterprint', () => {
  if (!document.body.classList.contains('papier-druck')) return;
  document.body.classList.remove('papier-druck');
  document.getElementById('papier')?.remove();
  druckRand(location.hash === '#formeln');
});

// ---------- Mündlich ----------
// Fragen aus muendlich.md (D.muendlich): eine Frage gross, laut antworten, aufdecken, abhaken, was gesagt war. Die Uhr
// läuft im Kopf mit, nach Ablauf geht die offene Frage noch fertig. Gespeichert in lernen-<k>-mlauf, jeder Haken sofort;
// der Plan (boxen, wie bei den Karten) gilt ab dem Aufdecken und folgt jedem Haken. Rechnen in muendlich.js.
const VM = () => window.ViaMuendlich;
const mFrage = id => D.muendlich?.fragen.find(f => f.id === id);
const mThema = f => (f.th || []).find(x => !wahl || wahl.has(x)) ?? (f.th || [])[0];
const mDauer = () => { const d = S.lesen('mdauer', 20); return VM().DAUERN.includes(d) ? d : 20; };
const mRest = () => mlauf.start + mlauf.minuten * 60000 - Date.now();
const mUhrText = () => { const r = Math.max(0, mRest()); return `${Math.floor(r / 60000)}:${String(Math.floor(r / 1000) % 60).padStart(2, '0')}`; };
const speichereM = () => S.schreiben('mlauf', mlauf);
const teilName = kap => { const t = D.kapitel.find(x => x.nr === kap)?.titel || ''; return (t.match(/^Teil \d+/) || [])[0] || `Kapitel ${kap}`; };
const mGestellt = () => mlauf.reihe.filter(id => mlauf.haken[id]).map(id => { const f = mFrage(id); return { id, th: [mThema(f)], n: f.punkte.length, haken: mlauf.haken[id] }; });
let muhr = null;
function stopMUhr() { clearInterval(muhr); muhr = null; }
function startMUhr() {
  stopMUhr();
  muhr = setInterval(() => {
    const el = document.getElementById('m-uhr');
    if (!el || !mlauf || mlauf.ende) return stopMUhr();
    el.textContent = mUhrText();
    if (mRest() <= 0 && !mlauf.zeitum) { mlauf.zeitum = true; speichereM(); const f = document.activeElement?.dataset; muendlichFrage(); if (f?.m) document.querySelector(`[data-m="${f.m}"]`)?.focus({ preventScroll: true }); }
  }, 1000);
}
// Plan der Frage aus dem Stand vor dem Aufdecken und den Haken
function mPlan(id) {
  const f = mFrage(id);
  boxen[id] = planBox(mlauf.vorher[id] ?? null, VM().wie(mlauf.haken[id].length, f.punkte.length));
  S.schreiben('boxen', boxen);
}

function muendlichStart() {
  const dauer = mDauer();
  const alle = D.muendlich.fragen, da = alle.filter(imThema);
  const nf = da.filter(f => faellig(boxen[f.id])).length;
  const bisher = (ergebnisse.muendlich || []).slice(-5).reverse();
  const teile = D.muendlich.aufteilen ? [...new Set(da.map(f => f.kap))].sort((a, b) => a - b) : [];
  return `<h2 class="klein">Dauer</h2>
<div class="chips umbruch" role="group" aria-label="Dauer" data-gleiten>${VM().DAUERN.map(m => `<button class="chip" data-mdauer="${m}" aria-pressed="${m === dauer}">${m} Min.</button>`).join('')}</div>
${da.length ? `<div><ul class="regeln">
  <li>${da.length} ${da.length === 1 ? 'Frage' : 'Fragen'} zu deinen Themen${teile.length > 1 ? `, ${teile.map(teilName).join(' und ')} je ${fmt(dauer / teile.length)} Minuten, wie an der Prüfung` : ''}.</li>
  <li>Frage lesen, eine bis zwei Minuten laut antworten, dann «Antwort zeigen» und abhaken, was du gesagt hast.</li>
  <li>Die Uhr läuft, bis die Zeit um ist. Jeder Haken bleibt gespeichert, auch wenn du die Seite schliesst.</li>
  <li>Alles gesagt kommt wieder wie eine gewusste Karte, mindestens die Hälfte wie unsicher, sonst morgen.${nf ? ` ${nf} ${nf === 1 ? 'Frage ist' : 'Fragen sind'} heute fällig, sie kommen zuerst.` : ''}</li>
</ul>${themenLink()}</div>
<div class="knopfreihe start"><button class="knopf akzent" data-mlos>Mündlich starten ${ic('arrow-right')}</button></div>` : themenLeer('mündlichen Fragen')}
${bisher.length ? `<section><h2 class="klein">Bisher</h2><ul class="liste">${bisher.map(r => `<li class="zeile" style="min-height:56px"><span class="text"><span>${datumKurz(r.d)} · ${r.dauer} Minuten · ${r.n} ${r.n === 1 ? 'Frage' : 'Fragen'}</span></span><b class="zahl">${r.p} von ${r.max}</b></li>`).join('')}</ul></section>` : ''}`;
}

function muendlichLos() {
  const minuten = mDauer();
  const z = VM().ziehen(D.muendlich.fragen, { wahl, stand: boxen, heute: isoVon(heute()), aufteilen: D.muendlich.aufteilen });
  if (!z.reihe.length) return;
  mlauf = { minuten, start: Date.now(), reihe: z.reihe, teile: z.teile, pos: 0, offen: false, haken: {}, vorher: {}, ende: null };
  speichereM();
  muendlichFrage();
  scrollTo(0, 0);
  document.querySelector('.m-frage .stamm')?.focus({ preventScroll: true });
}

function muendlichFrage() {
  const id = mlauf.reihe[mlauf.pos], f = mFrage(id);
  const h = new Set(mlauf.haken[id] || []);
  const nr = mlauf.reihe.slice(0, mlauf.pos + 1).filter(x => mlauf.haken[x] || x === id).length;
  const teil = mlauf.teile.length ? `${teilName(f.kap)} · ` : '';
  const offen = mlauf.offen;
  const letzte = VM().naechste(mlauf, Date.now()) < 0;
  const haupttaste = !offen ? `<button class="knopf akzent" data-m="zeigen">${ic('eye')} Antwort zeigen</button>`
    : mlauf.zeitum || letzte ? `<button class="knopf akzent" data-m="ende">Auswerten</button>`
      : `<button class="knopf akzent" data-m="weiter">Weiter ${ic('arrow-right')}</button>`;
  zeichne('muendlich', `<div class="wrap"><div class="trainer m-lauf">
<div class="q-kopf"><b>${esc(teil)}Frage ${nr}</b><span class="uhr" role="timer" aria-label="Restzeit">${ic('timer')}<span class="zahl" id="m-uhr">${mUhrText()}</span></span></div>
<div class="frage m-frage" data-schluessel="m-${mlauf.start}-${mlauf.pos}">
  <p class="teil">${esc(f.gruppe)}</p>
  <div class="stamm" tabindex="-1">${f.frage}</div>
  ${offen ? `<fieldset class="m-punkte"><legend>Das habe ich gesagt</legend>${f.punkte.map((p, i) => `<label class="option"><input type="checkbox" data-mhaken="${i}"${f.texte?.[i] ? ` aria-label="${esc(f.texte[i])}"` : ''}${h.has(i) ? ' checked' : ''}><span class="ot">${p}</span></label>`).join('')}</fieldset>
  ${f.skizze ? `<p class="m-zusatz"><b>Skizze:</b> ${f.skizze}</p>` : ''}${f.nachfrage ? `<p class="m-zusatz"><b>Nachfrage:</b> ${f.nachfrage}</p>` : ''}` : ''}
</div>
${mlauf.zeitum ? '<p class="hinweis">Die Zeit ist um. Hake diese Frage noch fertig ab, dann zur Auswertung.</p>' : ''}
<div class="q-unten">${offen && (mlauf.zeitum || letzte) ? '<span></span>' : '<button class="knopf zweit" data-m="ende">Beenden</button>'}${haupttaste}</div>
</div></div>`);
  startMUhr();
}

function muendlichAuswertung() {
  const g = mGestellt();
  const a = VM().auswerten(g, themen().map(x => x.id));
  const min = Math.max(1, Math.round((mlauf.ende - mlauf.start) / 60000));
  const fehlt = g.map(x => ({ x, f: mFrage(x.id), h: new Set(x.haken) }));
  zeichne('auswertung', `<div class="wrap"><div class="trainer">
<header class="seitenkopf"><h1>Auswertung</h1><p>Mündlich · ${g.length} ${g.length === 1 ? 'Frage' : 'Fragen'} · ${mlauf.zeitum ? `${mlauf.minuten} Minuten, Zeit um` : `${Math.min(min, mlauf.minuten)} von ${mlauf.minuten} Minuten`}</p></header>
<div class="ergebnis"><div class="gross zahl">${a.gesagt}<small> von ${a.moeglich}</small></div><p class="urteil">Punkte gesagt</p></div>
<div class="knopfreihe"><button class="knopf akzent" data-m="neu">Neuer Durchgang</button><a class="knopf zweit" href="#start">Zum Start</a></div>
${a.themen.length > 1 || themen().length > 1 ? `<div class="aufteilung"><h2 class="klein">Nach Thema, das schwächste zuerst</h2>${a.themen.map(t => `<div class="a-zeile"><span>${esc(themaText(t.id) || 'Ohne Thema')}</span><span class="balken" aria-hidden="true"><i class="b-richtig" style="width:${t.moeglich ? 100 * t.gesagt / t.moeglich : 0}%"></i></span><span class="zahl">${t.gesagt} von ${t.moeglich}</span></div>`).join('')}</div>` : ''}
<h2 style="font-size:28px;margin:40px 0 12px">Was fehlte</h2>
<ul class="auswertung">${fehlt.map(({ x, f, h }, i) => {
    const rest = f.punkte.filter((p, j) => !h.has(j));
    const st = rest.length === 0 ? 'ok' : VM().wie(h.size, f.punkte.length) === 'unsicher' ? 'halb' : 'nein';
    return `<li><details${rest.length ? ' open' : ''}><summary><span class="marke-p ${st}">${i + 1}</span><span class="kurz">${f.frage}</span>${ic('chevron-right')}</summary>
  <div class="inhalt">${rest.length ? `<ul>${rest.map(p => `<li>${p}</li>`).join('')}</ul>` : '<p>Alles gesagt.</p>'}
  <p><a href="#kapitel-${f.kap}" data-anker="${esc(f.anker)}">Nachlesen: ${esc(f.gruppe)}</a> · <span class="leise">${esc(wannWieder(boxen[x.id]?.f))}</span></p></div></details></li>`;
  }).join('')}</ul>
</div></div>`);
}

function zeigeMuendlich() {
  if (mlauf && !mlauf.ende) return muendlichFrage();
  if (mlauf && mlauf.ende) return muendlichAuswertung();
  zeichne('quiz', `<div class="wrap"><div class="trainer q-start">
<header class="seitenkopf"><h1>Quiz</h1><p>Mündlich üben: laut antworten, aufdecken, abhaken, was du gesagt hast.</p></header>
${quizModi()}
${muendlichStart()}
</div></div>`);
}

function muendlichKlick(was) {
  if (!mlauf) return;
  if (was === 'zeigen') {
    const id = mlauf.reihe[mlauf.pos];
    if (!(id in mlauf.vorher)) mlauf.vorher[id] = boxen[id] ?? null;
    mlauf.haken[id] ||= [];
    mlauf.offen = true;
    mPlan(id);
    speichereM();
    muendlichFrage();
    document.querySelector('[data-mhaken="0"]')?.focus({ preventScroll: true });
  } else if (was === 'weiter') {
    const p = VM().naechste(mlauf, Date.now());
    if (p < 0) return muendlichKlick('ende');
    mlauf.pos = p; mlauf.offen = false;
    speichereM();
    muendlichFrage();
    document.querySelector('.q-kopf')?.scrollIntoView({ block: 'nearest' });
    document.querySelector('.m-frage .stamm')?.focus({ preventScroll: true });
  } else if (was === 'ende') {
    stopMUhr();
    if (!Object.keys(mlauf.haken).length) { mlauf = null; speichereM(); zeigeMuendlich(); return; }
    mlauf.ende = Date.now();
    const g = mGestellt(), a = VM().auswerten(g);
    (ergebnisse.muendlich ||= []).push({ d: mlauf.ende, p: a.gesagt, max: a.moeglich, n: g.length, dauer: mlauf.minuten });
    S.schreiben('ergebnisse', ergebnisse);
    speichereM();
    muendlichAuswertung();
    scrollTo(0, 0);
  } else if (was === 'neu') { mlauf = null; speichereM(); zeigeMuendlich(); scrollTo(0, 0); }
}

document.addEventListener('change', e => {
  const t = e.target;
  if (!t.matches?.('[data-mhaken]') || !mlauf || mlauf.ende || !mlauf.offen) return;
  const id = mlauf.reihe[mlauf.pos], i = +t.dataset.mhaken;
  const h = new Set(mlauf.haken[id] || []);
  if (t.checked) h.add(i); else h.delete(i);
  mlauf.haken[id] = [...h].sort((a, b) => a - b);
  speichereM();
  mPlan(id);
});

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
  zeichne('fallen', `<div class="wrap">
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
</div>`);
}

// ---------- Trainer ----------
// Ablauf wie im Vault (rads/web/trainer/vorlage.html): drei Stufen, eine falsche Aufgabe kommt nach zwei anderen
// mit neuen Zahlen wieder, offene Fehler pro Aufgabentyp, drei saubere Lösungen in Folge: das Thema sitzt.

const STUFEN = { 1: 'Verstehen', 2: 'Üben', 3: 'Prüfung' };
const STUFE_TXT = { 1: 'Kleine Schritte, oft Richtig oder Falsch.', 2: 'Einzelne Aufgaben wie an der Prüfung.', 3: 'Ketten aus mehreren Teilen an einem System.' };
const VERD = { sauber: 'Richtig, ohne Hilfe.', tipp: 'Richtig, mit Tipp.', zweiter: 'Im zweiten Versuch richtig.', falsch: 'Noch nicht sicher.' };
const RANG = { sauber: 0, tipp: 1, zweiter: 2, falsch: 3 };
const TEIL = 'abcdef';
const T_TASTEN = ['tfehlerstart', 'tzurueck', 'tkarten', 'tlos', 'tfehler', 'tnaechste', 'tstufe', 'tthema', 'twahl', 'tzeit', 'tweiter', 'ttipp', 'tloes', 'trf', 'topt'];
const trainerLeer = () => ({ stufe: 1, wahl: [], fort: {}, fehler: {}, gesehen: {}, zeiten: {} });
const sitzungLeer = () => ({ ansicht: 'start', modus: 'normal', queue: [], heute: { sauber: 0, tipp: 0, falsch: 0 }, letzte: null, gen: null, thema: null,
  stufe: 1, item: null, teile: [], zst: [], teil: 0, t0: 0, t1: 0, pause: 0, weg: 0, ziel: null, zeit: null, karteOffen: false, ersatz: false, starte: false, neu: false, test: null, gleichLos: false });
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
// Drill: Ansicht und Leser sind gemeinsam, die Aufgaben liegen neben der Seite und brauchen den Leser schon beim Laden
const ladeDrill = () => Promise.all([ladeSkript(BASIS + 'katex/katex.min.js'), ladeSkript(BASIS + 'drill.js'),
  ladeSkript(BASIS + 'eingabe.js').then(() => ladeSkript('trainer/drill.js'))]);
/** Wechsel zwischen Trainer (alles gemischt) und Drill (eine Art, acht Aufgaben) */
const uebenWahl = an => (D.drill ? `<nav class="chips ueben-wahl" aria-label="Art zu üben" data-gleiten>${[['trainer', 'Trainer'], ['drill', 'Drill']]
  .map(([h, n]) => `<a class="chip" href="#${h}"${h === an ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>` : '');
function zeigeDrill(pfad) {
  if (!D.drill) return start();
  if (DR) return DR.zeige(pfad);
  zeichne('laden', skelettHtml('Der Drill wird geladen'));
  ladeDrill().then(() => {
    DR ||= window.ViaDrill.ansicht({ D: () => D, S, zeichne, esc, ic, haupt, tx, setze: s => formelJetzt(s, false), imThema, themenLink, themenLeer, uebenWahl, trainerIm });
    const m = location.hash.match(/^#drill(?:\/(.*))?$/);
    if (m) DR.zeige(m[1] || '');
  }, ladeFehler);
}

// Offline (nur im Lernportal, nicht als einzelne Seite): der Service Worker liegt bei der Übersicht. Hatte die Seite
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
// Platzhalter in der Form einer Seite, solange etwas lädt (bewegung.css)
const skelettHtml = text => `<div class="wrap laden-skelett" aria-busy="true"><p class="laden-text">${text}</p><div aria-hidden="true"><span class="skelett sk-titel"></span><span class="skelett skelett-zeile"></span><span class="skelett skelett-zeile"></span><span class="skelett sk-block"></span><span class="skelett skelett-zeile"></span><span class="skelett skelett-zeile"></span><span class="skelett skelett-zeile"></span></div></div>`;
const ladeFehler = e => { zeichne('fehler', `<div class="wrap laden">Der Trainer liess sich nicht laden (${esc(e.message)}).</div>`); };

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
// Satzzeichen bleiben an der Formel, siehe formel() in bau.mjs
function formelJetzt(tex, block, vor = '', nach = '') {
  if (!block) {
    const teile = teilen(tex);
    const ende = teile.length - 1;
    if (ende > 0) return teile.map((t, i) => formelJetzt(t, false, i ? '' : vor, i < ende ? ',' : nach)).join(' ');
  }
  const h = katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore' });
  if (block) return `${vor}<span class="fb">${h}</span>${nach}`;
  if (!vor && !nach) return `<span class="fi">${h}</span>`;
  const innen = h.replace(/<\/span><span class="katex-base">/g, '</span><wbr><span class="katex-base">');
  return `<span class="haft">${vor}<span class="fi">${innen}</span>${nach}</span>`;
}
const txSpeicher = new Map();
// «5 %» bleibt auf einer Zeile, wie in bau.mjs
const fest = s => esc(s).replace(/(\d) %/g, '$1\u00a0%');
function tx(s) {
  const t = String(s ?? '');
  if (txSpeicher.has(t)) return txSpeicher.get(t);
  let aus = '', i = 0;
  for (const m of t.matchAll(/([([«„]*)(?:\$\$([\s\S]+?)\$\$|\$([^$]+?)\$)([,.;:!?)\]»“-]*)/g)) {
    aus += fest(t.slice(i, m.index)) + formelJetzt(m[2] ?? m[3], m[2] !== undefined, m[1], m[4]);
    i = m.index + m[0].length;
  }
  aus += fest(t.slice(i));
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
  const rolle = rolleVonTh(t.th);
  return `<button class="thema" data-tthema="${esc(t.id)}" aria-pressed="${an}" aria-label="${esc(t.text)}${rolle ? ` ${ROLLE_TEXT[rolle]}` : ''}, ${serie} von 3 in Folge${g.serie >= 3 ? ', sitzt' : ''}${zeitLabel}">`
    + `<span class="tn">${t.name}</span>${rolle ? ` <span class="rolle" data-rolle="${rolle}" aria-hidden="true">${ROLLE_TEXT[rolle]}</span>` : ''}<span class="serie" aria-hidden="true">${[0, 1, 2].map(i => `<i${i < serie ? ' class="v"' : ''}></i>`).join('')}</span>${zusatz}${zeitTxt}${ohne}</button>`;
}

function trainerStart() {
  const T = D.trainer;
  const sicht = T.themen.filter(imThema);
  if (!sicht.length) {
    zeichne('trainer', `<div class="wrap"><header class="seitenkopf"><h1>Trainer</h1></header>${themenLeer('Trainer-Aufgaben')}</div>`);
    return;
  }
  const kaps = [...new Set(sicht.map(t => t.kap))].sort((a, b) => a - b);
  const nf = trainerFehler(trainerOffen).length;
  const geplant = trainerFehler(e => !trainerOffen(e)).length;
  const gps = D.quiz.filter(x => x.gp);
  const w = tp.wahl.filter(id => sicht.some(t => t.id === id)).length;
  const heuteN = tz.heute.sauber + tz.heute.tipp + tz.heute.falsch;
  const mitTempo = sicht.some(t => tempoVon(t));
  zeichne('trainer', `<div class="wrap"><div class="trainer t-start">
${uebenWahl('trainer')}<header class="seitenkopf"><h1>Trainer</h1><p>Jede Aufgabe kommt mit neuen Zahlen. Liegst du daneben, siehst du deinen Denkfehler und einen Tipp, dann hast du einen zweiten Versuch.</p>${themenLink()}</header>
${nf ? `<div class="co co-danger"><p class="co-titel">${nf} ${nf === 1 ? 'Aufgabentyp' : 'Aufgabentypen'} heute offen</p><p>Aus früheren Durchgängen. Jeder kommt mit neuen Zahlen wieder, bis du ihn ohne Hilfe löst, und danach nach 1, 3 und 7 Tagen.</p>
<div class="knopfreihe"><button class="knopf" data-tfehler>${ic('rotate-ccw')} Fehler wiederholen</button></div></div>`
    : geplant ? `<p class="leise t-plan">${geplant} ${geplant === 1 ? 'Aufgabentyp kommt' : 'Aufgabentypen kommen'} nach Plan wieder, heute keiner.</p>` : ''}
<h2 class="klein">Stufe</h2>
<div class="modi drei" id="t-stufen" role="group" aria-label="Stufe" data-gleiten>${[1, 2, 3].map(s => `<button class="modus" data-tstufe="${s}" aria-pressed="${tp.stufe === s}"><b>${s} ${STUFEN[s]}</b><span>${STUFE_TXT[s]}</span></button>`).join('')}</div>
<h2 class="klein">Zeit</h2>
<div class="t-auf-zeit"><button type="button" class="schalter" role="switch" data-tzeit aria-checked="${aufZeit()}" aria-describedby="t-auf-zeit-text"><span class="schalter-bahn" aria-hidden="true"></span><b>Auf Zeit</b></button>
<p class="leise" id="t-auf-zeit-text">An: mit Uhr und Zielzeit, das Ziel lernt von deinen Lösungen. Aus: ohne Uhr, deine Zeit siehst du nach der Lösung.</p></div>
<div class="themen-kopf"><h2 class="klein">Themen</h2><div class="knopfreihe"><button class="knopf zweit klein" data-twahl="alle">Alle</button><button class="knopf zweit klein" data-twahl="keine">Keine</button></div></div>
${kaps.map(k => `<h3 class="kap-titel">${esc(kapName(k))}</h3><div class="themen" data-mehrfach>${sicht.filter(t => t.kap === k).map(themaKnopf).join('')}</div>`).join('')}
<p class="leise t-legende">Die Punkte zeigen, wie oft du ein Thema in dieser Stufe zuletzt ohne Hilfe gelöst hast. Drei in Folge: sitzt.${mitTempo ? ' Die Uhr zeigt deinen Schnitt in dieser Stufe, dazu «schneller» oder «langsamer» als früher.' : ''}${heuteN ? ` ${heuteText()}` : ''}</p>
<div class="knopfreihe"><button class="knopf zweit" data-tkarten>${ic('book-open')} Erklärkarten lesen</button></div>
<div class="q-unten rechts"><button class="knopf akzent" data-tlos${w ? '' : ' disabled'}>${w ? `Los mit ${w} ${w === 1 ? 'Thema' : 'Themen'}` : 'Zuerst Themen wählen'} ${ic('arrow-right')}</button></div>
${gps.length ? `<section class="t-probe"><h2 class="klein">Probe</h2><p>Wenn die Themen in Stufe 2 und 3 sitzen: ${gps.length === 1
    ? `Generalprobe mit ${gps[0].fragen.length} Aufgaben in ${gps[0].minuten} Minuten.` : `eine Generalprobe pro Teil, unter Zeit wie an der Prüfung.`}</p>
<div class="knopfreihe">${gps.map(g => `<a class="knopf zweit" href="#quiz" data-qwahl="${esc(g.id)}">${ic('timer')} ${gps.length === 1 ? 'Zur Generalprobe' : esc(g.titel)}</a>`).join('')}</div></section>` : ''}
<p class="abbruch"><button type="button" class="knopf zweit klein halten" data-halten data-treset aria-describedby="t-reset-hinweis">${ic('trash-2')}<span class="halten-text">Fortschritt im Trainer löschen</span><span class="halten-frage">Nochmal drücken: alles löschen</span></button><span class="sr-only" id="t-reset-hinweis">Zum Löschen gedrückt halten oder zweimal drücken.</span></p>
</div></div>`);
}

function trainerKarten() {
  const T = D.trainer;
  const sicht = T.themen.filter(imThema);
  const gew = sicht.filter(t => tp.wahl.includes(t.id));
  const liste = gew.length ? gew : sicht;
  const n = liste.length;
  zeichne('erklaerkarten', `<div class="wrap"><div class="trainer">
<div class="q-kopf"><button class="knopf zweit klein" data-tzurueck>${ic('arrow-left')} Themen</button><span class="leise">${n === T.themen.length ? 'Alle Themen' : n === 1 ? '1 Thema' : `${n} Themen`}</span></div>
<header class="seitenkopf"><h1>Erklärkarten</h1><p>Pro Thema: worum es geht, das Rezept, ein Beispiel und die typische Falle.</p></header>
${liste.map(t => `<section class="erkl-karte"><h2>${t.name} <small>${esc(t.skript)}</small></h2>${karteInhalt(t.id)}</section>`).join('')}
</div></div>`);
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
    if (z.tipp >= 1) o += `<div class="co co-tip"><p class="co-titel">Tipp 1</p><p>${tx(p.hinweis)}</p>${rechnerTipp(p.hinweis)}</div>`;
    if (z.tipp >= 2) o += `<div class="co co-tip"><p class="co-titel">Tipp 2</p><p>${tx(p.zw)}</p>${rechnerTipp(p.zw)}</div>`;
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
  const testEnde = tz.modus === 'einstufung' && tz.test && !tz.test.offen.length;
  const taste = tz.zst.every(z => z.fertig) ? `<button class="knopf akzent" data-tnaechste>${testEnde ? 'Zum Ergebnis' : 'Nächste Aufgabe'} ${ic('arrow-right')}</button>`
    : tz.zst[tz.teil].fertig ? `<button class="knopf akzent" data-tweiter>Weiter zu Teil ${TEIL[tz.teil + 1]} ${ic('arrow-right')}</button>` : '';
  zeichne('aufgabe', `<div class="wrap"><div class="trainer">
<div class="q-kopf"><button class="knopf zweit klein" data-tzurueck>${ic('arrow-left')} Themen</button>${aufZeit() ? `<span class="uhr">${ic('timer')}<span class="zahl" id="tuhr">${uhrText()}</span></span>` : ''}</div>
<p class="t-meta"><b>${t ? t.name : ''}</b>${t ? `<span>${esc(t.skript)}</span>` : ''}<span>Stufe ${tz.stufe} ${STUFEN[tz.stufe]}</span>${aufZeit() && tz.ziel ? `<span>${zielText()}</span>` : ''}${q.pkt ? `<span>${pktText(q.pkt)}</span>` : ''}</p>
${tz.modus === 'fehler' ? '<p class="hinweis">Fehler wiederholen: derselbe Aufgabentyp mit neuen Zahlen.</p>' : ''}
${tz.modus === 'einstufung' && tz.test ? `<p class="hinweis">Einstufungstest: ${VP().testStand(tz.test).fertig} von ${tz.test.von} Themen eingestuft. Zählt nur ohne Tipp im ersten Versuch.</p>` : ''}
${tz.ersatz ? '<p class="hinweis">Für dieses Thema gibt es keine Kette, darum kommt eine Aufgabe aus Stufe 2.</p>' : ''}
<details class="co erklaert" id="erklaert" data-schluessel="e-${tz.t0}"${tz.karteOffen ? ' open' : ''}><summary><span class="co-frage">Kurz erklärt: ${t ? t.name : ''}</span></summary><div class="co-inhalt">${karteInhalt(tz.thema)}</div></details>
<div class="frage" data-schluessel="a-${tz.t0}">
${kette ? `<h2 class="kt">${tx(q.titel)}</h2>${q.svg ? `<figure class="t-bild">${q.svg}</figure>` : ''}<p class="fig">${tx(q.fig)}</p>` : ''}
${tz.teile.map((p, i) => (i <= tz.teil ? teilHtml(p, i, kette) : '')).join('')}
</div>
${tz.wdh && tz.zst.every(z => z.fertig) ? `<p class="hinweis wdh-hinweis" data-wdh>Das war eine Wiederholung aus ${esc(tz.wdh.name)}, ohne Ankündigung. Sie zählt für die Könnenskarte.</p>` : ''}
${taste ? `<div class="q-unten${tz.zeit ? '' : ' rechts'}">${tz.zeit ? `<p class="t-zeit">${zeitText()}</p>` : ''}${taste}</div>` : ''}
<p class="leise heute">${heuteText()}</p>
</div></div>`);
  startTUhr();
}

function zeigeTrainer() {
  if (!D.trainer) return start();
  stopTUhr();
  uhrWeiter();
  if (tz.starte) { tz.starte = false; tz.modus = 'fehler'; return neueAufgabe(); }
  if (tz.gleichLos) { tz.gleichLos = false; return neueAufgabe(); } // aus Lernplan oder Einstufungstest
  if (tz.ansicht === 'aufgabe' && tz.item) {
    if (window.katex) return trainerAufgabe();
    zeichne('laden', skelettHtml('Der Trainer wird geladen'));
    ladeTrainer().then(() => { if (location.hash === '#trainer') zeigeTrainer(); }, ladeFehler);
    return;
  }
  ladeTrainer().catch(() => { /* beim ersten Klick auf Los noch einmal */ });
  if (tz.ansicht === 'karten') trainerKarten(); else trainerStart();
}

// Wiederholung ohne Ankündigung: an, solange sie in diesem Modul nicht abgeschaltet ist
const einstreuenAn = () => S.lesen('einstreuen', true) !== false;
// Welche Aufgabe eingeschoben wird: zuerst ein fälliger Fehler, sonst das Thema mit Stufe 3 oder höher, das am längsten
// nicht geprüft wurde. Nur aus Themen, die gerade nicht gewählt sind (ein früheres Thema), aber in «Meine Themen».
function wdhWahl() {
  const gew = new Set(tp.wahl), alle = D.trainer.themen.filter(imThema);
  const frueher = alle.filter(t => !gew.has(t.id));
  if (!frueher.length) return null;
  const name = t => { const x = themen().find(y => (t.th || []).includes(y.id)); return x ? `Thema ${x.kurz || x.id}: ${themaName(x)}` : t.text; };
  const faelligG = Object.keys(tp.fehler).filter(g => window.DRILL.GEN[g] && faellig(tp.fehler[g]) && !(tp.fehler[g].n > 0) && frueher.some(t => t.id === tp.fehler[g].thema));
  if (faelligG.length) {
    const g = faelligG[0], e = tp.fehler[g], t = themaVon(e.thema);
    return { gen: g, thema: e.thema, stufe: e.stufe, name: name(t), abstand: PLAN_FEHLER[e.s || 0] };
  }
  const karte = S.lesen('koennen', {}) || {}, h = isoVon(heute());
  const kand = frueher.map(t => {
    const st = (t.th || []).map(id => karte[id]).filter(x => x && x.s >= 3).sort((a, b) => (a.t < b.t ? -1 : 1))[0];
    return st && (t.s2.length || t.s1.length) ? { t, st } : null;
  }).filter(Boolean).sort((a, b) => (a.st.t < b.st.t ? -1 : a.st.t > b.st.t ? 1 : 0));
  if (!kand.length) return null;
  const { t, st } = kand[0], stufe = t.s2.length ? 2 : 1;
  return { gen: waehle(t['s' + stufe]), thema: t.id, stufe, name: name(t), abstand: st.t ? VS().tage(st.t, h) : 0 };
}
function neueAufgabe() {
  if (!window.DRILL || !window.katex) {
    zeichne('laden', skelettHtml('Der Trainer wird geladen'));
    ladeTrainer().then(() => { if (location.hash === '#trainer') neueAufgabe(); }, ladeFehler);
    return;
  }
  const T = D.trainer;
  // Fehler zu Aufgabentypen, die es nicht mehr gibt, fallen weg
  for (const g of Object.keys(tp.fehler)) if (!window.DRILL.GEN[g] || !themaVon(tp.fehler[g].thema)) delete tp.fehler[g];
  for (const g of Object.keys(tp.zeiten)) if (!window.DRILL.GEN[g]) delete tp.zeiten[g];
  let gen, thema, st = tz.modus === 'fehler' ? null : tp.stufe;
  tz.ersatz = false;
  tz.wdh = null;
  const dran = tz.queue.findIndex(x => x.in <= 0);
  if (tz.modus === 'einstufung') {
    // Einstufungstest: nächstes Thema (Stufe 1, nach einer sauberen Lösung Stufe 2); ohne Aufgaben fällt es weg
    let n, liste = [];
    while (!liste.length && (n = tz.test.offen.shift())) {
      const t = themaVon(n.thema);
      liste = t ? [t['s' + n.stufe], t.s2, t.s1].find(l => l && l.length) || [] : [];
    }
    if (!n) { einstufungFertig(); return; }
    thema = n.thema; st = n.stufe; gen = waehle(liste);
  } else if (tz.modus === 'fehler') {
    // Heute offen: noch nicht sauber gelöst oder nach Plan fällig, aus den gewählten Themen
    const offen = trainerFehler(trainerOffen).filter(g => window.DRILL.GEN[g]);
    if (!offen.length) { tz.modus = 'normal'; tz.ansicht = 'start'; trainerStart(); return; }
    gen = waehle(offen); thema = tp.fehler[gen].thema; st = tp.fehler[gen].stufe;
  } else if ((tz.seitWdh || 0) >= 5 && einstreuenAn() && (tz.wdh = wdhWahl())) {
    // Wiederholung ohne Ankündigung (Auftrag 106): nach fünf Aufgaben eine aus einem früheren Thema
    ({ gen, thema, stufe: st } = tz.wdh);
    tz.seitWdh = 0;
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
  if (tz.modus === 'normal' && !tz.wdh) tz.seitWdh = (tz.seitWdh || 0) + 1;
  tz.queue.forEach(x => { x.in--; });
  tz.letzte = gen; tz.gen = gen; tz.thema = thema; tz.stufe = st;
  txSpeicher.clear();
  // Brüche gross wie im Vault: \frac wird \dfrac (im JSON-Text mit doppeltem Backslash)
  tz.item = JSON.parse(JSON.stringify(window.DRILL.erzeuge(gen)).split('\\\\frac').join('\\\\dfrac'));
  tz.teile = tz.item.typ === 'kette' ? tz.item.teile : [tz.item];
  tz.zst = tz.teile.map(() => ({ w1: null, w2: null, tipp: 0, rf: null, fertig: false, ergebnis: null }));
  tz.teil = 0; tz.t0 = Date.now(); tz.t1 = 0; tz.pause = 0; tz.weg = 0; tz.zeit = null; tz.ziel = zielZeit(); tz.karteOffen = !tp.gesehen[thema];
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
  // Fällige Wiederholung: ein Fehler von früher, heute nicht mehr offen; Abstand nach dem Plan (1, 3, 7 Tage)
  const alterFehler = tp.fehler[tz.gen], wieder = !!alterFehler && !(alterFehler.n > 0) && faellig(alterFehler);
  const abstand = wieder ? PLAN_FEHLER[alterFehler.s || 0] : tz.wdh ? tz.wdh.abstand : 0;
  if (tz.modus !== 'einstufung') koennenBuchen({ art: 'trainer', th: themaVon(tz.thema)?.th || [], stufe: tz.stufe, erg, faellig: wieder || !!tz.wdh, abstand });
  if (RANG[erg] >= 2) {
    if (tz.modus === 'normal') tz.queue.push({ gen: tz.gen, thema: tz.thema, stufe: tz.stufe, in: 2 });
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
  if (tz.modus === 'einstufung' && tz.test) {
    // Jedes eingestufte Thema zählt sofort: Ein abgebrochener Test ist nicht verloren
    VP().testBuchen(tz.test, tz.thema, tz.stufe, erg === 'sauber');
    if (tz.thema in tz.test.erg) koennenBuchen({ art: 'einstufung', th: themaVon(tz.thema)?.th || [], nv: tz.test.erg[tz.thema] });
    const st = standLesen();
    S.schreiben('stand', { nv: { ...st.nv, ...tz.test.erg }, test: isoHeute() });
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
  if ('tfehlerstart' in d) { tz.starte = true; tz.ansicht = 'start'; return; } // Link auf #trainer, danach startet zeigeTrainer
  if ('tzurueck' in d) { stopTUhr(); tz.ansicht = 'start'; tz.modus = 'normal'; tz.test = null; zeigeTrainer(); scrollTo(0, 0); return; }
  if ('tkarten' in d) { tz.ansicht = 'karten'; zeigeTrainer(); scrollTo(0, 0); return; }
  if ('tlos' in d) { tz.modus = 'normal'; tz.queue = []; neueAufgabe(); return; }
  if ('tfehler' in d) { tz.modus = 'fehler'; neueAufgabe(); return; }
  if ('tnaechste' in d) { neueAufgabe(); return; }
  if ('tzeit' in d) {
    // Schalter an Ort und Stelle umlegen, damit der Knauf hinübergleitet
    const an = !aufZeit();
    setzeAufZeit(an);
    document.querySelector('[data-tzeit]')?.setAttribute('aria-checked', String(an));
    return;
  }
  if (d.tstufe || d.tthema || d.twahl) {
    let fokus;
    if (d.tstufe) { tp.stufe = +d.tstufe; fokus = `[data-tstufe="${d.tstufe}"]`; }
    else if (d.tthema) { const id = d.tthema; tp.wahl = tp.wahl.includes(id) ? tp.wahl.filter(x => x !== id) : [...tp.wahl, id]; fokus = `[data-tthema="${id}"]`; }
    else { tp.wahl = d.twahl === 'alle' ? D.trainer.themen.filter(imThema).map(t => t.id) : []; fokus = `[data-twahl="${d.twahl}"]`; }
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

// ---------- Einstufungstest und Lernplan (seite/plan.js) ----------
// Lernwege: nach den Unterlagen (Kapitel), nach Thema («Meine Themen»), und auf ein Datum hin mit Einstufung und Plan.
// Gespeichert in diesem Browser: lernen-<kürzel>-stand { nv: { thema: 0 | 1 | 2 }, test: 'JJJJ-MM-TT' } und
// lernen-<kürzel>-plan { cfg, tage, bedarf, verf, knapp, erledigt }. Der Test nimmt die Aufgaben des Trainers.
const VP = () => window.ViaPlan;
const isoHeute = () => VP().ymd(new Date());
const standLesen = () => Object.assign({ nv: {}, test: null }, S.lesen('stand', null) || {});
const planLesen = () => { const p = S.lesen('plan', null); return p && Array.isArray(p.tage) && p.cfg ? { erledigt: {}, ...p } : null; };
const WTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const kurzTag = iso => { const d = tagAus(iso); return `${WTAG[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
const nvMarke = v => (v === undefined || v === null ? '<span class="nv">offen</span>' : `<span class="nv n${v}">${VP().NIVEAU[v]}</span>`);
const planThemen = () => D.trainer.themen.map(t => ({ id: t.id, kap: t.kap, s3: t.s3.length > 0 }));
const planProben = () => D.quiz.filter(x => x.gp).map(g => ({ id: g.id, titel: g.titel, minuten: g.minuten }));
const planKapitel = () => [...new Set(D.trainer.themen.map(t => t.kap))].sort((a, b) => a - b);
function planHeute(p = planLesen()) {
  if (!p) return [];
  const h = isoHeute();
  return p.tage.filter(t => t.d <= h).flatMap(t => t.a.filter(a => !p.erledigt[a.id]));
}
let einstKap = null; // Stoff des Einstufungstests: gewählte Kapitel, null heisst alle
let planAendern = false;

function zeigeEinstufung() {
  if (!D.trainer || !window.ViaPlan) return start();
  const st = standLesen();
  const kaps = planKapitel();
  const wahlK = einstKap || new Set(kaps);
  const sicht = D.trainer.themen.filter(t => wahlK.has(t.kap));
  const eingestuft = D.trainer.themen.filter(t => t.id in st.nv).length;
  const zaehl = [0, 1, 2].map(v => D.trainer.themen.filter(t => st.nv[t.id] === v).length);
  // Kapitel ohne Trainer (rads 4 und 5) fragt der Test nicht: ein Satz dazu und, falls es sie gibt, «Mündlich üben»
  const mitTrainer = new Set(D.trainer.themen.flatMap(t => t.th || []).map(id => D.themen.find(x => x.id === id)?.kapitel));
  const nrListe = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a.at(-1)}` : String(a[0]);
  const ohneTr = D.kapitel.filter(k => !mitTrainer.has(k.nr)).map(k => k.nr);
  const mitTr = D.kapitel.filter(k => mitTrainer.has(k.nr)).map(k => k.nr);
  const ohneTrHinweis = ohneTr.length && mitTr.length ? `<p class="hinweis" data-ohne-trainer>Der Test fragt nur ${mitTr.length > 1 ? 'die Kapitel' : 'Kapitel'} ${nrListe(mitTr)}, denn nur ${mitTr.length > 1 ? 'sie haben' : 'es hat'} einen Trainer. ${ohneTr.length > 1 ? 'Die Kapitel' : 'Kapitel'} ${nrListe(ohneTr)} übst du ${D.muendlich ? 'mündlich' : 'mit Karten und Quiz'}.</p>${D.muendlich ? `<div class="knopfreihe"><a class="knopf zweit" href="#quiz" data-qwahl="muendlich">${ic('timer')} Mündlich üben</a></div>` : ''}` : '';
  zeichne('einstufung', `<div class="wrap"><div class="lernweg">
<header class="seitenkopf"><h1>Einstufungstest</h1><p>Pro Thema eine Aufgabe aus Stufe 1 des Trainers. Löst du sie ohne Tipp, folgt eine aus Stufe 2. So siehst du, wo du stehst: Einsteigen, Festigen oder Sicher. Der Lernplan nimmt dieses Ergebnis.</p></header>
${ohneTrHinweis}
<h2 class="klein">Stoff</h2>
<div class="chips umbruch" role="group" aria-label="Kapitel für den Test" data-mehrfach>${kaps.map(k => `<button class="chip" data-ekap="${k}" aria-pressed="${wahlK.has(k)}">${esc(kapName(k))}</button>`).join('')}</div>
<div class="knopfreihe start"><button class="knopf akzent" data-estart${sicht.length ? '' : ' disabled'}>Test starten ${ic('arrow-right')}</button><span class="leise">${sicht.length ? `${sicht.length} ${sicht.length === 1 ? 'Thema' : 'Themen'}, etwa ${Math.max(5, Math.round(sicht.length * 3 / 5) * 5)} Minuten` : 'Mindestens ein Kapitel wählen.'}</span></div>
<h2 class="klein danach">Dein Stand${st.test ? `, Test vom ${kurzTag(st.test)}` : ''}</h2>
${eingestuft ? `<p class="leise">${zaehl[0]} Einsteigen · ${zaehl[1]} Festigen · ${zaehl[2]} Sicher · ${D.trainer.themen.length - eingestuft} offen</p>` : '<p class="leise">Noch kein Test. Ohne Test plant der Lernplan mit dem Niveau, das du dort angibst.</p>'}
${kaps.map(k => `<h3 class="kap-titel">${esc(kapName(k))}</h3><ul class="nv-liste">${D.trainer.themen.filter(t => t.kap === k).map(t => `<li><span>${t.name}</span>${nvMarke(st.nv[t.id])}</li>`).join('')}</ul>`).join('')}
${eingestuft ? `<p class="leise">${VP().NIVEAU.map((n, i) => `${n}: ${VP().NIVEAU_TEXT[i]}`).join(' ')}</p>` : ''}
<div class="knopfreihe"><a class="knopf zweit" href="#plan">${ic('calendar')} Zum Lernplan</a></div>
</div></div>`);
}

// Nach Thema: alle Themen des Trainers mit Suche und Filter nach Stand; «Üben» startet in der Stufe, die zum Stand passt
let themenSuche = '', themenFilter = 'alle';
const THEMEN_FILTER = [
  ['alle', 'Alle', () => true],
  ['luecken', 'Lücken', v => v === 0 || v === 1],
  ['offen', 'Nicht eingestuft', v => v === undefined],
  ['sicher', 'Sicher', v => v === 2],
];

/** Filter, Anzahl und Liste neu zeichnen; das Suchfeld bleibt stehen und behält den Fokus */
function themenTreffer() {
  const nv = standLesen().nv, alle = D.trainer.themen, wort = themenSuche.trim().toLowerCase();
  const passt = THEMEN_FILTER.find(f => f[0] === themenFilter)[2];
  // name enthält fertige Formeln (HTML vom Bau), text ist derselbe Name zum Suchen und Vorlesen
  const liste = alle.filter(t => passt(nv[t.id]) && `${t.text} ${kapName(t.kap)} ${t.skript}`.toLowerCase().includes(wort));
  abgleich(haupt.querySelector('#themen-filter'), THEMEN_FILTER.map(([wert, name, gilt]) =>
    `<button class="chip" data-tfilter="${wert}" aria-pressed="${themenFilter === wert}">${name} <span class="zahl">${alle.filter(t => gilt(nv[t.id])).length}</span></button>`).join(''));
  haupt.querySelector('#themen-anzahl').textContent = liste.length ? `${liste.length} von ${alle.length} Themen` : 'Kein Thema passt. Anderes Wort oder anderen Filter wählen.';
  abgleich(haupt.querySelector('#themen-treffer'), liste.map(t => {
    const v = nv[t.id], stufe = v === 2 ? 3 : v === 1 ? 2 : 1;
    return `<li id="thema-${esc(t.id)}"><span><b>${t.name}</b>${rolleZeichen(rolleVonTh(t.th))}<small class="leise">${esc([kapName(t.kap), t.skript].filter(Boolean).join(' · '))}</small></span>
      <span class="rechts">${nvMarke(v)}<a class="knopf klein zweit" href="#trainer" data-plos="${esc(t.id)}|${stufe}" aria-label="Üben: ${esc(t.text)}, Stufe ${stufe}">Üben</a></span></li>`;
  }).join(''));
}

function zeigeNachThema() {
  if (!D.trainer || !window.ViaPlan) return start();
  zeichne('themen', `<div class="wrap"><div class="lernweg">
<header class="seitenkopf"><h1>Nach Thema lernen</h1><p>Alle Themen auf einen Blick, mit deinem Stand aus dem <a href="#einstufung">Einstufungstest</a>. «Üben» startet den Trainer in der Stufe, die zu deinem Stand passt. Nach den Unterlagen geht es über die Kapitel auf der Startseite.</p></header>
<label class="themen-suche-name" for="themen-suche">Thema suchen</label>
<input type="search" id="themen-suche" class="themen-suche" value="${esc(themenSuche)}" autocomplete="off">
<div class="chips umbruch" id="themen-filter" role="group" aria-label="Filter nach Stand" data-gleiten></div>
<p class="leise" id="themen-anzahl" role="status"></p>
<ul class="nv-liste themen-liste" id="themen-treffer"></ul>
</div></div>`);
  themenTreffer();
}

function einstufungFertig() {
  const p = planLesen();
  if (p && p.tage.some(t => t.a.some(a => a.id === 'test'))) { p.erledigt.test = true; S.schreiben('plan', p); }
  tz.modus = 'normal'; tz.test = null; tz.ansicht = 'start'; tz.item = null;
  location.hash = '#einstufung';
}

function planFormHtml(alt) {
  const kaps = planKapitel();
  const t = termin();
  const c = alt || { art: 'pruefung', datum: t.datum && t.datum > isoHeute() ? t.datum : VP().plus(isoHeute(), 28), stunden: 5, tage: [1, 2, 3, 4, 5], kap: kaps, grund: 0 };
  const st = standLesen();
  const ohne = D.trainer.themen.filter(x => !(x.id in st.nv)).length;
  const radio = (w, txt) => `<label class="wahl"><input type="radio" name="art" value="${w}"${c.art === w ? ' checked' : ''}> ${txt}</label>`;
  const box = (name, w, txt, an) => `<label class="wahl"><input type="checkbox" name="${name}" value="${w}"${an ? ' checked' : ''}> ${esc(txt)}</label>`;
  return `<form class="plan-form" data-form="plan">
<fieldset><legend>Ziel</legend><div class="wahlen">${radio('pruefung', 'Prüfung')}${radio('ziel', 'Eigenes Ziel')}</div></fieldset>
<div class="felder"><div><label for="plan-datum">Datum</label><input type="date" id="plan-datum" name="datum" value="${esc(c.datum)}" min="${VP().plus(isoHeute(), 1)}" required></div>
<div><label for="plan-std">Stunden pro Woche</label><input type="number" id="plan-std" name="stunden" min="1" max="60" step="0.5" value="${c.stunden}" required></div></div>
<fieldset><legend>Lerntage</legend><div class="wahlen">${[1, 2, 3, 4, 5, 6, 0].map(d => box('tage', d, WTAG[d], c.tage.includes(d))).join('')}</div></fieldset>
<fieldset><legend>Stoff</legend><div class="wahlen">${kaps.map(k => box('kap', k, kapName(k), c.kap.includes(k))).join('')}</div></fieldset>
${ohne ? `<div class="feld"><label for="plan-grund">Niveau für ${ohne} ${ohne === 1 ? 'Thema' : 'Themen'} ohne Einstufung</label><select id="plan-grund" name="grund">${VP().NIVEAU.map((n, i) => `<option value="${i}"${c.grund === i ? ' selected' : ''}>${n}</option>`).join('')}</select>
<p class="leise">${st.test ? '' : 'Genauer wird der Plan mit dem <a href="#einstufung">Einstufungstest</a>.'}</p></div>` : '<p class="leise">Niveau aus dem Einstufungstest.</p>'}
<p class="leise" id="plan-vor" aria-live="polite"></p>
<div class="knopfreihe"><button class="knopf akzent" type="submit">${alt ? 'Neu planen' : 'Plan erstellen'}</button>${alt ? '<button class="knopf zweit" type="button" data-plan="zurueck">Abbrechen</button>' : ''}</div>
</form>`;
}

function planCfg(form) {
  const f = new FormData(form);
  return { art: f.get('art') || 'pruefung', datum: String(f.get('datum') || ''), start: isoHeute(), stunden: Math.max(0.5, +f.get('stunden') || 5),
    tage: f.getAll('tage').map(Number), kap: f.getAll('kap').map(Number), grund: +(f.get('grund') ?? 0) };
}

function planVorschau(form) {
  const c = planCfg(form), el = form.querySelector('#plan-vor');
  if (!ISO.test(c.datum) || c.datum <= isoHeute()) { el.textContent = 'Datum in der Zukunft wählen.'; return null; }
  if (!c.kap.length || !c.tage.length) { el.textContent = 'Mindestens ein Kapitel und einen Lerntag wählen.'; return null; }
  const r = VP().plane(planThemen(), standLesen().nv, c, planProben());
  const n = VP().tage(isoHeute(), c.datum);
  el.textContent = `Bedarf etwa ${VP().stunden(r.bedarf)}, verfügbar ${VP().stunden(r.verf)} in ${n} Tagen.`
    + (r.knapp ? ` Zu knapp: mit etwa ${VP().stunden(Math.ceil(r.bedarf / Math.max(1, n) * 7 / 30) * 30)} pro Woche geht es auf.` : '');
  return c;
}

function planSpeichern(c) {
  // Beim Ändern bleibt Erledigtes erledigt; ein Plan mit vergangenem Datum beginnt neu
  const alt = planLesen(), erledigt = alt && alt.cfg.datum > isoHeute() ? alt.erledigt : {};
  const r = VP().plane(planThemen(), standLesen().nv, c, planProben(), erledigt);
  S.schreiben('plan', { cfg: c, ...r, erledigt });
  if (c.art === 'pruefung' && termin().datum !== c.datum) {
    const neu = !termin().datum;
    S.schreiben('pruefung', { datum: c.datum });
    if (neu) laborAus();
  }
  planAendern = false;
}

function zeigePlan() {
  if (!D.trainer || !window.ViaPlan) return start();
  const p = planLesen();
  const kopf = `<header class="seitenkopf"><h1>Lernplan</h1><p>Aus Datum, Zeit und deinem Stand entsteht ein Plan: neue Themen in der Reihenfolge der Unterlagen, Wiederholungen nach 3 und 10 Tagen, am Schluss ${planProben().length ? 'Generalprobe, ' : ''}Einstufungstest und Fallen. Frei lernen geht weiter über die Kapitel und «Meine Themen».</p></header>`;
  if (!p || planAendern) {
    zeichne('plan', `<div class="wrap"><div class="lernweg">${kopf}${planFormHtml(p && planAendern ? p.cfg : null)}</div></div>`);
    planVorschau(haupt.querySelector('[data-form="plan"]'));
    return;
  }
  const h0 = isoHeute();
  // Nach dem Neuverteilen stehen erledigte Aufgaben nicht mehr im Plan, gezählt werden sie weiter
  const alle = p.tage.flatMap(t => t.a), fertig = Object.keys(p.erledigt).length;
  const gesamt = fertig + alle.filter(a => !p.erledigt[a.id]).length;
  const ueber = p.tage.filter(t => t.d < h0).flatMap(t => t.a).filter(a => !p.erledigt[a.id]);
  const name = id => themaVon(id)?.name || '';
  const los = a => a.stufe ? `<a class="knopf klein zweit" href="#trainer" data-plos="${esc(a.tid)}|${a.stufe}">Üben</a>`
    : a.quiz ? `<a class="knopf klein zweit" href="#quiz" data-qwahl="${esc(a.quiz)}">Starten</a>`
      : a.ziel ? `<a class="knopf klein zweit" href="#${a.ziel}">Öffnen</a>` : '';
  let woche = '', tageHtml = '';
  for (const t of p.tage) {
    const dt = tagAus(t.d), mo = new Date(dt); mo.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    const w = VP().ymd(mo);
    if (w !== woche) { woche = w; tageHtml += `<h3 class="kap-titel">Woche ab ${kurzTag(w)}</h3>`; }
    tageHtml += `<section class="plan-tag${t.d === h0 ? ' heute' : t.d < h0 ? ' vorbei' : ''}"${t.d === h0 ? ' id="plan-heute"' : ''}><h4>${t.d === h0 ? 'Heute, ' : ''}${kurzTag(t.d)}<span class="leise">${VP().stunden(t.a.reduce((s, a) => s + a.min, 0))}</span></h4><ul>${t.a.map(a => `<li class="${p.erledigt[a.id] ? 'fertig' : ''}"><label><input type="checkbox" data-pa="${esc(a.id)}"${p.erledigt[a.id] ? ' checked' : ''}><span>${a.tid ? `<b>${name(a.tid)}</b>: ` : ''}${esc(a.txt)} <small>${a.min} Min.</small></span></label>${los(a)}</li>`).join('')}</ul></section>`;
  }
  zeichne('plan', `<div class="wrap"><div class="lernweg">${kopf}
<h2>${p.cfg.art === 'pruefung' ? 'Prüfung' : 'Ziel'} am ${kurzTag(p.cfg.datum)}</h2>
<p class="leise"><span id="plan-fertig">${fertig}</span> von ${gesamt} Aufgaben erledigt · ${p.cfg.stunden} h pro Woche an ${p.cfg.tage.length} ${p.cfg.tage.length === 1 ? 'Tag' : 'Tagen'}</p>
${p.knapp ? `<div class="co co-danger"><p class="co-titel">Zu knapp</p><p>Etwa ${VP().stunden(p.bedarf)} Bedarf, ${VP().stunden(p.verf)} verfügbar. Mehr Stunden pro Woche eintragen oder den Stoff eingrenzen.</p></div>` : ''}
${ueber.length ? `<div class="co"><p class="co-titel">${ueber.length} ${ueber.length === 1 ? 'Aufgabe' : 'Aufgaben'} aus vergangenen Tagen offen</p><div class="knopfreihe"><button class="knopf zweit klein" data-plan="neu">Ab heute neu verteilen</button></div></div>` : ''}
${tageHtml}
<div class="knopfreihe danach"><button class="knopf zweit" data-plan="aendern">Plan ändern</button><button type="button" class="knopf zweit halten" data-halten data-planweg aria-describedby="plan-weg-hinweis">${ic('trash-2')}<span class="halten-text">Plan löschen</span><span class="halten-frage">Nochmal drücken: Plan löschen</span></button><span class="sr-only" id="plan-weg-hinweis">Zum Löschen gedrückt halten oder zweimal drücken.</span></div>
</div></div>`);
}

function planKlick(was) {
  const p = planLesen();
  if (was === 'aendern') { planAendern = true; zeigePlan(); haupt.querySelector('input, select')?.focus(); return; }
  if (was === 'zurueck') { planAendern = false; zeigePlan(); return; }
  if (!p) return;
  if (was === 'neu') {
    const c = { ...p.cfg, start: isoHeute() };
    if (c.datum <= isoHeute()) { planAendern = true; zeigePlan(); return; }
    const r = VP().plane(planThemen(), standLesen().nv, c, planProben(), p.erledigt);
    S.schreiben('plan', { cfg: c, ...r, erledigt: p.erledigt });
    zeigePlan();
  }
}

// ---------- Taschenrechner ----------
// Hilfsseite zum Rechner (typ: rechner im Vault, in bm). Andere Module verlinken sie über D.rechnerLink (bau-app.mjs).
// Tipps, die den Rechner nennen, bekommen einen Link darauf.
const rechnerZiel = () => (D.rechner ? '#rechner' : D.rechnerLink || '');
// Gewählter Rechner (Umschalter oben auf der Hilfe), gilt für alle Module
const RECHNER_WAHL = 'lernen-rechner';
const rechnerWahl = () => { try { return localStorage.getItem(RECHNER_WAHL) || ''; } catch { return ''; } };
const setzeRechnerWahl = id => { try { localStorage.setItem(RECHNER_WAHL, id); } catch { /* ohne Speicher gilt der erste Rechner */ } };
const rechnerSeiten = () => (D.rechner ? [D.rechner, ...(D.rechnerAndere || [])] : []);
const rechnerKurz = id => window.ViaRechner?.MODELLE?.[id]?.kurz || '';
const rechnerTipp = text => {
  if (!rechnerZiel() || !/TI-30X/.test(String(text || ''))) return '';
  // Im Modul mit der Hilfe zählt die Wahl nur, wenn es die Seite gibt; sonst die Wahl aus einem anderen Modul
  const w = rechnerWahl();
  const kurz = (D.rechner ? rechnerSeiten().find(r => r.modell === w)?.kurz : rechnerKurz(w)) || 'TI-30X Pro';
  const cas = /Nspire/.test(kurz) && D.hilfsmittel;
  return `<p class="rechner-link"><a href="${esc(rechnerZiel())}">${ic('calculator')}<span>So geht es auf dem ${esc(kurz)}</span></a></p>`
    + (cas ? `<p class="leise rechner-cas">${{ keine: 'An der Prüfung dieses Moduls ist kein Taschenrechner erlaubt.', 'ohne-cas': 'An der Prüfung dieses Moduls ist ein Rechner ohne CAS verlangt: der TI-Nspire CAS ist dort nicht erlaubt.', 'teils-ohne-cas': 'In einem Teil der Prüfungen dieses Moduls ist ein Rechner ohne CAS verlangt, siehe Abschnitt «Prüfung».' }[D.hilfsmittel] || ''}</p>` : '');
};

function zeigeRechner() {
  const seiten = rechnerSeiten();
  if (!seiten.length) return start();
  const r = seiten.find(x => x.modell === rechnerWahl()) || seiten[0];
  // Jeder Rechner ist eine eigene Ansicht: so entsteht das Modell neu und behält nichts vom anderen
  zeichne(`rechner-${r.modell}`, `<div class="wrap">
<header class="seitenkopf"><p class="leise" style="margin-bottom:6px">Hilfe · für alle Module</p><h1>${esc(r.titel).replace(/TI-30X|TI-Nspire/, '<span class="haft">$&</span>')}</h1></header>
${seiten.length > 1 ? `<div class="rechner-wahl"><div class="chips" id="rechner-wahl" role="group" aria-label="Rechner wählen" data-gleiten>${seiten.map(x => `<button type="button" class="chip" data-rwahl="${esc(x.modell)}" aria-pressed="${x === r}">${ic('calculator')} ${esc(x.kurz)}</button>`).join('')}</div></div>` : ''}
${r.abschnitte.length > 1 ? `<nav class="abschnitte" aria-label="Abschnitte"><div class="chips">${r.abschnitte.map(a => `<a class="chip" href="#rechner" data-anker="${esc(a.id)}">${esc(a.titel)}</a>`).join('')}</div></nav>` : ''}
<figure class="r3d" data-modell="${esc(r.modell || 'ti30x_pro')}"><figcaption>${window.ViaRechner?.MODELLE?.[r.modell]?.rechnet === false
    ? '<b>Der Rechner zum Nachschauen</b> Tasten antippen nennt Haupt- und Zweitfunktion. «In 3D» zeigt ihn als Körper: ziehen dreht, zwei Finger oder nach einem Klick das Mausrad vergrössern. «Am Rechner zeigen» spielt eine Tastenfolge vor, am Schluss steht das Ergebnis im Display.'
    : '<b>Der Rechner zum Mitrechnen</b> Tasten antippen rechnet wie am Gerät, das Display zeigt Eingabe und Ergebnis. «In 3D» zeigt ihn als Körper: ziehen dreht, zwei Finger oder nach einem Klick das Mausrad vergrössern. «Am Rechner zeigen» spielt eine Tastenfolge vor, «Selbst drücken» lässt dich sie üben.'}</figcaption></figure>
<article class="lesen">${r.html}</article>
<nav class="kap-unten" aria-label="Weiter"><a class="knopf zweit" href="#start">${ic('arrow-left')} Start</a>${D.quiz.some(x => x.gp) ? `<a class="knopf" href="#quiz" data-qwahl="${esc(D.quiz.find(x => x.gp).id)}">${ic('timer')} Generalprobe</a>` : ''}</nav>
</div>`);
  // 3D-Rechner (rechner3d.js) und Tastenfolgen erst jetzt verbinden
  if (window.ViaRechner) { window.ViaRechner.init(haupt); setzeMagnet(); }
  // Sprungziele landen unter den festen Leisten (Kopf, Umschalter, auf breiten Bildschirmen die Abschnitte)
  if (seiten.length > 1) document.documentElement.style.scrollPaddingTop = `${leistenHoehe() + 12}px`;
}
const festeLeisten = () => [...document.querySelectorAll('.kopf, .rechner-wahl, .abschnitte')].filter(e => getComputedStyle(e).position === 'sticky');
const leistenHoehe = () => festeLeisten().reduce((h, e) => h + e.getBoundingClientRect().height, 0);

/** Umschalter: anderer Rechner, im selben Abschnitt (gleicher Titel, ohne Zusatz in Klammern) */
function rechnerWechseln(id) {
  const ohneZusatz = t => t.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
  // Abschnitt oben im Bild: die letzte Überschrift über der Unterkante der festen Leisten (Kopf, Umschalter, Abschnitte)
  const leisten = festeLeisten();
  // am Ende der Seite kommt der letzte Abschnitt nicht mehr ganz nach oben: dann zählt die Mitte des Bildes
  const ende = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
  const grenze = ende && scrollY > 0 ? innerHeight / 2 : Math.max(0, ...leisten.map(e => e.getBoundingClientRect().bottom)) + 80;
  const oben = [...haupt.querySelectorAll('article h2')].filter(h => h.getBoundingClientRect().top < grenze).pop();
  const titel = oben ? ohneZusatz(oben.textContent) : '';
  setzeRechnerWahl(id);
  zeigeRechner();
  const ziel = titel && [...haupt.querySelectorAll('article h2')].find(h => ohneZusatz(h.textContent) === titel);
  if (ziel) ziel.scrollIntoView({ block: 'start' });
  haupt.querySelector(`[data-rwahl="${id}"]`)?.focus({ preventScroll: true });
}

// ---------- Lange Seiten in Stücken ----------
// Eine Formel sind rund 40 Elemente, ein langes Kapitel über 80 000: Auf einmal eingesetzt stünde die Seite am Handy
// mehrere Sekunden still. Darum kommt zuerst, was man gleich sieht, und der Rest in ruhigen Momenten, das Nächste zuerst.
// Was über dem Bild dazukommt, gleicht die Seite aus, indem sie um dieselbe Höhe rollt: Nichts verschiebt sich.

const GRENZE = '<!--teil-->'; // Grenze zwischen zwei Stücken (bau.mjs)
let lang = null;            // { ort, quelle, teile, erste: erstes Element jedes Stücks, das dasteht, mitte, halt, liste }
const gemessen = new WeakSet(); // was setzeStueck eingesetzt und schon gemessen hat
let gerollt = -Infinity, finger = -Infinity, nachgerueckt = NaN; // Zeiten: zuletzt von Hand gerollt, Finger liegt auf; Stelle nach dem eigenen Nachrücken

/** Nächstes Stück nach i, das schon dasteht */
const stueckNach = (l, i) => l.erste.find((e, j) => j > i && e) || null;
const stueckEnde = (l, i) => (stueckNach(l, i)?.getBoundingClientRect().top ?? l.ort.getBoundingClientRect().bottom);

function setzeStueck(l, i) {
  const danach = stueckNach(l, i), vorher = danach?.getBoundingClientRect().top;
  // halt: Element und Lage, an der es stehen soll. Der Browser rollt nur um ganze Bildpunkte und rundet manchmal selbst
  // nach; ohne den Vergleich käme mit der Zeit etwas zusammen. Ab 2 px hat sich die Seite aus anderem Grund bewegt.
  const rest = l.halt ? l.halt.e.getBoundingClientRect().top - l.halt.y : 0;
  const daneben = Math.abs(rest) < 2 ? rest : 0;
  let neu;
  if (l.liste) neu = abgleich.knoten(l.teile[i]);
  else {
    const t = document.createElement('template');
    t.innerHTML = l.teile[i];
    neu = [...t.content.childNodes];
  }
  const teil = document.createDocumentFragment();
  teil.append(...neu);
  l.ort.insertBefore(teil, danach);
  const elemente = neu.filter(k => k.nodeType === 1);
  l.erste[i] = elemente[0];
  // Graphen zum Einstellen (graph.js): Schieber und 3D erst jetzt aufbauen
  for (const k of elemente) {
    gemessen.add(k);
    window.ViaGraph?.init(k);
  }
  breites(elemente);
  geloestZeigen(elemente);
  if (vorher < innerHeight * 0.6) {
    const weg = danach.getBoundingClientRect().top - vorher + daneben;
    if (weg) {
      // Fehlt darunter noch etwas, ist die Seite zu kurz zum Nachrücken: der Browser hielte beim Ende an, und die Stelle
      // rutschte nach unten. Bis alles da ist, hält body die nötige Höhe (am Behälter selbst wächst die Seite nicht sicher mit).
      const fehlt = scrollY + weg + innerHeight - document.documentElement.scrollHeight;
      if (fehlt > 0) document.body.style.minHeight = `${document.documentElement.scrollHeight + Math.ceil(fehlt)}px`;
      scrollBy({ top: weg, behavior: 'instant' });
      nachgerueckt = scrollY;
    }
    l.halt = { e: danach, y: vorher - daneben };
  }
  // Was im Bild dazukommt (nach einem Sprung an eine Stelle, die noch fehlte, oder Stücke direkt darüber), tritt auf
  // statt hart dazustehen; was ausserhalb kommt, sieht man nicht kommen
  const imBild = () => elemente.length && elemente[0].getBoundingClientRect().top < innerHeight && elemente.at(-1).getBoundingClientRect().bottom > 0;
  if (bewegung && (l.auftritt || imBild())) {
    for (const e of elemente) { e.classList.add('auftritt'); e.addEventListener('animationend', ev => { if (ev.target === e) e.classList.remove('auftritt'); }); }
  }
}

/** Ab Stück i einsetzen, bis unter der Stelle anderthalb Bildschirme dastehen; reicht der Rest nicht, auch darüber */
function fuelleAb(l, i, stelle) {
  l.mitte = i;
  if (!l.erste[i]) setzeStueck(l, i);
  const bezug = (stelle && document.getElementById(stelle)) || (i ? l.erste[i] : l.ort);
  const oben = () => bezug.getBoundingClientRect().top;
  let ende = i, anfang = i;
  while (ende + 1 < l.teile.length && stueckEnde(l, ende) - oben() < 1.5 * innerHeight) if (!l.erste[++ende]) setzeStueck(l, ende);
  while (anfang > 0 && stueckEnde(l, ende) - oben() < innerHeight && oben() - l.ort.getBoundingClientRect().top < innerHeight) if (!l.erste[--anfang]) setzeStueck(l, anfang);
}

/** Das Stück, das am nächsten beim Bild fehlt */
function fehltNoch(l) {
  for (let d = 0; d < l.teile.length; d++) {
    if (l.erste[l.mitte + d] === null) return l.mitte + d;
    if (l.erste[l.mitte - d] === null) return l.mitte - d;
  }
  return -1;
}
const alleDa = l => !l.erste.includes(null);
/** Rollt gerade jemand, wartet das Nachladen: So bleibt es flüssig, und das Nachrücken bricht keine Bewegung ab */
const amRollen = () => performance.now() - gerollt < 200 || performance.now() - finger < 3000;

const ruheMoment = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 300 }) : f => setTimeout(f, 40);
function ladeWeiter(l) {
  ruheMoment(() => {
    if (lang !== l) return;
    if (!l.ort.isConnected) { lang = null; return; }
    if (amRollen()) { setTimeout(ladeWeiter, 100, l); return; }
    // Mehrere auf einmal, solange es kurz bleibt: Jedes Mal zeichnet der Browser die Seite neu
    const bis = performance.now() + 40;
    for (let i = fehltNoch(l); i >= 0; i = performance.now() < bis ? fehltNoch(l) : -1) setzeStueck(l, i);
    if (alleDa(l)) { l.ort.removeAttribute('data-laedt'); document.body.style.minHeight = ''; }
    else ladeWeiter(l);
  });
}

/**
 * Füllt einen Behälter, der in der Vorlage leer ist, mit einer langen Seite (Stücke durch GRENZE getrennt). ziel: Kennung der
 * Stelle, die gleich dastehen muss. liste: Einzelne Einträge können später wechseln, der Rest bleibt stehen (abgleich.js).
 */
function langeSeite(ort, quelle, ziel, liste = false) {
  if (lang?.ort === ort) {
    if (lang.quelle === quelle) { stelleBereit(ziel); return; }
    if (liste) {
      abgleich.innen(ort, quelle.replaceAll(GRENZE, ''));
      lang = { ort, quelle, teile: [], erste: [], mitte: 0, halt: null, liste };
      ort.removeAttribute('data-laedt');
      return;
    }
    ort.replaceChildren();
  }
  const teile = quelle.split(GRENZE).filter(t => t.trim());
  const l = lang = { ort, quelle, teile, erste: teile.map(() => null), mitte: 0, halt: null, liste };
  if (!teile.length) return;
  ort.setAttribute('data-laedt', '');
  if (!stelleBereit(ziel)) fuelleAb(l, 0);
  ladeWeiter(l);
}

/** Sorgt dafür, dass die Stelle mit dieser Kennung dasteht; true, wenn sie dazu erst eingesetzt wurde */
function stelleBereit(id) {
  const l = lang;
  if (!id || !l?.ort.isConnected) return false;
  const i = l.teile.findIndex(t => t.includes(`id="${id}"`));
  if (i < 0) return false;
  const neu = !l.erste[i];
  l.auftritt = neu;
  fuelleAb(l, i, id);
  l.auftritt = false;
  return neu;
}

addEventListener('scroll', () => {
  if (Math.abs(scrollY - nachgerueckt) < 2) return; // eigenes Nachrücken, auch wenn der Browser danach noch rundet
  nachgerueckt = NaN;
  gerollt = performance.now();
  const l = lang;
  if (!l || alleDa(l) || !l.ort.isConnected) return;
  // Das Laden folgt dem Bild; fehlt das nächste Stück darunter, kommt es, bevor man dort ist
  l.mitte = Math.max(0, l.erste.findLastIndex(e => e && e.getBoundingClientRect().top < innerHeight));
  const i = l.erste.indexOf(null, l.mitte);
  if (i > 0 && stueckEnde(l, i - 1) < 2.5 * innerHeight) setzeStueck(l, i);
}, { passive: true });
for (const art of ['touchstart', 'touchend', 'touchcancel']) addEventListener(art, e => { finger = e.touches.length ? performance.now() : -Infinity; }, { passive: true });
addEventListener('beforeprint', () => { if (lang?.ort.isConnected) lang.erste.forEach((e, i) => { if (!e) setzeStueck(lang, i); }); });

// ---------- Kapitel ----------

// Aufgaben im Text (Auftrag 112): Filter Alles, Theorie, Aufgaben je Modul gespeichert; «Gelöst» je Aufgabe unter
// lernen-<kürzel>-aufgaben { kennung: Zeit }, zählt in Mein Stand und für die Könnenskarte (Stufe 2 der Themen des Abschnitts)
const KFILTER = [['alles', 'Alles'], ['theorie', 'Theorie'], ['aufgaben', 'Aufgaben']];
const kapFilter = () => { const f = S.lesen('kapfilter', 'alles'); return KFILTER.some(([w]) => w === f) ? f : 'alles'; };
const mitAufgaben = () => D.kapitel.some(k => k.abschnitte.some(a => a.aufgaben));
const geloestLesen = () => { const g = S.lesen('aufgaben', {}); return g && typeof g === 'object' && !Array.isArray(g) ? g : {}; };
function kapFilterHtml(k) {
  const n = k.abschnitte.reduce((s, a) => s + (a.aufgaben || 0), 0);
  if (!n) return '';
  const f = kapFilter();
  return `<div class="kap-filter"><div class="chips" role="group" aria-label="Zeigen" data-gleiten>${KFILTER.map(([w, name]) => `<button type="button" class="chip" data-kapfilter="${w}" aria-pressed="${f === w}">${name}${w === 'aufgaben' ? ` <span class="leise">${n}</span>` : ''}</button>`).join('')}</div></div>`;
}
function kapFilterSetzen(f) {
  S.schreiben('kapfilter', f);
  const l = haupt.querySelector('.lesen[data-filter]');
  if (!l) return;
  // Was oben im Bild steht, hält main (data-fliessen) an seinem Platz, der Rest rückt weich nach
  l.dataset.filter = f;
  // Klasse statt nur Attribut: main (data-fliessen) beobachtet class und laesst den Rest weich nachruecken
  l.classList.toggle('nur-theorie', f === 'theorie');
  l.classList.toggle('nur-aufgaben', f === 'aufgaben');
  for (const b of haupt.querySelectorAll('[data-kapfilter]')) b.setAttribute('aria-pressed', String(b.dataset.kapfilter === f));
  // Unten fehlt sonst Inhalt: Im Filter «Aufgaben» sind die Stücke kurz, alle sollen dastehen
  if (f === 'aufgaben' && lang?.ort === l) lang.erste.forEach((e, i) => { if (!e) setzeStueck(lang, i); });
}
/** Gelöste Aufgaben in einem eben eingesetzten Stück markieren */
function geloestZeigen(knoten) {
  const g = geloestLesen();
  for (const n of knoten) {
    if (n.nodeType !== 1) continue;
    for (const a of n.matches('[data-aufgabe]') ? [n] : n.querySelectorAll('[data-aufgabe]')) aufgabeMarkieren(a, !!g[a.dataset.aufgabe]);
  }
}
function aufgabeMarkieren(a, ja) {
  a.classList.toggle('geloest', ja);
  const m = a.querySelector('.geloest-marke');
  if (m) m.hidden = !ja;
  const k = a.querySelector('[data-geloest]');
  if (k) k.setAttribute('aria-pressed', String(ja));
}
function geloestUmschalten(id, knopf) {
  const g = geloestLesen(), ja = !g[id];
  if (ja) g[id] = Date.now(); else delete g[id];
  S.schreiben('aufgaben', g);
  const a = knopf.closest('[data-aufgabe]');
  if (!a) return;
  aufgabeMarkieren(a, ja);
  if (!ja) return;
  // Für die Könnenskarte: die Themen des Abschnitts, in dem die Aufgabe steht
  const k = D.kapitel.find(x => x.abschnitte.some(y => y.id === a.dataset.abschnitt));
  const th = k?.abschnitte.find(y => y.id === a.dataset.abschnitt)?.th || [];
  koennenBuchen({ art: 'aufgabe', th });
}

function zeigeKapitel(nr) {
  const k = D.kapitel.find(x => x.nr === nr);
  if (!k) return start();
  koennenBuchen({ art: 'theorie', th: themen().filter(x => x.kapitel === nr).map(x => x.id) });
  const i = D.kapitel.indexOf(k);
  const vor = D.kapitel[i - 1], nach = D.kapitel[i + 1];
  const kk = D.karten.filter(x => x.kapitel === nr).length;
  zeichne(`kapitel-${nr}`, `<div class="wrap">
<header class="seitenkopf zeitung">${dachzeile([modulKurz(), `Kapitel ${nr}`], k.nStoff ? `${k.nStoff} ${k.nStoff === 1 ? 'Abschnitt' : 'Abschnitte'}` : '')}<h1>${esc(k.titel)}</h1>${standZeile([k.datum && `Stand ${stand(k.datum)}`, k.stand, k.plan?.woche && `Woche ${k.plan.woche}`, k.plan && PLAN_ART[k.plan.art](k.plan.pruefung)])}</header>
${k.abschnitte.length > 1 ? `<nav class="abschnitte" aria-label="Abschnitte"><div class="chips">${k.abschnitte.map(a => `<a class="chip" href="#kapitel-${nr}" data-anker="${esc(a.id)}">${esc(a.titel)}${a.aufgaben ? ` <span class="chip-zahl" title="${a.aufgaben} ${a.aufgaben === 1 ? 'Aufgabe' : 'Aufgaben'}">${ic('pencil')}${a.aufgaben}<span class="sr-only"> ${a.aufgaben === 1 ? 'Aufgabe' : 'Aufgaben'}</span></span>` : ''}</a>`).join('')}</div></nav>` : ''}
${kapFilterHtml(k)}
<article class="lesen${k.abschnitte.some(a => a.aufgaben) && kapFilter() !== 'alles' ? ` nur-${kapFilter()}` : ''}"${k.abschnitte.some(a => a.aufgaben) ? ` data-filter="${kapFilter()}"` : ''}></article>
${kapitelPdfVon(nr) ? `<div class="knopfreihe kap-pdf">${pdfKnopf(kapitelPdfVon(nr).ohne, `${D.modul.kuerzel}_kapitel_${nr}.pdf`, 'Kapitel als PDF')}${pdfKnopf(kapitelPdfVon(nr).mit, `${D.modul.kuerzel}_kapitel_${nr}_mit_loesungen.pdf`, 'Mit Lösungen am Ende')}</div>` : ''}
${zusammenhaengeHtml(nr)}
<nav class="kap-unten" aria-label="Weiter">${vor ? `<a class="knopf zweit" href="#kapitel-${vor.nr}">${ic('arrow-left')} Kapitel ${vor.nr}</a>` : ''}${kk ? `<a class="knopf" href="#karten">${ic('layers')} ${kk} Karten</a>` : ''}${nach ? `<a class="knopf zweit" href="#kapitel-${nach.nr}">Kapitel ${nach.nr} ${ic('arrow-right')}</a>` : ''}</nav>
</div>`);
  // Kapitel ohne Inhalt (Notiz noch leer): ein Satz und der Weg zur Übersicht statt einer leeren Fläche (Auftrag 82)
  const leer = !k.html.replace(/<[^>]*>/g, '').trim();
  langeSeite(haupt.querySelector('.lesen'), leer ? `<p>Zu diesem Kapitel gibt es noch keinen Text.</p><p><a class="knopf zweit" href="#start">${ic('arrow-left')} Zur Übersicht</a></p>` : FO ? FO.imKapitel(k) : k.html, anker);
}

// Breite Formeln, Tabellen und Diagramme scrollen seitlich: nur dann bekommen sie den Fokus der Tastatur
let messBreite = document.documentElement.clientWidth;
/**
 * Tabelle mit Text in mehreren Spalten, die am Handy nicht oder nur gequetscht passt: Jede Zeile steht als Block, vor jedem Wert der Titel
 * seiner Spalte (app.css, .gestapelt). Zahlentabellen bleiben nebeneinander und scrollen seitlich, dort zählt der Vergleich.
 */
function stapeln(tabelle) {
  const kopf = [...(tabelle.tHead?.rows[0]?.cells || [])];
  const zeilen = [...tabelle.tBodies].flatMap(b => [...b.rows]).filter(z => z.cells.length === kopf.length);
  if (!tabelle.querySelector('.tk')) {
    const worte = zelle => {
      const z = zelle.cloneNode(true);
      for (const f of z.querySelectorAll('.katex')) f.remove();
      return z.textContent.trim().length;
    };
    if (kopf.length < 3 || !zeilen.some(z => [...z.cells].slice(1).some(c => worte(c) > 20))) return;
    for (const z of zeilen) {
      [...z.cells].forEach((c, i) => {
        if (!i || !c.textContent.trim() || !kopf[i].textContent.trim()) return;
        const titel = document.createElement('span');
        titel.className = 'tk';
        titel.append(...[...kopf[i].childNodes].map(k => k.cloneNode(true)));
        gemessen.add(titel);
        c.prepend(titel);
      });
    }
  }
  tabelle.classList.add('gestapelt');
}
function breites(orte = [haupt]) {
  const alle = wahl => orte.flatMap(o => [...(o.matches(wahl) ? [o] : []), ...o.querySelectorAll(wahl)]);
  // Nicht innerWidth: Am Handy wächst es mit, sobald etwas übersteht
  const breite = document.documentElement.clientWidth;
  // Handy gedreht oder Fenster verändert: Formeln, die vorher zu breit waren, dürfen wieder in den Text zurück
  if (breite !== messBreite) {
    messBreite = breite;
    for (const e of haupt.querySelectorAll('.fi.fb')) {
      e.classList.remove('fb');
      for (const a of ['tabindex', 'role', 'aria-label']) e.removeAttribute(a);
    }
    for (const e of haupt.querySelectorAll('.gestapelt')) e.classList.remove('gestapelt');
  }
  if (breite < 560) {
    for (const t of alle('.scroll > table:not(.gestapelt)')) {
      const platz = t.parentElement.clientWidth; // null in einem geschlossenen Aufklapper
      // Zu breit, oder so eng, dass eine Zelle mehr als sechs Zeilen braucht
      if (platz && (t.offsetWidth > platz + 1 || [...t.rows].some(z => z.offsetHeight > 170))) stapeln(t);
    }
  }
  // Eine einzelne Formel im Text ohne Stelle zum Umbrechen (grosse Wurzel, Matrix): eigene Zeile, die seitlich scrollt
  if (document.documentElement.scrollWidth > breite) {
    for (const e of alle('.fi:not(.fb)')) {
      const rand = e.parentElement.getBoundingClientRect().right + 1;
      if ([...e.querySelectorAll('.katex-base')].some(x => x.getBoundingClientRect().right > rand)) e.classList.add('fb');
    }
  }
  // Diagramme: Passt das breite auch verkleinert nicht (höchstens auf 70 %), steht dort das hochkant gezeichnete
  for (const d of alle('.diagramm')) {
    const platz = d.clientWidth - 24;
    if (platz <= 0) continue; // in einem geschlossenen Aufklapper
    const bildBreite = k => Math.ceil(+(k?.querySelector('svg')?.getAttribute('width') || 0));
    const normal = bildBreite(d.querySelector('.dia-normal') || d), schmal = bildBreite(d.querySelector('.dia-schmal'));
    const hoch = schmal > 0 && normal * 0.7 > platz;
    const b = hoch ? schmal : normal;
    d.classList.toggle('schmal', hoch);
    d.classList.toggle('passt', b > platz && b * 0.7 <= platz);
  }
  for (const e of alle('.fb, .scroll, .f-formeln dd, .f-fehler')) {
    const rollt = e.scrollWidth > e.clientWidth + 1 && !e.closest('button, a');
    if (rollt === e.hasAttribute('tabindex')) continue;
    if (!rollt) { for (const a of ['tabindex', 'role', 'aria-label']) e.removeAttribute(a); continue; }
    e.tabIndex = 0;
    if (e.matches('dd')) continue;
    e.setAttribute('role', 'group');
    e.setAttribute('aria-label', e.matches('.diagramm') ? 'Breites Diagramm' : e.querySelector('table') ? 'Breite Tabelle' : 'Breite Formel');
  }
}
let breitesTakt = 0, breitesOrte = new Set();
const breitesBald = ort => {
  breitesOrte.add(ort);
  if (!breitesTakt) {
    breitesTakt = requestAnimationFrame(() => {
      const orte = breitesOrte.has(haupt) ? [haupt] : [...breitesOrte].filter(o => o.isConnected);
      breitesTakt = 0;
      breitesOrte = new Set();
      breites(orte);
    });
  }
};
new MutationObserver(liste => {
  for (const m of liste) for (const k of m.addedNodes) if (k.nodeType === 1 && !gemessen.delete(k)) breitesBald(k);
}).observe(haupt, { childList: true, subtree: true });
addEventListener('resize', () => breitesBald(haupt));
// Die Formelschriften lädt der Browser erst, wenn die erste Formel dasteht, vorher misst er eine Ersatzschrift. Darum die
// zwei wichtigsten gleich beim Start holen und nach jeder neuen Schrift alles neu messen
for (const schrift of ['1em KaTeX_Main', 'italic 1em KaTeX_Math']) document.fonts?.load(schrift).catch(() => {});
document.fonts?.addEventListener('loadingdone', () => {
  messBreite = 0;
  breitesBald(haupt);
});
haupt.addEventListener('toggle', e => breitesBald(e.target), true);

// ---------- Navigation und Eingaben ----------

const TABS = ['start', 'trainer', 'karten', 'quiz', 'formeln', 'fallen'];
function route() {
  let h = location.hash.slice(1) || 'start';
  document.documentElement.style.scrollPaddingTop = '';
  terminForm = false;
  // Kapitel, auch mit Abschnitt («#kapitel-3/a-laplace», so verlinken andere Module einen Abschnitt)
  const m = h.match(/^kapitel-(\d+)(?:\/(a-[a-z0-9-]+))?$/);
  if (m?.[2]) { anker = m[2]; markieren = true; }
  // Ziel der Suche in der Übersicht: Thema in «Nach Thema lernen», Formel in der Formelsammlung, Abschnitt der Rechnerhilfe
  const folie = h.match(/^folien(?:\/(.*))?$/);
  const drill = h.match(/^drill(?:\/(.*))?$/);
  // Rechner mit Modell: «#rechner/ti_nspire_cas/a-pruefung» wählt den Rechner und springt in den Abschnitt
  const z = h.match(/^(themen|formeln|rechner)\/(?:([a-z0-9_]+)\/)?([a-z0-9_-]+)$/);
  if (z) {
    let modell;
    [, h, modell, anker] = z;
    if (modell && h === 'rechner') setzeRechnerWahl(modell);
    markieren = true;
    if (h === 'themen') { themenSuche = ''; themenFilter = 'alle'; }
    if (h === 'formeln') zielFormel = anker;
  }
  stopUhr();
  stopTUhr();
  stopMUhr();
  if (h !== 'trainer') uhrHalten();
  druckRand(false);
  if (!folie) FO?.verlasse();
  DR?.verlasse();
  try {
    if (folie && FO) FO.zeige(folie[1] || '').catch(e => { console.error(e); zeichne('fehler', `<div class="wrap laden">Die Folien haben einen Fehler: ${esc(e.message)}</div>`); });
    else if (m) zeigeKapitel(+m[1]);
    else if (drill) zeigeDrill(drill[1] || '');
    else ({ trainer: zeigeTrainer, karten: zeigeKarten, quiz: zeigeQuiz, formeln: zeigeFormeln, abfragen: zeigeAbfragen, fallen: zeigeFallen, rechner: zeigeRechner, plan: zeigePlan, einstufung: zeigeEinstufung, stand: zeigeStand, themen: zeigeNachThema }[h] || start)();
  } catch (e) {
    console.error(e);
    zeichne('fehler', `<div class="wrap laden">Diese Ansicht hat einen Fehler: ${esc(e.message)}</div>`);
  }
  const tab = m ? 'start' : h === 'abfragen' ? 'formeln' : drill ? 'trainer' : TABS.includes(h) ? h : 'start';
  for (const a of document.querySelectorAll('[data-tab]')) {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (folie && FO) anker = null; // rollt selbst zur Folie
  else if (anker) {
    const el = document.getElementById(anker);
    aufklappen(el);
    el?.scrollIntoView();
    if (el && markieren) {
      el.classList.add('ziel-markiert');
      setTimeout(() => el.classList.remove('ziel-markiert'), 2600);
    }
    anker = null;
  } else scrollTo(0, 0);
  markieren = false;
  zielFormel = null;
}

document.addEventListener('click', e => {
  const t = e.target.closest('a, button, #karte');
  if (!t) return;
  const d = t.dataset;
  if (d.lernstand) { lernstandKnopf(d.lernstand); return; }
  if ('standKopieren' in d) { standKopieren(); return; }
  if (d.geloest) { geloestUmschalten(d.geloest, t); return; }
  if (d.kapfilter) { kapFilterSetzen(d.kapfilter); return; }
  if ('aufgabenZurueck' in d) {
    // Zweimal tippen: erst fragt der Knopf nach, dann ist «Gelöst» bei allen Aufgaben des Moduls weg
    if (t.dataset.sicher !== 'ja') { t.dataset.sicher = 'ja'; t.textContent = 'Wirklich zurücksetzen?'; return; }
    S.entfernen('aufgaben');
    const y = scrollY; zeigeStand(); scrollTo(0, y);
    document.getElementById('st-erledigt')?.focus?.({ preventScroll: true });
    return;
  }
  if ('lernsitzung' in d) { lernsitzungStarten(); return; }
  if ('einstreuen' in d) { S.schreiben('einstreuen', !einstreuenAn()); const y = scrollY; zeigeStand(); scrollTo(0, y); document.querySelector('[data-einstreuen]')?.focus({ preventScroll: true }); return; }
  if (d.ziel) { S.schreiben('zielstufe', +d.ziel); const y = scrollY; zeigeStand(); scrollTo(0, y); document.querySelector(`[data-ziel="${d.ziel}"]`)?.focus({ preventScroll: true }); return; }
  if (d.rwahl) { rechnerWechseln(d.rwahl); return; }
  if (d.tkapitel) {
    // Vom Kapitel in den Trainer: seine Themen sind gewählt, der Trainer zeigt seinen Start (der Link führt auf #trainer)
    tp.wahl = trainerIm(+d.tkapitel).filter(imThema).map(x => x.id);
    speichereTrainer();
    if (tz) Object.assign(tz, { modus: 'normal', queue: [], ansicht: 'start' });
    return;
  }
  if (d.kkapitel) { neuerDurchgang(`kapitel:${d.kkapitel}`); return; }
  if (t.matches('a[data-anker]')) {
    if (t.getAttribute('href') === (location.hash || '#start')) {
      e.preventDefault();
      const neu = stelleBereit(d.anker); // eben erst eingesetzt: gleich dort, darüber fehlt noch etwas
      const ziel = document.getElementById(d.anker);
      aufklappen(ziel);
      ziel?.scrollIntoView({ behavior: bewegung && !neu ? 'smooth' : 'auto' });
    } else anker = d.anker;
    return;
  }
  if (t.id === 'karte') { aufdecken(); return; }
  if ('merken' in d) { merkenKlick(t); return; }
  if (d.termin) { terminKlick(d.termin, d.ort); return; }
  if (d.plos) {
    // Lernplan: «Üben» startet den Trainer mit diesem Thema in dieser Stufe (der Link führt auf #trainer)
    const [tid, stufe] = d.plos.split('|');
    tp.wahl = [tid]; tp.stufe = +stufe; speichereTrainer();
    Object.assign(tz, { modus: 'normal', queue: [], ansicht: 'start', gleichLos: true });
    return;
  }
  if (d.ekap) {
    const k = +d.ekap, alle = planKapitel();
    einstKap = new Set(einstKap || alle);
    if (einstKap.has(k)) einstKap.delete(k); else einstKap.add(k);
    zeigeEinstufung();
    document.querySelector(`[data-ekap="${k}"]`)?.focus({ preventScroll: true });
    return;
  }
  if ('estart' in d) {
    const wahlK = einstKap || new Set(planKapitel());
    Object.assign(tz, { modus: 'einstufung', test: VP().testNeu(D.trainer.themen.filter(t => wahlK.has(t.kap))), queue: [], ansicht: 'start', gleichLos: true });
    location.hash = '#trainer';
    return;
  }
  if (d.plan) { planKlick(d.plan); return; }
  if (d.tfilter) {
    themenFilter = d.tfilter;
    themenTreffer();
    document.querySelector(`[data-tfilter="${d.tfilter}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (T_TASTEN.some(k => k in d)) {
    try { trainerKlick(d); } catch (err) { console.error(err); zeichne('fehler', `<div class="wrap laden">Der Trainer hat einen Fehler: ${esc(err.message)}</div>`); }
    return;
  }
  if (d.mthema) { themaKlick(d.mthema); return; }
  if ('nurkern' in d) { nurKernKlick(); return; }
  if ('heute' in d) { e.preventDefault(); heuteStarten(d.heute); return; }
  if (d.dauer) {
    S.schreiben('dauer', +d.dauer);
    setzeEntwurf(null);
    zeigeQuiz();
    document.querySelector(`[data-dauer="${d.dauer}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.mdauer) { S.schreiben('mdauer', +d.mdauer); zeigeMuendlich(); document.querySelector(`[data-mdauer="${d.mdauer}"]`)?.focus({ preventScroll: true }); return; }
  if ('mlos' in d) { muendlichLos(); return; }
  if (d.m) { muendlichKlick(d.m); return; }
  if (d.papier) { papierDrucken(d.pid, d.papier); return; }
  if ('neuziehen' in d) { setzeEntwurf(pruefungZiehen(dauerWahl())); zeigeQuiz(); document.querySelector('[data-neuziehen]')?.focus({ preventScroll: true }); window.ViaBewegung?.ansage('Neue Fragen gezogen'); return; }
  if ('eigen' in d) { if (entwurf?.refs.length) starteQuiz('eigen', 'pruefung', null, { art: 'eigen', ...entwurf }); return; }
  if (d.qwahl) {
    // Link oder Knopf mit Quizwahl; ein Link auf #quiz von #quiz aus löst kein hashchange aus
    qwahl = d.qwahl;
    S.schreiben('qwahl', qwahl);
    if (t.tagName === 'BUTTON' || location.hash === '#quiz') { e.preventDefault(); zeigeQuiz(); }
    return;
  }
  if (d.filter) { const art = stapelArt(); neuerDurchgang(d.filter, art); zeigeStapel(art); if (bewegung) document.getElementById('karte')?.classList.add('auftritt'); return; }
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
  }
});

// Halten zum Bestätigen (bewegung.js): Fortschritt im Trainer löschen, Quiz abbrechen, Lernplan löschen
document.addEventListener('bestaetigt', e => {
  if (e.target.matches('[data-treset]') && tp) {
    const alt = { tp, heute: tz.heute, queue: tz.queue };
    tp = trainerLeer();
    tz.heute = { sauber: 0, tipp: 0, falsch: 0 };
    tz.queue = [];
    speichereTrainer();
    trainerStart();
    meldeRueckgaengig('Fortschritt im Trainer gelöscht', () => {
      ({ tp } = alt); tz.heute = alt.heute; tz.queue = alt.queue;
      speichereTrainer();
      trainerStart();
    });
    document.querySelector('[data-treset]')?.focus({ preventScroll: true });
  } else if (e.target.matches('[data-qabbruch]') && qlauf) {
    stopUhr();
    qlauf = null;
    speichereLauf();
    zeigeQuiz();
    scrollTo(0, 0);
  } else if (e.target.matches('[data-planweg]')) {
    const alt = S.lesen('plan', null);
    S.entfernen('plan');
    zeigePlan();
    scrollTo(0, 0);
    meldeRueckgaengig('Lernplan gelöscht', () => { if (alt) S.schreiben('plan', alt); zeigePlan(); });
  }
});

// Nach dem Löschen eine Meldung am Rand mit «Rückgängig», 8 Sekunden lang (wer zweimal drückt statt hält, kann so zurück)
let meldungUhr = 0;
function meldeRueckgaengig(text, zurueck) {
  document.querySelector('.toast-ort')?.remove();
  clearTimeout(meldungUhr);
  const ort = document.createElement('div');
  ort.className = 'toast-ort';
  ort.innerHTML = '<p class="toast" role="status"><span></span><button type="button">Rückgängig</button></p>';
  ort.querySelector('span').textContent = text;
  ort.querySelector('button').addEventListener('click', () => { ort.remove(); zurueck(); window.ViaBewegung?.ansage('Wiederhergestellt'); });
  document.body.append(ort);
  meldungUhr = setTimeout(() => ort.remove(), 8000);
}

// Prüfung eintragen, ändern, austragen. Das Formular steht in der Liste «Die Prüfung», auch wenn es im Kopf geöffnet
// wird; nach «Abbrechen» kommt der Fokus dorthin zurück, wo es geöffnet wurde.
const TERMIN_KNOPF = { held: '.held [data-termin="aendern"]', liste: '.termin [data-termin="aendern"]' };
function terminNeu(fokus) {
  start();
  zeigeCountdown();
  const y = scrollY;
  document.querySelector(fokus)?.focus({ preventScroll: true });
  if (scrollY !== y) scrollTo({ top: y, behavior: 'instant' }); // Chrome rollt zu einem Datumsfeld trotz preventScroll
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
  if (e.target.matches('[data-form="plan"]')) {
    e.preventDefault();
    const c = planVorschau(e.target);
    if (c) { planSpeichern(c); zeigePlan(); scrollTo(0, 0); }
    return;
  }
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

document.addEventListener('input', e => {
  if (e.target.id === 'themen-suche') { themenSuche = e.target.value; themenTreffer(); return; }
  const f = e.target.closest?.('[data-form="plan"]');
  if (f) planVorschau(f);
});
document.addEventListener('change', e => {
  const id = e.target.dataset?.pa;
  if (!id) return;
  const p = planLesen();
  if (!p) return;
  if (e.target.checked) p.erledigt[id] = true; else delete p.erledigt[id];
  S.schreiben('plan', p);
  e.target.closest('li')?.classList.toggle('fertig', e.target.checked);
  document.getElementById('plan-fertig').textContent = Object.keys(p.erledigt).length;
});

document.addEventListener('toggle', e => { if (e.target.id === 'erklaert' && tz) tz.karteOffen = e.target.open; }, true);

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const imKnopf = e.target.closest?.('button, a, input, summary');
  const h = location.hash.slice(1);
  const art = h === 'karten' ? 'karten' : h === 'abfragen' ? 'formeln' : null;
  const l = art && laufVon(art);
  if (l) {
    // Pfeile auf der Karte selbst: bewegung.js lässt sie wegfliegen und meldet dann «gewischt»
    const pfeilFrei = !(window.ViaBewegung && e.target.matches?.('[data-wischen]'));
    if ((e.key === ' ' || e.key === 'Enter') && !imKnopf && !l.offen) { e.preventDefault(); aufdecken(art); }
    else if (l.offen && (e.key === '1' || (e.key === 'ArrowLeft' && pfeilFrei))) bewerte('nochmal', art);
    else if (l.offen && e.key === '2') bewerte('unsicher', art);
    else if (l.offen && (e.key === '3' || (e.key === 'ArrowRight' && pfeilFrei))) bewerte('gewusst', art);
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

// ---------- Lernstand sichern und laden (Auftrag 63) ----------
// Alles unter «lernen-<kürzel>-…» als eine Datei. Laden ersetzt den Stand dieses Moduls; der vorherige bleibt bis zum
// Schliessen des Tabs zurückholbar. Nach dem Laden zeichnet die Seite neu, ein älterer Stand zieht dabei um
// (kennungenUmziehen).
const LS_MELDUNG = 'lernen-lernstand-meldung', LS_VORHER = () => S.schluessel('lernstand-vorher');
let lsHinweis = null; // Meldung ohne Neuladen (gesichert, falsche Datei); bleibt, wenn die Seite neu zeichnet
function lernstandLesen() {
  const vor = S.schluessel(''), daten = {};
  for (let i = 0; i < localStorage.length; i++) {
    const n = localStorage.key(i);
    if (!n?.startsWith(vor)) continue;
    try { daten[n.slice(vor.length)] = JSON.parse(localStorage.getItem(n)); } catch { /* kaputter Eintrag bleibt draussen */ }
  }
  return daten;
}
function lernstandSchreiben(daten) {
  const vor = S.schluessel('');
  for (const n of Object.keys(lernstandLesen())) localStorage.removeItem(vor + n);
  for (const [n, v] of Object.entries(daten)) localStorage.setItem(vor + n, JSON.stringify(v));
}
function lernstandInhalt(daten) {
  const n = (x, eins, mehr) => (x ? `${x} ${x === 1 ? eins : mehr}` : '');
  const teile = [
    n(Object.keys(daten.boxen || {}).length, 'Karte oder Formel mit Stand', 'Karten und Formeln mit Stand'),
    n(Object.values(daten.ergebnisse || {}).flat().length, 'Ergebnis', 'Ergebnisse'),
    n((daten.fehler || []).length, 'Fehler zum Wiederholen', 'Fehler zum Wiederholen'),
    n((daten.gemerkt || []).length, 'Herz', 'Herzen'),
    Array.isArray(daten.themen) && 'deine Themenwahl', daten.plan && 'der Lernplan', daten.pruefung && 'der Prüfungstermin',
  ].filter(Boolean);
  return teile.length ? teile.join(', ') : 'noch nichts gelernt';
}
function lernstandKlappe(rund) {
  let meldung = null;
  try { meldung = JSON.parse(sessionStorage.getItem(LS_MELDUNG) || 'null'); } catch { /* ohne Speicher keine Meldung */ }
  if (meldung?.modul !== D.modul.kuerzel) meldung = null;
  if (lsHinweis) meldung = lsHinweis;
  const zurueck = meldung?.vorher ? ' <button class="textknopf" type="button" data-lernstand="zurueck">Vorherigen Stand zurückholen</button>' : '';
  return klappe('lernstand', klappeKopf(rund('download'), 'Lernstand sichern und laden', 'Als Datei, etwa für ein anderes Gerät'), `
  <p class="leise">Die Datei enthält alles, was du in diesem Modul gelernt und eingestellt hast: Stand der Karten, Ergebnisse, Fehler, Herzen, Themen und Plan. «Laden» ersetzt den Stand in diesem Browser.</p>
  <div class="knopfreihe"><button class="knopf zweit" type="button" data-lernstand="sichern">${ic('download')} Lernstand sichern</button><button class="knopf zweit" type="button" data-lernstand="laden">${ic('file-up')} Lernstand laden</button></div>
  <input type="file" accept=".json,application/json" id="lernstand-datei" hidden>
  <p class="lernstand-meldung${meldung?.fehler ? ' fehler' : ''}" role="status" aria-live="polite">${meldung ? esc(meldung.text) + zurueck : ''}</p>`, ` id="lernstand"${meldung ? ' open' : ''}`);
}
function lernstandMelden(text, mehr = {}) {
  try { sessionStorage.setItem(LS_MELDUNG, JSON.stringify({ modul: D.modul.kuerzel, text, ...mehr })); } catch { /* ohne Speicher */ }
}
function lernstandKnopf(was) {
  if (was === 'sichern') {
    const daten = lernstandLesen();
    delete daten['lernstand-vorher'];
    const datei = { art: 'lernstand', modul: D.modul.kuerzel, gesichert: new Date().toISOString(), daten };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(datei, null, 1)], { type: 'application/json' }));
    a.download = `lernstand-${D.modul.kuerzel}-${isoHeute()}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    lsHinweis = { text: `Gesichert: ${lernstandInhalt(daten)}.` };
    const ort = document.querySelector('.lernstand-meldung');
    if (ort) { ort.classList.remove('fehler'); ort.textContent = lsHinweis.text; }
  } else if (was === 'laden') document.getElementById('lernstand-datei')?.click();
  else if (was === 'zurueck') {
    let vorher = null;
    try { vorher = JSON.parse(sessionStorage.getItem(LS_VORHER()) || 'null'); } catch { /* nichts */ }
    if (!vorher) return;
    lernstandSchreiben(vorher);
    try { sessionStorage.removeItem(LS_VORHER()); } catch { /* nichts */ }
    lernstandMelden(`Der vorherige Stand ist zurück: ${lernstandInhalt(vorher)}.`);
    location.reload();
  }
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'lernstand-datei' || !e.target.files?.[0]) return;
  const ort = document.querySelector('.lernstand-meldung');
  const fehlt = text => { lsHinweis = { text, fehler: true }; ort.classList.add('fehler'); ort.textContent = text; e.target.value = ''; };
  let datei;
  try { datei = JSON.parse(await e.target.files[0].text()); } catch { fehlt('Diese Datei lässt sich nicht lesen. Lade eine Datei, die «Lernstand sichern» erstellt hat.'); return; }
  if (datei?.art !== 'lernstand' || !datei.daten || typeof datei.daten !== 'object' || Array.isArray(datei.daten)) {
    fehlt('Das ist keine Sicherung eines Lernstands. Lade eine Datei, die «Lernstand sichern» erstellt hat.'); return;
  }
  if (datei.modul !== D.modul.kuerzel) {
    fehlt(`Diese Datei gehört zum Modul ${String(datei.modul).toUpperCase()}, nicht zu ${D.modul.kuerzel.toUpperCase()}. Öffne dort «Lernstand laden».`); return;
  }
  const daten = Object.fromEntries(Object.entries(datei.daten).filter(([n]) => /^[a-z0-9-]+$/.test(n) && n !== 'lernstand-vorher'));
  const vorher = lernstandLesen();
  delete vorher['lernstand-vorher'];
  try { sessionStorage.setItem(LS_VORHER(), JSON.stringify(vorher)); } catch { /* ohne Rückweg */ }
  lernstandSchreiben(daten);
  const wann = Date.parse(datei.gesichert);
  lernstandMelden(`Geladen${wann ? ` (gesichert am ${new Date(wann).toLocaleDateString('de-CH')})` : ''}: ${lernstandInhalt(daten)}.`, { vorher: true });
  location.reload();
});

function laden(warm) {
  const fertig = daten => {
    D = daten;
    formelnIndex();
    kennungenUmziehen();
    wahlLesen();
    boxen = S.lesen('boxen', {});
    fehler = S.lesen('fehler', []);
    gemerkt = new Set(S.lesen('gemerkt', []));
    ergebnisse = S.lesen('ergebnisse', {});
    qlauf = warm.qlauf ?? S.lesen('quizlauf', null);
    eigenQ = qlauf?.eigen ? eigenBauen(qlauf.eigen) : null;
    lauf = warm.lauf ?? null;
    if (qlauf && !quizVon(qlauf.id)) qlauf = null;
    if (lauf && lauf.reihe.some(id => !karte(id))) lauf = null;
    flauf = warm.flauf ?? null;
    if (flauf && flauf.reihe.some(id => !formelVon(id))) flauf = null;
    entwurf = S.lesen('entwurf', null);
    if (entwurf && (!Array.isArray(entwurf.refs) || entwurf.refs.some(([q, n]) => !quizFrage(q, n)))) setzeEntwurf(null);
    qwahl = S.lesen('qwahl', null);
    if (qwahl !== 'eigen' && !(qwahl === 'muendlich' && D.muendlich) && !quizVon(qwahl)) qwahl = D.quiz[0]?.id ?? (D.muendlich ? 'muendlich' : null);
    mlauf = warm.mlauf ?? S.lesen('mlauf', null);
    if (mlauf && (!window.ViaMuendlich || !Array.isArray(mlauf.reihe) || mlauf.reihe.some(id => !mFrage(id)))) mlauf = null;
    tp = Object.assign(trainerLeer(), S.lesen('trainer', null) || {});
    if (D.trainer) tp.wahl = tp.wahl.filter(id => themaVon(id));
    // Gespeichert von früher: Meine Themen gewählt, im Trainer aber keines davon
    if (wahl && D.trainer && !tp.wahl.some(id => imThema(themaVon(id)))) trainerWahlFolgt();
    planNachholen();
    FO = window.ViaFolien?.ansicht({ D: () => D, S, zeichne, esc, ic, haupt, gemerkt: () => gemerkt, bewegung }) || null;
    tz = warm.tz ?? sitzungLeer();
    if (!D.trainer || (tz.item && !themaVon(tz.thema))) tz = sitzungLeer();
    for (const a of document.querySelectorAll('[data-tab="trainer"]')) a.hidden = !D.trainer;
    for (const a of document.querySelectorAll('[data-tab="formeln"]')) a.hidden = !D.formeln;
    zeigeCountdown();
    inUebersicht();
    addEventListener('hashchange', route);
    route();
    if (bewegung) haupt.firstElementChild?.classList.add('auftritt');
    const suche = new URLSearchParams(location.search), papier = suche.get('papier');
    if (papier) papierFuerPdf(papier, suche.get('was') === 'aufgaben' ? 'aufgaben' : 'beides');
    else if (suche.get('druck')) kapitelFuerPdf(suche.get('loesungen') === 'ende' ? 'ende' : 'ohne');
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
      const l = haupt.querySelector('.laden-text');
      if (l) l.textContent = `Inhalte werden geladen: ${Math.round(n / 1024)} KB`;
    }
    return JSON.parse(await new Blob(teile).text());
  }).then(fertig, e => {
    zeichne('fehler', `<div class="wrap laden">Die Inhalte liessen sich nicht laden (${esc(e.message)}).</div>`);
  });
}

window.claude?.hot?.snapshot?.(() => ({ qlauf, lauf, flauf, tz, mlauf }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => laden(d || {}));
else laden(window.claude?.hot?.data ?? {});
}
