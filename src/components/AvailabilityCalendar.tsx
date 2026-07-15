"use client";
import { useEffect, useState } from "react";
import {
  addMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isBefore, startOfDay,
} from "date-fns";

type Props = { slug: string; onSelect?: (arrivee: Date, depart: Date) => void };

export default function AvailabilityCalendar({ slug, onSelect }: Props) {
  const [bloquees, setBloquees] = useState<Set<string>>(new Set());
  const [monthOffset, setMonthOffset] = useState(0);
  const [arrivee, setArrivee] = useState<Date | null>(null);
  const [depart, setDepart] = useState<Date | null>(null);

  useEffect(() => {
    fetch(`/api/disponibilites/${slug}`)
      .then(r => r.json())
      .then(d => setBloquees(new Set(d.dates ?? [])))
      .catch(() => {});
  }, [slug]);

  const today = startOfDay(new Date());
  const cursor = addMonths(today, monthOffset);
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const isBlocked = (d: Date) => bloquees.has(format(d, "yyyy-MM-dd"));
  const isPast = (d: Date) => isBefore(d, today);

  const handleClick = (d: Date) => {
    if (isPast(d) || isBlocked(d)) return;
    if (!arrivee || (arrivee && depart)) {
      setArrivee(d); setDepart(null);
    } else if (isBefore(arrivee, d)) {
      setDepart(d);
      onSelect?.(arrivee, d);
    } else {
      setArrivee(d); setDepart(null);
    }
  };

  const inRange = (d: Date) => arrivee && depart && d >= arrivee && d < depart;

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
          onClick={() => setMonthOffset(m => m + 1)}
          className="text-[var(--color-text-secondary)] hover:text-[var(--foreground)] transition"
        >
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs tracking-caps text-center text-[var(--color-text-secondary)] mb-2">
        {["L","M","M","J","V","S","D"].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map(d => {
          const blocked = isBlocked(d) || isPast(d);
          const selected = arrivee && format(d, "yyyy-MM-dd") === format(arrivee, "yyyy-MM-dd");
          const range = inRange(d);
          return (
            <button
              type="button"
              key={d.toISOString()}
              onClick={() => handleClick(d)}
              disabled={blocked}
              className={`aspect-square md:h-11 text-sm transition duration-300 ${!isSameMonth(d, cursor) ? "text-neutral-300" : "text-[var(--foreground)]"} ${blocked ? "text-[var(--color-text-secondary)] line-through cursor-not-allowed opacity-50" : "hover:bg-[var(--color-warm-hover)]"} ${selected ? "bg-[var(--color-accent)] text-[var(--background)]" : ""} ${range && !selected ? "bg-[var(--color-warm-hover)]" : ""}`}
            >
              {format(d, "d")}
            </button>
          );
        })}
      </div>
      {arrivee && depart && (
        <div className="mt-4 text-sm text-[var(--color-text-secondary)]">
          {format(arrivee, "yyyy-MM-dd")} → {format(depart, "yyyy-MM-dd")}
        </div>
      )}
    </div>
  );
}
