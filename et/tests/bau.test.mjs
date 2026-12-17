// Bau der ET-App mit dem erfundenen Modul demo (tests/vault): Dateien, Inhalte, Modulwahl, Fehlerfälle.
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
  assert.match(voll.log, /demo, 2 Module bald/);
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
  // ordnet zu, ohne Nummer gilt das Kapitel. «(Labor)» am Ende des Titels: zählt nur fürs Labor
  assert.deepEqual(daten.themen, [
    { id: '1', kurz: '1', name: 'Ohmsches Gesetz', kapitel: 1 },
    { id: '2', kurz: '2', name: 'Reihenschaltung', kapitel: 2, labor: true },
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
  assert.match(gen, /Tests der ET-App \(Skript\), im Format/);
});

test('Namen aus allen Modulen und aus lernportal.json fallen überall weg, «ersatz» setzt ein neutrales Wort ein', () => {
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'et-vault-'));
  fs.cpSync(vault, kopie, { recursive: true });
  const start = path.join(kopie, 'notizen', 'demo', '00_start.md');
  fs.writeFileSync(start, fs.readFileSync(start, 'utf8').replace(/^personen: .*$/m, '$&\nersatz: [Testperson = Grundlagen]'));
  fs.mkdirSync(path.join(kopie, 'notizen', 'anderes'));
  fs.writeFileSync(path.join(kopie, 'notizen', 'anderes', '00_start.md'), '---\npersonen: [R. Fremdling]\n---\n# anderes\n');
  fs.writeFileSync(path.join(kopie, 'lernportal.json'), JSON.stringify({ namen: ['Zusatzling'] }));
  fs.appendFileSync(path.join(kopie, 'notizen', 'demo', 'k1_ohm', 'k1_ohm.md'), '\n## Merkkern Teil Testperson\n\n'
    + 'Skript Teil Testperson, Folien Probeling, Übung Fremdling und Zusatzling. Siehe `testperson_beispiele` und `probeling_werte`.\n');
  const r = bauen({ VAULT: kopie });
  assert.equal(r.status, 0, r.log);
  assert.doesNotMatch(r.log, /Warnung/);
  const json = lies(r.aus, 'demo/daten.json');
  assert.doesNotMatch(json + lies(r.aus, 'demo/trainer/gen.js'), /testperson|probeling|fremdling|zusatzling/i);
  const html = JSON.parse(json).kapitel[0].html;
  assert.match(html, /<h2 id="a-merkkern-teil-grundlagen">Merkkern Teil Grundlagen<\/h2>/);
  assert.match(html, /Skript Teil Grundlagen, Folien, Übung\. Siehe <code>grundlagen_beispiele<\/code> und <code>_werte<\/code>\./);
  // Ist die Liste kaputt, fehlt das Modul lieber, und ihr Inhalt kommt nicht ins Protokoll
  fs.writeFileSync(path.join(kopie, 'lernportal.json'), '{"namen": ["Zusatzling",');
  const kaputt = bauen({ VAULT: kopie });
  assert.equal(kaputt.status, 0, kaputt.log);
  assert.ok(!fs.existsSync(path.join(kaputt.aus, 'demo', 'daten.json')));
  assert.match(kaputt.log, /demo: Bau fehlgeschlagen, das Modul fehlt auf der Website \(lernportal\.json im Vault ist kein gültiges JSON\)/);
  assert.doesNotMatch(kaputt.log, /Zusatzling/);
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
  assert.match(h, /<span class="neben termin" hidden>Test 1: Gleichstrom · /, 'Termin erst, wenn jemand die Prüfung einträgt');
  assert.match(h, />Elektrotechnik und Elektronik</);
  assert.match(h, />Mathematik</);
  assert.doesNotMatch(h, />Physik</, 'Gruppe ohne Modul erscheint nicht');
  assert.match(h, /Modul ohne Notizen<\/span><span class="neben">Notizen folgen/);
  assert.match(h, /Modul nur mit Login<\/span><span class="neben">später mit Login/);
  assert.match(h, /Stand der Notizen: 01\.12\.2026/);
});

