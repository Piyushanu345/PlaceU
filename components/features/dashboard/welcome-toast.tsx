"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

export function WelcomeToast() {
  const sp = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    if (sp.get("welcome")) {
      toast.success("Your roadmap is live! Start with today's tasks 🚀");
      router.replace("/dashboard");
    }
  }, [sp, router]);
  return null;
}
