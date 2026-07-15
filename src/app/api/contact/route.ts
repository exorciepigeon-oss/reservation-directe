import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { envoyerEmailContact } from "@/lib/email";

export const runtime = "nodejs";

const schema = z.object({
  nom: z.string().min(1).max(100),
  email: z.string().email(),
  message: z.string().min(5).max(4000),
  locale: z.string().default("fr"),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", details: parsed.error.issues }, { status: 400 });
  }
  try {
    await envoyerEmailContact({
      nomExpediteur: parsed.data.nom,
      emailExpediteur: parsed.data.email,
      message: parsed.data.message,
      locale: parsed.data.locale,
    });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("contact email failed", e?.message);
    return NextResponse.json({ error: "envoi impossible" }, { status: 500 });
  }
}
