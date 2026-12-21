import { z } from "zod";

export const reviewSchema = z.object({
  passed: z.boolean(),
  feedback: z.string().max(600),
});

export const REVIEW_SYSTEM = `You review placement-prep task submissions for PlaceU.
Be encouraging but honest. Pass a submission only when it shows genuine effort on the task's topic:
a relevant link (code, notebook, submission) and/or a write-up that explains the approach in the student's own words.
Do not pass empty, off-topic or copy-pasted generic text.`;

export function reviewPrompt(p: { title: string; topic: string; description: string; link: string; writeup: string }) {
  return `Task: ${p.title}
Topic: ${p.topic}
Task description: ${p.description}

Student's link: ${p.link || "(none)"}
Student's write-up:
"""${p.writeup.slice(0, 3000)}"""

Return JSON {"passed": boolean, "feedback": string}. The feedback should be 1–3 sentences: what was good and one thing to improve.`;
}
