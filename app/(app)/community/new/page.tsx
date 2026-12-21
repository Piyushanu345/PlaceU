import type { Metadata } from "next";
import { ExperienceForm } from "@/components/features/community/experience-form";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Share experience" };

export default async function NewExperiencePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Share your interview experience" description="Help juniors and batchmates prepare. You can post anonymously." />
      <ExperienceForm college={user.college ?? ""} />
    </div>
  );
}
