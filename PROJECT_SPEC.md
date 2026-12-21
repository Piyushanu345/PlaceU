# PlaceU — Project Specification

> This file is the single source of truth for building PlaceU. Read it fully before writing any code. Build strictly phase by phase (see "Build Phases"). Do not start a new phase until the current one meets its acceptance criteria.

---

## 1. Product Overview

PlaceU is a placement-preparation platform for college students. It:

1. Diagnoses a student's current skill level against their target role and companies.
2. Generates a personalized, week-by-week roadmap up to their placement date.
3. Attaches real, practical study resources (YouTube videos, articles, practice problems) to every task.
4. Verifies progress (quizzes, coding stats, GitHub activity) instead of trusting checkboxes.
5. Adapts the roadmap when the student falls behind.
6. Builds, enhances, and ATS-checks resumes, tailored per company.
7. Runs AI mock interviews and live peer mock interviews.
8. Tracks job applications and shares college-specific interview experiences.

**Guiding principle:** practical over theoretical. Every roadmap module must end in something the student *does* — solve problems, build a mini project, pass a quiz, or complete a mock round.

**Target users:** Indian engineering/CS students in 2nd–4th year preparing for campus and off-campus placements (service companies like TCS, Infosys, Wipro, and product companies like Amazon, Microsoft, Flipkart).

---

## 2. Tech Stack (fixed — do not substitute without asking)

| Area | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router) + React + TypeScript (strict mode) |
| Styling | Tailwind CSS + shadcn/ui components, lucide-react icons |
| Database | MongoDB Atlas with Mongoose |
| Auth | Auth.js (NextAuth v5) — Google and GitHub OAuth |
| Validation | Zod (shared between forms and API routes) |
| Forms | React Hook Form + Zod resolver |
| Client data fetching | TanStack Query |
| AI | Anthropic SDK (Claude API). Model name read from `ANTHROPIC_MODEL` env var — never hardcode it |
| Background / scheduled jobs | Inngest |
| Cache & rate limiting | Upstash Redis (+ @upstash/ratelimit) |
| Charts | Recharts |
| Resume PDF | @react-pdf/renderer |
| File uploads | UploadThing |
| Email | Resend |
| Code execution | Judge0 API (Phase 3+) |
| Real-time (Phase 4) | Separate Socket.io server in `/realtime-server`, Yjs for shared code editor, LiveKit or Daily for video |
| Testing | Vitest for unit tests, Playwright for key end-to-end flows |
| Deployment | Vercel (Next.js app), Railway (Socket.io server), MongoDB Atlas |

---

## 3. Architecture Rules

- Backend logic lives in Next.js Route Handlers (`app/api/**/route.ts`) and Server Actions. Keep business logic in `lib/services/*`, not inside route files.
- Cache the MongoDB connection on a global object in `lib/db.ts` so dev hot reloads don't exhaust Atlas connections.
- All API input is validated with Zod. Return consistent JSON: `{ data }` on success, `{ error: { code, message } }` on failure, with correct HTTP status codes.
- Every protected route and API checks the session server-side. Users can only read/write their own data.
- All secrets come from environment variables. Never commit `.env*` files. Maintain `.env.example` with every variable listed and documented.
- Rate-limit every AI endpoint per user (e.g. 20 requests/hour) using Upstash.
- Cache external API responses (YouTube, LeetCode, GitHub) in Redis with sensible TTLs.
- Use Server Components by default; add `"use client"` only where interactivity requires it.
- Responsive and mobile-first — most students will open this on their phones.
- Support light and dark mode.
- Accessible: semantic HTML, labels on inputs, keyboard navigable, visible focus states.

### AI rules (important)
- Centralize all prompts in `lib/ai/prompts/*.ts`, one file per feature.
- Ask Claude for structured JSON output and validate it with Zod. Retry once on invalid output, then fail gracefully with a helpful message.
- **Never let the AI invent resource URLs.** The AI picks topics and search queries; real YouTube links come from the YouTube Data API, and practice problems come from the curated `resources` collection.
- **The resume enhancer must never fabricate experience, numbers, or metrics.** If a bullet lacks a metric, it should ask the user for one (e.g. "How many users? What % faster?") rather than inventing it.
- Show loading states and stream AI output where it improves UX.

---

## 4. Folder Structure

