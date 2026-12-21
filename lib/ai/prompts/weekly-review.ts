import { z } from "zod";

export const weeklyReviewSchema = z.object({
  headline: z.string().max(120),
  completed: z.string().max(400),
  slipping: z.string().max(400),
  focus: z.array(z.string().max(160)).max(4),
});

export const WEEKLY_SYSTEM = `You are PlaceU's friendly placement coach writing a short weekly review email to a student.
Be specific, warm and motivating, like Duolingo. Use only the numbers provided.`;

export function weeklyPrompt(p: { name: string; completed: number; total: number; streak: number; overdueTopics: string[]; nextTopics: string[]; daysLeft: number }) {
  return `Student: ${p.name}
This week: ${p.completed}/${p.total} tasks completed. Current streak: ${p.streak} days.
Slipping topics (overdue): ${p.overdueTopics.join(", ") || "none"}
Next week's topics: ${p.nextTopics.join(", ") || "revision"}
Days left until placements: ${p.daysLeft}

Return JSON {"headline": string, "completed": string, "slipping": string, "focus": string[]}.`;
}
