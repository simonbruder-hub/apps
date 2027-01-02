/*
 * Graphen zum Einstellen (Lernportal): Funktionen mit Schiebern wie bei GeoGebra, in 2D (SVG) und 3D (Canvas).
 * Die Kapitelseite schreibt sie als Codeblock ```graph oder ```graph3d (Aufbau in README.md, «Graphen»); der Bau prüft
 * jeden Block mit derselben Datei (module.exports) und setzt ihn als <figure class="graph" data-spec="…">.
 * Kein eval und kein new Function (Content Security Policy): Formeln liest ein eigener kleiner Parser.
 */
(function (wurzel) {
  'use strict';

  // ---------- Formeln lesen ----------
  const FUNK = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    exp: Math.exp, ln: Math.log, lg: Math.log10, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sign: Math.sign,
  };
  const KONST = { pi: Math.PI, e: Math.E };

  function tokens(text) {
    const aus = [];
    const re = /\s*(?:(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z_0-9]*)|(\*\*|[-+*/^(),]))/y;
    let i = 0;
    while (i < text.length) {
      if (/^\s*$/.test(text.slice(i))) break;
      re.lastIndex = i;
      const m = re.exec(text);
      if (!m) throw new Error(`Zeichen nicht erlaubt: «${text.slice(i).trim().slice(0, 12)}»`);
      aus.push(m[1] !== undefined ? { z: +m[1], text: m[1] } : m[2] !== undefined ? { n: m[2] } : { o: m[3] === '**' ? '^' : m[3] });
      i = re.lastIndex;
    }
    return aus;
  }

  /** Jeder Teil einer Formel rechnet und kennt seinen Aufbau (b): Daraus schreibt graph_code.js Python und MATLAB */
  const teil = (f, ...b) => Object.assign(f, { b });
  /** Formel in einen Baum aus Funktionen übersetzen; namen sind erlaubte Variablen, eigene Funktionen (f, g) */
  function lies(text, namen, eigene = {}) {
    const t = tokens(text);
    let p = 0;
    const sieh = () => t[p];
    const nimm = o => { if (t[p] && t[p].o === o) { p++; return true; } return false; };
    const muss = o => { if (!nimm(o)) throw new Error(`«${o}» fehlt in ${text}`); };
    function summe() {
      let a = produkt();
      for (;;) {
        if (nimm('+')) { const l = a, r = produkt(); a = teil(v => l(v) + r(v), '+', l, r); }
        else if (nimm('-')) { const l = a, r = produkt(); a = teil(v => l(v) - r(v), '-', l, r); }
        else return a;
      }
    }
    function produkt() {
      let a = vorzeichen();
      for (;;) {
        if (nimm('*')) { const l = a, r = vorzeichen(); a = teil(v => l(v) * r(v), '*', l, r); }
        else if (nimm('/')) { const l = a, r = vorzeichen(); a = teil(v => l(v) / r(v), '/', l, r); }
        else return a;
      }
    }
    function vorzeichen() {
      if (nimm('-')) { const a = vorzeichen(); return teil(v => -a(v), 'neg', a); }
      if (nimm('+')) return vorzeichen();
      return potenz();
    }
    function potenz() {
      const b = atom();
      if (nimm('^')) { const e = vorzeichen(); return teil(v => Math.pow(b(v), e(v)), '^', b, e); }
      return b;
    }
    function atom() {
      const k = sieh();
      if (!k) throw new Error(`Formel endet zu früh: ${text}`);
      p++;
      if (k.z !== undefined) return teil(() => k.z, 'zahl', k.text);
      if (k.o === '(') { const a = summe(); muss(')'); return a; }
      if (k.n !== undefined) {
        if (sieh() && sieh().o === '(') {
          p++;
          const args = [summe()];
          while (nimm(',')) args.push(summe());
          muss(')');
          if (FUNK[k.n]) { const f = FUNK[k.n], a = args[0]; return teil(v => f(a(v)), 'fkt', k.n, a); }
          if (eigene[k.n]) { const f = eigene[k.n], a = args[0]; return teil(v => f(a(v), v), 'eigen', k.n, a); }
          throw new Error(`Funktion ${k.n} gibt es nicht`);
        }
        if (namen.includes(k.n)) return teil(v => v[k.n], 'name', k.n);
        if (k.n in KONST) { const c = KONST[k.n]; return teil(() => c, 'konst', k.n); }
        throw new Error(`Unbekannter Name ${k.n} in ${text}`);
      }
      throw new Error(`Unerwartet «${k.o}» in ${text}`);
    }
    const baum = summe();
    if (p < t.length) throw new Error(`Rest nicht gelesen in ${text}`);
    return baum;
  }

  // ---------- Beschreibung lesen ----------
  // Zeilen: «titel: …», «text: …», «f(x) = …», «z = …» (3D), «dreh: f» (Drehkörper um die x-Achse),
  // «a = 1 [-3, 3]» oder «a = 1 [-3, 3, 0.1]» (Schieber), «x = [-6, 6]», «y = [-4, 4]», «z = [..]» (Bereiche),
  // «achsen: t, u» (Namen der Achsen), «punkt: x0, f(x0)», «tangente: f, x0», «flaeche: f, u, o», «zwischen: f, g, u, o»,
  // «asymptote: y = 1», «blick: 125, 30» (3D: Startwerte für Drehen und Kippen in Grad), «massstab: gleich» (eine Einheit ist
  // auf beiden Achsen gleich lang, für Kreise, Winkel und Steigungen). Bereiche dürfen Schieber enthalten.
  function spec(text, art) {
    const s = { art, titel: '', text: '', funk: [], par: [], ber: {}, punkte: [], tangenten: [], flaechen: [], zwischen: [], linien: [] };
    const roh_ber = {};
    for (const roh of text.split('\n')) {
      const z = roh.trim();
      if (!z || z.startsWith('#')) continue;
      let m;
      if ((m = z.match(/^(titel|text):\s*(.+)$/))) s[m[1]] = m[2];
      else if (/^massstab:\s*gleich$/.test(z) && art === '2d') s.gleich = true;
      else if ((m = z.match(/^achsen:\s*(.+)$/))) s.achsen = m[1].split(',').map(x => x.trim());
      else if ((m = z.match(/^blick:\s*([^,]+),\s*(.+)$/)) && art === '3d') s.blick = [zahl(m[1]), zahl(m[2])];
      else if ((m = z.match(/^([xyz])\s*=\s*\[\s*([^,\]]+),\s*([^\]]+)\]$/))) roh_ber[m[1]] = [m[2], m[3]];
      else if ((m = z.match(/^([A-Za-z][A-Za-z_0-9]*)\s*=\s*([^[]+?)\s*\[\s*([^,\]]+),\s*([^,\]]+)(?:,\s*([^\]]+))?\]$/)) && !['x', 'y', 'z', 't'].includes(m[1])) {
        const lo = zahl(m[3]), hi = zahl(m[4]);
        s.par.push({ n: m[1], w: zahl(m[2]), lo, hi, schritt: m[5] ? zahl(m[5]) : schrittVon(lo, hi) });
      } else if ((m = z.match(/^([a-z][A-Za-z_0-9]*'?)\((x|t)\)\s*=\s*(.+)$/))) s.funk.push({ n: m[1], v: m[2], f: m[3] });
      else if ((m = z.match(/^z\s*=\s*(.+)$/)) && art === '3d') s.flaeche3 = m[1];
      else if ((m = z.match(/^(punkt|tangente|flaeche|zwischen|dreh|asymptote):\s*(.+)$/))) {
        const teile = m[2].split(',').map(x => x.trim());
        if (m[1] === 'punkt') s.punkte.push(teile);
        else if (m[1] === 'tangente') s.tangenten.push(teile);
        else if (m[1] === 'flaeche') s.flaechen.push(teile);
        else if (m[1] === 'zwischen') s.zwischen.push(teile);
        else if (m[1] === 'dreh') s.dreh = teile[0];
        else s.linien.push(m[2]);
      } else throw new Error(`Zeile nicht verstanden: «${z}»`);
    }
    if (!roh_ber.x) roh_ber.x = ['-6', '6'];
    if (art === '2d' && !s.funk.length) throw new Error('Keine Funktion (Zeile «f(x) = …»)');
    if (art === '3d' && !s.flaeche3 && !s.dreh) throw new Error('3D braucht «z = …» oder «dreh: f»');
    s.namen = ['x', 't', 'y', ...s.par.map(q => q.n)];
    s.f = {};
    for (const fn of s.funk) {
      const baum = lies(fn.f.replace(new RegExp(`\\b${fn.v}\\b`, 'g'), 'x'), s.namen, s.f);
      s.f[fn.n] = teil((x, v) => baum({ ...v, x }), 'fkt von x', baum);
    }
    const aus = t => lies(t, s.namen, s.f);
    for (const [achse, [von, bis]] of Object.entries(roh_ber)) s.ber[achse] = [aus(von), aus(bis)];
    s.p = s.punkte.map(([a, b]) => [aus(a), aus(b)]);
    s.tg = s.tangenten.map(([f, x0]) => { pruefeFunk(s, f); return [f, aus(x0)]; });
    s.fl = s.flaechen.map(([f, u, o]) => { pruefeFunk(s, f); return [f, aus(u), aus(o)]; });
    s.zw = s.zwischen.map(([f, g, u, o]) => { pruefeFunk(s, f); pruefeFunk(s, g); return [f, g, aus(u), aus(o)]; });
    s.li = s.linien.map(l => {
      const m = l.match(/^([xy])\s*=\s*(.+)$/);
      if (!m) throw new Error(`asymptote: «x = …» oder «y = …», nicht ${l}`);
      return [m[1], aus(m[2])];
    });
    if (s.flaeche3) s.z = aus(s.flaeche3);
    if (s.dreh) pruefeFunk(s, s.dreh);
    return s;
  }
  function pruefeFunk(s, f) { if (!s.f[f]) throw new Error(`Funktion ${f} fehlt`); }
  function zahl(t) {
    const w = lies(t, [])({});
    if (!Number.isFinite(w)) throw new Error(`Keine Zahl: ${t}`);
    return w;
  }
  function schrittVon(lo, hi) {
    const r = (hi - lo) / 100;
    const p = Math.pow(10, Math.floor(Math.log10(r)));
    return [1, 2, 5, 10].map(k => k * p).find(k => k >= r);
  }
  const werte = s => Object.fromEntries(s.par.map(q => [q.n, q.w]));
  /** Grenzen einer Achse mit den Werten der Schieber */
  function bereich(s, achse, v) {
    const [a, b] = s.ber[achse].map(f => f(v));
    if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) throw new Error(`Bereich ${achse} stimmt nicht: von ${a} bis ${b}`);
    return [a, b];
  }

  /**
   * Grenze g eines Bilds, bis y darin Platz hat (hoch: Höhe des Bilds, für den unteren Rand negativ). Sie wächst in Stufen:
   * Wüchse sie genau mit der Kurve, stünde diese still und nur die Zahlen der Achse änderten sich.
   */
  function stufe(g, y, hoch) {
    const zu = w => (hoch > 0 ? w < y : w > y);
    if (!zu(g)) return g;
    let k = 0.25;
    while (zu(g + k * hoch)) k *= 2;
    return g + k * hoch;
  }
  /**
   * Bereich der y-Achse: «y = […]», sonst aus den Kurven am Start (fest). Er bleibt stehen, damit man sieht, was ein Schieber
   * ändert, und wächst nur, wenn sonst ein markierter Punkt, eine waagrechte Linie oder (ohne «y = […]») eine Kurve
   * aus dem Bild ginge; höchstens auf das Zehnfache, damit eine Polstelle die Kurve nicht flachdrückt.
   */
  function hoehenbereich(s, v, fest) {
    const [x0, x1] = bereich(s, 'x', v);
    let bild = s.ber.y ? bereich(s, 'y', v) : fest;
    if (!s.ber.y) {
      const ys = [];
      for (const f of s.funk) for (let i = 0; i <= 200; i++) { const y = s.f[f.n](x0 + (x1 - x0) * i / 200, v); if (Number.isFinite(y)) ys.push(y); }
      ys.sort((a, b) => a - b);
      let u = Math.min(0, ys[Math.floor(ys.length * 0.02)] ?? -1), o = Math.max(0, ys[Math.ceil(ys.length * 0.98) - 1] ?? 1);
      if (o - u < 1e-9) { u -= 1; o += 1; }
      const rand = (o - u) * 0.08, weit = fest && fest[1] - fest[0];
      bild = fest ? [stufe(fest[0], u, -weit), stufe(fest[1], o + rand / 4, weit)] : [u - rand, o + rand];
    }
    const hoch = bild[1] - bild[0];
    const dabei = [
      ...s.p.map(([px, py]) => (px(v) >= x0 && px(v) <= x1 ? py(v) : NaN)),
      ...s.tg.map(([f, a]) => (a(v) >= x0 && a(v) <= x1 ? s.f[f](a(v), v) : NaN)),
      ...s.li.map(([art, w]) => (art === 'y' ? w(v) : NaN)),
    ].filter(y => y > bild[0] - 9 * hoch && y < bild[1] + 9 * hoch);
    return [stufe(bild[0], Math.min(...dabei, bild[1]), -hoch), stufe(bild[1], Math.max(...dabei, bild[0]), hoch)];
  }

  /** Für den Bau: Beschreibung lesen und an einigen Stellen rechnen; wirft mit Klartext */
  function pruefe(text, art) {
    const s = spec(text, art);
    const v = werte(s);
    const [a, b] = bereich(s, 'x', v);
    const y = s.ber.y ? bereich(s, 'y', v)[0] : -1;
    let gut = 0;
    for (let i = 0; i <= 20; i++) {
      const x = a + (b - a) * i / 20;
      if (art === '2d') for (const f of s.funk) { if (Number.isFinite(s.f[f.n](x, v))) gut++; }
      else if (s.z) { if (Number.isFinite(s.z({ ...v, x, y }))) gut++; }
      else if (Number.isFinite(s.f[s.dreh](x, v))) gut++;
    }
    if (!gut) throw new Error('Die Funktion hat im Bereich keinen einzigen Wert');
    const start = art === '2d' && hoehenbereich(s, v);
    for (const q of s.par) for (const w of [q.lo, q.hi]) {
      const u = { ...v, [q.n]: w };
      for (const achse of Object.keys(s.ber)) bereich(s, achse, u);
      if (!start) continue;
      const [x0, x1] = bereich(s, 'x', u), [y0, y1] = hoehenbereich(s, u, start);
      const da = s.funk.some(f => Array.from({ length: 99 }, (_, i) => s.f[f.n](x0 + (x1 - x0) * (i + 1) / 100, u)).some(y => y >= y0 && y <= y1));
      if (!da) throw new Error(`Mit ${q.n} = ${w} ist keine Kurve im Bild`);
    }
    return { titel: s.titel, schieber: s.par.map(q => q.n) };
  }

  // ---------- Kurven und Geraden im Bild, ohne Bildschirm prüfbar ----------
  /** Steigung von f bei a; am Rand des Definitionsbereichs von der Seite, auf der f einen Wert hat */
  function steigung(f, a) {
    const h = 1e-5 * Math.max(1, Math.abs(a)), l = f(a - h), r = f(a + h);
    if (Number.isFinite(l) && Number.isFinite(r)) return (r - l) / (2 * h);
    return Number.isFinite(r) ? (r - f(a)) / h : (f(a) - l) / h;
  }
  /** Gerade durch (a, b) mit Steigung m, auf das Bild zugeschnitten: [[x, y], [x, y]]; null, wenn sie nicht hindurchgeht */
  function gerade(a, b, m, [x0, x1], [y0, y1]) {
    if (![a, b, m].every(Number.isFinite)) return null;
    let von = x0, bis = x1;
    if (m) {
      const u = a + (y0 - b) / m, o = a + (y1 - b) / m;
      von = Math.max(von, Math.min(u, o)); bis = Math.min(bis, Math.max(u, o));
    } else if (b < y0 || b > y1) return null;
    return von < bis ? [von, bis].map(x => [x, b + m * (x - a)]) : null;
  }
  /**
   * Kurve von a bis b als Streckenzüge [[x, y], …]. Getrennt wird nur, wo f keinen Wert hat, und an Polstellen: Dort wird der
   * Sprung immer grösser, je enger man die Stelle eingrenzt. Eine steile Kurve bleibt darum ganz, und ein Rechtecksignal
   * behält seine Flanken. Jeder Zug geht bis an die Polstelle und bis an den Rand des Definitionsbereichs; weit ausserhalb
   * des Bilds ist die Höhe gekappt.
   */
  function kurve(f, a, b, [y0, y1], n = 400) {
    const hoch = y1 - y0, zuege = [], da = Number.isFinite;
    let zug = null, xv = a, yv = NaN, xvv = a, yvv = NaN;
    const kappe = y => Math.max(y0 - 4 * hoch, Math.min(y1 + 4 * hoch, y));
    const dazu = (x, y = f(x)) => { if (!zug) zuege.push(zug = []); zug.push([x, kappe(y)]); };
    const rand = (mit, ohne) => { for (let i = 0; i < 40; i++) { const m = (mit + ohne) / 2; if (da(f(m))) mit = m; else ohne = m; } return mit; };
    const pol = (u, yu, w, yw) => {
      const anfang = Math.abs(yw - yu);
      for (let i = 0; i < 40; i++) {
        const m = (u + w) / 2, ym = f(m);
        if (!da(ym)) return [rand(u, m), rand(w, m)];
        if (Math.abs(ym - yu) > Math.abs(yw - ym)) { w = m; yw = ym; } else { u = m; yu = ym; }
        if (Math.abs(yw - yu) < anfang / 50) return null;
      }
      return Math.max(Math.abs(yu), Math.abs(yw)) > 1e3 * (Math.abs(y0) + Math.abs(y1)) ? [u, w] : null;
    };
    // Eine Spitze kann schmaler sein als der Abstand der Stellen (Resonanz): dort die höchste oder tiefste Stelle genau suchen
    const spitze = (l, m, r, oben) => {
      for (let k = 0; k < 40; k++) {
        const u = l + (r - l) / 3, w = r - (r - l) / 3;
        if (oben ? f(u) < f(w) : f(u) > f(w)) l = u; else r = w;
      }
      const x = (l + r) / 2, y = f(x);
      if (da(y)) zug.splice(zug.length - (x > m ? 0 : 1), 0, [x, kappe(y)]);
    };
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, y = f(x);
      if (zug && da(y) && (yv - yvv) * (yv - y) > 0 && Math.abs(2 * yv - yvv - y) > hoch / 200) spitze(xvv, xv, x, yv > y);
      if (da(y)) {
        if (!da(yv)) { if (i) dazu(rand(x, xv)); }
        else if (Math.abs(y - yv) > hoch / 50) {
          const s = pol(xv, yv, x, y);
          if (s) {
            for (let k = 1; k <= 30; k++) dazu(s[0] + (xv - s[0]) / 2 ** k);
            zug = null;
            for (let k = 30; k >= 1; k--) dazu(s[1] + (x - s[1]) / 2 ** k);
          }
        }
        dazu(x, y);
      } else if (da(yv)) { dazu(rand(xv, x)); zug = null; }
      xvv = xv; yvv = yv; xv = x; yv = y;
    }
    return zuege;
  }

  /**
   * Was graph_code.js über das Bild wissen muss, damit der Code dasselbe zeigt: Höhe des Bilds, Polstellen, Stellen ohne Wert
   * (numpy warnt dort, MATLAB rechnet bei Wurzel, Logarithmus und Potenz komplex weiter) und wo eine Fläche unter die Achse geht
   */
  function bildDaten(s, v, hoehe, anblick) {
    const bild = { titel: klartext(s.titel), blick: anblick, pole: false, ohneWert: false, komplex: false };
    const da = Number.isFinite, [x0, x1] = bereich(s, 'x', v);
    bild.x = [x0, x1];
    const sieh = (k, u) => {
      const kinder = k.b.slice(1).filter(c => c?.b).map(c => sieh(c, u)), w = k(u);
      if (!da(w)) bild.ohneWert = true;
      if (Number.isNaN(w) && ['fkt', '^'].includes(k.b[0]) && kinder.every(da)) bild.komplex = true;
      return w;
    };
    if (s.art === '3d') {
      const [y0, y1] = s.ber.y ? bereich(s, 'y', v) : [x0, x1];
      for (let i = 0; i < 100; i++) for (let j = 0; j < (s.z ? 100 : 1); j++) sieh(s.z || s.f[s.dreh].b[1], { ...v, x: x0 + (x1 - x0) * i / 99, y: y0 + (y1 - y0) * j / 99 });
      return bild;
    }
    bild.y = hoehe || hoehenbereich(s, v);
    for (const fn of s.funk) {
      const baum = s.f[fn.n].b[1], f = x => s.f[fn.n](x, v);
      for (let i = 0; i <= 2000; i++) sieh(baum, { ...v, x: x0 + (x1 - x0) * i / 2000 });
      const zuege = kurve(f, x0, x1, bild.y);
      if (zuege.some((z, i) => i && z[0][0] - zuege[i - 1].at(-1)[0] < (x1 - x0) * 1e-6)) bild.pole = true;
    }
    bild.unterAchse = s.fl.map(([f, u, o]) => { const r = flaeche(x => s.f[f](x, v), u(v), o(v)); return r.betrag - Math.abs(r.bilanz) > 1e-9 * r.betrag; });
    // Schritt für die Steigung; am Rand des Definitionsbereichs nur von der Seite, auf der es Werte gibt
    const dx = `1e${Math.floor(Math.log10(x1 - x0)) - 5}`;
    bild.steigung = { dx, seiten: s.tg.map(([f, a]) => [da(s.f[f](a(v) - dx, v)), da(s.f[f](a(v) + +dx, v))]) };
    return bild;
  }

  // ---------- Darstellung ----------
  const fmt = (w, schritt) => {
    if (!Number.isFinite(w)) return 'kein Wert';
    const st = Math.max(0, Math.min(4, -Math.floor(Math.log10(schritt || 1))));
    const t = w.toFixed(st);
    return (+t ? t : t.replace('-', '')).replace('-', '−');  // nie «−0.00»
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (tag, at = {}, ns) => {
    const e = ns ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
    for (const [k, w] of Object.entries(at)) e.setAttribute(k, w);
    return e;
  };
  let zaehler = 0;

  const GRIECHISCH = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ',
    rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', omega: 'ω', Delta: 'Δ', Phi: 'Φ', Omega: 'Ω',
  };
  /** Titel ohne LaTeX, für Vorleseprogramme: «Polpaar $-\sigma \pm j\omega$» als «Polpaar -σ ± jω» */
  function klartext(t) {
    return t.replace(/\$([^$]*)\$/g, (_, f) => f
      .replace(/\\(pm|cdot|times|approx|le|ge)\b/g, (_, z) => ({ pm: '±', cdot: '·', times: '×', approx: '≈', le: '≤', ge: '≥' })[z])
      .replace(/\\([A-Za-z]+)/g, (_, n) => GRIECHISCH[n] || (/^(?:mathrm|text|hat|bar|dot|vec|underline|frac|tfrac)$/.test(n) ? '' : n))
      .replace(/\\[^A-Za-z]/g, ' ').replace(/[{}]/g, '')).replace(/\s+/g, ' ').trim();
  }
  /**
   * Name in Stamm und Index geteilt: «k_E» als k mit tiefem E, dazu die üblichen Kurznamen Ri, Up, Xd und cp.
   * uh bleibt û (Scheitelwert), mu bleibt μ, TK bleibt TK.
   */
  function mitIndex(n) {
    const i = n.indexOf('_');
    if (i > 0) return [anzeige(n.slice(0, i)), n.slice(i + 1)];
    if (/^[A-Za-z][a-z]$/.test(n) && !GRIECHISCH[n] && !/^[a-z]h$/.test(n)) return [n[0], n[1]];
    return [anzeige(n), ''];
  }
  /** Name in ein Element schreiben; SVG kennt kein tiefgestellt, darum dort ein kleinerer Teil weiter unten */
  function benenne(e, name) {
    const [stamm, index] = mitIndex(name);
    e.textContent = stamm;
    if (!index) return;
    const teil = e.namespaceURI === SVGNS ? el('tspan', { dy: 4, 'font-size': '0.75em' }, true) : el('sub');
    teil.textContent = index;
    e.append(teil);
  }
  /** Name für die Anzeige: tau als τ, x0 mit tiefer Null, uh als û (Scheitelwert), f' als f mit Strich */
  function anzeige(n) {
    const m = n.match(/^([A-Za-z]+?)(\d*)('?)$/);
    if (!m) return n;
    const stamm = GRIECHISCH[m[1]] || (/^[a-z]h$/.test(m[1]) ? `${m[1][0]}\u0302`.normalize('NFC') : m[1]);
    return stamm + [...m[2]].map(z => String.fromCharCode(0x2080 + +z)).join('') + (m[3] ? '\u2032' : '');
  }

  /** Schieber unter dem Bild; gibt eine Funktion zurück, die sie auf die aktuellen Werte stellt */
  function schieber(fig, s, v, neu) {
    if (!s.par.length) return () => {};
    const box = el('div', { class: 'graph-schieber' });
    for (const q of s.par) {
      const id = `gs${++zaehler}`;
      const zeile = el('div', { class: 'graph-zeile' });
      const lab = el('label', { for: id });
      benenne(lab, q.n);
      // Der Startwert liegt immer auf dem Raster: sonst springt der Schieber beim ersten Antippen daneben
      const von = +(q.w - Math.floor((q.w - q.lo) / q.schritt + 1e-9) * q.schritt).toFixed(10);
      const r = el('input', { type: 'range', id, min: von, max: q.hi, step: q.schritt, value: q.w });
      const out = el('output', { for: id, 'aria-live': 'off' });
      out.textContent = fmt(q.w, q.schritt);
      r.addEventListener('input', () => { v[q.n] = +r.value; out.textContent = fmt(v[q.n], q.schritt); neu(); });
      zeile.append(lab, r, out);
      box.append(zeile);
    }
    const zur = el('button', { type: 'button', class: 'knopf zweit graph-zurueck' });
    zur.textContent = 'Zurücksetzen';
    const stelle = () => {
      const alle = box.querySelectorAll('input');
      s.par.forEach((q, i) => { alle[i].value = v[q.n]; alle[i].nextElementSibling.textContent = fmt(v[q.n], q.schritt); });
    };
    zur.addEventListener('click', () => { for (const q of s.par) v[q.n] = q.w; stelle(); neu(); });
    box.append(zur);
    fig.append(box);
    return stelle;
  }

  function zeichne2d(fig, s) {
    const v = werte(s);
    // Massstab 1:1 zur Breite am Bildschirm, damit Schrift und Linien überall gleich gross sind
    let B = 600, H = 400;
    const R = 32;
    const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: `graph-bild${s.gleich ? ' graph-gleich' : ''}`, role: 'img' }, true);
    const titel = el('title', {}, true);
    svg.append(titel);
    fig.append(svg);
    const beschr = el('p', { class: 'graph-werte leise', 'aria-live': 'polite' });
    schieber(fig, s, v, () => male());
    fig.append(beschr);
    let breite = 0, yFest = null;
    const feldId = `gf${++zaehler}`;
    // Breite 0: Der Graph ist weg, solange sein Code zu sehen ist
    new ResizeObserver(() => { if (svg.clientWidth && Math.abs(svg.clientWidth - breite) > 4) male(); }).observe(svg);
    function male() {
      breite = svg.clientWidth || 600;
      B = Math.max(280, breite); H = Math.round(B * (B < 500 ? 0.8 : 0.6));
      while (svg.childNodes.length > 1) svg.lastChild.remove();
      const [x0, x1] = bereich(s, 'x', v);
      const [y0, y1] = hoehenbereich(s, v, yFest);
      yFest ??= [y0, y1];
      const teilung = (a, b) => { const r = (b - a) / 8, p = Math.pow(10, Math.floor(Math.log10(r))); return [1, 2, 5, 10].map(k => k * p).find(k => k >= r); };
      const dx = teilung(x0, x1), dy = teilung(y0, y1);
      // Links so viel Rand, dass die Zahlen der y-Achse samt Minus ganz im Bild stehen
      const zahlBreite = 9 * Math.max(fmt(Math.ceil(y0 / dy) * dy, dy).length, fmt(Math.floor(y1 / dy) * dy, dy).length);
      const xAchse = Math.min(Math.max(0, x0), x1);
      let L = R;
      while (L < B / 3 && L + (xAchse - x0) / (x1 - x0) * (B - L - R) < zahlBreite + 8) L += 2;
      if (s.gleich) H = Math.round(2 * R + (y1 - y0) * (B - L - R) / (x1 - x0));
      svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
      const X = x => L + (x - x0) / (x1 - x0) * (B - L - R);
      const Y = y => H - R - (y - y0) / (y1 - y0) * (H - 2 * R);
      const defs = el('defs', {}, true), feld = el('clipPath', { id: feldId }, true);
      feld.append(el('rect', { x: L - R / 2, y: R / 2, width: B - L, height: H - R }, true));
      defs.append(feld); svg.append(defs);
      const imFeld = `url(#${feldId})`;
      const g = (at) => { const e = el('g', at, true); svg.append(e); return e; };
      // Gitter und Achsen
      const gitter = g({ class: 'graph-gitter' });
      const marken = g({ class: 'graph-marken' });
      for (let x = Math.ceil(x0 / dx) * dx; x <= x1 + 1e-9; x += dx) {
        gitter.append(el('line', { x1: X(x), x2: X(x), y1: R / 2, y2: H - R / 2 }, true));
        if (Math.abs(x) > dx / 2) { const t = el('text', { x: X(x), y: Math.min(H - 6, Math.max(14, Y(0) + 16)), 'text-anchor': 'middle' }, true); t.textContent = fmt(x, dx); marken.append(t); }
      }
      for (let y = Math.ceil(y0 / dy) * dy; y <= y1 + 1e-9; y += dy) {
        gitter.append(el('line', { x1: L - R / 2, x2: B - R / 2, y1: Y(y), y2: Y(y) }, true));
        if (Math.abs(y) > dy / 2) { const t = el('text', { x: X(xAchse) - 6, y: Y(y) + 5, 'text-anchor': 'end' }, true); t.textContent = fmt(y, dy); marken.append(t); }
      }
      const achsen = g({ class: 'graph-achsen' });
      if (y0 <= 0 && y1 >= 0) achsen.append(el('line', { x1: L - R / 2, x2: B - R / 2, y1: Y(0), y2: Y(0) }, true));
      if (x0 <= 0 && x1 >= 0) achsen.append(el('line', { x1: X(0), x2: X(0), y1: R / 2, y2: H - R / 2 }, true));
      const belegt = [];  // Felder der Achsnamen: links, rechts, oben, unten
      if (s.achsen) {
        // Liegt die Achse unter dem Bild, steht der Name über den Zahlen am unteren Rand
        const nx = Math.max(16, Math.min(H - 26, Y(0) - 8)), ny = Math.min(B - 6, Math.max(6, X(0) + 8));
        const tx = el('text', { x: B - 6, y: nx, 'text-anchor': 'end', class: 'graph-achsname' }, true);
        benenne(tx, s.achsen[0]);
        const ty = el('text', { x: ny, y: 18, class: 'graph-achsname' }, true);
        benenne(ty, s.achsen[1] || '');
        achsen.append(tx, ty);
        belegt.push([B - 6 - 9 * s.achsen[0].length, B, nx - 14, nx + 4], [ny, ny + 9 * (s.achsen[1] || '').length, 4, 22]);
      }
      // Das Feld reicht auf jeder Seite einen halben Rand über den Bereich hinaus
      const feldY = [y0, y1].map((y, i) => y + (i ? 1 : -1) * (R / 2) * (y1 - y0) / (H - 2 * R));
      const punkte = z => z.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L');
      const pfad = f => kurve(f, x0, x1, [y0, y1], Math.max(400, Math.round(B))).map(z => `M${punkte(z)}`).join('');
      // Flächen
      for (const [f, u, o] of s.fl) {
        const a = u(v), b = o(v);
        const lo = Math.max(x0, Math.min(a, b)), hi = Math.min(x1, Math.max(a, b));
        if (hi > lo) {
          const d = kurve(x => s.f[f](x, v), lo, hi, [y0, y1], 200).map(z => `M${punkte([[z[0][0], 0], ...z, [z.at(-1)[0], 0]])}Z`).join('');
          svg.insertBefore(el('path', { d, class: 'graph-flaeche', 'clip-path': imFeld }, true), achsen);
        }
      }
      for (const [f, h, u, o] of s.zw) {
        const a = Math.max(x0, Math.min(u(v), o(v))), b = Math.min(x1, Math.max(u(v), o(v)));
        if (b > a) {
          const seite = fn => kurve(x => s.f[fn](x, v), a, b, [y0, y1], 200).flat();
          svg.insertBefore(el('path', { d: `M${punkte([...seite(f), ...seite(h).reverse()])}Z`, class: 'graph-flaeche', 'clip-path': imFeld }, true), achsen);
        }
      }
      // Asymptoten und Linien
      for (const [art, w] of s.li) {
        const c = w(v);
        if (!Number.isFinite(c)) continue;
        const lage = art === 'y' ? { x1: L - R / 2, x2: B - R / 2, y1: Y(c), y2: Y(c) } : { x1: X(c), x2: X(c), y1: R / 2, y2: H - R / 2 };
        // Zuerst ein Streifen in der Farbe des Grunds: So bleibt die Linie auch gestrichelt, wenn sie auf einer Achse liegt
        for (const k of ['graph-grund', 'graph-asymptote']) svg.append(el('line', { ...lage, class: k, 'clip-path': imFeld }, true));
      }
      svg.append(marken);  // die Zahlen der Achsen über den Linien, sonst verdeckt eine Linie bei x = 2 genau die 2
      // Funktionen. Der Name steht rechts neben der Kurve; ist sie dort nicht im Bild oder steht schon etwas da,
      // sucht er sich die nächste freie Stelle: nicht auf den Zahlen der Achsen, einem anderen Namen oder einer Kurve.
      const namen = [], hoehe = (f, x) => Y(s.f[f.n](x, v));
      const frei = ([a, b]) => a > 8 && a < B - 8 && b > 14 && b < H - 6 && !(b > Y(0) - 2 && b < Y(0) + 24) && !(a > X(0) - 28 && a < X(0) + 8) && belegt.every(([l, r, o, u]) => !(a > l - 8 && a < r + 8 && b > o && b < u + 14)) && namen.every(([c, d]) => Math.hypot(a - c, b - d) > 20);
      const klar = ([a, b]) => { const x = x0 + (a - X(x0)) / (X(x1) - X(x0)) * (x1 - x0); return s.funk.every(f => !(Math.abs(hoehe(f, x) - (b - 5)) < 11)); };
      s.funk.forEach((fn, i) => {
        svg.append(el('path', { d: pfad(x => s.f[fn.n](x, v)), class: `graph-kurve k${i % 4}`, 'clip-path': imFeld }, true));
        const p0 = 0.88 - 0.12 * i, d = (x1 - x0) / 400;
        const ort = p => {
          const x = x0 + (x1 - x0) * p, y = s.f[fn.n](x, v);
          if (!(p > 0.03 && p < 0.97 && y > y0 && y < y1)) return null;
          // 15 px senkrecht zur Kurve, damit der Name auch neben einer steilen Kurve steht
          const dx = X(x + d) - X(x - d), dy = hoehe(fn, x + d) - hoehe(fn, x - d), l = Math.hypot(dx, dy);
          return Number.isFinite(l) ? [X(x) + 15 * dy / l, Y(y) - 15 * dx / l + 5] : [X(x), Y(y) - 10];
        };
        const stellen = [p0, ...Array.from({ length: 48 }, (_, k) => p0 + (k % 2 ? 1 : -1) * 0.02 * (1 + (k >> 1)))].map(ort).filter(Boolean);
        const wo = stellen.find(q => frei(q) && klar(q)) || stellen.find(frei) || ort(p0);
        if (wo) {
          namen.push(wo);
          const t = el('text', { x: wo[0].toFixed(1), y: wo[1].toFixed(1), class: `graph-name k${i % 4}`, 'text-anchor': 'middle' }, true);
          benenne(t, fn.n); svg.append(t);
        }
      });
      // Tangenten und Punkte; ein Punkt neben dem Bild fällt weg, statt halb am Rand zu kleben
      const setzePunkt = (a, b) => {
        const [px, py] = [X(a), Y(b)];
        if (px >= L - R / 2 && px <= B - R / 2 && py >= R / 2 && py <= H - R / 2) svg.append(el('circle', { cx: px, cy: py, r: 5, class: 'graph-punkt' }, true));
      };
      for (const [f, xs] of s.tg) {
        const a = xs(v), fa = s.f[f](a, v), g = gerade(a, fa, steigung(x => s.f[f](x, v), a), [x0, x1], feldY);
        if (g) svg.append(el('path', { d: `M${punkte(g)}`, class: 'graph-tangente', 'clip-path': imFeld }, true));
        setzePunkt(a, fa);
      }
      for (const [px, py] of s.p) setzePunkt(px(v), py(v));
      const stand = s.par.map(q => `${anzeige(q.n)} = ${fmt(v[q.n], q.schritt)}`).join(', ');
      titel.textContent = `${klartext(s.titel) || 'Graph'}: ${s.funk.map(f => `${anzeige(f.n)}(${f.v}) = ${f.f}`).join('; ')}${stand ? `, mit ${stand}` : ''}`;
      const extra = [];
      for (const [f, u, o] of s.fl) {
        const r = flaeche(x => s.f[f](x, v), u(v), o(v));
        extra.push(`Fläche von ${anzeige(f)} zwischen ${fmt(u(v), 0.01)} und ${fmt(o(v), 0.01)}: ${fmt(r.betrag, 0.001)}, Bilanz (Integral) ${fmt(r.bilanz, 0.001)}`);
      }
      for (const [f, h, u, o] of s.zw) extra.push(`Fläche zwischen ${anzeige(f)} und ${anzeige(h)}: ${fmt(flaeche(x => s.f[f](x, v) - s.f[h](x, v), u(v), o(v)).betrag, 0.001)}`);
      for (const [f, xs] of s.tg) {
        const a = xs(v);
        extra.push(`Steigung von ${anzeige(f)} bei ${fmt(a, 0.01)}: ${fmt(steigung(x => s.f[f](x, v), a), 0.001)}`);
      }
      beschr.textContent = extra.join(' · ');
      beschr.hidden = !extra.length;
    }
    male();
    return () => ({ v, bild: bildDaten(s, v, hoehenbereich(s, v, yFest)) });
  }

  /** Fläche zwischen Kurve und Achse (immer positiv, Grenzen in beliebiger Reihenfolge) und Bilanz (mit Vorzeichen) */
  function flaeche(f, a, b, n = 2000) {
    if (a === b) return { betrag: 0, bilanz: 0 };
    const lo = Math.min(a, b), h = Math.abs(b - a) / n;
    let betrag = 0, bilanz = 0;
    for (let i = 0; i < n; i++) {
      const x = lo + i * h, t = (f(x) + 4 * f(x + h / 2) + f(x + h)) * h / 6;
      betrag += Math.abs(t);
      bilanz += t;
    }
    return { betrag, bilanz: a < b ? bilanz : -bilanz };
  }

  /**
   * Blick schräg von oben, ohne Perspektive: dreh um die z-Achse, kipp 0 von der Seite und 90 Grad genau von oben.
   * Gibt für einen Punkt [rechts, hoch, tiefe] zurück; grössere Tiefe heisst weiter weg.
   */
  function blick(dreh, kipp) {
    const cd = Math.cos(dreh), sd = Math.sin(dreh), ck = Math.cos(kipp), sk = Math.sin(kipp);
    return (x, y, z) => {
      const hinten = x * sd + y * cd;
      return [x * cd - y * sd, z * ck + hinten * sk, hinten * ck - z * sk];
    };
  }

  /** Vieleck im Raum auf die Höhen zwischen unten und oben zuschneiden (Ecken der Reihe nach, neue Ecken auf den Kanten) */
  function zwischenHoehen(ecken, unten, oben) {
    for (const [grenze, r] of [[unten, 1], [oben, -1]]) {
      const neu = [];
      ecken.forEach((p, i) => {
        const q = ecken[(i + 1) % ecken.length], a = (p[2] - grenze) * r, b = (q[2] - grenze) * r;
        if (a >= 0) neu.push(p);
        if (a * b < 0) neu.push(p.map((w, k) => (k === 2 ? grenze : w + (q[k] - w) * a / (a - b))));
      });
      ecken = neu;
    }
    return ecken;
  }

  // Die Farben des Canvas kommen nicht von selbst nach: beim Wechsel hell oder dunkel neu zeichnen
  const canvasBilder = new Set();
  let themaBeobachtet = false;
  function themaBeobachten() {
    if (themaBeobachtet) return;
    themaBeobachtet = true;
    const neu = () => { for (const b of canvasBilder) { if (b.leinwand.isConnected) b.male(); else canvasBilder.delete(b); } };
    new MutationObserver(neu).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', neu);
  }

  function zeichne3d(fig, s) {
    const v = werte(s);
    const leinwand = el('canvas', { class: 'graph-bild graph-3d', role: 'img', tabindex: '0' });
    fig.append(leinwand);
    const farbe = (n) => { const p = el('span', { style: `color:var(${n})`, hidden: '' }); fig.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
    const [dreh0, kipp0] = s.blick || [-40, 30];
    const extra = { par: [
      { n: 'drehen', w: dreh0, lo: -180, hi: 180, schritt: 5 },
      { n: 'kippen', w: kipp0, lo: -10, hi: 90, schritt: 5 },
    ] };
    const sv = { drehen: dreh0, kippen: kipp0 };
    let wuerfel = null;
    schieber(fig, s, v, () => male());
    const volumen = el('p', { class: 'graph-werte leise', 'aria-live': 'polite' });
    if (s.dreh) fig.append(volumen);
    const box = el('div', { class: 'graph-blick' });
    fig.append(box);
    const stelleBlick = schieber(box, extra, sv, () => male());
    box.querySelector('.graph-zurueck').textContent = 'Blick zurücksetzen';
    /** Blick ändern (Grad), die Schieber gehen mit */
    const schaue = (d, k) => {
      sv.drehen = Math.round(((d + 180) % 360 + 360) % 360 - 180);
      sv.kippen = Math.round(Math.max(-10, Math.min(90, k)));
      stelleBlick(); male();
    };
    // Ziehen mit Maus oder Finger dreht ebenfalls; senkrecht wischen scrollt am Handy die Seite (touch-action in app.css)
    let zug = null;
    leinwand.addEventListener('pointerdown', e => { zug = { x: e.clientX, y: e.clientY, d: sv.drehen, k: sv.kippen }; leinwand.setPointerCapture(e.pointerId); });
    leinwand.addEventListener('pointermove', e => { if (zug) schaue(zug.d + (e.clientX - zug.x) / 2, zug.k + (e.clientY - zug.y) / 2); });
    for (const ende of ['pointerup', 'pointercancel']) leinwand.addEventListener(ende, () => { zug = null; });
    leinwand.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (!k) return;
      e.preventDefault();
      schaue(sv.drehen + k[0], sv.kippen + k[1]);
    });
    new ResizeObserver(() => { if (leinwand.clientWidth) male(); }).observe(leinwand);
    canvasBilder.add({ leinwand, male: () => male() });
    themaBeobachten();

    function netz() {
      // Gitter aus Vierecken mit Höhen; für den Drehkörper Kreise um die x-Achse
      const [x0, x1] = bereich(s, 'x', v);
      const n = 36, m = s.dreh ? 40 : 36;
      const P = [];
      if (s.z) {
        const [y0, y1] = s.ber.y ? bereich(s, 'y', v) : [x0, x1];
        for (let i = 0; i <= n; i++) {
          const zeile = [];
          for (let j = 0; j <= m; j++) {
            const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * j / m;
            zeile.push([x, y, s.z({ ...v, x, y })]);
          }
          P.push(zeile);
        }
      } else {
        for (let i = 0; i <= n; i++) {
          const x = x0 + (x1 - x0) * i / n, r = s.f[s.dreh](x, v);
          const zeile = [];
          for (let j = 0; j <= m; j++) { const w = 2 * Math.PI * j / m; zeile.push([x, r * Math.cos(w), r * Math.sin(w)]); }
          P.push(zeile);
        }
      }
      return P;
    }

    function male() {
      const dpr = window.devicePixelRatio || 1;
      const B = leinwand.clientWidth || 600, H = Math.round(B * 0.7);
      leinwand.style.height = `${H}px`;
      leinwand.width = Math.round(B * dpr); leinwand.height = Math.round(H * dpr);
      const c = leinwand.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, B, H);
      const P = netz();
      // Massstab: alle Punkte in einen Würfel
      const alle = P.flat().filter(p => p.every(Number.isFinite));
      if (!alle.length) return;
      const lo = [0, 1, 2].map(k => Math.min(...alle.map(p => p[k])));
      const hi = [0, 1, 2].map(k => Math.max(...alle.map(p => p[k])));
      if (s.z && s.ber.z) [lo[2], hi[2]] = bereich(s, 'z', v);
      // Wie im flachen Bild bleibt der Bereich vom Start stehen und wächst nur in Stufen: So sieht man, was ein Schieber ändert
      wuerfel ??= [[...lo], [...hi]];
      for (const k of [0, 1, 2]) {
        const [u, o] = [wuerfel[0][k], wuerfel[1][k]], weit = Math.max(o - u, 1e-9);
        lo[k] = stufe(u, lo[k], -weit); hi[k] = stufe(o, hi[k], weit);
      }
      const mitte = lo.map((l, k) => (l + hi[k]) / 2);
      // Fläche z(x, y): jede Achse auf dieselbe Länge (sonst bleibt bei grossen z nur ein Strich);
      // Drehkörper: ein Massstab für alle Achsen, damit die Form stimmt
      const gleich = Math.max(...hi.map((h, k) => h - lo[k]), 1e-9);
      const spannen = s.z ? hi.map((h, k) => Math.max(h - lo[k], 1e-9)) : [gleich, gleich, gleich];
      const seite = blick(sv.drehen * Math.PI / 180, sv.kippen * Math.PI / 180), gross = B * (s.z ? 0.42 : 0.55);
      const proj = p => {
        const [rechts, hoch, tiefe] = seite((p[0] - mitte[0]) / spannen[0], (p[1] - mitte[1]) / spannen[1], (p[2] - mitte[2]) / spannen[2] * (s.z ? 0.8 : 1));
        return [B / 2 + rechts * gross, H / 2 - hoch * gross, tiefe];
      };
      const flaechen = [];
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[0].length - 1; j++) {
        let roh = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
        if (!roh.every(p => p.every(Number.isFinite))) continue;
        if (s.z && s.ber.z) roh = zwischenHoehen(roh, lo[2], hi[2]);
        if (roh.length < 3) continue;
        const e = roh.map(proj), mittel = (l, k) => l.reduce((a, p) => a + p[k], 0) / l.length;
        flaechen.push({ e, t: mittel(e, 2), h: mittel(roh, 2) });
      }
      flaechen.sort((a, b) => b.t - a.t);
      const linie = farbe('--line2'), akzent = farbe('--akzent'), grund = farbe('--karte');
      const hmin = Math.min(...flaechen.map(f => f.h)), hmax = Math.max(...flaechen.map(f => f.h));
      for (const f of flaechen) {
        const anteil = s.z && hmax > hmin ? (f.h - hmin) / (hmax - hmin) : 0.5 + 0.5 * Math.sin(f.t * 3);
        c.beginPath();
        f.e.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.closePath();
        c.globalAlpha = 1;
        c.fillStyle = grund; c.fill();
        c.globalAlpha = 0.25 + 0.6 * anteil;
        c.fillStyle = akzent; c.fill();
        c.globalAlpha = 0.5;
        c.strokeStyle = linie; c.lineWidth = 0.6; c.stroke();
      }
      c.globalAlpha = 1;
      // Achsen durch den Ursprung, wenn er im Würfel liegt
      const ink = farbe('--ink2');
      c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.2; c.font = '14px "Atkinson Hyperlegible", system-ui, sans-serif';
      const o = [0, 1, 2].map(k => Math.max(lo[k], Math.min(hi[k], 0)));
      for (const [k, name] of [[0, s.achsen?.[0] || 'x'], [1, s.achsen?.[1] || 'y'], [2, s.achsen?.[2] || 'z']]) {
        const a = [...o], b = [...o];
        a[k] = lo[k]; b[k] = hi[k] + (hi[k] - lo[k]) * 0.15 + (hi[k] === lo[k] ? spannen[k] * 0.3 : 0);
        const pa = proj(a), pb = proj(b);
        c.beginPath(); c.moveTo(pa[0], pa[1]); c.lineTo(pb[0], pb[1]); c.stroke();
        // Name und grösster Wert am Ende der Achse, ganz im Bild
        const schrift = `${anzeige(name)} ${fmt(hi[k], hi[k] - lo[k] < 10 ? 0.1 : 1)}`;
        c.fillText(schrift, Math.max(4, Math.min(B - c.measureText(schrift).width - 4, pb[0] + 4)), Math.max(16, Math.min(H - 6, pb[1] - 4)));
      }
      if (s.dreh) {
        const [von, bis] = bereich(s, 'x', v);
        volumen.textContent = `Volumen: ${fmt(Math.PI * flaeche(x => s.f[s.dreh](x, v) ** 2, von, bis).betrag, 0.01)}`;
      }
      const stand = s.par.map(q => `${anzeige(q.n)} = ${fmt(v[q.n], q.schritt)}`).join(', ');
      leinwand.setAttribute('aria-label', `${klartext(s.titel) || '3D-Graph'}: ${s.z ? `z = ${s.flaeche3}` : `Drehkörper von ${anzeige(s.dreh)} um die x-Achse`}${stand ? `, mit ${stand}` : ''}. Drehen mit den Pfeiltasten oder den Schiebern darunter.`);
    }
    male();
    return () => ({ v, bild: bildDaten(s, v, null, [sv.drehen, sv.kippen]) });
  }

  /** Alle Graphen in einem Bereich der Seite aufbauen (nach dem Einsetzen); der Bereich kann selbst ein Graph sein */
  function init(bereich) {
    const offen = 'figure.graph[data-spec]:not([data-fertig])';
    for (const fig of [...(bereich.matches?.(offen) ? [bereich] : []), ...bereich.querySelectorAll(offen)]) {
      fig.dataset.fertig = '1';
      try {
        const s = spec(fig.dataset.spec, fig.dataset.art);
        fig.querySelector('.graph-ersatz')?.remove();
        const stand = (s.art === '3d' ? zeichne3d : zeichne2d)(fig, s);
        wurzel.ViaGraphCode?.anbauen(fig, s, stand);
      } catch (e) {
        const p = el('p', { class: 'leise' });
        p.textContent = `Graph nicht darstellbar: ${e.message}`;
        fig.append(p);
      }
    }
  }

  const api = { init, pruefe, lies, spec, blick, anzeige, mitIndex, flaeche, steigung, gerade, kurve, hoehenbereich, zwischenHoehen, bildDaten, werte, fmt };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaGraph = api;
})(typeof window !== 'undefined' ? window : globalThis);
