// ViaTempo: Stilseite. Filter, Bewegung und Animationen vorführen; das Farbschema schaltet gemeinsam/thema.js (gilt
// für alle Seiten), die Animationen selbst kommen aus gemeinsam/bewegung.js.
{
  for (const gruppe of ['probe-filter', 'probe-reiter', 'probe-kacheln']) {
    const knoepfe = [...document.querySelectorAll(`#${gruppe} button`)];
    for (const k of knoepfe) k.addEventListener('click', () => {
      for (const x of knoepfe) x.setAttribute('aria-pressed', String(x === k));
    });
  }

  // Bewegte Figuren halten an, sobald sie nicht mehr zu sehen sind
  const sicht = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) e.target.classList.toggle('laeuft', e.isIntersecting);
  });
  for (const f of document.querySelectorAll('.figur-buehne')) sicht.observe(f);

  const bahnen = document.getElementById('bahnen');
  document.getElementById('bewegen').addEventListener('click', () => bahnen.classList.toggle('an'));

  // Halten zum Bestätigen: nur ein Beispiel, gelöscht wird nichts
  let geloescht = 0;
  document.querySelector('#animationen [data-halten]').addEventListener('bestaetigt', () => {
    geloescht += 1;
    document.getElementById('halten-ausgabe').textContent = `Gelöscht: ${geloescht} (nur ein Beispiel)`;
  });

  // Skelett: kurz laden, dann treten die Zeilen auf
  const laden = document.getElementById('probe-laden');
  document.getElementById('probe-laden-knopf').addEventListener('click', () => {
    laden.setAttribute('aria-busy', 'true');
    setTimeout(() => laden.setAttribute('aria-busy', 'false'), 1200);
  });

  // Knopf mit Fortschritt: in vier Schritten fertig, oder mit Fehler
  const exportKnopf = document.getElementById('probe-export');
  exportKnopf.addEventListener('click', () => {
    if (exportKnopf.getAttribute('aria-disabled') === 'true') return;
    const f = window.ViaBewegung.fortschritt(exportKnopf);
    let anteil = 0;
    const schritt = setInterval(() => {
      anteil += 0.25;
      f.setze(anteil);
      if (anteil >= 1) {
        clearInterval(schritt);
        setTimeout(() => f.fertig('Exportiert'), 250);
      }
    }, 250);
  });
  const fehlerKnopf = document.getElementById('probe-fehler');
  fehlerKnopf.addEventListener('click', () => {
    if (fehlerKnopf.getAttribute('aria-disabled') === 'true') return;
    const f = window.ViaBewegung.fortschritt(fehlerKnopf);
    setTimeout(() => f.fehler('Nicht gespeichert (nur ein Beispiel)'), 900);
  });

  // Wischen: drei Beispielkarten im Kreis, gezählt nach Richtung
  const KARTEN = [['U = R · I', 'Spannung gleich Widerstand mal Strom'], ['P = U · I', 'Leistung gleich Spannung mal Strom'],
    ['Q = I · t', 'Ladung gleich Strom mal Zeit']];
  const gezaehlt = { rechts: 0, links: 0 };
  let karte = 0;
  document.getElementById('probe-karte').addEventListener('gewischt', (e) => {
    gezaehlt[e.detail.richtung] += 1;
    karte = (karte + 1) % KARTEN.length;
    document.getElementById('probe-karte-vorne').textContent = KARTEN[karte][0];
    document.getElementById('probe-karte-hinten').textContent = KARTEN[karte][1];
    document.getElementById('wischen-ausgabe').textContent = `Gewusst ${gezaehlt.rechts} · Nochmal ${gezaehlt.links}`;
  });

  // Fliessen: eine Zeile kommt an zweiter Stelle dazu und geht wieder
  const fluss = document.getElementById('probe-fluss');
  const flussKnopf = document.getElementById('probe-fluss-knopf');
  flussKnopf.addEventListener('click', () => {
    const neu = fluss.querySelector('.neu');
    if (neu) neu.remove();
    else {
      const li = document.createElement('li');
      li.className = 'neu';
      li.textContent = 'Spannungsteiler (neu)';
      fluss.firstElementChild.after(li);
    }
    flussKnopf.textContent = neu ? 'Zeile einfügen' : 'Zeile entfernen';
  });

  // Walze: ein neues Bild steht fest, das Band rollt vom alten dorthin
  const walzeFeld = document.getElementById('probe-walze');
  const walzeBild = document.getElementById('probe-walze-bild');
  const walzeBilder = JSON.parse(walzeFeld.dataset.bilder);
  document.getElementById('probe-walze-knopf').addEventListener('click', () => {
    const alt = walzeBild.getAttribute('src');
    const andere = walzeBilder.filter((b) => b !== alt);
    const neu = andere[Math.floor(Math.random() * andere.length)];
    const zwischen = andere.filter((b) => b !== neu).sort(() => Math.random() - 0.5).slice(0, 2);
    walzeBild.setAttribute('src', neu);
    window.ViaBewegung.walze(walzeFeld, [alt, ...zwischen, neu]);
  });

  // Kartenstapel: drei Karten, danach von vorn
  const stapel = document.getElementById('probe-stapel');
  const oben = document.getElementById('probe-stapelkarte');
  oben.addEventListener('gewischt', () => {
    const rest = Number(stapel.dataset.rest) || 3;
    stapel.dataset.rest = String(rest - 1);
    oben.firstElementChild.textContent = `${4 - rest} von 3`;
  });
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
