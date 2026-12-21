import { Types } from "mongoose";
import { Notification } from "@/models/Notification";
import { Resource, type ResourceShape } from "@/models/Resource";
import { Roadmap, type RoadmapDay, type RoadmapShape, type RoadmapTask, type RoadmapWeek } from "@/models/Roadmap";
import type { UserShape } from "@/models/User";
import type { TaskType, VerificationMethod } from "@/models/constants";
import { generateJSON } from "../ai/client";
import { ROADMAP_SYSTEM, roadmapPlanSchema, roadmapPrompt, type RoadmapPlan } from "../ai/prompts/roadmap";
import { ROLE_TOPICS, TOPIC_MAP, topicLabel, type TopicDef } from "../topics";
import { addDays, diffDays, keyFromDay, todayDay } from "../utils/dates";
import { searchYoutube, TOPIC_TO_LC_TAGS } from "./external";
import type { SkillGapReport } from "./readiness";
import { ensureSeeded } from "./seed";

const MAX_DAYS = 26 * 7;
const DEFAULT_DAYS = 12 * 7;

interface ModulePlan {
  topic: string;
  days: number;
  kind: "topic" | "project" | "advanced";
  focus?: string;
}

type NewTask = Omit<RoadmapTask, "_id"> & { _id: Types.ObjectId };

export function dailyMinutes(user: Pick<UserShape, "hoursPerDay">): number {
  return Math.max(30, Math.round((user.hoursPerDay || 2) * 60));
}

// ------------------------------------------------------------------ planning

function isRevisionDay(i: number) {
  return i % 7 === 6;
}

/** Rule-based module plan: weak topics get more days, strong topics fewer. */
function rulesPlan(user: UserShape, topicScores: Record<string, number>): ModulePlan[] {
  const order = [...ROLE_TOPICS[user.targetRole ?? "SDE"]];
  if (user.targetCompanyType === "service" && order.includes("aptitude")) {
    order.splice(order.indexOf("aptitude"), 1);
    order.splice(1, 0, "aptitude");
  }
  const modules: ModulePlan[] = [];
  for (const key of order) {
    const def = TOPIC_MAP[key];
    if (!def) continue;
    const score = topicScores[key];
    let days = def.days;
    if (score !== undefined && score >= 75) days = Math.max(1, Math.ceil(days / 2));
    else if (score !== undefined && score < 40) days += 1;
    if (user.targetCompanyType === "product" && def.category === "dsa") days += 1;
    if (user.targetCompanyType === "service" && (def.category === "aptitude" || def.category === "core")) days += 1;
    modules.push({ topic: key, days, kind: "topic" });
    if (def.project) modules.push({ topic: key, days: 2, kind: "project" });
  }
  return modules;
}

/** Scales a module plan to fit exactly into the available study days. */
function fitModules(modules: ModulePlan[], studyDays: number, topicScores: Record<string, number>): ModulePlan[] {
  let plan = modules.filter((m) => TOPIC_MAP[m.topic]).map((m) => ({ ...m }));
  if (!plan.length) plan = [{ topic: "arrays", days: 3, kind: "topic" }];
  let total = plan.reduce((s, m) => s + m.days, 0);

  if (total > studyDays) {
    const factor = studyDays / total;
    plan = plan.map((m) => ({ ...m, days: Math.max(1, Math.floor(m.days * factor)) }));
    total = plan.reduce((s, m) => s + m.days, 0);
    // Too many modules for the time left: drop projects/advanced first, then the tail.
    while (total > studyDays && plan.length > 1) {
      const idx = plan.findLastIndex((m) => m.kind !== "topic");
      const removed = plan.splice(idx >= 0 ? idx : plan.length - 1, 1)[0];
      total -= removed.days;
    }
  }

  // Spare days: deeper practice on the weakest DSA topics.
  const weakDsa = Object.keys(TOPIC_MAP)
    .filter((k) => TOPIC_MAP[k].category === "dsa" && plan.some((m) => m.topic === k))
    .sort((a, b) => (topicScores[a] ?? 50) - (topicScores[b] ?? 50));
  let i = 0;
  while (total < studyDays) {
    const days = Math.min(2, studyDays - total);
    const topic = weakDsa.length ? weakDsa[i % weakDsa.length] : plan[i % plan.length].topic;
    plan.push({ topic, days, kind: "advanced" });
    total += days;
    i++;
    if (i > 200) break;
  }
  return plan;
}

