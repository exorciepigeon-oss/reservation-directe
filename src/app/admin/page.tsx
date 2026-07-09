import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import DemandeRow from "@/components/admin/DemandeRow";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  if (!(await isAdmin())) redirect("/admin/login");
  const demandes = await db.demande.findMany({
    include: { appartement: true },
    orderBy: { creeLe: "desc" },
    take: 100,
  });
  return (
    <div>
      <p className="tracking-caps-wide text-[var(--color-text-secondary)]">Admin</p>
      <div className="flex justify-between items-baseline mt-3 mb-8">
        <h1 className="font-serif text-3xl tracking-tight text-[var(--foreground)]">Demandes</h1>
        <div className="flex gap-4">
          <a href="/admin/calendrier" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Voir calendrier</a>
          <a href="/admin/blocage" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Blocage manuel</a>
        </div>
      </div>
      <div className="editorial-rule mb-8" />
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
            <DemandeRow key={d.id} demande={{
              id: d.id,
              nomClient: d.nomClient,
              emailClient: d.emailClient,
              dateArrivee: d.dateArrivee.toISOString().slice(0,10),
              dateDepart: d.dateDepart.toISOString().slice(0,10),
              montant: d.montant,
              statut: d.statut,
              appartementNom: d.appartement.nomFr,
            }} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
