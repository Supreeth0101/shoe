# Johnson & Co Technical Requirements Document

Build one TypeScript Next.js application using the App Router. Run its backend on Node.js and store catalog and authentication data in PostgreSQL. Use the same server-side service functions for HTML rendering and public JSON endpoints so they apply identical validation, ordering, stock visibility, and publication rules.

## Runtime and repository structure

| Area | Implementation |
| --- | --- |
| Web and API | Next.js 16 App Router on Node.js 24 LTS with TypeScript strict mode. Use Server Components for page data and Client Components for interactive controls. Use Node runtime Route Handlers under `app/api`. |
| Data | PostgreSQL 17, `pg` with parameterized statements, `node-pg-migrate` for versioned migrations, and Zod for request validation. Reuse a bounded pool. Enable verified TLS to hosted PostgreSQL and use a separate migration role. |
| Presentation | CSS Modules and global CSS custom properties. Serve catalog imagery locally from `public/images/shoes`. Use Next.js Image with explicit dimensions and responsive sizes. |
| SMS | Use a Twilio Verify adapter for SMS only. The provider generates and checks the codes. Use a separate fake adapter in local development and CI, plus separate live Verify services for staging and production. |
| Layout | `app/` owns routes, `components/` owns shared UI, `lib/server/` owns server-only catalog, DB and auth services, `lib/shared/` owns client-safe contracts, `db/` owns migrations and fixtures, and `tests/` owns automated checks. |

