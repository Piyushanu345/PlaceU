import { Schema, model, models, type Model, type Types } from "mongoose";
import { INTERVIEW_TYPES, type InterviewType } from "./constants";

export interface TranscriptEntry {
  speaker: "interviewer" | "candidate";
  text: string;
  at: Date;
}

export interface InterviewFeedback {
  overallScore: number;
  strengths: string[];
  improvements: string[];
  fillerWordCount: number;
  betterAnswers: { question: string; suggestion: string }[];
  summary: string;
}

export interface MockInterviewShape {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: InterviewType;
  peerUserId?: Types.ObjectId;
  topic: string;
  company: string;
  status: "in_progress" | "completed";
  transcript: TranscriptEntry[];
  questionCount: number;
  maxQuestions: number;
  feedback?: InterviewFeedback;
  durationSeconds: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const MockInterviewSchema = new Schema<MockInterviewShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: INTERVIEW_TYPES, required: true },
    peerUserId: { type: Schema.Types.ObjectId, ref: "User" },
    topic: { type: String, default: "" },
    company: { type: String, default: "" },
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
    transcript: [{ _id: false, speaker: String, text: String, at: Date }],
    questionCount: { type: Number, default: 0 },
    maxQuestions: { type: Number, default: 6 },
    feedback: {
      overallScore: Number,
      strengths: [String],
      improvements: [String],
      fillerWordCount: Number,
      betterAnswers: [{ _id: false, question: String, suggestion: String }],
      summary: String,
    },
    durationSeconds: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const MockInterview: Model<MockInterviewShape> =
  (models.MockInterview as Model<MockInterviewShape>) || model<MockInterviewShape>("MockInterview", MockInterviewSchema);
