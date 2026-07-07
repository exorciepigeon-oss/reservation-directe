import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import RequestForm from "@/components/RequestForm";

export const dynamic = "force-dynamic";

export default async function AppartPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) notFound();
  const tA = await getTranslations({ locale, namespace: "apartment" });

  const nom = locale === "fr" ? appart.nomFr : appart.nomEn;
  const desc = locale === "fr" ? appart.descriptionFr : appart.descriptionEn;
  const equip = locale === "fr" ? appart.equipementsFr : appart.equipementsEn;

  return (
    <div>
      <div className="aspect-[21/9] overflow-hidden placeholder-gradient mb-10 md:mb-14 -mt-2">
        {appart.photos[0] && (
          <img src={appart.photos[0]} alt={nom} className="w-full h-full object-cover" />
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-12 md:gap-16">
        <div className="md:col-span-2">
          <h1 className="font-serif text-4xl md:text-5xl tracking-tight text-[var(--foreground)]">
            {nom}
          </h1>
          <p className="mt-6 text-[var(--color-text-secondary)] leading-relaxed text-lg">
            {desc}
          </p>

          <h2 className="font-serif text-2xl mt-12 mb-4 text-[var(--foreground)]">
            {tA("amenities")}
          </h2>
          <ul>
            {equip.map((e, i) => (
              <li
                key={i}
                className="py-3 border-b border-[var(--color-border)] text-[var(--foreground)] first:border-t"
              >
                {e}
              </li>
            ))}
          </ul>

          <p className="mt-8 text-lg text-[var(--foreground)]">
            {(appart.prixParNuit / 100).toFixed(2)} <span className="text-[var(--color-text-secondary)]">{tA("priceNight")}</span>
          </p>
        </div>

        <div className="md:col-span-1">
          <div className="md:sticky md:top-8">
            <RequestForm
              slug={slug}
              appartementId={appart.id}
              prixParNuit={appart.prixParNuit}
              locale={locale}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
