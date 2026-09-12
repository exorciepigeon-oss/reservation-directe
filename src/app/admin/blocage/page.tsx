import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import BlocageCalendar from "@/components/admin/BlocageCalendar";

export const dynamic = "force-dynamic";

export default async function AdminBlocage() {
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
      debloqueOverrides: {
        where: { date: { gte: now, lte: dans6mois } },
        orderBy: { date: "asc" },
      },
    },
  });

  return (
    <div>
      <p className="tracking-caps-wide text-[var(--color-text-secondary)]">Admin</p>
      <div className="flex justify-between items-baseline mt-3 mb-8">
        <h1 className="font-serif text-3xl tracking-tight text-[var(--foreground)]">Blocage manuel</h1>
        <div className="flex gap-4">
          <a href="/admin/parametres" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">Paramètres</a>
          <a href="/admin" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">← Retour</a>
        </div>
      </div>
      <div className="editorial-rule mb-10" />
      <div className="grid md:grid-cols-2 gap-10">
        {apparts.map(a => (
          <div key={a.id}>
            <h2 className="font-serif text-xl mb-3 text-[var(--foreground)]">{a.nomFr}</h2>
            <BlocageCalendar
              appartementId={a.id}
              initialBlocks={a.datesBloquees.map(b => ({
                date: b.date.toISOString().slice(0, 10),
                source: b.source,
              }))}
              initialOverrides={a.debloqueOverrides.map(o => o.date.toISOString().slice(0, 10))}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
