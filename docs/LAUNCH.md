# January 1, 2027 launch

Status as of December 1: dedicated Vercel and Supabase staging projects are connected at https://antehabit-staging.vercel.app. Two schema migrations are applied. Independent synthetic accounts passed the shared challenge and private-photo checks; a browser submission survived reload and was visible to another account. The `auth.antehabit.com` sender DNS is verified; real signup/recovery, password save and fresh sign-in are verified. Public tester access is explicitly approved and enabled on staging. Website-domain routing and a real-participant rehearsal remain pending.

## Product contract

AnteHabit is a private social accountability challenge. Friends agree on the same daily requirements and cutoff, leave proof, and notice who follows through. The initial challenge requires daily diet and workout logs. A workout can be a walk or recovery activity; the product records the commitment and evidence rather than judging athletic performance. Participants can read their group's evidence. Missing a closed day ends eligibility. Start with a small, founder-led January cohort.

Keep the personal health dashboard separate. Do not add wearable analytics, labs, individual coaching, a public social feed, or cash collection to this release. Payments and the original money-at-stake idea require a separate decision and implementation.

Confirmed name: AnteHabit. Planned primary: antehabit.com. Planned redirect: antehabit.co. Historical repository and prototype labels are not product names.

## Delivery sequence

| Date      | Exit condition                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dec 1–7   | Select and connect staging Supabase and hosting; apply reviewed additive migrations; run two-browser auth, invitation, and proof flow.                                                                              |
| Dec 8–14  | Complete reminders, recovery and account deletion; publish reviewed privacy/rules/support content; test photo handling on actual phones and timezone boundaries. Decide retention, moderation, and outage handling. |
| Dec 15–18 | Complete finish/recap experience; configure deadline schedule and monitoring; rehearse backup and recovery; recruit 5–8 consenting testers.                                                                         |
| Dec 19–23 | Run a five-day rehearsal with actual participants. Observe invitation acceptance, first proof, daily returns, missed-day correctness, and support problems.                                                         |
| Dec 24–27 | Fix rehearsal failures and verify again. Freeze the January challenge's rules and support procedure. Make the release decision from evidence.                                                                       |
| Dec 28–31 | Connect and verify domains/TLS/redirects, onboard the first cohort, confirm dates/timezone, test reminders, and publish the support contact.                                                                        |
| Jan 1     | Start the first cohort, monitor sign-in/proof failures, and provide founder support.                                                                                                                                |

Dates are targets, not claims of completion. If the group loop or privacy controls fail rehearsal, limit enrollment or delay the cohort rather than claim readiness.

## Staging acceptance test

Use a test project and synthetic records. Record the deployment URL, commit, migration versions, test date, and results. Use two independent browser sessions plus an outsider session.

- [x] Signup, actual email confirmation, sign in/out, session refresh, and invite destination after authentication work. Password reset and expired-link recovery are usable.
- [ ] Host creates a future-dated challenge with explicit timezone and dates. An invite holder can see the agreement without seeing participants or proof.
- [ ] Participant accepts the agreement and joins once. A non-host cannot start; one-member groups cannot start. Host starts with at least two. Late joins and rule edits are rejected.
- [ ] Each participant submits required logs; both sessions see the same records. Repeated submission updates only today's record. Refresh/sign-in on another device preserves state.
- [ ] Optional photo upload works on actual iOS and Android devices. Outsiders and other groups cannot read or sign its path. A participant cannot overwrite or remove submitted evidence. Unsupported formats and failed uploads produce useful recovery.
- [ ] Empty logs, missing required reflection, old dates, future dates, forged member identity, and arbitrary photo paths are rejected by the database.
- [ ] Open day stays due. A missed closed day eliminates exactly once. Test the group's midnight, different participant device timezones, daylight-saving boundaries, and the last day. Remaining participants finish together.
- [ ] Unauthenticated deadline endpoint returns 401. Authorized scheduled processing runs in the hosted project and produces no duplicate events. Failures are visible to the operator.
- [ ] Outsiders cannot read profile, member, check-in, event, or photo data through direct database/Storage requests. Group members can read only their own groups.
- [ ] Mobile keyboard, required field errors, focus, readable contrast, screen-reader labels, slow/offline submissions, and repeat taps are usable.
- [ ] Account deletion, data retention, support, moderation, and outage handling are implemented and rehearsed before collecting real participant data.
- [ ] Backups, restore procedure, and deploy rollback are verified. Domain redirects, TLS, metadata, confirmation links, and production mail delivery work.

