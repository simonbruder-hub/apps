// Sprachen-App bauen: holt den Spanisch-Trainer aus einem Checkout des Study Hub und macht ihn zur Seite von ViaTempo.
// Aufruf: npm run build (node bau.mjs), gesteuert über Umgebungsvariablen:
//   STUDYHUB  Ordner des Repos study-hub; ohne STUDYHUB entsteht eine Seite «Trainer folgt» (so baut die CI)
//   AUSGABE   Zielordner, Standard dist/app
// Der Trainer bleibt eine Datei (faecher/spanisch/luecken.html, gebaut mit npm run spanisch im Study Hub). Der Bau
// ersetzt Google Fonts durch die Schriften von ViaTempo, sperrt Suchmaschinen und setzt den Knopf «Alle Apps» in den Kopf
// des Trainers (Platzhalter <!--ALLE-APPS-->, Gestaltung im Trainer). Ohne Platzhalter steht «Zurück zu ViaTempo» darüber.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hier = path.dirname(fileURLToPath(import.meta.url));
const gemeinsam = path.join(hier, '..', 'gemeinsam');
const aus = path.resolve(hier, process.env.AUSGABE || 'dist/app');
const studyhub = process.env.STUDYHUB ? path.resolve(process.env.STUDYHUB) : '';
const github = Boolean(process.env.GITHUB_ACTIONS);

const SCHRIFTEN = [
  ['Bricolage Grotesque', 'bricolage-grotesque.woff2', '200 800', 'normal'],
  ['Atkinson Hyperlegible', 'atkinson-hyperlegible-400.woff2', '400', 'normal'],
  ['Atkinson Hyperlegible', 'atkinson-hyperlegible-400-kursiv.woff2', '400', 'italic'],
  ['Atkinson Hyperlegible', 'atkinson-hyperlegible-700.woff2', '700', 'normal'],
];
const KOPF = [
  '<meta name="robots" content="noindex, nofollow">',
  '<link rel="icon" href="zeichen.svg" type="image/svg+xml">',
  '<style>' + SCHRIFTEN.map(([f, d, w, s]) => `@font-face{font-family:"${f}";src:url("schriften/${d}") format("woff2");font-weight:${w};font-style:${s};font-display:swap}`).join('')
    + '.via-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 24px;padding:8px 16px;background:var(--sunink,#1C1B17);'
    + 'font:700 15px/1.4 "Atkinson Hyperlegible",system-ui,sans-serif}.via-nav a{color:var(--sun,#FFCD2E);text-underline-offset:3px}'
    + '.via-nav a:focus-visible{outline:3px solid var(--sun,#FFCD2E);outline-offset:2px}</style>',
].join('\n');
const NAV = '<nav class="via-nav" aria-label="ViaTempo"><a href="../../">Zurück zu ViaTempo</a></nav>';
// Gleicher Knopf wie in den anderen Apps: Symbol «grid» von Lucide (ISC-Lizenz), Name für Screenreader und als Tooltip
const PLATZ = '<!--ALLE-APPS-->';
export const ALLE_APPS = '<a class="alle-apps" href="../../" title="Alle Apps"><svg viewBox="0 0 24 24" aria-hidden="true">'
  + '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/>'
  + '<rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg><span>Alle Apps</span></a>';

/** Trainer zur Seite von ViaTempo machen; wirft bei einer Datei, die nicht passt */
export function einbauen(html, warn = () => {}) {
  for (const tag of ['</head>', '<body>', '</body>']) {
    if (html.split(tag).length !== 2) throw new Error(`${tag} muss genau einmal vorkommen`);
  }
  const ohneFonts = html.replace(/<link[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\n?/g, '');
  const fremd = [...ohneFonts.matchAll(/<(?:link|script|img|iframe)\b[^>]*\s(?:src|href)="(?:https?:)?\/\/[^"]*"/g)].map(m => m[0]);
  if (fremd.length) throw new Error(`lädt von fremden Servern: ${fremd.join(', ')}`);
  for (const f of ['Lexend']) if (ohneFonts.includes(f)) warn(`Die Schrift ${f} gibt es hier nicht, der Browser nimmt eine Ersatzschrift`);
  const platz = ohneFonts.split(PLATZ).length - 1;
  if (platz > 1) throw new Error(`${PLATZ} darf höchstens einmal vorkommen`);
  const mitKopf = ohneFonts.replace('</head>', () => `${KOPF}\n</head>`);
  if (platz === 1) return mitKopf.replace(PLATZ, () => ALLE_APPS);
  warn(`Der Trainer hat keinen Platz für «Alle Apps» (${PLATZ} im Kopf), die Seite zeigt darüber «Zurück zu ViaTempo»`);
  return mitKopf.replace('<body>', () => `<body>\n${NAV}`);
}

function platzhalter() {
  return `<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sprachen</title>
${KOPF}
<style>:root{color-scheme:light dark;--bg:light-dark(#FBFAF7,#12110E);--ink:light-dark(#1C1B17,#F1EDE3);--muted:light-dark(#5E594C,#B3AC9C);--sun:light-dark(#FFCD2E,#3A2D00);--sunink:light-dark(#1C1B17,#FFD95C)}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 "Atkinson Hyperlegible",system-ui,sans-serif}
main{max-width:640px;margin:0 auto;padding:48px 16px}h1{font:600 36px/1.1 "Bricolage Grotesque",system-ui,sans-serif;margin:0 0 12px}p{color:var(--muted)}</style>
</head>
<body>
${NAV}
<main><h1>Spanisch-Trainer</h1><p>Der Trainer kommt mit dem nächsten Bau der Website.</p></main>
</body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const warn = text => console.log(github ? `::warning::${text}` : `Warnung: ${text}`);
  fs.rmSync(aus, { recursive: true, force: true });
  fs.mkdirSync(path.join(aus, 'schriften'), { recursive: true });
  for (const [, d] of SCHRIFTEN) fs.copyFileSync(path.join(gemeinsam, 'schriften', d), path.join(aus, 'schriften', d));
  fs.copyFileSync(path.join(gemeinsam, 'schriften', 'OFL.txt'), path.join(aus, 'schriften', 'OFL.txt'));
  fs.copyFileSync(path.join(gemeinsam, 'logo', 'app-sprachen.svg'), path.join(aus, 'zeichen.svg'));
  const quelle = studyhub ? path.join(studyhub, 'faecher', 'spanisch', 'luecken.html') : '';
  if (quelle && fs.existsSync(quelle)) {
    fs.writeFileSync(path.join(aus, 'index.html'), einbauen(fs.readFileSync(quelle, 'utf8'), warn));
    console.log(`Sprachen in ${path.relative(hier, aus)}: Spanisch-Trainer aus ${quelle}`);
  } else {
    if (studyhub) warn(`STUDYHUB=${studyhub}: faecher/spanisch/luecken.html fehlt, die Seite zeigt «Trainer folgt»`);
    fs.writeFileSync(path.join(aus, 'index.html'), platzhalter());
    console.log(`Sprachen in ${path.relative(hier, aus)}: nur die Seite «Trainer folgt»${studyhub ? '' : ' (ohne STUDYHUB)'}`);
  }
}
