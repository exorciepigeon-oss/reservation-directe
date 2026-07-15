import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Fraunces, Inter } from "next/font/google";
import "../globals.css";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale === "fr";
  const title = "Reflet des Sens · Location de logement à Emmerin";
  const titleEn = "Reflet des Sens · Apartment rentals in Emmerin";
  const desc = "Deux appartements design à Emmerin, près de Lille. Spa, jacuzzi, sauna privatifs. Sans intermédiaire.";
  const descEn = "Two design apartments in Emmerin, near Lille. Private spa, jacuzzi, sauna. No middlemen.";
  const url = `https://www.refletdessens.com/${locale}`;
  return {
    metadataBase: new URL("https://www.refletdessens.com"),
    title: isFr ? title : titleEn,
    description: isFr ? desc : descEn,
    openGraph: {
      title: isFr ? title : titleEn,
      description: isFr ? desc : descEn,
      url,
      siteName: "Reflet des Sens",
      locale: isFr ? "fr_FR" : "en_US",
      type: "website",
      images: [
        {
          url: "https://res.cloudinary.com/o1l9fcj3/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/v1783601655/image00003_mjluh4.jpg",
          width: 1200,
          height: 630,
          alt: "Reflet des Sens",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: isFr ? title : titleEn,
      description: isFr ? desc : descEn,
      images: ["https://res.cloudinary.com/o1l9fcj3/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/v1783601655/image00003_mjluh4.jpg"],
    },
    alternates: {
      canonical: url,
      languages: {
        fr: "https://www.refletdessens.com/fr",
        en: "https://www.refletdessens.com/en",
      },
    },
    icons: { icon: "/icon.png", apple: "/apple-icon.png" },
  };
}

const noFoucScript = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme = stored === "dark" || stored === "light" ? stored : "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFoucScript }} />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <header className="sticky top-0 bg-[var(--background)]/95 backdrop-blur z-50 border-b border-[var(--color-border)]">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-6 flex items-center justify-between">
              <a
                href={`/${locale}`}
                className="flex items-center gap-3"
                aria-label="Reflet des Sens"
              >
                <img
                  src="https://res.cloudinary.com/o1l9fcj3/image/upload/v1783605350/IMG_2200-removebg-preview_ckihho.png"
                  alt="Reflet des Sens"
                  className="h-12 w-12 md:h-14 md:w-14 object-contain"
                />
                <span className="font-serif text-xl tracking-tight text-[var(--foreground)]">
                  Reflet des Sens
                </span>
              </a>
              <div className="flex items-center gap-5">
                <a href={`/${locale}/contact`} className="tracking-caps-wide text-sm text-[var(--color-text-secondary)] hover:text-[var(--foreground)] transition">
                  {tF("contact")}
                </a>
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </div>
          </header>
          <main className="max-w-[1200px] mx-auto px-6 md:px-10 py-10">{children}</main>
          <footer className="editorial-rule border-t border-[var(--color-border)] mt-16">
            <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-12 md:py-16 grid md:grid-cols-3 gap-10 text-sm">
              <div>
                <img
                  src="https://res.cloudinary.com/o1l9fcj3/image/upload/v1783605350/IMG_2200-removebg-preview_ckihho.png"
                  alt="Reflet des Sens"
                  className="h-16 w-16 object-contain"
                />
                <p className="mt-3 text-[var(--color-text-secondary)] leading-relaxed">
                  {tF("tagline")}
                </p>
              </div>
              <div>
                <p className="tracking-caps-wide text-[var(--color-text-secondary)]">
                  {tF("contact")}
                </p>
                <p className="mt-3 text-[var(--foreground)]">
                  <a href="mailto:contact@refletdessens.com" className="link-underline">contact@refletdessens.com</a>
                </p>
                <p className="mt-1 text-[var(--foreground)]">
                  <a href="tel:+33612474852" className="link-underline">06 12 47 48 52</a>
                </p>
                <p className="mt-1 text-[var(--foreground)]">
                  <a href="tel:+33672879115" className="link-underline">06 72 87 91 15</a>
                </p>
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
                Reflet des Sens · {tF("rights")}
              </p>
            </div>
          </footer>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
