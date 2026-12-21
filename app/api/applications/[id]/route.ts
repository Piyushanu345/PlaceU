import { ok, parseBody, withAuth } from "@/lib/api";
import { ownedDoc, oid } from "@/lib/services/ownership";
import { dayFromKey } from "@/lib/utils/dates";
import { applicationPatchSchema } from "@/lib/validators";
import { Application } from "@/models/Application";

export const PATCH = withAuth<{ id: string }>(async (req, { userId }, { id }) => {
  const body = await parseBody(req, applicationPatchSchema);
  const doc = await ownedDoc(Application, id, userId);
  const { deadline, resumeId, ...rest } = body;
  Object.assign(doc, rest);
  if (deadline !== undefined) {
    doc.deadline = deadline ? dayFromKey(deadline) : undefined;
    doc.reminderSentAt = undefined;
  }
  if (resumeId !== undefined) doc.resumeId = resumeId ? oid(resumeId) : undefined;
  await doc.save();
  return ok(doc.toObject());
});

export const DELETE = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const doc = await ownedDoc(Application, id, userId);
  await doc.deleteOne();
  return ok({ deleted: true });
});
