// Service Worker des Lernportals: Modulwahl offline, jedes Modul nach dem ersten Öffnen ganz (Seite, Daten, Trainer).
// - Mit Netz gilt immer der neuste Stand: Netz zuerst, jede gute Antwort kommt in den Speicher. Ist schon etwas
//   gespeichert und antwortet das Netz nicht innert FRIST, kommt der gespeicherte Stand (schlechtes Netz im Zug).
// - Eine Seite aus dem Speicher holt auch ihre Teile aus dem Speicher, damit Programm und Daten zusammenpassen.
// - Neue Fassung (neuer Bau, anderes LISTE): Modulwahl und alle gespeicherten Module gleich neu holen.
// - Ohne Netz und ohne gespeichertes Modul: eine kurze Seite «Ohne Netz» statt der Fehlerseite des Browsers.
// LISTE schreibt bau-app.mjs beim Bau ein: version, grund (Modulwahl, Programm, Aussehen, Schriften, KaTeX) und
// module (Dateien pro Modul relativ zu diesem Ordner, «rads/» ist die Seite des Moduls).
const LISTE = {"version":"3b7609445865dcbe","grund":["./","app.css","app.js","icon.svg","katex/fonts/KaTeX_AMS-Regular.woff2","katex/fonts/KaTeX_Caligraphic-Bold.woff2","katex/fonts/KaTeX_Caligraphic-Regular.woff2","katex/fonts/KaTeX_Fraktur-Bold.woff2","katex/fonts/KaTeX_Fraktur-Regular.woff2","katex/fonts/KaTeX_Main-Bold.woff2","katex/fonts/KaTeX_Main-BoldItalic.woff2","katex/fonts/KaTeX_Main-Italic.woff2","katex/fonts/KaTeX_Main-Regular.woff2","katex/fonts/KaTeX_Math-BoldItalic.woff2","katex/fonts/KaTeX_Math-Italic.woff2","katex/fonts/KaTeX_SansSerif-Bold.woff2","katex/fonts/KaTeX_SansSerif-Italic.woff2","katex/fonts/KaTeX_SansSerif-Regular.woff2","katex/fonts/KaTeX_Script-Regular.woff2","katex/fonts/KaTeX_Size1-Regular.woff2","katex/fonts/KaTeX_Size2-Regular.woff2","katex/fonts/KaTeX_Size3-Regular.woff2","katex/fonts/KaTeX_Size4-Regular.woff2","katex/fonts/KaTeX_Typewriter-Regular.woff2","katex/katex.min.css","katex/katex.min.js","kuerzel.json","manifest.webmanifest","periodensystem/","periodensystem/chemie.js","periodensystem/elemente.json","periodensystem/ps.css","periodensystem/ps.js","schriften/atkinson-hyperlegible-400-kursiv.woff2","schriften/atkinson-hyperlegible-400.woff2","schriften/atkinson-hyperlegible-700.woff2","schriften/bricolage-grotesque.woff2","schriften/martian-mono.woff2","start.js","thema.js","zeichen.svg"],"module":{"an":["an/","an/daten.json","an/trainer/gen.js"],"wst":["wst/","wst/daten.json","wst/trainer/gen.js"],"sww":["sww/","sww/daten.json","sww/trainer/gen.js"],"aet":["aet/","aet/daten.json","aet/trainer/gen.js"],"python":["python/","python/daten.json","python/trainer/gen.js"],"mds":["mds/","mds/daten.json","mds/trainer/gen.js"],"ele":["ele/","ele/daten.json","ele/trainer/gen.js"],"mev":["mev/","mev/daten.json","mev/trainer/gen.js"],"msee":["msee/","msee/daten.json","msee/trainer/gen.js"],"rads":["rads/","rads/daten.json","rads/trainer/gen.js"],"qtec":["qtec/","qtec/daten.json","qtec/trainer/gen.js"]}};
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
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) {
    // Frühere Fassungen und der Speicher der früheren ET-App (/apps/et/app/)
    if ((name.startsWith('viatempo-lernen-') && name !== SPEICHER) || name.startsWith('viatempo-et-')) await caches.delete(name);
  }
  await self.clients.claim();
})()));

// Eine Seite, die beim Laden noch keinen Service Worker hatte (erster Besuch), bittet um ihr ganzes Modul
self.addEventListener('message', e => {
  const pfad = e.data && e.data.speichern;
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
