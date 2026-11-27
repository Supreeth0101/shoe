"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Challenge = { maskedPhone: string; expiresAt: string; resendAvailableAt: string };
type ServerError = { code?: string; message?: string; retryAfterSeconds?: number };

export function SignIn({ destination, initial, initialTime }: { destination: string; initial: Challenge | null; initialTime: number }) {
  const [challenge, setChallenge] = useState(initial);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<ServerError>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(initialTime);
  const [waitUntil, setWaitUntil] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!challenge && !waitUntil) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [challenge, waitUntil]);
  const expired = challenge ? Date.parse(challenge.expiresAt) <= now : false;
  const retryIn = Math.max(0, Math.ceil((Math.max(waitUntil, challenge && !expired ? Date.parse(challenge.resendAvailableAt) : 0) - now) / 1000));
  const invalid = error?.code === "INVALID_INPUT" || error?.code === "CODE_INCORRECT";

  async function request(action: "start" | "verify" | "resend" | "challenge") {
    if (busy) return;
    setBusy(true); setNotice(""); setError(undefined);
    try {
      const res = await fetch("/api/auth/otp/" + action, action === "challenge" ? { method: "DELETE" } : {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "start" ? { phone } : action === "verify" ? { code, returnTo: destination } : {}),
      });
      if (res.status === 204) {
        setChallenge(null); setCode(""); setPhone("");
        requestAnimationFrame(() => heading.current?.focus());
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        const failure: ServerError = data.error ?? {};
        setError(failure);
        if (failure.retryAfterSeconds) setWaitUntil(Date.now() + 1000 * failure.retryAfterSeconds);
        if (failure.code === "ALREADY_SIGNED_IN") { location.assign(destination); return; }
        if (failure.code === "CHALLENGE_ENDED") { setChallenge(null); setCode(""); requestAnimationFrame(() => heading.current?.focus()); }
        if (failure.code === "CODE_INCORRECT" || failure.code === "INVALID_INPUT") {
          if (failure.code === "CODE_INCORRECT") setCode("");
          requestAnimationFrame(() => field.current?.focus());
        }
        return;
      }
      if (action === "verify") { location.assign(data.redirectTo); return; }
      setNow(Date.now()); setWaitUntil(0); setChallenge(data.challenge); setCode("");
      if (action === "start") requestAnimationFrame(() => heading.current?.focus());
      else setNotice("Text message requested.");
    } catch {
      setError({ message: "We couldn’t complete that request. Try again." });
      if (action === "start" || action === "verify") {
        try {
          const result = await fetch("/api/auth/session");
          if (result.ok && (await result.json()).user) { location.assign(destination); return; }
          const pending = await fetch("/api/auth/otp/challenge");
          if (pending.ok) setChallenge((await pending.json()).challenge);
        } catch { /* Keep the current form available. */ }
      }
    } finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (challenge && expired) { void request("challenge"); return; }
    if (challenge ? !/^[0-9]{6}$/.test(code) : !/^[6-9][0-9]{9}$/.test(phone)) {
      setError({ code: "INVALID_INPUT", message: challenge ? "Enter the six-digit code." : "Enter a valid ten-digit Indian mobile number." });
      field.current?.focus();
      return;
    }
    void request(challenge ? "verify" : "start");
  }
  return <div className="wrap page-section auth-wrap"><section className="auth-panel">
    <h1 tabIndex={-1} ref={heading}>{challenge ? "Enter your code" : "Sign in"}</h1>
    <p className="muted">{challenge ? `We sent a six-digit code to ${challenge.maskedPhone}.` : "Enter your mobile number to receive a one-time code by SMS."}</p>
    <form noValidate onSubmit={submit} aria-busy={busy}>
      <label htmlFor="verify-field">{challenge ? "Verification code" : "Mobile number"}</label>
      <div className={challenge ? "code-field" : "phone-field"}>
        {!challenge && <span>+91</span>}
        <input key={challenge ? "code" : "phone"} ref={field} id="verify-field" type={challenge ? "text" : "tel"}
          inputMode="numeric" autoComplete={challenge ? "one-time-code" : "tel-national"} aria-invalid={invalid || undefined}
          aria-describedby={error ? "signin-error" : undefined}
          value={challenge ? code : phone} placeholder={challenge ? "6-digit code" : "10-digit number"}
          onChange={event => {
            const input = event.target.value.replace(/[^0-9]/g, "");
            if (challenge) setCode(input.slice(0, 6));
            else setPhone((input.length === 12 && input.startsWith("91") ? input.slice(2) : input).slice(0, 10));
          }} />
      </div>
      {error && <p className="field-error" role="alert" id="signin-error">{error.message}</p>}
      {expired && <p className="field-error" role="status">That code has expired. Request a new one.</p>}
      {notice && <p role="status">{notice}</p>}
      <button className="button auth-primary" disabled={busy || (!challenge && retryIn > 0)} type="submit">
        {busy ? "Please wait…" : challenge ? expired ? "Start again" : "Verify code" : retryIn ? `Try again in ${retryIn}s` : "Send code"}
      </button>
      {challenge && <div className="auth-extra">
        <button type="button" className="quiet" disabled={busy || retryIn > 0 || expired} onClick={() => void request("resend")}>{retryIn ? `Resend in ${retryIn}s` : "Resend code"}</button>
        <button type="button" className="quiet" disabled={busy} onClick={() => void request("challenge")}>Change number</button>
      </div>}
    </form>
    <Link className="privacy-link" href="/privacy">Privacy</Link>
  </section></div>;
}
