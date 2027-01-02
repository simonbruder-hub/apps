// Zeichnet eine Punktwolke aus orbital.js auf ein Canvas (Auftrag 97): langsam um eine schräge Achse gedreht, hinten
// kleiner und blasser. Die Punkte sind vorab gerechnet, je Bild nur Drehen und Projizieren. Neue Wolke blendet in
// 200 ms über. Bei reduzierter Bewegung steht sie still und wechselt ohne Blende.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const NEIGUNG = 0.45; // Neigung der Drehachse in rad
const RUNDE_MS = 14000; // eine Umdrehung
const BLENDE_MS = 200;
const STUFEN = 4; // Tiefenstufen mit eigener Deckkraft und Grösse

export class Wolke {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.punkte = null;
    this.alt = null;
    this.massstab = 1;
    this.altMassstab = 1;
    this.wechsel = 0;
    this.lauf = 0;
    this.zeit = [];
    this.winkel = 0.6;
    this.letzt = 0;
    this.bild = this.bild.bind(this);
    this.beobachter = new ResizeObserver(() => this.groesse());
    this.beobachter.observe(canvas);
    ruhig.addEventListener('change', () => this.starten());
  }

  groesse() {
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
    }
    this.zeichnen();
  }

  /** Neue Punkte (Float32Array x, y, z in pm); massstab: Radius in pm, der den halben Rand füllt */
  setze(punkte, randPm) {
    if (punkte === this.punkte) return;
    this.alt = ruhig.matches ? null : this.punkte;
    this.altMassstab = this.massstab;
    this.punkte = punkte;
    this.massstab = randPm;
    this.wechsel = performance.now();
    this.starten();
    this.zeichnen();
  }

  leeren() {
    this.punkte = null;
    this.alt = null;
    this.zeichnen();
  }

  starten() {
    if (this.lauf || !this.punkte || !this.cv.isConnected) return;
    if (ruhig.matches && !this.alt) return;
    this.letzt = performance.now();
    this.lauf = requestAnimationFrame(this.bild);
  }

  weg() {
    this.stoppen();
    this.beobachter.disconnect();
  }

  stoppen() {
    if (this.lauf) cancelAnimationFrame(this.lauf);
    this.lauf = 0;
  }

  bild(t) {
    this.lauf = 0;
    if (!this.cv.isConnected) return;
    if (!ruhig.matches) this.winkel += ((t - this.letzt) / RUNDE_MS) * 2 * Math.PI;
    this.letzt = t;
    const a = performance.now();
    this.zeichnen();
    this.zeit.push(performance.now() - a);
    if (this.zeit.length >= 30) {
      // Mittlere Zeit je Bild in ms, für Tests und zum Nachschauen
      this.cv.dataset.ms = (this.zeit.reduce((s, x) => s + x, 0) / this.zeit.length).toFixed(2);
      this.zeit = [];
    }
    if (this.cv.offsetParent === null && !this.alt) return; // versteckt: nicht weiterdrehen
    if (!ruhig.matches || this.alt) this.lauf = requestAnimationFrame(this.bild);
  }

  zeichnen() {
    const { ctx, cv } = this;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const p = Math.min(1, (performance.now() - this.wechsel) / BLENDE_MS);
    if (this.alt && p >= 1) this.alt = null;
    const farbe = getComputedStyle(cv).color;
    if (this.alt) this.wolkeZeichnen(this.alt, this.altMassstab, farbe, 1 - p);
    if (this.punkte) this.wolkeZeichnen(this.punkte, this.massstab, farbe, this.alt ? p : 1);
  }

  wolkeZeichnen(pt, randPm, farbe, deckung) {
    const { ctx, cv } = this;
    const halb = Math.min(cv.width, cv.height) / 2;
    const k = (halb * 0.9) / randPm;
    const cx = cv.width / 2;
    const cy = cv.height / 2;
    const dpr = cv.width / Math.max(1, cv.clientWidth || cv.width);
    const ca = Math.cos(this.winkel);
    const sa = Math.sin(this.winkel);
    const cn = Math.cos(NEIGUNG);
    const sn = Math.sin(NEIGUNG);
    const tiefe = randPm * 4; // Abstand der Kamera
    const pfade = Array.from({ length: STUFEN }, () => new Path2D());
    for (let i = 0; i < pt.length; i += 3) {
      // um die senkrechte Achse drehen, dann die Achse nach vorn neigen
      const x0 = pt[i] * ca + pt[i + 1] * sa;
      const y0 = -pt[i] * sa + pt[i + 1] * ca;
      const z0 = pt[i + 2];
      const y1 = y0 * cn - z0 * sn;
      const z1 = y0 * sn + z0 * cn;
      const f = tiefe / (tiefe + y1); // y1 > 0: hinten
      const s = Math.min(STUFEN - 1, Math.max(0, Math.floor(((y1 / randPm) + 1) * (STUFEN / 2))));
      const g = (2 - (s * 1) / (STUFEN - 1)) * dpr * f; // 2 px vorn, 1 px hinten
      pfade[s].rect(cx + x0 * k * f - g / 2, cy - z1 * k * f - g / 2, g, g);
    }
    ctx.fillStyle = farbe;
    for (let s = 0; s < STUFEN; s++) {
      ctx.globalAlpha = deckung * (0.95 - (s * 0.6) / (STUFEN - 1));
      ctx.fill(pfade[s]);
    }
    ctx.globalAlpha = 1;
  }
}
