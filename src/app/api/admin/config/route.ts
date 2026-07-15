import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

const bodySchema = z.object({
  noteMoyenne: z.number().min(0).max(5).optional(),
  nbSejours: z.number().int().min(0).optional(),
  nbNuits: z.number().int().min(0).optional(),
  nbCommentaires: z.number().int().min(0).optional(),
  superhote: z.boolean().optional(),
  economieMax: z.number().int().min(0).max(100).optional(),
});

async function ensureConfig() {
  return db.siteConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  return NextResponse.json(await ensureConfig());
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "requête invalide" }, { status: 400 });
  }

  await ensureConfig();
  const updated = await db.siteConfig.update({
    where: { id: "singleton" },
    data: parsed.data,
  });
  return NextResponse.json(updated);
}
