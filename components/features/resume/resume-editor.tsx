"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Check, CloudOff, Crown, Download, Eye, Gauge, Loader2, PenLine, Plus, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { GithubIcon } from "@/components/shared/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";
import { uid } from "@/lib/utils/ids";
import { AtsPanel } from "./ats-panel";
import { ResumePreview } from "./resume-preview";
import { normalizeSections, TEMPLATES, type ResumeDoc, type ResumeSections, type TemplateId } from "./types";

type Bullet = { id: string; text: string };
type SaveState = "saved" | "saving" | "dirty" | "error";

export function ResumeEditor({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["resume", id], queryFn: () => api<ResumeDoc>(`/api/resumes/${id}`) });
  const [sections, setSections] = useState<ResumeSections | null>(null);
  const [meta, setMeta] = useState<{ title: string; templateId: TemplateId; targetCompany: string; isMaster: boolean } | null>(null);
  const [save, setSave] = useState<SaveState>("saved");
  const [exporting, setExporting] = useState(false);
  const [githubOpen, setGithubOpen] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (data && !loadedRef.current) {
      loadedRef.current = true;
      setSections(normalizeSections(data.sections));
      setMeta({ title: data.title, templateId: data.templateId, targetCompany: data.targetCompany, isMaster: data.isMaster });
    }
  }, [data]);

  // Debounced autosave.
  useEffect(() => {
    if (save !== "dirty" || !sections || !meta) return;
    const t = setTimeout(async () => {
      setSave("saving");
      try {
        await api(`/api/resumes/${id}`, { method: "PUT", body: { sections, title: meta.title || "Untitled resume", templateId: meta.templateId, targetCompany: meta.targetCompany } });
        setSave((s) => (s === "saving" ? "saved" : s));
        qc.invalidateQueries({ queryKey: ["resumes"] });
      } catch (e) {
        setSave("error");
        toast.error(e instanceof Error ? e.message : "Couldn't save");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [save, sections, meta, id, qc]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (save === "dirty" || save === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [save]);

  const update = useCallback((fn: (s: ResumeSections) => ResumeSections) => {
    setSections((s) => (s ? fn(s) : s));
    setSave("dirty");
  }, []);
  const updateMeta = (patch: Partial<NonNullable<typeof meta>>) => {
    setMeta((m) => (m ? { ...m, ...patch } : m));
    setSave("dirty");
  };

  async function downloadPdf() {
    if (!sections || !meta) return;
    setExporting(true);
    try {
      const [{ pdf }, { ResumePdf }] = await Promise.all([import("@react-pdf/renderer"), import("./resume-pdf")]);
      const blob = await pdf(<ResumePdf sections={sections} template={meta.templateId} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(sections.personal.fullName || meta.title || "resume").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_")}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success("PDF downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Couldn't generate the PDF. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  async function makeMaster() {
    try {
      await api(`/api/resumes/${id}`, { method: "PUT", body: { isMaster: true } });
      setMeta((m) => (m ? { ...m, isMaster: true } : m));
      qc.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Set as master resume");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  if (error) {
    return (
      <div className="text-center">
        <p className="text-destructive">{error.message}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/resume">Back to resumes</Link>
        </Button>
      </div>
    );
  }
  if (isLoading || !sections || !meta || !data) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[70vh] rounded-2xl" />
        <Skeleton className="hidden h-[70vh] rounded-2xl lg:block" />
      </div>
    );
  }

  const editor = (
    <div className="space-y-4">
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label="Resume name" htmlFor="r-title">
            <Input id="r-title" value={meta.title} onChange={(e) => updateMeta({ title: e.target.value })} maxLength={100} />
          </Field>
          <Field label="Tailored for (company)" htmlFor="r-company">
            <Input id="r-company" value={meta.targetCompany} onChange={(e) => updateMeta({ targetCompany: e.target.value })} placeholder="Optional" maxLength={100} />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium">Template</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Template">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={meta.templateId === t.id}
                  onClick={() => updateMeta({ templateId: t.id })}
                  className={cn("rounded-xl border p-2.5 text-left transition hover:border-primary/50", meta.templateId === t.id && "border-primary bg-accent ring-1 ring-primary")}
                >
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">{t.description}</p>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Section title="Personal details">
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["fullName", "Full name", "text"],
              ["email", "Email", "email"],
              ["phone", "Phone", "tel"],
              ["location", "Location", "text"],
              ["linkedin", "LinkedIn URL", "url"],
              ["github", "GitHub URL", "url"],
              ["website", "Portfolio / website", "url"],
            ] as const
          ).map(([key, label, type]) => (
            <Field key={key} label={label} htmlFor={`p-${key}`}>
              <Input id={`p-${key}`} type={type} value={sections.personal[key]} onChange={(e) => update((s) => ({ ...s, personal: { ...s.personal, [key]: e.target.value } }))} />
            </Field>
          ))}
          <Field label="Professional summary" htmlFor="p-summary" className="sm:col-span-2" hint="2–3 lines: target role, top skills, what you've built.">
            <Textarea id="p-summary" rows={3} value={sections.personal.summary} onChange={(e) => update((s) => ({ ...s, personal: { ...s.personal, summary: e.target.value } }))} maxLength={1500} />
          </Field>
        </div>
      </Section>

      <ListSection
        title="Education"
        items={sections.education}
        onChange={(items) => update((s) => ({ ...s, education: items }))}
        create={() => ({ id: uid(), institution: "", degree: "", field: "", startYear: "", endYear: "", score: "" })}
        label={(e) => e.institution || "New education"}
        render={(e, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Institution" htmlFor={`e-i-${e.id}`} className="sm:col-span-2">
              <Input id={`e-i-${e.id}`} value={e.institution} onChange={(ev) => set({ institution: ev.target.value })} />
            </Field>
            <Field label="Degree" htmlFor={`e-d-${e.id}`}>
              <Input id={`e-d-${e.id}`} value={e.degree} onChange={(ev) => set({ degree: ev.target.value })} placeholder="B.Tech" />
            </Field>
            <Field label="Field" htmlFor={`e-f-${e.id}`}>
              <Input id={`e-f-${e.id}`} value={e.field} onChange={(ev) => set({ field: ev.target.value })} placeholder="Computer Science" />
            </Field>
            <Field label="Start year" htmlFor={`e-s-${e.id}`}>
              <Input id={`e-s-${e.id}`} value={e.startYear} onChange={(ev) => set({ startYear: ev.target.value })} maxLength={10} />
            </Field>
            <Field label="End year" htmlFor={`e-en-${e.id}`}>
              <Input id={`e-en-${e.id}`} value={e.endYear} onChange={(ev) => set({ endYear: ev.target.value })} maxLength={10} />
            </Field>
            <Field label="CGPA / %" htmlFor={`e-sc-${e.id}`}>
              <Input id={`e-sc-${e.id}`} value={e.score} onChange={(ev) => set({ score: ev.target.value })} placeholder="8.6 CGPA" />
            </Field>
          </div>
        )}
      />

      <ListSection
        title="Experience"
        items={sections.experience}
        onChange={(items) => update((s) => ({ ...s, experience: items }))}
        create={() => ({ id: uid(), company: "", role: "", location: "", start: "", end: "", bullets: [{ id: uid(), text: "" }] })}
        label={(e) => [e.role, e.company].filter(Boolean).join(" @ ") || "New experience"}
        render={(e, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role" htmlFor={`x-r-${e.id}`}>
              <Input id={`x-r-${e.id}`} value={e.role} onChange={(ev) => set({ role: ev.target.value })} placeholder="SDE Intern" />
            </Field>
            <Field label="Company" htmlFor={`x-c-${e.id}`}>
              <Input id={`x-c-${e.id}`} value={e.company} onChange={(ev) => set({ company: ev.target.value })} />
            </Field>
            <Field label="Start" htmlFor={`x-s-${e.id}`}>
              <Input id={`x-s-${e.id}`} value={e.start} onChange={(ev) => set({ start: ev.target.value })} placeholder="May 2025" />
            </Field>
            <Field label="End" htmlFor={`x-e-${e.id}`}>
              <Input id={`x-e-${e.id}`} value={e.end} onChange={(ev) => set({ end: ev.target.value })} placeholder="Jul 2025 / Present" />
            </Field>
            <Field label="Location" htmlFor={`x-l-${e.id}`} className="sm:col-span-2">
              <Input id={`x-l-${e.id}`} value={e.location} onChange={(ev) => set({ location: ev.target.value })} placeholder="Bengaluru / Remote" />
            </Field>
            <div className="sm:col-span-2">
              <BulletsEditor bullets={e.bullets} onChange={(b) => set({ bullets: b })} context={`Experience: ${e.role} at ${e.company}`} />
            </div>
          </div>
        )}
      />

      <ListSection
        title="Projects"
        items={sections.projects}
        onChange={(items) => update((s) => ({ ...s, projects: items }))}
        create={() => ({ id: uid(), name: "", techStack: "", link: "", bullets: [{ id: uid(), text: "" }] })}
        label={(p) => p.name || "New project"}
        extra={
          <Button variant="outline" size="sm" onClick={() => setGithubOpen(true)}>
            <GithubIcon /> Import from GitHub
          </Button>
        }
        render={(p, set) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project name" htmlFor={`pr-n-${p.id}`}>
              <Input id={`pr-n-${p.id}`} value={p.name} onChange={(ev) => set({ name: ev.target.value })} />
            </Field>
            <Field label="Tech stack" htmlFor={`pr-t-${p.id}`}>
              <Input id={`pr-t-${p.id}`} value={p.techStack} onChange={(ev) => set({ techStack: ev.target.value })} placeholder="React, Node.js, MongoDB" />
            </Field>
            <Field label="Link" htmlFor={`pr-l-${p.id}`} className="sm:col-span-2">
              <Input id={`pr-l-${p.id}`} type="url" value={p.link} onChange={(ev) => set({ link: ev.target.value })} placeholder="https://github.com/…" />
            </Field>
            <div className="sm:col-span-2">
              <BulletsEditor bullets={p.bullets} onChange={(b) => set({ bullets: b })} context={`Project: ${p.name} (${p.techStack})`} />
            </div>
          </div>
        )}
      />

      <ListSection
        title="Skills"
        items={sections.skills}
        onChange={(items) => update((s) => ({ ...s, skills: items }))}
        create={() => ({ id: uid(), category: "", items: "" })}
        label={(k) => k.category || "New skill group"}
        render={(k, set) => (
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <Field label="Category" htmlFor={`sk-c-${k.id}`}>
              <Input id={`sk-c-${k.id}`} value={k.category} onChange={(ev) => set({ category: ev.target.value })} placeholder="Languages" />
            </Field>
            <Field label="Skills (comma separated)" htmlFor={`sk-i-${k.id}`}>
              <Input id={`sk-i-${k.id}`} value={k.items} onChange={(ev) => set({ items: ev.target.value })} placeholder="Java, Python, SQL" />
            </Field>
          </div>
        )}
      />

      <Section title="Achievements">
        <BulletsEditor bullets={sections.achievements} onChange={(b) => update((s) => ({ ...s, achievements: b }))} context="Achievements" addLabel="Add achievement" />
      </Section>

      <ListSection
        title="Certifications"
        items={sections.certifications}
        onChange={(items) => update((s) => ({ ...s, certifications: items }))}
        create={() => ({ id: uid(), name: "", issuer: "", year: "", link: "" })}
        label={(c) => c.name || "New certification"}
        render={(c, set) => (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name" htmlFor={`c-n-${c.id}`}>
              <Input id={`c-n-${c.id}`} value={c.name} onChange={(ev) => set({ name: ev.target.value })} />
            </Field>
            <Field label="Issuer" htmlFor={`c-i-${c.id}`}>
              <Input id={`c-i-${c.id}`} value={c.issuer} onChange={(ev) => set({ issuer: ev.target.value })} />
            </Field>
            <Field label="Year" htmlFor={`c-y-${c.id}`}>
              <Input id={`c-y-${c.id}`} value={c.year} onChange={(ev) => set({ year: ev.target.value })} maxLength={10} />
            </Field>
          </div>
        )}
      />
    </div>
  );

  const preview = (
    <div className="rounded-2xl bg-muted/60 p-3 sm:p-6">
      <ResumePreview sections={sections} template={meta.templateId} />
    </div>
  );

  const ats = <AtsPanel resumeId={id} initialJd={data.targetJobDescription} history={data.atsHistory ?? []} beforeCheck={async () => {
    if (save === "dirty" || save === "saving") {
      await api(`/api/resumes/${id}`, { method: "PUT", body: { sections } });
      setSave("saved");
    }
  }} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm" aria-label="Back to resumes">
            <Link href="/resume">
              <ArrowLeft />
            </Link>
          </Button>
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{meta.title || "Untitled resume"}</h1>
          {meta.isMaster && (
            <Badge>
              <Crown /> Master
            </Badge>
          )}
          <SaveIndicator state={save} updatedAt={data.updatedAt} />
        </div>
        <div className="flex gap-2">
          {!meta.isMaster && (
            <Button variant="ghost" size="sm" onClick={makeMaster}>
              <Crown /> Make master
            </Button>
          )}
          <Button size="sm" onClick={downloadPdf} loading={exporting}>
            {!exporting && <Download />} Download PDF
          </Button>
        </div>
      </div>

      {/* Mobile / tablet: tabs */}
      <Tabs defaultValue="edit" className="lg:hidden">
        <TabsList className="w-full">
          <TabsTrigger value="edit">
            <PenLine /> Edit
          </TabsTrigger>
          <TabsTrigger value="preview">
            <Eye /> Preview
          </TabsTrigger>
          <TabsTrigger value="ats">
            <Gauge /> ATS
          </TabsTrigger>
        </TabsList>
        <TabsContent value="edit">{editor}</TabsContent>
        <TabsContent value="preview">{preview}</TabsContent>
        <TabsContent value="ats">{ats}</TabsContent>
      </Tabs>

      {/* Desktop: side by side */}
      <div className="hidden gap-6 lg:grid lg:grid-cols-[1fr_minmax(0,1fr)]">
        <div>{editor}</div>
        <div className="space-y-4">
          <div className="sticky top-20 space-y-4">
            {preview}
            {ats}
          </div>
        </div>
      </div>

      <GithubImportDialog
        open={githubOpen}
        onOpenChange={setGithubOpen}
        onImport={(projects) => {
          update((s) => ({ ...s, projects: [...s.projects, ...projects] }));
          toast.success(`Imported ${projects.length} project(s)`);
        }}
      />
    </div>
  );
}

