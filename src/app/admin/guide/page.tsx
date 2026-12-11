import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { GuideItem } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { saveGuideItem } from "../actions";

/** One editable row of the value guide (or an empty one for adding). */
function GuideItemForm({ item, kind }: { item?: GuideItem; kind: "give" | "take" }) {
  const small = "field min-h-12 text-base";
  return (
    <ActionForm action={saveGuideItem} submitLabel={item ? "Save" : "Add"} submitClass="btn-leaf min-h-12 w-full text-base" className="space-y-2">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="kind" value={kind} />
      <div className="grid grid-cols-[4rem_1fr] gap-2">
        <input name="emoji" defaultValue={item?.emoji ?? "🍏"} aria-label="Emoji" className={`${small} text-center`} />
        <input name="name" defaultValue={item?.name} aria-label="Name" placeholder="Name, e.g. Returned bottle" className={small} required />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm muted">
          Counted per
          <input name="unit" defaultValue={item?.unit} placeholder="hour, bottle, 10 lb" className={small} required />
        </label>
        <label className="text-sm muted">
          Credits each
          <input name="creditsPerUnit" type="number" min={0} inputMode="numeric" defaultValue={item?.creditsPerUnit} className={small} required />
        </label>
        {kind === "take" && (
          <label className="text-sm muted">
            ml of kefir each (empty if none)
            <input name="volumeMl" type="number" min={0} inputMode="numeric" defaultValue={item?.volumeMl ?? ""} className={small} />
          </label>
        )}
        <label className="text-sm muted">
          Order in list
          <input name="sortOrder" type="number" inputMode="numeric" defaultValue={item?.sortOrder ?? 0} className={small} />
        </label>
      </div>
      {item && (
        <label className="flex items-center gap-2 text-base">
          <input type="checkbox" name="active" defaultChecked={item.active} className="h-5 w-5 accent-leaf" />
          Show in the forms
        </label>
      )}
    </ActionForm>
  );
}

export default async function GuidePage() {
  await requireAdmin();
  const items = await db
    .select()
    .from(schema.guideItems)
    .orderBy(asc(schema.guideItems.sortOrder), asc(schema.guideItems.name));

  const sections = [
    { kind: "give" as const, title: "Ways to give", blurb: "What people bring to the circle and the credits each earns." },
    { kind: "take" as const, title: "Kefir to take home", blurb: "What people can take home and the credits it uses. “ml” is how much comes out of the batch." },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Value guide</h1>
        <p className="muted">
          Rough defaults, not prices. Admins can always change the credits on a single entry.
        </p>
      </div>
      {sections.map((s) => (
        <section key={s.kind} className="space-y-3">
          <h2 className="h2">{s.title}</h2>
          <p className="text-base muted">{s.blurb}</p>
          {items
            .filter((i) => i.kind === s.kind)
            .map((i) => (
              <div key={i.id} className={`card ${i.active ? "" : "opacity-60"}`}>
                <GuideItemForm item={i} kind={s.kind} />
              </div>
            ))}
          <details className="card">
            <summary className="cursor-pointer font-semibold">+ Add another</summary>
            <div className="pt-3">
              <GuideItemForm kind={s.kind} />
            </div>
          </details>
        </section>
      ))}
    </div>
  );
}
