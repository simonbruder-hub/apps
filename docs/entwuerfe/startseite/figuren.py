"""Bewegte Bilder für die Karten in Entwurf A: ein Zeichen pro Bereich, in Ebenen gestaffelt.

Jede Figur besteht aus flachen SVG-Ebenen mit Abstand in der Tiefe (translateZ): hinten der Rahmen,
dann das Symbol mit einigen dunklen Kopien als Dicke, vorne die bewegten Teile und die Spirale.
Die ganze Figur schwenkt langsam im Raum, dazu bewegt sich pro Bereich ein Teil:
Lernen blättert eine Seite um, Arbeiten schwingt das Pendel, Bewerben fliegt der Papierflieger,
Alltag dampft der Topf (die Spirale wird zum Dampf wie im Logo).
Farben Ton in Ton in Waldgrün auf dunkler Bühne. Ohne Bewegung (prefers-reduced-motion) steht die Figur still.
"""
import logo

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

CSS = '''
.figur { --s: 1; position: relative; width: min(340px, 74%); aspect-ratio: 1; perspective: 1100px; --gap: var(--buehne); }
.f-3d { position: absolute; inset: 0; transform-style: preserve-3d; transform: rotateY(-14deg) rotateX(6deg);
  animation: f-schwenk 14s ease-in-out infinite; }
.f-ebene { position: absolute; inset: 0; transform-style: preserve-3d; transform: translateZ(calc(var(--z) * 1px * var(--s))); }
.f-ebene svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.f-flug { position: absolute; inset: 0; transform-style: preserve-3d; animation: f-flug 7s ease-in-out infinite; }
.f-schatten { position: absolute; left: 24%; right: 24%; bottom: -2%; height: 9%; border-radius: 50%;
  background: radial-gradient(closest-side, rgb(0 0 0 / .55), transparent); animation: f-schatten 14s ease-in-out infinite; }
.f-schwebe, .f-pendel, .f-deckel, .f-dampf { transform-box: fill-box; }
.f-schwebe { animation: f-schwebe 5s ease-in-out infinite; }
.f-blatt { transform-origin: 50% 50%; opacity: 0; animation: f-blatt 7s cubic-bezier(.45, .05, .35, 1) infinite; }
.f-pendel { transform-origin: 50% 100%; animation: f-pendel 1.3s ease-in-out infinite alternate; }
.f-spur { animation: f-spur 1.1s linear infinite; }
.f-deckel { transform-origin: 50% 100%; animation: f-deckel 2.8s ease-in-out infinite; }
.f-dampf { transform-origin: 50% 100%; animation: f-dampf 4.4s linear infinite; }
.f-dampf2 { opacity: 0; animation-delay: -2.2s; }
.f-arbeiten .f-3d { animation-duration: 16s; animation-delay: -4s; }
.f-bewerben .f-3d { animation-duration: 12s; animation-delay: -8s; }
.f-alltag .f-3d { animation-duration: 15s; animation-delay: -2s; }
@keyframes f-schwenk {
  0%, 100% { transform: rotateY(-18deg) rotateX(7deg) translateY(0); }
  50% { transform: rotateY(18deg) rotateX(-3deg) translateY(-2.5%); }
}
@keyframes f-schatten { 0%, 100% { transform: scaleX(1); opacity: 1; } 50% { transform: scaleX(.86); opacity: .75; } }
@keyframes f-schwebe { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2.5px); } }
@keyframes f-blatt {
  0%, 8% { transform: rotateY(0); opacity: 0; }
  14% { transform: rotateY(0); opacity: 1; }
  44% { transform: rotateY(-180deg); opacity: 1; }
  54%, 100% { transform: rotateY(-180deg); opacity: 0; }
}
@keyframes f-pendel { from { transform: rotate(-21deg); } to { transform: rotate(21deg); } }
@keyframes f-spur { to { stroke-dashoffset: -10; } }
@keyframes f-flug {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  25% { transform: translate(3%, -4%) rotate(-4deg); }
  50% { transform: translate(0, -7%) rotate(2deg); }
  75% { transform: translate(-3%, -2%) rotate(4deg); }
}
@keyframes f-deckel {
  0%, 62%, 100% { transform: translateY(0) rotate(0); }
  68% { transform: translateY(-3px) rotate(-4deg); }
  74% { transform: translateY(-1px) rotate(3deg); }
  80% { transform: translateY(-2px) rotate(-2deg); }
  86% { transform: translateY(0) rotate(0); }
}
@keyframes f-dampf {
  0% { transform: translateY(20px) scale(.45); opacity: 0; }
  18% { opacity: 1; }
  70% { opacity: .9; }
  100% { transform: translateY(-16px) scale(1.06); opacity: 0; }
}
'''
