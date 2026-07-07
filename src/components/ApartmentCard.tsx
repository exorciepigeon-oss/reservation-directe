import Link from "next/link";

type Props = {
  slug: string;
  nom: string;
  descriptionCourte: string;
  photo?: string;
  prixParNuit: number;
  locale: string;
  labelBook: string;
  suffixPrix: string;
};

export default function ApartmentCard({
  slug, nom, descriptionCourte, photo, prixParNuit, locale, labelBook, suffixPrix,
}: Props) {
  return (
    <Link href={`/${locale}/appartement/${slug}`} className="block group">
      <div className="aspect-[3/2] overflow-hidden placeholder-gradient">
        {photo && (
          <img
            src={photo}
            alt={nom}
            className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="pt-5">
        <h2 className="font-serif text-xl text-[var(--foreground)]">{nom}</h2>
        <p className="text-sm text-[var(--color-text-secondary)] mt-2 line-clamp-2">
          {descriptionCourte}
        </p>
        <div className="mt-4 flex justify-between items-center">
          <span className="text-[var(--foreground)]">
            {(prixParNuit / 100).toFixed(2)} {suffixPrix}
          </span>
          <span className="text-sm text-[var(--foreground)] inline-flex items-center gap-1">
            {labelBook}
            <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
