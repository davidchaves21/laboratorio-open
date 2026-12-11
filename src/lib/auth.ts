import { SignJWT, jwtVerify } from "jose";
import type { DbUser } from "./db";

const COOKIE = "oc_session";

export function getJwtSecret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("JWT_SECRET não configurado (mínimo 16 caracteres)");
  return new TextEncoder().encode(s);
}

export type SessionPayload = { sub: string; email: string; role: "admin" | "user"; name: string };

export async function signSession(user: DbUser): Promise<string> {
  return new SignJWT({ email: user.email, role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getJwtSecret());
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return { sub: String(payload.sub), email: String(payload.email), role: payload.role as "admin" | "user", name: String(payload.name || "") };
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = COOKIE;

export function sessionCookieOptions(maxAgeSeconds = 12 * 60 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
