"use client";

import { useActionState } from "react";

export type FormResult = { ok?: boolean; message?: string; error?: string };

/**
 * A form that runs a server action and shows its result (a friendly message or an error).
 * Use it for admin forms: <ActionForm action={saveThing} submitLabel="Save">…fields…</ActionForm>
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  submitClass = "btn-leaf w-full",
  className = "space-y-4",
  confirm,
}: {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  children?: React.ReactNode;
  submitLabel?: string;
  submitClass?: string;
  className?: string;
  /** If set, asks "are you sure?" with this text before submitting. */
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {state.error && (
        <p role="alert" className="rounded-xl bg-apple/10 p-3 font-semibold text-apple-dark">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="rounded-xl bg-leaf/10 p-3 font-semibold text-leaf-dark">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
