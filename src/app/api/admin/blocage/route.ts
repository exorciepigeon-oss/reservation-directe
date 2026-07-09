import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

const bodySchema = z.object({
  appartementId: z.string().min(1),
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
  action: z.enum(["block", "unblock"]),
});

type Resultat = { date: string; status: "blocked" | "already-blocked" | "unblocked" | "not-blocked" | "conflict" };

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "requête invalide" }, { status: 400 });
  }
  const { appartementId, dates, action } = parsed.data;

  const appart = await db.appartement.findUnique({ where: { id: appartementId } });
  if (!appart) return NextResponse.json({ error: "appartement introuvable" }, { status: 404 });

  const results: Resultat[] = [];

  if (action === "block") {
    for (const dateStr of dates) {
      const date = new Date(`${dateStr}T00:00:00.000Z`);
      const existant = await db.dateBloquee.findUnique({
        where: { appartementId_date: { appartementId, date } },
      });
      if (existant && existant.source !== "MANUEL") {
        results.push({ date: dateStr, status: "conflict" });
        continue;
      }
      if (existant && existant.source === "MANUEL") {
        results.push({ date: dateStr, status: "already-blocked" });
        continue;
      }
      await db.dateBloquee.create({
        data: { appartementId, date, source: "MANUEL" },
      });
      results.push({ date: dateStr, status: "blocked" });
    }
  } else {
    for (const dateStr of dates) {
      const date = new Date(`${dateStr}T00:00:00.000Z`);
      const existant = await db.dateBloquee.findUnique({
        where: { appartementId_date: { appartementId, date } },
      });
      if (!existant) {
        results.push({ date: dateStr, status: "not-blocked" });
        continue;
      }
      if (existant.source !== "MANUEL") {
        results.push({ date: dateStr, status: "conflict" });
        continue;
      }
      await db.dateBloquee.delete({ where: { id: existant.id } });
      results.push({ date: dateStr, status: "unblocked" });
    }
  }

  return NextResponse.json({ ok: true, results });
}
