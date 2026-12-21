import { Types } from "mongoose";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/features/shell/app-shell";
import { requireUser } from "@/lib/session";
import { Notification } from "@/models/Notification";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.onboardingCompleted) redirect("/onboarding");
  const unread = await Notification.countDocuments({ userId: new Types.ObjectId(user._id), read: false });
  return (
    <AppShell user={{ name: user.name, email: user.email, image: user.image, role: user.role }} unread={unread}>
      {children}
    </AppShell>
  );
}
