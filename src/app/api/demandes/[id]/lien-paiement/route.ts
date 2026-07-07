import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;
  const demande = await db.demande.findUnique({ where: { id } });
  if (!demande?.stripeSessionId) {
    return NextResponse.json({ error: "aucun lien" }, { status: 404 });
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(demande.stripeSessionId);
    return NextResponse.json({ url: session.url, status: session.status });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "stripe error" }, { status: 500 });
  }
}