test('Ohne Vault entsteht nur die Modulwahl, alle Module auf bald', () => {
  const { aus, log, status } = bauen({ VAULT: '' });
  assert.equal(status, 0, log);
  assert.match(log, /nur die Modulwahl \(ohne VAULT\), 3 Module bald/);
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

test('Der Katalog der Website nennt nur offene Module mit Gruppe', () => {
  const k = JSON.parse(fs.readFileSync(path.join(et, 'module.json'), 'utf8'));
  for (const m of k.module) {
    assert.match(m.kuerzel, /^[a-z0-9]+$/);
    assert.ok(k.gruppen.some(g => g.id === m.gruppe), m.kuerzel);
  }
});

test('Formelsammlung aus formeln.md: Bereiche mit Themen und Labor, Zeichen, Hinweis mit Link, ohne Namen und Leiste', () => {
  const F = daten.formeln;
  assert.equal(F.stand, '2026-11-30');
  assert.equal(F.einleitung, '<p>Erfundene Formeln für die Tests. Strom in Pfeilrichtung positiv.</p>\n');
  assert.deepEqual(F.bereiche.map(b => [b.nr, b.titel, b.th, !!b.labor]),
    [['1', 'Ohmsches Gesetz', ['1'], false], ['2', 'Reihenschaltung', ['2'], true], ['', 'Konstanten', undefined, false]]);
  assert.equal(F.bereiche[1].text, '<p>Gemessen im Labor, nicht an der Prüfung.</p>\n');
  const [widerstand, leistung] = F.bereiche[0].karten;
  assert.deepEqual(widerstand.formeln.map(f => f.name), ['Ohmsches Gesetz', 'Leitwert']);
  assert.match(widerstand.formeln[0].html, /^<span class="fb">.*class="katex/s);
  // Zeichen: umbrochene Zeile gehört dazu, Semikolon nur ausserhalb von $...$ trennt
  assert.deepEqual(widerstand.zeichen.map(z => z.t), ['Spannung in V', 'Widerstand in Ω', 'Strom in A', 'Leitwert in S']);
  assert.match(widerstand.zeichen[0].z, /^<span class="fi">.*katex/s);
  assert.deepEqual(F.bereiche[1].karten[0].zeichen.map(z => z.t), ['Widerstände in Ω', 'Spannungen in V']);
  assert.equal(widerstand.hinweis, 'Gilt für lineare Widerstände, siehe <a href="#kapitel-1">Kapitel 1</a>.');
  assert.equal(leistung.hinweis, '');
  const ids = F.bereiche.flatMap(b => b.karten.flatMap(k => k.formeln.map(f => f.id)));
  assert.equal(ids.length, 7);
  assert.equal(new Set(ids).size, 7);
  assert.ok(ids.every(id => /^f-[0-9a-f]{8}$/.test(id)), ids.join(' '));
  assert.doesNotMatch(JSON.stringify(F), /probeling|\[Start\]|fallenliste/i);
  assert.match(voll.log, /Formeln 7/);
});

test('Fehler in formeln.md geben Warnungen, der Rest kommt trotzdem auf die Seite', () => {
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'et-vault-'));
  fs.cpSync(vault, kopie, { recursive: true });
  fs.appendFileSync(path.join(kopie, 'notizen', 'demo', 'formeln.md'), '\n## 9 Gibt es nicht\n\n### Leer\n\nEine lose Zeile.\n\n'
    + '### Doppelt\n\n- Gleich: $a = b$\n- Gleich: $b = a$\n\nZeichen: a Länge in m\n');
  const r = bauen({ VAULT: kopie });
  assert.equal(r.status, 0, r.log);
  for (const w of ['Bereich «9 Gibt es nicht» passt zu keinem Thema (Nummer 9)',
    'Zeile «Eine lose Zeile.» in Karte «Leer» ist keine Formel, kein Zeichen und kein Hinweis', 'Karte «Leer» hat keine Formel',
    'Name «Gleich» zweimal in Karte «Doppelt»', 'Zeichen «a Länge in m» in Karte «Doppelt» beginnt nicht mit $...$']) {
    assert.ok(r.log.includes(`Warnung: demo: Formeln: ${w}`), `${w}\n${r.log}`);
  }
  const F = JSON.parse(lies(r.aus, 'demo/daten.json')).formeln;
  assert.equal(F.bereiche.length, 4);
  const [eins, zwei] = F.bereiche[3].karten[1].formeln;
  assert.notEqual(eins.id, zwei.id);
  // Ohne formeln.md fehlt nur der Bereich
  fs.rmSync(path.join(kopie, 'notizen', 'demo', 'formeln.md'));
  const ohne = bauen({ VAULT: kopie });
  assert.equal(ohne.status, 0, ohne.log);
  assert.equal(JSON.parse(lies(ohne.aus, 'demo/daten.json')).formeln, null);
  assert.doesNotMatch(ohne.log, /Warnung/);
});
