// Eigene Lernfolien als HTML (Auftrag 91, Stufe 2): folien_eigene.mjs schreibt beim Bau je Kapitel und Stil eine
// Beschreibung (htmlSatz, JSON), aus derselben Mitschrift wie die PPTX. Hier wird daraus eine Folie im Lernportal:
// Masse in Zoll (10 × 5.625), quer massstäblich über die Breite (cqw), hochkant als Karte zum Rollen (app.css). Text
// bleibt Text (Vorleser, Suche im Browser), Formeln und Mermaid sind Bilder mit Alternativtext, Diagramme SVG.
// Teil 1 rechnet nur (Tests ohne Browser), schrumpfen() braucht den Browser.
(function (wurzel, fabrik) {
  const api = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaFolienHtml = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const farbe = f => (/^[0-9A-Fa-f]{6}$/.test(f || '') ? `#${f}` : 'transparent');
  const zahl = v => Math.round(v * 1000) / 1000;
  /** Ort und Grösse als Bruchteil der Folie (oder des Kastens, in dem das Element liegt) */
  const lage = (e, b, h, ox = 0, oy = 0) => `--x:${zahl((e.x - ox) / b * 100)}%;--y:${zahl((e.y - oy) / h * 100)}%;--w:${zahl(e.w / b * 100)}%;--h:${zahl(e.h / h * 100)}%`;

  /** Links auf die eigene Modulseite werden Sprünge auf derselben Seite (#kapitel-…), alle anderen öffnen neu */
  function link(url, seite) {
    if (seite && url.startsWith(seite)) return { href: url.slice(seite.length) || '#start', neu: false };
    return /^https?:\/\//.test(url) ? { href: url, neu: true } : null;
  }

  /** Absätze (folien_eigene.mjs absaetze) als HTML; Aufzählungen mit Punkt, Nummern zählen ab startAt weiter */
  function absaetzeHtml(ps, seite) {
    let nr = 0;
    return ps.map(p => {
      const inhalt = p.l.map(l => {
        let t = esc(l.t);
        if (l.b) t = `<b>${t}</b>`;
        if (l.i) t = `<i>${t}</i>`;
        if (l.f) t = `<span style="color:${farbe(l.f)}">${t}</span>`;
        const z = l.u && link(l.u, seite);
        if (z) t = `<a href="${esc(z.href)}"${z.neu ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
        return t;
      }).join('');
      if (p.bu === 1) { nr = 0; return `<p class="punkt">${inhalt}</p>`; }
      if (p.bu && typeof p.bu === 'object') { nr = p.bu.n ? p.bu.n : nr + 1; return `<p class="nummer" data-nr="${nr}.">${inhalt}</p>`; }
      nr = 0;
      return `<p>${inhalt || '&nbsp;'}</p>`;
    }).join('');
  }

  /** Schöne Teilung einer Achse: etwa fünf Striche bei 1, 2 oder 5 mal einer Zehnerpotenz */
  function striche(a, b, n = 5) {
    if (!(b > a)) return [a];
    const roh = (b - a) / n, p = 10 ** Math.floor(Math.log10(roh)), s = [1, 2, 5, 10].map(k => k * p).find(k => k >= roh) || roh;
    const aus = [];
    for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-9; v += s) aus.push(Math.abs(v) < s * 1e-9 ? 0 : +v.toPrecision(10));
    return aus;
  }
  const zahlText = v => String(+v.toPrecision(6)).replace('-', '−');

  /** Diagramm (XY) als SVG: Achsen am Rand, Gitter, Kurven, gestrichelte Linien, Punkte; Einheit 1/100 Zoll */
  function diagrammSvg(e) {
    const W = e.w * 100, H = e.h * 100, pt = v => v / 72 * 100;
    const L = 62, R = 12, O = e.titel ? 30 : 10, U = e.legende ? 66 : 46;
    const [x0, x1] = e.bx, [y0, y1] = e.by;
    const px = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - R), py = y => H - U - (y - y0) / (y1 - y0 || 1) * (H - O - U);
    const grau = farbe(e.grau || '666666'), ink = farbe(e.ink || '2D373C');
    const t = [];
    t.push(`<svg class="hf-diagramm" viewBox="0 0 ${zahl(W)} ${zahl(H)}" role="img" aria-label="${esc(`Diagramm${e.titel ? ` ${e.titel}` : ''}: ${e.achsen[1]} über ${e.achsen[0]}`)}" font-family="inherit">`);
    if (e.titel) t.push(`<text x="${zahl(W / 2)}" y="${zahl(pt(11) + 4)}" text-anchor="middle" font-size="${zahl(pt(11))}" font-weight="700" fill="${ink}">${esc(e.titel)}</text>`);
    for (const v of striche(x0, x1)) t.push(`<line x1="${zahl(px(v))}" x2="${zahl(px(v))}" y1="${zahl(O)}" y2="${zahl(H - U)}" stroke="${grau}" stroke-opacity=".22" stroke-width="1"/><text x="${zahl(px(v))}" y="${zahl(H - U + pt(9) + 4)}" text-anchor="middle" font-size="${zahl(pt(9))}" fill="${grau}">${zahlText(v)}</text>`);
    for (const v of striche(y0, y1)) t.push(`<line x1="${zahl(L)}" x2="${zahl(W - R)}" y1="${zahl(py(v))}" y2="${zahl(py(v))}" stroke="${grau}" stroke-opacity=".22" stroke-width="1"/><text x="${zahl(L - 6)}" y="${zahl(py(v) + pt(9) / 3)}" text-anchor="end" font-size="${zahl(pt(9))}" fill="${grau}">${zahlText(v)}</text>`);
    t.push(`<path d="M${zahl(L)} ${zahl(O)}V${zahl(H - U)}H${zahl(W - R)}" fill="none" stroke="${grau}" stroke-width="1"/>`);
    t.push(`<text x="${zahl((L + W - R) / 2)}" y="${zahl(H - U + pt(9) + pt(10) + 12)}" text-anchor="middle" font-size="${zahl(pt(10))}" fill="${ink}">${esc(e.achsen[0])}</text>`);
    t.push(`<text transform="translate(${zahl(pt(10))} ${zahl((O + H - U) / 2)}) rotate(-90)" text-anchor="middle" font-size="${zahl(pt(10))}" fill="${ink}">${esc(e.achsen[1])}</text>`);
    for (const r of e.reihen) {
      const f = farbe(r.f);
      if (r.art === 'punkt') {
        r.werte.forEach((y, i) => { if (y !== null && y !== '' && Number.isFinite(+y)) t.push(`<circle cx="${zahl(px(e.xs[i]))}" cy="${zahl(py(+y))}" r="5" fill="${f}"/>`); });
        continue;
      }
      // Lücken (null) trennen die Kurve, wie displayBlanksAs «gap» in PowerPoint
      let d = '', zu = false;
      r.werte.forEach((y, i) => {
        if (y === null || y === '' || !Number.isFinite(+y)) { zu = false; return; }
        d += `${zu ? 'L' : 'M'}${zahl(px(e.xs[i]))} ${zahl(py(+y))}`;
        zu = true;
      });
      if (d) t.push(`<path d="${d}" fill="none" stroke="${f}" stroke-width="2.6" stroke-linejoin="round"${r.art === 'linie' ? ' stroke-dasharray="8 6"' : ''}/>`);
    }
    if (e.legende) {
      const kurven = e.reihen.filter(r => r.art !== 'punkt'), schritt = (W - L - R) / Math.max(1, kurven.length);
      kurven.forEach((r, i) => {
        const x = L + i * schritt, y = H - 12;
        t.push(`<line x1="${zahl(x)}" x2="${zahl(x + 22)}" y1="${zahl(y - 4)}" y2="${zahl(y - 4)}" stroke="${farbe(r.f)}" stroke-width="2.6"${r.art === 'linie' ? ' stroke-dasharray="6 4"' : ''}/><text x="${zahl(x + 28)}" y="${zahl(y)}" font-size="${zahl(pt(9))}" fill="${ink}">${esc(r.name)}</text>`);
      });
    }
    t.push('</svg>');
    return t.join('');
  }

  /** Ein Element als HTML; innen: Elemente, die in diesem Kasten liegen (schon als HTML) */
  function elementHtml(e, satz, nr, ox, oy, bw, bh, innen = '') {
    const pos = lage(e, bw, bh, ox, oy);
    const name = e.n === 'Loesung' ? ' loesung' : '';
    const textStil = `--pt:${e.pt};color:${farbe(e.f)}${e.cs ? `;--cs:${e.cs}` : ''}${e.ps ? `;--ps:${e.ps}` : ''}`;
    const textKlasse = `${e.al ? ` al-${e.al}` : ''}${e.va ? ` va-${e.va}` : ''}${e.b ? ' fett' : ''}${e.ul ? ' unter' : ''}`;
    switch (e.a) {
      case 'r': return `<div class="hf-r${e.rund ? ' rund' : ''}${e.w < 3 && e.h < 3 && /^<div class="hf-t[^"]*al-center/.test(innen) ? ' marke' : ''}${name}${innen ? ' traeger' : ''}" style="${pos};background:${farbe(e.f)}">${innen}</div>`;
      case 'l': return `<div class="hf-l${e.dash ? ' dash' : ''}${name}" style="${pos};--f:${farbe(e.f)}" aria-hidden="true"></div>`;
      case 'b': return `<img class="hf-b${name}" style="${pos};--bw:${zahl(e.w)}" src="${esc(e.src)}" alt="${esc(e.alt)}" loading="lazy" decoding="async">`;
      case 't': return `<div class="hf-t${textKlasse}${name}" style="${pos};${textStil}"${e.fit ? ' data-fit' : ''}><div class="hf-innen">${absaetzeHtml(e.p, satz.seite)}</div></div>`;
      case 'nr': return `<div class="hf-t hf-nr${textKlasse}" style="${pos};${textStil}" aria-hidden="true"><div class="hf-innen"><p>${nr}</p></div></div>`;
      case 'tab': {
        const gesamt = e.colW.reduce((s, x) => s + x, 0) || 1;
        const kopf = `<colgroup>${e.colW.map(w => `<col style="width:${zahl(w / gesamt * 100)}%">`).join('')}</colgroup>`;
        return `<div class="hf-tab${name}" tabindex="0" role="region" aria-label="Tabelle" style="${pos};--pt:${e.pt};color:${farbe(e.f)};--linie:${farbe(e.linie)}"><table>${kopf}${e.z.map((r, i) => `<tr>${r.map(c => `<${i ? 'td' : 'th'}>${absaetzeHtml(c, satz.seite)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table></div>`;
      }
      case 'd': return `<div class="hf-d${name}" style="${pos};--bw:${zahl(e.w)};--ratio:${zahl(e.w / e.h)}">${diagrammSvg(e)}</div>`;
      default: return '';
    }
  }

  /** Platzhalter (Etikett, Titel) eines Layouts bekommen Ort und Grundangaben vom Layout */
  function aufgeloest(e, layout) {
    if (e.a !== 't' || !e.ph) return e;
    const ph = layout.el.find(x => x.a === 'ph' && x.name === e.ph);
    if (!ph) return null;
    return { ...ph, ...e, a: 't', x: ph.x, y: ph.y, w: ph.w, h: ph.h, ph: e.ph };
  }
  /** Lesereihenfolge für die Karte hochkant: Kopf, linke Spalte, rechte Spalte, Fuss; ganz breite Teile zur linken */
  function reihe(e, b, h) {
    // unterster Streifen des Inhalts (Link «Im Lernportal üben», Hinweise) nach beiden Spalten, vor dem Fuss
    const zone = e.y + e.h <= 1.05 ? 0 : e.y >= h - 0.5 ? 2 : e.y >= h - 0.8 ? 1.5 : 1;
    const spalte = zone !== 1 || e.w > b * 0.6 || e.x + e.w / 2 < b / 2 ? 0 : 1;
    return [zone, spalte, e.y, e.x];
  }
  // Zone und Spalte zuerst; liegen zwei fast auf gleicher Höhe (Nummer und Titel der Abschnittfolie), zählt links vor rechts
  const vor = (a, c) => (a[0] - c[0]) || (a[1] - c[1]) || (Math.abs(a[2] - c[2]) > 0.3 ? a[2] - c[2] : a[3] - c[3] || a[2] - c[2]);
  const drin = (e, k) => e !== k && e.x >= k.x - 0.02 && e.y >= k.y - 0.02 && e.x + e.w <= k.x + k.w + 0.02 && e.y + e.h <= k.y + k.h + 0.02;

  /**
   * Folie i (ab 0) eines Satzes als HTML: Grund und Fuss vom Layout, dann der Inhalt. Was ganz in einem Kasten liegt
   * (Karte, Fazit, Kreis der Abschnittfolie), wird sein Kind: quer stimmt der Ort, hochkant bleibt der Kasten zusammen.
   */
  function folieHtml(satz, i) {
    const f = satz.folien[i];
    const layout = satz.layouts[f.layout] || { el: [] };
    const B = satz.b, H = satz.h;
    const deko = layout.el.filter(e => e.a !== 'ph');
    const alle = [...deko.map(e => ({ ...e, layout: 1 })), ...f.el.map(e => aufgeloest(e, layout)).filter(Boolean)];
    // Kästen: gefüllte Rechtecke und Kreise, die nicht die ganze Breite einnehmen (Bänder bleiben Grund)
    const kaesten = alle.filter(e => e.a === 'r' && e.w < B - 0.01);
    const eltern = new Map();
    for (const e of alle) {
      if (e.a === 'r' && e.w >= B - 0.01) continue;
      // der kleinste Kasten, in dem e ganz liegt und der vor e gezeichnet wurde
      const k = kaesten.filter(k => drin(e, k) && alle.indexOf(k) < alle.indexOf(e)).sort((a, c) => a.w * a.h - c.w * c.h)[0];
      if (k) eltern.set(e, k);
    }
    const kinder = k => alle.filter(e => eltern.get(e) === k).sort((a, c) => vor(reihe(a, B, H), reihe(c, B, H)));
    const html = (e, ox, oy, bw, bh) => elementHtml(e, satz, i + 1, ox, oy, bw, bh, kaesten.includes(e) ? kinder(e).map(c => html(c, e.x, e.y, e.w, e.h)).join('') : '');
    const oben = alle.filter(e => !eltern.has(e));
    const grund = oben.filter(e => e.a === 'r' && e.w >= B - 0.01);
    const rest = oben.filter(e => !grund.includes(e)).sort((a, c) => vor(reihe(a, B, H), reihe(c, B, H)));
    // Deko des Layouts (Linien, Fuss) hochkant ausblenden, die Seitenzahl bleibt
    const teile = [...grund, ...rest].map(e => {
      const h = html(e, 0, 0, B, H);
      return e.layout && e.a !== 'nr' && !kaesten.includes(e) ? h.replace(/^<(\w+) class="/, '<$1 class="hf-deko ') : h;
    });
    const loesung = f.el.some(e => e.n === 'Loesung');
    return `<div class="hf stil-${esc(satz.stil)} layout-${esc(f.layout.toLowerCase())}" style="--grund:${farbe(layout.grund)};font-family:${esc(satz.schrift || 'Arial')},'Liberation Sans',Helvetica,sans-serif"${loesung ? ' data-loesung' : ''}>${teile.join('')}</div>`;
  }

  /** Klartext einer Folie (für die Suche und als Name) */
  function folienText(satz, i) {
    return satz.folien[i].el.filter(e => e.a === 't').map(e => e.p.map(p => p.l.map(l => l.t).join('')).join(' ')).join(' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Schrumpfen wie «Text bei Überlauf verkleinern» in PowerPoint: quer verkleinert jedes Textfeld mit data-fit seine
   * Schrift (--s), bis es passt. Hochkant (Karte) wächst das Feld mit, dort gilt --s nicht.
   */
  function schrumpfen(wurzel) {
    for (const el of wurzel.querySelectorAll('.hf-t[data-fit]')) {
      el.style.removeProperty('--s');
      const innen = el.firstElementChild;
      if (!innen || getComputedStyle(el).position !== 'absolute') continue;
      let s = 1;
      for (let n = 0; n < 12 && innen.scrollHeight > el.clientHeight + 1 && s > .4; n++) {
        s = Math.round(s * .92 * 1000) / 1000;
        el.style.setProperty('--s', s);
      }
    }
  }

  return { folieHtml, folienText, absaetzeHtml, diagrammSvg, striche, link, schrumpfen };
});
