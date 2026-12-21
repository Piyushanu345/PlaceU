import { ApiError, ok, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { InterviewExperience } from "@/models/InterviewExperience";

export const POST = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const me = oid(userId);
  const postId = oid(id);
  // Atomic toggle: add if absent, otherwise remove.
  let doc = await InterviewExperience.findOneAndUpdate(
    { _id: postId, moderationStatus: "approved", upvoterIds: { $ne: me } },
    { $addToSet: { upvoterIds: me }, $inc: { upvotes: 1 } },
    { new: true },
  );
  let upvoted = true;
  if (!doc) {
    doc = await InterviewExperience.findOneAndUpdate({ _id: postId, upvoterIds: me }, { $pull: { upvoterIds: me }, $inc: { upvotes: -1 } }, { new: true });
    upvoted = false;
  }
  if (!doc) throw new ApiError(404, "not_found", "Post not found.");
  return ok({ upvoted, upvotes: doc.upvotes });
});