Pin dependency versions and commit the npm lockfile. The browser communicates with the app on the same origin. Browser requests never hold database or provider credentials. Server Components call services directly within the Node process. [Next.js App Router](https://nextjs.org/docs/app), [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers), [Node.js release schedule](https://nodejs.org/en/about/previous-releases), [PostgreSQL 17 documentation](https://www.postgresql.org/docs/17/).

## Catalog API contracts

Successful catalog requests return JSON. Errors use `{ error: { code, message, retryAfterSeconds? } }`. Keep internal exceptions and upstream errors out of responses. Reject repeated scalar query keys, unknown keys, invalid enum or integer values, and malformed slugs with `400 INVALID_INPUT`. Render equivalent page routes with invalid filter defaults normalized in the URL. A slug is 1–80 lowercase ASCII letters, digits, and single internal hyphens. Escape wildcard characters in literal search before binding the query.

| Endpoint | Inputs | Success body and rules |
| --- | --- | --- |
| `GET /api/categories` | None | `200 { items }`. Each item has `slug, name, sortOrder`. Order by category sort order. |
| `GET /api/shoes` | Optional `category=casuals\|sneakers\|formal`, `q` trimmed to 80 characters max, `size=6…11`, `sort=featured\|price-asc\|price-desc`, `page=1…10000` | `200 { items, page, pageSize, total }`. Fixed page size 12. A page beyond the final page returns an empty array. Search is a case-insensitive substring match against name, colorway, or upper material. Size filters require positive stock for that size. |
| `GET /api/shoes/[slug]` | Product slug | `200 { item }` for a published shoe. Unknown and unpublished return `404 NOT_FOUND`. |
| `GET /api/compare` | Required `shoes` as comma-separated list of one to three distinct slug values | `200 { items, missingSlugs }` for syntactically valid input. Return only published items and preserve input order in each array. Missing and unpublished share the same result. |

Filter within published shoes. Sort Featured by `featuredRank ASC, slug ASC`. For price sorts use `priceMinor ASC/DESC, slug ASC`. Calculate total with the same filters and database snapshot as the page query. As a launch default, catalog HTML and JSON read current PostgreSQL data without a persistent cache. Render only the three published category paths. An accepted page route with a valid but out-of-range page shows an empty state with a Back to results action resetting page to 1.

- **Summary shape.** `{ slug, name, categorySlug, colorway, priceMinor, currency, featuredRank, available, primaryImage }`. Currency is `INR`. Image fields are `{ src, alt, width, height }`, with a same-origin root-relative path.
- **Detail and comparison item.** Extend the summary with `description, constructionNotes, upperMaterial, liningMaterial, insoleMaterial, outsoleMaterial, closure, fit, weightGrams, care, images, sizes`. The last two arrays are ordered by gallery position and ascending UK size. Each size is `{ ukSize, available }`. Weight represents one UK size 8 shoe. `available` is true if any size is in stock.
- **Presentation.** Format integer paise as INR with locale `en-IN`. Suppress decimal places for whole rupees and display two digits when a fractional value exists. Keep raw inventory counts inside the data layer. For transient catalog failures, return `503 UNAVAILABLE`.

## Authentication API contracts

All authentication and account responses use `Cache-Control: no-store`. Requests with JSON bodies use `Content-Type: application/json`, reject unknown keys and cap bodies at 2 KiB. Mutating requests require an exact same-origin `Origin` matching `APP_ORIGIN`. No wildcard CORS. Normalize a submitted ten-digit ASCII mobile number matching `[6-9][0-9]{9}` to `+91` plus digits. Treat OTP as a six-character ASCII digit string to preserve leading zeroes.

| Endpoint | Input or cookie | Success result |
| --- | --- | --- |
| `POST /api/auth/otp/start` | `{ phone }` with ten local digits | `200 { challenge }`. Set a new browser challenge cookie. Close a prior challenge tied to this browser when the new one is saved. |
| `GET /api/auth/otp/challenge` | Challenge cookie if present | `200 { challenge }`, with `null` for missing, invalid, expired, or closed challenge. |
| `DELETE /api/auth/otp/challenge` | Challenge cookie if present | `204`. Close the browser challenge and clear its cookie. Safe to repeat. |
| `POST /api/auth/otp/resend` | Challenge cookie and `{}` | `200 { challenge }` after a successful provider send. Preserve the original app expiry and attempt budget. |
| `POST /api/auth/otp/verify` | Challenge cookie and `{ code, returnTo? }` | `200 { user: { id, maskedPhone }, redirectTo }`. Set session cookie and clear the challenge cookie. |
| `GET /api/auth/session` | Session cookie if present | `200 { user }`. Return `null` for missing, revoked, or expired session. A data outage is a 503. |
| `POST /api/auth/sign-out` | Session cookie if present and `{}` | `204`. Revoke the current session and clear the cookie. Safe to repeat. |

Challenge response fields are `maskedPhone, expiresAt, resendAvailableAt`; times are UTC ISO 8601 strings. A live challenge lasts up to 10 minutes from the start reservation. Cooldowns start when the app reserves a send. Use a 60-second minimum between sends to the same phone, 3 sends per phone per rolling 15 minutes, and 20 sends per trusted client IP per rolling hour. Check at most 5 codes per challenge and 20 per trusted IP per rolling 15 minutes. Count attempts reserved for a provider call, including provider failures. Use a trusted deployment-supplied client IP, never an unverified forwarding header. Enable provider abuse controls and restrict SMS geography to India. [Twilio Verify best practices](https://www.twilio.com/docs/verify/developer-best-practices), [Twilio Verify rate limits and timeouts](https://www.twilio.com/docs/verify/api/rate-limits-and-timeouts).

| HTTP and code | Client action |
| --- | --- |
| `400 INVALID_INPUT` | Mark the invalid field and show the applicable format. |
| `403 ORIGIN_REJECTED` | Show a generic failure and allow the user to reopen Sign in. |
| `409 BUSY` | Keep the current step and wait for the in-flight operation or indicated retry time. |
| `409 ALREADY_SIGNED_IN` | Re-read session and redirect to the sanitized destination or Account. Applies to start, resend and verify. |
| `410 CHALLENGE_ENDED` | Clear the code step and prompt for a new send. Applies on unknown or expired challenge, the last unsuccessful attempt, provider-terminal result, or ambiguous verification. |
| `422 CODE_INCORRECT` | Clear and refocus the code field for remaining attempts. |
| `429 RATE_LIMITED` | Include an integer `Retry-After` header and matching `retryAfterSeconds`. Use the longest wait among applicable rate gates. |
| `503 UNAVAILABLE` | Show Retry and avoid automatic retries on mutations. Use the challenge endpoint to recover the step after an uncertain network result. |

## Auth processing and account safety

1. **Reserve work.** Validate input and cookies. Reserve limits and obtain a short-lived lease in PostgreSQL before contacting the provider. Keep transactions short. Make each provider call time out within 5 seconds, and never automatically retry a send or check. Use the same phone cooldown for start and resend.
2. **Send.** Start with a provider verification for the normalized phone. Save the SID server-side before returning a live challenge. Resend through the same service and destination, retain the original app expiry and use the returned SID for subsequent checks. A failed resend may leave an otherwise live challenge usable. A send reservation still counts when delivery or response is uncertain.
3. **Verify.** Resolve the challenge from its cookie and check by provider SID. Only an explicit provider `approved` response can authenticate. Finish by consuming the challenge, upserting the normalized user, and inserting a fresh session in one local transaction. Return the session cookie only after that transaction commits. A provider 404 or terminal status closes the challenge. If the check outcome or local commit is ambiguous, recover with a fresh challenge rather than granting a session from an assumed approval. [Twilio Verification Check](https://www.twilio.com/docs/verify/api/verification-check).
4. **Cookies and sessions.** Use CSPRNG 32-byte base64url tokens and store only SHA-256 token digests. In HTTPS deployments use `__Host-jc_challenge` and `__Host-jc_session` with Secure, HttpOnly, SameSite=Lax, Path=/, and no Domain. Local HTTP equivalents omit the `__Host-` prefix and Secure. Challenge lifetime is its remaining server TTL. Sessions expire after 30 days without sliding extension. Check server expiry and revocation on each protected request.
5. **Return location.** Accept at most 1,024 characters of an app-relative path starting with one slash. Parse against `APP_ORIGIN`, reject backslashes, control characters, fragments, and a changed origin, and allowlist only `/`, `/shoes`, valid category and product route forms, `/compare`, and `/account`. Rebuild recognized query settings using catalog and comparison validators. Fall back to `/account`.
6. **Data handling.** Store no OTP, plain session token, or plain challenge token. Redact codes, cookies, phone numbers, and provider IDs from logs, traces, and error reports. Log request ID, operation, outcome class and latency. Keep upstream error details available to operators only through access-controlled provider tooling. Publish a Privacy page with an operator contact before launch.

## Environment and operations

| Setting | Use |
| --- | --- |
| `APP_ORIGIN` | Exact absolute origin used in origin checks and canonical shared links. |
| `DATABASE_URL` | Server-only application connection string. Supply a separate privileged connection for migrations. |
| `OTP_MODE` | `fake` for opted-in local or CI use, `twilio` for hosted environments. Reject fake mode when deployment is staging or production. |
| `DEPLOY_ENV` | One of `local, ci, staging, production`. Validate at startup. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY_SID`, `TWILIO_API_KEY_SECRET`, `TWILIO_VERIFY_SERVICE_SID` | Required in Twilio mode. Keep outside source control and client bundles. |
| `RATE_LIMIT_HMAC_KEY` | Server-only secret for hashing rate-limit scopes. Set independently in each environment. |
| `PRIVACY_CONTACT_EMAIL` | Real contact address to render on the privacy page in staging and production. |

Deploy as one Node application with a managed PostgreSQL database on a private or restricted connection. Use migrations before a rollout and keep separate data and keys per environment. Provide a minimal public liveness endpoint `GET /api/health` returning `200 { status: "ok" }`, with readiness checked internally against the database. Back up production data and test restoration before release. Measure homepage and listing on a mobile test profile with a target of LCP ≤ 2.5 seconds and CLS ≤ 0.1. Run the acceptance checks in the implementation plan. Confirm provider account routing requirements and real +91 delivery before launch. [Twilio India SMS guidelines](https://www.twilio.com/en-us/guidelines/in/sms).

See the [Backend Schema Document](05-backend-schema.md) for storage constraints and transaction behavior.
