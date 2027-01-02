// Drill: eine Aufgabenart, acht Aufgaben a) bis h), drei Niveaus. Antworten tippen, die Seite prüft sofort (eingabe.js).
// Die Aufgaben kommen aus <fach>/web/trainer/drill.js (window.SERIEN), app.js lädt beides erst beim Öffnen.
// Adressen: #drill (Übersicht), #drill/<Kennung>/<Niveau>, #drill/gemischt (fällige Arten).
// Speicher lernen-<modul>-drill: { stand: { <Kennung>: { s: [Richtige pro Niveau], r: Stufe, w: Tag der Wiederholung } }, lauf }
(function (wurzel) {
  'use strict';

  const ANZAHL = 8, SITZT = 7;
  const PAUSE = [2, 7, 21, 60];       // Tage bis zur nächsten Wiederholung
  const BU = 'abcdefgh';
  const NIVEAU = ['', 'Leicht', 'Mittel', 'Schwer'];
  const tag = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

  function ansicht({ D, S, zeichne, esc, ic, haupt, tx, setze, imThema, themenLink, themenLeer, uebenWahl, trainerIm }) {
    const E = wurzel.Eingabe, SE = wurzel.SERIEN;
    const sp = Object.assign({ stand: {}, lauf: null }, S.lesen('drill', {}));
    const speichere = () => S.schreiben('drill', sp);
    const alle = () => D().drill;
    const art = k => alle().find(t => t.k === k);
    // Nur die Arten zu «Meine Themen», wie im Trainer
    const themen = () => D().trainer.themen.filter(t => imThema(t) && alle().some(a => a.th === t.id));
    const arten = () => { const da = new Set(themen().map(t => t.id)); return alle().filter(a => da.has(a.th)); };
    const punkte = k => sp.stand[k]?.s || [0, 0, 0];
    const sitzt = (k, n) => punkte(k)[n - 1] >= SITZT;
    const faellig = () => arten().filter(t => sp.stand[t.k]?.w <= tag() && SE.MACHT[t.k]);
    const naechstes = k => [1, 2, 3].find(n => !sitzt(k, n)) || 3;
    /** Auftrag der Art; einzelne Arten haben je Niveau einen eigenen */
    const auftrag = (k, n) => { const a = [SE.MACHT[k].auf].flat(); return tx(a[n - 1] ?? a[0]); };
    const finger = wurzel.matchMedia?.('(pointer: coarse)').matches;
    let sr = null, aktiv = -1;

    // ---------- Serie ----------

    function baue(k, n, keim) {
      if (k !== 'gemischt') return SE.serie(k, n, ANZAHL, keim).map(q => ({ ...q, k, n }));
      const dran = sp.lauf?.dran || faellig().slice(0, ANZAHL).map(t => [t.k, Math.max(1, [3, 2, 1].find(m => sitzt(t.k, m)) || 1)]);
      sr = { dran };
      return dran.map(([a, m], i) => ({ ...SE.serie(a, m, 1, keim + i)[0], k: a, n: m }));
    }
    function beginne(k, n, neu) {
      const l = sp.lauf;
      if (!neu && sr?.k === k && sr.n === n) return;
      const alt = !neu && l?.k === k && l.n === n ? l : null;
      if (!alt) sp.lauf = null;
      const keim = alt?.keim || 1 + Math.floor(Math.random() * 1e6);
      const items = baue(k, n, keim);
      sr = { k, n, keim, items, dran: sr?.dran, z: alt?.z?.length === items.length ? alt.z : items.map(() => ({ t: '', st: '', v: 0, m: '' })) };
      merke();
    }
    function merke() { sp.lauf = { k: sr.k, n: sr.n, keim: sr.keim, z: sr.z, dran: sr.dran }; speichere(); }
    const fertig = () => sr.z.every(z => z.st);
    const gut = () => sr.z.filter(z => z.st === 'ok').length;

    function werte() {
      const heute = tag();
      sr.items.forEach((q, i) => {
        if (sr.k !== 'gemischt') return;
        const s = sp.stand[q.k];
        if (sr.z[i].st === 'ok') { s.r = Math.min((s.r || 0) + 1, PAUSE.length - 1); s.w = heute + PAUSE[s.r]; } else { s.r = 0; s.w = heute + 1; }
      });
      if (sr.k !== 'gemischt') {
        const s = sp.stand[sr.k] ||= { s: [0, 0, 0] };
        s.s[sr.n - 1] = gut();
        if (gut() >= SITZT) { s.r = 0; s.w = heute + PAUSE[0]; }
      }
      sr.gewertet = true;
      merke();
    }

    function pruefe(i, text) {
      const z = sr.z[i], a = sr.items[i].a;
      if (z.st) return;
      const u = E.pruefe(text, a);
      z.t = String(text);
      if (u.ok) { z.st = z.v ? 'zweiter' : 'ok'; z.m = ''; }
      else if (u.art !== 'falsch') z.m = u.text;
      else if (z.v++) { z.st = 'nein'; z.m = ''; }
      else z.m = `${u.text || 'Noch nicht.'} Du hast noch einen Versuch.`;
      if (fertig()) werte(); else merke();
      zeigeSerie();
      if (z.st) weiter(i); else haupt.querySelector(`#d-${i}`)?.select();
    }
    function weiter(i) {
      const n = sr.z.findIndex((z, j) => j > i && !z.st), m = n < 0 ? sr.z.findIndex(z => !z.st) : n;
      if (m >= 0) { (haupt.querySelector(`#d-${m}`) || haupt.querySelector(`[data-dwahl^="${m}:"]`))?.focus(); return; }
      aktiv = -1;
      tastatur();
      haupt.querySelector('.d-ergebnis')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }

    // ---------- Ansichten ----------

    const aufgabeHtml = q => [q.t && tx(q.t), q.tex && setze(q.tex), Array.isArray(q.f) ? setze(`\\left\\{\\begin{aligned}${q.f.map(f => E.satzTex(f).replace('=', '&=')).join(' \\\\ ')}\\end{aligned}\\right.`)
      : q.f && !q.tex && setze(E.satzTex(q.f))].filter(Boolean).join(' ');
    const loesungHtml = q => (q.a.art === 'wahl' ? tx(q.a.optionen[q.a.ok]) : setze(E.loesungTex(q.a)) + (q.a.nach ? ` ${tx(q.a.nach)}` : ''));
    const wegHtml = q => q.w.map(w => `<li>${w.includes('$') || !/[=<>]/.test(w) ? tx(w) : setze(E.satzTex(w))}</li>`).join('');
    const vorHtml = a => (a.vor || (a.name && a.art !== 'intervall') ? `<span class="d-vor">${a.vor ? tx(a.vor) : setze(`${a.name} =`)}</span>` : '');

    function feldHtml(q, i) {
      const z = sr.z[i], a = q.a;
      if (a.art === 'wahl') {
        return `<div class="d-wahl" role="group" aria-label="Antwort ${BU[i]}">${a.optionen.map((o, j) => `<button type="button" class="chip" data-dwahl="${i}:${j}"${z.st || (z.v && z.t === String(j)) ? ' disabled' : ''}${z.st && j === a.ok ? ' data-richtig' : ''}>${tx(o)}</button>`).join('')}</div>`;
      }
      if (z.st) return '';
      return `<form class="d-feld" data-dform="${i}">${vorHtml(a)}<input id="d-${i}" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"${finger ? ' inputmode="none"' : ''} aria-label="Antwort ${BU[i]}" aria-describedby="d-m-${i}" value="${esc(z.t)}">${a.nach ? `<span class="d-nach">${tx(a.nach)}</span>` : ''}<button class="knopf zweit d-ok" aria-label="Antwort ${BU[i]} prüfen">${ic('check')}</button></form>
<p class="d-vorschau" id="d-v-${i}" aria-hidden="true"></p>`;
    }
    function itemHtml(q, i) {
      const z = sr.z[i];
      const urteil = { ok: 'Richtig', zweiter: 'Richtig im zweiten Versuch', nein: 'Die Lösung' }[z.st];
      return `<li class="d-aufgabe${z.st ? ` ${z.st}` : ''}" data-schluessel="d-${sr.keim}-${i}"><span class="d-nr" aria-hidden="true">${z.st === 'ok' || z.st === 'zweiter' ? ic('check') : BU[i]}</span><div class="d-inhalt">
${sr.k === 'gemischt' ? `<p class="leise d-auftrag">${auftrag(q.k, q.n)}</p>` : ''}<p class="d-text">${aufgabeHtml(q)}</p>${feldHtml(q, i)}
<p class="d-meldung" id="d-m-${i}" role="status">${z.st ? `<b>${urteil}:</b> ${loesungHtml(q)}` : esc(z.m)}</p>
${!z.st && z.v ? `<div class="knopfreihe"><button type="button" class="knopf zweit klein" data-dloes="${i}">${ic('eye')} Lösung zeigen</button></div>` : ''}
${z.st && q.w.length ? `<details class="co d-weg"${z.st === 'nein' ? ' open' : ''}><summary><span class="co-frage">Weg</span></summary><div class="co-inhalt"><ol class="weg${q.w.length < 2 ? ' einer' : ''}">${wegHtml(q)}</ol></div></details>` : ''}
</div></li>`;
    }

    function zeigeSerie() {
      const o = SE.MACHT[sr.k], misch = sr.k === 'gemischt', da = sr.z.filter(z => z.st).length, ende = da === sr.z.length, g = gut();
      const auf = !misch && sr.n < 3 && g >= SITZT;
      const neu = `<button class="knopf${auf ? ' zweit' : ' akzent'}" data-dneu>${ic('rotate-ccw')} Neue Serie</button>`;
      zeichne('drill-serie', `<div class="wrap"><div class="trainer drill">
<div class="q-kopf"><a class="knopf zweit klein" href="#drill">${ic('arrow-left')} Alle Arten</a><span class="leise zahl">${da} von ${sr.z.length}</span></div>
<header class="seitenkopf"><h1>${misch ? 'Gemischt wiederholen' : esc(o.t)}</h1>${misch ? '<p>Von jeder fälligen Art eine Aufgabe.</p>' : ''}</header>
${misch ? '' : `<div class="d-niveaus" role="group" aria-label="Niveau" data-gleiten>${[1, 2, 3].map(n => `<button type="button" data-dniveau="${n}" aria-pressed="${n === sr.n}">${n} ${NIVEAU[n]}${sitzt(sr.k, n) ? `<span class="d-haken">${ic('check')}<span class="sr-only">sitzt</span></span>` : ''}</button>`).join('')}</div>
<p class="d-auftrag gross">${auftrag(sr.k, sr.n)}</p>
<details class="co co-tip d-tipp"><summary><span class="co-frage">Tipp</span></summary><div class="co-inhalt"><p>${tx(o.tipp)}</p></div></details>`}
<ol class="d-serie" data-fliessen>${sr.items.map(itemHtml).join('')}</ol>
${ende ? `<div class="d-ergebnis" role="status"><p class="urteil">${g} von ${sr.z.length} beim ersten Versuch.</p><p class="leise">${misch ? 'Richtige kommen später wieder, falsche schon morgen.' : g >= SITZT ? `Niveau ${sr.n} sitzt. Die Art kommt in zwei Tagen zur Wiederholung.` : `Ab ${SITZT} von ${ANZAHL} sitzt das Niveau.`}</p></div>
<div class="q-unten rechts">${misch ? `<a class="knopf akzent" href="#drill">Zur Übersicht ${ic('arrow-right')}</a>` : `${neu}${auf ? `<button class="knopf akzent" data-dniveau="${sr.n + 1}">Niveau ${sr.n + 1} ${ic('arrow-right')}</button>` : ''}`}</div>`
        : `<div class="knopfreihe d-neben">${misch ? '' : `<button type="button" class="knopf zweit klein" data-dneu>${ic('rotate-ccw')} Andere Zahlen</button>`}<button type="button" class="knopf zweit klein" data-ddruck>${ic('printer')} Drucken</button></div>`}
<section class="d-druck" aria-hidden="true"><h2>Lösungen</h2><ol>${sr.items.map(q => `<li>${loesungHtml(q)}</li>`).join('')}</ol></section>
</div></div>`);
      if (finger) tastatur();
    }

    const punkteHtml = k => `<span class="serie" aria-hidden="true">${[1, 2, 3].map(n => `<i${sitzt(k, n) ? ' class="v"' : ''}></i>`).join('')}</span>`;
    // nur: die Themen eines Kapitels (#drill/kapitel-2) stehen offen, sonst das erste
    function zeigeUebersicht(nur) {
      sr = null;
      aktiv = -1;
      const f = faellig().length, T = themen(), l = sp.lauf, offen = l && art(l.k) && l.z?.some(z => !z.st) && l.z.some(z => z.st);
      if (!T.length) { zeichne('drill', `<div class="wrap">${uebenWahl('drill')}<header class="seitenkopf"><h1>Drill</h1></header>${themenLeer('Drill-Aufgaben')}</div>`); return; }
      const ohne = D().trainer.themen.filter(t => imThema(t) && !alle().some(a => a.th === t.id));
      zeichne('drill', `<div class="wrap"><div class="trainer drill">
${uebenWahl('drill')}<header class="seitenkopf"><h1>Drill</h1><p>Eine Aufgabenart, acht Aufgaben, drei Niveaus. Du tippst die Antwort, die Seite prüft sie sofort.</p>${themenLink()}</header>
${f ? `<div class="co co-check"><p class="co-titel">${f} ${f === 1 ? 'Art ist' : 'Arten sind'} heute dran</p><p>Was sitzt, kommt nach 2, 7, 21 und 60 Tagen wieder.</p><div class="knopfreihe"><a class="knopf akzent" href="#drill/gemischt" data-magnet>${ic('rotate-ccw')} Gemischt wiederholen</a></div></div>` : ''}
${offen ? `<div class="knopfreihe"><a class="knopf zweit" href="#drill/${esc(l.k)}/${l.n}">Weiter: ${esc(art(l.k).t)}, Niveau ${l.n} ${ic('arrow-right')}</a></div>` : ''}
${T.map((t, i) => { const a = arten().filter(x => x.th === t.id), s = a.reduce((x, y) => x + [1, 2, 3].filter(n => sitzt(y.k, n)).length, 0);
        return `<details class="co d-thema"${(nur ? nur.has(t.id) : i === 0) ? ' open' : ''}><summary><span class="co-frage">${t.name}</span><span class="leise zahl">${s} von ${a.length * 3}</span></summary><div class="co-inhalt"><ul class="liste">${a.map(x => `<li><a class="zeile d-zeile" href="#drill/${esc(x.k)}/${naechstes(x.k)}"><span class="text"><span class="name">${esc(x.t)}</span></span>${punkteHtml(x.k)}<span class="sr-only">${[1, 2, 3].filter(n => sitzt(x.k, n)).length} von 3 Niveaus sitzen</span><span class="pfeil">${ic('arrow-right')}</span></a></li>`).join('')}</ul></div></details>`; }).join('')}
<p class="leise">Die Punkte zeigen die drei Niveaus. Ab ${SITZT} von ${ANZAHL} beim ersten Versuch sitzt ein Niveau.${ohne.length ? ` In Bearbeitung: ${ohne.map(t => t.name).join(', ')}.` : ''}</p>
</div></div>`);
    }

    // ---------- Tastatur am Handy ----------
    // Die Tastatur des Handys hat Hoch, Wurzel und Klammern weit hinten. Darum eine eigene, mit den Zeichen dieser Serie.

    const ZEICHEN = { sqrt: '√', pi: 'π', 'e^': 'e', 'ln(': 'ln(', 'sin(': 'sin(', 'cos(': 'cos(', 'tan(': 'tan(' };
    function sonder() {
      const a = sr.items[aktiv]?.a, gleiche = sr.items.filter(q => q.a.art === a.art);
      const text = JSON.stringify(gleiche.map(q => [q.a.s, sr.k === 'gemischt' ? '' : q.f]));
      const extra = Object.keys(ZEICHEN).filter(z => text.includes(z)).map(z => ZEICHEN[z]);
      const nam = a.art === 'term' ? [...new Set(gleiche.flatMap(q => [...E.variablen(E.lies(q.a.s))]).concat(a.vars || []))].sort() : [];
      return [...nam, ...extra, ...({ liste: [';', 'keine'], punkt: [';'], intervall: ['[', ']', ';', '∞', '∪', 'keine'], text: ['A', 'B', 'C', 'D', 'E', 'F'] }[a.art] || [])];
    }
    const GRUND = ['7', '8', '9', '/', '⌫', '4', '5', '6', '·', '(', '1', '2', '3', '−', ')', '0', '.', '+', '^', '✓'];
    const NAME = { '⌫': 'Löschen', '✓': 'Prüfen', '^': 'hoch', '/': 'geteilt durch', '·': 'mal', '−': 'minus', '√': 'Wurzel', '∞': 'unendlich', '∪': 'vereinigt mit' };
    // Hängt fest an der Seite statt in der Ansicht: Sie bleibt stehen, während die Serie nach jeder Antwort neu zeichnet
    let k = null, tasten = '';
    function tastatur() {
      const an = finger && aktiv >= 0 && Boolean(sr) && !sr.z[aktiv].st;
      document.documentElement.classList.toggle('d-tippt', an);
      if (!an) { if (k) k.hidden = true; return; }
      if (!k) {
        k = Object.assign(document.createElement('div'), { id: 'd-tasten', className: 'd-tasten' });
        k.setAttribute('role', 'group');
        k.setAttribute('aria-label', 'Rechentastatur');
        k.addEventListener('click', e => { const b = e.target.closest('[data-dtaste]'); if (b) taste(b.dataset.dtaste); });
        document.body.append(k);
      }
      const neu = `<div class="d-sonder">${sonder().map(t => `<button type="button" data-dtaste="${esc(t)}"${NAME[t] ? ` aria-label="${NAME[t]}"` : ''}>${esc(t)}</button>`).join('')}</div><div class="d-grund">${GRUND.map(t => `<button type="button" data-dtaste="${t}"${NAME[t] ? ` aria-label="${NAME[t]}"` : ''}${t === '✓' ? ' class="akzent"' : ''}>${t}</button>`).join('')}</div>`;
      if (neu !== tasten) k.innerHTML = tasten = neu;
      k.hidden = false;
    }
    function taste(t) {
      const el = haupt.querySelector(`#d-${aktiv}`);
      if (!el) return;
      if (t === '✓') { el.form.requestSubmit(); return; }
      const [a, b] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
      if (t === '⌫') el.setRangeText('', a === b ? Math.max(0, a - 1) : a, b, 'end');
      else if (t === 'keine') el.value = 'keine';
      else el.setRangeText(t, a, b, 'end');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // ---------- Bedienung ----------

    haupt.addEventListener('submit', e => {
      const f = e.target.closest('[data-dform]');
      if (!f || !sr) return;
      e.preventDefault();
      pruefe(+f.dataset.dform, f.querySelector('input').value);
    });
    haupt.addEventListener('input', e => {
      const m = /^d-(\d)$/.exec(e.target.id || '');
      if (!m || !sr) return;
      const i = +m[1], v = E.vorschau(e.target.value, sr.items[i].a), z = haupt.querySelector(`#d-v-${i}`);
      sr.z[i].t = e.target.value;
      if (z && v !== null) z.innerHTML = setze(v); else if (z && !e.target.value.trim()) z.textContent = '';
    });
    haupt.addEventListener('focusin', e => {
      const m = /^d-(\d)$/.exec(e.target.id || '');
      if (!m || !sr) return;
      aktiv = +m[1];
      if (finger) { tastatur(); requestAnimationFrame(() => e.target.closest('.d-aufgabe')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); }
    });
    // Tippt jemand neben Feld und Tastatur, geht die Tastatur zu
    document.addEventListener('pointerdown', e => {
      if (e.target.closest?.('.d-tasten')) { e.preventDefault(); return; }
      if (aktiv >= 0 && finger && !e.target.closest?.('.d-feld')) { aktiv = -1; tastatur(); }
    });
    haupt.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !sr) return;
      const d = b.dataset;
      if (d.dwahl) { const [i, j] = d.dwahl.split(':'); pruefe(+i, j); }
      else if (d.dloes) { const z = sr.z[+d.dloes]; z.st = 'nein'; z.m = ''; if (fertig()) werte(); else merke(); zeigeSerie(); weiter(+d.dloes); }
      else if (d.dniveau) { const ziel = `#drill/${sr.k}/${d.dniveau}`; if (location.hash === ziel) return; location.hash = ziel; }
      else if ('dneu' in d) { beginne(sr.k, sr.n, true); zeigeSerie(); scrollTo({ top: 0, behavior: 'smooth' }); }
      else if ('ddruck' in d) wurzel.print();
    });

    return {
      zeige(pfad) {
        const [k, n] = pfad.split('/');
        const kap = k.match(/^kapitel-(\d+)$/);
        if (kap && trainerIm) { zeigeUebersicht(new Set(trainerIm(+kap[1]).map(t => t.id))); return; }
        if (k === 'gemischt' && (faellig().length || sp.lauf?.k === k)) { beginne(k, 0, sp.lauf?.k !== k || sp.lauf.z.every(z => z.st)); zeigeSerie(); }
        else if (art(k) && SE.MACHT[k]) { const m = [1, 2, 3].includes(+n) ? +n : naechstes(k); beginne(k, m, sp.lauf?.k === k && sp.lauf.n === m && sp.lauf.z.every(z => z.st)); zeigeSerie(); }
        else zeigeUebersicht();
      },
      verlasse() { aktiv = -1; tastatur(); },
    };
  }

  wurzel.ViaDrill = { ansicht, SITZT };
})(globalThis);
