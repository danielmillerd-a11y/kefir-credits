import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth";
import { getEntriesForBatch } from "@/lib/ledger";
import { niceDate, num } from "@/lib/format";
import { LitresBar, StatusPill } from "@/components/BatchCard";
import { EntryLine } from "@/components/EntryLine";

export default async function BatchPage({ params }: PageProps<"/batches/[id]">) {
  const me = await requireMember();
  const id = Number((await params).id);
  const batch = await db.query.batches.findFirst({ where: eq(schema.batches.id, id) });
  if (!batch) notFound();

  const takes = (await getEntriesForBatch(id)).filter(
    (e) => e.status === "approved" || (e.status === "pending" && (me.role === "admin" || e.memberId === me.id)),
  );

  return (
    <div className="space-y-6">
      <section className="card space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h1 className="h1">{batch.name}</h1>
          <StatusPill status={batch.status} />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-base">
          <dt className="muted">Flavour</dt>
          <dd className="font-semibold">{batch.flavour}</dd>
          <dt className="muted">Brewed</dt>
          <dd className="font-semibold">{niceDate(batch.brewDate)}</dd>
          <dt className="muted">Batch size</dt>
          <dd className="font-semibold">{num(batch.volumeLitres)} L</dd>
        </dl>
        {batch.notes && <p className="italic muted">“{batch.notes}”</p>}
        {batch.status !== "fermenting" && <LitresBar batch={batch} />}
        {me.role === "admin" && (
          <Link href={`/admin/batches/${batch.id}`} className="inline-block text-base underline muted">
            Edit this batch
          </Link>
        )}
      </section>

      {batch.status === "ready" && batch.litresAvailable > 0 && (
        <Link href={`/take?batch=${batch.id}`} className="btn-primary w-full">
          🫙 Take some home
        </Link>
      )}

      <section>
        <h2 className="h2">Who took some home</h2>
        {takes.length === 0 ? (
          <p className="muted">Nobody yet.</p>
        ) : (
          <ul className="divide-y divide-parchment">
            {takes.map((e) => (
              <EntryLine key={e.id} entry={e} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
