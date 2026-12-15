"""Bewegte Bilder für den Kartenstapel der Startseite: ein Zeichen pro Bereich, in Ebenen gestaffelt.

Jede Figur besteht aus flachen SVG-Ebenen mit Abstand in der Tiefe (translateZ): hinten der Rahmen,
dann das Symbol mit einigen dunklen Kopien als Dicke, vorne die bewegten Teile und die Spirale.
Die ganze Figur schwenkt langsam im Raum, dazu bewegt sich pro Bereich ein Teil:
Lernen blättert eine Seite um, Arbeiten schwingt das Pendel, Bewerben fliegt der Papierflieger,
Alltag dampft der Topf (die Spirale wird zum Dampf wie im Logo).
Farben Ton in Ton in Waldgrün auf dunkler Bühne. Die Bewegung steht in startseite.css (Abschnitt Figuren);
ohne Bewegung (prefers-reduced-motion) steht die Figur still. Neuer Bereich: Funktion hier und in FIGUREN.
"""
from teile import logo  # Logo mit den Einstellungen der Startseite (Fugen in --gap)

T, D, M, L = '#1F4A34', '#3E8F63', '#7CC795', '#CDEBD5'  # Dicke, dunkel, mittel, hell
FARBE = dict(d=D, m=M, l=L)
DICK = dict(d=T, m=T, l=T)
BOX = '-14 -26 148 148'


def svg(inhalt, cls=''):
    k = f' class="{cls}"' if cls else ''
    return f'<svg viewBox="{BOX}"{k} focusable="false">{inhalt}</svg>'


def ebene(z, inhalt, cls='', stil=''):
    k = f'f-ebene {cls}'.strip()
    return f'<div class="{k}" style="--z:{z}{stil}">{inhalt}</div>'


def dicke(form, n=6, schritt=2, start=-2):
    """Dunkle Kopien hinter dem Symbol: wirken beim Schwenken wie eine Kante."""
    return ''.join(ebene(start - i * schritt, svg(form(DICK)), stil=f';--gap:{T}') for i in range(n))


def figur(name, inhalt):
    return (f'<div class="figur f-{name}"><div class="f-3d">{inhalt}</div>'
            '<div class="f-schatten"></div></div>')


def rahmen():
    return ebene(-34, svg(logo.rahmen(FARBE)))


def spirale(cls='f-schwebe'):
    return f'<g class="{cls}">{logo.oben(FARBE)}</g>'


# Lernen: offenes Buch, eine Seite blättert um

def buch(c, wirbel=False):
    seiten = (f'<path d="M60,99 L25,77 L25,40 Q47,44 60,66 Z" fill="{c["m"]}"/>'
              f'<path d="M60,101 L27,80 L27,60 Q49,64 60,84 Z" fill="{c["d"]}"/>')
    w = ''
    if wirbel:
        w = ''.join(f'<polyline points="{logo.P(logo.spirale(x, y, 5.4, 1.5, 0, 1, 40, 0.5))}" fill="none" '
                    f'stroke="{c["l"]}" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round"/>'
                    for x, y in [(37, 74), (48, 85)])
    return logo.spiegeln(logo.luecke(seiten) + w)


def lernen():
    blatt = f'<path d="M60,99 L95,77 L95,40 Q73,44 60,66 Z" fill="{L}"/>'
    return figur('lernen', rahmen() + dicke(buch) + ebene(0, svg(buch(FARBE, True)))
                 + ebene(10, svg(blatt, 'f-blatt')) + ebene(30, svg(spirale())))


# Arbeiten: Metronom, das Pendel schwingt

def metronom(c):
    koerper = logo.poly([(43, 80), (77, 80), (66, 48), (54, 48)], c['m'])
    sockel = logo.poly([(40, 83), (80, 83), (77.5, 92), (42.5, 92)], c['d'])
    return logo.luecke(koerper + sockel)


def arbeiten():
    pendel = (logo.linie([(60, 76), (60, 40)], L, 3.2, 4.2)
              + f'<rect x="55.5" y="52" width="9" height="6" rx="1.5" fill="{L}" stroke="{logo.BG}" stroke-width="2.4"/>')
    return figur('arbeiten', rahmen() + dicke(metronom) + ebene(0, svg(metronom(FARBE)))
                 + ebene(12, svg(f'<g class="f-pendel">{pendel}</g>')) + ebene(30, svg(spirale())))


# Bewerben: Papierflieger mit Spur

def flieger(c):
    return logo.luecke(logo.poly([(28, 74), (92, 50), (54, 78)], c['m'])
                       + logo.poly([(54, 78), (92, 50), (63, 93)], c['d']))


def bewerben():
    spur = (f'<path class="f-spur" d="M-8,118 C4,108 10,96 24,80" fill="none" stroke="{D}" stroke-width="2.4" '
            'stroke-linecap="round" stroke-dasharray="4 6"/>')
    flug = ''.join(ebene(-2 - 2 * i, svg(flieger(DICK)), stil=f';--gap:{T}') for i in range(4)) + ebene(0, svg(flieger(FARBE)))
    return figur('bewerben', rahmen() + ebene(-6, svg(spur)) + ebene(14, f'<div class="f-flug">{flug}</div>')
                 + ebene(30, svg(spirale())))


# Alltag und Freizeit: Topf, der Deckel klappert, die Spirale steigt als Dampf auf

def topf(c):
    koerper = logo.poly([(37, 67), (83, 67), (79, 91), (41, 91)], c['d'])
    griffe = ''.join(f'<rect x="{x}" y="70" width="12" height="6" rx="2" fill="{c["d"]}"/>' for x in (29, 79))
    return logo.luecke(koerper) + griffe


def alltag():
    form = f'<path d="M36,66 Q60,46 84,66 Z" fill="{M}"/>'
    deckel = f'<g class="f-deckel">{logo.luecke(form)}<circle cx="60" cy="53" r="3" fill="{L}"/></g>'
    dampf = spirale('f-dampf') + spirale('f-dampf f-dampf2')
    return figur('alltag', rahmen() + dicke(topf) + ebene(0, svg(topf(FARBE))) + ebene(6, svg(deckel))
                 + ebene(26, svg(dampf)))


FIGUREN = {'lernen': lernen, 'arbeiten': arbeiten, 'bewerben': bewerben, 'alltag': alltag}
