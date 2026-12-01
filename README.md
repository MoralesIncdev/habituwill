# AnteHabit

Private consistency challenges built around showing up together. Create a group, accept one agreement, post daily diet and workout logs, and see each other's proof. The product name is AnteHabit; `habituwill` is the legacy repository name. The personal health dashboard on Antemo is a separate project.

Target: a founder-led January 1, 2027 cohort. This branch is the first implementation increment, not a production launch. Cash stakes, payments, automated reminders, moderation, account deletion, and outage appeals are not implemented.

## Run the sample

Use Node 22 or newer and npm. No credentials are required for the explicitly fictional `/demo` route.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The landing page leads to `/demo` when Supabase is unconfigured. The sample is saved only in this browser; it never creates shared accounts or uploads proof. `/preview` explains that live accounts are closed until configuration is available.

## Connect a Supabase staging project

1. Inspect the selected project's schema, authentication configuration, and storage policies; back up any existing data. The dedicated `antehabit-staging` project has these migrations applied; inspect migration history before applying to another project. Do not run a blind reset against the unidentified legacy database.
2. Apply `supabase/migrations/20261201172517_antehabit_challenge_core.sql`, followed by `20261201172530_antehabit_private_photos.sql`, once each using the project's migration workflow. They add `ah_` tables and a private `antehabit-proof` bucket, preserving legacy application tables. They expect the standard Supabase `auth` and `storage` schemas and roles.
3. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted. Public keys are safe to expose only with the included authorization policies. Never use the service-role key as a public key.
4. Configure Supabase Auth's Site URL and permitted redirect URLs for staging and `http://localhost:3000/auth/confirm`. The signup confirmation flow uses Supabase's PKCE code exchange at `/auth/confirm`; verify the project's confirmation template and delivery with real mailboxes. An invite's internal destination is preserved after authentication. Use separate browser sessions for the acceptance test.
5. Restart the server after changing environment variables. Create a host and participant, create a future-dated challenge, copy the private invitation, join and accept the rules, then start as host. Live writes go through authenticated database functions; browser-local state is only used by `/demo`.

Do not put actual participant diet logs, photos, credentials, or database exports in Git, issue reports, or public preview artifacts.

## Rules and authorization

- A group has 2–20 members when started. Invitations close at start. Dates, timezone, requirements, and membership are then fixed. Challenges span at most 90 days.
- Diet and workout text are required every day. Reflection can be required when creating a challenge. Photos are optional context; the application does not automatically verify that a participant's claims are true.
- The database clock and the group's named timezone determine the current day. The first closed day without required proof ends eligibility. The open day is never treated as missed. There is no backfill or grace period in this increment.
- Today's proof can be updated before midnight. A unique database key prevents duplicate daily records. A former participant can continue reading the group after elimination.
- A challenge ends after its final local day. All remaining eligible participants finish together; there is no payment or winner payout logic.
- Row-level security restricts group records to members. Anonymous invite previews expose agreement details only. Mutation RPCs check the authenticated user. Private photos use short-lived signed URLs, and submitted objects cannot be deleted by participants. Browser uploads re-encode images before upload and limit their size to 5 MiB.

`lib/domain.ts` supplies UI calculations. Versioned SQL is authoritative for eligibility and access. `lib/actions.ts` validates server-action inputs. `proxy.ts` refreshes authentication cookies; server pages and database authorization enforce access independently.

## Optional deadline processing

Reading a live challenge and submitting proof reconcile closed days atomically. For proactive processing, configure server-only `SUPABASE_SERVICE_ROLE_KEY` and a strong `CRON_SECRET`, then have the deployment scheduler call `GET /api/deadlines` with `Authorization: Bearer <CRON_SECRET>`. Only the service role can invoke `ah_process_deadlines`. Requests without a valid secret return 401. No schedule is installed by this repository. This endpoint sends no reminders or emails.

## Validate

```sh
npm run test
npm run typecheck
npm run lint
npm run build
npm audit
```

