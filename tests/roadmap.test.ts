import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { repackRoadmap } from "@/lib/services/roadmap";
import { addDays, keyFromDay, todayDay } from "@/lib/utils/dates";
import type { RoadmapShape, RoadmapTask } from "@/models/Roadmap";

function task(title: string, minutes: number, status: RoadmapTask["status"] = "pending"): RoadmapTask {
  return { _id: new Types.ObjectId(), title, topic: "arrays", type: "practice", estimatedMinutes: minutes, resourceIds: [], youtubeVideos: [], status, verification: { method: "none", passed: false } };
}

function roadmap(days: { offset: number; tasks: RoadmapTask[] }[]): RoadmapShape {
  return {
    userId: new Types.ObjectId(),
    status: "active",
    startDate: addDays(todayDay(), days[0].offset),
    endDate: addDays(todayDay(), days[days.length - 1].offset),
    version: 1,
    generatedBy: "rules",
    skillGapReport: { strengths: [], weaknesses: [], summary: "", readiness: [] },
    weeks: [{ _id: new Types.ObjectId(), weekNumber: 1, theme: "t", goals: [], topics: [], days: days.map((d) => ({ _id: new Types.ObjectId(), date: addDays(todayDay(), d.offset), tasks: d.tasks })) }],
  };
}

describe("repackRoadmap (adaptive rescheduling)", () => {
  it("does nothing when nothing is 2+ days overdue", () => {
    const r = roadmap([{ offset: -1, tasks: [task("a", 60)] }, { offset: 0, tasks: [] }, { offset: 1, tasks: [] }]);
    expect(repackRoadmap(r, 120)).toEqual({ moved: 0, dropped: 0 });
  });

  it("moves overdue work forward without exceeding the daily budget", () => {
    const r = roadmap([
      { offset: -3, tasks: [task("old1", 60), task("done", 60, "completed")] },
      { offset: -2, tasks: [task("old2", 60)] },
      { offset: 0, tasks: [task("today", 60)] },
      { offset: 1, tasks: [task("tomorrow", 60)] },
      { offset: 2, tasks: [] },
      { offset: 3, tasks: [] },
    ]);
    const res = repackRoadmap(r, 120);
    expect(res.moved).toBe(4);
    expect(res.dropped).toBe(0);
    const todayKey = keyFromDay(todayDay());
    for (const d of r.weeks[0].days) {
      const used = d.tasks.filter((t) => t.status !== "completed").reduce((s, t) => s + t.estimatedMinutes, 0);
      if (keyFromDay(d.date) >= todayKey) expect(used).toBeLessThanOrEqual(120);
    }
    // completed task stays on its original day
    expect(r.weeks[0].days[0].tasks.map((t) => t.title)).toEqual(["done"]);
    // order preserved
    const order = r.weeks[0].days.flatMap((d) => d.tasks.map((t) => t.title)).filter((t) => t !== "done");
    expect(order).toEqual(["old1", "old2", "today", "tomorrow"]);
  });

  it("skips work that no longer fits before the end date", () => {
    const r = roadmap([
      { offset: -2, tasks: [task("a", 100), task("b", 100), task("c", 100)] },
      { offset: 0, tasks: [] },
    ]);
    const res = repackRoadmap(r, 120);
    expect(res.moved).toBe(1);
    expect(res.dropped).toBe(2);
    expect(r.weeks[0].days.flatMap((d) => d.tasks).filter((t) => t.status === "skipped")).toHaveLength(2);
  });
});
