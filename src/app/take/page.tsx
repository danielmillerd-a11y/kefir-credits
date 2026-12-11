import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { getBalance, getReadyBatches } from "@/lib/ledger";
import { TakeForm } from "./TakeForm";

export default async function TakePage({ searchParams }: PageProps<"/take">) {
  const me = await requireMember();
  const { batch } = await searchParams;

  const [items, ready, { balance }] = await Promise.all([
    db
      .select()
      .from(schema.guideItems)
      .where(and(eq(schema.guideItems.kind, "take"), eq(schema.guideItems.active, true)))
      .orderBy(asc(schema.guideItems.sortOrder), asc(schema.guideItems.name)),
    getReadyBatches(),
    getBalance(me.id),
  ]);
  const people =
    me.role === "admin"
      ? await db
          .select({ id: schema.members.id, name: schema.members.name })
          .from(schema.members)
          .where(eq(schema.members.active, true))
          .orderBy(schema.members.name)
      : [];

  return (
    <div className="space-y-4">
      <h1 className="h1">Take home kefir</h1>
      <p className="muted">Grab what you&apos;ll enjoy. Credits are a memory, not a bill.</p>
      <TakeForm
        items={items}
        batches={ready.filter((b) => b.litresAvailable > 0)}
        people={people}
        me={me}
        balance={balance}
        preselectedBatch={Number(batch) || null}
      />
    </div>
  );
}
