// Icons des Lernportals zum Installieren: aus dem Zeichen (gemeinsam/logo/app-lernen.svg) ein SVG mit runder Fläche, eines
// für Android mit voller Fläche (maskable, das Zeichen in der sicheren Mitte) und PNGs in 192 und 512 px. Fürs iPhone
// ein volles Quadrat ohne durchsichtige Ecken (iOS rundet selbst und würde die Ecken schwarz füllen).
// Aufruf nach einer Änderung am Zeichen: npm run icons (PW_CHROMIUM=/pfad/zu/chrome für ein vorinstalliertes Chromium).
// Die Dateien in seite/ werden eingecheckt, der Bau kopiert sie nur.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { hier, wurzel } from '../teile.mjs';

const zeichen = fs.readFileSync(path.join(wurzel, 'gemeinsam', 'logo', 'app-lernen.svg'), 'utf8')
  .replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
const svg = (flaeche, massstab) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
  + `${flaeche}<g transform="translate(60 61) scale(${massstab}) translate(-60 -62)">${zeichen}</g></svg>\n`;
const dateien = {
  'icon.svg': svg('<rect width="120" height="120" rx="26" fill="#FBFAF7"/>', 0.86),
  'icon-maskable.svg': svg('<rect width="120" height="120" fill="#FBFAF7"/>', 0.66),
};
const apple = svg('<rect width="120" height="120" fill="#FBFAF7"/>', 0.8);
for (const [name, inhalt] of Object.entries(dateien)) fs.writeFileSync(path.join(hier, 'seite', name), inhalt);

const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const page = await browser.newPage();
for (const [quelle, ziel, px] of [[dateien['icon.svg'], 'icon-192.png', 192], [dateien['icon.svg'], 'icon-512.png', 512],
  [dateien['icon-maskable.svg'], 'icon-maskable-512.png', 512], [apple, 'apple-touch-icon.png', 180]]) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent('<html><body style="margin:0;background:transparent">'
    + quelle.replace('<svg ', `<svg width="${px}" height="${px}" `) + '</body></html>');
  await page.screenshot({ path: path.join(hier, 'seite', ziel), omitBackground: true, clip: { x: 0, y: 0, width: px, height: px } });
  console.log(`seite/${ziel}`);
}
await browser.close();
