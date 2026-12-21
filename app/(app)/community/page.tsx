import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceFeed } from "@/components/features/community/experience-feed";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader
        title="Interview experiences"
        description="Real rounds and questions shared by students. Filter by company, role, year or your college."
        actions={
          <Button asChild>
            <Link href="/community/new">
              <Plus /> Share yours
            </Link>
          </Button>
        }
      />
      <ExperienceFeed college={user.college ?? ""} />
    </>
  );
}
