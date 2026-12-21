import { ok, parseBody, withAuth } from "@/lib/api";
import { logActivity } from "@/lib/services/progress";
import { loadTask, loadUser } from "@/lib/services/task-actions";
import { verifyTask } from "@/lib/services/verification";
import { verifySchema } from "@/lib/validators";

export const POST = withAuth<{ taskId: string }>(
  async (req, { userId }, { taskId }) => {
    const body = await parseBody(req, verifySchema);
    const [user, { doc, task }] = await Promise.all([loadUser(userId), loadTask(userId, taskId)]);
    if (task.status === "completed") return ok({ passed: true, alreadyCompleted: true, message: "This task is already complete." });

    task.startedAt = task.startedAt ?? new Date();
    const result = await verifyTask(user, task, body);
    if (task.type === "quiz" && result.score !== undefined) {
      await logActivity(userId, { quiz: { topic: task.topic, score: result.score } });
    }
    if (result.passed) {
      task.status = "completed";
      task.completedAt = new Date();
      task.verification.passed = true;
      task.verification.verifiedAt = new Date();
      task.verification.evidence = [body.link, result.message].filter(Boolean).join(" — ").slice(0, 1000);
      const elapsed = task.startedAt ? Math.round((Date.now() - new Date(task.startedAt).getTime()) / 60000) : task.estimatedMinutes;
      const minutes = Math.max(5, Math.min(elapsed, task.estimatedMinutes * 2, 240));
      await logActivity(userId, { tasks: 1, minutes });
    } else if (task.status === "pending") {
      task.status = "in_progress";
    }
    doc.markModified("weeks");
    await doc.save();
    return ok({ ...result, status: task.status });
  },
  { rateLimit: { key: "verify", limit: 60, windowSec: 3600 } },
);
