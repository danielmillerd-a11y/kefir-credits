import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { MemberFields } from "@/components/MemberFields";
import { updateMember } from "../../actions";

export default async function EditMemberPage({ params }: PageProps<"/admin/members/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const member = await db.query.members.findFirst({ where: eq(schema.members.id, id) });
  if (!member) notFound();

  return (
    <div className="space-y-4">
      <Link href="/admin/members" className="text-base underline muted">‹ All people</Link>
      <h1 className="h1">Edit {member.name}</h1>
      <ActionForm action={updateMember} submitLabel="Save changes">
        <input type="hidden" name="id" value={member.id} />
        <MemberFields member={member} />
        <label className="flex min-h-14 items-center gap-3 font-semibold">
          <input type="checkbox" name="active" defaultChecked={member.active} className="h-6 w-6 accent-leaf" />
          Active (untick if they&apos;ve moved away; their history stays)
        </label>
      </ActionForm>
      <Link href={`/members/${member.id}`} className="inline-block text-base underline muted">
        See {member.name}&apos;s history
      </Link>
    </div>
  );
}
