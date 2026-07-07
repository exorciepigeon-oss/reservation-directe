import { useTranslations } from "next-intl";

export default function Home() {
  const t = useTranslations("home");
  return (
    <div>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-neutral-600 mt-2">{t("subtitle")}</p>
    </div>
  );
}
