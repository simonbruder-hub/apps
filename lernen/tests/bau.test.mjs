// Bau des Lernportals mit dem erfundenen Modul demo (tests/vault): Dateien, Inhalte, Modulwahl, Fehlerfälle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const et = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const vault = path.join(et, 'tests', 'vault');
const katalog = path.join(et, 'tests', 'module.json');

function bauen(env) {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'et-'));
  const r = spawnSync(process.execPath, ['bau-app.mjs'], {
    cwd: et, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', KATALOG: katalog, AUSGABE: aus, ...env },
  });
  return { aus, log: r.stdout + r.stderr, status: r.status };
}
const lies = (aus, f) => fs.readFileSync(path.join(aus, f), 'utf8');

const voll = bauen({ VAULT: vault });
const daten = JSON.parse(lies(voll.aus, 'demo/daten.json'));

test('Bau mit Vault läuft ohne Warnung', () => {
  assert.equal(voll.status, 0, voll.log);
  assert.doesNotMatch(voll.log, /Warnung|Fehler|::(warning|error)::/);
  assert.match(voll.log, /demo, 2 Module bald, verlinkt: sprache/);
});

test('Gemeinsame Dateien liegen einmal oben, das Modul hat Seite, Daten und Trainer', () => {
  for (const f of ['index.html', 'app.css', 'app.js', 'start.js', 'zeichen.svg', 'katex/katex.min.css', 'katex/katex.min.js',
    'demo/index.html', 'demo/daten.json', 'demo/trainer/gen.js']) {
    assert.ok(fs.existsSync(path.join(voll.aus, f)), f);
  }
  assert.ok(fs.readdirSync(path.join(voll.aus, 'schriften')).some(f => f.endsWith('.woff2')));
  assert.ok(!fs.existsSync(path.join(voll.aus, 'demo', 'app.css')), 'Modul ohne eigene Kopie der gemeinsamen Dateien');
  assert.ok(!fs.existsSync(path.join(voll.aus, 'leer')), 'Modul ohne Notizen ohne Ordner');
});

