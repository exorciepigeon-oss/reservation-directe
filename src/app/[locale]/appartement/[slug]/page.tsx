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

  const photos = appart.photos ?? [];
  const allApparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" }, select: { slug: true } });
  const numero = Math.max(1, allApparts.findIndex(a => a.slug === slug) + 1);

  return (
    <div>
      <div className="sticky top-[73px] md:top-[89px] z-40 bg-[var(--background)]/95 backdrop-blur -mx-6 md:-mx-10 px-6 md:px-10 py-4 flex items-center justify-between">
        <span className="tracking-caps-wide text-[var(--color-text-secondary)]">
          N° {String(numero).padStart(2, "0")} · {locale === "fr" ? "Appartement" : "Apartment"} {numero} · Emmerin
        </span>
        <span className="tracking-caps-wide text-[var(--foreground)]">
          {(appart.prixParNuit / 100).toFixed(2)} {tA("priceNight")}
        </span>
      </div>
      <div className="editorial-rule -mx-6 md:-mx-10" />

      {photos.length > 0 ? (
        <div className="aspect-[4/5] md:aspect-[21/9] overflow-hidden placeholder-gradient image-zoom my-8 md:my-10 -mx-6 md:mx-0">
          <img src={photos[0]} alt={nom} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 md:gap-3 my-8 md:my-10 aspect-[4/5] md:aspect-[21/9]">
          <div className="placeholder-gradient image-zoom" />
          <div className="grid grid-rows-2 gap-2 md:gap-3">
            <div className="placeholder-gradient image-zoom" />
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              <div className="placeholder-gradient image-zoom" />
              <div className="placeholder-gradient image-zoom" />
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-7">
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

          <div className="editorial-rule mt-10 mb-8" />

          <h2 className="tracking-caps-wide text-[var(--color-text-secondary)] mb-6">
            {tA("hostTitle")}
          </h2>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full placeholder-gradient shrink-0" />
            <div>
              <p className="font-serif text-lg text-[var(--foreground)]">{tA("hostName")}</p>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-md">
                {tA("hostBio")}
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="md:sticky md:top-24">
            <p className="tracking-caps-wide text-[var(--color-text-secondary)] mb-4">
              {tA("book")}
            </p>
            <div className="border border-[var(--color-border)] p-6 md:p-8">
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
    </div>
  );
}
