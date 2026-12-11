import type { Member } from "@/db/schema";

/** The fields shared by "add a person" and "edit a person". */
export function MemberFields({ member }: { member?: Member }) {
  return (
    <>
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" defaultValue={member?.name} className="field" required />
      </div>
      <div>
        <label className="label" htmlFor="pin">
          {member ? "New PIN (leave empty to keep the old one)" : "4-number PIN"}
        </label>
        <input
          id="pin"
          name="pin"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="off"
          className="field tracking-[0.5em]"
          required={!member}
        />
      </div>
      <div>
        <label className="label" htmlFor="email">Email (optional)</label>
        <input id="email" name="email" type="email" defaultValue={member?.email ?? ""} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="notes">Notes (optional)</label>
        <input id="notes" name="notes" defaultValue={member?.notes ?? ""} className="field" placeholder="e.g. Has the big apple tree" />
      </div>
      <div>
        <label className="label" htmlFor="role">Role</label>
        <select id="role" name="role" defaultValue={member?.role ?? "member"} className="field">
          <option value="member">Member</option>
          <option value="admin">Admin (can approve and edit everything)</option>
        </select>
      </div>
    </>
  );
}
