// Ersetzt den Service Worker des Lernlabors (bis Dezember 2026 unter /apps/lernlabor/app/): löscht seinen Speicher,
// meldet sich ab und schickt offene Fenster an dieselbe Stelle im Lernportal (/apps/lernen/app/schaltung/). Gespeicherte
// Schaltungen liegen im Browser (localStorage), unabhängig von der Adresse, und bleiben.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const alt = self.registration.scope;
    // Workbox legt seinen Speicher mit der Adresse im Namen an (workbox-precache-v2-https://…/lernlabor/app/)
    for (const name of await caches.keys()) if (name.includes(alt) || name.includes('/lernlabor/app/')) await caches.delete(name);
    // Auch Fenster übernehmen, die eine alte Seite aus dem Browser-Cache zeigen (GitHub Pages bis zu 10 Minuten)
    await self.clients.claim();
    const neu = new URL('../../lernen/app/schaltung/', alt).href;
    for (const c of await self.clients.matchAll({ type: 'window' })) {
      const rest = c.url.startsWith(alt) ? c.url.slice(alt.length) : '';
      c.navigate(neu + rest.replace(/^index\.html/, '')).catch(() => {});
    }
    await self.registration.unregister();
  })());
});
