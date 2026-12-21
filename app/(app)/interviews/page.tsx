import type { Metadata } from "next";
import { InterviewHome } from "@/components/features/interviews/interview-home";
import { PageHeader } from "@/components/shared/page-header";
import { TECH_TOPICS } from "@/lib/services/interview";

export const metadata: Metadata = { title: "Mock interviews" };

export default function InterviewsPage() {
  return (
    <>
      <PageHeader title="Mock interviews" description="Practise HR and technical rounds with an AI interviewer and get a scored feedback report." />
      <InterviewHome topics={TECH_TOPICS} />
    </>
  );
}
