/* ViaTempo: Sprache der Bedienung, eine Einstellung für alle Apps. Angeboten sind nur Deutsch und Englisch (Simons Wunsch
   vom 1.1.2027); die Texte für Französisch und Spanisch bleiben in den Apps, sind aber ausgeblendet (ANGEBOTEN).
   Speicher: localStorage «via.sprache» mit «de» oder «en»; eine alte Wahl «fr» oder «es» gilt nicht mehr. Ohne gültige
   Wahl gilt die Sprache des Geräts, wenn sie angeboten ist, sonst Deutsch. Setzt lang auf <html> (mit Region: de-CH, en-GB, fr-CH, es-419) und meldet einen Wechsel mit dem Ereignis
   «via-sprache» auf window, auch aus einem anderen Fenster derselben Seite.
   Einbinden: import { sprache, setzeSprache, beiSprache } from '../../gemeinsam/sprache.js'; die Texte selbst liegen
   in der App (zum Beispiel garderobe/src/texte/). */

export const SPRACHEN = [
  { id: 'de', name: 'Deutsch', region: 'de-CH' },
  { id: 'en', name: 'English', region: 'en-GB' },
  { id: 'fr', name: 'Français', region: 'fr-CH' },
  { id: 'es', name: 'Español', region: 'es-419' },
];

/** Was man wählen kann und was vom Gerät übernommen wird */
export const ANGEBOTEN = ['de', 'en'];
export const WAEHLBAR = SPRACHEN.filter((s) => ANGEBOTEN.includes(s.id));
const SCHLUESSEL = 'via.sprache';
const EREIGNIS = 'via-sprache';
const gueltig = (v) => ANGEBOTEN.includes(v);

/** Erste Sprache des Geräts, die es gibt; sonst Deutsch */
export function geraetSprache(liste = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || []) {
  for (const l of liste) {
    const kurz = String(l || '').toLowerCase().split('-')[0];
    if (gueltig(kurz)) return kurz;
  }
  return 'de';
}

function gespeichert() {
  try {
    const v = localStorage.getItem(SCHLUESSEL);
    return gueltig(v) ? v : '';
  } catch {
    return '';
  }
}

/** Die gewählte Sprache, sonst die des Geräts */
export const sprache = () => gespeichert() || geraetSprache();

/** Region für Intl (Datum, Zahlen) und lang */
export const region = (id = sprache()) => (SPRACHEN.find((s) => s.id === id) ?? SPRACHEN[0]).region;

/** lang auf <html> setzen */
export function anwenden(id = sprache()) {
  if (typeof document !== 'undefined') document.documentElement.lang = region(id);
}

/** Sprache wählen und merken; leer löscht die Wahl (dann gilt wieder das Gerät) */
export function setzeSprache(id) {
  try {
    if (id && gueltig(id)) localStorage.setItem(SCHLUESSEL, id);
    else localStorage.removeItem(SCHLUESSEL);
  } catch {
    /* ohne Speicher gilt die Wahl nur bis zum Neuladen nicht */
  }
  const jetzt = id && gueltig(id) ? id : sprache();
  anwenden(jetzt);
  window.dispatchEvent(new CustomEvent(EREIGNIS, { detail: { sprache: jetzt } }));
}

/** Bei jedem Wechsel (auch aus einem anderen Fenster) f(sprache) aufrufen; gibt eine Funktion zum Abmelden zurück */
export function beiSprache(f) {
  const hier = (e) => f(e.detail?.sprache ?? sprache());
  const fremd = (e) => {
    if (e.key === SCHLUESSEL) { anwenden(); f(sprache()); }
  };
  window.addEventListener(EREIGNIS, hier);
  window.addEventListener('storage', fremd);
  return () => {
    window.removeEventListener(EREIGNIS, hier);
    window.removeEventListener('storage', fremd);
  };
}
