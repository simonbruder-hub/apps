"""Zeichen der Apps für die Kopfzeile jeder App: zeichen.js, zeichen.d.ts und zeichen.css in diesem Ordner.

    python3 gemeinsam/logo/zeichen.py      (logo.py ruft es am Ende selbst auf)

Gleiche Zeichen wie die SVG-Dateien, aber mit CSS-Variablen statt fester Farben, damit sie hell und dunkel passen:
--d, --m, --l für die drei Töne und --gap für die Fugen (Farbe der Fläche darunter). zeichen.css setzt die Töne
pro App (Klasse z-<id>) und tauscht im Dunkeln dunkel und hell, wie die Startseite (gemeinsam/bausteine.css).

In einer App (Beispiel Lohnrechner, Preact):
    import { lohnrechner } from '../../gemeinsam/logo/zeichen.js';
    import '../../gemeinsam/logo/zeichen.css';
    <svg class="vt-zeichen z-lohnrechner" viewBox="0 0 120 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: lohnrechner }} />
Die Fugen nehmen die Farbe aus --zeichen-grund (sonst Canvas); eine App setzt sie auf den Grund ihrer Kopfzeile.
"""
import json
import os
import re

import logo

HIER = os.path.dirname(os.path.abspath(__file__))
VAR = dict(d='var(--d)', m='var(--m)', l='var(--l)')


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


def innen(k):
    """Inhalt des Zeichens k (ohne <svg>), mit Variablen und einer kürzeren Spirale (reicht für 32 px)."""
    alt_bg, alt_spirale = logo.BG, logo.spirale

    def kurz(*a, **kw):
        if len(a) < 7 and 'n' not in kw:
            kw['n'] = 72
        return alt_spirale(*a, **kw)

    logo.BG, logo.spirale = 'var(--gap)', kurz
    try:
        return stil(logo.ZEICHEN[k](VAR))
    finally:
        logo.BG, logo.spirale = alt_bg, alt_spirale


def main():
    ids = list(logo.ZEICHEN)
    kopf = '// Erzeugt von gemeinsam/logo/zeichen.py, nicht von Hand ändern. Inhalt eines <svg viewBox="0 0 120 120">.\n'
    js = kopf + ''.join(f'export const {k} = {json.dumps(innen(k), ensure_ascii=True)};\n' for k in ids)
    dts = kopf + ''.join(f'export declare const {k}: string;\n' for k in ids)
    farben = ''.join(f'.z-{k} {{ --z-d: {c["d"]}; --z-m: {c["m"]}; --z-l: {c["l"]}; }}\n'
                     for k, c in logo.FARBEN.items())
    css = ('/* Erzeugt von gemeinsam/logo/zeichen.py, nicht von Hand ändern.\n'
           '   Zeichen der App in der Kopfzeile: gleich gross in allen Apps, im Dunkeln tauschen dunkel und hell. */\n'
           '.vt-zeichen { flex: none; display: block; width: 32px; height: 32px; overflow: visible;\n'
           '  --gap: var(--zeichen-grund, Canvas);\n'
           '  --d: light-dark(var(--z-d), var(--z-l));\n'
           '  --m: var(--z-m);\n'
           '  --l: light-dark(var(--z-l), color-mix(in srgb, var(--z-l), #FFFFFF 50%)); }\n' + farben)
    for name, inhalt in (('zeichen.js', js), ('zeichen.d.ts', dts), ('zeichen.css', css)):
        with open(os.path.join(HIER, name), 'w', encoding='utf-8') as d:
            d.write(inhalt)


if __name__ == '__main__':
    main()
