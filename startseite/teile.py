"""Bausteine in HTML für Startseite und Stilseite: Kopf, Icons (Lucide), Zeichen der Apps, Zeilen und Pillen.

Die Zeichen kommen aus gemeinsam/logo/logo.py, hier mit CSS-Variablen statt fester Farben: die Klasse i-<app>
aus gemeinsam/bausteine.css setzt --d, --m und --l, die Fugen haben die Farbe der Fläche darunter (--gap).
"""
import html
import re
import sys
from functools import cache
from pathlib import Path

HIER = Path(__file__).resolve().parent
ROOT = HIER.parent
sys.path.insert(0, str(ROOT / 'gemeinsam' / 'logo'))
import logo  # noqa: E402

logo.BG = 'var(--gap)'
_spirale = logo.spirale


def _spirale_kurz(*a, **k):  # auf dem Bildschirm reichen weniger Punkte
    if len(a) < 7 and 'n' not in k:
        k['n'] = 72
    return _spirale(*a, **k)


logo.spirale = _spirale_kurz
VAR = dict(d='var(--d)', m='var(--m)', l='var(--l)')
STATUS = {'bald': 'Bald online', 'geplant': 'Geplant'}


def esc(text):
    return html.escape(str(text), quote=True)


def kopf(titel, beschreibung, basis, css):
    """Anfang der Seite bis </head>; basis ist der Weg zur Wurzel der Website ('' oder '../')."""
    links = ''.join(f'<link rel="stylesheet" href="{basis}{c}">' for c in
                    ('gemeinsam/tokens.css', 'gemeinsam/bausteine.css', *css))
    return f'''<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titel)}</title>
<meta name="description" content="{esc(beschreibung)}">
<meta property="og:title" content="{esc(titel)}">
<meta property="og:description" content="{esc(beschreibung)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#FBFAF7" media="(prefers-color-scheme: light)" data-thema-farbe="light">
<meta name="theme-color" content="#0F1411" media="(prefers-color-scheme: dark)" data-thema-farbe="dark">
<link rel="icon" type="image/svg+xml" href="{basis}gemeinsam/logo/viatempo.svg">
<script src="{basis}gemeinsam/thema.js"></script>
{links}
</head>
'''


@cache
def icon(name, cls='icon'):
    """Strichsymbol aus gemeinsam/icons (Lucide) als Inline-SVG in der Schriftfarbe."""
    roh = (ROOT / 'gemeinsam' / 'icons' / f'{name}.svg').read_text(encoding='utf-8')
    innen = re.sub(r'\s+', ' ', re.search(r'<svg[^>]*>(.*)</svg>', roh, re.S).group(1)).strip()
    return (f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{innen}</svg>')


def stil(svg):
    """fill und stroke mit var() als style-Attribut schreiben (Attribute verstehen var() nicht überall)."""
    def tag(m):
        t = m.group(0)
        props = re.findall(r'\s(fill|stroke)="(var\([^"]*\))"', t)
        if not props:
            return t
        t = re.sub(r'\s(?:fill|stroke)="var\([^"]*\)"', '', t)
        s = ';'.join(f'{k}:{v}' for k, v in props)
        return t[:-2] + f' style="{s}"/>' if t.endswith('/>') else t[:-1] + f' style="{s}">'
    return re.sub(r'<[a-z][^>]*>', tag, svg)


def sprite(ids):
    """Alle Zeichen einmal als <symbol>; ic() verwendet sie mit <use>."""
    s = ''.join(f'<symbol id="s-{k}" viewBox="0 0 120 120">{stil(logo.ZEICHEN[k](VAR))}</symbol>' for k in ids)
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">{s}</svg>'


def thema_knopf():
    """Schalter hell und dunkel (gemeinsam/thema.js): ein Knopf, das Symbol zeigt die Wahl (Gerät, hell, dunkel)."""
    symbole = ''.join(icon(i, f'icon t-{k}') for k, i in (('auto', 'monitor'), ('light', 'sun'), ('dark', 'moon')))
    return f'<button type="button" class="thema-knopf" data-thema-schalter aria-label="Farbschema">{symbole}</button>'


def ic(k, cls='ic'):
    return f'<svg class="{cls} i-{k}" aria-hidden="true" focusable="false"><use href="#s-{k}"/></svg>'


def pille(status):
    return f'<span class="pille">{STATUS[status]}</span>'


def zeile(z, h='h3'):
    """Eine App als Zeile: Zeichen, Name, Kurztext, Nebenlinks, runder Pfeil. Die ganze Zeile ist klickbar."""
    if z['link']:
        name = f'<a href="{esc(z["link"])}">{esc(z["name"])}</a>'
        pfeil = f'<span class="pfeil">{icon("arrow-up-right")}</span>'
    else:
        name, pfeil = esc(z['name']), ''
    if z['status']:
        name += ' ' + pille(z['status'])
    neben = ''
    if z['neben']:
        neben = '<p class="z-neben">' + ''.join(f'<a href="{esc(u)}">{esc(t)}</a>' for t, u in z['neben']) + '</p>'
    offen = ' offen' if z['link'] else ''
    return (f'<li class="zeile i-{z["app"]}{offen}">{ic(z["app"])}'
            f'<div class="z-text"><{h} class="z-name">{name}</{h}><p class="z-kurz">{esc(z["text"])}</p>{neben}</div>'
            f'{pfeil}</li>')


# Leerer Zustand: Lupe mit Spirale, kräftige Kontur, flächig, Ton in Ton
LEER_SVG = ('<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">'
            '<rect x="70" y="72" width="18" height="40" rx="9" transform="rotate(-45 79 92)" style="fill:var(--ink)"/>'
            '<circle cx="50" cy="50" r="36" style="fill:var(--tint);stroke:var(--ink)" stroke-width="6"/>'
            '<path d="M50 50m0-4a4 4 0 1 1-4 4 8 8 0 0 1 8-8 12 12 0 0 1 12 12 16 16 0 0 1-16 16 20 20 0 0 1-20-20 24 24 0 0 1 24-24" '
            'fill="none" style="stroke:var(--wald)" stroke-width="5" stroke-linecap="round"/></svg>')
