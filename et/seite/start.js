// Modulwahl der ET-App: Tage bis zu jeder Prüfung und die nächste Prüfung im Band oben.
{
  const heute = new Date();
  heute.setHours(0, 0, 0, 0);
  const tage = iso => Math.round((new Date(`${iso}T00:00:00`) - heute) / 864e5);
  const wort = n => (n === 0 ? 'heute' : n === 1 ? 'morgen' : n > 1 ? `in ${n} Tagen` : 'vorbei');
  let naechste = null;
  for (const zeile of document.querySelectorAll('[data-datum]')) {
    const n = tage(zeile.dataset.datum);
    const feld = zeile.querySelector('.tage');
    if (feld) {
      feld.textContent = wort(n);
      feld.classList.toggle('bald', n >= 0 && n <= 7);
    }
    if (n >= 0 && (!naechste || n < naechste.n)) naechste = { n, zeile };
  }
  if (naechste) {
    const z = naechste.zeile;
    document.getElementById('naechste-was').textContent = `${z.dataset.modul} · ${z.dataset.pruefung}`;
    document.getElementById('naechste-wann').textContent = `${z.dataset.wann} · ${wort(naechste.n)}`;
    document.getElementById('naechste-link').href = z.getAttribute('href');
    document.getElementById('naechste').hidden = false;
  }
}
