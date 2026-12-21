"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bot, CheckCircle2, Flag, Lightbulb, Mic, MicOff, Send, Sparkles, ThumbsUp, TrendingUp, User, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Confetti } from "@/components/shared/confetti";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { api } from "@/lib/utils/fetcher";

interface Entry {
  speaker: "interviewer" | "candidate";
  text: string;
  at: string;
}
interface Interview {
  _id: string;
  type: "ai_hr" | "ai_technical";
  topic: string;
  company: string;
  status: "in_progress" | "completed";
  transcript: Entry[];
  questionCount: number;
  maxQuestions: number;
  durationSeconds: number;
  feedback?: { overallScore: number; strengths: string[]; improvements: string[]; fillerWordCount: number; betterAnswers: { question: string; suggestion: string }[]; summary: string };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

const noopSubscribe = () => () => {};
const recognitionCtor = () => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function InterviewRoom({ id }: { id: string }) {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["interview", id], queryFn: () => api<Interview>(`/api/interviews/${id}`) });
  const [local, setIv] = useState<Interview | null>(null);
  const iv = local ?? data ?? null;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [listening, setListening] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const voiceSupported = useSyncExternalStore(noopSubscribe, () => Boolean(recognitionCtor()), () => false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const baseTextRef = useRef("");

  useEffect(() => () => recRef.current?.stop(), []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [iv?.transcript.length, sending]);

  const last = iv?.transcript.at(-1);
  useEffect(() => {
    if (!speak || !last || last.speaker !== "interviewer" || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(last.text);
    u.lang = "en-IN";
    window.speechSynthesis.speak(u);
  }, [last, speak]);

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognition();
    if (!rec) {
      toast.error("Voice input isn't supported in this browser. Try Chrome.");
      return;
    }
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = true;
    baseTextRef.current = text ? `${text.trim()} ` : "";
    rec.onresult = (e) => {
      let finalText = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setText(baseTextRef.current + finalText + interim);
    };
    rec.onend = () => setListening(false);
    rec.onerror = (e) => {
      setListening(false);
      if (e.error !== "aborted" && e.error !== "no-speech") toast.error(`Microphone error: ${e.error}`);
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  async function send() {
    if (!iv || !text.trim() || sending) return;
    recRef.current?.stop();
    const answer = text.trim();
    setSending(true);
    setIv({ ...iv, transcript: [...iv.transcript, { speaker: "candidate", text: answer, at: new Date().toISOString() }] });
    setText("");
    try {
      const r = await api<{ transcript: Entry[]; questionCount: number; done: boolean }>(`/api/interviews/${id}/message`, { method: "POST", body: { text: answer } });
      setIv((prev) => (prev ? { ...prev, transcript: r.transcript, questionCount: r.questionCount } : prev));
      if (r.done) await finish();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't send");
      setIv((prev) => (prev ? { ...prev, transcript: prev.transcript.slice(0, -1) } : prev));
      setText(answer);
    } finally {
      setSending(false);
    }
  }

  async function finish() {
    setFinishing(true);
    try {
      const r = await api<Interview>(`/api/interviews/${id}/finish`, { method: "POST" });
      setIv(r);
      qc.invalidateQueries({ queryKey: ["interviews"] });
      if ((r.feedback?.overallScore ?? 0) >= 60) setConfetti(Date.now());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't generate feedback");
    } finally {
      setFinishing(false);
    }
  }

  if (error) return <p className="text-destructive">{error.message}</p>;
  if (isLoading || !iv) return <Skeleton className="h-[70vh] rounded-2xl" />;

  const title = iv.type === "ai_hr" ? "HR interview" : "Technical interview";
  const answered = iv.transcript.filter((t) => t.speaker === "candidate").length;

  if (iv.status === "completed" && iv.feedback) return <FeedbackReport iv={iv} confetti={confetti} />;

  return (
    <div className="mx-auto flex h-[calc(100dvh-12rem)] max-w-3xl flex-col lg:h-[calc(100dvh-9rem)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm" aria-label="Back">
            <Link href="/interviews">
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-semibold">
              {title}
              {iv.company && ` · ${iv.company}`}
            </h1>
            <p className="text-xs text-muted-foreground">
              Question {Math.min(iv.questionCount, iv.maxQuestions)} of {iv.maxQuestions}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setSpeak((s) => !s)} aria-label={speak ? "Stop reading questions aloud" : "Read questions aloud"} aria-pressed={speak}>
            {speak ? <Volume2 /> : <VolumeX />}
          </Button>
          <Button variant="outline" size="sm" onClick={finish} loading={finishing} disabled={answered === 0 || sending}>
            <Flag /> End & get feedback
          </Button>
        </div>
      </div>
      <Progress value={(answered / iv.maxQuestions) * 100} className="mb-3 h-1.5" />

      <div className="flex-1 space-y-4 overflow-y-auto rounded-2xl border bg-card p-4 sm:p-5" aria-live="polite">
        {iv.transcript.map((t, i) => (
          <div key={i} className={cn("flex animate-fade-up gap-3", t.speaker === "candidate" && "flex-row-reverse")}>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", t.speaker === "interviewer" ? "bg-primary text-primary-foreground" : "bg-muted")}>
              {t.speaker === "interviewer" ? <Bot className="size-4" /> : <User className="size-4" />}
            </span>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap", t.speaker === "interviewer" ? "rounded-tl-sm bg-muted" : "rounded-tr-sm bg-primary text-primary-foreground")}>{t.text}</div>
          </div>
        ))}
        {(sending || finishing) && (
          <div className="flex gap-3">
            <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
              <Bot className="size-4" />
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-muted px-4 py-3">
              {finishing ? (
                <span className="text-sm text-muted-foreground">Preparing your feedback report…</span>
              ) : (
                [0, 1, 2].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: `${d * 0.15}s` }} />)
              )}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="mt-3 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <Textarea
          aria-label="Your answer"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={listening ? "Listening… speak your answer" : "Type your answer (Enter to send, Shift+Enter for a new line)"}
          className="max-h-40 min-h-14 flex-1"
          disabled={finishing}
          maxLength={4000}
        />
        {voiceSupported && (
          <Button type="button" variant={listening ? "destructive" : "outline"} size="icon" onClick={toggleMic} aria-label={listening ? "Stop voice input" : "Answer with voice"} aria-pressed={listening}>
            {listening ? <MicOff /> : <Mic />}
          </Button>
        )}
        <Button type="submit" size="icon" disabled={!text.trim() || sending || finishing} aria-label="Send answer">
          <Send />
        </Button>
      </form>
    </div>
  );
}

