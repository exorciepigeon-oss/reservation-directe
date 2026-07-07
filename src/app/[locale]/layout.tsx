import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Fraunces, Inter } from "next/font/google";
import "../globals.css";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html lang={locale} className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <header className="border-b border-[var(--color-border)]">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-6 flex items-center justify-between">
              <a
                href={`/${locale}`}
                className="font-serif text-xl tracking-tight text-[var(--foreground)]"
              >
                Réservation directe
              </a>
              <LanguageSwitcher />
            </div>
          </header>
          <main className="max-w-[1200px] mx-auto px-6 md:px-10 py-10">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
