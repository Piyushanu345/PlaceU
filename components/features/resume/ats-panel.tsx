"use client";

import { Gauge, Lightbulb } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";

interface AtsResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
}

function ScoreRing({ score }: { score: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "var(--color-success)" : score >= 50 ? "var(--color-primary)" : "var(--color-warning)";
  return (
    <div className="relative size-24 shrink-0" role="img" aria-label={`ATS match ${score}%`}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--color-muted)" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xl font-bold tabular-nums">{score}%</span>
    </div>
  );
}

export function AtsPanel({
  resumeId,
  initialJd,
  history,
  beforeCheck,
}: {
  resumeId: string;
  initialJd: string;
  history: { score: number; checkedAt: string }[];
  beforeCheck: () => Promise<void>;
}) {
  const [jd, setJd] = useState(initialJd ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AtsResult | null>(null);
  const [past, setPast] = useState(history);

  async function check() {
    setBusy(true);
    try {
      await beforeCheck();
      const r = await api<AtsResult>(`/api/resumes/${resumeId}/ats`, { method: "POST", body: { jobDescription: jd } });
      setResult(r);
      setPast((p) => [...p, { score: r.score, checkedAt: new Date().toISOString() }]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ATS check failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="size-4 text-primary" /> ATS checker
        </CardTitle>
        <CardDescription>Paste a job description to see your keyword match and what to fix.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea aria-label="Job description" rows={5} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the full job description here…" maxLength={15000} />
        <Button onClick={check} loading={busy} disabled={jd.trim().length < 50}>
          Check match
        </Button>
        {jd.trim().length > 0 && jd.trim().length < 50 && <p className="text-xs text-muted-foreground">Paste a bit more of the JD (at least a few lines).</p>}

        {result && (
          <div className="animate-fade-up space-y-4 border-t pt-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={result.score} />
              <div>
                <p className="font-semibold">{result.score >= 75 ? "Strong match" : result.score >= 50 ? "Decent match, room to improve" : "Low match"}</p>
                <p className="text-sm text-muted-foreground">
                  {result.matchedKeywords.length} of {result.matchedKeywords.length + result.missingKeywords.length} JD keywords found
                </p>
              </div>
            </div>
            {result.missingKeywords.length > 0 && (
              <div>
                <p className="mb-1.5 text-sm font-medium">Missing keywords</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missingKeywords.map((k) => (
                    <Badge key={k} variant="warning">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {result.matchedKeywords.length > 0 && (
              <div>
                <p className="mb-1.5 text-sm font-medium">Matched</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matchedKeywords.map((k) => (
                    <Badge key={k} variant="success">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {result.suggestions.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Lightbulb className="size-4 text-primary" /> Suggestions
                </p>
                <ul className="space-y-1.5 text-sm">
                  {result.suggestions.map((s) => (
                    <li key={s} className="rounded-lg bg-muted/60 px-3 py-2">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {past.length > 0 && (
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Recent checks</p>
            <div className="flex flex-wrap gap-2">
              {past.slice(-6).map((h, i) => (
                <span key={i} className={cn("rounded-lg border px-2 py-1 text-xs tabular-nums", h.score >= 75 && "border-success/40 text-success")}>
                  {h.score}% · {formatDate(h.checkedAt)}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
