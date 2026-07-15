import { Resend } from "resend";

const FROM = "Reflet des Sens <reservation@refletdessens.com>";

function client() {
  return new Resend(process.env.RESEND_API_KEY);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeader(s: string): string {
  // Strip CR/LF and control chars — prevents email header injection
  return s.replace(/[\r\n\t\0]/g, "").trim().slice(0, 320);
}

export async function envoyerEmailAdminNouvelleDemande(demande: {
  id: string;
  nomClient: string;
  emailClient: string;
  dateArrivee: Date;
  dateDepart: Date;
  montant: number;
  nomAppart: string;
}) {
  await client().emails.send({
    from: FROM,
    to: process.env.ADMIN_EMAIL!,
    subject: sanitizeHeader(`Nouvelle demande — ${demande.nomAppart}`),
    html: `
      <p>Nouvelle demande de <strong>${escapeHtml(demande.nomClient)}</strong> (${escapeHtml(demande.emailClient)}).</p>
      <p>Appart : ${escapeHtml(demande.nomAppart)}</p>
      <p>Du ${demande.dateArrivee.toISOString().slice(0,10)} au ${demande.dateDepart.toISOString().slice(0,10)}</p>
      <p>Montant : ${(demande.montant/100).toFixed(2)} €</p>
      <p><a href="${process.env.SITE_URL}/admin">Ouvrir l'admin</a></p>
    `,
  });
}

export async function envoyerEmailAcceptation(dest: string, opts: {
  nomClient: string; nomAppart: string; lienPaiement: string;
  arrivee: Date; depart: Date; montant: number; expirationLien: Date;
}) {
  await client().emails.send({
    from: FROM,
    to: dest,
    subject: sanitizeHeader(`Votre réservation — ${opts.nomAppart}`),
    html: `
      <p>Bonjour ${escapeHtml(opts.nomClient)},</p>
      <p>Votre demande est acceptée pour <strong>${escapeHtml(opts.nomAppart)}</strong> du ${opts.arrivee.toISOString().slice(0,10)} au ${opts.depart.toISOString().slice(0,10)}.</p>
      <p>Montant : <strong>${(opts.montant/100).toFixed(2)} €</strong></p>
      <p><a href="${escapeHtml(opts.lienPaiement)}">Payer en ligne</a></p>
      <p><strong>Vous avez 24 h pour finaliser le paiement.</strong> Passé ce délai, le lien expirera automatiquement (le ${opts.expirationLien.toISOString().slice(0,10)} à ${opts.expirationLien.toISOString().slice(11,16)} UTC) et les dates seront à nouveau proposées à la réservation — nous ne pouvons pas les bloquer indéfiniment.</p>
    `,
  });
}

export async function envoyerEmailRappelPaiement(dest: string, opts: {
  nomClient: string; nomAppart: string; lienPaiement: string;
  arrivee: Date; depart: Date; montant: number; expirationLien: Date;
}, scheduledAt: Date): Promise<string | null> {
  const res = await client().emails.send({
    from: FROM,
    to: dest,
    replyTo: sanitizeHeader(process.env.ADMIN_EMAIL!),
    subject: sanitizeHeader(`Rappel · votre lien de paiement expire bientôt`),
    scheduledAt: scheduledAt.toISOString(),
    html: `
      <p>Bonjour ${escapeHtml(opts.nomClient)},</p>
      <p>Petit rappel : votre lien de paiement pour <strong>${escapeHtml(opts.nomAppart)}</strong> expire le ${opts.expirationLien.toISOString().slice(0,10)} à ${opts.expirationLien.toISOString().slice(11,16)} UTC.</p>
      <p>Dates : du ${opts.arrivee.toISOString().slice(0,10)} au ${opts.depart.toISOString().slice(0,10)}<br/>Montant : <strong>${(opts.montant/100).toFixed(2)} €</strong></p>
      <p><a href="${escapeHtml(opts.lienPaiement)}">Finaliser le paiement</a></p>
      <p>Passé ce délai, votre réservation ne sera pas confirmée et les dates seront à nouveau disponibles.</p>
      <p>À bientôt,<br/>Reflet des Sens</p>
    `,
  });
  return res.data?.id ?? null;
}

export async function envoyerEmailConfirmationPaiement(dest: string, opts: {
  nomClient: string; nomAppart: string;
  arrivee: Date; depart: Date; montant: number;
}) {
  await client().emails.send({
    from: FROM,
    to: dest,
    subject: sanitizeHeader(`Réservation confirmée · ${opts.nomAppart}`),
    html: `
      <p>Bonjour ${escapeHtml(opts.nomClient)},</p>
      <p>Votre paiement est bien reçu. Votre séjour à <strong>${escapeHtml(opts.nomAppart)}</strong> est confirmé.</p>
      <p><strong>Dates :</strong> du ${opts.arrivee.toISOString().slice(0,10)} au ${opts.depart.toISOString().slice(0,10)}<br/>
      <strong>Montant réglé :</strong> ${(opts.montant/100).toFixed(2)} €</p>
      <p><strong>Adresse :</strong> 18 rue Paul Lafargue, 59320 Emmerin</p>
      <p>Nous reprendrons contact avec vous quelques jours avant votre arrivée pour vous transmettre les instructions pratiques (code d'accès, arrivée autonome, wifi, spa).</p>
      <p>Pour toute question, écrivez-nous à <a href="mailto:contact@refletdessens.com">contact@refletdessens.com</a>.</p>
      <p>Au plaisir de vous accueillir,<br/>Reflet des Sens</p>
    `,
  });
}

export async function annulerEmailProgramme(id: string): Promise<void> {
  try {
    await client().emails.cancel(id);
  } catch (e) {
    console.error("cancel scheduled email failed", e);
  }
}

export async function envoyerEmailContact(opts: {
  nomExpediteur: string;
  emailExpediteur: string;
  message: string;
  locale: string;
}) {
  await client().emails.send({
    from: FROM,
    to: "contact@refletdessens.com",
    replyTo: sanitizeHeader(opts.emailExpediteur),
    subject: sanitizeHeader(`Nouveau message — ${opts.nomExpediteur} (${opts.locale.toUpperCase()})`),
    html: `
      <p><strong>De :</strong> ${escapeHtml(opts.nomExpediteur)} &lt;${escapeHtml(opts.emailExpediteur)}&gt;</p>
      <p><strong>Langue :</strong> ${escapeHtml(opts.locale.toUpperCase())}</p>
      <hr/>
      <p>${escapeHtml(opts.message).replace(/\n/g, "<br/>")}</p>
    `,
  });
}

export async function envoyerEmailRefus(dest: string, opts: {
  nomClient: string; nomAppart: string;
}) {
  await client().emails.send({
    from: FROM,
    to: dest,
    subject: sanitizeHeader(`Votre demande — ${opts.nomAppart}`),
    html: `
      <p>Bonjour ${escapeHtml(opts.nomClient)},</p>
      <p>Malheureusement, ${escapeHtml(opts.nomAppart)} n'est pas disponible aux dates demandées.</p>
      <p>N'hésitez pas à essayer d'autres dates.</p>
    `,
  });
}
