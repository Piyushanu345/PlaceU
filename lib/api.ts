import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { auth } from "./auth";
import { connectDB } from "./db";
import { rateLimit } from "./rate-limit";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join(".");
    throw new ApiError(400, "validation_error", path ? `${path}: ${issue.message}` : (issue?.message ?? "Invalid input"));
  }
  return result.data;
}

export interface AuthedContext {
  userId: string;
  role: string;
}

/**
 * Wraps a route handler: connects to the DB, requires a session,
 * optionally rate-limits, and converts thrown errors to JSON errors.
 */
export function withAuth<P = Record<string, string>>(
  handler: (req: Request, ctx: AuthedContext, params: P) => Promise<Response>,
  opts: { rateLimit?: { key: string; limit: number; windowSec: number } } = {},
) {
  return async (req: Request, context: { params: Promise<P> }) => {
    try {
      const session = await auth();
      if (!session?.user?.id) return fail(401, "unauthorized", "Please sign in to continue.");
      if (opts.rateLimit) {
        const rl = await rateLimit(`${opts.rateLimit.key}:${session.user.id}`, opts.rateLimit.limit, opts.rateLimit.windowSec);
        if (!rl.success) {
          return fail(429, "rate_limited", "You're doing that a lot. Please wait a bit and try again.");
        }
      }
      await connectDB();
      const params = context?.params ? await context.params : ({} as P);
      return await handler(req, { userId: session.user.id, role: session.user.role ?? "student" }, params);
    } catch (err) {
      if (err instanceof ApiError) return fail(err.status, err.code, err.message);
      console.error("[api]", err);
      return fail(500, "internal_error", "Something went wrong on our side. Please try again.");
    }
  };
}

export const AI_LIMIT = { limit: 20, windowSec: 3600 };
