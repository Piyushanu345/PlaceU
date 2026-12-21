"use client";

import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tooltipStyle = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 12,
  fontSize: 12,
  color: "var(--color-popover-foreground)",
};

export function MasteryRadar({ data }: { data: { label: string; score: number }[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label={`Topic mastery: ${data.map((d) => `${d.label} ${d.score}%`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--color-border)" />
          <PolarAngleAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar dataKey="score" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.25} strokeWidth={2} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "Mastery"]} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyBars({ data }: { data: { week: string; completed: number; total: number; percent: number }[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label={`Weekly completion: ${data.map((d) => `${d.week} ${d.percent}%`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
          <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
          <Tooltip
            cursor={{ fill: "var(--color-muted)" }}
            contentStyle={tooltipStyle}
            formatter={(_v, _n, item) => {
              const p = item.payload as { completed: number; total: number; percent: number };
              return [`${p.percent}% (${p.completed}/${p.total} tasks)`, "Completed"];
            }}
          />
          <Bar dataKey="percent" fill="var(--color-primary)" radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
