import { describe, expect, it } from "vitest";
import { klassenMerkmale } from "./klassen";

const merkmale = (kuerzel: string, modulName = "Testmodul") => klassenMerkmale(kuerzel, modulName);

describe("Merkmale der Klassen", () => {
  it("erkennt berufsbegleitend an «bb» am Ende, auch mit einer Ziffer danach", () => {
    expect(merkmale("1Ebb").partTime).toBe(true);
    expect(merkmale("3Ibb2").partTime).toBe(true);
    expect(merkmale("3Ibb12").partTime).toBe(false);
    expect(merkmale("1bbE").partTime).toBe(false);
    expect(merkmale("2Da").partTime).toBe(false);
  });

  it("erkennt Kontext an Ziffer und grossem K am Anfang", () => {
    expect(merkmale("1Ka").context).toBe(true);
    expect(merkmale("3KEa").context).toBe(true);
    expect(merkmale("1ka").context).toBe(false);
    expect(merkmale("K1a").context).toBe(false);
    expect(merkmale("").context).toBe(false);
  });

  it("erkennt englisch am Kürzel", () => {
    expect(merkmale("0IFW-eng").english).toBe(true);
    expect(merkmale("3KEa").english).toBe(true);
    expect(merkmale("3KE").english).toBe(false);
    expect(merkmale("3KEA").english).toBe(false);
    expect(merkmale("4Ea").english).toBe(false);
    expect(merkmale("engl1").english).toBe(false);
  });

  it("erkennt englisch am Namen des Moduls", () => {
    expect(merkmale("2Da", "Signals and Systems (EN)").english).toBe(true);
    expect(merkmale("2Da", "Mechanik (E) ").english).toBe(true);
    expect(merkmale("2Da", "Englisch für Ingenieure").english).toBe(false);
    expect(merkmale("2Da", "(EN) Mechanik").english).toBe(false);
  });

  it("ein gewöhnliches Kürzel hat kein Merkmal", () => {
    expect(merkmale("2Da")).toEqual({ partTime: false, context: false, english: false });
  });
});
