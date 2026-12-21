import { AI_LIMIT, ok, withAuth } from "@/lib/api";
import { regenerateRoadmap } from "@/lib/services/onboarding";

export const maxDuration = 120;

export const POST = withAuth(
  async (_req, { userId }) => {
    const doc = await regenerateRoadmap(userId);
    return ok({ roadmapId: doc._id.toString(), version: doc.version, generatedBy: doc.generatedBy }, 201);
  },
  { rateLimit: { key: "ai:roadmap", ...AI_LIMIT } },
);
