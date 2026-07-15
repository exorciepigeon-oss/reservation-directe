import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { creerSessionCheckout } from "@/lib/stripe";
import { envoyerEmailAcceptation, envoyerEmailRappelPaiement } from "@/lib/email";
import { rangeToDays } from "@/lib/dates";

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

  const conflit = await db.dateBloquee.findFirst({
    where: {
      appartementId: demande.appartementId,
      date: { gte: demande.dateArrivee, lt: demande.dateDepart },
    },
  });
  if (conflit) {
    return NextResponse.json({ error: "dates prises entre-temps" }, { status: 409 });
  }

  const expiresAt = new Date(Date.now() + 23 * 60 * 60 * 1000);

  let session;
  try {
    session = await creerSessionCheckout({
      demandeId: demande.id,
      emailClient: demande.emailClient,
      nomAppart: demande.appartement.nomFr,
      montant: demande.montant,
      arrivee: demande.dateArrivee.toISOString().slice(0, 10),
      depart: demande.dateDepart.toISOString().slice(0, 10),
      expiresAt,
    });
  } catch (e: any) {
    console.error("stripe session error", e?.message);
    return NextResponse.json({ error: `stripe: ${e?.message ?? "erreur"}` }, { status: 500 });
  }

  const jours = rangeToDays(demande.dateArrivee, demande.dateDepart);

  try {
    await envoyerEmailAcceptation(demande.emailClient, {
      nomClient: demande.nomClient,
      nomAppart: demande.appartement.nomFr,
      lienPaiement: session.url!,
      arrivee: demande.dateArrivee,
      depart: demande.dateDepart,
      montant: demande.montant,
      expirationLien: expiresAt,
    });
  } catch (e) { console.error("email accept failed", e); }

  const rappelAt = new Date(expiresAt.getTime() - 6 * 60 * 60 * 1000); // 6h before expiration
  let rappelEmailId: string | null = null;
  try {
    if (rappelAt.getTime() > Date.now() + 60_000) {
      rappelEmailId = await envoyerEmailRappelPaiement(demande.emailClient, {
        nomClient: demande.nomClient,
        nomAppart: demande.appartement.nomFr,
        lienPaiement: session.url!,
        arrivee: demande.dateArrivee,
        depart: demande.dateDepart,
        montant: demande.montant,
        expirationLien: expiresAt,
      }, rappelAt);
    }
  } catch (e) { console.error("schedule rappel failed", e); }

  await db.$transaction([
    ...jours.map(date => db.dateBloquee.create({
      data: { appartementId: demande.appartementId, date, source: "DIRECT", demandeId: demande.id },
    })),
    db.demande.update({
      where: { id: demande.id },
      data: {
        statut: "ACCEPTEE_ATTENTE_PAIEMENT",
        stripeSessionId: session.id,
        dateExpirationLien: expiresAt,
        rappelEmailId,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, url: session.url });
}
