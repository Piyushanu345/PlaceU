import { ok, withAuth } from "@/lib/api";
import { loadTask, loadUser } from "@/lib/services/task-actions";
import { onTaskStart } from "@/lib/services/verification";

export const POST = withAuth<{ taskId: string }>(async (_req, { userId }, { taskId }) => {
  const [user, { doc, task }] = await Promise.all([loadUser(userId), loadTask(userId, taskId)]);
  await onTaskStart(user, task);
  doc.markModified("weeks");
  await doc.save();
  return ok({ status: task.status, startedAt: task.startedAt });
});
