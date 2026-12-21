"use client";

import { Check, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/utils/fetcher";

interface Item {
  id: string;
  company: string;
  role: string;
  authorName: string;
  status: string;
  tips: string;
  rounds: number;
  reports: { reason: string; at: string }[];
}

export function ModerationList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function act(id: string, action: "approve" | "remove") {
    setBusy(id + action);
    try {
      await api(`/api/community/${id}/moderate`, { method: "POST", body: { action } });
      toast.success(action === "approve" ? "Post approved" : "Post removed");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <Card key={i.id} className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">
                {i.company} · {i.role}
              </p>
              <p className="text-xs text-muted-foreground">
                by {i.authorName} · {i.rounds} rounds
              </p>
            </div>
            <Badge variant={i.status === "flagged" ? "destructive" : "warning"}>
              {i.status} · {i.reports.length} report(s)
            </Badge>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {i.reports.map((r, k) => (
              <li key={k} className="rounded-lg bg-muted px-3 py-1.5">
                “{r.reason}”
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="success" onClick={() => act(i.id, "approve")} loading={busy === i.id + "approve"}>
              <Check /> Approve
            </Button>
            <Button size="sm" variant="destructive" onClick={() => act(i.id, "remove")} loading={busy === i.id + "remove"}>
              <Trash2 /> Remove
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
