"""Die Stilseite (stil/index.html): alle Tokens und Bausteine von ViaTempo mit Beispielen.

Werte und Kontraste kommen direkt aus gemeinsam/tokens.css (farben.py), die Zeichen aus gemeinsam/logo/logo.py.
Wer einen Baustein ergänzt, zeigt ihn hier; die axe-Prüfung der CI läuft auch über diese Seite.
"""
import farben
from teile import LEER_SVG, esc, ic, icon, kopf, logo, pille, sprite, zeile

FARBEN = [('bg', 'Hintergrund, rund 60 % der Fläche'), ('zone', 'Zonen und Felder, rund 30 %'),
          ('tint', 'Hauch von Waldgrün: Hover und Verlauf'), ('ink', 'Text'), ('ink2', 'Nebentext'),
          ('muted', 'leiser Text'), ('line', 'Trennlinien, nur Zierde'), ('line2', 'Ränder von Bedienelementen'),
          ('wald', 'die eine Akzentfarbe, rund 10 %'), ('btn', 'Hauptknopf'), ('btn-ink', 'Schrift im Hauptknopf')]
SCHRIFT = [('t1', 'titel', 'Seitentitel'), ('t2', 'titel', 'Abschnitt'), ('t3', 'titel', 'Unterabschnitt'),
           ('t4', 'titel', 'Kleiner Titel'), ('name', 'titel', 'Name in einer Liste'),
           ('lead', 'text', 'Einleitung unter einem Titel'), ('text', 'text', 'Fliesstext, gut lesbar auf jedem Gerät'),
           ('fein', 'text', 'Nebentext und Bedienelemente'), ('klein', 'text', 'Pillen und Tastenkürzel')]
ICONS = ['book-open', 'briefcase', 'send', 'house', 'arrow-up-right', 'search', 'sun', 'moon', 'monitor']
ABSCHNITTE = [('farben', 'Farben'), ('schrift', 'Schrift'), ('abstaende', 'Abstände'), ('formen', 'Formen'),
              ('bewegung', 'Bewegung'), ('bausteine', 'Bausteine'), ('icons', 'Icons'), ('zeichen', 'Zeichen')]


def token(name):
    return f'<code>--{name}</code>'


def farbteil(werte):
    f = farben.lies()
    feld = ''
    for name, zweck in FARBEN:
        hell, dunkel = f[name]
        feld += (f'<li><span class="muster" style="--h:{hell};--d:{dunkel}"></span>'
                 f'<span>{token(name)}<small>{zweck}</small><small class="zahl">{hell} · {dunkel}</small></span></li>')
    zeilen = ''
    for v, h, mini, zweck, kh, kd in farben.paare(f):
        zeilen += (f'<tr><th scope="row">{token(v)} auf {token(h)}</th><td>{zweck}</td>'
                   f'<td class="zahl">{mini:g}:1</td><td class="zahl">{kh:.1f}:1</td><td class="zahl">{kd:.1f}:1</td></tr>')
    apps = ''
    for k, c in logo.FARBEN.items():
        name = 'ViaTempo' if k == 'via' else next(n for i, n, _, _, _ in logo.APPS if i == k)
        punkte = ''.join(f'<span class="punkt" style="background:{c[t]}" title="{c[t]}"></span>' for t in 'dml')
        apps += (f'<li>{ic(k)}<span><b>{name}</b><small>{token(f"app-{k}-d")} bis -l</small>'
                 f'<small class="zahl">{c["d"]} · {c["m"]} · {c["l"]}</small></span><span class="punkte">{punkte}</span></li>')
    return f'''<section id="farben" class="teil" aria-labelledby="h-farben">
<h2 id="h-farben">Farben</h2>
<p class="lead">Fast nur Neutraltöne: warmes Fast-Schwarz auf warmem Weiss, im Dunkeln umgekehrt. Waldgrün ist die einzige Akzentfarbe, der Hauptknopf bleibt dunkel. Jedes Feld zeigt links hell, rechts dunkel.</p>
<ul class="farbfelder">{feld}</ul>
<h3 id="h-kontraste">Kontraste</h3>
<p>Nach WCAG 2: Text mindestens 4.5:1, Ränder, Fokus und aktive Zustände mindestens 3:1. Ein Test rechnet jedes Paar nach, bei einem zu tiefen Wert schlägt die CI fehl.</p>
<div class="tabelle" role="region" aria-labelledby="h-kontraste" tabindex="0"><table>
<thead><tr><th scope="col">Paar</th><th scope="col">Zweck</th><th scope="col">Mindestens</th><th scope="col">Hell</th><th scope="col">Dunkel</th></tr></thead>
<tbody>{zeilen}</tbody></table></div>
<h3>Farben der Apps</h3>
<p>Nur als Erkennungszeichen: im Zeichen und im Punkt einer Pille, nie für Text oder Knöpfe.</p>
<ul class="appfarben">{apps}</ul>
</section>'''


