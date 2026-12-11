import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { getMembersWithBalances } from "@/lib/ledger";
import { Balance } from "@/components/Balance";

export default async function MembersPage() {
  const me = await requireMember();
  const people = await getMembersWithBalances();

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="h1">The circle</h1>
        {me.role === "admin" && (
          <Link href="/admin/members" className="text-base underline muted">Add or edit people</Link>
        )}
      </div>
      <p className="muted">Everyone who&apos;s part of Appleseed, and the credits they&apos;re holding.</p>
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id}>
            <Link href={`/members/${p.id}`} className="card flex items-center justify-between">
              <span className="font-semibold">
                {p.name}
                {p.role === "admin" && <span className="ml-2 text-sm font-normal muted">admin</span>}
              </span>
              <Balance value={p.balance} size="sm" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
