/**
 * The database tables for Kefir Credits.
 *
 * After changing anything in this file, run:
 *   npm run db:generate   (writes a new SQL migration into /drizzle)
 *   npm run db:migrate    (applies it to your database)
 */
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["admin", "member"]);
// "give" = a contribution (earns credits), "take" = kefir taken home (spends credits)
export const kindEnum = pgEnum("kind", ["give", "take"]);
export const entryStatusEnum = pgEnum("entry_status", ["pending", "approved", "declined"]);
export const batchStatusEnum = pgEnum("batch_status", ["fermenting", "ready", "gone"]);

/** People in the circle. */
export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  email: text("email"),
  // Never store the PIN itself, only a hash of it.
  pinHash: text("pin_hash").notNull(),
  role: roleEnum("role").notNull().default("member"),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  // After 5 wrong PINs in a row, sign-in is paused for 10 minutes.
  failedPinAttempts: integer("failed_pin_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * The value guide: default credit values.
 * kind "give": things people contribute (an hour of help, a returned bottle, 10 lb of apples)
 * kind "take": kefir people take home (a bottle, a growler, a starter culture)
 */
export const guideItems = pgTable("guide_items", {
  id: serial("id").primaryKey(),
  kind: kindEnum("kind").notNull(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("🍏"),
  // How it's counted, e.g. "hour", "bottle", "10 lb bag"
  unit: text("unit").notNull(),
  creditsPerUnit: integer("credits_per_unit").notNull(),
  // Take items only: how much kefir one unit uses up (e.g. a bottle = 500 ml).
  // Leave empty for things that don't come out of a batch (like starter culture).
  volumeMl: integer("volume_ml"),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** Batches of kefir. */
export const batches = pgTable("batches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  flavour: text("flavour").notNull(),
  brewDate: date("brew_date").notNull(),
  volumeLitres: numeric("volume_litres", { precision: 6, scale: 2, mode: "number" }).notNull(),
  // Goes down as people take kefir home. Admins can correct it (spills, tastings).
  litresAvailable: numeric("litres_available", { precision: 6, scale: 2, mode: "number" }).notNull(),
  status: batchStatusEnum("status").notNull().default("fermenting"),
  readyAt: timestamp("ready_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * The ledger: one row for everything anyone gave or took home.
 * Balance = approved "give" credits minus approved "take" credits.
 */
export const entries = pgTable(
  "entries",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id")
      .notNull()
      .references(() => members.id),
    kind: kindEnum("kind").notNull(),
    // Which value-guide item this was. Empty means "something else".
    guideItemId: integer("guide_item_id").references(() => guideItems.id),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 8, scale: 2, mode: "number" }).notNull().default(1),
    // Copied from the value guide when logged, so old history reads the same if the guide changes.
    unit: text("unit").notNull().default(""),
    // Always a positive number. Whether it adds or subtracts depends on `kind`.
    credits: integer("credits").notNull(),
    // Take entries only.
    batchId: integer("batch_id").references(() => batches.id),
    litres: numeric("litres", { precision: 6, scale: 2, mode: "number" }),
    date: date("date").notNull(),
    notes: text("notes"),
    // Optional photo, stored as a small "data:image/jpeg;base64,..." string.
    photo: text("photo"),
    status: entryStatusEnum("status").notNull().default("pending"),
    createdById: integer("created_by_id")
      .notNull()
      .references(() => members.id),
    reviewedById: integer("reviewed_by_id").references(() => members.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("entries_member_idx").on(t.memberId), index("entries_status_idx").on(t.status)],
);

export type Member = typeof members.$inferSelect;
export type GuideItem = typeof guideItems.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type Entry = typeof entries.$inferSelect;
