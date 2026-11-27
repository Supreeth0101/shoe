# Johnson & Co Implementation Plan

Deliver the storefront in six milestones, starting with a working catalog backed by PostgreSQL and ending with live SMS verification and a tested release. Each milestone has a finish condition that can be verified without waiting for the next one.

## Build order and exit criteria

| Milestone | Depends on | Work | Exit criteria |
| --- | --- | --- | --- |
| 1. Foundation | Specifications | Initialize Next.js App Router with TypeScript, Node.js 24, npm and CSS Modules. Add validated server configuration, a local PostgreSQL 17 service, a connection pool, app shell, CI and liveness route. | A new checkout installs from the lockfile, starts with documented local settings, and passes build, typecheck, lint and liveness checks. Secrets remain outside the repository. |
| 2. Catalog data and assets | 1 | Create the catalog migration and seed command. Prepare each overview and two detail crops from the six supplied originals. Seed categories, products, prices, sizes, descriptions and image metadata. Implement catalog JSON endpoints and shared queries. | A clean database migrates and seeds twice with stable IDs and six published products. Every image reference resolves and matches its dimensions. Stock, prices, ordering, pagination and unpublished rows behave as specified. |
| 3. Storefront and comparison | 2 | Build home, collection, detail and compare routes. Implement category navigation, filtering, gallery, size selection, comparison tray, share links, errors and responsive details. | Anonymous visitors can browse, inspect and compare across all three categories. The copied link reproduces order in a fresh session. Mobile, keyboard and unavailable-product states pass. |
| 4. Phone sign-in and account | 1 for server work, 3 for integration | Create auth migrations and session services. Implement reservation limits, challenge transitions, fake and Twilio adapters, account page, sign-in across routes, sign-out, cleanup and privacy page. Provision staging Verify early while building the fake path. | Automated checks cover verification, reuse, limits, concurrency, failure recovery and session revocation. A real +91 phone successfully receives and verifies an OTP in staging. |
| 5. Integrated QA | 3 and 4 | Run all automated checks and manual responsive, accessibility and real-number checks. Test privacy copy, secret isolation, backup restoration, and app behavior when provider or data access fails. Fix acceptance failures. | All release checks below pass. The build has no fake authentication configured for hosted environments. |
| 6. Launch and handoff | 5 | Provision production application, PostgreSQL, DNS, HTTPS, backups, logging and cleanup schedule. Apply migrations, load approved catalog content, deploy, smoke test and record rollback steps. | Public routes and production sign-in work. Operators can execute rollback and restore using documented commands and a recorded backup. |

## Local development contract

- Provide `.env.example` with the keys in the technical requirements and placeholder values. Keep local HTTP credentials scoped to a disposable local database.
- Provide `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm run db:migrate`, `npm run db:seed`, `npm run db:cleanup`, `npm test` and `npm run test:e2e`. Use Vitest for logic and database integration checks and Playwright for browser flows.
- Run CI against an isolated PostgreSQL 17 database. Use the fake OTP adapter with an opt-in, documented test code and test-only delivery behavior. Keep the fake adapter limited to local and CI mode and require environment validation before startup.
- Document the commands for starting the database, applying migrations, seeding fixtures, running the app, and executing the release checks. Run production migrations in a release job using the migration role. Keep production fixture loading an explicit operation.

## Acceptance and regression checks

| Area | Checks | Method |
| --- | --- | --- |
| Seed data | Run migrations and seed twice. Assert six identities and eighteen images. Check all prices and sizes against the PRD. Test an unpublished product and a sold-out published product. | Database integration |
| Catalog | Verify category isolation, direct deep links, case-insensitive literal search, in-stock size filtering, empty pages, stable Featured and price sorts, valid paise formatting, and 404 for unpublished products. | API integration and browser |
| Comparison | Verify cross-category selection; repeated toggle, maximum of three, removal, clear all, refresh, Back, shared URL precedence, malformed and missing slugs, unavailable storage, and copy fallback. Confirm matching prices and aligned rows. | Browser |
| Sign-in | Validate number normalization and leading-zero codes. Check wrong, expired and reused codes; change number; resend timing; count and phone/IP limits; refresh recovery and valid return paths. Verify external redirects fail validation. | API integration and browser |
| Auth state | Confirm concurrent verify yields at most one successful session per challenge and one user per number. Check provider timeout and terminal response handling, log redaction, cookie attributes, expired sessions, sign-out, and absence of a fake auth path in hosted mode. | Database and API integration |
| Real SMS | On a team-controlled +91 number, verify initial delivery, resend, successful sign-in, refresh, and sign-out. Confirm provider account and route before accepting launch. | Staging smoke test |
| Responsive and accessible UI | Check 320, 390, 768, 1,024 and 1,440 CSS px, keyboard order and mobile menu, zoom, labeled table scrolling, visible focus, useful image alt text, logical OTP errors and no tray overlap. | Browser plus manual keyboard and screen reader |
| Operational readiness | Confirm production settings and secrets, restore a backup to isolation, run cleanup on aged fixtures, test monitoring, exercise recoverable 503 UI, and measure mobile LCP and CLS against the technical targets. | Staging and deployment checks |

## Launch responsibilities and rollback

The operator supplies the production domain and HTTPS setup, managed PostgreSQL access, staging and production Verify services, and an email that can receive privacy requests. Confirm +91 SMS delivery on the selected provider account and routing configuration before production release. Approve whether the storefront remains a labeled concept or displays verified product information. Keep the sample-pricing footer until the catalog has been approved for real use.

Prefer backward-compatible schema migrations. Capture a backup or restore point before changing production data. On launch, check homepage, each category, one product, a shared comparison, real sign-in, sign-out and liveness. Monitor application error rates, SMS outcomes and rate limits, catalog errors, and database connections. If an application release fails, redeploy the preceding compatible build. Use the tested restore procedure if a migration damages data, accounting for writes made after the restore point.

## Handoff for a coding agent

Open all six documents before implementation. The [Product Requirements Document](01-product-requirements.md) sets scope, launch data, and acceptance criteria. The [Technical Requirements Document](02-technical-requirements.md) and [Backend Schema Document](05-backend-schema.md) define contracts and persistence. The [App Flow Document](03-app-flow.md) and [UI/UX Design Brief](04-ui-ux-design-brief.md) define navigation, interaction, copy, and visuals. Use the six original PNGs linked from the design brief as inputs to Milestone 2.

When starting the build, implement Milestone 1 and verify its exit criteria before proceeding. Record resolved dependency versions and any environment-specific choices in the project README. Keep the remaining milestones in order where one produces a dependency for another. Treat cart, checkout, and other deferred features as future scope.
