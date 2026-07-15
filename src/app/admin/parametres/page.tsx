import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import ParametresForm from "@/components/admin/ParametresForm";

export const dynamic = "force-dynamic";

export default async function AdminParametres() {
  if (!(await isAdmin())) redirect("/admin/login");

  const config = await db.siteConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });

  return (
    <div>
      <p className="tracking-caps-wide text-[var(--color-text-secondary)]">Admin</p>
      <div className="flex justify-between items-baseline mt-3 mb-8">
        <h1 className="font-serif text-3xl tracking-tight text-[var(--foreground)]">Paramètres réputation</h1>
        <a href="/admin" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">← Retour</a>
      </div>
      <div className="editorial-rule mb-10" />
      <ParametresForm
        initial={{
          noteMoyenne: config.noteMoyenne,
          nbSejours: config.nbSejours,
          nbNuits: config.nbNuits,
          nbCommentaires: config.nbCommentaires,
          superhote: config.superhote,
          economieMax: config.economieMax,
        }}
      />
    </div>
  );
}