def schriftteil(w):
    zeilen = ''
    for k, art, beispiel in SCHRIFT:
        zeilen += (f'<li><span class="probe {art}" style="font-size:var(--groesse-{k})">{beispiel}</span>'
                   f'<span>{token("groesse-" + k)}<small>{esc(w["groesse-" + k])}</small></span></li>')
    return f'''<section id="schrift" class="teil" aria-labelledby="h-schrift">
<h2 id="h-schrift">Schrift</h2>
<p class="lead">Titel in Bricolage Grotesque in normaler Stärke: die Grösse trägt die Hierarchie, mit klaren Sprüngen. Text in Atkinson Hyperlegible, mindestens 16 px für Lesetext.</p>
<ul class="schriften">{zeilen}</ul>
<h3>Zahlen</h3>
<p>Tabellarische Ziffern (Klasse <code>zahl</code>) für Zeiten, Beträge und Tabellen, damit nichts wackelt.</p>
<p class="ziffern"><span class="zahl">11:11<br>08:48<br>1 250.00</span><span>11:11<br>08:48<br>1 250.00</span></p>
</section>'''


def abstandteil(w):
    balken = ''.join(f'<li><span class="balken" style="width:var(--abstand-{n})"></span>{token(f"abstand-{n}")}</li>'
                     for n in (4, 8, 12, 16, 24, 32, 48, 64, 96, 128))
    return f'''<section id="abstaende" class="teil" aria-labelledby="h-abstaende">
<h2 id="h-abstaende">Abstände</h2>
<p class="lead">Nur Vielfache von 4, meist von 8. Grosszügig: im Zweifel den nächstgrösseren Schritt nehmen.</p>
<ul class="abstaende">{balken}</ul>
</section>'''


def formteil(w):
    radien = ''.join(f'<li><span class="form" style="border-radius:var(--radius-{r})"></span>{token("radius-" + r)}'
                     f'<small>{esc(w["radius-" + r])}</small></li>' for r in ('s', 'm', 'l', 'rund'))
    return f'''<section id="formen" class="teil" aria-labelledby="h-formen">
<h2 id="h-formen">Formen und Ziele</h2>
<p class="lead">Wenige Radien, dünne Linien statt Schatten. Alles Klickbare ist mindestens 44 px gross, Hauptknöpfe 48 px.</p>
<ul class="formen">{radien}</ul>
<ul class="ziele"><li><span class="ziel" style="width:var(--ziel);height:var(--ziel)"></span>{token("ziel")}<small>{w["ziel"]}</small></li>
<li><span class="ziel" style="width:var(--ziel-gross);height:var(--ziel-gross)"></span>{token("ziel-gross")}<small>{w["ziel-gross"]}</small></li></ul>
</section>'''


