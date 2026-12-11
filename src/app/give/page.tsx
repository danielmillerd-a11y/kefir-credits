import { asc, eq, and } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { today } from "@/lib/format";
import { GiveForm } from "./GiveForm";

export default async function GivePage() {
  const me = await requireMember();
  const items = await db
    .select()
    .from(schema.guideItems)
    .where(and(eq(schema.guideItems.kind, "give"), eq(schema.guideItems.active, true)))
    .orderBy(asc(schema.guideItems.sortOrder), asc(schema.guideItems.name));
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
      <h1 className="h1">What did you give?</h1>
      <p className="muted">Every bit counts: apples, hands, bottles, rides, know-how.</p>
      <GiveForm items={items} people={people} me={me} today={today()} />
    </div>
  );
}
