import type { ActivityDay } from "@/lib/services/progress";
import { cn } from "@/lib/utils/cn";
import { formatDay } from "@/lib/utils/dates";

function level(count: number) {
  if (count === 0) return "bg-muted";
  if (count === 1) return "bg-primary/30";
  if (count <= 3) return "bg-primary/60";
  return "bg-primary";
}

/** GitHub-style activity heatmap, columns = weeks (Mon→Sun). */
export function Heatmap({ days }: { days: ActivityDay[] }) {
  const first = new Date(days[0]?.date ?? "2024-01-01");
  const pad = (first.getUTCDay() + 6) % 7;
  const cells: (ActivityDay | null)[] = [...Array.from({ length: pad }, () => null), ...days];
  const weeks: (ActivityDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const total = days.reduce((s, d) => s + d.count, 0);
  return (
    <div>
      <div className="scrollbar-none overflow-x-auto pb-1">
        <div className="flex w-max gap-[3px]" role="img" aria-label={`${total} tasks completed in the last ${days.length} days`}>
          {weeks.map((w, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {w.map((d, di) =>
                d ? (
                  <span key={d.date} className={cn("size-3 rounded-[3px] sm:size-3.5", level(d.count))} title={`${formatDay(d.date)}: ${d.count} task${d.count === 1 ? "" : "s"}${d.minutes ? `, ${d.minutes} min` : ""}`} />
                ) : (
                  <span key={`p${di}`} className="size-3 sm:size-3.5" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{total} tasks in {Math.round(days.length / 7)} weeks</span>
        <span className="flex items-center gap-1">
          Less {["bg-muted", "bg-primary/30", "bg-primary/60", "bg-primary"].map((c) => <span key={c} className={cn("size-3 rounded-[3px]", c)} />)} More
        </span>
      </div>
    </div>
  );
}
