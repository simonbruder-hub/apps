"""Kombination nach Simons Wahl (15.12.2026): am Laptop Entwurf A, am Handy Entwurf C, dazu die Bereichssymbole
von B und die Schreibweise ViaTempo. Nach dem Vorbild von Ebury zwei Abschnitte mit Bewegung beim Scrollen:
die vier Bereiche als Kartenstapel (Bilder aus figuren.py) und ein Abschnitt, in dem das Bild rechts stehen bleibt
und mit jedem Schritt wechselt. bau.py ruft seite() auf und übergibt sich selbst als b.
"""
import figuren

TITEL = {'lernen': 'Formeln nachschlagen, Schaltungen ausprobieren und konzentriert lernen.',
         'arbeiten': 'Arbeitszeit erfassen, fokussiert arbeiten und den Lohn umrechnen.',
         'bewerben': 'Bewerbungen im Blick behalten und die Lohnvorstellung prüfen.',
         'alltag': 'Haushaltskasse, Rezepte und eine kurze Pause zwischendurch.'}


def schritte(b):
    return [
        dict(titel='Läuft auch ohne Internet',
             text='Die Apps laufen im Browser, auf Laptop und Handy. Einmal geöffnet, funktionieren die meisten auch '
                  'offline, zum Beispiel der Pomodoro-Timer in Taktwerk.',
             link=('Taktwerk öffnen', b.TAKT), bild='taktwerk', art='telefon',
             alt='Taktwerk auf dem Handy: Pomodoro-Timer mit 25 Minuten',
             chips=[('Fokus', '25:00'), ('Projekte', 'pro Fach'), ('Offline', 'bereit')]),
        dict(titel='Deine Daten bleiben bei dir',
             text='Eingaben speichern die Apps auf deinem Gerät. Ein Konto brauchst du nur, um Taktwerk oder den '
                  'Haushalt zwischen deinen Geräten abzugleichen.',
             link=('Lohnrechner öffnen', b.LOHN), bild='lohnrechner', art='telefon',
             alt='Lohnrechner auf dem Handy: Monatslohn, Pensum, Ferien und Feiertage',
             chips=[('Monatslohn brutto', '5000 Fr.'), ('Pensum', '100&nbsp;%'), ('Gespeichert', 'nur hier')]),
        dict(titel='Zum Ausprobieren gemacht',
             text='Im Lernlabor baust du Schaltungen aus R, L und C, legst den Schalter um und siehst Strom und '
                  'Spannung live, statt nur Formeln zu lesen.',
             link=('Zum Baukasten', b.LABOR + '#/et/bauen'), bild='lernlabor', art='fenster',
             alt='Baukasten des Lernlabors mit Spannungsquelle, Umschalter, Widerstand und Kondensator',
             chips=[('U1 Quelle', '10&nbsp;V'), ('R1 Widerstand', '1&nbsp;kΩ'), ('C1 Kondensator', '100&nbsp;µF')]),
    ]


def bilder(name, breite, hoehe, alt):
    return ''.join(f'<img class="nur-{s}" src="bilder/{name}{d}.webp" width="{breite}" height="{hoehe}" '
                   f'loading="lazy" alt="{alt}">' for s, d in (('hell', ''), ('dunkel', '-dunkel')))


def buehnenbild(b, n, s):
    if s['art'] == 'telefon':
        geraet = f'<div class="g-telefon">{bilder(s["bild"], 600, 1298, s["alt"])}</div>'
    else:
        geraet = f'<div class="g-fenster">{bilder(s["bild"], 1280, 800, s["alt"])}</div>'
    chips = ''.join(f'<li class="g-chip" style="--k:{k}"><span>{t}</span><b>{w}</b></li>'
                    for k, (t, w) in enumerate(s['chips']))
    return f'<figure class="g-bild" data-n="{n}">{geraet}<ul class="g-chips">{chips}</ul></figure>'


