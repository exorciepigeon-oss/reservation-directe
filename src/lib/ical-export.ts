import icalGenerator from "ical-generator";

export function genererIcal(
  nomAppart: string,
  reservations: { arrivee: Date; depart: Date; summary?: string }[]
): string {
  const cal = icalGenerator({ name: `Réservations — ${nomAppart}` });
  for (const r of reservations) {
    cal.createEvent({
      start: r.arrivee, end: r.depart, allDay: true, summary: r.summary ?? "Réservé (direct)",
    });
  }
  return cal.toString();
}
