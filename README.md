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

Tests run the actual migrations in PGlite PostgreSQL with test-only Supabase Auth/Storage schema stubs and authenticated roles. They cover shared records, outsider access, joins, required logs, duplicate submissions, missed days, late posting, completion, redirects, timezone boundaries, and photo ownership/access. Hosted staging verification additionally covered independent password sessions, the group loop, a browser-submitted update observed by another account, and private Storage access. Real email confirmation and recovery are verified below. Phone photo handling and multi-device operation still require the acceptance test in [docs/LAUNCH.md](docs/LAUNCH.md).

## Deployment

Build with `npm run build` and run with `npm start` on a Next.js-compatible host. Configure environment variables at build and runtime. Do not cache authenticated responses in a CDN. Verify staging before making accounts public.

The intended canonical domain is `antehabit.com`; `antehabit.co` should permanently redirect to it once deployment and TLS are verified. Both domains were reported purchased by the founder on November 30, 2026. Only the dedicated email sender DNS has changed; website routing remains pending. Use the selected host's actual DNS instructions after connecting the deployment; do not guess addresses.

## Current staging

- App: https://antehabit-staging.vercel.app (publicly reachable for approved tester onboarding; AnteHabit account and group authorization remain enforced).
- Vercel project: `greatadco-3037s-projects/antehabit-staging`; tracked branch: `feat/antehabit-launch-foundation`.
- Supabase: `antehabit-staging`, ref `ikrbbeobriiunqcsubqy`, `us-east-1`, in the founder-selected organization. Provider quote was $0/month at creation.
- Auth Site URL is the staging app origin. Allowed callbacks are `/auth/confirm` and `/auth/confirm?next=**` on that origin. Confirmation remains enabled. Custom Resend SMTP sends as `AnteHabit <no-reply@auth.antehabit.com>`.
- Two versioned migrations are recorded in the hosted database. Local filenames match the returned migration versions to keep future deployment history consistent.
- Verification used three synthetic, preconfirmed accounts. Two joined a five-day synthetic challenge; the third was denied access. Credentials are kept outside the repository. Do not use these accounts for personal records.

The hosted test verifies existing-account password sign-in, challenge writes/reads, server actions, and Storage policies. Real signup and recovery emails reached the founder's Gmail aliases with SPF, DKIM, and DMARC passing. The confirmation link completed signup, created the profile, and returned to the requested private challenge without granting membership. The founder completed password reset and fresh sign-in; the session survived reload, the used reset token was rejected, and direct reset-form access required a fresh grant. Database checks showed only the new sign-in session remained. Staging is ready for a small supervised tester rehearsal using sample records; public launch remains gated by the launch checklist.

## Confirmation and password recovery

Signup and resend requests preserve the internal challenge destination. Configure Supabase's confirmation and recovery email bodies from `supabase/templates/confirmation.html` and `supabase/templates/recovery.html`. Their links carry the token hash to `/auth/confirm`; the page waits for a deliberate POST before verifying it, so a scanner's GET does not consume the token. The templates support opening the email on another device without relying on the original browser's PKCE verifier. Legacy signup code links remain supported through the confirmation button.

`/forgot-password` requests a recovery email. A verified recovery token creates a server-signed, HttpOnly recovery grant bound to the Supabase user and session, valid for 15 minutes. `/reset-password` requires that grant before accepting a 12–128 character password and matching confirmation. The server validates the real Auth user and session on submission. After saving, it revokes sessions and sends the tester back to sign in, preserving the challenge destination. Missing, expired, reused, or malformed links offer a fresh-email path. Email requests use generic account-safe status messages.

Set a separate server-only `AUTH_FLOW_SECRET` (at least 32 characters) for each deployment environment. Never prefix it with `NEXT_PUBLIC_`. Staging Production and Preview signing keys are configured separately; local development uses its own ignored key.

Provider setup status (December 1): Resend's direct Free account under the founder-selected email owns verified `auth.antehabit.com`, `us-east-1`. Marketplace terms were accepted, but its free resource plan was disabled; no paid plan was purchased. A dedicated send-only key restricted to this domain is stored in Supabase's encrypted SMTP configuration (`smtp.resend.com:465`, username `resend`). Click/open tracking is off. Namecheap now contains the returned DKIM TXT, `rsend.auth` and `send.auth` CNAMEs, and recommended DMARC record; existing root website and mail records were retained. Both versioned HTML templates are saved; signup subject is `Confirm your AnteHabit account`, recovery subject is `Reset your AnteHabit password`. Supabase cached an earlier signup template for approximately ten minutes; the later received email was verified to contain exactly one branded link and no legacy verification URL. Signup confirmation, resend delivery, recovery delivery, and the recovery grant/form have been exercised. Password save/new-password login, expired-session rejection, reused-link rejection, and revocation of earlier sessions are verified. With explicit founder approval, the dedicated staging project’s Vercel account gate is disabled. Cookie-free checks reach signup, recovery and the private agreement while dashboard/challenge routes require app login and the deadline endpoint requires its secret. Non-launch origins emit noindex metadata. No outside tester invitations have been sent.

## Tester rehearsal

A private December 3–7, 2026 rehearsal in America/Chicago is prepared under the founder-controlled, email-verified test account. It remains in the inviting state with one host; invite participants before locking rules, and start only after everyone has accepted. At least two members are required. The private invitation is delivered to the founder outside this public repository. Start with 5–8 testers using sample logs and non-sensitive photos. Reminders, account deletion/retention, real-phone checks, and the full launch checklist remain pending.

## Staging monitoring

Checkly checks the sign-in page and uncached Supabase Auth/database health every two minutes, with failure and recovery email alerts to the founder. Rollbar captures browser/React and server request errors with strict data scrubbing and no replay. Controlled downtime/recovery notifications and a sanitized SDK error alert reached the requested inbox. See [the monitoring evidence and operator procedure](docs/LAUNCH.md#staging-monitoring--december-1) for scope, limits, and the remaining launch gates. Optional token names are documented in `.env.example`; the server token must stay server-only.
