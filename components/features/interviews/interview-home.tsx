"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Briefcase, Code2, History, MessagesSquare, Mic, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";

interface Item {
  _id: string;
  type: "ai_hr" | "ai_technical";
  topic: string;
  company: string;
  status: "in_progress" | "completed";
  feedback?: { overallScore: number };
  questionCount: number;
  maxQuestions: number;
  createdAt: string;
}

export function InterviewHome({ topics }: { topics: { key: string; label: string }[] }) {
  const router = useRouter();
  const [type, setType] = useState<"ai_hr" | "ai_technical">("ai_technical");
  const [topic, setTopic] = useState(topics[0]?.key ?? "general");
  const [company, setCompany] = useState("");
  const [maxQuestions, setMax] = useState(6);
  const { data, isLoading } = useQuery({ queryKey: ["interviews"], queryFn: () => api<Item[]>("/api/interviews") });
  const start = useMutation({
    mutationFn: () => api<{ id: string }>("/api/interviews", { method: "POST", body: { type, topic, company, maxQuestions } }),
    onSuccess: (r) => router.push(`/interviews/${r.id}`),
    onError: (e) => toast.error(e.message),
  });
  const topicLabel = (k: string) => (k === "hr" ? "HR round" : (topics.find((t) => t.key === k)?.label ?? k));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Start a mock interview</CardTitle>
          <CardDescription>Text-based, with optional voice answers. About 10–15 minutes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Interview type">
            {[
              { v: "ai_technical" as const, icon: Code2, title: "Technical", text: "DSA, core CS, role skills" },
              { v: "ai_hr" as const, icon: Briefcase, title: "HR / behavioural", text: "STAR, motivation, teamwork" },
            ].map((o) => (
              <button
                key={o.v}
                role="radio"
                aria-checked={type === o.v}
                onClick={() => setType(o.v)}
                className={cn("rounded-2xl border p-4 text-left transition hover:border-primary/50", type === o.v && "border-primary bg-accent ring-1 ring-primary")}
              >
                <o.icon className="size-5 text-primary" />
                <p className="mt-2 font-semibold">{o.title}</p>
                <p className="text-xs text-muted-foreground">{o.text}</p>
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {type === "ai_technical" && (
              <Field label="Topic" htmlFor="iv-topic">
                <Select id="iv-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  {topics.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Company (optional)" htmlFor="iv-company">
              <Input id="iv-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Infosys" maxLength={80} />
            </Field>
            <Field label="Questions" htmlFor="iv-max">
              <Select id="iv-max" value={maxQuestions} onChange={(e) => setMax(Number(e.target.value))}>
                {[3, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} questions
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Button size="lg" className="w-full" onClick={() => start.mutate()} loading={start.isPending}>
            <Mic /> Start interview
          </Button>
          <div className="flex items-start gap-3 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
            <Users className="mt-0.5 size-4 shrink-0" />
            <p>Live peer mock interviews (matchmaking, shared code editor and video) are coming in a future update.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4" /> Past interviews
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : !data?.length ? (
            <EmptyState icon={MessagesSquare} title="No interviews yet" description="Your first mock is the hardest. Start one and you'll get a detailed report." className="py-8" />
          ) : (
            <ul className="space-y-2">
              {data.map((iv) => (
                <li key={iv._id}>
                  <Link href={`/interviews/${iv._id}`} className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-muted/40">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-sm font-bold", iv.feedback ? (iv.feedback.overallScore >= 70 ? "bg-success/15 text-success" : iv.feedback.overallScore >= 50 ? "bg-accent text-accent-foreground" : "bg-warning/20") : "bg-muted text-muted-foreground")}>
                      {iv.feedback ? iv.feedback.overallScore : "…"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {iv.type === "ai_hr" ? "HR round" : topicLabel(iv.topic)}
                        {iv.company && ` · ${iv.company}`}
                      </p>
                      <p className="text-xs text-muted-foreground">{relativeTime(iv.createdAt)}</p>
                    </div>
                    {iv.status === "in_progress" ? <Badge variant="warning">Resume</Badge> : <ArrowRight className="size-4 text-muted-foreground" />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
