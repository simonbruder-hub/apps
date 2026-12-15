"""ViaTempo: Entwürfe der Startseite (Aufgabe 9, Schritt 2).

    python3 docs/entwuerfe/startseite/bau.py

schreibt index.html (Übersicht) und die Varianten a.html, b.html und c.html in diesen Ordner.
Die Inhalte stehen einmal in BEREICHE, EINTRAEGE und APPS, die Zeichen kommen aus gemeinsam/logo/logo.py.
Vorschaubilder für die Übersicht: node docs/entwuerfe/startseite/vorschau.cjs
"""
import os
import re
import sys

sys.dont_write_bytecode = True  # kein __pycache__ im Repo

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', '..', '..', 'gemeinsam', 'logo'))
import logo  # noqa: E402
import kombi  # noqa: E402

# Zeichen mit CSS-Variablen statt fester Farben, damit sie hell und dunkel passen.
logo.BG = 'var(--gap)'
_spirale = logo.spirale


def _spirale_kurz(*a, **k):  # weniger Punkte reichen auf dem Bildschirm
    if len(a) < 7 and 'n' not in k:
        k['n'] = 72
    return _spirale(*a, **k)


logo.spirale = _spirale_kurz
VAR = dict(d='var(--d)', m='var(--m)', l='var(--l)')
ZEICHEN = {'via': logo.buch, 'taktwerk': logo.metronom, 'lernlabor': logo.kolben, 'studyhub': logo.hut,
           'kochbuch': logo.topf, 'haushalt': logo.haus, 'lohnrechner': logo.noten, 'bewerben': logo.flieger}


def stil(svg):
    """fill und stroke mit var() als style-Attribut schreiben."""
    def tag(m):
        t = m.group(0)
        props = re.findall(r'\s(fill|stroke)="(var\([^"]*\))"', t)
        if not props:
            return t
        t = re.sub(r'\s(?:fill|stroke)="var\([^"]*\)"', '', t)
        s = ';'.join(f'{k}:{v}' for k, v in props)
        return t[:-2] + f' style="{s}"/>' if t.endswith('/>') else t[:-1] + f' style="{s}">'
    return re.sub(r'<[a-z][^>]*>', tag, svg)


def sprite():
    s = ''.join(f'<symbol id="s-{k}" viewBox="0 0 120 120">{stil(fn(VAR))}</symbol>' for k, fn in ZEICHEN.items())
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true">{s}</svg>'


def ic(k, cls='ic'):
    return f'<svg class="{cls} i-{k}" aria-hidden="true"><use href="#s-{k}"/></svg>'


