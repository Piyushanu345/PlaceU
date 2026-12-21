"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/utils/fetcher";

export function SyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await api<{ leetcode: boolean; github: boolean }>("/api/me/sync", { method: "POST" });
          toast.success(`Synced${r.leetcode ? " LeetCode" : ""}${r.leetcode && r.github ? " &" : ""}${r.github ? " GitHub" : ""}${!r.leetcode && !r.github ? ". Add usernames in Settings to sync stats" : ""}`);
          router.refresh();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Sync failed");
        } finally {
          setBusy(false);
        }
      }}
    >
      {!busy && <RefreshCw />} Sync stats
    </Button>
  );
}
