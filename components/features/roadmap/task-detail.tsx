"use client";

import { ArrowLeft, BadgeCheck, CheckCircle2, Clock, ExternalLink, Pause, Play, PlayCircle, SkipForward, Sparkles, XCircle, Video } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Confetti } from "@/components/shared/confetti";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { formatDay, minutesLabel } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";
import type { TaskStatus, TaskType, VerificationMethod } from "@/models/constants";
import { TaskTypeIcon, TYPE_META, VERIFY_LABEL } from "./task-meta";

interface TaskView {
  id: string;
  title: string;
  topic: string;
  topicLabel: string;
  type: TaskType;
  description: string;
  estimatedMinutes: number;
  status: TaskStatus;
  startedAt: string | null;
  verification: { method: VerificationMethod; passed: boolean; evidence: string };
  youtubeVideos: { videoId: string; title: string; channel: string; durationSeconds: number }[];
  youtubeSearch: string | null;
  date: string;
  weekNumber: number;
  weekTheme: string;
  rescheduled: boolean;
}
interface ResourceView {
  id: string;
  title: string;
  url: string;
  type: string;
  platform: string;
  difficulty: string;
  estimatedMinutes: number;
}
interface VerifyResponse {
  passed: boolean;
  message: string;
  score?: number;
  status: TaskStatus;
  details?: { questionId: string; correct: boolean; correctIndex: number; explanation: string }[];
}

function useTimer(running: boolean, startedAt: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  const elapsed = startedAt ? Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) : 0;
  return elapsed;
}