def bewegungteil(w):
    werte = ''.join(f'<li>{token(n)}<small>{esc(w[n])}</small></li>'
                    for n in ('dauer-kurz', 'dauer-mittel', 'dauer-lang', 'kurve-feder', 'kurve-sanft'))
    return f'''<section id="bewegung" class="teil" aria-labelledby="h-bewegung">
<h2 id="h-bewegung">Bewegung</h2>
<p class="lead">Kurz für Farben, federnd für Knöpfe, sanft für Bilder. Wer auf dem Gerät weniger Bewegung eingestellt hat, sieht alles still.</p>
<ul class="werte">{werte}</ul>
<div class="bahnen" id="bahnen"><div class="bahn"><span class="kugel feder"></span><small>feder</small></div><div class="bahn"><span class="kugel sanft"></span><small>sanft</small></div></div>
<button type="button" class="knopf zweit" id="bewegen" aria-controls="bahnen">Bewegung zeigen</button>
</section>'''


def bausteinteil(d):
    lernlabor = next(z for b in d['bereiche'] for z in b['zeilen'] if z['app'] == 'lernlabor')
    # Zweites Beispiel: eine angekündigte App (status bald oder geplant)
    angekuendigt = next(z for b in d['bereiche'] for z in b['zeilen'] if z['status'])
    beispiel = [dict(lernlabor, link='#bausteine', neben=[('Nebenlink', '#bausteine')]), dict(angekuendigt)]
    filter_ = ''.join(f'<button type="button" aria-pressed="{str(i == 0).lower()}">{n}</button>'
                      for i, n in enumerate(('Alle', 'Lernen', 'Arbeiten')))
    return f'''<section id="bausteine" class="teil" aria-labelledby="h-bausteine">
<h2 id="h-bausteine">Bausteine</h2>
<p class="lead">Wiederkehrende Teile aus <code>gemeinsam/bausteine.css</code>. Neue Bausteine kommen zuerst dorthin und auf diese Seite.</p>
<div class="bausteine">
<div class="baustein"><h3>Knopf</h3><p>Ein Hauptknopf pro Ansicht, dunkel statt farbig; daneben Zweitknöpfe mit Rand. Beim Drücken federt er kurz.</p>
<div class="probe-flaeche"><button type="button" class="knopf">Hauptknopf</button><button type="button" class="knopf zweit">Zweitknopf</button></div></div>
<div class="baustein"><h3>Pille</h3><p>Etikett mit Punkt in der Farbe der App, zum Beispiel für einen Status.</p>
<div class="probe-flaeche"><span class="pille i-taktwerk">Taktwerk</span><span class="pille i-haushalt">Haushalt</span>{pille('bald')}</div></div>
<div class="baustein"><h3>Chip</h3><p>Schnellstart: Zeichen und eine Aufgabe, direkt in die passende Ansicht.</p>
<div class="probe-flaeche"><a class="chip i-kochbuch" href="#bausteine">{ic('kochbuch')}<span>Einkaufszettel</span></a><a class="chip i-taktwerk" href="#bausteine">{ic('taktwerk')}<span>Fokus starten</span></a></div></div>
<div class="baustein"><h3>Filter</h3><p>Umschalter als Pillen; die Wahl steht in <code>aria-pressed</code>.</p>
<div class="probe-flaeche"><div class="filter" id="probe-filter" role="group" aria-label="Beispiel eines Filters">{filter_}</div></div></div>
<div class="baustein breit"><h3>Suche</h3><p>Feld mit Lupe, die Taste / springt hinein.</p>
<div class="probe-flaeche"><div class="suche" role="search">{icon('search')}<label class="unsichtbar" for="probe-suche">Beispiel einer Suche</label><input id="probe-suche" type="search" placeholder="App oder Aufgabe suchen" autocomplete="off"><kbd aria-hidden="true">/</kbd></div></div></div>
<div class="baustein breit"><h3>Liste</h3><p>Zeilen mit Trennlinie statt Karten. Der Name ist der Link, die ganze Zeile klickbar; der runde Pfeil zeigt es an. Apps, die noch nicht online sind, tragen eine Pille statt eines Links.</p>
<ul class="liste">{''.join(zeile(z) for z in beispiel)}</ul></div>
<div class="baustein"><h3>Leerer Zustand</h3><p>Bild, ein kurzer Satz und der nächste Schritt.</p>
<div class="leer">{LEER_SVG}<b>Nichts gefunden</b><p>Versuch es mit «Lohn» oder «Rezept».</p><button type="button" class="knopf zweit">Alle Apps zeigen</button></div></div>
<div class="baustein"><h3>Glas</h3><p>Werte auf einem dunklen Bild, mit tabellarischen Ziffern.</p>
<div class="probe-flaeche dunkel"><div class="glas"><span>Fokus</span><b>25:00</b></div><div class="glas"><span>Pensum</span><b>100&nbsp;%</b></div></div></div>
</div>
</section>'''


