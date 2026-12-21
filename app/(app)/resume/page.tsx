import type { Metadata } from "next";
import { ResumeList } from "@/components/features/resume/resume-list";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Resume" };

export default function ResumePage() {
  return (
    <>
      <PageHeader title="Resumes" description="Keep one master resume, and make a tailored copy for each company you apply to." />
      <ResumeList />
    </>
  );
}
