import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import "../globals.css";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <header className="border-b p-4 flex justify-between">
            <a href={`/${locale}`} className="font-semibold">Réservation directe</a>
            <LanguageSwitcher />
          </header>
          <main className="max-w-5xl mx-auto p-6">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
