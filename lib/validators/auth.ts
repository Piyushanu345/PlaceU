import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, { error: "Please enter your name" }).max(80),
  email: z.email({ error: "Enter a valid email" }),
  password: z.string().min(8, { error: "Use at least 8 characters" }).max(128),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email" }),
  password: z.string().min(1, { error: "Enter your password" }),
});
export type LoginInput = z.infer<typeof loginSchema>;
