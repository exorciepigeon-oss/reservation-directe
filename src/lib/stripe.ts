import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-12-18.acacia" as any,
});

export async function creerSessionCheckout(opts: {
  demandeId: string;
  emailClient: string;
  nomAppart: string;
  montant: number;
  arrivee: string;
  depart: string;
  expiresAt: Date;
}) {
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: opts.emailClient,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: opts.montant,
        product_data: {
          name: `${opts.nomAppart} — ${opts.arrivee} → ${opts.depart}`,
        },
      },
    }],
    expires_at: Math.floor(opts.expiresAt.getTime() / 1000),
    metadata: { demandeId: opts.demandeId },
    success_url: `${process.env.SITE_URL}/fr/confirmation?paid=1`,
    cancel_url: `${process.env.SITE_URL}/fr/confirmation?cancelled=1`,
  });
  return session;
}
