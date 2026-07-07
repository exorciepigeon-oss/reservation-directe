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
  const dansUnAn = new Date();
  dansUnAn.setFullYear(now.getFullYear() + 1);

  const bloquees = await db.dateBloquee.findMany({
    where: {
      appartementId: appart.id,
      date: { gte: now, lte: dansUnAn },
    },
    select: { date: true },
  });

  return NextResponse.json({
    dates: bloquees.map(b => b.date.toISOString().slice(0, 10)),
  });
}
