import type { Metadata } from "next";
import { SettingsForm } from "@/components/features/settings/settings-form";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/session";
import { addDays, keyFromDay, todayDay } from "@/lib/utils/dates";

function defaultPlacementKey() {
  return keyFromDay(addDays(todayDay(), 90));
}

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const u = await requireUser();
  const lc = u.codingStats?.leetcodeSolved;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" description="Update your profile, goals and linked accounts." />
      <SettingsForm
        email={u.email}
        stats={{
          leetcode: lc ? lc.easy + lc.medium + lc.hard : 0,
          repos: u.codingStats?.githubPublicRepos ?? 0,
          syncedAt: u.codingStats?.syncedAt ? new Date(u.codingStats.syncedAt).toISOString() : null,
        }}
        initial={{
          name: u.name ?? "",
          college: u.college ?? "",
          branch: u.branch ?? "",
          graduationYear: u.graduationYear ?? new Date().getFullYear() + 1,
          targetRole: u.targetRole ?? "SDE",
          targetCompanyType: u.targetCompanyType ?? "both",
          targetCompanies: u.targetCompanies ?? [],
          placementDate: u.placementDate ? keyFromDay(u.placementDate) : defaultPlacementKey(),
          hoursPerDay: u.hoursPerDay ?? 2,
          links: {
            githubUsername: u.links?.githubUsername ?? "",
            leetcodeUsername: u.links?.leetcodeUsername ?? "",
            codeforcesHandle: u.links?.codeforcesHandle ?? "",
            linkedinUrl: u.links?.linkedinUrl ?? "",
          },
        }}
      />
    </div>
  );
}
