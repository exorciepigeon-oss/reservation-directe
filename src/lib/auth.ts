import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const encoder = new TextEncoder();
const secret = () => encoder.encode(process.env.SESSION_SECRET!);
const COOKIE = "admin-session";

export async function createSession() {
  const token = await new SignJWT({ admin: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, secret());
    return true;
  } catch { return false; }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
