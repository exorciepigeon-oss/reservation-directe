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
  const tM = await getTranslations({ locale, namespace: "meta" });
  const tMan = await getTranslations({ locale, namespace: "manifesto" });
  const apparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" } });
  const year = new Date().getFullYear();

  return (
    <div>
      {/* SECTION 1 — HERO */}
      <section className="min-h-[85vh] flex flex-col justify-center">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-10">
          <div className="md:col-span-8">
            <h1 className="display-1 text-[16vw] md:text-[10vw] lg:text-[9rem] text-[var(--foreground)] animate-fade">
              {t("title")}.
            </h1>
            <div className="editorial-rule w-full md:w-2/3 mt-6 animate-fade animate-fade-delayed" />
            <p className="mt-6 text-lg md:text-xl text-[var(--color-text-secondary)] md:w-3/4 md:col-span-6 animate-fade animate-fade-delayed-2">
              {t("subtitle")}
            </p>
          </div>
          <div className="md:col-span-4 md:self-start md:pt-4 animate-fade animate-fade-delayed-2">
            <p className="section-number">{tM("issue")}</p>
            <p className="font-serif text-lg text-[var(--foreground)] mt-3">
              {locale === "fr" ? "Deux adresses" : "Two homes"}
            </p>
            <p className="tracking-caps-wide text-[var(--color-text-secondary)] mt-3">
              {year} · {locale.toUpperCase()}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2 — EDITORIAL LINE */}
      <div className="editorial-rule" />
      <section className="py-24 md:py-32 grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-6">
        <div className="md:col-span-4">
          <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
            {tM("editorNote")}
          </p>
        </div>
        <div className="md:col-span-8">
          <p className="font-serif italic text-2xl md:text-3xl text-[var(--foreground)] leading-snug">
            {tE("line")}
          </p>
        </div>
      </section>

      {/* SECTION 3 — APARTMENTS INDEX */}
      <section>
        <div className="flex items-baseline justify-between">
          <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
            {tM("addressesLabel")}
          </p>
          <p className="section-number">N° 01 — N° 02</p>
        </div>
        <div className="editorial-rule mt-4" />
        <div className="mt-16 md:mt-20 space-y-16 md:space-y-24">
          {apparts.map((a, i) => (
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
              numero={i + 1}
              layout={i % 2 === 0 ? "left" : "right"}
            />
          ))}
        </div>
      </section>

      {/* SECTION 4 — WHY */}
      <section className="py-24 md:py-32">
        <div className="flex items-baseline justify-between">
          <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
            {tM("whyLabel")}
          </p>
          <p className="section-number">N° 03</p>
        </div>
        <div className="editorial-rule mt-4" />
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-0">
          {(["commission", "human", "flexibility"] as const).map((key, i) => (
            <div
              key={key}
              className={i > 0 ? "md:border-l md:pl-8 md:vertical-rule" : ""}
            >
              <p className="display-2 text-6xl md:text-7xl text-[var(--foreground)]">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="font-serif text-lg text-[var(--foreground)] mt-4">{tP(`${key}.title`)}</h3>
              <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {tP(`${key}.body`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5 — MANIFESTO */}
      <section className="py-24 md:py-32 max-w-4xl mx-auto text-center">
        <p className="pull-quote text-4xl md:text-6xl text-[var(--foreground)]">
          {tMan("quote")}
        </p>
        <p className="tracking-caps-wide text-[var(--color-text-secondary)] mt-6">
          {tMan("attribution")}
        </p>
      </section>
    </div>
  );
}
