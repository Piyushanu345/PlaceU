import { ApiError, fail, ok, parseBody } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validators/auth";
import { User } from "@/models/User";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = await rateLimit(`register:${ip}`, 10, 3600);
    if (!rl.success) return fail(429, "rate_limited", "Too many sign-up attempts. Try again later.");

    const body = await parseBody(req, registerSchema);
    await connectDB();
    const email = body.email.toLowerCase();
    const existing = await User.findOne({ email }).select("providers").lean();
    if (existing) {
      const via = existing.providers.filter((p) => p !== "credentials");
      return fail(
        409,
        "email_taken",
        via.length
          ? `This email is linked to ${via.join(" / ")} sign-in. Use that button instead.`
          : "An account with this email already exists. Sign in instead.",
      );
    }

    const passwordHash = await hashPassword(body.password);
    await User.create({ email, name: body.name, passwordHash, providers: ["credentials"] });
    return ok({ created: true }, 201);
  } catch (err) {
    if (err instanceof ApiError) return fail(err.status, err.code, err.message);
    console.error("[register]", err);
    return fail(500, "internal_error", "Could not create your account. Please try again.");
  }
}
