import { asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { getCurrentMember } from "@/lib/auth";
import { today } from "@/lib/format";

const { entries, members, batches } = schema;

/** Wrap a value for CSV: quote it if it has commas, quotes or line breaks. */
function cell(value: unknown) {
  const s = value === null || value === undefined ? "" : String(value);
  // A leading = + - @ could be run as a formula by spreadsheet apps, so prefix it with '.
  const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Downloads the whole ledger as a CSV file (opens in Excel, Numbers or Google Sheets). */
export async function GET() {
  const me = await getCurrentMember();
  if (!me || me.role !== "admin") return new Response("Admins only", { status: 403 });

  const loggedBy = alias(members, "logged_by");
  const reviewedBy = alias(members, "reviewed_by");
  const rows = await db
    .select({
      id: entries.id,
      date: entries.date,
      member: members.name,
      kind: entries.kind,
      description: entries.description,
      quantity: entries.quantity,
      unit: entries.unit,
      credits: entries.credits,
      batch: batches.name,
      litres: entries.litres,
      status: entries.status,
      notes: entries.notes,
      loggedBy: loggedBy.name,
      reviewedBy: reviewedBy.name,
      createdAt: entries.createdAt,
    })
    .from(entries)
    .innerJoin(members, eq(entries.memberId, members.id))
    .innerJoin(loggedBy, eq(entries.createdById, loggedBy.id))
    .leftJoin(reviewedBy, eq(entries.reviewedById, reviewedBy.id))
    .leftJoin(batches, eq(entries.batchId, batches.id))
    .orderBy(asc(entries.date), asc(entries.id));

  const header = [
    "id", "date", "member", "type", "what", "quantity", "unit",
    "credits", "credit_change", "batch", "litres", "status", "notes",
    "logged_by", "approved_by", "logged_at",
  ];
  const lines = rows.map((r) =>
    [
      r.id, r.date, r.member, r.kind === "give" ? "gave" : "took home", r.description, r.quantity, r.unit,
      r.credits,
      // How it affected the balance (0 if not approved)
      r.status === "approved" ? (r.kind === "give" ? r.credits : -r.credits) : 0,
      r.batch, r.litres, r.status, r.notes, r.loggedBy, r.reviewedBy, r.createdAt.toISOString(),
    ]
      .map(cell)
      .join(","),
  );
  const csv = [header.join(","), ...lines].join("\r\n") + "\r\n";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kefir-credits-ledger-${today()}.csv"`,
    },
  });
}