```
app/
  (marketing)/page.tsx            → landing page
  (auth)/login/
  (app)/
    onboarding/
    dashboard/
    roadmap/
    roadmap/[taskId]/
    resume/
    interviews/
    applications/
    community/
    settings/
  api/
lib/
  db.ts
  auth.ts
  ai/client.ts
  ai/prompts/
  services/
  validators/
  utils/
models/                           → Mongoose schemas
components/
  ui/                             → shadcn components
  features/                       → feature-specific components
inngest/                          → scheduled & background jobs
realtime-server/                  → Phase 4 only
tests/
```

---

## 5. Data Models (MongoDB / Mongoose)

All documents have `createdAt` / `updatedAt` timestamps. Add indexes on frequently queried fields.

**User**
- name, email, image, college, branch, graduationYear
- targetRole: `SDE | Frontend | Backend | FullStack | DataAnalyst | DataScience | ML | DevOps`
- targetCompanyType: `service | product | both`
- targetCompanies: string[]
- placementDate: Date
- hoursPerDay: number
- links: { githubUsername, leetcodeUsername, codeforcesHandle, linkedinUrl }
- onboardingCompleted: boolean
- role: `student | tpo | admin`

**Roadmap** (one active per user)
- userId, status: `active | archived`, startDate, endDate, version
- skillGapReport: { strengths: string[], weaknesses: string[], summary }
- weeks: [{ weekNumber, theme, goals: string[], days: [{ date, tasks: [Task] }] }]
- Task (embedded): { _id, title, topic, type: `learn | practice | project | quiz | mock`, estimatedMinutes, resourceIds: ObjectId[], youtubeVideos: [{ videoId, title, channel, durationSeconds }], status: `pending | in_progress | completed | skipped`, verification: { method: `quiz | leetcode | github | manual_review | none`, passed, evidence, verifiedAt } }

**Resource** (shared library)
- title, type: `video | article | problem | course | doc`, url, platform, topic, subtopics[], difficulty: `easy | medium | hard`, estimatedMinutes, tags[], qualityScore

**ProgressLog**
- userId, date, tasksCompleted, minutesSpent, quizScores: [{ topic, score }], codingStats snapshot: { leetcodeSolved: { easy, medium, hard } }, githubCommits

**Quiz**
- topic, difficulty, questions: [{ prompt, options[], correctIndex, explanation }]

**Resume**
- userId, isMaster: boolean, title, targetCompany, targetJobDescription
- sections: { personal, education[], experience[], projects[], skills[], achievements[], certifications[] } — each bullet stored separately so it can be enhanced individually
- templateId
- atsHistory: [{ score, missingKeywords[], suggestions[], checkedAt }]

**Application**
- userId, company, role, jobUrl, stage: `wishlist | applied | oa | interview | offer | rejected`, deadline, notes, resumeId

**MockInterview**
- userId, type: `ai_hr | ai_technical | peer`, peerUserId?, topic, transcript: [{ speaker, text, at }], feedback: { overallScore, strengths[], improvements[], fillerWordCount }, durationSeconds

**InterviewExperience** (community)
- authorId, college, company, role, year, rounds: [{ name, description, questions[] }], tips, result: `selected | rejected | pending`, upvotes, isAnonymous, moderationStatus

---

## 6. Features by Area

