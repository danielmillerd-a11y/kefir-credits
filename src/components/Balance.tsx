import { credits } from "@/lib/format";

/** A big, friendly balance. Negative balances are welcome: they're "paying it forward". */
export function Balance({ value, size = "lg" }: { value: number; size?: "lg" | "sm" }) {
  if (size === "sm") {
    return (
      <span className={`font-display text-lg font-semibold ${value < 0 ? "text-honey" : "text-leaf"}`}>
        {credits(value)}
      </span>
    );
  }
  return (
    <div>
      <p className={`font-display text-5xl font-semibold ${value < 0 ? "text-honey" : "text-leaf"}`}>
        {value < 0 ? "−" : ""}
        {Math.abs(value)}
        <span className="ml-2 text-2xl text-bark-soft">{Math.abs(value) === 1 ? "credit" : "credits"}</span>
      </p>
      {value < 0 && <p className="muted mt-1">🌱 Paying it forward. No rush, no pressure.</p>}
    </div>
  );
}
