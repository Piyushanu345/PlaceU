import { ApiError, ok, parseBody, withAuth } from "@/lib/api";
import { nextInterviewerMessage } from "@/lib/services/interview";
import { ownedDoc } from "@/lib/services/ownership";
import { interviewMessageSchema } from "@/lib/validators";
import { MockInterview } from "@/models/MockInterview";

export const POST = withAuth<{ id: string }>(
  async (req, { userId }, { id }) => {
    const body = await parseBody(req, interviewMessageSchema);
    const doc = await ownedDoc(MockInterview, id, userId);
    if (doc.status === "completed") throw new ApiError(409, "completed", "This interview has already ended.");
    if (doc.transcript.at(-1)?.speaker === "candidate") throw new ApiError(409, "waiting", "Waiting for the interviewer's next question.");
    doc.transcript.push({ speaker: "candidate", text: body.text, at: new Date() });
    let done = false;
    if (doc.questionCount >= doc.maxQuestions) {
      done = true;
    } else {
      const next = await nextInterviewerMessage(doc);
      doc.transcript.push({ speaker: "interviewer", text: next, at: new Date() });
      doc.questionCount += 1;
    }
    await doc.save();
    return ok({ transcript: doc.transcript, questionCount: doc.questionCount, done });
  },
  { rateLimit: { key: "ai:interview-msg", limit: 120, windowSec: 3600 } },
);
