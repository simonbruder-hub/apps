// ET-App bauen: Modulwahl und eine Lernseite pro Modul aus dem Vault mit Simons Notizen.
// Aufruf: npm run build (node bau-app.mjs), gesteuert über Umgebungsvariablen:
//   VAULT    Ordner des Repos fhnw-formelsammlungen_overleaf; ohne VAULT entsteht nur die Modulwahl, alle Module
//            stehen auf «bald» (so baut die CI, die den privaten Vault nicht sieht)
//   KATALOG  Modulkatalog, Standard module.json
//   AUSGABE  Zielordner, Standard dist/app
// Nur Module aus dem Katalog mit zugang «offen» kommen auf die Website, auch wenn der Vault mehr hat.
// Scheitert ein Modul, fehlt nur dieses: GitHub Pages zeigt den Fehler als Anmerkung, die übrigen Seiten erscheinen.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { escH, gemeinsamKopieren, hier, katalog, zeichenInline } from './teile.mjs';

const k = katalog();
const vault = process.env.VAULT ? path.resolve(process.env.VAULT) : '';
const aus = path.resolve(hier, process.env.AUSGABE || 'dist/app');
const github = Boolean(process.env.GITHUB_ACTIONS);
const fehler = [];
const melde = (art, text) => {
  if (art === 'error') fehler.push(text);
  console.log(github ? `::${art}::${text}` : `${art === 'error' ? 'Fehler' : 'Warnung'}: ${text}`);
};

if (vault && !fs.existsSync(path.join(vault, 'notizen'))) throw new Error(`VAULT=${vault}: der Ordner notizen fehlt`);
fs.rmSync(aus, { recursive: true, force: true });
fs.mkdirSync(aus, { recursive: true });
gemeinsamKopieren(aus);
fs.copyFileSync(path.join(hier, 'seite', 'start.js'), path.join(aus, 'start.js'));

// ---------- Module bauen ----------

const module = [];
for (const m of k.module) {
  const eintrag = { ...m, da: false, hinweis: 'Notizen folgen' };
  module.push(eintrag);
  if ((m.zugang || 'offen') !== 'offen') {
    eintrag.hinweis = 'später mit Login';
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
      quiz: d.quiz.filter(q => q.id !== 'generalprobe').length, generalprobe: d.quiz.some(q => q.id === 'generalprobe'),
      trainer: d.trainer ? d.trainer.themen.length : 0,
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

function zeile(m) {
  const kuerzel = m.kuerzel.toUpperCase();
  const rund = `<span class="rund kuerzel">${escH(kuerzel)}</span>`;
  if (!m.da) {
    return `<li><div class="zeile aus">${rund}<span class="text"><span class="name">${escH(m.name)}</span>`
      + `<span class="neben">${escH(m.hinweis)}</span></span><span class="pille">bald</span></div></li>`;
  }
  const p = m.pruefung || {};
  const wann = ohneKw(p.wann);
  const inhalt = [
    m.trainer ? `Trainer mit ${m.trainer} Themen` : '', m.karten ? mehr(m.karten, 'Karte', 'Karten') : '',
    m.quiz ? mehr(m.quiz, 'Quiz', 'Quiz') : '', m.generalprobe ? 'Generalprobe' : '',
  ].filter(Boolean).join(' · ') || mehr(m.kapitel, 'Kapitel', 'Kapitel');
  // start.js setzt Tage und Datum ein, auch ein eigenes Datum aus diesem Browser (lernen-<kuerzel>-pruefung)
  const daten = ` data-kuerzel="${escH(m.kuerzel)}" data-modul="${escH(kuerzel)}" data-pruefung="${escH(p.titel || 'Prüfung')}"`
    + ` data-datum="${escH(p.datum || '')}" data-wann="${escH(p.datum ? wann : '')}"`;
  const termin = `<span class="neben termin"${p.datum ? '' : ' hidden'}>${escH(p.titel || 'Prüfung')} · <span class="wann">${escH(p.datum ? wann : '')}</span> · <span class="tage"></span></span>`;
  return `<li><a class="zeile" href="${escH(m.kuerzel)}/"${daten}>${rund}<span class="text"><span class="name">${escH(m.name)}</span>`
    + `${termin}<span class="neben">${escH(inhalt)}</span></span>`
    + '<span class="pfeil"><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></span></a></li>';
}

const gruppen = k.gruppen.map(g => ({ ...g, module: module.filter(m => m.gruppe === g.id) })).filter(g => g.module.length);
const teile = gruppen.map(g => `<section class="abschnitt" aria-labelledby="g-${g.id}"><h2 id="g-${g.id}">${escH(g.name)}</h2>`
  + `<ul class="liste">${g.module.map(zeile).join('')}</ul></section>`).join('\n');
const stand = module.map(m => m.stand || '').sort().at(-1);
fs.writeFileSync(path.join(aus, 'index.html'), fs.readFileSync(path.join(hier, 'seite', 'start.html'), 'utf8')
  .replace('<!--ZEICHEN-->', zeichenInline()).replace('<!--GRUPPEN-->', teile)
  .replace('<!--STAND-->', stand ? `Stand der Notizen: ${datumCH(stand)}. ` : ''));

const gebaut = module.filter(m => m.da).map(m => m.kuerzel);
console.log(`ET-App in ${path.relative(hier, aus) || '.'}: ${gebaut.length ? gebaut.join(', ') : 'nur die Modulwahl'}`
  + `${vault ? '' : ' (ohne VAULT)'}, ${module.length - gebaut.length} Module bald`);
if (github && process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ET-App\n\nGebaut: ${gebaut.join(', ') || 'keine Module'}\n\n`
    + fehler.map(f => `- Fehler: ${f}\n`).join(''));
}
