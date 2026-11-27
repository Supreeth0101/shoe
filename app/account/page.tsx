import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignOut } from "@/components/sign-out";
import { names } from "@/lib/server/auth-http";
import { recentSignIns, session } from "@/lib/server/auth";

export const metadata = { title: "Account" };
const signInTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
});

export default async function Account() {
  const jar = await cookies();
  const user = await session(jar.get(names().session)?.value);
  if (!user) redirect("/sign-in?returnTo=/account");
  const signIns = await recentSignIns(user.id);
  return <div className="wrap page-section auth-wrap"><section className="auth-panel">
    <h1>Your account</h1><p className="muted">Verified mobile</p><p className="account-number">{user.maskedPhone}</p><SignOut />
    <section className="sign-in-history" aria-labelledby="activity-heading">
      <h2 id="activity-heading">Recent sign-ins</h2>
      {signIns.length ? <>
        <p className="muted">Last 10 successful sign-ins in the past 90 days. Times are in IST.</p>
        <ul>{signIns.map(event => <li key={event.id}>
          <time dateTime={event.signed_in_at.toISOString()}>{signInTime.format(event.signed_in_at)}</time>
        </li>)}</ul>
      </> : <p className="muted">No sign-ins recorded in the past 90 days.</p>}
    </section>
  </section></div>;
}