### 6.1 Onboarding diagnostic
- Multi-step form: profile → target role & companies → placement date & hours/day → link coding profiles → skill test.
- Skill test: ~15 adaptive questions across DSA, aptitude, core CS (OS, DBMS, CN, OOP), and role-specific topics.
- Fetch LeetCode stats (unofficial GraphQL — wrap it with a fallback so failures don't break onboarding) and public GitHub repos.
- Output: skill-gap report with strengths, weaknesses, and a readiness estimate per target company.

### 6.2 Roadmap generation
- Claude generates the week-by-week plan as structured JSON from: target role, companies, skill gaps, available hours, days remaining.
- Each task references topics; the server attaches real resources (curated library + YouTube Data API search, filtered by duration and view count, cached).
- Every module ends with a practical checkpoint (quiz / problem set / mini project / mock).
- Regenerate or adjust individual weeks without losing completed progress.

### 6.3 Daily tasks & verification
- Today view: tasks for today, estimated time, resources, a "start" button and timer.
- Verification methods:
  - quiz → must score ≥ 70%
  - leetcode → solved-count increases in the relevant topic since the task started
  - github → a commit/repo exists matching the mini-project
  - manual_review → AI reviews a submitted link or short write-up
- Adaptive rescheduling: if tasks are overdue for 2+ days, redistribute remaining work across the remaining days and notify the user, without exceeding their daily hours.

### 6.4 Dashboard
- Streak counter, GitHub-style activity heatmap, topic mastery radar chart, weekly completion bar chart.
- Placement Readiness Score per target company (weighted: DSA, aptitude, core CS, projects, resume ATS score, mock interview scores). Show the breakdown and "what to do to raise this score."

### 6.5 Resume
- Builder with live preview and 2–3 clean, ATS-friendly templates.
- Auto-import projects from GitHub repos (name, description, tech stack from languages/README).
- AI bullet enhancer (rewrite with action verb + impact; ask for missing metrics, never invent them).
- ATS checker: paste a job description → match %, missing keywords, section-level suggestions.
- Master resume + tailored copies per company. PDF export.

### 6.6 Mock interviews
- AI HR and AI technical interviews (text first; voice later via Web Speech API).
- Feedback report: score, strengths, improvements, filler words, suggested better answers.
- Phase 4: live peer mock interviews — matchmaking queue, shared code editor (Yjs), video call, timer, and mutual feedback form.

### 6.7 Applications tracker
- Kanban board with drag-and-drop between stages, deadlines, linked resume version, email reminders before deadlines.

### 6.8 Community
- College-specific interview experiences and previous-year questions; filter by company, role, year.
- Upvotes, anonymous posting option, basic moderation (report button + admin review).

### 6.9 Scheduled jobs (Inngest)
- Nightly: sync LeetCode/GitHub stats, run task verification, check overdue tasks and reschedule.
- Weekly (Sunday evening IST): AI weekly review email — completed, slipping, focus for next week.
- Daily: deadline reminders for applications.

### 6.10 TPO dashboard (Phase 4)
- Role `tpo` sees aggregated, anonymized-by-default batch readiness for their college, weakest topics across the batch, and students who are inactive.

---

## 7. Design Direction

- Clean, modern, motivating — think Linear meets Duolingo. Not cluttered.
- One primary accent color, generous whitespace, clear typography hierarchy.
- Celebrate progress: subtle animations on task completion and streak milestones.
- Empty states should guide the user to the next action.
- Every page must work well at 375px width.

---

## 8. Build Phases

### Phase 0 — Setup
Project scaffold, Tailwind + shadcn/ui, ESLint + Prettier, MongoDB connection, Auth.js with Google + GitHub, protected app layout with sidebar/mobile nav, landing page, `.env.example`, README with setup steps.
**Accept when:** a user can sign in, see an empty dashboard, and sign out; `npm run build`, lint, and type-check all pass.

### Phase 1 — Core loop (MVP)
Onboarding diagnostic, skill-gap report, roadmap generation, resource attachment (curated seed data + YouTube API), today view, task completion with quiz verification, dashboard with streak + heatmap.
Seed the `resources` and `quiz` collections with at least: arrays, strings, linked lists, stacks/queues, trees, graphs, DP, OOP, DBMS, OS, CN, aptitude basics.
**Accept when:** a new user can go from sign-up → onboarding → generated roadmap → complete and verify tasks → see progress on the dashboard.

### Phase 2 — Resume
Resume builder, templates, GitHub import, AI enhancer, ATS checker, tailored versions, PDF export.
**Accept when:** a user can build a resume, enhance bullets, check it against a JD, and download a PDF.

### Phase 3 — Interviews & intelligence
AI mock interviews with feedback, Placement Readiness Score, LeetCode/GitHub verification, adaptive rescheduling, Inngest jobs, weekly review email, application tracker.

### Phase 4 — Real-time & community
Socket.io server, peer mock interviews (matchmaking, Yjs editor, video), community interview experiences, TPO dashboard.

---

## 9. Working Rules for Claude Code

- Before each phase: read this spec, then present a short implementation plan (files to create, packages to install) and wait for approval.
- Work in small, reviewable steps. After each meaningful step, run type-check, lint, and relevant tests, and fix errors before moving on.
- Commit with clear messages at the end of each completed step (conventional commits, e.g. `feat(roadmap): generate weekly plan`).
- Ask before adding any dependency not listed in the stack, or any paid service.
- When an environment variable or API key is needed, add it to `.env.example` with a comment and tell me exactly where to get it.
- Do not leave TODOs or placeholder logic silently — list anything unfinished at the end of each step.
- Keep `CLAUDE.md` updated with key commands, conventions, and decisions made.
