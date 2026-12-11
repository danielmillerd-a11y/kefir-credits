"use client";

/** A big − [number] + control for sticky brew-day fingers. */
export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  label: string;
}) {
  const btn = "h-16 w-16 shrink-0 rounded-2xl border-2 border-parchment bg-white text-3xl font-semibold active:scale-95";
  return (
    <div className="flex items-center gap-3">
      <button type="button" className={btn} aria-label="less" onClick={() => onChange(Math.max(min, value - step))}>
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        value={value}
        min={min}
        step="any"
        onChange={(e) => onChange(Number(e.target.value))}
        className="field text-center text-2xl font-semibold"
      />
      <button type="button" className={btn} aria-label="more" onClick={() => onChange(value + step)}>
        +
      </button>
    </div>
  );
}
