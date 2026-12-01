# January 1, 2027 launch

Status as of December 1: first working increment on a development branch. No hosted database migration, public deployment, DNS change, or real-participant acceptance test has occurred.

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

- [ ] Signup, actual email confirmation, sign in/out, session refresh, and invite destination after authentication work. Password reset and expired-link recovery are usable.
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

Not yet implemented or verified: a connected hosted project; real email delivery and password reset; automated reminders; a shareable finish recap; account deletion and retention jobs; reporting/moderation; outage/grace/appeal policy and tooling; operational monitoring/backups; hosted service integration tests; rehearsal; production deployment and domain routing. The default no-cash increment is not a final decision about future paid stakes.

## Rehearsal signals

Count invitations accepted, participants who post their first proof, returning participants each day, submission failures, unexplained eliminations, and support requests. Ask testers whether the group made them more likely to show up. With 5–8 people, use individual outcomes and explanations, not impressive-looking percentages. Require zero unresolved access leaks, duplicate eliminations, or lost accepted submissions before opening the January cohort.
