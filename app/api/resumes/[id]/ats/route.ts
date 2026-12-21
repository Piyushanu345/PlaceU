import { AI_LIMIT, ok, parseBody, withAuth } from "@/lib/api";
import { oid, ownedDoc } from "@/lib/services/ownership";
import { checkAts, emptySections } from "@/lib/services/resume";
import { atsInputSchema } from "@/lib/validators";
import { Resume, type ResumeSections } from "@/models/Resume";

export const POST = withAuth<{ id: string }>(
  async (req, { userId }, { id }) => {
    const body = await parseBody(req, atsInputSchema);
    const doc = await ownedDoc(Resume, id, userId);
    const sections = { ...emptySections(), ...(doc.sections as ResumeSections) };
    const result = await checkAts(sections, body.jobDescription);
    await Resume.updateOne(
      { _id: doc._id, userId: oid(userId) },
      {
        $set: { targetJobDescription: body.jobDescription },
        $push: { atsHistory: { $each: [{ ...result, checkedAt: new Date() }], $slice: -20 } },
      },
    );
    return ok(result);
  },
  { rateLimit: { key: "ai:ats", ...AI_LIMIT } },
);
