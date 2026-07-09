"use client";

import { useMemo, useState, useTransition } from "react";
import {
  addMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isBefore, startOfDay,
} from "date-fns";

type Block = { date: string; source: "AIRBNB" | "BOOKING" | "DIRECT" | "MANUEL" };

type Props = {
  appartementId: string;
  initialBlocks: Block[];
};

const SOURCE_LABEL: Record<string, string> = {
  AIRBNB: "Airbnb",
  BOOKING: "Booking",
  DIRECT: "Direct",
  MANUEL: "Manuel",
};

export default function BlocageCalendar({ appartementId, initialBlocks }: Props) {
  const [blocks, setBlocks] = useState<Map<string, Block["source"]>>(
    () => new Map(initialBlocks.map(b => [b.date, b.source]))
  );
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

  async function toggle(dateStr: string, currentSource: Block["source"] | undefined) {
    if (pending.has(dateStr)) return;
    const action = currentSource === "MANUEL" ? "unblock" : "block";
    setPending(p => new Set(p).add(dateStr));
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
      setPending(p => {
        const next = new Set(p);
        next.delete(dateStr);
        return next;
      });
      startTransition(() => {});
    }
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
          const past = isPast(d);
          const isBusy = pending.has(dateStr);
          const clickable = !past && (!source || source === "MANUEL");

          let cls = "aspect-square md:h-11 text-sm transition duration-300 relative ";
          if (!isSameMonth(d, cursor)) cls += "text-neutral-300 ";
          else cls += "text-[var(--foreground)] ";

          if (past) {
            cls += "opacity-40 cursor-not-allowed ";
          } else if (source === "MANUEL") {
            cls += "bg-[var(--color-accent)] text-[var(--background)] cursor-pointer hover:opacity-80 ";
          } else if (source === "AIRBNB" || source === "BOOKING" || source === "DIRECT") {
            cls += "bg-[var(--color-warm-hover)] text-[var(--color-text-secondary)] cursor-not-allowed ";
          } else {
            cls += "hover:bg-[var(--color-warm-hover)] cursor-pointer ";
          }
          if (isBusy) cls += "opacity-50 ";

          return (
            <button
              type="button"
              key={dateStr}
              disabled={!clickable || isBusy}
              onClick={() => toggle(dateStr, source)}
              title={source ? SOURCE_LABEL[source] : undefined}
              className={cls}
            >
              <span>{format(d, "d")}</span>
              {source === "MANUEL" && <span className="block text-[10px] leading-none">✕</span>}
              {source && source !== "MANUEL" && (
                <span className="block text-[9px] leading-none tracking-caps">{SOURCE_LABEL[source]}</span>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
      <div className="mt-4 flex gap-4 text-xs text-[var(--color-text-secondary)]">
        <span><span className="inline-block w-3 h-3 mr-1 align-middle bg-[var(--color-accent)]" />Manuel (clic pour débloquer)</span>
        <span><span className="inline-block w-3 h-3 mr-1 align-middle bg-[var(--color-warm-hover)]" />Airbnb / Booking / Direct</span>
      </div>
    </div>
  );
}
