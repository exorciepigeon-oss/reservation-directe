import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function Confirmation({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "confirmation" });
  return (
    <div className="max-w-md mx-auto text-center py-24">
      <h1 className="font-serif text-4xl tracking-tight text-[var(--foreground)]">{t("title")}</h1>
      <div className="w-12 border-t border-[var(--color-border)] mx-auto my-6" />
      <p className="text-[var(--color-text-secondary)] leading-relaxed">{t("body")}</p>
      <p className="mt-10 text-sm text-[var(--color-text-secondary)]">{t("browse")}</p>
      <Link
        href={`/${locale}`}
        className="mt-4 inline-block border border-[var(--foreground)] text-[var(--foreground)] text-sm px-6 py-3 hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-colors"
      >
        {t("browseCta")}
      </Link>
    </div>
  );
}
