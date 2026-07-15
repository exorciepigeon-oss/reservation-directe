import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { annulerEmailProgramme } from "@/lib/email";

export const runtime = "nodejs";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;

  const demande = await db.demande.findUnique({ where: { id } });
  if (!demande) return NextResponse.json({ error: "not found" }, { status: 404 });

  const isHistorique =
    demande.statut === "REFUSEE" ||
    demande.statut === "EXPIREE" ||
    demande.statut === "ANNULEE" ||
    (demande.dateDepart && demande.dateDepart < new Date());
  if (!isHistorique) {
    return NextResponse.json({ error: "Cette réservation n'est pas dans l'historique." }, { status: 409 });
  }

  if (demande.rappelEmailId) {
    await annulerEmailProgramme(demande.rappelEmailId);
  }

  await db.$transaction([
    db.dateBloquee.deleteMany({ where: { demandeId: id } }),
    db.demande.delete({ where: { id } }),
  ]);

  return NextResponse.json({ ok: true });
}
