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
    <div className="grid md:grid-cols-2 gap-8">
      <div>
        <div className="aspect-video bg-neutral-200 mb-4 rounded overflow-hidden">
          {appart.photos[0] && (
            <img src={appart.photos[0]} alt={nom} className="w-full h-full object-cover" />
          )}
        </div>
        <h1 className="text-2xl font-bold">{nom}</h1>
        <p className="mt-2 text-neutral-700">{desc}</p>
        <h2 className="font-semibold mt-6">{tA("amenities")}</h2>
        <ul className="list-disc pl-5 mt-2">
          {equip.map((e, i) => <li key={i}>{e}</li>)}
        </ul>
        <p className="mt-4 font-medium">
          {(appart.prixParNuit / 100).toFixed(2)} {tA("priceNight")}
        </p>
      </div>
      <div>
        <RequestForm
          slug={slug}
          appartementId={appart.id}
          prixParNuit={appart.prixParNuit}
          locale={locale}
        />
      </div>
    </div>
  );
}
