import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { BatchFields } from "@/components/BatchFields";
import { saveBatch } from "../../actions";

export default async function NewBatchPage() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <h1 className="h1">A new batch</h1>
      <ActionForm action={saveBatch} submitLabel="Start this batch">
        <BatchFields />
      </ActionForm>
    </div>
  );
}
