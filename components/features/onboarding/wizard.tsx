"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Brain, Check, Clock, Code2, GraduationCap, Loader2, Sparkles, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { GithubIcon } from "@/components/shared/brand-icons";
import { Confetti } from "@/components/shared/confetti";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils/cn";
import { api } from "@/lib/utils/fetcher";
import { linksSchema, profileSchema, scheduleSchema } from "@/lib/validators";
import { COMPANY_TYPES, PRODUCT_COMPANIES, ROLE_LABELS, SERVICE_COMPANIES, TARGET_ROLES, type CompanyType, type TargetRole } from "@/models/constants";

type Profile = z.infer<typeof profileSchema>;
type Schedule = z.infer<typeof scheduleSchema>;
type Links = z.infer<typeof linksSchema>;
interface Targets {
  targetRole: TargetRole;
  targetCompanyType: CompanyType;
  targetCompanies: string[];
}
interface Answer {
  questionId: string;
  answerIndex: number;
}
interface Question {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
  category: string;
  difficulty: string;
  index: number;
  total: number;
}

const STEPS = [
  { title: "Profile", icon: GraduationCap },
  { title: "Goals", icon: Target },
  { title: "Schedule", icon: Clock },
  { title: "Profiles", icon: Code2 },
  { title: "Skill test", icon: Brain },
];

