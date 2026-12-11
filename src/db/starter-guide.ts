/**
 * The starting value guide: default credits for common gifts and kefir sizes.
 * Used by the sample data (seed.ts) and when setting up a fresh live database (create-admin.ts).
 * Once the app is running, change these in Admin corner → Value guide instead of here.
 */
import type { guideItems } from "./schema";

export const starterGuide: (typeof guideItems.$inferInsert)[] = [
  { kind: "give", name: "Brew-day help", emoji: "🧤", unit: "hour", creditsPerUnit: 3, sortOrder: 1 },
  { kind: "give", name: "Apples or fruit", emoji: "🍎", unit: "10 lb", creditsPerUnit: 4, sortOrder: 2 },
  { kind: "give", name: "Returned bottle", emoji: "🍾", unit: "bottle", creditsPerUnit: 1, sortOrder: 3 },
  { kind: "give", name: "Returned growler", emoji: "🫙", unit: "growler", creditsPerUnit: 2, sortOrder: 4 },
  { kind: "give", name: "Ingredients", emoji: "🌿", unit: "bundle", creditsPerUnit: 2, sortOrder: 5 },
  { kind: "give", name: "A ride", emoji: "🚗", unit: "trip", creditsPerUnit: 2, sortOrder: 6 },
  { kind: "give", name: "Skills or a workshop", emoji: "🛠️", unit: "hour", creditsPerUnit: 3, sortOrder: 7 },
  { kind: "take", name: "Bottle of kefir", emoji: "🍾", unit: "bottle (500 ml)", creditsPerUnit: 3, volumeMl: 500, sortOrder: 1 },
  { kind: "take", name: "Growler of kefir", emoji: "🫙", unit: "growler (1.9 L)", creditsPerUnit: 10, volumeMl: 1900, sortOrder: 2 },
  { kind: "take", name: "Share of a batch", emoji: "🪣", unit: "share (4 L)", creditsPerUnit: 20, volumeMl: 4000, sortOrder: 3 },
  { kind: "take", name: "Kefir starter culture", emoji: "🧫", unit: "jar", creditsPerUnit: 2, sortOrder: 4 },
];
