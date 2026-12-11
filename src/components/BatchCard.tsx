import Link from "next/link";
import type { Batch } from "@/db/schema";
import { niceDate, num } from "@/lib/format";

const statusStyle = {
  fermenting: { label: "Fermenting", emoji: "🫧", className: "bg-fizz text-bark" },
  ready: { label: "Ready", emoji: "✨", className: "bg-leaf text-cream" },
  gone: { label: "All gone", emoji: "🍂", className: "bg-parchment text-bark-soft" },
};

export function StatusPill({ status }: { status: Batch["status"] }) {
  const s = statusStyle[status];
  return (
    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${s.className}`}>
      {s.emoji} {s.label}
    </span>
  );
}

/** How full the batch still is, as a little bar. */
export function LitresBar({ batch }: { batch: Batch }) {
  const pct = batch.volumeLitres > 0 ? Math.max(0, Math.min(100, (batch.litresAvailable / batch.volumeLitres) * 100)) : 0;
  return (
    <div>
      <div className="h-3 overflow-hidden rounded-full bg-parchment">
        <div className="h-full rounded-full bg-honey" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-base muted">
        {num(batch.litresAvailable)} of {num(batch.volumeLitres)} L left
      </p>
    </div>
  );
}

export function BatchCard({ batch }: { batch: Batch }) {
  return (
    <Link href={`/batches/${batch.id}`} className="card block space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{batch.name}</p>
          <p className="text-base muted">
            {batch.flavour} · brewed {niceDate(batch.brewDate)}
          </p>
        </div>
        <StatusPill status={batch.status} />
      </div>
      {batch.status !== "fermenting" && <LitresBar batch={batch} />}
    </Link>
  );
}
