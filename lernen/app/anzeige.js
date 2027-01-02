/*
 * Display des Taschenrechners (Lernportal, Hilfsseite #rechner): zeichneAnzeige(canvas, bild) malt, was der Rechenkern
 * (rechnen.js, bild(z)) beschreibt: Anzeiger oben, Eingabe mit Brüchen, Potenzen und Wurzeln wie in MathPrint, Ergebnis
 * rechts, Menüs mit hervorgehobener Wahl. Dunkle Zeichen auf hellem Graugrün, Schrift Martian Mono (frei, im Repo).
 * Die flache Ansicht zeigt den Canvas selbst; das Modell in 3D (Auftrag 58) braucht ihn als Textur.
 */
(function (wurzel) {
  'use strict';

  const BREITE = 320, HOEHE = 132, RAND = 8, KOPF = 16;
  const FARBE = { grund: '#B5B9AE', tinte: '#1B211B', leise: 'rgba(27,33,27,.55)', raster: 'rgba(27,33,27,.06)' };
  const SCHRIFT = '"Martian Mono", ui-monospace, monospace';
  const GROESSE = 15;

  /** Masse eines Texts in der Schrift des Displays */
  const breite = (ctx, text, s) => { ctx.font = `500 ${s}px ${SCHRIFT}`; return ctx.measureText(text).width; };

  /**
   * Kasten einer Liste von Elementen: { w, oben, unten, mal(x, grund) }.
   * cur: Cursor relativ zu dieser Liste ({ pfad, pos }) oder null.
   */
  function kasten(ctx, liste, s, cur, zeile) {
    const teile = [];
    let w = 0, oben = s * 0.78, unten = s * 0.22;
    const cursorHier = cur && !cur.pfad.length;
    let cursorX = null;
    if (!liste.length && zeile) {
      // leere Zeile: nur der Cursor
      return { w: 2, oben, unten, mal(x, y) { if (cursorHier) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(x, y - s * 0.8, 2, s); } } };
    }
    if (!liste.length) {
      // leeres Feld: Platzhalter (S. 1 «Placeholder box»)
      const b = s * 0.55, h = s * 0.72;
      return {
        w: b + 2, oben: h, unten: s * 0.1,
        mal(x, y) {
          ctx.save();
          ctx.setLineDash([2, 2]);
          ctx.strokeStyle = FARBE.tinte;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1.5, y - h + 0.5, b, h);
          ctx.restore();
          if (cursorHier) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(x + 1, y - h, 2, h + 1); }
        },
      };
    }
    liste.forEach((el, i) => {
      if (cursorHier && cur.pos === i) cursorX = w;
      const sub = cur && cur.pfad.length && cur.pfad[0].i === i ? { feld: cur.pfad[0].s, rest: { pfad: cur.pfad.slice(1), pos: cur.pos } } : null;
      const k = element(ctx, el, s, sub);
      teile.push([w, k]);
      w += k.w;
      oben = Math.max(oben, k.oben);
      unten = Math.max(unten, k.unten);
    });
    if (cursorHier && cur.pos >= liste.length) cursorX = w;
    return {
      w: w + (cursorX === w ? 2 : 0), oben, unten,
      mal(x, y) {
        for (const [dx, k] of teile) k.mal(x + dx, y);
        if (cursorX !== null) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(x + cursorX, y - s * 0.8, 2, s * 1.0); }
      },
    };
  }

  const text = (ctx, t, s, stark) => {
    const w = breite(ctx, t, s);
    return { w, oben: s * 0.78, unten: s * 0.22, mal(x, y) { ctx.font = `${stark ? 600 : 500} ${s}px ${SCHRIFT}`; ctx.fillStyle = FARBE.tinte; ctx.fillText(t, x, y); } };
  };
  const reihe = (...k) => {
    let w = 0, oben = 0, unten = 0;
    const pos = k.map(x => { const p = w; w += x.w; oben = Math.max(oben, x.oben); unten = Math.max(unten, x.unten); return p; });
    return { w, oben, unten, mal(x, y) { k.forEach((t, i) => t.mal(x + pos[i], y)); } };
  };
  const hoch = (k, um) => ({ w: k.w, oben: k.oben + um, unten: 0, mal(x, y) { k.mal(x, y - um); } });
  const tief = (k, um) => ({ w: k.w, oben: Math.max(0, k.oben - um), unten: k.unten + um, mal(x, y) { k.mal(x, y + um); } });

  function element(ctx, el, s, sub) {
    if (el.z !== undefined) return text(ctx, el.z, s);
    if (el.f) return text(ctx, el.f, s);
    if (el.w) return text(ctx, el.txt, s);
    if (el.m) return text(ctx, `[${el.m}]`, s);
    if (el.sv) return text(ctx, el.sv, s);
    if (el.liste) return text(ctx, el.liste, s);
    if (el.kst) return text(ctx, el.kst, s, true); // Konstante fett, damit sie sich von Variablen abhebt
    if (el.konv) return text(ctx, el.konv, s * 0.86);
    const feld = (i, g = s) => kasten(ctx, el.s[i], g, sub && sub.feld === i ? sub.rest : null);
    const klein = s * 0.72;
    switch (el.t) {
      case 'bruch': return bruch(ctx, feld(0, s * 0.86), feld(1, s * 0.86), s);
      case 'gemischt': return reihe(feld(0), bruch(ctx, feld(1, s * 0.86), feld(2, s * 0.86), s));
      case 'hoch': return hoch(feld(0, klein), s * 0.42);
      case 'epot': return reihe(text(ctx, 'e', s), hoch(feld(0, klein), s * 0.42));
      case 'zpot': return reihe(text(ctx, '10', s), hoch(feld(0, klein), s * 0.42));
      case 'wurzel': return wurzelZeichen(ctx, null, feld(0), s);
      case 'nwurzel': return wurzelZeichen(ctx, feld(0, s * 0.6), feld(1), s);
      case 'logb': return reihe(text(ctx, 'log', s), tief(feld(0, klein), s * 0.3), text(ctx, '(', s), feld(1), text(ctx, ')', s));
      case 'ddx': return reihe(bruch(ctx, text(ctx, 'd', s * 0.86), text(ctx, 'dx', s * 0.86), s), text(ctx, '(', s), feld(0), text(ctx, ')', s), tief(reihe(text(ctx, '|x=', klein), feld(1, klein)), s * 0.3));
      case 'int': {
        const u = feld(0, klein), o = feld(1, klein), f = feld(2);
        const zeichen = text(ctx, '∫', s * 1.3);
        const grenzen = Math.max(u.w, o.w);
        return {
          w: zeichen.w + grenzen + 2 + f.w + breite(ctx, 'dx', s), oben: Math.max(f.oben, s * 1.1 + o.oben * 0.4), unten: Math.max(f.unten, s * 0.35 + u.oben),
          mal(x, y) {
            zeichen.mal(x, y + s * 0.15);
            o.mal(x + zeichen.w, y - s * 0.75);
            u.mal(x + zeichen.w, y + s * 0.35 + u.oben * 0.6);
            f.mal(x + zeichen.w + grenzen + 2, y);
            text(ctx, 'dx', s).mal(x + zeichen.w + grenzen + 2 + f.w, y);
          },
        };
      }
      case 'matrix': return matrix(ctx, el, s);
      case 'summe': case 'produkt': {
        // Σ oder Π mit oben der oberen Grenze, unten x= und der unteren (S. 18)
        const u = reihe(text(ctx, 'x=', klein), feld(0, klein)), o = feld(1, klein), f = feld(2);
        const zeichen = text(ctx, el.t === 'summe' ? 'Σ' : 'Π', s * 1.2);
        const breit = Math.max(u.w, o.w, zeichen.w);
        return {
          w: breit + 2 + f.w, oben: Math.max(f.oben, s * 0.95 + o.oben + o.unten), unten: Math.max(f.unten, s * 0.25 + u.oben + u.unten),
          mal(x, y) {
            zeichen.mal(x + (breit - zeichen.w) / 2, y + s * 0.1);
            o.mal(x + (breit - o.w) / 2, y - s * 0.95 - o.unten);
            u.mal(x + (breit - u.w) / 2, y + s * 0.25 + u.oben);
            f.mal(x + breit + 2, y);
          },
        };
      }
      case 'gleich': return reihe(feld(0), text(ctx, '=', s), feld(1));
      default: return text(ctx, '?', s);
    }
  }
  /** Matrix als Ergebnis (S. 51): Zellen in Spalten, rechts bündig, eckige Klammern; um die Rechenachse zentriert */
  function matrix(ctx, el, s) {
    const g = el.r > 2 ? s * 0.72 : s * 0.82;
    const zellen = el.s.map(l => kasten(ctx, l, g, null));
    const breiten = Array.from({ length: el.c }, (_, j) => Math.max(...zellen.filter((_, k) => k % el.c === j).map(k => k.w)));
    const hoehen = Array.from({ length: el.r }, (_, i) => { const r = zellen.slice(i * el.c, (i + 1) * el.c); return [Math.max(...r.map(k => k.oben)), Math.max(...r.map(k => k.unten))]; });
    const luecke = g * 0.7, klammer = 4;
    const w = breiten.reduce((a, b) => a + b, 0) + luecke * (el.c - 1) + 2 * (klammer + 3);
    const H = hoehen.reduce((a, [o, u]) => a + o + u + 1, 0) + 2;
    const achse = s * 0.3;
    return {
      w: w + 2, oben: achse + H / 2, unten: H / 2 - achse,
      mal(x, y) {
        const oben = y - achse - H / 2;
        ctx.fillStyle = FARBE.tinte;
        for (const [xk, r] of [[x + 1, 1], [x + w - 1 - klammer, -1]]) {
          const xs = r > 0 ? xk : xk + klammer - 1.4;
          ctx.fillRect(xs, oben, 1.4, H);
          ctx.fillRect(xk, oben, klammer, 1.4);
          ctx.fillRect(xk, oben + H - 1.4, klammer, 1.4);
        }
        let yy = oben + 1;
        hoehen.forEach(([o, u], i) => {
          let xx = x + 1 + klammer + 3;
          for (let j = 0; j < el.c; j++) {
            const k = zellen[i * el.c + j];
            k.mal(xx + breiten[j] - k.w, yy + o);
            xx += breiten[j] + luecke;
          }
          yy += o + u + 1;
        });
      },
    };
  }
  function bruch(ctx, z, n, s) {
    const w = Math.max(z.w, n.w) + 4, achse = s * 0.3;
    return {
      w: w + 2, oben: achse + z.oben + z.unten + 2, unten: n.oben + n.unten + 2 - achse,
      mal(x, y) {
        z.mal(x + 1 + (w - z.w) / 2, y - achse - z.unten - 2);
        n.mal(x + 1 + (w - n.w) / 2, y - achse + n.oben + 2);
        ctx.fillStyle = FARBE.tinte;
        ctx.fillRect(x + 1, y - achse - 0.5, w, 1.5);
      },
    };
  }
  function wurzelZeichen(ctx, index, a, s) {
    const haken = s * 0.55, iw = index ? Math.max(0, index.w - haken * 0.4) : 0;
    return {
      w: iw + haken + a.w + 3, oben: a.oben + 3, unten: a.unten,
      mal(x, y) {
        if (index) index.mal(x, y - s * 0.35);
        const x0 = x + iw;
        ctx.strokeStyle = FARBE.tinte;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, y - s * 0.35);
        ctx.lineTo(x0 + haken * 0.35, y - s * 0.45);
        ctx.lineTo(x0 + haken * 0.6, y + a.unten * 0.6);
        ctx.lineTo(x0 + haken, y - a.oben - 1);
        ctx.lineTo(x0 + haken + a.w + 2, y - a.oben - 1);
        ctx.stroke();
        a.mal(x0 + haken + 1, y);
      },
    };
  }

  /** Canvas auf die Grösse im Layout und die Pixeldichte stellen; gibt den Kontext in Displaypunkten zurück */
  function vorbereiten(canvas) {
    const dpr = Math.min(3, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    const css = canvas.clientWidth || BREITE;
    // mindestens 2 Pixel pro Bildpunkt: in 3D ist der Canvas die Textur, aus der Nähe soll sie scharf bleiben
    const faktor = Math.max(2, (css / BREITE) * dpr);
    const w = Math.round(BREITE * faktor), h = Math.round(HOEHE * faktor);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(faktor, 0, 0, faktor, 0, 0);
    ctx.textBaseline = 'alphabetic';
    return ctx;
  }

  /** Das Display malen. bild: ViaRechnen.bild(z) */
  function zeichneAnzeige(canvas, bild) {
    const ctx = vorbereiten(canvas);
    if (!ctx) return;
    ctx.fillStyle = FARBE.grund;
    ctx.fillRect(0, 0, BREITE, HOEHE);
    // Raster der Bildpunkte, aus der Nähe sichtbar
    ctx.fillStyle = FARBE.raster;
    for (let x = 0; x < BREITE; x += 2) ctx.fillRect(x, 0, 0.5, HOEHE);
    for (let y = 0; y < HOEHE; y += 2) ctx.fillRect(0, y, BREITE, 0.5);
    // Kontrast (S. 1): dunkler mit 2nd +, heller mit 2nd −
    const k = (bild.anzeiger && bild.anzeiger.kontrast) || 0;
    if (k) { ctx.fillStyle = k > 0 ? `rgba(27,33,27,${0.07 * k})` : `rgba(255,255,255,${0.09 * -k})`; ctx.fillRect(0, 0, BREITE, HOEHE); }
    if (bild.aus) return;
    // Anzeiger (S. 1): 2ND, Winkel, FIX, SCI oder ENG
    const a = bild.anzeiger;
    let x = RAND;
    for (const t of [a.zweit ? '2ND' : '', a.winkel, a.not, a.fix ? 'FIX' : '', a.mt ? '´' : '']) {
      if (!t) continue;
      text(ctx, t, 10, true).mal(x, 11);
      x += breite(ctx, t, 10) + 8;
    }
    const s = GROESSE;
    const platz = HOEHE - KOPF - 4;
    const zeilen = bild.zeilen.map(z => zeile(ctx, z, s));
    // Home zeigt die letzten Zeilen (unten bündig), Menüs und Löser von oben mit der Wahl sichtbar
    let start = 0, summe = 0;
    if (bild.art === 'home') {
      for (let i = zeilen.length - 1; i >= 0; i--) { summe += zeilen[i].h; if (summe > platz) break; start = i; }
    } else {
      const wahl = Math.max(0, bild.zeilen.findIndex(z => z.invers || z.oben || z.cursor));
      for (let i = 0; i <= wahl; i++) summe += zeilen[i].h;
      while (summe > platz && start < wahl) { summe -= zeilen[start].h; start++; }
    }
    let y = KOPF + 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, KOPF, BREITE, HOEHE - KOPF);
    ctx.clip();
    for (let i = start; i < zeilen.length; i++) {
      const z = zeilen[i];
      if (y + z.h > HOEHE + 2) break;
      z.mal(y);
      y += z.h;
    }
    ctx.restore();
  }

  function zeile(ctx, z, s) {
    const nutz = BREITE - 2 * RAND;
    if (z.teile) {
      // Modus: Werte nebeneinander, der gewählte invers, der Cursor unterstrichen
      const h = s + 6;
      return {
        h,
        mal(y) {
          let x = RAND;
          z.teile.forEach((t, j) => {
            // Raster (Data Editor): feste Spalten statt Abstand
            if (z.raster) x = RAND + j * nutz / z.raster;
            const w = breite(ctx, t.text, s * 0.8);
            if (x + w > BREITE - RAND && x > RAND) return;
            if (t.gewaehlt) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(x - 2, y + 1, w + 4, s); ctx.fillStyle = FARBE.grund; ctx.font = `600 ${s * 0.8}px ${SCHRIFT}`; ctx.fillText(t.text, x, y + s * 0.82); } else if (t.bald) { ctx.font = `500 ${s * 0.8}px ${SCHRIFT}`; ctx.fillStyle = FARBE.leise; ctx.fillText(t.text, x, y + s * 0.82); } else text(ctx, t.text, s * 0.8).mal(x, y + s * 0.82);
            if (t.cursor) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(x - 2, y + s + 2, w + 4, 2); }
            x += w + 8;
          });
        },
      };
    }
    const cur = z.cursor ? { pfad: z.cursor.pfad.map(p => ({ i: p.i + z.cursor.versatz, s: p.s })), pos: z.cursor.pos + z.cursor.versatz } : null;
    // Cursor im obersten Feld: der Versatz gilt nur für die erste Ebene
    if (cur && cur.pfad.length) cur.pfad = [{ i: z.cursor.pfad[0].i + z.cursor.versatz, s: z.cursor.pfad[0].s }, ...z.cursor.pfad.slice(1)];
    else if (cur) cur.pos = z.cursor.pos + z.cursor.versatz;
    const k = kasten(ctx, z.items, s, cur, true);
    const h = k.oben + k.unten + 4;
    return {
      h,
      mal(y) {
        const grund = y + 2 + k.oben;
        let x = z.rechts ? BREITE - RAND - k.w : RAND;
        // zu lange Eingabe: so weit nach links schieben, dass der Cursor sichtbar bleibt (S. 1)
        if (!z.rechts && k.w > nutz) x = RAND - (k.w - nutz);
        if (z.invers) { ctx.fillStyle = FARBE.tinte; ctx.fillRect(RAND - 3, y + 1, nutz + 6, h - 2); }
        if (z.invers) {
          ctx.save();
          const alt = FARBE.tinte;
          FARBE.tinte = FARBE.grund;
          k.mal(x, grund);
          FARBE.tinte = alt;
          ctx.restore();
        } else k.mal(x, grund);
      },
    };
  }

  const api = { zeichneAnzeige, BREITE, HOEHE };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaAnzeige = api;
})(typeof window !== 'undefined' ? window : globalThis);
