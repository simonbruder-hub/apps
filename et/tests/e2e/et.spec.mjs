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

  test(`Lernseite ${wie}: axe auf Start, Karten, Quiz und Fallen`, async ({ page }) => {
    const fehler = fehlerSammeln(page);
    await page.emulateMedia({ colorScheme: schema });
    await page.goto('demo/');
    await expect(page.locator('#haupt')).not.toContainText('Inhalte werden geladen');
    await pruefen(page, fehler);
    for (const b of ['karten', 'quiz', 'fallen', 'trainer']) {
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

test('Eigenes Prüfungsdatum: ändern, keine Prüfung, zurück zu den Notizen', async ({ page }) => {
  const fehler = fehlerSammeln(page);
  // in 10 Tagen, als JJJJ-MM-TT in der Zeitzone des Browsers
  const iso = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 10);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  await page.goto('demo/');
  const pille = page.locator('#countdown');
  await expect(pille).toHaveText(/Prüfung in \d+ Tagen/);
  await page.getByRole('button', { name: 'Prüfungsdatum ändern' }).click();
  const feld = page.getByLabel('Wann');
  await expect(feld).toBeFocused();
  await expect(feld).toHaveValue('2100-01-01');
  await expect(page.getByText('In den Notizen steht Freitag, 01.01.2100.')).toBeVisible();
  await pruefen(page, fehler);
  await feld.fill(iso);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(pille).toHaveText('Prüfung in 10 Tagen');
  await expect(page.locator('.termin')).toContainText('eigenes Datum');
  await expect(page.getByRole('button', { name: 'Prüfungsdatum ändern' })).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('lernen-demo-pruefung'))).toBe(JSON.stringify({ datum: iso }));

  // Die Modulwahl rechnet mit dem eigenen Datum, auch nach «Zurück» im Browser
  await page.getByRole('link', { name: 'Alle Module' }).click();
  await expect(page.locator('a.zeile[href="demo/"] .tage')).toHaveText('in 10 Tagen');
  await expect(page.locator('a.zeile[href="demo/"] .termin')).toContainText('(eigenes Datum)');
  await expect(page.locator('#naechste-wann')).toContainText('in 10 Tagen');

  // Leer speichern: keine Prüfung, kein Countdown, keine nächste Prüfung
  await page.goBack();
  await page.getByRole('button', { name: 'Prüfungsdatum ändern' }).click();
  await page.getByLabel('Wann').fill('');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(pille).toBeHidden();
  await expect(page.locator('.termin')).toContainText('keine Prüfung');
  await page.goto('./');
  await expect(page.locator('a.zeile[href="demo/"] .termin')).toBeHidden();
  await expect(page.locator('#naechste')).toBeHidden();

  // Zurück zum Datum aus den Notizen
  await page.goto('demo/');
  await page.getByRole('button', { name: 'Prüfungsdatum eintragen' }).click();
  await page.getByRole('button', { name: 'Datum aus den Notizen nehmen' }).click();
  await expect(pille).toHaveText(/Prüfung in \d+ Tagen/);
  await expect(page.locator('.termin')).not.toContainText('eigenes Datum');
  expect(await page.evaluate(() => localStorage.getItem('lernen-demo-pruefung'))).toBeNull();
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
  // Richtig/Falsch-Aussage oder Einfachauswahl: die Lösung zeigen lassen oder eine Wahl treffen
  if (await page.locator('[data-tloes]').count()) await page.locator('[data-tloes]').click();
  else await page.locator('[data-trf="1"]').click();
  await expect(page.locator('.trainer .erklaerung')).toBeVisible();
  await expect(page.locator('.trainer .katex').first()).toBeVisible();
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
