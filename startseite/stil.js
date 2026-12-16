// ViaTempo: Stilseite. Filter und Bewegung vorführen; das Farbschema schaltet gemeinsam/thema.js (gilt für alle Seiten).
{
  const filter = [...document.querySelectorAll('#probe-filter button')];
  for (const k of filter) k.addEventListener('click', () => {
    for (const x of filter) x.setAttribute('aria-pressed', String(x === k));
  });

  const bahnen = document.getElementById('bahnen');
  document.getElementById('bewegen').addEventListener('click', () => bahnen.classList.toggle('an'));
}