## Current implementation

Implemented: branded landing page; explicit isolated sample; Supabase auth callback/session plumbing; private challenge creation; agreement acceptance/invitations; host start; shared daily proof; optional private photos; group feed/roster; timezone-based elimination and completion; audit events; protected deadline endpoint; additive schema and authorization tests.

Not yet implemented or verified: automated reminders; a shareable finish recap; account deletion and retention jobs; reporting/moderation; outage/grace/appeal policy and tooling; backup and restore rehearsal; real-device tests; rehearsal; public launch and website-domain routing. The default no-cash increment is not a final decision about future paid stakes.

## Rehearsal signals

Count invitations accepted, participants who post their first proof, returning participants each day, submission failures, unexplained eliminations, and support requests. Ask testers whether the group made them more likely to show up. With 5–8 people, use individual outcomes and explanations, not impressive-looking percentages. Require zero unresolved access leaks, duplicate eliminations, or lost accepted submissions before opening the January cohort.

## December 1 staging evidence

The dedicated staging deployment uses the challenge branch and separate Supabase project `ikrbbeobriiunqcsubqy`. Public app configuration is scoped to the staging Vercel project; no service-role key was placed in the browser or app configuration.

Passed with synthetic preconfirmed fixtures: three independent password sessions; profile creation; host challenge creation; required agreement acceptance; participant join; host-only start; two daily submissions; shared record visibility; update uniqueness; outsider read/RPC denial; browser login and server-action update; persistence after reload; independent participant observation of the browser update; private photo upload; group access only after the photo is linked to proof; outsider photo denial; and retention of submitted photo objects. The deployment's error/fatal runtime log scan returned no matching entries during this check.

Supabase's advisors completed security, performance, and health checks with no critical findings. They flag the deliberate privileged RPC endpoints, the anonymous invitation preview, one profile-policy initialization optimization, and three missing foreign-key indexes. The RPCs are the intentional scoped write API, with explicit authorization and execute grants; invitation preview exposes agreement details only. Keep these exceptions under review and address the performance items before growing beyond the small cohort. Do not call this an entirely clean advisor report.

The auth Site URL and callback allowlist are configured for the staging origin. Real signup delivery and confirmation are exercised below. Mobile camera/upload behavior, scheduled deadline operation, finish recap, account deletion, retention, moderation, and outage handling remain release gates.

## Email onboarding increment

Implemented and locally validated: a deliberate confirmation step before consuming an email token, cross-device token-hash confirmation, resend confirmation, forgot-password requests, a reset form requiring a signed user/session-bound recovery grant, expiry/tamper checks, and return to the original invitation after fresh sign-in. Dedicated recovery signing keys are configured in the staging hosting project. Twelve automated tests, lint, build and type checking pass.

Resend's direct Free account now owns verified `auth.antehabit.com`. The user accepted Marketplace terms, but Marketplace resource creation rejected its disabled free plan; no paid plan was purchased. Namecheap contains the actual returned DKIM TXT and two sending CNAME records plus recommended DMARC. A domain-restricted send-only key is stored only in Supabase's encrypted SMTP configuration. Sender: `AnteHabit <no-reply@auth.antehabit.com>`; link/open tracking remains off. Both versioned email templates are active, with signup subject `Confirm your AnteHabit account` and recovery subject `Reset your AnteHabit password`.

Received signup, resend, and recovery messages in founder-owned Gmail aliases; SPF, DKIM, and DMARC passed. Fixed a duplicate body left by the dashboard editor, verified the saved source against the versioned template, and waited through Supabase's approximately ten-minute template cache before verifying a received signup email with exactly one branded action link. Confirmation GET/reload left the token usable; deliberate POST confirmed the account, created its profile, and preserved the challenge destination. The new account correctly could not read the private challenge. Recovery GET/reload and deliberate POST reached the protected new-password form.

