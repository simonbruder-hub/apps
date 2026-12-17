// ET-App im Browser, mit dem erfundenen Modul demo: Barrierefreiheit, Modulwahl und die Bereiche einer Lernseite.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function fehlerSammeln(page) {
  const fehler = [];
  page.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  page.on('pageerror', e => fehler.push(e.message));
  return fehler;
}

async function pruefen(page, fehler) {
  await page.evaluate(() => document.fonts.ready);
  // Erst nach den Einblendungen prüfen (zum Beispiel .erklaerung in 300 ms): halb durchsichtiger Text hätte zu wenig
  // Kontrast. Endlose Animationen (Zeichen im Kopf) zählen nicht.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.effect && a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const ergebnis = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(ergebnis.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(fehler).toEqual([]);
}

// Navigation oben (Laptop) oder unten (Handy), je nachdem, welche sichtbar ist
const bereich = (page, name) => page.locator(`a[data-tab="${name}"]:visible`).first();

for (const schema of ['light', 'dark']) {
  const wie = schema === 'light' ? 'hell' : 'dunkel';

  test(`Modulwahl ${wie}: axe, Gruppen und nächste Prüfung`, async ({ page }) => {
    const fehler = fehlerSammeln(page);
    await page.emulateMedia({ colorScheme: schema });
    // Eingetragene Prüfung: Band mit der nächsten Prüfung, Tage in der Zeile des Moduls
    await page.addInitScript(() => localStorage.setItem('lernen-demo-pruefung', JSON.stringify({ datum: '2100-01-01' })));
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modul wählen');
    await expect(page.getByRole('heading', { name: 'Elektrotechnik und Elektronik' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Physik' })).toHaveCount(0);
    await expect(page.locator('#naechste')).toBeVisible();
    await expect(page.locator('#naechste-was')).toHaveText(/DEMO/);
    await expect(page.locator('a.zeile[href="demo/"] .tage')).toHaveText(/in \d+ Tagen/);
    await expect(page.locator('.zeile.aus')).toHaveCount(2);
    await pruefen(page, fehler);
  });

  test(`Lernseite ${wie}: axe auf Start, Karten, Formeln, Quiz und Fallen`, async ({ page }) => {
    const fehler = fehlerSammeln(page);
    await page.emulateMedia({ colorScheme: schema });
    await page.goto('demo/');
    await expect(page.locator('#haupt')).not.toContainText('Inhalte werden geladen');
    await pruefen(page, fehler);
    for (const b of ['karten', 'formeln', 'quiz', 'fallen', 'trainer']) {
      await bereich(page, b).click();
      await expect(page).toHaveURL(new RegExp(`#${b}$`));
      await pruefen(page, fehler);
    }
  });
}

test('Von der Modulwahl ins Modul und zurück, «Alle Apps» führt zu ViaTempo', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Alle Apps' })).toHaveAttribute('href', '../../');
  await page.locator('a.zeile[href="demo/"]').click();
  await expect(page).toHaveURL(/\/demo\/(#start)?$/);
  // Oben rechts, am Handy nur das Symbol: von /apps/et/app/<kürzel>/ drei Ebenen hinauf
  const alleApps = page.getByRole('link', { name: 'Alle Apps' });
  await expect(alleApps).toBeVisible();
  await expect(alleApps).toHaveAttribute('href', '../../../');
  await page.getByRole('link', { name: 'Alle Module' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modul wählen');
});

test('Hell oder dunkel: Schalter im Kopf, die Wahl gilt auch in der Modulwahl', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('demo/');
  const html = page.locator('html');
  const knopf = page.getByRole('button', { name: /^Farbschema/ });
  await expect(knopf).toHaveAccessibleName('Farbschema: wie das Gerät');
  await knopf.click();
  await knopf.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(knopf).toHaveAccessibleName('Farbschema: dunkel');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe('rgb(255, 255, 255)');
  await page.goto('./');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Farbschema: dunkel' }).click();
  await expect(html).not.toHaveAttribute('data-theme');
});

test('Prüfung eintragen: ohne lernen, Vorschlag aus den Notizen, eigenes Datum, Labor, austragen', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  // in 10 Tagen, als JJJJ-MM-TT in der Zeitzone des Browsers
  const iso = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 10);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  await page.goto('demo/');
  const pille = page.locator('#countdown');
  const imKopf = page.locator('.held').getByRole('button', { name: 'Prüfung eintragen' });
  const gruppe = page.getByRole('group', { name: 'Meine Themen' });

  // Ohne Eintrag: das Modul im Kopf, kein Countdown, eigene Prüfung statt Generalprobe
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gleichstrom (erfunden)');
  await expect(page.locator('.held .info')).toHaveText('2 Themen · 5 Karten · 6 Quizfragen');
  await expect(page.locator('.held [data-qwahl="eigen"]')).toHaveText(/Eigene Prüfung/);
  await expect(pille).toBeHidden();
  await expect(page.locator('.termin')).toContainText('Freitag, 01.01.2100, nicht eingetragen');
  await expect(gruppe.getByRole('button')).toHaveText(['Alle', '1 Ohmsches Gesetz', '2 Reihenschaltung Labor']);

  // Im Kopf öffnen: das Datum aus den Notizen als Vorschlag; Abbrechen führt in den Kopf zurück
  await imKopf.click();
  const feld = page.getByLabel('Wann');
  await expect(feld).toBeFocused();
  await expect(feld).toHaveValue('2100-01-01');
  await expect(page.getByText('In den Notizen steht Freitag, 01.01.2100.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prüfung austragen' })).toHaveCount(0);
  await pruefen(page, fehler);
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(imKopf).toBeFocused();

  // Mit dem Vorschlag eintragen: die Prüfung im Kopf, Countdown, Generalprobe, Labor-Thema abgewählt
  await imKopf.click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test 1: Gleichstrom');
  await expect(pille).toHaveText(/Prüfung in \d+ Tagen/);
  await expect(page.locator('.held [data-qwahl="generalprobe"]')).toBeVisible();
  await expect(imKopf).toHaveCount(0);
  await expect(page.locator('.termin')).toHaveText(/Freitag, 01\.01\.2100\s*Ändern/);
  await expect(page.getByRole('button', { name: 'Prüfung ändern' })).toBeFocused();
  await expect(gruppe.getByRole('button', { name: '1 Ohmsches Gesetz' })).toHaveAttribute('aria-pressed', 'true');
  await expect(gruppe.getByRole('button', { name: '2 Reihenschaltung' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.themen-legende')).toContainText('«Labor» zählt nur fürs Labor');
  await pruefen(page, fehler);

  // Eigenes Datum
  await page.getByRole('button', { name: 'Prüfung ändern' }).click();
  await page.getByLabel('Wann').fill(iso);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(pille).toHaveText('Prüfung in 10 Tagen');
  expect(await page.evaluate(() => localStorage.getItem('lernen-demo-pruefung'))).toBe(JSON.stringify({ datum: iso }));

  // Die Modulwahl rechnet mit dem eingetragenen Datum, auch nach «Zurück» im Browser
  await page.getByRole('link', { name: 'Alle Module' }).click();
  await expect(page.locator('a.zeile[href="demo/"] .tage')).toHaveText('in 10 Tagen');
  await expect(page.locator('#naechste-wann')).toContainText('in 10 Tagen');

  // Austragen: wieder ohne Prüfung, die gewählten Themen bleiben
  await page.goBack();
  await page.getByRole('button', { name: 'Prüfung ändern' }).click();
  await page.getByRole('button', { name: 'Prüfung austragen' }).click();
  await expect(pille).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gleichstrom (erfunden)');
  await expect(page.locator('.termin').getByRole('button', { name: 'Prüfung eintragen' })).toBeFocused();
  await expect(gruppe.getByRole('button', { name: '2 Reihenschaltung' })).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => localStorage.getItem('lernen-demo-pruefung'))).toBeNull();
  await page.goto('./');
  await expect(page.locator('a.zeile[href="demo/"] .termin')).toBeHidden();
  await expect(page.locator('#naechste')).toBeHidden();
  expect(fehler).toEqual([]);
});

test('Karten: aufdecken, bewerten, Stand bleibt nach dem Neuladen', async ({ page }) => {
  await page.goto('demo/#karten');
  await page.locator('[data-aufdecken]').click();
  await page.locator('[data-bew="gewusst"]').click();
  const stand = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('lernen-demo-')));
  expect(stand.length).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#haupt')).not.toContainText('Inhalte werden geladen');
  expect(await page.evaluate(() => Object.keys(localStorage).some(k => !k.startsWith('lernen-')))).toBe(false);
});

test('Quiz üben: richtige Antwort mit Erklärung, Kprim mit halbem Punkt', async ({ page }) => {
  await page.goto('demo/#quiz');
  await page.locator('[data-qwahl="k1-quiz_1"]').first().click().catch(() => {});
  await page.locator('[data-modus="ueben"]').click();
  await page.locator('[data-los="k1-quiz_1"]').click();
  await page.locator('[data-opt="B"]').click();
  await page.locator('[data-q="pruefen"]').click();
  await expect(page.locator('.urteil')).toContainText('Richtig · Lösung B');
  await page.locator('[data-q="weiter"]').click();
  await page.locator('[data-opt="A"]').click();
  await page.locator('[data-q="pruefen"]').click();
  await expect(page.locator('.urteil')).toContainText('Falsch · Lösung C');
  await page.locator('[data-q="weiter"]').click();
  for (const [i, w] of [['0', 'R'], ['1', 'F'], ['2', 'R'], ['3', 'R']]) await page.locator(`[data-aus="${i}"][data-wert="${w}"]`).click();
  await page.locator('[data-q="pruefen"]').click();
  await expect(page.locator('.urteil')).toContainText('Halb: drei von vier');
});

test('Trainer: Thema wählen, Aufgabe lösen, Rechenweg sehen', async ({ page }) => {
  await page.goto('demo/');
  await bereich(page, 'trainer').click();
  await page.locator('[data-twahl="alle"]').click();
  await page.locator('[data-tlos]').click();
  await expect(page.locator('.trainer .stamm')).toBeVisible();
  // In Ruhe (Standard): keine Uhr und keine Zeitangabe beim Rechnen
  await expect(page.locator('.trainer .uhr')).toHaveCount(0);
  await expect(page.locator('.t-meta')).not.toContainText('Min.');
  // Richtig/Falsch-Aussage oder Einfachauswahl: die Lösung zeigen lassen oder eine Wahl treffen
  if (await page.locator('[data-tloes]').count()) await page.locator('[data-tloes]').click();
  else await page.locator('[data-trf="1"]').click();
  await expect(page.locator('.trainer .erklaerung')).toBeVisible();
  await expect(page.locator('.trainer .katex').first()).toBeVisible();
  await expect(page.locator('.t-zeit')).toContainText(/^Zeit \d+:\d\d · /);
});

test('Trainer auf Zeit: Ziel aus dem eigenen Schnitt, Uhr steht im Hintergrund, Tempo pro Thema', async ({ page }) => {
  await page.clock.install();
  await page.goto('demo/');
  // Fünf frühere Zeiten für die Aussagen zum Ohmschen Gesetz: Schnitt 0:40, die letzten zwei schneller
  await page.evaluate(() => localStorage.setItem('lernen-demo-trainer', JSON.stringify({
    stufe: 1, wahl: ['ohm'], fort: {}, fehler: {}, gesehen: { ohm: true }, zeiten: { rf_ohm: [[40, 1], [44, 2], [42, 3], [30, 4], [28, 5]] },
  })));
  await page.reload();
  await bereich(page, 'trainer').click();
  await expect(page.locator('[data-tthema="ohm"] .tempo')).toHaveText('0:40 schneller');
  await expect(page.locator('[data-tthema="reihe"] .tempo')).toHaveCount(0);
  await expect(page.locator('[data-tzeit="0"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-tzeit="1"]').click();
  await expect(page.locator('[data-tzeit="1"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-tlos]').click();
  // In Stufe 1 wechseln sich Rechnung und Aussage ab. Die Rechnung hat noch keine eigene Zeit: Schätzung mal 2
  if (await page.locator('[data-tloes]').count()) {
    await expect(page.locator('.t-meta')).toContainText('Ziel etwa 2 Min.');
    await page.locator('[data-tloes]').click();
    await expect(page.locator('.t-zeit')).toContainText('für den Schnitt zählt nur der erste Versuch');
    await page.locator('[data-tnaechste]').click();
  }
  await expect(page.locator('[data-trf="1"]')).toBeVisible();
  await expect(page.locator('.t-meta')).toContainText('Ziel 0:40, dein Schnitt');
  await page.clock.fastForward(50_000);
  await expect(page.locator('#tuhr')).toHaveText(/^0:5\d$/);
  await expect(page.locator('.trainer .uhr')).toHaveClass(/knapp/);
  // Im Hintergrund steht die Uhr
  const sichtbar = an => page.evaluate(v => {
    Object.defineProperty(document, 'hidden', { value: !v, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, an);
  await sichtbar(false);
  await page.clock.fastForward(300_000);
  await sichtbar(true);
  await expect(page.locator('#tuhr')).toHaveText(/^0:5\d$/);
  // Richtig im ersten Versuch: die Zeit zählt und ist langsamer als der Schnitt
  const frage = await page.locator('.trainer .stamm p').innerText();
  const richtig = await page.evaluate(f => window.DRILL.RF.ohm.find(s => s[0] === f)[1], frage);
  await page.locator(`[data-trf="${richtig ? 1 : 0}"]`).click();
  await expect(page.locator('.t-zeit')).toContainText(/^Zeit 0:5\d · dein Schnitt 0:40 · langsamer$/);
  const zeiten = await page.evaluate(() => JSON.parse(localStorage.getItem('lernen-demo-trainer')).zeiten.rf_ohm);
  expect(zeiten).toHaveLength(6);
  expect(zeiten[5][0]).toBeGreaterThanOrEqual(50);
  expect(zeiten[5][0]).toBeLessThan(60);
  // «Auf Zeit» bleibt nach dem Neuladen, das Thema zeigt den neuen Schnitt
  await page.reload();
  await bereich(page, 'trainer').click();
  await expect(page.locator('[data-tzeit="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-tthema="ohm"] .tempo')).toContainText('0:42');
});

test('Fallen: eigene Fehler aus der Fallenliste', async ({ page }) => {
  await page.goto('demo/#fallen');
  await expect(page.locator('#haupt')).toContainText('Quiz 1, F1');
});

test('Kapitel: Merkkern und Formeln', async ({ page }) => {
  await page.goto('demo/#kapitel-1');
  await expect(page.locator('#haupt')).toContainText('Ohmsches Gesetz');
  await expect(page.locator('#haupt .katex').first()).toBeVisible();
});

// Datum in n Tagen als JJJJ-MM-TT, in der Zeitzone des Browsers
const tagIn = (page, n) => page.evaluate(n => {
  const d = new Date(); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}, n);
const gespeichert = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(`lernen-demo-${k}`)), k);

test('Meine Themen: ein Thema wählen, Karten und Trainer nur dazu, zurück zu allen', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  await page.goto('demo/');
  const gruppe = page.getByRole('group', { name: 'Meine Themen' });
  await expect(gruppe.getByRole('button')).toHaveText(['Alle', '1 Ohmsches Gesetz', '2 Reihenschaltung Labor']);
  await expect(gruppe.getByRole('button', { name: 'Alle' })).toHaveAttribute('aria-pressed', 'true');
  await gruppe.getByRole('button', { name: '2 Reihenschaltung' }).click();
  await expect(gruppe.getByRole('button', { name: '2 Reihenschaltung' })).toHaveAttribute('aria-pressed', 'true');
  await expect(gruppe.getByRole('button', { name: 'Alle' })).toHaveAttribute('aria-pressed', 'false');
  await expect(gruppe.getByRole('button', { name: '2 Reihenschaltung' })).toBeFocused();
  await expect(page.locator('.held .info')).toContainText('1 von 2 Themen gewählt');
  expect(await gespeichert(page, 'themen')).toEqual(['2']);
  await pruefen(page, fehler);

  // Karten und Trainer zeigen nur Thema 2, die Wahl bleibt nach dem Neuladen
  await page.reload();
  await bereich(page, 'karten').click();
  await expect(page.locator('[data-filter="alle"] .zahl')).toHaveText('2');
  await expect(page.locator('.k-gruppe')).toContainText('Kapitel 2');
  await expect(page.locator('.themen-zeile')).toContainText('1 von 2 Themen gewählt');
  await bereich(page, 'trainer').click();
  await expect(page.locator('[data-tthema]')).toHaveCount(1);
  await page.locator('[data-twahl="alle"]').click();
  await expect(page.locator('[data-tlos]')).toHaveText(/Los mit 1 Thema/);

  // «Ändern» führt zur Wahl, das letzte Thema abwählen heisst wieder alle
  await page.getByRole('link', { name: 'Ändern' }).click();
  await expect(page).toHaveURL(/#start$/);
  await page.getByRole('group', { name: 'Meine Themen' }).getByRole('button', { name: '2 Reihenschaltung' }).click();
  await expect(page.getByRole('group', { name: 'Meine Themen' }).getByRole('button', { name: 'Alle' })).toHaveAttribute('aria-pressed', 'true');
  expect(await gespeichert(page, 'themen')).toBeNull();
  expect(fehler).toEqual([]);
});

test('Eigene Prüfung: Dauer wählen, auf Zeit lösen, Auswertung nach Thema, Fehler zur Quelle', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  await page.goto('demo/#quiz');
  await page.locator('.modi [data-qwahl="eigen"]').click();
  // Die Dauer aus den Notizen (30 Minuten) ist vorgewählt; alle 6 Fragen passen hinein
  await expect(page.locator('[data-dauer="30"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.regeln')).toContainText('Alle 6 Fragen zu deinen Themen in 25 Minuten');
  await pruefen(page, fehler);
  await page.locator('[data-dauer="10"]').click();
  await expect(page.locator('[data-dauer="10"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await gespeichert(page, 'dauer')).toBe(10);
  await expect(page.locator('.regeln')).toContainText(/Fragen aus 2 Themen in 10 Minuten/);
  await page.locator('[data-eigen]').click();
  await expect(page.locator('#uhrzeit')).toHaveText(/^(10:00|9:5\d)$/);
  await expect(page.locator('.tipp-box')).toHaveCount(0);
  const n = await page.locator('.segmente button').count();
  expect(n).toBeGreaterThanOrEqual(2);
  await page.locator(`[data-springe="${n - 1}"]`).click();
  await page.locator('[data-q="abgeben"]').click();
  await page.locator('[data-q="jetzt-abgeben"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Auswertung');
  await expect(page.locator('.seitenkopf')).toContainText('Eigene Prüfung · Prüfung');
  await expect(page.getByRole('heading', { name: 'Nach Thema' })).toBeVisible();
  await expect(page.locator('.aufteilung')).toContainText('2 Reihenschaltung');
  await pruefen(page, fehler);
  // Jede Frage zählt als Fehler in ihrem eigenen Quiz und kommt morgen wieder
  const morgen = await tagIn(page, 1);
  const f = await gespeichert(page, 'fehler');
  expect(f).toHaveLength(n);
  for (const e of f) {
    expect(e.key).toMatch(/^quiz:(k1-quiz_1|generalprobe):\d$/);
    expect(e.f).toBe(morgen);
  }
  expect((await gespeichert(page, 'ergebnisse')).eigen).toHaveLength(1);
  await page.locator('[data-q="neu"]').click();
  await expect(page.locator('.modi [data-qwahl="eigen"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.zeile')).toContainText(['10 Minuten']);
});

test('Heute wiederholen: fällige Karte und Frage nach Plan, alter Stand wird übernommen', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  await page.goto('demo/');
  const [gestern, morgen, in3, in7] = [await tagIn(page, -1), await tagIn(page, 1), await tagIn(page, 3), await tagIn(page, 7)];
  await page.evaluate(([gestern]) => {
    localStorage.setItem('lernen-demo-boxen', JSON.stringify({
      'k2-a5ae62a9': { b: 2, t: Date.now() - 2 * 864e5, s: 0, f: gestern },
      'k1-d05d104e': { b: 4, t: Date.now() },
    }));
    localStorage.setItem('lernen-demo-fehler', JSON.stringify([
      { art: 'quiz', quiz: 'k1-quiz_1', nr: 2, a: 'A', key: 'quiz:k1-quiz_1:2', d: Date.now() - 864e5, s: 0, f: gestern },
    ]));
  }, [gestern]);
  await page.reload();
  // Stand von vor dem Plan: sehr sichere Karte in 7 Tagen (die Seite übernimmt ihn beim Laden)
  await expect.poll(async () => (await gespeichert(page, 'boxen'))['k1-d05d104e']).toMatchObject({ s: 2, f: in7 });
  const heute = page.locator('.held [data-heute]');
  await expect(heute).toHaveText(/Heute wiederholen\s*2/);
  await pruefen(page, fehler);

  // Zuerst die Karte
  await heute.click();
  await expect(page).toHaveURL(/#karten$/);
  await expect(page.locator('[data-filter="faellig"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.fortschritt .zahl')).toHaveText('1 von 1');
  await page.locator('[data-aufdecken]').click();
  await page.locator('[data-bew="gewusst"]').click();
  expect((await gespeichert(page, 'boxen'))['k2-a5ae62a9']).toMatchObject({ s: 1, f: in3 });

  // Dann die Frage, im Modus Üben
  await page.locator('.leer [data-heute="quiz"]').click();
  await expect(page).toHaveURL(/#quiz$/);
  await expect(page.locator('.q-kopf')).toContainText('von 1');
  await page.locator('[data-opt="C"]').click();
  await page.locator('[data-q="pruefen"]').click();
  await expect(page.locator('.urteil')).toContainText('Richtig · Lösung C');
  await page.locator('[data-q="abgeben"]').click();
  await expect(page.locator('[data-q="neu"]')).toHaveText('Zum Quiz');
  expect((await gespeichert(page, 'fehler'))[0]).toMatchObject({ key: 'quiz:k1-quiz_1:2', s: 1, f: in3 });
  expect(await gespeichert(page, 'ergebnisse')).toBeNull();

  // Nichts mehr fällig: der Kopf führt wieder zum Trainer, die Fallen zeigen den nächsten Termin
  await bereich(page, 'start').click();
  await expect(page.locator('.held [data-heute]')).toHaveCount(0);
  await expect(page.locator('.held .knopf').first()).toHaveText(/Trainer/);
  await bereich(page, 'fallen').click();
  await expect(page.locator('.fehler')).toContainText('wieder am');
  expect(morgen).not.toBe(in3);
  expect(fehler).toEqual([]);
});

test('Frühere Einträge: «keine Prüfung» bleibt ohne, eine vergangene Prüfung zeigt das Modul', async ({ page }) => {
  await page.goto('demo/');
  await page.evaluate(() => localStorage.setItem('lernen-demo-pruefung', JSON.stringify({ datum: '' })));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gleichstrom (erfunden)');
  await expect(page.locator('#countdown')).toBeHidden();
  await page.evaluate(() => localStorage.setItem('lernen-demo-pruefung', JSON.stringify({ datum: '2020-01-06' })));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gleichstrom (erfunden)');
  await expect(page.locator('#countdown')).toHaveText('Prüfung vorbei');
  await expect(page.locator('.held').getByRole('button', { name: 'Prüfung eintragen' })).toBeVisible();
  await expect(page.locator('.termin')).toContainText('Montag, 06.01.2020');
  await bereich(page, 'fallen').click();
  await expect(page.locator('.seitenkopf p')).toContainText('nach 1, 3 und 7 Tagen');
});

// Id einer Formel aus daten.json: Bereich b, Karte k, Formel f
const formelId = (page, b, k, f) => page.evaluate(async ([b, k, f]) =>
  (await (await fetch('daten.json')).json()).formeln.bereiche[b].karten[k].formeln[f].id, [b, k, f]);

test('Formelsammlung: Bereiche nach Meine Themen, Zeichen und Hinweis, Druck mit Kopf und ohne Knöpfe', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  await page.goto('demo/');
  await bereich(page, 'formeln').click();
  await expect(page).toHaveURL(/#formeln$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Formelsammlung');
  const titel = page.locator('.f-bereich h2');
  await expect(titel).toHaveText(['1 Ohmsches Gesetz', '2 Reihenschaltung Labor', 'Konstanten']);
  const karte = page.locator('.f-karte').filter({ has: page.getByRole('heading', { name: 'Widerstand' }) });
  await expect(karte.locator('.f-formeln dt')).toHaveText(['Ohmsches Gesetz', 'Leitwert']);
  await expect(karte.locator('.f-formeln .katex').first()).toBeVisible();
  await expect(karte.locator('.f-zeichen')).toContainText('Leitwert in S');
  await expect(karte.locator('.f-hinweis a')).toHaveAttribute('href', '#kapitel-1');
  await expect(page.locator('.f-bereich').nth(1).locator('.f-text')).toContainText('Gemessen im Labor');
  await expect(page.locator('.f-aktionen .anzahl')).toHaveText(/^7/);

  // Meine Themen: nur Thema 2, der Bereich ohne Nummer bleibt; Abfragen zählt nur diese Formeln
  const gruppe = page.locator('.f-auswahl').getByRole('group', { name: 'Meine Themen' });
  await expect(gruppe.getByRole('button')).toHaveText(['Alle', '1 Ohmsches Gesetz', '2 Reihenschaltung Labor']);
  await gruppe.getByRole('button', { name: '2 Reihenschaltung' }).click();
  await expect(titel).toHaveText(['2 Reihenschaltung Labor', 'Konstanten']);
  await expect(gruppe.getByRole('button', { name: '2 Reihenschaltung' })).toBeFocused();
  await expect(page.locator('.f-aktionen .anzahl')).toHaveText(/^3/);
  expect(await gespeichert(page, 'themen')).toEqual(['2']);
  await pruefen(page, fehler);

  // Druck: Kopf und Fuss auf jeder Seite, ohne Leisten, Knöpfe und Wahl, immer hell
  expect(await page.locator('#druck-rand').textContent()).toContain('DEMO · Formelsammlung');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.locator('.f-druckzeile')).toBeVisible();
  await expect(page.locator('.f-druckzeile')).toContainText('Stand 30.11.2026');
  for (const s of ['.kopf', '.unten', '.f-aktionen', '.f-auswahl']) await expect(page.locator(s).first()).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light');
  const pdf = await page.pdf({ preferCSSPageSize: true });
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

  // Andere Bereiche drucken ohne diesen Kopf
  await page.emulateMedia({ media: 'screen', colorScheme: 'light' });
  await bereich(page, 'start').click();
  await expect(page.locator('#druck-rand')).toHaveCount(0);
  expect(fehler).toEqual([]);
});

test('Formeln abfragen: Name sehen, aufdecken, bewerten, Fehler in Fallen, fällige Formel in «Heute»', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  await page.goto('demo/#formeln');
  await page.locator('.f-aktionen').getByRole('link', { name: /Abfragen/ }).click();
  await expect(page).toHaveURL(/#abfragen$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Formeln abfragen');
  await expect(page.locator('.fortschritt .zahl')).toHaveText('1 von 7');
  await expect(page.locator('.k-frage')).toContainText('Formel für');
  const name = (await page.locator('.k-frage .f-name').textContent()).trim();
  await page.locator('[data-aufdecken]').click();
  await expect(page.locator('.k-antwort .katex').first()).toBeVisible();
  await pruefen(page, fehler);
  await page.locator('[data-bew="nochmal"]').click();
  await expect(page.locator('.fortschritt .zahl')).toHaveText(/^2 von 8/);
  const f = await gespeichert(page, 'fehler');
  expect(f.map(e => e.art)).toEqual(['formel']);
  expect(f[0].key).toMatch(/^formel:f-/);
  expect((await gespeichert(page, 'boxen'))[f[0].id]).toMatchObject({ s: 0, f: await tagIn(page, 1) });

  // Fallen: Name der Formel, die Formel zum Aufklappen
  await bereich(page, 'fallen').click();
  const eintrag = page.locator('.fehler li').filter({ hasText: name });
  await expect(eintrag).toContainText('Formel ·');
  await eintrag.locator('summary').click();
  await expect(eintrag.locator('.f-fehler .katex').first()).toBeVisible();
  await pruefen(page, fehler);

  // Eine fällige Formel: «Heute wiederholen» führt nach den Karten zu den Formeln
  const id = await formelId(page, 2, 0, 0);
  const gestern = await tagIn(page, -1);
  await page.evaluate(([id, gestern]) => {
    localStorage.setItem('lernen-demo-boxen', JSON.stringify({ [id]: { b: 2, t: Date.now() - 2 * 864e5, s: 0, f: gestern } }));
    localStorage.removeItem('lernen-demo-fehler');
  }, [id, gestern]);
  await page.goto('demo/');
  await expect(page.locator('#haupt')).not.toContainText('Inhalte werden geladen');
  await expect(page.locator('.held [data-heute]')).toHaveText(/Heute wiederholen\s*1/);
  await page.locator('.held [data-heute]').click();
  await expect(page).toHaveURL(/#abfragen$/);
  await expect(page.locator('.fortschritt .zahl')).toHaveText('1 von 1');
  await expect(page.locator('.k-frage .f-name')).toHaveText('Elementarladung');
  await page.locator('[data-aufdecken]').click();
  await page.locator('[data-bew="gewusst"]').click();
  expect((await gespeichert(page, 'boxen'))[id]).toMatchObject({ s: 1, f: await tagIn(page, 3) });
  await page.getByRole('link', { name: 'Formelsammlung' }).first().click();
  await expect(page).toHaveURL(/#formeln$/);
  expect(fehler).toEqual([]);
});
