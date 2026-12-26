// Einstufungstest und Lernplan des Lernportals (nach dem Vorbild von portal/web).
// Nur Rechnen, keine Ansicht: app.js zeigt an, der Bau und die Tests rufen die Funktionen direkt auf.
//
// Einstufung: pro Thema eine Aufgabe aus Stufe 1 des Trainers, ohne Hilfe gelöst folgt eine aus Stufe 2.
// Ergebnis pro Thema: 0 Einsteigen, 1 Festigen, 2 Sicher.
// Lernplan: aus Datum, Stoff (Kapitel), Stunden pro Woche, Lerntagen und dem Niveau pro Thema entstehen Aufgaben in der
// Reihenfolge der Unterlagen, Wiederholungen nach 3 und 10 Tagen und eine Schlussphase (Generalprobe, Test, Fallen).
(function (wurzel, fabrik) {
  const api = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaPlan = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NIVEAU = ['Einsteigen', 'Festigen', 'Sicher'];
  const NIVEAU_TEXT = [
    'Grundlagen fehlen noch: Erklärkarte lesen, mit Stufe 1 beginnen.',
    'Grundlagen sitzen: mit Stufe 2 Prüfungsaufgaben üben.',
    'Sitzt: nur noch kurz wiederholen.',
  ];

  // ---------- Datum als «JJJJ-MM-TT» ----------
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tag = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
  const plus = (s, n) => { const d = tag(s); d.setDate(d.getDate() + n); return ymd(d); };
  const tage = (a, b) => Math.round((tag(b) - tag(a)) / 864e5);
  const wochentag = s => tag(s).getDay();

  // ---------- Einstufungstest ----------
  /** Neuer Test über die Themen (Reihenfolge der Unterlagen) */
  function testNeu(themen) {
    return { offen: themen.map(t => ({ thema: t.id, stufe: 1 })), erg: {}, von: themen.length, start: Date.now() };
  }
  /** Eine Antwort buchen: ok heisst ohne Hilfe im ersten Versuch gelöst */
  function testBuchen(test, thema, stufe, ok) {
    if (stufe === 1 && ok) test.offen.unshift({ thema, stufe: 2 });
    else test.erg[thema] = stufe === 1 ? 0 : ok ? 2 : 1;
    return test;
  }
  /** Fertige Themen, von allen */
  const testStand = test => ({ fertig: Object.keys(test.erg).length, von: test.von });

  // ---------- Lernplan ----------
  // Minuten pro Aufgabe wie im Portal; stufe sagt, womit der Trainer startet (null: keine Trainer-Aufgabe)
  function aufgaben(themen, nv, cfg, proben) {
    const haupt = [], wdh = [], schluss = [];
    for (const t of themen.filter(x => cfg.kap.includes(x.kap))) {
      const l = t.id in nv ? nv[t.id] : cfg.grund;
      const a = (id, txt, min, stufe, nach) => ({ id: `${t.id}:${id}`, tid: t.id, txt, min, stufe, ...(nach ? { nach } : {}) });
      if (l === 0) haupt.push(a('s1', 'Erklärkarte lesen, Trainer Stufe 1: 3 bis 5 Aufgaben', 35, 1));
      if (l <= 1) haupt.push(a('s2', l === 0 ? 'Trainer Stufe 2: 3 bis 5 Aufgaben' : 'Erklärkarte überfliegen, Trainer Stufe 2: 3 bis 5 Aufgaben', 40, 2));
      if (l <= 1 && t.s3) haupt.push(a('s3', 'Trainer Stufe 3: eine Aufgabenkette', 30, 3));
      if (l === 2) haupt.push(a('w0', 'Kurz prüfen: zwei Aufgaben in Stufe 2', 15, 2));
      if (l <= 1) {
        wdh.push(a('w1', 'Wiederholen: zwei Aufgaben in Stufe 1', 15, 1, 3));
        wdh.push(a('w2', 'Nochmals wiederholen: zwei Aufgaben in Stufe 2', 15, 2, 10));
      }
    }
    if (cfg.art === 'pruefung') {
      for (const g of proben) schluss.push({ id: `gp:${g.id}`, txt: `${g.titel} unter Zeit schreiben, danach Durchsicht`, min: g.minuten + 30, quiz: g.id });
      schluss.push({ id: 'test', txt: 'Einstufungstest wiederholen, schwächste Themen nachüben', min: 45, ziel: 'einstufung' });
      schluss.push({ id: 'schluss', txt: 'Fallen durchlesen, nichts Neues mehr', min: 30, ziel: 'fallen' });
    } else schluss.push({ id: 'test', txt: 'Einstufungstest wiederholen: Ziel erreicht?', min: 25, ziel: 'einstufung' });
    return { haupt, wdh, schluss };
  }

  /**
   * Plan bis zum Datum (Prüfung: bis zum Vortag). cfg: { art: 'pruefung' | 'ziel', datum, start, stunden, tage (0 So
   * bis 6 Sa), kap, grund }. erledigt: { id: true } fällt weg. Ergebnis: { tage: [{ d, a: [...] }], bedarf, verf, knapp }
   */
  function plane(themen, nv, cfg, proben, erledigt = {}) {
    const A = aufgaben(themen, nv, cfg, proben);
    const offen = x => !erledigt[x.id];
    const haupt = A.haupt.filter(offen), wdh = A.wdh.filter(offen), schluss = A.schluss.filter(offen);
    const ende = cfg.art === 'pruefung' ? plus(cfg.datum, -1) : cfg.datum, tg = [];
    for (let d = cfg.start; d <= ende; d = plus(d, 1)) if (cfg.tage.includes(wochentag(d))) tg.push({ d, a: [], min: 0 });
    const summe = l => l.reduce((s, x) => s + x.min, 0);
    const bedarf = summe(haupt) + summe(wdh) + summe(schluss);
    if (!tg.length) return { tage: [], bedarf, verf: 0, knapp: true };
    const cap = cfg.stunden * 60 / cfg.tage.length, verf = Math.round(cap * tg.length);
    // Schlussphase von hinten reservieren
    const schlussMin = summe(schluss);
    let r = tg.length, res = 0;
    while (r > 0 && (res < schlussMin || tg.length - r < Math.min(schluss.length, 2))) { r--; res += cap; }
    if (r < 1 && tg.length > 1) r = 1;
    const vorn = tg.slice(0, r), hinten = tg.slice(r);
    const legen = (t, x) => { t.a.push(x); t.min += x.min; };
    const warte = [], gelegt = new Set();
    // Themen mit erledigten Hauptaufgaben (neu verteilt oder geändert): ihre offenen Wiederholungen bleiben im Plan,
    // die erste ab sofort, die zweite eine Woche später
    const nochNeu = new Set(haupt.map(x => x.tid));
    for (const w of wdh.filter(z => !nochNeu.has(z.tid))) { gelegt.add(w.id); warte.push({ ...w, ab: plus(cfg.start, w.nach - 3) }); }
    let mi = 0;
    // Zu knapp: Tage gleichmässig dichter füllen statt Themen hinten anzuhängen
    const cm = Math.max(cap, vorn.length ? summe(haupt) / vorn.length : cap);
    for (const t of vorn) {
      for (let j = 0; j < warte.length;) {
        const w = warte[j];
        if (w.ab <= t.d && (t.min === 0 || t.min + w.min <= cm * 1.25)) { legen(t, w); warte.splice(j, 1); } else j++;
      }
      while (mi < haupt.length && (t.min === 0 || t.min + haupt[mi].min <= cm * 1.1)) {
        const x = haupt[mi++];
        legen(t, x);
        for (const w of wdh.filter(z => z.tid === x.tid && !gelegt.has(z.id))) { gelegt.add(w.id); warte.push({ ...w, ab: plus(t.d, w.nach) }); }
      }
    }
    let knapp = false;
    if (mi < haupt.length) { knapp = true; haupt.slice(mi).forEach(x => legen(vorn.length ? vorn[vorn.length - 1] : tg[0], x)); }
    const ziel = hinten.length ? hinten : [tg[tg.length - 1]];
    schluss.forEach((x, j) => legen(x.id === 'schluss' ? ziel[ziel.length - 1] : ziel[Math.min(j, Math.max(0, ziel.length - 2))], x));
    for (const w of warte) {
      const t = ziel.find(z => z.d >= w.ab && z.min + w.min <= cap * 1.25 && !z.a.some(a => a.id === 'schluss'));
      if (t) legen(t, w);
    }
    if (bedarf > verf * 1.05) knapp = true;
    const ohne = ({ ab, nach, ...x }) => x;
    return { tage: tg.filter(t => t.a.length).map(t => ({ d: t.d, a: t.a.map(ohne) })), bedarf, verf, knapp };
  }

  /** Stunden schön: «2.5 h», ab 10 h ganz */
  const stunden = min => { const h = min / 60; return `${h < 10 ? Math.round(h * 2) / 2 : Math.round(h)} h`; };

  return { NIVEAU, NIVEAU_TEXT, ymd, plus, tage, testNeu, testBuchen, testStand, aufgaben, plane, stunden };
});
