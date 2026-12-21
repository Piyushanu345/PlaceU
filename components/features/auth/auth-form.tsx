"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { api } from "@/lib/utils/fetcher";
import { loginSchema, registerSchema, type RegisterInput } from "@/lib/validators/auth";

export function AuthForm({ mode, className }: { mode: "signin" | "signup"; className?: string }) {
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  const form = useForm<RegisterInput>({
    resolver: (signup ? zodResolver(registerSchema) : zodResolver(loginSchema.extend({ name: z.string().optional() }))) as Resolver<RegisterInput>,
    defaultValues: { name: "", email: "", password: "" },
  });
  const { register, handleSubmit, formState } = form;
  const errors = formState.errors;

  async function onSubmit(values: RegisterInput) {
    setBusy(true);
    try {
      if (signup) {
        await api("/api/auth/register", { method: "POST", body: values });
      }
      const res = await signIn("credentials", { email: values.email, password: values.password, redirect: false });
      if (!res || res.error) {
        toast.error(signup ? "Account created, but sign-in failed. Please sign in." : "Incorrect email or password.");
        return;
      }
      toast.success(signup ? "Welcome to PlaceU! 🎉" : "Signed in");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn("grid gap-4", className)} noValidate>
      {signup && (
        <Field label="Full name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" placeholder="Priya Sharma" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
      )}
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder="you@college.edu" aria-invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} hint={signup ? "At least 8 characters" : undefined}>
        <div className="relative">
          <Input
            id="password"
            type={showPw ? "text" : "password"}
            autoComplete={signup ? "new-password" : "current-password"}
            className="pr-10"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
        {signup ? "Create account" : "Sign in"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {signup ? "Already have an account? " : "New to PlaceU? "}
        <Link href={signup ? "/login" : "/login?mode=signup"} className="font-semibold text-primary hover:underline">
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
