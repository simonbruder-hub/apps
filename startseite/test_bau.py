"""Tests ohne Browser: Kontraste der Farben, Farben der Zeichen, Inhalt, Links und Schreibregeln des Builds.

    npm test            (im Ordner startseite)
    python3 -m unittest discover -s startseite -p "test_*.py"
"""
import json
import re
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

sys.dont_write_bytecode = True
HIER = Path(__file__).resolve().parent
ROOT = HIER.parent
sys.path.insert(0, str(HIER))

import bau  # noqa: E402
import daten  # noqa: E402
import farben  # noqa: E402
from teile import STATUS, logo  # noqa: E402

# Schreibregeln des Repos: kein scharfes S, keine Gedankenstriche (als Zeichennummer, damit diese Datei sie nicht enthält)
VERBOTEN = {chr(0xDF): 'scharfes S', chr(0x2013): 'Halbgeviertstrich', chr(0x2014): 'Geviertstrich'}


class Seite(HTMLParser):
    """Sammelt ids, Verweise auf ids, Links und Bilder einer HTML-Seite."""

    def __init__(self):
        super().__init__()
        self.ids, self.verweise, self.links, self.bilder = [], [], [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        for name in ('for', 'aria-labelledby', 'aria-describedby', 'aria-controls'):
            if a.get(name):
                self.verweise += [(name, x) for x in a[name].split()]
        for name in ('href', 'src'):
            if a.get(name):
                self.links.append((tag, a[name]))
        if a.get('srcset'):
            self.links += [(tag, teil.split()[0]) for teil in a['srcset'].split(',')]
        if tag == 'img':
            self.bilder.append(a)


def lese(pfad):
    seite = Seite()
    seite.feed(pfad.read_text(encoding='utf-8'))
    return seite


class Kontrast(unittest.TestCase):
    def test_paare_hell_und_dunkel(self):
        for v, h, mini, zweck, hell, dunkel in farben.paare():
            with self.subTest(paar=f'{v} auf {h}', zweck=zweck):
                self.assertGreaterEqual(round(hell, 2), mini, 'hell')
                self.assertGreaterEqual(round(dunkel, 2), mini, 'dunkel')

    def test_farben_der_apps_wie_im_logo(self):
        """tokens.css spiegelt die Farben aus gemeinsam/logo/logo.py."""
        t = farben.lies()
        for k, c in logo.FARBEN.items():
            for ton in 'dml':
                with self.subTest(app=k, ton=ton):
                    self.assertEqual(t[f'app-{k}-{ton}'], (c[ton].upper(), c[ton].upper()))

    def test_erkennungszeichen_sichtbar(self):
        """Punkt der Pille und Zeichen: mittlerer Ton auf Hell, heller Ton auf Dunkel, je mindestens 3:1."""
        t = farben.lies()
        for k, c in logo.FARBEN.items():
            for flaeche in ('bg', 'zone'):
                with self.subTest(app=k, flaeche=flaeche):
                    self.assertGreaterEqual(farben.kontrast(c['m'], t[flaeche][0]), 3)
                    self.assertGreaterEqual(farben.kontrast(c['l'], t[flaeche][1]), 3)


class Ausgabe(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.ziel = bau.bauen(Path(cls.tmp.name) / 'dist')
        cls.d = daten.lade()
        cls.liste = json.loads((ROOT / 'apps.json').read_text(encoding='utf-8'))
        cls.seiten = {p: lese(cls.ziel / p) for p in ('index.html', 'stil/index.html')}
        cls.index = (cls.ziel / 'index.html').read_text(encoding='utf-8')

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_alle_bereiche_und_apps(self):
        for b in self.d['bereiche']:
            with self.subTest(bereich=b['id']):
                self.assertTrue(f'<h3 id="h-{b["id"]}">{b["name"]}</h3>' in self.index, 'Karte fehlt')
                self.assertTrue(f'id="{b["id"]}"' in self.index, 'Anker fehlt')
        for a in self.d['apps']:
            with self.subTest(app=a['id']):
                self.assertTrue(f'<b>{a["name"]}</b>' in self.index, 'App fehlt im Startbildschirm')
                if a['status']:
                    self.assertTrue(STATUS[a['status']] in self.index, 'Status fehlt')

    def test_apps_in_der_reihenfolge_der_bereiche(self):
        # Liste und Schnellstart am Handy folgen den Bereichen: eine App steht beim ersten Bereich, der sie zeigt
        erste = {}
        for i, b in enumerate(self.d['bereiche']):
            for z in b['zeilen']:
                erste.setdefault(z['app'], i)
        for liste in (self.d['apps'], [dict(id=s['app']) for s in self.d['schnell']]):
            reihe = [erste[a['id']] for a in liste]
            self.assertEqual(reihe, sorted(reihe))

    def test_schreibregeln(self):
        dateien = [p for p in self.ziel.rglob('*') if p.suffix in ('.html', '.css', '.js')]
        dateien += [p for p in HIER.iterdir() if p.suffix in ('.py', '.css', '.js', '.md', '.json', '.ts')]
        dateien += list((HIER / 'tests').rglob('*.ts')) + [ROOT / 'apps.json']
        dateien += [ROOT / 'gemeinsam' / n for n in ('tokens.css', 'bausteine.css')]
        for p in dateien:
            text = p.read_text(encoding='utf-8')
            for zeichen, name in VERBOTEN.items():
                with self.subTest(datei=str(p.relative_to(p.anchor)), zeichen=name):
                    self.assertNotIn(zeichen, text)

    def test_ids_eindeutig_und_verweise_gueltig(self):
        for name, s in self.seiten.items():
            with self.subTest(seite=name):
                doppelt = sorted({i for i in s.ids if s.ids.count(i) > 1})
                self.assertEqual(doppelt, [])
                fehlend = [(attr, x) for attr, x in s.verweise if x not in s.ids]
                fehlend += [('href', h) for tag, h in s.links if h.startswith('#') and len(h) > 1 and h[1:] not in s.ids]
                self.assertEqual(fehlend, [])

    def test_bilder_mit_alternativtext(self):
        for name, s in self.seiten.items():
            for b in s.bilder:
                with self.subTest(seite=name, bild=b.get('src')):
                    self.assertTrue(b.get('alt'), 'alt fehlt oder ist leer')
                    self.assertTrue(b.get('width') and b.get('height'), 'width und height fehlen')

    def test_links_fuehren_zu_dateien_oder_apps(self):
        """Eigene Dateien liegen im Build, Apps baut Pages in ihren Ordner, fremde Adressen nur als Link."""
        apps = {a['ordner'] for a in self.liste['apps'] if a.get('ordner') and a.get('website')}
        for name, s in self.seiten.items():
            for tag, ziel in s.links:
                if ziel.startswith('#'):
                    continue
                with self.subTest(seite=name, link=ziel):
                    teile = urlsplit(ziel)
                    if teile.scheme:
                        self.assertEqual(teile.scheme, 'https')
                        self.assertEqual(tag, 'a', 'Dateien der Seite nur lokal, ohne fremde Server')
                        continue
                    pfad = urlsplit(urljoin(f'https://x/{name}', ziel)).path.lstrip('/')
                    if (self.ziel / pfad).is_file() or (self.ziel / pfad / 'index.html').is_file():
                        continue
                    self.assertIn(pfad.split('/')[0], apps, 'weder im Build noch eine App mit Website')

    def test_link_der_apps_aus_der_liste(self):
        for a in self.liste['apps']:
            with self.subTest(app=a['id']):
                ziel = daten.link(a)
                if a.get('status'):
                    self.assertIsNone(ziel)
                elif ziel:
                    self.assertTrue(f'href="{ziel}"' in self.index, f'Link {ziel} fehlt')


if __name__ == '__main__':
    unittest.main()
