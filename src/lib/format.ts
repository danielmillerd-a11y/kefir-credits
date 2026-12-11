/**
 * Small helpers for turning numbers and dates into friendly words.
 */

// Everyone's in Victoria, so "today" means today on the west coast.
export const TIMEZONE = "America/Vancouver";

/** Today's date as "YYYY-MM-DD" in Victoria. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

/** "2026-12-06" → "Dec 6" (adds the year if it's not this year). */
export function niceDate(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  const sameYear = iso.slice(0, 4) === today().slice(0, 4);
  return d.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC",
  });
}

/** 1 → "1 credit", 12 → "12 credits", -4 → "−4 credits" */
export function credits(n: number) {
  const word = Math.abs(n) === 1 ? "credit" : "credits";
  return `${n < 0 ? "−" : ""}${Math.abs(n)} ${word}`;
}

/** Drop trailing ".0" so 2.00 shows as 2 and 1.50 as 1.5 */
export function num(n: number) {
  return String(Number(n.toFixed(2)));
}

/**
 * Describe an amount in plain words.
 *   (4, "hour")            → "4 hours"
 *   (1, "bottle (500 ml)") → "1 bottle (500 ml)"
 *   (5, "10 lb")           → "50 lb"
 */
export function amount(quantity: number, unit: string) {
  if (!unit) return num(quantity);
  const leadingNumber = unit.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (leadingNumber) {
    return `${num(quantity * Number(leadingNumber[1]))} ${leadingNumber[2]}`;
  }
  if (quantity === 1) return `1 ${unit}`;
  // Pluralise the first word: "bottle (500 ml)" → "bottles (500 ml)"
  const [first, ...rest] = unit.split(" ");
  const plural = first.endsWith("s") ? first : first.endsWith("y") ? `${first.slice(0, -1)}ies` : `${first}s`;
  return [`${num(quantity)} ${plural}`, ...rest].join(" ");
}