function addMonthsKey(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function OnboardingWizard({ initial }: { initial: { name: string; college: string; branch: string; graduationYear: number; githubUsername: string } }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>({ name: initial.name, college: initial.college, branch: initial.branch, graduationYear: initial.graduationYear });
  const [targets, setTargets] = useState<Targets>({ targetRole: "SDE", targetCompanyType: "both", targetCompanies: [] });
  const [schedule, setSchedule] = useState<Schedule>({ placementDate: addMonthsKey(4), hoursPerDay: 2 });
  const [links, setLinks] = useState<Links>({ githubUsername: initial.githubUsername, leetcodeUsername: "", codeforcesHandle: "", linkedinUrl: "" });
  const [phase, setPhase] = useState<"form" | "generating" | "done">("form");
  const [confetti, setConfetti] = useState(0);

  async function finish(answers: Answer[]) {
    setPhase("generating");
    try {
      await api("/api/onboarding/complete", { method: "POST", body: { profile, targets, schedule, links, answers } });
      setPhase("done");
      setConfetti(Date.now());
      setTimeout(() => {
        router.replace("/dashboard?welcome=1");
        router.refresh();
      }, 1800);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't generate your roadmap");
      setPhase("form");
    }
  }

  if (phase !== "form") {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <Confetti fireKey={confetti} />
        <div className="w-full max-w-md text-center">
          <div className={cn("mx-auto grid size-20 place-items-center rounded-3xl text-white shadow-xl", phase === "done" ? "animate-pop bg-success" : "bg-primary")}>
            {phase === "done" ? <Check className="size-10" /> : <Sparkles className="size-9 animate-pulse" />}
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">{phase === "done" ? "Your roadmap is ready!" : "Building your personal roadmap…"}</h1>
          <p className="mt-2 text-muted-foreground">
            {phase === "done"
              ? "Taking you to your dashboard."
              : "Scoring your diagnostic, checking your coding profiles, planning each week and attaching real resources. This can take up to a minute."}
          </p>
          {phase === "generating" && (
            <ul className="mx-auto mt-8 max-w-xs space-y-3 text-left text-sm">
              {["Analysing skill gaps", "Fetching LeetCode & GitHub stats", "Planning week-by-week modules", "Attaching videos & practice problems"].map((t, i) => (
                <li key={t} className="flex animate-fade-up items-center gap-3" style={{ animationDelay: `${i * 0.6}s` }}>
                  <Loader2 className="size-4 animate-spin text-primary" /> {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-5 sm:px-6">
      <header className="flex items-center justify-between">
        <Logo href="/" />
        <ThemeToggle />
      </header>

      <div className="mt-8">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Step {step + 1} of {STEPS.length}
          </span>
          <span>{STEPS[step].title}</span>
        </div>
        <Progress value={((step + 1) / STEPS.length) * 100} className="mt-2" />
        <ol className="mt-4 hidden grid-cols-5 gap-2 sm:grid" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.title} className={cn("flex items-center gap-2 text-xs font-medium", i <= step ? "text-foreground" : "text-muted-foreground")}>
              <span className={cn("grid size-6 place-items-center rounded-full border", i < step ? "border-success bg-success text-white" : i === step ? "border-primary bg-primary text-primary-foreground" : "")}>
                {i < step ? <Check className="size-3.5" /> : <s.icon className="size-3.5" />}
              </span>
              {s.title}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex-1 animate-fade-up" key={step}>
        {step === 0 && (
          <ProfileStep
            value={profile}
            onNext={(v) => {
              setProfile(v);
              setStep(1);
            }}
          />
        )}
        {step === 1 && (
          <TargetsStep
            value={targets}
            onBack={() => setStep(0)}
            onNext={(v) => {
              setTargets(v);
              setStep(2);
            }}
          />
        )}
        {step === 2 && (
          <ScheduleStep
            value={schedule}
            onBack={() => setStep(1)}
            onNext={(v) => {
              setSchedule(v);
              setStep(3);
            }}
          />
        )}
        {step === 3 && (
          <LinksStep
            value={links}
            onBack={() => setStep(2)}
            onNext={(v) => {
              setLinks(v);
              setStep(4);
            }}
          />
        )}
        {step === 4 && <SkillTest role={targets.targetRole} onBack={() => setStep(3)} onDone={finish} />}
      </div>
    </div>
  );
}

function StepTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 text-muted-foreground">{sub}</p>
    </div>
  );
}

function Nav({ onBack, nextLabel = "Continue", loading }: { onBack?: () => void; nextLabel?: string; loading?: boolean }) {
  return (
    <div className="mt-8 flex items-center justify-between gap-3">
      {onBack ? (
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
      ) : (
        <span />
      )}
      <Button type="submit" size="lg" loading={loading}>
        {nextLabel} <ArrowRight />
      </Button>
    </div>
  );
}

function ProfileStep({ value, onNext }: { value: Profile; onNext: (v: Profile) => void }) {
  const { register, handleSubmit, formState } = useForm<Profile>({ resolver: zodResolver(profileSchema), defaultValues: value });
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit(onNext)} noValidate>
      <StepTitle title="Let's get to know you" sub="We use this to personalise your plan and find interview experiences from your college." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" error={e.name?.message} className="sm:col-span-2">
          <Input id="name" autoComplete="name" aria-invalid={!!e.name} {...register("name")} />
        </Field>
        <Field label="College" htmlFor="college" error={e.college?.message} className="sm:col-span-2">
          <Input id="college" placeholder="e.g. NIT Trichy" aria-invalid={!!e.college} {...register("college")} />
        </Field>
        <Field label="Branch" htmlFor="branch" error={e.branch?.message}>
          <Input id="branch" placeholder="e.g. CSE" aria-invalid={!!e.branch} {...register("branch")} />
        </Field>
        <Field label="Graduation year" htmlFor="graduationYear" error={e.graduationYear?.message}>
          <Input id="graduationYear" type="number" inputMode="numeric" aria-invalid={!!e.graduationYear} {...register("graduationYear", { valueAsNumber: true })} />
        </Field>
      </div>
      <Nav />
    </form>
  );
}

function TargetsStep({ value, onBack, onNext }: { value: Targets; onBack: () => void; onNext: (v: Targets) => void }) {
  const [v, setV] = useState(value);
  const [custom, setCustom] = useState("");
  const suggestions = v.targetCompanyType === "service" ? SERVICE_COMPANIES : v.targetCompanyType === "product" ? PRODUCT_COMPANIES : [...SERVICE_COMPANIES.slice(0, 5), ...PRODUCT_COMPANIES.slice(0, 7)];
  const toggle = (c: string) =>
    setV((s) => ({
      ...s,
      targetCompanies: s.targetCompanies.includes(c) ? s.targetCompanies.filter((x) => x !== c) : s.targetCompanies.length >= 10 ? s.targetCompanies : [...s.targetCompanies, c],
    }));
  const addCustom = () => {
    const c = custom.trim().slice(0, 60);
    if (c && !v.targetCompanies.includes(c)) toggle(c);
    setCustom("");
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext(v);
      }}
    >
      <StepTitle title="What are you aiming for?" sub="Your target role and companies decide which topics come first in your roadmap." />
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Target role</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TARGET_ROLES.map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setV((s) => ({ ...s, targetRole: r }))}
              aria-pressed={v.targetRole === r}
              className={cn("rounded-xl border p-3 text-left text-sm font-medium transition hover:border-primary/50", v.targetRole === r && "border-primary bg-accent text-accent-foreground ring-1 ring-primary")}
            >
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-6">
        <legend className="mb-3 text-sm font-medium">Company type</legend>
        <div className="grid grid-cols-3 gap-2">
          {COMPANY_TYPES.map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setV((s) => ({ ...s, targetCompanyType: t }))}
              aria-pressed={v.targetCompanyType === t}
              className={cn("rounded-xl border p-3 text-sm font-medium capitalize transition hover:border-primary/50", v.targetCompanyType === t && "border-primary bg-accent text-accent-foreground ring-1 ring-primary")}
            >
              {t === "both" ? "Both" : t === "service" ? "Service" : "Product"}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-6">
        <legend className="mb-1 text-sm font-medium">Dream companies</legend>
        <p className="mb-3 text-xs text-muted-foreground">Pick up to 10. We&apos;ll show a readiness score for each one.</p>
        <div className="flex flex-wrap gap-2">
          {[...new Set([...suggestions, ...v.targetCompanies])].map((c) => {
            const on = v.targetCompanies.includes(c);
            return (
              <button
                type="button"
                key={c}
                onClick={() => toggle(c)}
                aria-pressed={on}
                className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}
              >
                {on && <Check className="size-3.5" />} {c}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <Input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Add another company"
            aria-label="Add another company"
          />
          <Button type="button" variant="outline" onClick={addCustom}>
            Add
          </Button>
        </div>
      </fieldset>
      <Nav onBack={onBack} />
    </form>
  );
}

function ScheduleStep({ value, onBack, onNext }: { value: Schedule; onBack: () => void; onNext: (v: Schedule) => void }) {
  const { register, handleSubmit, formState, watch, setValue } = useForm<Schedule>({ resolver: zodResolver(scheduleSchema), defaultValues: value });
  const e = formState.errors;
  const hours = watch("hoursPerDay");
  const date = watch("placementDate");
  const days = date ? Math.max(0, Math.round((new Date(date).getTime() - Date.now()) / 86_400_000)) : 0;
  return (
    <form onSubmit={handleSubmit(onNext)} noValidate>
      <StepTitle title="When are your placements?" sub="We plan backwards from this date and fit tasks into your daily hours." />
      <div className="grid gap-6">
        <Field label="Placement start date" htmlFor="placementDate" error={e.placementDate?.message} hint={days ? `${days} days to prepare, about ${Math.ceil(days / 7)} weeks` : undefined}>
          <Input id="placementDate" type="date" min={new Date().toISOString().slice(0, 10)} aria-invalid={!!e.placementDate} {...register("placementDate")} />
        </Field>
        <div className="grid gap-3">
          <label htmlFor="hoursPerDay" className="text-sm font-medium">
            Hours per day: <span className="text-primary">{Number.isFinite(hours) ? hours : 0}h</span>
          </label>
          <input id="hoursPerDay" type="range" min={0.5} max={8} step={0.5} className="w-full accent-[var(--color-primary)]" {...register("hoursPerDay", { valueAsNumber: true })} />
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 6].map((h) => (
              <button type="button" key={h} onClick={() => setValue("hoursPerDay", h)} className={cn("rounded-full border px-3 py-1 text-sm", hours === h && "border-primary bg-accent text-accent-foreground")}>
                {h}h
              </button>
            ))}
          </div>
          {e.hoursPerDay && <p className="text-xs text-destructive">{e.hoursPerDay.message}</p>}
        </div>
      </div>
      <Nav onBack={onBack} />
    </form>
  );
}