Tests run the actual migrations in PGlite PostgreSQL with test-only Supabase Auth/Storage schema stubs and authenticated roles. They cover shared records, outsider access, joins, required logs, duplicate submissions, missed days, late posting, completion, redirects, timezone boundaries, and photo ownership/access. Hosted staging verification additionally covered independent password sessions, the group loop, a browser-submitted update observed by another account, and private Storage access. Real email confirmation, phone photo handling, and multi-device operation still require the acceptance test in [docs/LAUNCH.md](docs/LAUNCH.md).

## Deployment

Build with `npm run build` and run with `npm start` on a Next.js-compatible host. Configure environment variables at build and runtime. Do not cache authenticated responses in a CDN. Verify staging before making accounts public.

The intended canonical domain is `antehabit.com`; `antehabit.co` should permanently redirect to it once deployment and TLS are verified. Both domains were reported purchased by the founder on November 30, 2026. No DNS records or domain settings have been changed. Use the selected host's actual DNS instructions after connecting the deployment; do not guess addresses.

## Current staging

- App: https://antehabit-staging.vercel.app (Vercel authentication protection is preserved).
- Vercel project: `greatadco-3037s-projects/antehabit-staging`; tracked branch: `feat/antehabit-launch-foundation`.
- Supabase: `antehabit-staging`, ref `ikrbbeobriiunqcsubqy`, `us-east-1`, in the founder-selected organization. Provider quote was $0/month at creation.
- Auth Site URL is the staging app origin. Allowed callbacks are `/auth/confirm` and `/auth/confirm?next=**` on that origin. Confirmation remains enabled; no custom mail service has been configured.
- Two versioned migrations are recorded in the hosted database. Local filenames match the returned migration versions to keep future deployment history consistent.
- Verification used three synthetic, preconfirmed accounts. Two joined a five-day synthetic challenge; the third was denied access. Credentials are kept outside the repository. Do not use these accounts for personal records.

The hosted test verifies existing-account password sign-in, challenge writes/reads, server actions, and Storage policies. It does not verify signup mail delivery or clicking a real confirmation email. Staging is suitable for the synthetic challenge rehearsal; broader enrollment remains gated by the launch checklist.

## Confirmation and password recovery

Signup and resend requests preserve the internal challenge destination. Configure Supabase's confirmation and recovery email bodies from `supabase/templates/confirmation.html` and `supabase/templates/recovery.html`. Their links carry the token hash to `/auth/confirm`; the page waits for a deliberate POST before verifying it, so a scanner's GET does not consume the token. The templates support opening the email on another device without relying on the original browser's PKCE verifier. Legacy signup code links remain supported through the confirmation button.

`/forgot-password` requests a recovery email. A verified recovery token creates a server-signed, HttpOnly recovery grant bound to the Supabase user and session, valid for 15 minutes. `/reset-password` requires that grant before accepting a 12–128 character password and matching confirmation. The server validates the real Auth user and session on submission. After saving, it revokes sessions and sends the tester back to sign in, preserving the challenge destination. Missing, expired, reused, or malformed links offer a fresh-email path. Email requests use generic account-safe status messages.

Set a separate server-only `AUTH_FLOW_SECRET` (at least 32 characters) for each deployment environment. Never prefix it with `NEXT_PUBLIC_`. Staging Production and Preview signing keys are configured separately; local development uses its own ignored key.

Provider setup status: the founder selected Resend. The requested Vercel Marketplace resource is `antehabit-auth-staging`, free plan, `auth.antehabit.com`, `us-east-1`. Installation is waiting on the user's marketplace terms acceptance. No SMTP credential, verified sender domain, or external email-delivery proof exists yet. After acceptance, complete the same installation, verify its returned DNS records, configure Supabase SMTP with the provider's current settings and a dedicated sender, disable click tracking, and run signup/confirmation/resend/recovery tests against real mailboxes. Keep email confirmation enabled. Do not describe tester email access as ready until those checks pass.
