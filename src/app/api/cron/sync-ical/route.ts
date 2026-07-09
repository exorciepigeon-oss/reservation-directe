import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchIcal } from "@/lib/ical-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauth" }, { status: 401 });
  }

  const apparts = await db.appartement.findMany();
  const rapport: any[] = [];

  for (const a of apparts) {
    for (const [source, url] of [
      ["AIRBNB", a.icalAirbnb],
      ["BOOKING", a.icalBooking],
    ] as const) {
      if (!url) continue;
      try {
        const jours = await fetchIcal(url);
        const uniqueDates = Array.from(new Set(jours.map(d => d.toISOString().slice(0, 10)))).map(s => new Date(s));
        await db.dateBloquee.deleteMany({
          where: { appartementId: a.id, source: source as any },
        });
        const rows = uniqueDates.map(date => ({
          appartementId: a.id, date, source: source as any,
        }));
        const r = await db.dateBloquee.createMany({
          data: rows,
          skipDuplicates: true,
        });
        rapport.push({ appart: a.slug, source, inserted: r.count, total: uniqueDates.length });
      } catch (e: any) {
        rapport.push({ appart: a.slug, source, error: e.message });
      }
    }
  }

  return NextResponse.json({ ok: true, rapport });
}
