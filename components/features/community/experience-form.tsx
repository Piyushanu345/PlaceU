"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/utils/fetcher";
import { experienceSchema } from "@/lib/validators";

interface Round {
  name: string;
  description: string;
  questions: string[];
}

export function ExperienceForm({ college }: { college: string }) {
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [result, setResult] = useState<"selected" | "rejected" | "pending">("selected");
  const [anon, setAnon] = useState(false);
  const [tips, setTips] = useState("");
  const [rounds, setRounds] = useState<Round[]>([{ name: "Online assessment", description: "", questions: [""] }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const setRound = (i: number, patch: Partial<Round>) => setRounds((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      company,
      role,
      year,
      college,
      result,
      isAnonymous: anon,
      tips,
      rounds: rounds.map((r) => ({ ...r, questions: r.questions.map((q) => q.trim()).filter(Boolean) })),
    };
    const parsed = experienceSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[i.path.join(".")] ??= i.message;
      setErrors(errs);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api("/api/community", { method: "POST", body: parsed.data });
      toast.success("Thanks for sharing! 🙌");
      router.push("/community");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't post");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label="Company" htmlFor="x-company" error={errors.company}>
            <Input id="x-company" value={company} onChange={(e) => setCompany(e.target.value)} aria-invalid={!!errors.company} />
          </Field>
          <Field label="Role" htmlFor="x-role" error={errors.role}>
            <Input id="x-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="SDE Intern" aria-invalid={!!errors.role} />
          </Field>
          <Field label="Year" htmlFor="x-year" error={errors.year}>
            <Input id="x-year" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
          </Field>
          <Field label="Result" htmlFor="x-result">
            <Select id="x-result" value={result} onChange={(e) => setResult(e.target.value as typeof result)}>
              <option value="selected">Selected</option>
              <option value="rejected">Not selected</option>
              <option value="pending">Result pending</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="accent-[var(--color-primary)]" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
            Post anonymously (your name won&apos;t be shown)
          </label>
        </CardContent>
      </Card>

      {rounds.map((r, i) => (
        <Card key={i}>
          <CardContent className="space-y-3 pt-5">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Round {i + 1}</p>
              {rounds.length > 1 && (
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => setRounds((rs) => rs.filter((_, k) => k !== i))} aria-label={`Remove round ${i + 1}`}>
                  <Trash2 className="text-destructive" />
                </Button>
              )}
            </div>
            <Field label="Round name" htmlFor={`r-name-${i}`} error={errors[`rounds.${i}.name`]}>
              <Input id={`r-name-${i}`} value={r.name} onChange={(e) => setRound(i, { name: e.target.value })} placeholder="Technical interview 1" />
            </Field>
            <Field label="What happened" htmlFor={`r-desc-${i}`}>
              <Textarea id={`r-desc-${i}`} rows={3} value={r.description} onChange={(e) => setRound(i, { description: e.target.value })} placeholder="Format, duration, difficulty, interviewer's focus…" />
            </Field>
            <div className="space-y-2">
              <p className="text-sm font-medium">Questions asked</p>
              {r.questions.map((q, k) => (
                <div key={k} className="flex gap-2">
                  <Input aria-label={`Round ${i + 1} question ${k + 1}`} value={q} onChange={(e) => setRound(i, { questions: r.questions.map((x, j) => (j === k ? e.target.value : x)) })} placeholder="e.g. Reverse a linked list in groups of k" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => setRound(i, { questions: r.questions.filter((_, j) => j !== k) })} aria-label="Remove question">
                    <X />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => setRound(i, { questions: [...r.questions, ""] })}>
                <Plus /> Add question
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {errors.rounds && <p className="text-sm text-destructive">{errors.rounds}</p>}
      <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => setRounds((r) => [...r, { name: "", description: "", questions: [""] }])} disabled={rounds.length >= 10}>
        <Plus /> Add round
      </Button>

      <Card>
        <CardContent className="pt-5">
          <Field label="Tips for others" htmlFor="x-tips">
            <Textarea id="x-tips" rows={4} value={tips} onChange={(e) => setTips(e.target.value)} placeholder="What would you tell someone interviewing next week?" />
          </Field>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={busy}>
          Publish experience
        </Button>
      </div>
    </form>
  );
}
