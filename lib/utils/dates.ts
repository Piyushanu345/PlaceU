const IST = "Asia/Kolkata";

/** YYYY-MM-DD for the given instant, in India Standard Time. */
export function dateKeyIST(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Calendar days are stored as UTC-midnight Dates of their IST calendar date. */
export function dayFromKey(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function keyFromDay(d: Date | string): string {
  return new Date(d).toISOString().slice(0, 10);
}

export function todayDay(): Date {
  return dayFromKey(dateKeyIST());
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setUTCDate(r.getUTCDate() + n);
  return r;
}

export function diffDays(a: Date, b: Date): number {
  return Math.round((dayFromKey(keyFromDay(a)).getTime() - dayFromKey(keyFromDay(b)).getTime()) / 86_400_000);
}

export function formatDay(d: Date | string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }): string {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(d));
}

export function formatDate(d: Date | string | undefined | null): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}

export function relativeTime(d: Date | string): string {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}

export function minutesLabel(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
