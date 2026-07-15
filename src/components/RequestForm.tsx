"use client";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export default function RequestForm({
  slug, appartementId, prixParNuit, locale,
}: {
  slug: string; appartementId: string; prixParNuit: number; locale: string;
}) {
  const t = useTranslations("form");
  const router = useRouter();
  const [dates, setDates] = useState<{ a: Date; d: Date } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dates) { setError("Sélectionnez des dates"); return; }
    setLoading(true); setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/demandes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        appartementId,
        nomClient: fd.get("nomClient"),
        emailClient: fd.get("emailClient"),
        telephoneClient: fd.get("telephoneClient") || undefined,
        dateArrivee: dates.a.toISOString().slice(0, 10),
        dateDepart: dates.d.toISOString().slice(0, 10),
        nbPersonnes: Number(fd.get("nbPersonnes")),
        message: fd.get("message") || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json();
      setError(j.error ?? "Erreur");
      return;
    }
    router.push(`/${locale}/confirmation`);
  }

  const nuits = dates ? Math.ceil((dates.d.getTime() - dates.a.getTime()) / 86400000) : 0;
  const total = nuits * prixParNuit;

  const inputClass =
    "w-full bg-transparent border-0 border-b border-[var(--color-border)] py-3 text-[var(--foreground)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:border-[var(--foreground)] transition";

  return (
    <div>
      <AvailabilityCalendar slug={slug} onSelect={(a, d) => setDates({ a, d })} />
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input name="nomClient" placeholder={t("name")} required className={inputClass} />
        <input name="emailClient" type="email" placeholder={t("email")} required className={inputClass} />
        <input name="telephoneClient" placeholder={t("phone")} className={inputClass} />
        <input name="nbPersonnes" type="number" min={1} max={20} defaultValue={2} placeholder={t("people")} required className={inputClass} />
        <textarea name="message" placeholder={t("message")} className={inputClass} rows={3} />
        {dates && (
          <div className="text-sm text-[var(--color-text-secondary)] py-3 border-t border-[var(--color-border)]">
            <span className="tracking-caps text-xs">{nuits} × {(prixParNuit / 100).toFixed(2)} €</span>
            <span className="float-right text-[var(--foreground)]">{(total / 100).toFixed(2)} €</span>
          </div>
        )}
        {error && <div className="text-red-700 text-sm">{error}</div>}
        <p className="text-xs text-[var(--color-text-secondary)] italic leading-relaxed">
          {t("verifyNotice")}
        </p>
        <button
          disabled={loading}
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
