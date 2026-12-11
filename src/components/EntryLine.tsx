import Link from "next/link";
import type { EntryRow } from "@/lib/ledger";
import { amount, niceDate } from "@/lib/format";

/**
 * One line of history: "Jared gave Brew-day help · 4 hours · Dec 6   +12"
 * showName=false hides the person's name (used on their own page).
 */
export function EntryLine({ entry, showName = true }: { entry: EntryRow; showName?: boolean }) {
  const give = entry.kind === "give";
  return (
    <li className="flex items-start gap-3 py-3">
      <span aria-hidden className="mt-0.5 text-2xl">{give ? "🧺" : "🫙"}</span>
      <div className="min-w-0 flex-1">
        <p className="leading-snug">
          {showName && (
            <Link href={`/members/${entry.memberId}`} className="font-semibold hover:underline">
              {entry.memberName}
            </Link>
          )}{" "}
          {showName ? (give ? "gave " : "took home ") : give ? "Gave " : "Took home "}
          <span className="font-semibold">{entry.description.toLowerCase()}</span>
        </p>
        <p className="text-base muted">
          {amount(entry.quantity, entry.unit)}
          {entry.batchName && <> · {entry.batchName}</>} · {niceDate(entry.date)}
          {entry.hasPhoto && (
            <>
              {" · "}
              <a href={`/photos/${entry.id}`} className="underline">photo</a>
            </>
          )}
        </p>
        {entry.notes && <p className="text-base italic muted">“{entry.notes}”</p>}
        {entry.status !== "approved" && (
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-sm font-semibold ${
              entry.status === "pending" ? "bg-fizz text-bark" : "bg-parchment text-bark-soft line-through"
            }`}
          >
            {entry.status === "pending" ? "waiting for a nod" : "declined"}
          </span>
        )}
      </div>
      <span className={`font-display text-lg font-semibold ${give ? "text-leaf" : "text-bark-soft"}`}>
        {give ? "+" : "−"}
        {entry.credits}
      </span>
    </li>
  );
}
