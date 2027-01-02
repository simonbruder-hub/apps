// Service Worker der Sprachen-App anmelden (Auftrag 27): die Seite geht danach auch ohne Netz. Nur über https oder
// localhost, nicht beim Öffnen als Datei.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
