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

  return (
    <div>
      <AvailabilityCalendar slug={slug} onSelect={(a, d) => setDates({ a, d })} />
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input name="nomClient" placeholder={t("name")} required className="w-full border p-2 rounded" />
        <input name="emailClient" type="email" placeholder={t("email")} required className="w-full border p-2 rounded" />
        <input name="telephoneClient" placeholder={t("phone")} className="w-full border p-2 rounded" />
        <input name="nbPersonnes" type="number" min={1} max={20} defaultValue={2} placeholder={t("people")} required className="w-full border p-2 rounded" />
        <textarea name="message" placeholder={t("message")} className="w-full border p-2 rounded" rows={3} />
        {dates && (
          <div className="text-sm bg-blue-50 p-2 rounded">
            {nuits} × {(prixParNuit / 100).toFixed(2)} € = <strong>{(total / 100).toFixed(2)} €</strong>
          </div>
        )}
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button
          disabled={loading}
          className="w-full bg-blue-600 text-white p-2 rounded disabled:opacity-50"
        >
          {loading ? "..." : t("submit")}
        </button>
      </form>
    </div>
  );
}
