import { Schema, model, models, type Model, type Types } from "mongoose";

export interface Bullet {
  id: string;
  text: string;
}
export interface ResumeSections {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    website: string;
    summary: string;
  };
  education: { id: string; institution: string; degree: string; field: string; startYear: string; endYear: string; score: string }[];
  experience: { id: string; company: string; role: string; location: string; start: string; end: string; bullets: Bullet[] }[];
  projects: { id: string; name: string; techStack: string; link: string; bullets: Bullet[] }[];
  skills: { id: string; category: string; items: string }[];
  achievements: Bullet[];
  certifications: { id: string; name: string; issuer: string; year: string; link: string }[];
}

export interface AtsCheck {
  score: number;
  missingKeywords: string[];
  matchedKeywords: string[];
  suggestions: string[];
  checkedAt: Date;
}

export interface ResumeShape {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  isMaster: boolean;
  title: string;
  targetCompany: string;
  targetJobDescription: string;
  sections: ResumeSections;
  templateId: "classic" | "modern" | "compact";
  atsHistory: AtsCheck[];
  createdAt?: Date;
  updatedAt?: Date;
}

const ResumeSchema = new Schema<ResumeShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    isMaster: { type: Boolean, default: false },
    title: { type: String, default: "My Resume" },
    targetCompany: { type: String, default: "" },
    targetJobDescription: { type: String, default: "" },
    sections: { type: Schema.Types.Mixed, default: {} },
    templateId: { type: String, enum: ["classic", "modern", "compact"], default: "classic" },
    atsHistory: [
      {
        _id: false,
        score: Number,
        missingKeywords: [String],
        matchedKeywords: [String],
        suggestions: [String],
        checkedAt: Date,
      },
    ],
  },
  { timestamps: true, minimize: false },
);

export const Resume: Model<ResumeShape> =
  (models.Resume as Model<ResumeShape>) || model<ResumeShape>("Resume", ResumeSchema);
