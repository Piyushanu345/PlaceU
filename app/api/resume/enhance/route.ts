import { AI_LIMIT, ok, parseBody, withAuth } from "@/lib/api";
import { enhanceBullet } from "@/lib/services/resume";
import { enhanceSchemaInput } from "@/lib/validators";

export const POST = withAuth(
  async (req) => {
    const body = await parseBody(req, enhanceSchemaInput);
    return ok(await enhanceBullet(body.bullet, body.context, body.facts));
  },
  { rateLimit: { key: "ai:enhance", ...AI_LIMIT } },
);
