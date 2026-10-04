import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) return NextResponse.json({ error: "not found" }, { status: 404 });

  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  // Include today in every visitor timezone. The calendar hides past local days.
  now.setUTCDate(now.getUTCDate() - 1);

  const bloquees = await db.dateBloquee.findMany({
    where: {
      appartementId: appart.id,
      date: { gte: now },
    },
    select: { date: true },
  });

  return NextResponse.json({
    dates: bloquees.map(b => b.date.toISOString().slice(0, 10)),
  }, { headers: { "Cache-Control": "no-store" } });
}
