import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ModerationList } from "@/components/features/community/moderation-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/session";
import { serialize } from "@/lib/utils/serialize";
import { InterviewExperience } from "@/models/InterviewExperience";

export const metadata: Metadata = { title: "Moderation" };

export default async function ModerationPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/community");
  const items = await InterviewExperience.find({ $or: [{ moderationStatus: "flagged" }, { "reports.0": { $exists: true }, moderationStatus: "approved" }] })
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  return (
    <>
      <PageHeader title="Moderation" description="Review reported and auto-flagged posts (3+ reports hide a post until reviewed)." />
      {items.length ? (
        <ModerationList
          items={serialize(
            items.map((i) => ({
              id: i._id.toString(),
              company: i.company,
              role: i.role,
              authorName: i.authorName,
              status: i.moderationStatus,
              tips: i.tips,
              rounds: i.rounds.length,
              reports: i.reports.map((r) => ({ reason: r.reason, at: new Date(r.at).toISOString() })),
            })),
          )}
        />
      ) : (
        <EmptyState icon={ShieldCheck} title="All clear" description="No reported posts right now." />
      )}
    </>
  );
}
