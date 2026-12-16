// Modulwahl der ET-App: Tage bis zu jeder Prüfung und die nächste Prüfung im Band oben.
// Hat jemand im Modul ein eigenes Datum gespeichert (lernen-<kuerzel>-pruefung, siehe app.js), gilt dieses:
// eine andere Klasse, eine verschobene Prüfung oder leer für «keine Prüfung».
{
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const tagAus = iso => { const [j, m, t] = iso.split('-').map(Number); return new Date(j, m - 1, t); };
  const datumLang = iso => tagAus(iso).toLocaleDateString('de-CH', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const wort = n => (n === 0 ? 'heute' : n === 1 ? 'morgen' : n > 1 ? `in ${n} Tagen` : 'vorbei');
  function eigenes(kuerzel) {
    try {
      const e = JSON.parse(localStorage.getItem(`lernen-${kuerzel}-pruefung`));
      return e && typeof e.datum === 'string' && (e.datum === '' || ISO.test(e.datum)) ? e.datum : null;
    } catch { return null; }
  }
  function zeigen() {
    const jetzt = new Date();
    const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    let naechste = null;
    for (const zeile of document.querySelectorAll('[data-kuerzel]')) {
      const z = zeile.dataset;
      const eigen = eigenes(z.kuerzel);
      const datum = eigen ?? z.datum;
      const wann = eigen !== null ? (eigen ? `${datumLang(eigen)} (eigenes Datum)` : '') : z.wann;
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
  zeigen();
  // Zurück aus einem Modul: der Browser zeigt die Seite aus dem Speicher, das Datum kann sich geändert haben
  addEventListener('pageshow', e => { if (e.persisted) zeigen(); });
}
