import { db } from "@/lib/db";

export async function isRateLimited(key: string, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  // Try to insert; if exists and not expired → limited
  try {
    await db.rateLimit.create({
      data: { key, hits: 1, expiresAt },
    });
    // occasional cleanup (best-effort)
    if (Math.random() < 0.05) {
      await db.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
    }
    return false;
  } catch {
    // Unique key conflict — check existing
    const existing = await db.rateLimit.findUnique({ where: { key } });
    if (!existing) return false;
    if (existing.expiresAt < now) {
      // expired, reset window
      await db.rateLimit.update({
        where: { key },
        data: { hits: 1, expiresAt },
      });
      return false;
    }
    // still within window
    await db.rateLimit.update({
      where: { key },
      data: { hits: { increment: 1 } },
    });
    return true;
  }
}

export async function checkAttempts(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ blocked: boolean; remaining: number }> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  const existing = await db.rateLimit.findUnique({ where: { key } });
  if (!existing || existing.expiresAt < now) {
    await db.rateLimit.upsert({
      where: { key },
      create: { key, hits: 1, expiresAt },
      update: { hits: 1, expiresAt },
    });
    return { blocked: false, remaining: maxAttempts - 1 };
  }
  if (existing.hits >= maxAttempts) {
    return { blocked: true, remaining: 0 };
  }
  await db.rateLimit.update({
    where: { key },
    data: { hits: { increment: 1 } },
  });
  return { blocked: false, remaining: maxAttempts - existing.hits - 1 };
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}
