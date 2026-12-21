import { Types } from "mongoose";
import { ok, withAuth } from "@/lib/api";
import { Notification } from "@/models/Notification";

export const GET = withAuth(async (_req, { userId }) => {
  const items = await Notification.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).limit(20).lean();
  return ok(items);
});

export const POST = withAuth(async (_req, { userId }) => {
  await Notification.updateMany({ userId: new Types.ObjectId(userId), read: false }, { $set: { read: true } });
  return ok({ read: true });
});