def spirale_grund(b):
    ps = b.logo.P(b.logo.spirale(60, 60, 58, 3.4, 0, 1, 260, 0.6))
    return (f'<svg class="g-spirale" viewBox="0 0 120 120" aria-hidden="true" focusable="false">'
            f'<polyline points="{ps}" fill="none" stroke="#FFFFFF" stroke-opacity=".07" stroke-width=".8" '
            'stroke-linecap="round"/></svg>')


def karte(b, i, x):
    k = x['id']
    zeilen = ''.join(b.zeile(e, 'h4') for e in b.EINTRAEGE[k])
    return (f'<span class="anker" id="{k}" style="--i:{i}"></span>'
            f'<article class="karte" style="--i:{i}" aria-labelledby="h-{k}">'
            f'<div class="k-text"><div class="k-kopf"><span class="k-zeichen">{b.strich(b.SYMBOL[k])}</span>'
            f'<h3 id="h-{k}">{x["name"]}</h3></div><p class="k-titel">{TITEL[k]}</p><ul class="liste k-liste">{zeilen}</ul></div>'
            f'<div class="k-bild" aria-hidden="true"><div class="k-buehne">{b.stil(figuren.FIGUREN[k]())}</div></div>'
            '</article>')


def startplatz(b):
    schnell = ''.join(f'<li><a class="chip i-{a}" href="{u}">{b.ic(a)}<span>{t}</span></a></li>' for a, t, u in b.SCHNELL)
    filter_ = '<button type="button" data-b="" aria-pressed="true">Alle</button>' + ''.join(
        f'<button type="button" data-b="{x["id"]}" aria-pressed="false">{b.strich(b.SYMBOL[x["id"]])}{x["kurz"]}</button>'
        for x in b.BEREICHE)
    raster = ''
    for k, name, ber, url, status, wort in b.APPS:
        inhalt = f'<span class="flaeche">{b.ic(k)}</span><b>{name}</b>'
        if status:
            inhalt += f'<span class="pille">{b.STATUS[status]}</span>'
        el = f'<a class="app i-{k}" href="{url}">{inhalt}</a>' if url else f'<div class="app i-{k}">{inhalt}</div>'
        raster += f'<li data-b="{ber}" data-s="{name.lower()} {wort}">{el}</li>'
    return f'''<div class="wrap startplatz nur-klein">
<section class="start">
<p class="gruss" id="gruss">Hallo</p>
<h1>Was willst du tun?</h1>
<div class="suche">{b.strich(b.LUPE)}<label class="unsichtbar" for="suche">Apps durchsuchen</label><input id="suche" type="search" placeholder="App oder Aufgabe suchen" autocomplete="off" enterkeyhint="search"><kbd aria-hidden="true">/</kbd></div>
<ul class="schnell" aria-label="Schnellstart">{schnell}</ul>
</section>
<section class="alle" aria-labelledby="h-alle">
<div class="alle-kopf"><h2 id="h-alle">Alle Apps</h2><div class="filter" role="group" aria-label="Nach Bereich filtern">{filter_}</div></div>
<ul class="raster">{raster}</ul>
<div class="leer" id="leer" hidden>{b.LEER_SVG}<b>Nichts gefunden</b><p>Versuch es mit «Lohn», «Rezept» oder «Schaltung».</p></div>
</section>
</div>'''


