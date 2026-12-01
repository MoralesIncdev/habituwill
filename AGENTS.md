# AnteHabit

AnteHabit is a private-group consistency challenge app. The personal health dashboard on Antemo is a separate project. Do not add wearable analytics, labs, or coaching to this release.

The January 1, 2027 milestone is a tested loop: create, invite, accept rules, start, submit diet and workout evidence, view group proof, enforce the deadline, and finish. Cash stakes are not enabled in this increment.

Legacy repository name: habituwill. Product name: AnteHabit. Primary domain: antehabit.com; antehabit.co is intended to redirect to it. Domain ownership was reported by the user on December 1, 2026. Inspect existing DNS before changing it.

Use Supabase authentication and database authorization. Never expose service credentials, use client clocks to determine eligibility, or substitute browser-local demo state for shared persistence. The /demo route is explicitly fictional and separate from live accounts.

The ah_ database tables avoid modifying the unidentified legacy schema. Inspect and back up a live database before applying migrations. Keep business rules in versioned SQL and test them under authenticated roles.

Run npm run test, npm run typecheck, npm run lint, and npm run build before shipping. Do not claim hosted or multi-device verification from local tests alone.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
