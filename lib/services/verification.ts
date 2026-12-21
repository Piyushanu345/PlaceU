import { Types } from "mongoose";
import { MockInterview } from "@/models/MockInterview";
import { Quiz, type QuizShape } from "@/models/Quiz";
import type { RoadmapTask } from "@/models/Roadmap";
import type { UserShape } from "@/models/User";
import { generateJSON, isAIEnabled } from "../ai/client";
import { REVIEW_SYSTEM, reviewPrompt, reviewSchema } from "../ai/prompts/verification";
import { topicLabel } from "../topics";
import { fetchGithubRepos, fetchLeetCodeStats, solvedForTopic } from "./external";
import { ensureSeeded } from "./seed";

export const QUIZ_PASS_PERCENT = 70;
export const QUIZ_LENGTH = 5;

export interface VerifyPayload {
  answers?: { questionId: string; answerIndex: number }[];
  link?: string;
  writeup?: string;
}

export interface VerifyResult {
  passed: boolean;
  message: string;
  score?: number;
  details?: { questionId: string; correct: boolean; correctIndex: number; explanation: string }[];
}

export async function getQuizQuestions(topic: string) {
  await ensureSeeded();
  const quiz = await Quiz.findOne({ topic }).lean<QuizShape>();
  if (!quiz) return null;
  const shuffled = [...quiz.questions].sort(() => Math.random() - 0.5).slice(0, QUIZ_LENGTH);
  return {
    topic,
    label: topicLabel(topic),
    questions: shuffled.map((q) => ({ id: q._id.toString(), prompt: q.prompt, options: q.options })),
  };
}

export async function gradeQuiz(topic: string, answers: { questionId: string; answerIndex: number }[]): Promise<VerifyResult> {
  const quiz = await Quiz.findOne({ topic }).lean<QuizShape>();
  if (!quiz) return { passed: false, message: "No quiz is available for this topic yet." };
  const unique = [...new Map(answers.map((a) => [a.questionId, a])).values()];
  if (unique.length < Math.min(QUIZ_LENGTH, quiz.questions.length)) {
    return { passed: false, message: `Answer all ${QUIZ_LENGTH} questions before submitting.` };
  }
  const byId = new Map(quiz.questions.map((q) => [q._id.toString(), q]));
  const details: NonNullable<VerifyResult["details"]> = [];
  for (const a of unique) {
    const q = byId.get(a.questionId);
    if (!q) continue;
    details.push({ questionId: a.questionId, correct: q.correctIndex === a.answerIndex, correctIndex: q.correctIndex, explanation: q.explanation });
  }
  if (!details.length) return { passed: false, message: "Those answers don't match this quiz. Reload and try again." };
  const score = Math.round((details.filter((d) => d.correct).length / details.length) * 100);
  const passed = score >= QUIZ_PASS_PERCENT;
  return {
    passed,
    score,
    details,
    message: passed ? `You scored ${score}%. Checkpoint cleared!` : `You scored ${score}%. You need ${QUIZ_PASS_PERCENT}% to pass. Review the explanations and try again.`,
  };
}

const TRUSTED_HOSTS = ["github.com", "leetcode.com", "gist.github.com", "geeksforgeeks.org", "hackerrank.com", "codeforces.com", "kaggle.com", "colab.research.google.com", "codesandbox.io", "stackblitz.com", "replit.com", "codechef.com", "vercel.app", "netlify.app"];

