// Mündlich üben: Fragen ziehen, weiter zur nächsten, auswerten. Nur Rechnen, keine Ansicht: app.js zeigt an, die Tests
// rufen die Funktionen direkt auf.
//
// Ziehen: die Fragen der gewählten Themen, zuerst die fälligen (nach Plan), dann die neuen, dann die übrigen, innerhalb
// davon gemischt. Mit «aufteilen» (ele) kommen die Kapitel nacheinander und jedes bekommt gleich viel Zeit, sonst
// wechseln die Kapitel ab. Bewerten: alles gesagt wie «Gewusst», mindestens die Hälfte wie «Unsicher», sonst «Nochmal».
(function (wurzel, fabrik) {
  const api = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaMuendlich = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAUERN = [10, 20];

  const mischen = (a, zufall) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };

  /** Rang nach Plan: 0 fällig, 1 neu, 2 später fällig */
  const rang = (e, heute) => (!e ? 1 : e.f && e.f <= heute ? 0 : 2);

  /**
   * fragen: [{ id, kap, th }], wahl: Set der Themen oder null, stand: { id: { f } }, heute: 'JJJJ-MM-TT'
   * Ergebnis: { reihe: [id], teile: [{ kap, ab }] } (teile nur mit aufteilen, ab = erste Stelle in reihe)
   */
  function ziehen(fragen, { wahl = null, stand = {}, heute = '', aufteilen = false, zufall = Math.random } = {}) {
    const passt = fragen.filter(f => !wahl || !f.th || f.th.some(t => wahl.has(t)));
    const kaps = [...new Set(passt.map(f => f.kap))].sort((a, b) => a - b);
    const geordnet = kaps.map(k => {
      const g = passt.filter(f => f.kap === k);
      return [0, 1, 2].flatMap(r => mischen(g.filter(f => rang(stand[f.id], heute) === r), zufall)).map(f => f.id);
    });
    if (aufteilen && kaps.length > 1) {
      const teile = [];
      const reihe = [];
      kaps.forEach((k, i) => { teile.push({ kap: k, ab: reihe.length }); reihe.push(...geordnet[i]); });
      return { reihe, teile };
    }
    const reihe = [];
    for (let i = 0; geordnet.some(g => i < g.length); i++) for (const g of geordnet) if (i < g.length) reihe.push(g[i]);
    return { reihe, teile: [] };
  }

  /** Teil, der nach der Uhr dran ist: gleich viel Zeit pro Teil */
  const teilNachZeit = (lauf, jetzt) => {
    const n = lauf.teile.length;
    if (!n) return -1;
    return Math.min(n - 1, Math.floor(Math.max(0, jetzt - lauf.start) / (lauf.minuten * 60000 / n)));
  };
  const teilVon = (lauf, pos) => lauf.teile.reduce((t, x, i) => (pos >= x.ab ? i : t), -1);

  /**
   * Stelle der nächsten Frage oder -1 (keine mehr). Ist die Zeit des Teils um, springt sie an den Anfang des Teils,
   * der nach der Uhr dran ist; hat ein Teil keine Fragen mehr, geht es im nächsten weiter.
   */
  function naechste(lauf, jetzt) {
    let pos = lauf.pos + 1;
    const soll = teilNachZeit(lauf, jetzt);
    if (soll > teilVon(lauf, lauf.pos)) pos = Math.max(pos, lauf.teile[soll].ab);
    return pos < lauf.reihe.length ? pos : -1;
  }

  /** Bewertung für den Plan aus gesagten und möglichen Punkten */
  const wie = (gesagt, moeglich) => (moeglich && gesagt >= moeglich ? 'gewusst' : gesagt * 2 >= moeglich ? 'unsicher' : 'nochmal');

  /**
   * gestellt: [{ id, th: [Thema], n: Punkte, haken: [Stelle] }], ordnung: Themen-IDs in der Reihenfolge der Unterlagen
   * Ergebnis: { gesagt, moeglich, themen: [{ id, gesagt, moeglich }] }, das schwächste Thema zuerst
   */
  function auswerten(gestellt, ordnung = []) {
    const pro = new Map();
    let gesagt = 0, moeglich = 0;
    for (const f of gestellt) {
      const g = new Set(f.haken).size;
      gesagt += g; moeglich += f.n;
      const t = f.th[0] ?? '';
      const x = pro.get(t) || { id: t, gesagt: 0, moeglich: 0 };
      x.gesagt += g; x.moeglich += f.n;
      pro.set(t, x);
    }
    const quote = x => (x.moeglich ? x.gesagt / x.moeglich : 1);
    const themen = [...pro.values()].sort((a, b) => quote(a) - quote(b) || ordnung.indexOf(a.id) - ordnung.indexOf(b.id));
    return { gesagt, moeglich, themen };
  }

  return { DAUERN, ziehen, naechste, wie, auswerten, teilNachZeit };
});
