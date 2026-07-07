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
    if (!r.ok) { const j = await r.json(); alert(j.error ?? "erreur"); return; }
    router.refresh();
  }
  return (
    <tr className="border-b">
      <td className="p-2">{demande.appartementNom}</td>
      <td className="p-2">{demande.nomClient}<br/><span className="text-xs text-neutral-500">{demande.emailClient}</span></td>
      <td className="p-2 text-sm">{demande.dateArrivee}<br/>→ {demande.dateDepart}</td>
      <td className="p-2">{(demande.montant/100).toFixed(2)} €</td>
      <td className="p-2 text-sm">{statutLabel[demande.statut] ?? demande.statut}</td>
      <td className="p-2">
        {demande.statut === "EN_ATTENTE" && (
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => action("accepter")} className="px-2 py-1 bg-green-600 text-white rounded text-sm">Accepter</button>
            <button disabled={busy} onClick={() => action("refuser")} className="px-2 py-1 bg-red-600 text-white rounded text-sm">Refuser</button>
          </div>
        )}
      </td>
    </tr>
  );
}
