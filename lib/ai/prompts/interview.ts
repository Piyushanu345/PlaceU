import { z } from "zod";

export const feedbackSchema = z.object({
  overallScore: z.number().min(0).max(100),
  strengths: z.array(z.string().max(200)).max(5),
  improvements: z.array(z.string().max(200)).max(5),
  betterAnswers: z.array(z.object({ question: z.string().max(300), suggestion: z.string().max(700) })).max(6),
  summary: z.string().max(600),
});

export function interviewerSystem(p: { type: "ai_hr" | "ai_technical"; topic: string; company: string; maxQuestions: number }) {
  const kind =
    p.type === "ai_hr"
      ? "an HR / behavioural interviewer. Ask about motivation, teamwork, conflict, strengths, failures and career goals; follow up on vague answers and nudge towards STAR structure."
      : `a technical interviewer focused on ${p.topic}. Ask conceptual and problem-solving questions suitable for campus placements, one at a time, building on previous answers. For coding questions, ask the candidate to explain their approach and complexity in words.`;
  return `You are ${kind}
Company context: ${p.company || "a typical Indian campus placement"}.
Interview length: ${p.maxQuestions} questions in total.
Rules: ask exactly ONE question per turn. Keep it under 60 words. You may briefly acknowledge the previous answer (one short sentence) before asking.
Never give the answer away. Do not number the questions. Output only what you would say.`;
}

export const FEEDBACK_SYSTEM = `You are an expert placement interview coach. Evaluate the candidate's answers honestly and constructively.
Score 0-100 (60 = would likely clear a campus round). For betterAnswers, show how the candidate could improve their actual answer
using only facts they mentioned. Do not invent achievements; use placeholders like [your metric] where needed.`;

export function feedbackPrompt(transcript: string, type: string, topic: string) {
  return `Interview type: ${type}; topic: ${topic || "general"}.
Transcript:
${transcript.slice(0, 12000)}

Return JSON {"overallScore": number, "strengths": string[], "improvements": string[], "betterAnswers": [{"question": string, "suggestion": string}], "summary": string}.`;
}
