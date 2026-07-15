import { db } from "@/lib/db";
import ApartmentCard from "@/components/ApartmentCard";
import StarRating from "@/components/StarRating";
import FranceMap from "@/components/FranceMap";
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
  const tP = await getTranslations({ locale, namespace: "pillars" });
  const tM = await getTranslations({ locale, namespace: "meta" });
  const tMan = await getTranslations({ locale, namespace: "manifesto" });
  const tMap = await getTranslations({ locale, namespace: "map" });
  const tS = await getTranslations({ locale, namespace: "social" });
  const apparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" } });
  const config = await db.siteConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });

  const isFr = locale === "fr";
  const businessDescription = isFr
    ? "Deux appartements design à Emmerin, près de Lille. Spa, jacuzzi, sauna privatifs. Sans intermédiaire."
    : "Two design apartments in Emmerin, near Lille. Private spa, jacuzzi, sauna. No middlemen.";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LodgingBusiness",
        "@id": "https://www.refletdessens.com/#business",
        name: "Reflet des Sens",
        url: "https://www.refletdessens.com",
        logo: "https://res.cloudinary.com/o1l9fcj3/image/upload/v1784068213/Logo_site_BN_l8bbcn.png",
        image: "https://res.cloudinary.com/o1l9fcj3/image/upload/v1783601655/image00003_mjluh4.jpg",
        description: businessDescription,
        email: "contact@refletdessens.com",
        telephone: ["+33612474852", "+33672879115"],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Emmerin",
          addressRegion: "Hauts-de-France",
          postalCode: "59320",
          addressCountry: "FR",
        },
        priceRange: "€€",
        amenityFeature: [
          { "@type": "LocationFeatureSpecification", name: "Wi-Fi", value: true },
          { "@type": "LocationFeatureSpecification", name: "Parking", value: true },
          { "@type": "LocationFeatureSpecification", name: "Jacuzzi", value: true },
          { "@type": "LocationFeatureSpecification", name: "Sauna", value: true },
          { "@type": "LocationFeatureSpecification", name: "Salle de sport", value: true },
          { "@type": "LocationFeatureSpecification", name: "Climatisation", value: true },
          { "@type": "LocationFeatureSpecification", name: "Borne recharge VE", value: true },
        ],
      },
      {
        "@type": "WebSite",
        "@id": "https://www.refletdessens.com/#website",
        url: "https://www.refletdessens.com",
        name: "Reflet des Sens",
        publisher: { "@id": "https://www.refletdessens.com/#business" },
        inLanguage: ["fr-FR", "en-US"],
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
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
        </div>
      </section>

      {/* SECTION 2 — SOCIAL PROOF */}
      <section className="py-16 md:py-20">
        <div className="editorial-rule" />
        <div className="flex items-baseline justify-between mt-10">
          <p className="section-number">{tS("sectionNumber")}</p>
          <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
            {tS("sectionLabel")}
          </p>
        </div>
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-6">
          {config.superhote && (
            <div>
              <h3 className="font-serif text-lg md:text-xl text-[var(--foreground)]">
                {tS("superhoteTitle")}
              </h3>
              <p className="mt-2 text-xs tracking-caps text-[var(--color-text-secondary)]">
                {tS("superhoteSubtitle")}
              </p>
            </div>
          )}
          <div>
            <p className="display-2 text-4xl md:text-5xl text-[var(--foreground)]">
              {config.noteMoyenne.toFixed(2)}
            </p>
            <div className="mt-3">
              <StarRating rating={config.noteMoyenne} size={18} />
            </div>
            <p className="mt-3 text-xs tracking-caps text-[var(--color-text-secondary)]">
              {tS("ratingLabel")}
            </p>
          </div>
          <div>
            <p className="display-2 text-4xl md:text-5xl text-[var(--foreground)]">
              {config.nbSejours}
              <span className="text-base md:text-lg font-sans text-[var(--color-text-secondary)]">
                {" "}· {config.nbNuits} {tS("sejoursSuffix")}
              </span>
            </p>
            <p className="mt-3 text-xs tracking-caps text-[var(--color-text-secondary)]">
              {tS("sejoursLabel")}
            </p>
          </div>
          <div>
            <p className="display-2 text-4xl md:text-5xl text-[var(--foreground)]">
              {config.nbCommentaires}
            </p>
            <p className="mt-3 text-xs tracking-caps text-[var(--color-text-secondary)]">
              {tS("commentsLabel")}
            </p>
          </div>
        </div>
        <div className="mt-10">
          <p className="inline-block text-sm text-[var(--foreground)] bg-[var(--color-border)]/40 rounded-full px-4 py-2">
            {tS("priceAdvantageBefore")}{" "}
            <strong className="font-semibold">{config.economieMax}%</strong>{" "}
            {tS("priceAdvantageAfter")}
          </p>
        </div>
        <div className="editorial-rule mt-10" />
      </section>

      {/* SECTION 3 — APARTMENTS INDEX */}
      <section>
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
              prixWeekend={a.prixWeekend}
              locale={locale}
              labelBook={tA("book")}
              suffixPrix={tA("priceNight")}
              prefixPrix={tA("priceFrom")}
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

      {/* SECTION 5 — LOCATION MAP */}
      <section className="py-16 md:py-24 border-t border-[var(--color-border)]">
        <div className="max-w-3xl mx-auto text-center px-6">
          <FranceMap />
          <p className="tracking-caps-wide text-[var(--color-text-secondary)] mt-6">
            {tMap("locationLabel")}
          </p>
          <a
            href="https://www.google.com/maps/search/?api=1&query=18+rue+Paul+Lafargue+Emmerin+59320+France"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block px-6 py-3 border border-[var(--color-border)] tracking-caps-wide text-sm text-[var(--foreground)] hover:border-[var(--foreground)] transition"
          >
            {tMap("openMaps")}
          </a>
        </div>
      </section>

      {/* SECTION 6 — MANIFESTO */}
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
