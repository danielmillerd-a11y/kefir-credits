import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";

// "/me" is just a shortcut to your own page in the circle.
export default async function MePage() {
  const me = await requireMember();
  redirect(`/members/${me.id}`);
}
