// Service Worker des Lernportals: Modulwahl offline, jedes Modul nach dem ersten Öffnen ganz (Seite, Daten, Trainer).
// - Mit Netz gilt immer der neuste Stand: Netz zuerst, jede gute Antwort kommt in den Speicher. Ist schon etwas
//   gespeichert und antwortet das Netz nicht innert FRIST, kommt der gespeicherte Stand (schlechtes Netz im Zug).
// - Eine Seite aus dem Speicher holt auch ihre Teile aus dem Speicher, damit Programm und Daten zusammenpassen.
// - Neue Fassung (neuer Bau, anderes LISTE): Modulwahl und alle gespeicherten Module gleich neu holen.
// - Ohne Netz und ohne gespeichertes Modul: eine kurze Seite «Ohne Netz» statt der Fehlerseite des Browsers.
// LISTE schreibt bau-app.mjs beim Bau ein: version, grund (Modulwahl, Programm, Aussehen, Schriften, KaTeX), folien
// (PDF.js, erst nach dem ersten PDF) und module (Dateien pro Modul relativ zu diesem Ordner, «rads/» ist die Seite des
// Moduls).
const LISTE = {"version":"1672aa9c6ba78600","grund":["./","abgleich.js","anzeige.js","app.css","app.js","bewegung.css","bewegung.js","blockschaltbild/","blockschaltbild/aufgaben.js","blockschaltbild/baukasten.css","blockschaltbild/kern.js","blockschaltbild/seite.css","blockschaltbild/tokens.css","blockschaltbild/ui.js","drill.js","eingabe.js","favicon.svg","folien.js","graph.js","icon.svg","katex/auto-render.min.js","katex/fonts/KaTeX_AMS-Regular.woff2","katex/fonts/KaTeX_Caligraphic-Bold.woff2","katex/fonts/KaTeX_Caligraphic-Regular.woff2","katex/fonts/KaTeX_Fraktur-Bold.woff2","katex/fonts/KaTeX_Fraktur-Regular.woff2","katex/fonts/KaTeX_Main-Bold.woff2","katex/fonts/KaTeX_Main-BoldItalic.woff2","katex/fonts/KaTeX_Main-Italic.woff2","katex/fonts/KaTeX_Main-Regular.woff2","katex/fonts/KaTeX_Math-BoldItalic.woff2","katex/fonts/KaTeX_Math-Italic.woff2","katex/fonts/KaTeX_SansSerif-Bold.woff2","katex/fonts/KaTeX_SansSerif-Italic.woff2","katex/fonts/KaTeX_SansSerif-Regular.woff2","katex/fonts/KaTeX_Script-Regular.woff2","katex/fonts/KaTeX_Size1-Regular.woff2","katex/fonts/KaTeX_Size2-Regular.woff2","katex/fonts/KaTeX_Size3-Regular.woff2","katex/fonts/KaTeX_Size4-Regular.woff2","katex/fonts/KaTeX_Typewriter-Regular.woff2","katex/katex.min.css","katex/katex.min.js","kuerzel.json","manifest.webmanifest","menue.js","muendlich.js","periodensystem/","periodensystem/chemie.js","periodensystem/elemente.json","periodensystem/ps.css","periodensystem/ps.js","plan.js","rechnen.js","rechner3d.js","rechner_gl.js","schriften/atkinson-hyperlegible-400-kursiv.woff2","schriften/atkinson-hyperlegible-400.woff2","schriften/atkinson-hyperlegible-700.woff2","schriften/bricolage-grotesque.woff2","schriften/martian-mono.woff2","start.js","suche.js","suche.json","thema.js"],"folien":["pdfjs-6.4.299/LICENSE","pdfjs-6.4.299/pdf.min.mjs","pdfjs-6.4.299/pdf.worker.min.mjs","pdfjs-6.4.299/standard_fonts/FoxitDingbats.pfb","pdfjs-6.4.299/standard_fonts/FoxitFixed.pfb","pdfjs-6.4.299/standard_fonts/FoxitFixedBold.pfb","pdfjs-6.4.299/standard_fonts/FoxitFixedBoldItalic.pfb","pdfjs-6.4.299/standard_fonts/FoxitFixedItalic.pfb","pdfjs-6.4.299/standard_fonts/FoxitSerif.pfb","pdfjs-6.4.299/standard_fonts/FoxitSerifBold.pfb","pdfjs-6.4.299/standard_fonts/FoxitSerifBoldItalic.pfb","pdfjs-6.4.299/standard_fonts/FoxitSerifItalic.pfb","pdfjs-6.4.299/standard_fonts/FoxitSymbol.pfb","pdfjs-6.4.299/standard_fonts/LICENSE_FOXIT","pdfjs-6.4.299/standard_fonts/LICENSE_LIBERATION","pdfjs-6.4.299/standard_fonts/LiberationSans-Bold.ttf","pdfjs-6.4.299/standard_fonts/LiberationSans-BoldItalic.ttf","pdfjs-6.4.299/standard_fonts/LiberationSans-Italic.ttf","pdfjs-6.4.299/standard_fonts/LiberationSans-Regular.ttf","pdfjs-6.4.299/wasm/LICENSE_JBIG2","pdfjs-6.4.299/wasm/LICENSE_OPENJPEG","pdfjs-6.4.299/wasm/LICENSE_PDFJS_JBIG2","pdfjs-6.4.299/wasm/LICENSE_PDFJS_OPENJPEG","pdfjs-6.4.299/wasm/jbig2_nowasm_fallback.js","pdfjs-6.4.299/wasm/openjpeg_nowasm_fallback.js"],"module":{"bm":["bm/","bm/daten.json","bm/trainer/drill.js","bm/trainer/gen.js"],"an":["an/","an/daten.json","an/trainer/gen.js"],"wst":["wst/","wst/daten.json","wst/trainer/gen.js"],"sww":["sww/","sww/daten.json","sww/trainer/gen.js"],"aet":["aet/","aet/daten.json","aet/trainer/gen.js"],"python":["python/","python/daten.json","python/trainer/gen.js"],"mds":["mds/","mds/daten.json","mds/trainer/gen.js"],"ele":["ele/","ele/daten.json","ele/trainer/gen.js"],"mev":["mev/","mev/daten.json","mev/trainer/gen.js"],"msee":["msee/","msee/daten.json","msee/trainer/gen.js"],"rads":["rads/","rads/daten.json","rads/trainer/gen.js"],"qtec":["qtec/","qtec/daten.json","qtec/trainer/gen.js"]}};
const SPEICHER = 'viatempo-lernen-1'; // gleich in start.js; bei einem neuen Aufbau des Speichers hochzählen
const FRIST = 3000;
const BASIS = new URL('./', self.location.href).href;
const voll = pfad => new URL(pfad, BASIS).href;
const ausSpeicher = new Set(); // Seiten (Client-IDs), die aus dem Speicher kamen

