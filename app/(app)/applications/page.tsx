import type { Metadata } from "next";
import { KanbanBoard } from "@/components/features/applications/kanban-board";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Applications" };

export default function ApplicationsPage() {
  return (
    <>
      <PageHeader title="Applications" description="Track every application from wishlist to offer. Drag cards between stages; we'll remind you before deadlines." />
      <KanbanBoard />
    </>
  );
}