function linkHost(link: string): string | null {
  try {
    const u = new URL(link);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

async function manualReview(task: RoadmapTask, payload: VerifyPayload): Promise<VerifyResult> {
  const link = (payload.link ?? "").trim();
  const writeup = (payload.writeup ?? "").trim();
  const host = link ? linkHost(link) : null;
  if (link && !host) return { passed: false, message: "That link doesn't look like a valid URL." };
  if (!link && writeup.length < 20) return { passed: false, message: "Add a link to your work or a short write-up of your approach." };

  if (isAIEnabled()) {
    const review = await generateJSON(
      reviewSchema,
      REVIEW_SYSTEM,
      reviewPrompt({ title: task.title, topic: topicLabel(task.topic), description: task.description ?? "", link, writeup }),
      600,
    );
    if (review) return { passed: review.passed, message: review.feedback };
  }

  const words = writeup.split(/\s+/).filter(Boolean).length;
  const trusted = host ? TRUSTED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) : false;
  if ((trusted && words >= 10) || words >= 40) {
    return { passed: true, message: "Nice work, submission accepted. Keep notes on the patterns you used; they're gold for revision." };
  }
  if (trusted) return { passed: false, message: "Link received! Add 1–2 sentences on your approach (what pattern did you use and why?) to complete the task." };
  return {
    passed: false,
    message: "Add a bit more detail: link your code (GitHub, LeetCode, Colab…) or explain your approach in at least 40 words.",
  };
}

/** Called when a task is started: snapshots baselines needed for verification. */
export async function onTaskStart(user: UserShape, task: RoadmapTask) {
  task.status = task.status === "completed" ? task.status : "in_progress";
  task.startedAt = task.startedAt ?? new Date();
  if (task.verification.method === "leetcode" && task.verification.baseline === undefined) {
    const stats = await fetchLeetCodeStats(user.links.leetcodeUsername, true);
    if (stats) task.verification.baseline = solvedForTopic(stats, task.topic);
  }
}

export async function verifyTask(user: UserShape, task: RoadmapTask, payload: VerifyPayload): Promise<VerifyResult> {
  if (task.type === "mock") {
    const since = task.startedAt ?? new Date(Date.now() - 7 * 86_400_000);
    const done = await MockInterview.exists({ userId: new Types.ObjectId(user._id), status: "completed", updatedAt: { $gte: since } });
    return done
      ? { passed: true, message: "Mock interview completed. Great job showing up!" }
      : { passed: false, message: "Finish a mock interview first (Interviews → start a mock), then come back to complete this task." };
  }

  switch (task.verification.method) {
    case "quiz":
      return gradeQuiz(task.topic, payload.answers ?? []);

    case "leetcode": {
      const username = user.links?.leetcodeUsername;
      if (!username) return manualReview(task, payload);
      const stats = await fetchLeetCodeStats(username, true);
      if (!stats) {
        // LeetCode is unreachable: fall back to a manual review so students are never blocked.
        if (payload.link || payload.writeup) return manualReview(task, payload);
        return { passed: false, message: "We couldn't reach LeetCode right now. Paste a submission link instead, or try again in a few minutes." };
      }
      const now = solvedForTopic(stats, task.topic);
      if (task.verification.baseline === undefined) {
        task.verification.baseline = now;
        return { passed: false, message: `We've recorded your current ${topicLabel(task.topic)} count (${now}). Solve a problem on LeetCode, then verify again.` };
      }
      if (now > task.verification.baseline) {
        return { passed: true, message: `Verified: +${now - task.verification.baseline} ${topicLabel(task.topic)} problem(s) solved on LeetCode.` };
      }
      return { passed: false, message: `No new accepted ${topicLabel(task.topic)} submissions yet (still ${now}). LeetCode can take a few minutes to update.` };
    }

    case "github": {
      const username = user.links?.githubUsername;
      if (!username) return manualReview(task, payload);
      const repos = await fetchGithubRepos(username, true);
      if (!repos) {
        if (payload.link) return manualReview(task, payload);
        return { passed: false, message: "We couldn't reach GitHub right now. Paste your repo link, or try again later." };
      }
      const since = (task.startedAt ? new Date(task.startedAt) : new Date(Date.now() - 14 * 86_400_000)).getTime() - 3 * 86_400_000;
      const candidates = repos.filter((r) => !r.fork && new Date(r.pushedAt).getTime() >= since);
      const link = (payload.link ?? "").trim().replace(/\/$/, "").toLowerCase();
      const match = link ? candidates.find((r) => r.url.toLowerCase() === link) : candidates[0];
      if (match) return { passed: true, message: `Verified: found recent commits in ${match.name}.` };
      if (link) return { passed: false, message: "That repo isn't public on your GitHub account, or has no recent commits." };
      return { passed: false, message: `No recently pushed repos on github.com/${username}. Push your project, then verify again.` };
    }

    case "manual_review":
      return manualReview(task, payload);

    default:
      return { passed: true, message: "Task completed." };
  }
}
