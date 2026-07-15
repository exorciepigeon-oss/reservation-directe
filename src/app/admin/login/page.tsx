"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (!res.ok) { setErr("Mot de passe invalide"); return; }
    router.push("/admin");
  }
  return (
    <div className="max-w-sm mx-auto py-24">
      <p className="tracking-caps-wide text-[var(--color-text-secondary)] mb-2">N° 00</p>
      <h1 className="font-serif text-2xl tracking-tight mb-6 text-[var(--foreground)]">Admin</h1>
      <div className="editorial-rule mb-6" />
      <form onSubmit={submit} className="space-y-4">
        <input
          type="password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          className="w-full bg-transparent border-0 border-b border-[var(--color-border)] py-3 text-[var(--foreground)] focus:outline-none focus:border-[var(--foreground)] transition"
          placeholder="Mot de passe"
        />
        {err && <div className="text-red-700 text-sm">{err}</div>}
        <button className="w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--background)] py-3.5 tracking-caps text-xs transition">Entrer</button>
      </form>
    </div>
  );
}
