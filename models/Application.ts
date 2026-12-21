import { Schema, model, models, type Model, type Types } from "mongoose";
import { APPLICATION_STAGES, type ApplicationStage } from "./constants";

export interface ApplicationShape {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  company: string;
  role: string;
  jobUrl: string;
  stage: ApplicationStage;
  deadline?: Date;
  notes: string;
  resumeId?: Types.ObjectId;
  order: number;
  reminderSentAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const ApplicationSchema = new Schema<ApplicationShape>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    company: { type: String, required: true },
    role: { type: String, default: "" },
    jobUrl: { type: String, default: "" },
    stage: { type: String, enum: APPLICATION_STAGES, default: "wishlist" },
    deadline: Date,
    notes: { type: String, default: "" },
    resumeId: { type: Schema.Types.ObjectId, ref: "Resume" },
    order: { type: Number, default: 0 },
    reminderSentAt: Date,
  },
  { timestamps: true },
);
ApplicationSchema.index({ deadline: 1 });

export const Application: Model<ApplicationShape> =
  (models.Application as Model<ApplicationShape>) || model<ApplicationShape>("Application", ApplicationSchema);
