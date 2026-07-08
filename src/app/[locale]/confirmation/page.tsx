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
    <div className="max-w-2xl mx-auto text-center py-24">
      <p className="section-number">N° 04</p>
      <div className="editorial-rule mt-4 mb-10" />
      <h1 className="display-1 text-6xl md:text-8xl text-[var(--foreground)]">
        {locale === "fr" ? "Merci." : "Thank you."}
      </h1>
      <div className="editorial-rule mt-10 mb-8" />
      <p className="text-[var(--color-text-secondary)] leading-relaxed">{t("body")}</p>
      <p className="mt-10 text-sm text-[var(--color-text-secondary)]">{t("browse")}</p>
      <Link
        href={`/${locale}`}
        className="mt-4 inline-block tracking-caps-wide text-[var(--foreground)] link-underline"
      >
        ← {t("browseCta")}
      </Link>
    </div>
  );
}
