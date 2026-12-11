import { requireMember } from "@/lib/auth";
import { signOut } from "./login/actions";

export default async function HomePage() {
  const me = await requireMember();
  return (
    <div className="space-y-4">
      <h1 className="h1">Hi {me.name}</h1>
      <form action={signOut}>
        <button className="btn-ghost w-full">Sign out</button>
      </form>
    </div>
  );
}
