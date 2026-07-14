import { Fraunces, Inter } from "next/font/google";
import "../globals.css";
import { Analytics } from "@vercel/analytics/next";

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

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans">
        <main className="max-w-6xl mx-auto p-6 md:p-10">{children}</main>
        <Analytics />
      </body>
    </html>
  );
}
