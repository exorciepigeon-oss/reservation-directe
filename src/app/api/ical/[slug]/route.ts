import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { genererIcal } from "@/lib/ical-export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: raw } = await params;
  const slug = raw.replace(/\.ics$/i, "");
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) return NextResponse.json({ error: "not found" }, { status: 404 });

  const resas = await db.demande.findMany({
    where: {
      appartementId: appart.id,
      statut: { in: ["ACCEPTEE_ATTENTE_PAIEMENT", "PAYEE_CONFIRMEE"] },
    },
    select: { dateArrivee: true, dateDepart: true },
  });

  const ics = genererIcal(appart.nomFr, resas.map(r => ({
    arrivee: r.dateArrivee, depart: r.dateDepart,
  })));

  return new NextResponse(ics, {
    headers: { "content-type": "text/calendar; charset=utf-8" },
  });
}
