import { getTranslations } from "next-intl/server";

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
    </div>
  );
}