test('Seiten sind für Suchmaschinen gesperrt und laden nichts von fremden Servern', () => {
  for (const f of ['index.html', 'demo/index.html']) {
    const h = lies(voll.aus, f);
    assert.match(h, /<meta name="robots" content="noindex, nofollow">/, f);
    assert.doesNotMatch(h, /(?:src|href)="(?:https?:)?\/\//, f);
  }
});

test('«Alle Apps» führt von jeder Seite zu ViaTempo, der Pfeil der Lernseite zur Modulwahl', () => {
  assert.match(lies(voll.aus, 'index.html'), /<a class="alle-apps" href="\.\.\/\.\.\/" title="Alle Apps">/);
  const modul = lies(voll.aus, 'demo/index.html');
  assert.match(modul, /<a class="zurueck" href="\.\.\/" aria-label="Alle Module"/);
  assert.match(modul, /<a class="alle-apps" href="\.\.\/\.\.\/\.\.\/" title="Alle Apps">/);
  assert.match(modul, /<symbol id="i-grid"/);
});

test('Inhalte aus den Notizen: Karten, Quiz mit Schlüssel, Kapitel, Fallen, Generalprobe, Trainer', () => {
  assert.equal(daten.modul.kuerzel, 'demo');
  assert.equal(daten.pruefung.datum, '2100-01-01');
  assert.equal(daten.karten.length, 5);
  assert.deepEqual([...new Set(daten.karten.map(k => k.gruppe))], ['Grundlagen', 'Leistung', '2.1 Gesamtwiderstand', '2.2 Spannungsteiler']);
  const quiz = daten.quiz.find(q => q.id === 'k1-quiz_1');
  assert.equal(quiz.minuten, 10);
  assert.deepEqual(quiz.fragen.map(f => f.loesung), ['B', 'C', ['R', 'F', 'R', 'F']]);
  assert.equal(quiz.fragen[2].typ, 'kprim');
  assert.ok(daten.quiz.some(q => q.id === 'generalprobe' && q.fragen.length === 3));
  const k = daten.kapitel[0];
  assert.equal(k.titel, 'Ohmsches Gesetz');
  assert.ok(k.merkkern && k.fallen && k.schnelltests);
  assert.match(k.html, /class="katex/);
  assert.equal(daten.eigeneFallen.length, 1, 'leere Zeilen der Fallenliste fallen weg');
  assert.equal(daten.trainer.themen.length, 2);
  assert.doesNotMatch(JSON.stringify(daten), /Nie committen/, 'quellen/ kommt nicht auf die Seite');
});

test('Themen aus den Nummern der Abschnitte, Karten, Fragen und Trainer gehören zu einem Thema', () => {
  // Ein Kapitel mit nur einer Nummer (1.1, 1.2) ist ein Thema; die Nummer am Anfang von Gruppe, Teil oder Quelle
  // ordnet zu, ohne Nummer gilt das Kapitel
  assert.deepEqual(daten.themen, [
    { id: '1', kurz: '1', name: 'Ohmsches Gesetz', kapitel: 1 },
    { id: '2', kurz: '2', name: 'Reihenschaltung', kapitel: 2 },
  ]);
  assert.deepEqual(daten.karten.map(k => k.th.join()), ['1', '1', '1', '2', '2']);
  assert.deepEqual(daten.quiz.find(q => q.id === 'k1-quiz_1').fragen.map(f => f.th.join()), ['1', '1', '1']);
  assert.deepEqual(daten.quiz.find(q => q.id === 'generalprobe').fragen.map(f => f.th.join()), ['1', '1', '2']);
  assert.deepEqual(daten.trainer.themen.map(t => t.th.join()), ['1', '2']);
});

test('Namen aus «personen» kommen nicht auf die Seite, der Text bleibt lesbar', () => {
  const gen = lies(voll.aus, 'demo/trainer/gen.js');
  for (const f of ['index.html', 'demo/index.html', 'demo/daten.json', 'demo/trainer/gen.js']) {
    assert.doesNotMatch(lies(voll.aus, f), /Testperson|Probeling/, f);
  }
  assert.equal(daten.pruefung.titel, 'Test 1: Gleichstrom');
  assert.ok(daten.pruefung.zeilen.some(z => z[0] === 'Form' && z[1] === 'Multiple Choice'));
  assert.match(daten.kapitel[0].html, /Nach den Folien und dem Skript\. Werte wie in Tabelle 2\./);
  assert.match(gen, /Tests des Lernportals \(Skript\), im Format/);
});

test('Eine Form wie «N. Name» ohne Eintrag in «personen» gibt eine Warnung, auf GitHub ohne den Namen', () => {
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'et-vault-'));
  fs.cpSync(vault, kopie, { recursive: true });
  fs.appendFileSync(path.join(kopie, 'notizen', 'demo', 'k1_ohm', 'k1_ohm.md'), '\nErgänzt nach Unterlagen von Z. Unbekannt, bei 20 °C. Kalt geht es auch.\n');
  const github = bauen({ VAULT: kopie, GITHUB_ACTIONS: 'true' });
  assert.equal(github.status, 0, github.log);
  assert.match(github.log, /::warning::demo: ein möglicher Name \(Initial und Nachname\) in daten\.json/);
  assert.doesNotMatch(github.log, /Unbekannt/);
  const lokal = bauen({ VAULT: kopie });
  assert.match(lokal.log, /Warnung: demo: ein möglicher Name .*: Z\. Unbekannt$/m);
});

const liste = aus => JSON.parse(lies(aus, 'sw.js').match(/^const LISTE = (.*);$/m)[1]);

test('Installieren: Manifest mit Icons, beide Seiten verweisen darauf und färben die Leiste hell und dunkel', () => {
  const manifest = JSON.parse(lies(voll.aus, 'manifest.webmanifest'));
  assert.deepEqual([manifest.start_url, manifest.scope, manifest.display], ['./', './', 'standalone']);
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(voll.aus, icon.src)), icon.src);
  assert.ok(manifest.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'));
  for (const [f, vor] of [['index.html', ''], ['demo/index.html', '../']]) {
    const h = lies(voll.aus, f);
    assert.ok(h.includes(`<link rel="manifest" href="${vor}manifest.webmanifest">`), f);
    assert.ok(h.includes(`<link rel="apple-touch-icon" href="${vor}apple-touch-icon.png">`), f);
    assert.ok(fs.existsSync(path.join(voll.aus, 'apple-touch-icon.png')));
    assert.match(h, /<meta name="theme-color" content="#0E1316" media="\(prefers-color-scheme: dark\)" data-thema-farbe="dark">/, f);
  }
});