/** Schlüssel im Speicher: ohne Suche, «index.html» als Ordner */
function schluessel(adresse) {
  const u = new URL(adresse);
  u.search = '';
  u.hash = '';
  if (u.pathname.endsWith('/index.html')) u.pathname = u.pathname.slice(0, -'index.html'.length);
  return u.href;
}

/** Kürzel des Moduls zu einer Adresse (rads/, rads/daten.json, rads/trainer/gen.js), sonst '' */
function modulVon(adresse) {
  const rest = new URL(adresse).pathname.slice(new URL(BASIS).pathname.length);
  const k = rest.split('/')[0];
  return rest.includes('/') && Object.hasOwn(LISTE.module, k) ? k : '';
}

/** Dateien holen und nur speichern, wenn alle da sind (sonst bleibt der bisherige Stand) */
async function holen(dateien, modus) {
  const antworten = await Promise.all(dateien.map(p => fetch(voll(p), { cache: modus }).catch(() => null)));
  if (antworten.some(r => !r || !r.ok)) return false;
  const c = await caches.open(SPEICHER);
  await Promise.all(antworten.map((r, i) => c.put(voll(dateien[i]), sauber(r))));
  return true;
}

/** PDF.js für die eigenen Folien: was davon noch fehlt. Der Ordner trägt die Version, sein Inhalt ändert sich also nie */
async function folienHolen(modus) {
  const c = await caches.open(SPEICHER);
  const da = await Promise.all(LISTE.folien.map(p => c.match(voll(p))));
  const fehlt = LISTE.folien.filter((_, i) => !da[i]);
  return !fehlt.length || holen(fehlt, modus);
}
/** Gespeicherte Dateien von PDF.js, auch früherer Fassungen */
const folienDa = async c => (await c.keys()).filter(r => r.url.startsWith(voll('pdfjs-')));