function FeedbackReport({ iv, confetti }: { iv: Interview; confetti: number }) {
  const f = iv.feedback!;
  const color = f.overallScore >= 70 ? "text-success" : f.overallScore >= 50 ? "text-primary" : "text-warning";
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Confetti fireKey={confetti} />
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/interviews">
          <ArrowLeft /> All interviews
        </Link>
      </Button>
      <Card className="overflow-hidden">
        <div className="flex flex-col items-center gap-4 bg-gradient-to-br from-accent to-card p-6 text-center sm:flex-row sm:text-left">
          <div className={cn("grid size-24 shrink-0 animate-pop place-items-center rounded-full border-4 border-current bg-card text-3xl font-extrabold", color)}>{f.overallScore}</div>
          <div>
            <p className="text-sm text-muted-foreground">
              {iv.type === "ai_hr" ? "HR interview" : "Technical interview"}
              {iv.company && ` · ${iv.company}`} · {Math.max(1, Math.round(iv.durationSeconds / 60))} min
            </p>
            <h1 className="mt-1 text-xl font-bold">{f.summary}</h1>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Badge variant={f.fillerWordCount > 5 ? "warning" : "success"}>{f.fillerWordCount} filler words</Badge>
              <Badge variant="secondary">{iv.transcript.filter((t) => t.speaker === "candidate").length} answers</Badge>
            </div>
          </div>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-success">
              <ThumbsUp className="size-4" /> Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {f.strengths.map((s) => (
                <li key={s} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> {s}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <TrendingUp className="size-4" /> To improve
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {f.improvements.length ? (
                f.improvements.map((s) => (
                  <li key={s} className="flex gap-2">
                    <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" /> {s}
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">Nothing major. Great job!</li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>
      {f.betterAnswers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" /> Suggested better answers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {f.betterAnswers.map((b) => (
              <div key={b.question} className="rounded-xl border p-4">
                <p className="text-sm font-semibold">{b.question}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{b.suggestion}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <details className="rounded-2xl border bg-card p-5">
        <summary className="cursor-pointer font-semibold">Full transcript</summary>
        <div className="mt-4 space-y-3 text-sm">
          {iv.transcript.map((t, i) => (
            <p key={i}>
              <span className={cn("font-semibold", t.speaker === "interviewer" ? "text-primary" : "")}>{t.speaker === "interviewer" ? "Interviewer" : "You"}:</span> {t.text}
            </p>
          ))}
        </div>
      </details>
      <div className="flex justify-center">
        <Button asChild size="lg">
          <Link href="/interviews">Practise again</Link>
        </Button>
      </div>
    </div>
  );
}
