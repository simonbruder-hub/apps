#!/usr/bin/env node
/**
 * Liest apps.json (Liste aller Apps und Bereiche) für CI, GitHub Pages und die Startseite und prüft, ob alles passt.
 *   node scripts/apps.mjs pruefen   Ids, Ordner, Skripte, Weiterleitung und Bereiche der Startseite prüfen
 *   node scripts/apps.mjs ci        JSON-Liste der Ordner für den gemeinsamen CI-Job (ohne ci: "eigen")
 *   node scripts/apps.mjs website   Ordner, die auf die Website kommen, eine Zeile pro App
 * Die Startseite selbst erzeugt startseite/bau.py aus derselben Datei.
 * Ohne Abhängigkeiten, läuft mit jedem Node ab Version 18.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKRIPTE = ['typecheck', 'test', 'build', 'test:e2e'];
const STATUS = ['bald', 'geplant'];
const ID = /^[a-z]+$/;

export function ladeListe(root = ROOT) {
  const liste = JSON.parse(readFileSync(join(root, 'apps.json'), 'utf8'));
  if (!Array.isArray(liste.apps)) throw new Error('apps.json: Feld "apps" fehlt');
  if (!Array.isArray(liste.bereiche)) throw new Error('apps.json: Feld "bereiche" fehlt');
  return liste;
}

export function ladeApps(root = ROOT) {
  return ladeListe(root).apps;
}

/** Erscheint auf der Startseite: veröffentlicht, in einem anderen Repo oder als «bald» oder «geplant» angekündigt */
export function sichtbar(app) {
  return Boolean((app.ordner && app.website) || app.adresse || app.status);
}

/** Liefert die Fehler als Liste von Sätzen; leer heisst alles in Ordnung */
export function pruefe(root = ROOT) {
  const fehler = [];
  const { apps, bereiche } = ladeListe(root);
  const ids = new Map();
  const ordnerInListe = new Set();

  for (const app of apps) {
    const name = app.name ?? app.id ?? '(ohne Name)';
    if (!app.name) fehler.push('Eine App in apps.json hat keinen Namen.');
    if (!ID.test(app.id ?? '')) fehler.push(`${name}: braucht eine id aus Kleinbuchstaben (für Zeichen und Bereiche).`);
    else if (ids.has(app.id)) fehler.push(`${name}: die id "${app.id}" gibt es schon.`);
    else ids.set(app.id, app);
    if (app.status && !STATUS.includes(app.status)) fehler.push(`${name}: status ist "bald" oder "geplant", nicht "${app.status}".`);
    if (app.ordner) {
      ordnerInListe.add(app.ordner);
      const pfad = join(root, app.ordner);
      const pkgPfad = join(pfad, 'package.json');
      if (!existsSync(pkgPfad)) {
        fehler.push(`${name}: Ordner ${app.ordner}/ mit package.json fehlt.`);
        continue;
      }
      const skripte = JSON.parse(readFileSync(pkgPfad, 'utf8')).scripts ?? {};
      for (const s of SKRIPTE) if (!skripte[s]) fehler.push(`${name}: package.json braucht das Skript "${s}".`);
      if (!existsSync(join(pfad, 'package-lock.json'))) fehler.push(`${name}: package-lock.json fehlt (npm install).`);
      if (app.website && !existsSync(join(pfad, 'site', 'index.html'))) {
        fehler.push(`${name}: ${app.ordner}/site/index.html (Weiterleitung auf app/) fehlt.`);
      }
    } else if (!app.adresse && !app.status) {
      fehler.push(`${name}: braucht "ordner" (App in diesem Repo), "adresse" (App aus einem anderen Repo) oder "status".`);
    }
  }

  // Bereiche der Startseite: jede Zeile zeigt auf eine sichtbare App
  const aufStartseite = new Set();
  const bereichIds = new Set();
  for (const bereich of bereiche) {
    const name = bereich.name ?? bereich.id ?? '(ohne Name)';
    if (!ID.test(bereich.id ?? '') || bereichIds.has(bereich.id)) fehler.push(`Bereich ${name}: braucht eine eigene id aus Kleinbuchstaben.`);
    bereichIds.add(bereich.id);
    for (const feld of ['name', 'titel', 'icon']) if (!bereich[feld]) fehler.push(`Bereich ${name}: Feld "${feld}" fehlt.`);
    if (bereich.icon && !existsSync(join(root, 'gemeinsam', 'icons', `${bereich.icon}.svg`))) {
      fehler.push(`Bereich ${name}: gemeinsam/icons/${bereich.icon}.svg fehlt (aus dem Paket lucide-static kopieren).`);
    }
    if (!Array.isArray(bereich.zeilen) || bereich.zeilen.length === 0) {
      fehler.push(`Bereich ${name}: braucht mindestens eine Zeile.`);
      continue;
    }
    for (const zeile of bereich.zeilen) {
      const app = ids.get(zeile.app);
      if (!app) {
        fehler.push(`Bereich ${name}: die App "${zeile.app}" steht nicht in der Liste.`);
        continue;
      }
      if (!zeile.text) fehler.push(`Bereich ${name}, ${app.name}: der Kurztext fehlt.`);
      if (!sichtbar(app)) fehler.push(`Bereich ${name}: ${app.name} ist nicht veröffentlicht (website: false) und gehört nicht auf die Startseite.`);
      aufStartseite.add(app.id);
    }
  }
  for (const app of apps) {
    if (sichtbar(app) && !aufStartseite.has(app.id)) fehler.push(`${app.name}: steht in keinem Bereich, die Startseite zeigt sie nicht.`);
  }

  // Jeder Ordner mit package.json ist eine App und gehört in die Liste
  for (const eintrag of readdirSync(root, { withFileTypes: true })) {
    if (!eintrag.isDirectory() || eintrag.name.startsWith('.') || eintrag.name === 'node_modules') continue;
    if (existsSync(join(root, eintrag.name, 'package.json')) && !ordnerInListe.has(eintrag.name)) {
      fehler.push(`Ordner ${eintrag.name}/ hat ein package.json, steht aber nicht in apps.json.`);
    }
  }
  return fehler;
}

function main(befehl) {
  const apps = ladeApps();
  if (befehl === 'ci') {
    console.log(JSON.stringify(apps.filter((a) => a.ordner && a.ci !== 'eigen').map((a) => a.ordner)));
  } else if (befehl === 'website') {
    console.log(apps.filter((a) => a.ordner && a.website).map((a) => a.ordner).join('\n'));
  } else if (befehl === 'pruefen') {
    const fehler = pruefe();
    if (fehler.length) {
      for (const f of fehler) console.error(`✗ ${f}`);
      process.exit(1);
    }
    console.log(`✓ apps.json passt: ${apps.length} Apps, Bereiche und Ordner stimmen überein.`);
  } else {
    console.error('Aufruf: node scripts/apps.mjs pruefen | ci | website');
    process.exit(2);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv[2]);
