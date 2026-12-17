// Ersetzt den Service Worker der ET-App (bis Dezember 2026 unter /apps/et/app/): löscht ihren Speicher, meldet sich ab
// und schickt offene Fenster an dieselbe Stelle im Lernportal (/apps/lernen/app/). Lernstand und Prüfungsdaten liegen
// im Browser unter lernen-<kürzel>-…, unabhängig von der Adresse, und bleiben.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('viatempo-et-')) await caches.delete(name);
    // Auch Fenster übernehmen, die eine alte Seite aus dem Browser-Cache zeigen (GitHub Pages speichert Seiten bis zu
    // 10 Minuten): sonst blieben sie ohne Service Worker auf der alten Seite stehen.
    await self.clients.claim();
    const alt = self.registration.scope;
    const neu = new URL('../../lernen/app/', alt).href;
    for (const c of await self.clients.matchAll({ type: 'window' })) {
      const rest = c.url.startsWith(alt) ? c.url.slice(alt.length) : '';
      c.navigate(neu + rest).catch(() => {});
    }
    await self.registration.unregister();
  })());
});
