"use client";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { calculerPrix } from "@/lib/pricing";

export default function RequestForm({
  slug, appartementId, prixParNuit, prixWeekend, remiseSemaine, remiseMois, remiseDerniereMinute, locale,
}: {
  slug: string; appartementId: string; prixParNuit: number; prixWeekend: number;
  remiseSemaine: number; remiseMois: number; remiseDerniereMinute: number; locale: string;
}) {
  const t = useTranslations("form");
  const router = useRouter();
  const [dates, setDates] = useState<{ a: Date; d: Date } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calendarVersion, setCalendarVersion] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dates) { setError("Sélectionnez des dates"); return; }
    setLoading(true); setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/demandes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appartementId,
          nomClient: fd.get("nomClient"),
          emailClient: fd.get("emailClient"),
          telephoneClient: fd.get("telephoneClient"),
          dateArrivee: dates.a.toISOString().slice(0, 10),
          dateDepart: dates.d.toISOString().slice(0, 10),
          nbPersonnes: Number(fd.get("nbPersonnes")),
          message: fd.get("message") || undefined,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error ?? "Erreur");
        if (res.status === 409) {
          setDates(null);
          setCalendarVersion(n => n + 1);
        }
        return;
      }
      router.push(`/${locale}/confirmation`);
    } catch {
      setError(locale === "fr" ? "Erreur réseau. Veuillez réessayer." : "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const prix = dates
    ? calculerPrix(dates.a, dates.d, prixParNuit, prixWeekend, remiseSemaine, remiseMois, remiseDerniereMinute)
    : null;

  const inputClass =
    "w-full bg-transparent border-0 border-b border-[var(--color-border)] py-3 text-[var(--foreground)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:border-[var(--foreground)] transition";

  return (
    <div>
      <AvailabilityCalendar key={calendarVersion} slug={slug} locale={locale} onSelect={(a, d) => { setDates(a && d ? { a, d } : null); setError(null); }} />
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input name="nomClient" placeholder={t("name")} required className={inputClass} />
        <input name="emailClient" type="email" placeholder={t("email")} required className={inputClass} />
        <input name="telephoneClient" type="tel" placeholder={t("phone")} required className={inputClass} />
        <input name="nbPersonnes" type="number" min={1} max={20} placeholder={t("people")} required className={inputClass} />
        <textarea name="message" placeholder={t("message")} className={inputClass} rows={3} />
        {dates && prix && (
          <div className="text-sm py-3 border-t border-[var(--color-border)] space-y-1.5">
            {prix.nuitsBase > 0 && (
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span className="tracking-caps text-xs">
                  {prix.nuitsBase} × {(prixParNuit / 100).toFixed(2)} €
                </span>
                <span>{(prix.nuitsBase * prixParNuit / 100).toFixed(2)} €</span>
              </div>
            )}
            {prix.nuitsWeekend > 0 && (
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span className="tracking-caps text-xs">
                  {prix.nuitsWeekend} × {(prixWeekend / 100).toFixed(2)} €
                </span>
                <span>{(prix.nuitsWeekend * prixWeekend / 100).toFixed(2)} €</span>
              </div>
            )}
            {prix.remiseDureePct > 0 && (
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span className="tracking-caps text-xs">{t("discount")} {prix.remiseDureePct}% ({prix.nuits >= 28 ? t("monthDiscount") : t("weekDiscount")})</span>
                <span>−{(prix.remiseDureeMontant / 100).toFixed(2)} €</span>
              </div>
            )}
            {prix.remiseDerniereMinutePct > 0 && (
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span className="tracking-caps text-xs">{t("lastMinute")} −{prix.remiseDerniereMinutePct}%</span>
                <span>−{(prix.remiseDerniereMinuteMontant / 100).toFixed(2)} €</span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 mt-1.5 border-t border-[var(--color-border)] text-[var(--foreground)]">
              <span className="tracking-caps text-xs">{t("total")}</span>
              <span>{(prix.total / 100).toFixed(2)} €</span>
            </div>
          </div>
        )}
        {error && <div className="text-red-700 text-sm">{error}</div>}
        <p className="text-xs text-[var(--color-text-secondary)] italic leading-relaxed">
          {t("verifyNotice")}
        </p>
        <button
          disabled={loading || !dates}
          className="w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--background)] py-3.5 tracking-caps text-xs transition duration-300 disabled:opacity-50 hover:scale-[1.01]"
        >
          {loading ? "..." : t("submit")}
        </button>
        <a
          href={`/${locale}/contact`}
          className="block text-center w-full py-3 border border-[var(--color-border)] tracking-caps text-xs text-[var(--foreground)] hover:border-[var(--foreground)] transition"
        >
          {t("questionCta")}
        </a>
      </form>
    </div>
  );
}
