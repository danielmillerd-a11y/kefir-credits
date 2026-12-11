/**
 * Creates an admin, or resets an existing person's PIN and makes them an admin.
 * Handy for your very first sign-in on a fresh database, or if you forget your PIN.
 * On a fresh database it also adds the starter value guide (see starter-guide.ts).
 *
 *   npm run create-admin -- "Jared" 1234
 */
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "./index";
import { starterGuide } from "./starter-guide";

async function main() {
  const [name, pin] = process.argv.slice(2);
  if (!name || !/^\d{4}$/.test(pin ?? "")) {
    console.log('Usage: npm run create-admin -- "Your Name" 1234   (PIN = 4 numbers)');
    process.exit(1);
  }
  const pinHash = await bcrypt.hash(pin, 10);
  const existing = await db.query.members.findFirst({
    where: sql`lower(${schema.members.name}) = lower(${name})`,
  });

  if (existing) {
    await db
      .update(schema.members)
      .set({ pinHash, role: "admin", active: true, failedPinAttempts: 0, lockedUntil: null })
      .where(eq(schema.members.id, existing.id));
    console.log(`${existing.name} is an admin with the new PIN.`);
  } else {
    await db.insert(schema.members).values({ name, pinHash, role: "admin" });
    console.log(`Created admin ${name}.`);
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.guideItems);
  if (count === 0) {
    await db.insert(schema.guideItems).values(starterGuide);
    console.log("Added the starter value guide. Adjust it in Admin corner → Value guide.");
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
