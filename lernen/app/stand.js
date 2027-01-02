// «Mein Stand» im Lernportal (Auftrag 86): rechnet aus den Daten, die das Modul schon in diesem Browser hat, wo man
// steht, was erledigt ist, was gut läuft, was hakt und was als Nächstes dran ist. Nur Rechnen, keine Ansicht: app.js
// zeichnet, die Tests rufen die Funktionen direkt auf. Nichts geht ins Netz.
//
// Neu gespeichert wird nur die Lernzeit je Tag (lernen-<kürzel>-lernzeit, { 'JJJJ-MM-TT': Sekunden }), siehe zeitBuchen.
(function (wurzel, fabrik) {
  const api = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaStand = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Datum als «JJJJ-MM-TT» ----------
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tag = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
  const plus = (s, n) => { const d = tag(s); d.setDate(d.getDate() + n); return ymd(d); };
  const tage = (a, b) => Math.round((tag(b) - tag(a)) / 864e5);

  // ---------- Lernzeit ----------
  const BEHALTEN = 120; // Tage; das Raster zeigt 12 Wochen
  /** Sekunden auf einen Tag buchen; ältere Tage als BEHALTEN fallen weg. Gibt ein neues Objekt zurück. */
  function zeitBuchen(zeit, iso, sek) {
    const z = { ...(zeit && typeof zeit === 'object' ? zeit : {}) };
    if (sek > 0) z[iso] = Math.round((z[iso] || 0) + sek);
    const grenze = plus(iso, -BEHALTEN);
    for (const d of Object.keys(z)) if (d < grenze || !(z[d] > 0)) delete z[d];
    return z;
  }
  /** Minuten in den letzten n Tagen bis und mit heute */
  const minutenIn = (zeit, heute, n) => Math.round(Object.entries(zeit || {})
    .filter(([d]) => d <= heute && d > plus(heute, -n)).reduce((s, [, v]) => s + v, 0) / 60);
  // Stufen des Rasters nach Minuten am Tag: 0 nichts, 1 bis 15, 2 bis 30, 3 bis 60, 4 mehr
  const STUFEN = [15, 30, 60];
  const stufe = min => (min <= 0 ? 0 : 1 + STUFEN.filter(g => min >= g).length);
  /** 12 Wochen, Montag bis Sonntag, die letzte Woche endet heute (Tage danach fehlen) */
  function raster(zeit, heute, wochen = 12) {
    const wt = (tag(heute).getDay() + 6) % 7; // Montag 0
    const von = plus(heute, -wt - 7 * (wochen - 1));
    const liste = [];
    for (let d = von; d <= heute; d = plus(d, 1)) {
      const min = Math.round((zeit?.[d] || 0) / 60);
      liste.push({ d, min, stufe: stufe(min) });
    }
    return liste;
  }

  // ---------- Themen ----------
  const hat = (x, id) => Array.isArray(x?.th) && x.th.includes(id);
  /** Was je Thema vorliegt: Karten und Formeln (gesehen, sicher, auf Nochmal), Trainer (Aufgaben, ohne Hilfe), Fehler */
  function jeThema(e) {
    const boxen = e.boxen || {};
    const quizTh = new Map();
    for (const q of e.quiz || []) for (const f of q.fragen || []) quizTh.set(`${q.id}:${f.nr}`, f.th || []);
    const karteTh = new Map([...(e.karten || []), ...(e.formeln || [])].map(k => [k.id, k.th || []]));
    const trainerTh = new Map((e.trainer || []).map(t => [t.id, t.th || []]));
    const fehlerTh = [
      ...(e.fehler || []).map(f => (f.art === 'quiz' ? quizTh.get(`${f.quiz}:${f.nr}`) : karteTh.get(f.id)) || []),
      ...Object.values(e.trainerFehler || {}).map(f => trainerTh.get(f.thema) || []),
    ];
    return (e.themen || []).map(th => {
      const z = { id: th.id, name: th.name, kapitel: th.kapitel, gesehen: 0, sicher: 0, nochmal: 0, n: 0, ok: 0, fehler: 0 };
      for (const k of [...(e.karten || []), ...(e.formeln || [])]) {
        if (!hat(k, th.id) || !boxen[k.id]?.t) continue;
        const b = boxen[k.id].b ?? 0;
        z.gesehen++;
        if (b >= 3) z.sicher++;
        if (b === 1) z.nochmal++;
      }
      for (const t of e.trainer || []) {
        if (!hat(t, th.id)) continue;
        for (const s of Object.values(e.fort?.[t.id] || {})) { z.n += s.n || 0; z.ok += s.ok || 0; }
      }
      z.fehler = fehlerTh.filter(l => l.includes(th.id)).length;
      return z;
    });
  }
  const pro = (a, b) => Math.round(100 * a / b);
  /** Warum ein Thema hakt, kurz */
  function grundNicht(z) {
    const g = [];
    if (z.fehler) g.push(z.fehler === 1 ? '1 offener Fehler' : `${z.fehler} offene Fehler`);
    if (z.n >= 2 && z.ok / z.n < 0.5) g.push(`Trainer ${pro(z.ok, z.n)} % ohne Hilfe`);
    if (z.nochmal) g.push(z.nochmal === 1 ? '1 Karte auf Nochmal' : `${z.nochmal} Karten auf Nochmal`);
    return g.join(', ');
  }
  function grundGut(z) {
    const g = [];
    if (z.gesehen) g.push(`${z.sicher} von ${z.gesehen} Karten sicher`);
    if (z.n) g.push(`Trainer ${pro(z.ok, z.n)} % ohne Hilfe`);
    return g.join(', ');
  }
  // Hakt: offene Fehler, im Trainer unter der Hälfte ohne Hilfe (ab zwei Aufgaben) oder Karten auf Nochmal.
  // Läuft gut: etwas gelernt, kein Fehler offen, mindestens 80 Prozent der gesehenen Karten sicher und im Trainer
  // mindestens 80 Prozent ohne Hilfe. Je höchstens fünf, die deutlichsten zuerst.
  const hakt = z => z.fehler > 0 || (z.n >= 2 && z.ok / z.n < 0.5) || z.nochmal > 0;
  const gut = z => (z.gesehen || z.n) && !hakt(z) && (!z.gesehen || z.sicher / z.gesehen >= 0.8) && (!z.n || z.ok / z.n >= 0.8);
  const gewichtNicht = z => 2 * z.fehler + z.nochmal + (z.n >= 2 && z.ok / z.n < 0.5 ? 3 : 0);

  // ---------- Erledigt ----------
  const letzte = a => (a.length ? Math.max(...a) : null);
  function erledigt(e) {
    const boxen = e.boxen || {};
    const gelernt = liste => (liste || []).map(k => boxen[k.id]).filter(b => b?.t);
    const k = gelernt(e.karten), f = gelernt(e.formeln);
    const laeufe = Object.values(e.ergebnisse || {}).flat().filter(r => r && r.max > 0);
    let aufgaben = 0;
    for (const st of Object.values(e.fort || {})) for (const s of Object.values(st || {})) aufgaben += s.n || 0;
    const zeiten = Object.values(e.zeiten || {}).flat().map(z => z[1] * 60000).filter(x => x > 0);
    const drill = Object.values(e.drill || {}).filter(s => (s?.s || []).some(p => p > 0)).length;
    // Aufgaben im Text, die man als gelöst markiert hat (lernen-<kürzel>-aufgaben { kennung: Zeit }, Auftrag 112)
    const geloest = Object.values(e.aufgaben || {}).filter(t => t > 0);
    return {
      aufgaben: { n: geloest.length, letzt: letzte(geloest) },
      karten: { n: k.length, letzt: letzte(k.map(b => b.t)) },
      formeln: { n: f.length, letzt: letzte(f.map(b => b.t)) },
      quiz: { n: laeufe.length, bestanden: laeufe.filter(r => r.p / r.max >= 0.8).length, letzt: letzte(laeufe.map(r => r.d).filter(Boolean)) },
      trainer: { n: aufgaben, letzt: letzte(zeiten) },
      drill: { n: drill },
      zeit: { sieben: minutenIn(e.zeit, e.heute, 7), achtundzwanzig: minutenIn(e.zeit, e.heute, 28) },
    };
  }

  // ---------- Lernplan ----------
  function planStand(plan, heute) {
    if (!plan || !Array.isArray(plan.tage)) return null;
    const ok = plan.erledigt || {};
    const alle = plan.tage.flatMap(t => t.a.map(a => ({ ...a, d: t.d })));
    const offenAlt = alle.filter(a => !ok[a.id] && a.d < heute).map(a => a.d).sort()[0];
    const naechste = alle.filter(a => !ok[a.id]).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))[0] || null;
    return {
      fertig: alle.filter(a => ok[a.id]).length,
      von: alle.length,
      rueckstand: offenAlt ? tage(offenAlt, heute) : 0,
      naechste: naechste && { d: naechste.d, txt: naechste.txt, tid: naechste.tid ?? null, stufe: naechste.stufe ?? null },
    };
  }

  /**
   * Alles für die Ansicht. e: { heute, pruefung ('' ohne), gesamt (Prozent), kapitel [{ nr, name, p }], themen
   * [{ id, name, kapitel }], karten und formeln [{ id, th }], trainer [{ id, th }], quiz [{ id, fragen [{ nr, th }] }],
   * boxen, ergebnisse, fehler, trainerFehler, fort, zeiten (aus dem Trainer), drill (Stand je Art), plan, zeit, faellig }
   */
  function rechnen(e) {
    const bis = e.pruefung ? tage(e.heute, e.pruefung) : null;
    const th = jeThema(e);
    const nicht = th.filter(hakt).sort((a, b) => gewichtNicht(b) - gewichtNicht(a)).slice(0, 5).map(z => ({ ...z, grund: grundNicht(z) }));
    const gutL = th.filter(gut).sort((a, b) => (b.sicher + b.ok) - (a.sicher + a.ok)).slice(0, 5).map(z => ({ ...z, grund: grundGut(z) }));
    const plan = planStand(e.plan, e.heute);
    // Vorschlag: Prüfung in höchstens vier Wochen und ein Kapitel unter 30 Prozent, das schwächste zuerst
    const schwach = bis !== null && bis >= 0 && bis <= 28 ? [...(e.kapitel || [])].filter(k => k.p < 30).sort((a, b) => a.p - b.p)[0] : null;
    const erl = erledigt(e);
    const gelernt = erl.karten.n + erl.formeln.n + erl.quiz.n + erl.trainer.n + erl.drill.n + erl.aufgaben.n > 0 || erl.zeit.achtundzwanzig > 0;
    return {
      gelernt,
      wo: { bis, gesamt: e.gesamt || 0, kapitel: e.kapitel || [], plan },
      erledigt: erl,
      gut: gutL,
      nicht,
      naechst: { faellig: e.faellig || 0, plan: plan?.naechste || null, schwach: schwach || null },
      raster: raster(e.zeit, e.heute),
    };
  }

  // ---------- Als Text (Markdown, ohne Namen) ----------
  const datum = ms => { const d = new Date(ms); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
  const isoText = iso => { const d = tag(iso); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
  const minText = m => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
  function alsText(st, modul, heute, karteText = '') {
    const z = [`# Mein Stand: ${modul}`, '', `Stand vom ${isoText(heute)}`, '', '## Wo stehe ich', ''];
    if (st.wo.bis !== null) z.push(`- Prüfung: ${st.wo.bis < 0 ? 'vorbei' : st.wo.bis === 0 ? 'heute' : `in ${st.wo.bis} Tagen`}`);
    z.push(`- Sitzt: ${st.wo.gesamt} %`);
    for (const k of st.wo.kapitel) z.push(`  - Kapitel ${k.nr} ${k.name}: ${k.p} %`);
    if (st.wo.plan) z.push(`- Lernplan: ${st.wo.plan.fertig} von ${st.wo.plan.von} erledigt${st.wo.plan.rueckstand ? `, ${st.wo.plan.rueckstand} ${st.wo.plan.rueckstand === 1 ? 'Tag' : 'Tage'} im Rückstand` : ''}`);
    const e = st.erledigt, wann = x => (x ? `, zuletzt ${datum(x)}` : '');
    z.push('', '## Erledigt', '',
      `- Karten gelernt: ${e.karten.n}${wann(e.karten.letzt)}`,
      `- Formeln abgefragt: ${e.formeln.n}${wann(e.formeln.letzt)}`,
      `- Quiz und Generalproben: ${e.quiz.n}, davon ${e.quiz.bestanden} ab 80 %${wann(e.quiz.letzt)}`,
      `- Trainer-Aufgaben: ${e.trainer.n}${wann(e.trainer.letzt)}`,
      ...(e.aufgaben.n ? [`- Aufgaben im Text gelöst: ${e.aufgaben.n}${wann(e.aufgaben.letzt)}`] : []),
      `- Drill: ${e.drill.n} Aufgabenarten geübt`,
      `- Lernzeit: ${minText(e.zeit.sieben)} in 7 Tagen, ${minText(e.zeit.achtundzwanzig)} in 28 Tagen`);
    const liste = (titel, l) => { z.push('', `## ${titel}`, ''); if (!l.length) z.push('- noch nichts'); for (const t of l) z.push(`- ${t.name}: ${t.grund}`); };
    liste('Läuft gut', st.gut);
    liste('Läuft nicht', st.nicht);
    z.push('', '## Als Nächstes', '', `- Heute fällig: ${st.naechst.faellig}`);
    if (st.naechst.plan) z.push(`- Lernplan (${isoText(st.naechst.plan.d)}): ${st.naechst.plan.txt}`);
    if (st.naechst.schwach) z.push(`- Vorschlag: Kapitel ${st.naechst.schwach.nr} ${st.naechst.schwach.name} (${st.naechst.schwach.p} %)`);
    if (karteText) z.push('', '## Könnenskarte', '', '```', karteText, '```');
    return z.join('\n') + '\n';
  }


  // ---------- Könnenskarte (Auftrag 106) ----------
  // Je Thema eine Stufe 0 bis 5, verdient aus Proben auf dem Gerät und gespeichert unter lernen-<kürzel>-koennen als
  // { thema: { s, t, b, f, falle } }: s Stufe, t Tag der letzten Buchung, b Stufe zu Beginn dieses Tages (eine Stufe
  // steigt am selben Tag höchstens um eins), f erfüllte Bedingungen, falle Fehler hintereinander in den Fallen.
  const KSTUFE = ['nie gehört', 'schon gehört', 'kann folgen', 'kann es mit Hilfe', 'kann es allein', 'kann es erklären'];
  // Bedingung und die Stufe, zu der sie gehört; sinkt die Stufe, gelten die Bedingungen darüber nicht mehr
  const BEDINGUNG = { l1: 1, l2: 2, l3: 3, p80: 4, w1: 4, gp: 5, w7: 5 };
  const kLeer = () => ({ s: 0, t: '', b: 0, f: {}, falle: 0 });
  function kZiel(f) {
    let t = f.l1 ? 1 : 0;
    if (f.l2) t = 2;
    if (f.l3) t = 3;
    if (f.p80 && f.w1) t = 4;
    if (f.p80 && f.w1 && f.gp && f.w7) t = 5;
    return t;
  }
  /**
   * Ein Ereignis buchen. e: { art, th: [Themen], ... }
   *   theorie                               Theorie geöffnet
   *   einstufung { nv: 0 | 1 | 2 }          Einsteigen, Festigen, Sicher
   *   karte { wie, faellig, abstand }       Karte oder Formel bewertet (gewusst, unsicher, nochmal)
   *   trainer { stufe, erg, faellig, abstand }  erg: sauber, tipp, zweiter, falsch
   *   quiz { anteil, falsch, gp }           Anteil der Punkte bei den Fragen des Themas, Zahl falscher Fragen
   *   falle { ok, abstand }                 Frage aus den Fallen wiederholt
   *   aufgabe                               Aufgabe im Text als gelöst markiert (wie eine Trainer-Aufgabe Stufe 1)
   * Gibt eine neue Karte zurück; die alte bleibt unverändert.
   */
  function koennenBuchen(karte, e, heute) {
    const neu = { ...(karte && typeof karte === 'object' ? karte : {}) };
    for (const id of e.th || []) {
      const st = { ...kLeer(), ...(neu[id] || {}) };
      st.f = { ...(st.f || {}) };
      if (st.t !== heute) { st.t = heute; st.b = st.s; }
      const senken = n => {
        st.s = Math.max(1, st.s - n);
        st.b = Math.min(st.b, st.s);
        for (const [k, stufe] of Object.entries(BEDINGUNG)) if (stufe > st.s) delete st.f[k];
      };
      const wdh = abstand => { if (abstand >= 1) st.f.w1 = true; if (abstand >= 7) st.f.w7 = true; };
      if (e.art === 'theorie') st.f.l1 = true;
      else if (e.art === 'einstufung') {
        st.f.l1 = true;
        if (e.nv >= 1) st.f.l2 = true;
        if (e.nv >= 2) st.f.l3 = true;
      } else if (e.art === 'karte') {
        if (e.faellig && e.wie === 'nochmal') senken(1);
        st.f.l1 = st.f.l2 = true;
        if (e.faellig && e.wie === 'gewusst') wdh(e.abstand);
      } else if (e.art === 'trainer') {
        const ok = e.erg === 'sauber';
        if (e.faellig && (e.erg === 'falsch' || e.erg === 'zweiter')) senken(1);
        if (ok || e.erg === 'tipp') st.f.l1 = st.f.l2 = true;
        if (ok && e.stufe >= 2) st.f.l3 = true;
        if (ok && e.stufe >= 3) st.f.p80 = true;
        if (ok && e.faellig) wdh(e.abstand);
      } else if (e.art === 'quiz') {
        if (e.falsch > 0) senken(1);
        st.f.l1 = true;
        if (e.anteil >= 0.6) st.f.l2 = st.f.l3 = true;
        if (e.anteil >= 0.8) st.f.p80 = true;
        if (e.gp && e.anteil >= 0.8) st.f.gp = true;
      } else if (e.art === 'aufgabe') {
        st.f.l1 = st.f.l2 = true;
      } else if (e.art === 'falle') {
        if (e.ok) { st.falle = 0; wdh(e.abstand); }
        else { st.falle = (st.falle || 0) + 1; senken(st.falle >= 2 ? 2 : 1); }
      }
      st.s = Math.max(st.s, Math.min(kZiel(st.f), st.b + 1));
      neu[id] = st;
    }
    return neu;
  }
  /** Was zur nächsten Stufe fehlt, als Satz */
  function kFehlt(st, mitTrainer) {
    const f = st?.f || {}, s = st?.s || 0;
    if (s === 0) return 'Stufe 1 bekommst du, wenn du die Theorie öffnest oder ein Quiz zum Thema machst.';
    if (s === 1) return mitTrainer ? 'Stufe 2: eine Karte lernen oder eine Trainer-Aufgabe in Stufe 1 lösen.' : 'Stufe 2: eine Karte oder Formel des Themas lernen.';
    if (s === 2) return mitTrainer ? 'Stufe 3: eine Trainer-Aufgabe in Stufe 2 ohne Tipp oder ein Quiz zum Thema mit 60 Prozent.' : 'Stufe 3: ein Quiz zum Thema mit 60 Prozent.';
    if (s === 3) {
      const teile = [!f.p80 && (mitTrainer ? 'ein Quiz zum Thema mit 80 Prozent oder eine Trainer-Aufgabe in Stufe 3 ohne Tipp' : 'ein Quiz zum Thema mit 80 Prozent'),
        !f.w1 && 'eine fällige Wiederholung nach mindestens einem Tag bestehen'].filter(Boolean);
      return `Stufe 4: noch ${teile.length ? teile.join(', und ') : 'einen Tag warten (höchstens eine Stufe am Tag)'}.`;
    }
    if (s === 4) {
      const teile = [!f.gp && 'die Generalprobe mit 80 Prozent bei diesem Thema', !f.w7 && 'eine fällige Wiederholung nach mindestens sieben Tagen bestehen'].filter(Boolean);
      return `Stufe 5: noch ${teile.length ? teile.join(', und ') : 'einen Tag warten (höchstens eine Stufe am Tag)'}.`;
    }
    return 'Höchste Stufe. Sie hält, solange die Wiederholungen sitzen.';
  }
  /**
   * Die Karte für die Ansicht. themen [{ id, name, kapitel }], ziel 4 oder 5, gpBest: beste Generalprobe in Prozent
   * oder null. jetzt: das Thema mit der kleinsten Stufe über 0; gesamt: Anteil an der Zielstufe über alle Themen.
   */
  function koennenStand(karte, themen, { ziel = 4, mitTrainer = true, gpBest = null } = {}) {
    const zeilen = themen.map(t => {
      const st = karte?.[t.id];
      const s = st?.s || 0;
      return { ...t, s, wort: KSTUFE[s], fehlt: kFehlt(st, mitTrainer) };
    });
    const offen = zeilen.filter(z => z.s > 0 && z.s < ziel).sort((a, b) => a.s - b.s);
    const jetzt = (offen[0] || zeilen.filter(z => z.s > 0).sort((a, b) => a.s - b.s)[0] || null)?.id ?? null;
    const gesamt = zeilen.length ? Math.round(100 * zeilen.reduce((s, z) => s + Math.min(z.s, ziel), 0) / (ziel * zeilen.length)) : 0;
    const alleZiel = zeilen.length > 0 && zeilen.every(z => z.s >= ziel);
    const schwaechste = [...zeilen].sort((a, b) => a.s - b.s).slice(0, 3);
    return { zeilen, jetzt, gesamt, ziel, alleZiel, beherrscht: alleZiel && gpBest !== null && gpBest >= 80,
      aufZiel: zeilen.filter(z => z.s >= ziel).length, schwaechste };
  }
  // Karte als Text in der Form des Skills /tutor (Zeilen «Thema [Balken] n/5»), der sie mit «weiter ab:» einliest
  const balken = (n, von) => '█'.repeat(n) + '░'.repeat(von - n);
  function koennenText(ks, titel) {
    const breit = Math.min(40, Math.max(24, ...ks.zeilen.map(z => z.name.length + 2)));
    const linie = '-'.repeat(breit + 26);
    const z = [`Thema: ${titel}`.padEnd(breit + 12) + `gesamt: ${balken(Math.round(ks.gesamt / 10), 10)} ${ks.gesamt} %`, linie];
    for (const r of ks.zeilen) {
      const name = r.name.length > breit - 2 ? r.name.slice(0, breit - 3) + '…' : r.name;
      z.push(`${name.padEnd(breit)}[${balken(2 * r.s, 10)}]  ${r.s}/5  ${r.wort}${r.id === ks.jetzt ? '  <- jetzt' : ''}`);
    }
    z.push(linie, `Zielstufe ${ks.ziel}, ${ks.aufZiel} von ${ks.zeilen.length} Themen erreicht`);
    return z.join('\n');
  }

  return { KSTUFE, koennenBuchen, koennenStand, koennenText, kFehlt, ymd, plus, tage, zeitBuchen, minutenIn, stufe, raster, jeThema, rechnen, alsText, minText, BEHALTEN };
});
