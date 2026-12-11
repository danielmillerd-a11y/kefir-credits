"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { GuideItem } from "@/db/schema";
import type { CurrentMember } from "@/lib/auth";
import { amount } from "@/lib/format";
import { PhotoPicker } from "@/components/PhotoPicker";
import { Stepper } from "@/components/Stepper";
import { logGift, type GiveState } from "./actions";

type Props = {
  items: GuideItem[];
  people: { id: number; name: string }[];
  me: CurrentMember;
  today: string;
};

export function GiveForm({ items, people, me, today }: Props) {
  const [state, action, pending] = useActionState<GiveState, FormData>(logGift, {});
  const [itemId, setItemId] = useState<number | "other" | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [customCredits, setCustomCredits] = useState<number | null>(null);
  // After "Log something else" we remember which result was dismissed and reset the form.
  const [dismissed, setDismissed] = useState<GiveState | null>(null);
  const [round, setRound] = useState(0);

  const isAdmin = me.role === "admin";
  const item = typeof itemId === "number" ? items.find((i) => i.id === itemId) : undefined;
  const suggested = item ? Math.round(quantity * item.creditsPerUnit) : 0;
  const creditsShown = customCredits ?? suggested;

  if (state.ok && state !== dismissed) {
    return (
      <div className="card space-y-4 text-center">
        <p className="text-5xl" aria-hidden>🍎</p>
        <p className="h2">{state.message}</p>
        <div className="grid gap-3">
          <button
            type="button"
            className="btn-leaf"
            onClick={() => {
              setDismissed(state);
              setRound((r) => r + 1);
              setItemId(null);
              setQuantity(1);
              setCustomCredits(null);
            }}
          >
            Log something else
          </button>
          <Link href="/" className="btn-ghost">Back home</Link>
        </div>
      </div>
    );
  }

  return (
    <form key={round} action={action} className="space-y-6">
      {isAdmin && (
        <div>
          <label htmlFor="memberId" className="label">Who gave?</label>
          <select id="memberId" name="memberId" defaultValue={me.id} className="field">
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="label">What was it?</legend>
        <div className="grid grid-cols-2 gap-3">
          {items.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => {
                setItemId(i.id);
                setCustomCredits(null);
              }}
              className={`min-h-20 rounded-2xl border-2 p-2 text-base font-semibold leading-tight ${
                itemId === i.id ? "border-leaf bg-leaf text-cream" : "border-parchment bg-white"
              }`}
            >
              <span className="block text-2xl" aria-hidden>{i.emoji}</span>
              {i.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setItemId("other");
              setCustomCredits(null);
            }}
            className={`min-h-20 rounded-2xl border-2 p-2 text-base font-semibold ${
              itemId === "other" ? "border-leaf bg-leaf text-cream" : "border-dashed border-parchment bg-white"
            }`}
          >
            <span className="block text-2xl" aria-hidden>✨</span>
            Something else
          </button>
        </div>
      </fieldset>

      {itemId !== null && (
        <>
          <input type="hidden" name="guideItemId" value={item?.id ?? ""} />
          <input type="hidden" name="quantity" value={quantity} />

          {itemId === "other" && (
            <div>
              <label htmlFor="description" className="label">What did you give?</label>
              <input id="description" name="description" className="field" placeholder="e.g. Lent the big crock" required />
            </div>
          )}

          <div>
            <p className="label">How many?</p>
            <Stepper value={quantity} onChange={setQuantity} label="How many" />
            {item && <p className="mt-1 text-base muted">That&apos;s {amount(quantity, item.unit)}.</p>}
          </div>

          <div className="card flex items-center justify-between gap-3">
            {item && !isAdmin ? (
              <>
                <span className="muted">Credits</span>
                <span className="font-display text-3xl font-semibold text-leaf">+{suggested}</span>
                <input type="hidden" name="credits" value={suggested} />
              </>
            ) : (
              <>
                <label htmlFor="credits" className="muted">
                  {item ? "Credits (change if you like)" : isAdmin ? "Credits" : "Credits you'd suggest"}
                </label>
                <input
                  id="credits"
                  name="credits"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={creditsShown}
                  onChange={(e) => setCustomCredits(Number(e.target.value))}
                  className="field w-28 text-center text-2xl font-semibold text-leaf"
                />
              </>
            )}
          </div>

          <details className="space-y-4">
            <summary className="cursor-pointer py-2 font-semibold muted">Add a date, note or photo</summary>
            <div className="space-y-4 pt-2">
              <div>
                <label htmlFor="date" className="label">When?</label>
                <input id="date" name="date" type="date" defaultValue={today} max={today} className="field" />
              </div>
              <div>
                <label htmlFor="notes" className="label">A note (optional)</label>
                <textarea id="notes" name="notes" rows={2} className="field py-3" placeholder="e.g. Gravensteins from the backyard" />
              </div>
              <PhotoPicker />
            </div>
          </details>

          {state.error && (
            <p role="alert" className="rounded-xl bg-apple/10 p-3 font-semibold text-apple-dark">{state.error}</p>
          )}

          <button type="submit" disabled={pending} className="btn-leaf w-full">
            {pending ? "Saving…" : isAdmin ? "Log it" : "Send it in"}
          </button>
        </>
      )}
    </form>
  );
}
