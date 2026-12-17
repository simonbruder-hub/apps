// Gemeinsame Teile für bau.mjs (eine Lernseite) und bau-app.mjs (ganzes Lernportal): Pfade, Verzeichnis im Vault,
// Modulkatalog, Dateien, die alle Seiten teilen, und das Zeichen des Lernportals.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const hier = path.dirname(fileURLToPath(import.meta.url));
export const wurzel = path.join(hier, '..');
export const schriftenOrdner = path.join(wurzel, 'gemeinsam', 'schriften');
const require = createRequire(import.meta.url);
const katexOrdner = path.join(path.dirname(require.resolve('katex/package.json')), 'dist');

export const escH = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Verzeichnis aller Module im Vault (lernportal.json) oder null, wenn es fehlt. Bleibt beim Bau: nur die Angaben,
 *  die katalog() übernimmt, kommen auf die Website (keine Links auf Artifacts, keine Namen). */
export function verzeichnis(vault) {
  const datei = vault ? path.join(vault, 'lernportal.json') : '';
  if (!datei || !fs.existsSync(datei)) return null;
  // Die Meldung von JSON.parse kann ein Stück der Datei zeigen, darin können Namen stehen: die Protokolle sind öffentlich
  try {
    return JSON.parse(fs.readFileSync(datei, 'utf8'));
  } catch {
    throw new Error('lernportal.json im Vault ist kein gültiges JSON');
  }
}

const KUERZEL = /^[a-z0-9]+$/;

/**
 * Modulkatalog des Lernportals: Studiengänge, Stufen, Fächer (gruppen) und Module.
 * Grundlage ist das Verzeichnis im Vault (lernportal.json): Stufen, Fachgebiete und alle Module mit Name, Kurzname,
 * Text und Generalproben, in der Reihenfolge des Vaults. module.json (oder KATALOG) ergänzt, was der Vault nicht kennt:
 * Studiengänge, weitere Stufen und Fächer (Sprachen), Module ausserhalb des Vaults (Spanisch mit eigener App) und pro
 * Kürzel Angaben, die den Vault übersteuern (offizieller Name, Abzeichen, Studiengänge, Zugang). Ohne Vault bleiben nur
 * die Module aus module.json mit eigenem Fach. hinweise: Unstimmigkeiten, die der Bau als Warnung meldet.
 */
export function katalog(vault = process.env.VAULT ? path.resolve(process.env.VAULT) : '') {
  const pfad = path.resolve(hier, process.env.KATALOG || 'module.json');
  const datei = path.basename(pfad);
  const z = JSON.parse(fs.readFileSync(pfad, 'utf8'));
  for (const feld of ['studiengaenge', 'stufen', 'gruppen', 'module']) {
    if (z[feld] !== undefined && !Array.isArray(z[feld])) throw new Error(`${pfad}: "${feld}" als Liste angeben`);
  }
  const v = verzeichnis(vault);
  if (v && (!Array.isArray(v.stufen) || !Array.isArray(v.fachgebiete) || !Array.isArray(v.module))) {
    throw new Error(`${vault}/lernportal.json: "stufen", "fachgebiete" und "module" fehlen`);
  }
  const hinweise = [];
  const studiengaenge = z.studiengaenge || [];
  if (!studiengaenge.every(s => KUERZEL.test(s?.id || '') && s.kurz && s.name)) {
    throw new Error(`${pfad}: jeder Studiengang braucht id (Kleinbuchstaben und Ziffern), kurz und name`);
  }
  const stufen = [...(v?.stufen || []), ...(z.stufen || [])].map(s => ({ id: s.id, name: s.name }));
  const gruppen = [...(v?.fachgebiete || []), ...(z.gruppen || [])].map(g => ({ id: g.id, name: g.name, stufe: g.stufe }));
  for (const s of stufen) if (!s.id || !s.name) throw new Error(`${datei} oder lernportal.json: jede Stufe braucht id und name`);
  for (const g of gruppen) {
    if (!g.id || !g.name) throw new Error(`${datei} oder lernportal.json: jedes Fach braucht id und name`);
    if (!stufen.some(s => s.id === g.stufe)) throw new Error(`Fach "${g.id}": Stufe "${g.stufe}" fehlt (${datei} oder lernportal.json)`);
  }

  // Module aus dem Vault mit den Angaben aus module.json, dann die übrigen aus module.json
  const zusatz = new Map((z.module || []).map(m => [m.kuerzel, m]));
  const module = [];
  for (const vm of v?.module || []) {
    const kuerzel = String(vm.id || '');
    for (const [art, soll] of [['notizen', `notizen/${kuerzel}/`], ['web', `${kuerzel}/web/`]]) {
      if (vm.pfade?.[art] && vm.pfade[art] !== soll) hinweise.push(`${kuerzel}: lernportal.json nennt ${vm.pfade[art]}, das Lernportal liest ${soll}`);
    }
    // Von den Generalproben nur Name und Minuten (die Links zeigen auf private Artifacts)
    const gp = (Array.isArray(vm.gp) ? vm.gp : []).map(g => ({ name: String(g.name || ''), minuten: +g.min || 0 }));
    module.push({ kuerzel, name: vm.name, kurz: vm.kurz || '', text: vm.text || '', gruppe: vm.fach, zugang: 'offen', gp, ...zusatz.get(kuerzel) });
    zusatz.delete(kuerzel);
  }
  for (const m of zusatz.values()) {
    if (m.gruppe) module.push({ zugang: 'offen', ...m });
    else if (v) hinweise.push(`${m.kuerzel}: steht in ${datei}, fehlt aber in lernportal.json im Vault`);
  }

  const kuerzel = new Set();
  for (const m of module) {
    const wo = `${datei} oder lernportal.json`;
    if (!KUERZEL.test(m.kuerzel || '')) throw new Error(`${wo}: Kürzel "${m.kuerzel}" nur aus Kleinbuchstaben und Ziffern`);
    if (kuerzel.has(m.kuerzel)) throw new Error(`${wo}: Kürzel "${m.kuerzel}" steht zweimal`);
    kuerzel.add(m.kuerzel);
    if (!m.name) throw new Error(`${wo}: Modul ${m.kuerzel} ohne Name`);
    if (!gruppen.some(g => g.id === m.gruppe)) throw new Error(`${wo}: Fach "${m.gruppe}" von ${m.kuerzel} fehlt`);
    if (m.studiengaenge !== undefined && !Array.isArray(m.studiengaenge)) throw new Error(`${datei}: studiengaenge von ${m.kuerzel} als Liste angeben`);
    for (const id of m.studiengaenge || []) {
      if (!studiengaenge.some(s => s.id === id)) throw new Error(`${datei}: Studiengang "${id}" von ${m.kuerzel} fehlt in "studiengaenge"`);
    }
    // Eigene App ausserhalb des Lernportals: nur relative Adressen auf derselben Website
    if (m.adresse !== undefined && !/^\.\.?\/[^:\s]*$/.test(m.adresse)) throw new Error(`${datei}: Adresse von ${m.kuerzel} relativ angeben (mit ./ oder ../)`);
    if (m.abzeichen !== undefined && !/^[A-Z0-9]{1,4}$/.test(m.abzeichen)) throw new Error(`${datei}: Abzeichen von ${m.kuerzel} mit 1 bis 4 Grossbuchstaben oder Ziffern`);
    // Im runden Abzeichen haben höchstens vier Zeichen Platz
    if (m.abzeichen === undefined && m.kuerzel.length > 4) {
      hinweise.push(`${m.kuerzel}: Kürzel länger als 4 Zeichen, in ${datei} ein abzeichen setzen`);
      m.abzeichen = m.kuerzel.slice(0, 4).toUpperCase();
    }
    m.abzeichen ??= m.kuerzel.toUpperCase();
  }
  return { studiengaenge, stufen, gruppen, module, hinweise, verzeichnis: Boolean(v) };
}

