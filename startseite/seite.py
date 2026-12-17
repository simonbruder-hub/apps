"""Die Startseite (index.html) nach dem Entwurf «Kombination» (Aufgabe 9, Schritt 2, Wahl von Simon).

Am Laptop der ruhige Einstieg mit Titel und Bildschirmfotos, am Handy ein Startbildschirm mit Suche, Schnellstart
und allen Apps. Darunter die Bereiche als Kartenstapel mit bewegten Bildern (figuren.py), ein Abschnitt, in dem das
Bild stehen bleibt und mit jedem Schritt wechselt, und der dunkle Abschluss mit grossem Namen.
Apps, Bereiche und Kurztexte kommen aus apps.json (daten.py); hier stehen nur die Texte der Seite.
"""
from figuren import FIGUREN
from teile import LEER_SVG, esc, ic, icon, kopf, logo, pille, sprite, stil, thema_knopf, zeile

TITEL = 'ViaTempo: Werkzeuge für Studium, Arbeit und Alltag'
HELD = ('Werkzeuge für Studium, Arbeit und Alltag.',
        'Kleine Apps, die ich für mich gebaut habe und gerne teile. Kostenlos und ohne Werbung, '
        'die meisten laufen auch offline.')
# Bilder im Kopf: Lernen kommt zuerst, wie bei den Bereichen
HELD_BILDER = ('Lernportal auf dem Handy: Trainer für RADS mit kurzer Erklärung und Rezept zu den Nullstellen',
               'Spanisch-Trainer auf dem Handy: Plan für heute mit der ersten Leseaufgabe')
QUELLE = 'https://github.com/simonbruder-hub/apps'

# Der Abschnitt mit dem stehenden Bild: drei Schritte, je ein Bild aus bilder/ und drei Werte als Glas
SCHRITTE = [
    dict(titel='Läuft auch ohne Internet', app='taktwerk', knopf='Taktwerk öffnen', bild='taktwerk', art='telefon',
         text='Die Apps laufen im Browser, auf Laptop und Handy. Einmal geöffnet, funktionieren die meisten auch '
              'offline, zum Beispiel der Pomodoro-Timer in Taktwerk.',
         alt='Taktwerk auf dem Handy: Pomodoro-Timer mit 25 Minuten',
         werte=[('Fokus', '25:00'), ('Projekte', 'pro Fach'), ('Offline', 'bereit')]),
    dict(titel='Deine Daten bleiben bei dir', app='lohnrechner', knopf='Lohnrechner öffnen', bild='lohnrechner',
         art='telefon',
         text='Eingaben speichern die Apps auf deinem Gerät. Ein Konto brauchst du nur, um Taktwerk oder den '
              'Haushalt zwischen deinen Geräten abzugleichen.',
         alt='Lohnrechner auf dem Handy: Monatslohn, Pensum, Ferien und Feiertage',
         werte=[('Monatslohn brutto', '5000 Fr.'), ('Pensum', '100&nbsp;%'), ('Gespeichert', 'nur hier')]),
    dict(titel='Zum Ausprobieren gemacht', app='lernlabor', pfad='#/et/bauen', knopf='Zum Baukasten',
         bild='lernlabor', art='fenster',
         text='Im Lernlabor baust du Schaltungen aus R, L und C, legst den Schalter um und siehst Strom und '
              'Spannung live, statt nur Formeln zu lesen.',
         alt='Baukasten des Lernlabors mit Spannungsquelle, Umschalter, Widerstand und Kondensator',
         werte=[('U1 Quelle', '10&nbsp;V'), ('R1 Widerstand', '1&nbsp;kΩ'), ('C1 Kondensator', '100&nbsp;µF')]),
]
GROESSE = {'telefon': (600, 1298), 'fenster': (1280, 800)}


def bild(name, art, alt, faul=True):
    """Bildschirmfoto in zwei Fassungen: das Gerät lädt nur die passende (hell oder dunkel)."""
    b, h = GROESSE[art]
    laden = ' loading="lazy"' if faul else ' fetchpriority="high"'
    return (f'<picture><source srcset="bilder/{name}-dunkel.webp" media="(prefers-color-scheme: dark)" data-dunkel>'
            f'<img src="bilder/{name}.webp" width="{b}" height="{h}"{laden} alt="{esc(alt)}"></picture>')


def marke(href='#start'):
    return f'<a class="marke" href="{href}">{ic("via")}<span>ViaTempo</span></a>'


