import { Types } from "mongoose";
import { MockInterview } from "@/models/MockInterview";
import { ProgressLog } from "@/models/ProgressLog";
import { Resume, type ResumeShape } from "@/models/Resume";
import { Roadmap, type RoadmapShape } from "@/models/Roadmap";
import type { UserShape } from "@/models/User";
import { companyKind } from "@/models/constants";
import { TOPIC_MAP, topicLabel } from "../topics";

export type ReadinessKey = "dsa" | "aptitude" | "core" | "projects" | "resume" | "mocks";

export const READINESS_LABELS: Record<ReadinessKey, string> = {
  dsa: "DSA",
  aptitude: "Aptitude",
  core: "Core CS",
  projects: "Projects",
  resume: "Resume (ATS)",
  mocks: "Mock interviews",
};

const WEIGHTS: Record<"service" | "product", Record<ReadinessKey, number>> = {
  service: { aptitude: 0.3, dsa: 0.2, core: 0.2, projects: 0.1, resume: 0.1, mocks: 0.1 },
  product: { dsa: 0.4, core: 0.15, aptitude: 0.05, projects: 0.15, resume: 0.1, mocks: 0.15 },
};

const TIPS: Record<ReadinessKey, string> = {
  dsa: "Solve 2–3 LeetCode problems a day in your weakest DSA topic and pass its roadmap quiz.",
  aptitude: "Do a timed 20-question aptitude set daily (percentages, time & work, probability).",
  core: "Revise OS, DBMS and CN using your roadmap tasks, then pass the core-CS quizzes.",
  projects: "Finish a roadmap mini-project and push it to GitHub with a clear README.",
  resume: "Run the ATS checker against a real job description and fix the missing keywords.",
  mocks: "Take an AI mock interview (HR and technical) and work on the feedback.",
};

export interface ComponentScores {
  dsa: number;
  aptitude: number;
  core: number;
  projects: number;
  resume: number;
  mocks: number;
}

export interface CompanyReadiness {
  company: string;
  kind: "service" | "product";
  score: number;
  breakdown: { key: ReadinessKey; label: string; score: number; weight: number }[];
  actions: string[];
}

