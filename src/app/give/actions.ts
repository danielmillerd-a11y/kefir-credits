"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { today } from "@/lib/format";

export type GiveState = { ok?: boolean; message?: string; error?: string };

const MAX_PHOTO_CHARS = 900_000; // ~650 KB image. The form shrinks photos well below this.

export async function logGift(_prev: GiveState, formData: FormData): Promise<GiveState> {
  const me = await requireMember();
  const isAdmin = me.role === "admin";

  // Admins can log for anyone. Everyone else logs for themselves.
  const memberId = isAdmin ? Number(formData.get("memberId") || me.id) : me.id;
  const guideItemId = Number(formData.get("guideItemId")) || null;
  const quantity = Number(formData.get("quantity"));
  const date = String(formData.get("date") || today());
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const photo = String(formData.get("photo") ?? "") || null;
  let description = String(formData.get("description") ?? "").trim();
  let unit = String(formData.get("unit") ?? "").trim();
  let credits = Math.round(Number(formData.get("credits")));

  if (!(quantity > 0 && quantity <= 1000)) return { error: "How many? Pick a number above zero." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "That date doesn't look right." };
  if (photo && (!photo.startsWith("data:image/") || photo.length > MAX_PHOTO_CHARS)) {
    return { error: "That photo is too big. Try a different one?" };
  }

  if (guideItemId) {
    const item = await db.query.guideItems.findFirst({
      where: and(eq(schema.guideItems.id, guideItemId), eq(schema.guideItems.kind, "give")),
    });
    if (!item) return { error: "Pick what you gave." };
    description = description || item.name;
    unit = item.unit;
    const suggested = Math.round(quantity * item.creditsPerUnit);
    // Only admins can change the credits for a value-guide item.
    if (!isAdmin || !Number.isFinite(credits) || credits < 0) credits = suggested;
  } else {
    // "Something else": a description is needed, credits are a suggestion an admin can adjust.
    if (!description) return { error: "Tell us what you gave." };
    if (!Number.isFinite(credits) || credits < 0) credits = 0;
  }
  if (credits > 1000) return { error: "That's a lot of credits! Keep it under 1000." };

  const person = await db.query.members.findFirst({ where: eq(schema.members.id, memberId) });
  if (!person) return { error: "Pick who gave it." };

  await db.insert(schema.entries).values({
    memberId,
    kind: "give",
    guideItemId,
    description,
    quantity,
    unit,
    credits,
    date,
    notes,
    photo,
    status: isAdmin ? "approved" : "pending",
    createdById: me.id,
    reviewedById: isAdmin ? me.id : null,
  });

  revalidatePath("/", "layout"); // refresh every page so balances and the feed update
  return {
    ok: true,
    message: isAdmin
      ? `Logged ${credits} credits for ${person.name}.`
      : `Thank you! Jared or an admin will give it a nod soon, then your ${credits} credits show up.`,
  };
}
