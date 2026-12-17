// Bau der Sprachen-App mit dem erfundenen Trainer (tests/studyhub): Einbau, Schriften, Platzhalter, Fehler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { einbauen } from '../bau.mjs';

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const studyhub = path.join(app, 'tests', 'studyhub');

function bauen(env) {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'sprachen-'));
  const r = spawnSync(process.execPath, ['bau.mjs'], { cwd: app, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', AUSGABE: aus, ...env } });
  return { aus, log: r.stdout + r.stderr, status: r.status, html: fs.existsSync(path.join(aus, 'index.html')) ? fs.readFileSync(path.join(aus, 'index.html'), 'utf8') : '' };
}

test('Trainer aus dem Study Hub: gesperrt für Suchmaschinen, ohne Google Fonts, mit Weg zurück', () => {
  const { aus, log, status, html } = bauen({ STUDYHUB: studyhub });
  assert.equal(status, 0, log);
  assert.doesNotMatch(log, /Warnung/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/);
  assert.match(html, /<h1>Prüfungstrainer Test<\/h1><a class="alle-apps" href="\.\.\/\.\.\/" title="Alle Apps"><svg viewBox="0 0 24 24" aria-hidden="true">/);
  assert.doesNotMatch(html, /ALLE-APPS|<nav class="via-nav"/);
  assert.match(html, /@font-face\{font-family:"Bricolage Grotesque";src:url\("schriften\/bricolage-grotesque.woff2"\)/);
  for (const f of ['zeichen.svg', 'schriften/bricolage-grotesque.woff2', 'schriften/atkinson-hyperlegible-400.woff2', 'schriften/atkinson-hyperlegible-700.woff2', 'schriften/OFL.txt']) {
    assert.ok(fs.existsSync(path.join(aus, f)), f);
  }
  assert.match(html, /<title>Prüfungstrainer Test<\/title>/, 'der Trainer bleibt sonst unverändert');
});

test('Ohne Study Hub entsteht die Seite «Trainer folgt»', () => {
  const { log, status, html } = bauen({ STUDYHUB: '' });
  assert.equal(status, 0, log);
  assert.match(log, /nur die Seite «Trainer folgt» \(ohne STUDYHUB\)/);
  assert.match(html, /noindex, nofollow/);
  assert.match(html, /Zurück zu ViaTempo/);
});

test('Fehlt der Trainer im Study Hub, warnt der Bau und zeigt «Trainer folgt»', () => {
  const { log, status, html } = bauen({ STUDYHUB: fs.mkdtempSync(path.join(os.tmpdir(), 'leer-')) });
  assert.equal(status, 0, log);
  assert.match(log, /Warnung: .*luecken.html fehlt/);
  assert.match(html, /kommt mit dem nächsten Bau/);
});

test('Trainer ohne Platz für «Alle Apps»: Warnung und die Zeile «Zurück zu ViaTempo» darüber', () => {
  const warnungen = [];
  const html = einbauen('<html><head></head><body><header>Kopf</header></body></html>', w => warnungen.push(w));
  assert.match(warnungen.join(), /keinen Platz für «Alle Apps»/);
  assert.match(html, /<body>\n<nav class="via-nav" aria-label="ViaTempo"><a href="\.\.\/\.\.\/">Zurück zu ViaTempo<\/a><\/nav><header>/);
  assert.doesNotMatch(html, /class="alle-apps"/);
  assert.throws(() => einbauen('<html><head></head><body><!--ALLE-APPS--><!--ALLE-APPS--></body></html>'), /höchstens einmal/);
});

test('Einbau prüft die Hülle und fremde Server', () => {
  assert.throws(() => einbauen('<html><head></head><body></body><body></body></html>'), /<body> muss genau einmal/);
  assert.throws(() => einbauen('<html><head><script src="https://cdn.example.org/x.js"></script></head><body></body></html>'), /fremden Servern/);
  const warnungen = [];
  einbauen('<html><head><style>body{font-family:Lexend}</style></head><body></body></html>', w => warnungen.push(w));
  assert.match(warnungen.join(), /Lexend/);
});
