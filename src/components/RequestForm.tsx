"use client";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { useState } from "react";

export default function RequestForm({
  slug,
}: {
  slug: string; appartementId: string; prixParNuit: number; locale: string;
}) {
  const [dates, setDates] = useState<{ a: Date; d: Date } | null>(null);
  return (
    <div>
      <AvailabilityCalendar slug={slug} onSelect={(a, d) => setDates({ a, d })} />
      {dates && <div className="mt-4 text-sm">Dates sélectionnées</div>}
    </div>
  );
}
