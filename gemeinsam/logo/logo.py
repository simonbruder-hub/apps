"""ViaTempo: Logo und Zeichen der Apps (Aufgabe 9, Schritte 2 und 3).

    python3 gemeinsam/logo/logo.py

schreibt die SVG-Dateien und uebersicht.html in diesen Ordner. Die Startseite (startseite/bau.py) liest ZEICHEN
und FARBEN von hier; die gleichen Farben stehen in gemeinsam/tokens.css (ein Test vergleicht beide).

Hauptlogo C (offenes Buch) in Waldgrün (Wahl von Simon), Reserve A (Ranke), dazu ein Zeichen pro App.
Seit Schritt 3 hat der Haushalt Beere und der Study Hub Türkisblau, damit keine App dem Waldgrün gleicht.
Ausnahme seit 16.12.2026: der Semesterplaner trägt das Waldgrün (Wahl von Simon, wie sein Design «Wald»).
Regel der Familie: offenes Sechseck in der dunklen Farbe, Symbol in zwei Tönen (mittel und dunkel),
darüber die Spirale im hellen Ton (Weg und Zeit). Jede App behält ihre Farbe.
Entwurf: ein Designer kann es später ausarbeiten. Koordinaten im Feld 120 mal 120.
"""
import math
import os

HIER = os.path.dirname(os.path.abspath(__file__))
BG, INK = '#FBFAF7', '#231F20'


def f(v):
    return ('%.2f' % v).rstrip('0').rstrip('.')


def P(ps):
    return ' '.join(f(x) + ',' + f(y) for x, y in ps)


def spirale(cx, cy, R, windungen, phi0, s=1, n=140, tmin=0.7):
    """Archimedische Spirale von aussen (Radius R, Winkel phi0) nach innen."""
    T = windungen * 2 * math.pi
    ps = []
    for i in range(n + 1):
        th = T - (T - tmin) * i / n
        r, ph = R * th / T, phi0 + s * (T - th)
        ps.append((cx + r * math.cos(ph), cy + r * math.sin(ph)))
    return ps


def spiegeln(x):
    return x + '<g transform="matrix(-1 0 0 1 120 0)">' + x + '</g>'


def luecke(x):
    """Feine Fuge in der Hintergrundfarbe um jede Fläche, wie beim Vorbild."""
    return f'<g stroke="{BG}" stroke-width="3" stroke-linejoin="round">{x}</g>'


def poly(ps, farbe):
    return f'<polygon points="{P(ps)}" fill="{farbe}"/>'


def linie(ps, farbe, breite, halo):
    pts = P(ps)
    stil = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
    return (f'<polyline points="{pts}" {stil} stroke="{BG}" stroke-width="{f(breite + halo)}"/>'
            f'<polyline points="{pts}" {stil} stroke="{farbe}" stroke-width="{f(breite)}"/>')


def rahmen(c):
    ps = [(11, 26), (11, 78), (60, 109), (109, 78), (109, 26)]
    return f'<polyline points="{P(ps)}" fill="none" stroke="{c["d"]}" stroke-width="6"/>'


def oben(c):
    """Die Spirale über dem Symbol: das gemeinsame Zeichen der Familie."""
    return linie(spirale(60, 31, 15, 1.75, math.pi / 2), c['l'], 4.6, 4.4)


# Hauptlogo und Reserve

def buch(c, wirbel=True):  # C: offenes Buch, Spirale steigt auf
    seiten = (f'<path d="M60,99 L25,77 L25,40 Q47,44 60,66 Z" fill="{c["m"]}"/>'
              f'<path d="M60,101 L27,80 L27,60 Q49,64 60,84 Z" fill="{c["d"]}"/>')
    w = ''
    if wirbel:  # kleine Spiralen auf den Seiten, erst ab 48 px
        w = ''.join(f'<polyline points="{P(spirale(x, y, 5.4, 1.5, 0, 1, 60, 0.5))}" fill="none" '
                    f'stroke="{c["l"]}" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round"/>'
                    for x, y in [(37, 74), (48, 85)])
    return rahmen(c) + spiegeln(luecke(seiten) + w) + oben(c)


def ranke(c):  # A: zwei Blätter als V, Ranke als Spirale
    B, T = (60, 108), (17, 38)
    dunkel = f'<path d="M{P([B])} C36,104 15,79 {P([T])} C29,62 47.5,93 {P([B])}Z" fill="{c["d"]}"/>'
    mittel = f'<path d="M{P([B])} C47.5,93 29,62 {P([T])} C42,47 59,82 {P([B])}Z" fill="{c["m"]}"/>'
    R, cy = 13.5, 29
    return spiegeln(luecke(dunkel + mittel)) + linie([(60, 104), (60, cy)] + spirale(60 + R, cy, R, 1.75, math.pi), c['l'], 5.4, 4.6)


