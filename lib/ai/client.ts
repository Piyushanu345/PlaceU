import Anthropic from "@anthropic-ai/sdk";
import type { ZodType } from "zod";

let client: Anthropic | null = null;

/** AI features are enabled only when both the key and the model name are configured. */
export function isAIEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_MODEL);
}

function getClient(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

function model(): string {
  const m = process.env.ANTHROPIC_MODEL;
  if (!m) throw new Error("ANTHROPIC_MODEL is not set");
  return m;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function generateText(system: string, messages: ChatMessage[], maxTokens = 1024): Promise<string> {
  const res = await getClient().messages.create({
    model: model(),
    max_tokens: maxTokens,
    system,
    messages,
  });
  return res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
}

function extractJSON(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/[[{]/);
  if (start === -1) throw new Error("No JSON found in model output");
  const open = body[start];
  const close = open === "{" ? "}" : "]";
  const end = body.lastIndexOf(close);
  if (end <= start) throw new Error("Unterminated JSON in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * Asks Claude for JSON, validates it with Zod, and retries once with the
 * validation error if the first attempt is invalid. Returns null on failure
 * so callers can fall back gracefully.
 */
export async function generateJSON<T>(
  schema: ZodType<T>,
  system: string,
  prompt: string,
  maxTokens = 4096,
): Promise<T | null> {
  if (!isAIEnabled()) return null;
  const sys = `${system}\n\nRespond with a single valid JSON value only. No prose, no markdown fences.`;
  const messages: ChatMessage[] = [{ role: "user", content: prompt }];
  for (let attempt = 0; attempt < 2; attempt++) {
    let text = "";
    try {
      text = await generateText(sys, messages, maxTokens);
      const parsed = schema.safeParse(extractJSON(text));
      if (parsed.success) return parsed.data;
      const issue = parsed.error.issues[0];
      messages.push({ role: "assistant", content: text });
      messages.push({
        role: "user",
        content: `That JSON did not match the required shape (${issue?.path.join(".")}: ${issue?.message}). Return the corrected JSON only.`,
      });
    } catch (err) {
      console.warn(`[ai] attempt ${attempt + 1} failed`, err instanceof Error ? err.message : err);
      if (text) {
        messages.push({ role: "assistant", content: text });
        messages.push({ role: "user", content: "That was not valid JSON. Return valid JSON only." });
      }
    }
  }
  return null;
}
