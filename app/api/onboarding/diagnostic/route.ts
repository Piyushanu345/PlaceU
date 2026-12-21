import { ok, parseBody, withAuth } from "@/lib/api";
import { DIAGNOSTIC_LENGTH, nextDiagnosticQuestion } from "@/lib/services/diagnostic";
import { diagnosticStepSchema } from "@/lib/validators";

export const POST = withAuth(async (req) => {
  const body = await parseBody(req, diagnosticStepSchema);
  const question = await nextDiagnosticQuestion(body.targetRole, body.answers);
  return ok({ done: !question, question, total: DIAGNOSTIC_LENGTH });
});
