import "server-only";
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { database, settings, type Database } from "./database";
import { RequestError } from "./http";

type ChallengeRow = {
  id: string; phone_e164: string; provider_sid: string | null;
  state: "starting" | "pending" | "closed"; expires_at: Date;
  lease_id: string | null; lease_until: Date | null; check_count: number;
};

const ended = () => new RequestError(410, "CHALLENGE_ENDED", "That code can’t be used. Request a new one.");
const busy = () => new RequestError(409, "BUSY", "Another request is in progress. Try again shortly.", 2);
const unavailable = () => new RequestError(503, "UNAVAILABLE", "We couldn’t complete that request. Try again.");
const token = () => randomBytes(32).toString("base64url");
const digest = (value: string) => createHash("sha256").update(value).digest();
const scope = (type: string, value: string) => createHmac("sha256", settings().key).update(type + ":" + value).digest();
const validToken = (value?: string): value is string => !!value && /^[A-Za-z0-9_-]{43}$/.test(value);
const mask = (number: string) => "+91 •••••• " + number.slice(-4);

async function lookup(db: Database, value?: string, lock = false) {
  if (!validToken(value)) return undefined;
  return (await db.query<ChallengeRow>("SELECT * FROM otp_challenges WHERE token_digest=$1" + (lock ? " FOR UPDATE" : ""), [digest(value)])).rows[0];
}
const live = (row?: ChallengeRow, now = Date.now()): row is ChallengeRow => !!row && row.state === "pending" && +row.expires_at > now;
const close = (db: Database, id: string) => db.query(
  "UPDATE otp_challenges SET state='closed',closed_at=now(),lease_id=NULL,lease_until=NULL WHERE id=$1 AND state<>'closed'", [id]);

async function clock(db: Database) {
  return +(await db.query<{ time: Date }>("SELECT clock_timestamp() AS time")).rows[0].time;
}

async function lockScopes(db: Database, type: string, scopes: Buffer[]) {
  const keys = [...new Set(scopes.map(value => scope(type, value.toString("hex")).readBigInt64BE().toString()))].sort();
  for (const key of keys) await db.query("SELECT pg_advisory_xact_lock($1::bigint)", [key]);
}

async function eventTimes(db: Database, kind: "send" | "check", field: "phone_scope" | "ip_scope", value: Buffer, earliest: number) {
  return (await db.query<{ created_at: Date }>(
    `SELECT created_at FROM otp_events WHERE event_type=$1 AND ${field}=$2 AND created_at>$3 ORDER BY created_at DESC`,
    [kind, value, new Date(earliest)])).rows.map(row => +row.created_at);
}

async function phoneResendAt(db: Database, phone: string, now: number) {
  const window = 15 * 60_000;
  const history = await eventTimes(db, "send", "phone_scope", scope("phone", phone), now - window);
  return Math.max(now, (history[0] ?? 0) + 60_000, (history[2] ?? 0) + window);
}

async function challengeView(db: Database, row: ChallengeRow) {
  return { maskedPhone: mask(row.phone_e164), expiresAt: row.expires_at.toISOString(),
    resendAvailableAt: new Date(await phoneResendAt(db, row.phone_e164, Date.now())).toISOString() };
}

export async function challengeInfo(value?: string) {
  const db = await database();
  const row = await lookup(db, value);
  return live(row) && (row.check_count < 5 || +(row.lease_until ?? 0) > Date.now()) ? challengeView(db, row) : null;
}

export async function signInSnapshot(value?: string) {
  return { initial: await challengeInfo(value), initialTime: Date.now() };
}

