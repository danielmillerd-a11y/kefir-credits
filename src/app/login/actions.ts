"use server";

import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { endSession, startSession } from "@/lib/auth";

const MAX_TRIES = 5;
const LOCK_MINUTES = 10;

export type LoginState = { error?: string; name?: string };

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const name = String(formData.get("name") ?? "").trim();
  const pin = String(formData.get("pin") ?? "");

  if (!name) return { error: "Type your name first." };
  if (!/^\d{4}$/.test(pin)) return { error: "Your PIN is 4 numbers.", name };

  // Names are matched without caring about upper/lower case.
  const member = await db.query.members.findFirst({
    where: sql`lower(${schema.members.name}) = lower(${name})`,
  });
  const sorry = { error: "That name and PIN don't match. Try again?", name };
  if (!member || !member.active) return sorry;

  if (member.lockedUntil && member.lockedUntil > new Date()) {
    return { error: `Too many tries. Take a breather and try again in ${LOCK_MINUTES} minutes.`, name };
  }

  const ok = await bcrypt.compare(pin, member.pinHash);
  if (!ok) {
    const tries = member.failedPinAttempts + 1;
    await db
      .update(schema.members)
      .set({
        failedPinAttempts: tries >= MAX_TRIES ? 0 : tries,
        lockedUntil: tries >= MAX_TRIES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      })
      .where(eq(schema.members.id, member.id));
    return sorry;
  }

  await db
    .update(schema.members)
    .set({ failedPinAttempts: 0, lockedUntil: null })
    .where(eq(schema.members.id, member.id));
  await startSession(member.id);
  redirect("/");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}
