// Gemeinsame Teile für bau.mjs (eine Lernseite) und bau-app.mjs (ganzes Lernportal): Pfade, Modulkatalog,
// Dateien, die alle Seiten teilen, und das Zeichen des Lernportals.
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

/** Modulkatalog: Obergruppen und Module, die die App zeigt (module.json oder KATALOG) */
export function katalog() {
  const pfad = path.resolve(hier, process.env.KATALOG || 'module.json');
  const k = JSON.parse(fs.readFileSync(pfad, 'utf8'));
  if (!Array.isArray(k.gruppen) || !Array.isArray(k.module)) throw new Error(`${pfad}: "gruppen" und "module" fehlen`);
  k.studiengaenge ??= [];
  if (!Array.isArray(k.studiengaenge) || !k.studiengaenge.every(s => /^[a-z0-9]+$/.test(s?.id || '') && s.kurz && s.name)) {
    throw new Error(`${pfad}: jeder Studiengang braucht id (Kleinbuchstaben und Ziffern), kurz und name`);
  }
  const kuerzel = new Set();
  for (const m of k.module) {
    if (!/^[a-z0-9]+$/.test(m.kuerzel || '')) throw new Error(`${pfad}: Kürzel "${m.kuerzel}" nur aus Kleinbuchstaben und Ziffern`);
    if (kuerzel.has(m.kuerzel)) throw new Error(`${pfad}: Kürzel "${m.kuerzel}" steht zweimal`);
    kuerzel.add(m.kuerzel);
    if (!k.gruppen.some(g => g.id === m.gruppe)) throw new Error(`${pfad}: Gruppe "${m.gruppe}" von ${m.kuerzel} fehlt`);
    if (m.studiengaenge !== undefined && !Array.isArray(m.studiengaenge)) throw new Error(`${pfad}: studiengaenge von ${m.kuerzel} als Liste angeben`);
    for (const id of m.studiengaenge || []) {
      if (!k.studiengaenge.some(s => s.id === id)) throw new Error(`${pfad}: Studiengang "${id}" von ${m.kuerzel} fehlt in "studiengaenge"`);
    }
    // Eigene App ausserhalb des Lernportals: nur relative Adressen auf derselben Website
    if (m.adresse !== undefined && !/^\.\.?\/[^:\s]*$/.test(m.adresse)) throw new Error(`${pfad}: Adresse von ${m.kuerzel} relativ angeben (mit ./ oder ../)`);
    if (m.abzeichen !== undefined && !/^[A-Z0-9]{1,4}$/.test(m.abzeichen)) throw new Error(`${pfad}: Abzeichen von ${m.kuerzel} mit 1 bis 4 Grossbuchstaben oder Ziffern`);
  }
  return k;
}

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
