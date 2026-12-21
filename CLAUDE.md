# PlaceU: notes for Claude Code

Read `PROJECT_SPEC.md` (source of truth) and `AGENTS.md` (Next.js 16 has breaking changes; docs are in `node_modules/next/dist/docs/`).

## Commands
- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`

## Conventions & decisions
- Next.js 16: `middleware` is now `proxy.ts` (optimistic cookie check only; real auth happens in `app/(app)/layout.tsx` and in `withAuth` for APIs). `cacheComponents` is **off**, so pages are dynamic by default.
- Route handlers use `withAuth()` from `lib/api.ts`: session check, DB connect, optional rate limit, and `{ data } | { error: { code, message } }` responses. Business logic lives in `lib/services/*`.
- All input is validated with Zod schemas in `lib/validators/*`, which client forms share.
- Auth: Auth.js v5 with JWT sessions. Email/password (Credentials, scrypt hashes in `lib/password.ts`) is always on; Google/GitHub are enabled only when their env vars exist. Users are upserted by email in the `jwt` callback (no DB adapter).
- Onboarding lives in the `(onboarding)` route group (not `(app)`) so the app layout can redirect un-onboarded users without a loop.
- Dates: roadmap days are stored as UTC-midnight Dates of their **IST** calendar date (`lib/utils/dates.ts`). Always compare with `keyFromDay`.
- AI: `lib/ai/client.ts` → `generateJSON(schema, system, prompt)` validates with Zod, retries once and returns `null` on failure; every caller has a rule-based fallback. Prompts live in `lib/ai/prompts/*`. The model comes from `ANTHROPIC_MODEL` and is never hardcoded.
- The AI never produces URLs. Resources come from `lib/seed/resources.ts` (auto-seeded via `ensureSeeded()`) and the YouTube Data API.
- Resume enhancer rejects AI output containing numbers that aren't in the original bullet or the user's facts.
- Adaptive rescheduling: `repackRoadmap()` in `lib/services/roadmap.ts`. It runs lazily on dashboard/roadmap load and nightly via Inngest.
- The UI uses shadcn-style components written by hand in `components/ui` (Radix primitives). Icons come from lucide-react (v1 has no brand icons; see `components/shared/brand-icons.tsx`).