/** Kurzname eines Moduls für Titel und Kopf: wie im Vault, wenn er ein Wort ist («Python»), sonst das Kürzel gross
 *  («AN 1 bis 3» wird «AN») */
export const markeVon = m => (m?.kurz && !/\s/.test(m.kurz) ? m.kurz : String(m?.kuerzel || '').toUpperCase());

/** Dateien, die alle Lernseiten teilen: Aussehen, Programm, Schriften, KaTeX, Zeichen */
export function gemeinsamKopieren(ziel) {
  fs.mkdirSync(path.join(ziel, 'schriften'), { recursive: true });
  for (const f of fs.readdirSync(schriftenOrdner).filter(f => f.endsWith('.woff2'))) {
    fs.copyFileSync(path.join(schriftenOrdner, f), path.join(ziel, 'schriften', f));
  }
  for (const f of ['app.css', 'app.js']) fs.copyFileSync(path.join(hier, 'seite', f), path.join(ziel, f));
  // KaTeX liegt bei der Seite (keine Anfrage an ein CDN): CSS für die beim Bau gesetzten Formeln, JS für den Trainer
  fs.mkdirSync(path.join(ziel, 'katex', 'fonts'), { recursive: true });
  for (const f of ['katex.min.css', 'katex.min.js']) fs.copyFileSync(path.join(katexOrdner, f), path.join(ziel, 'katex', f));
  for (const f of fs.readdirSync(path.join(katexOrdner, 'fonts')).filter(f => f.endsWith('.woff2'))) {
    fs.copyFileSync(path.join(katexOrdner, 'fonts', f), path.join(ziel, 'katex', 'fonts', f));
  }
  fs.copyFileSync(path.join(wurzel, 'gemeinsam', 'logo', 'app-lernen.svg'), path.join(ziel, 'zeichen.svg'));
  // Hell oder dunkel: eine Einstellung für alle Seiten von ViaTempo
  fs.copyFileSync(path.join(wurzel, 'gemeinsam', 'thema.js'), path.join(ziel, 'thema.js'));
}

/** Zeichen des Lernportals mit Farben aus CSS (--d, --m, --l, --gap), damit es hell und dunkel passt */
export function zeichenInline() {
  return fs.readFileSync(path.join(wurzel, 'gemeinsam', 'logo', 'app-lernen.svg'), 'utf8')
    .replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')
    .replace(/#0A3A4C/g, 'var(--d)').replace(/#0E6F8A/g, 'var(--m)').replace(/#68C6E0/g, 'var(--l)')
    .replace(/#FBFAF7/g, 'var(--gap)');
}