def geschichte(b):
    ss = schritte(b)
    text = ''
    for n, s in enumerate(ss):
        titel, url = s['link']
        klein = f'<div class="g-klein" aria-hidden="true"><div class="g-rahmen">{spirale_grund(b)}{buehnenbild(b, n, s)}</div></div>'
        text += (f'<li class="schritt{" aktiv" if n == 0 else ""}" data-n="{n}"><h3>{s["titel"]}</h3><p>{s["text"]}</p>'
                 f'<a class="mehr" href="{url}">{titel}{b.strich(b.PFEIL)}</a>{klein}</li>')
    gross = ''.join(buehnenbild(b, n, s) for n, s in enumerate(ss))
    return f'''<section class="geschichte" data-aktiv="0" aria-labelledby="h-geschichte">
<div class="wrap g-kopf"><h2 id="h-geschichte">So funktionieren die Apps</h2></div>
<div class="wrap g-raster">
<ol class="schritte">{text}</ol>
<div class="g-buehne" aria-hidden="true"><div class="g-rahmen">{spirale_grund(b)}{gross}</div></div>
</div>
</section>'''


def css(b):
    # Vom Startbildschirm (C) nur die eigenen Regeln, Kopf und Fuss kommen von A.
    c = '\n'.join(z for z in b.C_CSS.split('\n')
                  if not z.startswith(('.kopf', '.marke', '.fuss')))
    aktiv = ', '.join(f'.geschichte[data-aktiv="{n}"] .g-buehne .g-bild[data-n="{n}"]' for n in range(3))
    return b.A_CSS + c + figuren.CSS + '''
/* Kombination: am Laptop A, am Handy C */
.kopf .datum { display: none; }
@media (min-width: 761px) { .nur-klein { display: none !important; } }
@media (max-width: 760px) {
  .nur-gross { display: none !important; }
  .kopf .haupt { display: none; }
  .kopf .datum { display: block; }
}
.startplatz { padding-bottom: clamp(40px, 8vw, 96px); }
.filter button { display: inline-flex; align-items: center; gap: 8px; }
.filter button svg { width: 18px; height: 18px; flex: none; }
.riesig { font-size: clamp(84px, 26vw, 560px); }

/* Kartenstapel */
html { scroll-padding-top: 0; }
.stapel { --karte: light-dark(#FDFCF9, #131915); --buehne: light-dark(#141A16, #0B100D); --schleier: light-dark(#E2ECE4, #0F1411);
  --oben: 24px; --lasche: 56px; --n: 4; --hoehe: clamp(400px, calc(100svh - var(--oben) - (var(--n) - 1) * var(--lasche) - 40px), 560px);
  padding-block: clamp(72px, 10vw, 128px) clamp(56px, 8vw, 104px);
  background: linear-gradient(180deg, var(--bg), var(--tint) 12%, var(--tint) 88%, var(--bg)); }
.stapel-kopf, .g-kopf { max-width: 780px; margin: 0 auto clamp(40px, 6vw, 72px); text-align: center; }
.stapel-kopf h2, .g-kopf h2 { font-size: clamp(38px, 5.4vw, 72px); }
.stapel-kopf p { margin-top: 18px; color: var(--ink2); font-size: clamp(18px, 1.5vw, 21px); }
.anker { display: block; height: 0; scroll-margin-top: calc(var(--oben) + var(--i) * var(--lasche)); }
.karte { position: sticky; top: min(calc(var(--oben) + var(--i) * var(--lasche)), calc(100svh - var(--h, 0px) - 16px));
  display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); margin-bottom: 24px;
  min-height: calc(var(--hoehe) + (var(--n) - 1 - var(--i)) * var(--lasche));
  border-radius: 28px; overflow: hidden; background: var(--karte); --gap: var(--karte);
  box-shadow: 0 0 0 1px light-dark(rgb(0 0 0 / .05), rgb(255 255 255 / .07)), 0 32px 64px -40px light-dark(rgb(23 63 44 / .5), rgb(0 0 0 / .8));
  transform-origin: 50% 0; transform: scale(calc(1 - var(--p, 0) * .045)); }
.karte:last-of-type { margin-bottom: 0; }
.karte::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; background: var(--schleier);
  opacity: calc(var(--p, 0) * .82); pointer-events: none; }
.k-text { display: flex; flex-direction: column; padding: 0 clamp(24px, 3.4vw, 48px) clamp(16px, 2vw, 28px); }
.k-kopf { position: relative; z-index: 2; display: flex; align-items: center; gap: 14px; flex: none; height: var(--lasche); }
.k-zeichen { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: var(--btn); color: var(--btn-ink); }
.k-zeichen svg { width: 22px; height: 22px; }
.k-kopf h3 { font: 500 18px/1.2 var(--text); letter-spacing: 0; }
.k-titel { margin-top: 4px; font: 400 clamp(24px, 2.2vw, 30px)/1.16 var(--titel); letter-spacing: -.02em; text-wrap: balance; }
.k-liste { display: grid; margin-top: clamp(14px, 2vw, 24px); }
.z-name { margin: 0; }
.karte .zeile { padding-block: 10px; }
.karte .z-neben { margin-top: 0; }
.karte .zeile .ic { width: 40px; height: 40px; }
.karte .z-name { font-size: 19px; }
.karte .z-kurz { font-size: 16px; }
.karte .z-neben a { min-height: 32px; font-size: 15px; }
.karte .pfeil { width: 40px; height: 40px; }
@media (pointer: coarse) { .karte .z-neben a { min-height: 44px; } }
.k-bild { position: relative; display: grid; align-content: start;
  background: radial-gradient(closest-side at 50% calc(var(--hoehe) / 2), rgb(124 199 149 / .16), transparent 70%), var(--buehne); }
.k-buehne { display: grid; place-items: center; height: var(--hoehe); }
.k-bild:not(.laeuft) *, .karte.verdeckt .k-bild * { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) { .karte { transform: none; } }
@media (min-width: 761px) and (max-height: 760px) {
  .stapel { --lasche: 48px; }
  .k-titel { font-size: 24px; }
  .karte .z-kurz { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}

/* Bild bleibt stehen, Text läuft vorbei */
.geschichte { padding-block: clamp(80px, 11vw, 144px) clamp(24px, 4vw, 48px); }
.g-raster { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 6vw, 96px); align-items: start; }
.schritte { display: grid; margin: 0; padding: 0; list-style: none; }
.schritt { position: relative; min-height: 72svh; padding: 4px 0 0 32px; opacity: .38; transition: opacity .5s ease; }
.schritt:last-child { min-height: min(620px, 80svh); }
.schritt::before { content: ""; position: absolute; left: 0; top: 8px; width: 3px; height: clamp(36px, 3.8vw, 52px); border-radius: 2px;
  background: var(--line2); transition: background-color .4s ease; }
.schritt.aktiv { opacity: 1; }
.schritt.aktiv::before { background: var(--wald); }
.schritt h3 { font-size: clamp(32px, 3.6vw, 52px); }
.schritt p { margin-top: 16px; max-width: 30em; font-size: clamp(18px, 1.4vw, 20px); color: var(--ink2); }
.mehr { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin-top: 12px; font-weight: 700; color: var(--ink); text-decoration: none; }
.mehr svg { width: 18px; height: 18px; transition: transform .2s ease; }
.mehr:hover svg { transform: translate(2px, -2px); }
.g-buehne { position: sticky; top: max(24px, calc(50svh - min(310px, 40svh))); }
.g-rahmen { position: relative; aspect-ratio: 1 / 1.04; max-height: 80svh; margin-inline: auto; border-radius: 28px; overflow: hidden; isolation: isolate;
  background: radial-gradient(120% 90% at 18% 0%, #2E7550, #173F2C 55%, #0F2418); }
.g-spirale { position: absolute; left: -30%; top: -24%; width: 160%; height: auto; animation: g-drehen 90s linear infinite; }
@keyframes g-drehen { to { transform: rotate(360deg); } }
.g-bild { position: absolute; inset: 0; margin: 0; opacity: 0; transform: scale(1.04); transition: opacity .6s ease, transform .9s cubic-bezier(.2, .8, .2, 1); }
.g-telefon { position: absolute; left: 22%; right: 22%; top: 8%; aspect-ratio: 390 / 844; padding: 8px; border-radius: 44px; background: #0B0F0D;
  box-shadow: 0 0 0 1px rgb(255 255 255 / .08), 0 40px 80px -30px rgb(0 0 0 / .65); }
.g-telefon img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 36px; }
.g-fenster { position: absolute; left: 8%; width: 118%; top: 12%; border-radius: 14px; overflow: hidden; box-shadow: 0 0 0 1px rgb(255 255 255 / .1), 0 40px 80px -30px rgb(0 0 0 / .65); }
.g-chips { position: absolute; left: 6%; right: 6%; bottom: 5%; display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.g-chip { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 52px; padding: 0 18px; border-radius: 14px;
  background: rgb(14 30 21 / .84); border: 1px solid rgb(255 255 255 / .16); color: #F4F7F4; font-size: 16px;
  backdrop-filter: blur(14px) saturate(1.3); -webkit-backdrop-filter: blur(14px) saturate(1.3);
  opacity: 0; transform: translateY(16px); transition: opacity .5s ease, transform .6s cubic-bezier(.2, .8, .2, 1); transition-delay: calc(160ms + var(--k) * 110ms); }
.g-chip b { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
''' + aktiv + ' { opacity: 1; transform: none; }\n' + ', '.join(f'{x} .g-chip' for x in aktiv.split(', ')) + ''' { opacity: 1; transform: none; }
.g-klein { display: none; }
@media (max-width: 760px) {
  .stapel { --oben: 12px; --lasche: 10px; }
  .karte { grid-template-columns: 1fr; min-height: 0; margin-bottom: 16px; border-radius: 22px; }
  .k-text { padding: 0 20px 20px; }
  .k-kopf { height: 60px; }
  .k-bild { order: -1; }
  .k-buehne { height: 190px; }
  .k-bild { background: radial-gradient(closest-side, rgb(124 199 149 / .16), transparent 75%), var(--buehne); }
  .figur { width: 190px; --s: .6; }
  .g-raster { grid-template-columns: 1fr; }
  .g-buehne { display: none; }
  .schritt, .schritt:last-child { min-height: 0; padding: 0 0 56px 20px; opacity: 1; }
  .schritt::before { background: var(--wald); }
  .g-klein { display: block; margin-top: 20px; }
  .g-klein .g-rahmen { aspect-ratio: 4 / 5; }
  .g-klein .g-bild { opacity: 1; transform: none; }
  .schritt.aktiv .g-klein .g-chip { opacity: 1; transform: none; }
}
'''


