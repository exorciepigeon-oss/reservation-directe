import { describe, it, expect } from "vitest";
import { parserIcalTexte } from "@/lib/ical-import";

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART;VALUE=DATE:20260810
DTEND;VALUE=DATE:20260815
SUMMARY:Reserved
END:VEVENT
END:VCALENDAR`;

describe("parserIcalTexte", () => {
  it("extrait les jours bloqués entre DTSTART inclus et DTEND exclus", async () => {
    const jours = await parserIcalTexte(ICS);
    expect(jours.map(d => d.toISOString().slice(0, 10))).toEqual([
      "2026-08-10", "2026-08-11", "2026-08-12", "2026-08-13", "2026-08-14",
    ]);
  });
});
