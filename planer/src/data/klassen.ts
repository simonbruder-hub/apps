/**
 * Merkmale einer Klasse aus ihrem Kürzel und dem Namen des Moduls.
 *
 * Die Schreibweise der Kürzel steht so in den Daten der Modulplaner-API. Diese Umsetzung ist eigener Code von ViaTempo
 * (16.12.2026), geschrieben nach den Beispielen in klassen.test.ts:
 *   - berufsbegleitend: Das Kürzel endet auf «bb», danach höchstens eine Ziffer (1Ebb, 3Ibb2).
 *   - Kontext: Das Kürzel beginnt mit einer Ziffer und einem grossen K (1Ka, 3KEa).
 *   - englisch: Das Kürzel endet auf «eng» oder auf «KE» und einen Kleinbuchstaben (0IFW-eng, 3KEa),
 *     oder der Name des Moduls endet auf «(EN)» oder «(E)».
 */
import type { OfferingFlags } from "../domain/types";

function istZiffer(zeichen: string | undefined): boolean {
  return zeichen !== undefined && zeichen >= "0" && zeichen <= "9";
}

function istKleinbuchstabe(zeichen: string | undefined): boolean {
  return zeichen !== undefined && zeichen >= "a" && zeichen <= "z";
}

function berufsbegleitend(kuerzel: string): boolean {
  const ohneZiffer = istZiffer(kuerzel.at(-1)) ? kuerzel.slice(0, -1) : kuerzel;
  return ohneZiffer.endsWith("bb");
}

function kontext(kuerzel: string): boolean {
  return istZiffer(kuerzel[0]) && kuerzel[1] === "K";
}

function englisch(kuerzel: string, modulName: string): boolean {
  if (kuerzel.endsWith("eng")) return true;
  if (kuerzel.slice(-3, -1) === "KE" && istKleinbuchstabe(kuerzel.at(-1))) return true;
  const name = modulName.trimEnd();
  return name.endsWith("(EN)") || name.endsWith("(E)");
}

export function klassenMerkmale(kuerzel: string, modulName: string): OfferingFlags {
  return {
    partTime: berufsbegleitend(kuerzel),
    context: kontext(kuerzel),
    english: englisch(kuerzel, modulName),
  };
}