JS = '''
{
  const q = document.getElementById('suche');
  const leer = document.getElementById('leer');
  const items = [...document.querySelectorAll('.raster li')];
  const tasten = [...document.querySelectorAll('.filter button')];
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
  };
  q.addEventListener('input', zeigen);
  for (const k of tasten) k.addEventListener('click', () => {
    bereich = k.dataset.b;
    for (const x of tasten) x.setAttribute('aria-pressed', String(x === k));
    zeigen();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && q.offsetParent && document.activeElement !== q) { e.preventDefault(); q.focus(); }
  });
  const jetzt = new Date();
  const h = jetzt.getHours();
  document.getElementById('gruss').textContent = h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend';
  document.getElementById('datum').textContent = jetzt.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
}
{
  const karten = [...document.querySelectorAll('.karte')];
  let tops = [], hoehen = [], geplant = false;
  const zeichnen = () => {
    geplant = false;
    for (let i = 0; i < karten.length - 1; i++) {
      const unten = tops[i] + hoehen[i];
      const weg = unten - tops[i + 1];
      const naechste = karten[i + 1].getBoundingClientRect().top;
      const p = weg > 0 ? Math.min(1, Math.max(0, (unten - naechste) / weg)) : 0;
      karten[i].style.setProperty('--p', p.toFixed(3));
      karten[i].classList.toggle('verdeckt', p > 0.97);
    }
  };
  const messen = () => {
    for (const k of karten) k.style.setProperty('--h', k.offsetHeight + 'px');
    tops = karten.map((k) => parseFloat(getComputedStyle(k).top) || 0);
    hoehen = karten.map((k) => k.offsetHeight);
    zeichnen();
  };
  addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(zeichnen); } }, { passive: true });
  addEventListener('resize', messen);
  if (document.fonts) document.fonts.ready.then(messen);
  messen();
  const sicht = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) e.target.classList.toggle('laeuft', e.isIntersecting);
  });
  for (const x of document.querySelectorAll('.k-bild')) sicht.observe(x);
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
'''


