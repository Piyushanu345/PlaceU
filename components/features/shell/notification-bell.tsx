"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";

interface Note {
  _id: string;
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ["notifications"], queryFn: () => api<Note[]>("/api/notifications"), enabled: open });
  const markRead = useMutation({
    mutationFn: () => api("/api/notifications", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const [cleared, setCleared] = useState(false);
  const unread = cleared ? 0 : data ? data.filter((n) => !n.read).length : initialUnread;

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o && unread > 0) {
          setCleared(true);
          markRead.mutate();
        }
      }}
    >
      <DropdownMenuTrigger className="relative grid size-8 place-items-center rounded-md text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}>
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel className="text-sm font-semibold text-foreground">Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-96 overflow-y-auto">
          {isLoading ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : !data?.length ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up ✨</p>
          ) : (
            data.map((n) => (
              <DropdownMenuItem key={n._id} asChild className="items-start">
                <Link href={n.href ?? "/dashboard"} className="flex flex-col !items-start gap-0.5">
                  <span className="flex w-full items-center gap-2 font-medium">
                    {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" />}
                    <span className="line-clamp-1">{n.title}</span>
                  </span>
                  <span className="line-clamp-3 text-xs text-muted-foreground">{n.message}</span>
                  <span className="text-[11px] text-muted-foreground">{relativeTime(n.createdAt)}</span>
                </Link>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
