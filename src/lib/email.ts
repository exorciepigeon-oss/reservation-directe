import { Resend } from "resend";

const FROM = "Reflet des Sens <reservation@refletdessens.com>";

function client() {
  return new Resend(process.env.RESEND_API_KEY);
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
    subject: `Nouvelle demande — ${demande.nomAppart}`,
    html: `
      <p>Nouvelle demande de <strong>${demande.nomClient}</strong> (${demande.emailClient}).</p>
      <p>Appart : ${demande.nomAppart}</p>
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
    subject: `Votre réservation — ${opts.nomAppart}`,
    html: `
      <p>Bonjour ${opts.nomClient},</p>
      <p>Votre demande est acceptée pour <strong>${opts.nomAppart}</strong> du ${opts.arrivee.toISOString().slice(0,10)} au ${opts.depart.toISOString().slice(0,10)}.</p>
      <p>Montant : <strong>${(opts.montant/100).toFixed(2)} €</strong></p>
      <p><a href="${opts.lienPaiement}">Payer en ligne</a></p>
      <p>Ce lien expire le ${opts.expirationLien.toISOString().slice(0,10)}.</p>
    `,
  });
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
    replyTo: opts.emailExpediteur,
    subject: `Nouveau message — ${opts.nomExpediteur} (${opts.locale.toUpperCase()})`,
    html: `
      <p><strong>De :</strong> ${opts.nomExpediteur} &lt;${opts.emailExpediteur}&gt;</p>
      <p><strong>Langue :</strong> ${opts.locale.toUpperCase()}</p>
      <hr/>
      <p>${opts.message.replace(/\n/g, "<br/>")}</p>
    `,
  });
}

export async function envoyerEmailRefus(dest: string, opts: {
  nomClient: string; nomAppart: string;
}) {
  await client().emails.send({
    from: FROM,
    to: dest,
    subject: `Votre demande — ${opts.nomAppart}`,
    html: `
      <p>Bonjour ${opts.nomClient},</p>
      <p>Malheureusement, ${opts.nomAppart} n'est pas disponible aux dates demandées.</p>
      <p>N'hésitez pas à essayer d'autres dates.</p>
    `,
  });
}
