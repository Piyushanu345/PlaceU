import { ok, parseBody, withAuth } from "@/lib/api";
import { emptySections } from "@/lib/services/resume";
import { oid, ownedDoc } from "@/lib/services/ownership";
import { loadUser } from "@/lib/services/task-actions";
import { resumeCreateSchema } from "@/lib/validators";
import { Resume } from "@/models/Resume";

export const GET = withAuth(async (_req, { userId }) => {
  const items = await Resume.find({ userId: oid(userId) })
    .sort({ isMaster: -1, updatedAt: -1 })
    .select("title isMaster targetCompany templateId updatedAt atsHistory")
    .lean();
  return ok(items.map((r) => ({ ...r, latestAts: r.atsHistory?.at(-1)?.score ?? null, atsHistory: undefined })));
});

export const POST = withAuth(async (req, { userId }) => {
  const body = await parseBody(req, resumeCreateSchema);
  const hasMaster = await Resume.exists({ userId: oid(userId), isMaster: true });
  if (body.fromResumeId) {
    const src = await ownedDoc(Resume, body.fromResumeId, userId);
    const copy = await Resume.create({
      userId: oid(userId),
      isMaster: false,
      title: body.title,
      targetCompany: body.targetCompany ?? "",
      sections: src.sections,
      templateId: src.templateId,
    });
    return ok({ id: copy._id.toString() }, 201);
  }
  const user = await loadUser(userId);
  const created = await Resume.create({
    userId: oid(userId),
    isMaster: !hasMaster,
    title: body.title,
    targetCompany: body.targetCompany ?? "",
    sections: {
      ...emptySections({
        fullName: user.name,
        email: user.email,
        github: user.links?.githubUsername ? `https://github.com/${user.links.githubUsername}` : "",
        linkedin: user.links?.linkedinUrl ?? "",
      }),
      education: user.college
        ? [{ id: "edu1", institution: user.college, degree: "B.Tech", field: user.branch ?? "", startYear: user.graduationYear ? String(user.graduationYear - 4) : "", endYear: user.graduationYear ? String(user.graduationYear) : "", score: "" }]
        : [],
    },
  });
  return ok({ id: created._id.toString() }, 201);
});