async function reserve(kind: "start" | "resend" | "verify", ip: string, previous?: string, number?: string) {
  const db = await database();
  const candidate = kind === "start" ? undefined : await lookup(db, previous);
  const phone = number ?? candidate?.phone_e164;
  if (!phone) throw ended();
  const lease = randomUUID();
  const freshToken = kind === "start" ? token() : undefined;
  const phoneScope = scope("phone", phone);
  const ipScope = scope("ip", ip);
  const event = kind === "verify" ? "check" : "send";
  const row = await db.transaction(async tx => {
    await lockScopes(tx, event, event === "check" ? [ipScope] : [phoneScope, ipScope]);
    const current = kind === "start" ? undefined : await lookup(tx, previous, true);
    const now = await clock(tx);
    if (kind !== "start" && !live(current, now)) throw ended();
    if (current?.lease_until && +current.lease_until > now) throw busy();
    if (current && current.check_count >= 5) throw ended();
    const window = event === "check" ? 15 * 60_000 : 60 * 60_000;
    const history = await eventTimes(tx, event, "ip_scope", ipScope, now - window);
    const next = Math.max((history[19] ?? 0) + window, event === "send" ? await phoneResendAt(tx, phone, now) : now);
    if (next > now) throw new RequestError(429, "RATE_LIMITED", "Please wait before trying again.", Math.ceil((next - now) / 1000));
    await tx.query("INSERT INTO otp_events VALUES ($1,$2,$3,$4,$5)", [randomUUID(), event, phoneScope, ipScope, new Date(now)]);
    const until = new Date(now + 15_000);
    if (freshToken) return (await tx.query<ChallengeRow>(`INSERT INTO otp_challenges
      (id,token_digest,phone_e164,state,created_at,expires_at,lease_id,lease_until)
      VALUES ($1,$2,$3,'starting',$4,$5,$6,$7) RETURNING *`,
    [randomUUID(), digest(freshToken), phone, new Date(now), new Date(now + 600_000), lease, until])).rows[0];
    return (await tx.query<ChallengeRow>(`UPDATE otp_challenges SET lease_id=$1,lease_until=$2,
      check_count=check_count+$3 WHERE id=$4 RETURNING *`, [lease, until, event === "check" ? 1 : 0, current!.id])).rows[0];
  });
  return { row, lease, freshToken };
}

class ProviderError extends Error {
  constructor(public status: number) { super("SMS provider request failed"); }
}

