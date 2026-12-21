"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { RegenerateButton } from "@/components/features/roadmap/roadmap-actions";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { relativeTime } from "@/lib/utils/dates";
import { api } from "@/lib/utils/fetcher";
import { settingsSchema, type SettingsInput } from "@/lib/validators";
import { COMPANY_TYPES, ROLE_LABELS, TARGET_ROLES } from "@/models/constants";

export function SettingsForm({ initial, email, stats }: { initial: SettingsInput; email: string; stats: { leetcode: number; repos: number; syncedAt: string | null } }) {
  const router = useRouter();
  const [companies, setCompanies] = useState(initial.targetCompanies.join(", "));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { register, handleSubmit, formState, setValue } = useForm<SettingsInput>({ resolver: zodResolver(settingsSchema), defaultValues: initial });
  const e = formState.errors;

  async function onSubmit(values: SettingsInput) {
    try {
      await api("/api/me", { method: "PATCH", body: values });
      toast.success("Settings saved. Regenerate your roadmap to apply new goals or hours.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Signed in as {email}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="s-name" error={e.name?.message}>
              <Input id="s-name" {...register("name")} />
            </Field>
            <Field label="College" htmlFor="s-college" error={e.college?.message}>
              <Input id="s-college" {...register("college")} />
            </Field>
            <Field label="Branch" htmlFor="s-branch" error={e.branch?.message}>
              <Input id="s-branch" {...register("branch")} />
            </Field>
            <Field label="Graduation year" htmlFor="s-year" error={e.graduationYear?.message}>
              <Input id="s-year" type="number" {...register("graduationYear", { valueAsNumber: true })} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Goals & schedule</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Target role" htmlFor="s-role">
              <Select id="s-role" {...register("targetRole")}>
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Company type" htmlFor="s-type">
              <Select id="s-type" {...register("targetCompanyType")}>
                {COMPANY_TYPES.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Target companies (comma separated)" htmlFor="s-companies" className="sm:col-span-2" error={e.targetCompanies?.message}>
              <Input
                id="s-companies"
                value={companies}
                onChange={(ev) => {
                  setCompanies(ev.target.value);
                  setValue(
                    "targetCompanies",
                    ev.target.value.split(",").map((c) => c.trim()).filter(Boolean).slice(0, 10),
                    { shouldDirty: true },
                  );
                }}
              />
            </Field>
            <Field label="Placement date" htmlFor="s-date" error={e.placementDate?.message}>
              <Input id="s-date" type="date" {...register("placementDate")} />
            </Field>
            <Field label="Hours per day" htmlFor="s-hours" error={e.hoursPerDay?.message}>
              <Input id="s-hours" type="number" step={0.5} min={0.5} max={12} {...register("hoursPerDay", { valueAsNumber: true })} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Linked profiles</CardTitle>
            <CardDescription>
              {stats.leetcode} LeetCode problems · {stats.repos} public repos{stats.syncedAt && ` · synced ${relativeTime(stats.syncedAt)}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="LeetCode username" htmlFor="s-lc" error={e.links?.leetcodeUsername?.message}>
              <Input id="s-lc" autoCapitalize="off" {...register("links.leetcodeUsername")} />
            </Field>
            <Field label="GitHub username" htmlFor="s-gh" error={e.links?.githubUsername?.message}>
              <Input id="s-gh" autoCapitalize="off" {...register("links.githubUsername")} />
            </Field>
            <Field label="Codeforces handle" htmlFor="s-cf" error={e.links?.codeforcesHandle?.message}>
              <Input id="s-cf" autoCapitalize="off" {...register("links.codeforcesHandle")} />
            </Field>
            <Field label="LinkedIn URL" htmlFor="s-li" error={e.links?.linkedinUrl?.message}>
              <Input id="s-li" type="url" {...register("links.linkedinUrl")} />
            </Field>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={formState.isSubmitting}>
            <Save /> Save changes
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Roadmap & appearance</CardTitle>
          <CardDescription>Changed your goals or hours? Regenerate to rebuild your plan from today. Completed work is kept.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <RegenerateButton variant="default" />
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            Theme <ThemeToggle />
          </span>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-4" /> Danger zone
          </CardTitle>
          <CardDescription>Permanently delete your account and all your data (roadmaps, resumes, interviews, applications, posts).</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            Delete account
          </Button>
        </CardContent>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={(o) => !deleting && setDeleteOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>This can&apos;t be undone. Type DELETE to confirm.</DialogDescription>
          </DialogHeader>
          <Input aria-label="Type DELETE to confirm" value={confirmText} onChange={(ev) => setConfirmText(ev.target.value)} />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={confirmText !== "DELETE"}
              loading={deleting}
              onClick={async () => {
                setDeleting(true);
                try {
                  await api("/api/me", { method: "DELETE" });
                  await signOut({ callbackUrl: "/" });
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Couldn't delete");
                  setDeleting(false);
                }
              }}
            >
              Delete forever
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