def held(d):
    lernen = d['alle']['lernen']
    return f'''<section class="held nur-gross" aria-labelledby="h-held">
<div class="wrap held-raster">
<div>
<h1 id="h-held">{HELD[0]}</h1>
<p class="lead">{HELD[1]}</p>
<div class="aktionen"><a class="knopf" href="#bereiche">Apps ansehen</a><a class="knopf zweit" href="{lernen["ordner"]}/app/">Lernportal öffnen</a></div>
</div>
<div class="bilder">
<div class="telefon t1">{bild('lernen', 'telefon', HELD_BILDER[0], faul=False)}</div>
<div class="telefon t2">{bild('sprachen', 'telefon', HELD_BILDER[1], faul=False)}</div>
</div>
</div>
</section>'''


def startplatz(d):
    schnell = ''.join(f'<li><a class="chip i-{s["app"]}" href="{esc(s["link"])}">{ic(s["app"])}<span>{esc(s["text"])}</span></a></li>'
                      for s in d['schnell'])
    filter_ = '<button type="button" data-b="" aria-pressed="true">Alle</button>' + ''.join(
        f'<button type="button" data-b="{b["id"]}" aria-pressed="false">{icon(b["icon"])}{esc(b["kurz"])}</button>'
        for b in d['bereiche'])
    raster = ''
    for a in d['apps']:
        inhalt = f'<span class="flaeche">{ic(a["id"])}</span><b>{esc(a["name"])}</b>'
        if a['status']:
            inhalt += pille(a['status'])
        el = (f'<a class="app i-{a["id"]}" href="{esc(a["link"])}">{inhalt}</a>' if a['link']
              else f'<div class="app i-{a["id"]}">{inhalt}</div>')
        such = esc(f'{a["name"]} {a["suchwoerter"]}'.lower())
        raster += f'<li data-b="{" ".join(a["bereiche"])}" data-s="{such}">{el}</li>'
    return f'''<div class="wrap startplatz nur-klein">
<section class="start" aria-labelledby="h-start">
<p class="gruss" id="gruss">Hallo</p>
<h1 id="h-start">Was willst du tun?</h1>
<div class="suche" role="search">{icon('search')}<label class="unsichtbar" for="suche">Apps durchsuchen</label><input id="suche" type="search" placeholder="App oder Aufgabe suchen" autocomplete="off" enterkeyhint="search"><kbd aria-hidden="true">/</kbd></div>
<ul class="schnell" aria-label="Schnellstart">{schnell}</ul>
</section>
<section class="alle" aria-labelledby="h-alle">
<div class="alle-kopf"><h2 id="h-alle">Alle Apps</h2><div class="filter" role="group" aria-label="Nach Bereich filtern">{filter_}</div></div>
<ul class="raster" id="raster">{raster}</ul>
<p class="unsichtbar" id="anzahl" role="status"></p>
<div class="leer" id="leer" hidden>{LEER_SVG}<b>Nichts gefunden</b><p>Versuch es mit «Lohn», «Rezept» oder «Schaltung».</p><button type="button" class="knopf zweit" id="zuruecksetzen">Alle Apps zeigen</button></div>
</section>
</div>'''


def karte(i, b):
    zeilen = ''.join(zeile(z, 'h4') for z in b['zeilen'])
    return (f'<span class="anker" id="{b["id"]}" style="--i:{i}"></span>'
            f'<article class="karte" style="--i:{i}" aria-labelledby="h-{b["id"]}">'
            f'<div class="k-text"><div class="k-kopf"><span class="k-zeichen">{icon(b["icon"])}</span>'
            f'<h3 id="h-{b["id"]}">{esc(b["name"])}</h3></div><p class="k-titel">{esc(b["titel"])}</p>'
            f'<ul class="liste k-liste">{zeilen}</ul></div>'
            f'<div class="k-bild" aria-hidden="true"><div class="k-buehne">{stil(FIGUREN[b["id"]]())}</div></div>'
            '</article>')


def stapel(d):
    karten = ''.join(karte(i, b) for i, b in enumerate(d['bereiche']))
    n = len(d['bereiche'])
    return f'''<section class="stapel" id="bereiche" style="--n:{n}" aria-labelledby="h-bereiche">
<div class="wrap stapel-kopf"><h2 id="h-bereiche">{['Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'][n - 1]} Bereiche</h2><p>Scroll durch die Bereiche oder spring direkt in eine App. Alle laufen im Browser, auf Laptop und Handy.</p></div>
<div class="wrap karten">{karten}</div>
</section>'''


