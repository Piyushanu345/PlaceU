import { connectDB } from "@/lib/db";
import { activeUserIds, nightlyForUser, sendDeadlineReminders, weeklyReviewForUser } from "@/lib/services/jobs";
import { inngest } from "./client";

export const nightlySync = inngest.createFunction(
  { id: "nightly-sync", triggers: [{ cron: "TZ=Asia/Kolkata 0 2 * * *" }] },
  async ({ step }) => {
    const ids = await step.run("list-users", async () => {
      await connectDB();
      return activeUserIds();
    });
    for (const id of ids) {
      await step.run(`sync-${id}`, async () => {
        await connectDB();
        await nightlyForUser(id);
      });
    }
    return { users: ids.length };
  },
);

export const weeklyReview = inngest.createFunction(
  { id: "weekly-review", triggers: [{ cron: "TZ=Asia/Kolkata 0 18 * * 0" }] },
  async ({ step }) => {
    const ids = await step.run("list-users", async () => {
      await connectDB();
      return activeUserIds();
    });
    for (const id of ids) {
      await step.run(`review-${id}`, async () => {
        await connectDB();
        await weeklyReviewForUser(id);
      });
    }
    return { users: ids.length };
  },
);

export const deadlineReminders = inngest.createFunction(
  { id: "deadline-reminders", triggers: [{ cron: "TZ=Asia/Kolkata 0 9 * * *" }] },
  async ({ step }) =>
    step.run("send", async () => {
      await connectDB();
      return sendDeadlineReminders();
    }),
);

export const functions = [nightlySync, weeklyReview, deadlineReminders];
