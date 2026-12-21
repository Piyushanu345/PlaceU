import { ApiError, ok, withAuth } from "@/lib/api";
import { getQuizQuestions } from "@/lib/services/verification";

export const GET = withAuth<{ topic: string }>(async (_req, _ctx, { topic }) => {
  const quiz = await getQuizQuestions(topic.slice(0, 40));
  if (!quiz) throw new ApiError(404, "not_found", "No quiz for this topic.");
  return ok(quiz);
});
