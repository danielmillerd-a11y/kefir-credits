"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { today } from "@/lib/format";

export type TakeState = { ok?: boolean; message?: string; error?: string };

export async function requestKefir(_prev: TakeState, formData: FormData): Promise<TakeState> {
  const me = await requireMember();
  const isAdmin = me.role === "admin";

  const memberId = isAdmin ? Number(formData.get("memberId") || me.id) : me.id;
  const guideItemId = Number(formData.get("guideItemId"));
  const batchId = Number(formData.get("batchId")) || null;
  const quantity = Math.round(Number(formData.get("quantity")));
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!(quantity >= 1 && quantity <= 100)) return { error: "How many? Pick at least 1." };

  const item = await db.query.guideItems.findFirst({
    where: and(eq(schema.guideItems.id, guideItemId), eq(schema.guideItems.kind, "take")),
  });
  if (!item) return { error: "Pick what you'd like to take home." };

  const person = await db.query.members.findFirst({ where: eq(schema.members.id, memberId) });
  if (!person) return { error: "Pick who it's for." };

  const credits = quantity * item.creditsPerUnit;
  const litres = item.volumeMl ? (item.volumeMl * quantity) / 1000 : null;

  // A transaction makes the "check there's enough, then take it" step safe
  // even if two people tap at the same moment.
  const result = await db.transaction(async (tx) => {
    let batchName: string | null = null;
    if (litres) {
      if (!batchId) return { error: "Pick which batch." };
      const [batch] = await tx
        .select()
        .from(schema.batches)
        .where(eq(schema.batches.id, batchId))
        .for("update");
      if (!batch || batch.status !== "ready") return { error: "That batch isn't ready to take from." };
      if (batch.litresAvailable < litres) {
        return { error: `Only ${batch.litresAvailable} L left in ${batch.name}. Try fewer?` };
      }
      await tx
        .update(schema.batches)
        .set({ litresAvailable: sql`${schema.batches.litresAvailable} - ${litres}` })
        .where(eq(schema.batches.id, batch.id));
      batchName = batch.name;
    }

    await tx.insert(schema.entries).values({
      memberId,
      kind: "take",
      guideItemId: item.id,
      description: item.name,
      quantity,
      unit: item.unit,
      credits,
      batchId: litres ? batchId : null,
      litres,
      date: today(),
      notes,
      status: isAdmin ? "approved" : "pending",
      createdById: me.id,
      reviewedById: isAdmin ? me.id : null,
    });
    return { batchName };
  });

  if ("error" in result) return result;

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: isAdmin
      ? `${person.name} took home ${quantity} × ${item.name.toLowerCase()}. Enjoy!`
      : `It's set aside for you${result.batchName ? ` from ${result.batchName}` : ""}. An admin will hand it over and mark it done. Enjoy!`,
  };
}
