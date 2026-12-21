import { BookOpen, Check, ClipboardCheck, Code2, Hammer, Mic } from "lucide-react";
import type { TaskType, VerificationMethod } from "@/models/constants";
import { cn } from "@/lib/utils/cn";

export const TYPE_META: Record<TaskType, { label: string; icon: typeof BookOpen; className: string }> = {
  learn: { label: "Learn", icon: BookOpen, className: "bg-sky-500/12 text-sky-600 dark:text-sky-400" },
  practice: { label: "Practice", icon: Code2, className: "bg-primary/12 text-primary" },
  project: { label: "Project", icon: Hammer, className: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  quiz: { label: "Quiz", icon: ClipboardCheck, className: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
  mock: { label: "Mock", icon: Mic, className: "bg-pink-500/12 text-pink-600 dark:text-pink-400" },
};

export const VERIFY_LABEL: Record<VerificationMethod, string> = {
  quiz: "Pass the quiz (70%+)",
  leetcode: "Auto-verified via LeetCode",
  github: "Verified via GitHub commits",
  manual_review: "Submit your work for review",
  none: "Mark complete when done",
};

export function TaskTypeIcon({ type, done, className }: { type: TaskType; done?: boolean; className?: string }) {
  const meta = TYPE_META[type];
  const Icon = done ? Check : meta.icon;
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", done ? "bg-success text-white" : meta.className, className)} aria-label={done ? "Completed" : meta.label}>
      <Icon className="size-4" />
    </span>
  );
}