def strich(d, cls=''):
    """Kleines Liniensymbol (24 mal 24) in der Textfarbe."""
    return (f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>')


PFEIL = 'M7 17 17 7M8 7h9v9'
RUNTER = 'M12 5v14M6 13l6 6 6-6'
LUPE = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5'
SYMBOL = {'lernen': 'M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z',
          'arbeiten': 'M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18',
          'bewerben': 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
          'alltag': 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'}

# Inhalte

BASIS = 'https://simonbruder-hub.github.io/apps/'
TAKT, LABOR, KOCH, LOHN = BASIS + 'taktwerk/app/', BASIS + 'lernlabor/app/', BASIS + 'kochbuch/app/', BASIS + 'lohn/app/'
HAUS = 'https://simonbruder-hub.github.io/haushaltskasse-app/neu/'
KASSE = 'https://simonbruder-hub.github.io/haushaltskasse-app/'
QUELLE = 'https://github.com/simonbruder-hub/apps'

BEREICHE = [
    dict(id='lernen', name='Lernen', kurz='Lernen', text='Formeln, Semesterplan und konzentriert lernen.'),
    dict(id='arbeiten', name='Arbeiten', kurz='Arbeiten', text='Zeit erfassen, fokussiert arbeiten, Lohn umrechnen.'),
    dict(id='bewerben', name='Bewerben', kurz='Bewerben', text='Bewerbungen verfolgen, Lebenslauf setzen, Lohn einschätzen.'),
    dict(id='alltag', name='Alltag und Freizeit', kurz='Alltag', text='Haushaltskasse, Rezepte und kurze Pausen.'),
]
STATUS = {'bald': 'Bald online', 'geplant': 'Geplant'}
EINTRAEGE = {
    'lernen': [
        dict(app='studyhub', name='Study Hub', status='bald',
             text='Formelbuch, Semesterplaner und Spanisch-Trainer, später eine Ablage für alte Prüfungen.'),
        dict(app='taktwerk', name='Taktwerk', url=TAKT,
             text='Pomodoro mit Projekten pro Fach und einer Auswertung deiner Lernzeit.'),
        dict(app='lernlabor', name='Lernlabor', url=LABOR, neben=[('Zum Baukasten', LABOR + '#/et/bauen')],
             text='Schaltungen bauen und Strom und Spannung live sehen.'),
    ],
    'arbeiten': [
        dict(app='taktwerk', name='Taktwerk', url=TAKT, neben=[('Mehr erfahren', BASIS + 'taktwerk/')],
             text='Stechuhr und Pomodoro für die Arbeit, mit Abgleich zwischen deinen Geräten.'),
        dict(app='lohnrechner', name='Lohnrechner', url=LOHN,
             text='Monatslohn und Stundenlohn umrechnen, brutto und netto.'),
    ],
    'bewerben': [
        dict(app='bewerben', name='Bewerbungen', status='geplant',
             text='Stellen, Fristen und Nachfassen im Blick, dazu Vorlagen für den Lebenslauf in Overleaf.'),
        dict(app='lohnrechner', name='Lohnrechner', url=LOHN,
             text='Lohnvorstellung prüfen: was vom Bruttolohn netto bleibt.'),
    ],
    'alltag': [
        dict(app='haushalt', name='Haushalt', url=HAUS, neben=[('Kasse unterwegs', KASSE)],
             text='Einkäufe, Konten, Budget und Ausgleich für zwei.'),
        dict(app='kochbuch', name='Kochbuch', url=KOCH, neben=[('Einkaufszettel', KOCH + '#/einkauf')],
             text='Rezepte finden, Portionen umrechnen, Einkaufszettel schreiben.'),
        dict(app='taktwerk', name='Pausenspiele', url=TAKT,
             text='Ein Spiel für jede Pause in Taktwerk, zwei davon in 3D.'),
    ],
}
# Startbildschirm (C): jede App einmal, mit Bereichen und Suchwörtern
APPS = [
    ('taktwerk', 'Taktwerk', 'lernen arbeiten alltag', TAKT, None, 'pomodoro timer stechuhr fokus zeit pause spiele lernzeit'),
    ('studyhub', 'Study Hub', 'lernen', None, 'bald', 'formel formelbuch semester planer spanisch prüfung ablage'),
    ('lernlabor', 'Lernlabor', 'lernen', LABOR, None, 'schaltung elektrotechnik strom spannung oszilloskop baukasten'),
    ('lohnrechner', 'Lohnrechner', 'arbeiten bewerben', LOHN, None, 'lohn brutto netto stundenlohn monatslohn geld'),
    ('bewerben', 'Bewerbungen', 'bewerben', None, 'geplant', 'bewerbung lebenslauf vorlage overleaf stelle frist'),
    ('haushalt', 'Haushalt', 'alltag', HAUS, None, 'budget geld einkauf konto beleg kasse ausgaben'),
    ('kochbuch', 'Kochbuch', 'alltag', KOCH, None, 'rezept kochen einkauf einkaufszettel portionen essen'),
]
SCHNELL = [('taktwerk', 'Fokus starten', TAKT + '#fokus'), ('lernlabor', 'Schaltung bauen', LABOR + '#/et/bauen'),
           ('kochbuch', 'Einkaufszettel', KOCH + '#/einkauf'), ('lohnrechner', 'Lohn umrechnen', LOHN),
           ('haushalt', 'Haushaltskasse', HAUS)]

VARIANTEN = [('kombi', 'Kombination'), ('a', 'A Ruhig'), ('b', 'B Bereiche'), ('c', 'C Startbildschirm')]


# Bausteine

def kopf_html(titel, suche, css):
    return f'''<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titel}</title>
<meta name="claude:search" content="{suche}">
<meta name="theme-color" content="#FBFAF7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F1411" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="entwurf.css">
<style>{css}</style>
</head>
'''


def leiste(aktiv):
    a = ''
    for k, n in [('index', 'Übersicht')] + VARIANTEN:
        aktuell = ' aria-current="page"' if k == aktiv else ''
        a += f'<a href="{k}.html"{aktuell}>{n}</a>'
    return f'<nav class="entwurf" aria-label="Entwürfe"><span>Entwurf der Startseite</span>{a}</nav>'


def marke(wort, href='#start'):
    return f'<a class="marke" href="{href}">{ic("via")}<span>{wort}</span></a>'


def zeile(e, h='h3'):
    """Eine App als Zeile: Zeichen, Name, Text, Nebenlinks, runder Pfeil. Ganze Zeile klickbar."""
    pille = f' <span class="pille">{STATUS[e["status"]]}</span>' if e.get('status') else ''
    if e.get('url'):
        name = f'<a href="{e["url"]}">{e["name"]}</a>'
        pfeil = f'<span class="pfeil">{strich(PFEIL)}</span>'
    else:
        name, pfeil = e['name'], ''
    neben = ''
    if e.get('neben'):
        neben = '<p class="z-neben">' + ''.join(f'<a href="{u}">{t}</a>' for t, u in e['neben']) + '</p>'
    return (f'<li class="zeile i-{e["app"]}{" offen" if e.get("url") else ""}">{ic(e["app"])}'
            f'<div class="z-text"><{h} class="z-name">{name}{pille}</{h}><p class="z-kurz">{e["text"]}</p>{neben}</div>'
            f'{pfeil}</li>')


ZEILEN_CSS = '''
.liste > li::before { content: ""; position: absolute; inset: auto 14px 0; height: 1px; background: var(--line); }
.zeile { position: relative; display: flex; align-items: center; gap: clamp(14px, 2vw, 24px); padding: 18px 14px; margin-inline: -14px; border-radius: 16px; transition: background-color .15s; }
.zeile.offen:hover { background: var(--zone); --gap: var(--zone); }
.zeile:has(.z-name a:focus-visible) { outline: 3px solid var(--wald); outline-offset: 2px; }
.z-text { flex: 1; display: grid; gap: 2px; }
.z-name { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 22px; font-weight: 500; line-height: 1.25; letter-spacing: -.01em; }
.z-name a { text-decoration: none; }
.z-name a:focus-visible { outline: none; }
.z-name a::after { content: ""; position: absolute; inset: 0; border-radius: 16px; }
.z-kurz { color: var(--muted); max-width: 46em; }
.z-neben { display: flex; flex-wrap: wrap; gap: 0 18px; margin-top: 4px; }
.z-neben a { position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 44px; font-size: 16px; color: var(--ink2); text-underline-offset: 3px; }
.z-neben a:hover { color: var(--ink); }
.zeile.offen:hover .pfeil { background: var(--btn); color: var(--btn-ink); box-shadow: none; }
'''

FUSS_LINKS = (f'<a href="{QUELLE}">Quellcode auf GitHub</a>'
              f'<a href="{BASIS}taktwerk/taktwerk.html">Taktwerk als einzelne Datei</a>'
              f'<a href="{KASSE}">Kasse unterwegs</a>')


# Variante A: ruhig, nah an Ebury

A_CSS = ZEILEN_CSS + '''
.kopf { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 76px; }
.marke { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 500 25px/1 var(--titel); letter-spacing: -.03em; }
.marke .ic { width: 38px; height: 38px; }
.haupt { display: flex; gap: 2px; }
.haupt a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 999px; text-decoration: none; color: var(--ink2); }
.haupt a:hover { background: var(--zone); color: var(--ink); }
.held { position: relative; overflow: hidden; background: radial-gradient(90% 70% at 88% 0%, var(--tint), transparent 70%), radial-gradient(60% 60% at 0% 100%, var(--tint), transparent 70%); }
.held-raster { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 32px clamp(24px, 4vw, 64px); align-items: center; padding-top: clamp(24px, 5vw, 72px); }
.held h1 { font-size: clamp(42px, 5.8vw, 80px); }
.lead { margin-top: 22px; font-size: clamp(18px, 1.5vw, 21px); color: var(--ink2); max-width: 30em; }
.aktionen { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
.bilder { position: relative; height: clamp(380px, 44vw, 600px); }
.telefon { position: absolute; bottom: -64px; width: clamp(196px, 19vw, 272px); aspect-ratio: 390 / 844; padding: 7px; border-radius: 36px; background: #141A16; box-shadow: 0 0 0 1px var(--line), 0 28px 56px -28px rgb(0 0 0 / .5); }
.telefon img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 29px; }
.t1 { left: 4%; transform: rotate(-5deg); }
.t2 { right: 2%; bottom: -112px; transform: rotate(4deg); }
.bereich { padding-top: clamp(56px, 8vw, 112px); }
.b-kopf { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px 48px; align-items: end; padding-bottom: 18px; border-bottom: 1.5px solid var(--ink); }
.b-kopf h2 { font-size: clamp(34px, 4.2vw, 56px); }
.b-kopf p { justify-self: end; text-align: right; color: var(--muted); max-width: 26em; }
.split { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); margin-top: clamp(40px, 6vw, 72px); border-radius: 24px; overflow: hidden; background: var(--zone); }
.split-text { display: grid; align-content: center; justify-items: start; gap: 16px; padding: clamp(28px, 4vw, 56px); }
.split-text h3 { font-size: clamp(28px, 3vw, 40px); }
.split-text p { color: var(--ink2); }
.split-bild { display: grid; place-items: center; padding: clamp(20px, 3vw, 40px); background: #141A16; }
.split-bild img { border-radius: 10px; box-shadow: 0 0 0 1px rgb(255 255 255 / .08); }
.schluss { --ink: #EEF1EC; --ink2: #CBD3CC; --muted: #A9B2AA; --line: rgb(255 255 255 / .14); --line2: #6E7A71; --btn: #EEF1EC; --btn-ink: #141A16; --wald: #7CC795;
  position: relative; overflow: hidden; margin-top: clamp(72px, 10vw, 140px); background: #141A16; color: var(--ink); }
.schluss-raster { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px 48px; align-items: end; padding-block: clamp(56px, 8vw, 104px) 40px; }
.schluss h2 { font-size: clamp(34px, 4.2vw, 56px); }
.schluss p { color: var(--ink2); max-width: 30em; }
.fuss { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; padding-block: 24px; background: linear-gradient(var(--line) 0 0) center top / calc(100% - 2 * var(--pad)) 1px no-repeat; color: var(--muted); font-size: 15px; }
.fuss nav { display: flex; flex-wrap: wrap; gap: 0 20px; }
.fuss a { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink2); }
.riesig { font: 500 clamp(96px, 25vw, 380px)/.74 var(--titel); letter-spacing: -.05em; color: rgb(255 255 255 / .07); white-space: nowrap; margin: 8px 0 -0.08em -0.04em; user-select: none; }
@media (max-width: 820px) {
  .held-raster { grid-template-columns: 1fr; }
  .bilder { height: 360px; }
  .telefon { width: 184px; }
  .t1 { left: 2%; } .t2 { right: 0; bottom: -96px; }
  .b-kopf, .schluss-raster, .split { grid-template-columns: 1fr; }
  .b-kopf p { justify-self: start; text-align: left; }
}
@media (max-width: 480px) { .aktionen .knopf { flex: 1 1 100%; } }
@media (max-width: 640px) {
  .kopf { flex-wrap: wrap; padding-top: 10px; }
  .haupt { width: calc(100% + 24px); margin-inline: -12px; overflow-x: auto; }
  .haupt a { padding: 0 12px; }
}
'''


def variante_a():
    bereiche = ''
    for b in BEREICHE:
        liste = ''.join(zeile(e) for e in EINTRAEGE[b['id']])
        bereiche += (f'<section class="bereich wrap" id="{b["id"]}" aria-labelledby="h-{b["id"]}">'
                     f'<div class="b-kopf"><h2 id="h-{b["id"]}">{b["name"]}</h2><p>{b["text"]}</p></div>'
                     f'<ul class="liste">{liste}</ul>')
        if b['id'] == 'lernen':
            bereiche += ('<div class="split i-lernlabor"><div class="split-text"><span class="pille">Lernlabor</span>'
                         '<h3>Der Baukasten im Lernlabor</h3>'
                         '<p>Bau eine Schaltung aus R, L und C, leg den Schalter um und sieh Strom und Spannung live, '
                         'mit Oszilloskop und Zeigerdiagramm.</p>'
                         f'<a class="knopf zweit" href="{LABOR}#/et/bauen">Zum Baukasten</a></div>'
                         '<div class="split-bild">' + ''.join(
                             f'<img class="nur-{s}" src="bilder/lernlabor{d}.webp" width="1280" height="800" loading="lazy" '
                             'alt="Baukasten des Lernlabors: Spannungsquelle, Umschalter, Widerstand und Kondensator, rechts die Werte des Kondensators">'
                             for s, d in (('hell', ''), ('dunkel', '-dunkel'))) + '</div></div>')
        bereiche += '</section>'
    nav = ''.join(f'<a href="#{b["id"]}">{b["kurz"]}</a>' for b in BEREICHE)
    suche = ('Entwurf A der Startseite von ViaTempo: eine ruhige Seite mit grossem Titel, echten Bildschirmfotos und den '
             'Apps als Liste nach Bereichen: Lernen, Arbeiten, Bewerben, Alltag und Freizeit. Links öffnen die echten Apps.')
    return kopf_html('Startseite Entwurf A', suche, A_CSS) + f'''<body>
{sprite()}
{leiste('a')}
<header class="wrap kopf">{marke('viatempo')}<nav class="haupt" aria-label="Bereiche">{nav}</nav></header>
<main id="start">
<section class="held">
<div class="wrap held-raster">
<div>
<h1>Werkzeuge für Studium, Arbeit und Alltag.</h1>
<p class="lead">Kleine Apps, die ich für mich gebaut habe und gerne teile. Kostenlos und ohne Werbung, die meisten laufen auch offline.</p>
<div class="aktionen"><a class="knopf" href="#lernen">Apps ansehen</a><a class="knopf zweit" href="{TAKT}">Taktwerk öffnen</a></div>
</div>
<div class="bilder">
<div class="telefon t1"><img class="nur-hell" src="bilder/taktwerk.webp" width="600" height="1298" alt="Taktwerk auf dem Handy: Pomodoro-Timer mit 25 Minuten"><img class="nur-dunkel" src="bilder/taktwerk-dunkel.webp" width="600" height="1298" alt="Taktwerk auf dem Handy: Pomodoro-Timer mit 25 Minuten"></div>
<div class="telefon t2"><img class="nur-hell" src="bilder/lohnrechner.webp" width="600" height="1298" alt="Lohnrechner auf dem Handy: Monatslohn, Pensum, Ferien und Feiertage"><img class="nur-dunkel" src="bilder/lohnrechner-dunkel.webp" width="600" height="1298" alt="Lohnrechner auf dem Handy: Monatslohn, Pensum, Ferien und Feiertage"></div>
</div>
</div>
</section>
{bereiche}
</main>
<section class="schluss" aria-labelledby="h-daten">
<div class="wrap schluss-raster">
<h2 id="h-daten">Deine Einträge bleiben auf deinem Gerät.</h2>
<p>Ein Konto brauchst du nur, um Taktwerk und den Haushalt zwischen deinen Geräten abzugleichen. Alles ist kostenlos und ohne Werbung.</p>
</div>
<footer class="wrap fuss"><nav aria-label="Weitere Links">{FUSS_LINKS}</nav><p>Gebaut von Simon, 2026</p></footer>
<div class="riesig" aria-hidden="true">viatempo</div>
</section>
</body>
</html>
'''


# Variante B: Bereiche als Einstieg, Titel in Instrument Sans

B_CSS = ZEILEN_CSS + '''
body { --titel: "Instrument Sans", system-ui, sans-serif; padding-bottom: env(safe-area-inset-bottom, 0px); }
.band { --ink: #F3F6F2; --ink2: #D5E2D8; --muted: #B9D0C1; --line: rgb(255 255 255 / .16); --line2: #8FB39C; --btn: #F3F6F2; --btn-ink: #173F2C; --wald: #9ED8AE; --zone: #22503A; --gap: #22503A;
  background: #173F2C; color: var(--ink); }
.band .ic { color-scheme: dark; }
.kopf { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 76px; }
.marke { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 600 24px/1 var(--titel); letter-spacing: -.02em; }
.marke .ic { width: 38px; height: 38px; }
.haupt { display: flex; gap: 2px; }
.haupt a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 999px; text-decoration: none; color: var(--ink2); }
.haupt a:hover { background: var(--zone); color: var(--ink); }
.held { padding-block: clamp(28px, 5vw, 72px) clamp(32px, 5vw, 72px); }
.held h1 { font-size: clamp(40px, 5.4vw, 72px); letter-spacing: -.025em; }
.lead { margin-top: 16px; font-size: clamp(18px, 1.5vw, 20px); color: var(--ink2); max-width: 34em; }
.kacheln { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: clamp(28px, 4vw, 48px); }
.kachel { display: grid; grid-template-rows: auto 1fr auto; gap: 10px; height: 100%; min-height: 220px; padding: 22px; border-radius: 22px; background: var(--zone); text-decoration: none;
  transition: transform .18s cubic-bezier(.3, 1.6, .5, 1), background-color .15s; }
.kachel:hover { background: #285C43; --gap: #285C43; }
.kachel:active { transform: scale(.98); }
.k-zeichen { display: flex; }
.k-zeichen .ic { width: 52px; height: 52px; margin-right: -8px; }
.k-name { font: 500 clamp(24px, 2.2vw, 30px)/1.1 var(--titel); letter-spacing: -.02em; }
.k-text { color: var(--muted); font-size: 16px; }
.k-fuss { display: flex; justify-content: space-between; align-items: center; color: var(--muted); font-size: 15px; }
.k-fuss .pfeil { width: 40px; height: 40px; }
.kachel:hover .pfeil { background: var(--btn); color: var(--btn-ink); box-shadow: none; }
.bereich { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 16px clamp(24px, 4vw, 64px); padding-block: clamp(48px, 7vw, 96px) 0; }
.b-kopf { align-self: start; position: sticky; top: 24px; display: grid; gap: 12px; }
.b-kopf .bsym { width: 28px; height: 28px; color: var(--wald); }
.b-kopf h2 { font-size: clamp(32px, 3.6vw, 48px); letter-spacing: -.02em; }
.b-kopf p { color: var(--muted); }
.liste { border-top: 1px solid var(--line); }
.fuss { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; margin-top: clamp(64px, 9vw, 120px); padding-block: 28px; background: linear-gradient(var(--line) 0 0) center top / calc(100% - 2 * var(--pad)) 1px no-repeat; color: var(--muted); font-size: 15px; }
.fuss nav { display: flex; flex-wrap: wrap; gap: 0 20px; }
.fuss a { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink2); }
.sprung { display: none; }
@media (max-width: 980px) { .kacheln { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 760px) {
  .haupt { display: none; }
  .bereich { grid-template-columns: 1fr; }
  .b-kopf { position: static; }
  .kachel { min-height: 0; padding: 18px; }
  .k-text { display: none; }
  body { padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px)); }
  .sprung { position: fixed; inset: auto 0 0; z-index: 10; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom, 0px)); background: color-mix(in srgb, var(--bg) 92%, transparent); border-top: 1px solid var(--line);
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); }
  .sprung a { display: grid; justify-items: center; gap: 2px; min-height: 56px; padding-top: 6px; border-radius: 14px; text-decoration: none; font-size: 13px; color: var(--muted); }
  .sprung svg { width: 22px; height: 22px; }
  .sprung a[aria-current] { background: var(--tint); color: var(--ink); }
  .sprung { transition: transform .28s cubic-bezier(.2, .8, .2, 1), visibility .28s; }
  .sprung.weg { transform: translateY(110%); visibility: hidden; }
}
'''

B_JS = '''
{
  const links = [...document.querySelectorAll('.sprung a')];
  const beob = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (!e.isIntersecting) continue;
      for (const a of links) a.toggleAttribute('aria-current', a.hash === '#' + e.target.id);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const s of document.querySelectorAll('.bereich')) beob.observe(s);
  const sprung = document.querySelector('.sprung');
  new IntersectionObserver(([e]) => sprung.classList.toggle('weg', e.isIntersecting)).observe(document.querySelector('.kacheln'));
}
'''


def variante_b():
    kacheln, bereiche, sprung = '', '', ''
    for b in BEREICHE:
        es = EINTRAEGE[b['id']]
        apps = list(dict.fromkeys(e['app'] for e in es))
        n = len(es)
        kacheln += (f'<li><a class="kachel" href="#{b["id"]}"><span class="k-zeichen">{"".join(ic(a) for a in apps)}</span>'
                    f'<span><span class="k-name">{b["name"]}</span><br><span class="k-text">{b["text"]}</span></span>'
                    f'<span class="k-fuss"><span>{n} Angebote</span><span class="pfeil">{strich(RUNTER)}</span></span></a></li>')
        liste = ''.join(zeile(e) for e in es)
        bereiche += (f'<section class="bereich" id="{b["id"]}" aria-labelledby="h-{b["id"]}">'
                     f'<div class="b-kopf">{strich(SYMBOL[b["id"]], "bsym")}<h2 id="h-{b["id"]}">{b["name"]}</h2><p>{b["text"]}</p></div>'
                     f'<ul class="liste">{liste}</ul></section>')
        sprung += f'<a href="#{b["id"]}">{strich(SYMBOL[b["id"]])}<span>{b["kurz"]}</span></a>'
    nav = ''.join(f'<a href="#{b["id"]}">{b["kurz"]}</a>' for b in BEREICHE)
    suche = ('Entwurf B der Startseite von ViaTempo: oben ein dunkelgrünes Feld mit vier grossen Kacheln für die Bereiche '
             'Lernen, Arbeiten, Bewerben, Alltag und Freizeit, darunter die Apps je Bereich. Am Handy eine Sprungleiste unten.')
    return kopf_html('Startseite Entwurf B', suche, B_CSS) + f'''<body>
{sprite()}
{leiste('b')}
<div class="band">
<header class="wrap kopf">{marke('ViaTempo')}<nav class="haupt" aria-label="Bereiche">{nav}</nav></header>
<section class="wrap held" id="start">
<h1>Was steht heute an?</h1>
<p class="lead">Wähl einen Bereich. Die Apps laufen im Browser, auf Laptop und Handy, die meisten auch offline.</p>
<ul class="kacheln">{kacheln}</ul>
</section>
</div>
<main class="wrap">{bereiche}</main>
<footer class="wrap fuss"><nav aria-label="Weitere Links">{FUSS_LINKS}</nav><p>Gebaut von Simon, 2026. Deine Einträge bleiben auf deinem Gerät.</p></footer>
<nav class="sprung weg" aria-label="Bereiche">{sprung}</nav>
<script>{B_JS}</script>
</body>
</html>
'''


# Variante C: Startbildschirm mit Suche, Schnellstart und allen Apps als Zeichen

C_CSS = '''
.kopf { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 76px; }
.marke { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 500 25px/1 var(--titel); letter-spacing: -.03em; }
.marke .ic { width: 38px; height: 38px; }
.datum { color: var(--muted); font-variant-numeric: tabular-nums; }
.start { max-width: 960px; margin: clamp(24px, 6vw, 88px) auto 0; text-align: center; }
.gruss { color: var(--muted); font-size: 18px; }
.start h1 { margin-top: 6px; font-size: clamp(40px, 6vw, 72px); }
.suche { position: relative; max-width: 760px; margin: clamp(24px, 4vw, 40px) auto 0; }
.suche svg { position: absolute; left: 20px; top: 50%; width: 22px; height: 22px; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.suche input { width: 100%; min-height: 60px; padding: 0 56px 0 56px; border: 1.5px solid var(--line2); border-radius: 999px; background: var(--bg); color: var(--ink); font: 18px var(--text); }
.suche input::placeholder { color: var(--muted); }
.suche input:focus { outline: none; border-color: var(--wald); box-shadow: 0 0 0 4px var(--tint); }
.suche kbd { position: absolute; right: 18px; top: 50%; transform: translateY(-50%); min-width: 28px; padding: 2px 8px; border: 1px solid var(--line2); border-radius: 8px; color: var(--muted); font: 14px/1.4 var(--text); }
.schnell { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 18px; }
.chip { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; min-height: 48px; padding: 0 18px 0 8px; border-radius: 999px; background: var(--zone); --gap: var(--zone); text-decoration: none; color: var(--ink);
  transition: transform .18s cubic-bezier(.3, 1.6, .5, 1), background-color .15s; }
.chip .ic { width: 34px; height: 34px; }
.chip:hover { background: var(--tint); --gap: var(--tint); }
.chip:active { transform: scale(.97); }
.alle { margin-top: clamp(48px, 8vw, 104px); }
.alle-kopf { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 12px 24px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
.alle-kopf h2 { font-size: clamp(28px, 3vw, 40px); }
.filter { display: flex; flex-wrap: wrap; gap: 6px; }
.filter button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; background: transparent; color: var(--ink2); font: 16px var(--text); cursor: pointer; box-shadow: inset 0 0 0 1.5px var(--line); }
.filter button[aria-pressed=true] { background: var(--btn); color: var(--btn-ink); box-shadow: none; }
.raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 28px 12px; padding-top: 32px; }
.raster li[hidden] { display: none; }
.app { display: grid; justify-items: center; gap: 10px; padding: 8px 4px; border-radius: 20px; text-align: center; text-decoration: none; color: var(--ink); }
.app .flaeche { display: grid; place-items: center; width: 96px; height: 96px; border-radius: 28px; background: var(--zone); --gap: var(--zone);
  transition: transform .18s cubic-bezier(.3, 1.6, .5, 1), background-color .15s; }
.app .ic { width: 70px; height: 70px; }
a.app:hover .flaeche { background: var(--tint); --gap: var(--tint); transform: translateY(-2px); }
a.app:active .flaeche { transform: scale(.95); }
.app b { font: 500 17px/1.2 var(--titel); }
.app .pille { font-size: 13px; padding: 1px 9px; }
div.app { color: var(--muted); }
.leer { display: grid; justify-items: center; gap: 8px; padding: 40px 0 8px; text-align: center; }
.leer[hidden] { display: none; }
.leer svg { width: 132px; height: 132px; }
.leer b { font: 500 24px var(--titel); }
.leer p { color: var(--muted); }
.fuss { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 24px; margin-top: clamp(64px, 9vw, 120px); padding-block: 28px; background: linear-gradient(var(--line) 0 0) center top / calc(100% - 2 * var(--pad)) 1px no-repeat; color: var(--muted); font-size: 15px; }
.fuss nav { display: flex; flex-wrap: wrap; gap: 0 20px; }
.fuss a { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink2); }
@media (max-width: 560px) {
  .raster { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px 4px; }
  .app .flaeche { width: 80px; height: 80px; border-radius: 24px; }
  .app .ic { width: 58px; height: 58px; }
  .app b { font-size: 15px; }
  .schnell, .filter { flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; margin-inline: calc(-1 * var(--pad)); padding-inline: var(--pad); scrollbar-width: none; }
  .schnell > li, .filter button { flex: none; }
  .filter { flex: 0 0 calc(100% + 2 * var(--pad)); }
  .suche kbd { display: none; }
  .suche input { padding-right: 24px; }
}
'''

C_JS = '''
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
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
  });
  const jetzt = new Date();
  const h = jetzt.getHours();
  document.getElementById('gruss').textContent = h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend';
  document.getElementById('datum').textContent = jetzt.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
}
'''

# Leerer Zustand: Lupe mit Spirale, kräftige Kontur, flächig, Ton in Ton
LEER_SVG = ('<svg viewBox="0 0 120 120" aria-hidden="true">'
            '<rect x="70" y="72" width="18" height="40" rx="9" transform="rotate(-45 79 92)" style="fill:var(--ink)"/>'
            '<circle cx="50" cy="50" r="36" style="fill:var(--tint);stroke:var(--ink)" stroke-width="6"/>'
            '<path d="M50 50m0-4a4 4 0 1 1-4 4 8 8 0 0 1 8-8 12 12 0 0 1 12 12 16 16 0 0 1-16 16 20 20 0 0 1-20-20 24 24 0 0 1 24-24" '
            'fill="none" style="stroke:var(--wald)" stroke-width="5" stroke-linecap="round"/></svg>')


def variante_c():
    schnell = ''.join(f'<li><a class="chip i-{a}" href="{u}">{ic(a)}<span>{t}</span></a></li>' for a, t, u in SCHNELL)
    filter_ = '<button type="button" data-b="" aria-pressed="true">Alle</button>' + ''.join(
        f'<button type="button" data-b="{b["id"]}" aria-pressed="false">{b["kurz"]}</button>' for b in BEREICHE)
    raster = ''
    for k, name, ber, url, status, wort in APPS:
        inhalt = f'<span class="flaeche">{ic(k)}</span><b>{name}</b>'
        if status:
            inhalt += f'<span class="pille">{STATUS[status]}</span>'
        el = f'<a class="app i-{k}" href="{url}">{inhalt}</a>' if url else f'<div class="app i-{k}">{inhalt}</div>'
        raster += f'<li data-b="{ber}" data-s="{name.lower()} {wort}">{el}</li>'
    suche = ('Entwurf C der Startseite von ViaTempo: ein Startbildschirm wie auf dem Handy, mit Suchfeld, Schnellstart '
             'für häufige Aufgaben und allen Apps als Zeichen im Raster, filterbar nach Bereich.')
    return kopf_html('Startseite Entwurf C', suche, C_CSS) + f'''<body>
{sprite()}
{leiste('c')}
<header class="wrap kopf">{marke('viatempo')}<p class="datum" id="datum">Dienstag, 15. Dezember</p></header>
<main class="wrap" id="start">
<section class="start">
<p class="gruss" id="gruss">Hallo</p>
<h1>Was willst du tun?</h1>
<div class="suche">{strich(LUPE)}<label class="unsichtbar" for="suche">Apps durchsuchen</label><input id="suche" type="search" placeholder="App oder Aufgabe suchen" autocomplete="off" enterkeyhint="search"><kbd aria-hidden="true">/</kbd></div>
<ul class="schnell" aria-label="Schnellstart">{schnell}</ul>
</section>
<section class="alle" aria-labelledby="h-alle">
<div class="alle-kopf"><h2 id="h-alle">Alle Apps</h2><div class="filter" role="group" aria-label="Nach Bereich filtern">{filter_}</div></div>
<ul class="raster">{raster}</ul>
<div class="leer" id="leer" hidden>{LEER_SVG}<b>Nichts gefunden</b><p>Versuch es mit «Lohn», «Rezept» oder «Schaltung».</p></div>
</section>
</main>
<footer class="wrap fuss"><nav aria-label="Weitere Links">{FUSS_LINKS}</nav><p>Gebaut von Simon, 2026. Deine Einträge bleiben auf deinem Gerät.</p></footer>
<script>{C_JS}</script>
</body>
</html>
'''


# Übersicht

U_CSS = '''
.kopf { display: flex; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 76px; }
.marke { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 500 25px/1 var(--titel); letter-spacing: -.03em; }
.marke .ic { width: 38px; height: 38px; }
.kopf p { color: var(--muted); }
.intro { padding-block: clamp(24px, 5vw, 64px) clamp(24px, 4vw, 48px); max-width: 860px; }
.intro h1 { font-size: clamp(38px, 5vw, 64px); }
.intro p { margin-top: 16px; font-size: 19px; color: var(--ink2); }
.v { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 24px clamp(24px, 4vw, 56px); padding-block: 36px; border-top: 1.5px solid var(--ink); }
.v-text { display: grid; align-content: start; justify-items: start; gap: 14px; }
.v-text h2 { font-size: clamp(30px, 3.2vw, 42px); }
.v-text p { color: var(--ink2); }
.v-text dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; margin: 0; font-size: 16px; }
.v-text dt { color: var(--muted); }
.v-text dd { margin: 0; }
.v-bilder { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.v-bilder figure { margin: 0; display: grid; gap: 6px; }
.v-bilder img { width: 100%; border-radius: 12px; box-shadow: 0 0 0 1px var(--line); }
.v-bilder figcaption { font-size: 14px; color: var(--muted); }
.fragen { padding-block: 40px 24px; border-top: 1.5px solid var(--ink); }
.fragen h2 { font-size: clamp(30px, 3.2vw, 42px); }
.fragen > p { margin-top: 8px; color: var(--ink2); }
.paar { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 24px; }
.paar figure { margin: 0; display: grid; gap: 12px; align-content: start; padding: 24px; border-radius: 20px; background: var(--zone); --gap: var(--zone); }
.paar figcaption { color: var(--muted); font-size: 15px; }
.probe { font-size: clamp(28px, 3.4vw, 44px); line-height: 1.06; letter-spacing: -.015em; }
.wort { display: flex; align-items: center; gap: 12px; font-size: clamp(30px, 3.6vw, 44px); letter-spacing: -.03em; }
.wort .ic { width: 52px; height: 52px; }
.fuss { margin-top: 48px; padding-block: 24px; background: linear-gradient(var(--line) 0 0) center top / calc(100% - 2 * var(--pad)) 1px no-repeat; color: var(--muted); font-size: 15px; }
@media (max-width: 820px) { .v, .paar { grid-template-columns: 1fr; } }
'''


KOMBI_U_CSS = '''
.v-kombi { border-top: 0; padding: clamp(24px, 3vw, 40px); border-radius: 28px; background: var(--tint); --gap: var(--tint); }
.v-kombi .pille { background: var(--bg); }
.v-mehr { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.v-mehr figure { margin: 0; display: grid; gap: 6px; }
.v-mehr img { width: 100%; border-radius: 12px; box-shadow: 0 0 0 1px var(--line); }
.v-mehr figcaption { font-size: 14px; color: var(--muted); }
.zwischen { margin-top: clamp(56px, 8vw, 96px); padding-bottom: 8px; font-size: clamp(30px, 3.2vw, 42px); }
@media (max-width: 820px) { .v-mehr { grid-template-columns: 1fr; } }
'''


def kombi_teil():
    def bild(datei, b, h, alt, text):
        return (f'<figure><img src="bilder/vorschau/{datei}.webp" width="{b}" height="{h}" loading="lazy" alt="{alt}">'
                f'<figcaption>{text}</figcaption></figure>')
    return ('<ul><li class="v v-kombi"><div class="v-text"><span class="pille">Deine Wahl</span><h2>Kombination</h2>'
            '<p>Am Laptop Entwurf A, hell und ruhig. Am Handy Entwurf C, der Startbildschirm mit Suche und allen Apps. '
            'Dazu die Bereichssymbole von B und zwei Bewegungen nach Ebury: die Bereiche schieben sich als Karten '
            'übereinander, und weiter unten bleibt das Bild stehen und wechselt mit jedem Abschnitt.</p>'
            '<dl><dt>Titelschrift</dt><dd>Bricolage Grotesque</dd><dt>Schreibweise</dt><dd>ViaTempo</dd></dl>'
            '<a class="knopf" href="kombi.html">Kombination öffnen</a></div>'
            '<div class="v-bilder">'
            + bild('kombi-laptop', 1280, 800, 'Kombination am Laptop, hell: grosser Titel mit zwei Handys', 'Laptop, hell')
            + bild('kombi-handy', 390, 844, 'Kombination am Handy, dunkel: Startbildschirm mit Suche', 'Handy, dunkel')
            + '</div><div class="v-mehr">'
            + bild('kombi-stapel', 1280, 800, 'Kartenstapel: die Karte Arbeiten schiebt sich über die Karte Lernen',
                   'Kartenstapel beim Scrollen')
            + bild('kombi-bildwechsel', 1280, 800, 'Abschnitt mit stehendem Bild: links die Schritte, rechts das Lernlabor',
                   'Bild bleibt stehen und wechselt')
            + '</div></li></ul>')


def uebersicht():
    info = {
        'a': ('Ruhig, nah an Ebury: grosser Titel, echte Bildschirmfotos der Apps, Listen mit Trennlinien und runden '
              'Pfeilen, dunkler Abschluss mit grossem Namen.', 'Bricolage Grotesque', 'viatempo'),
        'b': ('Die vier Bereiche als grosse Kacheln auf dunkelgrünem Feld, darunter die Apps je Bereich. Am Handy eine '
              'Sprungleiste unten, gut mit dem Daumen erreichbar.', 'Instrument Sans', 'ViaTempo'),
        'c': ('Wie ein Startbildschirm: Suche, Schnellstart für häufige Aufgaben und alle Apps als Zeichen im Raster, '
              'filterbar nach Bereich. Am nächsten an einer App.', 'Bricolage Grotesque', 'viatempo'),
    }
    teile = ''
    for k, n in VARIANTEN[1:]:
        text, schrift, wort = info[k]
        teile += (f'<li class="v"><div class="v-text"><h2>{n}</h2><p>{text}</p>'
                  f'<dl><dt>Titelschrift</dt><dd>{schrift}</dd><dt>Schreibweise</dt><dd>{wort}</dd></dl>'
                  f'<a class="knopf" href="{k}.html">Entwurf {k.upper()} öffnen</a></div>'
                  f'<div class="v-bilder"><figure><img src="bilder/vorschau/{k}-laptop.webp" width="1280" height="800" loading="lazy" alt="Entwurf {k.upper()} am Laptop, hell"><figcaption>Laptop, hell</figcaption></figure>'
                  f'<figure><img src="bilder/vorschau/{k}-handy.webp" width="390" height="844" loading="lazy" alt="Entwurf {k.upper()} am Handy, dunkel"><figcaption>Handy, dunkel</figcaption></figure></div></li>')
    suche = ('Übersicht über die Entwürfe der Startseite von ViaTempo: Simons Kombination aus Laptop A, Handy C und '
             'den Symbolen von B, dazu die drei Ausgangsentwürfe mit Vorschaubildern für Laptop und Handy.')
    return kopf_html('ViaTempo Entwürfe', suche, U_CSS + KOMBI_U_CSS) + f'''<body>
{sprite()}
{leiste('index')}
<header class="wrap kopf">{marke('ViaTempo', 'index.html')}<p>Aufgabe 9, Schritt 2</p></header>
<main class="wrap">
<section class="intro">
<h1>Entwürfe für die Startseite</h1>
<p>Oben deine Kombination, darunter die drei Ausgangsentwürfe zum Vergleich. Hell oder dunkel folgt deinem Gerät, die Bilder zeigen beides. Links in den Entwürfen öffnen die echten Apps.</p>
</section>
{kombi_teil()}
<h2 class="zwischen">Die drei Ausgangsentwürfe</h2>
<ul>{teile}</ul>
<section class="fragen" aria-labelledby="h-fragen">
<h2 id="h-fragen">Entschieden</h2>
<div class="paar">
<figure><span class="wort" style="font-family:'Bricolage Grotesque';font-weight:500">{ic('via')}ViaTempo</span><figcaption>Schreibweise mit zwei Grossbuchstaben</figcaption></figure>
<figure><span class="probe" style="font-family:'Bricolage Grotesque'">Werkzeuge für Studium, Arbeit und Alltag.</span><figcaption>Titelschrift Bricolage Grotesque, normale Stärke, wie in A und C</figcaption></figure>
</div>
</section>
</main>
<footer class="wrap fuss"><p>Entwürfe, noch nicht veröffentlicht. Quelle: docs/entwuerfe/startseite im Repo apps.</p></footer>
</body>
</html>
'''


def main():
    for name, fn in [('kombi.html', lambda: kombi.seite(sys.modules[__name__])), ('a.html', variante_a), ('b.html', variante_b), ('c.html', variante_c), ('index.html', uebersicht)]:
        with open(os.path.join(HIER, name), 'w', encoding='utf-8') as d:
            d.write(fn())


if __name__ == '__main__':
    main()
