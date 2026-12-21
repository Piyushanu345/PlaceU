import { ok, withAuth } from "@/lib/api";
import { syncCodingStats } from "@/lib/services/onboarding";
import { loadUser } from "@/lib/services/task-actions";

export const POST = withAuth(
  async (_req, { userId }) => {
    const user = await loadUser(userId);
    const result = await syncCodingStats(userId, user.links ?? {});
    return ok(result);
  },
  { rateLimit: { key: "sync", limit: 10, windowSec: 3600 } },
);
