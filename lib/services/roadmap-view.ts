import { Types } from "mongoose";
import { Resource, type ResourceShape } from "@/models/Resource";
import { Roadmap, type RoadmapShape, type RoadmapTask } from "@/models/Roadmap";
import type { UserShape } from "@/models/User";
import { keyFromDay, todayDay } from "../utils/dates";
import { dailyMinutes, rescheduleIfOverdue } from "./roadmap";

/** Active roadmap, after running adaptive rescheduling if anything is 2+ days overdue. */
export async function loadActiveRoadmap(user: UserShape): Promise<RoadmapShape | null> {
  try {
    await rescheduleIfOverdue(user._id.toString(), dailyMinutes(user));
  } catch (e) {
    console.warn("[roadmap] reschedule failed", e);
  }
  return Roadmap.findOne({ userId: new Types.ObjectId(user._id), status: "active" }).lean<RoadmapShape>();
}

export function todaysTasks(roadmap: RoadmapShape | null): { tasks: RoadmapTask[]; weekNumber: number; theme: string } {
  const key = keyFromDay(todayDay());
  for (const w of roadmap?.weeks ?? []) {
    for (const d of w.days) {
      if (keyFromDay(d.date) === key) return { tasks: d.tasks, weekNumber: w.weekNumber, theme: w.theme };
    }
  }
  return { tasks: [], weekNumber: 0, theme: "" };
}

export async function resourcesById(ids: Types.ObjectId[]): Promise<Map<string, ResourceShape>> {
  if (!ids.length) return new Map();
  const list = await Resource.find({ _id: { $in: ids } }).lean<ResourceShape[]>();
  return new Map(list.map((r) => [r._id.toString(), r]));
}
