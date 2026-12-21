import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ProgressLogShape {
  userId: Types.ObjectId;
  date: Date;
  tasksCompleted: number;
  minutesSpent: number;
  quizScores: { topic: string; score: number }[];
  codingStats?: { leetcodeSolved: { easy: number; medium: number; hard: number } };
  githubCommits: number;
}

const ProgressLogSchema = new Schema<ProgressLogShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: Date, required: true },
    tasksCompleted: { type: Number, default: 0 },
    minutesSpent: { type: Number, default: 0 },
    quizScores: [{ _id: false, topic: String, score: Number }],
    codingStats: {
      leetcodeSolved: { easy: Number, medium: Number, hard: Number },
    },
    githubCommits: { type: Number, default: 0 },
  },
  { timestamps: true },
);
ProgressLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export const ProgressLog: Model<ProgressLogShape> =
  (models.ProgressLog as Model<ProgressLogShape>) || model<ProgressLogShape>("ProgressLog", ProgressLogSchema);
