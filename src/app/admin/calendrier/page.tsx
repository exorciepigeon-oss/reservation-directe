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
      <p className="tracking-caps-wide text-[var(--color-text-secondary)]">Admin</p>
      <div className="flex justify-between items-baseline mt-3 mb-8">
        <h1 className="font-serif text-3xl tracking-tight text-[var(--foreground)]">Calendrier · 6 prochains mois</h1>
        <div className="flex gap-4">
          <a href="/admin/blocage" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Blocage manuel</a>
          <a href="/admin/parametres" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Paramètres</a>
          <a href="/admin" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">← Retour</a>
        </div>
      </div>
      <div className="editorial-rule mb-10" />
      <div className="grid md:grid-cols-2 gap-10">
        {apparts.map(a => (
          <div key={a.id}>
            <h2 className="font-serif text-xl mb-3 text-[var(--foreground)]">{a.nomFr}</h2>
            <ul className="text-sm space-y-1 max-h-96 overflow-y-auto border border-[var(--color-border)] p-3">
              {a.datesBloquees.length === 0 && (
                <li className="text-[var(--color-text-secondary)]">Aucune date bloquée.</li>
              )}
              {a.datesBloquees.map(b => (
                <li key={b.id} className="flex justify-between py-1 text-[var(--foreground)]">
                  <span>{b.date.toISOString().slice(0, 10)}</span>
                  <span className="text-xs text-[var(--color-text-secondary)]">{b.source}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
