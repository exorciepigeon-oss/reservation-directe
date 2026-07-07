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
  const tE = await getTranslations({ locale, namespace: "editorial" });
  const tP = await getTranslations({ locale, namespace: "pillars" });
  const apparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" } });

  return (
    <div>
      <section className="max-w-2xl mb-16 animate-fade">
        <h1 className="font-serif text-5xl md:text-6xl tracking-tight text-[var(--foreground)]">
          {t("title")}
        </h1>
        <p className="mt-5 text-lg text-[var(--color-text-secondary)] animate-fade animate-fade-delayed">{t("subtitle")}</p>
        <div className="mt-10 w-16 border-t border-[var(--color-border)]" />
      </section>
      <div className="grid md:grid-cols-2 gap-10 md:gap-14 animate-fade animate-fade-delayed-2">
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

      <p className="mt-20 md:mt-24 text-center font-serif italic text-lg text-[var(--color-text-secondary)] max-w-xl mx-auto leading-relaxed">
        {tE("line")}
      </p>

      <section className="mt-20 md:mt-24 pt-16 md:pt-20 border-t border-[var(--color-border)]">
        <h2 className="font-serif text-2xl md:text-3xl text-center text-[var(--foreground)] mb-12 md:mb-16">
          {tP("title")}
        </h2>
        <div className="grid md:grid-cols-3 gap-10 md:gap-14">
          {(["commission", "human", "flexibility"] as const).map(key => (
            <div key={key} className="text-center md:text-left">
              <h3 className="font-serif text-lg text-[var(--foreground)]">{tP(`${key}.title`)}</h3>
              <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {tP(`${key}.body`)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
