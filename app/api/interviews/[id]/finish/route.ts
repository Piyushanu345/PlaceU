import { AI_LIMIT, ok, withAuth } from "@/lib/api";
import { generateFeedback } from "@/lib/services/interview";
import { ownedDoc } from "@/lib/services/ownership";
import { logActivity } from "@/lib/services/progress";
import { MockInterview } from "@/models/MockInterview";

export const maxDuration = 60;

export const POST = withAuth<{ id: string }>(
  async (_req, { userId }, { id }) => {
    const doc = await ownedDoc(MockInterview, id, userId);
    if (doc.status === "completed" && doc.feedback) return ok(doc.toObject());
    // Drop a trailing unanswered question.
    if (doc.transcript.at(-1)?.speaker === "interviewer" && doc.transcript.length > 1) doc.transcript.pop();
    doc.feedback = await generateFeedback(doc);
    doc.status = "completed";
    const started = doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now();
    doc.durationSeconds = Math.min(4 * 3600, Math.round((Date.now() - started) / 1000));
    await doc.save();
    await logActivity(userId, { minutes: Math.max(1, Math.round(doc.durationSeconds / 60)) });
    return ok(doc.toObject());
  },
  { rateLimit: { key: "ai:feedback", ...AI_LIMIT } },
);
