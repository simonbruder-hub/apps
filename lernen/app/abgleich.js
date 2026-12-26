/* ViaTempo: Abgleich. Zeichnet den Inhalt eines Elements aus HTML-Text neu und lässt stehen, was gleich bleibt: Felder
   behalten Text und Fokus, Chipzeilen ihre Lage, die Pille gleitet, und bewegung.js lässt den Rest weich nachrücken
   (data-fliessen). Für Seiten ohne Framework, die sonst innerHTML setzen: Das wirft alles weg, und die Seite springt.
     abgleich(element, html)         ändert nur, was sich seit der letzten Vorlage geändert hat
     abgleich(element, html, true)   alles frisch, für eine neue Ansicht
     abgleich.knoten(html)           neue Knoten zum Einsetzen von Hand, für einen Behälter, der in Stücken wächst und in
                                     der Vorlage rundherum leer bleibt; abgleich.innen(element, html) ändert ihn später
   Verglichen wird Vorlage mit Vorlage, nicht mit der Seite. Was ein Skript selbst gesetzt hat (Korrekturen, Klassen,
   eingetippter Text), bleibt darum, solange sich die Vorlage an dieser Stelle nicht ändert. Geschwister finden sich über
   data-schluessel oder id, sonst über gleichen Inhalt am Anfang und am Ende, dann über Element, erste Klasse und
   Reihenfolge. */
// eslint-disable-next-line no-unused-vars
const abgleich = (() => {
  const vorlage = new WeakMap(); // Knoten der Seite -> Knoten der Vorlage, aus dem er stammt
  const schluessel = (n) => (n.nodeType === 1 ? n.getAttribute('data-schluessel') || n.id || '' : '');
  const art = (n) => (n.nodeType === 1 ? `${n.localName}.${n.classList[0] || ''}` : `#${n.nodeType}`);

  function neu(n) {
    const k = document.importNode(n, true);
    const merke = (a, b) => {
      vorlage.set(a, b);
      for (let i = 0; i < b.childNodes.length; i++) merke(a.childNodes[i], b.childNodes[i]);
    };
    merke(k, n);
    return k;
  }

  function attribute(k, alt, n) {
    for (const { name, value } of n.attributes) {
      if (alt.getAttribute(name) === value) continue;
      k.setAttribute(name, value);
      if (name === 'value' && 'value' in k) k.value = value;
      if (name === 'checked' || name === 'selected') k[name] = true;
    }
    for (const { name } of alt.attributes) {
      if (n.hasAttribute(name)) continue;
      k.removeAttribute(name);
      if (name === 'checked' || name === 'selected') k[name] = false;
    }
  }

  function knoten(k, n) {
    const alt = vorlage.get(k);
    if (alt.isEqualNode(n)) { // die Vorlage des nächsten Mals hält wieder denselben Knoten
      n.replaceWith(alt);
      return;
    }
    vorlage.set(k, n);
    if (k.nodeType !== 1) {
      k.data = n.data;
      return;
    }
    attribute(k, alt, n);
    if (k.localName === 'textarea') k.value = n.textContent;
    else kinder(k, n);
  }

  function kinder(eltern, n) {
    const da = [...eltern.childNodes].filter((k) => vorlage.has(k));
    if (!da.length) { // leer oder von einem Skript gefüllt: nur anfassen, wenn die Vorlage hier etwas will
      if (n.childNodes.length) eltern.replaceChildren(...[...n.childNodes].map(neu));
      return;
    }
    const benannt = new Map();
    let reihe = [];
    for (const k of da) {
      const s = schluessel(vorlage.get(k));
      if (s) benannt.set(s, k);
      else reihe.push(k);
    }
    // Kommt mitten drin etwas dazu oder fällt weg: Was davor und danach gleich blieb, behält seinen Knoten
    const paar = new Map();
    const frei = [...n.childNodes].filter((m) => !schluessel(m));
    if (frei.length !== reihe.length) {
      const kurz = Math.min(frei.length, reihe.length);
      const gleich = (a, b) => vorlage.get(reihe[a]).isEqualNode(frei[b]) && paar.set(frei[b], reihe[a]);
      let vorn = 0;
      while (vorn < kurz && gleich(vorn, vorn)) vorn++;
      let hinten = 0;
      while (hinten < kurz - vorn && gleich(reihe.length - 1 - hinten, frei.length - 1 - hinten)) hinten++;
      reihe = reihe.slice(vorn, reihe.length - hinten);
    }
    const bleibt = new Set();
    let i = 0;
    const soll = [...n.childNodes].map((m) => {
      const s = schluessel(m);
      let k = s ? benannt.get(s) : paar.get(m);
      if (k && k.localName !== m.localName) k = null;
      if (!s && !k) {
        let j = i;
        while (j < reihe.length && art(vorlage.get(reihe[j])) !== art(m)) j++;
        if (j < reihe.length) {
          k = reihe[j];
          i = j + 1;
        }
      }
      if (!k) return neu(m);
      bleibt.add(k);
      knoten(k, m);
      return k;
    });
    for (const k of da) if (!bleibt.has(k)) k.remove();
    const eigen = (k) => {
      while (k && !vorlage.has(k)) k = k.nextSibling;
      return k;
    };
    let ziel = eigen(eltern.firstChild);
    for (const k of soll) {
      if (k === ziel) ziel = eigen(k.nextSibling);
      else eltern.insertBefore(k, ziel);
    }
  }

  const lies = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    return t.content;
  };
  const gleicheAb = (element, html, frisch = false) => {
    const n = lies(html);
    if (frisch) element.replaceChildren(...[...n.childNodes].map(neu));
    else kinder(element, n);
    // Teil einer grösseren Vorlage: dort nachtragen, sonst hält der nächste Abgleich den alten Stand für den aktuellen
    vorlage.get(element)?.replaceChildren(...n.childNodes);
  };
  gleicheAb.knoten = (html) => [...lies(html).childNodes].map(neu);
  gleicheAb.innen = (element, html) => kinder(element, lies(html));
  return gleicheAb;
})();