test('Offline: der Service Worker kennt die Grunddateien und die Dateien jedes Moduls', () => {
  const l = liste(voll.aus);
  assert.match(l.version, /^[0-9a-f]{16}$/);
  assert.deepEqual(l.module, { demo: ['demo/', 'demo/daten.json', 'demo/trainer/gen.js'] });
  for (const f of ['./', 'app.js', 'app.css', 'start.js', 'thema.js', 'zeichen.svg', 'manifest.webmanifest',
    'katex/katex.min.css', 'katex/katex.min.js']) assert.ok(l.grund.includes(f), f);
  assert.ok(l.grund.some(f => f.startsWith('katex/fonts/')) && l.grund.some(f => f.startsWith('schriften/')));
  assert.ok(!l.grund.includes('sw.js') && !l.grund.some(f => f.endsWith('.png') || f.startsWith('demo/')));
  for (const f of [...l.grund, ...l.module.demo]) {
    assert.ok(fs.existsSync(path.join(voll.aus, f.endsWith('/') ? path.join(f, 'index.html') : f)), f);
  }
  // Für den Haken in der Modulwahl: gleicher Speicher wie im Service Worker, die Dateien stehen an der Zeile
  const name = /const SPEICHER = '([^']+)'/;
  assert.equal(lies(voll.aus, 'sw.js').match(name)[1], lies(voll.aus, 'start.js').match(name)[1]);
  assert.match(lies(voll.aus, 'index.html'), /data-dateien="demo\/ demo\/daten\.json demo\/trainer\/gen\.js"/);
});

test('Fassung des Service Workers: gleicher Inhalt gleich, neue Notizen neu', () => {
  assert.equal(liste(bauen({ VAULT: vault }).aus).version, liste(voll.aus).version);
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'et-vault-'));
  fs.cpSync(vault, kopie, { recursive: true });
  fs.appendFileSync(path.join(kopie, 'notizen', 'demo', 'k1_ohm', 'k1_ohm.md'), '\nNeuer Satz in den Notizen.\n');
  assert.notEqual(liste(bauen({ VAULT: kopie }).aus).version, liste(voll.aus).version);
  const ohne = liste(bauen({ VAULT: '' }).aus);
  assert.deepEqual(ohne.module, {});
  assert.ok(ohne.grund.includes('./'));
});

test('Modulwahl: Gruppen mit Modulen, Termin, bald und Login', () => {
  const h = lies(voll.aus, 'index.html');
  assert.match(h, /href="demo\/"[^>]*data-kuerzel="demo"[^>]*data-datum="2100-01-01"/);
  assert.match(h, />Elektrotechnik und Elektronik</);
  assert.match(h, />Mathematik</);
  assert.doesNotMatch(h, />Physik</, 'Gruppe ohne Modul erscheint nicht');
  assert.match(h, /Modul ohne Notizen<\/span><span class="neben">Notizen folgen/);
  assert.match(h, /Modul nur mit Login<\/span><span class="neben">später mit Login/);
  assert.match(h, /Stand der Notizen: 01\.12\.2026/);
});

test('Modulwahl: Studiengänge als Filter, jedes Modul einmal unter seinem Fach', () => {
  const h = lies(voll.aus, 'index.html');
  assert.match(h, /<label for="studiengang">Mein Studiengang<\/label><select id="studiengang"><option value="">Alle Studiengänge<\/option><option value="aaa">Studiengang A \(erfunden\) \(AAA\)<\/option>/);
  assert.match(h, /<a class="zeile" href="demo\/"[^>]* data-studiengaenge="aaa">/);
  assert.match(h, /<div class="zeile aus" data-studiengaenge="bbb">/);
  assert.match(h, /<div class="zeile aus" data-studiengaenge="">.*Modul nur mit Login/, 'ohne Angabe für alle');
  assert.equal(h.match(/data-studiengaenge=/g).length, 4);
});

test('Modulwahl: eine Sprache mit eigener App steht unter Sprachen und ist nur verlinkt', () => {
  const h = lies(voll.aus, 'index.html');
  assert.match(h, /<h2 id="g-sprachen">Sprachen<\/h2><ul class="liste"><li><a class="zeile" href="\.\.\/sprache\/" data-extern data-studiengaenge=""><span class="rund kuerzel sprachen">XX<\/span>/);
  assert.match(h, /Sprache \(erfunden\)<\/span><span class="neben inhalt">Trainer mit eigener App<\/span><span class="neben offline-text" hidden>Ohne Netz nicht verfügbar/);
  assert.ok(!fs.existsSync(path.join(voll.aus, 'sprache')), 'das Lernportal baut sie nicht');
  const sw = lies(voll.aus, 'sw.js');
  assert.doesNotMatch(sw, /sprache/, 'der Service Worker speichert sie nicht');
});

