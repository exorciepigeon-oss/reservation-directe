"use client";

import { useState } from "react";

type ConfigValues = {
  noteMoyenne: number;
  nbSejours: number;
  nbNuits: number;
  nbCommentaires: number;
  superhote: boolean;
  economieMax: number;
};

export default function ParametresForm({ initial }: { initial: ConfigValues }) {
  const [values, setValues] = useState<ConfigValues>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ConfigValues>(key: K, value: ConfigValues[K]) {
    setValues(v => ({ ...v, [key]: value }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "erreur");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-[var(--color-border)] p-5 max-w-lg">
      <div className="grid grid-cols-1 gap-5">
        <Field label="Note moyenne (sur 5)">
          <input
            type="number"
            step="0.01"
            min={0}
            max={5}
            value={values.noteMoyenne}
            onChange={e => update("noteMoyenne", Number(e.target.value))}
            className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-[var(--foreground)]"
          />
        </Field>
        <Field label="Séjours accueillis">
          <input
            type="number"
            min={0}
            value={values.nbSejours}
            onChange={e => update("nbSejours", Number(e.target.value))}
            className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-[var(--foreground)]"
          />
        </Field>
        <Field label="Nuits">
          <input
            type="number"
            min={0}
            value={values.nbNuits}
            onChange={e => update("nbNuits", Number(e.target.value))}
            className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-[var(--foreground)]"
          />
        </Field>
        <Field label="Avis clients">
          <input
            type="number"
            min={0}
            value={values.nbCommentaires}
            onChange={e => update("nbCommentaires", Number(e.target.value))}
            className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-[var(--foreground)]"
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
          <input
            type="checkbox"
            checked={values.superhote}
            onChange={e => update("superhote", e.target.checked)}
          />
          Hôte de confiance (afficher le badge)
        </label>
        <Field label="Économie max (%)">
          <input
            type="number"
            min={0}
            max={100}
            value={values.economieMax}
            onChange={e => update("economieMax", Number(e.target.value))}
            className="w-full border border-[var(--color-border)] bg-transparent px-3 py-2 text-[var(--foreground)]"
          />
        </Field>
      </div>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="text-sm border border-[var(--color-border)] px-4 py-2 hover:bg-[var(--color-border)]/30 transition disabled:opacity-50"
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
        {saved && (
          <span className="text-xs tracking-caps text-[var(--color-text-secondary)]">
            Enregistré ·
          </span>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs tracking-caps text-[var(--color-text-secondary)] mb-1">{label}</span>
      {children}
    </label>
  );
}
