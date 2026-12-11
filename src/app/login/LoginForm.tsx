"use client";

import { useActionState, useRef, useState } from "react";
import { signIn, type LoginState } from "./actions";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const [pin, setPin] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function press(key: string) {
    if (pending) return;
    if (key === "clear") return setPin("");
    if (key === "back") return setPin((p) => p.slice(0, -1));
    const next = (pin + key).slice(0, 4);
    setPin(next);
    // Sign in as soon as the 4th number is tapped.
    if (next.length === 4) {
      setTimeout(() => {
        formRef.current?.requestSubmit();
        setPin("");
      }, 120);
    }
  }

  return (
    <form ref={formRef} action={action} className="space-y-5">
      <div>
        <label htmlFor="name" className="label">Your name</label>
        <input
          id="name"
          name="name"
          defaultValue={state.name}
          autoComplete="username"
          autoCapitalize="words"
          className="field"
          placeholder="e.g. Maya"
          required
        />
      </div>

      <input type="hidden" name="pin" value={pin} />

      <div>
        <p className="label">Your 4-number PIN</p>
        <div className="flex justify-center gap-4 py-2" aria-label={`${pin.length} of 4 numbers entered`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-5 w-5 rounded-full border-2 border-bark ${i < pin.length ? "bg-bark" : ""}`}
            />
          ))}
        </div>
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-apple/10 p-3 text-center font-semibold text-apple-dark">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => press(key)}
            className={`min-h-16 rounded-2xl text-2xl font-semibold active:scale-95 ${
              key === "clear" || key === "back"
                ? "text-base text-bark-soft"
                : "border-2 border-parchment bg-white"
            }`}
          >
            {key === "back" ? "⌫" : key === "clear" ? "Clear" : key}
          </button>
        ))}
      </div>

      {pending && <p className="text-center muted">Checking…</p>}
    </form>
  );
}
