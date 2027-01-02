// ZIP schreiben ohne Bibliothek (Auftrag 98, Download-Center): Modus «Store» ohne Kompression (PPTX und PDF sind schon
// gepackt), CRC32, lokale Köpfe, zentrales Verzeichnis, Datum im DOS-Format, Namen als UTF-8 (Bit 11). Ohne ZIP64:
// höchstens 65535 Einträge und 4 GB, für die Unterlagen eines Moduls reicht das weit.
(function (wurzel, fabrik) {
  const api = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wurzel.ViaZip = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  let tabelle = null;
  /** CRC32 (Polynom 0xEDB88320) über Bytes; mehrere Teile nacheinander mit dem Zwischenwert */
  function crc32(bytes, vorher = 0) {
    if (!tabelle) {
      tabelle = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        tabelle[n] = c >>> 0;
      }
    }
    let c = ~vorher >>> 0;
    for (let i = 0; i < bytes.length; i++) c = tabelle[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return ~c >>> 0;
  }

  /** Datum und Zeit im DOS-Format (lokale Zeit, zwei Sekunden genau, ab 1980) */
  function dos(datum) {
    const d = datum instanceof Date && !isNaN(datum) && datum.getFullYear() >= 1980 ? datum : new Date(1980, 0, 1);
    return {
      zeit: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      tag: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    };
  }

  /**
   * Einträge [{ name, daten: Uint8Array | string, datum? }] zu einem ZIP (Uint8Array). Namen mit «/» legen Ordner an.
   * @param {{ name: string, daten: Uint8Array | string, datum?: Date }[]} eintraege
   */
  function zip(eintraege) {
    const kodierer = new TextEncoder();
    const teile = [], verzeichnis = [];
    let ort = 0;
    for (const e of eintraege) {
      const name = kodierer.encode(String(e.name).replace(/^\/+/, ''));
      const daten = typeof e.daten === 'string' ? kodierer.encode(e.daten) : e.daten;
      const crc = crc32(daten), { zeit, tag } = dos(e.datum);
      const kopf = new DataView(new ArrayBuffer(30));
      kopf.setUint32(0, 0x04034b50, true);
      kopf.setUint16(4, 20, true);          // nötige Fassung 2.0
      kopf.setUint16(6, 0x0800, true);      // Namen in UTF-8
      kopf.setUint16(8, 0, true);           // Store
      kopf.setUint16(10, zeit, true);
      kopf.setUint16(12, tag, true);
      kopf.setUint32(14, crc, true);
      kopf.setUint32(18, daten.length, true);
      kopf.setUint32(22, daten.length, true);
      kopf.setUint16(26, name.length, true);
      kopf.setUint16(28, 0, true);
      const z = new DataView(new ArrayBuffer(46));
      z.setUint32(0, 0x02014b50, true);
      z.setUint16(4, 20, true);
      z.setUint16(6, 20, true);
      z.setUint16(8, 0x0800, true);
      z.setUint16(10, 0, true);
      z.setUint16(12, zeit, true);
      z.setUint16(14, tag, true);
      z.setUint32(16, crc, true);
      z.setUint32(20, daten.length, true);
      z.setUint32(24, daten.length, true);
      z.setUint16(28, name.length, true);
      z.setUint32(42, ort, true);            // Ort des lokalen Kopfs (Felder 30 bis 41 bleiben 0)
      teile.push(new Uint8Array(kopf.buffer), name, daten);
      verzeichnis.push(new Uint8Array(z.buffer), name);
      ort += 30 + name.length + daten.length;
    }
    const groesse = verzeichnis.reduce((s, t) => s + t.length, 0);
    const ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x06054b50, true);
    ende.setUint16(8, eintraege.length, true);
    ende.setUint16(10, eintraege.length, true);
    ende.setUint32(12, groesse, true);
    ende.setUint32(16, ort, true);
    const alle = [...teile, ...verzeichnis, new Uint8Array(ende.buffer)];
    const aus = new Uint8Array(alle.reduce((s, t) => s + t.length, 0));
    let i = 0;
    for (const t of alle) { aus.set(t, i); i += t.length; }
    return aus;
  }

  return { zip, crc32 };
});
