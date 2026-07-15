import Link from "next/link";

type Props = {
  slug: string;
  nom: string;
  descriptionCourte: string;
  photo?: string;
  prixParNuit: number;
  prixWeekend?: number;
  locale: string;
  labelBook: string;
  suffixPrix: string;
  prefixPrix?: string;
  numero?: number;
  layout?: "left" | "right";
};

export default function ApartmentCard({
  slug, nom, descriptionCourte, photo, prixParNuit, prixWeekend, locale, labelBook, suffixPrix, prefixPrix,
  numero = 1, layout = "left",
}: Props) {
  const weekendLabel = locale === "fr" ? "Weekend" : "Weekend";
  const weekLabel = locale === "fr" ? "Semaine" : "Weekdays";
  return (
    <Link href={`/${locale}/appartement/${slug}`} className="group block">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">
        <div className={layout === "right" ? "md:order-2" : ""}>
          <span className="display-2 text-7xl md:text-8xl text-[var(--foreground)] transition-opacity duration-500 group-hover:opacity-60">
            {String(numero).padStart(2, "0")}
          </span>
        </div>
        <div className={layout === "right" ? "md:order-1" : ""}>
          <div className="aspect-[4/5] overflow-hidden placeholder-gradient image-zoom">
            {photo && (
              <img
                src={photo}
                alt={nom}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <div className="pt-5">
            <h2 className="font-serif text-2xl md:text-3xl text-[var(--foreground)]">{nom}</h2>
            <p className="tracking-caps-wide text-[var(--color-text-secondary)] mt-1">
              {locale === "fr" ? "Emmerin · Métropole lilloise" : "Emmerin · Lille metropolitan area"}
            </p>
            <p className="text-sm text-[var(--color-text-secondary)] mt-2 line-clamp-2">
              {descriptionCourte}
            </p>
            <div className="mt-4 flex justify-between items-end">
              <div className="text-[var(--foreground)]">
                <div>
                  <span className="tracking-caps text-xs text-[var(--color-text-secondary)] mr-2">{weekLabel}</span>
                  {(prixParNuit / 100).toFixed(0)} {suffixPrix}
                </div>
                {prixWeekend && prixWeekend !== prixParNuit && (
                  <div className="mt-1">
                    <span className="tracking-caps text-xs text-[var(--color-text-secondary)] mr-2">{weekendLabel}</span>
                    {(prixWeekend / 100).toFixed(0)} {suffixPrix}
                  </div>
                )}
              </div>
              <span className="tracking-caps-wide text-[var(--foreground)] link-underline inline-flex items-center gap-1">
                {labelBook}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
