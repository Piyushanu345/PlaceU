import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-[oklch(0.62_0.22_320)] text-primary-foreground shadow-md shadow-primary/30", className)}>
      <svg viewBox="0 0 24 24" fill="none" className="size-[60%]" aria-hidden>
        <path d="M5 19V9.5a4.5 4.5 0 0 1 9 0V12a4.5 4.5 0 0 1-4.5 4.5H8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="m15 15 2.5 2.5L22 12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 rounded-lg font-bold tracking-tight", className)} aria-label="PlaceU home">
      <LogoMark />
      <span className="text-lg">
        Place<span className="text-primary">U</span>
      </span>
    </Link>
  );
}
