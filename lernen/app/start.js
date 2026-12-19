// Modulwahl des Lernportals: Tage bis zu jeder eingetragenen Prüfung und die nächste im Band oben, Filter
// «Mein Studiengang», Offline und Installieren.
// Eine Prüfung gibt es nur, wenn sie jemand im Modul eingetragen hat (lernen-<kuerzel>-pruefung, siehe app.js);
// das Datum aus den Notizen (data-datum) ist nur ein Vorschlag.
{
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const tagAus = iso => { const [j, m, t] = iso.split('-').map(Number); return new Date(j, m - 1, t); };
  const datumLang = iso => tagAus(iso).toLocaleDateString('de-CH', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const wort = n => (n === 0 ? 'heute' : n === 1 ? 'morgen' : n > 1 ? `in ${n} Tagen` : 'vorbei');
  function eingetragen(kuerzel) {
    try {
      const e = JSON.parse(localStorage.getItem(`lernen-${kuerzel}-pruefung`));
      return e && typeof e.datum === 'string' && ISO.test(e.datum) ? e.datum : '';
    } catch { return ''; }
  }
  function zeigen() {
    const jetzt = new Date();
    const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    let naechste = null;
    for (const zeile of document.querySelectorAll('[data-kuerzel]')) {
      const z = zeile.dataset;
      const datum = eingetragen(z.kuerzel);
      // Gleiches Datum wie in den Notizen: deren Angabe mit Zeit
      const wann = datum && datum === z.datum && z.wann ? z.wann : datum ? datumLang(datum) : '';
      const feld = zeile.querySelector('.termin');
      if (feld) feld.hidden = !datum;
      if (!datum) continue;
      const n = Math.round((tagAus(datum) - heute) / 864e5);
      zeile.querySelector('.termin .wann').textContent = wann;
      const tage = zeile.querySelector('.tage');
      tage.textContent = wort(n);
      tage.classList.toggle('bald', n >= 0 && n <= 7);
      // ausgeblendete Module (anderer Studiengang) zählen nicht für die nächste Prüfung
      if (n >= 0 && !zeile.closest('li').hidden && (!naechste || n < naechste.n)) naechste = { n, zeile, wann };
    }
    const box = document.getElementById('naechste');
    box.hidden = !naechste;
    if (naechste) {
      const z = naechste.zeile;
      document.getElementById('naechste-was').textContent = `${z.dataset.modul} · ${z.dataset.pruefung}`;
      document.getElementById('naechste-wann').textContent = `${naechste.wann} · ${wort(naechste.n)}`;
      document.getElementById('naechste-link').href = z.getAttribute('href');
    }
  }
  // Offline: Der Service Worker (sw.js) speichert die Modulwahl beim ersten Besuch und jedes Modul beim ersten Öffnen.
  // Ein Modul hat einen Haken, wenn alle seine Dateien (data-dateien) gespeichert sind; ohne Netz sind die übrigen
  // gedämpft. Gleicher Speicher wie in sw.js.
  const SPEICHER = 'viatempo-lernen-1';
  async function offlineZeigen() {
    const zeilen = [...document.querySelectorAll('[data-dateien]')];
    const da = new Set();
    try {
      if ('caches' in window && await caches.has(SPEICHER)) {
        const c = await caches.open(SPEICHER);
        for (const zeile of zeilen) {
          const dateien = zeile.dataset.dateien.split(' ').filter(Boolean);
          const gefunden = await Promise.all(dateien.map(f => c.match(new URL(f, location.href).href)));
          if (dateien.length && gefunden.every(Boolean)) da.add(zeile);
        }
      }
    } catch { /* ohne Speicher (privater Modus): keine Haken */ }
    const ohneNetz = navigator.onLine === false;
    for (const zeile of zeilen) {
      const gespeichert = da.has(zeile);
      const fehlt = ohneNetz && !gespeichert;
      zeile.querySelector('.haken').hidden = !gespeichert;
      zeile.querySelector('.offline-sr').hidden = !gespeichert;
      zeile.querySelector('.offline-text').hidden = !fehlt;
      zeile.querySelector('.inhalt').hidden = fehlt;
      zeile.classList.toggle('ohne-netz', fehlt);
    }
    // Module mit eigener App (Spanisch): ohne Netz nicht da
    for (const zeile of document.querySelectorAll('[data-extern]')) {
      zeile.querySelector('.offline-text').hidden = !ohneNetz;
      const inhalt = zeile.querySelector('.inhalt');
      if (inhalt) inhalt.hidden = ohneNetz;
      zeile.classList.toggle('ohne-netz', ohneNetz);
    }
    document.querySelector('.offline-legende').hidden = !da.size;
  }

  // Mein Studiengang (nur ab zwei Studiengängen im Katalog): blendet Module anderer Studiengänge aus, ein Modul ohne
  // Angabe zählt für alle; Fächer und Stufen ohne sichtbares Modul verschwinden. Die Wahl bleibt im Browser
  // (lernen-studiengang).
  const wahl = document.getElementById('studiengang');
  function filtern() {
    const sg = wahl ? wahl.value : '';
    for (const zeile of document.querySelectorAll('.zeile[data-studiengaenge]')) {
      const liste = zeile.dataset.studiengaenge.split(' ').filter(Boolean);
      zeile.closest('li').hidden = Boolean(sg) && liste.length > 0 && !liste.includes(sg);
    }
    // Fächer und Stufen ohne sichtbares Modul verschwinden
    for (const f of document.querySelectorAll('.fach')) f.hidden = !f.querySelector('.liste > li:not([hidden])');
    const abschnitte = [...document.querySelectorAll('.abschnitt.stufe')];
    for (const a of abschnitte) a.hidden = !a.querySelector('.liste > li:not([hidden])');
    const keine = document.getElementById('keine-module');
    if (keine) keine.hidden = abschnitte.some(a => !a.hidden);
  }
  if (wahl) {
    let gespeichert = '';
    try { gespeichert = localStorage.getItem('lernen-studiengang') || ''; } catch { /* ohne Speicher: alle */ }
    if ([...wahl.options].some(o => o.value === gespeichert)) wahl.value = gespeichert;
    wahl.addEventListener('change', () => {
      try { localStorage.setItem('lernen-studiengang', wahl.value); } catch { /* ohne Speicher: nur jetzt */ }
      filtern();
      zeigen();
    });
  }

  filtern();
  zeigen();
  offlineZeigen();
  addEventListener('online', offlineZeigen);
  addEventListener('offline', offlineZeigen);
  // Zurück aus einem Modul: der Browser zeigt die Seite aus dem Speicher, Datum und Haken können sich geändert haben
  addEventListener('pageshow', e => { if (e.persisted) { zeigen(); offlineZeigen(); } });
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline weiter */ }));
  }

  // Installieren: Chrome, Edge und Android bieten es an (beforeinstallprompt), Safari auf iPhone und iPad nicht,
  // dort steht ein Hinweis. In der installierten App erscheint beides nicht.
  const knopf = document.querySelector('[data-installieren]');
  let angebot = null;
  addEventListener('beforeinstallprompt', e => { angebot = e; knopf.hidden = false; });
  addEventListener('appinstalled', () => { angebot = null; knopf.hidden = true; });
  knopf.addEventListener('click', async () => {
    if (!angebot) return;
    const a = angebot;
    angebot = null;
    knopf.hidden = true;
    try { await a.prompt(); } catch { /* schon gezeigt oder abgelehnt */ }
  });
  const installiert = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  document.querySelector('.ios-hinweis').hidden = !apple || installiert;
}