def spirale_grund():
    ps = logo.P(logo.spirale(60, 60, 58, 3.4, 0, 1, 260, 0.6))
    return (f'<svg class="g-spirale" viewBox="0 0 120 120" aria-hidden="true" focusable="false">'
            f'<polyline points="{ps}" fill="none" stroke="#FFFFFF" stroke-opacity=".07" stroke-width=".8" '
            'stroke-linecap="round"/></svg>')


def buehnenbild(n, s):
    huelle = 'g-telefon' if s['art'] == 'telefon' else 'g-fenster'
    werte = ''.join(f'<li class="g-chip glas" style="--k:{k}"><span>{t}</span><b>{w}</b></li>'
                    for k, (t, w) in enumerate(s['werte']))
    return (f'<figure class="g-bild" data-n="{n}"><div class="{huelle}">{bild(s["bild"], s["art"], s["alt"])}</div>'
            f'<ul class="g-chips">{werte}</ul></figure>')


def geschichte(d):
    text = ''
    for n, s in enumerate(SCHRITTE):
        app = d['alle'][s['app']]
        ziel = f'{app["ordner"]}/app/{s.get("pfad", "")}'
        klein = f'<div class="g-klein" aria-hidden="true"><div class="g-rahmen">{spirale_grund()}{buehnenbild(n, s)}</div></div>'
        text += (f'<li class="schritt{" aktiv" if n == 0 else ""}" data-n="{n}"><h3>{s["titel"]}</h3><p>{s["text"]}</p>'
                 f'<a class="mehr" href="{ziel}">{s["knopf"]}{icon("arrow-up-right")}</a>{klein}</li>')
    gross = ''.join(buehnenbild(n, s) for n, s in enumerate(SCHRITTE))
    return f'''<section class="geschichte" data-aktiv="0" aria-labelledby="h-geschichte">
<div class="wrap g-kopf"><h2 id="h-geschichte">So funktionieren die Apps</h2></div>
<div class="wrap g-raster">
<ol class="schritte">{text}</ol>
<div class="g-buehne" aria-hidden="true"><div class="g-rahmen">{spirale_grund()}{gross}</div></div>
</div>
</section>'''


def schluss(d):
    links = (f'<a href="{QUELLE}">Quellcode auf GitHub</a>'
             '<a href="taktwerk/taktwerk.html">Taktwerk als einzelne Datei</a>'
             '<a href="stil/">Gestaltung</a>')
    return f'''<section class="schluss" aria-labelledby="h-neu">
<div class="wrap schluss-raster">
<h2 id="h-neu">Neue Apps kommen dazu.</h2>
<p>Als Nächstes mehr Module und Spanisch ab A2 im Lernportal, danach eine App für Lebenslauf und Bewerbung. Alles bleibt kostenlos und ohne Werbung.</p>
</div>
<footer class="wrap fuss"><nav aria-label="Weitere Links">{links}</nav><p>Gebaut von Simon, 2026</p></footer>
<div class="riesig" aria-hidden="true">ViaTempo</div>
</section>'''


def beschreibung(d):
    namen = [a['name'] for a in d['apps'] if a['link']]
    return (f'Kleine Apps für Studium, Arbeit und Alltag: {", ".join(namen[:-1])} und {namen[-1]}. '
            'Kostenlos, ohne Werbung, die meisten laufen auch offline.')


def seite(d):
    nav = ''.join(f'<a href="#{b["id"]}">{esc(b["kurz"])}</a>' for b in d['bereiche'])
    ids = ['via'] + [a['id'] for a in d['apps']]
    return kopf(TITEL, beschreibung(d), '', ['startseite.css']) + f'''<body>
<a class="sprung" href="#inhalt">Zum Inhalt</a>
{sprite(ids)}
<header class="wrap kopf" id="start">{marke()}<nav class="haupt" aria-label="Bereiche">{nav}</nav><p class="datum zahl" id="datum"></p>{thema_knopf()}</header>
<main id="inhalt">
{held(d)}
{startplatz(d)}
{stapel(d)}
{geschichte(d)}
</main>
{schluss(d)}
<script src="startseite.js" defer></script>
</body>
</html>
'''
