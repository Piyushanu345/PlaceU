import { z } from "zod";
import { APPLICATION_STAGES, COMPANY_TYPES, TARGET_ROLES } from "@/models/constants";

const handle = z.string().trim().max(60).regex(/^[A-Za-z0-9_.-]*$/, { error: "Only letters, numbers, - _ ." });
const optionalUrl = z.union([z.literal(""), z.url({ error: "Enter a full URL (https://…)" })]);
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Pick a date" });

export const answerSchema = z.object({ questionId: z.string().min(1).max(40), answerIndex: z.number().int().min(-1).max(10) });

export const profileSchema = z.object({
  name: z.string().trim().min(2, { error: "Enter your name" }).max(80),
  college: z.string().trim().min(2, { error: "Enter your college" }).max(120),
  branch: z.string().trim().min(2, { error: "Enter your branch" }).max(80),
  graduationYear: z.number({ error: "Enter a year" }).int().min(2020).max(2035),
});

export const targetsSchema = z.object({
  targetRole: z.enum(TARGET_ROLES),
  targetCompanyType: z.enum(COMPANY_TYPES),
  targetCompanies: z.array(z.string().trim().min(1).max(60)).max(10),
});

export const scheduleSchema = z.object({
  placementDate: dateStr,
  hoursPerDay: z.number({ error: "Enter hours" }).min(0.5, { error: "At least 30 minutes" }).max(12),
});

export const linksSchema = z.object({
  githubUsername: handle,
  leetcodeUsername: handle,
  codeforcesHandle: handle,
  linkedinUrl: optionalUrl,
});

export const onboardingSchema = z.object({
  profile: profileSchema,
  targets: targetsSchema,
  schedule: scheduleSchema,
  links: linksSchema,
  answers: z.array(answerSchema).max(30),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const diagnosticStepSchema = z.object({
  targetRole: z.enum(TARGET_ROLES),
  answers: z.array(answerSchema).max(30),
});

export const settingsSchema = profileSchema.extend({
  ...targetsSchema.shape,
  ...scheduleSchema.shape,
  links: linksSchema,
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export const verifySchema = z.object({
  answers: z.array(answerSchema).max(20).optional(),
  link: z.string().trim().max(500).optional(),
  writeup: z.string().trim().max(5000).optional(),
});

// ---------------- Resume
const bullet = z.object({ id: z.string().max(40), text: z.string().max(600) });
const s = (max = 200) => z.string().max(max);
export const resumeSectionsSchema = z.object({
  personal: z.object({
    fullName: s(),
    email: s(),
    phone: s(40),
    location: s(),
    linkedin: s(300),
    github: s(300),
    website: s(300),
    summary: s(1500),
  }),
  education: z.array(z.object({ id: s(40), institution: s(), degree: s(), field: s(), startYear: s(10), endYear: s(10), score: s(40) })).max(10),
  experience: z.array(z.object({ id: s(40), company: s(), role: s(), location: s(), start: s(30), end: s(30), bullets: z.array(bullet).max(12) })).max(15),
  projects: z.array(z.object({ id: s(40), name: s(), techStack: s(300), link: s(300), bullets: z.array(bullet).max(12) })).max(20),
  skills: z.array(z.object({ id: s(40), category: s(80), items: s(600) })).max(15),
  achievements: z.array(bullet).max(20),
  certifications: z.array(z.object({ id: s(40), name: s(), issuer: s(), year: s(10), link: s(300) })).max(20),
});

export const resumeUpdateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  targetCompany: z.string().trim().max(100).optional(),
  targetJobDescription: z.string().max(15000).optional(),
  templateId: z.enum(["classic", "modern", "compact"]).optional(),
  isMaster: z.boolean().optional(),
  sections: resumeSectionsSchema.optional(),
});

export const resumeCreateSchema = z.object({
  title: z.string().trim().min(1).max(100).default("My Resume"),
  fromResumeId: z.string().max(40).optional(),
  targetCompany: z.string().trim().max(100).optional(),
});

export const enhanceSchemaInput = z.object({
  bullet: z.string().trim().min(3, { error: "Write a bullet first" }).max(600),
  context: z.string().max(300).default(""),
  facts: z.string().max(600).default(""),
});

export const atsInputSchema = z.object({
  jobDescription: z.string().trim().min(50, { error: "Paste the full job description (at least a few lines)" }).max(15000),
});

// ---------------- Applications
export const applicationSchema = z.object({
  company: z.string().trim().min(1, { error: "Company is required" }).max(100),
  role: z.string().trim().max(100).default(""),
  jobUrl: optionalUrl.default(""),
  stage: z.enum(APPLICATION_STAGES).default("wishlist"),
  deadline: z.union([z.literal(""), dateStr]).optional(),
  notes: z.string().max(3000).default(""),
  resumeId: z.string().max(40).optional().or(z.literal("")),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

export const applicationPatchSchema = applicationSchema.partial().extend({ order: z.number().optional() });

// ---------------- Interviews
export const interviewCreateSchema = z.object({
  type: z.enum(["ai_hr", "ai_technical"]),
  topic: z.string().max(40).default("general"),
  company: z.string().trim().max(80).default(""),
  maxQuestions: z.number().int().min(3).max(10).default(6),
});

export const interviewMessageSchema = z.object({
  text: z.string().trim().min(1, { error: "Type an answer" }).max(4000),
});

// ---------------- Community
export const experienceSchema = z.object({
  company: z.string().trim().min(1, { error: "Company is required" }).max(100),
  role: z.string().trim().min(1, { error: "Role is required" }).max(100),
  year: z.number().int().min(2015).max(2035),
  college: z.string().trim().max(120).default(""),
  result: z.enum(["selected", "rejected", "pending"]),
  isAnonymous: z.boolean().default(false),
  tips: z.string().trim().max(3000).default(""),
  rounds: z
    .array(
      z.object({
        name: z.string().trim().min(1, { error: "Name the round" }).max(100),
        description: z.string().trim().max(3000).default(""),
        questions: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
      }),
    )
    .min(1, { error: "Add at least one round" })
    .max(10),
});
export type ExperienceInput = z.infer<typeof experienceSchema>;

export const reportSchema = z.object({ reason: z.string().trim().min(3, { error: "Tell us why" }).max(500) });
export const moderationSchema = z.object({ action: z.enum(["approve", "remove"]) });
