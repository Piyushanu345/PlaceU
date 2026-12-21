import { ApiError, ok, parseBody, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { reportSchema } from "@/lib/validators";
import { InterviewExperience } from "@/models/InterviewExperience";

const FLAG_THRESHOLD = 3;

export const POST = withAuth<{ id: string }>(
  async (req, { userId }, { id }) => {
    const body = await parseBody(req, reportSchema);
    const me = oid(userId);
    const doc = await InterviewExperience.findOneAndUpdate(
      { _id: oid(id), "reports.userId": { $ne: me } },
      { $push: { reports: { userId: me, reason: body.reason, at: new Date() } } },
      { new: true },
    );
    if (!doc) throw new ApiError(409, "already_reported", "You've already reported this post.");
    if (doc.reports.length >= FLAG_THRESHOLD && doc.moderationStatus === "approved") {
      doc.moderationStatus = "flagged";
      await doc.save();
    }
    return ok({ reported: true });
  },
  { rateLimit: { key: "community:report", limit: 20, windowSec: 3600 } },
);