test('Katalog der Website: ein Studiengang ohne Filter, Spanisch verlinkt die Sprachen-App', () => {
  const { aus, log, status } = bauen({ VAULT: '', KATALOG: path.join(et, 'module.json') });
  assert.equal(status, 0, log);
  assert.match(log, /4 Module bald, verlinkt: spanisch/);
  const h = lies(aus, 'index.html');
  assert.doesNotMatch(h, /id="studiengang"/, 'Filter erst ab zwei Studiengängen');
  assert.match(h, /<a class="zeile" href="\.\.\/\.\.\/sprachen\/app\/" data-extern data-studiengaenge=""><span class="rund kuerzel sprachen">ES<\/span>/);
  assert.match(h, /data-studiengaenge="eit"/);
});

test('Ohne Vault entsteht nur die Modulwahl, alle Module auf bald', () => {
  const { aus, log, status } = bauen({ VAULT: '' });
  assert.equal(status, 0, log);
  assert.match(log, /nur die Modulwahl \(ohne VAULT\), 3 Module bald, verlinkt: sprache/);
  assert.ok(!fs.existsSync(path.join(aus, 'demo')));
  assert.doesNotMatch(lies(aus, 'index.html'), /href="demo\/"/);
});

test('Scheitert ein Modul, fehlt nur dieses und der Bau meldet den Fehler', () => {
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'et-vault-'));
  fs.cpSync(vault, kopie, { recursive: true });
  fs.appendFileSync(path.join(kopie, 'demo', 'web', 'generalprobe', 'aufgaben.py'), '\nFRAGEN = [\n');
  const { aus, log, status } = bauen({ VAULT: kopie });
  assert.equal(status, 0, log);
  assert.match(log, /Fehler: demo: Bau fehlgeschlagen/);
  assert.ok(!fs.existsSync(path.join(aus, 'demo')));
  assert.match(lies(aus, 'index.html'), /gerade nicht verfügbar/);
});

test('Ein falsches Kürzel im Katalog bricht den Bau ab', () => {
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'et-kat-')), 'module.json');
  fs.writeFileSync(datei, JSON.stringify({ gruppen: [{ id: 'g', name: 'G' }], module: [{ kuerzel: 'Demo!', name: 'X', gruppe: 'g' }] }));
  const { status, log } = bauen({ VAULT: '', KATALOG: datei });
  assert.notEqual(status, 0);
  assert.match(log, /Kürzel "Demo!"/);
});

test('Fehler im Katalog: unbekannter Studiengang, Adresse auf einen fremden Server, doppeltes Kürzel', () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'et-kat-'));
  const fall = (name, k, meldung) => {
    const datei = path.join(ordner, `${name}.json`);
    fs.writeFileSync(datei, JSON.stringify({ gruppen: [{ id: 'g', name: 'G' }], ...k }));
    const { status, log } = bauen({ VAULT: '', KATALOG: datei });
    assert.notEqual(status, 0, name);
    assert.match(log, meldung, name);
  };
  fall('studiengang', { studiengaenge: [{ id: 'a', kurz: 'A', name: 'A' }], module: [{ kuerzel: 'x', name: 'X', gruppe: 'g', studiengaenge: ['b'] }] }, /Studiengang "b" von x fehlt/);
  fall('adresse', { module: [{ kuerzel: 'x', name: 'X', gruppe: 'g', adresse: 'https://example.org/' }] }, /Adresse von x relativ/);
  fall('doppelt', { module: [{ kuerzel: 'x', name: 'X', gruppe: 'g' }, { kuerzel: 'x', name: 'Y', gruppe: 'g' }] }, /Kürzel "x" steht zweimal/);
});

test('Der Katalog der Website nennt nur offene Module mit Gruppe', () => {
  const k = JSON.parse(fs.readFileSync(path.join(et, 'module.json'), 'utf8'));
  for (const m of k.module) {
    assert.match(m.kuerzel, /^[a-z0-9]+$/);
    assert.ok(k.gruppen.some(g => g.id === m.gruppe), m.kuerzel);
  }
});