function fmt(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TaskDetail({ task: initial, resources, hasLeetcode, hasGithub }: { task: TaskView; resources: ResourceView[]; hasLeetcode: boolean; hasGithub: boolean }) {
  const router = useRouter();
  const [task, setTask] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [confetti, setConfetti] = useState(0);
  const [timerOn, setTimerOn] = useState(initial.status === "in_progress");
  const elapsed = useTimer(timerOn, task.startedAt);
  const done = task.status === "completed";

  async function start() {
    setBusy("start");
    try {
      const r = await api<{ status: TaskStatus; startedAt: string }>(`/api/roadmap/tasks/${task.id}/start`, { method: "POST" });
      setTask((t) => ({ ...t, status: r.status, startedAt: r.startedAt }));
      setTimerOn(true);
      toast.success("Timer started. You've got this! 💪");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't start task");
    } finally {
      setBusy(null);
    }
  }

  async function verify(body: Record<string, unknown> = {}) {
    setBusy("verify");
    try {
      const r = await api<VerifyResponse>(`/api/roadmap/tasks/${task.id}/verify`, { method: "POST", body });
      setResult(r);
      setTask((t) => ({ ...t, status: r.status, startedAt: t.startedAt ?? new Date().toISOString(), verification: { ...t.verification, passed: r.passed } }));
      if (r.passed) {
        setTimerOn(false);
        setConfetti(Date.now());
        toast.success(r.message);
        router.refresh();
      } else {
        toast.info(r.message);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Verification failed");
    } finally {
      setBusy(null);
    }
  }

  async function skip() {
    setBusy("skip");
    try {
      const r = await api<{ status: TaskStatus }>(`/api/roadmap/tasks/${task.id}/skip`, { method: "POST" });
      setTask((t) => ({ ...t, status: r.status }));
      toast(r.status === "skipped" ? "Task skipped" : "Task restored");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update task");
    } finally {
      setBusy(null);
    }
  }

  const meta = TYPE_META[task.type];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Confetti fireKey={confetti} />
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/roadmap">
          <ArrowLeft /> Roadmap
        </Link>
      </Button>

      <div className="flex items-start gap-4">
        <TaskTypeIcon type={task.type} done={done} className="size-12 rounded-2xl [&_svg]:size-6" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              Week {task.weekNumber} · {formatDay(task.date)}
            </span>
            <Badge variant="secondary">{meta.label}</Badge>
            <Badge variant="outline">{task.topicLabel}</Badge>
            {task.rescheduled && <Badge variant="warning">Rescheduled</Badge>}
          </div>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-balance sm:text-2xl">{task.title}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" /> {minutesLabel(task.estimatedMinutes)} · {VERIFY_LABEL[task.verification.method]}
          </p>
        </div>
      </div>

      {done ? (
        <div className="flex animate-pop items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4">
          <BadgeCheck className="size-6 text-success" />
          <div>
            <p className="font-semibold text-success">Completed & verified</p>
            {(result?.message || task.verification.evidence) && <p className="text-sm text-muted-foreground">{result?.message || task.verification.evidence}</p>}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="font-mono text-3xl font-bold tabular-nums" aria-live="off" aria-label="Elapsed time">
                {fmt(elapsed)}
              </div>
              <p className="text-xs text-muted-foreground">
                {task.status === "in_progress" ? "Time on this task" : "Start the timer when you begin"}
                <br />
                Goal: {minutesLabel(task.estimatedMinutes)}
              </p>
            </div>
            <div className="flex gap-2">
              {task.status === "pending" || task.status === "skipped" ? (
                <Button onClick={start} loading={busy === "start"} disabled={task.status === "skipped"}>
                  <Play /> Start task
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setTimerOn((v) => !v)}>
                  {timerOn ? <Pause /> : <Play />} {timerOn ? "Pause timer" : "Resume timer"}
                </Button>
              )}
              <Button variant="ghost" onClick={skip} loading={busy === "skip"}>
                <SkipForward /> {task.status === "skipped" ? "Restore" : "Skip"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {task.description && (
        <Card>
          <CardHeader>
            <CardTitle>What to do</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/85">{task.description}</p>
          </CardContent>
        </Card>
      )}

      {(task.youtubeVideos.length > 0 || task.youtubeSearch) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="size-4 text-red-500" /> Videos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {task.youtubeVideos.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {task.youtubeVideos.map((v) => (
                  <a key={v.videoId} href={`https://www.youtube.com/watch?v=${v.videoId}`} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-xl border transition hover:border-primary/40">
                    <div className="relative aspect-video bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`} alt="" className="size-full object-cover" loading="lazy" />
                      <PlayCircle className="absolute inset-0 m-auto size-12 text-white drop-shadow-lg transition group-hover:scale-110" />
                      <span className="absolute right-2 bottom-2 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">{Math.round(v.durationSeconds / 60)} min</span>
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-2 text-sm font-medium">{v.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{v.channel}</p>
                    </div>
                  </a>
                ))}
              </div>
            ) : null}
            {task.youtubeSearch && (
              <a href={task.youtubeSearch} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                {task.youtubeVideos.length ? "More videos on YouTube" : "Find tutorial videos on YouTube"} <ExternalLink className="size-3.5" />
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {resources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resources</CardTitle>
            <CardDescription>Hand-picked from the PlaceU library</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2">
              {resources.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border p-3 transition hover:border-primary/40 hover:bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground capitalize">
                        {r.platform} · {r.type} · ~{r.estimatedMinutes} min
                      </p>
                    </div>
                    <Badge variant={r.difficulty === "hard" ? "destructive" : r.difficulty === "medium" ? "warning" : "success"} className="capitalize">
                      {r.difficulty}
                    </Badge>
                    <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {!done && task.status !== "skipped" && (
        <VerificationPanel task={task} busy={busy === "verify"} onVerify={verify} result={result} hasLeetcode={hasLeetcode} hasGithub={hasGithub} />
      )}
    </div>
  );
}

function VerificationPanel({
  task,
  busy,
  onVerify,
  result,
  hasLeetcode,
  hasGithub,
}: {
  task: TaskView;
  busy: boolean;
  onVerify: (body?: Record<string, unknown>) => void;
  result: VerifyResponse | null;
  hasLeetcode: boolean;
  hasGithub: boolean;
}) {
  const [link, setLink] = useState("");
  const [writeup, setWriteup] = useState("");
  const method = task.verification.method;

  if (task.type === "mock") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Complete a mock interview</CardTitle>
          <CardDescription>Finish any AI mock interview, then come back and verify.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/interviews">Start a mock interview</Link>
          </Button>
          <Button variant="outline" onClick={() => onVerify()} loading={busy}>
            <CheckCircle2 /> I&apos;ve finished it
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (method === "quiz") return <QuizPanel topic={task.topic} busy={busy} onSubmit={(answers) => onVerify({ answers })} result={result} />;

  if (method === "none") {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Finished the material? Mark it done to keep your streak going.</p>
          <Button variant="success" onClick={() => onVerify()} loading={busy}>
            <CheckCircle2 /> Mark complete
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isLeet = method === "leetcode" && hasLeetcode;
  const isGit = method === "github" && hasGithub;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" /> Verify your work
        </CardTitle>
        <CardDescription>
          {isLeet
            ? "Solve the problems on LeetCode. We'll compare your solved count for this topic against when you started."
            : isGit
              ? "Push your project to a public GitHub repo. We'll look for recent commits (paste the repo URL to check a specific one)."
              : "Paste a link to your work (LeetCode submission, GitHub, Colab…) and/or explain your approach."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isLeet && (
          <Field label={isGit ? "Repository URL (optional)" : "Link to your work"} htmlFor="verify-link">
            <Input id="verify-link" type="url" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
          </Field>
        )}
        {!isLeet && !isGit && (
          <Field label="Your approach / what you learned" htmlFor="verify-writeup" hint={`${writeup.trim().split(/\s+/).filter(Boolean).length} words`}>
            <Textarea id="verify-writeup" rows={4} placeholder="e.g. I used two pointers because the array was sorted…" value={writeup} onChange={(e) => setWriteup(e.target.value)} />
          </Field>
        )}
        {result && !result.passed && (
          <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm" role="status">
            <XCircle className="mt-0.5 size-4 shrink-0 text-warning" /> {result.message}
          </p>
        )}
        <Button onClick={() => onVerify({ link: link || undefined, writeup: writeup || undefined })} loading={busy}>
          <BadgeCheck /> {isLeet ? "Check LeetCode progress" : isGit ? "Check GitHub" : "Submit for review"}
        </Button>
      </CardContent>
    </Card>
  );
}

interface QuizData {
  label: string;
  questions: { id: string; prompt: string; options: string[] }[];
}

function QuizPanel({ topic, busy, onSubmit, result }: { topic: string; busy: boolean; onSubmit: (a: { questionId: string; answerIndex: number }[]) => void; result: VerifyResponse | null }) {
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    setAnswers({});
    try {
      setQuiz(await api<QuizData>(`/api/quiz/${topic}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the quiz");
    }
  }
  useEffect(() => {
    // Fetch a fresh question set whenever the topic changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic]);

  const graded = result?.details ? new Map(result.details.map((d) => [d.questionId, d])) : null;
  const all = quiz ? quiz.questions.every((q) => answers[q.id] !== undefined) : false;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Checkpoint quiz{quiz ? `: ${quiz.label}` : ""}</CardTitle>
        <CardDescription>Score 70% or more to clear this checkpoint. You can retry with a new set of questions.</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="text-sm">
            <p className="text-destructive">{error}</p>
            <Button variant="outline" className="mt-3" onClick={load}>
              Retry
            </Button>
          </div>
        ) : !quiz ? (
          <p className="text-sm text-muted-foreground">Loading questions…</p>
        ) : (
          <div className="space-y-6">
            {result?.score !== undefined && (
              <div className={cn("rounded-xl p-4 text-sm font-medium", result.passed ? "bg-success/10 text-success" : "bg-warning/15")} role="status">
                {result.message}
              </div>
            )}
            {quiz.questions.map((q, qi) => {
              const g = graded?.get(q.id);
              return (
                <fieldset key={q.id}>
                  <legend className="mb-2 text-sm font-semibold">
                    {qi + 1}. {q.prompt}
                  </legend>
                  <div className="grid gap-2">
                    {q.options.map((o, oi) => {
                      const chosen = answers[q.id] === oi;
                      const isCorrect = g && g.correctIndex === oi;
                      const isWrong = g && chosen && !g.correct;
                      return (
                        <label
                          key={oi}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition hover:border-primary/40",
                            chosen && !g && "border-primary bg-accent",
                            isCorrect && "border-success bg-success/10",
                            isWrong && "border-destructive bg-destructive/10",
                            g && "cursor-default",
                          )}
                        >
                          <input type="radio" name={q.id} className="accent-[var(--color-primary)]" checked={chosen} disabled={Boolean(g)} onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))} />
                          {o}
                        </label>
                      );
                    })}
                  </div>
                  {g && <p className="mt-2 text-xs text-muted-foreground">💡 {g.explanation}</p>}
                </fieldset>
              );
            })}
            {graded && !result?.passed ? (
              <Button variant="outline" onClick={load}>
                Try a new set of questions
              </Button>
            ) : !graded ? (
              <Button disabled={!all} loading={busy} onClick={() => onSubmit(Object.entries(answers).map(([questionId, answerIndex]) => ({ questionId, answerIndex })))}>
                Submit answers
              </Button>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
