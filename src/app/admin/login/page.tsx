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
    <div className="max-w-sm mx-auto py-16">
      <h1 className="text-xl font-bold mb-4">Admin</h1>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          className="w-full border p-2 rounded"
          placeholder="Mot de passe"
        />
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button className="w-full bg-blue-600 text-white p-2 rounded">Entrer</button>
      </form>
    </div>
  );
}