// ------------------------------------------------------------------ resources

interface ResourcePools {
  learn: Map<string, ResourceShape[]>;
  problems: Map<string, ResourceShape[]>;
  cursor: Map<string, number>;
}

async function loadPools(topics: string[]): Promise<ResourcePools> {
  await ensureSeeded();
  const resources = await Resource.find({ topic: { $in: [...topics, "git"] } })
    .sort({ qualityScore: -1 })
    .lean<ResourceShape[]>();
  const learn = new Map<string, ResourceShape[]>();
  const problems = new Map<string, ResourceShape[]>();
  const rank = { easy: 0, medium: 1, hard: 2 };
  for (const r of resources) {
    const target = r.type === "problem" ? problems : learn;
    target.set(r.topic, [...(target.get(r.topic) ?? []), r]);
  }
  for (const [k, list] of problems) problems.set(k, list.sort((a, b) => rank[a.difficulty] - rank[b.difficulty]));
  return { learn, problems, cursor: new Map() };
}

function nextProblems(pools: ResourcePools, topic: string, n: number, hardFirst = false): ResourceShape[] {
  let list = pools.problems.get(topic) ?? [];
  if (hardFirst) list = [...list].reverse();
  if (!list.length) return [];
  const start = pools.cursor.get(topic + (hardFirst ? ":h" : "")) ?? 0;
  const picked: ResourceShape[] = [];
  for (let k = 0; k < Math.min(n, list.length); k++) picked.push(list[(start + k) % list.length]);
  pools.cursor.set(topic + (hardFirst ? ":h" : ""), start + n);
  return picked;
}

// ------------------------------------------------------------------ task builders

function task(p: {
  title: string;
  topic: string;
  type: TaskType;
  minutes: number;
  method: VerificationMethod;
  description?: string;
  searchQuery?: string;
  resources?: ResourceShape[];
}): NewTask {
  return {
    _id: new Types.ObjectId(),
    title: p.title,
    topic: p.topic,
    type: p.type,
    description: p.description,
    searchQuery: p.searchQuery,
    estimatedMinutes: Math.max(10, Math.round(p.minutes / 5) * 5),
    resourceIds: (p.resources ?? []).map((r) => r._id),
    youtubeVideos: [],
    status: "pending",
    verification: { method: p.method, passed: false },
  };
}

interface BuildCtx {
  user: UserShape;
  pools: ResourcePools;
  minutes: number;
}

function practiceMethod(ctx: BuildCtx, def: TopicDef): VerificationMethod {
  if (!def.leetcode) return "none";
  return ctx.user.links?.leetcodeUsername && TOPIC_TO_LC_TAGS[def.key] ? "leetcode" : "manual_review";
}

