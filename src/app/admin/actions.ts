"use server";

/**
 * Everything only admins can do: approve entries, manage members, batches and the value guide.
 * Every action starts with requireAdmin(), so nobody else can run them.
 */
import bcrypt from "bcryptjs";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import type { FormResult } from "@/components/ActionForm";

const { entries, members, batches, guideItems } = schema;

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (fd: FormData, key: string) => text(fd, key) || null;

function refreshAll() {
  revalidatePath("/", "layout");
}

// ---------- Approvals ----------

/** Approve or decline a pending entry. Admins can adjust the credits while approving. */
export async function reviewEntry(_prev: FormResult, fd: FormData): Promise<FormResult> {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const decision = text(fd, "decision");
  const credits = Math.round(Number(fd.get("credits")));

  const entry = await db.query.entries.findFirst({ where: eq(entries.id, id) });
  if (!entry || entry.status !== "pending") return { error: "That one's already been handled." };

  if (decision === "approve") {
    if (!Number.isFinite(credits) || credits < 0 || credits > 1000) {
      return { error: "Credits should be a number from 0 to 1000." };
    }
    await db
      .update(entries)
      .set({ status: "approved", credits, reviewedById: admin.id })
      .where(eq(entries.id, id));
  } else {
    await db.transaction(async (tx) => {
      await tx.update(entries).set({ status: "declined", reviewedById: admin.id }).where(eq(entries.id, id));
      // Declined take-home requests put the kefir back in the batch.
      if (entry.kind === "take" && entry.batchId && entry.litres) {
        await tx
          .update(batches)
          .set({ litresAvailable: sql`${batches.litresAvailable} + ${entry.litres}` })
          .where(eq(batches.id, entry.batchId));
      }
    });
  }
  refreshAll();
  return { ok: true };
}

/** Remove an entry entirely (for mistakes). Kefir from a take-home goes back into its batch. */
export async function removeEntry(_prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const entry = await db.query.entries.findFirst({ where: eq(entries.id, id) });
  if (!entry) return { error: "Already gone." };

  await db.transaction(async (tx) => {
    await tx.delete(entries).where(eq(entries.id, id));
    if (entry.kind === "take" && entry.status !== "declined" && entry.batchId && entry.litres) {
      await tx
        .update(batches)
        .set({ litresAvailable: sql`${batches.litresAvailable} + ${entry.litres}` })
        .where(eq(batches.id, entry.batchId));
    }
  });
  refreshAll();
  return { ok: true, message: "Removed." };
}

// ---------- Members ----------

function checkPin(pin: string) {
  return /^\d{4}$/.test(pin) ? null : "The PIN should be exactly 4 numbers.";
}

export async function addMember(_prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireAdmin();
  const name = text(fd, "name");
  const pin = text(fd, "pin");
  if (!name) return { error: "Add a name." };
  const pinProblem = checkPin(pin);
  if (pinProblem) return { error: pinProblem };

  const clash = await db.query.members.findFirst({ where: sql`lower(${members.name}) = lower(${name})` });
  if (clash) return { error: `There's already a ${clash.name}. Try adding a last initial, like "${name} B."` };

  await db.insert(members).values({
    name,
    email: optional(fd, "email"),
    notes: optional(fd, "notes"),
    role: text(fd, "role") === "admin" ? "admin" : "member",
    pinHash: await bcrypt.hash(pin, 10),
  });
  refreshAll();
  return { ok: true, message: `Welcome, ${name}! Tell them their PIN is ${pin}.` };
}

export async function updateMember(_prev: FormResult, fd: FormData): Promise<FormResult> {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const name = text(fd, "name");
  const pin = text(fd, "pin");
  const role = text(fd, "role") === "admin" ? "admin" : "member";
  const active = fd.get("active") === "on";

  if (!name) return { error: "Add a name." };
  if (pin) {
    const pinProblem = checkPin(pin);
    if (pinProblem) return { error: pinProblem };
  }
  if (id === admin.id && (role !== "admin" || !active)) {
    return { error: "You can't remove your own admin access. Ask the other admin to do it." };
  }
  const clash = await db.query.members.findFirst({
    where: and(sql`lower(${members.name}) = lower(${name})`, ne(members.id, id)),
  });
  if (clash) return { error: `There's already a ${clash.name}.` };

  await db
    .update(members)
    .set({
      name,
      email: optional(fd, "email"),
      notes: optional(fd, "notes"),
      role,
      active,
      ...(pin ? { pinHash: await bcrypt.hash(pin, 10), failedPinAttempts: 0, lockedUntil: null } : {}),
    })
    .where(eq(members.id, id));
  refreshAll();
  return { ok: true, message: pin ? `Saved. New PIN is ${pin}.` : "Saved." };
}

// ---------- Batches ----------

export async function saveBatch(_prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const name = text(fd, "name");
  const flavour = text(fd, "flavour");
  const brewDate = text(fd, "brewDate");
  const volumeLitres = Number(fd.get("volumeLitres"));
  const status = text(fd, "status") as "fermenting" | "ready" | "gone";

  if (!name || !flavour) return { error: "Give the batch a name and a flavour." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(brewDate)) return { error: "Pick a brew date." };
  if (!(volumeLitres > 0 && volumeLitres < 10000)) return { error: "How many litres did you brew?" };
  if (!["fermenting", "ready", "gone"].includes(status)) return { error: "Pick a status." };

  const fields = { name, flavour, brewDate, volumeLitres, status, notes: optional(fd, "notes") };

  if (!id) {
    const [created] = await db
      .insert(batches)
      .values({ ...fields, litresAvailable: volumeLitres, readyAt: status === "ready" ? new Date() : null })
      .returning();
    refreshAll();
    redirect(`/batches/${created.id}`);
  }

  const existing = await db.query.batches.findFirst({ where: eq(batches.id, id) });
  if (!existing) return { error: "That batch doesn't exist." };
  const litresAvailable = Number(fd.get("litresAvailable"));
  if (!(litresAvailable >= 0)) return { error: "Litres left should be 0 or more." };

  await db
    .update(batches)
    .set({
      ...fields,
      litresAvailable,
      // The first time a batch is marked ready, it shows up in the feed.
      readyAt: status === "ready" && !existing.readyAt ? new Date() : existing.readyAt,
    })
    .where(eq(batches.id, id));
  refreshAll();
  return { ok: true, message: "Saved." };
}

// ---------- Value guide ----------

export async function saveGuideItem(_prev: FormResult, fd: FormData): Promise<FormResult> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const kind: "give" | "take" = text(fd, "kind") === "take" ? "take" : "give";
  const name = text(fd, "name");
  const unit = text(fd, "unit");
  const creditsPerUnit = Math.round(Number(fd.get("creditsPerUnit")));
  const volumeMl = Math.round(Number(fd.get("volumeMl"))) || null;

  if (!name || !unit) return { error: "Add a name and a unit (like “hour” or “bottle”)." };
  if (!(creditsPerUnit >= 0 && creditsPerUnit <= 1000)) return { error: "Credits should be 0 to 1000." };

  const fields = {
    kind,
    name,
    unit,
    creditsPerUnit,
    volumeMl: kind === "take" ? volumeMl : null,
    emoji: text(fd, "emoji") || "🍏",
    sortOrder: Math.round(Number(fd.get("sortOrder"))) || 0,
    active: id ? fd.get("active") === "on" : true,
  };

  if (id) await db.update(guideItems).set(fields).where(eq(guideItems.id, id));
  else await db.insert(guideItems).values(fields);
  refreshAll();
  return { ok: true, message: id ? "Saved." : `Added “${name}”.` };
}
