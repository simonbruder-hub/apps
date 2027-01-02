// ViaTempo: Startseite. Vier Teile ohne Abhängigkeiten:
// 1. Startbildschirm am Handy: Gruss, Datum, Suche und Filter über alle Apps
// 2. Kartenstapel: misst, wie weit eine Karte verdeckt ist (--p von 0 bis 1 für Browser ohne Scroll-Animationen in CSS),
//    zeigt die Etiketten beim Hinscrollen und holt eine verdeckte Karte nach vorne, sobald die Tastatur in ihr landet
// 3. Abschnitt mit stehendem Bild: der Schritt in der Mitte des Fensters bestimmt das Bild (data-aktiv)
// 4. Kurzinfos der Etiketten: Escape blendet sie aus
{
  const jetzt = new Date();
  const h = jetzt.getHours();
  document.getElementById('gruss').textContent = h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend';
  document.getElementById('datum').textContent = jetzt.toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long' });

  const q = document.getElementById('suche');
  const leer = document.getElementById('leer');
  const anzahl = document.getElementById('anzahl');
  const items = [...document.querySelectorAll('#raster li')];
  const tasten = [...document.querySelectorAll('.alle .filter button')];
  let bereich = '';
  const zeigen = () => {
    const t = q.value.trim().toLowerCase();
    let n = 0;
    for (const li of items) {
      const ok = (!bereich || li.dataset.b.split(' ').includes(bereich)) && (!t || li.dataset.s.includes(t));
      li.hidden = !ok;
      if (ok) n++;
    }
    leer.hidden = n > 0;
    anzahl.textContent = n === 0 ? 'Keine App gefunden' : n === 1 ? '1 App' : `${n} Apps`;
  };
  const waehlen = (knopf) => {
    bereich = knopf.dataset.b;
    for (const x of tasten) x.setAttribute('aria-pressed', String(x === knopf));
    zeigen();
  };
  q.addEventListener('input', zeigen);
  for (const k of tasten) k.addEventListener('click', () => waehlen(k));
  document.getElementById('zuruecksetzen').addEventListener('click', () => {
    q.value = '';
    waehlen(tasten[0]);
    q.focus();
  });
  document.addEventListener('keydown', (e) => {
    const feld = e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]');
    if (e.key !== '/' || feld || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (q.offsetParent) q.focus();
    else window.ViaMenue?.oeffnen({ suche: true }); // am Laptop steckt die Suche im Menü «Alle Apps»
  });
}
{
  const karten = [...document.querySelectorAll('.karte')];
  const teile = karten.map(() => 0);
  const vonHand = !CSS.supports('animation-timeline: view()');
  let tops = [];
  let hoehen = [];
  let geplant = false;
  const zeichnen = () => {
    geplant = false;
    for (let i = 0; i < karten.length - 1; i++) {
      const unten = tops[i] + hoehen[i];
      const weg = unten - tops[i + 1];
      const naechste = karten[i + 1].getBoundingClientRect().top;
      const p = weg > 0 ? Math.min(1, Math.max(0, (unten - naechste) / weg)) : 0;
      teile[i] = p;
      if (vonHand) karten[i].style.setProperty('--p', p.toFixed(3));
      karten[i].classList.toggle('verdeckt', p > 0.97);
    }
  };
  const messen = () => {
    for (const k of karten) k.style.setProperty('--h', `${k.offsetHeight}px`);
    tops = karten.map((k) => parseFloat(getComputedStyle(k).top) || 0);
    hoehen = karten.map((k) => k.offsetHeight);
    zeichnen();
  };
  addEventListener('scroll', () => {
    if (!geplant) {
      geplant = true;
      requestAnimationFrame(zeichnen);
    }
  }, { passive: true });
  addEventListener('resize', messen);
  if (document.fonts) document.fonts.ready.then(messen);
  messen();
  // Linien und Etiketten zeichnen sich einmal, sobald das Bild gut zu sehen ist
  const sicht = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove('wartet');
      sicht.unobserve(e.target);
    }
  }, { threshold: 0.45 });
  for (const x of document.querySelectorAll('.karte .schau')) {
    x.classList.add('wartet');
    sicht.observe(x);
  }
  karten.forEach((k, i) => {
    k.addEventListener('focusin', (e) => {
      if (e.target.matches(':focus-visible') && teile[i] > 0.05) k.previousElementSibling.scrollIntoView();
    });
  });
}
{
  const g = document.querySelector('.geschichte');
  const schritte = [...g.querySelectorAll('.schritt')];
  const io = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (!e.isIntersecting) continue;
      g.dataset.aktiv = e.target.dataset.n;
      for (const s of schritte) s.classList.toggle('aktiv', s === e.target);
    }
  }, { rootMargin: '-42% 0px -42% 0px' });
  for (const s of schritte) io.observe(s);
}
{
  // Kurzinfos der Etiketten: Escape blendet sie aus, bis Maus oder Fokus die Etikette verlassen (WCAG 1.4.13)
  const zu = (li) => li.classList.remove('ruhig');
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const li of document.querySelectorAll('.etiketten li:is(:hover, :focus-within)')) li.classList.add('ruhig');
  });
  for (const li of document.querySelectorAll('.etiketten li')) {
    li.addEventListener('mouseleave', () => zu(li));
    li.addEventListener('focusout', () => zu(li));
  }
}
