"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Flag, Search, ThumbsUp, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";

interface Post {
  _id: string;
  authorName: string;
  college: string;
  company: string;
  role: string;
  year: number;
  rounds: { name: string; description: string; questions: string[] }[];
  tips: string;
  result: "selected" | "rejected" | "pending";
  upvotes: number;
  isAnonymous: boolean;
  isMine: boolean;
  upvoted: boolean;
  reported: boolean;
  createdAt: string;
}

const RESULT: Record<Post["result"], { label: string; variant: "success" | "destructive" | "secondary" }> = {
  selected: { label: "Selected", variant: "success" },
  rejected: { label: "Not selected", variant: "destructive" },
  pending: { label: "Result pending", variant: "secondary" },
};

export function ExperienceFeed({ college }: { college: string }) {
  const qc = useQueryClient();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [year, setYear] = useState("");
  const [mine, setMine] = useState(false);
  const [sort, setSort] = useState<"new" | "top">("new");
  const [reporting, setReporting] = useState<Post | null>(null);
  const dCompany = useDeferredValue(company);
  const dRole = useDeferredValue(role);
  const params = new URLSearchParams();
  if (dCompany) params.set("company", dCompany);
  if (dRole) params.set("role", dRole);
  if (year) params.set("year", year);
  if (mine && college) params.set("college", college);
  params.set("sort", sort);
  const key = ["community", params.toString()];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => api<Post[]>(`/api/community?${params}`) });

  const upvote = useMutation({
    mutationFn: (id: string) => api<{ upvoted: boolean; upvotes: number }>(`/api/community/${id}/upvote`, { method: "POST" }),
    onSuccess: (r, id) => qc.setQueryData<Post[]>(key, (l) => l?.map((p) => (p._id === id ? { ...p, upvoted: r.upvoted, upvotes: r.upvotes } : p))),
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/community/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["community"] });
      toast.success("Post deleted");
    },
    onError: (e) => toast.error(e.message),
  });
  const years = Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="space-y-4">
      <Card className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_9rem_9rem]">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Company" aria-label="Filter by company" value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <Input placeholder="Role (e.g. SDE)" aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)} />
        <Select aria-label="Filter by year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">Any year</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
        <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as "new" | "top")}>
          <option value="new">Newest</option>
          <option value="top">Most upvoted</option>
        </Select>
        {college && (
          <label className="flex items-center gap-2 px-1 text-sm sm:col-span-2 lg:col-span-4">
            <input type="checkbox" className="accent-[var(--color-primary)]" checked={mine} onChange={(e) => setMine(e.target.checked)} />
            Only from <span className="font-medium">{college}</span>
          </label>
        )}
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState icon={Users} title="No experiences found" description="Be the first to share how your interview went. It helps everyone prepare better." action={<Button asChild><Link href="/community/new">Share your experience</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {data.map((p) => (
            <li key={p._id}>
              <Card className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-lg font-bold text-accent-foreground">{p.company[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        {p.company} · {p.role}
                      </h3>
                      <Badge variant={RESULT[p.result].variant}>{RESULT[p.result].label}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {p.authorName}
                      {p.college && ` · ${p.college}`} · {p.year} · {relativeTime(p.createdAt)}
                    </p>
                  </div>
                </div>

                <details className="group mt-3">
                  <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
                    {p.rounds.length} round{p.rounds.length === 1 ? "" : "s"} · {p.rounds.reduce((s, r) => s + r.questions.length, 0)} questions
                    <ChevronDown className="size-4 transition group-open:rotate-180" />
                  </summary>
                  <ol className="mt-3 space-y-3">
                    {p.rounds.map((r, i) => (
                      <li key={i} className="rounded-xl border bg-background/50 p-3">
                        <p className="text-sm font-semibold">
                          Round {i + 1}: {r.name}
                        </p>
                        {r.description && <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{r.description}</p>}
                        {r.questions.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                            {r.questions.map((q, k) => (
                              <li key={k}>{q}</li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ol>
                  {p.tips && (
                    <div className="mt-3 rounded-xl bg-accent/50 p-3 text-sm">
                      <p className="mb-1 font-semibold">💡 Tips</p>
                      <p className="whitespace-pre-line">{p.tips}</p>
                    </div>
                  )}
                </details>

                <div className="mt-3 flex items-center gap-1 border-t pt-3">
                  <Button variant={p.upvoted ? "secondary" : "ghost"} size="sm" onClick={() => upvote.mutate(p._id)} aria-pressed={p.upvoted} className={cn(p.upvoted && "text-primary")}>
                    <ThumbsUp className={cn(p.upvoted && "fill-current")} /> {p.upvotes} helpful
                  </Button>
                  <div className="flex-1" />
                  {p.isMine ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm("Delete your post?")) del.mutate(p._id);
                      }}
                    >
                      <Trash2 /> Delete
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setReporting(p)} disabled={p.reported} className="text-muted-foreground">
                      <Flag /> {p.reported ? "Reported" : "Report"}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ReportDialog
        post={reporting}
        onClose={() => setReporting(null)}
        onDone={(id) => qc.setQueryData<Post[]>(key, (l) => l?.map((p) => (p._id === id ? { ...p, reported: true } : p)))}
      />
    </div>
  );
}

function ReportDialog({ post, onClose, onDone }: { post: Post | null; onClose: () => void; onDone: (id: string) => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={!!post} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this post</DialogTitle>
          <DialogDescription>Tell us what&apos;s wrong (spam, fake, offensive, leaked confidential material…). Our admins will review it.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!post) return;
            setBusy(true);
            try {
              await api(`/api/community/${post._id}/report`, { method: "POST", body: { reason } });
              toast.success("Thanks, we'll take a look.");
              onDone(post._id);
              setReason("");
              onClose();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Couldn't report");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Textarea aria-label="Reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          <Button type="submit" variant="destructive" disabled={reason.trim().length < 3} loading={busy}>
            Submit report
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
