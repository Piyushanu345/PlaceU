import { Types } from "mongoose";
import { Application } from "@/models/Application";
import { Notification } from "@/models/Notification";
import { Roadmap, type RoadmapShape } from "@/models/Roadmap";
import { User, type UserShape } from "@/models/User";
import { generateJSON } from "../ai/client";
import { WEEKLY_SYSTEM, weeklyPrompt, weeklyReviewSchema } from "../ai/prompts/weekly-review";
import { topicLabel } from "../topics";
import { addDays, diffDays, formatDate, keyFromDay, todayDay } from "../utils/dates";
import { sendEmail } from "./email";
import { syncCodingStats } from "./onboarding";
import { computeStreak, getActivity } from "./progress";
import { dailyMinutes, rescheduleIfOverdue } from "./roadmap";
import { fetchLeetCodeStats, solvedForTopic } from "./external";

/** Nightly: sync stats, auto-verify LeetCode tasks, reschedule overdue work. */
export async function nightlyForUser(userId: string) {
  const user = await User.findById(userId).lean<UserShape>();
  if (!user?.onboardingCompleted) return;
  await syncCodingStats(userId, user.links ?? {});
  if (user.links?.leetcodeUsername) {
    const stats = await fetchLeetCodeStats(user.links.leetcodeUsername, true);
    const doc = await Roadmap.findOne({ userId: user._id, status: "active" });
    if (stats && doc) {
      let changed = false;
      for (const w of doc.weeks)
        for (const d of w.days)
          for (const t of d.tasks) {
            if (t.status !== "in_progress" || t.verification.method !== "leetcode" || t.verification.baseline === undefined) continue;
            if (solvedForTopic(stats, t.topic) > t.verification.baseline) {
              t.status = "completed";
              t.completedAt = new Date();
              t.verification.passed = true;
              t.verification.verifiedAt = new Date();
              t.verification.evidence = "Auto-verified overnight from LeetCode stats.";
              changed = true;
            }
          }
      if (changed) {
        doc.markModified("weeks");
        await doc.save();
      }
    }
  }
  await rescheduleIfOverdue(userId, dailyMinutes(user));
}

export async function activeUserIds(): Promise<string[]> {
  const users = await User.find({ onboardingCompleted: true }).select("_id").lean();
  return users.map((u) => u._id.toString());
}

/** Weekly review email (Sunday evening IST). */
export async function weeklyReviewForUser(userId: string) {
  const user = await User.findById(userId).lean<UserShape>();
  if (!user?.onboardingCompleted) return;
  const roadmap = await Roadmap.findOne({ userId: user._id, status: "active" }).lean<RoadmapShape>();
  if (!roadmap) return;
  const today = todayDay();
  const weekAgo = keyFromDay(addDays(today, -6));
  const todayKey = keyFromDay(today);
  const nextKey = keyFromDay(addDays(today, 7));
  let completed = 0;
  let total = 0;
  const overdue = new Set<string>();
  const next = new Set<string>();
  for (const w of roadmap.weeks)
    for (const d of w.days) {
      const k = keyFromDay(d.date);
      for (const t of d.tasks) {
        if (k >= weekAgo && k <= todayKey && t.status !== "skipped") {
          total++;
          if (t.status === "completed") completed++;
          else if (k < todayKey) overdue.add(topicLabel(t.topic));
        }
        if (k > todayKey && k <= nextKey && t.topic !== "hr") next.add(topicLabel(t.topic));
      }
    }
  const streak = computeStreak(await getActivity(userId, 60)).current;
  const daysLeft = user.placementDate ? Math.max(0, diffDays(new Date(user.placementDate), today)) : 0;
  const input = { name: user.name || "there", completed, total, streak, overdueTopics: [...overdue], nextTopics: [...next], daysLeft };
  const ai = await generateJSON(weeklyReviewSchema, WEEKLY_SYSTEM, weeklyPrompt(input), 700);
  const review = ai ?? {
    headline: completed >= total * 0.8 ? "What a week! 🔥" : completed > 0 ? "Solid progress this week" : "Let's get back on track",
    completed: `You completed ${completed} of ${total} tasks this week${streak ? ` and you're on a ${streak}-day streak` : ""}.`,
    slipping: overdue.size ? `These topics are slipping: ${[...overdue].join(", ")}. We'll fold them into next week.` : "Nothing is slipping. Great consistency!",
    focus: [...next].slice(0, 3).map((t) => `Clear the ${t} tasks`),
  };
  await Notification.create({ userId: user._id, title: `Weekly review: ${review.headline}`, message: `${review.completed} ${review.slipping}`, href: "/dashboard" });
  await sendEmail(
    user.email,
    `Your PlaceU weekly review: ${review.headline}`,
    review.headline,
    [review.completed, review.slipping, review.focus.length ? `Focus next week: ${review.focus.join("; ")}.` : "", daysLeft ? `${daysLeft} days to go until placements.` : ""].filter(Boolean),
    { label: "Open my roadmap", href: "/roadmap" },
  );
}

/** Daily: remind users of application deadlines in the next 3 days. */
export async function sendDeadlineReminders() {
  const today = todayDay();
  const soon = addDays(today, 3);
  const apps = await Application.find({
    deadline: { $gte: today, $lte: soon },
    stage: { $in: ["wishlist", "applied", "oa"] },
    reminderSentAt: { $exists: false },
  }).lean();
  const byUser = new Map<string, typeof apps>();
  for (const a of apps) byUser.set(a.userId.toString(), [...(byUser.get(a.userId.toString()) ?? []), a]);
  for (const [uid, list] of byUser) {
    const user = await User.findById(uid).select("email name").lean();
    if (!user) continue;
    const lines = list.map((a) => `${a.company}${a.role ? ` (${a.role})` : ""}: due ${formatDate(a.deadline)}`);
    await Notification.create({ userId: new Types.ObjectId(uid), title: "Upcoming application deadlines", message: lines.join(" · "), href: "/applications" });
    await sendEmail(user.email, "Application deadlines coming up", "Don't miss these deadlines", lines, { label: "Open tracker", href: "/applications" });
    await Application.updateMany({ _id: { $in: list.map((a) => a._id) } }, { $set: { reminderSentAt: new Date() } });
  }
  return { reminded: byUser.size };
}
