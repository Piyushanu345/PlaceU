import { Types } from "mongoose";
import { ProgressLog, type ProgressLogShape } from "@/models/ProgressLog";
import type { RoadmapShape } from "@/models/Roadmap";
import type { UserShape } from "@/models/User";
import { TOPIC_MAP } from "../topics";
import { addDays, keyFromDay, todayDay } from "../utils/dates";

export async function logActivity(userId: string, p: { tasks?: number; minutes?: number; quiz?: { topic: string; score: number } }) {
  const update: Record<string, unknown> = {
    $inc: { tasksCompleted: p.tasks ?? 0, minutesSpent: p.minutes ?? 0 },
  };
  if (p.quiz) update.$push = { quizScores: p.quiz };
  await ProgressLog.updateOne({ userId: new Types.ObjectId(userId), date: todayDay() }, update, { upsert: true });
}

export interface ActivityDay {
  date: string;
  count: number;
  minutes: number;
}

export async function getActivity(userId: string, days = 140): Promise<ActivityDay[]> {
  const from = addDays(todayDay(), -(days - 1));
  const logs = await ProgressLog.find({ userId: new Types.ObjectId(userId), date: { $gte: from } })
    .select("date tasksCompleted minutesSpent")
    .lean<Pick<ProgressLogShape, "date" | "tasksCompleted" | "minutesSpent">[]>();
  const byKey = new Map(logs.map((l) => [keyFromDay(l.date), l]));
  return Array.from({ length: days }, (_, i) => {
    const key = keyFromDay(addDays(from, i));
    const l = byKey.get(key);
    return { date: key, count: l?.tasksCompleted ?? 0, minutes: l?.minutesSpent ?? 0 };
  });
}

/** Consecutive active days ending today (or yesterday, so the streak isn't lost before today's work). */
export function computeStreak(activity: ActivityDay[]): { current: number; best: number } {
  let best = 0;
  let run = 0;
  for (const d of activity) {
    run = d.count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  let current = 0;
  let i = activity.length - 1;
  if (i >= 0 && activity[i].count === 0) i--;
  for (; i >= 0 && activity[i].count > 0; i--) current++;
  return { current, best };
}

export interface MasteryPoint {
  topic: string;
  label: string;
  score: number;
}

/** Topic mastery from diagnostic topic scores blended with the latest quiz scores. */
export async function getMastery(user: UserShape): Promise<MasteryPoint[]> {
  const logs = await ProgressLog.find({ userId: new Types.ObjectId(user._id), "quizScores.0": { $exists: true } })
    .sort({ date: 1 })
    .select("quizScores")
    .lean();
  const latest: Record<string, number> = {};
  for (const l of logs) for (const q of l.quizScores) latest[q.topic] = Math.max(latest[q.topic] ?? 0, q.score);
  const diag = (user.diagnostic?.categoryScores ?? {}) as Record<string, number>;
  const points: Record<string, number> = {};
  for (const [k, v] of Object.entries(diag)) if (k.startsWith("topic:")) points[k.slice(6)] = v;
  for (const [k, v] of Object.entries(latest)) points[k] = points[k] !== undefined ? Math.round(points[k] * 0.3 + v * 0.7) : v;
  return Object.entries(points)
    .filter(([k]) => TOPIC_MAP[k])
    .map(([topic, score]) => ({ topic, label: TOPIC_MAP[topic].label.split(" ")[0].replace(/&$/, ""), score }))
    .sort((a, b) => a.topic.localeCompare(b.topic))
    .slice(0, 10);
}

export interface WeekCompletion {
  week: string;
  completed: number;
  total: number;
  percent: number;
}

export function weeklyCompletion(roadmap: RoadmapShape | null): WeekCompletion[] {
  if (!roadmap) return [];
  const todayKey = keyFromDay(todayDay());
  return roadmap.weeks
    .filter((w) => w.days.length && keyFromDay(w.days[0].date) <= todayKey)
    .slice(-8)
    .map((w) => {
      const tasks = w.days.flatMap((d) => d.tasks).filter((t) => t.status !== "skipped");
      const completed = tasks.filter((t) => t.status === "completed").length;
      return { week: `W${w.weekNumber}`, completed, total: tasks.length, percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0 };
    });
}

export function roadmapStats(roadmap: RoadmapShape | null) {
  let total = 0;
  let completed = 0;
  let overdue = 0;
  const todayKey = keyFromDay(todayDay());
  for (const w of roadmap?.weeks ?? [])
    for (const d of w.days)
      for (const t of d.tasks) {
        if (t.status === "skipped") continue;
        total++;
        if (t.status === "completed") completed++;
        else if (keyFromDay(d.date) < todayKey) overdue++;
      }
  return { total, completed, overdue, percent: total ? Math.round((completed / total) * 100) : 0 };
}
