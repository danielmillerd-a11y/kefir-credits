/**
 * Sign-in with name + 4-digit PIN.
 *
 * When someone signs in we put a signed "session" cookie on their phone that
 * says which member they are. It lasts 90 days. The signature (made with
 * SESSION_SECRET) means nobody can fake it.
 */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

const COOKIE = "kc_session";
const MAX_AGE_DAYS = 90;

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET is missing or too short. See .env.example.");
  }
  return new TextEncoder().encode(secret);
}

export async function startSession(memberId: number) {
  const token = await new SignJWT({ memberId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_DAYS}d`)
    .sign(secretKey());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in member, or null. Safe to call many times per page. */
export const getCurrentMember = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const member = await db.query.members.findFirst({
      where: eq(schema.members.id, Number(payload.memberId)),
      columns: { id: true, name: true, role: true, active: true },
    });
    return member && member.active ? member : null;
  } catch {
    return null; // expired or tampered cookie
  }
});

export type CurrentMember = NonNullable<Awaited<ReturnType<typeof getCurrentMember>>>;

/** Use at the top of any page or action that needs someone signed in. */
export async function requireMember(): Promise<CurrentMember> {
  const member = await getCurrentMember();
  if (!member) redirect("/login");
  return member;
}

/** Use at the top of admin-only pages and actions. */
export async function requireAdmin(): Promise<CurrentMember> {
  const member = await requireMember();
  if (member.role !== "admin") redirect("/");
  return member;
}
