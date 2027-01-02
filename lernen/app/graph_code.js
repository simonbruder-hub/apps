// Code zu einem Graphen (graph.js): dasselbe Bild in Python (numpy, matplotlib) oder MATLAB, mit den aktuellen Werten der
// Schieber. Die Formeln kommen aus dem Aufbau, den graph.js beim Lesen mitführt. Der Code läuft für sich allein: kopieren,
// einfügen, ausführen. In der Seite nach graph.js laden (window.ViaGraphCode), in Node als Modul.
(function (wurzel) {
  'use strict';
  const RANG = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
  const GRIECHISCH = 'alpha beta gamma delta epsilon eta theta kappa lambda mu nu rho sigma tau phi psi omega Delta Phi Psi Omega'.split(' ');
  const SPRACHEN = {
    python: {
      name: 'Python', k: '#', hoch: '**', konst: { pi: 'np.pi', e: 'np.e' },
      fkt: n => `np.${{ asin: 'arcsin', acos: 'arccos', atan: 'arctan', ln: 'log', lg: 'log10', log: 'log10' }[n] || n}`,
      vergeben: 'and as assert break class continue def del elif else except for from global if import in is lambda nonlocal not or pass raise return try while with yield abs print np plt quad',
    },
    matlab: {
      name: 'MATLAB', k: '%', hoch: '^', konst: { pi: 'pi', e: 'exp(1)' },
      fkt: n => ({ ln: 'log', lg: 'log10', log: 'log10' }[n] || n),
      vergeben: 'break case catch else elseif end for function global if otherwise return switch try while abs acos asin atan axis clear close cos cosh exp figure fill fliplr fprintf grid hold imag integral legend linspace log log10 meshgrid pi plot real sign sin sinh sqrt surf tan tanh title view xlabel xlim ylabel ylim zlabel',
    },
  };
  const rund = w => String(+w.toPrecision(4));

  /** Code zum Graphen s (graph.js, spec) mit den Werten v; bild kommt aus graph.js, bildDaten */
  function code(s, v, sprache, bild) {
    const S = SPRACHEN[sprache], py = sprache === 'python', aus = [];
    const zeile = (...z) => aus.push(...z);
    const absatz = titel => zeile('', `${S.k} ${titel}`);
    const setze = (n, w) => zeile(py ? `${n} = ${w}` : `${n} = ${w};`);
    const text = t => (py ? `"${t.replace(/["\\]/g, ' ')}"` : `'${t.replace(/'/g, "''").replace(/[_^\\]/g, '\\$&')}'`);

    // ---------- Namen: in der Sprache erlaubt und eindeutig ----------
    const belegt = new Set(S.vergeben.split(' ')), namen = {}, fnamen = {}, hilf = {};
    const frei = n => { while (belegt.has(n)) n += '_'; belegt.add(n); return n; };
    const achse = s.art === '3d' ? 'x' : s.funk[0].v; // die Variable, über der gezeichnet wird
    const x = namen.x = frei(achse);
    if (s.z) namen.y = frei('y');
    for (const q of s.par) namen[q.n] = frei(q.n);
    for (const f of s.funk) fnamen[f.n] = frei(f.n.endsWith("'") ? `d${f.n.slice(0, -1)}` : f.n);
    const h = n => (hilf[n] ??= frei(n)); // Hilfsnamen, erst bei Bedarf vergeben

    // ---------- Formeln ----------
    const feld = s.z ? ['x', 'y'] : ['x'];
    const haengt = b => (b[0] === 'name' ? feld.includes(b[1]) : b.slice(1).some(k => k?.b && haengt(k.b)));
    /** Formel als Text; feldweise heisst: x ist eine Reihe von Werten, MATLAB braucht dann .*, ./ und .^ */
    function f(k, feldweise = false) {
      const [art, l, r] = k.b;
      const kind = (c, rechts) => {
        const rang = RANG[c.b[0]] ?? 9, t = f(c, feldweise);
        return rang < RANG[art] || (rechts && (rang === RANG[art] || c.b[0] === 'neg')) ? `(${t})` : t;
      };
      const punkt = (...c) => (!py && feldweise && c.every(q => haengt(q.b)) ? '.' : '');
      const klammer = c => (RANG[c.b[0]] ? `(${f(c, feldweise)})` : f(c, feldweise));
      switch (art) {
        case 'zahl': return l;
        case 'name': return namen[l];
        case 'konst': return S.konst[l];
        case 'fkt': return `${S.fkt(l)}(${f(r, feldweise)})`;
        case 'eigen': return `${fnamen[l]}(${f(r, feldweise)})`;
        case '+': return `${kind(l)} + ${r.b[0] === 'neg' ? kind(r, true) : kind(r)}`;
        case '-': return `${kind(l)} - ${kind(r, true)}`;
        case '*': return `${kind(l)}${punkt(l, r)}*${kind(r, true)}`;
        case '/': return `${kind(l)}${punkt(r)}/${kind(r, true)}`;
        case 'neg': return `-${kind(l, true)}`;
        case '^':
          if (l.b[0] === 'konst' && l.b[1] === 'e') return `${S.fkt('exp')}(${f(r, feldweise)})`;
          return `${klammer(l)}${!py && feldweise && haengt(k.b) ? '.' : ''}${S.hoch}${klammer(r)}`;
        default: throw new Error(`Unbekannter Teil ${art}`);
      }
    }
    const fkt = (n, args, k) => {
      const wert = f(k, true) + (haengt(k.b) ? '' : ` + 0*${x}`); // eine Konstante gibt so viele Werte, wie x hat
      zeile(...(py ? [`def ${n}(${args}):`, `    return ${wert}`] : [`${n} = @(${args}) ${wert};`]));
    };
    const reihe = (a, b, n) => `${py ? 'np.' : ''}linspace(${a}, ${b}, ${n})`;
    const zeig = (was, wert) => zeile(py ? `print("${was}:", ${wert})` : `fprintf('${was}: %g\\n', ${wert})`);
    const integral = (wert, a, b) => {
      const q = h('u');
      return py ? `quad(lambda ${q}: ${wert(q)}, ${a}, ${b}, limit=200)[0]` : `integral(@(${q}) ${wert(q)}, ${a}, ${b})`;
    };
    /** Name einer Achse: k_E und U2 mit tiefem Index, tau als Zeichen; Text mit Einheit bleibt, wie er ist */
    const achsname = n => {
      const m = n.match(/^([A-Za-z]+)(?:_([A-Za-z0-9]+)|(\d+))?$/), stamm = m && (GRIECHISCH.includes(m[1]) ? `\\${m[1]}` : m[1]);
      if (!m || (stamm === m[1] && !m[2] && !m[3])) return text(n);
      const t = `${stamm}${m[2] || m[3] ? `_{${m[2] || m[3]}}` : ''}`;
      return py ? `r"$${t}$"` : `'${t}'`;
    };

    // ---------- Kopf, Schieber, Funktionen ----------
    const rechnet = s.fl.length + s.zw.length + (s.dreh ? 1 : 0);
    zeile(`${S.k} ${bild.titel || 'Graph'}`);
    if (py) {
      zeile(`# Einmal installieren: pip install numpy matplotlib${rechnet ? ' scipy' : ''}`, 'import numpy as np', 'import matplotlib.pyplot as plt');
      if (rechnet) zeile('from scipy.integrate import quad');
      if (bild.ohneWert) zeile('', '# An einzelnen Stellen hat die Formel keinen Wert: dort keine Warnung', 'np.seterr(all="ignore")');
    } else zeile('clear; close all');
    if (s.par.length) {
      absatz('Werte zum Ändern');
      for (const q of s.par) setze(namen[q.n], String(v[q.n]));
    }
    if (s.funk.length) {
      absatz(s.funk.length > 1 ? 'Funktionen' : 'Funktion');
      s.funk.forEach((fn, i) => { if (py && i) zeile(''); fkt(fnamen[fn.n], x, s.f[fn.n].b[1]); });
    }
    if (s.z) { absatz('Fläche'); fkt(h('z'), `${x}, ${namen.y}`, s.z); }
    const [von, bis] = s.ber.x.map(k => f(k));
    if (s.art === '3d') zeichne3d(); else zeichne2d();
    return `${aus.join('\n')}\n`;

    function zeichne2d() {
      // Kurve für das Bild: an Polstellen getrennt, in MATLAB ohne die komplexen Werte neben dem Definitionsbereich
      let huelle = y => y;
      const einZeiler = (n, wert) => zeile(...(py ? [`def ${n}(y):`, `    return ${wert}`] : [`${n} = @(y) ${wert};`]));
      if (bild.pole) {
        const grenze = rund(20 * Math.max(...bild.y.map(Math.abs)));
        absatz('Polstelle: sehr grosse Werte weglassen, sonst entsteht dort ein Strich');
        einZeiler(h('ohne_pol'), py ? `np.where(np.abs(y) < ${grenze}, y, np.nan)` : `y + 0./(abs(y) < ${grenze})`);
        huelle = y => `${h('ohne_pol')}(${y})`;
      }
      if (bild.komplex && !py) {
        absatz('Ausserhalb des Definitionsbereichs nichts zeichnen (NaN statt komplex)');
        einZeiler(h('nur_reell'), 'real(y) + 0./(imag(y) == 0)');
        const innen = huelle;
        huelle = y => innen(`${h('nur_reell')}(${y})`);
      }
      const still = py ? '' : ", 'HandleVisibility', 'off'";
      absatz('Kurven');
      setze(x, reihe(von, bis, 2001));
      if (!py) zeile('figure; hold on; grid on');
      for (const fn of s.funk) {
        const y = huelle(`${fnamen[fn.n]}(${x})`), name = text(`${fn.n}(${fn.v})`);
        zeile(py ? `plt.plot(${x}, ${y}, label=${name})` : `plot(${x}, ${y}, 'LineWidth', 1.5, 'DisplayName', ${name})`);
      }
      const fuelle = (titel, a, b, oben, unten) => {
        const xf = h(`${achse}f`);
        absatz(titel);
        setze(xf, reihe(a, b, 501));
        zeile(py ? `plt.fill_between(${xf}, ${oben(xf)}, ${unten ? unten(xf) : 0}, alpha=0.2)`
          : `fill([${xf}, fliplr(${xf})], [${oben(xf)}, ${unten ? `fliplr(${unten(xf)})` : `0*${xf}`}], 'c', 'FaceAlpha', 0.2, 'EdgeColor', 'none'${still})`);
      };
      s.fl.forEach(([n, u, o], i) => {
        const [a, b] = [f(u), f(o)], fn = fnamen[n];
        fuelle(`Fläche von ${n}`, a, b, q => `${fn}(${q})`);
        zeig('Integral', py ? `quad(${fn}, ${a}, ${b})[0]` : `integral(${fn}, ${a}, ${b})`);
        if (bild.unterAchse[i]) zeig('Fläche', `abs(${integral(q => `abs(${fn}(${q}))`, a, b)})`);
      });
      for (const [n, m, u, o] of s.zw) {
        const [a, b] = [f(u), f(o)];
        fuelle(`Fläche zwischen ${n} und ${m}`, a, b, q => `${fnamen[n]}(${q})`, q => `${fnamen[m]}(${q})`);
        zeig('Fläche', `abs(${integral(q => `abs(${fnamen[n]}(${q}) - ${fnamen[m]}(${q}))`, a, b)})`);
      }
      s.tg.forEach(([n, stelle], i) => {
        // Steht die Stelle schon als Schieber da (x0), braucht sie keinen zweiten Namen
        const fertig = ['name', 'zahl'].includes(stelle.b[0]), a = fertig ? f(stelle) : h(`${achse}t${i || ''}`);
        const [m, dx] = [h(`m${i || ''}`), h('dx')], fn = fnamen[n], [links, rechts] = bild.steigung.seiten[i];
        absatz(`Tangente an ${n}, Steigung als Differenzenquotient`);
        if (!fertig) setze(a, f(stelle));
        if (!i) setze(dx, bild.steigung.dx);
        setze(m, `(${fn}(${a}${rechts ? ` + ${dx}` : ''}) - ${fn}(${a}${links ? ` - ${dx}` : ''}))/${links && rechts ? `(2*${dx})` : dx}`);
        zeig('Steigung', m);
        const gerade = `${fn}(${a}) + ${m}*(${x} - ${a})`;
        zeile(py ? `plt.plot(${x}, ${gerade}, "k--", label="Tangente")` : `plot(${x}, ${gerade}, 'k--', 'DisplayName', 'Tangente')`);
        zeile(py ? `plt.plot(${a}, ${fn}(${a}), "ko")` : `plot(${a}, ${fn}(${a}), 'ko'${still})`);
      });
      const [u, o] = bild.y.map(rund);
      if (s.li.length || s.p.length) absatz([s.li.length && 'Gestrichelte Linien', s.p.length && 'Punkte'].filter(Boolean).join(' und '));
      for (const [art, w] of s.li) {
        const c = f(w), quer = art === 'y';
        if (py) zeile(`plt.${quer ? 'axhline' : 'axvline'}(${c}, color="k", linestyle="--", linewidth=1)`);
        else zeile(`plot(${quer ? `[${von}, ${bis}], [${c}, ${c}]` : `[${c}, ${c}], [${u}, ${o}]`}, 'k--'${still})`);
      }
      for (const [px, pyy] of s.p) zeile(py ? `plt.plot(${f(px)}, ${f(pyy)}, "ko")` : `plot(${f(px)}, ${f(pyy)}, 'ko'${still})`);
      absatz('Achsen und Beschriftung');
      const [ax, ay] = s.achsen || [achse, 'y'];
      if (py) {
        if (bild.titel) zeile(`plt.title(${text(bild.titel)})`);
        zeile(`plt.xlabel(${achsname(ax)})`, `plt.ylabel(${achsname(ay || 'y')})`);
        if (s.gleich) zeile('plt.gca().set_aspect("equal")');
        zeile(`plt.xlim(${von}, ${bis})`, `plt.ylim(${u}, ${o})`, 'plt.grid(True)', 'plt.legend()', 'plt.show()');
      } else {
        if (bild.titel) zeile(`title(${text(bild.titel)})`);
        zeile(`xlabel(${achsname(ax)}); ylabel(${achsname(ay || 'y')})`);
        if (s.gleich) zeile('axis equal');
        zeile(`xlim([${von}, ${bis}]); ylim([${u}, ${o}])`, "legend('show')");
      }
    }

    function zeichne3d() {
      const [X, Y] = [h('X'), h('Y')], [ax, ay, az] = [0, 1, 2].map(i => achsname(s.achsen?.[i] || 'xyz'[i]));
      const gitter = (a, b, r1, r2) => zeile(py ? `${a}, ${b} = np.meshgrid(${r1}, ${r2})` : `[${a}, ${b}] = meshgrid(${r1}, ${r2});`);
      let flaeche;
      if (s.z) {
        const Z = h('Z'), [y0, y1] = (s.ber.y || s.ber.x).map(k => f(k));
        absatz('Gitter');
        gitter(X, Y, reihe(von, bis, 100), reihe(y0, y1, 100));
        setze(Z, `${hilf.z}(${X}, ${Y})`);
        if (s.ber.z) {
          const [u, o] = s.ber.z.map(k => f(k));
          if (py) setze(Z, `np.where((${Z} >= ${u}) & (${Z} <= ${o}), ${Z}, np.nan)`);
          else zeile(`${Z}(${Z} < ${u} | ${Z} > ${o}) = NaN;`);
        }
        flaeche = [X, Y, Z];
      } else {
        const fn = fnamen[s.dreh], W = h('W'), [mal, c] = py ? ['*', 'np.'] : ['.*', ''];
        absatz(`Drehkörper: ${s.dreh} dreht sich um die x-Achse`);
        gitter(X, W, reihe(von, bis, 100), reihe('0', `2*${S.konst.pi}`, 100));
        flaeche = [X, `${fn}(${X})${mal}${c}cos(${W})`, `${fn}(${X})${mal}${c}sin(${W})`];
        zeig('Volumen', `${S.konst.pi}*${integral(q => `${fn}(${q})${py ? '**' : '.^'}2`, von, bis)}`);
      }
      absatz('Bild');
      // Gleicher Blick wie auf der Seite; die Programme zählen den Winkel von einer anderen Achse aus
      const [dreh, kipp] = bild.blick || [-40, 30], winkel = w => ((w + 180) % 360 + 360) % 360 - 180;
      if (py) {
        const b = h('ax');
        zeile(`${b} = plt.figure().add_subplot(projection="3d")`, `${b}.plot_surface(${flaeche.join(', ')}, cmap="viridis")`,
          `${b}.set_xlabel(${ax})`, `${b}.set_ylabel(${ay})`, `${b}.set_zlabel(${az})`);
        if (s.dreh) zeile(`${b}.set_aspect("equal")`);
        zeile(`${b}.view_init(${kipp}, ${winkel(-90 - dreh)})`);
        if (bild.titel) zeile(`plt.title(${text(bild.titel)})`);
        zeile('plt.show()');
      } else {
        zeile('figure', `surf(${flaeche.join(', ')}, 'EdgeColor', 'none')`, `xlabel(${ax}); ylabel(${ay}); zlabel(${az})`);
        if (s.dreh) zeile('axis equal');
        zeile(`view(${winkel(-dreh)}, ${kipp})`);
        if (bild.titel) zeile(`title(${text(bild.titel)})`);
      }
    }
  }

  // ---------- Kasten mit Code, für die Graphen und für die Codeblöcke der Notizen (bau.mjs) ----------
  const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
  const zeichen = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  /** Code mit Knopf «Kopieren»; sprache ist python oder matlab, hinweis steht links vom Knopf. Kommentare sind blasser. */
  function kasten(text, sprache, hinweis) {
    const { name, k } = SPRACHEN[sprache];
    // Ein Kommentar beginnt die Zeile oder steht mit Abstand hinter dem Code, nicht in einem Text in Anführungszeichen
    const zeilen = text.trimEnd().split('\n').map(z => {
      const ab = [...z.matchAll(new RegExp(`(^|\\s)${k}`, 'g'))].map(m => m.index + m[1].length)
        .find(i => (z.slice(0, i).match(/["']/g) || []).length % 2 === 0) ?? z.length;
      return esc(z.slice(0, ab)) + (ab < z.length ? `<span class="kommentar">${esc(z.slice(ab))}</span>` : '');
    });
    return `<div class="code"><div class="code-kopf"><span>${esc(hinweis || name)}</span><button type="button" class="knopf zweit klein" data-kopieren>${zeichen('copy')}<span>Kopieren</span></button></div>`
      + `<pre tabindex="0" role="region" aria-label="Code in ${name}"><code>${zeilen.join('\n')}</code></pre></div>`;
  }

  /** Umschalten zwischen dem Graphen und seinem Code; stand() gibt { v, bild } mit den Werten der Schieber */
  function anbauen(fig, s, stand) {
    const wahl = document.createElement('div'), platz = document.createElement('div');
    wahl.className = 'graph-wahl';
    for (const [name, wert] of Object.entries({ role: 'group', 'aria-label': 'Darstellung', 'data-gleiten': '' })) wahl.setAttribute(name, wert);
    wahl.innerHTML = [['graph', 'Graph'], ...Object.entries(SPRACHEN).map(([id, q]) => [id, q.name])]
      .map(([id, name]) => `<button type="button" data-als="${id}" aria-pressed="${id === 'graph'}">${name}</button>`).join('');
    platz.className = 'graph-code';
    platz.hidden = true;
    const kopf = fig.querySelector('figcaption');
    if (kopf) kopf.after(wahl); else fig.prepend(wahl);
    wahl.after(platz);
    wahl.addEventListener('click', e => {
      const als = e.target.closest('[data-als]')?.dataset.als;
      if (!als) return;
      for (const b of wahl.children) b.setAttribute('aria-pressed', String(b.dataset.als === als));
      platz.hidden = als === 'graph';
      fig.toggleAttribute('data-code', als !== 'graph');
      if (als === 'graph') { platz.textContent = ''; return; }
      const { v, bild } = stand();
      platz.innerHTML = kasten(code(s, v, als, bild), als, s.par.length ? 'Mit deinen Werten' : 'Einfügen und ausführen');
    });
  }

  async function kopieren(quelle) {
    try {
      await navigator.clipboard.writeText(quelle.textContent);
      return true;
    } catch { /* kein Zugriff auf die Zwischenablage: Code markieren, dann geht es auch von Hand */ }
    const r = document.createRange(), auswahl = getSelection();
    r.selectNodeContents(quelle);
    auswahl.removeAllRanges();
    auswahl.addRange(r);
    return document.execCommand('copy');
  }
  if (wurzel.document) document.addEventListener('click', async e => {
    const knopf = e.target.closest?.('[data-kopieren]');
    if (!knopf) return;
    const da = await kopieren(knopf.closest('.code').querySelector('code'));
    const zeige = (icon, wort) => { knopf.innerHTML = `${zeichen(icon)}<span>${wort}</span>`; };
    zeige(da ? 'check' : 'copy', da ? 'Kopiert' : 'Markiert');
    wurzel.ViaBewegung?.ansage(da ? 'Code kopiert' : 'Code markiert');
    clearTimeout(knopf.zurueck);
    knopf.zurueck = setTimeout(() => zeige('copy', 'Kopieren'), 2000);
  });

  const api = { code, kasten, anbauen, SPRACHEN };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaGraphCode = api;
})(typeof window !== 'undefined' ? window : globalThis);
