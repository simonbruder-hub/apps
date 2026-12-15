// ViaTempo: Stilseite. Farbschema umschalten (nur auf dieser Seite), Filter und Bewegung vorführen.
{
  const wahl = [...document.querySelectorAll('[data-thema]')];
  for (const k of wahl) k.addEventListener('click', () => {
    if (k.dataset.thema) document.documentElement.dataset.theme = k.dataset.thema;
    else delete document.documentElement.dataset.theme;
    for (const x of wahl) x.setAttribute('aria-pressed', String(x === k));
  });

  const filter = [...document.querySelectorAll('#probe-filter button')];
  for (const k of filter) k.addEventListener('click', () => {
    for (const x of filter) x.setAttribute('aria-pressed', String(x === k));
  });

  const bahnen = document.getElementById('bahnen');
  document.getElementById('bewegen').addEventListener('click', () => bahnen.classList.toggle('an'));
}
