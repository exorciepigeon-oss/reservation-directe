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
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-bold">Demandes</h1>
        <a href="/admin/calendrier" className="text-blue-600 underline">Voir calendrier</a>
      </div>
      <table className="w-full border-collapse bg-white">
        <thead className="bg-neutral-100 text-left text-sm">
          <tr>
            <th className="p-2">Appart</th>
            <th className="p-2">Client</th>
            <th className="p-2">Dates</th>
            <th className="p-2">Montant</th>
            <th className="p-2">Statut</th>
            <th className="p-2">Actions</th>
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
