"use client";

import { useMemo, useState, useTransition } from "react";
import {
  addMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isBefore, startOfDay,
} from "date-fns";

type Source = "AIRBNB" | "BOOKING" | "DIRECT" | "MANUEL";
type Block = { date: string; source: Source };

type Props = {
  appartementId: string;
  initialBlocks: Block[];
  initialOverrides?: string[];
};

const SOURCE_LABEL: Record<string, string> = {
  AIRBNB: "Airbnb",
  BOOKING: "Booking",
  DIRECT: "Direct",
  MANUEL: "Manuel",
};

export default function BlocageCalendar({ appartementId, initialBlocks, initialOverrides = [] }: Props) {
  const [blocks, setBlocks] = useState<Map<string, Source>>(
    () => new Map(initialBlocks.map(b => [b.date, b.source]))
  );
  const [overrides, setOverrides] = useState<Set<string>>(() => new Set(initialOverrides));
  const [monthOffset, setMonthOffset] = useState(0);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const today = startOfDay(new Date());
  const cursor = addMonths(today, monthOffset);
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = useMemo(
    () => eachDayOfInterval({ start: gridStart, end: gridEnd }),
    [gridStart.getTime(), gridEnd.getTime()]
  );

  const isPast = (d: Date) => isBefore(d, today);

  function markPending(dateStr: string, on: boolean) {
    setPending(p => {
      const next = new Set(p);
      if (on) next.add(dateStr); else next.delete(dateStr);
      return next;
    });
  }

  async function toggleManuel(dateStr: string, currentSource: Source | undefined) {
    if (pending.has(dateStr)) return;
    const action = currentSource === "MANUEL" ? "unblock" : "block";
    markPending(dateStr, true);
    setError(null);
    try {
      const res = await fetch("/api/admin/blocage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appartementId, dates: [dateStr], action }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "erreur");
        return;
      }
      const result = data.results?.[0];
      if (result?.status === "blocked") {
        setBlocks(m => new Map(m).set(dateStr, "MANUEL"));
      } else if (result?.status === "unblocked") {
        setBlocks(m => {
          const next = new Map(m);
          next.delete(dateStr);
          return next;
        });
      } else if (result?.status === "conflict") {
        setError(`${dateStr} : déjà bloquée par une autre source`);
      }
    } catch {
      setError("erreur réseau");
    } finally {
      markPending(dateStr, false);
      startTransition(() => {});
    }
  }

  async function overrideAirbnb(dateStr: string) {
    if (pending.has(dateStr)) return;
    if (!confirm("Débloquer cette date bloquée par Airbnb ? Elle restera libre même après la prochaine synchronisation.")) return;
    markPending(dateStr, true);
    setError(null);
    try {
      const res = await fetch("/api/admin/deblocage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appartementId, date: dateStr, action: "override" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "erreur");
        return;
      }
      setBlocks(m => {
        const next = new Map(m);
        next.delete(dateStr);
        return next;
      });
      setOverrides(s => new Set(s).add(dateStr));
    } catch {
      setError("erreur réseau");
    } finally {
      markPending(dateStr, false);
      startTransition(() => {});
    }
  }

  async function restoreOverride(dateStr: string) {
    if (pending.has(dateStr)) return;
    if (!confirm("Restaurer le blocage Airbnb ? La date sera à nouveau bloquée à la prochaine synchro (dans les 24 h).")) return;
    markPending(dateStr, true);
    setError(null);
    try {
      const res = await fetch("/api/admin/deblocage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appartementId, date: dateStr, action: "restore" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "erreur");
        return;
      }
      setOverrides(s => {
        const next = new Set(s);
        next.delete(dateStr);
        return next;
      });
    } catch {
      setError("erreur réseau");
    } finally {
      markPending(dateStr, false);
      startTransition(() => {});
    }
  }

  function handleClick(dateStr: string, source: Source | undefined, overridden: boolean) {
    if (overridden) return restoreOverride(dateStr);
    if (source === "AIRBNB" || source === "BOOKING") return overrideAirbnb(dateStr);
    if (source === "DIRECT") return;
    return toggleManuel(dateStr, source);
  }

  return (
    <div className="border border-[var(--color-border)] p-5">
      <div className="flex justify-between items-center mb-4">
        <button
          type="button"
          onClick={() => setMonthOffset(m => Math.max(0, m - 1))}
          className="text-[var(--color-text-secondary)] hover:text-[var(--foreground)] transition"
        >
          ←
        </button>
        <div className="font-serif text-lg text-[var(--foreground)]">{format(cursor, "MMMM yyyy")}</div>
        <button
          type="button"
          onClick={() => setMonthOffset(m => Math.min(11, m + 1))}
          className="text-[var(--color-text-secondary)] hover:text-[var(--foreground)] transition"
        >
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs tracking-caps text-center text-[var(--color-text-secondary)] mb-2">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map(d => {
          const dateStr = format(d, "yyyy-MM-dd");
          const source = blocks.get(dateStr);
          const overridden = overrides.has(dateStr);
          const past = isPast(d);
          const isBusy = pending.has(dateStr);
          const clickable = !past && (overridden || source !== "DIRECT");

          let cls = "aspect-square md:h-11 text-sm transition duration-300 relative ";
          if (!isSameMonth(d, cursor)) cls += "text-neutral-300 ";
          else cls += "text-[var(--foreground)] ";

          if (past) {
            cls += "opacity-40 cursor-not-allowed ";
          } else if (overridden) {
            cls += "border border-dashed border-[var(--color-accent)] italic cursor-pointer hover:bg-[var(--color-warm-hover)] ";
          } else if (source === "MANUEL") {
            cls += "bg-[var(--color-accent)] text-[var(--background)] cursor-pointer hover:opacity-80 ";
          } else if (source === "DIRECT") {
            cls += "bg-[var(--foreground)] text-[var(--background)] cursor-not-allowed ";
          } else if (source === "AIRBNB" || source === "BOOKING") {
            cls += "bg-[var(--color-warm-hover)] text-[var(--color-text-secondary)] cursor-pointer hover:opacity-80 ";
          } else {
            cls += "hover:bg-[var(--color-warm-hover)] cursor-pointer ";
          }
          if (isBusy) cls += "opacity-50 ";

          const title = overridden
            ? "Libéré manuellement (clic pour restaurer)"
            : source === "DIRECT"
              ? "Réservation directe payée (annuler via demandes)"
              : source
                ? SOURCE_LABEL[source]
                : undefined;

          return (
            <button
              type="button"
              key={dateStr}
              disabled={!clickable || isBusy}
              onClick={() => handleClick(dateStr, source, overridden)}
              title={title}
              className={cls}
            >
              <span>{format(d, "d")}</span>
              {overridden && <span className="block text-[9px] leading-none">libéré</span>}
              {!overridden && source === "MANUEL" && <span className="block text-[10px] leading-none">✕</span>}
              {!overridden && source === "DIRECT" && <span className="block text-[10px] leading-none">🔒</span>}
              {!overridden && (source === "AIRBNB" || source === "BOOKING") && (
                <span className="block text-[9px] leading-none tracking-caps">{SOURCE_LABEL[source]}</span>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[var(--color-text-secondary)]">
        <span><span className="inline-block w-3 h-3 mr-1 align-middle bg-[var(--color-accent)]" />Manuel — clic pour débloquer</span>
        <span><span className="inline-block w-3 h-3 mr-1 align-middle bg-[var(--color-warm-hover)]" />Airbnb / Booking — clic pour override</span>
        <span><span className="inline-block w-3 h-3 mr-1 align-middle bg-[var(--foreground)]" />Direct payé — verrouillé</span>
        <span><span className="inline-block w-3 h-3 mr-1 align-middle border border-dashed border-[var(--color-accent)]" />Libéré — clic pour restaurer</span>
      </div>
    </div>
  );
}
