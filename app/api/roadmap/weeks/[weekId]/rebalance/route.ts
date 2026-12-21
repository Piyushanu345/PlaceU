import { Types } from "mongoose";
import { ApiError, ok, withAuth } from "@/lib/api";
import { dailyMinutes, repackRoadmap } from "@/lib/services/roadmap";
import { loadUser } from "@/lib/services/task-actions";
import { Roadmap, type RoadmapShape } from "@/models/Roadmap";

export const POST = withAuth<{ weekId: string }>(async (_req, { userId }, { weekId }) => {
  if (!Types.ObjectId.isValid(weekId)) throw new ApiError(400, "invalid_id", "Invalid week id.");
  const user = await loadUser(userId);
  const doc = await Roadmap.findOne({ userId: new Types.ObjectId(userId), status: "active" });
  if (!doc) throw new ApiError(404, "no_roadmap", "No active roadmap.");
  if (!doc.weeks.some((w) => w._id.toString() === weekId)) throw new ApiError(404, "not_found", "Week not found.");
  const result = repackRoadmap(doc as unknown as RoadmapShape, dailyMinutes(user), { force: true, weekId });
  doc.markModified("weeks");
  await doc.save();
  return ok(result);
});
