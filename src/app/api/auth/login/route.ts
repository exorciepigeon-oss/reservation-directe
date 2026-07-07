import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { password } = await req.json();
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "mauvais mot de passe" }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}
