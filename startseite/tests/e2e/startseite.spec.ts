import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SEITEN = [
  { name: 'Startseite', pfad: './' },
  { name: 'Stilseite', pfad: 'stil/' },
] as const;
const SCHEMAS = ['light', 'dark'] as const;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Fehler in der Konsole und nicht abgefangene Fehler der Seite sammeln. */
function fehlerSammeln(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') fehler.push(m.text());
  });
  page.on('pageerror', (e) => fehler.push(e.message));
  return fehler;
}

/** Ohne weiche Bewegung an eine Stelle springen, sonst misst der Test mitten im Scrollen. */
async function springen(page: Page, top: number) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
}

for (const s of SEITEN) {
  for (const schema of SCHEMAS) {
    test(`${s.name} ${schema === 'light' ? 'hell' : 'dunkel'}: axe ohne Verstösse, kein Überlauf, keine Fehler`, async ({ page }) => {
      const fehler = fehlerSammeln(page);
      await page.emulateMedia({ colorScheme: schema });
      await page.goto(s.pfad);
      await page.evaluate(() => document.fonts.ready);
      // Der grosse Schriftzug im Abschluss ist Dekoration und Markenname (aria-hidden): ohne Kontrastvorgabe (WCAG 1.4.3)
      const ergebnis = await new AxeBuilder({ page }).withTags(WCAG).exclude('.riesig').analyze();
      const verstoesse = ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      expect(verstoesse).toEqual([]);
      const ueberlauf = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(ueberlauf).toBe(0);
      expect(fehler).toEqual([]);
    });
  }
}

