import { ok, parseBody, withAuth } from "@/lib/api";
import { oid } from "@/lib/services/ownership";
import { loadUser } from "@/lib/services/task-actions";
import { experienceSchema } from "@/lib/validators";
import { InterviewExperience } from "@/models/InterviewExperience";

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const GET = withAuth(async (req, { userId }) => {
  const url = new URL(req.url);
  const filter: Record<string, unknown> = { moderationStatus: "approved" };
  const company = url.searchParams.get("company")?.trim().slice(0, 60);
  const role = url.searchParams.get("role")?.trim().slice(0, 60);
  const year = Number(url.searchParams.get("year"));
  const college = url.searchParams.get("college")?.trim().slice(0, 120);
  if (company) filter.company = new RegExp(escapeRe(company), "i");
  if (role) filter.role = new RegExp(escapeRe(role), "i");
  if (Number.isInteger(year) && year > 2000) filter.year = year;
  if (college) filter.college = new RegExp(`^${escapeRe(college)}$`, "i");
  const sort: Record<string, 1 | -1> = url.searchParams.get("sort") === "top" ? { upvotes: -1, createdAt: -1 } : { createdAt: -1 };
  const items = await InterviewExperience.find(filter).sort(sort).limit(60).lean();
  const me = oid(userId);
  return ok(
    items.map(({ upvoterIds, reports, authorId, authorName, ...rest }) => ({
      ...rest,
      authorName: rest.isAnonymous ? "Anonymous" : authorName,
      isMine: authorId.equals(me),
      upvoted: upvoterIds.some((u) => u.equals(me)),
      reported: reports.some((r) => r.userId.equals(me)),
    })),
  );
});

export const POST = withAuth(
  async (req, { userId }) => {
    const body = await parseBody(req, experienceSchema);
    const user = await loadUser(userId);
    const doc = await InterviewExperience.create({
      ...body,
      college: body.college || user.college || "",
      authorId: oid(userId),
      authorName: user.name || "PlaceU student",
    });
    return ok({ id: doc._id.toString() }, 201);
  },
  { rateLimit: { key: "community:post", limit: 10, windowSec: 3600 } },
);