function LinksStep({ value, onBack, onNext }: { value: Links; onBack: () => void; onNext: (v: Links) => void }) {
  const { register, handleSubmit, formState } = useForm<Links>({ resolver: zodResolver(linksSchema), defaultValues: value });
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit(onNext)} noValidate>
      <StepTitle title="Link your coding profiles" sub="Optional but recommended. We use them to verify your practice and import projects. Usernames only." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="LeetCode username" htmlFor="leetcodeUsername" error={e.leetcodeUsername?.message} hint="Verifies DSA practice automatically">
          <Input id="leetcodeUsername" placeholder="e.g. priya_codes" autoCapitalize="off" {...register("leetcodeUsername")} />
        </Field>
        <Field label="GitHub username" htmlFor="githubUsername" error={e.githubUsername?.message} hint="Verifies projects and imports repos">
          <div className="relative">
            <GithubIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="githubUsername" className="pl-9" autoCapitalize="off" {...register("githubUsername")} />
          </div>
        </Field>
        <Field label="Codeforces handle" htmlFor="codeforcesHandle" error={e.codeforcesHandle?.message}>
          <Input id="codeforcesHandle" autoCapitalize="off" {...register("codeforcesHandle")} />
        </Field>
        <Field label="LinkedIn URL" htmlFor="linkedinUrl" error={e.linkedinUrl?.message}>
          <Input id="linkedinUrl" type="url" placeholder="https://linkedin.com/in/…" {...register("linkedinUrl")} />
        </Field>
      </div>
      <Nav onBack={onBack} nextLabel="Start skill test" />
    </form>
  );
}