test('Bei reduzierter Bewegung läuft keine Animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const stapel = await page.locator('.stapel').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  await springen(page, stapel);
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('Figuren bewegen sich nur, solange sie zu sehen sind', async ({ page }) => {
  await page.goto('./');
  const laufend = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  const stapel = await page.locator('.stapel').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  await springen(page, stapel);
  await expect.poll(laufend).toBeGreaterThan(0);
  await expect(page.locator('.karte').first().locator('.k-bild')).toHaveClass(/laeuft/);
});

test.describe('Startbildschirm am Handy', () => {
  test.skip(({ isMobile }) => !isMobile, 'nur am Handy sichtbar');

  test('Suche findet Apps nach Name und Suchwort', async ({ page }) => {
    await page.goto('./');
    const suche = page.getByRole('searchbox', { name: 'Apps durchsuchen' });
    const namen = page.locator('#raster li:visible b');
    await expect(namen).toHaveCount(9);
    await suche.fill('lohn');
    await expect(namen).toHaveText(['Lohnrechner']);
    await expect(page.locator('#anzahl')).toHaveText('1 App');
    await suche.fill('Einkauf');
    await expect(namen).toHaveText(['Haushalt', 'Kochbuch']);
    await expect(page.locator('#anzahl')).toHaveText('2 Apps');
    await suche.fill('spanisch');
    await expect(namen).toHaveText(['Sprachen']);
    await suche.fill('rads');
    await expect(namen).toHaveText(['Lernportal']);
    await suche.fill('stundenplan');
    await expect(namen).toHaveText(['Semesterplaner']);
  });

  test('Filter zeigt nur die Apps eines Bereichs', async ({ page }) => {
    await page.goto('./');
    const filter = page.getByRole('group', { name: 'Nach Bereich filtern' });
    const alltag = filter.getByRole('button', { name: 'Alltag', exact: true });
    await alltag.click();
    await expect(alltag).toHaveAttribute('aria-pressed', 'true');
    await expect(filter.getByRole('button', { name: 'Alle', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#raster li:visible b')).toHaveText(['Taktwerk', 'Haushalt', 'Kochbuch']);
  });

  test('Ohne Treffer: leerer Zustand und zurück zu allen Apps', async ({ page }) => {
    await page.goto('./');
    const suche = page.getByRole('searchbox', { name: 'Apps durchsuchen' });
    await page.getByRole('group', { name: 'Nach Bereich filtern' }).getByRole('button', { name: 'Lernen', exact: true }).click();
    await suche.fill('xyz');
    await expect(page.getByText('Nichts gefunden')).toBeVisible();
    await expect(page.locator('#anzahl')).toHaveText('Keine App gefunden');
    await page.getByRole('button', { name: 'Alle Apps zeigen' }).click();
    await expect(page.getByText('Nichts gefunden')).toBeHidden();
    await expect(suche).toHaveValue('');
    await expect(suche).toBeFocused();
    await expect(page.locator('#raster li:visible')).toHaveCount(9);
    await expect(page.getByRole('button', { name: 'Alle', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('Taste / springt in die Suche', async ({ page }) => {
    await page.goto('./');
    await page.keyboard.press('/');
    const suche = page.getByRole('searchbox', { name: 'Apps durchsuchen' });
    await expect(suche).toBeFocused();
    await expect(suche).toHaveValue('');
  });
});

test.describe('Laptop', () => {
  test.skip(({ isMobile }) => isMobile, 'Ablauf am Laptop');

  test('Karten stapeln sich beim Scrollen, die verdeckte tritt zurück', async ({ page }) => {
    await page.goto('./');
    const karten = page.locator('.karte');
    await expect(karten).toHaveCount(4);
    // so weit, dass die zweite Karte an ihrer Lasche klebt und die erste ganz verdeckt
    const ziel = await karten.nth(1).evaluate((k) => k.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(k).top) + 40);
    await springen(page, ziel);
    await expect(karten.first()).toHaveClass(/verdeckt/);
    await expect(karten.nth(1)).not.toHaveClass(/verdeckt/);
    const skala = await karten.first().evaluate((k) => new DOMMatrix(getComputedStyle(k).transform).a);
    expect(skala).toBeLessThan(1);
  });

  test('Abschnitt mit stehendem Bild folgt dem Schritt in der Mitte', async ({ page }) => {
    await page.goto('./');
    const geschichte = page.locator('.geschichte');
    const schritte = geschichte.locator('.schritt');
    await expect(schritte).toHaveCount(3);
    for (const n of [2, 1]) {
      await schritte.nth(n).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect(geschichte).toHaveAttribute('data-aktiv', String(n));
      await expect(schritte.nth(n)).toHaveClass(/aktiv/);
    }
  });
});

test('Stilseite: Farbschema umschalten', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('stil/');
  const hintergrund = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const hell = await hintergrund();
  const wahl = page.getByRole('group', { name: 'Farbschema' });
  await wahl.getByRole('button', { name: 'Dunkel' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(hintergrund).not.toBe(hell);
  await wahl.getByRole('button', { name: 'Gerät' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  await expect.poll(hintergrund).toBe(hell);
});

test('Startseite: Schalter hell und dunkel gilt für alle Seiten von ViaTempo', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const html = page.locator('html');
  const knopf = page.getByRole('button', { name: /^Farbschema/ });
  await expect(knopf).toHaveAccessibleName('Farbschema: wie das Gerät');
  await expect(html).not.toHaveAttribute('data-theme');
  // Gerät, hell, dunkel, wieder Gerät
  await knopf.click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(knopf).toHaveAccessibleName('Farbschema: hell');
  await knopf.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(knopf).toHaveAccessibleName('Farbschema: dunkel');
  // Bilder und Farbe der Adressleiste folgen der Wahl, nicht nur dem Gerät
  await expect(page.locator('.held source[data-dunkel]').first()).toHaveAttribute('media', 'all');
  await expect(page.locator('meta[name=theme-color][data-thema-farbe=dark]')).toHaveAttribute('media', 'all');
  // Die Wahl bleibt beim Neuladen und gilt auch auf der Stilseite
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.goto('stil/');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('group', { name: 'Farbschema' }).getByRole('button', { name: 'Dunkel' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./');
  await page.getByRole('button', { name: /^Farbschema/ }).click();
  await expect(html).not.toHaveAttribute('data-theme');
  expect(await page.evaluate(() => localStorage.getItem('viatempo.theme'))).toBeNull();
});
