# PlaceU

Placement preparation for college students. PlaceU diagnoses your skills, builds a personalised week-by-week roadmap up to your placement date, attaches real resources to every task, **verifies** progress (quizzes, LeetCode, GitHub, reviewed submissions), adapts when you fall behind, and helps with resumes, mock interviews, applications and campus interview experiences.

Built with Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · shadcn-style UI · MongoDB/Mongoose · Auth.js v5 · Zod · React Hook Form · TanStack Query · Recharts · @react-pdf/renderer · Anthropic SDK · Inngest · Upstash · Resend.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill MONGODB_URI and AUTH_SECRET (npx auth secret)
npm run dev                  # http://localhost:3000
```

1. **MongoDB Atlas:** add your current IP in *Atlas → Network Access*. If the connection suddenly fails with a TLS/"IP whitelist" error, your IP changed (VPNs like Cloudflare WARP change it too).
2. Open the app → **Get started** → create an account with email + password (Google/GitHub buttons appear automatically once their OAuth keys are set).
3. Complete onboarding (profile → goals → schedule → coding profiles → 15-question adaptive skill test). Your roadmap is generated immediately.

The curated resource library and quiz bank are **seeded automatically** on first use; there's no seed command.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run format` | Prettier |

## What works without optional keys

| Feature | Without key | With key |
|---|---|---|
| Roadmap planning | Rule-based planner (weak topics first, fits your hours) | Claude plans modules, week themes & goals (`ANTHROPIC_*`) |
| Bullet enhancer | Rule-based rewrite + asks for metrics | Claude rewrite, still never invents numbers (outputs with unseen numbers are rejected) |
| ATS checker | Keyword match + structure checks | + Claude section-level suggestions |
| Mock interviews | Curated question bank + heuristic feedback | Claude interviewer + detailed feedback |
| Manual-review tasks | Heuristic (link + write-up) | Claude reviews the submission |
| Videos | "Find on YouTube" search link | Real videos via YouTube Data API |
| Rate limit / cache | In-memory | Upstash Redis |
| Emails | In-app notifications only | Resend emails |
| Scheduled jobs | Overdue rescheduling runs when you open the dashboard/roadmap | Inngest crons (nightly sync, weekly review, deadline reminders) |

## Scheduled jobs (Inngest)

Functions live in `inngest/functions.ts` and are served at `/api/inngest`:

- **nightly-sync** (02:00 IST): sync LeetCode/GitHub stats, auto-verify in-progress LeetCode tasks, reschedule overdue work.
- **weekly-review** (Sunday 18:00 IST): AI weekly review notification and email.
- **deadline-reminders** (09:00 IST): reminders for application deadlines in the next 3 days.

Locally: `npx inngest-cli@latest dev -u http://localhost:3000/api/inngest`.

## Admin / moderation

Posts with 3+ reports are hidden until reviewed. To make someone an admin (they must sign in again afterwards):

```js
// mongosh
use placeu
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Admins see **Moderation** in the account menu (`/community/moderation`).

## Deployment

- **Vercel:** import the repo, add the env vars, and set `NEXT_PUBLIC_APP_URL`. In Atlas, allow Vercel's IPs (or `0.0.0.0/0` with a strong DB password).
- Add OAuth callback URLs for your production domain.
- Connect Inngest via the Vercel integration.

## Not built yet (Phase 4)

- Live peer mock interviews (Socket.io server, matchmaking, Yjs shared editor, video).
- TPO dashboard (batch readiness for placement officers).
- Judge0 in-app code execution and Playwright end-to-end tests.
