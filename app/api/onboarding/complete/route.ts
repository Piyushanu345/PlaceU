import { AI_LIMIT, ok, parseBody, withAuth } from "@/lib/api";
import { completeOnboarding } from "@/lib/services/onboarding";
import { onboardingSchema } from "@/lib/validators";

export const maxDuration = 120;

export const POST = withAuth(
  async (req, { userId }) => {
    const body = await parseBody(req, onboardingSchema);
    const result = await completeOnboarding(userId, body);
    return ok(result, 201);
  },
  { rateLimit: { key: "ai:roadmap", ...AI_LIMIT } },
);
