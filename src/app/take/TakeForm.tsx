"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Batch, GuideItem } from "@/db/schema";
import type { CurrentMember } from "@/lib/auth";
import { credits as creditsText, num } from "@/lib/format";
import { Stepper } from "@/components/Stepper";
import { requestKefir, type TakeState } from "./actions";

type Props = {
  items: GuideItem[];
  batches: Batch[];
  people: { id: number; name: string }[];
  me: CurrentMember;
  balance: number;
  preselectedBatch: number | null;
};

export function TakeForm({ items, batches, people, me, balance, preselectedBatch }: Props) {
  const [state, action, pending] = useActionState<TakeState, FormData>(requestKefir, {});
  const [itemId, setItemId] = useState<number | null>(null);
  const [batchId, setBatchId] = useState<number | null>(
    preselectedBatch ?? (batches.length === 1 ? batches[0].id : null),
  );
  const [quantity, setQuantity] = useState(1);
  const [forMember, setForMember] = useState(me.id);

  const isAdmin = me.role === "admin";
  const item = items.find((i) => i.id === itemId);
  const needsBatch = !!item?.volumeMl;
  const batch = batches.find((b) => b.id === batchId);
  const litres = item?.volumeMl ? (item.volumeMl * quantity) / 1000 : 0;
  const creditsUsed = item ? item.creditsPerUnit * quantity : 0;
  const tooMuch = needsBatch && batch ? litres > batch.litresAvailable : false;
  const after = balance - creditsUsed;
  // Choosing someone else (admins only) means we don't know their balance here.
  const showBalance = forMember === me.id;

  if (state.ok) {
    return (
      <div className="card space-y-4 text-center">
        <p className="text-5xl" aria-hidden>🫙</p>
        <p className="h2">{state.message}</p>
        <Link href="/" className="btn-ghost w-full">Back home</Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-6">
      {isAdmin && (
        <div>
          <label htmlFor="memberId" className="label">Who&apos;s taking it home?</label>
          <select
            id="memberId"
            name="memberId"
            value={forMember}
            onChange={(e) => setForMember(Number(e.target.value))}
            className="field"
          >
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="label">What would you like?</legend>
        <div className="grid grid-cols-2 gap-3">
          {items.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => setItemId(i.id)}
              className={`min-h-24 rounded-2xl border-2 p-2 text-base font-semibold leading-tight ${
                itemId === i.id ? "border-apple bg-apple text-cream" : "border-parchment bg-white"
              }`}
            >
              <span className="block text-2xl" aria-hidden>{i.emoji}</span>
              {i.name}
              <span className={`block text-sm font-normal ${itemId === i.id ? "" : "muted"}`}>
                {creditsText(i.creditsPerUnit)} per {i.unit}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {item && needsBatch && (
        <fieldset>
          <legend className="label">From which batch?</legend>
          {batches.length === 0 ? (
            <p className="card muted">Nothing&apos;s ready right now. Check back soon!</p>
          ) : (
            <div className="space-y-2">
              {batches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBatchId(b.id)}
                  className={`flex min-h-16 w-full items-center justify-between rounded-2xl border-2 px-4 text-left ${
                    batchId === b.id ? "border-apple bg-apple/10" : "border-parchment bg-white"
                  }`}
                >
                  <span>
                    <span className="block font-semibold">{b.name}</span>
                    <span className="text-base muted">{b.flavour}</span>
                  </span>
                  <span className="text-base muted">{num(b.litresAvailable)} L left</span>
                </button>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {item && (!needsBatch || batch) && (
        <>
          <input type="hidden" name="guideItemId" value={item.id} />
          <input type="hidden" name="batchId" value={needsBatch ? (batch?.id ?? "") : ""} />
          <input type="hidden" name="quantity" value={quantity} />

          <div>
            <p className="label">How many?</p>
            <Stepper value={quantity} onChange={(n) => setQuantity(Math.max(1, Math.round(n)))} min={1} label="How many" />
            {tooMuch && (
              <p className="mt-1 font-semibold text-apple-dark">
                Only {num(batch!.litresAvailable)} L left. Try fewer?
              </p>
            )}
          </div>

          <div className="card space-y-1">
            <div className="flex items-center justify-between">
              <span className="muted">Uses</span>
              <span className="font-display text-3xl font-semibold text-bark">{creditsText(creditsUsed)}</span>
            </div>
            {showBalance && (
              <p className="text-base muted">
                You&apos;ll have {creditsText(after)} after this.
                {after < 0 && " That's totally fine. Pay it forward when you can 🌱"}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="notes" className="label">A note (optional)</label>
            <input id="notes" name="notes" className="field" placeholder="e.g. Picking up Saturday" />
          </div>

          {state.error && (
            <p role="alert" className="rounded-xl bg-apple/10 p-3 font-semibold text-apple-dark">{state.error}</p>
          )}

          <button type="submit" disabled={pending || tooMuch} className="btn-primary w-full">
            {pending ? "Setting it aside…" : isAdmin ? "Hand it over" : "Set it aside for me"}
          </button>
        </>
      )}
    </form>
  );
}
