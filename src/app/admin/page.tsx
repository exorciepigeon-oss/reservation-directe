import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import DemandeRow from "@/components/admin/DemandeRow";

export const dynamic = "force-dynamic";

function toRowProps(d: any) {
  return {
    id: d.id,
    nomClient: d.nomClient,
    emailClient: d.emailClient,
    telephoneClient: d.telephoneClient,
    nbPersonnes: d.nbPersonnes,
    message: d.message,
    dateArrivee: d.dateArrivee.toISOString().slice(0, 10),
    dateDepart: d.dateDepart.toISOString().slice(0, 10),
    montant: d.montant,
    statut: d.statut,
    appartementNom: d.appartement.nomFr,
  };
}

function Table({ demandes, showCountdown, allowDelete }: { demandes: any[]; showCountdown?: boolean; allowDelete?: boolean }) {
  return (
    <table className="w-full border-collapse">
      <thead className="text-left text-xs tracking-caps text-[var(--color-text-secondary)]">
        <tr className="border-b border-[var(--color-border)]">
          <th className="p-3 font-normal">Appart</th>
          <th className="p-3 font-normal">Client</th>
          <th className="p-3 font-normal">Dates</th>
          <th className="p-3 font-normal">Montant</th>
          <th className="p-3 font-normal">Statut</th>
          <th className="p-3 font-normal">Actions</th>
        </tr>
      </thead>
      <tbody>
        {demandes.map(d => (
          <DemandeRow key={d.id} demande={toRowProps(d)} showCountdown={showCountdown} allowDelete={allowDelete} />
        ))}
      </tbody>
    </table>
  );
}

export default async function AdminHome() {
  if (!(await isAdmin())) redirect("/admin/login");

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [aVenir, historique] = await Promise.all([
    db.demande.findMany({
      where: {
        statut: { in: ["EN_ATTENTE", "ACCEPTEE_ATTENTE_PAIEMENT", "PAYEE_CONFIRMEE"] },
        dateArrivee: { gte: today },
      },
      include: { appartement: true },
      orderBy: { dateArrivee: "asc" },
    }),
    db.demande.findMany({
      where: {
        OR: [
          { dateDepart: { lt: today } },
          { statut: { in: ["REFUSEE", "EXPIREE", "ANNULEE"] } },
        ],
      },
      include: { appartement: true },
      orderBy: { dateDepart: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div>
      <p className="tracking-caps-wide text-[var(--color-text-secondary)]">Admin</p>
      <div className="flex justify-between items-baseline mt-3 mb-8">
        <h1 className="font-serif text-3xl tracking-tight text-[var(--foreground)]">Demandes</h1>
        <div className="flex gap-4">
          <a href="/admin/calendrier" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Voir calendrier</a>
          <a href="/admin/blocage" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Blocage manuel</a>
          <a href="/admin/parametres" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Paramètres</a>
        </div>
      </div>
      <div className="editorial-rule mb-8" />

      <div className="mb-4">
        <h2 className="font-serif text-xl text-[var(--foreground)]">À venir</h2>
        <p className="tracking-caps text-xs text-[var(--color-text-secondary)]">
          À VENIR · {aVenir.length} RÉSERVATION{aVenir.length > 1 ? "S" : ""}
        </p>
      </div>
      {aVenir.length > 0 ? (
        <Table demandes={aVenir} showCountdown />
      ) : (
        <p className="text-sm text-[var(--color-text-secondary)] mb-8">Aucune demande à venir.</p>
      )}

      <div className="editorial-rule my-10" />

      <div className="mb-4">
        <h2 className="font-serif text-xl text-[var(--foreground)]">Historique</h2>
        <p className="tracking-caps text-xs text-[var(--color-text-secondary)]">
          HISTORIQUE · {historique.length} RÉSERVATION{historique.length > 1 ? "S" : ""}
        </p>
      </div>
      {historique.length > 0 ? (
        <Table demandes={historique} allowDelete />
      ) : (
        <p className="text-sm text-[var(--color-text-secondary)]">Aucun historique.</p>
      )}
    </div>
  );
}
