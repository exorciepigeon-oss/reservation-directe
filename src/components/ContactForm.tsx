"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

export default function ContactForm({ locale }: { locale: string }) {
  const t = useTranslations("contact");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        nom: fd.get("nom"),
        email: fd.get("email"),
        message: fd.get("message"),
        locale,
      }),
    });
    if (!res.ok) {
      let msg = t("error");
      try { const j = await res.json(); msg = j.error ?? msg; } catch {}
      setError(msg);
      setStatus("error");
      return;
    }
    setStatus("success");
  }

  if (status === "success") {
    return (
      <div className="border border-[var(--color-border)] p-8 text-center">
        <p className="font-serif text-2xl text-[var(--foreground)]">{t("successTitle")}</p>
        <p className="mt-3 text-[var(--color-text-secondary)]">{t("successBody")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <input name="nom" required placeholder={t("name")} className="w-full border-b border-[var(--color-border)] bg-transparent py-3 px-1 text-[var(--foreground)] focus:outline-none focus:border-[var(--foreground)] transition" />
      <input name="email" required type="email" placeholder={t("email")} className="w-full border-b border-[var(--color-border)] bg-transparent py-3 px-1 text-[var(--foreground)] focus:outline-none focus:border-[var(--foreground)] transition" />
      <textarea name="message" required rows={6} placeholder={t("message")} className="w-full border border-[var(--color-border)] bg-transparent py-3 px-3 text-[var(--foreground)] focus:outline-none focus:border-[var(--foreground)] transition" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--background)] py-3 tracking-caps-wide text-sm transition disabled:opacity-50"
      >
        {status === "loading" ? "..." : t("submit")}
      </button>
    </form>
  );
}
