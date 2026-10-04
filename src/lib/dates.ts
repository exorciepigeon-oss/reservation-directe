// A calendar day is not an instant: preserve the day shown in the browser.
export function calendarDateToUtc(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function isCalendarRangeAvailable(arrivee: Date, depart: Date, bloquees: Set<string>): boolean {
  const start = calendarDateToUtc(arrivee);
  const end = calendarDateToUtc(depart);
  return start < end && rangeToDays(start, end).every(day => !bloquees.has(day.toISOString().slice(0, 10)));
}

export function rangeToDays(arrivee: Date, depart: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(arrivee);
  cur.setUTCHours(0, 0, 0, 0);
  const end = new Date(depart);
  end.setUTCHours(0, 0, 0, 0);
  while (cur < end) {
    days.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

export function plagesSeChevauchent(
  a1: Date, d1: Date, a2: Date, d2: Date
): boolean {
  return a1 < d2 && a2 < d1;
}

export function contientDateBloquee(
  arrivee: Date, depart: Date, bloquees: Date[]
): boolean {
  const days = rangeToDays(arrivee, depart);
  const bloqueesStr = new Set(bloquees.map(d => d.toISOString().slice(0, 10)));
  return days.some(d => bloqueesStr.has(d.toISOString().slice(0, 10)));
}

export function nuitsEntre(arrivee: Date, depart: Date): number {
  return rangeToDays(arrivee, depart).length;
}
