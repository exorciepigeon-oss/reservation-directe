import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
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
  const tF = await getTranslations({ locale, namespace: "footer" });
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
          <footer className="border-t border-[var(--color-border)] mt-16">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-12 md:py-16 grid md:grid-cols-3 gap-10 text-sm">
              <div>
                <p className="font-serif text-lg text-[var(--foreground)]">Réservation directe</p>
                <p className="mt-3 text-[var(--color-text-secondary)] leading-relaxed">
                  {tF("tagline")}
                </p>
              </div>
              <div>
                <p className="tracking-caps text-xs text-[var(--color-text-secondary)]">
                  {tF("contact")}
                </p>
                <p className="mt-3 text-[var(--foreground)]">edwardmariage@gmail.com</p>
                <p className="mt-1 text-[var(--foreground)]">+33 X XX XX XX XX</p>
              </div>
              <div>
                <p className="tracking-caps text-xs text-[var(--color-text-secondary)]">
                  {tF("legal")}
                </p>
                <p className="mt-3 text-[var(--color-text-secondary)] link-underline inline-block">{tF("mentions")}</p>
                <p className="mt-1 text-[var(--color-text-secondary)] link-underline inline-block">{tF("cgv")}</p>
              </div>
            </div>
            <div className="border-t border-[var(--color-border)]">
              <p className="max-w-[1200px] mx-auto px-6 md:px-10 py-6 text-xs text-[var(--color-text-secondary)]">
                Réservation directe — {tF("rights")}
              </p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
