import { Types } from "mongoose";
import { User, type UserShape } from "@/models/User";
import type { OnboardingInput, SettingsInput } from "../validators";
import { dayFromKey } from "../utils/dates";
import { gradeDiagnostic } from "./diagnostic";
import { fetchGithubRepos, fetchLeetCodeStats } from "./external";
import { buildSkillGap, computeComponentScores } from "./readiness";
import { createRoadmapForUser } from "./roadmap";

/** Pulls LeetCode and GitHub stats. Failures are tolerated and leave old values. */
export async function syncCodingStats(userId: string, links: { leetcodeUsername?: string; githubUsername?: string }) {
  const [lc, gh] = await Promise.all([
    links.leetcodeUsername ? fetchLeetCodeStats(links.leetcodeUsername, true) : Promise.resolve(null),
    links.githubUsername ? fetchGithubRepos(links.githubUsername, true) : Promise.resolve(null),
  ]);
  const set: Record<string, unknown> = { "codingStats.syncedAt": new Date() };
  if (lc) set["codingStats.leetcodeSolved"] = { easy: lc.easy, medium: lc.medium, hard: lc.hard };
  if (gh) set["codingStats.githubPublicRepos"] = gh.filter((r) => !r.fork).length;
  if (!links.leetcodeUsername) set["codingStats.leetcodeSolved"] = { easy: 0, medium: 0, hard: 0 };
  if (!links.githubUsername) set["codingStats.githubPublicRepos"] = 0;
  await User.updateOne({ _id: new Types.ObjectId(userId) }, { $set: set });
  return { leetcode: Boolean(lc), github: Boolean(gh) };
}

export async function completeOnboarding(userId: string, input: OnboardingInput) {
  const graded = await gradeDiagnostic(input.targets.targetRole, input.answers);
  const categoryScores: Record<string, number> = { ...graded.categoryScores };
  for (const [k, v] of Object.entries(graded.topicScores)) categoryScores[`topic:${k}`] = v;

  await User.updateOne(
    { _id: new Types.ObjectId(userId) },
    {
      $set: {
        ...input.profile,
        ...input.targets,
        placementDate: dayFromKey(input.schedule.placementDate),
        hoursPerDay: input.schedule.hoursPerDay,
        links: input.links,
        diagnostic: { categoryScores, completedAt: new Date() },
      },
    },
  );
  const sync = await syncCodingStats(userId, input.links);
  const user = await User.findById(userId).lean<UserShape>();
  if (!user) throw new Error("User not found");

  const scores = await computeComponentScores(user, null);
  const skillGap = buildSkillGap(user, graded.topicScores, graded.categoryScores, scores);
  const roadmap = await createRoadmapForUser({ user, topicScores: graded.topicScores, categoryScores: graded.categoryScores, skillGap });
  await User.updateOne({ _id: user._id }, { $set: { onboardingCompleted: true } });
  return { roadmapId: roadmap._id.toString(), sync, generatedBy: roadmap.generatedBy };
}

export async function updateSettings(userId: string, input: SettingsInput) {
  const { links, placementDate, ...rest } = input;
  await User.updateOne(
    { _id: new Types.ObjectId(userId) },
    { $set: { ...rest, links, placementDate: dayFromKey(placementDate) } },
  );
  await syncCodingStats(userId, links);
}

/** Rebuilds the roadmap from today using the stored diagnostic + latest progress. */
export async function regenerateRoadmap(userId: string) {
  const user = await User.findById(userId).lean<UserShape>();
  if (!user) throw new Error("User not found");
  const diag = (user.diagnostic?.categoryScores ?? {}) as Record<string, number>;
  const topicScores: Record<string, number> = {};
  const categoryScores: Record<string, number> = {};
  for (const [k, v] of Object.entries(diag)) {
    if (k.startsWith("topic:")) topicScores[k.slice(6)] = v;
    else categoryScores[k] = v;
  }
  const scores = await computeComponentScores(user);
  const skillGap = buildSkillGap(user, topicScores, categoryScores, scores);
  return createRoadmapForUser({ user, topicScores, categoryScores, skillGap });
}