# Zeichen der Apps: Rahmen, Symbol, Spirale

def metronom(c):  # Taktwerk
    koerper = poly([(43, 80), (77, 80), (66, 48), (54, 48)], c['m'])
    sockel = poly([(40, 83), (80, 83), (77.5, 92), (42.5, 92)], c['d'])
    a, b = (60, 76), (72.5, 45)
    t = 0.42
    gx, gy = a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])
    winkel = math.degrees(math.atan2(b[0] - a[0], a[1] - b[1]))
    gewicht = (f'<rect x="{f(gx - 4.5)}" y="{f(gy - 3)}" width="9" height="6" rx="1.5" fill="{c["l"]}" '
               f'stroke="{BG}" stroke-width="2.4" transform="rotate({f(winkel)} {f(gx)} {f(gy)})"/>')
    return rahmen(c) + luecke(koerper + sockel) + linie([a, b], c['l'], 3.2, 4.2) + gewicht + oben(c)


def kolben(c):  # Lernlabor
    glas = poly([(54, 50), (66, 50), (66, 64), (74, 78), (46, 78), (54, 64)], c['m'])
    fluessig = poly([(46, 78), (74, 78), (80.5, 90), (39.5, 90)], c['d'])
    return rahmen(c) + luecke(glas + fluessig) + oben(c)


def hut(c):  # Study Hub
    basis = f'<path d="M40,72 L80,72 L80,86 Q60,95 40,86 Z" fill="{c["d"]}"/>'
    dach = poly([(60, 50), (94, 63), (60, 76), (26, 63)], c['m'])
    quaste = (f'<polyline points="60,63 86,66 86,80" fill="none" stroke="{c["l"]}" stroke-width="3" '
              f'stroke-linecap="round" stroke-linejoin="round"/>')
    return rahmen(c) + luecke(basis + dach) + quaste + oben(c)


def topf(c):  # Kochbuch: die Spirale wird zum Dampf
    deckel = f'<path d="M36,66 Q60,46 84,66 Z" fill="{c["m"]}"/>'
    koerper = poly([(37, 67), (83, 67), (79, 91), (41, 91)], c['d'])
    griffe = ''.join(f'<rect x="{x}" y="70" width="12" height="6" rx="2" fill="{c["d"]}"/>' for x in (29, 79))
    return rahmen(c) + luecke(deckel + koerper) + griffe + oben(c)


def haus(c):  # Haushalt
    dach = poly([(28, 68), (60, 47), (92, 68)], c['m'])
    mauer = poly([(40, 70), (80, 70), (80, 90), (40, 90)], c['d'])
    tuer = f'<rect x="55" y="77" width="10" height="13" fill="{BG}"/>'
    return rahmen(c) + luecke(dach + mauer) + tuer + oben(c)


def noten(c):  # Lohnrechner: zwei Banknoten
    hinten = f'<rect x="41" y="55" width="45" height="25" rx="3" fill="{c["d"]}"/>'
    vorne = f'<rect x="34" y="63" width="45" height="25" rx="3" fill="{c["m"]}"/>'
    kreis = f'<circle cx="56.5" cy="75.5" r="6" fill="none" stroke="{BG}" stroke-width="2.2"/>'
    return rahmen(c) + luecke(hinten + vorne) + kreis + oben(c)


def flieger(c):  # Bewerben: Papierflieger
    k = poly([(28, 74), (92, 50), (54, 78)], c['m']) + poly([(54, 78), (92, 50), (63, 93)], c['d'])
    return rahmen(c) + luecke(k) + oben(c)


def blitz(c):  # ET-App: Blitz, oberer Arm im mittleren, unterer im dunklen Ton
    arm_oben = poly([(60, 48), (78, 48), (68, 66), (58, 78), (38, 78)], c['m'])
    arm_unten = poly([(68, 66), (84, 66), (54, 98), (58, 78)], c['d'])
    return rahmen(c) + luecke(arm_oben + arm_unten) + oben(c)


