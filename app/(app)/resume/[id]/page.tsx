import type { Metadata } from "next";
import { ResumeEditor } from "@/components/features/resume/resume-editor";

export const metadata: Metadata = { title: "Edit resume" };

export default async function ResumeEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResumeEditor id={id} />;
}
