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

  return (
    <div>
      {photos.length > 0 ? (
        <div className="aspect-[21/9] overflow-hidden placeholder-gradient image-zoom mb-8 md:mb-10 -mt-2">
          <img src={photos[0]} alt={nom} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 md:gap-3 mb-8 md:mb-10 -mt-2 aspect-[21/9]">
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

      <div className="flex flex-wrap gap-x-10 gap-y-3 pb-8 mb-10 md:mb-14 border-b border-[var(--color-border)]">
        <div>
          <p className="text-[var(--foreground)]">{(appart.prixParNuit / 100).toFixed(2)} €</p>
          <p className="tracking-caps text-xs text-[var(--color-text-secondary)] mt-1">{tA("priceNight")}</p>
        </div>
        <div>
          <p className="text-[var(--foreground)]">{tA("guestsDefault")}</p>
          <p className="tracking-caps text-xs text-[var(--color-text-secondary)] mt-1">{tA("guests")}</p>
        </div>
        <div>
          <p className="text-[var(--foreground)]">{tA("bedroomsDefault")}</p>
          <p className="tracking-caps text-xs text-[var(--color-text-secondary)] mt-1">{tA("bedrooms")}</p>
        </div>
        <div>
          <p className="text-[var(--foreground)]">{tA("ratingDefault")}</p>
          <p className="tracking-caps text-xs text-[var(--color-text-secondary)] mt-1">{tA("rating")}</p>
        </div>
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

          <h2 className="font-serif text-2xl mt-12 mb-6 text-[var(--foreground)]">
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
