import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminCalendrier() {
  if (!(await isAdmin())) redirect("/admin/login");

  const now = new Date();
  const dans6mois = new Date();
  dans6mois.setMonth(now.getMonth() + 6);

  const apparts = await db.appartement.findMany({
    include: {
      datesBloquees: {
        where: { date: { gte: now, lte: dans6mois } },
        orderBy: { date: "asc" },
      },
    },
  });

  return (
    <div>
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Calendrier — 6 prochains mois</h1>
        <a href="/admin" className="text-blue-600 underline">← Retour</a>
      </div>
      <div className="grid md:grid-cols-2 gap-8">
        {apparts.map(a => (
          <div key={a.id}>
            <h2 className="font-semibold mb-2">{a.nomFr}</h2>
            <ul className="text-sm space-y-1 max-h-96 overflow-y-auto border rounded p-2 bg-white">
              {a.datesBloquees.length === 0 && (
                <li className="text-neutral-500">Aucune date bloquée.</li>
              )}
              {a.datesBloquees.map(b => (
                <li key={b.id} className="flex justify-between">
                  <span>{b.date.toISOString().slice(0, 10)}</span>
                  <span className="text-xs text-neutral-500">{b.source}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
