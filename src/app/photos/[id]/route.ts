import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentMember } from "@/lib/auth";

// Serves a contribution photo, e.g. /photos/12. Photos are stored as data URLs in the database.
export async function GET(_req: Request, ctx: RouteContext<"/photos/[id]">) {
  if (!(await getCurrentMember())) return new Response("Please sign in", { status: 401 });

  const id = Number((await ctx.params).id);
  const row = await db.query.entries.findFirst({
    where: eq(schema.entries.id, id),
    columns: { photo: true },
  });
  const match = row?.photo?.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
  if (!match) return new Response("No photo", { status: 404 });

  return new Response(Buffer.from(match[2], "base64"), {
    headers: { "Content-Type": match[1], "Cache-Control": "private, max-age=86400" },
  });
}
