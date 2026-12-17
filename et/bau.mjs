// Lernseite eines Moduls der ET-App: liest den Obsidian-Ordner eines Moduls und schreibt daten.json für die Seite
// in seite/. Formeln rendert KaTeX schon hier, Mermaid-Diagramme werden zu SVG.
// Aufruf: node bau.mjs <Modulordner im Vault> <Zielordner> [--geteilt]
//   ohne --geteilt: eigenständige Seite mit allen Dateien (zum Beispiel für ein Artifact)
//   mit --geteilt:  Seite in der App (bau-app.mjs), Aussehen, Programm, Schriften und KaTeX liegen eine Ebene höher
// Der Inhalt bleibt im Vault: der Zielordner gehört nicht ins Repository.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import { escH, gemeinsamKopieren, katalog, schriftenOrdner, zeichenInline } from './teile.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const argumente = process.argv.slice(2);
const geteilt = argumente.includes('--geteilt');
const [quelle, ziel] = argumente.filter(a => !a.startsWith('--'));
if (!quelle || !ziel) {
  console.error('Aufruf: node bau.mjs <Modulordner> <Zielordner> [--geteilt]');
  process.exit(1);
}
const warnungen = [];
const warn = text => warnungen.push(text);

// ---------- Namen der Dozierenden ----------
// Im Vault stehen sie im Vorspann von 00_start.md: «personen: [N. Name, Name]», weitere unter «namen» in
// lernportal.json. Bis die Website offiziell ist, kommen sie nicht auf die Seite (Simon, 16.12.2026). Die Listen bleiben
// im privaten Vault. Auf GitHub nennen auch die Warnungen keine Namen, denn die Protokolle der Website sind öffentlich.
const github = Boolean(process.env.GITHUB_ACTIONS);
const startDatei = path.join(quelle, '00_start.md');
// Der Vault: notizen/<kürzel>/ liegt zwei Ebenen tiefer, daneben lernportal.json
const vaultWurzel = path.resolve(quelle, '..', '..');
const listeAus = (datei, feld) => fs.existsSync(datei)
  ? String(vorspann(fs.readFileSync(datei, 'utf8')).daten[feld] || '').replace(/^\[|\]$/g, '').split(',')
    .map(n => n.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
  : [];
// Weitere Namen stehen unter «namen» in lernportal.json. Ist die Datei kaputt, fehlt das Modul lieber auf der Website, als
// dass Namen darauf kommen; der Inhalt der Datei kommt dabei nicht ins Protokoll.
function verzeichnisNamen() {
  const datei = path.join(vaultWurzel, 'lernportal.json');
  if (!fs.existsSync(datei)) return [];
  try {
    return JSON.parse(fs.readFileSync(datei, 'utf8')).namen || [];
  } catch {
    console.error('lernportal.json im Vault ist kein gültiges JSON');
    process.exit(1);
  }
}
// Dozierende unterrichten oft mehrere Module und kommen auch in anderen Notizen vor: es gelten die Namen aller Module
const notizenOrdner = path.dirname(path.resolve(quelle));
const personen = [
  ...listeAus(startDatei, 'personen'),
  ...fs.readdirSync(notizenOrdner).flatMap(d => listeAus(path.join(notizenOrdner, d, '00_start.md'), 'personen')),
  ...verzeichnisNamen().map(n => String(n).trim()).filter(Boolean),
];
const reText = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const nachLaenge = a => [...new Set(a)].sort((x, y) => y.length - x.length);
// Zu «N. Name» zählt auch der Nachname allein, überall («Folien Name», «Skript Name»), wie im Portal des Vaults
const mitInitial = nachLaenge(personen.filter(n => /\.\s*\S+$/.test(n)));
const nachnamen = nachLaenge([...personen.filter(n => !mitInitial.includes(n)), ...mitInitial.map(n => n.split(/\s+/).at(-1))]);
const namenAlle = nachLaenge([...mitInitial, ...nachnamen]);
// Heisst ein Teil des Moduls nach einer Person («Teil Name»), setzt «ersatz: [Name = Wort]» in 00_start.md des Moduls
// dort ein neutrales Wort ein («Teil Wort»). Bezüge auf die Person («von Name», Klammern, Listen) fallen trotzdem weg,
// und ohne Ersatz fällt der Name überall weg.
const namenErsatz = new Map(listeAus(startDatei, 'ersatz').map(e => e.split('=').map(s => s.trim()))
  .filter(([n, w]) => n && w).map(([n, w]) => [n.split(/\s+/).at(-1), w]));
const ODER = a => a.map(reText).join('|');
// Wortgrenzen auch im JSON-Text, wo ein Zeilenwechsel als \n steht
const VOR = '(?<=^|[^\\p{L}\\p{N}]|\\\\[nrt])';
const RAND = '(?![\\p{L}\\p{N}])';
const N = `(?:${ODER(namenAlle)})`;
// Listen («N. Name und M. Name») und Klammern verschwinden ganz, ohne leere Klammern oder Kommas zu hinterlassen
const namenMuster = personen.length ? [
  new RegExp(`\\s*,?\\s*${VOR}${N}(?:\\s*(?:,|und)\\s*${N})+${RAND}`, 'gu'),
  new RegExp(`\\s*\\(\\s*${N}\\s*\\)`, 'gu'),
  new RegExp(`(?<=\\()\\s*${N}\\s*,\\s*`, 'gu'),
  new RegExp(`\\s*,\\s*${N}\\s*(?=\\))`, 'gu'),
  new RegExp(`\\s+(?:von|nach|bei)\\s+${N}${RAND}`, 'gu'),
  ...(mitInitial.length ? [new RegExp(`\\s*${VOR}(?:${ODER(mitInitial)})${RAND}`, 'gu')] : []),
] : [];
const ersatzMuster = [...namenErsatz].map(([n, w]) => [new RegExp(`${VOR}${reText(n)}${RAND}`, 'gu'), w]);
const restMuster = nachnamen.length ? new RegExp(`\\s*${VOR}(?:${ODER(nachnamen)})${RAND}`, 'gu') : null;
const ohneNamen = s => {
  const x = ersatzMuster.reduce((t, [re, w]) => t.replace(re, w), namenMuster.reduce((t, re) => t.replace(re, ''), s));
  return restMuster ? x.replace(restMuster, '') : x;
};
// Klein geschrieben stehen Namen in Code, Dateinamen und Ankern («name_beispiele», «k2_name»). Im fertigen Text fallen
// sie dort weg (oder werden zum Ersatz), aber nur angehängt an «_», «-», «/» oder eine Ziffer: so bleiben gleich lautende
// Wörter im Text stehen.
const klein = nachnamen.map(n => n.toLowerCase());
const kleinMuster = klein.length ? new RegExp(
  `(?<=[_\\-/\\d])(?:${ODER(klein)})(?![\\p{L}])|(?<![\\p{L}])(?:${ODER(klein)})(?=[_\\-/\\d])`, 'gu') : null;
const ohneNamenFertig = s => {
  const x = ohneNamen(s);
  return kleinMuster ? x.replace(kleinMuster, m => slug([...namenErsatz].find(([n]) => n.toLowerCase() === m)?.[1] || '')) : x;
};
// Prüft den fertigen Text: Namen aus der Liste, die stehen geblieben sind, und Formen wie «N. Name» ohne Eintrag
const SATZANFANG = new Set(['Die', 'Der', 'Das', 'Den', 'Dem', 'Des', 'Ein', 'Eine', 'In', 'Im', 'Am', 'An', 'Auf', 'Aus',
  'Bei', 'Mit', 'Nach', 'Für', 'Von', 'Zu', 'Es', 'Er', 'Sie', 'Wir', 'Man', 'So', 'Wie', 'Wenn', 'Dann', 'Damit', 'Lektion',
  'Kapitel', 'Woche', 'Folie', 'Aufgabe', 'Teil', 'Richtig', 'Falsch']);
function namenPruefen(text, wo) {
  const rest = [
    ...(namenAlle.length ? text.match(new RegExp(`${VOR}${N}${RAND}`, 'gu')) || [] : []),
    ...(kleinMuster ? text.match(kleinMuster) || [] : []),
  ];
  if (rest.length) warn(`${rest.length}-mal ein Name aus «personen» in ${wo}${github ? '' : ` (${[...new Set(rest)].join(', ')})`}`);
  const sichtbar = text.replace(/\\[nrt]/g, ' ').replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g, '').replace(/<[^>]+>/g, ' ');
  const fremd = [];
  for (const m of sichtbar.matchAll(/(?<![\p{L}\p{N}.])\p{Lu}\.\s?\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?(?![\p{L}\p{N}])/gu)) {
    const vor = sichtbar.slice(Math.max(0, m.index - 12), m.index);
    // Einheiten am Satzende sind keine Namen: «pro 10 K. Betrieb», «in A. Das», «As/V. Beim», «C-G. Richtig»
    if (/(?:\d\s*|\bin\s)$/u.test(vor) || !/(?:^|[\s(«"„])$/u.test(vor)) continue;
    // Abkürzungen («z. B. Fehlerquote») und ein neuer Satz nach einer Grösse («B @ A. Die», «über Z. Lektion»)
    if (/\b\p{Ll}\.\s?$/u.test(vor) || SATZANFANG.has(m[0].replace(/^\p{Lu}\.\s?/u, ''))) continue;
    fremd.push(m[0]);
  }
  const n = new Set(fremd).size;
  if (n) warn(`${n === 1 ? 'ein möglicher Name' : `${n} mögliche Namen`} (Initial und Nachname) in ${wo}, nicht in «personen» von 00_start.md`
    + (github ? '' : `: ${[...new Set(fremd)].join(', ')}`));
}

// ---------- Markdown mit Formeln, Callouts und Links ----------

const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const diagramme = [];
let routen = {};

const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);

md.core.ruler.push('anker', state => {
  for (let i = 0; i < state.tokens.length; i++) {
    const t = state.tokens[i];
    if (t.type === 'heading_open') t.attrSet('id', 'a-' + slug(state.env.roh(state.tokens[i + 1].content)));
  }
});
md.renderer.rules.table_open = () => '<div class="scroll"><table>';
md.renderer.rules.table_close = () => '</table></div>';
const fenceAlt = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, idx, opt, env, self) => {
  const t = tokens[idx];
  if (t.info.trim() === 'mermaid') {
    diagramme.push(t.content);
    return `<div class="diagramm scroll" data-d="${diagramme.length - 1}"></div>`;
  }
  return `<div class="scroll">${fenceAlt(tokens, idx, opt, env, self)}</div>`;
};
md.renderer.rules.link_open = (tokens, idx, opt, env, self) => {
  const t = tokens[idx];
  const href = t.attrGet('href') || '';
  if (/^https?:/.test(href)) {
    t.attrSet('target', '_blank');
    t.attrSet('rel', 'noopener');
    return self.renderToken(tokens, idx, opt);
  }
  const [datei, anker] = decodeURIComponent(href).split('#');
  const route = datei ? routen[path.basename(datei)] : env.route;
  if (!route) {
    // Links auf Skripte, Python und quellen/ gibt es in der Seite nicht: nur der Text bleibt
    for (let j = idx; j < tokens.length; j++) if (tokens[j].type === 'link_close') { tokens[j].tag = 'span'; break; }
    return '<span class="ohne-link">';
  }
  return `<a href="#${route}"${anker ? ` data-anker="a-${slug(anker)}"` : ''}>`;
};
md.renderer.rules.link_close = (tokens, idx) => tokens[idx].tag === 'span' ? '</span>' : '</a>';

// Lange Formeln an Kommas der obersten Ebene teilen, damit sie auf dem Handy umbrechen
function teilen(tex) {
  const teile = [];
  let tiefe = 0, umg = 0, start = 0;
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === '\\' && tex.startsWith('\\begin', i)) umg++;
    if (c === '\\' && tex.startsWith('\\end', i)) umg--;
    if (c === '\\') { i++; continue; }
    if (c === '{') tiefe++;
    if (c === '}') tiefe--;
    if (c === ',' && tiefe === 0 && umg === 0 && /^,\s*\\(?: |quad|;)/.test(tex.slice(i))) {
      teile.push(tex.slice(start, i));
      start = i + 1 + tex.slice(i + 1).match(/^\s*\\(?: |quad|;)/)[0].length;
    }
  }
  teile.push(tex.slice(start));
  return teile.map(t => t.trim()).filter(Boolean);
}

