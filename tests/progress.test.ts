import { describe, expect, it } from "vitest";
import { computeStreak } from "@/lib/services/progress";

const days = (counts: number[]) => counts.map((count, i) => ({ date: `2026-01-${String(i + 1).padStart(2, "0")}`, count, minutes: 0 }));

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak(days([1, 0, 2, 1, 3]))).toEqual({ current: 3, best: 3 });
  });
  it("keeps the streak alive if today has no activity yet", () => {
    expect(computeStreak(days([1, 1, 1, 0]))).toEqual({ current: 3, best: 3 });
  });
  it("resets after a missed day", () => {
    expect(computeStreak(days([1, 1, 1, 1, 0, 0]))).toEqual({ current: 0, best: 4 });
  });
});
