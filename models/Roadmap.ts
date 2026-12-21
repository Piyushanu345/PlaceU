import { Schema, model, models, Types, type Model } from "mongoose";
import { TASK_STATUSES, TASK_TYPES, VERIFICATION_METHODS, type TaskStatus, type TaskType, type VerificationMethod } from "./constants";

export interface YoutubeVideo {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

export interface TaskVerification {
  method: VerificationMethod;
  passed: boolean;
  evidence?: string;
  verifiedAt?: Date;
  baseline?: number;
}

export interface RoadmapTask {
  _id: Types.ObjectId;
  title: string;
  topic: string;
  type: TaskType;
  description?: string;
  searchQuery?: string;
  estimatedMinutes: number;
  resourceIds: Types.ObjectId[];
  youtubeVideos: YoutubeVideo[];
  status: TaskStatus;
  startedAt?: Date;
  completedAt?: Date;
  rescheduledFrom?: Date;
  verification: TaskVerification;
}

export interface RoadmapDay {
  _id: Types.ObjectId;
  date: Date;
  tasks: RoadmapTask[];
}

export interface RoadmapWeek {
  _id: Types.ObjectId;
  weekNumber: number;
  theme: string;
  goals: string[];
  topics: string[];
  days: RoadmapDay[];
}

export interface RoadmapShape {
  userId: Types.ObjectId;
  status: "active" | "archived";
  startDate: Date;
  endDate: Date;
  version: number;
  generatedBy: "ai" | "rules";
  skillGapReport: {
    strengths: string[];
    weaknesses: string[];
    summary: string;
    readiness: { company: string; score: number }[];
  };
  weeks: RoadmapWeek[];
  lastRescheduledAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const TaskSchema = new Schema<RoadmapTask>({
  title: { type: String, required: true },
  topic: { type: String, required: true },
  type: { type: String, enum: TASK_TYPES, required: true },
  description: String,
  searchQuery: String,
  estimatedMinutes: { type: Number, default: 30 },
  resourceIds: [{ type: Schema.Types.ObjectId, ref: "Resource" }],
  youtubeVideos: [
    {
      _id: false,
      videoId: String,
      title: String,
      channel: String,
      durationSeconds: Number,
    },
  ],
  status: { type: String, enum: TASK_STATUSES, default: "pending" },
  startedAt: Date,
  completedAt: Date,
  rescheduledFrom: Date,
  verification: {
    method: { type: String, enum: VERIFICATION_METHODS, default: "none" },
    passed: { type: Boolean, default: false },
    evidence: String,
    verifiedAt: Date,
    baseline: Number,
  },
});

const DaySchema = new Schema<RoadmapDay>({
  date: { type: Date, required: true },
  tasks: [TaskSchema],
});

const WeekSchema = new Schema<RoadmapWeek>({
  weekNumber: Number,
  theme: String,
  goals: [String],
  topics: [String],
  days: [DaySchema],
});

const RoadmapSchema = new Schema<RoadmapShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["active", "archived"], default: "active", index: true },
    startDate: Date,
    endDate: Date,
    version: { type: Number, default: 1 },
    generatedBy: { type: String, enum: ["ai", "rules"], default: "rules" },
    skillGapReport: {
      strengths: [String],
      weaknesses: [String],
      summary: String,
      readiness: [{ _id: false, company: String, score: Number }],
    },
    weeks: [WeekSchema],
    lastRescheduledAt: Date,
  },
  { timestamps: true },
);
RoadmapSchema.index({ userId: 1, status: 1 });

export const Roadmap: Model<RoadmapShape> =
  (models.Roadmap as Model<RoadmapShape>) || model<RoadmapShape>("Roadmap", RoadmapSchema);
