import { Schema, model, models, type Model, type Types } from "mongoose";
import { COMPANY_TYPES, TARGET_ROLES, type CompanyType, type TargetRole } from "./constants";

export interface UserShape {
  _id: Types.ObjectId;
  name: string;
  email: string;
  image: string;
  passwordHash?: string;
  providers: string[];
  college: string;
  branch: string;
  graduationYear?: number;
  targetRole: TargetRole;
  targetCompanyType: CompanyType;
  targetCompanies: string[];
  placementDate?: Date;
  hoursPerDay: number;
  links: { githubUsername: string; leetcodeUsername: string; codeforcesHandle: string; linkedinUrl: string };
  diagnostic: { categoryScores: Record<string, number>; completedAt?: Date };
  codingStats: {
    leetcodeSolved: { easy: number; medium: number; hard: number };
    githubPublicRepos: number;
    syncedAt?: Date;
  };
  onboardingCompleted: boolean;
  role: "student" | "tpo" | "admin";
  createdAt?: Date;
  updatedAt?: Date;
}

const UserSchema = new Schema<UserShape>(
  {
    name: { type: String, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String, default: "" },
    passwordHash: { type: String, select: false },
    providers: { type: [String], default: [] },
    college: { type: String, default: "", index: true },
    branch: { type: String, default: "" },
    graduationYear: { type: Number },
    targetRole: { type: String, enum: TARGET_ROLES, default: "SDE" },
    targetCompanyType: { type: String, enum: COMPANY_TYPES, default: "both" },
    targetCompanies: { type: [String], default: [] },
    placementDate: { type: Date },
    hoursPerDay: { type: Number, default: 2, min: 0.5, max: 12 },
    links: {
      githubUsername: { type: String, default: "" },
      leetcodeUsername: { type: String, default: "" },
      codeforcesHandle: { type: String, default: "" },
      linkedinUrl: { type: String, default: "" },
    },
    diagnostic: {
      categoryScores: { type: Schema.Types.Mixed, default: {} },
      completedAt: { type: Date },
    },
    codingStats: {
      leetcodeSolved: {
        easy: { type: Number, default: 0 },
        medium: { type: Number, default: 0 },
        hard: { type: Number, default: 0 },
      },
      githubPublicRepos: { type: Number, default: 0 },
      syncedAt: { type: Date },
    },
    onboardingCompleted: { type: Boolean, default: false },
    role: { type: String, enum: ["student", "tpo", "admin"], default: "student" },
  },
  { timestamps: true },
);

export const User: Model<UserShape> = (models.User as Model<UserShape>) || model<UserShape>("User", UserSchema);
