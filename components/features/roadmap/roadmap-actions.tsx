"use client";

import { RefreshCcw, Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { api } from "@/lib/utils/fetcher";

export function RebalanceWeekButton({ weekId }: { weekId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await api<{ moved: number; dropped: number }>(`/api/roadmap/weeks/${weekId}/rebalance`, { method: "POST" });
          toast.success(r.moved ? `Rebalanced ${r.moved} task(s) across your remaining days` : "This week is already balanced");
          router.refresh();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Couldn't rebalance");
        } finally {
          setBusy(false);
        }
      }}
    >
      {!busy && <Shuffle />} Rebalance
    </Button>
  );
}

export function RegenerateButton({ variant = "outline" }: { variant?: "outline" | "default" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <DialogTrigger asChild>
        <Button variant={variant} size="sm">
          <RefreshCcw /> Regenerate
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Regenerate your roadmap?</DialogTitle>
          <DialogDescription>
            We&apos;ll build a fresh plan from today using your current goals, hours and placement date. Your completed work, streak and history are kept. Topics whose checkpoint you&apos;ve passed get less time.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api("/api/roadmap/regenerate", { method: "POST" });
                toast.success("New roadmap generated ✨");
                setOpen(false);
                router.refresh();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Couldn't regenerate");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Generating…" : "Regenerate"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
