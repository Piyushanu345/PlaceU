import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, Clock, Flame, Lightbulb, Sparkles, Target, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MasteryRadar, WeeklyBars } from "@/components/features/dashboard/charts";
import { Heatmap } from "@/components/features/dashboard/heatmap";
import { SyncButton } from "@/components/features/dashboard/sync-button";
import { WelcomeToast } from "@/components/features/dashboard/welcome-toast";
import { TaskTypeIcon } from "@/components/features/roadmap/task-meta";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { computeStreak, getActivity, getMastery, roadmapStats, weeklyCompletion } from "@/lib/services/progress";
import { computeComponentScores, readinessFor, targetCompaniesFor } from "@/lib/services/readiness";
import { loadActiveRoadmap, todaysTasks } from "@/lib/services/roadmap-view";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils/cn";
import { diffDays, minutesLabel, todayDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Dashboard" };

function scoreColor(s: number) {
  return s >= 75 ? "text-success" : s >= 50 ? "text-primary" : "text-warning";
}

export default async function DashboardPage() {
  const user = await requireUser();
  const roadmap = await loadActiveRoadmap(user);
  const [activity, mastery, scores] = await Promise.all([getActivity(user._id.toString(), 140), getMastery(user), computeComponentScores(user, roadmap)]);
  const streak = computeStreak(activity);
  const stats = roadmapStats(roadmap);
  const weekly = weeklyCompletion(roadmap);
  const today = todaysTasks(roadmap);
  const todayDone = today.tasks.filter((t) => t.status === "completed").length;
  const todayMinutes = today.tasks.filter((t) => t.status !== "skipped").reduce((s, t) => s + t.estimatedMinutes, 0);
  const companies = targetCompaniesFor(user).map((c) => readinessFor(c, scores));
  const daysLeft = user.placementDate ? Math.max(0, diffDays(new Date(user.placementDate), todayDay())) : null;
  const firstName = (user.name || "there").split(" ")[0];
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <Suspense>
        <WelcomeToast />
      </Suspense>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{greeting},</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{firstName} 👋</h1>
          {daysLeft !== null && (
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{daysLeft} days</span> until placements · {stats.percent}% of your roadmap done
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <SyncButton />
          <Button asChild size="sm">
            <Link href="/roadmap">
              Today&apos;s plan <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="relative overflow-hidden p-4">
          <Flame className={cn("size-5", streak.current ? "text-orange-500" : "text-muted-foreground")} />
          <p className="mt-3 text-3xl font-bold tabular-nums">{streak.current}</p>
          <p className="text-xs text-muted-foreground">day streak · best {streak.best}</p>
          {streak.current >= 3 && <span className="absolute -top-3 -right-3 size-16 rounded-full bg-orange-500/10" />}
        </Card>
        <Card className="p-4">
          <CheckCircle2 className="size-5 text-success" />
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {stats.completed}
            <span className="text-base font-medium text-muted-foreground">/{stats.total}</span>
          </p>
          <p className="text-xs text-muted-foreground">tasks completed</p>
        </Card>
        <Card className="p-4">
          <Clock className="size-5 text-primary" />
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {todayDone}
            <span className="text-base font-medium text-muted-foreground">/{today.tasks.length}</span>
          </p>
          <p className="text-xs text-muted-foreground">today · {minutesLabel(todayMinutes)} planned</p>
        </Card>
        <Card className="p-4">
          <AlertTriangle className={cn("size-5", stats.overdue ? "text-warning" : "text-muted-foreground")} />
          <p className="mt-3 text-3xl font-bold tabular-nums">{stats.overdue}</p>
          <p className="text-xs text-muted-foreground">{stats.overdue ? "overdue: catch up today" : "nothing overdue 🎉"}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {/* Today */}
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>Today&apos;s tasks</CardTitle>
              <CardDescription>{today.weekNumber ? `Week ${today.weekNumber} · ${today.theme}` : "No tasks scheduled today"}</CardDescription>
            </div>
            {today.tasks.length > 0 && (
              <Badge variant={todayDone === today.tasks.length ? "success" : "secondary"}>
                {todayDone}/{today.tasks.length} done
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            {!roadmap ? (
              <EmptyState icon={Sparkles} title="No roadmap yet" description="Generate your roadmap from Settings to get daily tasks." action={<Button asChild><Link href="/settings">Go to settings</Link></Button>} />
            ) : today.tasks.length === 0 ? (
              <EmptyState icon={CalendarDays} title="Rest day" description="Nothing scheduled today. Revise your notes or take a mock interview to stay sharp." action={<Button asChild variant="outline"><Link href="/interviews">Take a mock</Link></Button>} />
            ) : (
              <ul className="space-y-2">
                {today.tasks.map((t) => (
                  <li key={t._id.toString()}>
                    <Link href={`/roadmap/${t._id.toString()}`} className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-muted/40">
                      <TaskTypeIcon type={t.type} done={t.status === "completed"} />
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate text-sm font-medium", t.status === "completed" && "text-muted-foreground line-through")}>{t.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {minutesLabel(t.estimatedMinutes)}
                          {t.status === "in_progress" && " · in progress"}
                          {t.status === "skipped" && " · skipped"}
                        </p>
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
            <CardDescription>Your consistency over the last 20 weeks</CardDescription>
          </CardHeader>
          <CardContent>
            <Heatmap days={activity} />
          </CardContent>
        </Card>
      </div>

      {/* Readiness */}
      <section aria-labelledby="readiness">
        <div className="mb-3 flex items-center gap-2">
          <Target className="size-5 text-primary" />
          <h2 id="readiness" className="text-lg font-semibold">
            Placement readiness
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {companies.map((c) => (
            <Card key={c.company}>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>{c.company}</CardTitle>
                  <CardDescription className="capitalize">{c.kind}-based company</CardDescription>
                </div>
                <div className="text-right">
                  <p className={cn("text-3xl font-bold tabular-nums", scoreColor(c.score))}>{c.score}%</p>
                  <p className="text-xs text-muted-foreground">ready</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2.5">
                  {c.breakdown.map((b) => (
                    <div key={b.key} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-xs sm:grid-cols-[8.5rem_1fr_2.5rem]">
                      <span className="truncate text-muted-foreground">
                        {b.label} <span className="opacity-70">×{Math.round(b.weight * 100)}%</span>
                      </span>
                      <Progress value={b.score} className="h-1.5" />
                      <span className="text-right font-medium tabular-nums">{b.score}</span>
                    </div>
                  ))}
                </div>
                {c.actions.length > 0 && (
                  <div className="rounded-xl bg-accent/60 p-3">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-accent-foreground">
                      <TrendingUp className="size-3.5" /> To raise this score
                    </p>
                    <ul className="space-y-1 text-xs text-foreground/80">
                      {c.actions.map((a) => (
                        <li key={a} className="flex gap-1.5">
                          <span aria-hidden>•</span> {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Topic mastery</CardTitle>
            <CardDescription>From your diagnostic and checkpoint quizzes</CardDescription>
          </CardHeader>
          <CardContent>
            {mastery.length >= 3 ? (
              <MasteryRadar data={mastery} />
            ) : (
              <EmptyState icon={Target} title="Not enough data yet" description="Clear a few checkpoint quizzes to see your mastery radar." className="py-8" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weekly completion</CardTitle>
            <CardDescription>Share of each week&apos;s tasks completed</CardDescription>
          </CardHeader>
          <CardContent>
            {weekly.length ? <WeeklyBars data={weekly} /> : <EmptyState icon={TrendingUp} title="Your first week starts now" description="Complete tasks to see weekly progress here." className="py-8" />}
          </CardContent>
        </Card>
      </div>

      {roadmap?.skillGapReport && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4 text-primary" /> Skill-gap report
            </CardTitle>
            <CardDescription>{roadmap.skillGapReport.summary}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-success">Strengths</p>
              <div className="flex flex-wrap gap-1.5">
                {roadmap.skillGapReport.strengths.length ? roadmap.skillGapReport.strengths.map((s) => <Badge key={s} variant="success">{s}</Badge>) : <p className="text-sm text-muted-foreground">We&apos;ll find these as you progress.</p>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-warning">Focus areas</p>
              <div className="flex flex-wrap gap-1.5">
                {roadmap.skillGapReport.weaknesses.length ? roadmap.skillGapReport.weaknesses.map((s) => <Badge key={s} variant="warning">{s}</Badge>) : <p className="text-sm text-muted-foreground">No major gaps found. Keep it up!</p>}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