function moduleDayTasks(ctx: BuildCtx, m: ModulePlan, dayIdx: number): NewTask[] {
  const def = TOPIC_MAP[m.topic];
  const M = ctx.minutes;
  const sub = def.subtopics[dayIdx % def.subtopics.length];
  const isFirst = dayIdx === 0;
  const isLast = dayIdx === m.days - 1;
  const learnRes = ctx.pools.learn.get(def.key) ?? [];
  const tasks: NewTask[] = [];

  if (m.kind === "project") {
    const gh = ctx.user.links?.githubUsername ? "github" : "manual_review";
    if (isLast) {
      tasks.push(
        task({
          title: `Ship it: ${def.label} mini project`,
          topic: def.key,
          type: "project",
          minutes: M,
          method: gh,
          description: `${def.project} Finish the core features, write a README (what it does, tech stack, how to run) and push it to a public GitHub repo.`,
          resources: ctx.pools.learn.get("git") ?? [],
        }),
      );
    } else {
      tasks.push(
        task({
          title: `Build: ${def.label} mini project (part ${dayIdx + 1})`,
          topic: def.key,
          type: "project",
          minutes: M,
          method: "none",
          description: `${def.project} Plan the features, set up the repo and build the first working version.`,
          resources: learnRes.slice(0, 1),
        }),
      );
    }
    return tasks;
  }

  if (m.kind === "advanced") {
    const probs = nextProblems(ctx.pools, def.key, 3, true);
    tasks.push(
      task({
        title: def.leetcode ? `Advanced practice: ${def.label}` : `Deep dive: ${def.label} — ${sub}`,
        topic: def.key,
        type: "practice",
        minutes: M,
        method: def.leetcode ? practiceMethod(ctx, def) : "manual_review",
        description: def.leetcode
          ? `Timed practice: give yourself 25 minutes per problem, then study the optimal solution. ${m.focus ?? ""}`.trim()
          : `Write a short explanation of ${sub} in your own words, with an example you would give in an interview.`,
        searchQuery: `${def.label} ${sub} interview questions`,
        resources: def.leetcode ? probs : learnRes.slice(0, 2),
      }),
    );
    return tasks;
  }

  // Standard topic module: learn → practice → checkpoint.
  const learnShare = m.days === 1 ? 0.4 : isFirst ? 0.45 : isLast ? 0 : 0.3;
  const checkpointShare = isLast ? (m.days === 1 ? 0.2 : 0.3) : 0;
  const practiceShare = 1 - learnShare - checkpointShare;

  if (learnShare > 0) {
    tasks.push(
      task({
        title: isFirst ? `Learn: ${def.label} fundamentals` : `Learn: ${def.label} — ${sub}`,
        topic: def.key,
        type: "learn",
        minutes: M * learnShare,
        method: "none",
        description: isFirst
          ? `Cover the core ideas: ${def.subtopics.join(", ")}. Take short notes you can revise later. ${m.focus ?? ""}`.trim()
          : `Focus on ${sub}. Work through one example by hand before moving to practice.`,
        searchQuery: `${def.label} ${isFirst ? "tutorial" : sub} for placements`,
        resources: isFirst ? learnRes.slice(0, 2) : learnRes.slice(dayIdx % Math.max(1, learnRes.length), (dayIdx % Math.max(1, learnRes.length)) + 1),
      }),
    );
  }

  if (practiceShare > 0) {
    const probs = def.leetcode ? nextProblems(ctx.pools, def.key, isFirst ? 2 : 3) : (ctx.pools.problems.get(def.key) ?? []).slice(0, 1);
    tasks.push(
      task({
        title: def.leetcode ? `Practice: ${def.label} problems` : `Practice: ${def.label} — ${sub}`,
        topic: def.key,
        type: "practice",
        minutes: M * practiceShare,
        method: practiceMethod(ctx, def),
        description: def.leetcode
          ? "Solve the linked problems. Try each on your own for 20 minutes before looking at hints. Write down the pattern you used."
          : `Practise ${sub} with exercises from the linked resources and note down the questions you got wrong.`,
        searchQuery: `${def.label} ${sub} practice problems`,
        resources: probs.length ? probs : learnRes.slice(0, 1),
      }),
    );
  }

  if (checkpointShare > 0) {
    if (def.hasQuiz) {
      tasks.push(
        task({
          title: `Checkpoint quiz: ${def.label}`,
          topic: def.key,
          type: "quiz",
          minutes: Math.max(10, M * checkpointShare),
          method: "quiz",
          description: "Score 70% or more to clear this module.",
        }),
      );
    } else {
      tasks.push(
        task({
          title: `Checkpoint: build a ${def.label} exercise`,
          topic: def.key,
          type: "practice",
          minutes: Math.max(15, M * checkpointShare),
          method: "manual_review",
          description: `Build a small exercise using ${def.subtopics.slice(0, 2).join(" and ")}. Submit the link (GitHub, CodeSandbox, Kaggle or Colab) and a short note on what you learned.`,
        }),
      );
    }
  }
  return tasks;
}

