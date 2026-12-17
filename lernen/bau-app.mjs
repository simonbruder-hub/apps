// Lernportal bauen: Modulwahl und eine Lernseite pro Modul aus dem Vault mit Simons Notizen.
// Aufruf: npm run build (node bau-app.mjs), gesteuert über Umgebungsvariablen:
//   VAULT    Ordner des Repos fhnw-formelsammlungen_overleaf; ohne VAULT entsteht nur die Modulwahl, alle Module
//            stehen auf «bald» (so baut die CI, die den privaten Vault nicht sieht)
//   KATALOG  Modulkatalog, Standard module.json
//   AUSGABE  Zielordner, Standard dist/app
// Die Module stehen im Verzeichnis des Vaults (lernportal.json), module.json ergänzt es (teile.mjs, katalog). Nur Module
// mit zugang «offen» kommen auf die Website. Module mit adresse haben eine eigene App ausserhalb des Lernportals (zum
// Beispiel Spanisch): die Modulwahl verlinkt sie nur.
// Scheitert ein Modul, fehlt nur dieses: GitHub Pages zeigt den Fehler als Anmerkung, die übrigen Seiten erscheinen.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { escH, gemeinsamKopieren, hier, katalog, markeVon, zeichenInline } from './teile.mjs';

const vault = process.env.VAULT ? path.resolve(process.env.VAULT) : '';
const aus = path.resolve(hier, process.env.AUSGABE || 'dist/app');
const github = Boolean(process.env.GITHUB_ACTIONS);
const fehler = [];
const melde = (art, text) => {
  if (art === 'error') fehler.push(text);
  console.log(github ? `::${art}::${text}` : `${art === 'error' ? 'Fehler' : 'Warnung'}: ${text}`);
};

if (vault && !fs.existsSync(path.join(vault, 'notizen'))) throw new Error(`VAULT=${vault}: der Ordner notizen fehlt`);
if (vault && !fs.existsSync(path.join(vault, 'lernportal.json'))) throw new Error(`VAULT=${vault}: lernportal.json fehlt`);
const k = katalog(vault);
for (const h of k.hinweise) melde('warning', h);
fs.rmSync(aus, { recursive: true, force: true });
fs.mkdirSync(aus, { recursive: true });
gemeinsamKopieren(aus);
fs.copyFileSync(path.join(hier, 'seite', 'start.js'), path.join(aus, 'start.js'));

/** Alle Dateien unter einem Ordner, relativ zur Ausgabe und mit «/»; «index.html» heisst wie sein Ordner («rads/») */
function dateienUnter(ordner) {
  const liste = [];
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const voll = path.join(ordner, e.name);
    if (e.isDirectory()) liste.push(...dateienUnter(voll));
    else liste.push(path.relative(aus, voll).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1') || './');
  }
  return liste.sort();
}

// ---------- Module bauen ----------