def kalender(c):  # Semesterplaner: Kalenderblatt, ein Feld im hellen Ton ist ein Modul im Plan
    kopf = f'<path d="M36,61 V58 Q36,53 41,53 H79 Q84,53 84,58 V61 Z" fill="{c["d"]}"/>'
    blatt = f'<path d="M36,64 H84 V87 Q84,92 79,92 H41 Q36,92 36,87 Z" fill="{c["m"]}"/>'
    ringe = ''.join(f'<rect x="{x}" y="48" width="5" height="10" rx="2.5" fill="{c["d"]}" stroke="{BG}" stroke-width="2.4"/>'
                    for x in (44.5, 70.5))
    felder = ''
    for i, x in enumerate((42, 55, 68)):
        for j, y in enumerate((69, 79)):
            farbe = c['l'] if (i, j) == (1, 0) else BG
            felder += f'<rect x="{x}" y="{y}" width="10" height="7" rx="1.5" fill="{farbe}"/>'
    return rahmen(c) + luecke(kopf + blatt) + ringe + felder + oben(c)


def blase(x0, y0, x1, y1, r, zipfel, farbe):
    """Sprechblase mit runden Ecken; zipfel = (a, Spitze, b) mit a < b auf der Unterkante."""
    a, (sx, sy), b = zipfel
    d = (f'M{f(x0 + r)},{f(y0)} H{f(x1 - r)} Q{f(x1)},{f(y0)} {f(x1)},{f(y0 + r)} V{f(y1 - r)} '
         f'Q{f(x1)},{f(y1)} {f(x1 - r)},{f(y1)} H{f(b)} L{f(sx)},{f(sy)} L{f(a)},{f(y1)} H{f(x0 + r)} '
         f'Q{f(x0)},{f(y1)} {f(x0)},{f(y1 - r)} V{f(y0 + r)} Q{f(x0)},{f(y0)} {f(x0 + r)},{f(y0)} Z')
    return f'<path d="{d}" fill="{farbe}"/>'


def blasen(c):  # Sprachen: zwei Sprechblasen, ein Gespräch
    hinten = blase(28, 52, 64, 72, 7, (36, (31, 80), 44), c['d'])
    vorne = blase(46, 64, 88, 86, 7, (64, (76, 93), 72), c['m'])
    return rahmen(c) + luecke(hinten + vorne) + oben(c)


HAUPT = [('waldgruen', 'Waldgrün', dict(d='#173F2C', m='#2E7550', l='#7CC795'))]
APPS = [('taktwerk', 'Taktwerk', 'Metronom', metronom, dict(d='#7A1E14', m='#C63A29', l='#F08A78')),
        ('lernlabor', 'Lernlabor', 'Kolben', kolben, dict(d='#13306F', m='#2456C9', l='#7FA6F2')),
        ('studyhub', 'Study Hub', 'Doktorhut', hut, dict(d='#0A3A4C', m='#0E6F8A', l='#68C6E0')),
        ('kochbuch', 'Kochbuch', 'Topf mit Dampf', topf, dict(d='#6E3410', m='#B9581B', l='#F0A060')),
        ('haushalt', 'Haushalt', 'Haus', haus, dict(d='#5C1838', m='#A33266', l='#F28CBA')),
        ('lohnrechner', 'Lohnrechner', 'Banknoten', noten, dict(d='#3A2378', m='#6A46C9', l='#B39CF2')),
        ('bewerben', 'Bewerben', 'Papierflieger', flieger, dict(d='#5C4510', m='#A57A12', l='#E9C35B')),
        ('et', 'ET-App', 'Blitz', blitz, dict(d='#0A3A4C', m='#0E6F8A', l='#68C6E0')),
        ('sprachen', 'Sprachen', 'Sprechblasen', blasen, dict(d='#4D3A00', m='#9A7200', l='#FFCD2E')),
        ('planer', 'Semesterplaner', 'Kalender', kalender, dict(d='#173F2C', m='#2E7550', l='#7CC795'))]

# Für die Startseite: Zeichen und Farben nach der id in apps.json, «via» ist das Hauptlogo
ZEICHEN = {'via': buch, **{k: fn for k, _, _, fn, _ in APPS}}
FARBEN = {'via': HAUPT[0][2], **{k: c for k, _, _, _, c in APPS}}


def svg(inhalt, px=None, grund=False):
    gr = f'<rect width="120" height="120" fill="{BG}"/>' if grund else ''
    gross = f' width="{px}" height="{px}"' if px else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"{gross}>{gr}{inhalt}</svg>'


def schreiben(name, inhalt):
    with open(os.path.join(HIER, name), 'w', encoding='utf-8') as d:
        d.write(svg(inhalt) + '\n')


