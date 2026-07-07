import { describe, it, expect } from "vitest";
import { genererIcal } from "@/lib/ical-export";

describe("genererIcal", () => {
  it("produit un ICS avec un VEVENT par réservation", () => {
    const ics = genererIcal("Appart 1", [
      { arrivee: new Date("2026-08-10"), depart: new Date("2026-08-15") },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("20260810");
    expect(ics).toContain("20260815");
  });
});
