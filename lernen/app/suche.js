// Suche über alle Module in der Übersicht: ein Feld unter dem Titel findet Thema, Formel, Abschnitt oder eine Seite zum
// Nachschlagen und führt genau an die Stelle. Das Verzeichnis (suche.json, gebaut von suche.mjs) lädt beim ersten Fokus.
// Bedienung wie im Menü «Alle Apps»: Umlaute und Gross und Klein egal, Pfeile gehen durch die Treffer, Enter öffnet den
// ersten, Escape leert und schliesst. Der Text bleibt im Verlauf (history.state): Zurück aus dem Modul zeigt die Suche
// wieder. Die Funktionen oben sind rein (ohne Seite) und für node:test als ViaSuche erreichbar.
(() => {
  const MAX = 5; // Treffer pro Modul, bevor «Alle N Treffer» kommt
  const MODUL = 4; // Art «Modul», Reihenfolge wie ARTEN in suche.mjs

  /** Klein, ohne Akzente; dazu für jedes Zeichen die Stelle im Original (für die Hervorhebung) */
  function norm(text) {
    let s = '';
    const stelle = [];
    const t = String(text);
    for (let i = 0; i < t.length; i++) {
      const n = t[i].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      for (const c of n) { s += c; stelle.push(i); }
    }
    return { s, stelle };
  }
  const woerter = q => norm(q).s.split(/\s+/).filter(Boolean);
  const wortAnfang = (s, i) => i === 0 || !/[\p{L}\p{N}]/u.test(s[i - 1]);

  /** Verzeichnis vorbereiten: normierte Texte einmal, nicht bei jedem Tastendruck */
  function vorbereiten(v) {
    return v.e.map(([modul, art, text, adresse, zusatz = '', stichworte = ''], nr) => ({
      nr, modul, art, text, adresse, zusatz, t: norm(text), z: norm(zusatz).s, w: norm(stichworte).s,
    }));
  }

  /**
   * Treffer für eine Eingabe: jedes Wort muss in Text, Zusatz oder Stichworten stehen, Reihenfolge egal. Punkte: im
   * Text am Wortanfang am meisten, dann im Text, dann im Zusatz. Ein Modul, das so heisst («ELE», «Analysis»), steht vor
   * allem anderen. Bei gleichen Punkten zuerst das Modul mit der nächsten Prüfung (rang: Modulnummer → Rang), dann
   * Thema vor Formel vor Abschnitt, dann wie im Verzeichnis.
   */
  function suchen(eintraege, q, rang = () => 0) {
    const w = woerter(q);
    if (!w.length) return [];
    const treffer = [];
    for (const e of eintraege) {
      let punkte = 0;
      let ok = true;
      for (const x of w) {
        const i = e.t.s.indexOf(x);
        if (i >= 0) {
          let anfang = wortAnfang(e.t.s, i);
          for (let j = i; !anfang && (j = e.t.s.indexOf(x, j + 1)) >= 0;) anfang = wortAnfang(e.t.s, j);
          punkte += anfang ? (i === 0 ? 6 : 4) : 2;
        } else if (e.z.includes(x)) punkte += 1;
        else if (e.w.includes(x)) punkte += 0.5;
        else { ok = false; break; }
      }
      if (ok) treffer.push({ e, punkte: e.art === MODUL && punkte >= 4 * w.length ? punkte + 100 : punkte });
    }
    treffer.sort((a, b) => b.punkte - a.punkte || rang(a.e.modul) - rang(b.e.modul) || a.e.art - b.e.art || a.e.nr - b.e.nr);
    return treffer.map(x => x.e);
  }

  /** Stellen der Wörter im Original, zusammengelegt: [[von, bis], ...] */
  function stellen(e, q) {
    const bereiche = [];
    for (const x of woerter(q)) {
      for (let i = e.t.s.indexOf(x); i >= 0; i = e.t.s.indexOf(x, i + 1)) {
        bereiche.push([e.t.stelle[i], e.t.stelle[i + x.length - 1] + 1]);
      }
    }
    bereiche.sort((a, b) => a[0] - b[0]);
    const zusammen = [];
    for (const b of bereiche) {
      const l = zusammen.at(-1);
      if (l && b[0] <= l[1]) l[1] = Math.max(l[1], b[1]); else zusammen.push([...b]);
    }
    return zusammen;
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function hervor(e, q) {
    let html = '', bis = 0;
    for (const [a, b] of stellen(e, q)) {
      html += `${esc(e.text.slice(bis, a))}<mark>${esc(e.text.slice(a, b))}</mark>`;
      bis = b;
    }
    return html + esc(e.text.slice(bis));
  }

  const rein = { norm, suchen, stellen, vorbereiten, hervor };
  if (typeof document === 'undefined') { globalThis.ViaSuche = rein; return; }

  // ---------- Seite ----------
  const feld = document.getElementById('modulsuche-feld');
  const box = document.getElementById('modulsuche-treffer');
  const status = document.getElementById('modulsuche-status');
  if (!feld || !box) return;
  let v = null; // Verzeichnis: { module, arten, eintraege }
  let laden = null;
  let offen = new Set(); // Module, deren Treffer ganz zu sehen sind
  let ansage = 0;

  function holen() {
    laden ||= fetch('suche.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { v = { ...d, eintraege: vorbereiten(d) }; })
      .catch(() => { laden = null; throw new Error('ohne Verzeichnis'); });
    return laden;
  }

  // Module mit eingetragener Prüfung (wie start.js) zuerst, die nächste ganz vorne
  function rangVon() {
    const heute = new Date().toISOString().slice(0, 10);
    const r = new Map();
    v.module.forEach((m, i) => {
      let d = '';
      try { d = JSON.parse(localStorage.getItem(`lernen-${m.k}-pruefung`))?.datum || ''; } catch { /* ohne Speicher */ }
      r.set(i, /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= heute ? Date.parse(d) / 864e5 : 1e6 + i);
    });
    r.set(-1, 2e6);
    return i => r.get(i) ?? 2e6;
  }

  function zeigen({ melden = true } = {}) {
    const q = feld.value;
    history.replaceState({ ...(history.state || {}), suche: q }, '');
    if (!q.trim()) {
      box.hidden = true;
      abgleich(box, '');
      status.textContent = '';
      offen = new Set();
      return;
    }
    if (!v) {
      holen().then(() => zeigen({ melden }), () => {
        box.hidden = false;
        abgleich(box, '<p class="ms-leer">Die Suche braucht einmal Netz, danach geht sie auch offline.</p>');
      });
      return;
    }
    const liste = suchen(v.eintraege, q, rangVon());
    box.hidden = false;
    if (!liste.length) {
      abgleich(box, '<p class="ms-leer">Nichts gefunden. Ein Wortanfang reicht («Effektiv»), Umlaute und Gross und Klein sind egal. '
        + 'Ganze Sätze aus den Kapiteln findet die Suche nicht, nur Themen, Formeln und Abschnitte.</p>');
      if (melden) ansagen('Nichts gefunden');
      return;
    }
    // nach Modul gruppiert, in der Reihenfolge des ersten Treffers
    const gruppen = new Map();
    for (const e of liste) {
      if (!gruppen.has(e.modul)) gruppen.set(e.modul, []);
      gruppen.get(e.modul).push(e);
    }
    abgleich(box, [...gruppen].map(([modul, es]) => {
      const m = v.module[modul];
      const kopf = m ? `<span class="ms-marke">${esc(m.m)}</span> ${esc(m.n)}` : 'Nachschlagen';
      const zeigt = offen.has(modul) ? es : es.slice(0, MAX);
      return `<section class="ms-gruppe" data-schluessel="g-${modul}" data-modul="${modul}" aria-label="${esc(m ? `${m.m}, ${m.n}` : 'Nachschlagen')}"><h2 class="ms-kopf">${kopf}</h2><ul class="ms-liste">${zeigt.map((e, i) =>
        `<li${i >= MAX ? ' class="auftritt"' : ''}><a class="ms-treffer" href="${esc(e.adresse)}"><span class="ms-art">${esc(v.arten[e.art])}</span>`
        + `<span class="ms-text">${hervor(e, q)}</span>${e.zusatz ? `<span class="ms-zusatz">${esc(e.zusatz)}</span>` : ''}</a></li>`).join('')}</ul>`
        + (zeigt.length < es.length ? `<button type="button" class="ms-alle" data-ms-alle="${modul}">Alle ${es.length} Treffer in ${esc(m ? m.m : 'Nachschlagen')}</button>` : '')
        + '</section>';
    }).join(''));
    if (melden) ansagen(`${liste.length} Treffer in ${gruppen.size} ${gruppen.size === 1 ? 'Bereich' : 'Bereichen'}`);
  }
  // Anzahl ruhig ansagen: erst, wenn eine Weile niemand tippt
  function ansagen(text) {
    clearTimeout(ansage);
    ansage = setTimeout(() => { status.textContent = text; }, 900);
  }

  feld.addEventListener('focus', () => { holen().catch(() => {}); }, { once: true });
  feld.addEventListener('input', () => { offen = new Set(); zeigen(); });
  box.addEventListener('click', e => {
    const k = e.target.closest('[data-ms-alle]');
    if (!k) return;
    const modul = +k.dataset.msAlle;
    offen.add(modul);
    zeigen({ melden: false });
    // Fokus auf den ersten neuen Treffer der Gruppe
    const ziel = box.querySelector(`.ms-gruppe[data-modul="${modul}"]`)?.querySelectorAll('.ms-treffer')[MAX];
    ziel?.focus({ preventScroll: true });
    ziel?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  // Tastatur: Pfeile zwischen Feld und Treffern, Enter im Feld öffnet den ersten, Escape leert oder geht zurück ins Feld
  document.addEventListener('keydown', e => {
    const imFeld = e.target === feld;
    const inBox = box.contains(e.target);
    if (!imFeld && !inBox) return;
    const ziele = [...box.querySelectorAll('.ms-treffer, .ms-alle')];
    const i = ziele.indexOf(e.target);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!ziele.length) return;
      e.preventDefault();
      const n = e.key === 'ArrowDown' ? (imFeld ? 0 : Math.min(i + 1, ziele.length - 1)) : (i <= 0 ? -1 : i - 1);
      (n < 0 ? feld : ziele[n]).focus();
    } else if (e.key === 'Enter' && imFeld) {
      const erster = box.querySelector('.ms-treffer');
      if (erster) { e.preventDefault(); erster.click(); }
    } else if (e.key === 'Escape') {
      if (inBox) { e.preventDefault(); feld.focus(); } else if (feld.value) { e.preventDefault(); feld.value = ''; zeigen(); }
    }
  });

  // Zurück aus einem Modul: die Suche steht wieder da (auch wenn der Browser die Seite neu lädt)
  function wiederherstellen() {
    const q = history.state?.suche;
    if (q && !feld.value) feld.value = q;
    if (feld.value) zeigen({ melden: false });
  }
  addEventListener('pageshow', wiederherstellen);
})();
