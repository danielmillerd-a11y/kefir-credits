import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { BatchCard } from "@/components/BatchCard";

export default async function BatchesPage() {
  const me = await requireMember();
  const all = await db.select().from(schema.batches).orderBy(desc(schema.batches.brewDate));

  const groups = [
    { title: "Ready to take home", list: all.filter((b) => b.status === "ready") },
    { title: "Bubbling away", list: all.filter((b) => b.status === "fermenting") },
    { title: "All gone (thank you!)", list: all.filter((b) => b.status === "gone") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="h1">Batches</h1>
        {me.role === "admin" && (
          <Link href="/admin/batches/new" className="text-base underline muted">+ New batch</Link>
        )}
      </div>
      {all.length === 0 && <p className="muted">No batches yet.</p>}
      {groups.map(
        (g) =>
          g.list.length > 0 && (
            <section key={g.title} className="space-y-2">
              <h2 className="h2">{g.title}</h2>
              {g.list.map((b) => (
                <BatchCard key={b.id} batch={b} />
              ))}
            </section>
          ),
      )}
    </div>
  );
}