const CATEGORY_LABEL: Record<string, string> = { dsa: "DSA", core: "Core CS", aptitude: "Aptitude", role: "Role skills" };

function SkillTest({ role, onBack, onDone }: { role: TargetRole; onBack: () => void; onDone: (answers: Answer[]) => void }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load(next: Answer[]) {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ done: boolean; question: Question | null }>("/api/onboarding/diagnostic", { method: "POST", body: { targetRole: role, answers: next } });
      if (res.done || !res.question) {
        onDone(next);
        return;
      }
      setQuestion(res.question);
      setSelected(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the next question");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Fetch the first question on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(answerIndex: number) {
    if (!question) return;
    const next = [...answers, { questionId: question.id, answerIndex }];
    setAnswers(next);
    void load(next);
  }

  return (
    <div>
      <StepTitle title="Quick skill test" sub="15 adaptive questions on DSA, core CS, aptitude and your role. Don't guess: pick “I don't know” if you're unsure." />
      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm">
          <p className="text-destructive">{error}</p>
          <Button className="mt-3" variant="outline" onClick={() => load(answers)}>
            Retry
          </Button>
        </div>
      ) : !question ? (
        <div className="grid h-60 place-items-center rounded-2xl border bg-card">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="rounded-2xl border bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2 text-xs">
            <span className="rounded-full bg-accent px-2.5 py-1 font-semibold text-accent-foreground">{CATEGORY_LABEL[question.category] ?? question.category}</span>
            <span className="text-muted-foreground">
              Question {question.index + 1} / {question.total}
            </span>
          </div>
          <Progress value={(question.index / question.total) * 100} className="mb-5 h-1.5" />
          <h2 className="text-lg leading-snug font-semibold" id="q-prompt">
            {question.prompt}
          </h2>
          <div className="mt-5 grid gap-2" role="radiogroup" aria-labelledby="q-prompt">
            {question.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selected === i}
                disabled={loading}
                onClick={() => setSelected(i)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition hover:border-primary/50",
                  selected === i && "border-primary bg-accent text-accent-foreground ring-1 ring-primary",
                )}
              >
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold", selected === i && "border-primary bg-primary text-primary-foreground")}>{String.fromCharCode(65 + i)}</span>
                {opt}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => submit(-1)} disabled={loading}>
              I don&apos;t know
            </Button>
            <Button type="button" onClick={() => selected !== null && submit(selected)} disabled={selected === null} loading={loading}>
              {question.index + 1 === question.total ? "Finish test" : "Next"} <ArrowRight />
            </Button>
          </div>
        </div>
      )}
      {answers.length === 0 && (
        <Button variant="ghost" className="mt-6" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
      )}
    </div>
  );
}
