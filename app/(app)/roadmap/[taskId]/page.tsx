import { Types } from "mongoose";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TaskDetail } from "@/components/features/roadmap/task-detail";
import { findTask } from "@/lib/services/roadmap";
import { resourcesById } from "@/lib/services/roadmap-view";
import { youtubeSearchUrl } from "@/lib/services/external";
import { requireUser } from "@/lib/session";
import { topicLabel } from "@/lib/topics";
import { serialize } from "@/lib/utils/serialize";
import { Roadmap, type RoadmapShape } from "@/models/Roadmap";

export const metadata: Metadata = { title: "Task" };

export default async function TaskPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  if (!Types.ObjectId.isValid(taskId)) notFound();
  const user = await requireUser();
  const roadmap = await Roadmap.findOne({ userId: new Types.ObjectId(user._id), status: "active" }).lean<RoadmapShape>();
  if (!roadmap) notFound();
  const found = findTask(roadmap, taskId);
  if (!found) notFound();
  const { task, day, week } = found;
  const res = await resourcesById(task.resourceIds);
  const resources = task.resourceIds.map((id) => res.get(id.toString())).filter((r) => r !== undefined);

  return (
    <TaskDetail
      task={serialize({
        id: task._id.toString(),
        title: task.title,
        topic: task.topic,
        topicLabel: task.topic === "hr" ? "HR interview" : topicLabel(task.topic),
        type: task.type,
        description: task.description ?? "",
        estimatedMinutes: task.estimatedMinutes,
        status: task.status,
        startedAt: task.startedAt ? new Date(task.startedAt).toISOString() : null,
        verification: { method: task.verification.method, passed: task.verification.passed, evidence: task.verification.evidence ?? "" },
        youtubeVideos: task.youtubeVideos ?? [],
        youtubeSearch: task.searchQuery ? youtubeSearchUrl(task.searchQuery) : null,
        date: new Date(day.date).toISOString(),
        weekNumber: week.weekNumber,
        weekTheme: week.theme,
        rescheduled: Boolean(task.rescheduledFrom),
      })}
      resources={serialize(resources.map((r) => ({ id: r._id.toString(), title: r.title, url: r.url, type: r.type, platform: r.platform, difficulty: r.difficulty, estimatedMinutes: r.estimatedMinutes })))}
      hasLeetcode={Boolean(user.links?.leetcodeUsername)}
      hasGithub={Boolean(user.links?.githubUsername)}
    />
  );
}
