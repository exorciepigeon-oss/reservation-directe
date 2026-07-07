import icalGenerator from "ical-generator";

export function genererIcal(
  nomAppart: string,
  reservations: { arrivee: Date; depart: Date }[]
): string {
  const cal = icalGenerator({ name: `Réservations — ${nomAppart}` });
  for (const r of reservations) {
    cal.createEvent({
      start: r.arrivee, end: r.depart, allDay: true, summary: "Réservé (direct)",
    });
  }
  return cal.toString();
}
