# Johnson & Co

A footwear catalog with three collections, side-by-side comparison, and phone-only sign-in. Next.js serves the storefront and API on Node.js 24. PostgreSQL stores catalog and authentication data.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The first request initializes a local embedded PostgreSQL database in `.local/postgres` and imports the six concept products. Use a placeholder Indian mobile number such as `9876543210` and the local test code `123456`. No SMS is sent in local test mode. If the preview uses another port or host, set `APP_ORIGIN` to match it exactly.

To use a PostgreSQL 17 server, configure `DATABASE_URL` and run `npm run db:migrate` followed by `npm run db:seed` for a new database. The CLI reads `.env.local` and `.env`. Stop the preview before running commands against the same embedded database directory. `npm run db:seed` resets the sample product stock and image records. The released WebP files are prepared from `docs/concepts` using `npx tsx scripts/prepare-images.ts`.

## Neon PostgreSQL and sign-in history

1. In your Neon project's **Connect** dialog, select your branch and database. Save the pooled URL as `DATABASE_URL` and the direct URL as `MIGRATION_DATABASE_URL` in `.env.local`. Use the same branch and database for both. Keep both values private. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app)
2. Run `npm run db:setup` to apply migrations and load the six sample shoes only when the catalog is empty. The command uses the direct URL when configured and the runtime URL otherwise. To apply only schema changes, run `npm run db:migrate`. Restart the app after changing the connection settings. If you use separate database roles, grant the runtime role the necessary read, insert, and cleanup permissions on the new `login_activity` table along with the existing catalog and authentication permissions.
3. Sign in and open **Account → Recent sign-ins**. The page shows your latest 10 successful sign-ins from the past 90 days. The migration backfills retained session rows from the same database. Use a Neon development branch when trying the app with its local test OTP. The local preview database is independent of Neon.

To review activity across accounts, run this in the Neon SQL Editor on the app's branch. It displays masked mobile numbers.

```sql
SELECT '+91 •••••• ' || right(u.phone_e164, 4) AS masked_mobile,
       a.signed_in_at AT TIME ZONE 'Asia/Kolkata' AS signed_in_at_ist
FROM login_activity a
JOIN users u ON u.id = a.user_id
WHERE a.signed_in_at >= now() - interval '90 days'
ORDER BY a.signed_in_at DESC, a.id DESC
LIMIT 50;
```

Schedule `npm run db:cleanup` daily to remove expired records.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

The browser checks use Playwright Chromium. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium-based browser, or install Chromium with `npx playwright install chromium`.

## Staging and production

For Vercel, import the GitHub repository and set the Neon pooled URL as the project’s server-side `DATABASE_URL` for Production. Keep the direct migration URL in the release environment where you run `npm run db:setup`. Set `APP_ORIGIN` to the deployed HTTPS origin and configure the production values listed in `.env.example`, including Twilio Verify for SMS sign-in. [Vercel environment variables](https://vercel.com/docs/environment-variables)

Use a Node hosting service, managed PostgreSQL 17, HTTPS, separate migration credentials, and a separate Twilio Verify service for each hosted environment. Configure the values in `.env.example` and set `DEPLOY_ENV` explicitly to `staging` or `production`. At the trusted proxy, overwrite the configured client IP header and block direct application access. Enable India SMS routing and provider abuse controls. Verify actual +91 delivery on a controlled number.

Run database migrations before rollout, load the approved catalog explicitly, and schedule `npm run db:cleanup` daily. Monitor `/api/health` for liveness and use a database query for internal readiness. Confirm a backup can be restored and complete the release and rollback checks in [the implementation plan](docs/06-implementation-plan.md).
