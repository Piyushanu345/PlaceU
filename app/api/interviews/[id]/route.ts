import { ok, withAuth } from "@/lib/api";
import { ownedDoc } from "@/lib/services/ownership";
import { MockInterview } from "@/models/MockInterview";

export const GET = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const doc = await ownedDoc(MockInterview, id, userId);
  return ok(doc.toObject());
});
