"""Liest apps.json und bereitet die Inhalte der Startseite vor: Bereiche mit Zeilen, alle Apps, Schnellstart.

Links stehen relativ zur Wurzel der Website (/apps/), damit die Seite auch lokal und in Tests läuft.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def link(app):
    """Adresse einer App: veröffentlicht unter <ordner>/app/, sonst die Adresse im anderen Repo, sonst keine."""
    if app.get('status'):
        return None
    if app.get('ordner') and app.get('website'):
        return f'{app["ordner"]}/app/'
    return app.get('adresse')


def lade(pfad=ROOT / 'apps.json'):
    liste = json.loads(Path(pfad).read_text(encoding='utf-8'))
    apps = {a['id']: a for a in liste['apps']}
    bereiche, mitglied = [], {}
    for b in liste['bereiche']:
        zeilen = []
        for z in b['zeilen']:
            a = apps[z['app']]
            ziel = link(a) and z.get('link', link(a))
            zeilen.append(dict(app=a['id'], name=z.get('name', a['name']), text=z['text'], link=ziel,
                               status=a.get('status'), neben=[(n['text'], n['link']) for n in z.get('neben', [])]))
            mitglied.setdefault(a['id'], [])
            if b['id'] not in mitglied[a['id']]:
                mitglied[a['id']].append(b['id'])
        bereiche.append(dict(id=b['id'], name=b['name'], kurz=b.get('kurz', b['name']), titel=b['titel'],
                             icon=b['icon'], zeilen=zeilen))
    # Liste und Schnellstart folgen den Bereichen: eine App steht dort, wo sie zum ersten Mal vorkommt
    reihe = list(mitglied)
    sortiert = sorted((a for a in liste['apps'] if a['id'] in mitglied), key=lambda a: reihe.index(a['id']))
    gezeigt = [dict(id=a['id'], name=a['name'], link=link(a), status=a.get('status'), bereiche=mitglied[a['id']],
                    suchwoerter=a.get('suchwoerter', ''))
               for a in sortiert]
    schnell = [dict(app=a['id'], text=a['schnellstart']['text'], link=a['schnellstart']['link'])
               for a in sortiert if a.get('schnellstart') and link(a)]
    return dict(bereiche=bereiche, apps=gezeigt, schnell=schnell, alle=apps)
