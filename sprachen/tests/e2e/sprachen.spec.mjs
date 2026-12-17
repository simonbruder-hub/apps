// Sprachen-App im Browser, mit dem erfundenen Trainer: Barrierefreiheit, Schriften von ViaTempo, nur eigene Anfragen.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const schema of ['light', 'dark']) {
  test(`Trainer ${schema === 'light' ? 'hell' : 'dunkel'}: axe, Schriften lokal, keine fremden Server`, async ({ page }) => {
    const fremd = [];
    const fehler = [];
    page.on('request', r => { if (!r.url().startsWith('http://localhost:4182/')) fremd.push(r.url()); });
    page.on('pageerror', e => fehler.push(e.message));
    await page.emulateMedia({ colorScheme: schema });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('17px "Atkinson Hyperlegible"') && document.fonts.check('600 24px "Bricolage Grotesque"'))).toBe(true);
    const ergebnis = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(ergebnis.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(fremd).toEqual([]);
    expect(fehler).toEqual([]);
  });
}

test('«Alle Apps» oben rechts wie in den anderen Apps, und der Trainer läuft', async ({ page }) => {
  await page.goto('./');
  const alle = page.getByRole('banner').getByRole('link', { name: 'Alle Apps' });
  await expect(alle).toHaveAttribute('href', '../../');
  const kasten = await alle.boundingBox();
  expect(kasten.width).toBeGreaterThanOrEqual(44);
  expect(kasten.height).toBeGreaterThanOrEqual(44);
  expect(kasten.x + kasten.width).toBeGreaterThan(page.viewportSize().width - 24);
  await expect(page.getByRole('navigation', { name: 'ViaTempo' })).toHaveCount(0);
  await page.getByLabel('Antwort').fill('bien');
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await expect(page.locator('#ergebnis')).toHaveText('Richtig');
  expect(await page.evaluate(() => localStorage.getItem('spanisch-trainer-v2'))).toContain('true');
});