async function provider(path: string, data: Record<string, string>): Promise<{ sid?: string; status?: string }> {
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  const credentials = Buffer.from(process.env.TWILIO_API_KEY_SID + ":" + process.env.TWILIO_API_KEY_SECRET).toString("base64");
  const response = await fetch(`https://verify.twilio.com/v2/Services/${encodeURIComponent(service!)}/${path}`, {
    method: "POST",
    body: new URLSearchParams(data),
    headers: { Authorization: "Basic " + credentials },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new ProviderError(response.status);
  return response.json();
}

export async function sendCode(kind: "start" | "resend", ip: string, previous?: string, phone?: string) {
  const { row, lease, freshToken } = await reserve(kind, ip, previous, phone);
  const db = await database();
  let sid: string;
  try {
    if (settings().mode === "fake") sid = row.provider_sid ?? randomUUID();
    else {
      const sent = await provider("Verifications", { To: row.phone_e164, Channel: "sms" });
      if (!sent.sid || sent.status !== "pending") throw unavailable();
      sid = sent.sid;
    }
  } catch (error) {
    const terminal = error instanceof ProviderError && error.status === 404;
    await db.transaction(async tx => {
      const lock = (await tx.query<ChallengeRow>("SELECT * FROM otp_challenges WHERE id=$1 FOR UPDATE", [row.id])).rows[0];
      if (lock?.lease_id !== lease) return;
      if (kind === "start" || terminal) await close(tx, row.id);
      else await tx.query("UPDATE otp_challenges SET lease_id=NULL,lease_until=NULL WHERE id=$1", [row.id]);
    });
    if (terminal && kind === "resend") throw ended();
    if (error instanceof ProviderError && error.status === 429) throw new RequestError(429, "RATE_LIMITED", "Please wait before trying again.", 60);
    throw unavailable();
  }
  const saved = await db.transaction(async tx => {
    const result = await tx.query<ChallengeRow>(`UPDATE otp_challenges SET state='pending',provider_sid=$1,
      lease_id=NULL,lease_until=NULL WHERE id=$2 AND lease_id=$3 AND lease_until>clock_timestamp()
      AND expires_at>clock_timestamp() RETURNING *`, [sid, row.id, lease]);
    const current = result.rows[0];
    if (!current) throw ended();
    if (freshToken) {
      const old = await lookup(tx, previous, true);
      if (old) await close(tx, old.id);
    }
    return current;
  });
  return { value: freshToken, challenge: await challengeView(db, saved) };
}

export async function verifyCode(code: string, ip: string, previous?: string) {
  const { row, lease } = await reserve("verify", ip, previous);
  const db = await database();
  let outcome = "closed";
  try {
    if (settings().mode === "fake") {
      outcome = timingSafeEqual(Buffer.from(code), Buffer.from("123456")) ? "approved" : "pending";
    } else {
      outcome = (await provider("VerificationCheck", { VerificationSid: row.provider_sid!, Code: code })).status ?? "closed";
    }
  } catch {
    // An indeterminate provider check cannot establish a session.
  }
  const value = token();
  const result = await db.transaction(async tx => {
    const current = (await tx.query<ChallengeRow>("SELECT * FROM otp_challenges WHERE id=$1 FOR UPDATE", [row.id])).rows[0];
    const now = await clock(tx);
    if (!live(current, now) || current.lease_id !== lease || +(current.lease_until ?? 0) <= now) return { status: "closed" } as const;
    if (outcome === "approved") {
      const user = (await tx.query<{ id: string }>(`INSERT INTO users (id,phone_e164,last_verified_at)
        VALUES ($1,$2,now()) ON CONFLICT (phone_e164) DO UPDATE SET last_verified_at=now() RETURNING id`,
      [randomUUID(), row.phone_e164])).rows[0];
      const signInId = randomUUID();
      await tx.query(`INSERT INTO sessions (id,user_id,token_digest,expires_at) VALUES ($1,$2,$3,now()+interval '30 days')`,
        [signInId, user.id, digest(value)]);
      await tx.query("INSERT INTO login_activity (id,user_id) VALUES ($1,$2)", [signInId, user.id]);
      await close(tx, row.id);
      return { status: "approved", user: { id: user.id, maskedPhone: mask(row.phone_e164) } } as const;
    }
    if (outcome === "pending" && current.check_count < 5) {
      await tx.query("UPDATE otp_challenges SET lease_id=NULL,lease_until=NULL WHERE id=$1", [row.id]);
      return { status: "incorrect" } as const;
    }
    await close(tx, row.id);
    return { status: "closed" } as const;
  });
  if (result.status === "incorrect") throw new RequestError(422, "CODE_INCORRECT", "That code didn’t work. Try again.");
  if (result.status !== "approved") throw ended();
  return { user: result.user, value };
}

export async function cancelChallenge(value?: string) {
  await (await database()).transaction(async tx => {
    const row = await lookup(tx, value, true);
    if (!row || row.state === "closed") return;
    if (row.lease_until && +row.lease_until > Date.now()) throw busy();
    await close(tx, row.id);
  });
}

export async function session(value?: string) {
  if (!validToken(value)) return null;
  const row = (await (await database()).query<{ id: string; phone_e164: string }>(
    `SELECT u.id, u.phone_e164 FROM sessions s JOIN users u ON u.id=s.user_id WHERE
    s.token_digest=$1 AND s.revoked_at IS NULL AND s.expires_at>now()`, [digest(value)])).rows[0];
  return row ? { id: row.id, maskedPhone: mask(row.phone_e164) } : null;
}

export async function signOut(value?: string) {
  if (validToken(value)) await (await database()).query("UPDATE sessions SET revoked_at=now() WHERE token_digest=$1 AND revoked_at IS NULL", [digest(value)]);
}

export async function recentSignIns(userId: string) {
  return (await (await database()).query<{ id: string; signed_in_at: Date }>(
    `SELECT id, signed_in_at FROM login_activity
     WHERE user_id=$1 AND signed_in_at >= now() - interval '90 days'
     ORDER BY signed_in_at DESC, id DESC LIMIT 10`, [userId])).rows;
}
