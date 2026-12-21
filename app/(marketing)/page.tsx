import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Brain,
  CalendarCheck2,
  CheckCircle2,
  FileText,
  Flame,
  KanbanSquare,
  MessagesSquare,
  PlayCircle,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const FEATURES = [
  { icon: Brain, title: "Skill diagnosis", text: "A 15-question adaptive test plus your LeetCode and GitHub show exactly where you stand for your target companies." },
  { icon: CalendarCheck2, title: "Week-by-week roadmap", text: "A personal plan up to your placement date that fits your daily hours, with weak topics first." },
  { icon: PlayCircle, title: "Real resources", text: "Every task links to hand-picked articles, real YouTube tutorials and LeetCode problems. No made-up links." },
  { icon: BadgeCheck, title: "Verified progress", text: "Quizzes, LeetCode solve counts and GitHub commits prove you did the work. Ticking a box isn't enough." },
  { icon: FileText, title: "ATS-ready resumes", text: "Build it, sharpen bullets with AI (no invented metrics), match it against any JD and export a PDF." },
  { icon: MessagesSquare, title: "AI mock interviews", text: "HR and technical rounds with a scored report: strengths, filler words and better answers." },
  { icon: KanbanSquare, title: "Application tracker", text: "Drag applications from wishlist to offer, and get reminders before deadlines." },
  { icon: Users, title: "Campus community", text: "Real interview experiences and past questions from your college, filterable by company and year." },
];

const STEPS = [
  { n: "01", title: "Tell us your goal", text: "Role, dream companies, placement date and how many hours you can give each day." },
  { n: "02", title: "Take the diagnostic", text: "Adaptive questions across DSA, aptitude, core CS and your role, about 10 minutes." },
  { n: "03", title: "Follow your daily plan", text: "Open Today, start the timer, learn, practise and clear the checkpoint." },
  { n: "04", title: "Watch readiness climb", text: "Your readiness score for each company updates as you verify progress." },
];

