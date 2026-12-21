import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/features/auth/auth-form";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { auth, oauthProviders, signIn } from "@/lib/auth";
import { GithubIcon, GoogleIcon } from "@/components/shared/brand-icons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "That email is already linked to a different sign-in method.",
  AccessDenied: "Access was denied. Please try again.",
  Configuration: "Sign-in is temporarily unavailable. Please try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await auth();
  if (session?.user) redirect("/dashboard");
  const sp = await searchParams;
  const mode = sp.mode === "signup" ? "signup" : "signin";
  const error = typeof sp.error === "string" ? (ERRORS[sp.error] ?? "Sign-in failed. Please try again.") : undefined;
  const anyOAuth = oauthProviders.google || oauthProviders.github;

  return (
    <div className="relative grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary to-[oklch(0.45_0.22_320)] p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-15" />
        <Logo className="relative [&_span:last-child]:text-primary-foreground [&_.text-primary]:text-primary-foreground" />
        <div className="relative">
          <blockquote className="text-3xl leading-tight font-bold tracking-tight">
            “Ticking a box isn&apos;t progress. Solving the problem is.”
          </blockquote>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            Take the diagnostic, get a day-by-day roadmap with real resources, and prove your progress with quizzes, LeetCode and GitHub.
          </p>
        </div>
        <p className="relative text-sm text-primary-foreground/70">Made for students preparing for TCS, Infosys, Amazon, Microsoft and more.</p>
      </div>

      <div className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo className="lg:invisible" />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-bold tracking-tight">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup" ? "Start your personalised placement roadmap in minutes." : "Sign in to continue your preparation."}
          </p>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {anyOAuth && (
            <div className="mt-6 grid gap-2">
              {oauthProviders.google && (
                <form
                  action={async () => {
                    "use server";
                    await signIn("google", { redirectTo: "/dashboard" });
                  }}
                >
                  <Button type="submit" variant="outline" className="w-full">
                    <GoogleIcon /> Continue with Google
                  </Button>
                </form>
              )}
              {oauthProviders.github && (
                <form
                  action={async () => {
                    "use server";
                    await signIn("github", { redirectTo: "/dashboard" });
                  }}
                >
                  <Button type="submit" variant="outline" className="w-full">
                    <GithubIcon /> Continue with GitHub
                  </Button>
                </form>
              )}
              <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
              </div>
            </div>
          )}

          <AuthForm mode={mode} className={anyOAuth ? "" : "mt-6"} />
        </div>
      </div>
    </div>
  );
}
