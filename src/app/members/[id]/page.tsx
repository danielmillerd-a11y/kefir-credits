import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { getBalance, getEntriesForMember } from "@/lib/ledger";
import { Balance } from "@/components/Balance";
import { EntryLine } from "@/components/EntryLine";

export default async function MemberPage({ params }: PageProps<"/members/[id]">) {
  const me = await requireMember();
  const id = Number((await params).id);
  const person = await db.query.members.findFirst({ where: eq(schema.members.id, id) });
  if (!person) notFound();

  const [{ balance }, allEntries] = await Promise.all([getBalance(id), getEntriesForMember(id)]);
  // Pending and declined entries are only shown to the person themselves and admins.
  const canSeeAll = me.id === id || me.role === "admin";
  const history = canSeeAll ? allEntries : allEntries.filter((e) => e.status === "approved");

  const given = allEntries.filter((e) => e.kind === "give" && e.status === "approved").length;

  return (
    <div className="space-y-6">
      <section className="card">
        <h1 className="h1">{me.id === id ? "Your story" : person.name}</h1>
        {person.notes && <p className="muted">{person.notes}</p>}
        <div className="mt-3">
          <Balance value={balance} />
        </div>
        <p className="mt-1 text-base muted">
          {given} {given === 1 ? "gift" : "gifts"} to the circle since{" "}
          {person.joinedAt.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}
        </p>
      </section>

      <section>
        <h2 className="h2">History</h2>
        {history.length === 0 ? (
          <p className="muted">Nothing logged yet.</p>
        ) : (
          <ul className="divide-y divide-parchment">
            {history.map((e) => (
              <EntryLine key={e.id} entry={e} showName={false} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