The founder entered and saved a new password and signed in. Browser verification showed the authenticated dashboard survived reload. Replaying the consumed recovery token offered a fresh-email path, and direct reset-form access required a fresh recovery grant. The database showed a single active session created at the new password sign-in; earlier sessions were revoked. A naturally expired grant was also rejected and recovered with a newly delivered email. The reset error now includes a direct fresh-email link preserving the challenge destination. The original ephemeral test password was not retained, so old-password rejection was not directly exercised.

The founder explicitly approved removing Vercel Authentication from the dedicated staging project, including its existing and future deployments. Cookie-free requests reach signup, forgot-password, and the private invitation agreement without a Vercel redirect; dashboard/challenge routes still redirect to AnteHabit login, and unauthenticated deadline processing returns 401. Non-launch origins emit noindex metadata. No tester invitation emails have been sent.

## Prepared tester rehearsal

A private December 3–7, 2026 challenge in America/Chicago is in the inviting state under the founder-controlled email-test account. One host has accepted; a minimum of two members is required to start. The founder receives the invitation outside the repository and can share it with 5–8 consenting testers. Have everyone join and accept before locking rules. Use sample logs and non-sensitive photos while testing. Observe actual phone behavior and collect failures before expanding enrollment. Reminders, account deletion/retention, moderation, backup/restore, scheduling, and production-domain launch remain separate release gates.

## Staging monitoring — December 1

Checkly actively monitors `/login` and `/api/health` every two minutes, round-robin from N. Virginia and N. California. TLS verification stays enabled and redirects are rejected. Both monitors require status 200 and send failures and recoveries to `morales.estate@gmail.com`; one retry follows a 60-second delay, with no reminder spam. These are URL monitors compatible with Hobby limits. The temporary Team trial automatically downgrades December 15; no paid upgrade was purchased.

The health route performs parallel, uncached, five-second probes of Supabase Auth and the existing read-only invitation-preview RPC with an invalid-length code. The latter must return null, exposing no challenge data. The route returns 503 if either dependency fails and 200 only if both pass. It needs only the publishable key, never service-role access. It does not test SMTP delivery, photo uploads, scheduled deadlines, or the complete signed-in challenge journey.

Rollbar Free (5,000 error events/month) is connected only to the dedicated staging project's production deployment environment. Browser errors, unhandled rejections, React error boundaries, and Next.js server request errors are wired to the SDK. The server token remains server-only; the client uses the provider's public client token. No replay or automatic telemetry is enabled. A strict allowlist removes raw messages, request/response data, cookies, personal details, and source context. It retains a generic error title and static filename/line information. A final queue scrub also removes SDK-added raw-error diagnostics and configuration. Server reporting waits briefly for delivery without throwing a reporting failure into the application. Missing tokens disable reporting in other deployments.

Verified: controlled Checkly status assertion failure (expected 599 while the app remained available), real failure email received 22:18:36 UTC, restored status-200 assertion, and real recovery email received 22:20:35 UTC. Both messages passed SPF, DKIM, and DMARC. A controlled local execution of the same configured server SDK reached Rollbar and produced an error alert in the requested inbox at 22:24:20 UTC; its email authentication also passed. The test item was resolved. This proves provider ingestion and error email delivery; an intentional browser crash or server exception on the hosted app was not injected. Do not claim those hosted error paths were independently fault-injected.

Fifteen automated tests pass, including a real SDK transport against a local HTTP receiver that verifies no private markers or SDK diagnostics leave the process. Lint, type checking, and a Webpack production build pass locally. Local Turbopack was blocked by subprocess/port restrictions; Vercel's default production build succeeded. Hosted health returns `{status: "ok", auth: true, database: true}` with no-store headers, sign-in returns 200, private dashboard redirects to app login, and deadline processing rejects unauthenticated requests.

Operator procedure: use the Checkly monitor result to distinguish app availability from backend health. Review Rollbar for new or reactivated errors. Investigate before changing challenge eligibility. After a fix, verify the affected user action and monitor recovery, then resolve the Rollbar item. A manual Rollbar resolution is not proof that a user journey recovered. Re-run a controlled failure/recovery drill after changing alert recipients or channels. Keep private invitation links and credentials out of logs, reports, and shared memory.