def iconteil():
    liste = ''.join(f'<li>{icon(n)}<code>{n}</code></li>' for n in ICONS)
    return f'''<section id="icons" class="teil" aria-labelledby="h-icons">
<h2 id="h-icons">Icons</h2>
<p class="lead">Ein Set: Lucide (Lizenz ISC), 24 mal 24 mit Linie 2, immer in der Schriftfarbe. Ein neues Icon kommt als SVG aus dem Paket <code>lucide-static</code> nach <code>gemeinsam/icons/</code>.</p>
<ul class="icons">{liste}</ul>
</section>'''


def zeichenteil():
    apps = ''.join(f'<li>{ic(k, "ic gross")}<b>{name}</b><small>{symbol}</small></li>' for k, name, symbol, _, _ in logo.APPS)
    return f'''<section id="zeichen" class="teil" aria-labelledby="h-zeichen">
<h2 id="h-zeichen">Zeichen</h2>
<p class="lead">Offenes Buch für ViaTempo, dazu ein Zeichen pro App nach derselben Regel: offenes Sechseck in der dunklen Farbe, Symbol in zwei Tönen, darüber die Spirale für Weg und Zeit. Quelle: <code>gemeinsam/logo/logo.py</code>.</p>
<div class="hauptzeichen">{ic('via', 'ic riesen')}<span class="wortmarke">ViaTempo</span></div>
<ul class="zeichen">{apps}</ul>
</section>'''


def seite(d):
    w = farben.werte()
    nav = ''.join(f'<a href="#{k}">{n}</a>' for k, n in ABSCHNITTE)
    thema = ''.join(f'<button type="button" data-thema="{k}" aria-pressed="{str(k == "").lower()}">{icon(i)}{n}</button>'
                    for k, i, n in (('', 'monitor', 'Gerät'), ('light', 'sun', 'Hell'), ('dark', 'moon', 'Dunkel')))
    ids = list(logo.FARBEN)
    teile = (farbteil(w) + schriftteil(w) + abstandteil(w) + formteil(w) + bewegungteil(w) + bausteinteil(d)
             + iconteil() + zeichenteil())
    beschreibung = 'Farben, Schrift, Abstände und Bausteine von ViaTempo mit Beispielen und Kontrastwerten.'
    return kopf('ViaTempo: Gestaltung', beschreibung, '../', ['stil/stil.css']) + f'''<body>
<a class="sprung" href="#inhalt">Zum Inhalt</a>
{sprite(ids)}
<header class="wrap kopf"><a class="marke" href="../">{ic('via')}<span>ViaTempo</span></a><div class="filter thema" role="group" aria-label="Farbschema">{thema}</div></header>
<main id="inhalt" class="wrap">
<div class="s-kopf"><h1>Gestaltung</h1><p class="lead">Die Tokens und Bausteine von ViaTempo. Alle Seiten nutzen dieselben Werte aus <code>gemeinsam/tokens.css</code> und <code>gemeinsam/bausteine.css</code>; die Apps stellen nach und nach um.</p>
<nav class="s-nav" aria-label="Abschnitte">{nav}</nav></div>
{teile}
</main>
<footer class="wrap s-fuss"><a href="../">Zurück zur Startseite</a></footer>
<script src="stil.js" defer></script>
</body>
</html>
'''
