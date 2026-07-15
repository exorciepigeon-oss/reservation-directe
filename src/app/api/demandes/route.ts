import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contientDateBloquee } from "@/lib/dates";
import { calculerPrix } from "@/lib/pricing";
import { z } from "zod";
import { envoyerEmailAdminNouvelleDemande } from "@/lib/email";
import { isRateLimited, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const schema = z.object({
  appartementId: z.string(),
  nomClient: z.string().min(1),
  emailClient: z.string().email(),
  telephoneClient: z.string().min(1),
  dateArrivee: z.string(),
  dateDepart: z.string(),
  nbPersonnes: z.number().int().min(1).max(20),
  message: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", details: parsed.error.issues }, { status: 400 });
  }
  const d = parsed.data;
  const arrivee = new Date(d.dateArrivee);
  const depart = new Date(d.dateDepart);
  if (!(arrivee < depart)) {
    return NextResponse.json({ error: "dates invalides" }, { status: 400 });
  }

  const ip = getClientIp(req);
  const emailKey = `demande:email:${d.emailClient.toLowerCase()}`;
  const ipKey = `demande:ip:${ip}`;
  if (await isRateLimited(emailKey, 60) || await isRateLimited(ipKey, 60)) {
    return NextResponse.json({ error: "Merci d'attendre une minute avant de renvoyer une demande." }, { status: 429 });
  }

  const appart = await db.appartement.findUnique({ where: { id: d.appartementId } });
  if (!appart) return NextResponse.json({ error: "appart introuvable" }, { status: 404 });

  const bloquees = await db.dateBloquee.findMany({
    where: {
      appartementId: appart.id,
      date: { gte: arrivee, lt: depart },
    },
    select: { date: true },
  });
  if (contientDateBloquee(arrivee, depart, bloquees.map(b => b.date))) {
    return NextResponse.json({ error: "dates non disponibles" }, { status: 409 });
  }

  const prix = calculerPrix(
    arrivee,
    depart,
    appart.prixParNuit,
    appart.prixWeekend,
    appart.remiseSemaine,
    appart.remiseMois,
    appart.remiseDerniereMinute
  );
  const montant = prix.total;

  const demande = await db.demande.create({
    data: {
      appartementId: appart.id,
      nomClient: d.nomClient,
      emailClient: d.emailClient,
      telephoneClient: d.telephoneClient,
      dateArrivee: arrivee,
      dateDepart: depart,
      nbPersonnes: d.nbPersonnes,
      message: d.message,
      montant,
    },
  });

  try {
    await envoyerEmailAdminNouvelleDemande({
      id: demande.id,
      nomClient: demande.nomClient,
      emailClient: demande.emailClient,
      dateArrivee: demande.dateArrivee,
      dateDepart: demande.dateDepart,
      montant: demande.montant,
      nomAppart: appart.nomFr,
    });
  } catch (e) { console.error("email admin failed", e); }
  return NextResponse.json({ ok: true, id: demande.id });
}
