// Vorschaubilder für die Übersicht (index.html): node docs/entwuerfe/startseite/vorschau.cjs
// Für die Kombination dazu zwei Bilder nach dem Scrollen (Kartenstapel und Bildwechsel).
// Laptop hell 1280 x 800, Handy dunkel 390 x 844; Chromium rechnet die Bilder selbst in WebP um.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ORDNER = __dirname;
const ZIEL = path.join(ORDNER, 'bilder', 'vorschau');
const ARTEN = [
  { name: 'laptop', viewport: { width: 1280, height: 800 }, dsf: 1, schema: 'light' },
  { name: 'handy', viewport: { width: 390, height: 844 }, dsf: 2, schema: 'dark' },
];

async function alsWebp(seite, png, breite, hoehe) {
  const url = await seite.evaluate(async ({ b64, breite, hoehe }) => {
    const bild = new Image();
    bild.src = 'data:image/png;base64,' + b64;
    await bild.decode();
    const leinwand = document.createElement('canvas');
    leinwand.width = breite;
    leinwand.height = hoehe;
    const ctx = leinwand.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bild, 0, 0, breite, hoehe);
    return leinwand.toDataURL('image/webp', 0.82);
  }, { b64: png.toString('base64'), breite, hoehe });
  return Buffer.from(url.split(',')[1], 'base64');
}

async function speichern(seite, art, name) {
  const png = await seite.screenshot();
  const datei = path.join(ZIEL, `${name}.webp`);
  fs.writeFileSync(datei, await alsWebp(seite, png, art.viewport.width, art.viewport.height));
  console.log(path.relative(ORDNER, datei), fs.statSync(datei).size, 'Byte');
}

(async () => {
  fs.mkdirSync(ZIEL, { recursive: true });
  const browser = await chromium.launch();
  for (const art of ARTEN) {
    const seite = await browser.newPage({ viewport: art.viewport, deviceScaleFactor: art.dsf, colorScheme: art.schema });
    for (const k of ['kombi', 'a', 'b', 'c']) {
      await seite.goto('file://' + path.join(ORDNER, `${k}.html`));
      await seite.evaluate(() => document.fonts.ready);
      await seite.evaluate(() => document.querySelector('.entwurf')?.remove());
      await seite.waitForTimeout(400);
      await speichern(seite, art, `${k}-${art.name}`);
      if (k === 'kombi' && art.name === 'laptop') {
        // Kartenstapel: Bewerben schiebt sich über Arbeiten; Bildwechsel: dritter Schritt aktiv
        for (const [name, ziel] of [['kombi-stapel', '#bewerben'], ['kombi-bildwechsel', '.schritt[data-n="2"]']]) {
          await seite.evaluate((sel) => {
            const y = document.querySelector(sel).getBoundingClientRect().top + scrollY;
            scrollTo({ top: sel.startsWith('#') ? y - 520 : y - 300, behavior: 'instant' });
          }, ziel);
          await seite.waitForTimeout(2200);
          await speichern(seite, art, name);
        }
      }
    }
    await seite.close();
  }
  await browser.close();
})();
