import { getTranslations } from "next-intl/server";
import ContactForm from "@/components/ContactForm";

export const dynamic = "force-dynamic";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return (
    <div className="max-w-2xl mx-auto py-10 md:py-16">
      <span className="tracking-caps-wide text-[var(--color-text-secondary)]">{t("label")}</span>
      <h1 className="display-2 text-4xl md:text-6xl text-[var(--foreground)] mt-4">
        {t("title")}
      </h1>
      <p className="mt-4 font-serif italic text-[var(--color-text-secondary)] leading-relaxed text-lg">
        {t("subtitle")}
      </p>
      <div className="editorial-rule mt-8 mb-8" />
      <ContactForm locale={locale} />
    </div>
  );
}
