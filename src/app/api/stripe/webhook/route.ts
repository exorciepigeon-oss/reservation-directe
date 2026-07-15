import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { envoyerEmailConfirmationPaiement, annulerEmailProgramme } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (e) {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const demandeId = session.metadata?.demandeId;
    if (demandeId) {
      const demande = await db.demande.findUnique({
        where: { id: demandeId },
        include: { appartement: true },
      });
      if (demande) {
        if (demande.rappelEmailId) {
          await annulerEmailProgramme(demande.rappelEmailId);
        }
        await db.demande.update({
          where: { id: demandeId },
          data: { statut: "PAYEE_CONFIRMEE" },
        });
        try {
          await envoyerEmailConfirmationPaiement(demande.emailClient, {
            nomClient: demande.nomClient,
            nomAppart: demande.appartement.nomFr,
            arrivee: demande.dateArrivee,
            depart: demande.dateDepart,
            montant: demande.montant,
          });
        } catch (e) { console.error("confirmation email failed", e); }
      }
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as any;
    const demandeId = session.metadata?.demandeId;
    if (demandeId) {
      const demande = await db.demande.findUnique({ where: { id: demandeId } });
      if (demande?.rappelEmailId) {
        await annulerEmailProgramme(demande.rappelEmailId);
      }
      await db.$transaction([
        db.dateBloquee.deleteMany({ where: { demandeId } }),
        db.demande.update({
          where: { id: demandeId },
          data: { statut: "EXPIREE" },
        }),
      ]);
    }
  }

  return NextResponse.json({ received: true });
}
