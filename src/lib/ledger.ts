/**
 * Reading the ledger: balances, history and the activity feed.
 * (Writing to it happens in the "actions.ts" files next to each page.)
 */
import "server-only";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { entries, members, batches } = schema;

/**
 * SQL for a member's balance: approved gifts add, approved take-homes subtract.
 * Pending and declined entries don't count yet.
 */
const balanceSql = sql<number>`coalesce(sum(
  case
    when ${entries.status} = 'approved' and ${entries.kind} = 'give' then ${entries.credits}
    when ${entries.status} = 'approved' and ${entries.kind} = 'take' then -${entries.credits}
    else 0
  end
), 0)::int`;

const pendingSql = sql<number>`count(*) filter (where ${entries.status} = 'pending')::int`;

/** Everyone in the circle with their balance, A to Z. */
export async function getMembersWithBalances({ includeInactive = false } = {}) {
  return db
    .select({
      id: members.id,
      name: members.name,
      role: members.role,
      active: members.active,
      balance: balanceSql,
      pending: pendingSql,
    })
    .from(members)
    .leftJoin(entries, eq(entries.memberId, members.id))
    .where(includeInactive ? undefined : eq(members.active, true))
    .groupBy(members.id)
    .orderBy(members.name);
}

export async function getBalance(memberId: number) {
  const [row] = await db
    .select({ balance: balanceSql, pending: pendingSql })
    .from(entries)
    .where(eq(entries.memberId, memberId));
  return row ?? { balance: 0, pending: 0 };
}

// The columns we show in lists (everything except the photo, which can be large).
const entryColumns = {
  id: entries.id,
  kind: entries.kind,
  description: entries.description,
  quantity: entries.quantity,
  unit: entries.unit,
  credits: entries.credits,
  date: entries.date,
  notes: entries.notes,
  status: entries.status,
  litres: entries.litres,
  createdAt: entries.createdAt,
  hasPhoto: sql<boolean>`${entries.photo} is not null`,
  memberId: entries.memberId,
  memberName: members.name,
  batchId: entries.batchId,
  batchName: batches.name,
};

export type EntryRow = Awaited<ReturnType<typeof getEntriesForMember>>[number];

/** One person's full history, newest first (including pending and declined). */
export async function getEntriesForMember(memberId: number) {
  return db
    .select(entryColumns)
    .from(entries)
    .innerJoin(members, eq(entries.memberId, members.id))
    .leftJoin(batches, eq(entries.batchId, batches.id))
    .where(eq(entries.memberId, memberId))
    .orderBy(desc(entries.date), desc(entries.id));
}

/** Entries waiting for an admin, oldest first. */
export async function getPendingEntries() {
  return db
    .select(entryColumns)
    .from(entries)
    .innerJoin(members, eq(entries.memberId, members.id))
    .leftJoin(batches, eq(entries.batchId, batches.id))
    .where(eq(entries.status, "pending"))
    .orderBy(entries.date, entries.id);
}

/** Approved entries for one batch (who took some home). */
export async function getEntriesForBatch(batchId: number) {
  return db
    .select(entryColumns)
    .from(entries)
    .innerJoin(members, eq(entries.memberId, members.id))
    .leftJoin(batches, eq(entries.batchId, batches.id))
    .where(eq(entries.batchId, batchId))
    .orderBy(desc(entries.date), desc(entries.id));
}

export type FeedItem =
  | { type: "entry"; date: string; entry: EntryRow }
  | { type: "batch-ready"; date: string; batch: { id: number; name: string; flavour: string } };

/** The home-page feed: recent approved gifts and take-homes, plus batches that became ready. */
export async function getActivityFeed(limit = 20): Promise<FeedItem[]> {
  const recentEntries = await db
    .select(entryColumns)
    .from(entries)
    .innerJoin(members, eq(entries.memberId, members.id))
    .leftJoin(batches, eq(entries.batchId, batches.id))
    .where(eq(entries.status, "approved"))
    .orderBy(desc(entries.date), desc(entries.id))
    .limit(limit);

  const readyBatches = await db
    .select({ id: batches.id, name: batches.name, flavour: batches.flavour, readyAt: batches.readyAt })
    .from(batches)
    .where(and(isNotNull(batches.readyAt)))
    .orderBy(desc(batches.readyAt))
    .limit(5);

  const feed: FeedItem[] = [
    ...recentEntries.map((entry) => ({ type: "entry" as const, date: entry.date, entry })),
    ...readyBatches.map((batch) => ({
      type: "batch-ready" as const,
      date: batch.readyAt!.toISOString().slice(0, 10),
      batch,
    })),
  ];
  // Newest first. Dates are "YYYY-MM-DD" strings, so text order = date order.
  feed.sort((a, b) => b.date.localeCompare(a.date));
  return feed.slice(0, limit);
}

/** Batches people can take kefir from right now. */
export async function getReadyBatches() {
  return db
    .select()
    .from(batches)
    .where(eq(batches.status, "ready"))
    .orderBy(desc(batches.brewDate));
}
