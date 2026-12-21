import "server-only";
import { Types } from "mongoose";
import { redirect } from "next/navigation";
import { cache } from "react";
import { User, type UserShape } from "@/models/User";
import { auth } from "./auth";
import { connectDB } from "./db";

/** Current signed-in user (lean) or redirect to /login. Deduped per request. */
export const requireUser = cache(async (): Promise<UserShape> => {
  const session = await auth();
  if (!session?.user?.id || !Types.ObjectId.isValid(session.user.id)) redirect("/login");
  await connectDB();
  const user = await User.findById(session.user.id).lean<UserShape>();
  if (!user) redirect("/login");
  return user;
});
