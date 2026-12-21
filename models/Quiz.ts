import { Schema, model, models, type Model, type Types } from "mongoose";

export interface QuizQuestion {
  _id: Types.ObjectId;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface QuizShape {
  _id: Types.ObjectId;
  topic: string;
  category: "dsa" | "aptitude" | "core" | "role";
  difficulty: "easy" | "medium" | "hard";
  questions: QuizQuestion[];
}

const QuizSchema = new Schema<QuizShape>(
  {
    topic: { type: String, required: true, unique: true },
    category: { type: String, enum: ["dsa", "aptitude", "core", "role"], required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    questions: [
      {
        prompt: String,
        options: [String],
        correctIndex: Number,
        explanation: String,
        difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
      },
    ],
  },
  { timestamps: true },
);

export const Quiz: Model<QuizShape> = (models.Quiz as Model<QuizShape>) || model<QuizShape>("Quiz", QuizSchema);