function SaveIndicator({ state, updatedAt }: { state: SaveState; updatedAt: string }) {
  const map = {
    saved: { icon: Check, text: "Saved", cls: "text-muted-foreground" },
    saving: { icon: Loader2, text: "Saving…", cls: "text-muted-foreground [&_svg]:animate-spin" },
    dirty: { icon: PenLine, text: "Unsaved", cls: "text-muted-foreground" },
    error: { icon: CloudOff, text: "Not saved", cls: "text-destructive" },
  }[state];
  const Icon = map.icon;
  return (
    <span className={cn("hidden items-center gap-1 text-xs sm:inline-flex", map.cls)} aria-live="polite" title={updatedAt ? `Last saved ${relativeTime(updatedAt)}` : undefined}>
      <Icon className="size-3.5" /> {map.text}
    </span>
  );
}

function Section({ title, children, extra }: { title: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        {extra}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ListSection<T extends { id: string }>({
  title,
  items,
  onChange,
  create,
  render,
  label,
  extra,
}: {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
  label: (item: T) => string;
  extra?: React.ReactNode;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <Section title={title} extra={extra}>
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={item.id} className="rounded-xl border bg-background/50 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold">{label(item)}</p>
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">
                  <ArrowDown />
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => onChange(items.filter((x) => x.id !== item.id))} aria-label={`Remove ${label(item)}`}>
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>
            {render(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}
          </div>
        ))}
        <Button variant="outline" className="w-full border-dashed" onClick={() => onChange([...items, create()])}>
          <Plus /> Add {title.toLowerCase().replace(/s$/, "")}
        </Button>
      </div>
    </Section>
  );
}