function revisionDayTasks(ctx: BuildCtx, weekTopics: string[], weekNo: number): NewTask[] {
  const labels = [...new Set(weekTopics)].map(topicLabel);
  const tasks: NewTask[] = [
    task({
      title: "Weekly revision",
      topic: weekTopics[0] ?? "arrays",
      type: "learn",
      minutes: ctx.minutes * 0.45,
      method: "none",
      description: `Revise your notes on ${labels.join(", ") || "this week's topics"}. Re-attempt one problem you struggled with, without looking at the solution.`,
    }),
  ];
  tasks.push(
    task({
      title: weekNo % 2 === 0 ? "Mock interview: technical round" : "Mock interview: HR round",
      topic: weekNo % 2 === 0 ? (weekTopics[0] ?? "arrays") : "hr",
      type: "mock",
      minutes: ctx.minutes * 0.55,
      method: "none",
      description: "Complete an AI mock interview on PlaceU and read the feedback report. This task completes once the mock is finished.",
    }),
  );
  return tasks;
}

// ------------------------------------------------------------------ build

async function attachVideos(weeks: RoadmapWeek[]): Promise<void> {
  const firstLearn = new Map<string, NewTask>();
  for (const w of weeks) for (const d of w.days) for (const t of d.tasks) if (t.type === "learn" && t.searchQuery && !firstLearn.has(t.topic)) firstLearn.set(t.topic, t as NewTask);
  await Promise.all(
    [...firstLearn.entries()].map(async ([topic, t]) => {
      const vids = await searchYoutube(`${topicLabel(topic)} tutorial for placements`, 2);
      t.youtubeVideos = vids;
    }),
  );
}

export interface BuildInput {
  user: UserShape;
  topicScores: Record<string, number>;
  categoryScores: Record<string, number>;
  skillGap: SkillGapReport;
  /** Topics already mastered (checkpoint passed) in a previous roadmap version. */
  masteredTopics?: string[];
}

