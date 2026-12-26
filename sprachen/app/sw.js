// Service Worker der Sprachen-App (Auftrag 27), nach dem Vorbild des Lernportals (lernen/seite/sw.js), aber einfacher:
// die App ist eine Seite mit wenigen Dateien, alle kommen beim Installieren in den Speicher.
// - Mit Netz gilt der neuste Stand: Netz zuerst, jede gute Antwort kommt in den Speicher. Antwortet das Netz nicht innert
//   FRIST, kommt der gespeicherte Stand (schlechtes Netz im Zug).
// - Neue Fassung (neuer Bau, andere version): alles neu holen, alte Speicher weg.
// Der Lernstand liegt im localStorage (spanisch-trainer-v2, sprachen-*) und bleibt davon unberührt.
// LISTE schreibt bau.mjs beim Bau ein: version und dateien (relativ zu diesem Ordner).
const LISTE = {"version":"21570ef6f70c31b7","dateien":["./","apple-touch-icon.png","bewegung.css","bewegung.js","favicon.svg","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","inhalt/de.js","inhalt/en.js","inhalt/es.js","inhalt/fr.js","manifest.webmanifest","menue.js","schriften/atkinson-hyperlegible-400-kursiv.woff2","schriften/atkinson-hyperlegible-400.woff2","schriften/atkinson-hyperlegible-700.woff2","schriften/bricolage-grotesque.woff2","sw-start.js","thema.js","trainer.js"]};
const SPEICHER = `viatempo-sprachen-${LISTE.version}`;
const FRIST = 3000;
const BASIS = new URL('./', self.location.href).href;

function schluessel(adresse) {
  const u = new URL(adresse);
  u.search = '';
  u.hash = '';
  if (u.pathname.endsWith('/index.html')) u.pathname = u.pathname.slice(0, -'index.html'.length);
  return u.href;
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SPEICHER);
  await c.addAll(LISTE.dateien.map(p => new Request(new URL(p, BASIS).href, { cache: 'no-cache' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('viatempo-sprachen-') && name !== SPEICHER) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(BASIS)) return;
  e.respondWith((async () => {
    const c = await caches.open(SPEICHER);
    const key = schluessel(r.url);
    const alt = await c.match(key);
    const netz = fetch(r).then(res => {
      if (res.ok && res.type === 'basic') c.put(key, res.clone());
      return res;
    });
    if (!alt) return netz;
    // Netz zuerst, aber nicht länger als FRIST warten, wenn schon etwas gespeichert ist
    const zeit = new Promise(ok => setTimeout(() => ok(alt), FRIST));
    return Promise.race([netz.catch(() => alt), zeit]);
  })());
});
