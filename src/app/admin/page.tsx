import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getPendingEntries } from "@/lib/ledger";
import { amount, niceDate } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { removeEntry, reviewEntry } from "./actions";

export default async function AdminPage() {
  await requireAdmin();
  const pending = await getPendingEntries();
  const recent = await db
    .select({
      id: schema.entries.id,
      kind: schema.entries.kind,
      description: schema.entries.description,
      credits: schema.entries.credits,
      date: schema.entries.date,
      memberName: schema.members.name,
    })
    .from(schema.entries)
    .innerJoin(schema.members, eq(schema.entries.memberId, schema.members.id))
    .where(eq(schema.entries.status, "approved"))
    .orderBy(desc(schema.entries.createdAt), desc(schema.entries.id))
    .limit(10);

  const links = [
    { href: "/admin/members", label: "People", emoji: "🌳" },
    { href: "/admin/guide", label: "Value guide", emoji: "📜" },
    { href: "/admin/batches/new", label: "New batch", emoji: "🍾" },
    { href: "/admin/export", label: "Download ledger", emoji: "📥", download: true },
  ];

  return (
    <div className="space-y-6">
      <h1 className="h1">Admin corner</h1>

      <nav className="grid grid-cols-2 gap-3">
        {links.map((l) =>
          l.download ? (
            // A plain link (not <Link>) so the browser downloads the file.
            <a key={l.href} href={l.href} className="btn-ghost min-h-20 flex-col text-base">
              <span className="text-2xl" aria-hidden>{l.emoji}</span>
              {l.label}
            </a>
          ) : (
            <Link key={l.href} href={l.href} className="btn-ghost min-h-20 flex-col text-base">
              <span className="text-2xl" aria-hidden>{l.emoji}</span>
              {l.label}
            </Link>
          ),
        )}
      </nav>

      <section className="space-y-3">
        <h2 className="h2">Waiting for a nod ({pending.length})</h2>
        {pending.length === 0 && <p className="muted">All caught up. Go have a glass 🍏</p>}
        {pending.map((e) => (
          <article key={e.id} className="card space-y-3">
            <div className="flex gap-3">
              {e.hasPhoto && (
                <a href={`/photos/${e.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/photos/${e.id}`} alt="" className="h-20 w-20 rounded-xl object-cover" />
                </a>
              )}
              <div>
                <p>
                  <span className="font-semibold">{e.memberName}</span>{" "}
                  {e.kind === "give" ? "gave" : "wants to take home"}{" "}
                  <span className="font-semibold">{e.description.toLowerCase()}</span>
                </p>
                <p className="text-base muted">
                  {amount(e.quantity, e.unit)}
                  {e.batchName && <> · {e.batchName}</>} · {niceDate(e.date)}
                </p>
                {e.notes && <p className="text-base italic muted">“{e.notes}”</p>}
              </div>
            </div>
            <ActionForm action={reviewEntry} submitLabel={e.kind === "give" ? "✓ Approve" : "✓ Handed over"} className="space-y-3">
              <input type="hidden" name="id" value={e.id} />
              <input type="hidden" name="decision" value="approve" />
              <label className="flex items-center justify-between gap-3">
                <span className="muted">Credits</span>
                <input
                  name="credits"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  defaultValue={e.credits}
                  className="field w-28 text-center text-xl font-semibold"
                />
              </label>
            </ActionForm>
            <ActionForm action={reviewEntry} submitLabel="Decline" submitClass="w-full py-2 text-base underline muted" confirm="Decline this one?">
              <input type="hidden" name="id" value={e.id} />
              <input type="hidden" name="decision" value="decline" />
            </ActionForm>
          </article>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="h2">Recently logged</h2>
        <p className="text-base muted">Made a mistake? Remove it here and log it again.</p>
        <ul className="divide-y divide-parchment">
          {recent.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 py-2">
              <span className="text-base">
                <span className="font-semibold">{e.memberName}</span> · {e.description} ·{" "}
                {e.kind === "give" ? "+" : "−"}
                {e.credits} · {niceDate(e.date)}
              </span>
              <ActionForm
                action={removeEntry}
                submitLabel="Remove"
                submitClass="text-base text-apple-dark underline"
                className=""
                confirm={`Remove “${e.description}” for ${e.memberName}?`}
              >
                <input type="hidden" name="id" value={e.id} />
              </ActionForm>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
