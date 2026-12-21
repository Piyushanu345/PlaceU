import { ok, parseBody, withAuth } from "@/lib/api";
import { oid, ownedDoc } from "@/lib/services/ownership";
import { resumeUpdateSchema } from "@/lib/validators";
import { Resume } from "@/models/Resume";

export const GET = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const doc = await ownedDoc(Resume, id, userId);
  return ok(doc.toObject());
});

export const PUT = withAuth<{ id: string }>(async (req, { userId }, { id }) => {
  const body = await parseBody(req, resumeUpdateSchema);
  const doc = await ownedDoc(Resume, id, userId);
  if (body.isMaster) await Resume.updateMany({ userId: oid(userId), _id: { $ne: doc._id } }, { $set: { isMaster: false } });
  Object.assign(doc, body);
  if (body.sections) doc.markModified("sections");
  await doc.save();
  return ok({ updatedAt: doc.updatedAt });
});

export const DELETE = withAuth<{ id: string }>(async (_req, { userId }, { id }) => {
  const doc = await ownedDoc(Resume, id, userId);
  await doc.deleteOne();
  if (doc.isMaster) {
    const next = await Resume.findOne({ userId: oid(userId) }).sort({ updatedAt: -1 });
    if (next) {
      next.isMaster = true;
      await next.save();
    }
  }
  return ok({ deleted: true });
});