function avg(nums: number[]): number | null {
  const v = nums.filter((n) => Number.isFinite(n));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

function blend(parts: (number | null)[]): number {
  const v = parts.filter((p): p is number => p !== null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
}

export async function computeComponentScores(user: UserShape, roadmap?: RoadmapShape | null): Promise<ComponentScores> {
  const userId = new Types.ObjectId(user._id);
  const [logs, resumes, mocks, rm] = await Promise.all([
    ProgressLog.find({ userId }).select("quizScores").lean(),
    Resume.find({ userId }).select("atsHistory").lean<Pick<ResumeShape, "atsHistory">[]>(),
    MockInterview.find({ userId, status: "completed" }).select("feedback.overallScore").lean(),
    roadmap === undefined ? Roadmap.findOne({ userId, status: "active" }).lean<RoadmapShape>() : Promise.resolve(roadmap),
  ]);

  const diag = (user.diagnostic?.categoryScores ?? {}) as Record<string, number>;
  const quizByCat: Record<string, number[]> = { dsa: [], core: [], aptitude: [] };
  for (const l of logs) {
    for (const qs of l.quizScores ?? []) {
      const cat = TOPIC_MAP[qs.topic]?.category;
      if (cat && quizByCat[cat]) quizByCat[cat].push(qs.score);
    }
  }

  const lc = user.codingStats?.leetcodeSolved;
  const lcTotal = lc ? lc.easy + lc.medium * 1.5 + lc.hard * 2 : 0;
  const lcScore = user.links?.leetcodeUsername ? Math.min(100, Math.round((lcTotal / 250) * 100)) : null;

  let projectTasksDone = 0;
  for (const w of rm?.weeks ?? []) for (const d of w.days) for (const t of d.tasks) if (t.type === "project" && t.status === "completed") projectTasksDone++;
  const repoScore = Math.min(60, (user.codingStats?.githubPublicRepos ?? 0) * 10);

  const atsScores = resumes.flatMap((r) => (r.atsHistory ?? []).map((h) => h.score));
  const mockScores = mocks.map((m) => m.feedback?.overallScore ?? 0);

  return {
    dsa: blend([diag.dsa ?? null, avg(quizByCat.dsa), lcScore]),
    aptitude: blend([diag.aptitude ?? null, avg(quizByCat.aptitude)]),
    core: blend([diag.core ?? null, avg(quizByCat.core)]),
    projects: Math.min(100, projectTasksDone * 30 + repoScore),
    resume: atsScores.length ? Math.max(...atsScores.slice(-5)) : 0,
    mocks: mockScores.length ? Math.round(avg(mockScores.slice(-5)) ?? 0) : 0,
  };
}

export function readinessFor(company: string, scores: ComponentScores): CompanyReadiness {
  const kind = companyKind(company);
  const weights = WEIGHTS[kind];
  const breakdown = (Object.keys(weights) as ReadinessKey[])
    .map((key) => ({ key, label: READINESS_LABELS[key], score: scores[key], weight: weights[key] }))
    .sort((a, b) => b.weight - a.weight);
  const score = Math.round(breakdown.reduce((s, b) => s + b.score * b.weight, 0));
  const actions = [...breakdown]
    .sort((a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight)
    .slice(0, 3)
    .filter((b) => b.score < 85)
    .map((b) => TIPS[b.key]);
  return { company, kind, score, breakdown, actions };
}

export function targetCompaniesFor(user: Pick<UserShape, "targetCompanies" | "targetCompanyType">): string[] {
  if (user.targetCompanies?.length) return user.targetCompanies.slice(0, 6);
  if (user.targetCompanyType === "service") return ["TCS", "Infosys"];
  if (user.targetCompanyType === "product") return ["Amazon", "Microsoft"];
  return ["TCS", "Amazon"];
}

export interface SkillGapReport {
  strengths: string[];
  weaknesses: string[];
  summary: string;
  readiness: { company: string; score: number }[];
}

/** Rule-based skill gap report from the diagnostic, coding stats and repos. */
export function buildSkillGap(
  user: UserShape,
  topicScores: Record<string, number>,
  categoryScores: Record<string, number>,
  scores: ComponentScores,
): SkillGapReport {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  for (const [topic, s] of Object.entries(topicScores)) {
    if (s >= 70) strengths.push(topicLabel(topic));
    else if (s < 50) weaknesses.push(topicLabel(topic));
  }
  const lc = user.codingStats?.leetcodeSolved;
  const lcTotal = lc ? lc.easy + lc.medium + lc.hard : 0;
  if (user.links?.leetcodeUsername) {
    if (lcTotal >= 200) strengths.push(`Problem solving (${lcTotal} LeetCode problems solved)`);
    else if (lcTotal < 50) weaknesses.push(`Problem-solving volume (only ${lcTotal} LeetCode problems solved)`);
  }
  const repos = user.codingStats?.githubPublicRepos ?? 0;
  if (repos >= 4) strengths.push(`Project portfolio (${repos} public repos)`);
  else weaknesses.push(repos ? `Thin project portfolio (${repos} public repos)` : "No public projects on GitHub yet");

  const companies = targetCompaniesFor(user);
  const readiness = companies.map((c) => ({ company: c, score: readinessFor(c, scores).score }));
  const best = Object.entries(categoryScores).sort((a, b) => b[1] - a[1])[0];
  const worst = Object.entries(categoryScores).sort((a, b) => a[1] - b[1])[0];
  const label: Record<string, string> = { dsa: "DSA", core: "core CS", aptitude: "aptitude", role: "role-specific skills" };
  const summary =
    best && worst
      ? `You're strongest in ${label[best[0]] ?? best[0]} (${best[1]}%) and need the most work on ${label[worst[0]] ?? worst[0]} (${worst[1]}%). Your roadmap front-loads your weak areas and ends every module with a hands-on checkpoint.`
      : "Your roadmap is tailored to your target role and companies.";

  return { strengths: strengths.slice(0, 8), weaknesses: weaknesses.slice(0, 8), summary, readiness };
}
