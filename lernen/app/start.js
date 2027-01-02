// Übersicht des Lernportals: Bereiche mit ihren Modulen, zuletzt geöffnete Module, Tage bis zu jeder eingetragenen
// Prüfung und die nächste im Band oben, Offline und Installieren.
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
      if (n >= 0 && (!naechste || n < naechste.n)) naechste = { n, zeile, wann };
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
  // Offline: Der Service Worker (sw.js) speichert die Übersicht beim ersten Besuch und jedes Modul beim ersten Öffnen.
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

  // Bereiche: die Übersicht zeigt eine Kachel pro Bereich, «#eit» dessen Stufen und Module. Eine Ansicht nach der anderen
  // im selben Dokument: Zurück im Browser geht eine Ebene hinauf, die Übersicht steht wieder an ihrer Stelle.
  // Ohne Skript (und bis es läuft) zeigt das CSS den Bereich aus der Adresse (:target).
  const haupt = document.getElementById('haupt');
  const stellen = {}; // Ansicht → wie weit sie gerollt war
  const ausAdresse = () => { const id = location.hash.slice(1); return document.getElementById(id)?.matches('.bereich') ? id : ''; };
  let ansicht = null;
  function zeigeBereich(id, { rollen = false, fokus = false } = {}) {
    const vorher = ansicht;
    ansicht = id;
    for (const b of document.querySelectorAll('.bereich')) b.classList.toggle('offen', b.id === id);
    haupt.dataset.ansicht = id || 'uebersicht'; // bewegung.js: eine andere Ansicht blendet als Ganzes auf
    const b = id && document.getElementById(id);
    document.title = b ? `${b.dataset.name}: Lernportal` : 'Lernportal';
    // Der Pfeil im Modul führt in den Bereich zurück, aus dem man kam (app.js)
    if (b && !b.matches('.nachschlagen')) try { localStorage.setItem('lernen-bereich', id); } catch { /* ohne Speicher: der erste Bereich des Moduls */ }
    if (rollen) scrollTo({ top: id ? 0 : stellen[''] || 0, behavior: 'instant' });
    // Tastatur und Vorlesen: hinein auf den Titel, hinaus auf die Kachel, von der man kam
    if (fokus) (b ? b.querySelector('h1') : haupt.querySelector(`.kachel[href="#${vorher}"]`) || haupt.querySelector('h1')).focus({ preventScroll: true });
  }
  addEventListener('scroll', () => { stellen[ansicht] = scrollY; }, { passive: true });
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('.kachel, .zurueck');
    if (!a) return;
    e.preventDefault();
    const hinein = a.matches('.kachel');
    // Kam man von der Übersicht, geht der Pfeil im Verlauf zurück, sonst (Adresse, Modul) neu zur Übersicht
    if (!hinein && history.state?.von === 'uebersicht') return history.back();
    history.pushState(hinein ? { von: 'uebersicht' } : null, '', hinein ? a.getAttribute('href') : location.pathname);
    zeigeBereich(ausAdresse(), { rollen: true, fokus: true });
  });
  addEventListener('popstate', () => { if (ausAdresse() !== ansicht) zeigeBereich(ausAdresse(), { rollen: true, fokus: true }); });

  // Weiterlernen: die zuletzt geöffneten Module (app.js, lernen-zuletzt), höchstens drei, mit derselben Zeile wie im Bereich
  function weiterZeigen() {
    let zuletzt = [];
    try { zuletzt = JSON.parse(localStorage.getItem('lernen-zuletzt')) || []; } catch { /* ohne Speicher: nichts */ }
    const box = document.getElementById('weiter');
    const zeilen = (Array.isArray(zuletzt) ? zuletzt : []).map(k => document.querySelector(`.bereich .zeile[data-kuerzel="${CSS.escape(String(k))}"]`)).filter(Boolean).slice(0, 3);
    box.querySelector('.liste').replaceChildren(...zeilen.map(z => z.closest('li').cloneNode(true)));
    box.hidden = !zeilen.length;
  }

  // Mein Stand (Auftrag 86): eine Zeile je Modul, in dem schon etwas gelernt wurde. Den Anteil, der sitzt, schreibt
  // das Modul selbst (app.js, lernen-<kuerzel>-kurzstand); fällig ist, was Karten, Formeln, Fehler und Trainer bis heute
  // wieder wollen (gleiche Felder f wie in app.js, ohne «Meine Themen»).
  const lesen = (k, std) => { try { return JSON.parse(localStorage.getItem(k)) ?? std; } catch { return std; } };
  const isoHeute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function faelligIn(k) {
    const h = isoHeute(), f = e => !!e?.f && e.f <= h;
    const boxen = Object.values(lesen(`lernen-${k}-boxen`, {}) || {});
    const fehler = lesen(`lernen-${k}-fehler`, []);
    const tf = Object.values(lesen(`lernen-${k}-trainer`, {})?.fehler || {});
    return boxen.filter(f).length + (Array.isArray(fehler) ? fehler.filter(e => e.art === 'quiz' && f(e)).length : 0) + tf.filter(e => e.n > 0 || f(e)).length;
  }
  function standZeigen() {
    const box = document.getElementById('mein-stand');
    const jetzt = new Date(), heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    const gesehen = new Set(), zeilen = [];
    for (const z of document.querySelectorAll('.bereich .zeile[data-kuerzel]')) {
      const k = z.dataset.kuerzel;
      if (gesehen.has(k)) continue;
      gesehen.add(k);
      const ks = lesen(`lernen-${k}-kurzstand`, null);
      if (!ks || typeof ks.p !== 'number') continue;
      const p = Math.max(0, Math.min(100, Math.round(ks.p)));
      const datum = eingetragen(k), n = datum ? Math.round((tagAus(datum) - heute) / 864e5) : null, fa = faelligIn(k);
      const teile = [`${p} % sitzt`, n !== null && n >= 0 && `Prüfung ${wort(n)}`, fa && `${fa} heute fällig`].filter(Boolean);
      const li = document.createElement('li');
      li.innerHTML = `<a class="zeile" href=""><span class="ring${p ? '' : ' leer-ring'}" style="--p:${p}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle class="voll" cx="24" cy="24" r="20" pathLength="100"/></svg></span>`
        + '<span class="text"><span class="name"></span><span class="neben"></span></span><span class="pille akzent">Weiter</span></a>';
      const a = li.querySelector('a');
      a.href = z.getAttribute('href');
      a.dataset.standModul = k;
      li.querySelector('.name').textContent = z.querySelector('.name')?.textContent || k;
      li.querySelector('.neben').textContent = teile.join(' · ');
      zeilen.push(li);
    }
    box.querySelector('.liste').replaceChildren(...zeilen);
    box.hidden = !zeilen.length;
  }

  weiterZeigen();
  standZeigen();
  zeigeBereich(ausAdresse());
  zeigen();
  offlineZeigen();
  addEventListener('online', offlineZeigen);
  addEventListener('offline', offlineZeigen);
  // Zurück aus einem Modul: der Browser zeigt die Seite aus dem Speicher, Datum und Haken können sich geändert haben
  addEventListener('pageshow', e => { if (e.persisted) { weiterZeigen(); standZeigen(); zeigen(); offlineZeigen(); } });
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
