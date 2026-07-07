import ical from "node-ical";
import { rangeToDays } from "./dates";

export async function parserIcalTexte(texte: string): Promise<Date[]> {
  const data = ical.sync.parseICS(texte);
  const jours: Date[] = [];
  for (const k of Object.keys(data)) {
    const ev = (data as any)[k];
    if (ev.type !== "VEVENT") continue;
    const start = ev.start as Date;
    const end = ev.end as Date;
    if (!start || !end) continue;
    const startUtc = new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()));
    const endUtc = new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()));
    jours.push(...rangeToDays(startUtc, endUtc));
  }
  return jours;
}

export async function fetchIcal(url: string): Promise<Date[]> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetch iCal ${url} failed: ${res.status}`);
  return parserIcalTexte(await res.text());
}
