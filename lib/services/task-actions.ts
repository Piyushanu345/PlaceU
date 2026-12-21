import { Types } from "mongoose";
import { Roadmap, type RoadmapShape, type RoadmapTask } from "@/models/Roadmap";
import { User, type UserShape } from "@/models/User";
import { ApiError } from "../api";
import { findTask } from "./roadmap";

export async function loadUser(userId: string): Promise<UserShape> {
  const user = await User.findById(userId).lean<UserShape>();
  if (!user) throw new ApiError(404, "not_found", "Account not found.");
  return user;
}

/** Loads the user's active roadmap document and the task, enforcing ownership. */
export async function loadTask(userId: string, taskId: string) {
  if (!Types.ObjectId.isValid(taskId)) throw new ApiError(400, "invalid_id", "Invalid task id.");
  const doc = await Roadmap.findOne({ userId: new Types.ObjectId(userId), status: "active" });
  if (!doc) throw new ApiError(404, "no_roadmap", "You don't have an active roadmap yet.");
  const found = findTask(doc as unknown as RoadmapShape, taskId);
  if (!found) throw new ApiError(404, "not_found", "Task not found in your roadmap.");
  return { doc, task: found.task as RoadmapTask, day: found.day, week: found.week };
}
