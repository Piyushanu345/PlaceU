import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { User } from "@/models/User";
import { connectDB } from "./db";
import { verifyPassword } from "./password";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: string } & DefaultSession["user"];
  }
}

class InvalidLogin extends CredentialsSignin {
  code = "invalid_credentials";
}

export const oauthProviders = {
  google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
};

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

const providers: Provider[] = [
  Credentials({
    name: "Email",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(raw) {
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) throw new InvalidLogin();
      await connectDB();
      const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).select("+passwordHash");
      if (!user?.passwordHash) throw new InvalidLogin();
      const valid = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!valid) throw new InvalidLogin();
      return { id: user._id.toString(), email: user.email, name: user.name, image: user.image };
    },
  }),
];
if (oauthProviders.google) providers.push(Google);
if (oauthProviders.github) providers.push(GitHub);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  trustHost: true,
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (account && user) {
        if (account.provider === "credentials") {
          token.uid = user.id;
        } else {
          const email = (user.email ?? profile?.email ?? "").toLowerCase();
          if (!email) throw new Error("Your account has no public email address.");
          await connectDB();
          const githubLogin = account.provider === "github" ? String((profile as { login?: string } | undefined)?.login ?? "") : "";
          const existing = await User.findOne({ email });
          if (existing) {
            if (!existing.providers.includes(account.provider)) existing.providers.push(account.provider);
            if (!existing.image && user.image) existing.image = user.image;
            if (!existing.name && user.name) existing.name = user.name;
            if (githubLogin && !existing.links?.githubUsername) existing.set("links.githubUsername", githubLogin);
            await existing.save();
            token.uid = existing._id.toString();
          } else {
            const created = await User.create({
              email,
              name: user.name ?? "",
              image: user.image ?? "",
              providers: [account.provider],
              links: { githubUsername: githubLogin },
            });
            token.uid = created._id.toString();
          }
        }
        await connectDB();
        const dbUser = await User.findById(token.uid).select("role").lean();
        token.role = dbUser?.role ?? "student";
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = String(token.uid);
      session.user.role = String(token.role ?? "student");
      return session;
    },
  },
});
