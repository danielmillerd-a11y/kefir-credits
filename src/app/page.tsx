import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { getActivityFeed, getBalance, getPendingEntries, getReadyBatches } from "@/lib/ledger";
import { num } from "@/lib/format";
import { ActivityFeed } from "@/components/ActivityFeed";
import { Balance } from "@/components/Balance";
import { signOut } from "./login/actions";

export default async function HomePage() {
  const me = await requireMember();
  const [{ balance, pending }, ready, feed] = await Promise.all([
    getBalance(me.id),
    getReadyBatches(),
    getActivityFeed(20),
  ]);
  const waitingForAdmin = me.role === "admin" ? (await getPendingEntries()).length : 0;

  return (
    <div className="space-y-6">
      <section className="card">
        <p className="muted">Hi {me.name}, you have</p>
        <Balance value={balance} />
        <Link href="/me" className="mt-2 inline-block text-base underline muted">
          Your history{pending > 0 && ` · ${pending} waiting for a nod`}
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link href="/give" className="btn-leaf min-h-24 flex-col text-center">
          <span className="text-3xl" aria-hidden>🧺</span>I gave something
        </Link>
        <Link href="/take" className="btn-primary min-h-24 flex-col text-center">
          <span className="text-3xl" aria-hidden>🫙</span>Take home kefir
        </Link>
      </section>

      {me.role === "admin" && (
        <Link href="/admin" className="card flex items-center justify-between font-semibold">
          <span>🍂 Admin corner</span>
          <span className={waitingForAdmin > 0 ? "rounded-full bg-honey px-3 py-1 text-cream" : "muted"}>
            {waitingForAdmin > 0 ? `${waitingForAdmin} waiting` : "all caught up"}
          </span>
        </Link>
      )}

      <section className="space-y-2">
        <h2 className="h2">Ready in the crock</h2>
        {ready.length === 0 ? (
          <p className="muted">Nothing ready right now. Something&apos;s always bubbling though.</p>
        ) : (
          <ul className="space-y-2">
            {ready.map((b) => (
              <li key={b.id}>
                <Link href={`/batches/${b.id}`} className="card flex items-center justify-between">
                  <span>
                    <span className="block font-semibold">{b.name}</span>
                    <span className="text-base muted">{b.flavour}</span>
                  </span>
                  <span className="text-base muted">{num(b.litresAvailable)} L left</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="h2">Around the circle</h2>
        <ActivityFeed items={feed} />
      </section>

      <form action={signOut} className="pt-4 text-center">
        <button className="text-base underline muted">Sign out</button>
      </form>
    </div>
  );
}
