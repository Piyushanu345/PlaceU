import { Schema, model, models, type Model, type Types } from "mongoose";

export interface InterviewExperienceShape {
  _id: Types.ObjectId;
  authorId: Types.ObjectId;
  authorName: string;
  college: string;
  company: string;
  role: string;
  year: number;
  rounds: { name: string; description: string; questions: string[] }[];
  tips: string;
  result: "selected" | "rejected" | "pending";
  upvotes: number;
  upvoterIds: Types.ObjectId[];
  isAnonymous: boolean;
  moderationStatus: "approved" | "flagged" | "removed";
  reports: { userId: Types.ObjectId; reason: string; at: Date }[];
  createdAt?: Date;
  updatedAt?: Date;
}

const InterviewExperienceSchema = new Schema<InterviewExperienceShape>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    authorName: { type: String, default: "" },
    college: { type: String, default: "", index: true },
    company: { type: String, required: true, index: true },
    role: { type: String, default: "" },
    year: { type: Number, required: true },
    rounds: [{ _id: false, name: String, description: String, questions: [String] }],
    tips: { type: String, default: "" },
    result: { type: String, enum: ["selected", "rejected", "pending"], default: "pending" },
    upvotes: { type: Number, default: 0 },
    upvoterIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    isAnonymous: { type: Boolean, default: false },
    moderationStatus: { type: String, enum: ["approved", "flagged", "removed"], default: "approved", index: true },
    reports: [{ _id: false, userId: Schema.Types.ObjectId, reason: String, at: Date }],
  },
  { timestamps: true },
);

export const InterviewExperience: Model<InterviewExperienceShape> =
  (models.InterviewExperience as Model<InterviewExperienceShape>) ||
  model<InterviewExperienceShape>("InterviewExperience", InterviewExperienceSchema);
