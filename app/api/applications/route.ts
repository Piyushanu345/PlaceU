import { ApiError, ok, parseBody, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { dayFromKey } from "@/lib/utils/dates";
import { applicationSchema } from "@/lib/validators";
import { Application } from "@/models/Application";

export const GET = withAuth(async (_req, { userId }) => {
  const items = await Application.find({ userId: oid(userId) }).sort({ order: 1, updatedAt: -1 }).lean();
  return ok(items);
});

export const POST = withAuth(async (req, { userId }) => {
  const body = await parseBody(req, applicationSchema);
  const count = await Application.countDocuments({ userId: oid(userId) });
  if (count >= 500) throw new ApiError(400, "limit", "You can track up to 500 applications.");
  const doc = await Application.create({
    ...body,
    userId: oid(userId),
    deadline: body.deadline ? dayFromKey(body.deadline) : undefined,
    resumeId: body.resumeId ? oid(body.resumeId) : undefined,
    order: Date.now(),
  });
  return ok(doc.toObject(), 201);
});
