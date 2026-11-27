# Johnson & Co Backend Schema Document

PostgreSQL stores catalog content, size inventory, users, sessions, and short-lived OTP state. The six launch products use the slugs, prices and sizes specified in the product requirements. Browser comparisons contain public product slugs and require no database records.

## Row relationships and conventions

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ PRODUCT_IMAGES : displays
    PRODUCTS ||--o{ PRODUCT_SIZES : offers
    USERS ||--o{ SESSIONS : owns
```

Use lowercase snake_case database names, UTC `timestamptz`, and integer minor currency units. Unless marked nullable, fields are required. `PK` means primary key, `FK` foreign key, and `UQ` unique. Generate UUIDs in the application for auth and product rows. For writable catalog rows set `updated_at` in the same transaction as any change to that row. Store auth timestamps using the database clock.

## Catalog tables

| Table | Columns, keys and constraints |
| --- | --- |
| `categories` | `slug text PK` restricted to `casuals, sneakers, formal`. `name text UQ` nonblank. `sort_order smallint UQ` greater than zero. |
| `products` | `id uuid PK`, `slug text UQ`, `category_slug text FK` to categories with delete restricted, `name text`, `colorway text`, `description text`, `construction_notes text`, `upper_material text`, `lining_material text`, `insole_material text`, `outsole_material text`, `closure text`, `fit text`, `care text`, `weight_grams smallint` from 1 to 2,000, `price_minor integer` greater than zero, `currency text` constrained to `INR`, `featured_rank integer` greater than zero, `is_published boolean` default false, `created_at`, `updated_at` both default now. Required display text is nonblank. Apply the public slug format in the DB as well as the API. |
| `product_images` | `product_id uuid FK` to products with delete cascade, `position smallint` greater than zero, `src text`, `alt text`, `width integer`, `height integer`. Composite PK `(product_id, position)`, UQ `(product_id, src)`, positive dimensions, nonblank alt, and local path rooted at `/images/shoes/` without traversal. Position 1 is the primary image. |
| `product_sizes` | `product_id uuid FK` to products with delete cascade, `uk_size smallint` between 6 and 11, `stock_count integer` at least 0, `updated_at` default now. Composite PK `(product_id, uk_size)`. |

Use a transaction for fixture imports. Upsert categories and products by slug, then upsert dependent rows by their composite keys. Upserting by slug preserves the existing product ID. On explicit demo resets, replace each seeded product’s image set and six size rows with the fixture. Validate dimensions against the asset files and require a primary image, three gallery positions, and six size rows before a seed product is published. Validate these cross-row rules in the import service. Leave the published product slug stable so saved links remain valid.

| Category sort order | Slug | Label |
| ---: | --- | --- |
| 1 | `casuals` | Casuals |
| 2 | `sneakers` | Sneakers |
| 3 | `formal` | Formal Shoes |

Use product fixture order as featured rank 1–6. Set positive sizes to `stock_count=8` and every remaining UK size in 6–11 to `0`. Store Alder Court as `249900` and apply the same rupees-to-paise conversion to every other price. Use the design brief’s text for materials, construction, fit and care. Gallery positions are 1 Overview, 2 Upper detail, and 3 Sole detail. Seeds are idempotent. Relaxing image or size rules requires an explicit change to the import contract.

Maintain B-tree indexes on published `(featured_rank, slug)`, `(category_slug, featured_rank, slug)`, and `(price_minor, slug)`. Use a partial size index on `(uk_size, product_id)` for positive stock. Use `EXISTS` for stock filtering to avoid duplicate products. Read size rows in ascending order and derive availability using positive stock. Six launch records allow literal substring search without a text-search extension. [PostgreSQL 17 index syntax](https://www.postgresql.org/docs/17/sql-createindex.html).

## Authentication tables

| Table | Columns, keys and constraints |
| --- | --- |
| `users` | `id uuid PK`, `phone_e164 text UQ` matching `^\+91[6-9][0-9]{9}$`, `created_at` default now, `last_verified_at`. Set `last_verified_at` on every successful sign-in. |
| `sessions` | `id uuid PK`, `user_id uuid FK` to users with delete cascade, `token_digest bytea UQ` exactly 32 bytes, `created_at` default now, `expires_at` after creation, `revoked_at` nullable. Index `user_id` and `expires_at`. |
| `login_activity` | `id uuid PK` uses the corresponding session ID at creation, `user_id uuid FK` to users with delete cascade, `signed_in_at` default now. Record successful verifications in the session transaction. Retain timestamps for 90 days, independently of session cleanup. |
| `otp_challenges` | `id uuid PK`, `token_digest bytea UQ` exactly 32 bytes, `phone_e164 text` with the same check as users, `provider_sid text` nullable, `state text` in `starting, pending, closed`, `created_at` default now, `expires_at` after creation, `check_count smallint` default 0 bounded to 0–5, `closed_at` nullable, `lease_id uuid` nullable, `lease_until` nullable. Pending requires a provider SID. Closed requires a closed timestamp. Lease ID and expiry are both present or both null. Index `expires_at`. |
| `otp_events` | `id uuid PK`, `event_type text` in `send, check`, `phone_scope bytea`, `ip_scope bytea`, `created_at` default now. Each scope is a 32-byte HMAC-SHA-256 output with its scope type included in the input. Index `(event_type, phone_scope, created_at)`, `(event_type, ip_scope, created_at)` and `created_at`. |

An OTP challenge precedes user creation and has no user FK. A session is usable only if its digest matches, its expiry is in the future, and it has no revocation timestamp. Keep provider IDs and exact numbers server-side. Derive the masked phone at read time.

## Reservation and transaction rules

1. **Start and resend.** In a short transaction, lock the send scopes for phone and IP with transaction-scoped advisory locks acquired in sorted key order. Count events in the rolling windows and check phone cooldown. On grant, lock the relevant challenge row if there is one. Insert a send event, create or update the challenge, and save a unique lease with a 15-second deadline. For `start`, create a new starting row. For resend, require an unexpired pending row with no active lease.
2. **Check.** Lock the check IP scope and challenge row, validate status, expiry, budget and lease, append a check event and increment `check_count`. Save a unique 15-second lease. Count the reserved attempt even if the provider fails. Require a fresh challenge after an unsuccessful fifth check or an interrupted fifth check whose lease has expired.
3. **Finish.** Call the provider after the reservation commits. Re-lock the row on return. Apply results only for the matching, unexpired lease and challenge. Start transitions to pending and publishes the cookie only after saving the SID. Close a preceding challenge tied to the same cookie when saving a successful start. Resend updates the SID and clears the lease. If a start fails, close it. If a resend fails, release its lease and keep the still-valid challenge unless the provider indicates a terminal state.
4. **Verify and consume.** On approval, upsert the user by `phone_e164`, insert the session and close the challenge in the same transaction. A wrong code before the final attempt releases the lease and leaves the challenge pending. A terminal or ambiguous provider result closes it and clears the cookie. If a verify worker disappears, an expired lease may be replaced when budget remains. Only a new explicit provider approval can create a session.
5. **Sign-out and change number.** Sign-out sets `revoked_at` if applicable. Change number closes the existing challenge. Return BUSY for an active challenge lease during change number. Return success for absent or already closed challenges. Clear the corresponding cookie only after the local operation succeeds.

Use the same timestamp source inside reservations. Compute `resendAvailableAt` as the earliest allowed phone resend based on the minimum interval and phone rolling quota. IP-specific limits are returned as HTTP 429 when evaluated on a mutation. Store an event reservation before external I/O so repeated calls cannot escape limits after provider timeouts. [PostgreSQL 17 explicit locking](https://www.postgresql.org/docs/17/explicit-locking.html).

## Data lifecycle

- Run a daily cleanup as an operations job. Delete OTP rate events after 24 hours, closed or expired challenges 24 hours after closure or expiry, and revoked or expired sessions seven days after revocation or expiry. Keep jobs idempotent.
- Retain account basics while the account exists. Support verified deletion requests through the operator contact, with session cascade on user deletion. Document actual app and provider retention on the Privacy page before release.
- Back up and restore production data with access controls. Do not refresh lower environments from production authentication data. Use synthetic profiles for local and CI checks and team-controlled numbers for staging SMS.

See the [Technical Requirements Document](02-technical-requirements.md) for request shapes, cookie attributes, rate thresholds and response mapping.
