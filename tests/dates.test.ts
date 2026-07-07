import { describe, it, expect } from "vitest";
import { rangeToDays, plagesSeChevauchent, contientDateBloquee } from "@/lib/dates";

describe("rangeToDays", () => {
  it("retourne jours entre arrivée incluse et départ exclu", () => {
    const days = rangeToDays(new Date("2026-08-01"), new Date("2026-08-04"));
    expect(days.map(d => d.toISOString().slice(0,10))).toEqual([
      "2026-08-01", "2026-08-02", "2026-08-03"
    ]);
  });
});

describe("plagesSeChevauchent", () => {
  it("détecte chevauchement", () => {
    expect(plagesSeChevauchent(
      new Date("2026-08-01"), new Date("2026-08-05"),
      new Date("2026-08-03"), new Date("2026-08-07")
    )).toBe(true);
  });
  it("pas de chevauchement quand contigu (départ = arrivée)", () => {
    expect(plagesSeChevauchent(
      new Date("2026-08-01"), new Date("2026-08-05"),
      new Date("2026-08-05"), new Date("2026-08-10")
    )).toBe(false);
  });
});

describe("contientDateBloquee", () => {
  it("true si une date bloquée est dans la plage", () => {
    const bloquees = [new Date("2026-08-03")];
    expect(contientDateBloquee(
      new Date("2026-08-01"), new Date("2026-08-05"), bloquees
    )).toBe(true);
  });
  it("false si aucune date bloquée dans la plage", () => {
    const bloquees = [new Date("2026-09-01")];
    expect(contientDateBloquee(
      new Date("2026-08-01"), new Date("2026-08-05"), bloquees
    )).toBe(false);
  });
});
