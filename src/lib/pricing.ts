export type PricingBreakdown = {
  nuits: number;
  nuitsBase: number;
  nuitsWeekend: number;
  brut: number;
  remiseDureePct: number;      // 0, 20, or 30 (semaine/mois)
  remiseDureeMontant: number;
  remiseDerniereMinutePct: number; // 0 or 5
  remiseDerniereMinuteMontant: number;
  remiseTotaleMontant: number;
  total: number;
};

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;

export function calculerPrix(
  arrivee: Date,
  depart: Date,
  prixParNuit: number,
  prixWeekend: number,
  remiseSemaine: number,
  remiseMois: number,
  remiseDerniereMinute: number = 0,
  dateReservation: Date = new Date()
): PricingBreakdown {
  let nuits = 0;
  let nuitsBase = 0;
  let nuitsWeekend = 0;
  let brut = 0;
  const cur = new Date(arrivee);
  cur.setUTCHours(0, 0, 0, 0);
  const end = new Date(depart);
  end.setUTCHours(0, 0, 0, 0);
  while (cur < end) {
    const dow = cur.getUTCDay();
    const isWeekend = dow === 5 || dow === 6;
    if (isWeekend) { brut += prixWeekend; nuitsWeekend++; }
    else { brut += prixParNuit; nuitsBase++; }
    nuits++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  let remiseDureePct = 0;
  if (nuits >= 28) remiseDureePct = remiseMois;
  else if (nuits >= 7) remiseDureePct = remiseSemaine;
  const remiseDureeMontant = Math.round(brut * remiseDureePct / 100);

  const arriveeMidnight = new Date(arrivee);
  arriveeMidnight.setUTCHours(0, 0, 0, 0);
  const resMidnight = new Date(dateReservation);
  resMidnight.setUTCHours(0, 0, 0, 0);
  const joursAvantArrivee = Math.floor((arriveeMidnight.getTime() - resMidnight.getTime()) / MS_PAR_JOUR);
  const isDerniereMinute = joursAvantArrivee >= 0 && joursAvantArrivee <= 14;
  const remiseDerniereMinutePct = isDerniereMinute ? remiseDerniereMinute : 0;
  const remiseDerniereMinuteMontant = Math.round(brut * remiseDerniereMinutePct / 100);

  const remiseTotaleMontant = remiseDureeMontant + remiseDerniereMinuteMontant;
  const total = Math.max(0, brut - remiseTotaleMontant);

  return {
    nuits, nuitsBase, nuitsWeekend, brut,
    remiseDureePct, remiseDureeMontant,
    remiseDerniereMinutePct, remiseDerniereMinuteMontant,
    remiseTotaleMontant, total,
  };
}
