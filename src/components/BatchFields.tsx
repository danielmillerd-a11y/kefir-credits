import type { Batch } from "@/db/schema";
import { today } from "@/lib/format";

/** Fields for creating or editing a batch. */
export function BatchFields({ batch }: { batch?: Batch }) {
  return (
    <>
      <div>
        <label className="label" htmlFor="name">Batch name</label>
        <input id="name" name="name" defaultValue={batch?.name} className="field" placeholder="e.g. January Ginger" required />
      </div>
      <div>
        <label className="label" htmlFor="flavour">Flavour</label>
        <input id="flavour" name="flavour" defaultValue={batch?.flavour} className="field" placeholder="e.g. Ginger, Blackberry, Douglas fir" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="brewDate">Brew date</label>
          <input id="brewDate" name="brewDate" type="date" defaultValue={batch?.brewDate ?? today()} className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="volumeLitres">Litres brewed</label>
          <input id="volumeLitres" name="volumeLitres" type="number" step="0.1" min="0" inputMode="decimal" defaultValue={batch?.volumeLitres} className="field" required />
        </div>
      </div>
      {batch && (
        <div>
          <label className="label" htmlFor="litresAvailable">Litres left (fix it after spills or tastings)</label>
          <input id="litresAvailable" name="litresAvailable" type="number" step="0.1" min="0" inputMode="decimal" defaultValue={batch.litresAvailable} className="field" required />
        </div>
      )}
      <fieldset>
        <legend className="label">Status</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: "fermenting", label: "🫧 Fermenting" },
            { value: "ready", label: "✨ Ready" },
            { value: "gone", label: "🍂 Gone" },
          ].map((s) => (
            <label key={s.value} className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-parchment bg-white text-base font-semibold has-checked:border-leaf has-checked:bg-leaf has-checked:text-cream">
              <input type="radio" name="status" value={s.value} defaultChecked={(batch?.status ?? "fermenting") === s.value} className="sr-only" />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" name="notes" rows={3} defaultValue={batch?.notes ?? ""} className="field py-3" placeholder="Fruit source, recipe tweaks, how it tastes" />
      </div>
    </>
  );
}