function formel(tex, block) {
  if (!block) {
    const teile = teilen(tex);
    if (teile.length > 1) return teile.map(t => formel(t, false)).join(', ');
  }
  try {
    katex.renderToString(tex, { displayMode: block, throwOnError: true, strict: 'ignore' });
  } catch (e) {
    warn(`KaTeX: ${e.message.split('\n')[0]} in ${tex.slice(0, 60)}`);
  }
  const h = katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: 'ignore' });
  return block ? `<span class="fb">${h}</span>` : `<span class="fi">${h}</span>`;
}

// Code und Formeln vor markdown-it schützen, danach wieder einsetzen
function rendern(text, env, inline) {
  const codes = [];
  const formeln = [];
  let s = text.replace(/```[\s\S]*?```|`[^`\n]+`/g, m => { codes.push(m); return `CODEX${codes.length - 1}Z`; });
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => { formeln.push([tex, true]); return `MATHX${formeln.length - 1}Z`; });
  s = s.replace(/\$([^$\n]+?)\$/g, (_, tex) => { formeln.push([tex, false]); return `MATHX${formeln.length - 1}Z`; });
  s = s.replace(/CODEX(\d+)Z/g, (_, i) => codes[i]);
  const e = { ...env, roh: x => x.replace(/MATHX(\d+)Z/g, (_, i) => formeln[i][0]) };
  const h = inline ? md.renderInline(s, e) : md.render(s, e);
  return h.replace(/<p>MATHX(\d+)Z<\/p>/g, (m, i) => formeln[i][1] ? formel(formeln[i][0], true) : m)
    .replace(/MATHX(\d+)Z/g, (_, i) => formel(...formeln[i]));
}
const html = (text, env = {}) => rendern(text, env, false);
const inline = (text, env = {}) => rendern(text, env, true);

const TITEL = { tip: 'Tipp', danger: 'Achtung', check: 'Prüfen', info: 'Info', question: 'Frage', note: 'Notiz' };

// Teilt Markdown in gewöhnliche Abschnitte und Obsidian-Callouts (> [!typ]- Titel)
function bloecke(text) {
  const zeilen = text.split('\n');
  const teile = [];
  let puffer = [];
  for (let i = 0; i < zeilen.length; i++) {
    const m = zeilen[i].match(/^>\s*\[!(\w+)\]([-+]?)\s*(.*)$/);
    if (!m) { puffer.push(zeilen[i]); continue; }
    if (puffer.length) teile.push({ art: 'md', text: puffer.join('\n') });
    puffer = [];
    const koerper = [];
    while (i + 1 < zeilen.length && /^>/.test(zeilen[i + 1])) koerper.push(zeilen[++i].replace(/^>\s?/, ''));
    teile.push({ art: 'callout', typ: m[1].toLowerCase(), falt: m[2], titel: m[3], text: koerper.join('\n') });
  }
  if (puffer.length) teile.push({ art: 'md', text: puffer.join('\n') });
  return teile;
}

function seite(text, env) {
  return bloecke(text).map(b => {
    if (b.art === 'md') return html(b.text, env);
    const titel = inline(b.titel || TITEL[b.typ] || b.typ, env);
    const inhalt = html(b.text, env);
    if (b.falt) return `<details class="co co-${b.typ}"><summary>${titel}</summary><div class="co-inhalt">${inhalt}</div></details>`;
    return `<aside class="co co-${b.typ}"><p class="co-titel">${titel}</p>${inhalt}</aside>`;
  }).join('\n');
}

// ---------- Dateien lesen ----------

function vorspann(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const daten = {};
  if (m) for (const z of m[1].split('\n')) {
    const k = z.match(/^(\w+):\s*(.*)$/);
    if (k) daten[k[1]] = k[2].trim();
  }
  return { daten, rest: m ? text.slice(m[0].length) : text };
}

function dateien(ordner) {
  const aus = [];
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const p = path.join(ordner, e.name);
    if (e.isDirectory() && e.name !== 'quellen' && !e.name.startsWith('.')) aus.push(...dateien(p));
    else if (e.isFile() && e.name.endsWith('.md')) aus.push(p);
  }
  return aus.sort();
}

// Navigationszeilen aus Obsidian ([A](a.md) · [B](b.md)) und den Titel entfernen
const ohneKopf = text => text.replace(/^# .*\n/m, '')
  .split('\n').filter(z => !/^\s*(\[[^\]]+\]\([^)]+\)\s*(·\s*)?)+$/.test(z)).join('\n');

function abschnitt(text, titel) {
  const m = text.match(new RegExp(`^## ${titel}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'));
  return m ? m[1].trim() : '';
}

