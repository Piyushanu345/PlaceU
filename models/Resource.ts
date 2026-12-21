import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ResourceShape {
  _id: Types.ObjectId;
  title: string;
  type: "video" | "article" | "problem" | "course" | "doc";
  url: string;
  platform: string;
  topic: string;
  subtopics: string[];
  difficulty: "easy" | "medium" | "hard";
  estimatedMinutes: number;
  tags: string[];
  qualityScore: number;
}

const ResourceSchema = new Schema<ResourceShape>(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ["video", "article", "problem", "course", "doc"], required: true },
    url: { type: String, required: true, unique: true },
    platform: String,
    topic: { type: String, required: true, index: true },
    subtopics: [String],
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "easy" },
    estimatedMinutes: { type: Number, default: 30 },
    tags: [String],
    qualityScore: { type: Number, default: 5 },
  },
  { timestamps: true },
);
ResourceSchema.index({ topic: 1, type: 1, difficulty: 1 });

export const Resource: Model<ResourceShape> =
  (models.Resource as Model<ResourceShape>) || model<ResourceShape>("Resource", ResourceSchema);