const module = [];
for (const m of k.module) {
  const eintrag = { ...m, da: false, hinweis: 'Notizen folgen' };
  module.push(eintrag);
  if ((m.zugang || 'offen') !== 'offen') {
    eintrag.hinweis = 'später mit Login';
    continue;
  }
  if (m.adresse) {
    eintrag.extern = true;
    continue;
  }
  const quelle = vault ? path.join(vault, 'notizen', m.kuerzel) : '';
  if (!quelle || !fs.existsSync(path.join(quelle, '00_start.md'))) continue;
  const ziel = path.join(aus, m.kuerzel);
  try {
    const log = execFileSync(process.execPath, [path.join(hier, 'bau.mjs'), quelle, ziel, '--geteilt'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    for (const z of log.trim().split('\n')) {
      if (z.startsWith('Warnung: ')) melde('warning', `${m.kuerzel}: ${z.slice(9)}`);
      else console.log(`${m.kuerzel}: ${z}`);
    }
    const d = JSON.parse(fs.readFileSync(path.join(ziel, 'daten.json'), 'utf8'));
    Object.assign(eintrag, {
      da: true, stand: d.stand || '', pruefung: d.pruefung, kapitel: d.kapitel.length, karten: d.karten.length,
      quiz: d.quiz.filter(q => !q.gp).length, generalproben: d.quiz.filter(q => q.gp).length,
      trainer: d.trainer ? d.trainer.themen.length : 0, dateien: dateienUnter(ziel),
    });
  } catch (e) {
    fs.rmSync(ziel, { recursive: true, force: true });
    eintrag.hinweis = 'gerade nicht verfügbar';
    const grund = String(e.stderr || e.message).trim().split('\n').filter(Boolean).at(-1);
    melde('error', `${m.kuerzel}: Bau fehlgeschlagen, das Modul fehlt auf der Website (${grund})`);
  }
}

// ---------- Modulwahl ----------

const mehr = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const datumCH = iso => iso.split('-').reverse().join('.');
const ohneKw = s => String(s || '').replace(/\s*\(KW \d+\)/, '');

// Für welche Studiengänge (Filter «Mein Studiengang» in start.js); leer heisst für alle
const fuer = m => ` data-studiengaenge="${escH((m.studiengaenge || []).join(' '))}"`;

// Kurzbeschreibung aus lernportal.json (oder module.json), unter dem Namen
const beschreibung = m => (m.text ? `<span class="neben beschreibung">${escH(m.text)}</span>` : '');

function zeile(m) {
  const rund = `<span class="rund kuerzel ${escH(m.gruppe)}">${escH(m.abzeichen)}</span>`;
  if (m.extern) {
    // Eigene App: ohne Netz nicht da, der Service Worker des Lernportals speichert sie nicht (start.js dämpft die Zeile)
    return `<li><a class="zeile" href="${escH(m.adresse)}" data-extern${fuer(m)}>${rund}`
      + `<span class="text"><span class="name">${escH(m.name)}</span>${m.text ? `<span class="neben inhalt">${escH(m.text)}</span>` : ''}`
      + '<span class="neben offline-text" hidden>Ohne Netz nicht verfügbar</span></span>'
      + '<span class="pfeil"><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></span></a></li>';
  }
  if (!m.da) {
    return `<li><div class="zeile aus"${fuer(m)}>${rund}<span class="text"><span class="name">${escH(m.name)}</span>`
      + `${beschreibung(m)}<span class="neben">${escH(m.hinweis)}</span></span><span class="pille">bald</span></div></li>`;
  }
  const p = m.pruefung || {};
  const wann = ohneKw(p.wann);
  const inhalt = [
    m.trainer ? `Trainer mit ${m.trainer} Themen` : '', m.karten ? mehr(m.karten, 'Karte', 'Karten') : '',
    m.quiz ? mehr(m.quiz, 'Quiz', 'Quiz') : '', m.generalproben ? mehr(m.generalproben, 'Generalprobe', 'Generalproben') : '',
  ].filter(Boolean).join(' · ') || mehr(m.kapitel, 'Kapitel', 'Kapitel');
  // start.js setzt Tage und Datum ein, auch ein eigenes Datum aus diesem Browser (lernen-<kuerzel>-pruefung)
  const daten = ` data-kuerzel="${escH(m.kuerzel)}" data-modul="${escH(markeVon(m))}" data-pruefung="${escH(p.titel || 'Prüfung')}"`
    + ` data-datum="${escH(p.datum || '')}" data-wann="${escH(p.datum ? wann : '')}"`;
  const termin = `<span class="neben termin"${p.datum ? '' : ' hidden'}>${escH(p.titel || 'Prüfung')} · <span class="wann">${escH(p.datum ? wann : '')}</span> · <span class="tage"></span></span>`;
  // Offline (start.js): Haken am Kürzel, wenn alle Dateien des Moduls gespeichert sind; ohne Netz sonst gedämpft
  const offline = ` data-dateien="${escH(m.dateien.join(' '))}"`;
  const haken = '<span class="haken" hidden><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span>';
  return `<li><a class="zeile" href="${escH(m.kuerzel)}/"${daten}${offline}${fuer(m)}><span class="rund kuerzel ${escH(m.gruppe)}">${escH(m.abzeichen)}${haken}</span>`
    + `<span class="text"><span class="name">${escH(m.name)}</span>${beschreibung(m)}`
    + `${termin}<span class="neben inhalt">${escH(inhalt)}</span>`
    + '<span class="neben offline-text" hidden>Ohne Netz: noch nicht auf diesem Gerät gespeichert</span>'
    + '<span class="sr-only offline-sr" hidden>, offline gespeichert</span></span>'
    + '<span class="pfeil"><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></span></a></li>';
}

// Stufen (Grundlagen, Vertiefungen, Sprachen) mit ihren Fächern, wie im Vault; leere Fächer und Stufen fehlen. Hat eine
// Stufe nur ein Fach mit gleichem Namen (Sprachen), steht es ohne eigenen Titel.
const modulListe = ms => `<ul class="liste">${ms.map(zeile).join('')}</ul>`;
const teile = k.stufen.map(s => {
  const faecher = k.gruppen.filter(g => g.stufe === s.id)
    .map(g => ({ ...g, module: module.filter(m => m.gruppe === g.id) })).filter(g => g.module.length);
  if (!faecher.length) return '';
  const rumpf = faecher.length === 1 && faecher[0].name === s.name
    ? `<div class="fach">${modulListe(faecher[0].module)}</div>`
    : faecher.map(g => `<section class="fach" aria-labelledby="g-${g.id}"><h3 id="g-${g.id}">${escH(g.name)}</h3>${modulListe(g.module)}</section>`).join('');
  return `<section class="abschnitt stufe" aria-labelledby="s-${s.id}"><h2 id="s-${s.id}">${escH(s.name)}</h2>${rumpf}</section>`;
}).filter(Boolean).join('\n');
// Filter «Mein Studiengang» erst ab zwei Studiengängen; jedes Modul steht trotzdem nur einmal unter seinem Fach
const filter = k.studiengaenge.length < 2 ? '' : '<div class="studiengang"><label for="studiengang">Mein Studiengang</label>'
  + `<select id="studiengang"><option value="">Alle Studiengänge</option>${k.studiengaenge.map(s => `<option value="${escH(s.id)}">${escH(s.name)} (${escH(s.kurz)})</option>`).join('')}</select>`
  + '<p class="keine" id="keine-module" hidden>Für diesen Studiengang gibt es hier noch keine Module.</p></div>\n';
const stand = module.map(m => m.stand || '').sort().at(-1);
fs.writeFileSync(path.join(aus, 'index.html'), fs.readFileSync(path.join(hier, 'seite', 'start.html'), 'utf8')
  .replace('<!--ZEICHEN-->', zeichenInline()).replace('<!--GRUPPEN-->', () => filter + teile)
  .replace('<!--STAND-->', stand ? `Stand der Notizen: ${datumCH(stand)}. ` : ''));

// ---------- Installieren und offline ----------
// Manifest und Icons zum Installieren; der Service Worker bekommt die Liste der Dateien und eine Fassung aus ihrem
// Inhalt: Ändert sich eine Datei, holt er beim nächsten Besuch mit Netz die Modulwahl und die gespeicherten Module neu.
for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) {
  fs.copyFileSync(path.join(hier, 'seite', f), path.join(aus, f));
}
const manifest = {
  name: 'Lernportal', short_name: 'Lernportal',
  description: 'Lernen für die Module der FHNW, nach Fächern: Trainer, Karten, Quiz und Generalprobe pro Modul.',
  lang: 'de-CH', id: './', start_url: './', scope: './', display: 'standalone',
  background_color: '#FBFAF7', theme_color: '#FBFAF7', categories: ['education'],
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
  ],
};
fs.writeFileSync(path.join(aus, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');

const modulDateien = Object.fromEntries(module.filter(m => m.da).map(m => [m.kuerzel, m.dateien]));
const imModul = new Set(Object.values(modulDateien).flat());
// Die PNGs braucht nur das Installieren (mit Netz), sw.js liest der Browser selbst
const grund = dateienUnter(aus).filter(f => !imModul.has(f) && !f.endsWith('.png') && f !== 'sw.js');
const pruef = createHash('sha256');
for (const f of [...grund, ...imModul].sort()) {
  pruef.update(`${f}\n`);
  pruef.update(fs.readFileSync(path.join(aus, f.endsWith('/') || f === './' ? path.join(f, 'index.html') : f)));
}
const liste = { version: pruef.digest('hex').slice(0, 16), grund, module: modulDateien };
const sw = fs.readFileSync(path.join(hier, 'seite', 'sw.js'), 'utf8');
const leer = "const LISTE = { version: '', grund: [], module: {} };";
if (!sw.includes(leer)) throw new Error('seite/sw.js: die Zeile mit LISTE fehlt');
fs.writeFileSync(path.join(aus, 'sw.js'), sw.replace(leer, `const LISTE = ${JSON.stringify(liste)};`));

const gebaut = module.filter(m => m.da).map(m => m.kuerzel);
const extern = module.filter(m => m.extern).map(m => m.kuerzel);
console.log(`Lernportal in ${path.relative(hier, aus) || '.'}: ${gebaut.length ? gebaut.join(', ') : 'nur die Modulwahl'}`
  + `${vault ? '' : ' (ohne VAULT)'}, ${module.length - gebaut.length - extern.length} Module bald`
  + `${extern.length ? `, verlinkt: ${extern.join(', ')}` : ''}`);
if (github && process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Lernportal\n\nGebaut: ${gebaut.join(', ') || 'keine Module'}\n\n`
    + fehler.map(f => `- Fehler: ${f}\n`).join(''));
}
