import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getMembersWithBalances } from "@/lib/ledger";
import { ActionForm } from "@/components/ActionForm";
import { Balance } from "@/components/Balance";
import { MemberFields } from "@/components/MemberFields";
import { addMember } from "../actions";

export default async function AdminMembersPage() {
  await requireAdmin();
  const people = await getMembersWithBalances({ includeInactive: true });

  return (
    <div className="space-y-6">
      <h1 className="h1">People</h1>

      <details className="card">
        <summary className="cursor-pointer font-semibold">+ Add someone to the circle</summary>
        <div className="pt-4">
          <ActionForm action={addMember} submitLabel="Add them">
            <MemberFields />
          </ActionForm>
        </div>
      </details>

      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/members/${p.id}`} className={`card flex items-center justify-between ${p.active ? "" : "opacity-60"}`}>
              <span className="font-semibold">
                {p.name}
                {p.role === "admin" && <span className="ml-2 text-sm font-normal muted">admin</span>}
                {!p.active && <span className="ml-2 text-sm font-normal muted">(inactive)</span>}
              </span>
              <span className="flex items-center gap-2">
                <Balance value={p.balance} size="sm" />
                <span className="muted">›</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
