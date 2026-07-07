"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  demande: {
    id: string;
    nomClient: string;
    emailClient: string;
    dateArrivee: string;
    dateDepart: string;
    montant: number;
    statut: string;
    appartementNom: string;
  };
};

const statutLabel: Record<string, string> = {
  EN_ATTENTE: "En attente",
  REFUSEE: "Refusée",
  ACCEPTEE_ATTENTE_PAIEMENT: "Acceptée — attente paiement",
  PAYEE_CONFIRMEE: "Payée",
  EXPIREE: "Expirée",
};

export default function DemandeRow({ demande }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function action(kind: "accepter" | "refuser") {
    if (!confirm(`Confirmer ${kind} ?`)) return;
    setBusy(true);
    const r = await fetch(`/api/demandes/${demande.id}/${kind}`, { method: "POST" });
    setBusy(false);
    if (!r.ok) {
      let msg = "erreur";
      try { const j = await r.json(); msg = j.error ?? msg; } catch {}
      alert(msg);
      return;
    }
    router.refresh();
  }
  return (
    <tr className="border-b border-[var(--color-border)]">
      <td className="p-3 text-[var(--foreground)]">{demande.appartementNom}</td>
      <td className="p-3 text-[var(--foreground)]">{demande.nomClient}<br/><span className="text-xs text-[var(--color-text-secondary)]">{demande.emailClient}</span></td>
      <td className="p-3 text-sm text-[var(--foreground)]">{demande.dateArrivee}<br/>→ {demande.dateDepart}</td>
      <td className="p-3 text-[var(--foreground)]">{(demande.montant/100).toFixed(2)} €</td>
      <td className="p-3 text-sm">
        <span className="tracking-caps text-xs px-2 py-1 bg-[#EFEDE7] text-[var(--foreground)]">
          {statutLabel[demande.statut] ?? demande.statut}
        </span>
      </td>
      <td className="p-3">
        {demande.statut === "EN_ATTENTE" && (
          <div className="flex gap-3 text-xs tracking-caps">
            <button disabled={busy} onClick={() => action("accepter")} className="px-3 py-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white transition">Accepter</button>
            <button disabled={busy} onClick={() => action("refuser")} className="px-3 py-1.5 border border-[var(--color-border)] text-red-700 hover:border-red-700 transition">Refuser</button>
          </div>
        )}
        {demande.statut === "ACCEPTEE_ATTENTE_PAIEMENT" && (
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await fetch(`/api/demandes/${demande.id}/lien-paiement`);
              setBusy(false);
              if (!r.ok) { alert("lien indisponible"); return; }
              const j = await r.json();
              if (j.url) window.open(j.url, "_blank");
              else alert("aucune URL");
            }}
            className="text-xs tracking-caps px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--foreground)] transition"
          >
            Ouvrir lien paiement
          </button>
        )}
      </td>
    </tr>
  );
}
