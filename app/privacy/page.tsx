import { settings } from "@/lib/server/database";
export const metadata = { title: "Privacy" };
export default function Privacy() {
  const { contact, mode } = settings();
  return <article className="wrap page-section privacy">
    <h1>Privacy</h1>
    <h2>Mobile number and sign-in</h2>
    <p>Johnson &amp; Co uses your mobile number to verify sign-in and find your account. {mode === "twilio" ? "Twilio Verify processes your mobile number to deliver and verify the text message." : "This local preview uses a test code and sends no text messages."}</p>
    <h2>Storage and retention</h2>
    <p>Your account stores your mobile number while the account exists. Sign-in challenges and rate-limit events are scheduled for daily cleanup after 24 hours. Sessions expire after 30 days, and revoked or expired sessions are scheduled for deletion after seven days.</p>
    <p>We keep successful sign-in timestamps for 90 days so you can review recent account activity. The activity records do not contain OTP codes, IP addresses, or device identifiers.</p>
    <p>Your comparison uses product links stored on this browser. Clear the selection to remove them from browser storage.</p>
    {contact && <><h2>Contact</h2><p>For privacy requests, including verified account deletion, contact <a href={`mailto:${contact}`}>{contact}</a>.</p></>}
  </article>;
}
