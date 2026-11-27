import "server-only";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { categorySlug, compareUrl, filters, selection, slug } from "../shared/catalog";
import { cancelChallenge, challengeInfo, sendCode, session, signOut, verifyCode } from "./auth";
import { settings } from "./database";
import { failure, invalid, jsonBody, RequestError } from "./http";

export function names() {
  const prefix = settings().origin.startsWith("https://") ? "__Host-" : "";
  return { challenge: prefix + "jc_challenge", session: prefix + "jc_session" };
}

export function returnPath(value?: string) {
  if (!value || value.length > 1024 || !value.startsWith("/") || value.startsWith("//") || /[\\#\u0000-\u0020\u007f]/.test(value)) return "/account";
  const { origin } = settings();
  const url = new URL(value, origin);
  if (url.origin !== origin) return "/account";
  const path = url.pathname;
  const [, section, product, extra] = path.split("/");
  if (["/", "/account"].includes(path)) return path;
  if (path === "/compare") return url.searchParams.has("shoes") ? compareUrl(selection(url.searchParams.get("shoes"))) : path;
  if (section === "shoes" && product && !extra && path === "/shoes/" + product && slug.safeParse(product).success) return path;
  if (path !== "/shoes" && (path !== "/category/" + product || !categorySlug.safeParse(product).success)) return "/account";
  const query = new URLSearchParams();
  for (const key of ["q", "size", "page", "sort"] as const) {
    if (url.searchParams.getAll(key).length !== 1) continue;
    const value = filters.shape[key].safeParse(url.searchParams.get(key));
    if (value.success && value.data) query.set(key, String(value.data));
  }
  return path + (query.size ? "?" + query : "");
}

const headers = { "Cache-Control": "no-store" };
const data = (body: unknown) => NextResponse.json(body, { headers });
const empty = () => new NextResponse(null, { status: 204, headers });

function cookie(response: NextResponse, name: string, value: string, maxAge: number) {
  response.cookies.set(name, value, { maxAge, path: "/", httpOnly: true, sameSite: "lax", secure: name.startsWith("__Host-") });
}

function clientIp(request: NextRequest) {
  const key = process.env.TRUSTED_CLIENT_IP_HEADER;
  const ip = key ? request.headers.get(key)?.trim() : "127.0.0.1";
  if (!ip || !isIP(ip)) throw new RequestError(503, "UNAVAILABLE", "We couldn’t complete that request. Try again.");
  return ip.toLowerCase();
}

export async function authRequest(request: NextRequest, path: string) {
  const key = names();
  const challenge = request.cookies.get(key.challenge)?.value;
  const current = request.cookies.get(key.session)?.value;
  try {
    const method = request.method;
    if (method === "GET" && path === "session") return data({ user: await session(current) });
    if (method === "GET" && path === "otp/challenge") return data({ challenge: await challengeInfo(challenge) });
    if (method !== "GET" && request.headers.get("origin") !== settings().origin) {
      throw new RequestError(403, "ORIGIN_REJECTED", "We couldn’t complete that request. Reopen Sign in and try again.");
    }
    if (method === "DELETE" && path === "otp/challenge") {
      await cancelChallenge(challenge);
      const response = empty();
      cookie(response, key.challenge, "", 0);
      return response;
    }
    if (method === "POST" && path === "sign-out") {
      if (!z.strictObject({}).safeParse(await jsonBody(request)).success) throw invalid();
      await signOut(current);
      const response = empty();
      cookie(response, key.session, "", 0);
      return response;
    }
    if (method !== "POST" || !["otp/start", "otp/resend", "otp/verify"].includes(path)) throw new RequestError(404, "NOT_FOUND", "We couldn’t find that endpoint.");
    if (await session(current)) throw new RequestError(409, "ALREADY_SIGNED_IN", "You are already signed in.");
    const ip = clientIp(request);
    const input = await jsonBody(request);
    if (path === "otp/verify") {
      const parsed = z.strictObject({ code: z.string().regex(/^[0-9]{6}$/), returnTo: z.string().optional() }).safeParse(input);
      if (!parsed.success) throw invalid("Enter the six-digit code.");
      const redirectTo = returnPath(parsed.data.returnTo);
      const result = await verifyCode(parsed.data.code, ip, challenge);
      const response = data({ user: result.user, redirectTo });
      cookie(response, key.challenge, "", 0);
      cookie(response, key.session, result.value, 30 * 86400);
      return response;
    }
    let outcome;
    if (path === "otp/start") {
      const parsed = z.strictObject({ phone: z.string().regex(/^[6-9][0-9]{9}$/) }).safeParse(input);
      if (!parsed.success) throw invalid("Enter a valid ten-digit Indian mobile number.");
      outcome = await sendCode("start", ip, challenge, "+91" + parsed.data.phone);
    } else {
      if (!z.strictObject({}).safeParse(input).success) throw invalid();
      outcome = await sendCode("resend", ip, challenge);
    }
    const response = data({ challenge: outcome.challenge });
    if (outcome.value) cookie(response, key.challenge, outcome.value,
      Math.max(1, Math.floor((Date.parse(outcome.challenge.expiresAt) - Date.now()) / 1000)));
    return response;
  } catch (error) {
    const response = failure(error);
    if (!(error instanceof RequestError) || error.code !== "CHALLENGE_ENDED") return response;
    const next = new NextResponse(response.body, response);
    cookie(next, key.challenge, "", 0);
    return next;
  }
}