/** Eine umgeleitete Antwort darf der Browser nicht als Seite zeigen: ohne Umleitung neu verpacken */
function sauber(res) {
  return res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
}

self.addEventListener('install', e => e.waitUntil((async () => {
  if (!await holen(LISTE.grund, 'no-cache')) throw new Error('Modulwahl nicht vollständig geladen');
  const c = await caches.open(SPEICHER);
  for (const [k, dateien] of Object.entries(LISTE.module)) {
    if (await c.match(voll(`${k}/daten.json`))) await holen(dateien, 'no-cache');
  }
  if ((await folienDa(c)).length) await folienHolen('no-cache');
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) {
    // Frühere Fassungen und der Speicher der früheren ET-App (/apps/et/app/)
    if ((name.startsWith('viatempo-lernen-') && name !== SPEICHER) || name.startsWith('viatempo-et-')) await caches.delete(name);
  }
  // Frühere Fassung von PDF.js wegräumen, sobald die neue da ist
  const c = await caches.open(SPEICHER);
  for (const r of await folienDa(c)) if (!LISTE.folien.some(p => voll(p) === r.url)) await c.delete(r);
  await self.clients.claim();
})()));

// Eine Seite, die beim Laden noch keinen Service Worker hatte (erster Besuch), bittet um ihr ganzes Modul, und wer ein
// PDF öffnet, um PDF.js
self.addEventListener('message', e => {
  const pfad = e.data && e.data.speichern;
  if (pfad === 'folien') {
    e.waitUntil(folienHolen('default'));
    return;
  }
  const k = typeof pfad === 'string' ? modulVon(new URL(pfad, BASIS).href) : '';
  if (k) e.waitUntil(holen(LISTE.module[k], 'default'));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(BASIS)) return;
  if (r.mode !== 'navigate') {
    e.respondWith(teil(e));
    return;
  }
  e.respondWith(seite(e));
  // Beim Öffnen eines Moduls die übrigen Dateien (Trainer) mitnehmen; Seite und Daten holt die Seite selbst
  const k = modulVon(r.url);
  if (k) e.waitUntil(holen(LISTE.module[k].filter(p => p !== `${k}/` && p !== `${k}/daten.json`), 'default'));
});

/** Netz zuerst. Mit gespeichertem Stand höchstens FRIST warten; die Antwort kommt trotzdem in den Speicher. */
function vomNetz(e, c, key, alt) {
  let ablegen = Promise.resolve();
  const netz = fetch(e.request).then(res => {
    if (res.ok && res.type === 'basic') ablegen = c.put(key, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(netz.then(() => ablegen, () => {}));
  const gut = netz.then(res => (res.ok || !alt ? res : null), () => null);
  return alt ? Promise.race([gut, new Promise(ok => setTimeout(() => ok(null), FRIST))]) : gut;
}

async function seite(e) {
  const c = await caches.open(SPEICHER);
  const key = schluessel(e.request.url);
  const alt = await c.match(key);
  const res = await vomNetz(e, c, key, alt);
  if (res) return res;
  ausSpeicher.add(e.resultingClientId);
  return alt || ohneNetz();
}

async function teil(e) {
  const c = await caches.open(SPEICHER);
  const key = schluessel(e.request.url);
  const alt = await c.match(key);
  // Schriften ändern sich kaum; eine Seite aus dem Speicher nimmt ihre Teile ohne Umweg über das Netz
  if (alt && (key.endsWith('.woff2') || ausSpeicher.has(e.clientId))) return alt;
  return (await vomNetz(e, c, key, alt)) || alt || Response.error();
}

function ohneNetz() {
  return new Response(`<!DOCTYPE html>
<html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ohne Netz: Lernportal</title><meta name="robots" content="noindex, nofollow">
<script src="${BASIS}thema.js"></script><link rel="stylesheet" href="${BASIS}app.css"></head>
<body class="modulwahl"><main id="haupt" class="wrap ohne-netz-seite">
<h1>Ohne Netz</h1>
<p>Dieses Modul ist auf diesem Gerät noch nicht gespeichert. Öffne es einmal mit Netz, dann geht es auch offline.</p>
<p><a class="knopf" href="${BASIS}">Zur Modulwahl</a></p>
</main></body></html>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
