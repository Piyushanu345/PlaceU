import Link from "next/link";
import { LogoMark } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <LogoMark className="mx-auto size-12" />
        <p className="mt-6 text-6xl font-extrabold text-gradient">404</p>
        <h1 className="mt-2 text-xl font-semibold">This page went off-roadmap</h1>
        <p className="mt-1 text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or was moved.</p>
        <Button asChild className="mt-6">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
