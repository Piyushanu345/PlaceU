"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Crown, FileText, MoreVertical, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";

interface Item {
  _id: string;
  title: string;
  isMaster: boolean;
  targetCompany: string;
  templateId: string;
  updatedAt: string;
  latestAts: number | null;
}

export function ResumeList() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["resumes"], queryFn: () => api<Item[]>("/api/resumes") });
  const [tailorFrom, setTailorFrom] = useState<Item | null>(null);
  const [company, setCompany] = useState("");

  const create = useMutation({
    mutationFn: (body: { title: string; fromResumeId?: string; targetCompany?: string }) => api<{ id: string }>("/api/resumes", { method: "POST", body }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["resumes"] });
      router.push(`/resume/${r.id}`);
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/resumes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!data?.length) {
    return (
      <EmptyState
        icon={FileText}
        title="Create your master resume"
        description="We'll prefill your name, college and links. Then add projects (or import them from GitHub) and sharpen each bullet with AI."
        action={
          <Button onClick={() => create.mutate({ title: "Master resume" })} loading={create.isPending}>
            <Plus /> Create master resume
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => create.mutate({ title: `Resume ${data.length + 1}` })} loading={create.isPending} variant="outline">
          <Plus /> New blank resume
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((r) => (
          <Card key={r._id} className="group relative flex flex-col p-5 transition hover:border-primary/40 hover:shadow-md">
            <div className="flex items-start justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                <FileText className="size-5" />
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${r.title}`}>
                    <MoreVertical />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setTailorFrom(r)}>
                    <Copy /> Tailor a copy for a company
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive [&_svg]:text-destructive"
                    onSelect={() => {
                      if (confirm(`Delete “${r.title}”? This can't be undone.`)) remove.mutate(r._id);
                    }}
                  >
                    <Trash2 /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <Link href={`/resume/${r._id}`} className="mt-4 flex-1 after:absolute after:inset-0 after:content-['']">
              <h3 className="font-semibold">{r.title}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.isMaster && (
                  <Badge>
                    <Crown /> Master
                  </Badge>
                )}
                {r.targetCompany && <Badge variant="secondary">For {r.targetCompany}</Badge>}
                <Badge variant="outline" className="capitalize">
                  {r.templateId}
                </Badge>
              </div>
            </Link>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>Edited {relativeTime(r.updatedAt)}</span>
              {r.latestAts !== null && <span className="font-semibold text-foreground">ATS {r.latestAts}%</span>}
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={!!tailorFrom} onOpenChange={(o) => !o && setTailorFrom(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tailor for a company</DialogTitle>
            <DialogDescription>We&apos;ll copy “{tailorFrom?.title}” so you can adjust it for one company without touching the original.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!tailorFrom || !company.trim()) return;
              create.mutate({ title: `${company.trim()} resume`, fromResumeId: tailorFrom._id, targetCompany: company.trim() });
              setTailorFrom(null);
              setCompany("");
            }}
          >
            <Field label="Company" htmlFor="tailor-company">
              <Input id="tailor-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Amazon" autoFocus />
            </Field>
            <Button type="submit" disabled={!company.trim()} loading={create.isPending}>
              Create tailored copy
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
