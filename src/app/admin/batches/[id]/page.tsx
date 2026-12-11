import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { BatchFields } from "@/components/BatchFields";
import { saveBatch } from "../../actions";

export default async function EditBatchPage({ params }: PageProps<"/admin/batches/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const batch = await db.query.batches.findFirst({ where: eq(schema.batches.id, id) });
  if (!batch) notFound();

  return (
    <div className="space-y-4">
      <Link href={`/batches/${batch.id}`} className="text-base underline muted">‹ Back to batch</Link>
      <h1 className="h1">Edit {batch.name}</h1>
      <ActionForm action={saveBatch} submitLabel="Save changes">
        <input type="hidden" name="id" value={batch.id} />
        <BatchFields batch={batch} />
      </ActionForm>
    </div>
  );
}