def lockup(inhalt, px=120):
    return f'<div class="lock">{svg(inhalt, px)}<span class="wort">ViaTempo</span></div>'


def main():
    haupt, zusammen, reserve = '', '', ''
    for k, name, c in HAUPT:
        schreiben('viatempo.svg', buch(c))
        schreiben('reserve-ranke.svg', ranke(c))
        klein = ''.join(f'<span class="k">{svg(buch(c, px >= 48), px)}<em>{px}</em></span>' for px in (48, 32, 16))
        haupt += f'<div>{lockup(buch(c), 140)}<div class="reihe">{klein}<i>{name}</i></div></div>'
        reihe = svg(buch(c), 64) + '<span class="strich"></span>' + ''.join(svg(fn(a), 48) for _, _, _, fn, a in APPS)
        zusammen += f'<div class="zus"><i>Mit {name}</i>{reihe}</div>'
        reserve += f'<div>{lockup(ranke(c), 72)}</div>'
    apps = ''
    for k, name, symbol, fn, c in APPS:
        schreiben(f'app-{k}.svg', fn(c))
        apps += (f'<div class="app">{svg(fn(c), 112)}<b>{name}</b><span>{symbol}</span>'
                 f'<div class="mini">{svg(fn(c), 32)}{svg(fn(c), 16)}</div></div>')
    html = f'''<!doctype html><html lang="de-CH"><meta charset="utf-8"><title>ViaTempo: Logo und Zeichen</title><style>
@font-face {{ font-family: B; src: url("../schriften/bricolage-grotesque.woff2"); font-weight: 200 800; }}
@font-face {{ font-family: A; src: url("../schriften/atkinson-hyperlegible-400.woff2"); }}
body {{ margin: 0; background: {BG}; color: {INK}; font: 16px/1.5 A, sans-serif; width: 1200px; }}
header {{ padding: 40px 48px 8px; }} h1 {{ font: 400 40px/1.1 B; margin: 0 0 8px; letter-spacing: -0.02em; }}
header p, .t {{ margin: 0; color: #5d5759; }} h2 {{ font: 500 24px B; margin: 0 0 4px; }}
section {{ padding: 28px 48px; border-top: 1px solid #e6e2dc; }}
.zwei {{ display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 16px; }}
.lock {{ display: flex; align-items: center; gap: 14px; }} .wort {{ font: 500 38px B; letter-spacing: -0.03em; }}
.reihe {{ display: flex; align-items: flex-end; gap: 18px; margin-top: 10px; padding-left: 8px; }}
.k {{ display: grid; justify-items: center; gap: 2px; }} em {{ font-style: normal; font-size: 11px; color: #8a8385; }}
i {{ font-style: normal; font-size: 14px; color: #5d5759; }} .reihe i {{ margin-left: auto; align-self: center; }}
.apps {{ display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; margin-top: 20px; }}
.app {{ display: grid; justify-items: center; text-align: center; gap: 2px; }}
.app b {{ font: 500 16px B; margin-top: 6px; }} .app span {{ font-size: 13px; color: #5d5759; }}
.mini {{ display: flex; align-items: flex-end; gap: 10px; margin-top: 8px; }}
.zus {{ display: flex; align-items: center; gap: 12px; margin-top: 16px; }} .zus i {{ width: 120px; }}
.strich {{ width: 1px; height: 40px; background: #d9d4cd; margin: 0 8px; }}
.zwei .lock .wort {{ font-size: 32px; }}
</style><header><h1>ViaTempo: Logo und Zeichen</h1><p>Regel der Familie: offenes Sechseck in der dunklen Farbe, ein Symbol in zwei Tönen, darüber die Spirale im hellen Ton. Jede App behält ihre Farbe.</p></header>
<section><h2>Hauptlogo C</h2><p class="t">Unter 48 px ohne die kleinen Spiralen auf den Seiten.</p><div class="zwei">{haupt}</div></section>
<section><h2>Apps</h2><p class="t">Darunter je 32 und 16 px.</p><div class="apps">{apps}</div></section>
<section><h2>Zusammen</h2><p class="t">Hauptlogo neben allen Apps.</p>{zusammen}</section>
<section><h2>Reserve A</h2><div class="zwei">{reserve}</div></section></html>'''
    with open(os.path.join(HIER, 'uebersicht.html'), 'w', encoding='utf-8') as d:
        d.write(html + '\n')


if __name__ == '__main__':
    main()
