import type { Metadata } from "next";
import { InterviewRoom } from "@/components/features/interviews/interview-room";

export const metadata: Metadata = { title: "Interview" };

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InterviewRoom id={id} />;
}
