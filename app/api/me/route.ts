import { Types } from "mongoose";
import { ok, parseBody, withAuth } from "@/lib/api";
import { updateSettings } from "@/lib/services/onboarding";
import { settingsSchema } from "@/lib/validators";
import { Application, InterviewExperience, MockInterview, Notification, ProgressLog, Resume, Roadmap, User } from "@/models";

export const PATCH = withAuth(async (req, { userId }) => {
  const body = await parseBody(req, settingsSchema);
  await updateSettings(userId, body);
  return ok({ saved: true });
});

export const DELETE = withAuth(async (_req, { userId }) => {
  const id = new Types.ObjectId(userId);
  await Promise.all([
    Roadmap.deleteMany({ userId: id }),
    ProgressLog.deleteMany({ userId: id }),
    Resume.deleteMany({ userId: id }),
    Application.deleteMany({ userId: id }),
    MockInterview.deleteMany({ userId: id }),
    Notification.deleteMany({ userId: id }),
    InterviewExperience.deleteMany({ authorId: id }),
  ]);
  await User.deleteOne({ _id: id });
  return ok({ deleted: true });
});
