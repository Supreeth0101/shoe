"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function SignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function run() {
    setBusy(true); setError(false);
    try {
      const result = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (result.status !== 204) throw new Error();
      router.replace("/");
      router.refresh();
    } catch { setError(true); setBusy(false); }
  }
  return <>{error && <p className="field-error" role="alert">We couldn’t sign you out. Try again.</p>}
    <button className="button" disabled={busy} onClick={run}>{busy ? "Signing out…" : error ? "Retry sign-out" : "Sign out"}</button></>;
}
