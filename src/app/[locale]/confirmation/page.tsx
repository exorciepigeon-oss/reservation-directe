import { getTranslations } from "next-intl/server";

export default async function Confirmation({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "confirmation" });
  return (
    <div className="max-w-md mx-auto text-center py-16">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="mt-3 text-neutral-700">{t("body")}</p>
    </div>
  );
}
