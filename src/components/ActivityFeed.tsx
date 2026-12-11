import Link from "next/link";
import type { FeedItem } from "@/lib/ledger";
import { niceDate } from "@/lib/format";
import { EntryLine } from "./EntryLine";

export function ActivityFeed({ items }: { items: FeedItem[] }) {
  if (items.length === 0) {
    return <p className="muted">Nothing yet. The first gift starts the story.</p>;
  }
  return (
    <ul className="divide-y divide-parchment">
      {items.map((item) =>
        item.type === "entry" ? (
          <EntryLine key={`e${item.entry.id}`} entry={item.entry} />
        ) : (
          <li key={`b${item.batch.id}`} className="flex items-start gap-3 py-3">
            <span aria-hidden className="mt-0.5 text-2xl">✨</span>
            <p className="leading-snug">
              <Link href={`/batches/${item.batch.id}`} className="font-semibold hover:underline">
                {item.batch.name}
              </Link>{" "}
              is ready to take home!
              <span className="block text-base muted">{item.batch.flavour} · {niceDate(item.date)}</span>
            </p>
          </li>
        ),
      )}
    </ul>
  );
}
