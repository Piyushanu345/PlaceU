import { ApiError, ok, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { loadUser } from "@/lib/services/task-actions";
import { InterviewExperience } from "@/models/InterviewExperience";

export const DELETE = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const doc = await InterviewExperience.findById(oid(id));
  if (!doc) throw new ApiError(404, "not_found", "Post not found.");
  if (!doc.authorId.equals(oid(userId)) && (await loadUser(userId)).role !== "admin") throw new ApiError(403, "forbidden", "You can only delete your own posts.");
  await doc.deleteOne();
  return ok({ deleted: true });
});
