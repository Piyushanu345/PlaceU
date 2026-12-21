import { ArrowRight, CalendarCheck2, ChevronDown, History, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RebalanceWeekButton, RegenerateButton } from "@/components/features/roadmap/roadmap-actions";
import { TaskTypeIcon, TYPE_META } from "@/components/features/roadmap/task-meta";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { roadmapStats } from "@/lib/services/progress";
import { loadActiveRoadmap, todaysTasks } from "@/lib/services/roadmap-view";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils/cn";
import { formatDay, keyFromDay, minutesLabel, todayDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Roadmap" };

export default async function RoadmapPage() {
  const user = await requireUser();
  const roadmap = await loadActiveRoadmap(user);
  if (!roadmap) {
    return (
      <>
        <PageHeader title="Roadmap" />
        <EmptyState icon={Sparkles} title="No active roadmap" description="Generate a personalised roadmap based on your goals and diagnostic." action={<RegenerateButton variant="default" />} />
      </>
    );
  }
  const stats = roadmapStats(roadmap);
  const today = todaysTasks(roadmap);
  const todayKey = keyFromDay(todayDay());
  const currentWeek = roadmap.weeks.find((w) => w.days.some((d) => keyFromDay(d.date) === todayKey))?.weekNumber ?? 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your roadmap"
        description={`${formatDay(roadmap.startDate, { day: "numeric", month: "short" })} → ${formatDay(roadmap.endDate, { day: "numeric", month: "short", year: "numeric" })} · ${roadmap.weeks.length} weeks · ${roadmap.generatedBy === "ai" ? "AI-planned" : "Smart-planned"} v${roadmap.version}`}
        actions={<RegenerateButton />}
      />

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-[oklch(0.55_0.22_320)] p-5 text-primary-foreground sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-primary-foreground/80">Today · {formatDay(todayDay(), { weekday: "long", day: "numeric", month: "long" })}</p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">{today.theme || "Rest & revise"}</h2>
            </div>
            <div className="min-w-40 text-right">
              <p className="text-sm text-primary-foreground/80">Overall progress</p>
              <p className="text-2xl font-bold">{stats.percent}%</p>
            </div>
          </div>
          <Progress value={stats.percent} className="mt-4 bg-white/20" indicatorClassName="bg-white" />
        </div>
        <CardContent className="pt-5">
          {today.tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks today. Enjoy the break or get ahead on tomorrow&apos;s work below.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {today.tasks.map((t) => (
                <li key={t._id.toString()}>
                  <Link href={`/roadmap/${t._id.toString()}`} className="flex h-full items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-muted/40">
                    <TaskTypeIcon type={t.type} done={t.status === "completed"} />
                    <div className="min-w-0 flex-1">
                      <p className={cn("line-clamp-2 text-sm font-medium", t.status === "completed" && "text-muted-foreground line-through")}>{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {TYPE_META[t.type].label} · {minutesLabel(t.estimatedMinutes)}
                        {t.rescheduledFrom && " · moved"}
                      </p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <section aria-labelledby="weeks" className="space-y-3">
        <h2 id="weeks" className="flex items-center gap-2 text-lg font-semibold">
          <CalendarCheck2 className="size-5 text-primary" /> Week by week
        </h2>
        {roadmap.weeks.map((w) => {
          const tasks = w.days.flatMap((d) => d.tasks).filter((t) => t.status !== "skipped");
          const done = tasks.filter((t) => t.status === "completed").length;
          const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
          const isCurrent = w.weekNumber === currentWeek;
          const isPast = w.days.length > 0 && keyFromDay(w.days[w.days.length - 1].date) < todayKey;
          return (
            <details key={w._id.toString()} open={isCurrent} className="group rounded-2xl border bg-card open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold", pct === 100 ? "bg-success text-white" : isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  W{w.weekNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="truncate">{w.theme}</span>
                    {isCurrent && <Badge>This week</Badge>}
                    {isPast && pct < 100 && <Badge variant="warning">Unfinished</Badge>}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3">
                    <Progress value={pct} className="h-1.5 max-w-48" />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {done}/{tasks.length}
                    </span>
                  </div>
                </div>
                <ChevronDown className="size-5 text-muted-foreground transition group-open:rotate-180" />
              </summary>
              <div className="border-t px-4 pt-4 pb-5 sm:px-5">
                {w.goals.length > 0 && (
                  <ul className="mb-4 flex flex-wrap gap-1.5">
                    {w.goals.map((g) => (
                      <li key={g}>
                        <Badge variant="secondary">🎯 {g}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="space-y-4">
                  {w.days.map((d) => {
                    const key = keyFromDay(d.date);
                    return (
                      <div key={d._id.toString()} className="grid gap-2 sm:grid-cols-[7rem_1fr]">
                        <p className={cn("pt-2 text-xs font-semibold tracking-wide uppercase", key === todayKey ? "text-primary" : "text-muted-foreground")}>
                          {key === todayKey ? "Today" : formatDay(d.date)}
                        </p>
                        {d.tasks.length === 0 ? (
                          <p className="py-2 text-sm text-muted-foreground">Free day</p>
                        ) : (
                          <ul className="grid gap-1.5">
                            {d.tasks.map((t) => (
                              <li key={t._id.toString()}>
                                <Link href={`/roadmap/${t._id.toString()}`} className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-muted">
                                  <TaskTypeIcon type={t.type} done={t.status === "completed"} className="size-7 rounded-lg [&_svg]:size-3.5" />
                                  <span className={cn("flex-1 text-sm", t.status === "completed" && "text-muted-foreground line-through", t.status === "skipped" && "text-muted-foreground/60 line-through")}>{t.title}</span>
                                  <span className="hidden text-xs text-muted-foreground sm:inline">{minutesLabel(t.estimatedMinutes)}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
                {!isPast && (
                  <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <History className="size-3.5" /> Behind? Spread unfinished work over your remaining days.
                    </p>
                    <RebalanceWeekButton weekId={w._id.toString()} />
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