function BulletsEditor({ bullets, onChange, context, addLabel = "Add bullet" }: { bullets: Bullet[]; onChange: (b: Bullet[]) => void; context: string; addLabel?: string }) {
  const [enhancing, setEnhancing] = useState<Bullet | null>(null);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Bullet points</p>
      {bullets.map((b, i) => (
        <div key={b.id} className="flex items-start gap-2">
          <span className="mt-2.5 text-muted-foreground" aria-hidden>
            •
          </span>
          <Textarea
            aria-label={`Bullet ${i + 1}`}
            rows={2}
            value={b.text}
            onChange={(e) => onChange(bullets.map((x) => (x.id === b.id ? { ...x, text: e.target.value } : x)))}
            placeholder="Built a … using … that …"
            className="min-h-16 flex-1"
            maxLength={600}
          />
          <div className="flex flex-col gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => setEnhancing(b)} disabled={b.text.trim().length < 3} aria-label="Enhance with AI" title="Enhance with AI">
              <Sparkles className="text-primary" />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={() => onChange(bullets.filter((x) => x.id !== b.id))} aria-label={`Remove bullet ${i + 1}`}>
              <X />
            </Button>
          </div>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={() => onChange([...bullets, { id: uid(), text: "" }])}>
        <Plus /> {addLabel}
      </Button>
      <EnhanceDialog
        bullet={enhancing}
        context={context}
        onClose={() => setEnhancing(null)}
        onApply={(text) => {
          if (enhancing) onChange(bullets.map((x) => (x.id === enhancing.id ? { ...x, text } : x)));
          setEnhancing(null);
        }}
      />
    </div>
  );
}

interface EnhanceResult {
  improved: string;
  needsMetric: boolean;
  questions: string[];
  source: "ai" | "rules";
}

function EnhanceDialog({ bullet, context, onClose, onApply }: { bullet: Bullet | null; context: string; onClose: () => void; onApply: (t: string) => void }) {
  const [facts, setFacts] = useState("");
  const [result, setResult] = useState<EnhanceResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!bullet) return;
    setBusy(true);
    try {
      setResult(await api<EnhanceResult>("/api/resume/enhance", { method: "POST", body: { bullet: bullet.text, context, facts } }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Enhance failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (bullet) {
      // Reset and auto-run the enhancer when a new bullet is opened.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFacts("");
      setResult(null);
      void (async () => {
        setBusy(true);
        try {
          setResult(await api<EnhanceResult>("/api/resume/enhance", { method: "POST", body: { bullet: bullet.text, context, facts: "" } }));
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Enhance failed");
        } finally {
          setBusy(false);
        }
      })();
    }
  }, [bullet, context]);

  return (
    <Dialog open={!!bullet} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-primary" /> Enhance bullet
          </DialogTitle>
          <DialogDescription>We rewrite with a strong action verb and impact. We never invent numbers; add real ones below.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-xl bg-muted p-3 text-sm">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">Original</p>
            {bullet?.text}
          </div>
          {busy && !result ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Improving…
            </div>
          ) : result ? (
            <div className="rounded-xl border border-primary/30 bg-accent/50 p-3 text-sm">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-accent-foreground">
                Suggested {result.source === "rules" && <Badge variant="outline">offline mode</Badge>}
              </p>
              {result.improved}
            </div>
          ) : null}
          {result?.needsMetric && result.questions.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Make it stronger with real numbers:</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {result.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <Textarea aria-label="Your answers" rows={2} value={facts} onChange={(e) => setFacts(e.target.value)} placeholder="e.g. 500+ students used it; cut page load from 3s to 1.2s" maxLength={600} />
              <Button variant="outline" size="sm" onClick={run} loading={busy} disabled={!facts.trim()}>
                <Sparkles /> Rewrite with these facts
              </Button>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => result && onApply(result.improved)} disabled={!result || busy}>
              <Check /> Use this
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface GhProject {
  id: string;
  name: string;
  techStack: string;
  link: string;
  bullets: Bullet[];
  stars: number;
}

function GithubImportDialog({ open, onOpenChange, onImport }: { open: boolean; onOpenChange: (o: boolean) => void; onImport: (p: Omit<GhProject, "stars">[]) => void }) {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["github-projects"], queryFn: () => api<GhProject[]>("/api/resume/github"), enabled: open, retry: false });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GithubIcon className="size-5" /> Import projects from GitHub
          </DialogTitle>
          <DialogDescription>Pick repos to add as projects. Their description, language and topics are used. Then polish the bullets.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3 text-sm">
            <p className="text-destructive">{error.message}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/settings">Open settings</Link>
              </Button>
            </div>
          </div>
        ) : !data?.length ? (
          <p className="text-sm text-muted-foreground">No public, non-fork repositories found.</p>
        ) : (
          <>
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {data.map((p) => (
                <li key={p.id}>
                  <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition hover:bg-muted/50", picked.has(p.id) && "border-primary bg-accent/50")}>
                    <input
                      type="checkbox"
                      className="mt-1 accent-[var(--color-primary)]"
                      checked={picked.has(p.id)}
                      onChange={() =>
                        setPicked((s) => {
                          const n = new Set(s);
                          if (n.has(p.id)) n.delete(p.id);
                          else n.add(p.id);
                          return n;
                        })
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold capitalize">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{p.techStack || "No language detected"}</span>
                      {p.bullets[0] && <span className="mt-1 line-clamp-2 block text-xs">{p.bullets[0].text}</span>}
                    </span>
                    {p.stars > 0 && <span className="text-xs text-muted-foreground">★ {p.stars}</span>}
                  </label>
                </li>
              ))}
            </ul>
            <Button
              disabled={!picked.size}
              onClick={() => {
                onImport(data.filter((p) => picked.has(p.id)).map((p) => ({ id: uid(), name: p.name, techStack: p.techStack, link: p.link, bullets: p.bullets.length ? p.bullets : [{ id: uid(), text: "" }] })));
                setPicked(new Set());
                onOpenChange(false);
              }}
            >
              Import {picked.size || ""} project{picked.size === 1 ? "" : "s"}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
