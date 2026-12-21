"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, CalendarClock, ExternalLink, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";
import { applicationSchema, type ApplicationInput } from "@/lib/validators";
import { APPLICATION_STAGES, STAGE_LABELS, type ApplicationStage } from "@/models/constants";

interface App {
  _id: string;
  company: string;
  role: string;
  jobUrl: string;
  stage: ApplicationStage;
  deadline?: string;
  notes: string;
  resumeId?: string;
  order: number;
}
interface ResumeItem {
  _id: string;
  title: string;
}

const STAGE_COLORS: Record<ApplicationStage, string> = {
  wishlist: "bg-slate-400",
  applied: "bg-sky-500",
  oa: "bg-violet-500",
  interview: "bg-amber-500",
  offer: "bg-emerald-500",
  rejected: "bg-rose-500",
};

function nowMs() {
  return Date.now();
}

function daysUntil(d?: string) {
  if (!d) return null;
  const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
  return Math.round((new Date(d.slice(0, 10)).getTime() - today) / 86_400_000);
}

export function KanbanBoard() {
  const qc = useQueryClient();
  const { data: apps, isLoading } = useQuery({ queryKey: ["applications"], queryFn: () => api<App[]>("/api/applications") });
  const { data: resumes } = useQuery({ queryKey: ["resumes"], queryFn: () => api<ResumeItem[]>("/api/resumes") });
  const [editing, setEditing] = useState<App | "new" | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<ApplicationStage | null>(null);

  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<ApplicationInput> & { order?: number } }) => api<App>(`/api/applications/${id}`, { method: "PATCH", body }),
    onMutate: async ({ id, body }) => {
      await qc.cancelQueries({ queryKey: ["applications"] });
      const prev = qc.getQueryData<App[]>(["applications"]);
      qc.setQueryData<App[]>(["applications"], (list) => list?.map((a) => (a._id === id ? ({ ...a, ...body } as App) : a)));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["applications"], ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["applications"] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/applications/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      toast.success("Application removed");
    },
    onError: (e) => toast.error(e.message),
  });

  function moveTo(app: App, stage: ApplicationStage) {
    if (app.stage === stage) return;
    patch.mutate({ id: app._id, body: { stage, order: nowMs() } });
    if (stage === "offer") toast.success(`Congratulations on the ${app.company} offer! 🎉`);
  }

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-80 w-72 shrink-0 rounded-2xl" />
        ))}
      </div>
    );
  }

  const list = apps ?? [];
  const counts = Object.fromEntries(APPLICATION_STAGES.map((s) => [s, list.filter((a) => a.stage === s).length])) as Record<ApplicationStage, number>;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="secondary">{list.length} total</Badge>
          <Badge variant="secondary">{counts.interview} interviewing</Badge>
          <Badge variant="success">{counts.offer} offers</Badge>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus /> Add application
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={Briefcase} title="Start tracking applications" description="Add companies you're interested in, set deadlines, and move them along as you progress." action={<Button onClick={() => setEditing("new")}><Plus /> Add your first</Button>} />
      ) : (
        <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {APPLICATION_STAGES.map((stage) => {
            const items = list.filter((a) => a.stage === stage).sort((a, b) => b.order - a.order);
            return (
              <section
                key={stage}
                aria-label={STAGE_LABELS[stage]}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(stage);
                }}
                onDragLeave={() => setOver((o) => (o === stage ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  const app = list.find((a) => a._id === dragId);
                  if (app) moveTo(app, stage);
                  setDragId(null);
                  setOver(null);
                }}
                className={cn("flex w-[78vw] max-w-72 shrink-0 snap-start flex-col rounded-2xl border bg-muted/40 p-3 transition sm:w-72", over === stage && "border-primary bg-accent/60")}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <span className={cn("size-2.5 rounded-full", STAGE_COLORS[stage])} /> {STAGE_LABELS[stage]}
                  </h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
                </header>
                <ul className="flex min-h-24 flex-1 flex-col gap-2">
                  {items.map((a) => {
                    const due = daysUntil(a.deadline);
                    const urgent = due !== null && due >= 0 && due <= 3 && !["offer", "rejected"].includes(a.stage);
                    return (
                      <li
                        key={a._id}
                        draggable
                        onDragStart={(e) => {
                          setDragId(a._id);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => setDragId(null)}
                        className={cn("group rounded-xl border bg-card p-3 shadow-xs transition hover:shadow-md", dragId === a._id && "opacity-50")}
                      >
                        <div className="flex items-start gap-2">
                          <GripVertical className="mt-0.5 hidden size-4 shrink-0 cursor-grab text-muted-foreground/60 sm:block" aria-hidden />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{a.company}</p>
                            {a.role && <p className="truncate text-xs text-muted-foreground">{a.role}</p>}
                          </div>
                          <div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(a)} aria-label={`Edit ${a.company}`}>
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                if (confirm(`Remove ${a.company}?`)) remove.mutate(a._id);
                              }}
                              aria-label={`Delete ${a.company}`}
                            >
                              <Trash2 className="text-destructive" />
                            </Button>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {a.deadline && (
                            <Badge variant={urgent ? "destructive" : due !== null && due < 0 ? "outline" : "secondary"}>
                              <CalendarClock /> {due === 0 ? "Due today" : due !== null && due > 0 && due <= 7 ? `${due}d left` : formatDate(a.deadline)}
                            </Badge>
                          )}
                          {a.resumeId && <Badge variant="outline">📄 {resumes?.find((r) => r._id === a.resumeId)?.title ?? "Resume"}</Badge>}
                          {a.jobUrl && (
                            <a href={a.jobUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                              Job <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                        <label className="mt-2 block sm:hidden">
                          <span className="sr-only">Move {a.company} to stage</span>
                          <Select value={a.stage} onChange={(e) => moveTo(a, e.target.value as ApplicationStage)} className="h-8 text-xs">
                            {APPLICATION_STAGES.map((s) => (
                              <option key={s} value={s}>
                                Move to: {STAGE_LABELS[s]}
                              </option>
                            ))}
                          </Select>
                        </label>
                      </li>
                    );
                  })}
                  {items.length === 0 && <li className="grid flex-1 place-items-center rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">Drop here</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <ApplicationDialog key={editing === "new" ? "new" : (editing?._id ?? "none")} app={editing} resumes={resumes ?? []} onClose={() => setEditing(null)} />
    </>
  );
}

function ApplicationDialog({ app, resumes, onClose }: { app: App | "new" | null; resumes: ResumeItem[]; onClose: () => void }) {
  const qc = useQueryClient();
  const existing = app && app !== "new" ? app : null;
  const { register, handleSubmit, formState } = useForm<ApplicationInput>({
    resolver: zodResolver(applicationSchema) as Resolver<ApplicationInput>,
    defaultValues: {
      company: existing?.company ?? "",
      role: existing?.role ?? "",
      jobUrl: existing?.jobUrl ?? "",
      stage: existing?.stage ?? "wishlist",
      deadline: existing?.deadline?.slice(0, 10) ?? "",
      notes: existing?.notes ?? "",
      resumeId: existing?.resumeId ?? "",
    },
  });
  const save = useMutation({
    mutationFn: (body: ApplicationInput) => (existing ? api(`/api/applications/${existing._id}`, { method: "PATCH", body }) : api("/api/applications", { method: "POST", body })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      toast.success(existing ? "Application updated" : "Application added");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  const e = formState.errors;
  return (
    <Dialog open={!!app} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{existing ? "Edit application" : "Add application"}</DialogTitle>
          <DialogDescription>Deadlines within 3 days trigger a reminder.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label="Company" htmlFor="a-company" error={e.company?.message}>
            <Input id="a-company" aria-invalid={!!e.company} {...register("company")} autoFocus />
          </Field>
          <Field label="Role" htmlFor="a-role" error={e.role?.message}>
            <Input id="a-role" placeholder="SDE-1" {...register("role")} />
          </Field>
          <Field label="Stage" htmlFor="a-stage">
            <Select id="a-stage" {...register("stage")}>
              {APPLICATION_STAGES.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABELS[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Deadline" htmlFor="a-deadline" error={e.deadline?.message}>
            <Input id="a-deadline" type="date" {...register("deadline")} />
          </Field>
          <Field label="Job URL" htmlFor="a-url" error={e.jobUrl?.message} className="sm:col-span-2">
            <Input id="a-url" type="url" placeholder="https://careers…" aria-invalid={!!e.jobUrl} {...register("jobUrl")} />
          </Field>
          <Field label="Resume version" htmlFor="a-resume" className="sm:col-span-2">
            <Select id="a-resume" {...register("resumeId")}>
              <option value="">None</option>
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Notes" htmlFor="a-notes" className="sm:col-span-2">
            <Textarea id="a-notes" rows={3} placeholder="Referral from…, OA on…" {...register("notes")} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {existing ? "Save changes" : "Add application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
