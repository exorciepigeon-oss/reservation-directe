import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { envoyerEmailRefus } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;

  const demande = await db.demande.findUnique({
    where: { id }, include: { appartement: true },
  });
  if (!demande) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (demande.statut !== "EN_ATTENTE") {
    return NextResponse.json({ error: "statut invalide" }, { status: 409 });
  }
  await db.demande.update({
    where: { id }, data: { statut: "REFUSEE" },
  });
  try {
    await envoyerEmailRefus(demande.emailClient, {
      nomClient: demande.nomClient, nomAppart: demande.appartement.nomFr,
    });
  } catch (e) { console.error("email refuse failed", e); }
  return NextResponse.json({ ok: true });
}
