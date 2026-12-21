import { ApiError, ok, parseBody, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { loadUser } from "@/lib/services/task-actions";
import { moderationSchema } from "@/lib/validators";
import { InterviewExperience } from "@/models/InterviewExperience";

export const POST = withAuth<{ id: string }>(async (req, { userId }, { id }) => {
  if ((await loadUser(userId)).role !== "admin") throw new ApiError(403, "forbidden", "Admins only.");
  const body = await parseBody(req, moderationSchema);
  const doc = await InterviewExperience.findById(oid(id));
  if (!doc) throw new ApiError(404, "not_found", "Post not found.");
  doc.moderationStatus = body.action === "approve" ? "approved" : "removed";
  if (body.action === "approve") doc.reports = [];
  await doc.save();
  return ok({ moderationStatus: doc.moderationStatus });
});
