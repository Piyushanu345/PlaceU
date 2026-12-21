"use client";

import { LogOut, Menu, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";
import { NotificationBell } from "./notification-bell";
import { MOBILE_PRIMARY, NAV } from "./nav-items";

interface ShellUser {
  name: string;
  email: string;
  image: string;
  role: string;
}

function Avatar({ user, className }: { user: ShellUser; className?: string }) {
  const initials = (user.name || user.email).split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt="" className={cn("size-8 rounded-full object-cover", className)} referrerPolicy="no-referrer" />
  ) : (
    <span className={cn("grid size-8 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground", className)}>{initials}</span>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ user, unread, children }: { user: ShellUser; unread: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const logout = () => signOut({ callbackUrl: "/" });

  const userMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
        <Avatar user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold text-foreground">{user.name || "Student"}</p>
          <p className="truncate">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        {user.role === "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/community/moderation">
              <ShieldCheck /> Moderation
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logout} className="text-destructive [&_svg]:text-destructive">
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="min-h-dvh bg-background">
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card/60 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo href="/dashboard" />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="App">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 rounded-2xl border bg-gradient-to-br from-accent to-card p-4">
          <p className="text-sm font-semibold">Stay consistent 🔥</p>
          <p className="mt-1 text-xs text-muted-foreground">Even 30 focused minutes a day compounds into an offer.</p>
        </div>
        <div className="flex items-center gap-3 border-t p-4">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name || "Student"}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <button onClick={logout} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b bg-background/75 backdrop-blur-xl lg:ml-64">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-16">
          <Logo href="/dashboard" className="lg:hidden" />
          <div className="hidden text-sm text-muted-foreground lg:block">{NAV.find((n) => isActive(pathname, n.href))?.label}</div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <NotificationBell initialUnread={unread} />
            <div className="ml-1">{userMenu}</div>
          </div>
        </div>
      </header>

      <main id="main" className="lg:ml-64">
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6 sm:pt-8 lg:pb-12">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 backdrop-blur-xl lg:hidden" aria-label="App">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {NAV.filter((n) => MOBILE_PRIMARY.includes(n.href)).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition", active ? "text-primary" : "text-muted-foreground")}>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-accent")}>
                    <item.icon className="size-5" />
                  </span>
                  {item.short}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex w-full flex-col items-center gap-1 py-2 text-[11px] font-medium",
                NAV.some((n) => !MOBILE_PRIMARY.includes(n.href) && isActive(pathname, n.href)) ? "text-primary" : "text-muted-foreground",
              )}
              aria-label="More pages"
            >
              <span className="grid h-7 w-12 place-items-center rounded-full">
                <Menu className="size-5" />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent>
          <DialogTitle>More</DialogTitle>
          <div className="mt-4 grid gap-2">
            {NAV.filter((n) => !MOBILE_PRIMARY.includes(n.href)).map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl border p-3 text-sm font-medium hover:bg-muted">
                <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <item.icon className="size-4" />
                </span>
                {item.label}
              </Link>
            ))}
            {user.role === "admin" && (
              <Link href="/community/moderation" onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl border p-3 text-sm font-medium hover:bg-muted">
                <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <ShieldCheck className="size-4" />
                </span>
                Moderation
              </Link>
            )}
            <button onClick={logout} className="flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium text-destructive hover:bg-destructive/10">
              <span className="grid size-9 place-items-center rounded-lg bg-destructive/10">
                <LogOut className="size-4" />
              </span>
              Sign out
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
