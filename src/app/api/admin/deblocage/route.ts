import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

const bodySchema = z.object({
  appartementId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  action: z.enum(["override", "restore"]),
  raison: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "requête invalide" }, { status: 400 });
  }
  const { appartementId, date: dateStr, action, raison } = parsed.data;
  const date = new Date(`${dateStr}T00:00:00.000Z`);

  const appart = await db.appartement.findUnique({ where: { id: appartementId } });
  if (!appart) return NextResponse.json({ error: "appartement introuvable" }, { status: 404 });

  if (action === "override") {
    const existant = await db.dateBloquee.findUnique({
      where: { appartementId_date: { appartementId, date } },
    });
    if (existant && existant.source === "DIRECT") {
      return NextResponse.json(
        { error: "réservation payée confirmée : annuler la demande à la place" },
        { status: 409 }
      );
    }
    await db.debloqueOverride.upsert({
      where: { appartementId_date: { appartementId, date } },
      create: { appartementId, date, raison },
      update: { raison },
    });
    if (existant && existant.source !== "DIRECT") {
      await db.dateBloquee.delete({ where: { id: existant.id } });
    }
    return NextResponse.json({ ok: true });
  } else {
    await db.debloqueOverride.deleteMany({
      where: { appartementId, date },
    });
    return NextResponse.json({ ok: true });
  }
}
