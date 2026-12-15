"""Farben aus gemeinsam/tokens.css lesen und Kontraste nach WCAG 2 rechnen.

Die Stilseite zeigt die Werte, test_bau.py prüft sie: Text mindestens 4.5:1, Ränder und Fokus mindestens 3:1.
"""
import re
from pathlib import Path

TOKENS = Path(__file__).resolve().parent.parent / 'gemeinsam' / 'tokens.css'

# Paare, die auf den Seiten vorkommen: Vordergrund, Hintergrund, Mindestwert, wofür
PAARE = [
    ('ink', 'bg', 4.5, 'Text'),
    ('ink2', 'bg', 4.5, 'Nebentext'),
    ('muted', 'bg', 4.5, 'leiser Text'),
    ('ink', 'zone', 4.5, 'Text auf Zonen'),
    ('ink2', 'zone', 4.5, 'Nebentext auf Zonen'),
    ('muted', 'zone', 4.5, 'leiser Text auf Zonen'),
    ('ink2', 'tint', 4.5, 'Nebentext auf Waldgrün-Hauch'),
    ('muted', 'tint', 4.5, 'leiser Text auf Waldgrün-Hauch'),
    ('btn-ink', 'btn', 4.5, 'Hauptknopf'),
    ('wald', 'bg', 4.5, 'Akzent als Text'),
    ('wald', 'zone', 3, 'Fokus und aktiver Zustand'),
    ('line2', 'bg', 3, 'Ränder von Bedienelementen'),
    ('line2', 'zone', 3, 'Ränder auf Zonen'),
]


def lies(pfad=TOKENS):
    """Alle Farb-Tokens als {name: (hell, dunkel)}; eine feste Farbe gilt für beide."""
    text = re.sub(r'/\*.*?\*/', '', Path(pfad).read_text(encoding='utf-8'), flags=re.S)
    farben = {}
    for name, wert in re.findall(r'--([a-z0-9-]+):\s*([^;]+);', text):
        wert = wert.strip()
        paar = re.fullmatch(r'light-dark\(\s*(#[0-9A-Fa-f]{6})\s*,\s*(#[0-9A-Fa-f]{6})\s*\)', wert)
        if paar:
            farben[name] = (paar.group(1).upper(), paar.group(2).upper())
        elif re.fullmatch(r'#[0-9A-Fa-f]{6}', wert):
            farben[name] = (wert.upper(), wert.upper())
    return farben


def werte(pfad=TOKENS):
    """Alle Tokens mit ihrem Wert als Text, in der Reihenfolge der Datei (für die Stilseite)."""
    text = re.sub(r'/\*.*?\*/', '', Path(pfad).read_text(encoding='utf-8'), flags=re.S)
    return {name: ' '.join(wert.split()) for name, wert in re.findall(r'--([a-z0-9-]+):\s*([^;]+);', text)}


def luminanz(farbe):
    """Relative Leuchtdichte einer Farbe #RRGGBB (0 schwarz, 1 weiss)."""
    def kanal(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (int(farbe[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b)


def kontrast(a, b):
    """Kontrastverhältnis zweier Farben, 1 bis 21."""
    la, lb = sorted((luminanz(a), luminanz(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def mischen(farbe, weiss):
    """Farbe mit einem Anteil Weiss mischen, wie color-mix(in srgb, farbe, #FFFFFF anteil)."""
    r, g, b = (int(farbe[i:i + 2], 16) for i in (1, 3, 5))
    return '#' + ''.join(f'{round(c + (255 - c) * weiss):02X}' for c in (r, g, b))


def paare(farben=None):
    """Alle Paare mit Kontrast hell und dunkel: (vorne, hinten, minimum, zweck, hell, dunkel)."""
    farben = farben or lies()
    return [(v, h, mini, zweck, kontrast(farben[v][0], farben[h][0]), kontrast(farben[v][1], farben[h][1]))
            for v, h, mini, zweck in PAARE]