export async function buildRoadmap(input: BuildInput): Promise<Omit<RoadmapShape, "userId" | "version" | "status">> {
  const { user } = input;
  const start = todayDay();
  let totalDays = DEFAULT_DAYS;
  if (user.placementDate) {
    totalDays = diffDays(new Date(user.placementDate), start) + 1;
  }
  totalDays = Math.min(MAX_DAYS, Math.max(7, totalDays));
  const weeksCount = Math.ceil(totalDays / 7);
  const studyDays = Array.from({ length: totalDays }, (_, i) => i).filter((i) => !isRevisionDay(i)).length;

  const topicScores = { ...input.topicScores };
  for (const t of input.masteredTopics ?? []) topicScores[t] = Math.max(topicScores[t] ?? 0, 80);

  // 1) Module plan: ask Claude, fall back to rules.
  const allowed = ROLE_TOPICS[user.targetRole ?? "SDE"]
    .concat(["aptitude"])
    .filter((v, i, a) => a.indexOf(v) === i && TOPIC_MAP[v]);
  let aiPlan: RoadmapPlan | null = null;
  try {
    aiPlan = await generateJSON(
      roadmapPlanSchema,
      ROADMAP_SYSTEM,
      roadmapPrompt({
        role: user.targetRole,
        companyType: user.targetCompanyType,
        companies: user.targetCompanies ?? [],
        hoursPerDay: user.hoursPerDay,
        studyDays,
        weeks: weeksCount,
        allowedTopics: allowed.map((k) => ({ key: k, label: TOPIC_MAP[k].label, hasProject: Boolean(TOPIC_MAP[k].project) })),
        categoryScores: input.categoryScores,
        topicScores,
        leetcodeSolved: user.links?.leetcodeUsername
          ? (user.codingStats?.leetcodeSolved?.easy ?? 0) + (user.codingStats?.leetcodeSolved?.medium ?? 0) + (user.codingStats?.leetcodeSolved?.hard ?? 0)
          : null,
        githubRepos: user.links?.githubUsername ? (user.codingStats?.githubPublicRepos ?? 0) : null,
      }),
      6000,
    );
  } catch (e) {
    console.warn("[roadmap] AI plan failed, using rules", e);
  }
  const aiModules = aiPlan?.modules.filter((m) => allowed.includes(m.topic) && (m.kind !== "project" || TOPIC_MAP[m.topic].project));
  const modules = fitModules(aiModules?.length ? aiModules : rulesPlan(user, topicScores), studyDays, topicScores);

  // 2) Expand modules into dated days.
  const pools = await loadPools([...new Set(modules.map((m) => m.topic))]);
  const ctx: BuildCtx = { user, pools, minutes: dailyMinutes(user) };
  const queue: { m: ModulePlan; d: number }[] = modules.flatMap((m) => Array.from({ length: m.days }, (_, d) => ({ m, d })));

  const weeks: RoadmapWeek[] = [];
  for (let w = 0; w < weeksCount; w++) {
    const days: RoadmapDay[] = [];
    const weekTopics: string[] = [];
    const weekModules: ModulePlan[] = [];
    for (let i = w * 7; i < Math.min(totalDays, w * 7 + 7); i++) {
      const date = addDays(start, i);
      let tasks: NewTask[] = [];
      if (isRevisionDay(i)) {
        tasks = revisionDayTasks(ctx, weekTopics, w + 1);
      } else {
        const next = queue.shift();
        if (next) {
          tasks = moduleDayTasks(ctx, next.m, next.d);
          weekTopics.push(next.m.topic);
          if (!weekModules.includes(next.m)) weekModules.push(next.m);
        }
      }
      days.push({ _id: new Types.ObjectId(), date, tasks });
    }
    const uniqueTopics = [...new Set(weekTopics)];
    const ai = aiPlan?.weekThemes[w];
    const goals =
      ai?.goals?.length
        ? ai.goals
        : weekModules.map((m) =>
            m.kind === "project"
              ? `Ship the ${topicLabel(m.topic)} mini project to GitHub`
              : m.kind === "advanced"
                ? `Level up ${topicLabel(m.topic)} with harder problems`
                : `Clear the ${topicLabel(m.topic)} checkpoint`,
          );
    weeks.push({
      _id: new Types.ObjectId(),
      weekNumber: w + 1,
      theme: ai?.theme || (uniqueTopics.length ? uniqueTopics.map(topicLabel).slice(0, 2).join(" + ") : "Revision & mocks"),
      goals: goals.slice(0, 4),
      topics: uniqueTopics,
      days,
    });
  }

  await attachVideos(weeks);

  return {
    startDate: start,
    endDate: addDays(start, totalDays - 1),
    generatedBy: aiPlan ? "ai" : "rules",
    skillGapReport: {
      strengths: aiPlan?.strengths?.length ? aiPlan.strengths : input.skillGap.strengths,
      weaknesses: aiPlan?.weaknesses?.length ? aiPlan.weaknesses : input.skillGap.weaknesses,
      summary: aiPlan?.summary || input.skillGap.summary,
      readiness: input.skillGap.readiness,
    },
    weeks,
  };
}

/** Archives the active roadmap (keeping its history) and stores a new one. */
export async function createRoadmapForUser(input: BuildInput) {
  const userId = new Types.ObjectId(input.user._id);
  const prev = await Roadmap.findOne({ userId, status: "active" }).lean<RoadmapShape>();
  const mastered = new Set(input.masteredTopics ?? []);
  if (prev) {
    for (const w of prev.weeks) for (const d of w.days) for (const t of d.tasks) if (t.type === "quiz" && t.verification?.passed) mastered.add(t.topic);
  }
  const built = await buildRoadmap({ ...input, masteredTopics: [...mastered] });
  await Roadmap.updateMany({ userId, status: "active" }, { $set: { status: "archived" } });
  const doc = await Roadmap.create({ ...built, userId, status: "active", version: (prev?.version ?? 0) + 1 });
  return doc;
}

// ------------------------------------------------------------------ queries & mutations

