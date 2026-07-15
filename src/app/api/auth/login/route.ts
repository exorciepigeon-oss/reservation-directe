import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { checkAttempts, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const { blocked } = await checkAttempts(`login:${ip}`, 5, 15 * 60);
  if (blocked) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans 15 minutes." },
      { status: 429 }
    );
  }

  const { password } = await req.json();
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "mauvais mot de passe" }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}
