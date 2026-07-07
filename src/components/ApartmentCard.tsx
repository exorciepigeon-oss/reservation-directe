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
    <Link
      href={`/${locale}/appartement/${slug}`}
      className="block border rounded-lg overflow-hidden hover:shadow-lg transition"
    >
      <div className="aspect-video bg-neutral-200">
        {photo && <img src={photo} alt={nom} className="w-full h-full object-cover" />}
      </div>
      <div className="p-4">
        <h2 className="font-semibold text-lg">{nom}</h2>
        <p className="text-sm text-neutral-600 mt-1 line-clamp-2">{descriptionCourte}</p>
        <div className="mt-3 flex justify-between items-center">
          <span className="font-medium">{(prixParNuit / 100).toFixed(2)} {suffixPrix}</span>
          <span className="text-sm text-blue-600">{labelBook} →</span>
        </div>
      </div>
    </Link>
  );
}
