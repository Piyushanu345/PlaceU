import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (user.onboardingCompleted) redirect("/dashboard");
  return <div className="min-h-dvh bg-background">{children}</div>;
}
