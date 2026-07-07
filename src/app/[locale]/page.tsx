import { db } from "@/lib/db";
import ApartmentCard from "@/components/ApartmentCard";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const tA = await getTranslations({ locale, namespace: "apartment" });
  const apparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" } });

  return (
    <div>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-neutral-600 mt-2 mb-8">{t("subtitle")}</p>
      <div className="grid md:grid-cols-2 gap-6">
        {apparts.map(a => (
          <ApartmentCard
            key={a.id}
            slug={a.slug}
            nom={locale === "fr" ? a.nomFr : a.nomEn}
            descriptionCourte={locale === "fr" ? a.descriptionFr : a.descriptionEn}
            photo={a.photos[0]}
            prixParNuit={a.prixParNuit}
            locale={locale}
            labelBook={tA("book")}
            suffixPrix={tA("priceNight")}
          />
        ))}
      </div>
    </div>
  );
}