export function findTask(roadmap: Pick<RoadmapShape, "weeks">, taskId: string) {
  for (const week of roadmap.weeks) {
    for (const day of week.days) {
      for (const t of day.tasks) {
        if (t._id.toString() === taskId) return { week, day, task: t };
      }
    }
  }
  return null;
}

export function isIncomplete(t: RoadmapTask) {
  return t.status === "pending" || t.status === "in_progress";
}

/**
 * Adaptive rescheduling. If any task is 2+ days overdue, all remaining work is
 * re-packed from today onward without exceeding the daily minute budget. Work
 * that no longer fits before the placement date is marked skipped. Returns the
 * number of tasks moved (0 when nothing needed to change).
 */
export function repackRoadmap(roadmap: RoadmapShape, minutesPerDay: number, opts: { force?: boolean; weekId?: string } = {}) {
  const today = todayDay();
  const todayKey = keyFromDay(today);
  const allDays = roadmap.weeks.flatMap((w) => w.days.map((d) => ({ week: w, day: d })));
  const scope = opts.weekId ? allDays.filter((x) => x.week._id.toString() === opts.weekId) : allDays;

  const overdue = scope.some(({ day }) => diffDays(today, day.date) >= 2 && day.tasks.some(isIncomplete));
  if (!overdue && !opts.force) return { moved: 0, dropped: 0 };

  const pending: RoadmapTask[] = [];
  for (const { day } of scope) {
    const keep: RoadmapTask[] = [];
    for (const t of day.tasks) {
      const isPastOrToday = keyFromDay(day.date) <= todayKey;
      if (isIncomplete(t) && !(t.status === "in_progress" && keyFromDay(day.date) === todayKey)) {
        if (isPastOrToday && keyFromDay(day.date) < todayKey) t.rescheduledFrom = t.rescheduledFrom ?? day.date;
        pending.push(t);
      } else keep.push(t);
    }
    day.tasks = keep;
  }

  const scopeStart = scope[0] ? keyFromDay(scope[0].day.date) : todayKey;
  // Overflow from a single week spills into the following weeks.
  const targets = allDays.filter(({ day }) => keyFromDay(day.date) >= todayKey && keyFromDay(day.date) >= scopeStart);
  let moved = 0;
  let ti = 0;
  for (const t of pending) {
    let placed = false;
    while (ti < targets.length) {
      const day = targets[ti].day;
      const used = day.tasks.filter((x) => x.status !== "skipped").reduce((s, x) => s + x.estimatedMinutes, 0);
      if (used === 0 || used + t.estimatedMinutes <= minutesPerDay) {
        day.tasks.push(t);
        placed = true;
        moved++;
        break;
      }
      ti++;
    }
    if (!placed) {
      t.status = "skipped";
      t.verification = { ...t.verification, evidence: "Dropped while rescheduling: not enough days left before your placement date." };
      const last = targets[targets.length - 1]?.day ?? scope[scope.length - 1]?.day;
      last?.tasks.push(t);
    }
  }
  const dropped = pending.length - moved;
  roadmap.lastRescheduledAt = new Date();
  return { moved, dropped };
}

/** Runs adaptive rescheduling for a user's active roadmap and notifies them. */
export async function rescheduleIfOverdue(userId: string, minutesPerDay: number) {
  const doc = await Roadmap.findOne({ userId: new Types.ObjectId(userId), status: "active" });
  if (!doc) return null;
  const result = repackRoadmap(doc as unknown as RoadmapShape, minutesPerDay);
  if (result.moved || result.dropped) {
    doc.markModified("weeks");
    await doc.save();
    await Notification.create({
      userId: doc.userId,
      title: "We rebalanced your roadmap",
      message:
        `You had tasks overdue by 2+ days, so ${result.moved} task(s) were spread across your upcoming days without going over your daily hours.` +
        (result.dropped ? ` ${result.dropped} low-priority task(s) didn't fit before your placement date and were skipped.` : ""),
      href: "/roadmap",
    });
  }
  return result;
}
