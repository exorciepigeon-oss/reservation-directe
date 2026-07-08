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
  const year = new Date().getFullYear();
  return (
    <html lang={locale} className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <header className="sticky top-0 bg-[var(--background)]/95 backdrop-blur z-50 border-b border-[var(--color-border)]">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-6 flex items-center justify-between md:grid md:grid-cols-3">
              <span className="hidden md:block section-number">N° 01 — {year}</span>
              <a
                href={`/${locale}`}
                className="font-serif text-xl tracking-tight text-[var(--foreground)] md:text-center"
              >
                Réservation directe
              </a>
              <div className="md:justify-self-end">
                <LanguageSwitcher />
              </div>
            </div>
          </header>
          <main className="max-w-[1200px] mx-auto px-6 md:px-10 py-10">{children}</main>
          <footer className="editorial-rule border-t border-[var(--color-border)] mt-16">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-12 md:py-16 grid md:grid-cols-3 gap-10 text-sm">
              <div>
                <p className="tracking-caps-wide text-[var(--color-text-secondary)]">N° 01</p>
                <p className="font-serif text-lg text-[var(--foreground)] mt-2">Réservation directe</p>
                <p className="mt-3 text-[var(--color-text-secondary)] leading-relaxed">
                  {tF("tagline")}
                </p>
              </div>
              <div>
                <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
                  {tF("contact")}
                </p>
                <p className="mt-3 text-[var(--foreground)]">edwardmariage@gmail.com</p>
                <p className="mt-1 text-[var(--foreground)]">+33 X XX XX XX XX</p>
              </div>
              <div>
                <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
                  {tF("legal")}
                </p>
                <p className="mt-3 text-[var(--color-text-secondary)] link-underline inline-block">{tF("mentions")}</p>
                <p className="mt-1 text-[var(--color-text-secondary)] link-underline inline-block">{tF("cgv")}</p>
              </div>
            </div>
            <div className="border-t border-[var(--color-border)]">
              <p className="max-w-[1200px] mx-auto px-6 md:px-10 py-6 text-xs tracking-caps-wide text-[var(--color-text-secondary)] md:text-right">
                Réservation directe — {tF("rights")}
              </p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
