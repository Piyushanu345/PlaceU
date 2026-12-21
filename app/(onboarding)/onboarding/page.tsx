import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/features/onboarding/wizard";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Set up your roadmap" };

export default async function OnboardingPage() {
  const user = await requireUser();
  return (
    <OnboardingWizard
      initial={{
        name: user.name ?? "",
        college: user.college ?? "",
        branch: user.branch ?? "",
        graduationYear: user.graduationYear ?? new Date().getFullYear() + 1,
        githubUsername: user.links?.githubUsername ?? "",
      }}
    />
  );
}
