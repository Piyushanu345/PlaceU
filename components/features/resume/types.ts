import type { ResumeSections } from "@/models/Resume";

export type { ResumeSections };
export type TemplateId = "classic" | "modern" | "compact";

export interface ResumeDoc {
  _id: string;
  title: string;
  isMaster: boolean;
  targetCompany: string;
  targetJobDescription: string;
  templateId: TemplateId;
  sections: ResumeSections;
  atsHistory: { score: number; missingKeywords: string[]; matchedKeywords: string[]; suggestions: string[]; checkedAt: string }[];
  updatedAt: string;
}

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Serif headings, centred header. Safest for ATS." },
  { id: "modern", name: "Modern", description: "Clean sans-serif with an accent colour." },
  { id: "compact", name: "Compact", description: "Dense layout that fits more on one page." },
];

export function normalizeSections(s: Partial<ResumeSections> | undefined): ResumeSections {
  return {
    personal: { fullName: "", email: "", phone: "", location: "", linkedin: "", github: "", website: "", summary: "", ...(s?.personal ?? {}) },
    education: s?.education ?? [],
    experience: s?.experience ?? [],
    projects: s?.projects ?? [],
    skills: s?.skills ?? [],
    achievements: s?.achievements ?? [],
    certifications: s?.certifications ?? [],
  };
}

export function cleanUrl(u: string) {
  return u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
