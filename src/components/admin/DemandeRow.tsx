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
  showCountdown?: boolean;
};

const statutLabel: Record<string, string> = {
  EN_ATTENTE: "En attente",
  REFUSEE: "Refusée",
  ACCEPTEE_ATTENTE_PAIEMENT: "Acceptée — attente paiement",
  PAYEE_CONFIRMEE: "Payée",
  EXPIREE: "Expirée",
  ANNULEE: "Annulée",
};

const statutBadgeClass: Record<string, string> = {
  EN_ATTENTE: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  ACCEPTEE_ATTENTE_PAIEMENT: "bg-[var(--color-accent)]/15 text-[var(--color-accent)]",
  PAYEE_CONFIRMEE: "bg-green-500/15 text-green-800 dark:text-green-300",
  REFUSEE: "bg-[#EFEDE7] dark:bg-white/10 text-[var(--color-text-secondary)]",
  EXPIREE: "bg-[#EFEDE7] dark:bg-white/10 text-[var(--color-text-secondary)]",
  ANNULEE: "bg-[#EFEDE7] dark:bg-white/10 text-[var(--color-text-secondary)]",
};

function computeCountdown(dateArrivee: string, dateDepart: string): { label: string; kind: "future" | "progress" | "past" } {
  const today = new Date();
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const arrivee = new Date(dateArrivee + "T00:00:00Z").getTime();
  const depart = new Date(dateDepart + "T00:00:00Z").getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const dansJours = Math.round((arrivee - todayUTC) / msPerDay);

  if (todayUTC >= arrivee && todayUTC < depart) {
    return { label: "séjour en cours", kind: "progress" };
  }
  if (todayUTC === depart) {
    return { label: "départ aujourd'hui", kind: "progress" };
  }
  if (todayUTC > depart) {
    return { label: "terminé", kind: "past" };
  }
  if (dansJours > 1) return { label: `dans ${dansJours} jours`, kind: "future" };
  if (dansJours === 1) return { label: "arrivée demain", kind: "future" };
  return { label: "arrivée aujourd'hui", kind: "future" };
}

const countdownClass: Record<string, string> = {
  future: "bg-[var(--color-accent)]/10 text-[var(--color-accent)]",
  progress: "bg-green-500/10 text-green-800 dark:text-green-300",
  past: "bg-[#EFEDE7] dark:bg-white/5 text-[var(--color-text-secondary)]",
};

export default function DemandeRow({ demande, showCountdown }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function action(kind: "accepter" | "refuser" | "annuler") {
    const confirmMsg =
      kind === "annuler"
        ? "Confirmer l'annulation ? N'oubliez pas de rembourser sur Stripe si la demande est déjà payée."
        : `Confirmer ${kind} ?`;
    if (!confirm(confirmMsg)) return;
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

  const countdown = showCountdown ? computeCountdown(demande.dateArrivee, demande.dateDepart) : null;
  const annulee = demande.statut === "ANNULEE";

  return (
    <tr className="border-b border-[var(--color-border)]">
      <td className="p-3 text-[var(--foreground)]">{demande.appartementNom}</td>
      <td className="p-3 text-[var(--foreground)]">
        <span className={annulee ? "line-through text-[var(--color-text-secondary)]" : ""}>{demande.nomClient}</span>
        <br/><span className="text-xs text-[var(--color-text-secondary)]">{demande.emailClient}</span>
      </td>
      <td className="p-3 text-sm text-[var(--foreground)]">
        {demande.dateArrivee}<br/>→ {demande.dateDepart}
        {countdown && (
          <div className={`mt-1 inline-block tracking-caps text-[10px] px-1.5 py-0.5 rounded-sm ${countdownClass[countdown.kind]}`}>
            {countdown.label}
          </div>
        )}
      </td>
      <td className="p-3 text-[var(--foreground)]">{(demande.montant/100).toFixed(2)} €</td>
      <td className="p-3 text-sm">
        <span className={`tracking-caps text-xs px-2 py-1 text-[var(--foreground)] ${statutBadgeClass[demande.statut] ?? "bg-[#EFEDE7]"}`}>
          {statutLabel[demande.statut] ?? demande.statut}
        </span>
      </td>
      <td className="p-3">
        <div className="flex gap-3 text-xs tracking-caps flex-wrap">
          {demande.statut === "EN_ATTENTE" && (
            <>
              <button disabled={busy} onClick={() => action("accepter")} className="px-3 py-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--background)] transition">Accepter</button>
              <button disabled={busy} onClick={() => action("refuser")} className="px-3 py-1.5 border border-[var(--color-border)] text-red-700 hover:border-red-700 transition">Refuser</button>
            </>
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
              className="px-3 py-1.5 border border-[var(--color-border)] hover:border-[var(--foreground)] transition"
            >
              Ouvrir lien paiement
            </button>
          )}
          {["EN_ATTENTE", "ACCEPTEE_ATTENTE_PAIEMENT", "PAYEE_CONFIRMEE"].includes(demande.statut) && (
            <button disabled={busy} onClick={() => action("annuler")} className="px-3 py-1.5 border border-[var(--color-border)] text-red-700 hover:border-red-700 transition">Annuler</button>
          )}
        </div>
      </td>
    </tr>
  );
}