function tabelle(text) {
  return text.split('\n').filter(z => /^\|/.test(z) && !/^\|\s*-/.test(z))
    .map(z => z.replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
}

const alle = dateien(quelle).map(p => {
  const roh = fs.readFileSync(p, 'utf8');
  const { daten, rest } = vorspann(roh);
  const name = path.basename(p);
  let art = daten.typ || '';
  if (name === '00_start.md') art = 'start';
  else if (name === 'fallenliste.md') art = 'fallen';
  else if (!art && name === 'formeln.md' && path.dirname(p) === path.resolve(quelle)) art = 'formeln';
  else if (!art && /^k\d+_/.test(name)) art = 'kapitel';
  const kapitel = +(daten.kapitel || (name.match(/^k(\d+)_/) || [])[1] || 0);
  return { p, name, art, kapitel, daten, text: ohneNamen(rest) };
});
const finde = art => alle.filter(d => d.art === art);

const quizRoute = d => `quiz`;
routen = Object.fromEntries(alle.map(d => [d.name, {
  start: 'start', fallen: 'fallen', karten: 'karten', quiz: quizRoute(d), loesung: quizRoute(d), formeln: 'formeln',
  kapitel: `kapitel-${d.kapitel}`,
}[d.art]]));

// ---------- Start: Modul und Prüfung ----------

const start = finde('start')[0];
const startTitel = (start?.text.match(/^# (.+)$/m) || [])[1] || '';
const modulKuerzel = start?.daten.modul || path.basename(quelle);
const pruefZeilen = tabelle(abschnitt(start?.text || '', 'Prüfung')).filter(r => r[0]);
const wann = (pruefZeilen.find(r => r[0] === 'Wann') || [])[1] || '';
const datum = (wann.match(/(\d{2})\.(\d{2})\.(\d{4})/) || []).slice(1).reverse().join('-');
const kapitelStand = Object.fromEntries(tabelle(abschnitt(start?.text || '', 'Kapitel')).slice(1)
  .map(r => [(r[0].match(/^(\d+)/) || [])[1], r[2]]));

// ---------- Kapitel ----------

const kapitel = finde('kapitel').map(d => {
  const env = { route: `kapitel-${d.kapitel}` };
  const titel = ((d.text.match(/^# (.+)$/m) || [])[1] || '').replace(/^Kapitel \d+:\s*/, '');
  const rumpf = ohneKopf(d.text);
  const abschnitte = [...rumpf.matchAll(/^## (.+)$/gm)].map(m => ({ id: 'a-' + slug(m[1]), titel: m[1].trim() }));
  // Besteht ein Abschnitt nur aus einem Callout, zählt nur dessen Inhalt
  const teil = t => {
    const a = abschnitt(rumpf, t);
    const b = bloecke(a).filter(x => x.art === 'callout' || x.text.trim());
    return b.length === 1 && b[0].art === 'callout' ? html(b[0].text, env) : a ? seite(a, env) : '';
  };
  return {
    nr: d.kapitel, titel, stand: kapitelStand[d.kapitel] || '',
    abschnitte, html: seite(rumpf, env),
    merkkern: teil('Merkkern'), fallen: teil('Fallen'), schnelltests: teil('Schnelltests'),
  };
}).sort((a, b) => a.nr - b.nr);

// ---------- Karten ----------

const karten = finde('karten').flatMap(d => {
  const env = { route: 'karten' };
  const liste = [];
  let gruppe = '';
  for (const b of bloecke(ohneKopf(d.text))) {
    if (b.art === 'md') {
      const hs = [...b.text.matchAll(/^##\s+(.+)$/gm)];
      if (hs.length) gruppe = hs.at(-1)[1].trim();
      continue;
    }
    if (b.typ !== 'question') continue;
    liste.push({
      id: `k${d.kapitel}-${hash(b.titel)}`, kapitel: d.kapitel, gruppe,
      frage: inline(b.titel, env), antwort: html(b.text, env),
    });
  }
  return liste;
});

// ---------- Quiz und Lösungen ----------

const quiz = finde('quiz').map(d => {
  const env = { route: 'quiz' };
  const loesDatei = alle.find(x => x.art === 'loesung' && x.name === d.name.replace(/\.md$/, '_loesungen.md'));
  const loesText = loesDatei ? loesDatei.text : '';
  const schluessel = {};
  for (const r of tabelle(abschnitt(loesText, 'Schlüssel')).slice(1)) {
    for (let i = 0; i + 1 < r.length; i += 2) if (/^\d+$/.test(r[i])) schluessel[r[i]] = r[i + 1];
  }
  const erklaerung = {};
  for (const m of loesText.matchAll(/^## F(\d+)\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)) erklaerung[m[1]] = m[2].trim();
  const titel = ((d.text.match(/^# (.+)$/m) || [])[1] || '').replace(/:\s*\d+ Fragen$/, '');
  const minuten = +((d.text.match(/(\d+)\s*Minuten/) || [])[1] || 0);
  const fragen = [];
  for (const t of d.text.split(/^## /m).slice(1)) {
    const [kopf, ...rest] = t.split('\n');
    if (!/^Teil/.test(kopf)) continue;
    for (const f of rest.join('\n').split(/^### /m).slice(1)) {
      const [fk, ...fr] = f.split('\n');
      const m = fk.match(/^F(\d+)\s*(\(Kprim\))?/);
      if (!m) continue;
      const nr = m[1];
      const kprim = !!m[2];
      const koerper = fr.join('\n');
      const optionen = [...koerper.matchAll(/^- \*\*([A-E])\*\*\s+(.+)$/gm)].map(o => [o[1], inline(o[2], env)]);
      const aussagen = kprim ? [...koerper.matchAll(/^\d\.\s+(.+)$/gm)].map(o => inline(o[1], env)) : [];
      const stamm = koerper.split('\n')
        .filter(z => !/^- \*\*[A-E]\*\*/.test(z) && !(kprim && /^\d\.\s/.test(z))).join('\n').trim();
      const sch = (schluessel[nr] || '').trim();
      const loesung = kprim ? sch.split(/\s+/) : sch;
      const erk = erklaerung[nr] || '';
      const fett = (erk.match(/^\*\*([^*]+?)\.?\*\*/) || [])[1] || '';
      if (!sch) warn(`Quiz ${d.name}: F${nr} fehlt im Schlüssel`);
      if (fett && fett.replace(/\s+/g, ' ') !== sch.replace(/\s+/g, ' ')) warn(`Quiz ${d.name}: F${nr} Schlüssel ${sch}, Erklärung ${fett}`);
      if (kprim && (aussagen.length !== 4 || loesung.length !== 4)) warn(`Quiz ${d.name}: F${nr} Kprim braucht 4 Aussagen`);
      if (!kprim && optionen.length < 2) warn(`Quiz ${d.name}: F${nr} ohne Optionen`);
      fragen.push({
        nr: +nr, typ: kprim ? 'kprim' : 'einfach', teil: kopf.trim(), stamm: html(stamm, env), optionen, aussagen, loesung,
        erklaerung: erk ? html(erk.replace(/^\*\*[^*]+\*\*\s*/, ''), env) : '',
        merke: inline((erk.match(/^Merke:\s*(.+)$/m) || [])[1] || '', env),
        kurz: inline(stamm.split('\n').find(z => z.trim() && !z.startsWith('```')) || '', env),
      });
    }
  }
  return { id: `k${d.kapitel}-${d.name.replace(/^k\d+_|\.md$/g, '')}`, kapitel: d.kapitel, titel, minuten, fragen };
});

// ---------- Trainer und Generalprobe aus <modul>/web/ (wenn es sie gibt) ----------

// Klartext mit $...$ und $$...$$ wie KaTeX auto-render: Text escapen, Formeln setzen
function klartext(s, gross) {
  const t = gross ? String(s ?? '').replace(/\\frac/g, '\\dfrac') : String(s ?? '');
  let aus = '', i = 0;
  for (const m of t.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    aus += escH(t.slice(i, m.index)) + (m[1] !== undefined ? formel(m[1], true) : formel(m[2], false));
    i = m.index + m[0].length;
  }
  return aus + escH(t.slice(i));
}

const web = path.resolve(quelle, '..', '..', modulKuerzel, 'web');

// Generalprobe: Aufgaben aus aufgaben.py als weiteres Quiz mit Punkten pro Aufgabe
const gpOrdner = path.join(web, 'generalprobe');
if (fs.existsSync(path.join(gpOrdner, 'aufgaben.py'))) {
  const py = 'import json, sys\nsys.path.insert(0, sys.argv[1])\nimport aufgaben as a\n'
    + 'print(json.dumps({"fragen": a.FRAGEN, "minuten": a.MINUTEN, "abschnitte": getattr(a, "ABSCHNITTE", {}),'
    + ' "bloecke": getattr(a, "BLOECKE", [])}, ensure_ascii=False))';
  const gp = JSON.parse(execFileSync('python3', ['-I', '-c', py, gpOrdner], { encoding: 'utf8' }));
  const L = 'ABCD';
  const tx = s => klartext(s, true);
  // Ziel für «Nachlesen»: das Kapitel gleicher Nummer, sonst das einzige Kapitel der Notizen (msee)
  const kapZiel = nr => kapitel.some(k => k.nr === nr) ? nr : kapitel.length === 1 ? kapitel[0].nr : null;
  const fragen = gp.fragen.map((q, i) => {
    const kprim = q.typ === 'kprim';
    const ok = kprim ? q.aussagen?.length === 4 : q.optionen?.length === 4 && q.optionen.filter(o => o.ok).length === 1;
    if (!ok) warn(`Generalprobe ${q.id}: Optionen oder Aussagen unvollständig`);
    const liste = kprim ? q.aussagen : q.optionen;
    return {
      nr: i + 1, typ: kprim ? 'kprim' : 'einfach', teil: `${q.fs || `Kapitel ${q.kap}`}, ${q.thema}`, kap: q.kap, pkt: q.pkt, min: q.min, art: q.art,
      stamm: [q.figtext, q.frage].filter(Boolean).map(s => `<p>${tx(s)}</p>`).join(''),
      optionen: kprim ? [] : q.optionen.map((o, j) => [L[j], tx(o.text)]),
      aussagen: kprim ? q.aussagen.map(a => tx(a.text)) : [],
      loesung: kprim ? q.aussagen.map(a => (a.r ? 'R' : 'F')) : L[q.optionen.findIndex(o => o.ok)],
      tipp: tx(q.hinweis),
      erklaerung: `<ul class="warum">${liste.map((o, j) => `<li><b>${kprim ? `${j + 1}. ${o.r ? 'Richtig' : 'Falsch'}` : L[j]}</b> ${tx(o.warum)}</li>`).join('')}</ul>`
        + `<p class="weg-titel">Rechenweg</p><ol class="weg">${q.rechenweg.map(r => `<li>${tx(r)}</li>`).join('')}</ol>`
        + (gp.abschnitte[q.abschnitt] ? `<p class="nachlesen">Nachlesen: ${kapZiel(q.kap)
          ? `<a href="#kapitel-${kapZiel(q.kap)}">${escH(gp.abschnitte[q.abschnitt])}</a>` : escH(gp.abschnitte[q.abschnitt])}</p>` : ''),
      merke: kprim ? '' : tx(q.optionen.find(o => o.ok).warum),
      kurz: tx(`${q.thema}: ${q.frage}`),
    };
  });
  quiz.push({ id: 'generalprobe', kapitel: 0, titel: 'Generalprobe', minuten: gp.minuten, gewichtet: true, bloecke: gp.bloecke, fragen });
}

// Trainer: Themen und Erklärkarten aus karten.js, die Aufgaben erzeugt gen.js erst im Browser
const trOrdner = path.join(web, 'trainer');
let trainer = null;
if (fs.existsSync(path.join(trOrdner, 'gen.js')) && fs.existsSync(path.join(trOrdner, 'karten.js'))) {
  const T = require(path.join(trOrdner, 'karten.js'));
  const G = require(path.join(trOrdner, 'gen.js'));
  // Aus der Vorlage des Trainers: Namen der Kapitel (KAP) und ob die Quelle «Skript» heisst (rads) oder nicht (msee)
  const vorlagePfad = path.join(trOrdner, 'vorlage.html');
  const vorlage = fs.existsSync(vorlagePfad) ? fs.readFileSync(vorlagePfad, 'utf8') : '';
  const jsText = s => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const kapNamen = Object.fromEntries([...((vorlage.match(/const KAP = \{([^}]*)\}/) || [])[1] || '')
    .matchAll(/(\d+)\s*:\s*'([^']*)'/g)].map(m => [m[1], jsText(m[2])]));
  const praefix = /Skript \$\{h\(t\.skript\)\}/.test(vorlage) ? 'Skript ' : '';
  for (const th of T.THEMEN) for (const g of [...th.s1, ...th.s2, ...th.s3]) if (!G.GEN[g]) warn(`Trainer: Generator ${g} fehlt (${th.id})`);
  trainer = {
    kapitel: kapNamen,
    themen: T.THEMEN.map(th => ({ id: th.id, kap: th.kap, name: klartext(th.name), text: th.name.replace(/[$\\{}_]/g, ''), skript: praefix + th.skript, s1: th.s1, s2: th.s2, s3: th.s3 })),
    karten: Object.fromEntries(Object.entries(T.KARTEN).map(([id, k]) => [id, {
      phys: klartext(k.phys), rezept: k.rezept.map(r => klartext(r)), bsp: klartext(k.bsp), falle: klartext(k.falle),
    }])),
  };
}

// ---------- Themen ----------
// Ein Thema ist eine Nummer der obersten Ebene in den Abschnitten der Kapitel. Hat ein Kapitel Abschnitte mit mehreren
// solchen Nummern (msee: FS 1 bis 9, ele: 1 bis 7), wird jede Nummer ein Thema, sonst ist das ganze Kapitel ein Thema
// (rads: 1, 2, 3). Karten, Quizfragen und Trainer finden ihr Thema über die Nummern am Anfang ihrer Gruppe, ihres
// Teils oder ihrer Quelle («FS 7 bis 9», «Kap. 2 und 3», «Skript 2.4.4, 2.5»), sonst über ihr Kapitel. In der App
// wählt man damit aus, was man lernt: Karten, Trainer, eigene Prüfung und Wiederholen.

const VOR_NR = '(?:FS|Skript|Kap\\.|Kapitel)\\s*';
const NR = '\\d+(?:\\.\\d+)*';
const NR_KOPF = new RegExp(`^(?:${VOR_NR})?(${NR})((?:\\s*(?:,|und|bis)\\s*(?:${VOR_NR})?${NR}(?![\\d/]))*)(?![\\d/])`);
const NR_WEITER = new RegExp(`(,|und|bis)\\s*(?:${VOR_NR})?(${NR})`, 'g');
// Nummern der obersten Ebene am Anfang eines Titels: «FS 7 bis 9» gibt 7, 8, 9, «2.4.6 und 2.5» gibt 2
function nummern(text) {
  const m = String(text ?? '').trim().match(NR_KOPF);
  if (!m) return [];
  const oben = s => +s.split('.')[0];
  const aus = new Set([oben(m[1])]);
  let vorher = oben(m[1]);
  for (const x of m[2].matchAll(NR_WEITER)) {
    const n = oben(x[2]);
    if (x[1] === 'bis') for (let i = vorher; i <= n; i++) aus.add(i); else aus.add(n);
    vorher = n;
  }
  return [...aus].sort((a, b) => a - b);
}
const ohneNummer = s => { const t = String(s).trim(), m = t.match(NR_KOPF); return m ? t.slice(m[0].length).replace(/^[\s:.,]+/, '') : t; };
// Zeichen «(Labor)» am Ende eines Abschnitts mit Nummer (oder des Kapitels mit nur einem Thema): zählt nur fürs Labor,
// nicht zur Prüfung. Die App zeigt es an den Themen; wer eine Prüfung einträgt, lernt ohne diese Themen.
const LABOR = /\s*\(Labor\)\s*$/i;
const neuesThema = (id, kurz, titel, kapitel) => ({ id, kurz, name: titel.replace(LABOR, ''), kapitel, ...(LABOR.test(titel) ? { labor: true } : {}) });

const themen = [];
for (const k of kapitel) {
  const mitNr = k.abschnitte.map(a => ({ titel: a.titel, n: nummern(a.titel) })).filter(x => x.n.length);
  const oben = [...new Set(mitNr.flatMap(x => x.n))].sort((a, b) => a - b);
  const neu = oben.length >= 2
    ? oben.map(t => {
      const a = mitNr.find(x => x.n.length === 1 && x.n[0] === t) || mitNr.find(x => x.n.includes(t));
      return neuesThema(String(t), /^FS\b/.test(a.titel) ? `FS ${t}` : String(t), ohneNummer(a.titel), k.nr);
    })
    : [neuesThema(String(oben[0] ?? k.nr), String(oben[0] ?? k.nr), k.titel, k.nr)];
  for (const t of neu) {
    if (themen.some(x => x.id === t.id)) warn(`Thema ${t.id} gibt es in Kapitel ${t.kapitel} ein zweites Mal`);
    else themen.push(t);
  }
}
const themenIds = new Set(themen.map(t => t.id));
// Erste Liste von Nummern, die Themen trifft, sonst die Themen des Kapitels, sonst alle (mit Warnung)
function themaVon(wo, listen, kap) {
  for (const n of listen) {
    const a = n.map(String).filter(i => themenIds.has(i));
    if (a.length) return a;
  }
  const vomKapitel = themen.filter(t => t.kapitel === kap).map(t => t.id);
  if (vomKapitel.length) return vomKapitel;
  warn(`${wo}: kein Thema gefunden (keine passende Nummer am Anfang, kein Kapitel ${kap})`);
  return [...themenIds];
}
const inKlammern = s => (String(s).match(/\(([^()]*)\)\s*$/) || [])[1] || '';
for (const k of karten) k.th = themaVon(`Karte «${k.gruppe}»`, [nummern(k.gruppe)], k.kapitel);
for (const q of quiz) {
  for (const f of q.fragen) {
    f.th = q.id === 'generalprobe'
      ? themaVon(`Generalprobe F${f.nr}`, [nummern(f.teil), nummern((q.bloecke || [])[f.kap - 1])], f.kap)
      : themaVon(`Quiz ${q.id} F${f.nr}`, [nummern(inKlammern(f.teil))], q.kapitel);
  }
}
if (trainer) for (const t of trainer.themen) t.th = themaVon(`Trainer ${t.id}`, [nummern(t.skript)], t.kap);

// ---------- Formelsammlung ----------
// formeln.md im Modulordner, Aufbau wie notizen/_vorlagen/formeln.md im Vault: «## Nr Titel» ist ein Bereich (ein
// Thema mit der Nummer aus den Kapiteln, «(Labor)» wie dort, ohne Nummer immer dabei), «### Titel» eine Karte,
// «- Name: $Formel$» eine Formel, dazu je eine Zeile «Zeichen: $a$ Bedeutung in Einheit; $b$ ...» und «Hinweis: ...».
// Text vor dem ersten Bereich gilt für alle Karten, Text vor der ersten Karte eines Bereichs für den Bereich.
// Die App zeigt daraus den Bereich «Formeln»: nachschlagen, drucken (A4) und abfragen nach Plan.

const kurzText = s => (s.length > 50 ? `${s.slice(0, 50)}…` : s);
// Teilt an «;», aber nicht in Formeln
function ausserhalbTeilen(s, z) {
  const aus = [];
  let tief = false, teil = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') { teil += c + (s[i + 1] ?? ''); i++; continue; }
    if (c === '$') tief = !tief;
    if (c === z && !tief) { aus.push(teil); teil = ''; } else teil += c;
  }
  aus.push(teil);
  return aus.map(x => x.trim()).filter(Boolean);
}
function formelsammlung(d) {
  const env = { route: 'formeln' };
  const vorne = [], bereiche = [], ids = new Set();
  let b = null, k = null, zuletzt = null;
  const wo = () => (k ? `Karte «${kurzText(k.titel)}»` : b ? `Bereich «${kurzText(b.titel)}»` : 'Anfang');
  const neuerBereich = roh => {
    const labor = LABOR.test(roh), ohne = roh.replace(LABOR, '').trim();
    const ns = nummern(ohne).map(String), th = ns.filter(i => themenIds.has(i));
    if (ns.length && !th.length && themen.length) warn(`Formeln: Bereich «${kurzText(ohne)}» passt zu keinem Thema (Nummer ${ns.join(', ')})`);
    const thLabor = th.length && th.every(i => themen.find(x => x.id === i)?.labor);
    b = { nr: ns.length ? (ohne.match(NR_KOPF) || [''])[0].trim() : '', titel: ohneNummer(ohne) || ohne, text: [], karten: [],
      ...(th.length ? { th } : {}), ...(labor || thLabor ? { labor: true } : {}) };
    bereiche.push(b);
    k = null;
  };
  const neueKarte = titel => {
    if (!b) { warn(`Formeln: Karte «${kurzText(titel)}» steht vor dem ersten Bereich`); neuerBereich(''); }
    k = { titel, formeln: [], zeichen: [], hinweis: '' };
    b.karten.push(k);
  };
  for (const zeile of ohneKopf(d.text).split('\n')) {
    const t = zeile.trim();
    let m;
    if (!t) { zuletzt = null; continue; }
    if ((m = t.match(/^##(?!#)\s*(.+)$/))) { neuerBereich(m[1].trim()); zuletzt = null; continue; }
    if ((m = t.match(/^###(?!#)\s*(.+)$/))) { neueKarte(m[1].trim()); zuletzt = null; continue; }
    if ((m = t.match(/^[-*+]\s+(?:\*\*)?([^$:]+?)(?:\*\*)?\s*:\s*(\$\$?)(.+?)\2\s*$/))) {
      if (!k) { warn(`Formeln: Formel «${kurzText(m[1])}» steht vor der ersten Karte (${wo()})`); neueKarte(b?.titel || 'Formeln'); }
      const name = m[1].trim();
      if (k.formeln.some(f => f.name === name)) warn(`Formeln: Name «${kurzText(name)}» zweimal in Karte «${kurzText(k.titel)}»`);
      let id = `f-${hash(`${b.nr}|${k.titel}|${name}`)}`;
      for (let i = 2; ids.has(id); i++) id = `f-${hash(`${b.nr}|${k.titel}|${name}|${i}`)}`;
      ids.add(id);
      k.formeln.push({ id, name, html: formel(m[3].trim(), true) });
      zuletzt = 'formel';
      continue;
    }
    if ((m = t.match(/^(?:\*\*)?(Zeichen|Hinweis)(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i))) {
      const art = m[1].toLowerCase();
      if (!k) { warn(`Formeln: ${m[1]} steht vor der ersten Karte (${wo()})`); continue; }
      if (art === 'zeichen') k.zeichenRoh = [k.zeichenRoh, m[2]].filter(Boolean).join('; ');
      else k.hinweisRoh = [k.hinweisRoh, m[2]].filter(Boolean).join(' ');
      zuletzt = art;
      continue;
    }
    // Eine umbrochene Zeile gehört zu Zeichen oder Hinweis darüber
    if (zuletzt === 'zeichen') { k.zeichenRoh += ` ${t}`; continue; }
    if (zuletzt === 'hinweis') { k.hinweisRoh += ` ${t}`; continue; }
    if (!b) { vorne.push(zeile); continue; }
    if (!k) { b.text.push(zeile); continue; }
    warn(`Formeln: Zeile «${kurzText(t)}» in ${wo()} ist keine Formel, kein Zeichen und kein Hinweis`);
  }
  for (const x of bereiche) {
    x.text = x.text.join('\n').trim() ? html(x.text.join('\n'), env) : '';
    for (const y of x.karten) {
      if (!y.formeln.length) warn(`Formeln: Karte «${kurzText(y.titel)}» hat keine Formel`);
      if (y.formeln.length > 5) warn(`Formeln: Karte «${kurzText(y.titel)}» hat ${y.formeln.length} Formeln (höchstens 5)`);
      y.zeichen = ausserhalbTeilen(y.zeichenRoh || '', ';').map(e => {
        const z = e.match(/^\$([^$]+)\$\s*(.*)$/);
        if (!z) warn(`Formeln: Zeichen «${kurzText(e)}» in Karte «${kurzText(y.titel)}» beginnt nicht mit $...$`);
        return z ? { z: formel(z[1].trim(), false), t: inline(z[2], env) } : { z: '', t: inline(e, env) };
      });
      y.hinweis = y.hinweisRoh ? inline(y.hinweisRoh, env) : '';
      delete y.zeichenRoh;
      delete y.hinweisRoh;
    }
  }
  const voll = bereiche.filter(x => x.karten.length);
  if (!voll.length) { warn('Formeln: formeln.md enthält keine Karte'); return null; }
  return { stand: d.daten.stand || '', einleitung: vorne.join('\n').trim() ? html(vorne.join('\n'), env) : '', bereiche: voll };
}
const formelDatei = finde('formeln')[0];
const formeln = formelDatei ? formelsammlung(formelDatei) : null;
const formelZahl = formeln ? formeln.bereiche.reduce((s, x) => s + x.karten.reduce((t, y) => t + y.formeln.length, 0), 0) : 0;

// ---------- Eigene Fallen ----------

const fallenDatei = finde('fallen')[0];
const eigeneFallen = fallenDatei ? tabelle(fallenDatei.text).slice(1).filter(r => r[2])
  .map(r => ({ datum: r[0], quelle: inline(r[1]), falsch: inline(r[2]), richtig: inline(r[3]), kapitel: r[4] })) : [];

// ---------- Diagramme als SVG ----------

async function svgs(codes) {
  if (!codes.length) return [];
  const ersatz = codes.map(() => '<p class="leise">Das Diagramm fehlt in dieser Fassung.</p>');
  let browser;
  try {
    // PW_CHROMIUM: fertiges Chromium (Cloud-Sitzung), sonst das von «npx playwright install»
    browser = await require('playwright').chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  } catch (e) {
    warn(`Diagramme ohne Chromium nicht gezeichnet (${String(e.message).split('\n')[0]})`);
    return ersatz;
  }
  const vorlage = path.join(ziel, '_diagramme.html');
  const schrift = pathToFileURL(path.join(schriftenOrdner, 'atkinson-hyperlegible-400.woff2')).href;
  fs.writeFileSync(vorlage, `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:"Atkinson Hyperlegible";src:url("${schrift}")}
body{font-family:"Atkinson Hyperlegible"}</style><body>Aa</body>`);
  const page = await browser.newPage();
  await page.goto('file://' + path.resolve(vorlage));
  await page.addScriptTag({ path: path.join(hier, 'node_modules/mermaid/dist/mermaid.min.js') });
  const aus = await page.evaluate(async liste => {
    await document.fonts.ready;
    mermaid.initialize({
      // Fester Startwert für die Formen (sonst zufällig): gleiche Notizen geben die gleichen Daten, der Service Worker
      // holt nur bei echten Änderungen neu
      startOnLoad: false, theme: 'base', securityLevel: 'strict', handDrawnSeed: 1,
      fontFamily: '"Atkinson Hyperlegible", system-ui, sans-serif',
      flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis', padding: 12 },
      themeVariables: {
        fontSize: '17px', primaryColor: '#FFFFFF', primaryBorderColor: '#0E6F8A', primaryTextColor: '#1C201D',
        lineColor: '#3E443F', edgeLabelBackground: '#FFFFFF',
      },
    });
    const r = [];
    for (let i = 0; i < liste.length; i++) r.push((await mermaid.render('dg' + i, liste[i])).svg);
    return r;
  }, codes);
  await browser.close();
  fs.rmSync(vorlage);
  return aus;
}

// ---------- Schreiben ----------

fs.mkdirSync(ziel, { recursive: true });
// Eigenständig bringt die Seite alles mit; in der App liegen diese Dateien einmal eine Ebene höher (bau-app.mjs)
if (!geteilt) gemeinsamKopieren(ziel);
if (trainer) {
  // Der Trainer rechnet im Browser: seine Generatoren liegen neben der Seite, KaTeX bei den gemeinsamen Dateien
  fs.mkdirSync(path.join(ziel, 'trainer'), { recursive: true });
  const gen = ohneNamenFertig(fs.readFileSync(path.join(trOrdner, 'gen.js'), 'utf8'));
  namenPruefen(gen, 'trainer/gen.js');
  fs.writeFileSync(path.join(ziel, 'trainer', 'gen.js'), gen);
}
const name = (katalog().module.find(m => m.kuerzel === modulKuerzel) || {}).name || '';
if (!name) warn(`Modul ${modulKuerzel} fehlt im Modulkatalog (module.json)`);
const ersatz = {
  TITEL: `${modulKuerzel.toUpperCase()} lernen`, MARKE: modulKuerzel.toUpperCase(), BASIS: geteilt ? '../' : '',
  BESCHREIBUNG: `Lernseite zum Modul ${name || modulKuerzel}: Karten zum Abrufen im Kartenstapel, ein Quiz im Prüfungsstil mit Einfachauswahl und Kprim, `
    + (trainer ? 'ein Trainer mit Aufgaben in drei Stufen und immer neuen Zahlen, eine Generalprobe unter Zeit, ' : '')
    + (formeln ? 'eine Formelsammlung zum Nachschlagen, Drucken und Abfragen, ' : '')
    + 'Fallen, Schnelltests und Kapitel zum Nachlesen. Türkisblaues Band oben, Formeln wie in LaTeX gesetzt. Ähnlich einer Lernkarten-App mit Prüfungsmodus.',
};
const zurueck = geteilt ? '<a class="zurueck" href="../" aria-label="Alle Module" title="Alle Module"><svg class="icon" aria-hidden="true"><use href="#i-arrow-left"/></svg></a>' : '';
// Direkt zu ViaTempo (Startseite aller Apps), wie «Alle Apps» in Kochbuch und Lohn; die Lernseite liegt unter /apps/et/app/<kürzel>/
// In der App: installierbar (Manifest und Icons bei der Modulwahl, bau-app.mjs)
const app = geteilt ? '<link rel="manifest" href="../manifest.webmanifest">\n<link rel="apple-touch-icon" href="../apple-touch-icon.png">\n' : '';
const alleApps = geteilt ? '<a class="alle-apps" href="../../../" title="Alle Apps"><svg class="icon" aria-hidden="true"><use href="#i-grid"/></svg><span>Alle Apps</span></a>' : '';
fs.writeFileSync(path.join(ziel, 'index.html'), fs.readFileSync(path.join(hier, 'seite', 'index.html'), 'utf8')
  .replace(/\{\{(\w+)\}\}/g, (_, k) => ersatz[k].replace(/"/g, '&quot;'))
  .replace('<!--ZEICHEN-->', zeichenInline()).replace('<!--ZURUECK-->', zurueck).replace('<!--ALLEAPPS-->', alleApps)
  .replace('<!--APP-->\n', app));

const daten = {
  stand: alle.map(d => d.daten.stand || '').sort().at(-1),
  modul: { kuerzel: modulKuerzel, name },
  pruefung: {
    titel: startTitel.replace(new RegExp(`^${modulKuerzel}\\s+`, 'i'), ''), datum,
    zeilen: pruefZeilen.filter(r => r[0] !== 'Wann').map(r => [r[0], r[1]]), wann,
  },
  themen, kapitel, karten, quiz, eigeneFallen, trainer, formeln,
};
let json = JSON.stringify(daten);
const bilder = await svgs(diagramme);
json = json.replace(/<div class=\\"diagramm scroll\\" data-d=\\"(\d+)\\"><\/div>/g,
  (_, i) => JSON.stringify(`<div class="diagramm scroll">${bilder[i]}</div>`).slice(1, -1));
json = ohneNamenFertig(json);
namenPruefen(json, 'daten.json');
fs.writeFileSync(path.join(ziel, 'daten.json'), json);

console.log(`Kapitel ${kapitel.length}, Themen ${themen.length}, Karten ${karten.length}, Quiz ${quiz.map(q => `${q.id} (${q.fragen.length})`).join(', ')}, ` +
  `Trainer ${trainer ? `${trainer.themen.length} Themen` : 'nein'}, Formeln ${formelZahl}, ` +
  `Diagramme ${diagramme.length}, eigene Fallen ${eigeneFallen.length}, daten.json ${(json.length / 1024).toFixed(0)} KB`);
for (const w of warnungen) console.log('Warnung: ' + w);
