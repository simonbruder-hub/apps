// Offline und installieren: Service Worker, Modul beim ersten Öffnen speichern, Haken in der Modulwahl, Seite
// «Ohne Netz». Ein eigener kleiner Server für dist/test, damit der Test das Netz wirklich abstellen kann (Server zu).
// Die übrigen Tests laufen ohne Service Worker (playwright.config.mjs), hier ist er erlaubt.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

const ordner = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist', 'test');
const TYPEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

function starten() {
  const server = http.createServer((req, res) => {
    let pfad = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (pfad.endsWith('/')) pfad += 'index.html';
    const datei = path.join(ordner, pfad);
    if (!datei.startsWith(ordner + path.sep) || !fs.existsSync(datei) || !fs.statSync(datei).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('fehlt');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(datei).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

function stoppen(server) {
  server.closeAllConnections();
  return new Promise(ok => server.close(() => ok()));
}

const SPEICHER = 'viatempo-lernen-1';
const gespeichert = (page, dateien) => page.evaluate(async ([name, liste]) => {
  if (!await caches.has(name)) return false;
  const c = await caches.open(name);
  return (await Promise.all(liste.map(f => c.match(new URL(f, location.origin + '/').href)))).every(Boolean);
}, [SPEICHER, dateien]);

test('Offline: Modulwahl gleich, Modul nach dem ersten Öffnen ganz, «Ohne Netz» für den Rest', async ({ page, context }) => {
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  const server = await starten();
  const basis = `http://127.0.0.1:${server.address().port}/`;
  try {
    // Erster Besuch: Service Worker speichert die Modulwahl, das Modul hat noch keinen Haken
    await page.goto(basis);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => gespeichert(page, ['./', 'app.js', 'app.css', 'start.js', 'katex/katex.min.js'])).toBe(true);
    const zeile = page.locator('a.zeile[data-kuerzel="demo"]');
    await expect(zeile.locator('.haken')).toBeHidden();
    await expect(page.locator('.offline-legende')).toBeHidden();

    // Modul öffnen: Seite, Daten und Trainer kommen in den Speicher, auch ohne den Trainer zu öffnen
    await zeile.click();
    await expect(page.locator('.held h1')).toBeVisible();
    await expect.poll(() => gespeichert(page, ['demo/', 'demo/daten.json', 'demo/trainer/gen.js'])).toBe(true);

    // Zurück: Haken am Kürzel und die Legende unten
    await page.goto(basis);
    await expect(zeile.locator('.haken')).toBeVisible();
    await expect(zeile).toHaveAccessibleName(/offline gespeichert/);
    await expect(page.locator('.offline-legende')).toBeVisible();

    // Netz weg: Server zu, Browser offline
    await stoppen(server);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modul wählen');
    await expect(zeile.locator('.haken')).toBeVisible();
    await expect(zeile.locator('.offline-text')).toBeHidden();

    // Das Modul geht ganz, auch der Trainer mit KaTeX
    await zeile.click();
    await expect(page.locator('.held h1')).toBeVisible();
    await page.locator('a[data-tab="trainer"]:visible').first().click();
    await page.locator('[data-twahl="alle"]').click();
    await page.locator('[data-tlos]').click();
    await expect(page.locator('.trainer .stamm')).toBeVisible();
    if (await page.locator('[data-tloes]').count()) await page.locator('[data-tloes]').click();
    else await page.locator('[data-trf="1"]').click();
    await expect(page.locator('.trainer .katex').first()).toBeVisible();

    // Ein Modul, das hier nie offen war: kurze Seite statt der Fehlerseite des Browsers
    await page.goto(basis + 'nie-geoeffnet/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ohne Netz');
    await page.getByRole('link', { name: 'Zur Modulwahl' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modul wählen');

    // Fehlt eine Datei des Moduls, gibt es keinen Haken; ohne Netz ist die Zeile gedämpft und sagt warum
    await page.evaluate(async name => (await caches.open(name)).delete(new URL('demo/trainer/gen.js', location.href).href), SPEICHER);
    await page.reload();
    await expect(zeile.locator('.haken')).toBeHidden();
    await expect(zeile.locator('.offline-text')).toHaveText('Ohne Netz: noch nicht auf diesem Gerät gespeichert');
    await expect(zeile).toHaveClass(/ohne-netz/);
    // Eine Sprache mit eigener App speichert das Lernportal nicht: ohne Netz gedämpft
    const sprache = page.locator('a.zeile[data-extern]');
    await expect(sprache.locator('.offline-text')).toHaveText('Ohne Netz nicht verfügbar');
    await expect(sprache.locator('.inhalt')).toBeHidden();
    await expect(sprache).toHaveClass(/ohne-netz/);
    expect(fehler).toEqual([]);
  } finally {
    await context.setOffline(false);
    if (server.listening) await stoppen(server);
  }
});

test('Installieren: Manifest mit Icons, Farbe des Kopfs hell und dunkel', async ({ page, request }) => {
  await page.goto('./');
  const manifest = await (await request.get('manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ name: 'Lernportal', start_url: './', scope: './', display: 'standalone' });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  expect(manifest.icons.some(i => i.purpose === 'maskable')).toBe(true);
  // Die Farbe der Leiste folgt der Wahl hell oder dunkel (thema.js)
  await page.getByRole('button', { name: /Farbschema/ }).click();
  await expect(page.locator('meta[name="theme-color"][data-thema-farbe="light"]')).toHaveAttribute('media', 'all');
  await page.goto('demo/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '../manifest.webmanifest');
  await expect(page.locator('meta[name="theme-color"][data-thema-farbe="light"]')).toHaveAttribute('media', 'all');
  // Ohne Angebot des Browsers bleibt der Knopf weg, der Hinweis für das iPhone nur auf Apple-Geräten
  await page.goto('./');
  await expect(page.locator('[data-installieren]')).toBeHidden();
  await expect(page.locator('.ios-hinweis')).toBeHidden();
});
