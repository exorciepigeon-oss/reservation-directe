import { describe, it, expect } from "vitest";
import { calendarDateToUtc, contientDateBloquee, isCalendarRangeAvailable } from "@/lib/dates";
import { calculerPrix } from "@/lib/pricing";

describe("calendar dates sent to the server", () => {
  it.each([[2026, 0, 10], [2026, 6, 10], [2026, 2, 29], [2026, 9, 25]])(
    "preserves the displayed date in winter, summer and at DST changes (%i/%i/%i)",
    (year, month, day) => {
      const local = new Date(year, month, day);
      const utc = calendarDateToUtc(local);
      expect(utc.toISOString().slice(0, 10)).toBe(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
      expect(local.getHours()).toBe(0);
    }
  );

  it("does not include a blocked night before the selected arrival", () => {
    const arrivee = calendarDateToUtc(new Date(2026, 9, 10));
    const depart = calendarDateToUtc(new Date(2026, 9, 12));
    expect(contientDateBloquee(arrivee, depart, [new Date("2026-10-09")])).toBe(false);
    expect(arrivee.toISOString().slice(0, 10)).toBe("2026-10-10");
  });

  it("uses the selected Saturday and Sunday for both the quote and server price", () => {
    const arrivee = calendarDateToUtc(new Date(2026, 9, 10));
    const depart = calendarDateToUtc(new Date(2026, 9, 12));
    const quote = calculerPrix(arrivee, depart, 14400, 22400, 20, 30);
    const server = calculerPrix(new Date(arrivee.toISOString().slice(0, 10)), new Date(depart.toISOString().slice(0, 10)), 14400, 22400, 20, 30);
    expect(quote).toEqual(server);
    expect(quote.total).toBe(36800);
    expect(quote.nuitsWeekend).toBe(1);
  });
});

describe("calendar range availability", () => {
  const blocked = new Set(["2026-10-11"]);
  it("rejects free endpoints separated by a blocked night", () => {
    expect(isCalendarRangeAvailable(new Date(2026, 9, 10), new Date(2026, 9, 12), blocked)).toBe(false);
  });
  it("allows departure on the first blocked night", () => {
    expect(isCalendarRangeAvailable(new Date(2026, 9, 10), new Date(2026, 9, 11), blocked)).toBe(true);
  });
  it("rejects a blocked arrival", () => {
    expect(isCalendarRangeAvailable(new Date(2026, 9, 11), new Date(2026, 9, 12), blocked)).toBe(false);
  });
  it("rejects empty and reversed ranges", () => {
    expect(isCalendarRangeAvailable(new Date(2026, 9, 10), new Date(2026, 9, 10), blocked)).toBe(false);
    expect(isCalendarRangeAvailable(new Date(2026, 9, 12), new Date(2026, 9, 10), blocked)).toBe(false);
  });
});