export default async function LandingPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user);

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />

      <header className="sticky top-0 z-40 border-b border-transparent bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
          <Logo />
          <div className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition hover:text-foreground">Features</a>
            <a href="#how" className="transition hover:text-foreground">How it works</a>
            <a href="#companies" className="transition hover:text-foreground">Companies</a>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {signedIn ? (
              <Button asChild size="sm">
                <Link href="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/login?mode=signup">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 md:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <Sparkles className="size-3.5 text-primary" /> Built for Indian campus & off-campus placements
            </span>
            <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Crack placements with a plan that <span className="text-gradient">adapts to you</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
              PlaceU finds your skill gaps, builds a day-by-day roadmap up to your placement date, checks that you actually did the work, and gets your resume and interviews ready.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="group">
                <Link href={signedIn ? "/dashboard" : "/login?mode=signup"}>
                  {signedIn ? "Continue preparing" : "Start free diagnostic"}
                  <ArrowRight className="transition group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#how">See how it works</a>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["Free to use", "Works great on mobile", "No made-up resources"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-success" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Product preview */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-tr from-primary/25 via-fuchsia-400/10 to-cyan-400/20 blur-2xl" />
            <div className="rounded-3xl border bg-card p-5 shadow-2xl shadow-primary/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Today · Week 3</p>
                  <p className="font-semibold">Trees & BST</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-500">
                  <Flame className="size-3.5" /> 12-day streak
                </span>
              </div>
              <div className="mt-4 space-y-2.5">
                {[
                  { t: "Learn: BST operations", m: "35 min", done: true },
                  { t: "Practice: Validate BST + LCA", m: "50 min", done: true },
                  { t: "Checkpoint quiz: Trees", m: "15 min", done: false },
                ].map((x) => (
                  <div key={x.t} className="flex items-center gap-3 rounded-xl border bg-background/60 p-3">
                    <span className={`grid size-6 place-items-center rounded-full ${x.done ? "bg-success text-white" : "border-2 border-dashed border-primary/50"}`}>
                      {x.done && <CheckCircle2 className="size-4" />}
                    </span>
                    <span className={`flex-1 text-sm ${x.done ? "text-muted-foreground line-through" : "font-medium"}`}>{x.t}</span>
                    <span className="text-xs text-muted-foreground">{x.m}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-accent p-3">
                  <p className="text-xs text-accent-foreground/80">Amazon readiness</p>
                  <p className="text-2xl font-bold text-accent-foreground">68%</p>
                  <div className="mt-2 h-1.5 rounded-full bg-background/60">
                    <div className="h-full w-[68%] rounded-full bg-primary" />
                  </div>
                </div>
                <div className="rounded-xl bg-success/10 p-3">
                  <p className="text-xs text-success">TCS readiness</p>
                  <p className="text-2xl font-bold text-success">84%</p>
                  <div className="mt-2 h-1.5 rounded-full bg-background/60">
                    <div className="h-full w-[84%] rounded-full bg-success" />
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-[repeat(21,minmax(0,1fr))] gap-1" aria-hidden>
                {Array.from({ length: 63 }, (_, i) => {
                  const v = (i * 7 + (i % 5) * 3) % 10;
                  return <span key={i} className={`aspect-square rounded-[3px] ${v > 7 ? "bg-primary" : v > 4 ? "bg-primary/60" : v > 2 ? "bg-primary/25" : "bg-muted"}`} />;
                })}
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 hidden animate-float rounded-2xl border bg-card px-4 py-3 shadow-xl sm:block">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <BadgeCheck className="size-4 text-success" /> Verified on LeetCode
              </p>
              <p className="text-xs text-muted-foreground">+2 tree problems solved</p>
            </div>
          </div>
        </section>

        {/* Companies */}
        <section id="companies" className="border-y bg-card/40 py-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-center text-xs font-medium tracking-widest text-muted-foreground uppercase">Prepare for service & product companies</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-base font-semibold text-muted-foreground/80 sm:text-lg">
              {["TCS", "Infosys", "Wipro", "Accenture", "Amazon", "Microsoft", "Flipkart", "Google", "Adobe"].map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Everything you need, from day one to the offer letter</h2>
            <p className="mt-3 text-muted-foreground">Practical first. Every module ends with something you do: solve problems, build a mini project, pass a quiz or take a mock.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="group rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
                <div className="mb-4 grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <f.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 bg-gradient-to-b from-transparent via-accent/40 to-transparent py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">How PlaceU works</h2>
              <p className="mt-3 text-muted-foreground">You can go from sign-up to a personalised roadmap in about 15 minutes.</p>
            </div>
            <ol className="mt-12 grid gap-4 md:grid-cols-4">
              {STEPS.map((s) => (
                <li key={s.n} className="relative rounded-2xl border bg-card p-5">
                  <span className="text-gradient text-3xl font-extrabold">{s.n}</span>
                  <h3 className="mt-2 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Stats band */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Target, k: "Readiness score", v: "Per company", d: "Weighted by DSA, aptitude, core CS, projects, resume & mocks" },
              { icon: BarChart3, k: "Adaptive plan", v: "Auto-rebalanced", d: "Fall behind 2+ days and your plan redistributes itself" },
              { icon: Flame, k: "Motivation", v: "Streaks & heatmap", d: "See your consistency the way GitHub shows contributions" },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl border bg-card p-6">
                <s.icon className="size-6 text-primary" />
                <p className="mt-4 text-sm text-muted-foreground">{s.k}</p>
                <p className="text-xl font-bold">{s.v}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-[oklch(0.5_0.22_320)] px-6 py-14 text-center text-primary-foreground shadow-2xl shadow-primary/30 sm:px-12">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" />
            <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">Your placement season starts today.</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-primary-foreground/85">Take the diagnostic, get your roadmap, and start building a daily habit.</p>
            <Button asChild size="lg" variant="secondary" className="relative mt-8">
              <Link href={signedIn ? "/dashboard" : "/login?mode=signup"}>
                {signedIn ? "Go to dashboard" : "Create my roadmap"} <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <Logo />
          <p>© {new Date().getFullYear()} PlaceU. Practical placement prep for students.</p>
        </div>
      </footer>
    </div>
  );
}