def seite(b):
    karten = ''.join(karte(b, i, x) for i, x in enumerate(b.BEREICHE))
    nav = ''.join(f'<a href="#{x["id"]}">{x["kurz"]}</a>' for x in b.BEREICHE)
    suche = ('Kombinierter Entwurf der Startseite von ViaTempo: am Laptop ruhig mit grossem Titel und Bildschirmfotos, '
             'am Handy ein Startbildschirm mit Suche und allen Apps. Dazu die vier Bereiche als Kartenstapel mit bewegten '
             'Bildern und ein Abschnitt, in dem das Bild beim Scrollen wechselt.')
    return b.kopf_html('Startseite, Kombination', suche, css(b)) + f'''<body class="kombi">
{b.sprite()}
{b.leiste('kombi')}
<header class="wrap kopf">{b.marke('ViaTempo')}<nav class="haupt" aria-label="Bereiche">{nav}</nav><p class="datum" id="datum">Dienstag, 15. Dezember</p></header>
<main id="start">
<section class="held nur-gross">
<div class="wrap held-raster">
<div>
<h1>Werkzeuge für Studium, Arbeit und Alltag.</h1>
<p class="lead">Kleine Apps, die ich für mich gebaut habe und gerne teile. Kostenlos und ohne Werbung, die meisten laufen auch offline.</p>
<div class="aktionen"><a class="knopf" href="#bereiche">Apps ansehen</a><a class="knopf zweit" href="{b.TAKT}">Taktwerk öffnen</a></div>
</div>
<div class="bilder">
<div class="telefon t1">{bilder('taktwerk', 600, 1298, 'Taktwerk auf dem Handy: Pomodoro-Timer mit 25 Minuten').replace(' loading="lazy"', '')}</div>
<div class="telefon t2">{bilder('lohnrechner', 600, 1298, 'Lohnrechner auf dem Handy: Monatslohn, Pensum, Ferien und Feiertage').replace(' loading="lazy"', '')}</div>
</div>
</div>
</section>
{startplatz(b)}
<section class="stapel" id="bereiche" aria-labelledby="h-bereiche">
<div class="wrap stapel-kopf"><h2 id="h-bereiche">Vier Bereiche</h2><p>Scroll durch die Bereiche oder spring direkt in eine App. Alle laufen im Browser, auf Laptop und Handy.</p></div>
<div class="wrap karten">{karten}</div>
</section>
{geschichte(b)}
</main>
<section class="schluss" aria-labelledby="h-neu">
<div class="wrap schluss-raster">
<h2 id="h-neu">Neue Apps kommen dazu.</h2>
<p>Als Nächstes der Study Hub mit Formelbuch und Semesterplaner, danach ein Tracker für Bewerbungen. Alles bleibt kostenlos und ohne Werbung.</p>
</div>
<footer class="wrap fuss"><nav aria-label="Weitere Links">{b.FUSS_LINKS}</nav><p>Gebaut von Simon, 2026</p></footer>
<div class="riesig" aria-hidden="true">ViaTempo</div>
</section>
<script>{JS}</script>
</body>
</html>
'''
