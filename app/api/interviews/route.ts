import { AI_LIMIT, ok, parseBody, withAuth } from "@/lib/api";
import { nextInterviewerMessage } from "@/lib/services/interview";
import { oid } from "@/lib/services/ownership";
import { interviewCreateSchema } from "@/lib/validators";
import { MockInterview } from "@/models/MockInterview";

export const GET = withAuth(async (_req, { userId }) => {
  const items = await MockInterview.find({ userId: oid(userId) })
    .sort({ createdAt: -1 })
    .limit(50)
    .select("type topic company status feedback.overallScore questionCount maxQuestions durationSeconds createdAt")
    .lean();
  return ok(items);
});

export const POST = withAuth(
  async (req, { userId }) => {
    const body = await parseBody(req, interviewCreateSchema);
    const base = { type: body.type, topic: body.type === "ai_hr" ? "hr" : body.topic, company: body.company, transcript: [], questionCount: 0, maxQuestions: body.maxQuestions };
    const first = await nextInterviewerMessage(base);
    const doc = await MockInterview.create({
      ...base,
      userId: oid(userId),
      transcript: [{ speaker: "interviewer", text: first, at: new Date() }],
      questionCount: 1,
    });
    return ok({ id: doc._id.toString() }, 201);
  },
  { rateLimit: { key: "ai:interview", ...AI_LIMIT } },
);
