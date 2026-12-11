/**
 * Fills the database with sample data so you can click around.
 *
 *   npm run db:seed
 *
 * WARNING: this ERASES everything in the database first.
 * If there's already data it refuses unless you run:  npm run db:seed -- --force
 */
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db, schema } from "./index";

const { members, guideItems, batches, entries } = schema;

async function main() {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(entries);
  if (count > 0 && !process.argv.includes("--force")) {
    console.log(`The database already has ${count} entries. Not touching it.`);
    console.log("To wipe it and re-seed anyway, run:  npm run db:seed -- --force");
    process.exit(1);
  }

  console.log("Clearing old data…");
  await db.execute(
    sql`TRUNCATE entries, batches, guide_items, members RESTART IDENTITY CASCADE`,
  );

  console.log("Adding members…");
  const pin = (p: string) => bcrypt.hashSync(p, 10);
  const people = await db
    .insert(members)
    .values([
      { name: "Jared", joinedAt: new Date("2025-09-01T12:00:00Z"), role: "admin", pinHash: pin("1111"), email: "jared@example.com" },
      { name: "Robin", joinedAt: new Date("2025-09-01T12:00:00Z"), role: "admin", pinHash: pin("2222"), notes: "Sample admin. Rename to yourself!" },
      { name: "Maya", joinedAt: new Date("2025-10-12T12:00:00Z"), pinHash: pin("1234"), notes: "Has the big apple tree in Fernwood" },
      { name: "Theo", joinedAt: new Date("2026-03-04T12:00:00Z"), pinHash: pin("1234"), notes: "Drives the orchard runs" },
      { name: "Priya", joinedAt: new Date("2026-06-20T12:00:00Z"), pinHash: pin("1234") },
      { name: "Gus", joinedAt: new Date("2026-08-15T12:00:00Z"), pinHash: pin("1234"), notes: "Lends the big crock" },
    ])
    .returning();
  const who = Object.fromEntries(people.map((p) => [p.name, p.id]));

  console.log("Adding the value guide…");
  const guide = await db
    .insert(guideItems)
    .values([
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
    ])
    .returning();
  const item = Object.fromEntries(guide.map((g) => [g.name, g]));

  console.log("Adding batches…");
  const [blackberry, fir] = await db
    .insert(batches)
    .values([
      {
        name: "December Blackberry",
        flavour: "Blackberry",
        brewDate: "2026-11-28",
        volumeLitres: 20,
        litresAvailable: 20,
        status: "ready",
        readyAt: new Date("2026-12-05T18:00:00Z"),
        notes: "Frozen Galloping Goose blackberries. Tart, deep purple.",
      },
      {
        name: "Douglas Fir Winter",
        flavour: "Douglas fir",
        brewDate: "2026-12-06",
        volumeLitres: 18,
        litresAvailable: 18,
        status: "fermenting",
        notes: "Fresh fir tips steeped 24 h. Low-sugar spritzer trial.",
      },
    ])
    .returning();

  console.log("Adding contributions…");
  const give = (
    name: string,
    itemName: string,
    quantity: number,
    date: string,
    extra: { notes?: string; status?: "pending" | "approved"; credits?: number; description?: string } = {},
  ) => ({
    memberId: who[name],
    kind: "give" as const,
    guideItemId: item[itemName].id,
    description: extra.description ?? itemName,
    quantity,
    unit: item[itemName].unit,
    credits: extra.credits ?? Math.round(quantity * item[itemName].creditsPerUnit),
    date,
    notes: extra.notes,
    status: extra.status ?? ("approved" as const),
    createdById: extra.status === "pending" ? who[name] : who.Jared,
    reviewedById: extra.status === "pending" ? null : who.Jared,
  });

  await db.insert(entries).values([
    give("Maya", "Apples or fruit", 5, "2026-11-20", { notes: "Gravensteins and a few Kings from the backyard tree" }),
    give("Theo", "A ride", 2, "2026-11-20", { notes: "Two orchard runs out to Saanich" }),
    give("Jared", "Brew-day help", 6, "2026-11-28", { notes: "Ran the whole blackberry brew day" }),
    give("Robin", "Brew-day help", 5, "2026-11-28"),
    give("Priya", "Brew-day help", 3, "2026-11-28", { notes: "Washed and sanitised every bottle we own" }),
    give("Gus", "Skills or a workshop", 1, "2026-11-28", {
      description: "Loan of the big crock",
      credits: 5,
      notes: "Equipment loan, valued by hand",
    }),
    give("Maya", "Returned bottle", 8, "2026-12-01"),
    give("Priya", "Ingredients", 2, "2026-12-03", { notes: "Fresh ginger and lemons" }),
    give("Theo", "Returned growler", 1, "2026-12-04"),
    give("Jared", "Brew-day help", 4, "2026-12-06", { notes: "Douglas fir brew day" }),
    give("Gus", "Returned bottle", 6, "2026-12-08"),
    give("Priya", "Skills or a workshop", 2, "2026-12-09", {
      description: "Label design",
      notes: "Hand-drew the new Appleseed labels",
    }),
    // Waiting for an admin to approve:
    give("Theo", "Apples or fruit", 2, "2026-12-10", { status: "pending", notes: "Last windfalls of the season" }),
    give("Maya", "Returned bottle", 4, "2026-12-10", { status: "pending" }),
  ]);

  console.log("Adding kefir taken home…");
  const take = (
    name: string,
    itemName: string,
    quantity: number,
    date: string,
    status: "pending" | "approved" = "approved",
  ) => ({
    memberId: who[name],
    kind: "take" as const,
    guideItemId: item[itemName].id,
    description: itemName,
    quantity,
    unit: item[itemName].unit,
    credits: quantity * item[itemName].creditsPerUnit,
    batchId: blackberry.id,
    litres: ((item[itemName].volumeMl ?? 0) * quantity) / 1000,
    date,
    status,
    createdById: who[name],
    reviewedById: status === "approved" ? who.Jared : null,
  });
  const takes = [
    take("Maya", "Bottle of kefir", 2, "2026-12-06"),
    take("Theo", "Growler of kefir", 1, "2026-12-06"),
    take("Theo", "Bottle of kefir", 3, "2026-12-07"),
    take("Gus", "Bottle of kefir", 2, "2026-12-08"),
    take("Priya", "Growler of kefir", 1, "2026-12-10", "pending"),
  ];
  await db.insert(entries).values(takes);

  // Taken-home kefir (including pending requests) comes out of the batch.
  const used = takes.reduce((sum, t) => sum + t.litres, 0);
  await db
    .update(batches)
    .set({ litresAvailable: blackberry.volumeLitres - used })
    .where(sql`${batches.id} = ${blackberry.id}`);

  console.log(`Done! Fir batch #${fir.id} is still fermenting.`);
  console.log("Sign in as Jared (PIN 1111), Robin (PIN 2222), or Maya/Theo/Priya/Gus (PIN 1234).");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
