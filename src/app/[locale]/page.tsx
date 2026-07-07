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
      <section className="max-w-2xl mb-16">
        <h1 className="font-serif text-5xl md:text-6xl tracking-tight text-[var(--foreground)]">
          {t("title")}
        </h1>
        <p className="mt-5 text-lg text-[var(--color-text-secondary)]">{t("subtitle")}</p>
        <div className="mt-10 w-16 border-t border-[var(--color-border)]" />
      </section>
      <div className="grid md:grid-cols-2 gap-10 md:gap-14">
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
