import { ok, withAuth } from "@/lib/api";
import { loadTask } from "@/lib/services/task-actions";

export const POST = withAuth<{ taskId: string }>(async (_req, { userId }, { taskId }) => {
  const { doc, task } = await loadTask(userId, taskId);
  if (task.status === "completed") return ok({ status: task.status });
  task.status = task.status === "skipped" ? "pending" : "skipped";
  doc.markModified("weeks");
  await doc.save();
  return ok({ status: task.status });
});
