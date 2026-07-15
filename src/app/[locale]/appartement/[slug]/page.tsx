import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import RequestForm from "@/components/RequestForm";
import ApartmentGallery from "@/components/ApartmentGallery";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) return {};
  const isFr = locale === "fr";
  const name = isFr ? appart.nomFr : appart.nomEn;
  const desc = (isFr ? appart.descriptionFr : appart.descriptionEn).split("\n\n")[0];
  const image = appart.photos[0]
    ? `${appart.photos[0].replace("/upload/", "/upload/c_fill,w_1200,h_630,q_auto,f_jpg/")}`
    : undefined;
  const url = `https://www.refletdessens.com/${locale}/appartement/${slug}`;
  return {
    title: `${name} · Reflet des Sens`,
    description: desc,
    openGraph: {
      title: name,
      description: desc,
      url,
      siteName: "Reflet des Sens",
      locale: isFr ? "fr_FR" : "en_US",
      type: "website",
      images: image ? [{ url: image, width: 1200, height: 630, alt: name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description: desc,
      images: image ? [image] : undefined,
    },
    alternates: {
      canonical: url,
      languages: {
        fr: `https://www.refletdessens.com/fr/appartement/${slug}`,
        en: `https://www.refletdessens.com/en/appartement/${slug}`,
      },
    },
  };
}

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

  const photos = appart.photos ?? [];
  const allApparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" }, select: { slug: true } });
  const numero = Math.max(1, allApparts.findIndex(a => a.slug === slug) + 1);

  const pageUrl = `https://www.refletdessens.com/${locale}/appartement/${slug}`;
  const floorSizeValue = slug === "appart-2" ? "45" : "50";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Accommodation",
        "@id": `${pageUrl}#accommodation`,
        name: nom,
        url: pageUrl,
        image: photos.slice(0, 6),
        description: desc,
        numberOfRooms: 1,
        occupancy: { "@type": "QuantitativeValue", maxValue: 4 },
        floorSize: { "@type": "QuantitativeValue", value: floorSizeValue, unitCode: "MTK" },
        amenityFeature: equip.map((e) => ({
          "@type": "LocationFeatureSpecification",
          name: e,
          value: true,
        })),
        address: {
          "@type": "PostalAddress",
          addressLocality: "Emmerin",
          addressRegion: "Hauts-de-France",
          postalCode: "59320",
          addressCountry: "FR",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Reflet des Sens",
            item: `https://www.refletdessens.com/${locale}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: nom,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="sticky top-[96px] md:top-[104px] z-40 bg-[var(--background)] -mx-6 md:-mx-10 px-6 md:px-10 py-4 flex items-center justify-between gap-4 border-b border-[var(--color-border)]">
        <span className="tracking-caps-wide text-[var(--color-text-secondary)] flex-1 min-w-0">
          N° {String(numero).padStart(2, "0")} · {locale === "fr" ? "Appartement" : "Apartment"} {numero} · Emmerin
        </span>
        <div className="tracking-caps-wide text-[var(--foreground)] text-right leading-tight shrink-0">
          <div className="whitespace-nowrap">
            <span className="text-[var(--color-text-secondary)] mr-2">{tA("weekDiscount")}</span>
            {(appart.prixParNuit / 100).toFixed(0)}&nbsp;{tA("priceNight")}
          </div>
          <div className="mt-0.5 whitespace-nowrap">
            <span className="text-[var(--color-text-secondary)] mr-2">{tA("weekend")}</span>
            {(appart.prixWeekend / 100).toFixed(0)}&nbsp;{tA("priceNight")}
          </div>
        </div>
      </div>
      <div className="editorial-rule -mx-6 md:-mx-10" />

      <ApartmentGallery photos={photos} videoUrl={appart.videoUrl} nom={nom} locale={locale} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Header + host — mobile order 1, desktop top-left */}
        <div className="order-1 md:col-span-7 md:col-start-1 md:row-start-1">
          <h1 className="display-2 text-5xl md:text-7xl text-[var(--foreground)]">
            {nom}
          </h1>
          <p className="mt-3 text-[var(--color-text-secondary)]">
            {tA("location")}
          </p>
          <p className="tracking-caps-wide text-[var(--color-text-secondary)] mt-4">
            {tA("guestsDefault")} · {tA("bedroomsDefault")} · {tA("ratingDefault")}
          </p>
          <p className="mt-6 font-serif italic text-[var(--color-text-secondary)] leading-relaxed text-lg">
            {desc}
          </p>

          <div className="editorial-rule mt-10 mb-8" />

          <h2 className="tracking-caps-wide text-[var(--color-text-secondary)] mb-6">
            {tA("hostTitle")}
          </h2>
          <div className="flex items-center gap-4">
            <img
              src="https://res.cloudinary.com/o1l9fcj3/image/upload/c_fill,g_face,w_120,h_120,q_auto,f_auto/v1784068213/b81524ef-164c-4346-91e7-0302b1f33023_zdkay4.avif"
              alt={tA("hostName")}
              className="w-14 h-14 rounded-full object-cover shrink-0 border border-[var(--color-border)]"
            />
            <div>
              <p className="font-serif text-lg text-[var(--foreground)]">{tA("hostName")}</p>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-md">
                {tA("hostBio")}
              </p>
            </div>
          </div>
        </div>

        {/* Booking — mobile order 2, desktop right column spanning both rows */}
        <div className="order-2 md:order-2 md:col-span-5 md:col-start-8 md:row-start-1 md:row-span-2">
          <div className="md:sticky md:top-24">
            <p className="tracking-caps-wide text-[var(--color-text-secondary)] mb-4">
              {tA("book")}
            </p>
            <div className="border border-[var(--color-border)] p-6 md:p-8">
              <RequestForm
                slug={slug}
                appartementId={appart.id}
                prixParNuit={appart.prixParNuit}
                prixWeekend={appart.prixWeekend}
                remiseSemaine={appart.remiseSemaine}
                remiseMois={appart.remiseMois}
                remiseDerniereMinute={appart.remiseDerniereMinute}
                locale={locale}
              />
            </div>
          </div>
        </div>

        {/* Amenities — mobile order 3 (bottom), desktop under header */}
        <div className="order-3 md:col-span-7 md:col-start-1 md:row-start-2">
          <div className="editorial-rule md:mt-0 mt-2 mb-8" />
          <h2 className="tracking-caps-wide text-[var(--color-text-secondary)] mb-4">
            {tA("amenities")}
          </h2>
          <ul>
            {equip.map((e, i) => (
              <li
                key={i}
                className="py-3 border-b border-[var(--color-border)] text-[var(--foreground)] first:border-t flex gap-4"
              >
                <span className="section-number w-8 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                {e}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
