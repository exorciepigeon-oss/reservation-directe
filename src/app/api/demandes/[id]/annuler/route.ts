import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { annulerEmailProgramme } from "@/lib/email";

export const runtime = "nodejs";

// NOTE: this endpoint does NOT refund Stripe automatically. If the demande
// was PAYEE_CONFIRMEE, the admin must manually issue the refund from the
// Stripe dashboard — we only unblock the dates and mark the demande cancelled.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;

  const demande = await db.demande.findUnique({ where: { id } });
  if (!demande) return NextResponse.json({ error: "not found" }, { status: 404 });

  if (["REFUSEE", "EXPIREE", "ANNULEE"].includes(demande.statut)) {
    return NextResponse.json({ error: "déjà annulée" }, { status: 409 });
  }

  if (demande.rappelEmailId) {
    await annulerEmailProgramme(demande.rappelEmailId);
  }

  await db.$transaction([
    db.dateBloquee.deleteMany({ where: { demandeId: demande.id } }),
    db.demande.update({ where: { id }, data: { statut: "ANNULEE" } }),
  ]);

  return NextResponse.json({ ok: true });
}
